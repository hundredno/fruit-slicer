// The mace as drawn (M11): the same six parts as the katana, reforged. Baked
// into the same kind of turning sprite, so drawKatana() draws either weapon.
import { PixelBuf, makeCanvas, ctx2d, rotateNN, shade } from './canvas.js';
import { ITEMS } from '../data/items.js';
import { DYES } from '../data/dyes.js';
import { hashStr } from '../core/rng.js';
import { weaponPart, heldWeapon } from '../data/mace.js';
import { ANGLES, bakeKatana, katanaPreview, partIcon } from './katanaArt.js';

const OUT = '#1a0f14';
const cache = new Map();
function col(id, dye) {
  const d = ITEMS[id], c = { ...((d && d.colors) || {}) };
  if (dye && DYES[dye]) c.p = DYES[dye].color;
  return { p: c.p || '#8b9199', s: c.s || shade(c.p || '#8b9199', 0.35), t: c.t || shade(c.p || '#8b9199', -0.4) };
}

// Five kinds of head; each blade always becomes the same one.
const KIND = {
  iron_blade: 'star', nodachi_steel: 'block', wakizashi_steel: 'ball', tamahagane: 'flanged', frost_iron: 'star', jade_blade: 'block', ember_steel: 'star', obsidian_edge: 'block', stormglass: 'star', dragonfang: 'fang',
  moonfrost: 'star', mythic_blade: 'flanged', magma_edge: 'block', glacier_edge: 'fang', rotbane: 'ball', frostbloom: 'star', titan_blade: 'block', thunder_blade: 'star', zanshin_blade: 'flanged', twinmoon_blade: 'ball',
};
const KINDS = ['flanged', 'block', 'ball', 'star', 'fang'];
export const headKind = (id) => KIND[id] || KINDS[hashStr(id || '') % KINDS.length];

// How far each head reaches from its middle: big, blunt and round, so nobody
// takes it for a blade.
const HEAD_R = 7;
// One head, its middle at x, y; the haft comes in from the left.
function paintHead(pb, kind, x, y, { p, s, t }, r = HEAD_R) {
  p = shade(p, -0.22); // dark metal, so only the lit side shines
  t = shade(t, -0.15);
  const deep = shade(t, -0.25);
  const ball = (q) => pb.ellipse(x, y, q, q, (px, py, dx, dy) => { const l = dx * 0.55 + dy * 0.85; return l < -0.5 ? s : l > 0.62 ? deep : l > 0.3 ? t : p; });
  // a cone from the middle outwards, thick at the root
  const spike = (a, len, w) => {
    const c = Math.cos(a), d = Math.sin(a);
    for (let i = 0; i <= len; i += 0.5) {
      const h = (w * (1 - i / len)) / 2;
      for (let j = -h; j <= h; j += 0.5) pb.set(Math.round(x + c * i - d * j), Math.round(y + d * i + c * j), r > 6 && i > len - 1.6 ? '#ffffff' : j * c - d * 0.4 < 0 ? s : p);
    }
  };
  if (kind === 'block') {
    // a maul: a squared block with a steel band at each face
    const w = r - 1;
    pb.rect(x - w, y - r + 1, w * 2, r * 2 - 2, p);
    pb.rect(x - w, y - r + 1, w * 2, 2, s);
    pb.rect(x + w - 2, y - r + 3, 2, r * 2 - 5, t);
    pb.rect(x - w, y - r + 4, w * 2, 1, t);
    pb.rect(x - w, y + r - 5, w * 2, 1, t);
    pb.rect(x - w, y + r - 3, w * 2, 2, deep);
    pb.rect(x - 2, y - 2, 4, 4, s);
    pb.rect(x - 1, y - 1, 3, 3, t);
  } else if (kind === 'flanged') {
    // thick ridges running along the haft, each flaring to a point, and a knob
    const flare = (i) => { const u = (i + r) / (r * 2); return u < 0.6 ? u / 0.6 : (1 - u) / 0.4; };
    for (let i = -r + 1; i < r; i++) {
      const h = Math.round(r * (0.4 + 0.65 * flare(i))), m = Math.max(1, Math.round(h * 0.28)), q = Math.round(h * 0.5);
      for (let j = -h; j <= h; j++) {
        const f = Math.abs(j);
        pb.set(x + i, y + j, f > m && f <= q ? deep : f <= m ? (j < 0 || m === 1 && !j ? s : p) : j < 0 ? (j <= -h + 1 ? s : p) : j >= h - 1 ? deep : t);
      }
    }
    pb.rect(x + r - 1, y - 2, 3, 4, p);
    pb.rect(x + r - 1, y - 2, 3, 1, s);
  } else if (kind === 'star') {
    for (let a = 0; a < 8; a++) spike(a * 0.785, r + (r > 6 ? 1.5 : 1), r > 6 ? 5 : 2.5);
    ball(r > 6 ? r - 2.5 : r - 1.5);
    if (r > 6) pb.rect(x - 3, y - 3, 2, 2, '#ffffff');
  } else if (kind === 'fang') {
    for (const a of [0, -0.95, 0.95, -1.95, 1.95]) spike(a, r + 2, 7);
    ball(r - 2);
    pb.rect(x - 3, y - 4, 2, 2, '#ffffff');
  } else {
    // a studded ball
    ball(r);
    for (const [i, j] of r < 6 ? [[-2, 0], [2, 1], [1, -3]] : [[0, 0], [-4, 1], [4, -1], [1, -5], [-1, 5]]) { pb.rect(x + i - 1, y + j - 1, r < 6 ? 2 : 3, r < 6 ? 2 : 3, deep); pb.rect(x + i - 1, y + j - 1, r < 6 ? 1 : 2, r < 6 ? 1 : 2, s); }
  }
}

