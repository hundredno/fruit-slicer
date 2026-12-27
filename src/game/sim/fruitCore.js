// Shared fruit helpers (physics + state changes), used by regular fruit AI and
// the Captain / act-boss pattern library.
import { moveX, moveY } from './physics.js';
import { rideSupport } from './setpieces.js';

export const ATTACK_STATES = new Set(['bash', 'charge', 'slam-air', 'hop-air', 'dash', 'roll', 'swoop', 'firedash', 'riposte']);

export function physics(world, f, gravity = 0.3) {
  f.vy = Math.min(5.5, f.vy + gravity);
  const hx = moveX(f, world.level, f.vx);
  const hy = moveY(f, world.level, f.vy);
  const wasGrounded = f.grounded;
  if (hy === 1 || (world.movers.length && rideSupport(world, f))) {
    if (!wasGrounded && f.vy > 2) f.squash = 6;
    f.vy = 0;
    f.grounded = true;
  } else if (hy === -1) {
    f.vy = 0;
  } else {
    f.grounded = false;
  }
  if (f.y > world.level.pxH + 60) {
    f.dead = true;
    f.fellOut = true;
  }
  return hx;
}

// Flying fruit: no gravity, still blocked by walls.
export function fly(world, f) {
  const hx = moveX(f, world.level, f.vx);
  const hy = moveY(f, world.level, f.vy);
  if (hy) f.vy = 0;
  f.grounded = false;
  return hx;
}

export function setState(f, s, t) {
  f.state = s;
  f.t = t;
  f.attacking = ATTACK_STATES.has(s);
}

// Modifier helpers.
export const hasMod = (f, m) => !!(f.mods && f.mods.includes(m));
export function windup(f, frames) {
  return Math.max(6, Math.round(frames * (f.wind || 1) * (hasMod(f, 'swift') ? 0.75 : 1) * (f.phase >= 2 ? 0.8 : 1) * (f.smart ? 0.88 : 1)));
}

// ---- attack helpers shared by Captains, act bosses and Act 2-3 fruit ----
export function aimSpray(world, f, n, spread, speed, dmg, type = 'seed') {
  const p = world.player;
  const cx = f.x, cy = f.y - f.r * 1.2;
  const a = Math.atan2(p.y - 12 - cy, p.x - cx);
  for (let i = 0; i < n; i++) {
    const da = (i - (n - 1) / 2) * spread;
    world.spawnProjectile({ type, x: cx, y: cy, vx: Math.cos(a + da) * speed, vy: Math.sin(a + da) * speed - 0.6, g: 0.05, r: 3, dmg, owner: 'fruit', life: 200, src: f.id });
  }
  world.emit('seed', { x: cx, y: cy });
}

export function summon(world, f, type, n, max = 4) {
  const alive = world.fruits.filter((o) => !o.dead && o.summoned).length;
  for (let i = 0; i < n && alive + i < max; i++) {
    const side = i % 2 ? 1 : -1;
    const m = world.addFruit(type, f.x + side * (f.r + 18), f.y - f.r - 10);
    m.summoned = true;
    m.aggro = true;
    m.vy = m.flying ? -1 : -3;
    m.vx = side * 1.2;
  }
  world.emit('summon', { x: f.x, y: f.y - f.r * 2 });
}

export function shockwaves(world, f, dmg, speed) {
  world.emit('slam', { x: f.x, y: f.y, boss: true });
  for (const dir of [-1, 1]) {
    world.spawnProjectile({ type: 'shockwave', x: f.x + dir * f.r, y: f.y - 6, vx: dir * 3.4 * speed, vy: 0, r: 6, h: 12, dmg, owner: 'fruit', life: 140, src: f.id, ground: true });
  }
}

// Lobbed shot that lands near (tx, ty) after about `t` frames.
export function lob(world, f, tx, ty, o) {
  const cx = f.x, cy = f.y - f.r * 1.2;
  const t = o.t || 48, g = o.g || 0.15;
  const vx = (tx - cx) / t;
  const vy = (ty - cy - 0.5 * g * t * t) / t;
  world.spawnProjectile({ x: cx, y: cy, vx, vy, g, r: 3, owner: 'fruit', life: 240, src: f.id, ...o, t: undefined });
}

// A pool that lingers on the floor under (x, y): acid or blight.
export function pool(world, x, y, o) {
  const level = world.level;
  let gy = y;
  for (let i = 0; i < 12 && !level.solidAt(x, gy + 2); i++) gy += 8;
  gy = Math.floor((gy + 2) / 16) * 16;
  world.spawnProjectile({ type: 'pool', x, y: gy - 2, vx: 0, vy: 0, r: o.r || 10, h: 6, dmg: o.dmg, owner: 'fruit', life: o.life || 200, lingers: true, passWalls: true, el: o.el, color: o.color, src: o.src });
}

// Ring of spikes from the fruit's centre.
export function spikeRing(world, f, n, speed, dmg) {
  const cx = f.x, cy = f.y - f.r;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (f.animT % 2) * 0.2;
    world.spawnProjectile({ type: 'spike', x: cx, y: cy, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 3, dmg, owner: 'fruit', pierce: true, life: 120, src: f.id });
  }
  world.emit('spike', { x: cx, y: cy, ring: true });
}

// Bomb that bursts into shrapnel when it lands.
export function bomb(world, f, tx, ty, dmg) {
  lob(world, f, tx, ty, {
    type: 'bomb', dmg, r: 4, t: 50, g: 0.15,
    onLand: (w, pr) => explode(w, pr.x, pr.y - 4, dmg, pr.src),
  });
}
export function explode(world, x, y, dmg, src) {
  world.emit('explode', { x, y });
  const p = world.player;
  if (Math.hypot(p.x - x, p.y - 10 - y) < 26) world.damagePlayer(dmg, { x });
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * (0.15 + 0.7 * (i / 5));
    world.spawnProjectile({ type: 'seed', x, y, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.4, g: 0.12, r: 2, dmg: Math.round(dmg * 0.5), owner: 'fruit', life: 90, src, color: '#ffd0d8' });
  }
}

// A burst of fire: n flames fanned towards the player.
export function breathe(world, f, n, spread, speed, dmg) {
  const p = world.player;
  const cx = f.x + f.facing * f.r * 0.6, cy = f.y - f.r;
  const a = Math.atan2(p.y - 12 - cy, p.x - cx);
  for (let i = 0; i < n; i++) {
    const da = (i - (n - 1) / 2) * spread;
    world.spawnProjectile({ type: 'flame', x: cx, y: cy, vx: Math.cos(a + da) * speed, vy: Math.sin(a + da) * speed, r: 4, dmg, owner: 'fruit', life: 70, el: 'fire', pierce: true, src: f.id });
  }
  world.emit('flame', { x: cx, y: cy });
}
