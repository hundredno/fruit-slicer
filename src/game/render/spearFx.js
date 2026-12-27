// Everything the spear and its road add to the screen (M12): how it is carried,
// raised and levelled, the light at its point that shows what your speed is
// worth, speed lines, boosters, and lightning speed.
import { lanceAngle, levelled, chargeOf, speedTier, LEVEL_AT, RUSHING } from '../sim/spear.js';
import { audio } from '../../core/audio.js';
import { quality } from '../../core/quality.js';

const OUT = '#1a0f14';
// standing, a run, the boots, lightning; also counted in pips, for any eye
export const SPEED = ['#c9d1db', '#ffe95c', '#ff9a4a', '#7ae0ff'];
const px = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
export const holdsSpear = (r) => !!(r.katana && r.katana.spear);

// Angle for the frames without a blow; null = leave it to the usual pose.
export function spearAngle(r, p, frame) {
  const f = p.facing, at = (a) => (f > 0 ? a : Math.PI - a);
  if (p.slash) return null;
  if (r.world && p.chargeT > 3 && p.state === 'normal') {
    // up first, then down into line
    if (!levelled(p)) { const k = p.chargeT / LEVEL_AT; return at(-1.45 * Math.sin(k * Math.PI * 0.9) - 0.1); }
    return lanceAngle(r.world, p);
  }
  if (p.state === 'flip') return Math.PI / 2;
  if (frame.startsWith('run')) return at(-0.62);
  if (frame === 'jump') return at(-0.9);
  if (frame === 'fall') return at(-0.25);
  if (frame.startsWith('idle') || frame === 'land') return at(-1.48); // its butt on the ground
  return null;
}
// How far the hands move along the shaft: back to charge, out to thrust.
export function spearShift(p) {
  const s = p.slash;
  if (s && !s.swipe && s.move !== 'whirl' && s.move !== 'sweep') {
    const k = Math.min(1, s.t / Math.max(1, s.dur * 0.3)), out = s.t > s.dur * 0.65 ? 1 - (s.t - s.dur * 0.65) / (s.dur * 0.35) : 1;
    return (-9 + 24 * k + 10 * (s.lance || 0) * k) * Math.max(0, out);
  }
  return levelled(p) ? 3 + 7 * chargeOf(p) : 0;
}

// The light at the point: longer and brighter the faster you go.
export function drawPoint(g, r, p, x, y, ang) {
  if (!levelled(p) || p.slash) return;
  const L = r.katana.bladeLen + 8, ux = Math.cos(ang), uy = Math.sin(ang), c = chargeOf(p), t = speedTier(p.fast);
  const tx = x + ux * L, ty = y + uy * L, w = 3 + t * 2 + Math.round(c * 2);
  // a wedge of air pushed ahead of it
  if (t) for (let i = 0; i < 12 + t * 6; i++) {
    const u = i / (12 + t * 6), h = Math.round(w * u);
    for (const s of [-1, 1]) px(g, i % 3 ? SPEED[t] : '#ffffff', tx + ux * (4 - i) - uy * h * s, ty + uy * (4 - i) + ux * h * s, 2, 2);
  }
  if (c >= 1) { const q = 2 + ((r.time >> 2) % 3); px(g, '#ffffff', tx - q, ty, q * 2 + 1, 1); px(g, '#ffffff', tx, ty - q, 1, q * 2 + 1); px(g, '#ffffff', tx - 1, ty - 1, 3, 3); }
  for (let i = 0; i < t; i++) { const ax = tx + (i - (t - 1) / 2) * 5; px(g, OUT, ax - 2, ty - 14, 5, 5); px(g, SPEED[t], ax - 1, ty - 13, 3, 3); }
}

