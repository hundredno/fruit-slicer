// Captain pattern library (plan 3.9): every Captain is an oversized fruit with
// 2-3 patterns from this table, a phase change at 50% HP that adds patterns and
// speeds it up, and modifiers (swift, golden, spiked, regen, shielded...).
// Act bosses are handcrafted on top of the same patterns.
import { physics, fly, setState, windup, aimSpray, summon, shockwaves } from './fruitCore.js';
import { throwPeel } from './fruit.js';
import { PATTERNS23, BOSS_AI23 } from './boss23.js';
import { PATTERNS456, BOSS_AI456 } from './boss456.js';
import { EXTRA_PATTERNS } from './fruitAct23.js';

// Each pattern: start() picks the first state; states advance in step();
// land()/wall() react to physics.
export const PATTERNS = {
  charge: {
    start(w, f) { setState(f, 'charge-windup', windup(f, 46)); w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: true }); },
    step(w, f, c) {
      if (f.state === 'charge-windup') {
        f.vx = 0;
        if (f.t <= 0) { setState(f, 'charge', 160); w.emit('charge', { x: f.x, y: f.y, big: true }); }
      } else if (f.state === 'charge') {
        f.vx = f.facing * 4.0 * c.speed;
        if (f.t <= 0) setState(f, 'recover', 40);
      }
    },
    wall(w, f) {
      if (f.state !== 'charge') return;
      setState(f, 'dizzy', f.phase >= 2 ? 55 : 75);
      f.vx = -f.facing * 2;
      f.vy = -2.5;
      w.emit('thud', { x: f.x + f.facing * f.r, y: f.y - f.r, big: true, boss: true });
    },
  },
  spray: {
    start(w, f) { setState(f, 'spray-windup', windup(f, 32)); w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: true }); },
    step(w, f) {
      if (f.state !== 'spray-windup') return;
      f.vx = 0;
      if (f.t <= 0) {
        aimSpray(w, f, f.phase >= 2 ? 7 : 5, 0.17, 3, f.def.seed || 9);
        setState(f, 'recover', f.phase >= 2 ? 30 : 45);
      }
    },
  },
  slam: {
    start(w, f) { setState(f, 'slam-crouch', windup(f, 26)); },
    step(w, f) {
      if (f.state === 'slam-crouch') {
        f.vx = 0;
        if (f.t <= 0) {
          setState(f, 'slam-air', 200);
          f.vy = -6.6;
          f.vx = Math.max(-3, Math.min(3, (w.player.x - f.x) / 42));
          f.grounded = false;
        }
      }
    },
    land(w, f, c) {
      if (f.state !== 'slam-air') return;
      shockwaves(w, f, f.def.slam || 14, c.speed);
      setState(f, 'recover', f.phase >= 2 ? 26 : 40);
    },
  },
  // Three bounding hops at the player; contact hurts.
  hop: {
    start(w, f) { f.hops = f.phase >= 2 ? 4 : 3; setState(f, 'hop-crouch', windup(f, 20)); w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: true }); },
    step(w, f) {
      if (f.state === 'hop-crouch') {
        f.vx *= 0.7;
        if (f.t <= 0 && f.grounded) {
          setState(f, 'hop-air', 120);
          const dx = w.player.x - f.x;
          f.facing = Math.sign(dx) || f.facing;
          const big = f.hops === 1;
          f.vy = big ? -6.2 : -4.6;
          f.vx = Math.max(-3.2, Math.min(3.2, dx / (big ? 40 : 30)));
          f.grounded = false;
        }
      }
    },
    land(w, f) {
      if (f.state !== 'hop-air') return;
      f.hops--;
      w.emit('thud', { x: f.x, y: f.y, big: false, boss: true, quiet: true });
      if (f.hops <= 0) {
        if (f.r >= 16) shockwaves(w, f, (f.def.hopDmg || 12) - 2, 0.8);
        setState(f, 'recover', 40);
      } else setState(f, 'hop-crouch', windup(f, 10));
    },
  },
  summon: {
    start(w, f) { setState(f, 'summon', windup(f, 34)); w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: true }); },
    step(w, f) {
      if (f.state !== 'summon') return;
      f.vx *= 0.8;
      if (f.t <= 0) {
        summon(w, f, f.def.minion || 'apple', f.phase >= 2 ? 3 : 2);
        setState(f, 'recover', 36);
      }
    },
  },
  // Seeds rain from the sky around the player; shadows mark where they land.
  rain: {
    start(w, f) { setState(f, 'rain-windup', windup(f, 30)); w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: true }); },
    step(w, f) {
      if (f.state === 'rain-windup') {
        f.vx *= 0.8;
        if (f.t <= 0) { setState(f, 'rain', f.phase >= 2 ? 70 : 54); f.vy = -3; }
      } else if (f.state === 'rain') {
        f.vx *= 0.9;
        if (f.t % 6 === 0) {
          const cam = w.camera;
          const x = w.player.x + w.rng.range(-110, 110);
          w.spawnProjectile({ type: 'rainseed', x, y: cam.y - 8, vx: 0, vy: 2.2, g: 0.02, r: 3, dmg: f.def.seed || 9, owner: 'fruit', life: 220, src: f.id, passWalls: false });
        }
        if (f.t <= 0) setState(f, 'recover', 40);
      }
    },
  },
  boomerang: {
    start(w, f) { setState(f, 'telegraph', windup(f, 26)); w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: true }); },
    step(w, f) {
      if (f.state !== 'telegraph') return;
      f.vx = 0;
      if (f.t <= 0) {
        throwPeel(w, f, f.def.peel || 10, f.phase >= 2 ? 3 : 2);
        setState(f, 'recover', 50);
      }
    },
  },
  // Quick low dashes (two in a row).
  dash: {
    start(w, f) { f.dashes = f.phase >= 2 ? 3 : 2; setState(f, 'dash-windup', windup(f, 18)); w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: true }); },
    step(w, f, c) {
      if (f.state === 'dash-windup') {
        f.vx = 0;
        f.facing = Math.sign(w.player.x - f.x) || f.facing;
        if (f.t <= 0) { setState(f, 'dash', 22); w.emit('charge', { x: f.x, y: f.y }); }
      } else if (f.state === 'dash') {
        f.vx = f.facing * 5 * c.speed;
        if (f.t <= 0) {
          f.dashes--;
          if (f.dashes > 0) setState(f, 'dash-windup', windup(f, 12));
          else setState(f, 'recover', 36);
        }
      }
    },
    wall(w, f) {
      if (f.state !== 'dash') return;
      f.vx = -f.facing * 1.5;
      f.dashes = 0;
      setState(f, 'recover', 30);
    },
  },
  // Shield raised, then a lunging bash (parry it to knock the shield away).
  shieldbash: {
    start(w, f) { setState(f, 'windup', windup(f, 30)); w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: true }); },
    step(w, f) {
      if (f.state === 'windup') {
        f.vx = 0;
        f.facing = Math.sign(w.player.x - f.x) || f.facing;
        if (f.t <= 0) { setState(f, 'bash', 22); f.vx = f.facing * 4.2; w.emit('charge', { x: f.x, y: f.y }); }
      } else if (f.state === 'bash') {
        f.vx *= 0.95;
        if (f.t <= 0) setState(f, 'recover', 44);
      }
    },
  },
  // Rolling charge that bounces off the arena walls.
  roll: {
    start(w, f) { f.bounces = 3; setState(f, 'charge-windup', windup(f, 34)); w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: true }); },
    step(w, f, c) {
      if (f.state === 'charge-windup') {
        f.vx = 0;
        if (f.t <= 0) { setState(f, 'roll', 400); w.emit('charge', { x: f.x, y: f.y, big: true }); }
      } else if (f.state === 'roll') {
        f.vx = f.facing * 4.4 * c.speed;
        if (f.t <= 0) setState(f, 'recover', 40);
      }
    },
    wall(w, f) {
      if (f.state !== 'roll') return;
      w.emit('thud', { x: f.x + f.facing * f.r, y: f.y - f.r, big: true, boss: true, quiet: true });
      f.facing = -f.facing;
      f.bounces--;
      if (f.bounces <= 0) {
        setState(f, 'dizzy', 60);
        f.vx = f.facing * 1.5;
        f.vy = -2;
      }
    },
  },
};

