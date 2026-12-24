// Procedural NPC sprites (village folk, the merchant, the rival ronin) and
// portraits for the dialogue box. One humanoid template, many outfits.
import { PixelBuf, makeCanvas, ctx2d } from './canvas.js';

const OUT = '#1a0f14';
const SKIN = '#f0c8a0';

export const NPCS = {
  swordsmith: { name: 'Tetsu the Swordsmith', body: '#5a3a2a', trim: '#c9a26b', hair: '#3a3a3a', hat: 'band', apron: '#3a2a1a', beard: '#bfbfbf', prop: 'hammer' },
  chef: { name: 'Chef Hana', body: '#f6f2e6', trim: '#c0283a', hair: '#2a1a1a', hat: 'chef', prop: 'knife' },
  merchant: { name: 'Kuro the Merchant', body: '#3a5a8a', trim: '#f2c230', hair: '#5a3a1a', hat: 'kasa', pack: true },
  dojo: { name: 'Master Ume', body: '#efe9df', trim: '#1a1a2a', hair: '#e8e8e8', beard: '#e8e8e8', hat: 'bald', prop: 'staff' },
  tailor: { name: 'Aya the Tailor', body: '#a83a7a', trim: '#ffcf4a', hair: '#1a1a2a', hat: 'bun', prop: 'spool' },
  rival: { name: 'Kage the Rival', body: '#2a2a3a', trim: '#c0283a', hair: '#e8e8f0', hat: 'spiky', sword: true, scarf: '#c0283a' },
  elder: { name: 'Village Elder', body: '#6a5a8a', trim: '#c9a26b', hair: '#e8e8e8', beard: '#e8e8e8', hat: 'bald', prop: 'staff' },
};

const cache = new Map();

function drawNpc(id, frame = 0) {
  const d = NPCS[id];
  const pb = new PixelBuf(18, 28);
  const bob = frame % 2;
  // legs
  pb.rect(6, 22, 2, 5, d.trim);
  pb.rect(10, 22, 2, 5, d.trim);
  pb.rect(5, 26, 3, 2, OUT);
  pb.rect(10, 26, 3, 2, OUT);
  // body / robe
  pb.rect(4, 13 + bob, 10, 10 - bob, d.body);
  pb.rect(4, 13 + bob, 10, 1, d.trim);
  pb.line(9, 13 + bob, 7, 18, d.trim);
  pb.rect(4, 19, 10, 1, d.trim);
  if (d.apron) pb.rect(6, 16, 6, 7, d.apron);
  if (d.scarf) { pb.rect(5, 12 + bob, 8, 2, d.scarf); pb.rect(12, 13 + bob, 4, 2, d.scarf); }
  // arms
  pb.rect(2, 14 + bob, 2, 6, d.body);
  pb.rect(14, 14 + bob, 2, 6, d.body);
  pb.rect(2, 20 + bob, 2, 1, SKIN);
  pb.rect(14, 20 + bob, 2, 1, SKIN);
  // head
  pb.ellipse(9, 8 + bob, 4.5, 4.5, SKIN);
  pb.set(7, 8 + bob, OUT);
  pb.set(11, 8 + bob, OUT);
  if (d.beard) pb.rect(6, 11 + bob, 7, 2, d.beard);
  // hair / hats
  const hy = bob;
  switch (d.hat) {
    case 'band': pb.rect(5, 3 + hy, 9, 3, d.hair); pb.rect(4, 5 + hy, 10, 1, '#efe9df'); break;
    case 'chef': pb.rect(5, 0 + hy, 9, 5, '#ffffff'); pb.rect(4, 4 + hy, 11, 1, '#e0e0e0'); break;
    case 'kasa': pb.ellipse(9, 4 + hy, 8, 2.5, '#c9a26b'); pb.rect(8, 1 + hy, 2, 2, '#9a6a44'); break;
    case 'bald': pb.rect(5, 4 + hy, 2, 3, d.hair); pb.rect(12, 4 + hy, 2, 3, d.hair); break;
    case 'bun': pb.rect(5, 3 + hy, 9, 3, d.hair); pb.ellipse(9, 1 + hy, 2.5, 2, d.hair); pb.rect(11, 0 + hy, 1, 3, d.trim); break;
    case 'spiky':
      pb.rect(5, 3 + hy, 9, 3, d.hair);
      for (let k = 0; k < 5; k++) pb.line(5 + k * 2, 3 + hy, 4 + k * 2 + (k % 2), 0 + hy, d.hair);
      pb.rect(5, 6 + hy, 9, 1, d.trim);
      break;
    default: pb.rect(5, 3 + hy, 9, 3, d.hair);
  }
  // props
  if (d.prop === 'hammer') { pb.rect(15, 15, 1, 7, '#6b4428'); pb.rect(14, 13, 3, 3, '#6b6f78'); }
  if (d.prop === 'staff') pb.rect(16, 6, 1, 21, '#9a6a44');
  if (d.prop === 'knife') { pb.rect(15, 17, 1, 3, '#3a2a1a'); pb.rect(15, 14, 1, 3, '#e8e8f0'); }
  if (d.prop === 'spool') { pb.rect(14, 19, 3, 3, '#ffcf4a'); pb.rect(15, 18, 1, 5, '#6b4428'); }
  if (d.pack) { pb.rect(0, 10, 4, 10, '#9a6a44'); pb.rect(0, 10, 4, 1, '#c9a26b'); }
  if (d.sword) { pb.line(1, 22, 6, 13, '#c9d1db'); pb.rect(5, 14, 2, 2, d.trim); }
  pb.outline(OUT);
  return pb.toCanvas();
}

export function npcSprite(id, frame = 0) {
  const key = id + ':' + frame;
  let c = cache.get(key);
  if (!c) {
    c = drawNpc(id, frame);
    cache.set(key, c);
  }
  return c;
}

// Dialogue portrait: the head, scaled up 3x into a 36x36 frame.
export function npcPortrait(id, size = 36) {
  const key = 'portrait:' + id + ':' + size;
  let c = cache.get(key);
  if (c) return c;
  const s = npcSprite(id);
  c = makeCanvas(size, size);
  const g = ctx2d(c);
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#2a1d34';
  g.fillRect(0, 0, size, size);
  const k = Math.floor(size / 14);
  g.drawImage(s, 2, 0, 14, 14, Math.round((size - 14 * k) / 2), Math.round(size - 14 * k), 14 * k, 14 * k);
  cache.set(key, c);
  return c;
}
