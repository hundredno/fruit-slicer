// The moving edge of the road (M10): a wall of ink rolling in from the left,
// drawn in the house style (one dark line around it, lit from the top left).
import { quality } from '../../core/quality.js';

const OUT = '#1a0f14';
const wave = (y, t) => Math.sin(y * 0.09 + t * 0.05) * 5 + Math.sin(y * 0.031 - t * 0.032) * 7;

export function drawEdge(g, w, cam, vw, vh, time) {
  const s = w.scroll;
  if (!s || !s.on || s.over) return;
  const x0 = s.edge - cam.x + 6; // the ink's front, on screen
  if (x0 < -16) return;
  const step = quality.tier.name === 'low' ? 4 : 2;
  for (let y = 0; y < vh; y += step) {
    const x = Math.round(x0 + wave(y + cam.y, time));
    if (x < 0) continue;
    g.fillStyle = OUT;
    g.fillRect(0, y, x + 2, step);
    g.fillStyle = '#2c2a44';
    g.fillRect(0, y, x, step);
    g.fillStyle = '#4a4a78';
    g.fillRect(Math.max(0, x - 5), y, Math.min(5, x), step);
    if (((y + Math.floor(time / 3)) >> 2) % 7 === 0) { g.fillStyle = '#9fb0e8'; g.fillRect(Math.max(0, x - 3), y, 3, step); }
  }
  // drops thrown ahead of it
  for (let i = 0; i < 7; i++) {
    const k = ((time * 0.8 + i * 37) % 60) / 60, y = (i * 53 + Math.floor((time + i * 37) / 75) * 29) % vh;
    const x = Math.round(x0 + wave(y + cam.y, time) + k * 18), r = k < 0.6 ? 3 : 2;
    if (x < 0) continue;
    g.fillStyle = OUT; g.fillRect(x - 1, y - 1, r + 2, r + 2);
    g.fillStyle = '#4a4a78'; g.fillRect(x, y, r, r);
  }
  // it is close: a mark by your side, blinking
  if (s.near && time % 20 < 13) {
    const y = Math.round(Math.max(26, Math.min(vh - 30, w.player.y - cam.y - 16)));
    const x = Math.round(Math.max(20, x0 + 20));
    for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { g.fillStyle = OUT; g.fillRect(x + k * 8 + i - 1, y - 6 + i - 1, 4, 14 - i * 2 + 2); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { g.fillStyle = k ? '#ffcf4a' : '#ff5b5b'; g.fillRect(x + k * 8 + i, y - 6 + i, 2, 13 - i * 2); }
  }
}
