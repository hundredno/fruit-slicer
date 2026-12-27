// Human-like bot policy. It only uses what a player can see: on-screen fruit
// and projectiles (world.observe()) plus the visible terrain. Threat responses
// wait a human reaction time (180-300 ms), aim has a few degrees of error and
// a small share of parries and jumps are fumbled on purpose.
// Output: { moveX, moveY, jump, jumpHeld, slash: {x,y}|null, parry, special }.

// The timers of blinking platforms are visible to a player (they crackle and
// fade on a fixed beat), so the bot may read them.
import { T, zapState, spiritState } from '../../src/game/sim/level.js';
import { maceBot } from './mace.js';
import { spearBot } from './spear.js';

const TS = 16;
const SOLID = new Set([T.GROUND, T.STONE, T.BARK, T.CRUMBLE, T.SPRING, T.GATE, T.CRACKED, T.ICE, T.BAMBOOWALL, T.CONVL, T.CONVR, T.GEYSER, T.SINK, T.COLLAPSE, T.ROCK, T.PALISADE]);
const CUTTABLE = new Set([T.PALISADE, T.CRACKED]);
// rope tip position (same maths as the sim: the swing is a visible pendulum)
function ropeAt(r, frame, k = 0.92) {
  const a = r.amp * Math.sin(((frame + r.phase) / r.period) * Math.PI * 2);
  return { x: r.ax + Math.sin(a) * r.len * k, y: r.ay + Math.cos(a) * r.len * k, a };
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Minimal terrain view over a tile array {w, h, tiles}.
export class TerrainView {
  constructor(data) { this.set(data); }
  set({ w, h, tiles }) { this.w = w; this.h = h; this.tiles = tiles; this.movers = []; this.frame = 0; this.spiritOn = false; this.ahead = 24; this.echo = 0; }
  tile(tx, ty) {
    if (tx < 0 || tx >= this.w) return T.STONE;
    if (ty < 0 || ty >= this.h) return T.EMPTY;
    return this.tiles[ty * this.w + tx];
  }
  at(px, py) { return this.tile(Math.floor(px / TS), Math.floor(py / TS)); }
  solid(px, py) { return SOLID.has(this.at(px, py)); }
  standable(px, py, noMovers = false) {
    const t = this.at(px, py);
    if (SOLID.has(t) || t === T.ONEWAY) return true;
    // blinking platforms only count if they'll still be there when we land
    if (t === T.ZAP) return zapState(this.frame + this.ahead, Math.floor(px / TS)) === 'on' && zapState(this.frame, Math.floor(px / TS)) !== 'off';
    if (t === T.SPIRIT) return this.spiritOn && spiritState(this.frame + this.ahead) === 'on';
    if (t === T.ECHO) return this.echo > this.ahead;
    if (noMovers) return false;
    for (const m of this.movers) if (px >= m.x && px <= m.x + m.w && py >= m.y - 2 && py <= m.y + 8) return true;
    return false;
  }
  // a blinking platform (zap / spirit) at (px, py), whatever its state
  blinker(px, py) {
    const t = this.at(px, py);
    return t === T.ZAP || t === T.SPIRIT || t === T.ECHO;
  }
  // the moving ledge under (px, py), if any
  moverAt(px, py) {
    for (const m of this.movers) if (px >= m.x - 2 && px <= m.x + m.w + 2 && Math.abs(py - m.y) < 4) return m;
    return null;
  }
}

const DANGER_STATES = new Set([
  'windup', 'charge-windup', 'telegraph', 'spray-windup', 'slam-crouch', 'bash', 'charge', 'slam-air',
  'hop-crouch', 'hop-air', 'dash-windup', 'dash', 'roll', 'swoop-windup', 'swoop', 'firedash-windup', 'firedash', 'burst-windup', 'breath-windup',
]);
const HEALS = ['ramen', 'sushi_salmon', 'sushi_tuna', 'tamago', 'maki', 'unagi', 'dragon_roll'];

export class BotPolicy {
  // lead: input latency in frames to anticipate (browser runs act at ~20 Hz).
  constructor({ seed = 1, reaction = [11, 18], aimErrDeg = 8, mistake = 0.07, lead = 0 } = {}) {
    this.lead = lead;
    this.rand = mulberry(seed);
    this.reaction = reaction;
    this.aimErr = (aimErrDeg * Math.PI) / 180;
    this.mistake = mistake;
    this.reset();
  }

  reset() {
    this.seen = new Map(); // threat key -> frame first seen
    this.seq = new Map(); // fruit id -> attack sequence counter
    this.react = new Map(); // threat key -> reaction delay
    this.fumbled = new Set();
    this.lastSlash = -99;
    this.slashGap = 10;
    this.lastParry = -99;
    this.jumpUntil = -1;
    this.jumpPrev = false;
    this.lastJump = -99;
    this.bestX = -1;
    this.bestXFrame = 0;
    this.unstickUntil = -1;
    this.unstickDir = 1;
    this.slideUntil = -1;
    this.retreat = null;
    this.downPrev = false;
    this.dashPlan = null;
    this.steer = null;
    this.airPlan = null;
    this.ropePlan = null;
    this.land = null;
    this.route = null;
    this.hunt = 0;
    this.frame = 0;
  }

  r(a, b) { return a + this.rand() * (b - a); }

  reacted(key, frame) {
    if (!this.seen.has(key)) {
      this.seen.set(key, frame);
      this.react.set(key, Math.round(this.r(this.reaction[0], this.reaction[1])));
      if (this.rand() < this.mistake) this.fumbled.add(key);
    }
    if (this.fumbled.has(key)) return false;
    return frame - this.seen.get(key) >= this.react.get(key);
  }

  decide(obs, terrain) {
    const frame = obs.frame;
    this.frame = frame;
    const p = obs.player;
    const out = { moveX: 0, moveY: 0, jump: false, jumpHeld: false, slash: null, parry: false, special: false };
    if (p.state === 'dead' || obs.state !== 'play' && obs.state !== 'clearing') return out;
    let dir = 1;
    const reach = (obs.reach || 38);
    const sx = p.x, sy = p.y - (p.state === 'slide' ? 7 : 14);

    // ---------- progress / stuck tracking ----------
    if (p.x > this.bestX + 4) { this.bestX = p.x; this.bestXFrame = frame; }
    if (frame - this.bestXFrame > 150 && frame > this.unstickUntil && obs.state === 'play') {
      this.unstickUntil = frame + 50;
      this.unstickDir = this.rand() < 0.5 ? -1 : 1;
      this.bestXFrame = frame;
    }

    // ---------- clean-up phase: collect loot ----------
    if (obs.state === 'clearing') {
      const loot = obs.pickups.slice().sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
      if (loot) {
        out.moveX = Math.abs(loot.x - p.x) > 4 ? Math.sign(loot.x - p.x) : 0;
        if (loot.y < p.y - 30 && p.grounded) out.jump = true;
      }
      return this.finish(out, p);
    }

    let wantMove = dir;
    let threatened = false;

    // ---------- eat when low (quick slots 1-4) ----------
    if (p.hp < p.maxHp * 0.35 && obs.quick && frame - (this.lastEat || -999) > 240) {
      const order = obs.arena && obs.arena.bossActive ? HEALS : HEALS.slice(1).concat('ramen');
      for (const id of order) {
        const slot = obs.quick.indexOf(id);
        if (slot >= 0 && obs.food[id] > 0) {
          out.item = slot + 1;
          this.lastEat = frame;
          break;
        }
      }
    }

    // ---------- projectiles ----------
    for (const pr of obs.projectiles) {
      if (pr.owner !== 'fruit') continue;
      const dx = pr.x - p.x, dy = pr.y - (p.y - 11);
      const dist = Math.hypot(dx, dy);
      const closing = dx * pr.vx + dy * pr.vy < 0;
      if (!closing || dist > 70) continue;
      const key = 'pr' + Math.round(pr.x / 64) + ':' + pr.type;
      if (!this.reacted(key, frame)) continue;
      const eta = dist / Math.max(0.5, Math.hypot(pr.vx, pr.vy));
      if (pr.type === 'shockwave') {
        if (eta < 14 && p.grounded) this.press(out, 14);
        threatened = true;
      } else if (eta < 9 && p.parryReady && frame - this.lastParry > 20) {
        out.parry = true;
        this.lastParry = frame;
        threatened = true;
      } else if (eta < 16 && p.slashReady && !this.slamRisk(p)) {
        out.slash = this.aim(sx, sy, pr.x, pr.y);
      }
    }

    // ---------- fruit ----------
    const fruits = obs.fruits.filter((f) => f.state !== 'dead');
    let target = null, td = 1e9;
    const pieces = obs.pieces || [];
    const room = pieces.find((q) => q.kind === 'room' && q.state === 'shut'); // locked in: turn round for the ones behind
    // the moving edge: with it close behind, only what's in the way matters
    this.edge = obs.edge ?? null;
    const pushed = this.edge != null && !room && p.x - this.edge < 105;
    const chased = pushed || pieces.some((q) => (q.kind === 'chaser' || q.kind === 'rise') && q.state === 'run');
    for (const f of fruits) {
      const cx = f.x, cy = f.y - f.r;
      const d = Math.hypot(cx - sx, cy - sy) - f.r;
      if (Math.abs(cy - sy) > 90) continue;
      if (cx < p.x - 60 && !f.boss && !(room && cx > room.x && cx < room.x1)) continue;
      if (cx < p.x - 8 && cy > sy + 40 && !f.boss) continue; // fell in a pit behind us: leave it
      if (cy < sy - reach - 22 && !f.boss && !f.flying && !(room && cx > room.x && cx < room.x1)) continue; // up on another road
      if (chased && (cx < p.x || d > reach)) continue; // no time: only what's in the way
      if (d < td) { td = d; target = f; }
    }
    this.chased = chased;
    this.tx = target ? target.x : null;
    if (target) {
      const f = target;
      const cx = f.x, cy = f.y - f.r;
      const fdir = Math.sign(cx - p.x) || 1;
      const danger = DANGER_STATES.has(f.state) || f.attacking;
      // One reaction per attack sequence (windup -> strike), like a human
      // who reads the telegraph and then times the parry.
      const seqs = this.seq;
      const st0 = seqs.get(f.id) || { n: 0, danger: false };
      if (danger && !st0.danger) st0.n++;
      st0.danger = danger;
      seqs.set(f.id, st0);
      const key = 'f' + f.id + ':' + st0.n;
      const canReact = danger ? this.reacted(key, frame) : true;
      const stunned = f.stun > 0 || f.state === 'stagger' || f.state === 'dizzy' || f.state === 'recover' || f.state === 'reload';
      const inReach = td <= reach - 2;
      const shieldFront = f.shield && Math.sign(p.x - f.x) === f.facing && !stunned;

      if (danger && canReact) {
        threatened = true;
        const speed = Math.abs(f.vx);
        if (f.attacking && td < 18 + speed * 7 && p.parryReady && frame - this.lastParry > 20) {
          out.parry = true;
          this.lastParry = frame;
        }
        if (!f.attacking && td < 34 && !f.boss) wantMove = -fdir * 0.0; // hold position, wait for the hit
        if (f.boss && (f.state === 'charge-windup' || f.state === 'slam-crouch') && td < 60) wantMove = 0;
        if (f.boss && f.state === 'slam-air' && Math.abs(cx - p.x) < 50) wantMove = -fdir;
      }

      if (!threatened || stunned) {
        if (inReach) {
          wantMove = shieldFront ? 0 : 0;
          const gap = this.slashGap;
          if (p.slashReady && frame - this.lastSlash >= gap && !this.slamRisk(p) && !(shieldFront && f.state === 'walk' && this.rand() < 0.7)) {
            out.slash = this.aim(sx, sy, cx, cy);
            this.lastSlash = frame;
            this.slashGap = Math.round(this.r(8, 15));
          }
        } else if (td < 140) {
          wantMove = shieldFront && td < 40 ? 0 : fdir;
        }
      }
      if (fdir < 0 && Math.abs(cx - p.x) < 60) dir = -1;
      if (chased) { dir = 1; wantMove = 1; }
    }

    if (terrain) { this.keys = new Set(obs.keys || []); terrain.movers = (obs.hazards && obs.hazards.movers) || []; terrain.frame = frame; }
    if (obs.weapon === 'mace' && terrain && !(threatened && p.grounded && out.parry) && this.maceStep(out, p, obs, terrain, fruits, frame)) {
      this.obs = obs;
      if (p.grounded) this.groundY = p.y;
      return this.finish(out, p);
    }

    // ---------- chests: a short detour to open one that's in view ----------
    if (!threatened && !target && obs.chests && obs.chests.length) {
      const c = obs.chests.find((c) => Math.abs(c.x - p.x) < 120 && Math.abs(c.y - p.y) < 20);
      if (c) {
        if (Math.abs(c.x - p.x) > 14) wantMove = Math.sign(c.x - p.x);
        else {
          wantMove = 0;
          out.interact = true;
        }
      }
    }

    // ---------- set pieces ----------
    // a bell in reach whose echo isn't holding: strike it
    const bell = pieces.find((q) => q.kind === 'bell' && obs.echo < 60 && q.x > p.x - 90 && q.x < p.x + 60 && Math.abs(q.y - p.y) < 80);
    if (bell && !target && p.grounded) {
      if (Math.hypot(bell.x - sx, bell.y - sy) < reach + 4) {
        if (p.slashReady && frame - this.lastSlash >= 10) { out.slash = this.aim(sx, sy, bell.x, bell.y); this.lastSlash = frame; }
        wantMove = 0;
      } else wantMove = Math.sign(bell.x - p.x);
      this.bestXFrame = frame;
    }
    // standing in a gust near a ledge: hold our ground
    if (this.hold && frame - this.hold.t < 4 && p.grounded && wantMove === 0) wantMove = Math.abs(this.hold.x - p.x) > 3 ? Math.sign(this.hold.x - p.x) : 0;
    // a swinging blade: go only if it won't be low where we'll be
    if (wantMove > 0 && p.grounded && !bell) {
      for (const q of pieces) {
        if (q.kind !== 'scythe' || q.x < p.x - 30 || q.x > p.x + 150) continue;
        const run = p.runMax || 1.9;
        const hits = (v) => {
          for (let t = 1; t < 90 && p.x + v * t < q.x + 74; t++) {
            const a = q.amp * Math.sin(((frame + t + q.phase) / q.period) * Math.PI * 2);
            const bx = q.x + Math.sin(a) * q.len * TS, by = q.y - 8 + Math.cos(a) * q.len * TS;
            if (Math.abs(p.x + v * t - bx) < 20 && by > p.y - p.h - 12) return true;
          }
          return false;
        };
        if (hits(run) && !hits(0)) { wantMove = 0; this.bestXFrame = frame; }
        else if (hits(run) && hits(0) && p.x < q.x - 40) { wantMove = -1; this.bestXFrame = frame; }
      }
    }

    if (this.retreat) {
      if (frame > this.retreat.until || Math.abs(p.x - this.retreat.x) < 6) this.retreat = null;
      else if (!threatened) wantMove = Math.sign(this.retreat.x - p.x);
    }
    if (this.edge != null && wantMove < 0 && p.x - this.edge < 70) { wantMove = 1; this.retreat = null; }
    if (frame < this.unstickUntil) wantMove = this.edge != null && p.x - this.edge < 90 ? 1 : this.unstickDir;
    out.moveX = wantMove;
    const moveDir = Math.sign(wantMove) || dir;

    // ---------- terrain (only when we intend to move) ----------
    if (terrain) {
      terrain.movers = (obs.hazards && obs.hazards.movers) || [];
      terrain.frame = frame;
      terrain.spiritOn = !!obs.spiritOn;
      terrain.echo = obs.echo || 0;
    }
    this.obs = obs;
    this.keys = new Set(obs.keys || []);
    if (p.grounded || p.state === 'rope') this.groundY = p.y;
    // on a rope: let go on the forward swing
    if (p.state === 'rope') {
      this.ropeStep(out, p, frame, moveDir);
      return this.finish(out, p);
    }
    if (wantMove !== 0 && terrain) this.terrain(out, p, terrain, moveDir, frame);
    if (this.airPlan) this.airStep(out, p, frame);
    else if (this.land) this.landStep(out, p, frame);
    if (this.dashPlan) this.dashStep(out, p, frame);
    else if (this.steer) this.steerStep(out, p, frame, terrain);
    if (obs.weapon === 'spear' && terrain && frame >= this.unstickUntil) this.spearStep(out, p, obs, terrain, fruits, target, td, threatened);
    if (frame < this.unstickUntil && p.grounded && (this.unstickUntil - frame) % 25 < 3) this.press(out, 18);
    return this.finish(out, p);
  }

  terrain(out, p, tv, dir, frame) {
    const front = p.x + dir * (p.w / 2 + 1);
    const feet = p.y;
    // vine: climb when touching one and the way ahead is a wall
    const onVine = tv.at(p.x, p.y - 11) === T.VINE || tv.at(p.x, p.y - 4) === T.VINE;
    const vineAhead = tv.at(front + dir * 6, p.y - 8) === T.VINE;
    const wallAhead = tv.solid(front + dir * 5, feet - 4) || tv.solid(front + dir * 5, feet - 18);
    if (p.state === 'climb') {
      out.moveY = -1;
      out.moveX = dir;
      return;
    }
    if (onVine && (tv.solid(front + dir * 6, feet - 8) || vineAhead)) {
      out.moveY = -1;
      return;
    }
    if (vineAhead && p.grounded) return; // walk into the vine
    if (p.grounded) {
      // tunnel: solid at head height but open at the feet -> slide
      const hx = front + dir * 10;
      const lowCeil = tv.solid(hx, feet - 20) && !tv.solid(hx, feet - 6) && !tv.solid(hx, feet - 12);
      if (lowCeil && Math.abs(p.vx) < 0.3 && p.state !== 'slide' && !this.retreat && !tv.standable(hx, feet - 14)) this.retreat = { x: p.x - dir * 44, until: frame + 50 };
      if (lowCeil && Math.abs(p.vx) > 0.9 && p.state !== 'slide' && frame >= this.slideUntil) {
        out.moveY = this.downPrev ? 0 : 1;
        this.slideUntil = frame + 8;
        return;
      }
      // a rockfall: the Stonebreaker cuts through it
      const rockAhead = tv.at(front + dir * 12, feet - 8) === T.ROCK || tv.at(front + dir * 12, feet - 20) === T.ROCK;
      if (rockAhead && this.keys.has('stonebreaker')) {
        const rx = front + dir * 12;
        if (p.slashReady && frame - this.lastSlash >= 8) {
          out.slash = this.aim(p.x, p.y - 14, rx, feet - 10);
          this.lastSlash = frame;
        }
        if (tv.solid(front + dir * 3, feet - 8)) out.moveX = 0;
        this.bestXFrame = frame;
        return;
      }
      // a barricade or a cracked wall in the way: cut it down
      const cutAhead = [6, 14, 24].find((d) => CUTTABLE.has(tv.at(front + dir * d, feet - 8)) || CUTTABLE.has(tv.at(front + dir * d, feet - 22)));
      if (cutAhead && !tv.solid(front + dir * 3, feet - 8) || cutAhead === 6) {
        if (p.slashReady && frame - this.lastSlash >= 9) {
          out.slash = this.aim(p.x, p.y - 14, front + dir * (cutAhead + 2), feet - 12);
          this.lastSlash = frame;
        }
        if (cutAhead === 6) out.moveX = 0;
        this.bestXFrame = frame;
        return;
      }
      // on a lift, raft or cart that's still going: stay in the middle of it
      const on = tv.moverAt(p.x, feet);
      if (on && on.ride && (on.wait || Math.abs(on.vx) + Math.abs(on.vy) > 0.05)) {
        if (this.tx != null && this.tx > on.x && this.tx < on.x + on.w) return; // someone aboard to fight
        const mid = on.x + on.w / 2;
        out.moveX = Math.abs(mid - p.x) > 5 ? Math.sign(mid - p.x) : 0;
        this.bestXFrame = frame;
        return;
      }
      // on a windmill sail beside the wall: ride on round to the top
      if (on && on.orbit && wallAhead && tv.solid(front + dir * 5, feet - 56)) {
        const mid = on.x + on.w / 2;
        out.moveX = Math.abs(mid - p.x) > 4 ? Math.sign(mid - p.x) : 0;
        this.bestXFrame = frame;
        return;
      }
      // a steam vent under a wall too tall to jump: stand on it and wait
      if (wallAhead) {
        for (let d = -20; d <= 12; d += 4) {
          if (tv.at(p.x + d, feet + 4) !== T.GEYSER || !tv.solid(front + dir * 5, feet - 60)) continue;
          const vx = Math.floor((p.x + d) / TS) * TS + 8;
          out.moveX = Math.abs(vx - p.x) > 3 ? Math.sign(vx - p.x) : 0;
          this.bestXFrame = frame;
          return;
        }
      }
      // an updraft column in front of a tall wall: walk into it and ride it up
      if (this.keys.has('galeSheath') && (tv.at(front + dir * 8, feet - 8) === T.UPDRAFT || tv.at(p.x, feet - 8) === T.UPDRAFT)) return;
      if (wallAhead && p.state !== 'slide') {
        if (tv.at(front + dir * 5, feet - 10) === T.BARK || tv.at(front + dir * 5, feet - 20) === T.BARK) {
          this.press(out, 18);
          return;
        }
        // climbable step? count wall height in tiles
        const tx = Math.floor((front + dir * 5) / TS);
        let ty = Math.floor((feet - 1) / TS), hgt = 0;
        while (hgt < 6 && tv.solid(tx * TS + 8, ty * TS + 8)) { hgt++; ty--; }
        // the boots: leap, or look for a way up
        if (hgt > 3 && this.keys.has('cloudbreaker')) {
          if (!this.startRoute(p, tv, dir, frame) && frame - this.lastJump > 30) this.press(out, 34);
          return;
        }
        if (hgt <= 3) this.press(out, 18);
        else if (hgt <= 5 && this.keys.has('galeSheath') && frame - this.lastJump > 20) {
          // too tall for one jump: jump, then air jump past the top of the first
          this.press(out, 18);
          this.airPlan = { dir, t: frame };
        } else if (!this.retreat) {
          // too tall: is there a springboard behind us?
          const row = Math.floor((feet + 2) / TS);
          for (let k = 1; k <= 10; k++) {
            const bx = Math.floor(p.x / TS) - dir * k;
            if (tv.tile(bx, row) === T.SPRING || tv.tile(bx, row - 1) === T.SPRING) {
              this.retreat = { x: (bx - dir * 3) * TS + 8, until: frame + 180 };
              break;
            }
          }
        }
        return;
      }
      // riding a moving ledge: stay near its middle until a landing is in range
      const ride = tv.moverAt(p.x, feet);
      // a rotting drift platform won't wait: hop on as soon as anything is in range
      if (ride && ride.drift && ride.stand > 20) {
        for (let d = 24; d <= 72; d += 8) {
          const lx = p.x + dir * d;
          if (lx >= ride.x && lx <= ride.x + ride.w) continue;
          for (let up = -32; up <= 16; up += 8) {
            if (tv.standable(lx, feet + up + 2) && !tv.standable(lx, feet + up - 6)) {
              this.press(out, 18);
              const mi = tv.movers.findIndex((m) => m !== ride && lx >= m.x - 8 && lx <= m.x + m.w + 8);
              if (mi >= 0) this.steer = { mi, t: frame };
              return;
            }
          }
        }
      }
      if (ride && ride.kind === 'mover' && !ride.drift) {
        let land = false;
        const edge = Math.max(0, dir > 0 ? ride.x + ride.w - p.x : p.x - ride.x);
        for (let d = edge > 40 ? Math.ceil(edge) + 4 : 24; d <= Math.max(64, edge + (ride.w > 80 ? 66 : 40)); d += 8) {
          const lx = p.x + dir * d;
          if (lx >= ride.x && lx <= ride.x + ride.w) continue;
          for (let up = -32; up <= 8; up += 8) if (tv.standable(lx, feet + up + 2, ride.orbit) && !tv.standable(lx, feet + up - 6)) land = true;
        }
        if (!land && ride.ride && this.tx != null && this.tx > ride.x && this.tx < ride.x + ride.w) return;
        if (!land && this.keys.has('cloudbreaker') && this.startRoute(p, tv, dir, frame)) return;
        // solid ground a few blocks below the far end: just walk off
        if (!land && !ride.ride && !ride.orbit) for (let k = 1; k <= 5; k++) if (tv.standable(p.x + dir * (edge + 14), feet + k * TS + 2)) { out.moveX = dir; return; }
        if (!land) {
          const mid = ride.x + ride.w / 2;
          out.moveX = Math.abs(mid - p.x) > 4 ? Math.sign(mid - p.x) : 0;
          this.bestXFrame = frame;
          return;
        }
      }
      // gap ahead? look for footing below the next few pixels
      const probe = front + dir * (4 + Math.abs(p.vx) * this.lead);
      if (!tv.standable(probe, feet + 2)) {
        let drop = 0;
        for (let k = 1; k <= 20; k++) if (tv.standable(probe, feet + k * TS - 2)) { drop = k; break; }
        // is there a landing across within jump range?
        let across = false, landD = 99, landUp = 0;
        for (let d = 16; d <= 80; d += 8) {
          for (let up = -40; up <= 24; up += 8) {
            if (tv.standable(p.x + dir * d, feet + up + 2) && !tv.standable(p.x + dir * d, feet + up - 6)) { across = true; landD = d; landUp = up; break; }
          }
          if (across) break;
        }
        const onLedge = !!tv.moverAt(p.x, feet);
        const spring = tv.at(probe, feet + TS - 2) === T.SPRING || tv.at(probe + dir * 12, feet + TS - 2) === T.SPRING;
        // blinking platforms ahead that aren't safe yet: wait at the edge for the beat
        if (!across) {
          let blink = false;
          for (let d = 8; d <= 64 && !blink; d += 8) for (let up = -32; up <= 24; up += 8) if (tv.blinker(p.x + dir * d, feet + up + 2)) { blink = true; break; }
          if (blink) {
            out.moveX = 0;
            this.bestXFrame = frame;
            return;
          }
        }
        // a gust about to blow across the gap: wait for the calm (a tailwind is fine)
        const gust = this.gustAhead(p, dir, frame);
        if (gust) {
          // lean into it, or it blows us off the ledge
          if (!this.hold || frame - this.hold.t > 30) this.hold = { x: p.x, t: frame };
          this.hold.t = frame;
          out.moveX = Math.abs(this.hold.x - p.x) > 3 ? Math.sign(this.hold.x - p.x) : 0;
          this.bestXFrame = frame;
          return;
        }
        // a rope over the pit: jump for it when the swing will meet us
        if ((!across || landD > 56) && drop === 0) {
          const rp = this.ropeAhead(p, dir, frame);
          if (rp) {
            if (rp.go) {
              this.press(out, 18);
              this.ropePlan = { i: rp.i, t: frame };
            } else {
              out.moveX = Math.abs(rp.wait - p.x) > 4 ? Math.sign(rp.wait - p.x) : 0;
              this.bestXFrame = frame;
            }
            return;
          }
        }
        if ((!across || (landUp < -8 && landD > 44)) && drop === 0 && this.keys.has('cloudbreaker') && !tv.movers.some((m) => m.ride && Math.abs(m.x - p.x) < 160) && this.startRoute(p, tv, dir, frame)) { out.moveX = 0; return; }
        // too wide for one jump but in reach of two: jump, then air jump past the apex
        if (!across && drop === 0 && (this.obs.player.airJumps > 0 || this.keys.has('galeSheath'))) {
          let far = false;
          // (fixed ground only: a moving ledge in the gap is ridden, below)
          for (let d = 80; d <= 136; d += 8) for (let up = -24; up <= 24; up += 8) if (tv.standable(p.x + dir * d, feet + up + 2, true) && !tv.standable(p.x + dir * d, feet + up - 6, true)) far = true;
          if (far) {
            if (Math.abs(p.vx) < 1.6 && !this.retreat) {
              this.retreat = { x: p.x - dir * 40, until: frame + 60 };
              out.moveX = -dir;
            } else {
              this.press(out, 18);
              this.airPlan = { dir, t: frame };
            }
            return;
          }
        }
        // a moving ledge in the gap: wait at the edge until it comes close
        if (!across && drop === 0) {
          const mine = tv.moverAt(p.x, feet);
          const mv = tv.movers.find((m) => m !== mine && m.kind === 'mover' && Math.abs(m.y - feet) < (m.ride || m.orbit ? 190 : 40) && (dir > 0 ? m.x + m.w > p.x && m.x - p.x < 200 : m.x < p.x && p.x - (m.x + m.w) < 200));
          if (mv) {
            const near = dir > 0 ? mv.x - front : front - (mv.x + mv.w);
            const still = mine && !mine.ride && mine.w > 80; // a broad back: walk to its end, then jump across
            if (still && near >= 60) out.moveX = dir;
            else if (near < (still ? 60 : 10) && near > -mv.w + 12 && Math.abs(mv.y - feet) < 40) this.press(out, 18);
            else out.moveX = 0;
            this.bestXFrame = frame; // waiting, not stuck
            return;
          }
          // too wide to jump: run-up, jump and Dash-Slice at the top of the arc
          const o = this.obs;
          const di = o.actives ? o.actives.indexOf('dashSlice') : -1;
          if (di >= 0) {
            let far = false;
            for (let d = 80; d <= 168; d += 8) if (tv.standable(p.x + dir * d, feet + 2) && !tv.standable(p.x + dir * d, feet - 6)) { far = true; break; }
            if (far) {
              if (Math.abs(p.vx) < 1.6 && !this.retreat) {
                this.retreat = { x: p.x - dir * 40, until: frame + 60 };
                out.moveX = -dir;
              } else if (o.cooldowns[di] <= 0) {
                this.press(out, 18);
                this.dashPlan = { dir, idx: di, t: frame };
              } else out.moveX = 0;
              return;
            }
          }
        }
        // a deep drop onto solid ground: just step off (a jump would carry us past it)
        if (drop >= 6 && !across) return;
        if ((drop === 0 || drop > 3 || across) && !spring) {
          if (drop === 0 && Math.abs(p.vx) < 1.4 && !this.retreat && !onLedge && landD > 40 && !this.chased) {
            // standing start at a real gap: back up for a run-up first
            // (only as far as the ground goes)
            let back = 0;
            while (back < 40 && tv.standable(p.x - dir * (back + 10), feet + 2)) back += 4;
            if (back >= 12) {
              this.retreat = { x: p.x - dir * back, until: frame + 60 };
              out.moveX = -dir;
            } else this.press(out, 18);
          } else if (this.rand() > this.mistake * 0.3) {
            this.press(out, 18);
            // a narrow ledge (crumbles, stacks): plan to come down on its middle, not past it
            if (across) {
              let lw = 0;
              const ly = (() => { for (let up = -40; up <= 24; up += 8) if (tv.standable(p.x + dir * landD, feet + up + 2) && !tv.standable(p.x + dir * landD, feet + up - 6)) return feet + up + 2; return feet + 2; })();
              while (lw < 80 && tv.standable(p.x + dir * (landD + lw), ly)) lw += 4;
              if (lw < 56) this.land = { x: p.x + dir * (landD + lw / 2 - 2), dir, t: frame };
            }
            // jumping at a small moving/sinking ledge: steer onto it in the air
            const lx = p.x + dir * landD;
            const from = tv.moverAt(p.x, feet);
            const mi = tv.movers.findIndex((m) => m !== from && lx >= m.x - 8 && lx <= m.x + m.w + 8 && Math.abs(m.y - feet) < 48);
            if (mi >= 0 && across) this.steer = { mi, t: frame };
          }
        }
      }
      // spring under us: hold toward the ledge
    } else {
      // airborne: wall jump on bark
      if (p.wallDir === dir && p.vy > 0.2 && frame - this.lastJump > 6) this.press(out, 18);
      // dropping into a pit with an air jump left: spend it (a player would)
      // (only once we've sunk below the ledge we left, so planned jumps aren't spoiled)
      else if (p.vy > 1.5 && (p.airJumps || 0) > 0 && !(p.rope >= 0) && frame - this.lastJump > 8 && !this.airPlan && !(this.ropePlan && frame - this.ropePlan.t < 70) && p.y > (this.groundY ?? p.y) + 24 && this.pitBelow(tv, p)) this.press(out, 18);
    }
  }

  // nothing to land on straight below (or just ahead) for the next 12 tiles
  // A slash right after a jump is the Back-flip Slam: it flips us backwards
  // and locks the sword for a moment. Like a player who knows the combo, the
  // bot doesn't slash in that window unless it means to.
  slamRisk(p) {
    return !p.grounded && (p.jumpAge ?? 99) <= 15 && !(p.rope >= 0);
  }

  pitBelow(tv, p) {
    for (let dy = 0; dy <= 12 * TS; dy += 8) {
      for (const dx of [-6, 0, 6, 20]) if (tv.standable(p.x + dx * Math.sign(p.vx || 1), p.y + dy)) return false;
    }
    return true;
  }

  // steer onto a narrow landing once we're coming down
  landStep(out, p, frame) {
    const l = this.land;
    if (frame - l.t > 70 || (p.grounded && frame - l.t > 4)) { this.land = null; return; }
    if (p.vy < -1) return; // still rising: keep going
    const dx = l.x - p.x;
    out.moveX = Math.abs(dx) > 5 ? Math.sign(dx) : 0;
  }

  // second jump of a double jump: once we're past the top of the first
  airStep(out, p, frame) {
    const a = this.airPlan;
    out.moveX = a.dir;
    if (!p.grounded && p.vy > 0.4 && frame - a.t > 6) {
      out.jump = true;
      out.jumpHeld = true;
      this.jumpUntil = frame + 18;
      this.airPlan = null;
    }
    if (frame - a.t > 70 || (p.grounded && frame - a.t > 6)) this.airPlan = null;
  }

  gustAhead(p, dir, frame) {
    const winds = (this.obs.hazards && this.obs.hazards.winds) || [];
    for (const z of winds) {
      if (z.dir === dir) continue;
      const x0 = z.x, x1 = z.x + z.w;
      const near = dir > 0 ? x1 > p.x && x0 < p.x + 90 : x0 < p.x && x1 > p.x - 90;
      if (!near || Math.abs(z.y - p.y) > 120) continue;
      // blowing now, or about to (the dust starts to stir)
      const t = (frame + z.phase) % z.period;
      if (t < z.on || t > z.period - 40) return z;
    }
    return null;
  }

  // A rope ahead within reach: { i, go } or { i, wait: x } to hold position.
  ropeAhead(p, dir, frame) {
    const ropes = (this.obs.hazards && this.obs.hazards.ropes) || [];
    let best = null;
    ropes.forEach((r, i) => {
      const dx = (r.ax - p.x) * dir;
      if (dx < 8 || dx > 200 || Math.abs(r.ay + r.len - p.y) > 120) return;
      if (!best || dx < best.dx) best = { r, i, dx };
    });
    if (!best) return null;
    const { r, i } = best;
    // Fly a jump arc forward and see if our hands meet the rope's lower half
    // somewhere along it (a player reads the swing the same way).
    const run = p.runMax || 1.9, jv = p.jumpV || 5.4;
    let go = false;
    let x = p.x, v = Math.abs(p.vx), vy = -jv, y = p.y;
    for (let t = 1; t <= 44 && !go; t++) {
      v = Math.min(run, v + 0.24);
      x += v * dir;
      vy += 0.3;
      y += vy;
      if (t < 5) continue;
      const hx = x, hy = y - (p.h || 24) + 3;
      // the sim grabs within 9 x 12 px of the rope's lower half; keep a little margin
      for (let k = 0.5; k <= 1.001; k += 0.1) {
        const q = ropeAt(r, frame + t + 1, k);
        if (Math.abs(q.x - hx) < 8 && Math.abs(q.y - hy) < 11) { go = true; break; }
      }
    }
    // stand at the edge while we wait (a player would too); don't wait forever
    // (the wait is per rope: an old wait at another rope doesn't count)
    if (go) { this.ropeWait = null; return { i, go: true }; }
    if (!this.ropeWait || this.ropeWait.i !== i || frame - this.ropeWait.t > 600) this.ropeWait = { i, t: frame };
    if (frame - this.ropeWait.t > 420) return null;
    return { i, wait: p.x };
  }

  // Let go on the forward swing, near the top, if there's footing or another rope ahead.
  ropeStep(out, p, frame, dir) {
    const ropes = (this.obs.hazards && this.obs.hazards.ropes) || [];
    const r = ropes[p.rope];
    out.moveX = dir;
    this.bestXFrame = frame;
    if (!r) { this.press(out, 18); return; }
    const now = ropeAt(r, frame), next = ropeAt(r, frame + 1);
    const forward = (next.x - now.x) * dir > 0;
    const high = now.a * dir > r.amp * 0.45;
    const other = ropes.some((q, k) => k !== p.rope && (q.ax - r.ax) * dir > 0 && (q.ax - r.ax) * dir < 140);
    if (forward && high || (other && forward && now.a * dir > r.amp * 0.2)) {
      if (frame - this.lastJump > 10) this.press(out, 18);
    }
  }

  // after the jump: select the Dash-Slice, then fire it near the apex
  dashStep(out, p, frame) {
    const d = this.dashPlan;
    const o = this.obs;
    out.moveX = d.dir;
    if (o.selected !== d.idx) out.specialCycle = 1;
    else if (!p.grounded && p.vy > -1.2) {
      out.special = true;
      this.dashPlan = null;
    }
    if (frame - d.t > 60 || (p.grounded && frame - d.t > 6)) this.dashPlan = null;
  }

  steerStep(out, p, frame, tv) {
    const st = this.steer;
    const m = tv && tv.movers[st.mi];
    if (!m || frame - st.t > 70 || (p.grounded && frame - st.t > 4)) { this.steer = null; return; }
    const dx = m.x + m.w / 2 - p.x;
    out.moveX = Math.abs(dx) > 3 ? Math.sign(dx) : 0;
  }

  press(out, hold) {
    // with the boots on, jump held for longer than this is a leap
    if (hold < 30 && this.keys && this.keys.has('cloudbreaker')) hold = Math.min(hold, 11);
    if (this.jumpPrev) return; // need a fresh press
    out.jump = true;
    this.jumpUntil = this.frame + hold;
    this.lastJump = this.frame;
  }

  aim(sx, sy, tx, ty) {
    const a = Math.atan2(ty - sy, tx - sx) + (this.rand() * 2 - 1) * this.aimErr;
    const d = Math.hypot(tx - sx, ty - sy);
    return { x: sx + Math.cos(a) * d, y: sy + Math.sin(a) * d };
  }

  finish(out, p) {
    if (this.frame < this.jumpUntil) out.jumpHeld = true;
    if (out.jump) out.jumpHeld = true;
    this.downPrev = out.moveY > 0.5;
    this.jumpPrev = out.jump;
    void p;
    return out;
  }
}

Object.assign(BotPolicy.prototype, maceBot, spearBot);

// Turn a policy action into a sim ActionFrame (headless runs).
export function toFrame(a) {
  return {
    moveX: a.moveX, moveY: a.moveY, jump: a.jump, jumpHeld: a.jumpHeld,
    slash: !!a.slash, slashHeld: !!a.slashHeld, aim: a.slash ? { x: a.slash.x, y: a.slash.y } : null, aimAngle: null, swipe: null,
    parry: a.parry, parryHeld: a.parry, special: a.special, specialCycle: a.specialCycle || 0, selector: false,
    gear: false, pause: false, item: a.item || 0, interact: !!a.interact, itemCycle: 0,
  };
}
