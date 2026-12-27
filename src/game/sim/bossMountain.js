// Bosses of the Path of the Falling Mountain (M11), registered with the road:
//   iron      the Iron Durian: a shell of plate that shrugs off cuts. A drop of
//             four blocks or more dents it; for a while it is soft inside.
//   mountain  the Mountain King: goes up a floor each time he is hurt, then
//             comes down on everything. Climb after him, or wait above.
// Same contract as boss.js: start(w, f) picks the first state, step advances it.
import { physics, setState, windup, shockwaves } from './fruitCore.js';
import { PATTERNS, BOSS_AI, runPatterns } from './boss.js';
import { TS } from './level.js';

const tell = (w, f) => w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: true });
const inside = (w, x) => { const a = w.arena; return a ? Math.max((a.x0 + 3) * TS, Math.min((a.x1 - 3) * TS, x)) : x; };
const rock = (w, f, x, y, o = {}) => w.spawnProjectile({ type: 'boulder', x, y, vx: 0, vy: 1.5, g: 0.09, r: 6, dmg: f.def.rock || 18, owner: 'fruit', src: f.id, life: 150, color: '#a89078', ...o });

Object.assign(PATTERNS, {
  // Spikes fly off in a fan, up as well: the air above him is not free.
  ironSpikes: {
    start(w, f) { setState(f, 'spray-windup', windup(f, 34)); tell(w, f); },
    step(w, f) {
      if (f.state !== 'spray-windup') return;
      f.vx = 0;
      if (f.t > 0) return;
      const n = f.phase >= 2 ? 9 : 7;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI + (Math.PI * (i + 0.5)) / n;
        w.spawnProjectile({ type: 'spike', x: f.x + Math.cos(a) * f.r, y: f.y - f.r + Math.sin(a) * f.r, vx: Math.cos(a) * 2.8, vy: Math.sin(a) * 2.8, r: 3, dmg: f.def.spike || 17, owner: 'fruit', src: f.id, life: 110, color: '#c8d0d8' });
      }
      setState(f, 'recover', 46);
    },
  },
  // Stamps on the spot: waves along the floor, stones from above.
  quake: {
    start(w, f) { setState(f, 'slam-crouch', windup(f, 30)); tell(w, f); },
    step(w, f) {
      if (f.state !== 'slam-crouch') return;
      f.vx = 0;
      if (f.t > 0) return;
      setState(f, 'quake-air', 120);
      f.vy = -4.6;
      f.grounded = false;
    },
    land(w, f, c) {
      if (f.state !== 'quake-air') return;
      shockwaves(w, f, f.def.slam || 20, c.speed);
      w.emit('slam', { x: f.x, y: f.y });
      const top = Math.max(0, w.camera.y - 10);
      for (let i = -1; i <= 1; i++) rock(w, f, inside(w, w.player.x + i * (f.phase >= 2 ? 44 : 60)), top - Math.abs(i) * 26);
      setState(f, 'recover', 54);
    },
  },
  // Throws a boulder in a high arc, wherever you are.
  boulderToss: {
    start(w, f) { f.toss = f.phase >= 2 ? 3 : 2; setState(f, 'throw-windup', windup(f, 28)); tell(w, f); },
    step(w, f) {
      if (f.state !== 'throw-windup') return;
      f.vx *= 0.7;
      f.facing = Math.sign(w.player.x - f.x) || f.facing;
      if (f.t > 0) return;
      const T0 = 58, dx = w.player.x - f.x, dy = w.player.y - 10 - (f.y - f.r * 1.6);
      rock(w, f, f.x, f.y - f.r * 1.6, { vx: Math.max(-4.2, Math.min(4.2, dx / T0)), vy: Math.max(-9, dy / T0 - 0.045 * T0) });
      w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id });
      if (--f.toss > 0) setState(f, 'throw-windup', windup(f, 24));
      else setState(f, 'recover', 44);
    },
  },
});

const go = (w, f, n, text) => {
  f.phase = n;
  w.emit('bossPhase', { x: f.x, y: f.y - f.r, text });
  w.slowmo(40, 0.35);
};

BOSS_AI.iron = (w, f, c) => {
  if (f.iron == null) f.iron = 1;
  if (!w.bossActive) { f.vx = 0; physics(w, f); return; }
  if (f.iron <= 0 && --f.softT <= 0) { f.iron = 1; w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: true }); }
  if (f.phase === 1 && f.hp <= f.maxHp * 0.5) { go(w, f, 2, 'RED HOT!'); setState(f, 'idle', 30); }
  runPatterns(w, f, c, f.phase >= 2 ? ['roll', 'ironSpikes', 'quake', 'charge'] : ['charge', 'ironSpikes', 'quake'], f.phase >= 2 ? 34 : 48);
};

const KING = [null, ['charge', 'quake', 'boulderToss'], ['quake', 'boulderToss', 'charge'], ['boulderToss', 'quake', 'roll'], ['roll', 'quake', 'charge', 'boulderToss']];
BOSS_AI.mountain = (w, f, c) => {
  if (!w.bossActive) { f.vx = 0; physics(w, f); return; }
  const fl = (w.arena && w.arena.floors) || [];
  // on his way to another floor: nothing on the way stops him
  if (f.state === 'climb-air') {
    if (f.goY != null) {
      f.y += Math.max(-7, Math.min(9, (f.goY - f.y) * 0.16 + Math.sign(f.goY - f.y)));
      f.vy = 0;
      f.vx = 0;
      if (Math.abs(f.goY - f.y) > 3) return;
      f.y = f.goY;
      f.goY = null;
      f.grounded = true;
      w.emit('slam', { x: f.x, y: f.y });
      shockwaves(w, f, f.def.slam || 20, c.speed);
      if (f.phase === 4) { w.emit('thud', { x: f.x, y: f.y - f.r, big: true, boss: true }); setState(f, 'dizzy', 170); } else setState(f, 'recover', 50);
    } else setState(f, 'recover', 30);
    return;
  }
  for (const [n, k, text] of [[2, 0.75, 'HIGHER!'], [3, 0.48, 'TO THE TOP!'], [4, 0.22, 'THE MOUNTAIN FALLS!']]) {
    if (f.phase !== n - 1 || f.hp > f.maxHp * k) continue;
    go(w, f, n, text);
    if (fl.length) {
      setState(f, 'climb-air', 300);
      f.goY = fl[n === 4 ? 0 : n - 1] * TS;
      f.grounded = false;
    }
    return;
  }
  runPatterns(w, f, c, KING[f.phase], [0, 46, 42, 38, 30][f.phase]);
};
