// Pixel UI font: builds a small TrueType font at runtime from the same 5x7
// bitmap glyphs the canvas text uses, and registers it with the FontFace API.
// Menus and panels then share the in-game lettering, with no font download.
// Lowercase maps onto the capitals (8-bit style). One glyph pixel is 1/8 em,
// so a font size of 8, 16 or 24 CSS px draws whole pixels at DPR 1; the
// --fs-* variables pick sizes that land on whole device pixels.
import { GLYPHS } from './font.js';

const U = 128; // font units per glyph pixel
const EM = 8 * U;
const ASC = EM; // 7 rows of glyph plus a row of headroom
const DESC = 2 * U;
export const PIXEL_FONT = 'FSPixel';

// Build one glyph's outline: each row's runs of pixels become rectangles,
// and identical runs on consecutive rows merge into taller rectangles.
function outline(rows) {
  const rects = [];
  const open = new Map(); // "x0,x1" -> rect still growing downwards
  rows.forEach((row, r) => {
    const runs = [];
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== '#') continue;
      let e = x;
      while (e + 1 < row.length && row[e + 1] === '#') e++;
      runs.push([x, e + 1]);
      x = e;
    }
    const seen = new Set();
    for (const [a, b] of runs) {
      const k = a + ',' + b;
      seen.add(k);
      const o = open.get(k);
      if (o && o.r1 === r) o.r1 = r + 1;
      else {
        const nr = { x0: a, x1: b, r0: r, r1: r + 1 };
        rects.push(nr);
        open.set(k, nr);
      }
    }
    for (const k of [...open.keys()]) if (!seen.has(k)) open.delete(k);
  });
  // Font space: y up, baseline under row 6; clockwise contours.
  return rects.map(({ x0, x1, r0, r1 }) => {
    const X0 = x0 * U, X1 = x1 * U, Y1 = (7 - r0) * U, Y0 = (7 - r1) * U;
    return [[X0, Y0], [X0, Y1], [X1, Y1], [X1, Y0]];
  });
}

class W {
  constructor() { this.b = []; }
  u8(v) { this.b.push(v & 255); return this; }
  u16(v) { this.b.push((v >> 8) & 255, v & 255); return this; }
  i16(v) { return this.u16(v < 0 ? v + 65536 : v); }
  u32(v) { this.u16((v >>> 16) & 65535); return this.u16(v & 65535); }
  tag(s) { for (let i = 0; i < 4; i++) this.u8(s.charCodeAt(i)); return this; }
  pad4() { while (this.b.length % 4) this.b.push(0); return this; }
  get len() { return this.b.length; }
}

function checksum(bytes) {
  let s = 0;
  for (let i = 0; i < bytes.length; i += 4) s = (s + ((bytes[i] << 24) | ((bytes[i + 1] || 0) << 16) | ((bytes[i + 2] || 0) << 8) | (bytes[i + 3] || 0))) >>> 0;
  return s;
}

