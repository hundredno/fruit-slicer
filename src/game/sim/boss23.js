// Act 2-3 additions to the Captain pattern library (M5), plus the two act
// bosses (Durian Daimyo, Dragonfruit Wyrm) and the rival duel. Patterns use the
// same contract as boss.js: start(w, f) picks the first state, step(w, f, c)
// advances it, land()/wall() react to physics.
import { physics, fly, setState, windup, aimSpray, summon, shockwaves, lob, pool, spikeRing, bomb, breathe } from './fruitCore.js';

export const PATTERNS23 = {
  // Flying dive at where the player stands, then climb back up.
  swoop: {
    start(w, f) {
      f.swoops = f.phase >= 2 ? 2 : 1;
      setState(f, 'swoop-windup', windup(f, 30));
      w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: f.boss });
    },
    step(w, f, c) {
      const p = w.player;
      if (f.state === 'swoop-windup') {
        f.vx *= 0.9;
        f.vy = -0.4;
        if (f.t <= 0) {
          const a = Math.atan2(p.y - 8 - (f.y - f.r), p.x - f.x);
          const sp = (f.boss ? 4.2 : 3.6) * c.speed;
          f.vx = Math.cos(a) * sp;
          f.vy = Math.sin(a) * sp;
          f.facing = Math.sign(f.vx) || f.facing;
          setState(f, 'swoop', 50);
          w.emit('charge', { x: f.x, y: f.y });
        }
      } else if (f.state === 'swoop') {
        if (f.t <= 0 || f.y > p.y + 6) {
          f.swoops--;
          f.vy = -2.2;
          if (f.swoops > 0) setState(f, 'swoop-windup', windup(f, 18));
          else setState(f, 'recover', f.boss ? 40 : 60);
        }
      }
    },
    wall(w, f) {
      if (f.state !== 'swoop') return;
      f.vx = -f.vx * 0.5;
      f.vy = -2;
      setState(f, 'recover', 40);
    },
  },
  // Lob acid that pools on the floor.
  acid: {
    start(w, f) { setState(f, 'acid-windup', windup(f, 30)); w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: f.boss }); },
    step(w, f) {
      if (f.state !== 'acid-windup') return;
      f.vx *= 0.8;
      if (f.t <= 0) {
        const p = w.player;
        const n = f.boss ? (f.phase >= 2 ? 3 : 2) : 1;
        for (let i = 0; i < n; i++) {
          const tx = p.x + (i - (n - 1) / 2) * 34 + p.vx * 20;
          lob(w, f, tx, p.y - 4, {
            type: 'acid', dmg: f.def.acid || 10, t: 44 + i * 6, g: 0.15, r: 3,
            onLand: (ww, pr) => pool(ww, pr.x, pr.y, { dmg: Math.round((f.def.acid || 10) * 0.6), r: 10, life: 200, color: '#d8f04a', src: f.id }),
          });
        }
        w.emit('seed', { x: f.x, y: f.y - f.r });
        setState(f, 'recover', f.boss ? 40 : 90);
      }
    },
  },
  spikeburst: {
    start(w, f) { setState(f, 'burst-windup', windup(f, 36)); w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: true }); },
    step(w, f) {
      if (f.state !== 'burst-windup') return;
      f.vx *= 0.8;
      if (f.t <= 0) {
        spikeRing(w, f, f.boss ? (f.phase >= 2 ? 14 : 10) : 8, 2.6, f.def.spike || 10);
        setState(f, 'recover', f.boss ? 36 : 120);
      }
    },
  },
  firebreath: {
    start(w, f) { setState(f, 'breath-windup', windup(f, 32)); w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: f.boss }); },
    step(w, f) {
      if (f.state === 'breath-windup') {
        f.vx *= 0.85;
        if (f.flying) f.vy *= 0.85;
        f.facing = Math.sign(w.player.x - f.x) || f.facing;
        if (f.t <= 0) setState(f, 'breath', f.boss ? 40 : 24);
      } else if (f.state === 'breath') {
        f.vx *= 0.85;
        if (f.flying) f.vy *= 0.85;
        if (f.t % 8 === 0) breathe(w, f, f.boss ? 3 : 2, 0.16, 2.6, f.def.flame || 11);
        if (f.t <= 0) setState(f, 'recover', f.boss ? 40 : 100);
      }
    },
  },
  bombs: {
    start(w, f) { setState(f, 'bomb-windup', windup(f, 30)); w.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id, big: f.boss }); },
    step(w, f) {
      if (f.state !== 'bomb-windup') return;
      f.vx *= 0.8;
      if (f.t <= 0) {
        const p = w.player;
        const n = f.boss ? (f.phase >= 2 ? 4 : 3) : 1;
        for (let i = 0; i < n; i++) bomb(w, f, p.x + (i - (n - 1) / 2) * 40 + w.rng.range(-8, 8), p.y - 4, f.def.bomb || 14);
        setState(f, 'recover', f.boss ? 44 : 110);
      }
    },
  },
  // Low dash that leaves a burning trail.
  firedash: {
    start(w, f) { f.dashes = f.phase >= 2 ? 3 : 2; setState(f, 'dash-windup', windup(f, 20)); w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: f.boss }); },
    step(w, f, c) {
      if (f.state === 'dash-windup') {
        f.vx = 0;
        f.facing = Math.sign(w.player.x - f.x) || f.facing;
        if (f.t <= 0) { setState(f, 'firedash', 22); w.emit('charge', { x: f.x, y: f.y }); }
      } else if (f.state === 'firedash') {
        f.vx = f.facing * 5 * c.speed;
        if (f.t % 4 === 0 && f.grounded) {
          w.spawnProjectile({ type: 'flame', x: f.x, y: f.y - 5, vx: 0, vy: 0, r: 5, dmg: 7, owner: 'fruit', life: 80, lingers: true, passWalls: true, el: 'fire', src: f.id });
        }
        if (f.t <= 0) {
          f.dashes--;
          if (f.dashes > 0) setState(f, 'dash-windup', windup(f, 12));
          else setState(f, 'recover', 40);
        }
      }
    },
    wall(w, f) {
      if (f.state !== 'firedash') return;
      f.vx = -f.facing * 1.5;
      f.dashes = 0;
      setState(f, 'recover', 30);
    },
  },
  // The rival's ground-hugging sword waves.
  wave: {
    start(w, f) { f.waves = f.phase >= 2 ? 3 : 2; setState(f, 'wave-windup', windup(f, 24)); w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: true }); },
    step(w, f) {
      if (f.state !== 'wave-windup') return;
      f.vx *= 0.8;
      f.facing = Math.sign(w.player.x - f.x) || f.facing;
      if (f.t <= 0) {
        w.spawnProjectile({ type: 'wave', x: f.x + f.facing * 10, y: f.y - 10, vx: f.facing * 3.6, vy: 0, r: 6, h: 14, dmg: f.def.wave || 12, owner: 'fruit', life: 120, src: f.id, angle: f.facing > 0 ? 0 : Math.PI });
        w.emit('slash', { x: f.x, y: f.y - 10, rival: true });
        f.waves--;
        if (f.waves > 0) setState(f, 'wave-windup', windup(f, 16));
        else setState(f, 'recover', 34);
      }
    },
  },
  // Counter stance: hitting it now gets you a riposte. Wait it out.
  counter: {
    start(w, f) { setState(f, 'counter-stance', 70); w.emit('stance', { x: f.x, y: f.y - f.r, id: f.id }); },
    step(w, f) {
      f.vx *= 0.7;
      if (f.state === 'counter-stance' && f.t <= 0) setState(f, 'recover', 20);
      else if (f.state === 'riposte') {
        if (f.t <= 0) setState(f, 'recover', 40);
      }
    },
  },
};

