// PWA icons generated at build time from pixel art (P18): a 32x32 sprite of a
// sliced watermelon and a katana, scaled with nearest-neighbour and encoded as
// PNG with node:zlib. No image files live in the repo.
import zlib from 'node:zlib';

const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16), 255];

export function iconPixels() {
  const N = 32;
  const px = new Array(N * N).fill(null);
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) px[y * N + x] = c; };
  // watermelon half, cut face up-left
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - 15.5, dy = y - 17.5;
    const d = Math.hypot(dx, dy);
    if (d < 12.5 && dy > -dx * 0.25 - 2) {
      let c = '#d8343f'; // flesh
      if (d > 11.3) c = '#2f8a3a'; // rind
      else if (d > 10.2) c = '#8fd16a';
      else if (d > 9.4) c = '#f6f2e6';
      if (c === '#d8343f' && ((x * 7 + y * 3) % 11 === 0) && d < 8.5) c = '#1a0f14'; // seeds
      if (c === '#d8343f' && dx < -2 && dy < 2) c = '#ff5b6a';
      set(x, y, c);
    }
  }
  // katana across the top-right
  for (let i = 0; i < 26; i++) {
    const x = 4 + i, y = 25 - i;
    if (i < 6) { set(x, y, '#3a2414'); set(x + 1, y, '#6b4428'); continue; } // grip
    if (i === 6 || i === 7) { for (let k = -2; k <= 2; k++) set(x + k, y + k, '#ffcf4a'); continue; } // tsuba
    set(x, y, '#f4f0ff');
    set(x + 1, y, '#c8cbe0');
    set(x, y - 1, '#ffffff');
  }
  // outline
  const out = px.slice();
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (px[y * N + x]) continue;
    const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const xx = x + a, yy = y + b; return xx >= 0 && yy >= 0 && xx < N && yy < N && px[yy * N + xx]; });
    if (n) out[y * N + x] = '#1a0f14';
  }
  return { N, px: out };
}

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
export function encodePng(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// size: output px; maskable icons keep the art inside the 80% safe zone.
export function makeIcon(size, { maskable = false } = {}) {
  const { N, px } = iconPixels();
  const bg = hex('#1d1430');
  const rgba = Buffer.alloc(size * size * 4);
  const pad = maskable ? Math.round(size * 0.14) : Math.round(size * 0.04);
  const scale = Math.floor((size - pad * 2) / N);
  const off = Math.floor((size - scale * N) / 2);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sx = Math.floor((x - off) / scale), sy = Math.floor((y - off) / scale);
    const c = sx >= 0 && sy >= 0 && sx < N && sy < N ? px[sy * N + sx] : null;
    const v = c ? hex(c) : bg;
    rgba.set(v, (y * size + x) * 4);
  }
  return encodePng(size, size, rgba);
}
