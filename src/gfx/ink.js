// The house style for props: draw flat shapes, then ink them like every other
// sprite: one dark pixel around the silhouette, lit from the top left, shaded
// at the bottom right. Stands in for a canvas context (fillStyle + fillRect),
// so it needs no pixel read-back and works in tests.
import { PixelBuf } from './canvas.js';

export const OUT = '#1a0f14';
const OR = 26, OG = 15, OB = 20;

export class Ink {
  // The sprite is one pixel larger on every side than what is drawn.
  constructor(w, h) {
    this.bw = w;
    this.bh = h;
    this.pb = new PixelBuf(w + 2, h + 2);
    this.fillStyle = OUT;
  }
  fillRect(x, y, w, h) {
    if (!/^#[0-9a-f]{6}$/i.test(this.fillStyle)) return;
    const [r, g, b] = PixelBuf.rgb(this.fillStyle), d = this.pb.d, W = this.pb.w;
    const x1 = Math.min(this.bw, x + w), y1 = Math.min(this.bh, y + h);
    for (let j = Math.max(0, y); j < y1; j++) {
      for (let i = Math.max(0, x), o = ((j + 1) * W + i + 1) * 4; i < x1; i++, o += 4) { d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255; }
    }
  }
  // color: the outline. light: how strongly edges are lit and shaded (0 = flat).
  ink(color = OUT, light = 0.2) {
    const { w, h, d } = this.pb;
    const N = [-1, 1, -w, w], N8 = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1];
    const isOut = (i) => d[i * 4 + 3] && d[i * 4] === OR && d[i * 4 + 1] === OG && d[i * 4 + 2] === OB;
    const each = (f) => { for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) f(y * w + x); };
    // hand-drawn edges thicker than a pixel are thinned to one
    for (let pass = 0; pass < 3; pass++) {
      const cut = [];
      each((i) => { if (isOut(i) && N.some((n) => !d[(i + n) * 4 + 3]) && !N8.some((n) => d[(i + n) * 4 + 3] && !isOut(i + n))) cut.push(i); });
      for (const i of cut) d[i * 4 + 3] = 0;
      if (!cut.length) break;
    }
    // the missing part of the outline
    const [r, g, b] = PixelBuf.rgb(color), add = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (d[i * 4 + 3]) continue;
      const solid = (j) => d[j * 4 + 3] && !isOut(j);
      if ((x > 0 && solid(i - 1)) || (x < w - 1 && solid(i + 1)) || (y > 0 && solid(i - w)) || (y < h - 1 && solid(i + w))) add.push(i);
    }
    const line = new Set(add);
    for (const i of add) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; }
    if (light) {
      const edge = (i) => line.has(i) || isOut(i);
      const tone = [];
      each((i) => { if (edge(i) || !d[i * 4 + 3]) return; if (edge(i + 1) || edge(i + w)) tone.push([i, -light]); else if (edge(i - 1) || edge(i - w)) tone.push([i, light]); });
      for (const [i, k] of tone) for (let c = 0; c < 3; c++) { const v = d[i * 4 + c]; d[i * 4 + c] = k < 0 ? v * (1 + k) : v + (255 - v) * k; }
    }
    return this;
  }
  toCanvas() { return this.pb.toCanvas(); }
}
