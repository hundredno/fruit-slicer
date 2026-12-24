// Act 4-6 additions to the pattern library (M6): shuriken, snowballs, icicle
// rain, lightning strikes, bubble shields, blight waves, tendrils and blinks;
// plus the act bosses (Frost Melon Matriarch, Thunder Jackfruit Oni, the
// Rotten Heart) and the second and third rival duels. Same contract as
// boss.js: start(w, f) picks the first state, step(w, f, c) advances it.
import { physics, setState, windup, lob, pool } from './fruitCore.js';
import { TS } from './level.js';

// Floor height under x, searching down from y (for strike markers).
export function floorY(w, x, y) {
  const L = w.level;
  let gy = y;
  for (let i = 0; i < 20 && !L.solidAt(x, gy + 1); i++) gy += 8;
  return Math.floor((gy + 1) / TS) * TS;
}
// Highest open point above (x, y), at most `up` px (icicles start under ceilings).
function skyY(w, x, y, up) {
  const L = w.level;
  let sy = y;
  while (sy > y - up && !L.solidAt(x, sy - 8)) sy -= 8;
  return sy;
}
// Targets around the player: n strikes spaced `gap` apart, clamped to the arena.
function spreadTargets(w, f, n, gap) {
  const p = w.player;
  const lead = n === 1 ? p.vx * 14 : 0;
  const out = [];
  for (let i = 0; i < n; i++) out.push(p.x + lead + (i - (n - 1) / 2) * gap + (n > 1 ? w.rng.range(-6, 6) : 0));
  const a = w.arena;
  if (a && w.bossActive) return out.map((x) => Math.max((a.x0 + 1.5) * TS, Math.min((a.x1 - 1.5) * TS, x)));
  return out;
}
const strikeCount = (f, base) => (f.boss ? (f.phase >= 3 ? base + 2 : f.phase >= 2 ? base + 1 : base) : 1);

