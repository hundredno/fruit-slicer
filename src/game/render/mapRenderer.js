// World map renderer: ground baked lazily in 256px chunks (LRU), trees,
// rocks, buildings, nodes and sprites drawn y-sorted per tile row so the
// samurai walks behind canopies (3/4 view).
import { MT, MTS } from '../../data/worldmap.js';
import { PixelBuf, makeCanvas, ctx2d } from '../../gfx/canvas.js';
import { font } from '../../gfx/font.js';
import { npcSprite } from '../../gfx/npcArt.js';
import { disc, ring } from '../../gfx/particles.js';

const OUT = '#1a0f14';
const CH = 256;
const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const GROUND = {
  [MT.GRASS]: ['#5fae3a', '#559f33', '#6fbe48'],
  [MT.FLOWER]: ['#5fae3a', '#559f33', '#6fbe48'],
  [MT.TREE]: ['#3f7f2a', '#3a7527', '#46892f'],
  [MT.ROAD]: ['#c9a26b', '#b8925c', '#d8b27a'],
  [MT.PLAZA]: ['#b8b0a0', '#a8a090', '#c8c0b0'],
  [MT.WATER]: ['#2a6aa8', '#2f74b4', '#3a80c0'],
  [MT.BRIDGE]: ['#9a6a44', '#8a5a34', '#aa7a54'],
  [MT.ROCK]: ['#3a4258', '#343c50', '#404a62'],
  [MT.CAVE]: ['#58627e', '#4e5872', '#626c88'],
  [MT.CAVEROAD]: ['#8a8fa8', '#7e8399', '#969bb4'],
  [MT.CRYSTAL]: ['#58627e', '#4e5872', '#626c88'],
  [MT.CHASM]: ['#05040a', '#0a0814', '#05040a'],
  [MT.LAVA]: ['#e04a1a', '#ff8a2a', '#c8340e'],
  [MT.BASALT]: ['#4a3e42', '#423638', '#54464a'],
  [MT.ASHROAD]: ['#7a6a60', '#6e5e56', '#86766c'],
  [MT.BUILDING]: ['#b8b0a0', '#a8a090', '#c8c0b0'],
  [MT.FENCE]: ['#5fae3a', '#559f33', '#6fbe48'],
  [MT.SAND]: ['#e8d8a0', '#d8c890', '#f0e0b0'],
};

function treeSprite(v, palette) {
  const pb = new PixelBuf(20, 26);
  pb.rect(8, 17, 4, 8, '#5a3a1a');
  pb.rect(8, 17, 1, 8, '#7a5a2a');
  const [d, m, l] = palette;
  pb.ellipse(10, 11, 9.5, 9, (x, y, dx, dy) => (dx * -0.6 + dy * -0.8 > 0.35 ? l : dx * 0.6 + dy * 0.8 > 0.45 ? d : m));
  if (v === 1) for (let k = 0; k < 4; k++) pb.rect(5 + ((k * 5) % 11), 7 + ((k * 3) % 8), 2, 2, '#d8343f');
  if (v === 2) for (let k = 0; k < 5; k++) pb.set(4 + ((k * 7) % 13), 5 + ((k * 4) % 11), '#ffd0e0');
  pb.outline(OUT);
  return pb.toCanvas();
}
function rockSprite(v, base) {
  const pb = new PixelBuf(18, 18);
  pb.ellipse(9, 10, 8 - (v % 2), 7, (x, y, dx, dy) => (dy < -0.3 ? '#8a94b0' : dx > 0.4 ? '#2a3044' : base));
  if (v === 2) { pb.rect(6, 4, 2, 5, '#7fe0ff'); pb.rect(10, 6, 2, 4, '#b07aff'); }
  pb.outline(OUT);
  return pb.toCanvas();
}
function basaltSprite(v) {
  const pb = new PixelBuf(16, 20);
  pb.rect(3, 4 + v, 10, 15 - v, '#3a2e32');
  pb.rect(3, 4 + v, 10, 2, '#6e5e60');
  pb.rect(4, 12, 1, 6, '#ff5a1a');
  pb.outline(OUT);
  return pb.toCanvas();
}

