// Split a sprite along the actual slash line, pixel-exact (no anti-aliasing),
// with a band of flesh colour along the cut so the halves look juicy.
import { PixelBuf } from './canvas.js';

export function splitSprite(src, cx, cy, angle, offset, flesh) {
  const w = src.width, h = src.height;
  // Sprite pixels are read once and cached on the canvas (no repeated readback).
  const data = src._px || (src._px = src.getContext('2d').getImageData(0, 0, w, h).data);
  const a = new PixelBuf(w, h), b = new PixelBuf(w, h);
  const nx = -Math.sin(angle), ny = Math.cos(angle);
  const fc = PixelBuf.rgb(flesh);
  const fd = [Math.max(0, fc[0] - 40), Math.max(0, fc[1] - 40), Math.max(0, fc[2] - 40), 255];
  let ca = 0, cb = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (data[i + 3] < 128) continue;
      const s = (x + 0.5 - cx) * nx + (y + 0.5 - cy) * ny - offset;
      const t = s < 0 ? a : b;
      if (s < 0) ca++; else cb++;
      const d = Math.abs(s);
      const o = i;
      if (d < 1.2) {
        t.d[o] = fc[0]; t.d[o + 1] = fc[1]; t.d[o + 2] = fc[2]; t.d[o + 3] = 255;
      } else if (d < 2.4 && data[i] + data[i + 1] + data[i + 2] > 90) {
        t.d[o] = fd[0]; t.d[o + 1] = fd[1]; t.d[o + 2] = fd[2]; t.d[o + 3] = 255;
      } else {
        t.d[o] = data[i]; t.d[o + 1] = data[i + 1]; t.d[o + 2] = data[i + 2]; t.d[o + 3] = 255;
      }
    }
  }
  return { a: a.toCanvas(), b: b.toCanvas(), nx, ny, ca, cb };
}
