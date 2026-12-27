// Bosses of the Path of Lightning (M12), registered with the road:
//   cavalry  the Pineapple Cavalry: rides from one end to the other behind his
//            shield. A full charge at a run knocks it out of his hands; else
//            jump him, and thrust while he turns.
//   raiju    the Raiju: it runs, you follow. It drops lightning behind it,
//            turns at the end of its road and comes back at you, and tires.
// Same contract as boss.js: start(w, f) picks the first state, step advances it.
import { physics, setState, windup, summon, aimSpray } from './fruitCore.js';
import { PATTERNS, BOSS_AI, runPatterns } from './boss.js';
import { TS } from './level.js';

const tell = (w, f) => w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: true });
const ends = (w) => ({ lo: (w.arena.x0 + 3) * TS, hi: (w.arena.x1 - 3) * TS });
const go = (w, f, n, text) => {
  f.phase = n;
  w.emit('bossPhase', { x: f.x, y: f.y - f.r, text });
  w.slowmo(40, 0.35);
};
// A mark on the ground, then a bolt.
const boltAt = (w, f, x, wait = 34) => (f.bolts = f.bolts || []).push({ x, t: wait });
function tickBolts(w, f) {
  if (!f.bolts || !f.bolts.length) return;
  f.bolts = f.bolts.filter((b) => {
    if (b.t === 34) w.emit('boltWarn', { x: b.x, y: w.arena.gateBottom * TS + TS, t: 34 });
    if (--b.t > 0) return true;
    const gy = w.arena.gateBottom * TS + TS;
    w.spawnProjectile({ type: 'bolt', x: b.x, y: gy - 75, vx: 0, vy: 0, r: 6, h: 150, dmg: f.def.bolt || 18, owner: 'fruit', life: 14, el: 'shock', passWalls: true, pierce: true, src: f.id, gy });
    return false;
  });
}

Object.assign(PATTERNS, {
  gallop: {
    start(w, f) { f.rides = f.phase >= 2 ? 2 : 1; f.shield = true; setState(f, 'charge-windup', windup(f, 40)); tell(w, f); },
    step(w, f, c) {
      const { lo, hi } = ends(w);
      if (f.state === 'charge-windup') {
        f.vx = 0;
        f.facing = Math.sign(w.player.x - f.x) || f.facing;
        if (f.t <= 0) { setState(f, 'charge', 260); w.emit('charge', { x: f.x, y: f.y, big: true }); }
        return;
      }
      if (f.state !== 'charge') return;
      // his shield is gone: he pulls up, dazed
      if (!f.shield) { setState(f, 'dizzy', f.phase >= 3 ? 80 : 110); f.vx *= 0.3; w.emit('thud', { x: f.x, y: f.y - f.r, big: true, boss: true, quiet: true }); return; }
      f.vx = f.facing * 3.7 * c.speed;
      const end = f.facing > 0 ? f.x >= hi - f.r : f.x <= lo + f.r;
      if (!end && f.t > 0) return;
      f.facing = -f.facing;
      f.vx = 0;
      if (--f.rides > 0) setState(f, 'charge-windup', windup(f, 22));
      else { f.shield = false; setState(f, 'recover', f.phase >= 2 ? 62 : 80); } // it is heavy: he lowers it
    },
  },
  volley: {
    start(w, f) { setState(f, 'spray-windup', windup(f, 34)); w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: true }); },
    step(w, f) {
      if (f.state !== 'spray-windup') return;
      f.vx = 0;
      if (f.t > 0) return;
      aimSpray(w, f, f.phase >= 2 ? 7 : 5, 0.15, 3.4, f.def.spike || 17, 'spike');
      setState(f, 'recover', 50);
    },
  },
});

BOSS_AI.cavalry = (w, f, c) => {
  if (!w.bossActive) { f.vx = 0; physics(w, f); return; }
  if (f.phase === 1 && f.hp <= f.maxHp * 0.62) { go(w, f, 2, 'RIDERS!'); summon(w, f, f.def.minion, 2); setState(f, 'idle', 40); }
  else if (f.phase === 2 && f.hp <= f.maxHp * 0.28) { go(w, f, 3, 'LAST CHARGE!'); setState(f, 'idle', 30); }
  runPatterns(w, f, c, f.phase >= 2 ? ['gallop', 'volley', 'gallop', 'hop'] : ['gallop', 'volley'], [0, 40, 32, 22][f.phase]);
};

const PACE = [0, 2.6, 2.9, 3.2];
BOSS_AI.raiju = (w, f, c) => {
  if (!w.bossActive) { f.vx = 0; physics(w, f); return; }
  const { lo, hi } = ends(w), p = w.player;
  f.t--;
  if (f.phase === 1 && f.hp <= f.maxHp * 0.66) { go(w, f, 2, 'FASTER!'); setState(f, 'idle', 24); }
  else if (f.phase === 2 && f.hp <= f.maxHp * 0.33) { go(w, f, 3, 'IT BECOMES THE STORM!'); setState(f, 'idle', 24); }
  const k = f.chill > 0 ? 0.75 : 1;
  switch (f.state) {
    case 'flee': {
      f.vx = f.facing * PACE[f.phase] * k;
      if (f.animT % (f.phase >= 2 ? 34 : 46) === 0 && c.adx < 420) boltAt(w, f, f.x - f.facing * 10);
      if (f.facing > 0 ? f.x >= hi : f.x <= lo) {
        f.vx = 0;
        f.facing = -f.facing;
        setState(f, 'dash-windup', windup(f, 44));
        tell(w, f);
      }
      break;
    }
    case 'dash-windup':
      f.vx = 0;
      f.facing = Math.sign(c.dx) || f.facing;
      if (f.t <= 0) { setState(f, 'dash', 110); f.passed = 0; w.emit('charge', { x: f.x, y: f.y, big: true }); }
      break;
    case 'dash':
      // straight through you and on
      f.vx = f.facing * (3.9 + 0.3 * f.phase) * k;
      if (Math.sign(c.dx) !== f.facing) f.passed++;
      if (f.t <= 0 || f.passed > 22 || f.x > hi || f.x < lo) {
        if (f.phase >= 3 && !f.again) { f.again = true; setState(f, 'dash-windup', windup(f, 26)); tell(w, f); } else { f.again = false; setState(f, 'dizzy', f.phase >= 3 ? 120 : 150); }
      }
      break;
    case 'call':
      // it stands and calls the storm down
      f.vx *= 0.8;
      if (f.t % 9 === 0) boltAt(w, f, p.x + p.vx * 20 + w.rng.range(-70, 70));
      if (f.t <= 0) setState(f, 'dizzy', 90);
      break;
    default: // idle, dizzy, stagger, recover
      f.vx *= 0.82;
      if (f.t > 0) break;
      f.turns = (f.turns || 0) + 1;
      if (f.phase >= 2 && f.turns % 3 === 0) { setState(f, 'call', 64); w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: true }); break; }
      // off again, whichever way has more road
      f.facing = f.x - lo > hi - f.x ? -1 : 1;
      setState(f, 'flee', 999);
      w.emit('charge', { x: f.x, y: f.y });
  }
  tickBolts(w, f);
  physics(w, f);
  f.x = Math.max(lo - 8, Math.min(hi + 8, f.x));
};
