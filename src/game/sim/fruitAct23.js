// Act 2-3 fruit behaviours (M5). Each fruit moves in its own way while idle
// and fires one pattern from the shared library (boss23.js) when the player is
// in range; patterns end in 'recover', then the fruit idles for its cooldown.
import { physics, fly, setState, windup } from './fruitCore.js';
import { PATTERNS23 } from './boss23.js';

export function hover(w, f, height, range) {
  const p = w.player;
  const side = Math.sign(f.x - p.x) || 1;
  const tx = p.x + side * range, ty = p.y - height;
  f.vx += Math.max(-0.1, Math.min(0.1, (tx - f.x) * 0.004));
  f.vy += Math.max(-0.1, Math.min(0.1, (ty - (f.y - f.r)) * 0.006)) + Math.sin(f.animT * 0.09 + f.id) * 0.03;
  f.vx *= 0.94;
  f.vy *= 0.94;
}

// Small kiwi roll: one charge along the floor, dizzy on a wall.
const KROLL = {
  start(w, f) { setState(f, 'roll-windup', windup(f, 30)); w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id }); },
  step(w, f, c) {
    if (f.state === 'roll-windup') {
      f.vx = 0;
      f.facing = Math.sign(c.dx) || f.facing;
      if (f.t <= 0) { setState(f, 'roll', 90); w.emit('charge', { x: f.x, y: f.y }); }
    } else if (f.state === 'roll') {
      f.vx = f.facing * 3.3 * c.speed;
      if (f.t <= 0) setState(f, 'recover', 50);
    }
  },
  wall(w, f) {
    if (f.state !== 'roll') return;
    setState(f, 'dizzy', 70);
    f.vx = -f.facing * 1.4;
    f.vy = -2;
    w.emit('thud', { x: f.x + f.facing * f.r, y: f.y - f.r });
  },
};
const LOCAL = { kroll: KROLL };
// boss.js fills this with the whole captain library (avoids an import cycle).
export const EXTRA_PATTERNS = {};
const pattern = (k) => LOCAL[k] || PATTERNS23[k] || EXTRA_PATTERNS[k];

// o.pattern: a pattern name, or a function (w, f, c) returning one.
export function runner(w, f, c, o) {
  f.t--;
  const pat = f.pattern && pattern(f.pattern);
  if (f.state === 'idle' || f.state === 'walk') {
    o.move(w, f, c);
    const ready = f.aggro && f.t <= 0 && (f.grounded || f.flying) && c.p.state !== 'dead' && o.can(w, f, c);
    if (ready) {
      f.pattern = typeof o.pattern === 'function' ? o.pattern(w, f, c) : o.pattern;
      pattern(f.pattern).start(w, f);
    }
  } else if (f.state === 'recover' || f.state === 'stagger' || f.state === 'dizzy') {
    if (f.flying && f.state !== 'dizzy') hover(w, f, o.height || 60, o.range || 60);
    else f.vx *= 0.85;
    if (f.flying && f.state === 'dizzy') f.vy = Math.min(2.4, f.vy + 0.12);
    if (f.t <= 0) setState(f, 'idle', o.cd + w.rng.int(0, 30));
  } else if (pat) pat.step(w, f, c);
  else setState(f, 'idle', 20);
  const wasAir = !f.grounded;
  const hx = f.flying ? fly(w, f) : physics(w, f);
  if (hx && pat && pat.wall) pat.wall(w, f, c);
  if (wasAir && f.grounded && pat && pat.land) pat.land(w, f, c);
}

// Walk towards (or keep a distance from) the player without stepping off ledges.
export function walk(w, f, c, speed, keep = 0) {
  if (!f.aggro || !f.grounded) { f.vx *= 0.8; return; }
  f.facing = Math.sign(c.dx) || f.facing;
  let want = keep ? (c.adx < keep * 0.7 ? -f.facing : c.adx > keep * 1.4 ? f.facing : 0) : c.adx > 16 ? f.facing : 0;
  if (want) {
    const ahead = f.x + want * (f.r + 4);
    if (!w.level.solidAt(ahead, f.y + 4) && w.level.tileAt(ahead, f.y + 4) !== 4) want = 0;
  }
  f.vx = want * speed * c.speed;
}

export const near = (c, dx, dy) => c.adx < dx && Math.abs(c.dy) < dy;

export const ACT2_AI = {
  kiwi(w, f, c) {
    runner(w, f, c, { pattern: 'kroll', cd: 50, move: (ww, ff, cc) => walk(ww, ff, cc, 0.5), can: (ww, ff, cc) => near(cc, 160, 22) && cc.adx > 24 });
  },
  blueberry(w, f, c) {
    runner(w, f, c, { pattern: 'swoop', cd: 60, height: 56, range: 50, move: (ww, ff) => hover(ww, ff, 56, 50), can: (ww, ff, cc) => near(cc, 120, 110) });
  },
  lemon(w, f, c) {
    runner(w, f, c, { pattern: 'acid', cd: 40, move: (ww, ff, cc) => walk(ww, ff, cc, 0.45, 110), can: (ww, ff, cc) => near(cc, 210, 100) });
  },
  durian(w, f, c) {
    runner(w, f, c, { pattern: 'spikeburst', cd: 30, move: (ww, ff) => { ff.vx *= 0.8; }, can: (ww, ff, cc) => near(cc, 64, 50) });
  },
  chili(w, f, c) {
    runner(w, f, c, { pattern: 'firedash', cd: 60, move: (ww, ff, cc) => walk(ww, ff, cc, 1.1), can: (ww, ff, cc) => near(cc, 150, 22) && cc.adx > 30 });
  },
  dragonfruit(w, f, c) {
    runner(w, f, c, { pattern: 'firebreath', cd: 70, height: 64, range: 80, move: (ww, ff) => hover(ww, ff, 64, 80), can: (ww, ff, cc) => near(cc, 170, 130) });
  },
  pomegranate(w, f, c) {
    runner(w, f, c, { pattern: 'bombs', cd: 50, move: (ww, ff, cc) => walk(ww, ff, cc, 0.55, 120), can: (ww, ff, cc) => near(cc, 220, 100) });
  },
};
