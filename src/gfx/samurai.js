// Paper-doll samurai. Every frame is painted procedurally from a pose skeleton:
// body pieces are templates evaluated in limb space (u along the limb, v across),
// so armour stays attached in every pose. The result is baked into a small
// per-character atlas whenever gear or dyes change (one drawImage per frame at
// runtime, whatever is equipped).
import { PixelBuf, makeCanvas, ctx2d, shade } from './canvas.js';
import { ITEMS } from '../data/items.js';
import { DYES } from '../data/dyes.js';

export const CELL_W = 28;
export const CELL_H = 32;
export const FOOT_X = 14;
export const FOOT_Y = 30;
const OUT = '#1a0f14';
const SKIN = '#f2c79a';
const SKIN_D = '#c98f62';
const HAIR = '#1d1b22';

const P = (hip, sh, head, ff, bf, fh, bh) => ({ hip, sh, head, ff, bf, fh, bh });
const POSES = {
  idle0: P([14, 20], [14, 13], [14, 8.5], [16, 30], [11, 30], [18, 17], [10, 18]),
  idle1: P([14, 20], [14, 14], [14, 9.5], [16, 30], [11, 30], [18, 18], [10, 19]),
  jump: P([14, 19], [14, 12], [14.5, 7.5], [17, 26], [11, 27], [18, 15], [9, 14]),
  fall: P([14, 20], [14, 13], [14.5, 8.5], [17, 30], [11, 28], [19, 16], [9, 12]),
  attack: P([15, 20], [16, 13], [17, 8.5], [19, 30], [10, 30], [20, 15], [11, 18]),
  parry: P([13, 21], [13, 14], [13.5, 9.5], [16, 30], [10, 30], [17, 12], [11, 16]),
  hurt: P([13, 20], [11, 13], [10.5, 8.5], [16, 30], [11, 30], [15, 15], [8, 15]),
  slide: P([12, 27], [8, 22.5], [6, 19], [21, 30], [17, 30], [13, 23], [8, 26]),
  climb0: P([14, 20], [14, 13], [14, 8.5], [16, 28], [12, 30], [17, 7], [11, 11]),
  climb1: P([14, 20], [14, 13], [14, 8.5], [16, 30], [12, 28], [17, 11], [11, 7]),
  wall: P([14, 20], [14, 13], [14, 8.5], [17, 28], [12, 30], [17, 9], [10, 16]),
  cast: P([14, 20], [14, 12], [14, 7.5], [17, 30], [10, 30], [19, 9], [9, 9]),
  dash: P([13, 22], [16, 16], [17.5, 11.5], [20, 30], [8, 28], [21, 18], [11, 19]),
  land: P([14, 22], [14, 15], [14, 10.5], [17, 30], [10, 30], [18, 19], [10, 20]),
  mantle: P([14, 20], [15, 13], [15.5, 8.5], [17, 24], [12, 30], [19, 10], [17, 11]),
  dead: P([15, 28], [8, 28], [4, 27], [24, 29], [23, 30], [9, 24], [6, 25]),
};
for (let i = 0; i < 6; i++) {
  const ph = (i / 6) * Math.PI * 2;
  const bob = i % 3 === 0 ? 0 : -1;
  POSES['run' + i] = P(
    [14.5, 20 + bob], [15.5, 13 + bob], [16, 8.5 + bob],
    [14.5 + 4.5 * Math.cos(ph), 30 - Math.max(0, 2.5 * Math.sin(ph))],
    [14.5 - 4.5 * Math.cos(ph), 30 - Math.max(0, -2.5 * Math.sin(ph))],
    [19, 17 + bob], [12 - 2.5 * Math.cos(ph), 18 + bob],
  );
}
export const FRAMES = Object.keys(POSES);