export const PATTERNS456 = {
  // A thrown star (fruit) or a fan of them (captains). Parry them back.
  shuriken: {
    start(w, f) {
      setState(f, 'star-windup', windup(f, f.boss ? 24 : 30));
      w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: f.boss });
    },
    step(w, f) {
      if (f.state !== 'star-windup') return;
      f.vx *= 0.8;
      if (f.flying) f.vy *= 0.85;
      f.facing = Math.sign(w.player.x - f.x) || f.facing;
      if (f.t > 0) return;
      const p = w.player;
      const n = f.boss ? (f.phase >= 2 ? 5 : 3) : 1;
      const cx = f.x, cy = f.y - f.r;
      const a = Math.atan2(p.y - 12 - cy, p.x - cx);
      for (let i = 0; i < n; i++) {
        const da = (i - (n - 1) / 2) * 0.2;
        w.spawnProjectile({ type: 'shuriken', x: cx, y: cy, vx: Math.cos(a + da) * 3.3, vy: Math.sin(a + da) * 3.3, r: 3, dmg: f.def.star || 11, owner: 'fruit', life: 150, src: f.id });
      }
      w.emit('throw', { x: cx, y: cy });
      setState(f, 'recover', f.boss ? 36 : 80);
    },
  },
  // Rolling snowballs along the floor (they fall off ledges). Jump them.
  snowball: {
    start(w, f) {
      f.balls = f.boss ? (f.phase >= 2 ? 3 : 2) : 1;
      setState(f, 'snow-windup', windup(f, 32));
      w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: f.boss });
    },
    step(w, f, c) {
      if (f.state !== 'snow-windup') return;
      f.vx *= 0.8;
      f.facing = Math.sign(w.player.x - f.x) || f.facing;
      if (f.t > 0) return;
      const big = f.boss ? 8 : 6;
      w.spawnProjectile({ type: 'snowball', x: f.x + f.facing * (f.r + 4), y: f.y - big, vx: f.facing * (f.boss ? 2.8 : 2.4) * c.speed, vy: 0, r: big, h: big * 2, dmg: f.def.snowball || 12, owner: 'fruit', life: 260, src: f.id, ground: true, spin: 0 });
      w.emit('thud', { x: f.x + f.facing * f.r, y: f.y - 4 });
      f.balls--;
      if (f.balls > 0) setState(f, 'snow-windup', windup(f, 22));
      else setState(f, 'recover', f.boss ? 40 : 90);
    },
  },
  // Icicles drop where marked: step out from under the shadows.
  icicles: {
    start(w, f) {
      f.targets = spreadTargets(w, f, strikeCount(f, 3), 44);
      setState(f, 'icicle-windup', windup(f, f.boss ? 32 : 38));
      for (const x of f.targets) w.emit('icicleWarn', { x, y: floorY(w, x, w.player.y - 8), t: f.t + 30 });
      w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: f.boss });
    },
    step(w, f) {
      if (f.state !== 'icicle-windup') return;
      f.vx *= 0.8;
      if (f.flying) f.vy *= 0.85;
      if (f.t > 0) return;
      const p = w.player;
      for (const x of f.targets) {
        const y = skyY(w, x, p.y - 30, 120);
        w.spawnProjectile({ type: 'icicle', x, y, vx: 0, vy: 1.5, g: 0.22, r: 3, h: 12, dmg: f.def.icicle || 12, owner: 'fruit', life: 120, src: f.id, el: 'frost' });
      }
      w.emit('freeze', { x: f.x, y: f.y - f.r, r: f.r });
      setState(f, 'recover', f.boss ? 34 : 100);
    },
  },
  // Lightning: a crackle marks the spot, then a bolt from the sky. Can't be parried.
  bolt: {
    start(w, f) {
      f.targets = spreadTargets(w, f, strikeCount(f, 1) + (f.boss ? 1 : 0), 56);
      setState(f, 'bolt-windup', windup(f, f.boss ? 40 : 46));
      for (const x of f.targets) w.emit('boltWarn', { x, y: floorY(w, x, w.player.y - 8), t: f.t });
      w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: f.boss });
    },
    step(w, f) {
      if (f.state !== 'bolt-windup') return;
      f.vx *= 0.8;
      if (f.flying) f.vy *= 0.85;
      if (f.t > 0) return;
      for (const x of f.targets) strike(w, f, x, 'bolt', f.def.bolt || 14, 150);
      w.emit('thunderStrike', { x: f.targets[0], y: w.player.y });
      setState(f, 'recover', f.boss ? 36 : 110);
    },
  },
  // Oni / heart: a line of bolts across the arena with one gap to stand in.
  stormline: {
    start(w, f) {
      const a = w.arena;
      const x0 = a ? (a.x0 + 2) * TS : f.x - 160, x1 = a ? (a.x1 - 2) * TS : f.x + 160;
      const n = Math.max(5, Math.floor((x1 - x0) / 46));
      const gap = w.rng.int(0, n - 1);
      f.targets = [];
      for (let i = 0; i < n; i++) if (i !== gap && i !== gap + (f.phase >= 3 ? 0 : 1)) f.targets.push(x0 + ((i + 0.5) * (x1 - x0)) / n);
      setState(f, 'bolt-windup', windup(f, 54));
      f.pattern = 'bolt';
      for (const x of f.targets) w.emit('boltWarn', { x, y: floorY(w, x, w.player.y - 8), t: f.t });
      w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: true });
    },
    step(w, f) { PATTERNS456.bolt.step(w, f); },
  },
  // Wrap nearby allies (and captains themselves) in a bubble that eats one hit.
  bubble: {
    start(w, f) {
      setState(f, 'bubble-windup', windup(f, 30));
      w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: f.boss });
    },
    step(w, f) {
      if (f.state !== 'bubble-windup') return;
      f.vx *= 0.85;
      if (f.flying) f.vy *= 0.85;
      if (f.t > 0) return;
      const allies = w.fruits.filter((o) => !o.dead && o !== f && !o.bubble && !o.boss && Math.hypot(o.x - f.x, o.y - f.y) < 170)
        .sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y)).slice(0, f.boss ? 3 : 2);
      for (const o of allies) { o.bubble = 1; w.emit('bubble', { x: o.x, y: o.y - o.r, id: o.id }); }
      if (f.boss || !allies.length) { f.bubble = 1; w.emit('bubble', { x: f.x, y: f.y - f.r, id: f.id }); }
      setState(f, 'recover', f.boss ? 40 : 130);
    },
  },
  // A blight wave rolls out along the floor both ways and leaves a pool.
  blightwave: {
    start(w, f) {
      setState(f, 'wave-windup', windup(f, 30));
      w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: f.boss });
    },
    step(w, f, c) {
      if (f.state !== 'wave-windup') return;
      f.vx *= 0.8;
      if (f.t > 0) return;
      const dmg = f.def.acid || 12;
      for (const dir of [-1, 1]) {
        w.spawnProjectile({ type: 'blightwave', x: f.x + dir * f.r, y: f.y - 6, vx: dir * 2.8 * c.speed, vy: 0, r: 6, h: 12, dmg, owner: 'fruit', life: 150, src: f.id, ground: true, el: 'blight' });
      }
      if (!f.flying) pool(w, f.x, f.y - 4, { dmg: Math.round(dmg * 0.5), r: 14, life: 220, el: 'blight', color: '#9b6bd6', src: f.id });
      w.emit('slam', { x: f.x, y: f.y, boss: f.boss });
      setState(f, 'recover', f.boss ? 38 : 100);
    },
  },
  // Rotten Fig: lob a glob of rot that pools on the floor.
  rot: {
    start(w, f) { setState(f, 'rot-windup', windup(f, 30)); w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id }); },
    step(w, f) {
      if (f.state !== 'rot-windup') return;
      f.vx *= 0.8;
      if (f.t > 0) return;
      const p = w.player;
      lob(w, f, p.x + p.vx * 18, p.y - 4, {
        type: 'acid', dmg: f.def.acid || 12, t: 46, g: 0.15, r: 3, color: '#9b6bd6', el: 'blight',
        onLand: (ww, pr) => pool(ww, pr.x, pr.y, { dmg: Math.round((f.def.acid || 12) * 0.5), r: 12, life: 260, el: 'blight', color: '#9b6bd6', src: f.id }),
      });
      w.emit('seed', { x: f.x, y: f.y - f.r });
      setState(f, 'recover', 100);
    },
  },
  // The Rotten Heart's tendrils burst up from the floor where marked.
  tendrils: {
    start(w, f) {
      f.targets = spreadTargets(w, f, f.phase >= 3 ? 4 : f.phase >= 2 ? 3 : 2, 50);
      setState(f, 'tendril-windup', windup(f, 40));
      for (const x of f.targets) w.emit('tendrilWarn', { x, y: floorY(w, x, w.player.y - 8), t: f.t });
      w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: true });
    },
    step(w, f) {
      if (f.state !== 'tendril-windup') return;
      if (f.t > 0) return;
      for (const x of f.targets) strike(w, f, x, 'tendril', f.def.tendril || 18, 56);
      w.emit('quake', { x: f.x, y: f.y });
      setState(f, 'recover', 34);
    },
  },
  // Kage fades out, steps in behind you and cuts.
  blink: {
    start(w, f) { setState(f, 'blink-out', 18); w.emit('blink', { x: f.x, y: f.y - f.r, id: f.id }); },
    step(w, f) {
      if (f.state === 'blink-out') {
        f.vx *= 0.6;
        if (f.t > 0) return;
        const p = w.player;
        const a = w.arena;
        let nx = p.x - p.facing * 56;
        if (a) nx = Math.max((a.x0 + 2) * TS, Math.min((a.x1 - 2) * TS, nx));
        if (!w.level.solidAt(nx, p.y - 8)) f.x = nx;
        f.y = Math.min(f.y, p.y);
        f.vy = 0;
        f.facing = Math.sign(p.x - f.x) || f.facing;
        setState(f, 'blink-in', 12);
        w.emit('blink', { x: f.x, y: f.y - f.r, id: f.id, in: true });
      } else if (f.state === 'blink-in' && f.t <= 0) {
        w.spawnProjectile({ type: 'wave', x: f.x + f.facing * 10, y: f.y - 10, vx: f.facing * 4, vy: 0, r: 6, h: 14, dmg: f.def.wave || 14, owner: 'fruit', life: 90, src: f.id, angle: f.facing > 0 ? 0 : Math.PI });
        w.emit('slash', { x: f.x, y: f.y - 10, rival: true });
        setState(f, 'recover', 30);
      }
    },
  },
};

