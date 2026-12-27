// Parry Hall: spikes and seeds fly at you faster and faster. Only parries
// count. Everyone holds the same plain sword, so scores compare fairly.
import { LevelBuilder } from '../../sim/level.js';
import { audio } from '../../../core/audio.js';
import { font } from '../../../gfx/font.js';
import { bankScore } from './common.js';

export const GOALS = [15, 30, 50];
export const HEARTS = 5;

export function hallLevel() {
  const b = new LevelBuilder(34, 16);
  b.ground(0, 34, 12, 2);
  b.stone(0, 0, 1, 12);
  b.stone(33, 0, 1, 12);
  b.spawn('player', 16, 11);
  b.meta = { name: 'Parry Hall', id: 'dojo', biome: 'orchard', music: 'dojo', secrets: 0 };
  return b.build();
}

// Shot n: how long it flies and how long until the next one (frames).
export const flightOf = (n) => Math.max(16, Math.round(76 - n));
export const gapOf = (n) => Math.max(20, Math.round(84 - n * 1.1));
const WARN = 26;

export const parry = {
  id: 'parry', title: 'Parry Hall', gear: false, loot: 'none', goals: GOALS, unit: 'parries',
  desc: 'Spikes and seeds, faster and faster. Only parries count. Five misses and it is over.',
  level: hallLevel,
  start: () => ({ n: 0, score: 0, hearts: HEARTS, next: 80, warn: [], shots: [], perfect: 0 }),
  update(s, w, ev) {
    const q = s.st, p = w.player;
    p.hp = p.maxHp; // hearts count here, not health
    for (const e of ev) if (e.type === 'perfectParry') q.perfect++;
    const dist = Math.min(180, s.vw / 2 + 6); // same time to react on every screen
    if (--q.next <= 0) {
      q.next = gapOf(q.n);
      const side = q.n < 3 ? 1 : s.rng.chance(0.5) ? 1 : -1;
      q.warn.push({ side, t: WARN, n: q.n, kind: s.rng.chance(0.5) ? 'spike' : 'seed' });
      q.n++;
      audio.play('uiOk');
    }
    for (const o of q.warn) if (--o.t === 0) {
      const v = (dist - 8) / flightOf(o.n);
      const pr = w.spawnProjectile({ type: o.kind, x: p.x + o.side * dist, y: p.y - 12, vx: -o.side * v, vy: 0, r: 3, dmg: 1, owner: 'fruit', life: 400, passWalls: true, color: '#ffd0d8' });
      q.shots.push({ pr, side: o.side });
    }
    q.warn = q.warn.filter((o) => o.t > 0);
    for (const o of q.shots) {
      if (o.pr.owner === 'player') {
        o.done = true;
        q.score++;
        if (q.score % 10 === 0) { s.say(q.score + ' PARRIES'); audio.play('fanfare'); }
      } else if (o.pr.dead || (p.x - o.pr.x) * o.side > 26) {
        o.done = true;
        o.pr.dead = true;
        q.hearts--;
        audio.play('denied');
        if (q.hearts <= 0) s.end();
      }
    }
    q.shots = q.shots.filter((o) => !o.done);
  },
  label: (s) => 'PARRIES ' + s.st.score,
  draw(s, g, vw, vh, w) {
    const q = s.st, cam = w.camera;
    for (let i = 0; i < HEARTS; i++) {
      const x = 7 + i * 10, on = i < q.hearts;
      g.fillStyle = '#1a0f14';
      g.fillRect(x - 1, 27, 9, 7);
      g.fillStyle = on ? '#ff5b6e' : '#4a3a4a';
      g.fillRect(x, 28, 3, 3); g.fillRect(x + 4, 28, 3, 3); g.fillRect(x, 30, 7, 2); g.fillRect(x + 1, 32, 5, 1); g.fillRect(x + 2, 33, 3, 1);
    }
    // where the next one comes from
    const y = Math.round(w.player.y - 12 - cam.y);
    for (const o of q.warn) {
      const x = o.side > 0 ? Math.min(vw - 9, Math.round(w.player.x + 180 - cam.x)) : Math.max(9, Math.round(w.player.x - 180 - cam.x));
      font.draw(g, '!', x, y - 8, o.t % 8 < 4 ? '#ffffff' : '#ff5b6e', { align: 'center', scale: 2 });
    }
  },
  finish(s, w, save) {
    const q = s.st;
    const r = bankScore(save, 'parry', GOALS, q.score);
    return { ...r, heading: 'Well guarded', score: q.score, rows: [['Parries', q.score + (r.newBest ? '  NEW BEST!' : '')], ['Perfect parries', q.perfect], ['Best ever', r.best]] };
  },
};