export function phaseCheck(w, f) {
  if (f.phase === 1 && f.hp <= f.maxHp * 0.5) {
    f.phase = 2;
    w.emit('bossPhase', { x: f.x, y: f.y - f.r });
    w.slowmo(40, 0.35);
    setState(f, 'idle', 30);
  }
}

export function pick(w, f, list) {
  const opts = list.filter((k) => k !== f.lastPattern).map((k) => [k, k === 'summon' ? 1.5 : 3]);
  const k = opts.length ? w.rng.weighted(opts) : list[0];
  f.lastPattern = k;
  f.pattern = k;
  PATTERNS[k].start(w, f);
}

// Flyers drift towards a point above the player while idle or recovering.
export function hover(w, f, height = 70, range = 90) {
  const p = w.player;
  const tx = p.x - Math.sign(p.x - f.x || 1) * range * 0.5, ty = p.y - height;
  f.vx += Math.max(-0.12, Math.min(0.12, (tx - f.x) * 0.004));
  f.vy += Math.max(-0.12, Math.min(0.12, (ty - (f.y - f.r)) * 0.006)) + Math.sin(f.animT * 0.08) * 0.03;
  f.vx *= 0.94;
  f.vy *= 0.94;
}

export function runPatterns(w, f, c, list, idleT) {
  f.t--;
  if (f.state === 'idle') {
    if (f.flying) hover(w, f);
    else f.vx *= 0.85;
    f.facing = Math.sign(c.dx) || f.facing;
    if (f.t <= 0 && (f.grounded || f.flying)) pick(w, f, list);
  } else if (f.state === 'recover' || f.state === 'dizzy' || f.state === 'stagger') {
    if (f.flying && f.state !== 'dizzy') hover(w, f);
    else f.vx *= 0.85;
    if (f.flying && f.state === 'dizzy') f.vy = Math.min(2.4, f.vy + 0.12);
    if (f.t <= 0) setState(f, 'idle', idleT);
  } else if (f.pattern && PATTERNS[f.pattern]) {
    PATTERNS[f.pattern].step(w, f, c);
  } else setState(f, 'idle', 30);
  const wasAir = !f.grounded;
  const hx = f.flying ? fly(w, f) : physics(w, f);
  const pat = f.pattern && PATTERNS[f.pattern];
  if (hx && pat && pat.wall) pat.wall(w, f, c);
  // (also when it came down during a stun: a leap always ends in a landing)
  if (f.grounded && (wasAir || f.state.endsWith('-air')) && pat && pat.land) pat.land(w, f, c);
}

