// The mace (M11). Its blows grow with the height you fall before they land:
//   fallMult     how much harder, by blocks fallen
//   smash        a good hit from the air throws you back up, so you can chain
//   Meteor Drop  S + slash in the air: straight down, onto a fruit or the ground
//   Ground Ring  slash just after a landing: the shock runs out both ways
//   Rising Swing S, jump, slash: both of you go up
// Also the Cloudbreaker Boots (hold jump to leap), which work with any weapon.
import { TS, T, isSolidTile } from './level.js';
import { P } from './player.js';
import { MOVES, WINDOW, knockDown } from './combat.js';
import { bodyOverlapsSolid } from './physics.js';

// standing x0.7, from 5 blocks x2, from 10 or more x3.5
export function fallMult(b) {
  if (b <= 5) return 0.7 + 0.26 * Math.max(0, b);
  return b >= 10 ? 3.5 : 2 + 0.3 * (b - 5);
}
export const BOUNCE_MIN = 2; // blocks fallen for a hit to throw you back up
export const GOOD_DROP = 3; // from here the drop bonus counts and shields give way
export const RING_WINDOW = 18, RING_MIN = 2.4;
export const DIVE_V = 10.5; // the Meteor Drop falls faster than you can
export const LEAP_AT = 12, LEAP_HEIGHT = 3; // hold jump this long; this many jumps high
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------- falling ----------
// Blocks fallen so far (0 on the ground and on the way up).
export const falling = (p) => (p.grounded ? 0 : Math.max(0, (p.y - p.fallTop) / TS));
// A swing begun in the air still counts for a few frames after you land.
const fallOf = (w, p, s) => (p.grounded && s && s.air && w.frame - p.landFrame <= 4 ? p.landFall : falling(p));

// After every step: where this fall began, and what it was when it ended.
export function trackFall(w, p) {
  if (p.grounded || p.wallSliding || ['climb', 'rope', 'mantle', 'dead'].includes(p.state)) {
    if (p.grounded && p.fallTop < p.y - 1) {
      p.landFall = (p.y - p.fallTop) / TS;
      p.landFrame = w.frame;
    }
    p.fallTop = p.y;
    p.hangT = 0;
    if (p.state !== 'normal') p.leapT = 0;
  } else p.fallTop = Math.min(p.fallTop, p.y);
  // high up: the camera looks down at what you are about to land on
  if (w.stats.weapon === 'mace' && w.frame % 4 === 0) {
    const d = p.grounded || p.state === 'climb' || p.state === 'rope' ? 0 : depthBelow(w, p.x, p.y);
    w.camera.wantDown = d == null ? 0 : clamp((d - 3) / 4, 0, 1);
  }
}

// How far below a spot the next floor is, in blocks; null over a pit.
export function depthBelow(w, x, y, max = 40) {
  const L = w.level, tx = Math.floor(x / TS), y0 = Math.floor((y + 1) / TS);
  for (let ty = y0; ty <= y0 + max && ty < L.h; ty++) {
    const t = L.tile(tx, ty);
    if (isSolidTile(t) || L.plat(t, tx)) return (ty * TS - y) / TS;
  }
  return null;
}

// Where a drop would land and how hard it would hit: the shadow on the ground.
export function dropCue(w) {
  const p = w.player;
  if (w.stats.weapon !== 'mace' || p.grounded || p.state === 'dead' || p.state === 'climb' || p.rope) return null;
  const d = depthBelow(w, p.x, p.y);
  let y = d == null ? null : p.y + d * TS, on = null;
  for (const f of w.fruits) {
    if (f.dead || Math.abs(f.x - p.x) > f.r + 8 || f.y - f.r * 2 < p.y - 4) continue;
    if (y == null || f.y - f.r * 2 < y) { y = f.y - f.r * 2; on = f; }
  }
  if (y == null) return null;
  const top = p.vy < 0 ? p.y - (p.vy * p.vy) / (2 * P.grav) : p.fallTop;
  const blocks = Math.max(0, (y - Math.min(top, p.y)) / TS);
  return { x: p.x, y, blocks, tier: blocks >= 10 ? 3 : blocks >= 5 ? 2 : blocks >= GOOD_DROP ? 1 : 0, fruit: on ? on.id : null };
}

