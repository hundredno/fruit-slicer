// Procedural orchestral/Japanese score (P1). Zero downloads: every track is a
// short written score in a compact note language, played by small WebAudio
// instrument graphs (bamboo flutes, horns and low brass, koto/shamisen plucks,
// choir and sho pads, taiko/timpani percussion) through a generated reverb.
//
// All melodies are original compositions. The style takes cues from epic
// fantasy film scores (pastoral whistle tunes over drones, horn calls in
// fourths and fifths, low brass and choir) and from Japanese court/folk music
// (yo, in and hirajoshi scales, shakuhachi bends, taiko patterns).
import { quality } from './quality.js';

// ---------------------------------------------------------------------------
// Score language
//   D5:3      note D5 lasting 3 steps (default 1 step, or the part's d)
//   C3+G3:8   chord
//   r:4       rest
//   ^E5:2     grace note from above (flutes)
//   A4:8~     expressive: stronger vibrato / bend / swell
//   |         bar line (checked by the tests: bars must be whole bars)
//   (...)x4   repeat a group
// Percussion parts are one character per step:
//   T o-daiko, t shime-daiko, D/d timpani root/fifth, R timpani roll,
//   K kane bell, c hyoshigi clack, f frame drum, s shaker, b rin bowl,
//   g glockenspiel bell, p water drip, x cymbal swell, . rest
// ---------------------------------------------------------------------------
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOTE_RE = /^([A-G])(#|b)?(-?\d)$/;

export function noteNum(s) {
  const m = NOTE_RE.exec(s);
  if (!m) throw new Error('bad note ' + s);
  return 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
const noteName = (n) => NAMES[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);

function expand(str) {
  let prev;
  do {
    prev = str;
    str = str.replace(/\(([^()]*)\)x(\d+)/g, (_, body, n) => Array(+n).fill(body).join(' '));
  } while (str !== prev);
  return str;
}

export function parseNotes(str, def = 1, tr = 0) {
  const toks = expand(str).split(/\s+/).filter(Boolean);
  const events = [];
  const bars = [];
  let step = 0, barStart = 0;
  for (const tk of toks) {
    if (tk === '|') {
      bars.push(step - barStart);
      barStart = step;
      continue;
    }
    let t = tk, grace = false, vib = false;
    if (t[0] === '^') { grace = true; t = t.slice(1); }
    if (t.endsWith('~')) { vib = true; t = t.slice(0, -1); }
    const [body, d] = t.split(':');
    const len = d ? +d : def;
    if (!(len > 0)) throw new Error('bad length ' + tk);
    if (body !== 'r') events.push({ step, notes: body.split('+').map((x) => noteNum(x) + tr), len, grace, vib });
    step += len;
  }
  if (step > barStart) bars.push(step - barStart);
  return { events, len: step, bars };
}

export function parsePerc(str) {
  const s = expand(str).replace(/[\s|]/g, '');
  const events = [];
  for (let i = 0; i < s.length; i++) if (s[i] !== '.') events.push({ step: i, hit: s[i] });
  return { events, len: s.length, bars: [] };
}

// Chord helpers: 'D Em G A' (a chord name may end in *n to last n units).
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7, 12], sus4: [0, 5, 7], sus2: [0, 2, 7], dim: [0, 3, 6], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10] };
function chordList(str) {
  const out = [];
  for (const tok of str.split(/\s+/).filter(Boolean)) {
    const [nm, rep] = tok.split('*');
    out.push({ nm, rep: rep ? +rep : 1 });
  }
  return out;
}
function chord(nm, oct) {
  const m = /^([A-G])(#|b)?(.*)$/.exec(nm);
  if (!m || !QUAL[m[3]]) throw new Error('bad chord ' + nm);
  const root = 12 * (oct + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return QUAL[m[3]].map((i) => root + i);
}
// Arpeggio: shape indexes the chord tones spread over three octaves.
export function arp(chords, shape, len = 1, oct = 3) {
  const out = [];
  for (const { nm, rep } of chordList(chords)) {
    const c = chord(nm, oct);
    const ext = [...c, ...c.map((x) => x + 12), ...c.map((x) => x + 24)];
    for (let r = 0; r < rep; r++) out.push(shape.map((i) => noteName(ext[i]) + ':' + len).join(' '), '|');
  }
  return out.join(' ');
}
export function pad(chords, len, oct = 3) {
  return chordList(chords).map(({ nm, rep }) => chord(nm, oct).map(noteName).join('+') + ':' + len * rep + ' |').join(' ');
}
// Bass line: pat is [[toneIndex, len], ...] played once per chord unit.
export function bassline(chords, pat, oct = 2) {
  const out = [];
  for (const { nm, rep } of chordList(chords)) {
    const c = chord(nm, oct);
    for (let r = 0; r < rep; r++) out.push(pat.map(([i, l]) => noteName(c[i] ?? c[0]) + ':' + l).join(' '), '|');
  }
  return out.join(' ');
}

// ---------------------------------------------------------------------------
// The score. bpm counts beats; div = steps per beat; bar = steps per bar.
// key = MIDI root (timpani and bells tune to it); rv = reverb send;
// g = track gain (levels matched by offline renders to about -21 dB RMS).
// ---------------------------------------------------------------------------
// The main theme, an original pentatonic "blade" melody, in 6/8 (bar = 6).
const THEME_A = 'A4:2 B4:1 ^D5:3 | E5:2 D5:1 B4:2 A4:1 | G4:2 A4:1 B4:2 D5:1 | A4:6~ | A4:2 B4:1 ^D5:3 | E5:2 G5:1 E5:2 D5:1 | B4:2 A4:1 G4:2 E4:1 | D4:6~ |';
const THEME_B = 'B4:2 D5:1 E5:3 | G5:2 E5:1 D5:3 | B4:2 D5:1 E5:2 G5:1 | A5:6~ | G5:2 E5:1 D5:2 B4:1 | A4:2 B4:1 D5:3 | E5:2 D5:1 B4:2 G4:1 | A4:6~ |';
const CH_A = 'D Em G A D Em G D';
const CH_B = 'G Em G A G D G A';

export const TRACKS = {
  // Title: a slow horn call over choir and timpani, then the shakuhachi takes the theme.
  title: {
    bpm: 62, div: 2, bar: 8, key: 50, rv: 0.55, g: 1.23,
    parts: [
      { i: 'horn', n: 'D4:4 A4:4 | G4:2 A4:2 D5:4 | C5:3 A4:1 G4:4 | A4:8~ | D4:4 A4:4 | B4:2 A4:2 G4:2 E4:2 | F#4:3 E4:1 D4:2 E4:2 | D4:8~ | r:64 |' },
      { i: 'shaku', n: 'r:64 | A4:3 B4:1 D5:4 | E5:3 D5:1 B4:2 A4:2 | G4:3 A4:1 B4:2 D5:2 | A4:8~ | A4:3 B4:1 ^D5:4 | E5:3 G5:1 E5:2 D5:2 | B4:3 A4:1 G4:2 E4:2 | D4:8~ |' },
      { i: 'choir', n: pad('D*2 G*2 C*2 Asus4 A D Em G A D G Em D', 8, 3) },
      { i: 'tuba', v: 0.8, n: bassline('D*2 G*2 C*2 A*2 D Em G A D G Em D', [[0, 8]], 2) },
      { i: 'harp', n: 'r:64 | ' + arp('D Em G A D G Em D', [0, 1, 2, 3, 4, 3, 2, 1], 1, 4) },
      { i: 'perc', p: '(D.......|........)x4 (f...f...)x7 R...D...' },
    ],
  },
  // Village: pastoral 6/8 folk, tin whistle and ryuteki over koto harp and a drone.
  village: {
    bpm: 54, div: 3, bar: 6, key: 50, rv: 0.4, g: 1.29,
    parts: [
      { i: 'whistle', n: THEME_A + ' ' + THEME_B },
      { i: 'fue', v: 0.7, n: 'r:48 | G4:3 B4:3 | D5:3 B4:3 | G4:3 B4:3 | E5:6 | D5:3 B4:3 | F#4:3 A4:3 | G4:3 E4:3 | E4:6 |' },
      { i: 'harp', n: arp(CH_A + ' ' + CH_B, [0, 2, 3, 4, 3, 2], 1, 3) },
      { i: 'drone', n: 'D3+A3:48 | G2+D3:24 | D3+A3:12 | A2+E3:12 |' },
      { i: 'perc', p: 'b..f.s (f..f.s)x15' },
    ],
  },
  // World map: travelling music, horn melody answered by shinobue over a koto ostinato.
  map: {
    bpm: 100, div: 2, bar: 8, key: 50, rv: 0.35, g: 1.2,
    parts: [
      { i: 'horn', n: 'D4:2 A4:2 A4:3 B4:1 | A4:2 G4:2 E4:4 | D4:2 E4:2 G4:3 A4:1 | B4:8 | A4:2 D5:2 D5:3 E5:1 | D5:2 B4:2 A4:4 | G4:2 A4:2 B4:2 G4:2 | A4:8~ | F#4:8 | G4:8 | B4:8 | A4:8 | B4:8 | G4:8 | E4:8 | F#4:8 |' },
      { i: 'fue', n: 'r:64 | D5:2 A5:2 A5:3 B5:1 | A5:2 G5:2 E5:4 | D5:2 E5:2 G5:3 E5:1 | D5:8 | B4:2 D5:2 E5:3 G5:1 | E5:2 D5:2 B4:4 | A5:2 B5:2 G5:2 E5:2 | D5:8~ |' },
      { i: 'koto', n: arp('D Em G G D G Em A D Em G D G Em A D', [0, 2, 3, 2, 4, 2, 3, 2], 1, 3) },
      { i: 'tuba', v: 0.7, n: bassline('D Em G G D G Em A D Em G D G Em A D', [[0, 6], [2, 2]], 2) },
      { i: 'perc', p: '(T...t.t.|f...t.tt)x8' },
      { i: 'perc', v: 0.7, p: '(s.s.s.s.)x16' },
    ],
  },
  // Act 1 levels: lively folk adventure, shinobue, shamisen strums, taiko, horn.
  orchard: {
    bpm: 132, div: 2, bar: 8, key: 50, rv: 0.25, g: 0.85,
    parts: [
      { i: 'fue', n: 'A5:2 B5:1 A5:1 G5:2 E5:2 | D5:1 E5:1 G5:2 A5:4 | B5:2 A5:1 G5:1 E5:2 D5:2 | E5:6 r:2 | A5:2 B5:1 D6:1 B5:2 A5:2 | G5:1 A5:1 B5:2 A5:2 G5:2 | E5:2 G5:1 E5:1 D5:2 B4:2 | D5:6 r:2 | r:64 |' },
      { i: 'horn', n: 'r:64 | G4:3 A4:1 B4:2 D5:2 | E5:4 D5:4 | B4:3 A4:1 G4:2 E4:2 | A4:8~ | G4:3 A4:1 B4:2 D5:2 | E5:3 G5:1 E5:2 D5:2 | B4:2 A4:2 G4:2 E4:2 | D4:8 |' },
      { i: 'shamisen', n: arp('D G Em A D G Em D G Em Em A G Em Em D', [0, 2, 3, 2, 0, 2, 3, 4], 1, 3) },
      { i: 'tuba', v: 0.7, n: bassline('D G Em A D G Em D G Em Em A G Em Em D', [[0, 4], [2, 4]], 2) },
      { i: 'perc', p: '(T..tT.t.|T..tT.tt)x8' },
      { i: 'perc', p: '(....c...)x16' },
    ],
  },
  // Castle keep / boss levels of Acts 1–2: dark in-scale, low brass ostinato and taiko.
  keep: {
    bpm: 108, div: 2, bar: 8, key: 57, rv: 0.3, g: 0.76,
    parts: [
      { i: 'shaku', n: 'E5:4 F5:2 E5:2 | D5:6 r:2 | A4:2 Bb4:2 D5:2 E5:2 | F5:8~ | E5:2 D5:2 Bb4:4 | A4:6 r:2 | D5:2 E5:2 F5:2 E5:2 | A4:8~ |' },
      { i: 'trombone', n: '(A2:2 A2:1 A2:1 Bb2:2 A2:2 | A2:2 A2:1 A2:1 F2:2 E2:2 |)x4' },
      { i: 'choir', n: pad('Am*2 F*2 Bb*2 A5*2', 8, 3) },
      { i: 'perc', p: '(T...T.t.|T.t.T...)x4' },
      { i: 'perc', p: '(........|.......K)x4' },
    ],
  },
  // Boss fights: a 6/8 battle ostinato, low brass, choir, taiko, shrieking fue.
  boss: {
    bpm: 96, div: 3, bar: 6, key: 52, rv: 0.25, g: 0.78,
    parts: [
      { i: 'horn', n: 'B3:3 E4:3 | F4:2 E4:1 C4:3 | B3:3 A3:2 B3:1 | E3:6 | B3:3 E4:3 | F4:2 A4:1 B4:3 | C5:2 B4:1 A4:2 F4:1 | E4:6~ | E4:3 F4:3 | A4:2 F4:1 E4:3 | C4:3 B3:2 C4:1 | A3:6 | B3:2 C4:1 E4:3 | F4:2 E4:1 C4:2 B3:1 | A3:2 B3:1 C4:2 A3:1 | B3:6~ |' },
      { i: 'trombone', n: '(E2:1 E2:1 B2:1 E2:1 C3:2 | E2:1 E2:1 B2:1 F2:3 |)x4' },
      { i: 'fue', n: 'r:18 | C6:1 B5:1 A5:1 F5:1 E5:2 | r:18 | F6:1 E6:1 C6:1 B5:1 A5:2 |' },
      { i: 'choir', n: 'E3+B3+E4:12 | F3+C4+F4:12 | A2+E3+C4:12 | E3+B3+E4:12 |' },
      { i: 'perc', p: '(T.tT.t|TttT.t)x4' },
      { i: 'perc', p: 'D.....(......)x6R.....' },
    ],
  },
  // Act 2: deep caverns, low choir hum, slow heavy drums, shakuhachi, drips.
  caverns: {
    bpm: 72, div: 2, bar: 8, key: 50, rv: 0.65, g: 1.48,
    parts: [
      { i: 'choir', v: 1.3, n: 'D3:4 F3:2 G3:2 | A3:6 G3:2 | F3:2 E3:2 D3:2 C3:2 | D3:8 | F3:4 G3:2 A3:2 | C4:6 B3:2 | A3:2 G3:2 F3:2 E3:2 | D3:8 |' },
      { i: 'shaku', n: 'r:64 | A4:8~ | C5:4 D5:4 | F5:6 E5:2 | D5:8~ | A4:4 C5:4 | E5:6 D5:2 | C5:2 A4:2 G4:2 E4:2 | D4:8~ |' },
      { i: 'tuba', n: 'r:64 | D2:16 | A1:8 C2:8 | F1:16 | A1:8 D2:8 |' },
      { i: 'drone', n: 'D2+A2:64 |' },
      { i: 'perc', p: '(T.......|....T...|T.......|T...T.t.)x2' },
      { i: 'perc', p: '(......p.|........|...p....|........)x2' },
    ],
  },
  // Act 3: the molten lake, hirajoshi, driving taiko and brass stabs.
  molten: {
    bpm: 138, div: 2, bar: 8, key: 52, rv: 0.25, g: 0.7,
    parts: [
      { i: 'fue', n: 'B5:2 C6:2 B5:2 G5:2 | F#5:4 E5:4 | G5:2 F#5:2 E5:2 C5:2 | B4:8 | E5:2 F#5:2 G5:2 B5:2 | C6:4 B5:4 | G5:2 F#5:1 G5:1 F#5:2 E5:2 | E5:8~ | E6:2 C6:2 B5:4 | G5:2 B5:2 C6:4 | B5:2 G5:2 F#5:2 E5:2 | F#5:8 | G5:2 F#5:2 E5:2 C5:2 | B4:4 C5:4 | E5:2 F#5:2 G5:2 F#5:2 | E5:8~ |' },
      { i: 'shamisen', n: '(E3 E3 B3 E3 G3 E3 F#3 E3 | E3 E3 B3 E3 C4 B3 G3 F#3 |)x4' },
      { i: 'trumpet', n: '(E4+B4:2 r:6 | r:4 G4+C5:2 F#4+B4:2 |)x4' },
      { i: 'tuba', n: '(E2:3 E2:1 E2:2 B1:2 | C2:3 C2:1 B1:4 |)x4' },
      { i: 'perc', p: '(T.t.T.tt|T.tTT.t.)x4' },
      { i: 'perc', p: '(....c...)x8' },
    ],
  },
  // Act 4: the frost peaks, airy and still. Lydian colour, koto, choir, bells.
  frost: {
    bpm: 70, div: 2, bar: 8, key: 57, rv: 0.65, g: 0.82,
    parts: [
      { i: 'shaku', n: 'E5:6 F#5:2 | D#5:8~ | E5:4 C#5:4 | B4:8 | A4:4 B4:2 C#5:2 | D#5:6 E5:2 | F#5:4 E5:4 | E5:8~ |' },
      { i: 'koto', v: 0.7, n: arp('A B A F#m A B C#m E', [0, 1, 2, 3, 4, 3, 2, 1], 1, 4) },
      { i: 'choir', n: pad('A*2 B*2 A F#m C#m E', 8, 4) },
      { i: 'drone', n: 'A2+E3:64 |' },
      { i: 'perc', p: '(b.......|........|....g...|........)x2' },
      { i: 'perc', v: 0.6, p: '(f.......)x8' },
    ],
  },
  // Act 5: the storm coast, heroic brass fanfares over taiko.
  storm: {
    bpm: 120, div: 2, bar: 8, key: 55, rv: 0.3, g: 0.78,
    parts: [
      { i: 'trumpet', n: 'G4:2 D5:2 D5:1 C5:1 D5:2 | F5:4 D5:4 | C5:2 Bb4:2 C5:2 D5:2 | G4:8 | Bb4:2 C5:2 D5:2 F5:2 | G5:4 F5:2 D5:2 | C5:2 D5:2 Bb4:2 C5:2 | D5:8~ |' },
      { i: 'horn', n: 'D4:4 Bb3:4 | D4:8 | A3:4 F4:4 | D4:8 | F4:4 G4:4 | Bb4:4 G4:4 | A3:4 C4:4 | F#4:8 |' },
      { i: 'koto', n: arp('Gm Bb F Gm Bb Eb F D', [0, 1, 2, 3, 0, 1, 2, 3], 1, 4) },
      { i: 'tuba', n: bassline('Gm Bb F Gm Bb Eb F D', [[0, 4], [2, 4]], 2) },
      { i: 'perc', p: '(T.t.T.t.|T.tTT.tt)x4' },
      { i: 'perc', p: 'D.......(........)x6R.......' },
    ],
  },
  // Act 6: the rotten grove, in-scale drones, broken flute phrases, a slow pulse.
  grove: {
    bpm: 58, div: 2, bar: 8, key: 50, rv: 0.7, g: 1.0,
    parts: [
      { i: 'shaku', n: 'r:4 A4:4~ | Bb4:2 A4:2 r:4 | r:8 | G4:6~ Eb4:2 | D4:8~ | r:8 | r:4 Eb5:2 D5:2 | A4:8~ |' },
      { i: 'sho', n: 'D3+A3+Eb4:32 | G3+D4+A4:16 | Bb3+Eb4+A4:16 |' },
      { i: 'drone', n: 'D2+A2:64 |' },
      { i: 'perc', p: '(T..T....|........)x4' },
      { i: 'perc', p: '(.....p..|........|..p.....|.......b)x2' },
    ],
  },
  // Rival duels: sparse shakuhachi against taiko strikes and hyoshigi.
  rival: {
    bpm: 92, div: 2, bar: 8, key: 57, rv: 0.35, g: 1.0,
    parts: [
      { i: 'shaku', n: 'A4:6~ Bb4:2 | A4:8 | r:8 | D5:4 E5:2 F5:2 | E5:6 D5:2 | r:8 | Bb4:2 A4:2 F4:2 E4:2 | A4:8~ |' },
      { i: 'shamisen', n: 'A3:1 r:7 | r:8 | A3:1 A3:1 r:6 | r:8 | E3:1 r:3 F3:1 r:3 | r:8 | A3:1 r:7 | r:8 |' },
      { i: 'drone', n: 'A1+E2:64 |' },
      { i: 'perc', p: 'T.......|c.c.....|T...T...|........|T.t.T.t.|c.......|TT..T...|T.......' },
    ],
  },
  // The Rotten Heart: chanting choir, low brass, taiko, and the theme turned dark.
  heart: {
    bpm: 100, div: 3, bar: 6, key: 50, rv: 0.3, g: 0.8,
    parts: [
      { i: 'choir', v: 1.2, n: 'D4:3 Eb4:3 | D4:2 Bb3:1 A3:3 | G3:3 A3:3 | D3:6 | Bb3:3 A3:3 | G3:2 A3:1 Bb3:3 | A3:3 G3:2 Eb3:1 | D3:6 |' },
      { i: 'trombone', n: '(D2:1 D2:1 A2:1 D2:1 Eb2:2 | D2:1 D2:1 A2:1 Bb1:3 |)x4' },
      { i: 'horn', n: 'r:48 | A4:2 Bb4:1 D5:3 | Eb5:2 D5:1 Bb4:2 A4:1 | G4:2 A4:1 Bb4:2 D5:1 | A4:6 | A4:2 Bb4:1 D5:3 | Eb5:2 G5:1 Eb5:2 D5:1 | Bb4:2 A4:1 G4:2 Eb4:1 | D4:6~ |' },
      { i: 'fue', n: 'r:42 | Eb6:1 D6:1 Bb5:1 A5:1 G5:2 |' },
      { i: 'perc', p: '(T.tT.t|TttT.t)x4' },
      { i: 'perc', p: 'D.....(......)x6R.....' },
    ],
  },
  // The blade awakens: the main theme in full, trumpet and horns, choir, taiko.
  awaken: {
    bpm: 104, div: 3, bar: 6, key: 50, rv: 0.3, g: 0.68,
    parts: [
      { i: 'trumpet', n: THEME_A + ' ' + THEME_B },
      { i: 'horn', tr: -12, n: THEME_A + ' ' + THEME_B },
      { i: 'koto', n: arp(CH_A + ' ' + CH_B, [0, 1, 2, 3, 2, 1], 1, 3) },
      { i: 'choir', n: pad(CH_A + ' ' + CH_B, 6, 3) },
      { i: 'tuba', n: bassline(CH_A + ' ' + CH_B, [[0, 6]], 2) },
      { i: 'perc', p: '(T..tT.|T.tTtt)x4' },
      { i: 'perc', p: 'D.....(......)x2D.....(......)x3R.....' },
    ],
  },
  // Ending and credits: the theme as a farewell, whistle first, then the horns.
  ending: {
    bpm: 50, div: 3, bar: 6, key: 50, rv: 0.55, g: 1.23,
    parts: [
      { i: 'whistle', n: THEME_A + ' ' + THEME_B + ' D6:6 | B5:6 | D6:6 | E6:6 | D6:6 | B5:6 | B5:6 | A5:6 | B5:6 | G5:6 | B5:6 | A5:6 | B5:6 | A5:6 | G5:6 | A5:6 |' },
      { i: 'horn', n: 'r:96 | ' + THEME_A + ' ' + THEME_B },
      { i: 'harp', n: arp(CH_A + ' ' + CH_B + ' ' + CH_A + ' ' + CH_B, [0, 2, 3, 4, 3, 2], 1, 3) },
      { i: 'choir', v: 0.8, n: 'r:96 | ' + pad(CH_A + ' ' + CH_B, 6, 3) },
      { i: 'drone', n: '(D3+A3:48 | G2+D3:24 | D3+A3:12 | A2+E3:12 |)x2' },
      { i: 'perc', p: 'b.....(......)x15(f..f.s)x15T.....' },
    ],
  },
  // Dojo trials: taiko-led, shamisen ostinato, quick fue riff.
  dojo: {
    bpm: 132, div: 2, bar: 8, key: 57, rv: 0.2, g: 0.7,
    parts: [
      { i: 'fue', n: 'E5:2 F#5:1 E5:1 D5:2 B4:2 | D5:1 E5:1 A5:2 F#5:4 | E5:2 D5:1 B4:1 A4:2 B4:2 | A4:6 r:2 | A5:2 F#5:1 E5:1 D5:2 E5:2 | F#5:2 E5:1 D5:1 B4:4 | D5:2 E5:1 F#5:1 E5:2 D5:2 | E5:6 r:2 |' },
      { i: 'shamisen', n: '(A3 E3 A3 B3 D4 B3 A3 E3 | A3 E3 A3 B3 E4 D4 B3 A3 |)x2' },
      { i: 'tuba', n: '(A1:4 E2:4 |)x4' },
      { i: 'perc', p: '(T.tTT.t.|T.tTTttt)x2' },
      { i: 'perc', p: '(..c...c.)x4' },
    ],
  },
  // The three roads (prompt_4), one track each.
  // Path of the Edge: a lone flute over quick shamisen; the road never waits.
  edge: {
    bpm: 126, div: 2, bar: 8, key: 57, rv: 0.35, g: 0.86,
    parts: [
      { i: 'shaku', n: 'A4:3 C5:1 D5:4 | E5:6~ D5:2 | C5:2 D5:2 E5:2 G5:2 | A5:8~ | G5:2 E5:2 D5:4 | C5:3 D5:1 A4:4 | C5:2 D5:2 E5:1 D5:1 C5:2 | A4:8~ | r:32 | E5:2 G5:2 A5:4 | C6:3 A5:1 G5:4 | E5:2 D5:2 C5:2 D5:2 | A4:8~ |' },
      { i: 'shamisen', n: '(A3 A3 E3 A3 C4 A3 D4 C4 | A3 A3 E3 A3 G3 A3 E4 D4 |)x4' },
      { i: 'koto', v: 0.8, n: arp('Am Am F G Am F G Am C G F G Am F G Am', [0, 2, 3, 4, 3, 2, 3, 2], 1, 3) },
      { i: 'tuba', v: 0.7, n: bassline('Am Am F G Am F G Am C G F G Am F G Am', [[0, 6], [2, 2]], 2) },
      { i: 'perc', p: '(T..t..t.|T..tT.t.)x8' },
      { i: 'perc', p: '(......c.|........)x8' },
    ],
  },
  // Path of the Falling Mountain: horns in open fifths, and feet like boulders.
  mountain: {
    bpm: 84, div: 2, bar: 8, key: 48, rv: 0.45, g: 0.9,
    parts: [
      { i: 'horn', n: 'C4:4 G4:4 | F4:3 G4:1 C4:4 | Eb4:4 Bb4:4 | G4:8~ | C5:4 Bb4:2 G4:2 | F4:4 Ab4:4 | G4:3 F4:1 D4:4 | C4:8~ |' },
      { i: 'trombone', n: '(C2:2 r:2 C2:1 C2:1 G2:2 | C2:2 r:2 Bb1:2 G1:2 |)x4' },
      { i: 'choir', n: pad('Cm*2 Eb*2 Cm F G Cm', 8, 3) },
      { i: 'trumpet', v: 0.7, n: 'r:32 | r:4 G4:2 C5:2 | C5:4 F5:4 | D5:4 B4:4 | C5:8 |' },
      { i: 'perc', p: '(T...T...|T..tT.tt)x4' },
      { i: 'perc', p: 'D.......(........|....D...|........)x2R.......' },
    ],
  },
  // Path of Lightning: a fast flute that runs ahead, and brass trying to keep up.
  lightning: {
    bpm: 152, div: 2, bar: 8, key: 52, rv: 0.25, g: 0.76,
    parts: [
      { i: 'fue', n: 'E5:1 G5:1 A5:1 B5:1 D6:2 B5:2 | A5:1 B5:1 G5:2 E5:4 | G5:1 A5:1 B5:1 D6:1 E6:2 D6:2 | B5:8~ | D6:2 B5:1 A5:1 G5:2 A5:2 | B5:1 A5:1 G5:1 E5:1 D5:4 | E5:1 G5:1 A5:2 B5:2 G5:2 | E5:8~ | r:64 |' },
      { i: 'horn', n: 'r:64 | E4:4 B4:4 | A4:3 B4:1 G4:4 | C5:4 D5:4 | B4:8~ | E4:4 B4:4 | D5:3 B4:1 A4:4 | G4:2 A4:2 B4:2 D5:2 | E5:8~ |' },
      { i: 'koto', n: arp('Em Em G D C D Em Em Em G C D Em G D Em', [0, 2, 3, 4, 5, 4, 3, 2], 1, 3) },
      { i: 'shamisen', v: 0.7, n: '(E3 E3 r E3 G3 r A3 B3 |)x16' },
      { i: 'tuba', v: 0.8, n: bassline('Em Em G D C D Em Em Em G C D Em G D Em', [[0, 3], [0, 1], [2, 4]], 2) },
      { i: 'perc', p: '(T.ttT.t.|T.ttTttt)x8' },
      { i: 'perc', p: '(....c..c)x16' },
    ],
  },
  // Level clear: a short horn fanfare.
  victory: {
    bpm: 120, div: 2, bar: 8, key: 50, rv: 0.35, g: 1.3, once: true,
    parts: [
      { i: 'trumpet', n: 'D4:1 A4:1 D5:2 E5:1 D5:1 A4:2 | D5:8~ | r:8 |' },
      { i: 'horn', n: 'A3:1 D4:1 F#4:2 G4:1 F#4:1 D4:2 | F#4:8 | r:8 |' },
      { i: 'tuba', n: 'D2:4 A1:4 | D2:8 | r:8 |' },
      { i: 'choir', n: 'r:8 | D3+A3+F#4:8 | r:8 |' },
      { i: 'perc', p: 'R.......|T.......|........' },
    ],
  },
};

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// Parse a track into per-part step tables (cached by the player).
export function compileTrack(name) {
  const T = TRACKS[name];
  if (!T) return null;
  const parts = T.parts.map((p, idx) => {
    const sc = p.p != null ? parsePerc(p.p) : parseNotes(p.n, p.d || 1, p.tr || 0);
    const at = new Array(sc.len);
    for (const e of sc.events) (at[e.step] || (at[e.step] = [])).push(e);
    return { inst: p.i, v: p.v ?? 1, len: sc.len, bars: sc.bars, at, pri: idx, events: sc.events };
  });
  let steps = 1;
  for (const p of parts) steps = T.once ? Math.max(steps, p.len) : (steps * p.len) / gcd(steps, p.len);
  return { name, ...T, parts, steps };
}

// ---------------------------------------------------------------------------
// Instruments
// ---------------------------------------------------------------------------
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function osc(c, type, f, t) {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  return o;
}
// Linear attack, optional decay to a sustain level, hold, release.
function adsr(g, t, a, peak, d, sus, len, rel) {
  const p = g.gain;
  const tEnd = t + Math.max(len, a + 0.02);
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(peak, t + a);
  let level = peak;
  if (d > 0 && sus !== 1 && t + a + d < tEnd) {
    p.linearRampToValueAtTime(peak * sus, t + a + d);
    level = peak * sus;
  }
  p.setValueAtTime(level, tEnd);
  p.linearRampToValueAtTime(0, tEnd + rel);
  return tEnd + rel + 0.03;
}

// Bamboo flutes: sine + triangle, a bend into pitch (meri-kari), delayed
// vibrato and a breath-noise chiff.
const flute = (o) => (P, f, t, len, v, n) => {
  const c = P.ctx;
  const g = c.createGain();
  const end = adsr(g, t, o.attack, v, 0.18, 0.82, len, 0.12);
  g.connect(P.dest);
  const o1 = osc(c, 'sine', f, t);
  const o2 = osc(c, 'triangle', f, t);
  const g2 = c.createGain();
  g2.gain.value = o.tri;
  const f0 = n.grace ? f * 1.122 : n.vib ? f * o.bend * 0.99 : f * o.bend;
  if (f0 !== f) {
    const tb = t + (n.grace ? 0.06 : 0.11);
    for (const x of [o1, o2]) {
      x.frequency.setValueAtTime(f0, t);
      x.frequency.exponentialRampToValueAtTime(f, tb);
    }
  }
  o1.connect(g);
  o2.connect(g2).connect(g);
  if (len > 0.3 && P.rich) {
    const l = osc(c, 'sine', n.vib ? 5.6 : 5, t);
    const lg = c.createGain();
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(0, t + 0.18);
    lg.gain.linearRampToValueAtTime(f * (n.vib ? o.vib * 2 : o.vib), t + Math.min(len, 0.7));
    l.connect(lg);
    lg.connect(o1.frequency);
    lg.connect(o2.frequency);
    l.start(t);
    l.stop(end);
  }
  if (o.breath && P.noiseBuf) {
    const src = c.createBufferSource();
    src.buffer = P.noiseBuf;
    src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = Math.min(9000, f * 2);
    bp.Q.value = 1.4;
    const gb = c.createGain();
    adsr(gb, t, 0.03, v * o.breath, 0.12, 0.3, len, 0.1);
    src.connect(bp).connect(gb).connect(P.dest);
    src.start(t, Math.random() * 0.5);
    src.stop(end);
  }
  o1.start(t);
  o2.start(t);
  o1.stop(end);
  o2.stop(end);
  return end;
};

// Brass: two detuned saws through a low-pass that opens as the note speaks.
const brass = (o) => (P, f, t, len, v, n) => {
  const c = P.ctx;
  const g = c.createGain();
  const end = adsr(g, t, o.open, v, 0.25, n.vib ? 1 : 0.78, len, 0.16);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 0.8;
  const top = Math.min(9000, f * o.cut);
  lp.frequency.setValueAtTime(Math.min(9000, f * 1.1), t);
  lp.frequency.linearRampToValueAtTime(top * 1.35, t + o.open + 0.05);
  lp.frequency.linearRampToValueAtTime(top, t + o.open + 0.35);
  if (n.vib && len > 0.8) lp.frequency.linearRampToValueAtTime(top * 1.3, t + len);
  const o1 = osc(c, 'sawtooth', f, t);
  const o2 = osc(c, o.type2 || 'sawtooth', f, t);
  o1.detune.value = -o.det;
  o2.detune.value = o.det;
  o1.connect(lp);
  o2.connect(lp);
  lp.connect(g).connect(P.dest);
  o1.start(t);
  o2.start(t);
  o1.stop(end);
  o2.stop(end);
  return end;
};

// Pads: choir ("aah" formant), sho (pure cluster), strings, drone.
const padV = (o) => (P, f, t, len, v) => {
  const c = P.ctx;
  const g = c.createGain();
  const end = adsr(g, t, o.attack, v, 0, 1, len, o.rel);
  const o1 = osc(c, o.sine ? 'sine' : 'sawtooth', f, t);
  const o2 = osc(c, o.sine ? 'triangle' : 'sawtooth', f, t);
  o1.detune.value = -o.det;
  o2.detune.value = o.det;
  if (o.sine) {
    o1.connect(g);
    o2.connect(g);
  } else {
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.min(5000, o.formant ? 2200 : f * o.cut);
    o1.connect(lp);
    o2.connect(lp);
    if (o.formant && P.rich) {
      const pk = c.createBiquadFilter();
      pk.type = 'peaking';
      pk.frequency.value = 760;
      pk.Q.value = 1.2;
      pk.gain.value = 9;
      lp.connect(pk).connect(g);
    } else lp.connect(g);
  }
  g.connect(P.dest);
  o1.start(t);
  o2.start(t);
  o1.stop(end);
  o2.stop(end);
  return end;
};

// Plucked strings: koto, harp, shamisen.
const pluck = (o) => (P, f, t, len, v) => {
  const c = P.ctx;
  const g = c.createGain();
  const tau = o.tau * (f < 220 ? 1.5 : 1);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.004);
  g.gain.setTargetAtTime(0, t + 0.006, tau);
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(10000, f * o.bright), t);
  lp.frequency.setTargetAtTime(Math.min(10000, f * 1.6), t + 0.01, tau * 0.7);
  const o1 = osc(c, o.type, f * 1.006, t);
  o1.frequency.setTargetAtTime(f, t + 0.002, 0.025);
  o1.connect(lp).connect(g).connect(P.dest);
  const end = t + Math.min(tau * 5, Math.max(len, 0.1) + tau * 3) + 0.02;
  o1.start(t);
  o1.stop(end);
  return end;
};

