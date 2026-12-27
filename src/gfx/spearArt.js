// The spear as drawn (M12): the same six parts as the katana, on a long shaft
// with a tassel under the head. Baked into the same kind of turning sprite, so
// drawKatana() draws it too.
import { PixelBuf, makeCanvas, ctx2d, rotateNN, shade } from './canvas.js';
import { ITEMS } from '../data/items.js';
import { DYES } from '../data/dyes.js';
import { hashStr } from '../core/rng.js';
import { ANGLES, partIcon } from './katanaArt.js';

const OUT = '#1a0f14';
const cache = new Map();
export function partColors(id, dye) {
  const d = ITEMS[id], c = { ...((d && d.colors) || {}) };
  if (dye && DYES[dye]) c.p = DYES[dye].color;
  return { p: c.p || '#8b9199', s: c.s || shade(c.p || '#8b9199', 0.35), t: c.t || shade(c.p || '#8b9199', -0.4) };
}
// A painted weapon as a sprite for every angle; grip at (G, mid).
export function turnSprite({ pb, G, mid }) {
  const src = pb.toCanvas(), R = Math.max(src.width - G, 12) + 2, S = R * 2;
  const right = makeCanvas(S, S), left = makeCanvas(S, S);
  ctx2d(right).drawImage(src, R - G, R - mid);
  const fg = ctx2d(left);
  fg.translate(0, S);
  fg.scale(1, -1);
  fg.drawImage(right, 0, 0);
  const turn = (c) => Array.from({ length: ANGLES }, (_, i) => rotateNN(c, (i / ANGLES) * Math.PI * 2, S));
  const k = { right: turn(right), left: turn(left), size: S };
  // (neither the mace nor the spear is ever half in a sheath)
  const whole = { get: (i, facing) => (facing < 0 ? k.left : k.right)[i] };
  k.sets = { half: whole, hilt: whole };
  return k;
}

// Five kinds of head; each blade always becomes the same one.
const KINDS = ['leaf', 'cross', 'trident', 'glaive', 'bolt'];
const KIND = {
  iron_blade: 'leaf', nodachi_steel: 'glaive', wakizashi_steel: 'leaf', tamahagane: 'cross', frost_iron: 'trident', jade_blade: 'leaf', ember_steel: 'bolt', obsidian_edge: 'glaive', stormglass: 'bolt', dragonfang: 'trident',
  moonfrost: 'cross', mythic_blade: 'cross', thunder_blade: 'bolt', twinmoon_blade: 'trident', windrider_blade: 'leaf', raiju_blade: 'bolt',
};
export const spearKind = (id) => KIND[id] || KINDS[hashStr(id || '') % KINDS.length];

// One head: its socket at x, its point at x + L, along y.
function paintHead(pb, kind, x, y, { p, s, t }, L = 15) {
  const leaf = (x0, len, w) => {
    for (let i = 0; i < len; i++) {
      const u = i / (len - 1), h = Math.max(0, Math.round(w * (u < 0.28 ? 0.45 + (u / 0.28) * 0.55 : (1 - u) / 0.72)));
      for (let j = -h; j <= h; j++) pb.set(x0 + i, y + j, j === 0 ? shade(p, 0.25) : j < 0 ? (j === -h ? s : p) : j === h ? t : shade(p, -0.15));
    }
    pb.set(x0 + len - 1, y, '#ffffff');
  };
  if (kind === 'leaf') leaf(x, L, 3);
  else if (kind === 'cross') {
    leaf(x, L, 2);
    // two short arms curving forward
    for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const X = x + 3 + Math.round((i * i) / 7); pb.rect(X, y + d * (2 + i), i < 4 ? 2 : 1, 1, d < 0 ? s : p); }
  } else if (kind === 'trident') {
    leaf(x + 2, L - 2, 2);
    for (const d of [-1, 1]) { pb.rect(x + 2, y + d * 4 - (d > 0 ? 3 : 0), 2, 4, p); pb.rect(x + 3, y + d * 4, 7, 1, d < 0 ? s : p); pb.set(x + 10, y + d * 4, '#ffffff'); pb.rect(x + 3, y + d * 4 + (d < 0 ? 1 : -1), 4, 1, t); }
  } else if (kind === 'glaive') {
    // one broad curved edge
    for (let i = 0; i < L; i++) {
      const u = i / (L - 1), lift = Math.round(u * u * 4), h = Math.max(1, Math.round((u < 0.6 ? 3 + u * 2.5 : (1 - u) * 11)));
      for (let j = 0; j < h; j++) pb.set(x + i, y + 1 - lift + j - 1, j === 0 ? t : j === h - 1 ? s : p);
    }
    pb.set(x + L - 1, y - 4, '#ffffff');
  } else {
    // a jagged point, like lightning
    const pts = [[0, 0], [5, -2], [5, 1], [10, -1], [10, 1], [L, 0]];
    for (let q = 1; q < pts.length; q++) pb.thick(x + pts[q - 1][0], y + pts[q - 1][1], x + pts[q][0], y + pts[q][1], q < 4 ? 3 : 2, q % 2 ? p : t);
    for (let q = 1; q < pts.length; q += 2) pb.line(x + pts[q - 1][0], y + pts[q - 1][1] - 1, x + pts[q][0], y + pts[q][1] - 1, s);
    pb.set(x + L, y, '#ffffff');
  }
}

