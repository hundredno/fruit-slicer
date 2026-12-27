// Fruit creation + AI. Fruit are circles anchored at feet (x, y); the centre is
// (x, y - r). States drive both behaviour and animation. Captains and act
// bosses live in boss.js.
import { FRUITS } from '../../data/fruits.js';
import { physics, fly, setState, hasMod, windup } from './fruitCore.js';
import { BOSS_AI } from './boss.js';
import { ACT2_AI } from './fruitAct23.js';
import './fruitAct456.js';

let nextId = 1;
export function resetFruitIds() { nextId = 1; }
// A second world on screen (menu previews, the dojo's ghost) keeps its own ids,
// so it cannot disturb the ids of the level waiting behind it.
export function swapFruitIds(n) { const was = nextId; nextId = n; return was; }

export function createFruit(type, x, y, diff, opts = {}) {
  const def = FRUITS[type];
  const tune = diff && diff.tune; // the level's place on the strength curve
  const hpMult = (diff ? diff.fruitHp : 1) * (opts.hpMult || 1) * (tune ? (def.boss ? tune.bossHp : tune.hp[(def.act || 1) - 1]) : 1);
  const mods = [...(def.mods || []), ...(opts.mods || [])];
  const f = {
    id: nextId++, type, def, x, y, vx: 0, vy: 0, r: def.r, w: def.r * 2 - 2, h: def.r * 2,
    hp: Math.round(def.hp * hpMult), maxHp: Math.round(def.hp * hpMult),
    facing: -1, state: 'idle', t: 30, grounded: false, aggro: false,
    hurtT: 0, barT: 0, stun: 0, chill: 0, burn: null, frozen: 0, contactCd: 0, knockT: 0, dizzyT: 0,
    shield: !!def.shield || mods.includes('shielded'), attacking: false, dead: false, boss: !!def.boss, phase: 1,
    spawnX: x, spawnY: y, animT: 0, squash: 0, lastPattern: null, hitBy: 0, lastHit: -999,
    mods, smart: !!(diff && diff.smart), glowing: !!opts.glowing, elite: mods.length > 0 && !def.boss,
    plates: def.plates || 0, flying: !!def.flying, home: { x, y },
    iceShell: def.iceShell || 0, bubble: 0, wind: tune ? tune.windup : 1,
  };
  return f;
}

export const fruitCenter = (f) => ({ x: f.x, y: f.y - f.r });

export function updateFruit(world, f) {
  if (f.dead) return;
  f.animT++;
  if (f.hurtT > 0) f.hurtT--;
  if (f.barT > 0) f.barT--;
  if (f.contactCd > 0) f.contactCd--;
  if (f.squash > 0) f.squash--;
  if (f.knockT > 0) f.knockT--;
  if (f.dizzyT > 0) f.dizzyT--;
  if (f.chill > 0) f.chill--;
  if (f.burn) {
    f.burn.t--;
    if (f.burn.t % 30 === 0) world.damageFruit(f, f.burn.dmg, { el: 'fire', dot: true });
    if (f.burn.t <= 0) f.burn = null;
    if (f.dead) return;
  }
  if (f.mods.includes('regen') && world.frame - f.lastHit > 180 && f.hp < f.maxHp) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.004 / 6);
  const p = world.player;
  const dx = p.x - f.x;
  const dy = p.y - f.y;
  const adx = Math.abs(dx);
  const speed = (f.chill > 0 ? 0.6 : 1) * world.diff.fruitSpeed * (f.phase >= 2 ? 1.2 : 1) * (hasMod(f, 'swift') ? 1.3 : 1);

  if (f.frozen > 0 || f.stun > 0) {
    if (f.frozen > 0) f.frozen--;
    if (f.stun > 0) f.stun--;
    f.attacking = false;
    f.vx *= 0.85;
    if (f.flying) { f.vy = Math.min(2, f.vy + 0.15); fly(world, f); } else physics(world, f);
    if (f.stun === 0 && f.frozen === 0 && (f.state === 'stagger' || f.flying)) setState(f, 'idle', 20);
    return;
  }

  // far away and settled: nothing to do until you come near (long levels)
  if (!f.aggro && !f.boss && adx > 640 && (f.grounded || f.flying)) return;
  if (!f.aggro && adx < (f.boss ? 400 : 170) && Math.abs(dy) < 100 && world.player.state !== 'dead') f.aggro = true;
  const ai = f.def.ai || f.type;
  const AI = BEHAVIOUR[ai] || BOSS_AI[ai] || ACT2_AI[ai];
  if (AI) AI(world, f, { p, dx, dy, adx, speed });
  else physics(world, f);
}

