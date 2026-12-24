// Procedural chiptune music (P1): every track is generated from a seed, a
// Japanese scale and a tempo, then played by a look-ahead WebAudio scheduler.
// Zero downloads; a track is a few numbers.
const SCALES = {
  yo: [0, 2, 5, 7, 9], // bright pentatonic (village, orchard)
  in: [0, 1, 5, 7, 8], // miyako-bushi (dark: keep, bosses)
  ryukyu: [0, 4, 5, 7, 11],
  minor: [0, 3, 5, 7, 10], // caverns
  hira: [0, 2, 3, 7, 8], // hirajoshi (molten)
};

// root: MIDI note; bpm; scale; lead/bass waves; density 0..1; drums pattern
export const TRACKS = {
  title: { seed: 11, root: 62, bpm: 84, scale: 'yo', lead: 'triangle', bass: 'triangle', density: 0.55, drums: 'soft', bars: 8 },
  village: { seed: 23, root: 65, bpm: 96, scale: 'yo', lead: 'square', bass: 'triangle', density: 0.6, drums: 'soft', bars: 8 },
  map: { seed: 37, root: 64, bpm: 108, scale: 'yo', lead: 'square', bass: 'triangle', density: 0.65, drums: 'walk', bars: 8 },
  orchard: { seed: 41, root: 62, bpm: 132, scale: 'yo', lead: 'square', bass: 'sawtooth', density: 0.75, drums: 'drive', bars: 8 },
  keep: { seed: 53, root: 57, bpm: 124, scale: 'in', lead: 'square', bass: 'sawtooth', density: 0.7, drums: 'drive', bars: 8 },
  boss: { seed: 67, root: 55, bpm: 150, scale: 'in', lead: 'sawtooth', bass: 'square', density: 0.85, drums: 'battle', bars: 4 },
  caverns: { seed: 71, root: 57, bpm: 116, scale: 'minor', lead: 'triangle', bass: 'square', density: 0.55, drums: 'echo', bars: 8 },
  molten: { seed: 83, root: 55, bpm: 138, scale: 'hira', lead: 'sawtooth', bass: 'square', density: 0.8, drums: 'battle', bars: 8 },
  dojo: { seed: 97, root: 60, bpm: 140, scale: 'ryukyu', lead: 'square', bass: 'triangle', density: 0.8, drums: 'drive', bars: 4 },
  victory: { seed: 5, root: 67, bpm: 120, scale: 'yo', lead: 'square', bass: 'triangle', density: 0.9, drums: 'soft', bars: 2, once: true },
};