// Evaluate a template over a thick limb from A to B.
function limb(pb, ax, ay, bx, by, width, fn) {
  const dx = bx - ax, dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const hw = width / 2;
  const x0 = Math.floor(Math.min(ax, bx) - hw - 1), x1 = Math.ceil(Math.max(ax, bx) + hw + 1);
  const y0 = Math.floor(Math.min(ay, by) - hw - 1), y1 = Math.ceil(Math.max(ay, by) + hw + 1);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const rx = x + 0.5 - ax, ry = y + 0.5 - ay;
      const u = (rx * ux + ry * uy) / len;
      const v = (rx * nx + ry * ny) / hw;
      if (u < -0.12 || u > 1.12 || Math.abs(v) > 1) continue;
      const c = fn(u, v, x, y);
      if (c) pb.set(x, y, c);
    }
  }
}

function itemColors(id, dye) {
  const d = ITEMS[id];
  if (!d) return null;
  const c = { ...(d.colors || {}) };
  if (dye && DYES[dye]) c.p = DYES[dye].color;
  return { def: d, c };
}

// ----- templates -----
function torsoFn(body) {
  const base = '#e8e0c8';
  if (!body) return (u, v) => (Math.abs(v) > 0.75 && u > 0.1 ? null : v > 0.55 ? shade(base, -0.2) : base);
  const { c, def } = body;
  const p = c.p, s = c.s || shade(p, -0.3), t = c.t || shade(p, -0.5);
  const sh = (col, v) => (v > 0.55 ? shade(col, -0.22) : v < -0.6 ? shade(col, 0.12) : col);
  switch (def.shape) {
    case 'kimono':
      return (u, v) => {
        if (u > 0.72 && u < 0.88) return sh(t, v);
        if (u < 0.4 && Math.abs(v + 0.1) < (0.4 - u) * 2.2) return s;
        return sh(p, v);
      };
    case 'haori':
      return (u, v) => {
        if (Math.abs(v) < 0.28 && u > 0.05) return u > 0.72 && u < 0.86 ? t : s;
        if (u < 0.12 && Math.abs(v) < 0.6) return t;
        return sh(p, v);
      };
    case 'do':
      return (u, v) => {
        if (u < 0.12) return t;
        if (Math.floor(u * 9) % 2 === 1) return sh(shade(p, -0.18), v);
        return sh(p, v);
      };
    case 'plate':
    default:
      return (u, v) => {
        if (u < 0.1) return t;
        const row = (u * 7) % 1;
        if (row < 0.22) return sh(s, v);
        if (Math.abs(v) < 0.18 && Math.floor(u * 14) % 2 === 0) return t;
        return sh(p, v);
      };
  }
}

function legFn(legs) {
  const base = '#3a3640';
  if (!legs) return (u, v) => (Math.abs(v) > 0.5 ? null : base);
  const { c, def } = legs;
  const p = c.p, s = c.s || shade(p, -0.3), t = c.t || shade(p, -0.5);
  switch (def.shape) {
    case 'hakama':
      return (u, v) => {
        if (Math.abs(v) > 0.5 + 0.5 * u) return null;
        if (u > 0.9) return shade(p, -0.2);
        if (Math.abs(v) < 0.12 && u > 0.25) return shade(p, -0.28);
        return v > 0.5 ? shade(p, -0.15) : p;
      };
    case 'haidate':
      return (u, v) => {
        if (u < 0.55) {
          if (Math.abs(v) > 0.8) return null;
          if ((u * 9) % 1 < 0.3) return s;
          return Math.abs(v) < 0.15 ? t : p;
        }
        if (Math.abs(v) > 0.5) return null;
        return s;
      };
    case 'pants':
    default:
      return (u, v) => {
        if (Math.abs(v) > 0.55) return null;
        if (u > 0.78) return Math.floor(u * 20) % 2 ? s : t;
        return v > 0.3 ? shade(p, -0.15) : p;
      };
  }
}

