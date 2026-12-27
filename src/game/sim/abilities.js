// Active + passive ability logic. Each active has a cooldown scaled to its
// power; its animation is driven by the 'ability' event and player.cast state
// (see game/render/abilityFx.js).
import { ABILITIES } from '../../data/abilities.js';
import { TS } from './level.js';
import { SET_ACT, tickSetPowers, onScreen } from './setPowers.js';

export function cooldownFrames(world, id) {
  const st = world.stats;
  let cd = ABILITIES[id].cd * (1 - st.cdrTotal);
  if (id === 'demonRoar' && st.roarCdr) cd *= 1 - st.roarCdr;
  return Math.round(cd * 60);
}

const ACT = {
  dashSlice: {
    start(w, p, f) {
      const dir = Math.sign(f.moveX) || p.facing;
      p.state = 'dash';
      p.dash = { kind: 'dashSlice', t: 0, dur: 10, vx: dir * 9 * w.stats.dashMult, gravity: false, hit: new Set(), slash: { kills: 0 }, lastX: p.x };
      p.vy = 0;
      p.facing = dir;
      p.inv = Math.max(p.inv, 16);
      if (p.slash) p.slash = null;
      return true;
    },
  },
  shadowstep: {
    start(w, p, f) {
      if (!p.grounded) return false;
      const dir = Math.sign(f.moveX) || -p.facing;
      p.state = 'dash';
      p.dash = { kind: 'shadowstep', t: 0, dur: 9, vx: dir * 7.2 * w.stats.dashMult, gravity: true, lastX: p.x };
      p.inv = Math.max(p.inv, 32);
      return true;
    },
  },
  flameArc: {
    start(w, p) {
      p.state = 'cast';
      p.cast = { id: 'flameArc', t: 0, dur: 16, angle: w.aimAngle(p) };
      w.hitstop(2);
      return true;
    },
    update(w, p, c) {
      if (c.t === 7) {
        const a = c.angle;
        w.spawnProjectile({ type: 'flameArc', x: p.x + Math.cos(a) * 12, y: p.y - 14 + Math.sin(a) * 12, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, angle: a, r: 12, dmg: w.stats.damage * 1.6 + 10, owner: 'player', pierce: true, el: 'fire', life: 70, hitSet: new Set(), passWalls: false });
        w.emit('flameArcFire', { x: p.x, y: p.y - 14, angle: a });
      }
    },
  },
  earthsplitter: {
    start(w, p) {
      p.state = 'cast';
      p.cast = { id: 'earthsplitter', t: 0, dur: 999, phase: 'rise' };
      if (p.grounded) {
        p.vy = -4.4;
        p.grounded = false;
      }
      return true;
    },
    update(w, p, c) {
      if (c.phase === 'rise' && (p.vy >= -0.5 || c.t > 30)) {
        c.phase = 'fall';
        p.vy = 7;
      }
      if (c.phase === 'fall') p.vy = Math.max(p.vy, 6);
      if (c.phase === 'fall' && p.grounded) {
        const dmg = w.stats.damage * 1.5 + 8;
        for (const dir of [-1, 1]) {
          w.spawnProjectile({ type: 'quake', x: p.x + dir * 8, y: p.y - 6, vx: dir * 4.2, vy: 0, r: 7, h: 14, dmg, owner: 'player', life: 34, ground: true, pierce: true, hitSet: new Set() });
        }
        for (const fr of w.fruits) {
          if (fr.dead) continue;
          if (Math.abs(fr.x - p.x) < 30 && Math.abs(fr.y - p.y) < 30) w.damageFruit(fr, dmg, { kb: { angle: -Math.PI / 2, power: 3 } });
        }
        w.emit('quake', { x: p.x, y: p.y });
        w.hitstop(4);
        c.t = c.dur;
      }
    },
  },
  mirrorGuard: {
    start(w, p) {
      w.fx.mirror = 180;
      p.state = 'cast';
      p.cast = { id: 'mirrorGuard', t: 0, dur: 8 };
      return true;
    },
  },
  demonRoar: {
    start(w, p) {
      p.state = 'cast';
      p.cast = { id: 'demonRoar', t: 0, dur: 18 };
      return true;
    },
    update(w, p, c) {
      if (c.t !== 6) return;
      for (const fr of w.fruits) {
        if (fr.dead) continue;
        const d = Math.hypot(fr.x - p.x, fr.y - fr.r - (p.y - 12));
        if (d > 104 + fr.r) continue;
        fr.stun = Math.round(120 * (fr.boss ? 0.35 : 1) * (1 - 0));
        fr.state = 'stagger';
        fr.attacking = false;
        fr.vx = Math.sign(fr.x - p.x) * (fr.boss ? 0.5 : 2.5);
        fr.vy = fr.boss ? 0 : -2;
        fr.barT = Math.max(fr.barT, 120);
      }
      for (const pr of w.projectiles) {
        if (pr.owner === 'fruit' && Math.hypot(pr.x - p.x, pr.y - p.y) < 120) {
          pr.dead = true;
          w.emit('deflect', { x: pr.x, y: pr.y });
        }
      }
      w.emit('roar', { x: p.x, y: p.y - 12 });
      w.hitstop(5);
    },
  },
  stormDraw: {
    start(w, p) {
      p.state = 'cast';
      p.cast = { id: 'stormDraw', t: 0, dur: 32, dir: p.facing };
      w.fx.dim = 32;
      return true;
    },
    update(w, p, c) {
      if (c.t !== 22) return;
      const y = p.y - 12;
      const cam = w.camera;
      const x0 = p.x, x1 = c.dir > 0 ? cam.x + cam.w + 8 : cam.x - 8;
      const lo = Math.min(x0, x1), hi = Math.max(x0, x1);
      const dmg = w.stats.damage * 3 + 12;
      for (const fr of w.fruits) {
        if (fr.dead) continue;
        const cy = fr.y - fr.r;
        if (fr.x < lo - fr.r || fr.x > hi + fr.r || Math.abs(cy - y) > 18 + fr.r) continue;
        w.damageFruit(fr, dmg, { el: 'shock', crit: true, cut: { angle: 0, offset: cy - y }, kb: { angle: c.dir > 0 ? 0 : Math.PI, power: 2 } });
      }
      w.emit('storm', { x0, x1, y });
      w.hitstop(7);
    },
  },
  kunaiFan: {
    start(w, p) {
      p.state = 'cast';
      p.cast = { id: 'kunaiFan', t: 0, dur: 10, angle: w.aimAngle(p) };
      return true;
    },
    update(w, p, c) {
      if (c.t !== 3) return;
      for (let i = -2; i <= 2; i++) {
        const a = c.angle + i * 0.16;
        w.spawnProjectile({ type: 'kunai', x: p.x + Math.cos(a) * 8, y: p.y - 13 + Math.sin(a) * 8, vx: Math.cos(a) * 6.5, vy: Math.sin(a) * 6.5, angle: a, r: 3, dmg: w.stats.damage * 0.55 + 3, owner: 'player', life: 40, hitSet: new Set() });
      }
      w.emit('kunai', { x: p.x, y: p.y - 13 });
    },
  },
  echoStep: {
    start(w, p) {
      const dir = -p.facing;
      w.fx.echoes.push({ x: p.x, y: p.y, t: 26, facing: p.facing });
      p.vx = dir * 4.2;
      p.vy = p.grounded ? -2.6 : Math.min(p.vy, -1.5);
      p.grounded = false;
      p.inv = Math.max(p.inv, 22);
      if (p.slash) p.slash = null;
      w.emit('echoStep', { x: p.x, y: p.y, facing: p.facing });
      return true;
    },
  },
  tidalCut: {
    start(w, p) {
      p.state = 'cast';
      p.cast = { id: 'tidalCut', t: 0, dur: 14, dir: p.facing };
      return true;
    },
    update(w, p, c) {
      if (c.t !== 6) return;
      w.spawnProjectile({ type: 'tide', x: p.x + c.dir * 10, y: p.y - 8, vx: c.dir * 3.6, vy: 0, r: 9, h: 16, dmg: w.stats.damage * 1.2 + 6, owner: 'player', life: 60, ground: true, pierce: true, hitSet: new Set(), kbPower: 4.5 });
      w.emit('tide', { x: p.x, y: p.y, dir: c.dir });
    },
  },
  chainLightning: {
    start(w, p) {
      const near = w.fruits.filter((f) => !f.dead && Math.hypot(f.x - p.x, f.y - f.r - (p.y - 12)) < 150);
      if (!near.length) return false;
      p.state = 'cast';
      p.cast = { id: 'chainLightning', t: 0, dur: 12 };
      return true;
    },
    update(w, p, c) {
      if (c.t !== 4) return;
      const dmg = w.stats.damage * 1.4 + 8;
      const hit = new Set();
      let from = { x: p.x, y: p.y - 14 };
      const pts = [from];
      for (let k = 0; k < 5; k++) {
        let best = null, bd = k === 0 ? 150 : 80;
        for (const f of w.fruits) {
          if (f.dead || hit.has(f.id)) continue;
          const d = Math.hypot(f.x - from.x, f.y - f.r - from.y);
          if (d < bd) { bd = d; best = f; }
        }
        if (!best) break;
        hit.add(best.id);
        from = { x: best.x, y: best.y - best.r };
        pts.push(from);
        w.damageFruit(best, dmg * (1 - k * 0.12), { el: 'shock', kb: { angle: -Math.PI / 2, power: 0.8 } });
      }
      for (let i = 1; i < pts.length; i++) w.emit('chain', { x0: pts[i - 1].x, y0: pts[i - 1].y, x1: pts[i].x, y1: pts[i].y });
      w.hitstop(3);
    },
  },
  magmaBurst: {
    start(w, p) {
      p.state = 'cast';
      p.cast = { id: 'magmaBurst', t: 0, dur: 18 };
      return true;
    },
    update(w, p, c) {
      if (c.t !== 8) return;
      const dmg = w.stats.damage * 1.6 + 10;
      for (const f of w.fruits) {
        if (f.dead) continue;
        const d = Math.hypot(f.x - p.x, f.y - f.r - (p.y - 10));
        if (d > 52 + f.r) continue;
        w.damageFruit(f, dmg, { el: 'fire', kb: { angle: Math.atan2(f.y - f.r - p.y, f.x - p.x), power: 2.5 } });
        if (!f.dead && !f.def.fireproof) f.burn = { t: 121, dmg: 3 };
      }
      for (const pr of w.projectiles) if (pr.owner === 'fruit' && Math.hypot(pr.x - p.x, pr.y - p.y) < 52) pr.dead = true;
      w.emit('magma', { x: p.x, y: p.y - 6 });
      w.hitstop(5);
    },
  },
  whirlwind: {
    start(w, p) {
      w.fx.whirl = { t: 60, hit: new Map() };
      w.emit('whirl', { x: p.x, y: p.y });
      return true;
    },
  },
  frostNova: {
    start(w, p) {
      p.state = 'cast';
      p.cast = { id: 'frostNova', t: 0, dur: 16 };
      return true;
    },
    update(w, p, c) {
      if (c.t !== 6) return;
      const dmg = w.stats.damage * 1.3 + 8;
      for (const f of w.fruits) {
        if (f.dead) continue;
        const d = Math.hypot(f.x - p.x, f.y - f.r - (p.y - 10));
        if (d > 64 + f.r) continue;
        w.damageFruit(f, dmg, { el: 'frost', kb: { angle: Math.atan2(f.y - f.r - p.y, f.x - p.x), power: 1.2 } });
        if (!f.dead) {
          f.chill = 180;
          if (!f.boss) { f.frozen = 120; w.emit('freeze', { x: f.x, y: f.y - f.r, r: f.r }); }
          else f.stun = Math.max(f.stun || 0, 30);
        }
      }
      w.emit('frostNova', { x: p.x, y: p.y - 10 });
      w.hitstop(4);
    },
  },
  thunderDrum: {
    start(w, p) {
      if (!w.fruits.some((f) => !f.dead && Math.hypot(f.x - p.x, f.y - p.y) < 220)) return false;
      w.fx.drum = { t: 0, n: 5 };
      p.state = 'cast';
      p.cast = { id: 'thunderDrum', t: 0, dur: 14 };
      return true;
    },
  },
  spiritBlades: {
    start(w, p) {
      w.fx.blades = { t: 360, a: 0, hit: new Map() };
      w.emit('spiritBlades', { x: p.x, y: p.y - 12 });
      return true;
    },
  },
  solarFlare: {
    start(w, p) {
      p.state = 'cast';
      p.cast = { id: 'solarFlare', t: 0, dur: 20 };
      return true;
    },
    update(w, p, c) {
      if (c.t !== 10) return;
      const cam = w.camera;
      const dmg = w.stats.damage * 1.2 + 10;
      for (const f of w.fruits) {
        if (f.dead || !onScreen(w, f)) continue;
        w.damageFruit(f, dmg, { el: 'fire' });
        if (!f.dead) {
          f.stun = Math.max(f.stun || 0, f.boss ? 40 : 120);
          if (!f.def.fireproof) f.burn = { t: 151, dmg: 4 };
        }
      }
      for (const pr of w.projectiles) if (pr.owner === 'fruit' && pr.x > cam.x && pr.x < cam.x + cam.w) pr.dead = true;
      w.emit('solarFlare', { x: p.x, y: p.y - 20 });
      w.hitstop(6);
    },
  },
  // Time stops: fruit and their projectiles freeze while the samurai cuts
  // every fruit on screen, one after another.
  thousandCuts: {
    start(w, p) {
      if (!w.fruits.some((f) => !f.dead && onScreen(w, f))) return false;
      w.fx.timestop = { t: 96, n: 0 };
      p.inv = Math.max(p.inv, 110);
      w.emit('timestop', { x: p.x, y: p.y - 14 });
      return true;
    },
  },
  blossomStorm: {
    start(w, p) {
      const a = w.aimAngle(p);
      const tx = p.x + Math.cos(a) * 70, ty = p.y - 20 + Math.sin(a) * 40;
      w.fx.vortex = { x: tx, y: ty, t: 180 };
      p.state = 'cast';
      p.cast = { id: 'blossomStorm', t: 0, dur: 10 };
      return true;
    },
  },
};