function hopper(world, f, { dx, adx, speed }, o) {
  if (f.grounded) f.vx *= 0.75;
  if (f.grounded) {
    f.t--;
    if (f.t <= 0) {
      if (f.aggro) {
        f.facing = Math.sign(dx) || 1;
        f.vy = -o.vy - world.rng.next() * o.vyR;
        f.vx = f.facing * (adx > 20 ? o.vx : o.vx * 0.5) * speed;
        f.t = Math.round((o.t + world.rng.int(0, o.tR)) / speed);
      } else {
        f.vy = -1.6;
        f.t = 70 + world.rng.int(0, 40);
      }
    }
  }
  physics(world, f);
}

const BEHAVIOUR = {
  apple(world, f, ctx) {
    hopper(world, f, ctx, { vy: 3.0, vyR: 0.6, vx: 1.25, t: 34, tR: 18 });
  },

  // Fast, low hops. A twin whose partner was sliced gets faster.
  cherry(world, f, ctx) {
    const angry = f.partnerDead ? 1.35 : 1;
    hopper(world, f, { ...ctx, speed: ctx.speed * angry }, { vy: 2.4, vyR: 0.5, vx: 1.7, t: 20, tR: 12 });
  },

  mini(world, f, ctx) {
    hopper(world, f, ctx, { vy: 2.0, vyR: 1.2, vx: 1.4, t: 16, tR: 20 });
  },

  grape(world, f, ctx) {
    hopper(world, f, ctx, { vy: 2.6, vyR: 0.4, vx: 0.9, t: 42, tR: 20 });
  },

  // Keeps its distance and throws a boomerang peel that comes back.
  banana(world, f, { p, dx, adx, dy, speed }) {
    f.t--;
    f.facing = Math.sign(dx) || f.facing;
    switch (f.state) {
      case 'idle':
      case 'walk': {
        let want = 0;
        if (f.aggro) {
          if (adx < 64) want = -f.facing;
          else if (adx > 130) want = f.facing;
        }
        if (want && f.grounded) {
          // don't walk off ledges
          const ahead = f.x + want * (f.r + 4);
          if (!world.level.solidAt(ahead, f.y + 4) && world.level.tileAt(ahead, f.y + 4) !== 4) want = 0;
        }
        f.vx = want * 0.7 * speed;
        if (f.aggro && adx < 190 && Math.abs(dy) < 90 && f.t <= 0 && f.grounded && p.state !== 'dead') {
          setState(f, 'telegraph', windup(f, 26));
          world.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id });
        }
        break;
      }
      case 'telegraph':
        f.vx = 0;
        if (f.t <= 0) {
          throwPeel(world, f, f.def.peel, 1);
          setState(f, 'reload', 110);
        }
        break;
      case 'reload':
      case 'stagger':
        f.vx *= 0.8;
        if (f.t <= 0) setState(f, 'walk', 10);
        break;
      default:
        setState(f, 'walk', 10);
    }
    physics(world, f);
  },

  // The Lightning Lychee: runs from you, stops for breath, never jumps to its death.
  lychee(world, f, { dx, adx, speed }) {
    f.t--;
    const near = f.aggro && adx < 210;
    if (f.state === 'idle') {
      f.vx *= 0.8;
      if (near && f.t <= 0) { setState(f, 'flee', 200); f.facing = -Math.sign(dx) || 1; world.emit('charge', { x: f.x, y: f.y }); }
    } else {
      f.vx = f.facing * 2.5 * speed;
      if (f.grounded) {
        const L = world.level, ground = (d) => { const x = f.x + f.facing * d; for (let k = 4; k <= 52; k += 16) if (L.solidAt(x, f.y + k) || L.tileAt(x, f.y + k) === 4) return true; return false; };
        if (!ground(14)) {
          // over a short gap, else back the way it came
          if (ground(56) || ground(72)) f.vy = -4.6;
          else { f.facing = -f.facing; f.vx = 0; }
        } else if (f.animT % 34 === 0) f.vy = -2.2;
        if (L.solidAt(f.x + f.facing * 13, f.y - 6)) f.vy = -4.8;
        // cornered against something it cannot clear
        if (Math.abs(f.x - (f.lx ?? -99)) < 0.5 && ++f.stuck > 20) { f.facing = -f.facing; f.stuck = 0; }
        f.lx = f.x;
        f.stuck = f.stuck || 0;
      }
      if (f.t <= 0) setState(f, 'idle', near ? 46 : 20);
    }
    physics(world, f);
  },

  coconut(world, f, { dx, adx, dy, speed }) {
    f.t--;
    switch (f.state) {
      case 'idle':
      case 'walk':
        if (f.aggro) {
          f.facing = Math.sign(dx) || f.facing;
          f.vx = adx > 24 ? f.facing * 0.6 * speed : 0;
          if (adx < 36 && Math.abs(dy) < 28 && f.grounded && f.t <= 0) {
            setState(f, 'windup', windup(f, 28));
            world.emit('windup', { x: f.x, y: f.y - f.r, id: f.id });
          }
        } else f.vx = 0;
        break;
      case 'windup':
        f.vx = 0;
        if (f.t <= 0) {
          setState(f, 'bash', 14);
          f.vx = f.facing * 3.2;
          world.emit('charge', { x: f.x, y: f.y });
        }
        break;
      case 'bash':
        f.vx *= 0.93;
        if (f.t <= 0) setState(f, 'recover', 40);
        break;
      case 'recover':
        f.vx *= 0.8;
        if (f.t <= 0) setState(f, 'walk', 20);
        break;
      case 'stagger':
        f.vx *= 0.85;
        if (f.t <= 0) setState(f, 'walk', 20);
        break;
      default:
        setState(f, 'walk', 0);
    }
    physics(world, f);
  },

  pineapple(world, f, { p, dx, adx, dy }) {
    f.vx *= 0.8;
    f.facing = Math.sign(dx) || f.facing;
    f.t--;
    const inRange = adx < 220 && Math.abs(dy) < 130 && p.state !== 'dead';
    switch (f.state) {
      case 'idle':
        if (f.aggro && inRange && f.t <= 0) {
          setState(f, 'telegraph', windup(f, 32));
          world.emit('telegraph', { x: f.x, y: f.y - f.r, id: f.id });
        }
        break;
      case 'telegraph':
        if (f.t <= 0) {
          const cx = f.x, cy = f.y - f.r;
          const a = Math.atan2(p.y - 11 - cy, p.x - cx);
          for (const da of [-0.22, 0, 0.22]) {
            world.spawnProjectile({ type: 'spike', x: cx, y: cy, vx: Math.cos(a + da) * 2.7, vy: Math.sin(a + da) * 2.7, r: 3, dmg: f.def.spike, owner: 'fruit', pierce: true, life: 160, src: f.id });
          }
          world.emit('spike', { x: cx, y: cy });
          setState(f, 'reload', 115);
        }
        break;
      case 'reload':
      case 'stagger':
        if (f.t <= 0) setState(f, 'idle', 10);
        break;
      default:
        setState(f, 'idle', 10);
    }
    physics(world, f);
  },

  watermelon(world, f, { dx, adx, dy, speed }) {
    f.t--;
    switch (f.state) {
      case 'idle':
      case 'walk':
        if (f.aggro) {
          f.facing = Math.sign(dx) || f.facing;
          f.vx = f.facing * 0.45 * speed;
          if (adx < 135 && adx > 30 && Math.abs(dy) < 26 && f.grounded && f.t <= 0) {
            setState(f, 'windup', windup(f, 42));
            world.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: true });
          }
        } else f.vx = 0;
        break;
      case 'windup':
        f.vx = 0;
        if (f.t <= 0) {
          setState(f, 'charge', 90);
          world.emit('charge', { x: f.x, y: f.y, big: true });
        }
        break;
      case 'charge': {
        f.vx = f.facing * 3.4 * speed;
        const passed = Math.sign(dx) !== f.facing && adx > 70;
        if (f.t <= 0 || passed) setState(f, 'recover', 50);
        break;
      }
      case 'recover':
      case 'dizzy':
      case 'stagger':
        f.vx *= 0.85;
        if (f.t <= 0) setState(f, 'walk', 40);
        break;
      default:
        setState(f, 'walk', 0);
    }
    const hx = physics(world, f);
    if (hx && f.state === 'charge') {
      setState(f, 'dizzy', 90);
      f.vx = -f.facing * 1.5;
      f.vy = -2;
      world.emit('thud', { x: f.x + f.facing * f.r, y: f.y - f.r, big: true });
    }
  },
};

// Boomerang peel: flies out, slows, comes back past the thrower.
export function throwPeel(world, f, dmg, n = 1) {
  const cx = f.x, cy = f.y - f.r;
  const p = world.player;
  const dist = Math.max(40, Math.min(170, Math.abs(p.x - cx)));
  for (let i = 0; i < n; i++) {
    const v0 = 2.4 + dist / 70;
    const ax = (-f.facing * v0 * v0) / (2 * dist) * (1 - i * 0.18);
    const vy = (p.y - 12 - cy) / 60 - 0.3 - i * 0.5;
    world.spawnProjectile({ type: 'peel', x: cx, y: cy, vx: f.facing * v0, vy, ax, ay: -vy / 70, r: 4, dmg, owner: 'fruit', life: 170, src: f.id, spin: 0, passWalls: true });
  }
  world.emit('peel', { x: cx, y: cy });
}
