// Active + passive ability logic. Each active has a cooldown scaled to its
// power; its animation is driven by the 'ability' event and player.cast state
// (see game/render/abilityFx.js).
import { ABILITIES } from '../../data/abilities.js';
import { TS } from './level.js';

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

export function useAbility(world, id, f) {
  const p = world.player;
  const a = world.ab[id];
  const def = ACT[id];
  if (!a || !def) return false;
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
    if (def && def.update) def.update(world, p, c);
    if (c.t >= c.dur) {
      p.state = 'normal';
      p.cast = null;
    }
  }
  // dash-slice damage along the swept path
  if (p.state === 'dash' && p.dash && p.dash.kind === 'dashSlice') {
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
  // timed effects
  const fx = world.fx;
  if (fx.mirror > 0) fx.mirror--;
  if (fx.dim > 0) fx.dim--;
  if (fx.vortex) {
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
}

export { TS };