// A column strike (bolt from the sky or tendril from the floor) at x.
function strike(w, f, x, type, dmg, h) {
  const gy = floorY(w, x, w.player.y - 8);
  w.spawnProjectile({ type, x, y: gy - h / 2, vx: 0, vy: 0, r: type === 'bolt' ? 6 : 7, h, dmg, owner: 'fruit', life: type === 'bolt' ? 14 : 22, passWalls: true, pierce: true, el: type === 'bolt' ? 'shock' : 'blight', src: f.id, gy });
}

function phase(w, f, n, frac, text) {
  if (f.phase < n && f.hp <= f.maxHp * frac) {
    f.phase = n;
    w.emit('bossPhase', { x: f.x, y: f.y - f.r, text });
    w.slowmo(40, 0.35);
    setState(f, 'idle', 30);
    return true;
  }
  return false;
}

// Duelling footwork shared by the rival fights.
function duel(w, f, c, run, lists, idle, text) {
  if (!w.bossActive) { f.vx = 0; physics(w, f); return; }
  phase(w, f, 2, 0.5, text);
  if (f.state === 'idle' && f.grounded) {
    const want = c.adx < 50 ? -Math.sign(c.dx) : c.adx > 120 ? Math.sign(c.dx) : 0;
    f.vx += want * 0.25;
    f.vx = Math.max(-1.7, Math.min(1.7, f.vx));
  }
  run(w, f, c, f.phase === 1 ? lists[0] : lists[1], f.phase === 1 ? idle[0] : idle[1]);
}

