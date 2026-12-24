// Chibi map samurai (plan 3.10.2): a small version of your samurai wearing
// simplified versions of your armour and dyes, katana on its back.
// 4 directions x 2 walk frames, baked once per loadout.
import { PixelBuf } from './canvas.js';
import { ITEMS } from '../data/items.js';
import { DYES } from '../data/dyes.js';

const OUT = '#1a0f14';
const SKIN = '#f0c8a0';

function col(equipped, dyes, slot, key = 'p', fallback = '#5a4a3a') {
  const d = ITEMS[equipped[slot]];
  if (dyes && dyes[slot] && DYES[dyes[slot]]) return key === 'p' ? DYES[dyes[slot]].color : (d && d.colors[key]) || fallback;
  return (d && d.colors && d.colors[key]) || fallback;
}

function frame(equipped, dyes, dir, step) {
  const pb = new PixelBuf(14, 18);
  const head = ITEMS[equipped.head];
  const shape = head ? head.shape : null;
  const body = col(equipped, dyes, 'body'), bodyT = col(equipped, dyes, 'body', 't', '#1d1b22');
  const legs = col(equipped, dyes, 'legs'), feet = col(equipped, dyes, 'feet', 'p', '#3a3028');
  const saya = col(equipped, dyes, 'saya', 'p', '#1d1b22');
  const hat = col(equipped, dyes, 'head', 'p', '#2b2b2b');
  const back = dir === 'up';
  const side = dir === 'left' || dir === 'right';
  // katana on the back (drawn first when facing down)
  if (!back) pb.line(2, 9, 11, 3, saya);
  // legs
  const lo = step ? 1 : 0;
  pb.rect(4, 14, 2, 3 - lo, legs);
  pb.rect(8, 14, 2, 2 + lo, legs);
  pb.rect(4, 17 - lo, 2, 1, feet);
  pb.rect(8, 16 + lo, 2, 1, feet);
  // body
  pb.rect(3, 9, 8, 6, body);
  pb.rect(3, 13, 8, 1, bodyT);
  if (!back) pb.line(7, 9, 5, 12, bodyT);
  // arms
  pb.rect(2, 10 + (step ? 1 : 0), 1, 3, body);
  pb.rect(11, 10 + (step ? 0 : 1), 1, 3, body);
  // head (big chibi head)
  pb.ellipse(7, 6, 4.5, 4.2, SKIN);
  if (back) pb.ellipse(7, 5.5, 4.5, 3.8, '#2a1a1a');
  else if (side) {
    const ex = dir === 'right' ? 9 : 4;
    pb.set(ex, 6, OUT);
    pb.rect(dir === 'right' ? 3 : 7, 2, 5, 3, '#2a1a1a');
  } else {
    pb.set(5, 6, OUT);
    pb.set(9, 6, OUT);
    pb.rect(3, 2, 9, 2, '#2a1a1a');
  }
  // headgear
  if (shape === 'kasa' || shape === 'tengu' || shape === 'jingasa') {
    pb.ellipse(7, 3, 7, 2, hat);
    pb.rect(6, 0, 3, 2, hat);
  } else if (shape === 'band') {
    pb.rect(3, 3, 9, 1, hat);
    pb.rect(dir === 'left' ? 11 : 1, 3, 2, 2, col(equipped, dyes, 'head', 's', '#c0283a'));
  } else if (shape) {
    pb.ellipse(7, 3, 5, 2.6, hat);
    pb.rect(2, 4, 11, 1, col(equipped, dyes, 'head', 's', '#3a3f46'));
    if (shape === 'crest' || shape === 'menpo' || shape === 'kabuto') pb.line(5, 1, 3, -1, col(equipped, dyes, 'head', 't', '#c9a24a')), pb.line(9, 1, 11, -1, col(equipped, dyes, 'head', 't', '#c9a24a'));
  }
  if (back) pb.line(3, 3, 11, 12, saya);
  pb.outline(OUT);
  const c = pb.toCanvas();
  return c;
}

export function bakeChibi(equipped, dyes = {}) {
  const out = {};
  for (const dir of ['down', 'up', 'left', 'right']) out[dir] = [frame(equipped, dyes, dir, 0), frame(equipped, dyes, dir, 1)];
  return out;
}
