// Shared animated canvas backdrop for menu scenes (title, camp, forge).
import { backdrop, tileSprites } from '../../gfx/tiles.js';
import { disc } from '../../gfx/particles.js';
import { quality } from '../../core/quality.js';
import { settings } from '../../core/settings.js';
import { fruitSprite } from '../../gfx/fruitArt.js';

export function drawMenuBackdrop(g, vw, vh, t, { scroll = 0.3, groundY = null } = {}) {
  const bg = backdrop();
  g.drawImage(bg.sky, 0, 0, 1, 256, 0, 0, vw, vh);
  disc(g, Math.round(vw * 0.72), Math.round(vh * 0.3), 20, '#ffcf8a');
  disc(g, Math.round(vw * 0.72), Math.round(vh * 0.3), 15, '#fff0c0');
  const camX = t * scroll;
  const gy = groundY ?? vh - 40;
  if (settings.parallax) {
    let drawn = 0;
    for (const L of bg.layers) {
      if (drawn >= quality.tier.parallax) break;
      drawn++;
      const W = L.img.width;
      const ox = -(((camX * L.k) % W) + W) % W;
      const oy = Math.round(gy - L.img.height * (1 - L.y) - 10);
      if (L.alpha) g.globalAlpha = L.alpha;
      for (let x = ox; x < vw; x += W) g.drawImage(L.img, Math.round(x), oy);
      if (L.alpha) g.globalAlpha = 1;
    }
  }
  const sp = tileSprites();
  const off = -Math.floor(camX % 16);
  for (let x = off; x < vw; x += 16) {
    const v = Math.abs(Math.floor((x - off + camX) / 16)) % 4;
    g.drawImage(sp.groundTop[v], x, gy);
    for (let y = gy + 16; y < vh; y += 16) g.drawImage(sp.ground[v], x, y);
  }
  return gy;
}

// A few fruit hopping along the ground for life.
export function drawHoppers(g, vw, gy, t) {
  const types = ['apple', 'pineapple', 'coconut', 'watermelon'];
  for (let i = 0; i < 4; i++) {
    const s = fruitSprite(types[i], Math.floor(t / 90 + i) % 7 === 0 ? 'blink' : 'idle');
    const period = 900 + i * 170;
    const x = vw + 40 - (((t * (0.45 + i * 0.07)) + i * 260) % (vw + 120));
    const hop = Math.abs(Math.sin((t + i * 40) * 0.06)) * 10;
    g.save();
    g.translate(Math.round(x), Math.round(gy - hop));
    g.scale(-1, 1);
    g.drawImage(s.canvas, -s.ox, -s.oy);
    g.restore();
    void period;
  }
}
