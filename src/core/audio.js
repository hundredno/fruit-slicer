// Tiny WebAudio synth: every sound is generated, so there are zero audio downloads.
import { settings, onSettingsChange } from './settings.js';
import { MusicPlayer } from './music.js';

const player = new MusicPlayer();

let ctx = null;
let master, sfxGain, musicGain, noiseBuf;
const lastPlay = new Map();

function applyVolumes() {
  if (!ctx) return;
  master.gain.value = settings.master;
  sfxGain.gain.value = settings.sfx;
  musicGain.gain.value = settings.music;
}
onSettingsChange(applyVolumes);

function tone({ type = 'square', f = 440, f2 = null, dur = 0.1, vol = 0.2, attack = 0.004, delay = 0 }) {
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(sfxGain);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.1, vol = 0.2, freq = 1000, freq2 = null, q = 1, type = 'bandpass', delay = 0 }) {
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const flt = ctx.createBiquadFilter();
  flt.type = type;
  flt.Q.value = q;
  flt.frequency.setValueAtTime(freq, t0);
  if (freq2) flt.frequency.exponentialRampToValueAtTime(Math.max(30, freq2), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(flt).connect(g).connect(sfxGain);
  src.start(t0, Math.random() * 0.5);
  src.stop(t0 + dur + 0.02);
}

const arp = (notes, step = 0.06, type = 'square', vol = 0.12, dur = 0.09) =>
  notes.forEach((f, i) => tone({ type, f, dur, vol, delay: i * step }));

const SFX = {
  slash: () => noise({ dur: 0.09, vol: 0.22, freq: 2200, freq2: 700, q: 0.9 }),
  slash3: () => { noise({ dur: 0.14, vol: 0.3, freq: 1600, freq2: 400, q: 0.7 }); tone({ type: 'triangle', f: 500, f2: 200, dur: 0.1, vol: 0.08 }); },
  swipe: () => noise({ dur: 0.08, vol: 0.2, freq: 3000, freq2: 1200, q: 1.2 }),
  hit: () => { tone({ f: 240, f2: 120, dur: 0.06, vol: 0.12 }); noise({ dur: 0.05, vol: 0.15, freq: 900, q: 1 }); },
  crit: () => { tone({ f: 880, f2: 1760, dur: 0.08, vol: 0.1 }); noise({ dur: 0.07, vol: 0.18, freq: 1500, q: 1 }); },
  kill: () => { noise({ dur: 0.2, vol: 0.32, freq: 900, freq2: 180, q: 0.6, type: 'lowpass' }); tone({ type: 'sine', f: 320, f2: 70, dur: 0.14, vol: 0.18 }); },
  // Acts 4-6
  shatter: () => { noise({ dur: 0.22, vol: 0.26, freq: 5200, freq2: 1800, q: 0.8 }); arp([2093, 2637, 1760], 0.03, 'triangle', 0.06, 0.08); },
  rock: () => { noise({ dur: 0.35, vol: 0.4, freq: 500, freq2: 70, q: 0.5, type: 'lowpass' }); tone({ type: 'sine', f: 90, f2: 40, dur: 0.3, vol: 0.22 }); },
  rockClang: () => { tone({ f: 330, dur: 0.07, vol: 0.08 }); noise({ dur: 0.06, vol: 0.14, freq: 1200, q: 2 }); },
  wind: () => noise({ dur: 0.6, vol: 0.12, freq: 500, freq2: 1400, q: 0.5 }),
  bubble: () => tone({ type: 'sine', f: 380, f2: 900, dur: 0.12, vol: 0.12 }),
  bubblePop: () => { tone({ type: 'sine', f: 1200, f2: 300, dur: 0.06, vol: 0.12 }); noise({ dur: 0.04, vol: 0.1, freq: 3000, q: 1 }); },
  zap: () => { noise({ dur: 0.12, vol: 0.12, freq: 4000, q: 3 }); tone({ type: 'sawtooth', f: 120, f2: 80, dur: 0.1, vol: 0.05 }); },
  airjump: () => { noise({ dur: 0.14, vol: 0.14, freq: 800, freq2: 2600, q: 0.8 }); tone({ type: 'triangle', f: 520, f2: 880, dur: 0.1, vol: 0.05 }); },
  rope: () => tone({ type: 'triangle', f: 180, f2: 140, dur: 0.12, vol: 0.08 }),
  timestop: () => { tone({ type: 'sine', f: 220, f2: 55, dur: 0.8, vol: 0.25 }); noise({ dur: 0.5, vol: 0.12, freq: 300, freq2: 3000, q: 0.6 }); },
  awaken: () => { arp([587, 740, 880, 1175, 1480, 1760], 0.07, 'triangle', 0.1, 0.4); tone({ type: 'sine', f: 147, dur: 1.4, vol: 0.18, attack: 0.05 }); },
  gong: () => { tone({ type: 'sine', f: 110, dur: 1.6, vol: 0.22, attack: 0.01 }); tone({ type: 'sine', f: 167, dur: 1.2, vol: 0.1, attack: 0.01 }); noise({ dur: 0.3, vol: 0.1, freq: 600, q: 0.7 }); },
  clang: () => { tone({ f: 920, dur: 0.09, vol: 0.09 }); tone({ f: 1390, dur: 0.12, vol: 0.07 }); },
  parry: () => { tone({ type: 'triangle', f: 1200, f2: 1900, dur: 0.13, vol: 0.18 }); tone({ f: 2400, dur: 0.05, vol: 0.06 }); },
  perfect: () => { SFX.parry(); arp([1568, 2093, 2637], 0.05, 'square', 0.08, 0.08); },
  whiff: () => noise({ dur: 0.06, vol: 0.08, freq: 600, q: 2 }),
  jump: () => tone({ f: 260, f2: 520, dur: 0.08, vol: 0.07 }),
  walljump: () => { tone({ f: 330, f2: 660, dur: 0.08, vol: 0.07 }); noise({ dur: 0.05, vol: 0.08, freq: 1200 }); },
  land: () => noise({ dur: 0.05, vol: 0.1, freq: 400, type: 'lowpass' }),
  slide: () => noise({ dur: 0.2, vol: 0.08, freq: 2500, freq2: 800, q: 0.6 }),
  mantle: () => tone({ type: 'triangle', f: 200, f2: 300, dur: 0.07, vol: 0.06 }),
  hurt: () => { tone({ type: 'sawtooth', f: 320, f2: 90, dur: 0.22, vol: 0.18 }); noise({ dur: 0.1, vol: 0.12, freq: 600 }); },
  pit: () => tone({ type: 'sine', f: 700, f2: 90, dur: 0.35, vol: 0.15 }),
  coin: () => { tone({ f: 988, dur: 0.05, vol: 0.07 }); tone({ f: 1319, dur: 0.09, vol: 0.07, delay: 0.05 }); },
  item: ({ rarity = 0 } = {}) => arp([523, 659, 784, 1047, 1319, 1568].slice(0, 3 + rarity), 0.06, 'square', 0.09, 0.1),
  legendary: () => { arp([523, 659, 784, 1047, 1319, 1568, 2093], 0.07, 'square', 0.1, 0.14); tone({ type: 'triangle', f: 262, dur: 0.8, vol: 0.12 }); },
  spike: () => tone({ f: 760, f2: 300, dur: 0.06, vol: 0.07 }),
  seed: () => tone({ type: 'triangle', f: 600, f2: 340, dur: 0.05, vol: 0.06 }),
  shieldBreak: () => { noise({ dur: 0.25, vol: 0.25, freq: 700, freq2: 200, q: 0.5 }); SFX.clang(); },
  stagger: () => tone({ type: 'triangle', f: 500, f2: 250, dur: 0.15, vol: 0.1 }),
  charge: () => noise({ dur: 0.4, vol: 0.12, freq: 200, freq2: 500, q: 0.8, type: 'lowpass' }),
  slam: () => { noise({ dur: 0.35, vol: 0.35, freq: 300, freq2: 60, type: 'lowpass' }); tone({ type: 'sine', f: 120, f2: 40, dur: 0.3, vol: 0.25 }); },
  spring: () => tone({ type: 'sine', f: 200, f2: 900, dur: 0.16, vol: 0.12 }),
  crumble: () => noise({ dur: 0.25, vol: 0.12, freq: 500, freq2: 150, type: 'lowpass' }),
  checkpoint: () => arp([523, 659, 784, 1047], 0.08, 'triangle', 0.14, 0.18),
  combo: ({ n = 5 } = {}) => tone({ f: 440 + Math.min(20, n) * 40, dur: 0.06, vol: 0.06 }),
  multicut: ({ n = 3 } = {}) => arp([784, 988, 1175, 1568, 1976].slice(0, Math.min(5, n)), 0.04, 'square', 0.1, 0.08),
  special: () => { noise({ dur: 0.3, vol: 0.15, freq: 400, freq2: 3000, q: 1 }); tone({ type: 'triangle', f: 300, f2: 900, dur: 0.25, vol: 0.1 }); },
  fire: () => noise({ dur: 0.5, vol: 0.22, freq: 1200, freq2: 300, q: 0.5, type: 'lowpass' }),
  mirror: () => arp([1047, 1319, 1568, 2093], 0.03, 'triangle', 0.08, 0.2),
  dash: () => noise({ dur: 0.15, vol: 0.2, freq: 1500, freq2: 5000, q: 0.7, type: 'highpass' }),
  thunder: () => { noise({ dur: 0.8, vol: 0.4, freq: 2000, freq2: 80, q: 0.3, type: 'lowpass' }); tone({ type: 'sawtooth', f: 90, f2: 40, dur: 0.6, vol: 0.15 }); },
  quake: () => { noise({ dur: 0.6, vol: 0.4, freq: 200, freq2: 40, type: 'lowpass' }); tone({ type: 'sine', f: 70, f2: 30, dur: 0.5, vol: 0.3 }); },
  petals: () => arp([1319, 1175, 1568, 1319, 1760], 0.07, 'triangle', 0.06, 0.15),
  roar: () => { tone({ type: 'sawtooth', f: 110, f2: 55, dur: 0.55, vol: 0.3 }); noise({ dur: 0.5, vol: 0.3, freq: 500, freq2: 150, q: 0.5 }); },
  smoke: () => { noise({ dur: 0.45, vol: 0.28, freq: 1400, freq2: 200, q: 0.4 }); tone({ type: 'sine', f: 140, f2: 50, dur: 0.18, vol: 0.2 }); },
  shadow: () => noise({ dur: 0.18, vol: 0.15, freq: 900, freq2: 300, q: 3 }),
  cooldown: () => tone({ f: 660, dur: 0.04, vol: 0.04 }),
  denied: () => tone({ f: 150, dur: 0.08, vol: 0.08 }),
  bossIntro: () => { tone({ type: 'sawtooth', f: 55, dur: 1.2, vol: 0.2 }); noise({ dur: 0.3, vol: 0.3, freq: 200, type: 'lowpass' }); noise({ dur: 0.3, vol: 0.3, freq: 200, type: 'lowpass', delay: 0.45 }); },
  fanfare: () => arp([523, 659, 784, 1047, 784, 1047, 1319], 0.1, 'square', 0.1, 0.16),
  death: () => arp([523, 466, 392, 330, 262], 0.14, 'triangle', 0.14, 0.24),
  // prompt_3: sheathing, the quick draw and the cutting combos
  sheathClick: () => { tone({ f: 1900, dur: 0.025, vol: 0.07 }); tone({ f: 1300, dur: 0.04, vol: 0.06, delay: 0.03 }); },
  unsheath: () => noise({ dur: 0.12, vol: 0.1, freq: 4200, freq2: 2400, q: 2.5 }),
  quickDraw: () => { noise({ dur: 0.07, vol: 0.28, freq: 5200, freq2: 1500, q: 1.4 }); tone({ f: 2600, f2: 1800, dur: 0.06, vol: 0.06 }); },
  stab: () => { noise({ dur: 0.08, vol: 0.24, freq: 1800, freq2: 3400, q: 1.6 }); tone({ type: 'triangle', f: 700, f2: 300, dur: 0.07, vol: 0.06 }); },
  sweep: () => noise({ dur: 0.16, vol: 0.22, freq: 900, freq2: 2400, q: 0.8 }),
  flip: () => noise({ dur: 0.22, vol: 0.12, freq: 600, freq2: 2600, q: 0.7 }),
  dive: () => noise({ dur: 0.16, vol: 0.18, freq: 3000, freq2: 700, q: 1 }),
  groundSlam: () => { noise({ dur: 0.4, vol: 0.4, freq: 420, freq2: 60, type: 'lowpass' }); tone({ type: 'sine', f: 140, f2: 36, dur: 0.35, vol: 0.3 }); tone({ f: 1100, dur: 0.05, vol: 0.05 }); },
  dizzy: () => arp([1568, 1319, 1568, 1319], 0.05, 'triangle', 0.05, 0.06),
  bigCombo: ({ n = 5 } = {}) => arp([523, 659, 784, 1047].map((f) => f * (1 + Math.min(4, Math.floor(n / 5) - 1) * 0.12)), 0.05, 'square', 0.09, 0.12),
  finisher: () => { tone({ type: 'sine', f: 82, dur: 1.4, vol: 0.2, attack: 0.02 }); noise({ dur: 0.9, vol: 0.08, freq: 300, freq2: 2400, q: 0.5 }); },
  finisherCut: () => { noise({ dur: 0.3, vol: 0.38, freq: 5200, freq2: 600, q: 0.8 }); tone({ f: 1760, f2: 440, dur: 0.18, vol: 0.08 }); SFX.gong(); },
  ui: () => tone({ f: 660, dur: 0.03, vol: 0.05 }),
  uiOk: () => { tone({ f: 660, dur: 0.04, vol: 0.06 }); tone({ f: 990, dur: 0.06, vol: 0.06, delay: 0.04 }); },
  forge: () => { noise({ dur: 0.08, vol: 0.25, freq: 3000, q: 4 }); tone({ f: 1800, f2: 1700, dur: 0.25, vol: 0.06 }); },
  select: () => tone({ type: 'triangle', f: 880, dur: 0.04, vol: 0.06 }),
  tick: () => tone({ type: 'square', f: 1200, dur: 0.015, vol: 0.025 }),
  pop: () => tone({ type: 'sine', f: 500, f2: 900, dur: 0.06, vol: 0.08 }),
  heal: () => arp([659, 880, 1175], 0.05, 'triangle', 0.08, 0.12),
  flame: () => noise({ dur: 0.25, vol: 0.12, freq: 900, freq2: 300, q: 0.5, type: 'lowpass' }),
  freeze: () => { tone({ type: 'triangle', f: 1800, f2: 2600, dur: 0.12, vol: 0.06 }); noise({ dur: 0.15, vol: 0.1, freq: 5000, q: 2 }); },
  chest: () => arp([392, 523, 659, 784], 0.06, 'square', 0.09, 0.12),
  unlock: () => arp([523, 784, 1047, 1568], 0.09, 'triangle', 0.12, 0.25),
  step: () => noise({ dur: 0.03, vol: 0.04, freq: 700, type: 'lowpass' }),
};

export const audio = {
  get ready() { return !!ctx && ctx.state === 'running'; },
  unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    try {
      ctx = new AC();
    } catch {
      return;
    }
    master = ctx.createGain();
    sfxGain = ctx.createGain();
    musicGain = ctx.createGain();
    sfxGain.connect(master);
    musicGain.connect(master);
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applyVolumes();
    player.attach(ctx, musicGain, noiseBuf);
  },
  // Background music: a TRACKS name from core/music.js, or null to stop.
  music(name) {
    player.play(name);
  },
  get track() { return player.name || player.pending || null; },
  suspend() { if (ctx && ctx.state === 'running') ctx.suspend(); },
  resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
  hush: false, // a preview is playing: no sound
  play(name, opt) {
    if (this.hush || !ctx || ctx.state !== 'running' || settings.master <= 0 || settings.sfx <= 0) return;
    const fn = SFX[name];
    if (!fn) return;
    const now = ctx.currentTime;
    const prev = lastPlay.get(name) || 0;
    if (now - prev < 0.035) return; // anti-spam
    lastPlay.set(name, now);
    try { fn(opt); } catch { /* ignore */ }
  },
};