const DRUMS = {
  soft: { k: [0, 8], s: [], h: [4, 12] },
  walk: { k: [0, 8], s: [4, 12], h: [2, 6, 10, 14] },
  drive: { k: [0, 6, 8], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14] },
  battle: { k: [0, 3, 6, 8, 11], s: [4, 12], h: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  echo: { k: [0], s: [8], h: [6, 14] },
};

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Build a looping arrangement: a 2-bar motif repeated with variations over a
// i-VI-VII-i style degree progression mapped onto the scale.
export function compose(name) {
  const T = TRACKS[name];
  const r = rng(T.seed);
  const sc = SCALES[T.scale];
  const deg = (d) => {
    const o = Math.floor(d / sc.length);
    return sc[((d % sc.length) + sc.length) % sc.length] + o * 12;
  };
  const prog = [0, 3, 4, 0, 2, 3, 4, 4].slice(0, T.bars);
  // motif: 16 steps (one bar), degrees or null (rest)
  const motif = [];
  let d = 4 + Math.floor(r() * 3);
  for (let i = 0; i < 16; i++) {
    if (r() < T.density * (i % 4 === 0 ? 1.2 : i % 2 === 0 ? 0.85 : 0.45)) {
      d += Math.round((r() - 0.5) * 4);
      d = Math.max(1, Math.min(9, d));
      motif.push(d);
    } else motif.push(null);
  }
  const lead = [], bass = [], drums = [];
  for (let b = 0; b < T.bars; b++) {
    const shift = prog[b];
    const vary = b % 4 === 3;
    for (let i = 0; i < 16; i++) {
      const step = b * 16 + i;
      let m = motif[i];
      if (vary && m != null && r() < 0.5) m += r() < 0.5 ? 1 : -1;
      if (m != null) lead.push({ step, note: T.root + 12 + deg(m + shift), len: i % 4 === 0 ? 3 : 1 });
      if (i % 4 === 0 || (T.density > 0.7 && i % 4 === 2 && r() < 0.5)) bass.push({ step, note: T.root - 12 + deg(shift + (i === 8 ? 2 : 0)), len: 2 });
    }
    const dp = DRUMS[T.drums];
    for (const i of dp.k) drums.push({ step: b * 16 + i, kind: 'k' });
    for (const i of dp.s) drums.push({ step: b * 16 + i, kind: 's' });
    for (const i of dp.h) drums.push({ step: b * 16 + i, kind: 'h' });
  }
  return { ...T, leadWave: T.lead, bassWave: T.bass, steps: T.bars * 16, lead, bass, drums };
}

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class MusicPlayer {
  constructor() {
    this.ctx = null;
    this.out = null;
    this.track = null;
    this.name = null;
    this.timer = null;
    this.cache = new Map();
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
  play(name) {
    if (name === this.name) return;
    if (!this.ctx) {
      this.pending = name;
      return;
    }
    this.stop();
    if (!name || !TRACKS[name]) return;
    this.name = name;
    let tr = this.cache.get(name);
    if (!tr) {
      tr = compose(name);
      this.cache.set(name, tr);
    }
    this.track = tr;
    this.bus = this.ctx.createGain();
    this.bus.gain.value = 0.0001;
    this.bus.gain.exponentialRampToValueAtTime(1, this.ctx.currentTime + 0.8);
    this.bus.connect(this.out);
    this.stepDur = 60 / tr.bpm / 4;
    this.t0 = this.ctx.currentTime + 0.1;
    this.nextStep = 0;
    this.timer = setInterval(() => this.schedule(), 50);
    this.schedule();
  }
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.bus) {
      const b = this.bus;
      try {
        b.gain.cancelScheduledValues(this.ctx.currentTime);
        b.gain.setValueAtTime(b.gain.value || 0.0001, this.ctx.currentTime);
        b.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.4);
      } catch { /* ignore */ }
      setTimeout(() => b.disconnect(), 600);
    }
    this.bus = null;
    this.name = null;
  }
  schedule() {
    const tr = this.track;
    if (!tr || !this.ctx || this.ctx.state !== 'running') return;
    const ahead = this.ctx.currentTime + 0.25;
    while (this.t0 + this.nextStep * this.stepDur < ahead) {
      const s = this.nextStep;
      const loop = s % tr.steps;
      if (tr.once && s >= tr.steps) {
        this.stop();
        return;
      }
      const t = this.t0 + s * this.stepDur;
      for (const n of tr.lead) if (n.step === loop) this.note(n, t, tr.leadWave, 0.05);
      for (const n of tr.bass) if (n.step === loop) this.note(n, t, tr.bassWave, 0.07);
      for (const d of tr.drums) if (d.step === loop) this.drum(d.kind, t);
      this.nextStep++;
    }
  }
  note(n, t, wave, vol) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(mtof(n.note), t);
    const dur = n.len * this.stepDur * 0.95;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  drum(kind, t) {
    const c = this.ctx;
    if (kind === 'k') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      o.connect(g).connect(this.bus);
      o.start(t);
      o.stop(t + 0.16);
      return;
    }
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = kind === 'h' ? 'highpass' : 'bandpass';
    f.frequency.value = kind === 'h' ? 7000 : 1800;
    const g = c.createGain();
    const dur = kind === 'h' ? 0.03 : 0.1;
    g.gain.setValueAtTime(kind === 'h' ? 0.025 : 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.bus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }
}