function drawFoot(pb, kx, ky, fx, fy, feet, front) {
  // knee->foot vector for shin pieces
  if (!feet) {
    pb.rect(Math.round(fx) - 1, Math.round(fy) - 1, 3, 1, SKIN);
    return;
  }
  const { c, def } = feet;
  const p = c.p, s = c.s || shade(p, -0.3), t = c.t || shade(p, -0.5);
  const x = Math.round(fx), y = Math.round(fy);
  switch (def.shape) {
    case 'sandal':
      pb.rect(x - 2, y - 2, 4, 2, SKIN);
      pb.rect(x - 2, y - 1, 5, 1, p);
      pb.set(x, y - 2, t);
      break;
    case 'tabi':
      pb.rect(x - 2, y - 3, 4, 3, p);
      pb.rect(x - 2, y - 1, 5, 1, s);
      break;
    case 'geta':
      pb.rect(x - 2, y - 3, 4, 2, '#efe9df');
      pb.rect(x - 2, y - 1, 5, 1, p);
      pb.set(x - 1, y, s);
      pb.set(x + 2, y, s);
      pb.set(x, y - 3, t);
      break;
    case 'boot':
    default:
      limb(pb, kx + (fx - kx) * 0.45, ky + (fy - ky) * 0.45, fx, fy - 1, 4.4, (u, v) => (Math.abs(v) < 0.2 ? s : u < 0.15 ? t : p));
      pb.rect(x - 2, y - 2, 5, 2, p);
      pb.rect(x - 2, y - 1, 5, 1, shade(p, -0.3));
      break;
  }
  void front;
}

function drawHead(pb, hx, hy, head, front) {
  const cx = hx, cy = hy;
  // face + hair
  pb.ellipse(cx, cy, 3.4, 3.4, (x) => (x + 0.5 < cx - 0.6 ? HAIR : SKIN));
  pb.rect(Math.round(cx) - 3, Math.round(cy) - 4, 5, 2, HAIR);
  pb.rect(Math.round(cx) - 4, Math.round(cy) - 5, 2, 2, HAIR); // topknot
  pb.set(Math.round(cx) + 2, Math.round(cy) - 1, OUT); // eye
  pb.set(Math.round(cx) + 1, Math.round(cy) + 2, SKIN_D);
  if (!head) return;
  const { c, def } = head;
  const p = c.p, s = c.s || shade(p, -0.3), t = c.t || shade(p, -0.5);
  const X = Math.round(cx), Y = Math.round(cy);
  switch (def.shape) {
    case 'kasa':
      for (let row = 0; row < 6; row++) {
        const half = 1 + row * 1.25;
        for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) pb.set(x, Y - 8 + row, (x + row) % 3 === 0 ? s : p);
      }
      pb.rect(Math.round(cx - 8), Y - 2, 17, 1, t);
      break;
    case 'band':
      pb.rect(X - 3, Y - 3, 7, 2, p);
      pb.set(X + 2, Y - 3, t);
      pb.set(X - 4, Y - 2, t);
      pb.set(X - 5, Y - 1, t);
      pb.set(X - 6, Y - 1, t);
      break;
    case 'jingasa':
      for (let row = 0; row < 3; row++) {
        const half = 2 + row * 2.2;
        pb.rect(Math.round(cx - half), Y - 6 + row, Math.round(half * 2) + 1, 1, row === 2 ? t : p);
      }
      pb.set(X, Y - 7, t);
      break;
    case 'tengu':
      pb.ellipse(cx + 0.5, cy + 0.5, 2.6, 2.6, '#c0283a');
      pb.rect(X + 3, Y, 3, 1, '#c0283a');
      pb.set(X + 2, Y - 1, OUT);
      pb.rect(X - 1, Y - 6, 3, 3, p);
      pb.set(X, Y - 7, t);
      break;
    case 'kabuto':
    case 'crest':
    case 'menpo':
    default: {
      pb.ellipse(cx, cy - 1, 4.4, 3.8, (x, y) => (y + 0.5 < cy - 0.5 ? ((x + y) % 4 === 0 ? s : p) : null));
      // neck guard (shikoro) behind
      for (let row = 0; row < 4; row++) pb.rect(X - 5 - (row > 1 ? 1 : 0), Y - 1 + row, 4, 1, row % 2 ? s : p);
      pb.rect(X - 1, Y - 2, 5, 1, t); // visor line
      pb.set(X + 1, Y - 5, t);
      if (def.shape === 'crest') {
        pb.line(X, Y - 5, X - 2, Y - 10, t);
        pb.line(X + 1, Y - 5, X + 4, Y - 10, t);
        pb.set(X - 3, Y - 10, t);
        pb.set(X + 5, Y - 10, t);
      }
      if (def.shape === 'menpo') {
        pb.rect(X, Y, 4, 3, p);
        pb.set(X + 1, Y + 1, '#fff');
        pb.set(X + 3, Y + 1, '#fff');
        pb.rect(X + 1, Y - 6, 2, 1, t);
        pb.set(X - 1, Y - 7, t);
        pb.set(X + 4, Y - 7, t);
      }
    }
  }
  void front;
}