function nodeIcon(state, act) {
  const pb = new PixelBuf(18, 18);
  const c = state === 'done' ? '#c0283a' : state === 'next' ? '#ff5b3a' : '#5a5560';
  const k = state === 'done' ? '#1a0f14' : state === 'next' ? '#3a1414' : '#3a3540';
  pb.ellipse(9, 14, 8, 3, act === 2 ? '#3a4258' : act === 3 ? '#2e2428' : '#8a8070');
  // torii gate
  pb.rect(2, 3, 14, 2, c);
  pb.rect(1, 2, 16, 1, k);
  pb.rect(3, 6, 12, 1, c);
  pb.rect(4, 5, 2, 10, c);
  pb.rect(12, 5, 2, 10, c);
  pb.outline(OUT);
  return pb.toCanvas();
}

function chestIcon(tier, open) {
  const C = { wood: ['#9a6a44', '#6b4428'], iron: ['#6b6f78', '#3a3e47'], gold: ['#f2c230', '#a87a10'] }[tier];
  const pb = new PixelBuf(12, 10);
  pb.rect(1, 3, 10, 7, C[0]);
  pb.rect(1, open ? 0 : 3, 10, open ? 2 : 3, open ? C[1] : C[0]);
  pb.rect(1, 6, 10, 1, C[1]);
  if (!open) pb.rect(5, 5, 2, 2, '#ffcf4a');
  else pb.rect(2, 4, 8, 2, '#1a0f14');
  pb.outline(OUT);
  return pb.toCanvas();
}
function basketIcon(full) {
  const pb = new PixelBuf(12, 10);
  pb.rect(1, 4, 10, 6, '#c9a26b');
  for (let x = 2; x < 11; x += 2) pb.rect(x, 4, 1, 6, '#9a7a4a');
  if (full) {
    pb.ellipse(4, 3, 2, 2, '#ff8a5a');
    pb.ellipse(8, 3, 2, 2, '#f6f2e6');
    pb.rect(5, 1, 2, 2, '#ffd84a');
  }
  pb.outline(OUT);
  return pb.toCanvas();
}
function thicketSprite(v) {
  const pb = new PixelBuf(16, 20);
  for (let k = 0; k < 7; k++) {
    const x = 1 + ((k * 5 + v * 3) % 14), y = 4 + ((k * 7) % 12);
    pb.ellipse(x, y, 3.5, 3, k % 2 ? '#5a2a6a' : '#3a1a4a');
  }
  for (let k = 0; k < 4; k++) pb.line(2 + k * 4, 18, 4 + k * 3, 6 + k, '#2a1430');
  pb.set(5, 8, '#c07ae0');
  pb.set(11, 12, '#c07ae0');
  pb.outline(OUT);
  return pb.toCanvas();
}

export function buildingSprite(b, open = true) {
  const W = b.w * MTS, H = b.h * MTS + 14;
  const pb = new PixelBuf(W, H);
  // walls
  pb.rect(2, 16, W - 4, H - 18, '#efe9df');
  for (let x = 2; x < W - 2; x += 16) pb.rect(x, 16, 2, H - 18, '#6b4428');
  pb.rect(2, H - 6, W - 4, 4, '#6b4428');
  // roof (curved eaves)
  for (let y = 0; y < 18; y++) {
    const inset = Math.max(0, Math.round((18 - y) * 0.6) - 2);
    pb.rect(inset, y, W - inset * 2, 1, y % 4 === 3 ? shadeHex(b.roof, -0.3) : b.roof);
  }
  pb.rect(0, 16, W, 2, shadeHex(b.roof, -0.4));
  // door
  const dx = (b.door[0] - b.x) * MTS;
  pb.rect(dx + 2, H - 20, 12, 18, open ? '#3a2414' : '#6b4428');
  if (!open) { pb.line(dx + 2, H - 20, dx + 13, H - 3, '#3a2414'); pb.line(dx + 13, H - 20, dx + 2, H - 3, '#3a2414'); }
  pb.rect(dx, H - 22, 16, 2, '#c0283a');
  pb.outline(OUT);
  return pb.toCanvas();
}
function shadeHex(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(c * (1 + k))));
  return '#' + ((1 << 24) | (f((n >> 16) & 255) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1);
}

