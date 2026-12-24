// The katana you hold is composited from its six parts (blade colour/length,
// guard shape, wrap pattern, pommel, charm) and pre-rotated at 32 angles with
// nearest-neighbour sampling so it stays crisp at any aim.
import { PixelBuf, makeCanvas, ctx2d, rotateNN, shade } from './canvas.js';
import { ITEMS } from '../data/items.js';
import { DYES } from '../data/dyes.js';

export const ANGLES = 32;
const OUT = '#1a0f14';
const cache = new Map();

function col(id, dye) {
  const d = ITEMS[id];
  const c = { ...((d && d.colors) || {}) };
  if (dye && DYES[dye]) c.p = DYES[dye].color;
  return { d, c };
}

// Horizontal katana with the grip point at (G, mid). Returns {pb, G, mid, len}.
// frac < 1 paints only that much of the blade (the rest is inside the saya).
function paintKatana(eq, dyes = {}, frac = 1) {
  const blade = col(eq.blade || 'iron_blade');
  const tsuba = col(eq.tsuba || 'tsuba_iron');
  const tsuka = col(eq.tsuka || 'tsuka_cotton', dyes.tsuka);
  const kashira = col(eq.kashira || 'kashira_iron');
  const charm = eq.charm ? col(eq.charm) : null;
  const reach = (blade.d && blade.d.stats.reach) || 24;
  const bladeLen = Math.round(reach * 0.72);
  const G = 8; // grip point x
  const len = G + 5 + bladeLen + 2;
  const H = 11, mid = 5;
  const pb = new PixelBuf(len + 2, H);
  // tsuka (handle) from x=G-5 .. G+2
  for (let x = G - 5; x <= G + 2; x++) {
    pb.set(x, mid - 1, (x % 2 === 0) ? tsuka.c.s : tsuka.c.p);
    pb.set(x, mid, (x % 2 === 1) ? tsuka.c.s : tsuka.c.p);
  }
  // kashira cap
  pb.rect(G - 7, mid - 1, 2, 2, kashira.c.p);
  pb.set(G - 7, mid - 1, kashira.c.s || shade(kashira.c.p, 0.3));
  // charm cord + bead dangling
  if (charm) {
    pb.set(G - 7, mid + 1, charm.c.s || '#c0283a');
    pb.set(G - 8, mid + 2, charm.c.s || '#c0283a');
    pb.rect(G - 9, mid + 3, 2, 2, charm.c.p);
  }
  // tsuba (guard)
  const shape = (tsuba.d && tsuba.d.shape) || 'round';
  const tx = G + 3;
  const tp = tsuba.c.p, ts = tsuba.c.s || shade(tp, 0.3);
  const half = shape === 'flower' || shape === 'sun' ? 4 : 3;
  for (let y = mid - half; y <= mid + half - 1; y++) {
    const edge = y === mid - half || y === mid + half - 1;
    if (shape === 'ring' && !edge && (y === mid - 1 || y === mid)) continue;
    pb.set(tx, y, edge && shape === 'flower' ? ts : tp);
    pb.set(tx + 1, y, shape === 'square' || shape === 'sun' ? ts : tp);
  }
  if (shape === 'sun') {
    pb.set(tx, mid - half - 1, ts);
    pb.set(tx + 1, mid + half, ts);
  }
  // habaki (collar)
  pb.rect(G + 5, mid - 1, 1, 2, '#e0b040');
  // blade with a slight curve (sori)
  const bp = blade.c.p, bs = blade.c.s || '#ffffff', bt = blade.c.t || shade(bp, -0.4);
  const shown = frac >= 1 ? bladeLen : Math.round(bladeLen * frac);
  for (let i = 0; i < shown; i++) {
    const x = G + 6 + i;
    const k = i / bladeLen;
    const lift = k > 0.55 ? Math.round((k - 0.55) * 4) : 0;
    const y = mid - 1 - lift;
    if (frac >= 1 && i >= bladeLen - 2) {
      pb.set(x, y + (i === bladeLen - 1 ? 0 : 0), bs);
      continue;
    }
    pb.set(x, y, bs);
    pb.set(x, y + 1, i % 5 === 2 ? bt : bp);
  }
  pb.outline(OUT);
  return { pb, G, mid, len, bladeLen };
}

// Square canvas with the grip at its centre, ready for rotation.
function centred(eq, dyes, frac = 1, Rfix = 0) {
  const { pb, G, mid, bladeLen } = paintKatana(eq, dyes, frac);
  const src = pb.toCanvas();
  const R = Rfix || Math.ceil(Math.max(G + 2, src.width - G) + 2);
  const S = R * 2;
  const c = makeCanvas(S, S);
  ctx2d(c).drawImage(src, R - G, R - mid);
  return { c, S, bladeLen };
}