Object.assign(ACT, SET_ACT);

export function useAbility(world, id, f) {
  const p = world.player;
  const a = world.ab[id];
  const def = ACT[id];
  if (!a || !def) return false;
  if (world.cheat.noCd) a.cd = 0;
  if (a.cd > 0 || p.state === 'dead' || p.state === 'mantle' || p.state === 'dash' || p.state === 'cast' || p.state === 'climb') {
    world.emit('denied', { id });
    return false;
  }
  if (p.state === 'slide') p.state = 'normal';
  if (!def.start(world, p, f)) {
    world.emit('denied', { id });
    return false;
  }
  a.cd = a.max = cooldownFrames(world, id);
  world.run.abilities++;
  world.emit('ability', { id, x: p.x, y: p.y, facing: p.facing });
  return true;
}

export function tickAbilities(world) {
  const p = world.player;
  const st = world.stats;
  const moving = Math.abs(p.vx) > 0.6;
  const rate = st.passives.includes('windHaori') && moving ? 1.25 : 1;
  for (const id in world.ab) {
    const a = world.ab[id];
    if (a.cd > 0) {
      a.cd = Math.max(0, a.cd - rate);
      if (a.cd === 0) world.emit('ready', { id });
    }
  }
  // cast states
  if (p.state === 'cast' && p.cast) {
    const c = p.cast;
    c.t++;
    const def = ACT[c.id];
    world.powerSrc = c.id;
    if (def && def.update) def.update(world, p, c);
    world.powerSrc = null;
    if (c.t >= c.dur) {
      p.state = 'normal';
      p.cast = null;
    }
  }
  // dash-slice damage along the swept path
  if (p.state === 'dash' && p.dash && p.dash.kind === 'dashSlice') {
    world.powerSrc = 'dashSlice';
    const d = p.dash;
    const lo = Math.min(d.lastX, p.x) - 8, hi = Math.max(d.lastX, p.x) + 8;
    for (const fr of world.fruits) {
      if (fr.dead || d.hit.has(fr.id)) continue;
      if (fr.x + fr.r < lo || fr.x - fr.r > hi) continue;
      const cy = fr.y - fr.r;
      if (Math.abs(cy - (p.y - 11)) > fr.r + 12) continue;
      d.hit.add(fr.id);
      world.damageFruit(fr, st.damage * 1.3, { el: st.el, cut: { angle: 0, offset: cy - (p.y - 11) }, kb: { angle: Math.sign(d.vx) > 0 ? 0 : Math.PI, power: 1.5 }, slash: d.slash, ignoreShield: true });
    }
    d.lastX = p.x;
    if (d.t + 1 >= d.dur && d.slash.kills >= 3) world.multiCut(d.slash.kills);
  }
  world.powerSrc = null;
  // timed effects
  const fx = world.fx;
  if (fx.mirror > 0) fx.mirror--;
  if (fx.dim > 0) fx.dim--;
  if (fx.vortex) {
    world.powerSrc = 'blossomStorm';
    const v = fx.vortex;
    v.t--;
    for (const fr of world.fruits) {
      if (fr.dead) continue;
      const dx = v.x - fr.x, dy = v.y - (fr.y - fr.r);
      const d = Math.hypot(dx, dy);
      if (d > 96) continue;
      const pull = fr.boss ? 0.05 : 0.35;
      fr.vx += (dx / (d || 1)) * pull;
      if (!fr.boss) fr.vy += (dy / (d || 1)) * pull - 0.25;
      fr.vx = Math.max(-3, Math.min(3, fr.vx));
      if (v.t % 15 === 0 && d < 44) world.damageFruit(fr, 4 + st.damage * 0.3, { cut: { angle: v.t * 0.3, offset: 0 } });
    }
    if (v.t <= 0) fx.vortex = null;
  }
  // Echo Step: the echo left behind slashes after a beat
  if (fx.echoes.length) {
    world.powerSrc = 'echoStep';
    for (const e of fx.echoes) {
      e.t--;
      if (e.t !== 0) continue;
      for (const fr of world.fruits) {
        if (fr.dead || Math.hypot(fr.x - e.x, fr.y - fr.r - (e.y - 12)) > 34 + fr.r) continue;
        world.damageFruit(fr, st.damage * 1.5 + 6, { cut: { angle: 0, offset: 0 }, kb: { angle: e.facing > 0 ? 0 : Math.PI, power: 2 } });
      }
      world.emit('echoSlash', { x: e.x, y: e.y - 12, facing: e.facing });
    }
    fx.echoes = fx.echoes.filter((e) => e.t > 0);
  }
  // Whirlwind: a spinning cut around the samurai every 8 frames
  if (fx.whirl) {
    world.powerSrc = 'whirlwind';
    const wh = fx.whirl;
    wh.t--;
    if (wh.t % 8 === 0) {
      for (const fr of world.fruits) {
        if (fr.dead || Math.hypot(fr.x - p.x, fr.y - fr.r - (p.y - 12)) > 30 + fr.r) continue;
        world.damageFruit(fr, st.damage * 0.45 + 2, { cut: { angle: wh.t * 0.7, offset: 0 }, kb: { angle: Math.atan2(fr.y - p.y, fr.x - p.x), power: 0.8 } });
      }
    }
    if (wh.t <= 0 || p.state === 'dead') fx.whirl = null;
  }
  // Thunder Drum: a bolt every 8 frames on the nearest fruit
  if (fx.drum) {
    world.powerSrc = 'thunderDrum';
    const d = fx.drum;
    d.t++;
    if (d.t % 8 === 1) {
      let best = null, bd = 220;
      for (const fr of world.fruits) {
        if (fr.dead) continue;
        const dd = Math.hypot(fr.x - p.x, fr.y - p.y);
        if (dd < bd) { bd = dd; best = fr; }
      }
      if (best) {
        world.damageFruit(best, st.damage * 0.9 + 6, { el: 'shock', kb: { angle: -Math.PI / 2, power: 0.6 } });
        world.emit('playerBolt', { x: best.x, y: best.y, top: best.y - 140 });
      }
      if (--d.n <= 0 || !best) fx.drum = null;
    }
  }
  // Spirit Blades: three blades orbit the samurai
  if (fx.blades) {
    world.powerSrc = 'spiritBlades';
    const b = fx.blades;
    b.t--;
    b.a += 0.14;
    for (let i = 0; i < 3; i++) {
      const a = b.a + (i * Math.PI * 2) / 3;
      const bx = p.x + Math.cos(a) * 26, by = p.y - 12 + Math.sin(a) * 18;
      for (const fr of world.fruits) {
        if (fr.dead || Math.hypot(fr.x - bx, fr.y - fr.r - by) > fr.r + 6) continue;
        if (world.frame - (b.hit.get(fr.id) || -99) < 14) continue;
        b.hit.set(fr.id, world.frame);
        world.damageFruit(fr, st.damage * 0.55 + 3, { cut: { angle: a, offset: 0 }, kb: { angle: a, power: 0.6 } });
      }
      for (const pr of world.projectiles) if (pr.owner === 'fruit' && !pr.dead && Math.hypot(pr.x - bx, pr.y - by) < 8 + (pr.r || 3) && pr.type !== 'bolt' && pr.type !== 'tendril') pr.dead = true;
    }
    if (b.t <= 0 || p.state === 'dead') fx.blades = null;
  }
  // Thousand Cuts: every 6 frames of stopped time, a cut lands on screen
  if (fx.timestop) {
    world.powerSrc = 'thousandCuts';
    const ts = fx.timestop;
    ts.t--;
    if (ts.t % 6 === 0 && ts.t > 8) {
      const live = world.fruits.filter((fr) => !fr.dead && onScreen(world, fr));
      if (live.length) {
        const fr = live[ts.n++ % live.length];
        world.damageFruit(fr, st.damage * (fr.boss ? 1.1 : 1.6) + 6, { cut: { angle: world.rng.range(0, Math.PI), offset: 0 }, crit: true });
        world.emit('cutFlash', { x: fr.x, y: fr.y - fr.r, r: fr.r, n: ts.n });
      }
    }
    if (ts.t <= 0) { fx.timestop = null; world.emit('timeResume', { x: p.x, y: p.y }); }
  }
  world.powerSrc = null;
  tickSetPowers(world);
  // Heart of the Grove: 1 HP every 2 s
  if (st.passives.includes('heartCharm') && world.frame % 120 === 0 && p.hp < p.maxHp && p.hp > 0) p.hp++;
  if (p.sunT > 0) p.sunT--;
  // passive: ember trail
  if (st.passives.includes('emberTrail')) {
    if (p.grounded && Math.abs(p.vx) > 1.2 && world.frame % 6 === 0) fx.embers.push({ x: p.x, y: p.y, t: 90 });
    for (const e of fx.embers) {
      e.t--;
      if (e.t % 20 !== 0) continue;
      for (const fr of world.fruits) {
        if (!fr.dead && Math.abs(fr.x - e.x) < fr.r + 6 && Math.abs(fr.y - e.y) < 8 && !fr.burn) fr.burn = { t: 61, dmg: 2 };
      }
    }
    fx.embers = fx.embers.filter((e) => e.t > 0);
  }
  if (p.ironbarkT > 0) p.ironbarkT--;
  if (p.counterT > 0) p.counterT--;
}

export { TS };