// ---------- blows ----------
// The factor of one hit. Counted once per swing, so a wide blow is even.
export function maceMult(w, p, s, moveMult) {
  if (s.move === 'ring') return 0.9 + 0.16 * Math.min(10, p.landFall);
  const b = fallOf(w, p, s);
  s.blocks = Math.max(s.blocks || 0, b);
  // a wound-up combo and a long fall do not multiply
  return Math.min(moveMult, b >= BOUNCE_MIN ? 1.3 : 9) * fallMult(b) * (b >= GOOD_DROP ? 1 + w.stats.drop : 1);
}

// Thrown back up by the blow: more of the height comes back if you hold jump.
export function smash(w, p, f, blocks) {
  if (blocks < BOUNCE_MIN || p.smashFrame === w.frame) return;
  p.smashFrame = w.frame;
  // a Meteor Drop gives all of its height back
  const held = (w.lastFrame && w.lastFrame.jumpHeld) || p.state === 'flip';
  const h = clamp(blocks * (held ? 1 : 0.8), 3, held ? 10 : 8);
  if (p.state === 'flip') { p.state = 'normal'; p.flip = null; }
  p.vy = -Math.sqrt(2 * P.grav * h * TS);
  p.y -= 0.5;
  p.grounded = false;
  p.coyote = 0;
  p.leapT = 0;
  p.hangT = 0;
  p.springBoost = true;
  p.fallTop = p.y;
  p.landFall = 0;
  p.inv = Math.max(p.inv, 16);
  w.emit('smash', { x: f.x, y: f.y - f.r, r: f.r, blocks, tier: blocks >= 10 ? 3 : blocks >= 5 ? 2 : 1 });
}

// Which combo a slash finishes with the mace. Shared ones keep their input.
export function maceMove(w, p, f) {
  if (f.swipe) return null;
  const n = w.frame, sy = p.y - 14;
  let up = f.moveY < -0.5 && !f.upJump ? -1 : 0;
  if (f.aim) up = (f.aim.y - sy) / Math.max(1, Math.hypot(f.aim.x - p.x, f.aim.y - sy));
  else if (f.aimAngle != null) up = Math.sin(f.aimAngle);
  const down = f.moveY > 0.5 || n - p.downFrame <= 12;
  if (p.state === 'normal' && n - p.parryHitFrame <= WINDOW.riposte) return 'riposte';
  if (p.state === 'normal' && !p.grounded && !p.rope) {
    if (n - p.wallJumpFrame <= WINDOW.wall) return 'wall';
    if (p.riseFrame === p.jumpFrame && n - p.jumpFrame <= WINDOW.rise) return 'upswing';
    if (f.moveY > 0.5 && up > -0.55 && dropOk(w, p)) return 'drop';
    return null;
  }
  if (p.state === 'normal' && p.grounded && !down) {
    if (n - p.landFrame <= RING_WINDOW && p.landFall >= RING_MIN) return 'ring';
    const aimX = f.aim ? f.aim.x - p.x : f.aimAngle != null ? Math.cos(f.aimAngle) : p.tapDir;
    if (n - p.tap2 <= WINDOW.step && p.inDir === p.tapDir && aimX * p.tapDir >= 0) { p.facing = p.tapDir; return 'step'; }
    if (n - p.turnFrame <= WINDOW.turn) return 'swallow';
  }
  const low = p.state === 'slide' && bodyOverlapsSolid(w.level, p, P.h);
  if (p.state === 'slide' || (p.grounded && down)) return low || p.state === 'slide' || down ? 'sweep' : null;
  return null;
}
// Never dive into a pit: floor on both sides, or a fruit to land on.
const dropOk = (w, p) => (depthBelow(w, p.x - 4, p.y) != null && depthBelow(w, p.x + 4, p.y) != null) || !!(dropCue(w) || {}).fruit;

export function startDrop(w, p) {
  p.state = 'flip';
  p.flip = { phase: 'dive', t: 0, dir: p.facing, v: DIVE_V, max: 150 };
  p.vx = 0;
  p.slash = null;
  p.slashCd = 10;
  p.sheath = 'out';
  p.comboStep = 0;
  p.lastMove = 'drop';
  p.twinSlam = false;
  p.slamKind = 'drop';
  w.emit('dropStart', { x: p.x, y: p.y });
}

// A Meteor Drop strikes the first fruit it meets on the way down.
export function tickDrop(w, p) {
  if (p.state !== 'flip' || p.slamKind !== 'drop') return;
  for (const f of w.fruits) {
    if (f.dead || Math.abs(f.x - p.x) > f.r + 7 || p.y < f.y - f.r * 2 - 3 || p.y - p.h > f.y) continue;
    return maceSlam(w, p, falling(p), f);
  }
}