const G = 17; // the hand: a third of the way up the shaft
export function paintSpear(eq, dyes = {}) {
  const head = partColors(eq.blade || 'iron_blade'), bar = partColors(eq.tsuba || 'tsuba_iron'), wrap = partColors(eq.tsuka || 'tsuka_cotton', dyes.tsuka), spike = partColors(eq.kashira || 'kashira_iron');
  const reach = (ITEMS[eq.blade || 'iron_blade'].stats.reach || 24), mid = 9;
  const x1 = G + Math.round(15 + reach * 0.62); // where the head begins
  const pb = new PixelBuf(x1 + 19, 19);
  // the shaft: lacquered wood, two pixels thick, bound where the hands go
  pb.rect(5, mid - 1, x1 - 5, 1, '#c08a5a');
  pb.rect(5, mid, x1 - 5, 1, '#7a4a30');
  for (let x = G - 6; x <= G + 6; x++) { pb.set(x, mid - 1, x & 2 ? wrap.p : wrap.s); pb.set(x, mid, x & 2 ? shade(wrap.p, -0.2) : wrap.p); }
  for (const x of [G + 11, x1 - 7]) { pb.set(x, mid - 1, bar.s); pb.set(x, mid, bar.p); }
  // butt spike
  pb.rect(3, mid - 1, 3, 2, spike.p);
  pb.set(3, mid - 1, spike.s);
  pb.set(2, mid - 1, spike.s);
  pb.set(1, mid - 1, spike.s);
  // the tassel under the head: how you know a spear from far off
  const c = eq.charm ? partColors(eq.charm) : { p: '#c0283a', s: '#ff6a6a', t: '#7a1424' };
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5 - (i % 2); j++) pb.set(x1 - 7 + i, mid + 1 + j, i === 0 || j === 0 ? c.s : (i + j) % 3 ? c.p : shade(c.p, -0.3));
  // crossbar (the guard, once)
  pb.rect(x1 - 2, mid - 4, 2, 8, bar.p);
  pb.rect(x1 - 2, mid - 4, 1, 8, bar.s);
  paintHead(pb, spearKind(eq.blade), x1, mid, head);
  pb.outline(OUT);
  return { pb, G, mid, len: x1 + 15 - G };
}

export function bakeSpear(eq, dyes = {}) {
  const key = 'spear|' + ['blade', 'tsuba', 'tsuka', 'kashira', 'charm'].map((s) => eq[s] || '-').join('|') + '|' + (dyes.tsuka || '');
  let k = cache.get(key);
  if (k) return k;
  const q = paintSpear(eq, dyes), blade = ITEMS[eq.blade];
  k = Object.assign(turnSprite(q), { bladeLen: q.len - 6, spear: true, key, glow: blade && (blade.rarity === 'legendary' || blade.rarity === 'mythical') ? blade.colors.s : null });
  if (cache.size > 4) cache.delete(cache.keys().next().value);
  cache.set(key, k);
  return k;
}

export function spearIcon(id, dye, size = 36) {
  const def = ITEMS[id];
  if (def.slot === 'charm') return partIcon(id, dye, size);
  const c = makeCanvas(size, size), g = ctx2d(c), k = partColors(id, dye);
  let pb = new PixelBuf(16, 16);
  // a stick from corner to corner; a: from, b: to (steps)
  const stick = (a, b, hi, lo) => { for (let i = a; i <= b; i++) { pb.set(1 + i, 14 - i, hi); pb.set(2 + i, 14 - i, lo); } };
  if (def.slot === 'blade') {
    // the head painted level, then turned to the corner
    const flat = new PixelBuf(24, 24);
    flat.rect(2, 11, 5, 1, '#c08a5a');
    flat.rect(2, 12, 5, 1, '#7a4a30');
    flat.rect(5, 13, 3, 3, '#c0283a');
    paintHead(flat, spearKind(id), 7, 12, k, 13);
    const src = rotateNN(flat.toCanvas(), -Math.PI / 4, 24);
    const px = ctx2d(src).getImageData(4, 4, 16, 16).data;
    pb = new PixelBuf(16, 16);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const o = (y * 16 + x) * 4; if (px[o + 3] > 128) pb.set(x, y, '#' + [px[o], px[o + 1], px[o + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')); }
  } else if (def.slot === 'tsuba') {
    // a crossbar on its socket
    pb.rect(1, 6, 14, 3, k.p);
    pb.rect(1, 6, 14, 1, k.s);
    for (const x of [1, 13]) pb.rect(x, 4, 2, 4, k.s);
    pb.rect(6, 3, 4, 10, k.p);
    pb.rect(6, 3, 1, 10, k.s);
    pb.rect(7, 12, 2, 2, '#7a4a30');
  } else if (def.slot === 'tsuka') {
    stick(0, 12, '#c08a5a', '#7a4a30');
    for (let i = 4; i < 10; i++) { pb.set(1 + i, 14 - i, i % 2 ? k.s : k.p); pb.set(2 + i, 14 - i, i % 2 ? k.p : shade(k.p, -0.25)); pb.set(1 + i, 13 - i, i % 2 ? k.p : k.s); }
  } else if (def.slot === 'saya') {
    // a sling: one long strap and its two loops
    pb.thick(3, 13, 12, 3, 2, k.p);
    pb.line(3, 12, 11, 3, shade(k.p, 0.25));
    for (const [x, y] of [[2, 11], [10, 2]]) { pb.rect(x, y, 4, 4, k.s); pb.rect(x + 1, y + 1, 2, 2, k.p); }
  } else {
    // a butt spike
    stick(7, 12, '#c08a5a', '#7a4a30');
    for (let i = 0; i < 8; i++) { const w = Math.min(3, 1 + (i >> 1)); for (let j = 0; j < w; j++) { pb.set(1 + i + j, 14 - i + j, j ? k.p : k.s); pb.set(1 + i + j, 13 - i + j, j ? k.p : k.s); } }
  }
  pb.outline(OUT);
  const m = Math.floor(size / 16);
  g.drawImage(pb.toCanvas(), (size - 16 * m) / 2, (size - 16 * m) / 2, 16 * m, 16 * m);
  return c;
}