export function buildPixelFont() {
  // Glyph list: .notdef, space, then every bitmap glyph.
  const glyphs = [{ code: null, rows: null, w: 4 }, { code: 32, rows: null, w: 3 }];
  const cmap = new Map([[32, 1]]);
  for (const [ch, s] of Object.entries(GLYPHS)) {
    const rows = s.split('|');
    const id = glyphs.length;
    glyphs.push({ code: ch.codePointAt(0), rows, w: rows[0].length });
    cmap.set(ch.codePointAt(0), id);
  }
  for (let c = 97; c <= 122; c++) {
    const up = cmap.get(c - 32);
    if (up != null && !cmap.has(c)) cmap.set(c, up);
  }
  const lowO = 0x14d; // o-macron maps onto the capital
  if (cmap.has(0x14c)) cmap.set(lowO, cmap.get(0x14c));
  cmap.set(0xa0, 1); // nbsp

  // glyf + loca
  const glyf = new W();
  const loca = [];
  let maxPts = 0, maxCont = 0;
  const metrics = [];
  let bxMin = 0, bxMax = 0, byMax = 0;
  for (const g of glyphs) {
    loca.push(glyf.len);
    const adv = (g.w + 1) * U;
    if (!g.rows) {
      metrics.push({ adv, lsb: 0 });
      continue;
    }
    const cont = outline(g.rows);
    if (!cont.length) {
      metrics.push({ adv, lsb: 0 });
      continue;
    }
    let xMin = Infinity, yMin = Infinity, xMax = -Infinity, yMax = -Infinity;
    for (const c of cont) for (const [x, y] of c) { xMin = Math.min(xMin, x); yMin = Math.min(yMin, y); xMax = Math.max(xMax, x); yMax = Math.max(yMax, y); }
    bxMax = Math.max(bxMax, xMax);
    byMax = Math.max(byMax, yMax);
    glyf.i16(cont.length).i16(xMin).i16(yMin).i16(xMax).i16(yMax);
    let n = 0;
    for (const c of cont) { n += c.length; glyf.u16(n - 1); }
    glyf.u16(0); // no instructions
    for (let i = 0; i < n; i++) glyf.u8(1); // every point on-curve, 16-bit deltas
    let px = 0, py = 0;
    const pts = cont.flat();
    for (const [x] of pts) { glyf.i16(x - px); px = x; }
    for (const [, y] of pts) { glyf.i16(y - py); py = y; }
    glyf.pad4();
    maxPts = Math.max(maxPts, n);
    maxCont = Math.max(maxCont, cont.length);
    metrics.push({ adv, lsb: xMin });
  }
  loca.push(glyf.len);
  const nG = glyphs.length;
  const advMax = Math.max(...metrics.map((m) => m.adv));

  const tables = {};
  const head = new W();
  head.u32(0x00010000).u32(0x00010000).u32(0).u32(0x5f0f3cf5).u16(0x000b).u16(EM)
    .u32(0).u32(0).u32(0).u32(0)
    .i16(bxMin).i16(0).i16(bxMax).i16(byMax).u16(0).u16(8).i16(2).i16(1).i16(0);
  tables.head = head;
  const hhea = new W();
  hhea.u32(0x00010000).i16(ASC).i16(-DESC).i16(0).u16(advMax).i16(0).i16(0).i16(bxMax)
    .i16(1).i16(0).i16(0).i16(0).i16(0).i16(0).i16(0).i16(0).u16(nG);
  tables.hhea = hhea;
  const maxp = new W();
  maxp.u32(0x00010000).u16(nG).u16(maxPts).u16(maxCont).u16(0).u16(0).u16(2)
    .u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0);
  tables.maxp = maxp;
  const hmtx = new W();
  for (const m of metrics) hmtx.u16(m.adv).i16(m.lsb);
  tables.hmtx = hmtx;
  const locaW = new W();
  for (const o of loca) locaW.u32(o);
  tables.loca = locaW;
  tables.glyf = glyf;

  // cmap: format 4, one segment per code point (fine for ~130 glyphs).
  const codes = [...cmap.keys()].filter((c) => c < 0xffff).sort((a, b) => a - b);
  const seg = codes.length + 1;
  const f4 = new W();
  const sr = 2 * 2 ** Math.floor(Math.log2(seg));
  f4.u16(4).u16(16 + seg * 8).u16(0).u16(seg * 2).u16(sr).u16(Math.log2(sr / 2)).u16(seg * 2 - sr);
  for (const c of codes) f4.u16(c);
  f4.u16(0xffff).u16(0);
  for (const c of codes) f4.u16(c);
  f4.u16(0xffff);
  for (const c of codes) f4.u16((cmap.get(c) - c + 65536) & 65535);
  f4.u16(1);
  for (let i = 0; i < seg; i++) f4.u16(0);
  const cm = new W();
  cm.u16(0).u16(2).u16(0).u16(3).u32(20).u16(3).u16(1).u32(20);
  cm.b.push(...f4.b);
  tables.cmap = cm;

  const os2 = new W();
  const firstC = codes[0], lastC = Math.min(0xffff, codes[codes.length - 1]);
  os2.u16(4).i16(6 * U).u16(400).u16(5).u16(0)
    .i16(3 * U).i16(4 * U).i16(0).i16(U) // subscript
    .i16(3 * U).i16(4 * U).i16(0).i16(4 * U) // superscript
    .i16(U).i16(3 * U) // strikeout
    .i16(0); // family class
  for (let i = 0; i < 10; i++) os2.u8(0); // panose
  os2.u32(1).u32(0).u32(0).u32(0).tag('FSPX').u16(0xc0).u16(firstC).u16(lastC)
    .i16(ASC).i16(-DESC).i16(0).u16(ASC).u16(DESC).u32(1).u32(0)
    .i16(7 * U).i16(7 * U).u16(0).u16(32).u16(1);
  tables['OS/2'] = os2;

  const strs = { 1: 'FSPixel', 2: 'Regular', 3: 'FSPixel-Regular', 4: 'FSPixel Regular', 6: 'FSPixel-Regular' };
  const nm = new W();
  const ids = Object.keys(strs);
  nm.u16(0).u16(ids.length).u16(6 + ids.length * 12);
  let off = 0;
  const data = [];
  for (const id of ids) {
    const s = strs[id];
    nm.u16(3).u16(1).u16(0x409).u16(+id).u16(s.length * 2).u16(off);
    for (const ch of s) data.push(0, ch.charCodeAt(0));
    off += s.length * 2;
  }
  nm.b.push(...data);
  tables.name = nm;
  const post = new W();
  post.u32(0x00030000).u32(0).i16(-U).i16(U).u32(0).u32(0).u32(0).u32(0).u32(0);
  tables.post = post;

  // Assemble: directory sorted by tag, tables 4-byte aligned.
  const tags = Object.keys(tables).sort();
  const n = tags.length;
  const es = Math.floor(Math.log2(n));
  const out = new W();
  out.u32(0x00010000).u16(n).u16(16 * 2 ** es).u16(es).u16(n * 16 - 16 * 2 ** es);
  let pos = 12 + n * 16;
  const recs = [];
  for (const t of tags) {
    const tb = tables[t];
    const len = tb.len;
    tb.pad4();
    recs.push({ t, off: pos, len, sum: checksum(tb.b) });
    pos += tb.len;
  }
  for (const r of recs) out.tag(r.t).u32(r.sum).u32(r.off).u32(r.len);
  for (const t of tags) out.b.push(...tables[t].b);
  const bytes = new Uint8Array(out.b);
  // head.checkSumAdjustment
  const adj = (0xb1b0afba - checksum(bytes)) >>> 0;
  const ho = recs.find((r) => r.t === 'head').off + 8;
  bytes[ho] = adj >>> 24;
  bytes[ho + 1] = (adj >>> 16) & 255;
  bytes[ho + 2] = (adj >>> 8) & 255;
  bytes[ho + 3] = adj & 255;
  return bytes.buffer;
}