function drawSaya(pb, hip, saya) {
  if (!saya) return;
  const { c } = saya;
  const p = c.p, s = c.s || shade(p, 0.3);
  const ax = hip[0] - 2, ay = hip[1] - 1;
  const bx = ax - 11, by = ay + 5;
  limb(pb, ax, ay, bx, by, 2.4, (u) => (u < 0.1 || u > 0.92 ? s : p));
}

function paintFrame(name, gear) {
  const pose = POSES[name];
  const pb = new PixelBuf(CELL_W, CELL_H);
  const { hip, sh, head, ff, bf, fh, bh } = pose;
  const torso = torsoFn(gear.body);
  const leg = legFn(gear.legs);
  const heavyBody = gear.body && gear.body.def.family === 'heavy';
  const sleeveP = gear.body ? (heavyBody ? gear.body.c.s || '#3a3640' : gear.body.c.p) : '#e8e0c8';
  const arm = (ax, ay, hx, hy, back) => {
    limb(pb, ax, ay, hx, hy, 3.2, (u, v) => {
      if (u > 0.82) return SKIN;
      let col = sleeveP;
      if (heavyBody && u > 0.3 && Math.floor(u * 10) % 2 === 0) col = gear.body.c.p;
      return back ? shade(col, -0.25) : v > 0.4 ? shade(col, -0.15) : col;
    });
  };
  const knee = (f) => [(hip[0] + f[0]) / 2 + 1, (hip[1] + f[1]) / 2];
  // back arm + back leg + sheath
  arm(sh[0] - 1, sh[1] + 1, bh[0], bh[1], true);
  const kb = knee(bf);
  limb(pb, hip[0] - 1, hip[1], bf[0], bf[1] - 1, 5.4, (u, v) => {
    const c = leg(u, v);
    return c ? shade(c, -0.18) : null;
  });
  drawFoot(pb, kb[0], kb[1], bf[0], bf[1], gear.feet, false);
  drawSaya(pb, hip, gear.saya);
  // torso
  limb(pb, sh[0], sh[1] - 1, hip[0], hip[1] + 1, 8, torso);
  // shoulder pads for plate armour
  if (gear.body && (gear.body.def.shape === 'plate' || gear.body.def.shape === 'do')) {
    const p = gear.body.c.p, s = gear.body.c.s || shade(p, -0.3);
    pb.rect(Math.round(sh[0]) - 5, Math.round(sh[1]), 3, 4, s);
    pb.rect(Math.round(sh[0]) - 5, Math.round(sh[1]) + 1, 3, 1, p);
  }
  // front leg + foot
  const kf = knee(ff);
  limb(pb, hip[0] + 1, hip[1], ff[0], ff[1] - 1, 5.4, leg);
  drawFoot(pb, kf[0], kf[1], ff[0], ff[1], gear.feet, true);
  // head
  drawHead(pb, head[0], head[1], gear.head, true);
  // front arm
  arm(sh[0] + 1, sh[1] + 1, fh[0], fh[1], false);
  pb.outline(OUT);
  let top = CELL_H;
  for (let y = 0; y < CELL_H && top === CELL_H; y++) for (let x = 0; x < CELL_W; x++) if (pb.get(x, y)) { top = y; break; }
  return { pb, hand: { x: fh[0], y: fh[1] }, top };
}