export function bakeKatana(eq, dyes = {}) {
  const key = ['blade', 'tsuba', 'tsuka', 'kashira', 'charm'].map((s) => eq[s] || '-').join('|') + '|' + (dyes.tsuka || '');
  let k = cache.get(key);
  if (k) return k;
  const full = centred(eq, dyes);
  const S = full.S;
  const size = S;
  const flip = (c) => {
    const flipped = makeCanvas(S, S);
    const fg = ctx2d(flipped);
    fg.translate(0, S);
    fg.scale(1, -1);
    fg.drawImage(c, 0, 0);
    return flipped;
  };
  const fl = flip(full.c);
  const right = [], left = [];
  for (let i = 0; i < ANGLES; i++) {
    const a = (i / ANGLES) * Math.PI * 2;
    right.push(rotateNN(full.c, a, size));
    left.push(rotateNN(fl, a, size));
  }
  // half in the saya (sheathing) and just the hilt (sheathed): only a few
  // angles are ever used, so each is rotated the first time it is drawn
  const sets = {};
  for (const [name, frac] of [['half', 0.45], ['hilt', 0]]) {
    let src = null;
    sets[name] = {
      right: [], left: [],
      get(i, facing) {
        const list = facing < 0 ? this.left : this.right;
        if (!list[i]) {
          if (!src) { const c = centred(eq, dyes, frac, S / 2).c; src = { right: c, left: flip(c) }; }
          list[i] = rotateNN(facing < 0 ? src.left : src.right, (i / ANGLES) * Math.PI * 2, size);
        }
        return list[i];
      },
    };
  }
  const blade = ITEMS[eq.blade];
  k = { right, left, sets, size, bladeLen: full.bladeLen, glow: blade && (blade.rarity === 'legendary' || blade.rarity === 'mythical') ? blade.colors.s : null, key };
  if (cache.size > 6) cache.delete(cache.keys().next().value);
  cache.set(key, k);
  return k;
}

// variant: 'full' | 'half' (blade sliding into the saya) | 'hilt' (sheathed)
export function drawKatana(ctx, k, x, y, angle, facing, variant = 'full') {
  let i = Math.round((angle / (Math.PI * 2)) * ANGLES) % ANGLES;
  if (i < 0) i += ANGLES;
  const img = variant === 'full' ? (facing < 0 ? k.left : k.right)[i] : k.sets[variant].get(i, facing);
  ctx.drawImage(img, Math.round(x - k.size / 2), Math.round(y - k.size / 2));
}

// Large horizontal preview (forge screen), with the sheath underneath.
export function katanaPreview(eq, dyes = {}, scale = 4) {
  const { pb } = paintKatana(eq, dyes);
  const src = pb.toCanvas();
  const saya = eq.saya ? col(eq.saya, dyes.saya) : null;
  const w = src.width, h = src.height + (saya ? 6 : 0);
  const c = makeCanvas(w * scale, h * scale);
  const g = ctx2d(c);
  g.drawImage(src, 0, 0, w * scale, src.height * scale);
  if (saya) {
    const sp = new PixelBuf(w, 5);
    const x0 = 12, x1 = w - 1;
    for (let x = x0; x < x1; x++) {
      sp.set(x, 1, x === x0 || x === x1 - 1 ? saya.c.s : saya.c.p);
      sp.set(x, 2, x === x0 || x === x1 - 1 ? saya.c.s : shade(saya.c.p, -0.2));
    }
    sp.set(x0 + 4, 3, saya.c.s);
    sp.outline(OUT);
    g.drawImage(sp.toCanvas(), 0, src.height * scale, w * scale, 5 * scale);
  }
  return c;
}

// Icons for katana parts (inventory / forge).
export function partIcon(id, dye, size = 36) {
  const def = ITEMS[id];
  const c = makeCanvas(size, size);
  const g = ctx2d(c);
  const { c: cc } = col(id, dye);
  const pb = new PixelBuf(16, 16);
  const p = cc.p || '#ccc', s = cc.s || shade(p, 0.3), t = cc.t || shade(p, -0.4);
  switch (def.slot) {
    case 'blade':
      for (let i = 0; i < 13; i++) {
        pb.set(2 + i, 13 - i, s);
        pb.set(3 + i, 13 - i, i % 4 === 1 ? t : p);
      }
      pb.rect(1, 13, 2, 2, '#e0b040');
      break;
    case 'tsuba': {
      const shape = def.shape;
      pb.ellipse(8, 8, 6, 6, (x, y, dx, dy, d) => (shape === 'ring' && d < 0.25 ? null : d > 0.7 ? s : p));
      if (shape === 'square') pb.rect(3, 3, 10, 10, p);
      if (shape === 'flower') for (let a = 0; a < 6; a++) pb.set(8 + Math.round(Math.cos(a) * 6), 8 + Math.round(Math.sin(a) * 6), s);
      if (shape === 'sun') for (let a = 0; a < 8; a++) pb.set(8 + Math.round(Math.cos(a * 0.785) * 7), 8 + Math.round(Math.sin(a * 0.785) * 7), s);
      pb.rect(7, 5, 2, 6, '#1a0f14');
      break;
    }
    case 'tsuka':
      for (let i = 0; i < 11; i++) {
        pb.set(3 + i, 12 - i, i % 2 ? s : p);
        pb.set(4 + i, 12 - i, i % 2 ? p : s);
        pb.set(3 + i, 11 - i, i % 2 ? p : s);
      }
      break;
    case 'saya':
      for (let i = 0; i < 13; i++) {
        pb.set(2 + i, 13 - i, i < 1 || i > 11 ? s : p);
        pb.set(3 + i, 13 - i, i < 1 || i > 11 ? s : shade(p, -0.2));
      }
      break;
    case 'kashira':
      pb.ellipse(8, 9, 5, 4, (x, y, dx, dy) => (dy < -0.3 ? s : p));
      pb.rect(6, 3, 4, 3, shade(p, -0.3));
      break;
    case 'charm':
      pb.line(8, 1, 8, 7, s);
      pb.ellipse(8, 10, 3.5, 3.5, p);
      pb.set(7, 9, '#ffffff');
      pb.line(7, 13, 6, 15, s);
      pb.line(9, 13, 10, 15, s);
      break;
    default:
      break;
  }
  pb.outline(OUT);
  const k = Math.floor(size / 16);
  g.drawImage(pb.toCanvas(), (size - 16 * k) / 2, (size - 16 * k) / 2, 16 * k, 16 * k);
  return c;
}
