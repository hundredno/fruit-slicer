// Everything the mace adds to the screen (M11): how it is carried and held, the
// mark on the ground that shows where a drop will land and how hard, and the
// sparks and dust of its blows. Also the puff of the Cloudbreaker Boots.
import { drawKatana } from '../../gfx/katanaArt.js';
import { handOffset } from '../../gfx/samurai.js';
import { ITEMS } from '../../data/items.js';
import { dropCue, falling, ringReach } from '../sim/mace.js';
import { spearAngle } from './spearFx.js';
import { audio } from '../../core/audio.js';

const OUT = '#1a0f14';
// from a tap to a landslide; the marks also count 0 to 3 pips, for any eye
export const TIER = ['#c9d1db', '#ffe07a', '#ff9a4a', '#ff4a5e'];
const px = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

export const holdsMace = (r) => !!(r.katana && r.katana.mace);

// On the back instead of in the hands: standing idle, climbing, hanging on.
export const onBack = (p, frame) => p.sheath === 'in' || (p.sheath === 'sheathing' && p.sheathT > 10) || frame.startsWith('climb') || frame === 'wall' || frame === 'mantle';

// Angle for the frames without a blow; null = leave it to the usual pose.
export function maceAngle(p, frame) {
  const f = p.facing, at = (a) => (f > 0 ? a : Math.PI - a);
  if (p.slash) return null;
  if (p.state === 'flip') return Math.PI / 2;
  if (frame.startsWith('run')) return at(-2.55); // over the shoulder
  if (frame === 'jump') return at(-2.3);
  if (frame === 'fall') return at(falling(p) >= 3 ? -1.75 : -2.1); // lifted, ready
  if (frame.startsWith('idle') || frame === 'land') return at(0.55); // its head rests on the ground
  return null;
}

// Behind the body: the second sword on the back, and the mace when put away.
export function drawBack(g, r, p, frame, x, y) {
  const f = p.facing;
  if (frame === 'dead' || p.state === 'flip') return;
  const low = p.state === 'slide' ? 8 : 0;
  if (r.gear && r.gear.second) {
    const c = ((ITEMS[r.gear.second.saya] || {}).colors) || { p: '#3d3a40', s: '#c9a24a' };
    for (const [o, col] of [[1, OUT], [0, c.p]]) for (let i = 0; i < 15; i++) px(g, col, x - f * (1 + i * 0.55) - 1 - o, y - 20 + i + low - o, 2 + o * 2, 1 + o * 2);
    px(g, c.s, x - f * 9 - 1, y - 6 + low, 2, 2);
    drawKatana(g, r.katana2, x + f * 2, y - 24 + low, f > 0 ? 2.1 : Math.PI - 2.1, f, 'hilt');
  }
  if (onBack(p, frame)) drawKatana(g, r.katana, x - f * 1, y - 10 + low, f > 0 ? -2.05 : Math.PI + 2.05, f);
}
export function drawHeld(g, r, p, frame, x, y, pose) {
  if (onBack(p, frame) || frame === 'dead') return;
  const h = handOffset(r.samurai, frame, p.facing), a = r.katana.spear ? spearAngle(r, p, frame) : maceAngle(p, frame);
  drawKatana(g, r.katana, x + h.x + pose.ox, y + h.y + pose.oy, a == null ? pose.ang : a, p.facing);
}

// The swing: the heavy head dragging a thick, fading blur behind it. (A thin
// bright crescent is what a sword leaves.)
export function drawSwing(g, r, cx, cy, reach, { a0, span, dir }, e, fade, flat) {
  const R = r.katana.headR || 7, d = reach * 0.82;
  for (let i = 9; i >= 1; i--) {
    const u = e - 0.12 - i * 0.07; // it trails the head, which stays in plain sight
    if (u < 0) continue;
    const a = a0 + dir * span * u, q = Math.round(R * (1.05 - i * 0.075));
    const x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d * flat);
    g.globalAlpha = fade * (0.42 - i * 0.036);
    g.fillStyle = i < 4 ? r.bladeColor : '#cfc4b4';
    for (let j = -q; j <= q; j++) { const w = Math.round(Math.sqrt(q * q - j * j)); g.fillRect(x - w, y + j, w * 2 + 1, 1); }
  }
  g.globalAlpha = 1;
}

