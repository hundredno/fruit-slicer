// Canvas helpers. Everything is drawn with smoothing off for crisp pixels.
export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}
export function ctx2d(c) {
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return g;
}

// Small RGBA pixel buffer for procedural sprites, converted to a canvas once.
export class PixelBuf {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.d = new Uint8ClampedArray(w * h * 4);
  }
  static rgb(hex) {
    if (typeof hex !== 'string') return hex;
    const n = parseInt(hex.slice(1), 16);
    if (hex.length === 4) {
      const r = (n >> 8) & 15, g = (n >> 4) & 15, b = n & 15;
      return [r * 17, g * 17, b * 17, 255];
    }
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
  }
  set(x, y, col) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || !col) return;
    const c = PixelBuf.rgb(col);
    const i = (y * this.w + x) * 4;
    this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = c[3] == null ? 255 : c[3];
  }
  clear(x, y) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.d[(y * this.w + x) * 4 + 3] = 0;
  }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.d[(y * this.w + x) * 4 + 3];
  }
  rect(x, y, w, h, col) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, col);
  }
  ellipse(cx, cy, rx, ry, colFn) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        const d = dx * dx + dy * dy;
        if (d <= 1) this.set(x, y, typeof colFn === 'function' ? colFn(x, y, dx, dy, d) : colFn);
      }
    }
  }
  line(x0, y0, x1, y1, col) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, col);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  thick(x0, y0, x1, y1, w, col) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    const r = (w - 1) / 2;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
      this.rect(Math.round(x - r), Math.round(y - r), w, w, col);
    }
  }
  // Add a 1px outline around all opaque pixels.
  outline(col = '#1a0f14', diag = false) {
    const src = new Uint8ClampedArray(this.d);
    const at = (x, y) => (x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : src[(y * this.w + x) * 4 + 3]);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (at(x, y)) continue;
        let n = at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1);
        if (!n && diag) n = at(x - 1, y - 1) || at(x + 1, y - 1) || at(x - 1, y + 1) || at(x + 1, y + 1);
        if (n) this.set(x, y, col);
      }
    }
  }
  toCanvas() {
    const c = makeCanvas(this.w, this.h);
    c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0);
    return c;
  }
}

export function shade(hex, amt) {
  const [r, g, b] = PixelBuf.rgb(hex);
  const f = (v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return '#' + [f(r), f(g), f(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

// Nearest-neighbour rotation of a sprite (bake time only) to keep pixel art crisp.
export function rotateNN(src, angle, size) {
  const sw = src.width, sh = src.height;
  // read the source pixels once per sprite, not once per angle
  const sd = src._px || (src._px = src.getContext('2d').getImageData(0, 0, sw, sh).data);
  const out = new PixelBuf(size, size);
  const cx = size / 2, cy = size / 2;
  const scx = sw / 2, scy = sh / 2;
  const cos = Math.cos(-angle), sin = Math.sin(-angle);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const sx = Math.floor(dx * cos - dy * sin + scx);
      const sy = Math.floor(dx * sin + dy * cos + scy);
      if (sx < 0 || sy < 0 || sx >= sw || sy >= sh) continue;
      const i = (sy * sw + sx) * 4;
      if (sd[i + 3] < 128) continue;
      const o = (y * size + x) * 4;
      out.d[o] = sd[i]; out.d[o + 1] = sd[i + 1]; out.d[o + 2] = sd[i + 2]; out.d[o + 3] = 255;
    }
  }
  return out.toCanvas();
}