// A thrust: the shaft is seen; this is the air it leaves.
export function drawThrust(g, r, s, cx, cy, len, k, fade) {
  const ux = Math.cos(s.angle), uy = Math.sin(s.angle), L = len * Math.min(1, k * 1.8), t = speedTier(r.world.player.fast), W = 2 + t + Math.round(3 * (s.lance || 0));
  g.globalAlpha = 0.85 * fade;
  for (let i = 10; i < L; i += 1) {
    const u = i / len, h = Math.max(0, Math.round(W * Math.sin(Math.min(1, u * 1.1) * Math.PI)));
    for (const d of [-1, 1]) px(g, i % 5 < 3 ? '#ffffff' : s.lance >= 1 || t > 1 ? SPEED[t] : r.bladeColor, cx + ux * i - uy * (h + 2) * d, cy + uy * i + ux * (h + 2) * d, 1, 1);
  }
  const q = 3 + t, tx = cx + ux * L, ty = cy + uy * L;
  px(g, '#ffffff', tx - q, ty, q * 2 + 1, 1);
  px(g, '#ffffff', tx, ty - q, 1, q * 2 + 1);
  px(g, SPEED[t], tx - 1, ty - 1, 3, 3);
  g.globalAlpha = 1;
}

// Speed lines behind a fast runner, and sparks at lightning speed.
export function drawSpeed(g, r, p, x, y) {
  const v = Math.abs(p.vx), bolt = r.world.mods.bolt;
  if (v < RUSHING || p.state === 'dead') return;
  const d = Math.sign(p.vx), t = speedTier(v), n = 2 + t;
  for (let i = 0; i < n; i++) {
    const l = 8 + ((r.time * 3 + i * 17) % 14) + t * 4, yy = y - 4 - ((i * 7 + (r.time >> 2) * 5) % 20);
    g.globalAlpha = 0.65 - i * 0.08;
    px(g, i % 2 ? '#ffffff' : bolt ? '#ffe95c' : SPEED[t], d > 0 ? x - 8 - l - i * 3 : x + 8 + i * 3, yy, l, 1);
  }
  g.globalAlpha = 1;
  if (bolt && quality.tier.particles !== false) for (let i = 0; i < 2; i++) {
    let ax = x - d * (4 + i * 9), ay = y - 6 - i * 8;
    for (let j = 0; j < 4; j++) { const bx = ax - d * 5, by = ay + (((r.time >> 1) + j + i) % 2 ? 4 : -4); g.fillStyle = j % 2 ? '#ffffff' : '#ffe95c'; for (let q = 0; q < 5; q++) g.fillRect(Math.round(ax + ((bx - ax) * q) / 5), Math.round(ay + ((by - ay) * q) / 5), 2, 1); ax = bx; ay = by; }
  }
}

// The pads: three arrows chasing each other along a brass plate.
export function drawBoosters(g, r, cam, vw) {
  for (const b of r.world.boosters || []) {
    const x = Math.round(b.x - cam.x), y = Math.round(b.y - cam.y), w = b.w + 8;
    if (x < -40 || x > vw + 40) continue;
    const lit = b.lit > 0;
    px(g, OUT, x - w - 1, y - 4, w * 2 + 2, 5);
    px(g, lit ? '#fff3a6' : '#c08a3a', x - w, y - 3, w * 2, 3);
    px(g, lit ? '#ffffff' : '#ffd27a', x - w, y - 3, w * 2, 1);
    for (let i = 0; i < 3; i++) {
      const on = lit || (r.time >> 3) % 3 === (b.dir > 0 ? i : 2 - i), cx = x + (i - 1) * 13, up = 11 + (lit ? 2 : 0);
      for (let j = -4; j <= 4; j++) { const X = cx + b.dir * (4 - Math.abs(j)); px(g, OUT, X - 3, y - up + j - 1, 7, 3); }
      for (let j = -4; j <= 4; j++) { const X = cx + b.dir * (4 - Math.abs(j)); px(g, on ? '#ffffff' : '#ffe95c', X - 2, y - up + j, 5, 1); if (!on) px(g, '#f0a02a', X + (b.dir > 0 ? -2 : 2), y - up + j, 1, 1); }
    }
  }
}

