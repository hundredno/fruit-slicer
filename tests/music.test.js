// The written score: every track parses, bars are whole bars, every part's
// instrument exists, loops line up, and every track the game asks for exists.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { TRACKS, INST, compileTrack, parseNotes, arp, pad, noteNum } from '../src/core/music.js';

const PERC = new Set('TtDdRKcfsbgpx'.split(''));

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.js')) out.push(p);
  }
  return out;
}

describe('music', () => {
  it('parses notes, chords, rests and repeats', () => {
    expect(noteNum('A4')).toBe(69);
    expect(noteNum('Bb3')).toBe(58);
    const s = parseNotes('(A4:2 r:2)x2 | D4+F#4:4 |');
    expect(s.len).toBe(12);
    expect(s.events.map((e) => e.step)).toEqual([0, 4, 8]);
    expect(s.events[2].notes).toEqual([62, 66]);
    expect(arp('D', [0, 1, 2], 2, 4)).toBe('D4:2 F#4:2 A4:2 |');
    expect(pad('Em*2', 4, 3)).toBe('E3+G3+B3:8 |');
  });

  for (const name of Object.keys(TRACKS)) {
    it(`track ${name} is well formed`, () => {
      const tr = compileTrack(name);
      expect(tr.parts.length).toBeGreaterThan(2);
      for (const p of tr.parts) {
        if (p.inst === 'perc') {
          for (const e of p.events) expect(PERC.has(e.hit)).toBe(true);
        } else {
          expect(INST[p.inst], p.inst).toBeTruthy();
          for (const b of p.bars) expect(b % tr.bar, `${name}/${p.inst} bar of ${b}`).toBe(0);
          for (const e of p.events) for (const n of e.notes) expect(n).toBeGreaterThan(20);
        }
        // Each part loops on a whole number of bars.
        expect(p.len % tr.bar, `${name}/${p.inst} length ${p.len}`).toBe(0);
      }
      // Loops stay short enough to be cheap and long enough to not grate.
      expect(tr.steps).toBeLessThanOrEqual(384);
      const secs = (tr.steps * 60) / tr.bpm / tr.div;
      if (!tr.once) expect(secs).toBeGreaterThan(14);
    });
  }

  it('every track the game plays exists', () => {
    const names = new Set();
    for (const f of walk('src')) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/music\(\s*'([a-z0-9_]+)'/g)) names.add(m[1]);
      for (const m of src.matchAll(/\bmusic:\s*'([a-z0-9_]+)'/g)) names.add(m[1]);
      for (const m of src.matchAll(/\['music',\s*'([a-z0-9_]+)'\]/g)) names.add(m[1]);
    }
    expect(names.size).toBeGreaterThan(5);
    for (const n of names) expect(TRACKS[n], n).toBeTruthy();
  });
});