// Where a fruit is crushed: a burst of thick rays, not a cut across it.
export function drawImpact(g, t, cam) {
  const k = 1 - t.t / 8, x = Math.round(t.x - cam.x), y = Math.round(t.y - cam.y), L = t.len / 2;
  for (const [o, c] of [[1, OUT], [0, '#ffffff']]) for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.3, long = i % 2 ? 0.7 : 1;
    for (let q = L * (0.35 + k * 0.5); q < L * (0.7 + k * 0.6) * long; q += 2) { const w = 3 - Math.round(k * 2) + o * 2; g.fillStyle = c; g.fillRect(Math.round(x + Math.cos(a) * q - w / 2), Math.round(y + Math.sin(a) * q - w / 2), w, w); }
  }
}

// The shadow on the ground (or on the fruit) under you.
export function drawCue(g, r, cam) {
  const q = dropCue(r.world);
  if (!q || (q.blocks < 1.5 && !q.fruit)) return;
  const x = Math.round(q.x - cam.x), y = Math.round(q.y - cam.y), c = TIER[q.tier], w = 7 + q.tier * 3;
  g.globalAlpha = 0.35;
  px(g, '#000000', x - w + 1, y - 1, w * 2 - 2, 2);
  g.globalAlpha = 1;
  const b = r.time % 20 < 10 ? 1 : 0;
  for (const s of [-1, 1]) {
    const ex = x + s * (w + b);
    px(g, OUT, ex - 2, y - 6, 4, 7);
    px(g, c, ex - 1, y - 5, 2, 5);
    px(g, c, s < 0 ? ex - 1 : ex - 2, y - 2, 4, 2);
  }
  for (let i = 0; i < q.tier; i++) { const ax = x + (i - (q.tier - 1) / 2) * 5; px(g, OUT, ax - 2, y - 9 - b, 5, 5); px(g, c, ax - 1, y - 8 - b, 3, 3); }
}

// A shock running along the floor while the Ground Ring lasts.
export function drawRing(g, r, p, x, y) {
  const s = p.slash;
  if (!s || s.move !== 'ring' || s.t > 13) return;
  const d = ringReach(p, s.t), a = s.t > 9 ? (13 - s.t) / 4 : 1;
  g.globalAlpha = Math.max(0, a);
  for (const k of [-1, 1]) for (let i = 0; i < 5; i++) {
    const X = x + k * (d - i * 6), H = Math.max(2, 13 - i * 3);
    if (d - i * 6 < 4) break;
    px(g, OUT, X - 3, y - H - 1, 6, H + 1);
    px(g, i ? '#ffb06a' : '#ffffff', X - 2, y - H, 4, H);
  }
  g.globalAlpha = 1;
}

// The Iron Durian: riveted plate while it holds, a glowing dent while it does not.
export function drawIron(g, x, y, f, time) {
  const r = f.r, cy = y - r;
  if (f.iron > 0) {
    for (const [a, w] of [[-0.55, 0.8], [0, 1], [0.55, 0.8]]) {
      const yy = Math.round(cy + a * r), hw = Math.round(r * w);
      px(g, OUT, x - hw - 1, yy - 3, hw * 2 + 2, 7);
      px(g, '#8a94a4', x - hw, yy - 2, hw * 2, 5);
      px(g, '#d8e4f0', x - hw, yy - 2, hw * 2, 1);
      for (let i = -hw + 3; i < hw - 1; i += 8) px(g, '#3a4250', x + i, yy, 2, 2);
    }
    return;
  }
  const c = f.softT < 90 && time % 12 < 6 ? '#8a94a4' : '#ff8a2a';
  for (const [dx, dy, l] of [[-0.5, -0.4, 9], [0.1, 0, 12], [-0.2, 0.45, 9]]) { px(g, OUT, x + dx * r - 1, cy + dy * r - 1, l + 2, 5); px(g, c, x + dx * r, cy + dy * r, l, 3); px(g, '#fff3a6', x + dx * r + 2, cy + dy * r + 1, l - 5, 1); }
}
// The boots on their shrine, until you have them.
export function drawGifts(g, r, cam, icon) {
  for (const s of r.world.giftList || []) {
    if (r.world.gifts.has(s.ability)) continue;
    const x = Math.round(s.x * 16 + 8 - cam.x), y = Math.round((s.y + 1) * 16 - cam.y - 26 + Math.sin(r.time * 0.06) * 2);
    g.drawImage(icon(s.item, null, 16), x - 8, y - 8);
  }
}

