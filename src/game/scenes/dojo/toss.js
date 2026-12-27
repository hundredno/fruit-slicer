// Fruit Toss: fruit fly up out of the grass. Slice them before they land; more
// than one in a single cut scores extra. Sixty seconds, plain sword.
import { LevelBuilder } from '../../sim/level.js';
import { audio } from '../../../core/audio.js';
import { fmtTime } from '../../render/hud.js';
import { bankScore } from './common.js';

export const GOALS = [30, 70, 120];
export const TOSS_FRAMES = 60 * 60;

export function tossLevel() {
  const b = new LevelBuilder(40, 18);
  b.ground(0, 40, 14);
  b.stone(0, 0, 1, 14);
  b.stone(39, 0, 1, 14);
  b.spawn('player', 19, 13);
  b.meta = { name: 'Fruit Toss', id: 'dojo', biome: 'orchard', music: 'dojo', secrets: 0 };
  return b.build();
}
const KINDS = [['apple', 4], ['cherry', 3], ['banana', 2], ['lemon', 2], ['kiwi', 2], ['plum', 1], ['mango', 1]];

// One throw: 1 to 4 fruit that cross near the same point, so they can be cut together.
export function throwSpec(rng, t, reach) {
  const late = t / TOSS_FRAMES;
  const n = Math.min(4, 1 + Math.floor(rng.next() * (1.6 + late * 2.6)));
  const cx = rng.range(-reach, reach);
  return Array.from({ length: n }, (_, i) => {
    const vy = -rng.range(5.6, 6.8);
    const x = cx + (i - (n - 1) / 2) * 34 + rng.range(-8, 8);
    return { type: rng.weighted(KINDS), dx: x, vx: ((cx - x) / 40) + rng.range(-0.25, 0.25), vy, wait: i * 3, gold: rng.chance(0.06) };
  });
}

export const toss = {
  id: 'toss', title: 'Fruit Toss', gear: false, loot: 'none', goals: GOALS, unit: 'points',
  desc: 'Slice fruit out of the air before they land. Two or more in one cut score extra. 60 seconds.',
  level: tossLevel,
  start: () => ({ score: 0, t: 0, next: 70, queue: [], cut: 0, missed: 0, multi: 0 }),
  update(s, w, ev) {
    const q = s.st, p = w.player;
    q.t++;
    p.hp = p.maxHp;
    for (const e of ev) if (e.type === 'kill' && e.byPlayer) {
      // the 1st fruit of a cut is worth 1, the 2nd 2, the 3rd 3...
      const k = Math.max(1, e.slashKills), pts = k * (e.golden ? 3 : 1);
      q.score += pts;
      q.cut++;
      if (k > 1) q.multi = Math.max(q.multi, k);
      s.float(e.x, e.y - 14, '+' + pts, k > 1 || e.golden ? '#ffcf4a' : '#f4ecd8');
      if (k > 1) audio.play('uiOk');
    }
    if (--q.next <= 0 && q.t < TOSS_FRAMES - 60) {
      q.queue.push(...throwSpec(s.rng, q.t, Math.min(80, s.vw / 2 - 50)));
      q.next = Math.round(74 - 34 * (q.t / TOSS_FRAMES));
      audio.play('swipe');
    }
    for (const o of q.queue) if (o.wait-- <= 0) {
      const x = Math.max(30, Math.min(39 * 16 - 14, p.x + o.dx));
      const f = w.addFruit(o.type, x, 14 * 16 - 4, { mods: o.gold ? ['golden'] : undefined });
      f.def = { ...f.def, ai: 'dummy', contact: 0 };
      f.hp = f.maxHp = 1;
      f.shield = false;
      f.vx = o.vx;
      f.vy = o.vy;
      f.tossT = 0;
      o.gone = true;
    }
    q.queue = q.queue.filter((o) => !o.gone);
    for (const f of w.fruits) {
      if (f.dead) continue;
      f.contactCd = 30;
      if (++f.tossT > 8 && f.grounded) {
        f.dead = true;
        q.missed++;
        w.emit('pop', { x: f.x, y: f.y - f.r, kind: 'seed' });
      }
    }
    if (q.t === TOSS_FRAMES - 600) s.say('10 SECONDS');
    if (q.t >= TOSS_FRAMES) s.end();
  },
  label: (s) => 'SCORE ' + s.st.score + '   ' + fmtTime(Math.max(0, TOSS_FRAMES - s.st.t)),
  finish(s, w, save) {
    const q = s.st;
    const r = bankScore(save, 'toss', GOALS, q.score);
    return { ...r, heading: 'Time!', score: q.score, rows: [['Score', q.score + (r.newBest ? '  NEW BEST!' : '')], ['Fruit sliced', q.cut], ['Landed', q.missed], ['Most in one cut', Math.max(q.multi, q.cut ? 1 : 0)], ['Best ever', r.best]] };
  },
};
