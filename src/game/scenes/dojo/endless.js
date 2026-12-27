// Endless Field: a long, completely flat field. Fruit come from both sides,
// more each wave, a big wave every 5th. Your own gear and powers.
import { LevelBuilder } from '../../sim/level.js';
import { currentAct } from '../../progress.js';
import { audio } from '../../../core/audio.js';
import { bankScore, giveGear } from './common.js';

export const FIELD_W = 170;
export const GOALS = [5, 10, 20];
export const FIELD_PAY = [
  { wave: 5, gold: 120 },
  { wave: 10, gold: 240, minRarity: 'rare' },
  { wave: 15, gold: 360, minRarity: 'rare' },
  { wave: 20, gold: 500, minRarity: 'epic' },
  { wave: 30, gold: 900, minRarity: 'legendary' },
];

export function fieldLevel(save) {
  const b = new LevelBuilder(FIELD_W, 16);
  b.ground(0, FIELD_W, 12);
  b.stone(0, 0, 1, 12);
  b.stone(FIELD_W - 1, 0, 1, 12);
  b.spawn('player', FIELD_W >> 1, 11);
  b.meta = { name: 'Endless Field', id: 'dojo', biome: 'orchard', music: 'dojo', secrets: 0, act: currentAct(save) };
  return b.build();
}

// Fruit of the acts you have reached, tougher kinds later in the run.
const KINDS = [
  ['apple', 1, 1], ['cherry', 1, 1], ['grape', 1, 2], ['banana', 1, 3], ['coconut', 1, 5], ['watermelon', 1, 7],
  ['kiwi', 2, 2], ['blueberry', 2, 3], ['lemon', 2, 4], ['pineapple', 2, 5], ['durian', 2, 7],
  ['chili', 3, 3], ['dragonfruit', 3, 5], ['pomegranate', 3, 6],
  ['plum', 4, 3], ['starfruit', 4, 4], ['snowpear', 4, 8],
  ['mango', 5, 4], ['passionfruit', 5, 5], ['jackfruit', 5, 9],
  ['fig', 6, 4], ['blight_grape', 6, 5], ['blight_melon', 6, 9],
];
export function fieldWave(rng, n, act) {
  const pool = KINDS.filter((k) => k[1] <= act && k[2] <= n).map((k) => [k[0], k[1] === act ? 3 : k[1] === act - 1 ? 1.5 : 0.5]);
  const big = n % 5 === 0;
  const count = Math.min(big ? 20 : 13, Math.round((3 + n * 0.7) * (big ? 1.7 : 1)));
  return Array.from({ length: count }, () => ({
    type: rng.weighted(pool), hpMult: 0.8 + n * 0.045,
    mods: n >= 8 && rng.chance(0.08 + n * 0.006) ? [rng.pick(['swift', 'armoured', 'spiked', 'golden'])] : undefined,
    glowing: rng.chance(0.05),
  }));
}

export const endless = {
  id: 'endless', title: 'Endless Field', gear: true, loot: 'gold', goals: GOALS, unit: 'waves',
  desc: 'A long flat field, fruit from both sides, a big wave every 5th. How many waves can you hold?',
  level: fieldLevel,
  start: () => ({ wave: 0, waveT: 90, queue: [], t: 0 }),
  update(s, w) {
    const q = s.st, p = w.player;
    q.t++;
    const alive = w.fruits.filter((f) => !f.dead);
    const edge = Math.max(150, s.vw / 2 + 24);
    const at = (side) => {
      let x = p.x + side * (edge + s.rng.range(0, 40));
      if (x < 40 || x > FIELD_W * 16 - 40) x = p.x - side * edge; // no room there: the other side
      return x;
    };
    // the wave walks in a few at a time, from both sides
    if (q.queue.length && q.t % 16 === 0 && alive.length < 12) {
      const o = q.queue.shift();
      const f = w.addFruit(o.type, at(q.queue.length % 2 ? 1 : -1), 12 * 16 - (w.fruits.length % 3) * 14, { hpMult: o.hpMult, mods: o.mods, glowing: o.glowing });
      if (f.flying) f.y = f.home.y = 12 * 16 - 70;
      f.aggro = true;
      return;
    }
    // stragglers left far behind come back round to the edge of the screen
    if (q.t % 60 === 0) for (const f of alive) {
      if (Math.abs(f.x - p.x) > edge + 160) { f.x = at(Math.sign(f.x - p.x) || 1); if (f.home) f.home.x = f.x; }
      f.aggro = true;
    }
    if (q.queue.length || alive.length || --q.waveT > 0) return;
    q.waveT = 100;
    if (q.wave > 0) w.heal(Math.round(w.player.maxHp * 0.12));
    q.wave++;
    q.queue = fieldWave(s.rng, q.wave, w.level.meta.act);
    const big = q.wave % 5 === 0;
    s.say(big ? 'BIG WAVE ' + q.wave : 'WAVE ' + q.wave, big ? '#ff7a5e' : undefined);
    audio.play(big ? 'bossIntro' : 'checkpoint');
  },
  label: (s) => 'WAVE ' + s.st.wave,
  finish(s, w, save) {
    const q = s.st;
    const waves = Math.max(0, q.wave - (q.queue.length || w.fruits.some((f) => !f.dead) ? 1 : 0));
    const r = bankScore(save, 'endless', GOALS, waves);
    const g = save.dojo.games.endless;
    g.paid = g.paid || [];
    for (const m of FIELD_PAY) {
      if (waves < m.wave || g.paid.includes(m.wave)) continue;
      g.paid.push(m.wave);
      save.gold += m.gold;
      const it = m.minRarity ? giveGear(save, m.minRarity, 'field:' + m.wave) : '';
      r.paid.push('Wave ' + m.wave + ': ' + m.gold + ' gold' + (it ? ' + ' + it : ''));
    }
    return {
      ...r, heading: 'The field is quiet', score: waves,
      rows: [['Waves held', waves + (r.newBest ? '  NEW BEST!' : '')], ['Best ever', r.best], ['Fruit sliced', w.run.kills], ['Best combo', w.run.maxCombo]],
      note: 'Waves 5, 10, 15, 20 and 30 pay gold and gear, once each.',
    };
  },
};
