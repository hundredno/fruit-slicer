// Dojo Trials (M4): endless seeded waves in a walled arena. A daily seed gives
// everyone the same waves each day; milestones pay out once.
import { partDef } from '../../../data/mace.js';
import { LevelBuilder } from '../../sim/level.js';
import { Rng, hashStr } from '../../../core/rng.js';
import { addItem, ownsItem } from '../../../core/save.js';
import { rollItem } from '../../sim/loot.js';
import { currentAct } from '../../progress.js';
import { audio } from '../../../core/audio.js';
import { ITEMS } from '../../../data/items.js';

export const MILESTONES = [
  { wave: 5, gold: 100 },
  { wave: 10, gold: 200, minRarity: 'rare' },
  { wave: 15, gold: 300 },
  { wave: 20, gold: 400, minRarity: 'epic' },
  { wave: 25, gold: 600, minRarity: 'legendary' },
  { wave: 35, gold: 900, minRarity: 'legendary' },
  { wave: 50, gold: 1500, item: 'phantom_hakama' }, // secret mythical armour
];

export function dailySeed(d = new Date()) {
  return hashStr('dojo:' + d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCDate());
}
export const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);

export function arenaLevel() {
  const b = new LevelBuilder(36, 16);
  b.ground(0, 36, 13, 2);
  b.stone(0, 0, 1, 13);
  b.stone(35, 0, 1, 13);
  b.platform(5, 9, 5);
  b.platform(26, 9, 5);
  b.platform(15, 6, 6);
  b.spawn('player', 17, 12);
  b.meta = { name: 'Dojo Trials', id: 'dojo', biome: 'orchard', music: 'dojo', secrets: 0 };
  return b.build();
}

// Wave composition: more and tougher fruit as waves climb; a Captain every 5th.
export function waveSpec(rng, n) {
  const pool = [['apple', 3], ['cherry', 2], ['grape', n >= 3 ? 2 : 0], ['banana', n >= 4 ? 2 : 0], ['coconut', n >= 6 ? 2 : 0], ['watermelon', n >= 8 ? 1.5 : 0], ['pineapple', n >= 10 ? 1.5 : 0]].filter((e) => e[1] > 0);
  if (n % 5 === 0) {
    const caps = ['captain_ringo', 'captain_sakuranbo', 'captain_budou', 'captain_bananza', 'captain_kokonattsu', 'captain_suika', 'captain_kinringo', 'captain_futago', 'captain_kyoho'];
    return [{ type: caps[Math.min(caps.length - 1, n / 5 - 1 + Math.floor(rng.next() * 2))], hpMult: 0.6 + n * 0.02 }];
  }
  const count = Math.min(10, 2 + Math.floor(n * 0.7));
  const out = [];
  for (let i = 0; i < count; i++) out.push({ type: rng.weighted(pool), hpMult: 1 + n * 0.04, mods: n >= 12 && rng.chance(0.15 + n * 0.005) ? [rng.pick(['swift', 'armoured', 'spiked'])] : undefined, glowing: rng.chance(0.06) });
  return out;
}

export const trials = {
  id: 'trials', title: 'Dojo Trials', gear: true, loot: 'gold',
  desc: 'Waves in a walled arena, a Captain every 5th. A new daily seed every day, the same for everyone.',
  level: arenaLevel,
  seed: ({ daily = true }) => (daily ? dailySeed() : (Date.now() & 0x7fffffff) >>> 0),
  start(s, { daily = true }) {
    return { daily, wave: 0, waveT: 90 };
  },
  update(s, w) {
    const q = s.st;
    if (w.fruits.some((f) => !f.dead) || --q.waveT > 0) return;
    q.waveT = 120;
    if (q.wave > 0) w.heal(Math.round(w.player.maxHp * 0.15));
    w.boss = null;
    w.arena = null;
    w.state = 'play'; // beating a Captain ends a level; here the next wave comes
    q.wave++;
    waveSpec(s.rng, q.wave).forEach((o, i) => {
      const side = i % 2 ? 1 : -1;
      const f = w.addFruit(o.type, (18 + side * (6 + (i % 4) * 3)) * 16 + 8, 40 + (i % 3) * 10, { hpMult: o.hpMult, mods: o.mods, glowing: o.glowing });
      f.aggro = true;
      if (f.boss) {
        w.boss = f;
        w.arena = { triggered: true, gateX: 0, gateTop: 0, gateBottom: 0, x1: 36 };
      }
    });
    s.say('WAVE ' + q.wave);
    audio.play(q.wave % 5 === 0 ? 'bossIntro' : 'checkpoint');
  },
  label: (s) => 'WAVE ' + s.st.wave,
  finish(s, w, save) {
    const q = s.st;
    const waves = Math.max(0, q.wave - (w.fruits.some((f) => !f.dead) ? 1 : 0));
    const d = save.dojo;
    d.milestones = d.milestones || [];
    d.daily = d.daily || {};
    const newBest = waves > (d.best || 0);
    d.best = Math.max(d.best || 0, waves);
    if (q.daily) d.daily[dayKey()] = Math.max(d.daily[dayKey()] || 0, waves);
    const paid = [];
    const rng = new Rng(hashStr('dojo-ms:' + save.seed));
    for (const m of MILESTONES) {
      if (waves < m.wave || d.milestones.includes(m.wave)) continue;
      d.milestones.push(m.wave);
      save.gold += m.gold;
      let label = m.gold + ' gold';
      if (m.minRarity) {
        const id = rollItem(rng, { minRarity: m.minRarity, act: currentAct(save) });
        if (id) { addItem(save, id); label += ' + ' + partDef(id).name; }
      }
      if (m.item && ITEMS[m.item] && !ownsItem(save, m.item)) {
        addItem(save, m.item);
        label += ' + ' + partDef(m.item).name;
      }
      paid.push('Wave ' + m.wave + ': ' + label);
    }
    return {
      heading: 'Trial over', paid,
      rows: [['Waves survived', waves + (newBest ? '  NEW BEST!' : '')], ['Best ever', d.best], ["Today's best", d.daily[dayKey()] || 0], ['Fruit sliced', w.run.kills]],
      note: 'Milestones pay out at waves 5, 10, 15, 20 and 25.',
      again: [['Again (daily seed)', { daily: true }], ['Random seed', { daily: false }]],
    };
  },
};