export const BOSS_AI = {
  captain(w, f, c) {
    if (!w.bossActive) {
      f.vx = 0;
      physics(w, f);
      return;
    }
    phaseCheck(w, f);
    const list = f.phase >= 2 ? [...f.def.patterns, ...(f.def.phase2 || [])] : f.def.patterns;
    runPatterns(w, f, c, list, f.phase >= 2 ? 26 : 44);
  },

  // Suika Shogun: phase 1 armoured (plates cut damage; parries and dizzy hits
  // crack them), phase 2 the full moveset, phase 3 (<35%) rolls and rains.
  shogun(w, f, c) {
    if (!w.bossActive) {
      f.vx = 0;
      physics(w, f);
      return;
    }
    if (f.phase === 1 && f.plates <= 0) {
      f.phase = 2;
      w.emit('bossPhase', { x: f.x, y: f.y - f.r, text: 'ARMOUR SHATTERED!' });
      w.slowmo(50, 0.3);
      setState(f, 'idle', 40);
    } else if (f.phase === 2 && f.hp <= f.maxHp * 0.35) {
      f.phase = 3;
      w.emit('bossPhase', { x: f.x, y: f.y - f.r });
      w.slowmo(40, 0.35);
      setState(f, 'idle', 30);
    }
    const list = f.phase === 1 ? ['charge', 'slam'] : f.phase === 2 ? ['charge', 'spray', 'slam', 'summon'] : ['roll', 'spray', 'rain', 'slam', 'summon'];
    runPatterns(w, f, c, list, f.phase === 1 ? 40 : f.phase === 2 ? 30 : 22);
  },
};

Object.assign(PATTERNS, PATTERNS23, PATTERNS456);
// Act 2-6 bosses get the pattern runner passed in (avoids an import cycle).
for (const k in BOSS_AI23) BOSS_AI[k] = (w, f, c) => BOSS_AI23[k](w, f, c, runPatterns);
for (const k in BOSS_AI456) BOSS_AI[k] = (w, f, c) => BOSS_AI456[k](w, f, c, runPatterns);
// Regular fruit can use any captain pattern too (slam, charge...).
Object.assign(EXTRA_PATTERNS, PATTERNS);

// Called by the world when a boss is parried or hit while dizzy.
export function crackPlate(w, f) {
  if (f.plates <= 0 || f.plateCd > w.frame) return;
  f.plates--;
  f.plateCd = w.frame + 40;
  w.emit('plateBreak', { x: f.x, y: f.y - f.r, left: f.plates });
  w.hitstop(6);
}