export class MapRenderer {
  constructor(map) {
    this.map = map;
    this.chunks = new Map();
    this.trees = [0, 1, 2].map((v) => treeSprite(v, ['#2f5a2f', '#3f7f3a', '#6fbe48']));
    this.rocks = [0, 1, 2].map((v) => rockSprite(v, '#4e5872'));
    this.basalt = [0, 1].map(basaltSprite);
    this.thicket = [0, 1].map(thicketSprite);
    this.nodeImg = {};
    this.chestImg = {};
    this.time = 0;
  }
  node(state, act) {
    const k = state + act;
    return this.nodeImg[k] || (this.nodeImg[k] = nodeIcon(state, act));
  }
  chest(tier, open) {
    const k = tier + open;
    return this.chestImg[k] || (this.chestImg[k] = chestIcon(tier, open));
  }
  basket(full) {
    const k = 'basket' + full;
    return this.chestImg[k] || (this.chestImg[k] = basketIcon(full));
  }
  invalidate() {
    this.chunks.clear();
  }
  bakeChunk(cx, cy) {
    const key = cx + ',' + cy;
    let c = this.chunks.get(key);
    if (c) {
      this.chunks.delete(key);
      this.chunks.set(key, c);
      return c;
    }
    c = makeCanvas(CH, CH);
    const g = ctx2d(c);
    const m = this.map;
    const tx0 = (cx * CH) / MTS, ty0 = (cy * CH) / MTS;
    for (let ty = ty0; ty < ty0 + CH / MTS; ty++) {
      for (let tx = tx0; tx < tx0 + CH / MTS; tx++) {
        if (tx >= m.w || ty >= m.h) continue;
        const t = m.tiles[ty * m.w + tx];
        const pal = GROUND[t] || GROUND[MT.GRASS];
        const px = (tx - tx0) * MTS, py = (ty - ty0) * MTS;
        g.fillStyle = pal[0];
        g.fillRect(px, py, MTS, MTS);
        for (let k = 0; k < 6; k++) {
          const hx = Math.floor(hash(tx * 7 + k, ty) * 16), hy = Math.floor(hash(tx, ty * 5 + k) * 16);
          g.fillStyle = pal[1 + (k % 2)];
          g.fillRect(px + hx, py + hy, 2, 1);
        }
        if (t === MT.FLOWER) {
          g.fillStyle = hash(tx, ty) < 0.5 ? '#ffd0e0' : '#fff3a0';
          g.fillRect(px + 4, py + 6, 2, 2);
          g.fillRect(px + 10, py + 11, 2, 2);
        } else if (t === MT.ROAD || t === MT.CAVEROAD || t === MT.ASHROAD) {
          g.fillStyle = 'rgba(0,0,0,0.08)';
          if (hash(tx, ty) < 0.3) g.fillRect(px + 3, py + 9, 3, 2);
        } else if (t === MT.WATER) {
          g.fillStyle = '#7fd0f0';
          if ((tx + ty) % 3 === 0) g.fillRect(px + 3, py + 5, 5, 1);
        } else if (t === MT.BRIDGE) {
          g.fillStyle = '#6b4428';
          for (let k = 0; k < 16; k += 4) g.fillRect(px + k, py, 1, MTS);
        } else if (t === MT.CHASM) {
          g.fillStyle = '#140f24';
          if (hash(tx, ty) < 0.2) g.fillRect(px + 6, py + 4, 2, 2);
        } else if (t === MT.PLAZA) {
          g.fillStyle = '#8a8070';
          g.fillRect(px, py + 15, MTS, 1);
          g.fillRect(px + 15, py, 1, MTS);
        } else if (t === MT.FENCE) {
          g.fillStyle = '#6b4428';
          g.fillRect(px, py + 6, MTS, 2);
          g.fillRect(px + 2, py + 2, 2, 12);
          g.fillRect(px + 10, py + 2, 2, 12);
        }
      }
    }
    this.chunks.set(key, c);
    if (this.chunks.size > 24) this.chunks.delete(this.chunks.keys().next().value);
    return c;
  }