function gearFrom(equipped, dyes = {}) {
  const g = {};
  for (const slot of ['head', 'body', 'legs', 'feet', 'saya']) {
    const id = equipped[slot];
    g[slot] = id ? itemColors(id, dyes[slot]) : null;
  }
  return g;
}

const bakeCache = new Map();

// equipped: {slot: itemId}, dyes: {slot: dyeId}
export function bakeSamurai(equipped, dyes = {}) {
  const key = ['head', 'body', 'legs', 'feet', 'saya'].map((s) => (equipped[s] || '-') + '/' + (dyes[s] || '')).join('|');
  let b = bakeCache.get(key);
  if (b) return b;
  const gear = gearFrom(equipped, dyes);
  const atlas = makeCanvas(FRAMES.length * CELL_W, CELL_H * 2);
  const g = ctx2d(atlas);
  const index = {}, anchors = {};
  FRAMES.forEach((name, i) => {
    const { pb, hand, top } = paintFrame(name, gear);
    const c = pb.toCanvas();
    g.drawImage(c, i * CELL_W, 0);
    g.save();
    g.translate((i + 1) * CELL_W, CELL_H);
    g.scale(-1, 1);
    g.drawImage(c, 0, 0);
    g.restore();
    index[name] = i;
    anchors[name] = { hand, top };
  });
  b = { atlas, index, anchors, key };
  if (bakeCache.size > 6) bakeCache.delete(bakeCache.keys().next().value);
  bakeCache.set(key, b);
  return b;
}

// Draw a baked frame with feet at (x, y).
export function drawSamurai(ctx, baked, frame, x, y, facing, alpha = 1) {
  const i = baked.index[frame] ?? 0;
  const row = facing < 0 ? 1 : 0;
  if (alpha !== 1) ctx.globalAlpha = alpha;
  ctx.drawImage(baked.atlas, i * CELL_W, row * CELL_H, CELL_W, CELL_H, Math.round(x - FOOT_X), Math.round(y - FOOT_Y), CELL_W, CELL_H);
  if (alpha !== 1) ctx.globalAlpha = 1;
}

export function handOffset(baked, frame, facing) {
  const a = baked.anchors[frame] || baked.anchors.idle0;
  const hx = a.hand.x - FOOT_X;
  return { x: facing < 0 ? -hx : hx, y: a.hand.y - FOOT_Y };
}
export function headTop(baked, frame) {
  const a = baked.anchors[frame] || baked.anchors.idle0;
  return a.top - FOOT_Y;
}

// Small icon for an armour piece: the piece on a faint mannequin, cropped.
const CROP = { head: [6, 0, 18, 14], body: [6, 9, 18, 15], legs: [5, 17, 18, 15], feet: [6, 22, 18, 10] };
export function armourIcon(id, dye, size = 36) {
  const def = ITEMS[id];
  const gear = { head: null, body: null, legs: null, feet: null, saya: null };
  gear[def.slot] = itemColors(id, dye);
  const { pb } = paintFrame('idle0', gear);
  const src = pb.toCanvas();
  const [sx, sy, sw, sh] = CROP[def.slot];
  const c = makeCanvas(size, size);
  const g = ctx2d(c);
  const k = Math.max(1, Math.floor(size / Math.max(sw, sh)));
  g.drawImage(src, sx, sy, sw, sh, Math.floor((size - sw * k) / 2), Math.floor((size - sh * k) / 2), sw * k, sh * k);
  return c;
}