// Which way it ran, when what you are chasing is off the screen.
export function drawChase(g, r, cam, vw, vh) {
  for (const f of r.world.fruits) {
    if (f.dead || !(f.def.extra ? r.world.bossActive : f.def.gift && f.aggro)) continue;
    const x = f.x - cam.x, d = x < -f.r ? -1 : x > vw + f.r ? 1 : 0;
    if (!d || (!f.def.extra && Math.abs(x - vw / 2) > vw)) continue;
    const X = d < 0 ? 12 : vw - 12, Y = Math.max(50, Math.min(vh - 50, Math.round(f.y - f.r - cam.y))), o = (r.time >> 3) % 2;
    for (const [e, c] of [[1, OUT], [0, f.def.extra ? '#ffe95c' : '#ff9ab0']]) for (let i = -6 - e; i <= 6 + e; i++) { const l = 7 + e - Math.abs(i); if (l > 0) px(g, c, d > 0 ? X + o - 2 - e : X - o + 2 + e - l, Y + i, l + e, 1); }
  }
}

// Returns true if the event needs nothing more.
export function spearEvent(r, e) {
  const P = r.parts, p = r.world.player;
  switch (e.type) {
    case 'boost':
      audio.play('spring');
      audio.play('dash');
      r.shake(2, 6);
      for (let i = 0; i < 14; i++) P.spawn({ x: e.x + (Math.random() - 0.5) * 20, y: e.y - 3 - Math.random() * 8, vx: -e.dir * (0.6 + Math.random() * 2), vy: -Math.random() * 1.4, g: 0.05, life: 18, size: i % 3 ? 1 : 2, color: i % 2 ? '#ffe95c' : '#ffffff' });
      return true;
    case 'levelled':
      audio.play('cooldown');
      return true;
    case 'rush':
      audio.play('dash');
      r.moveName('rush', e.x, e.y - 14);
      P.spawn({ type: 'ring', x: e.x, y: e.y - 12, r: 20, size: 2, life: 12, color: '#ffe95c', g: 0 });
      return true;
    case 'vault':
      audio.play('spring');
      P.burst(e.x, e.y, 9, { color: ['#d8c8a8', '#ffffff'], speed: 1.8, life: 18, g: 0.08 });
      return true;
    case 'lanceHit':
      audio.play('stab');
      for (let i = 0; i < 6 + e.tier * 3; i++) { const a = e.angle + (i % 2 ? 1 : -1) * (0.3 + Math.random() * 0.8); P.spawn({ type: 'spark', x: e.x, y: e.y, vx: Math.cos(a) * (2 + Math.random() * 2), vy: Math.sin(a) * 3, g: 0.05, life: 14, color: i % 3 ? SPEED[e.tier] : '#ffffff' }); }
      r.cutFlashes.push({ x: e.x, y: e.y, a: e.angle, len: 22 + e.tier * 8, t: 8 });
      if (e.tier > 1) r.shake(2, 5);
      return true;
    case 'zap':
      audio.play('zap');
      P.burst(e.x, e.y, 9, { color: ['#ffe95c', '#ffffff', '#7ae0ff'], speed: 2.6, life: 16, type: 'spark', g: 0 });
      return true;
    case 'lychee':
      audio.play('awaken');
      r.flash('#fff6c0', 5);
      r.banner('LIGHTNING SPEED!', '#ffe95c');
      for (let i = 0; i < 24; i++) P.spawn({ type: 'spark', x: e.x, y: e.y, vx: Math.cos(i * 0.26) * 3, vy: Math.sin(i * 0.26) * 3, g: 0, life: 24, color: i % 2 ? '#ffe95c' : '#ffffff' });
      return true;
    case 'gift':
      if (e.id !== 'swiftness_boots') return false;
      audio.play('unlock');
      r.flash('#ffffff', 4);
      P.text(e.x, e.y - 34, 'KEEP RUNNING TO GO FASTER', '#7ae0c8', { life: 170, big: true });
      for (let i = 0; i < 18; i++) P.spawn({ type: 'spark', x: e.x, y: e.y, vx: Math.cos(i * 0.35) * 2.4, vy: Math.sin(i * 0.35) * 2.4, g: 0, life: 26, color: i % 2 ? '#7ae0c8' : '#ffffff' });
      return true;
  }
  if (e.type === 'slash' && (e.move === 'lance' || e.move === 'vault') && p.fast > RUSHING) r.shake(2, 6);
  return false;
}