  // sprites: [{y (baseline px), draw(g, cam)}]
  draw(g, cam, vw, vh, scene) {
    this.time++;
    const m = this.map;
    const cx0 = Math.max(0, Math.floor(cam.x / CH)), cx1 = Math.floor((cam.x + vw) / CH);
    const cy0 = Math.max(0, Math.floor(cam.y / CH)), cy1 = Math.floor((cam.y + vh) / CH);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      if (cx * CH >= m.w * MTS || cy * CH >= m.h * MTS) continue;
      g.drawImage(this.bakeChunk(cx, cy), cx * CH - cam.x, cy * CH - cam.y);
    }
    // animated lava / chasm sparkle
    const tx0 = Math.max(0, Math.floor(cam.x / MTS) - 1), tx1 = Math.min(m.w - 1, Math.floor((cam.x + vw) / MTS) + 1);
    const ty0 = Math.max(0, Math.floor(cam.y / MTS) - 1), ty1 = Math.min(m.h - 1, Math.floor((cam.y + vh) / MTS) + 2);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const t = m.tiles[ty * m.w + tx];
      if (t === MT.LAVA && (tx * 3 + ty * 5 + (this.time >> 3)) % 7 === 0) {
        g.fillStyle = '#ffe28a';
        g.fillRect(tx * MTS - cam.x + 5, ty * MTS - cam.y + 7, 4, 2);
      }
    }
    // y-sorted rows: static props then dynamic sprites
    const sprites = scene.sprites().sort((a, b) => a.y - b.y);
    let si = 0;
    for (let ty = ty0; ty <= ty1; ty++) {
      const rowBase = (ty + 1) * MTS;
      while (si < sprites.length && sprites[si].y <= rowBase - 8) sprites[si++].draw(g, cam);
      for (let tx = tx0; tx <= tx1; tx++) {
        const t = m.tiles[ty * m.w + tx];
        const x = tx * MTS - cam.x, y = ty * MTS - cam.y;
        if (t === MT.TREE) {
          const v = Math.floor(hash(tx, ty) * 3);
          g.drawImage(this.trees[v], x - 2, y - 10);
        } else if (t === MT.ROCK) {
          if (ty * MTS > 51 * MTS) g.drawImage(this.basalt[(tx + ty) % 2], x, y - 4);
          else g.drawImage(this.rocks[Math.floor(hash(tx, ty) * 2)], x - 1, y - 2);
        } else if (t === MT.CRYSTAL) {
          g.drawImage(this.rocks[2], x - 1, y - 2);
        }
      }
      while (si < sprites.length && sprites[si].y <= rowBase + 8) sprites[si++].draw(g, cam);
    }
    while (si < sprites.length) sprites[si++].draw(g, cam);
  }

  drawThicket(g, cam, x, y, k = 1) {
    const sx = x * MTS - cam.x, sy = y * MTS - cam.y;
    g.globalAlpha = k;
    g.drawImage(this.thicket[(x + y) % 2], sx, sy - 6);
    g.globalAlpha = 1;
  }

  drawNode(g, cam, n, state, info) {
    const x = n.x * MTS + MTS - cam.x, y = n.y * MTS + MTS - cam.y;
    const act = parseInt(n.id, 10);
    if (state === 'next') {
      g.globalAlpha = 0.25 + 0.15 * Math.sin(this.time * 0.1);
      disc(g, x, y - 4, 14, '#ffcf4a');
      g.globalAlpha = 1;
    }
    g.drawImage(this.node(state, act), x - 9, y - 16);
    if (state === 'gated') {
      font.draw(g, info.gateIcon || '?', x, y - 26, '#9fe8ff', { align: 'center' });
    }
    // stars + best time above, label under
    if (state === 'done') {
      for (let i = 0; i < 3; i++) font.draw(g, '\u2605', x - 9 + i * 7, y - 27, i < info.stars ? '#ffcf4a' : '#4a3a4a');
      font.draw(g, info.time, x, y - 36, '#f4ecd8', { align: 'center' });
    }
    const lab = info.label;
    font.draw(g, lab, x, y + 2, state === 'locked' || state === 'gated' ? '#8a8090' : state === 'next' ? '#ffe07a' : '#f4ecd8', { align: 'center' });
  }

  drawNpc(g, cam, id, x, y, near) {
    const img = npcSprite(id, Math.floor(this.time / 40) % 2);
    g.drawImage(img, Math.round(x - img.width / 2 - cam.x), Math.round(y - img.height - cam.y));
    if (near) {
      font.draw(g, '!', Math.round(x - cam.x), Math.round(y - img.height - 9 - cam.y - (this.time % 30 < 15 ? 1 : 0)), '#ffe07a', { align: 'center' });
    }
  }

  ring(g, x, y, r, c) {
    ring(g, x, y, r, c);
  }
}