// CSS font sizes that land on whole device pixels for this screen.
export function pixelFontSizes(dpr = 1) {
  const px = (d) => +((8 * d) / dpr).toFixed(3) + 'px';
  if (dpr < 1.4) return { s: px(dpr), m: px(2 * dpr), l: px(2 * dpr), xl: px(5 * dpr), u: 1 };
  const ds = Math.max(2, Math.round(dpr));
  return { s: px(ds), m: px(Math.round(dpr * 1.5)), l: px(Math.round(dpr * 2)), xl: px(Math.round(dpr * 5)), u: ds / dpr };
}

export function applyPixelFontSizes() {
  if (typeof document === 'undefined') return;
  const r = document.documentElement.style;
  const z = pixelFontSizes(window.devicePixelRatio || 1);
  r.setProperty('--fs-s', z.s);
  r.setProperty('--fs-m', z.m);
  r.setProperty('--fs-l', z.l);
  r.setProperty('--fs-xl', z.xl);
  // Title logo: about 8vw, 32-64 px, on whole device pixels.
  const dpr = window.devicePixelRatio || 1;
  const want = Math.max(32, Math.min(64, window.innerWidth * 0.08));
  r.setProperty('--fs-logo', +((8 * Math.max(1, Math.round((want * dpr) / 8))) / dpr).toFixed(3) + 'px');
}

let installed = false;
export function installPixelFont() {
  if (installed || typeof document === 'undefined' || typeof FontFace === 'undefined' || !document.fonts) return;
  installed = true;
  try {
    const face = new FontFace(PIXEL_FONT, buildPixelFont(), { weight: '100 900', style: 'normal' });
    face.load().then((f) => {
      document.fonts.add(f);
      applyPixelFontSizes();
      document.documentElement.classList.add('pxfont');
      window.addEventListener('resize', applyPixelFontSizes);
    }).catch(() => { /* keep the fallback monospace */ });
  } catch { /* ignore */ }
  const dprWatch = () => {
    const mq = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    const on = () => {
      mq.removeEventListener('change', on);
      applyPixelFontSizes();
      dprWatch();
    };
    mq.addEventListener('change', on);
  };
  try { dprWatch(); } catch { /* ignore */ }
}