export function maceSlam(w, p, blocks, on = null) {
  const st = w.stats, R = 26 + 2.4 * Math.min(12, blocks);
  let hit = on, n = 0;
  for (const f of w.fruits) {
    if (f.dead) continue;
    const dx = f.x - p.x, dy = p.y - f.y;
    if (f !== on && (Math.abs(dx) > R + f.r || dy < -20 || dy > 30)) continue;
    if (f.shield && blocks >= GOOD_DROP) breakShield(w, f);
    dent(w, f, blocks);
    const crit = w.rng.chance(st.critChance);
    const near = f === on || Math.abs(dx) < f.r + 9;
    w.damageFruit(f, st.damage * MOVES.drop.mult * fallMult(blocks) * (blocks >= GOOD_DROP ? 1 + st.drop : 1) * (near ? 1 : 0.6) * (crit ? 1.5 : 1), {
      el: st.el, crit, player: true, cut: { angle: Math.PI / 2, offset: 0 }, kb: { angle: dx >= 0 ? -0.8 : -Math.PI + 0.8, power: 2 * st.kbMult },
    });
    if (!f.dead && !f.boss && blocks >= GOOD_DROP) knockDown(w, f, 40, 30);
    if (near && !hit) hit = f;
    n++;
  }
  w.emit('groundSlam', { x: p.x, y: p.y, r: R, n, drop: true, blocks });
  if (blocks >= GOOD_DROP) breakFloor(w, p);
  w.hitstop(n ? (blocks >= 10 ? 7 : 5) : 2);
  if (n) smash(w, p, hit || { x: p.x, y: p.y, r: 8 }, blocks);
}
// Plate gives way under a drop of four blocks; soft for six seconds.
export function dent(w, f, blocks) {
  if (!(f.iron > 0) || blocks < 4) return;
  f.iron = 0;
  f.softT = 360;
  w.emit('plateBreak', { x: f.x, y: f.y - f.r, left: 0 });
  w.hitstop(8);
}
export function breakShield(w, f) {
  f.shield = false;
  if (f.boss) f.shieldBack = w.frame + 480;
  w.emit('shieldBreak', { x: f.x + f.facing * f.r, y: f.y - f.r, facing: f.facing });
}
// Cracked floors give way under a real drop.
function breakFloor(w, p) {
  const ty = Math.round(p.y / TS);
  for (const dx of [-6, 0, 6]) {
    const tx = Math.floor((p.x + dx) / TS);
    if (w.level.tile(tx, ty) === T.CRACKED) { w.breakWall(tx, ty); p.grounded = false; }
  }
}
// How far the Ground Ring has run by frame t of the swing.
export const ringReach = (p, t) => Math.min(1, t / 9) * (46 + 5 * Math.min(10, p.landFall));

// ---------- Cloudbreaker Boots ----------
export function startLeap(w, p) { p.leapT = w.hasKey('cloudbreaker') ? 1 : 0; p.leapY = p.y; }
// Keep jump held: just before the top of the jump, a cloud bursts underfoot.
export function tickLeap(w, p, f) {
  if (!p.leapT) return;
  if (!f.jumpHeld || p.grounded || p.state !== 'normal') { p.leapT = 0; return; }
  if (++p.leapT <= LEAP_AT) return;
  p.leapT = 0;
  const base = (P.jumpV * P.jumpV * (w.stats.jumpHeightMult || 1)) / (2 * P.grav);
  p.vy = -Math.sqrt(Math.max(4, 2 * P.grav * (base * LEAP_HEIGHT - (p.leapY - p.y))));
  w.emit('bootLeap', { x: p.x, y: p.y });
}
// The mace hangs for a moment at the top of a jump, if you keep jump held.
export function hang(w, p, f) {
  if (w.stats.weapon !== 'mace' || !f.jumpHeld || p.vy < 0 || p.vy > 1.2 || p.hangT >= 24) return;
  p.hangT++;
  p.vy -= P.grav * 0.8;
}

// Key parts that lie in a level (the boots in M-1): yours as you walk by.
export function takeGifts(w, p) {
  const list = w.giftList || (w.giftList = w.level.spawns.filter((s) => s.type === 'gift'));
  for (const s of list) {
    if (w.gifts.has(s.ability) || p.state === 'dead' || Math.abs(s.x * TS + 8 - p.x) > 20 || Math.abs((s.y + 1) * TS - p.y) > 60) continue;
    w.gifts.add(s.ability);
    w.emit('gift', { id: s.item, x: s.x * TS + 8, y: s.y * TS });
  }
}
