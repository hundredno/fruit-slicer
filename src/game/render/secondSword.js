// The second sword as drawn (prompt_4, M10): a second saya on the hip, and the
// blade in the other hand whenever the first is drawn. Also the marks and the
// flying X of the two-sword combos.
import { sayaMouth, backHand } from '../../gfx/samurai.js';
import { drawKatana } from '../../gfx/katanaArt.js';

const OUT = '#1a0f14';
// The second saya hangs a little under the first.
export const SAYA2 = { x: 1, y: 3 };

// Angle and place of the blade in the back hand, relative to the feet.
function pose(p, frame, samurai, katana) {
  const f = p.facing, s = p.slash;
  const at = (x) => (f > 0 ? x : Math.PI - x); // an angle for facing right, mirrored
  const h = backHand(samurai, frame, f);
  if (p.state === 'flip') {
    if (p.flip.phase !== 'flip') return { x: h.x - f * 2, y: h.y + 3, ang: Math.PI / 2 };
    return { x: h.x, y: h.y, ang: at(-0.8) };
  }
  if (frame === 'slamLand') return { x: -f * 8, y: -4, ang: at(1.75), variant: 'half' };
  if (s && !s.swipe) {
    // it starts a moment after the first and crosses its cut
    const k = Math.max(0, Math.min(1, (s.t - 2) / Math.max(1, Math.ceil(s.dur * 0.6))));
    const e = 1 - (1 - k) * (1 - k);
    const m = s.move;
    if (m === 'xslash') return { x: h.x + f * Math.round(8 * e), y: h.y - 2, ang: s.angle + f * (1.5 - 2.7 * e) };
    if (m === 'scissor' || m === 'rising') return { x: h.x + f * Math.round(7 * e), y: h.y - Math.round(6 * e), ang: at(1.9 - 3.1 * e) };
    if (m === 'twincounter' || m === 'riposte') return { x: h.x + f * Math.round(-4 + 13 * e), y: h.y - 3, ang: s.angle + f * 0.12 };
    if (m === 'step' || m === 'crossing' || m === 'stab') return { x: h.x, y: h.y, ang: at(Math.PI - 0.5) };
    return { x: h.x + f * Math.round(5 * e), y: h.y, ang: at(2.2 - 2.4 * e) };
  }
  if (frame === 'parry') return { x: h.x + f * 4, y: h.y - 2, ang: at(-1.05) };
  if (frame.startsWith('run')) return { x: -f * 5, y: h.y + 2, ang: at(Math.PI - 0.05) };
  if (frame === 'cutHi') return { x: h.x, y: h.y, ang: at(-2.5) };
  if (frame === 'dash') return { x: h.x, y: h.y, ang: at(Math.PI - 0.25) };
  if (frame === 'jump' || frame === 'fall') return { x: h.x, y: h.y, ang: at(2.5) };
  if (frame === 'slide') return { x: h.x, y: h.y, ang: at(Math.PI - 0.1) };
  void katana;
  return { x: h.x, y: h.y, ang: at(2.45) };
}

// Behind the body: the blade in the back hand, or its hilt out of the saya.
export function drawSecond(g, r, p, frame, x, y) {
  const k = r.katana2;
  if (!k || frame === 'dead') return;
  const f = p.facing;
  if (p.sheath === 'in' || (p.sheath === 'sheathing' && p.sheathT > 10) || frame.startsWith('climb') || frame === 'wall' || frame === 'mantle' || frame === 'hurt') {
    const m = sayaMouth(r.samurai, frame, f);
    const ax = m.x + SAYA2.x * f, ay = m.y + SAYA2.y;
    drawKatana(g, k, x + Math.round(ax - Math.cos(m.angle) * 6), y + Math.round(ay - Math.sin(m.angle) * 6), m.angle, f, 'hilt');
    return;
  }
  const s = pose(p, frame, r.samurai, k);
  drawKatana(g, k, x + Math.round(s.x), y + Math.round(s.y), s.ang, f, s.variant || 'full');
}

// Two crossed cuts, outlined like everything else.
export function drawX(g, x, y, r, angle, color, thin = 1) {
  const line = (a, w, col) => {
    g.fillStyle = col;
    const ca = Math.cos(a), sa = Math.sin(a);
    for (let i = -r; i <= r; i++) {
      const q = Math.max(1, Math.round(w * thin * Math.min(1, (1 - Math.abs(i) / (r + 1)) * 2.4)));
      g.fillRect(Math.round(x + ca * i - q / 2), Math.round(y + sa * i - q / 2), q, q);
    }
  };
  const a1 = angle + 0.95, a2 = angle - 0.95;
  for (const a of [a1, a2]) line(a, 6, OUT);
  for (const a of [a1, a2]) line(a, 4, color);
  for (const a of [a1, a2]) line(a, 2, '#ffffff');
}
