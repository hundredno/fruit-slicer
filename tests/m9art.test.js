// M9: everything a level's look and signature piece asks for can be drawn.
import { describe, it, expect } from 'vitest';
import { CARDS } from '../src/data/levelCards.js';
import { getLevel } from '../src/data/levels.js';
import { MARKS, pen } from '../src/game/render/landmarks.js';
import { WEATHER, DECOR, RIDES, collectDecor } from '../src/game/render/levelArt.js';
import { Ink, OUT } from '../src/gfx/ink.js';
import { PixelBuf } from '../src/gfx/canvas.js';

const levelOf = (id) => { const l = getLevel(id); return l.level || l; };

describe('level art', () => {
  it('draws the landmark and weather of all 80 levels', () => {
    const ids = Object.keys(CARDS);
    expect(ids.length).toBe(80);
    for (const id of ids) {
      expect(MARKS[CARDS[id].look.mark], id + ' landmark').toBeTypeOf('function');
      expect(CARDS[id].look.weather in WEATHER, id + ' weather').toBe(true);
    }
  });
  it('draws every prop, ride and platform skin the levels use', () => {
    for (const id of Object.keys(CARDS)) {
      const L = levelOf(id);
      for (const s of collectDecor(L)) if (s.kind !== 'whiteout') expect(DECOR[s.kind], id + ' ' + s.kind).toBeDefined();
      for (const s of L.spawns) if (['ride', 'mover', 'sinker'].includes(s.type) && s.skin) expect(RIDES[s.skin], id + ' ' + s.skin).toBeTypeOf('function');
    }
  });
  it('outlines every prop like the older sprites: one dark pixel, no gaps', () => {
    const [r, g, b] = PixelBuf.rgb(OUT);
    for (const [kind, [w, h, draw]] of Object.entries(DECOR)) for (const flat of [false, true]) {
      const k = new Ink(w, h);
      draw(pen(k, {}, h), { v: 1, flat });
      const { d, w: W, h: H } = k.ink().pb;
      let bare = 0, seen = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (!d[i + 3] || (d[i] === r && d[i + 1] === g && d[i + 2] === b)) continue;
        seen++;
        if (!d[i - 1] || !d[i + 7] || !d[i - W * 4 + 3] || !d[i + W * 4 + 3]) bare++;
      }
      expect(seen, kind).toBeGreaterThan(0);
      expect(bare, kind + ' pixels without an outline').toBe(0);
    }
  });
});