// Called by the world before damage lands; return true to cancel the hit.
export function bossIntercept(w, f, opts) {
  if (f.state === 'counter-stance' && !opts.dot) {
    w.emit('parry', { x: f.x, y: f.y - f.r, rival: true });
    w.hitstop(6);
    const p = w.player;
    f.facing = Math.sign(p.x - f.x) || f.facing;
    setState(f, 'riposte', 18);
    f.vx = f.facing * 5.5;
    w.spawnProjectile({ type: 'wave', x: f.x + f.facing * 8, y: f.y - 10, vx: f.facing * 4.2, vy: 0, r: 7, h: 16, dmg: (f.def.wave || 12) + 4, owner: 'fruit', life: 60, src: f.id, angle: f.facing > 0 ? 0 : Math.PI });
    return true;
  }
  return false;
}

function phase(w, f, n, frac, text) {
  if (f.phase < n && f.hp <= f.maxHp * frac) {
    f.phase = n;
    w.emit('bossPhase', { x: f.x, y: f.y - f.r, text });
    w.slowmo(40, 0.35);
    setState(f, 'idle', 30);
    return true;
  }
  return false;
}

export const BOSS_AI23 = {
  // Durian Daimyo: phase 1 husked (plates; parries and dizzy hits crack them),
  // spikes and slams; phase 2 adds rot pools and mines; phase 3 (<30%) rolls.
  daimyo(w, f, c, run) {
    if (!w.bossActive) { f.vx = 0; physics(w, f); return; }
    if (f.phase === 1 && f.plates <= 0) {
      f.phase = 2;
      w.emit('bossPhase', { x: f.x, y: f.y - f.r, text: 'HUSK BROKEN!' });
      w.slowmo(50, 0.3);
      setState(f, 'idle', 40);
    } else phase(w, f, 3, 0.3, 'THE ROT RISES!');
    // phase 2+: blight pools where it lands from slams
    if (f.phase >= 2 && f.state === 'recover' && f.t === 30 && f.pattern === 'slam') {
      for (const dx of [-40, 40]) pool(w, f.x + dx, f.y - 4, { dmg: 8, r: 14, life: 260, el: 'blight', color: '#9b6bd6', src: f.id });
    }
    const list = f.phase === 1 ? ['spikeburst', 'slam', 'charge'] : f.phase === 2 ? ['spikeburst', 'slam', 'acid', 'summon'] : ['roll', 'spikeburst', 'slam', 'summon', 'acid'];
    run(w, f, c, list, f.phase === 1 ? 40 : f.phase === 2 ? 30 : 22);
  },

  // Dragonfruit Wyrm: soars (swoops, fire breath), then bombs and ember rain,
  // then lands for the last third and fights on foot.
  wyrm(w, f, c, run) {
    if (!w.bossActive) { f.vx = 0; f.vy = 0; fly(w, f); return; }
    phase(w, f, 2, 0.6, 'THE SKY BURNS!');
    if (phase(w, f, 3, 0.3, 'IT LANDS!')) {
      f.flying = false;
      f.vy = 1;
    }
    const list = f.phase === 1 ? ['swoop', 'firebreath'] : f.phase === 2 ? ['swoop', 'firebreath', 'bombs', 'rain'] : ['firedash', 'slam', 'firebreath', 'summon'];
    run(w, f, c, list, f.phase === 1 ? 36 : f.phase === 2 ? 28 : 22);
  },

  // The rival: sword waves, dashes and a counter stance; adds kunai rain in phase 2.
  rival(w, f, c, run) {
    if (!w.bossActive) { f.vx = 0; physics(w, f); return; }
    phase(w, f, 2, 0.5, 'KAGE GETS SERIOUS!');
    // keep a duelling distance while idle
    if (f.state === 'idle' && f.grounded) {
      const want = c.adx < 50 ? -Math.sign(c.dx) : c.adx > 120 ? Math.sign(c.dx) : 0;
      f.vx += want * 0.25;
      f.vx = Math.max(-1.6, Math.min(1.6, f.vx));
    }
    const list = f.phase === 1 ? ['wave', 'dash', 'counter'] : ['wave', 'dash', 'counter', 'rain'];
    run(w, f, c, list, f.phase === 1 ? 34 : 24);
  },
};

export { summon, shockwaves, aimSpray };