function paintMace(eq, dyes = {}) {
  const head = col(eq.blade || 'iron_blade'), collar = col(eq.tsuba || 'tsuba_iron'), wrap = col(eq.tsuka || 'tsuka_cotton', dyes.tsuka), butt = col(eq.kashira || 'kashira_iron');
  const def = weaponPart(ITEMS[eq.blade || 'iron_blade'], 'mace');
  const G = 9, haft = Math.max(5, Math.round((def.stats.reach || 22) * 0.62) - 8), mid = 12;
  const x1 = G + 5 + haft; // where the head begins
  const pb = new PixelBuf(x1 + 23, 25);
  // haft: wood with the wrap over the grip
  pb.rect(G - 5, mid - 1, x1 - G + 6, 3, '#7a5434');
  pb.rect(G - 5, mid - 1, x1 - G + 6, 1, '#b8885a');
  for (let x = G - 5; x <= G + 4; x++) for (let j = -1; j <= 1; j++) pb.set(x, mid + j, (x + j) & 2 ? wrap.p : wrap.s);
  // counterweight
  pb.rect(G - 8, mid - 2, 4, 5, butt.p);
  pb.rect(G - 8, mid - 2, 3, 1, butt.s);
  if (eq.charm) { const c = col(eq.charm); pb.set(G - 8, mid + 3, c.s); pb.set(G - 8, mid + 4, c.s); pb.rect(G - 8, mid + 5, 2, 2, c.p); }
  paintHead(pb, headKind(eq.blade), x1 + HEAD_R, mid, head);
  // the flange (the guard, once): a collar under the head
  pb.rect(x1 - 3, mid - 3, 3, 7, collar.p);
  pb.rect(x1 - 3, mid - 3, 3, 2, collar.s);
  pb.rect(x1 - 1, mid - 1, 1, 5, shade(collar.p, -0.35));
  pb.outline(OUT);
  return { pb, G, mid, len: x1 + HEAD_R * 2 - G };
}

export function bakeMace(eq, dyes = {}) {
  const key = 'mace|' + ['blade', 'tsuba', 'tsuka', 'kashira', 'charm'].map((s) => eq[s] || '-').join('|') + '|' + (dyes.tsuka || '');
  let k = cache.get(key);
  if (k) return k;
  const { pb, G, mid, len } = paintMace(eq, dyes);
  const src = pb.toCanvas(), R = Math.max(src.width - G, 12) + 2, S = R * 2;
  const right = makeCanvas(S, S), left = makeCanvas(S, S);
  ctx2d(right).drawImage(src, R - G, R - mid);
  const fg = ctx2d(left);
  fg.translate(0, S);
  fg.scale(1, -1);
  fg.drawImage(right, 0, 0);
  const turn = (c) => Array.from({ length: ANGLES }, (_, i) => rotateNN(c, (i / ANGLES) * Math.PI * 2, S));
  const blade = ITEMS[eq.blade];
  k = { right: turn(right), left: turn(left), size: S, bladeLen: len - HEAD_R, headR: HEAD_R, mace: true, key, glow: blade && (blade.rarity === 'legendary' || blade.rarity === 'mythical') ? blade.colors.s : null };
  // (it is never half in a sheath)
  const whole = { get: (i, facing) => (facing < 0 ? k.left : k.right)[i] };
  k.sets = { half: whole, hilt: whole };
  if (cache.size > 6) cache.delete(cache.keys().next().value);
  cache.set(key, k);
  return k;
}
export const bakeWeapon = (weapon, eq, dyes) => (weapon === 'mace' ? bakeMace(eq, dyes) : bakeKatana(eq, dyes));