export const BOSS_AI456 = {
  // Frost Melon Matriarch: a shell of ice plates (parries crack them), then
  // the blizzard phase: gusts shove you back and forth while icicles fall.
  matriarch(w, f, c, run) {
    if (!w.bossActive) { f.vx = 0; physics(w, f); w.blizzard = 0; return; }
    if (f.phase === 1 && f.plates <= 0) {
      f.phase = 2;
      w.emit('bossPhase', { x: f.x, y: f.y - f.r, text: 'ICE SHATTERED! THE BLIZZARD COMES!' });
      w.slowmo(50, 0.3);
      setState(f, 'idle', 40);
    } else phase(w, f, 3, 0.3, 'THE PEAKS TREMBLE!');
    // blizzard gusts: 150 frames of wind, 210 of calm, alternating direction
    if (f.phase >= 2) {
      const t = w.frame % 360;
      w.blizzard = t < 150 ? (Math.floor(w.frame / 360) % 2 ? 1 : -1) : 0;
    } else w.blizzard = 0;
    const list = f.phase === 1 ? ['icicles', 'snowball', 'charge'] : f.phase === 2 ? ['icicles', 'slam', 'snowball', 'summon', 'spray'] : ['roll', 'icicles', 'snowball', 'slam', 'charge'];
    run(w, f, c, list, f.phase === 1 ? 40 : f.phase === 2 ? 30 : 22);
  },

  // Thunder Jackfruit Oni: armoured charges and slams, then storm lines of
  // lightning with a single gap, then a rage of everything at once.
  oni(w, f, c, run) {
    if (!w.bossActive) { f.vx = 0; physics(w, f); return; }
    if (f.phase === 1 && f.plates <= 0) {
      f.phase = 2;
      w.emit('bossPhase', { x: f.x, y: f.y - f.r, text: 'THE STORM BREAKS!' });
      w.slowmo(50, 0.3);
      setState(f, 'idle', 40);
    } else phase(w, f, 3, 0.3, 'THE ONI RAGES!');
    const list = f.phase === 1 ? ['charge', 'slam', 'bolt'] : f.phase === 2 ? ['bolt', 'charge', 'stormline', 'spray', 'summon'] : ['charge', 'bolt', 'stormline', 'roll', 'slam'];
    run(w, f, c, list, f.phase === 1 ? 40 : f.phase === 2 ? 30 : 24);
  },

  // The Rotten Heart: never moves. Tendrils, seed sprays and figs, then blight
  // waves and lightning; at a quarter health the Mythical Blade wakes.
  heart(w, f, c, run) {
    f.vx = 0;
    if (!w.bossActive) { physics(w, f); return; }
    phase(w, f, 2, 0.6, 'THE ROT SPREADS!');
    if (phase(w, f, 3, 0.25, 'THE BLADE AWAKENS!')) {
      w.fx.awakened = 1;
      const p = w.player;
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.3));
      w.emit('awaken', { x: p.x, y: p.y - 14 });
    }
    const list = f.phase === 1 ? ['tendrils', 'spray', 'summon'] : f.phase === 2 ? ['tendrils', 'blightwave', 'rain', 'summon', 'bolt'] : ['tendrils', 'blightwave', 'stormline', 'rain', 'spray'];
    run(w, f, c, list, f.phase === 1 ? 46 : f.phase === 2 ? 34 : 28);
    f.vx = 0;
    f.x = f.home.x;
  },

  // The second duel (4-5): icicles join the waves and dashes.
  rival2(w, f, c, run) {
    duel(w, f, c, run, [['wave', 'dash', 'counter', 'icicles'], ['wave', 'dash', 'counter', 'icicles', 'rain']], [32, 24], 'KAGE: THE PEAKS ARE MINE!');
  },
  // The last duel (6-5): blinks and lightning.
  rival3(w, f, c, run) {
    duel(w, f, c, run, [['wave', 'dash', 'counter', 'blink'], ['wave', 'dash', 'counter', 'blink', 'bolt', 'rain']], [30, 20], 'KAGE: ALL OR NOTHING!');
  },
};
