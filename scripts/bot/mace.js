// The mace half of the bot (M11): what a player learns on the first few levels.
// Leap, hang above the fruit, drop, hold jump on the bounce, do it again; and
// find a way up a wall that is too tall for a jump. Mixed into BotPolicy.
import { T } from '../../src/game/sim/level.js';

const TS = 16;
const LEAP = 34; // frames jump is held for a leap of the Cloudbreaker Boots
const UP = 8, OVER = 6; // blocks a leap surely makes, up and across
const BOUNCY = new Set(['spray-windup', 'dizzy', 'recover', 'stagger', 'idle']);

export const maceBot = {
  // Free air over our head, in tiles.
  headroom(tv, x, y, max = 9) {
    for (let k = 2; k <= max; k++) if (tv.solid(x - 5, y - k * TS + 8) || tv.solid(x + 5, y - k * TS + 8)) return k - 2;
    return max;
  },

  // A floor between us (or the top of our leap) and something below: a drop
  // would only hit the floor.
  covered(tv, p, f) {
    for (let y = Math.ceil((p.y + 2) / TS) * TS - (p.grounded ? 9 * TS : 0); y < f.y - 8; y += TS) if (tv.standable(f.x, y + 2, true)) return true;
    return false;
  },

  // Returns true when it has decided the whole frame.
  maceStep(out, p, obs, tv, fruits, frame) {
    if (this.route) { if (this.routeStep(out, p, tv, frame)) return true; }
    if (p.state === 'climb' || p.state === 'rope') return false;
    const reach = obs.reach || 34, sy = p.y - 14;
    // the nearest fruit worth jumping on
    let t = null, best = 1e9;
    for (const f of fruits) {
      const dx = f.x - p.x, dy = f.y - p.y;
      if ((!f.boss && (dx < -70 || dx > 150)) || (!f.boss && (dy < -40 || dy > 260))) continue;
      if (!f.boss && dy > 24 && this.covered(tv, p, f)) continue;
      const d = Math.abs(dx) + Math.max(0, dy) * 0.3;
      if (d < best) { best = d; t = f; }
    }
    if (!p.grounded) {
      if (!t || this.airPlan || this.steer || (this.land && !this.hunt)) return false;
      const dx = t.x + t.vx * 8 - p.x, above = t.y - t.r * 2 - p.y;
      if (above > -6) {
        // over it: hang, line up, and come down on it
        out.moveX = Math.abs(dx) > 5 ? Math.sign(dx) : 0;
        const pit = this.pitBelow(tv, p);
        if (pit && !t.boss && Math.abs(dx) > 40) return false;
        out.jumpHeld = p.vy < 1.3;
        if (p.vy > 0.6 && Math.abs(dx) < t.r + 5 && p.slashReady && p.state === 'normal') {
          if ((p.fall || 0) + above / TS >= 3 && this.rand() > this.mistake * 0.25) { out.moveY = 1; out.slash = { x: p.x + 1, y: p.y + 40 }; this.lastSlash = frame; this.jumpUntil = -1; }
          else if (above < reach - 8) { out.slash = this.aim(p.x, sy, t.x, t.y - t.r); this.lastSlash = frame; }
        }
        return true;
      }
      if (Math.hypot(t.x - p.x, t.y - t.r - sy) - t.r < reach - 2 && p.slashReady && p.vy > 0) { out.slash = this.aim(p.x, sy, t.x, t.y - t.r); this.lastSlash = frame; }
      return this.hunt && frame - this.hunt < 90 ? (out.moveX = Math.abs(dx) > 5 ? Math.sign(dx) : 0, true) : false;
    }
    this.hunt = 0;
    if (!t || p.state !== 'normal') return false;
    // the boss went up: after him
    if (t.boss && t.y < p.y - 60 && t.state !== 'climb-air' && this.startRoute(p, tv, Math.sign(t.x - p.x) || 1, frame, { x: Math.floor(t.x / TS), y: Math.round(t.y / TS) })) return this.routeStep(out, p, tv, frame);
    const dx = t.x - p.x, adx = Math.abs(dx);
    // a flying one: get above it first
    if (t.boss && t.flying && p.y > t.y - t.r * 2 - 30) {
      if (this.startRoute(p, tv, Math.sign(dx) || 1, frame, { x: Math.floor(t.x / TS), y: Math.floor((t.y - t.r * 2 - 30) / TS), over: true })) return this.routeStep(out, p, tv, frame);
    }
    // just landed beside it: the Ground Ring
    if ((p.landAge ?? 99) <= 12 && p.landFall >= 2.6 && adx < 60 && Math.abs(t.y - p.y) < 30 && p.slashReady && this.rand() > this.mistake) {
      out.slash = { x: p.x + Math.sign(dx || 1) * 30, y: sy };
      this.lastSlash = frame;
      return true;
    }
    if (this.chased || !this.keys || !this.keys.has('cloudbreaker')) return false;
    if (adx < 100 && t.y - p.y > -40 && this.headroom(tv, p.x, p.y) >= 5 && this.headroom(tv, p.x + dx * 0.6, p.y) >= 5 && frame - this.lastJump > 24) {
      // up: straight away if it is winding up, else after a human's pause
      if (BOUNCY.has(t.state) || t.boss || this.reacted('m' + t.id + ':' + Math.floor(frame / 90), frame)) {
        this.press(out, LEAP);
        this.hunt = frame;
      }
      out.moveX = adx > 30 ? Math.sign(dx) : 0;
      return true;
    }
    if (t.boss && adx > 90) { out.moveX = Math.sign(dx); return true; }
    return false;
  },

  // ---------- finding a way ----------
  // Places to stand in view, joined by jumps and leaps; the shortest way on.
  findRoute(p, tv, dir, goal = null) {
    const cx = Math.floor(p.x / TS), cy = Math.round(p.y / TS);
    const ledge = (x, y) => tv.movers.some((m) => m.kind === 'mover' && x * TS + 8 >= m.x && x * TS + 8 <= m.x + m.w && Math.abs(m.y - y * TS) <= 8);
    const stand = (x, y) => (tv.standable(x * TS + 8, y * TS + 2, true) || ledge(x, y)) && !tv.solid(x * TS + 8, y * TS - 8) && !tv.solid(x * TS + 8, y * TS - 24);
    const free = (x, y) => !tv.solid(x * TS + 8, y * TS + 8);
    const way = (x0, y0, x1, y1) => {
      const top = Math.min(y0, y1) - 2;
      for (let y = y0 - 1; y >= top; y--) if (!free(x0, y)) return false;
      for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = top; y < top + 2; y++) if (!free(x, y)) return false;
      for (let y = y1 - 1; y >= top; y--) if (!free(x1, y)) return false;
      return true;
    };
    const key = (x, y) => x * 1000 + y;
    let start = null;
    for (const d of [0, -1, 1]) if (stand(cx + d, cy)) { start = [cx + d, cy]; break; }
    if (!start) return null;
    const from = new Map([[key(...start), null]]), q = [start];
    let end = null;
    for (let i = 0; i < q.length && !end && i < 1500; i++) {
      const [x, y] = q[i];
      if (goal) { if (Math.abs(x - goal.x) <= (goal.over ? 9 : 6) && (goal.over ? y <= goal.y : Math.abs(y - goal.y) <= 1)) { end = [x, y]; break; } } else if ((x - cx) * dir >= 9 || ((x - cx) * dir >= 3 && y < cy - 8)) { end = [x, y]; break; }
      const next = [];
      for (const s of [dir, -dir]) if (stand(x + s, y)) next.push([x + s, y]);
      for (let dy = -UP; dy <= 14; dy++) for (let dx = -OVER; dx <= OVER; dx++) {
        if (!dx && !dy || (dy === 0 && Math.abs(dx) === 1)) continue;
        if (dy < -6 && Math.abs(dx) > 4 || dy < -3 && Math.abs(dx) > 5) continue;
        const nx = x + dx, ny = y + dy;
        if (Math.abs(nx - cx) > 22 || from.has(key(nx, ny)) || !stand(nx, ny) || !way(x, y, nx, ny)) continue;
        next.push([nx, ny]);
      }
      for (const n of next) if (!from.has(key(...n))) { from.set(key(...n), [x, y]); q.push(n); }
    }
    if (!end) return null;
    const list = [];
    for (let c = end; c; c = from.get(key(...c))) list.unshift(c);
    // walking steps run together
    return list.filter((c, i) => i > 0 && !(list[i + 1] && c[1] === list[i - 1][1] && Math.abs(c[0] - list[i - 1][0]) === 1 && list[i + 1][1] === c[1] && list[i + 1][0] - c[0] === c[0] - list[i - 1][0]));
  },
  startRoute(p, tv, dir, frame, goal = null) {
    if (frame - (this.routeT || -99) < 40) return !!this.route;
    this.routeT = frame;
    const list = this.findRoute(p, tv, dir, goal);
    // a place on something that moves goes with it
    for (const c of list || []) {
      const mi = tv.movers.findIndex((m) => c[0] * TS + 8 >= m.x - 8 && c[0] * TS + 8 <= m.x + m.w + 8 && Math.abs(c[1] * TS - m.y) < 14);
      if (mi >= 0 && !tv.solid(c[0] * TS + 8, c[1] * TS + 4)) c.mi = mi;
    }
    this.route = list && list.length ? { list, i: 0, t: frame, air: false } : null;
    return !!this.route;
  },
  routeStep(out, p, tv, frame) {
    const R = this.route, [tx, ty] = R.list[R.i], m = tv.movers[R.list[R.i].mi], gx = m ? m.x + m.w / 2 : tx * TS + 8, gy = m ? m.y : ty * TS, dx = gx - p.x;
    if (frame - R.t > 200 || p.state === 'climb' || p.state === 'rope') { this.route = null; return false; }
    this.bestXFrame = frame;
    if (p.grounded && !this.jumpPrev) {
      if (Math.abs(p.y - gy) < 6 && Math.abs(dx) < 7) {
        R.t = frame;
        if (++R.i >= R.list.length) { this.route = null; return false; }
        return this.routeStep(out, p, tv, frame);
      }
      R.air = false;
      const flat = Math.abs(p.y - gy) < 6 && this.floorTo(tv, p.x, gx, p.y);
      if (flat || (gy > p.y + 6 && Math.abs(dx) > 7 && Math.abs(dx) < 30)) { out.moveX = Math.sign(dx); return true; }
      // off the ground: a jump will do for three blocks
      const up = (p.y - gy) / TS, leap = up > 2.6 || Math.abs(dx) > 62;
      if (gy > p.y + 6 && Math.abs(dx) <= 7) { out.moveX = Math.sign(dx) || 1; return true; }
      if (frame - this.lastJump > 8) this.press(out, leap ? LEAP : 11);
      R.air = true;
    }
    // in the air: up first, over once there is room
    const clear = p.y < gy + 2 || !tv.solid(p.x + Math.sign(dx) * 12, p.y - 4);
    out.moveX = Math.abs(dx) > 4 && clear ? Math.sign(dx) : 0;
    return true;
  },
  floorTo(tv, x0, x1, y) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x += 8) if (!tv.standable(x, y + 2) || tv.solid(x, y - 8)) return false;
    return true;
  },
};