// Large preview for the menus, with the back harness underneath.
export function weaponPreview(eq, dyes = {}, scale = 1, weapon = heldWeapon()) {
  if (weapon !== 'mace') return katanaPreview(eq, dyes, scale);
  const { pb } = paintMace(eq, dyes);
  const src = pb.toCanvas(), strap = eq.saya ? 5 : 0;
  const c = makeCanvas(src.width * scale, (src.height + strap) * scale), g = ctx2d(c);
  g.drawImage(src, 0, 0, src.width * scale, src.height * scale);
  if (strap) {
    const s = col(eq.saya, dyes.saya), sp = new PixelBuf(src.width, 5);
    sp.rect(6, 1, src.width - 12, 2, s.p);
    sp.rect(6, 1, src.width - 12, 1, shade(s.p, 0.2));
    for (const x of [9, Math.round(src.width / 2), src.width - 12]) sp.rect(x, 1, 2, 2, s.s);
    sp.outline(OUT);
    g.drawImage(sp.toCanvas(), 0, src.height * scale, src.width * scale, 5 * scale);
  }
  return c;
}

export function maceIcon(id, dye, size = 36) {
  const def = ITEMS[id];
  if (def.slot === 'charm') return partIcon(id, dye, size);
  const c = makeCanvas(size, size), g = ctx2d(c), pb = new PixelBuf(16, 16), k = col(id, dye);
  if (def.slot === 'blade') {
    // the whole top of a mace, on a short haft
    for (let i = 0; i < 7; i++) { pb.set(1 + i, 14 - i, '#b8885a'); pb.set(2 + i, 14 - i, '#7a5434'); pb.set(1 + i, 13 - i, '#b8885a'); }
    paintHead(pb, headKind(id), 9, 6, k, 5);
  } else if (def.slot === 'tsuba') {
    for (let a = 0; a < 6; a++) { const x = 8 + Math.cos(a * 1.047 + 0.52) * 5.6, y = 8 + Math.sin(a * 1.047 + 0.52) * 5.6; pb.rect(Math.round(x) - 1, Math.round(y) - 1, 3, 3, k.s); }
    pb.ellipse(8, 8, 4.6, 4.6, (x, y, dx, dy, d) => (d < 0.22 ? null : dx + dy < -0.5 ? k.s : k.p));
  } else if (def.slot === 'tsuka') {
    for (let i = 0; i < 13; i++) { pb.set(1 + i, 14 - i, '#a87a4a'); pb.set(2 + i, 14 - i, '#7a5434'); }
    for (let i = 1; i < 8; i++) { pb.set(1 + i, 14 - i, i % 2 ? k.s : k.p); pb.set(2 + i, 14 - i, i % 2 ? k.p : k.s); pb.set(1 + i, 13 - i, i % 2 ? k.p : k.s); }
  } else if (def.slot === 'saya') {
    pb.line(3, 2, 12, 13, k.p); pb.line(4, 2, 13, 13, shade(k.p, -0.25)); pb.line(12, 2, 3, 13, k.p); pb.line(13, 2, 4, 13, shade(k.p, -0.25));
    pb.rect(6, 6, 4, 4, k.s);
    pb.rect(7, 7, 2, 2, k.p);
  } else {
    pb.ellipse(8, 9, 5, 5, (x, y, dx, dy) => (dx + dy < -0.6 ? k.s : dx + dy > 0.7 ? shade(k.p, -0.3) : k.p));
    pb.rect(7, 1, 3, 4, '#8b9199');
    pb.set(6, 7, '#ffffff');
  }
  pb.outline(OUT);
  const m = Math.floor(size / 16);
  g.drawImage(pb.toCanvas(), (size - 16 * m) / 2, (size - 16 * m) / 2, 16 * m, 16 * m);
  return c;
}
