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

// Break a sprite into n jagged pieces, as a heavy blow does: each piece has
// flesh along its broken edges. Two ways of breaking are kept per sprite.
export function shatterSprite(src, cx, cy, rad, n, flesh, variant = 0) {
  const key = n + '|' + variant, kept = src._bits || (src._bits = {});
  if (kept[key]) return kept[key];
  const w = src.width, h = src.height;
  const data = src._px || (src._px = src.getContext('2d').getImageData(0, 0, w, h).data);
  const rnd = (i) => { const v = Math.sin((i + 1) * 127.1 + variant * 311.7 + n * 17.3) * 43758.5453; return v - Math.floor(v); };
  // one piece in the middle, the rest around it
  const seeds = Array.from({ length: n }, (_, i) => {
    const a = ((i + rnd(i) * 0.7) / (n - 1)) * Math.PI * 2, d = i === n - 1 ? 0.12 : 0.5 + rnd(i + 40) * 0.35;
    return { x: cx + Math.cos(a) * rad * d, y: cy + Math.sin(a) * rad * d };
  });
  const fc = PixelBuf.rgb(flesh), dark = fc.map((v) => Math.max(0, v - 45));
  const own = new Int8Array(w * h).fill(-1), gap = new Float32Array(w * h);
  const box = seeds.map(() => ({ x0: w, y0: h, x1: -1, y1: -1 }));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * 4 + 3] < 128) continue;
    // a little noise makes the breaks jagged
    const jx = x + 0.5 + (rnd((x >> 1) * 7 + (y >> 1) * 53) - 0.5) * 1.3, jy = y + 0.5 + (rnd((x >> 1) * 31 + (y >> 1) * 11) - 0.5) * 1.3;
    let a = 1e9, b = 1e9, k = 0;
    for (let i = 0; i < n; i++) {
      const d = Math.hypot(jx - seeds[i].x, jy - seeds[i].y);
      if (d < a) { b = a; a = d; k = i; } else if (d < b) b = d;
    }
    own[y * w + x] = k;
    gap[y * w + x] = b - a;
    const q = box[k];
    q.x0 = Math.min(q.x0, x); q.y0 = Math.min(q.y0, y); q.x1 = Math.max(q.x1, x); q.y1 = Math.max(q.y1, y);
  }
  const out = [];
  box.forEach((q, k) => {
    if (q.x1 < 0) return;
    const pb = new PixelBuf(q.x1 - q.x0 + 3, q.y1 - q.y0 + 3);
    let sx = 0, sy = 0, c = 0;
    for (let y = q.y0; y <= q.y1; y++) for (let x = q.x0; x <= q.x1; x++) {
      const p = y * w + x;
      if (own[p] !== k) continue;
      sx += x + 0.5; sy += y + 0.5; c++;
      const i = p * 4, o = ((y - q.y0 + 1) * pb.w + x - q.x0 + 1) * 4;
      const col = gap[p] < 2.4 ? fc : gap[p] < 3.6 ? dark : [data[i], data[i + 1], data[i + 2]];
      pb.d[o] = col[0]; pb.d[o + 1] = col[1]; pb.d[o + 2] = col[2]; pb.d[o + 3] = 255;
    }
    if (c < 4) return;
    pb.outline('#1a0f14'); // a chunk of its own, drawn like everything else
    out.push({ img: pb.toCanvas(), dx: sx / c - cx, dy: sy / c - cy, ox: sx / c - q.x0 + 1, oy: sy / c - q.y0 + 1, rad: Math.sqrt(c / Math.PI) });
  });
  return (kept[key] = out);
}