export const INST = {
  shaku: { v: 0.12, fn: flute({ bend: 0.955, breath: 0.45, vib: 0.011, tri: 0.35, attack: 0.08 }) },
  fue: { v: 0.075, fn: flute({ bend: 0.985, breath: 0.22, vib: 0.008, tri: 0.7, attack: 0.025 }) },
  whistle: { v: 0.085, fn: flute({ bend: 1, breath: 0.12, vib: 0.007, tri: 0.12, attack: 0.03 }) },
  horn: { v: 0.06, fn: brass({ cut: 3.2, open: 0.11, det: 6 }) },
  trumpet: { v: 0.045, fn: brass({ cut: 6, open: 0.04, det: 4, type2: 'square' }) },
  trombone: { v: 0.07, fn: brass({ cut: 2.6, open: 0.05, det: 5 }) },
  tuba: { v: 0.09, fn: brass({ cut: 1.9, open: 0.07, det: 3, type2: 'triangle' }) },
  choir: { v: 0.035, fn: padV({ attack: 0.35, rel: 0.6, det: 8, formant: true }) },
  sho: { v: 0.04, fn: padV({ attack: 0.8, rel: 0.9, det: 4, sine: true }) },
  strings: { v: 0.03, fn: padV({ attack: 0.2, rel: 0.4, det: 9, cut: 5 }) },
  drone: { v: 0.03, fn: padV({ attack: 0.7, rel: 0.9, det: 5, cut: 2.5 }) },
  koto: { v: 0.06, fn: pluck({ tau: 0.32, type: 'square', bright: 5 }) },
  harp: { v: 0.07, fn: pluck({ tau: 0.55, type: 'triangle', bright: 4 }) },
  shamisen: { v: 0.05, fn: pluck({ tau: 0.11, type: 'sawtooth', bright: 5 }) },
};