const dust = (P, x, y, n, sp) => { for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1; P.spawn({ x: x + d * (3 + i), y: y - 1, vx: d * (0.6 + Math.random() * sp), vy: -0.4 - Math.random() * sp * 0.6, g: 0.1, life: 16 + (i % 8), size: 2, color: i % 3 ? '#d8c8a8' : '#ffffff' }); } };

// Returns true if the event was the mace's own.
export function maceEvent(r, e) {
  const P = r.parts, p = r.world.player;
  if (e.type === 'dropStart') {
    audio.play('dive');
    r.moveName('drop', e.x, e.y - 20);
    return true;
  }
  if (e.type === 'bootLeap') {
    audio.play('jump');
    audio.play('spring');
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28; P.spawn({ x: e.x + Math.cos(a) * 6, y: e.y + Math.sin(a) * 2, vx: Math.cos(a) * 1.5, vy: 0.4 + Math.sin(a) * 0.5, g: -0.01, life: 22, size: i % 3 ? 3 : 2, color: i % 2 ? '#ffffff' : '#cfe8ff' }); }
    P.spawn({ type: 'ring', x: e.x, y: e.y, r: 14, size: 2, life: 12, color: '#ffffff', g: 0 });
    return true;
  }
  if (e.type === 'gift') {
    audio.play('unlock');
    r.flash('#ffffff', 4);
    P.text(e.x, e.y - 34, 'HOLD JUMP TO LEAP', '#ffb06a', { life: 170, big: true });
    for (let i = 0; i < 18; i++) P.spawn({ type: 'spark', x: e.x, y: e.y, vx: Math.cos(i * 0.35) * 2.4, vy: Math.sin(i * 0.35) * 2.4, g: 0, life: 26, color: i % 2 ? '#ffb06a' : '#ffffff' });
    return true;
  }
  if (e.type === 'smash') {
    const c = TIER[e.tier];
    audio.play('groundSlam');
    if (e.tier > 1) audio.play('crit');
    r.shake(1 + e.tier * 2, 6 + e.tier * 4);
    if (e.tier > 1) r.flash('#fff3c0', 3);
    for (let i = 1; i <= e.tier; i++) P.spawn({ type: 'ring', x: e.x, y: e.y, r: e.r + i * 9, size: 2, life: 9 + i * 3, color: i === 1 ? '#ffffff' : c, g: 0 });
    P.burst(e.x, e.y, 6 + e.tier * 5, { color: [c, '#ffffff', '#ffcf4a'], speed: 2 + e.tier * 0.7, life: 20, size: 2, g: 0.12 });
    if (e.tier > 1) P.text(e.x, e.y - 18, e.tier > 2 ? 'CRUSHED!' : 'SMASH!', c, { life: 46, big: true, scale: 2 });
    return true;
  }
  if (e.type === 'groundSlam' && e.drop) {
    audio.play(e.blocks >= 5 ? 'groundSlam' : 'land');
    if (e.n && r.demo) return true;
    r.slamT = 14;
    dust(P, e.x, e.y, Math.min(26, 6 + Math.round(e.blocks * 2)), 1 + Math.min(10, e.blocks) * 0.16);
    r.cracks.push({ x: e.x, y: e.y, t: 70 });
    r.shake(Math.min(5, 1 + e.blocks * 0.4), 9);
    return true;
  }
  if (e.type === 'slash' && e.move === 'ring') {
    audio.play('groundSlam');
    r.slamT = 14;
    r.shake(3, 8);
    dust(P, e.x, p.y, 18, 2);
    return false;
  }
  if (e.type === 'slash' && e.move === 'upswing') dust(P, e.x, p.y, 10, 1.4);
  return false;
}