// Percussion voices.
function noiseHit(P, t, { dur, vol, type = 'bandpass', freq = 1000, q = 1, f2 = null, attack = 0.002 }) {
  const c = P.ctx;
  if (!P.noiseBuf) return t;
  const src = c.createBufferSource();
  src.buffer = P.noiseBuf;
  const fl = c.createBiquadFilter();
  fl.type = type;
  fl.Q.value = q;
  fl.frequency.setValueAtTime(freq, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
  src.connect(fl).connect(g).connect(P.dest);
  src.start(t, Math.random() * 0.5);
  src.stop(t + attack + dur + 0.02);
  return t + attack + dur;
}
function toneHit(P, t, { f, f2 = null, dur, vol, type = 'sine', fall = 0.5 }) {
  const c = P.ctx;
  const o = osc(c, type, f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * fall);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(P.dest);
  o.start(t);
  o.stop(t + dur + 0.02);
  return t + dur;
}
export const PERC = {
  T: (P, t, v) => { toneHit(P, t, { f: 125, f2: 46, dur: 0.6, vol: 0.5 * v }); return noiseHit(P, t, { dur: 0.14, vol: 0.28 * v, type: 'lowpass', freq: 320 }); },
  t: (P, t, v) => { toneHit(P, t, { f: 340, f2: 230, dur: 0.12, vol: 0.22 * v }); return noiseHit(P, t, { dur: 0.05, vol: 0.14 * v, freq: 1600, q: 1.5 }); },
  D: (P, t, v) => { toneHit(P, t, { f: mtof(P.key - 24) * 1.02, f2: mtof(P.key - 24), dur: 1.1, vol: 0.32 * v, fall: 0.1 }); return noiseHit(P, t, { dur: 0.16, vol: 0.12 * v, type: 'lowpass', freq: 500 }); },
  d: (P, t, v) => toneHit(P, t, { f: mtof(P.key - 17) * 1.02, f2: mtof(P.key - 17), dur: 0.9, vol: 0.28 * v, fall: 0.1 }),
  R: (P, t, v) => { let e = t; for (let i = 0; i < 7; i++) e = toneHit(P, t + i * 0.045, { f: mtof(P.key - 24), dur: 0.35 + i * 0.05, vol: (0.08 + i * 0.03) * v }); return e; },
  K: (P, t, v) => { toneHit(P, t, { f: 1280, dur: 0.35, vol: 0.035 * v, type: 'square' }); return toneHit(P, t, { f: 1910, dur: 0.25, vol: 0.025 * v, type: 'square' }); },
  c: (P, t, v) => { toneHit(P, t, { f: 1900, dur: 0.03, vol: 0.05 * v }); return noiseHit(P, t, { dur: 0.05, vol: 0.28 * v, freq: 2600, q: 6 }); },
  f: (P, t, v) => { toneHit(P, t, { f: 105, f2: 72, dur: 0.28, vol: 0.2 * v }); return noiseHit(P, t, { dur: 0.08, vol: 0.09 * v, type: 'lowpass', freq: 420 }); },
  s: (P, t, v) => noiseHit(P, t, { dur: 0.05, vol: 0.045 * v, type: 'highpass', freq: 6500 }),
  b: (P, t, v) => { toneHit(P, t, { f: mtof(P.key + 36), dur: 2.6, vol: 0.05 * v }); return toneHit(P, t, { f: mtof(P.key + 36) * 2.76, dur: 1.4, vol: 0.02 * v }); },
  g: (P, t, v) => { toneHit(P, t, { f: mtof(P.key + 43), dur: 0.9, vol: 0.04 * v }); return toneHit(P, t, { f: mtof(P.key + 43) * 4, dur: 0.3, vol: 0.012 * v }); },
  p: (P, t, v) => toneHit(P, t, { f: 900 + Math.random() * 500, f2: 2200, dur: 0.07, vol: 0.05 * v, fall: 0.6 }),
  x: (P, t, v) => noiseHit(P, t, { dur: 0.4, vol: 0.07 * v, type: 'highpass', freq: 4000, attack: 0.6 }),
};

// Generated reverb impulse response: decaying stereo noise.
export function makeImpulse(c, secs, decay) {
  const len = Math.floor(c.sampleRate * secs);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

const VOICE_CAP = { low: 14, medium: 30, high: 46 };

export class MusicPlayer {
  constructor() {
    this.ctx = null;
    this.out = null;
    this.track = null;
    this.name = null;
    this.timer = null;
    this.cache = new Map();
    this.voices = [];
    this.wet = null;
  }
  attach(ctx, out, noiseBuf) {
    this.ctx = ctx;
    this.out = out;
    this.noiseBuf = noiseBuf;
    if (this.pending) {
      const p = this.pending;
      this.pending = null;
      this.play(p);
    }
  }
  // Shared reverb: a convolver on medium/high tiers, a cheap feedback echo on low.
  setupFx() {
    if (this.wet) return;
    const c = this.ctx;
    this.tierName = quality.tier.name;
    // A gentle bus compressor keeps taiko and brass peaks under the SFX.
    this.mix = c.createDynamicsCompressor();
    this.mix.threshold.value = -14;
    this.mix.knee.value = 10;
    this.mix.ratio.value = 3;
    this.mix.attack.value = 0.008;
    this.mix.release.value = 0.25;
    this.mix.connect(this.out);
    this.wet = c.createGain();
    this.wet.gain.value = 1;
    if (this.tierName === 'low') {
      const dl = c.createDelay(1);
      dl.delayTime.value = 0.24;
      const fb = c.createGain();
      fb.gain.value = 0.32;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2400;
      this.wet.connect(dl);
      dl.connect(lp).connect(fb).connect(dl);
      const wg = c.createGain();
      wg.gain.value = 0.5;
      lp.connect(wg).connect(this.mix);
    } else {
      const cv = c.createConvolver();
      cv.buffer = makeImpulse(c, this.tierName === 'high' ? 2.6 : 1.9, 2.6);
      const wg = c.createGain();
      wg.gain.value = 0.55;
      this.wet.connect(cv).connect(wg).connect(this.mix);
    }
  }
  play(name) {
    if (name === this.name) return;
    if (!this.ctx) {
      this.pending = name;
      return;
    }
    this.stop();
    if (!name || !TRACKS[name]) return;
    this.setupFx();
    this.name = name;
    let tr = this.cache.get(name);
    if (!tr) {
      tr = compileTrack(name);
      this.cache.set(name, tr);
    }
    this.track = tr;
    const c = this.ctx;
    this.bus = c.createGain();
    this.bus.gain.setValueAtTime(0.0001, c.currentTime);
    this.bus.gain.exponentialRampToValueAtTime(tr.g ?? 1, c.currentTime + 0.9);
    this.bus.connect(this.mix);
    this.send = c.createGain();
    this.send.gain.value = tr.rv ?? 0.3;
    this.bus.connect(this.send).connect(this.wet);
    this.stepDur = 60 / tr.bpm / tr.div;
    this.t0 = c.currentTime + 0.12;
    this.nextStep = 0;
    this.timer = setInterval(() => this.schedule(), 50);
    this.schedule();
  }
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.bus) {
      const b = this.bus, s = this.send;
      try {
        const now = this.ctx.currentTime;
        b.gain.cancelScheduledValues(now);
        b.gain.setValueAtTime(Math.max(0.0001, b.gain.value), now);
        b.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      } catch { /* ignore */ }
      setTimeout(() => { try { b.disconnect(); s.disconnect(); } catch { /* ignore */ } }, 3200);
    }
    this.bus = null;
    this.send = null;
    this.name = null;
  }
  schedule() {
    const tr = this.track;
    const c = this.ctx;
    if (!tr || !c || c.state !== 'running') return;
    const now = c.currentTime;
    // If the tab stalled, skip ahead instead of firing a burst of late notes.
    if (this.t0 + this.nextStep * this.stepDur < now - 0.3) this.nextStep = Math.ceil((now - this.t0) / this.stepDur);
    this.voices = this.voices.filter((e) => e > now);
    const cap = VOICE_CAP[this.tierName] || 30;
    const P = { ctx: c, dest: this.bus, noiseBuf: this.noiseBuf, key: tr.key, rich: this.tierName !== 'low' };
    const ahead = now + 0.25;
    while (this.t0 + this.nextStep * this.stepDur < ahead) {
      const s = this.nextStep;
      if (tr.once && s >= tr.steps) {
        this.stop();
        return;
      }
      const t = this.t0 + s * this.stepDur;
      for (const part of tr.parts) {
        const evs = part.at[s % part.len];
        if (!evs) continue;
        const busy = this.voices.length >= cap;
        if (part.inst === 'perc') {
          if (busy && part.pri > 1) continue;
          for (const e of evs) {
            const fn = PERC[e.hit];
            if (fn) this.voices.push(fn(P, t, part.v));
          }
          continue;
        }
        if (busy && part.pri > 1) continue;
        const ins = INST[part.inst];
        if (!ins) continue;
        for (const e of evs) {
          const len = e.len * this.stepDur;
          const vel = part.v * ins.v * (0.9 + Math.random() * 0.16) * (e.notes.length > 1 ? 1 / Math.sqrt(e.notes.length) : 1);
          const tj = t + (Math.random() - 0.5) * 0.008;
          for (const nn of e.notes) this.voices.push(ins.fn(P, mtof(nn), tj, len, vel, e));
        }
      }
      this.nextStep++;
    }
  }
}
