// Set powers: the right-click power each finished set lends while it is worn.
// 26 powers are built from a few shared effects (burst, line, rain, seek, chain,
// dash, dome, pull) with their own numbers. Running effects live in
// world.fx.powers; render/setPowerFx.js draws them from the same objects.
// Everything takes the player `p` who fired it, so a second one can be added.
import { TS } from './level.js';

export function onScreen(w, f) {
  const c = w.camera;
  return f.x > c.x - 8 && f.x < c.x + c.w + 8 && f.y > c.y - 8 && f.y < c.y + c.h + 40;
}

const cyOf = (f) => f.y - f.r;
const live = (w, test) => w.fruits.filter((f) => !f.dead && test(f));
const within = (w, x, y, r) => live(w, (f) => Math.hypot(f.x - x, cyOf(f) - y) <= r + f.r);

// Floor under (or just above) a point; null over a pit.
export function floorAt(w, x, y, down = 72, up = 28) {
  const L = w.level;
  const tx = Math.floor(x / TS);
  for (let ty = Math.floor((y - up) / TS); ty <= Math.floor((y + down) / TS); ty++) {
    const t = L.tile(tx, ty);
    if ((L.solid(tx, ty) || L.plat(t, tx)) && !L.solid(tx, ty - 1)) return ty * TS;
  }
  return null;
}

// One hit of a set power. o: el, flat, angle (of the cut), kb [angle, power],
// stun / freeze (frames; bosses shrug most of it off), burn.
function strike(w, id, f, mult, o = {}) {
  if (f.dead) return;
  const kb = o.kb ? { angle: o.kb[0], power: o.kb[1] } : null;
  w.damageFruit(f, w.stats.damage * mult + (o.flat ?? 4), { el: o.el || null, power: id, crit: !!o.crit, cut: { angle: o.angle ?? w.rng.range(-0.7, 0.7), offset: 0 }, kb });
  if (f.dead) return;
  if (o.stun) {
    f.stun = Math.max(f.stun || 0, Math.round(o.stun * (f.boss ? 0.25 : 1)));
    f.attacking = false;
  }
  if (o.freeze) {
    f.chill = Math.max(f.chill, o.freeze + 60);
    if (f.boss) f.stun = Math.max(f.stun || 0, 24);
    else {
      f.frozen = Math.max(f.frozen, o.freeze);
      w.emit('freeze', { x: f.x, y: cyOf(f), r: f.r });
    }
  }
  if (o.burn && !f.def.fireproof) f.burn = { t: 121, dmg: o.burn };
  if (o.lift && !f.boss) f.vy = Math.min(f.vy, -o.lift);
}

const clearShots = (w, x, y, r) => {
  for (const pr of w.projectiles) {
    if (pr.dead || pr.owner !== 'fruit' || Math.hypot(pr.x - x, pr.y - y) > r) continue;
    pr.dead = true;
    w.emit('deflect', { x: pr.x, y: pr.y });
  }
};
const away = (f, x) => (f.x >= x ? -0.5 : Math.PI + 0.5);

// ---------------- shared effects ----------------
// Each effect: { kind, id, p, t, ... }. Returning false from its tick ends it.
const add = (w, p, kind, id, o) => {
  const e = { kind, id, p, t: 0, ...o };
  w.fx.powers.push(e);
  return e;
};

const TICK = {
  // A ring running out from a point; each fruit is hit as it passes.
  burst(w, e) {
    const r = e.r * Math.min(1, e.t / e.grow);
    for (const f of within(w, e.x, e.y, r)) {
      if (e.hit.has(f.id)) continue;
      e.hit.add(f.id);
      strike(w, e.id, f, e.mult, { ...e.o, kb: [away(f, e.x), e.kb ?? 1.6] });
    }
    if (e.shots) clearShots(w, e.x, e.y, r);
    return e.t < e.grow + (e.linger || 14);
  },
  // Something running along the ground (or through the air) in one direction.
  line(w, e) {
    if (e.wait > 0) { e.wait--; e.t = 0; return true; }
    if (e.t <= e.dur && !e.stopped) {
      const nx = e.x + e.dir * e.v;
      if (!e.air) {
        const gy = floorAt(w, nx, e.y);
        if (gy == null || w.level.solidAt(nx, gy - 10)) e.stopped = true;
        else e.y = gy;
      }
      if (!e.stopped) e.x = nx;
      if (Math.abs(e.x - e.lastX) >= e.every) {
        e.lastX = e.x;
        e.marks.push({ x: e.x, y: e.y, t: 0 });
      }
      for (const f of live(w, (g) => Math.abs(g.x - e.x) < g.r + e.w && g.y - g.r * 2 < e.y + 6 && g.y > e.y - e.h)) {
        if (e.carry && !f.boss && !f.dead && e.hit.has(f.id)) f.vx = e.dir * e.v * 0.9;
        if (e.hit.has(f.id)) continue;
        e.hit.add(f.id);
        strike(w, e.id, f, e.mult, { ...e.o, kb: [e.dir > 0 ? -0.6 : Math.PI + 0.6, e.kb ?? 1.6] });
      }
      if (e.shots) clearShots(w, e.x, e.y - e.h / 2, e.h * 0.7);
    }
    for (const m of e.marks) m.t++;
    return e.t < e.dur + e.linger && !(e.stopped && e.marks.every((m) => m.t > e.linger));
  },
  // Things falling on (or bursting over) the fruit on screen.
  rain(w, e) {
    if (e.t % e.every === 1 && e.n < e.count) {
      const all = live(w, (f) => onScreen(w, f));
      const f = all.length ? all[e.n % all.length] : null;
      const cam = w.camera;
      const x = f ? f.x : cam.x + cam.w * w.rng.range(0.15, 0.85);
      const y = f ? cyOf(f) : (floorAt(w, x, e.p.y, 90, 90) ?? e.p.y) - 8;
      e.drops.push({ x, y, t: 0, id: f ? f.id : null, sx: x + w.rng.range(-50, 50), k: e.n });
      e.n++;
    }
    for (const d of e.drops) {
      d.t++;
      if (d.t !== e.fall) continue;
      const f = d.id != null ? w.fruits.find((g) => g.id === d.id && !g.dead) : null;
      if (f) { d.x = f.x; d.y = cyOf(f); } // it follows its target down
      for (const g of within(w, d.x, d.y, e.r)) strike(w, e.id, g, e.mult, { ...e.o, kb: [away(g, d.x), 1.2] });
      w.emit('setHit', { id: e.id, x: d.x, y: d.y, r: e.r, k: d.k });
    }
    e.drops = e.drops.filter((d) => d.t < e.fall + 12);
    return e.n < e.count || e.drops.length > 0;
  },
  // Small spirits that hunt fruit down.
  seek(w, e) {
    for (const s of e.list) {
      if (s.done) continue;
      s.t++;
      if (s.t < s.wait) {
        // circle the samurai first
        s.a += 0.16;
        s.x = e.p.x + Math.cos(s.a) * 20;
        s.y = e.p.y - 16 + Math.sin(s.a) * 12;
        continue;
      }
      let f = w.fruits.find((g) => g.id === s.target && !g.dead);
      if (!f) {
        // share the targets out: the nearest one fewest are after
        let best = 1e9;
        for (const g of live(w, (q) => onScreen(w, q))) {
          const n = e.list.filter((o) => !o.done && o.target === g.id).length;
          const d = Math.hypot(g.x - s.x, cyOf(g) - s.y) + n * 60;
          if (d < best) { best = d; f = g; }
        }
        s.target = f ? f.id : null;
      }
      if (f) {
        const a = Math.atan2(cyOf(f) - s.y, f.x - s.x);
        s.vx += Math.cos(a) * 0.55;
        s.vy += Math.sin(a) * 0.55;
      } else s.vy -= 0.04;
      const v = Math.hypot(s.vx, s.vy) || 1;
      if (v > e.v) { s.vx *= e.v / v; s.vy *= e.v / v; }
      s.x += s.vx;
      s.y += s.vy;
      if (f && Math.hypot(f.x - s.x, cyOf(f) - s.y) < f.r + 5) {
        s.done = true;
        strike(w, e.id, f, e.mult, { ...e.o, angle: Math.atan2(s.vy, s.vx), kb: [Math.atan2(s.vy, s.vx), 0.8] });
        if (e.heal) w.heal(e.heal);
        w.emit('setHit', { id: e.id, x: s.x, y: s.y, r: 10 });
      } else if (s.t > e.life) s.done = true;
    }
    return e.list.some((s) => !s.done);
  },
  // Cuts (or leaps) from fruit to fruit.
  chain(w, e) {
    if (e.t % e.every !== 1) return e.n < e.count || e.t < e.end;
    const pool = within(w, e.p.x, e.p.y - 12, e.r);
    if (e.n >= e.count || !pool.length) { e.n = e.count; e.end = Math.min(e.end, e.t + 12); return true; }
    // least often cut first, then the nearest to the last one
    pool.sort((a, b) => (e.hits.get(a.id) || 0) - (e.hits.get(b.id) || 0) || Math.abs(a.x - e.x) - Math.abs(b.x - e.x));
    const f = pool[0];
    e.hits.set(f.id, (e.hits.get(f.id) || 0) + 1);
    e.prev = { x: e.x, y: e.y };
    const side = f.x >= e.x ? 1 : -1;
    e.x = f.x;
    e.y = f.y;
    e.side = side;
    e.jumpT = 0;
    e.n++;
    strike(w, e.id, f, e.mult, { ...e.o, angle: e.n % 2 ? 0.6 : -0.6, kb: [side > 0 ? -0.8 : Math.PI + 0.8, 0.7] });
    w.emit('setHit', { id: e.id, x: f.x, y: cyOf(f), r: f.r, side });
    return true;
  },
  // Damage along a dash the player is making.
  dashcut(w, e) {
    const p = e.p;
    const lo = Math.min(e.lastX, p.x) - 10, hi = Math.max(e.lastX, p.x) + 10;
    for (const f of live(w, (g) => g.x + g.r > lo && g.x - g.r < hi && Math.abs(cyOf(g) - (p.y - 12)) < g.r + 16)) {
      if (e.hit.has(f.id)) continue;
      e.hit.add(f.id);
      strike(w, e.id, f, e.mult, { ...e.o, angle: 0, kb: [e.dir > 0 ? -0.4 : Math.PI + 0.4, 1.6] });
    }
    e.lastX = p.x;
    if (p.state === 'dash' && p.dash === e.dash) return true;
    if (e.after) e.after(w, p, e);
    return false;
  },
  // A dome around the player: shots bounce back (world.fx.mirror does that).
  dome(w, e) {
    if (e.p.state === 'dead') { w.fx.mirror = 0; return false; }
    if (e.t < e.dur) return true;
    burst(w, e.p, e.id, e.p.x, e.p.y - 12, { r: 70, mult: e.mult, o: { stun: 50 }, kb: 3 });
    return false;
  },
  // Fruit nearby are held, then the crystal shatters.
  prison(w, e) {
    for (const id of e.ids) {
      const f = w.fruits.find((g) => g.id === id && !g.dead);
      if (!f) continue;
      if (!f.boss) { f.vx = 0; if (f.flying) f.vy = 0; }
      if (e.t === e.dur) {
        strike(w, e.id, f, e.mult, { ...e.o, kb: [away(f, e.p.x), 2] });
        w.emit('setHit', { id: e.id, x: f.x, y: cyOf(f), r: f.r });
      }
    }
    return e.t < e.dur;
  },
  // A rolling tornado that lifts fruit, then lets them drop.
  gale(w, e) {
    const gy = floorAt(w, e.x + e.dir * 1.1, e.y);
    if (gy != null && !w.level.solidAt(e.x + e.dir * 1.1, gy - 10)) { e.x += e.dir * 1.1; e.y = gy; }
    for (const f of live(w, (g) => Math.abs(g.x - e.x) < 70 + g.r && Math.abs(g.y - e.y) < 90)) {
      if (!f.boss) {
        const a = e.t * 0.25 + f.id;
        f.vx = (e.x + Math.cos(a) * 24 - f.x) * 0.16;
        f.vy = (e.y - 44 + Math.sin(a) * 14 - f.y) * 0.12;
        f.attacking = false;
        f.stun = Math.max(f.stun || 0, 4);
      }
      if (e.t % 16 === 0) strike(w, e.id, f, 0.35, { flat: 2 });
      if (e.t === e.dur) {
        if (!f.boss) f.vy = 5;
        strike(w, e.id, f, 1.3, { stun: 60 });
      }
    }
    clearShots(w, e.x, e.y - 40, 46);
    return e.t < e.dur;
  },
  // Pulses around a player who can still move.
  aura(w, e) {
    if (e.p.state === 'dead') return false;
    if (e.t % e.every === 0) {
      for (const f of within(w, e.p.x, e.p.y - 8, e.r)) strike(w, e.id, f, e.mult, { ...e.o, kb: [away(f, e.p.x), 1.8] });
      w.emit('setHit', { id: e.id, x: e.p.x, y: e.p.y, r: e.r, pulse: true });
    }
    return e.t < e.dur;
  },
  // Flames dropped while running; they go off together at the end.
  trail(w, e) {
    const p = e.p;
    if (p.state === 'dead') return false;
    const last = e.spots[e.spots.length - 1];
    if (e.t < e.dur && (!last || Math.hypot(last.x - p.x, last.y - p.y) > 13) && e.spots.length < 40) e.spots.push({ x: p.x, y: p.y });
    if (e.t < e.dur && e.t % 20 === 0) {
      for (const f of live(w, (g) => e.spots.some((s) => Math.abs(s.x - g.x) < g.r + 7 && Math.abs(s.y - g.y) < 16))) strike(w, e.id, f, 0.25, { el: 'fire', flat: 2, burn: 2 });
    }
    if (e.t === e.dur) {
      for (const f of live(w, (g) => e.spots.some((s) => Math.hypot(s.x - g.x, s.y - 8 - cyOf(g)) < g.r + 24))) strike(w, e.id, f, 2, { el: 'fire', burn: 4, kb: [-Math.PI / 2, 2.4] });
      w.emit('setBoom', { id: e.id, spots: e.spots.filter((_, i) => i % 2 === 0) });
      w.hitstop(4);
    }
    return e.t < e.dur + 8;
  },
  // A spike of ice (or light) standing on a spot for a moment.
  pillar(w, e) {
    if (e.t === e.at) {
      for (const f of live(w, (g) => Math.abs(g.x - e.x) < g.r + e.w && g.y > e.y - e.h && g.y - g.r * 2 < e.y + 8)) strike(w, e.id, f, e.mult, { ...e.o, kb: [-Math.PI / 2, 3], lift: 4 });
      for (const f of live(w, (g) => Math.abs(g.x - e.x) < g.r + e.w + 34 && Math.abs(g.y - e.y) < 40)) if (!f.boss) { f.frozen = Math.max(f.frozen, 60); f.chill = Math.max(f.chill, 120); }
      w.emit('setHit', { id: e.id, x: e.x, y: e.y, r: e.w });
      w.hitstop(4);
    }
    return e.t < e.dur;
  },
  // Light over the whole screen, hitting everything in pulses.
  gate(w, e) {
    if (e.t % 14 === 6) {
      for (const f of live(w, (g) => onScreen(w, g))) strike(w, e.id, f, 0.75, { stun: 30, angle: Math.PI / 2 });
      const c = w.camera;
      for (const pr of w.projectiles) if (pr.owner === 'fruit' && pr.x > c.x && pr.x < c.x + c.w) pr.dead = true;
    }
    return e.t < e.dur;
  },
  // Trees that stay up: they stop shots and push fruit back.
  wall(w, e) {
    for (const x of e.xs) {
      if (e.t === 6) for (const f of live(w, (g) => Math.abs(g.x - x.x) < g.r + 14 && Math.abs(g.y - x.y) < 56)) {
        if (e.hit.has(f.id)) continue;
        e.hit.add(f.id);
        strike(w, e.id, f, e.mult, { stun: 60, kb: [away(f, e.p.x), 3], lift: 3 });
      }
      if (e.t > 6) {
        for (const pr of w.projectiles) {
          if (pr.dead || pr.owner !== 'fruit' || Math.abs(pr.x - x.x) > 9 || pr.y > x.y || pr.y < x.y - 60) continue;
          pr.dead = true;
          w.emit('deflect', { x: pr.x, y: pr.y });
        }
        for (const f of live(w, (g) => !g.boss && Math.abs(g.x - x.x) < g.r + 6 && g.y > x.y - 50 && g.y < x.y + 8)) f.vx = Math.sign(f.x - x.x || 1) * 1.6;
      }
    }
    return e.t < e.dur;
  },
};

// Ghosts of the last five cuts, one after another (Zanshin).
Object.assign(TICK, {
  ghosts(w, e) {
    const k = Math.floor(e.t / e.every);
    if (e.t % e.every === 1 && k < e.cuts.length) {
      const c = e.cuts[k], p = e.p;
      const near = live(w, (f) => Math.abs(f.x - p.x) < 150 && Math.abs(cyOf(f) - (p.y - 12)) < 90)
        .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
      const f = near.length ? near[k % Math.min(3, near.length)] : null;
      const dir = f ? Math.sign(f.x - p.x) || p.facing : p.facing;
      const g = { x: f ? f.x - dir * (f.r + 14) : p.x + dir * (16 + k * 9), y: f ? cyOf(f) + 12 : p.y, dir, angle: c.angle, t: 0, k };
      e.list.push(g);
      const cx = g.x + dir * 20, cy = g.y - 12;
      for (const o of within(w, cx, cy, 30)) strike(w, e.id, o, c.mult, { el: c.el, angle: c.angle, kb: [away(o, g.x), 1.2] });
      w.emit('setHit', { id: e.id, x: cx, y: cy, r: 26, k, a: c.angle, side: dir });
    }
    for (const g of e.list) g.t++;
    return e.t < e.every * e.cuts.length + 16;
  },
  // Two moons meet and the screen parts along the cut (Twin Moon).
  eclipse(w, e) {
    if (e.t === e.at) {
      const two = w.stats.second;
      for (const f of live(w, (g) => onScreen(w, g))) strike(w, e.id, f, e.mult, { angle: -0.35, stun: 50, flat: 6 + (two ? two.damage * 1.5 : 0) });
      const c = w.camera;
      for (const pr of w.projectiles) if (pr.owner === 'fruit' && pr.x > c.x && pr.x < c.x + c.w) pr.dead = true;
      w.emit('setHit', { id: e.id, x: c.x + c.w / 2, y: c.y + c.h / 2, r: c.w });
      w.hitstop(8);
    }
    return e.t < e.dur;
  },
});

Object.assign(TICK, {
  // A mace out of the sky (Titan).
  mountain(w, e) {
    if (e.t === e.at) {
      for (const f of live(w, (g) => Math.abs(g.x - e.x) < g.r + e.w && g.y > e.y - 150 && g.y - g.r * 2 < e.y + 40)) {
        strike(w, e.id, f, Math.abs(f.x - e.x) < f.r + 34 ? e.mult : e.mult * 0.5, { stun: 90, angle: Math.PI / 2, kb: [away(f, e.x), 3], lift: 5 });
      }
      clearShots(w, e.x, e.y - 40, 110);
      w.emit('setHit', { id: e.id, x: e.x, y: e.y, r: e.w });
      w.hitstop(9);
    }
    return e.t < e.dur;
  },
  // Everything goes up, hangs, and comes down hard (Thunderhead).
  skyquake(w, e) {
    for (const f of live(w, (g) => e.ids.includes(g.id))) {
      if (f.boss) continue;
      if (e.t < e.at) { f.vx *= 0.8; f.vy = e.t < 14 ? -5 : -0.3; f.grounded = false; f.stun = Math.max(f.stun || 0, 20); f.attacking = false; }
      else if (e.t < e.at + 8) f.vy = 9;
    }
    if (e.t === e.at + 8) {
      for (const f of live(w, (g) => onScreen(w, g))) {
        strike(w, e.id, f, e.mult, { ...e.o, angle: Math.PI / 2, stun: 60 });
        w.emit('setHit', { id: e.id, x: f.x, y: f.y, r: f.r });
      }
      w.emit('setHit', { id: e.id, x: e.p.x, y: e.p.y, r: 0, all: true });
      w.hitstop(8);
    }
    return e.t < e.dur;
  },
});

Object.assign(TICK, {
  // Spears out of the sky, one after another along the road (Windrider).
  spears(w, e) {
    for (const s of e.list) {
      if (e.t !== s.at) continue;
      for (const f of live(w, (g) => Math.abs(g.x - s.x) < g.r + 11 && g.y > s.y - 120 && g.y - g.r * 2 < s.y + 24)) {
        // a big one stands under several: each counts for less
        const n = (e.hits[f.id] = (e.hits[f.id] || 0) + 1);
        strike(w, e.id, f, e.mult / (1 + (n - 1) * 0.35), { stun: 40, angle: Math.PI / 2, kb: [away(f, s.x), 1.4] });
      }
      clearShots(w, s.x, s.y - 20, 30);
      w.emit('setHit', { id: e.id, x: s.x, y: s.y, r: 12 });
    }
    return e.t < e.dur;
  },
  // You are the lightning (Raiju): every fourth frame through another fruit.
  rider(w, e) {
    if (e.t % 4 === 0 && e.i < e.path.length) {
      const f = w.fruits.find((g) => g.id === e.path[e.i] && !g.dead);
      e.i++;
      if (f) {
        const last = e.pts.at(-1), x = f.x, y = cyOf(f);
        e.pts.push({ x: x + (e.i % 2 ? 14 : -14), y: y - 4, t: e.t });
        strike(w, e.id, f, e.mult, { ...e.o, flat: 2, crit: false, angle: Math.atan2(y - last.y, x - last.x) });
        w.emit('setHit', { id: e.id, x, y, r: f.r });
      }
    }
    if (e.t === e.dur - 6) { e.pts.push({ x: e.p.x, y: e.p.y - 12, t: e.t }); w.emit('setHit', { id: e.id, x: e.p.x, y: e.p.y, r: 0, all: true }); }
    return e.t < e.dur;
  },
});

export function tickSetPowers(w) {
  const list = w.fx.powers;
  if (!list.length) return;
  w.fx.powers = [];
  const keep = list.filter((e) => { e.t++; return TICK[e.kind](w, e) !== false; });
  // effects may start others while ticking
  w.fx.powers = keep.concat(w.fx.powers);
}

// ---------------- builders ----------------
const burst = (w, p, id, x, y, o) => add(w, p, 'burst', id, { x, y, grow: 10, hit: new Set(), ...o });
const line = (w, p, id, dir, o) => add(w, p, 'line', id, {
  dir, x: p.x + dir * 10, y: p.y, lastX: p.x - dir * 99, v: 4, dur: 30, w: 8, h: 40, every: 13, linger: 26, marks: [], hit: new Set(), ...o,
});
const rain = (w, p, id, o) => add(w, p, 'rain', id, { every: 6, count: 8, fall: 16, r: 18, n: 0, drops: [], ...o });
const seek = (w, p, id, n, o) => add(w, p, 'seek', id, {
  v: 4.4, life: 200, ...o,
  list: Array.from({ length: n }, (_, i) => ({ x: p.x, y: p.y - 14, vx: 0, vy: -1.5, a: (i / n) * Math.PI * 2, t: 0, wait: 14 + i * 3, target: null, k: i })),
});
const chain = (w, p, id, o) => add(w, p, 'chain', id, { every: 5, count: 10, r: 130, n: 0, end: 999, x: p.x, y: p.y, side: p.facing, hits: new Map(), ...o });

// A dash that stops at walls and ledges, so it can never throw you in a pit.
function safeDash(w, p, id, f, max, o) {
  if (!p.grounded) return false;
  const dir = Math.sign(f.moveX) || p.facing;
  let d = 0;
  while (d < max) {
    const x = p.x + dir * (d + 6);
    const gy = floorAt(w, x, p.y, 10, 2);
    if (gy == null || Math.abs(gy - p.y) > 4 || w.level.solidAt(x + dir * 5, p.y - 4) || w.level.solidAt(x + dir * 5, p.y - 18)) break;
    d += 4;
  }
  if (d < 12) return false;
  const dur = Math.max(3, Math.round(d / 10));
  p.facing = dir;
  p.state = 'dash';
  p.dash = { kind: 'setDash', t: 0, dur, vx: (dir * d) / dur, gravity: false, lastX: p.x };
  p.vy = 0;
  p.slash = null;
  p.inv = Math.max(p.inv, dur + 14);
  add(w, p, 'dashcut', id, { dash: p.dash, dir, lastX: p.x, x0: p.x, y: p.y, hit: new Set(), ...o });
  return true;
}

const anyNear = (w, p, r) => within(w, p.x, p.y - 12, r).length > 0;
const anyOnScreen = (w) => w.fruits.some((f) => !f.dead && onScreen(w, f));

// Most powers raise the sword for a moment (`cast`), then let go at frame `at`.
// ok: a reason to refuse (no cooldown is spent). go: what happens.
const POWERS = {
  secondBreath: { cast: 12, go(w, p) { w.heal(Math.round(p.maxHp * 0.12)); w.addBuff('breath'); w.emit('setHit', { id: 'secondBreath', x: p.x, y: p.y - 12, r: 20 }); } },
  spearWall: { cast: 16, go(w, p) { line(w, p, 'spearWall', p.facing, { v: 7, dur: 15, mult: 1.7, h: 40, o: { stun: 60, angle: Math.PI / 2 }, kb: 1.2 }); } },
  loneCut: { dash: (w, p, f) => safeDash(w, p, 'loneCut', f, 130, { mult: 2.4, o: { crit: false } }) },
  ironBell: { cast: 18, go(w, p) { burst(w, p, 'ironBell', p.x, p.y - 12, { r: 110, grow: 16, mult: 0.9, shots: true, o: { stun: 130 }, kb: 1.4 }); w.hitstop(4); } },
  fireworks: { cast: 14, ok: anyOnScreen, go(w, p) { rain(w, p, 'fireworks', { count: 9, every: 7, fall: 18, r: 24, mult: 0.75, o: { el: 'fire', burn: 2 } }); } },
  trailblaze: {
    dash: (w, p, f) => safeDash(w, p, 'trailblaze', f, 90, {
      mult: 1.2, o: { el: 'fire', burn: 3 },
      after(wd, q, e) {
        burst(wd, q, 'trailblaze', q.x, q.y - 12, { r: 60, mult: 0.9, shots: true, o: { el: 'fire', lift: 4 }, kb: 2 });
        for (const dir of [-1, 1]) line(wd, q, 'trailblaze', dir, { v: 5, dur: 22, mult: 0.9, h: 26, o: { stun: 40 } });
        wd.hitstop(4);
      },
    }),
  },
  heavensGate: { cast: 20, ok: anyOnScreen, go(w, p) { p.inv = Math.max(p.inv, 70); add(w, p, 'gate', 'heavensGate', { x: p.x, dur: 74 }); } },
  nightOfKnives: { cast: 8, ok: (w, p) => anyNear(w, p, 130), go(w, p) { p.inv = Math.max(p.inv, 50); chain(w, p, 'nightOfKnives', { every: 5, count: 11, r: 130, mult: 0.8, o: {} }); } },
  dragonsDescent: {
    cast: 18,
    go(w, p) {
      const c = w.camera, dir = p.facing;
      const x = dir > 0 ? c.x - 40 : c.x + c.w + 40;
      add(w, p, 'line', 'dragonsDescent', { dir, x, y: p.y + 20, lastX: x, v: 7, dur: Math.ceil((c.w + 100) / 7), w: 16, h: 150, every: 14, linger: 24, marks: [], hit: new Set(), air: true, shots: true, mult: 2.6, o: { el: 'fire', burn: 5 }, kb: 2.2 });
    },
  },
  tenguGale: { cast: 14, go(w, p) { add(w, p, 'gale', 'tenguGale', { x: p.x + p.facing * 34, y: p.y, dir: p.facing, dur: 112 }); } },
  avalanche: { cast: 16, go(w, p) { line(w, p, 'avalanche', p.facing, { v: 3.6, dur: 66, w: 14, h: 46, mult: 2.1, carry: true, shots: true, o: { el: 'frost', freeze: 80 }, kb: 1.6, linger: 34, every: 10 }); } },
  tigerPounce: { cast: 8, ok: (w, p) => anyNear(w, p, 150), go(w, p) { chain(w, p, 'tigerPounce', { every: 11, count: 6, r: 150, mult: 1.35, o: { stun: 50 } }); } },
  oniRampage: { cast: 14, go(w, p) { add(w, p, 'aura', 'oniRampage', { r: 48, every: 24, dur: 242, mult: 0.75, o: {} }); } },
  thousandCranes: { cast: 14, ok: anyOnScreen, go(w, p) { rain(w, p, 'thousandCranes', { count: 16, every: 4, fall: 18, r: 7, mult: 0.62, o: { flat: 2 } }); } },
  prismPrison: {
    cast: 12, ok: (w, p) => anyNear(w, p, 120),
    go(w, p) {
      const caught = within(w, p.x, p.y - 12, 120);
      for (const f of caught) { f.stun = Math.max(f.stun || 0, f.boss ? 30 : 100); f.attacking = false; }
      add(w, p, 'prison', 'prismPrison', { ids: caught.map((f) => f.id), dur: 60, mult: 2.4, o: { stun: 20 } });
    },
  },
  batSwarm: { cast: 10, ok: anyOnScreen, go(w, p) { seek(w, p, 'batSwarm', 10, { mult: 0.6, heal: 1, o: { flat: 2 } }); } },
  eruption: { cast: 20, go(w, p) { for (const dir of [-1, 1]) line(w, p, 'eruption', dir, { v: 3.4, dur: 34, w: 10, h: 58, mult: 1.9, every: 17, o: { el: 'fire', burn: 4, lift: 3.5 }, linger: 34 }); w.hitstop(5); } },
  nineTails: { cast: 14, ok: anyOnScreen, go(w, p) { seek(w, p, 'nineTails', 9, { mult: 0.8, v: 4.8, o: { el: 'fire', burn: 3 } }); } },
  frozenGarden: { cast: 16, go(w, p) { burst(w, p, 'frozenGarden', p.x, p.y - 8, { r: 105, grow: 22, linger: 60, mult: 1.3, o: { el: 'frost', freeze: 130 }, kb: 0.3 }); } },
  heavensDrum: { cast: 18, ok: anyOnScreen, go(w, p) { rain(w, p, 'heavensDrum', { count: 9, every: 7, fall: 4, r: 12, mult: 0.95, o: { el: 'shock' } }); } },
  ancestorsMarch: { cast: 18, go(w, p) { for (let i = 0; i < 3; i++) line(w, p, 'ancestorsMarch', p.facing, { v: 3, dur: 76, h: 44, w: 9, mult: 0.95, wait: 1 + i * 11, rank: i, air: true, shots: true, y: p.y, o: { stun: 20 }, linger: 8, every: 999 }); } },
  forestWall: {
    cast: 14,
    go(w, p) {
      const xs = [];
      for (const dir of [-1, 1]) for (const d of [26, 44]) {
        const gy = floorAt(w, p.x + dir * d, p.y);
        if (gy != null) xs.push({ x: p.x + dir * d, y: gy });
      }
      add(w, p, 'wall', 'forestWall', { xs, dur: 240, hit: new Set(), mult: 1.8 });
    },
  },
  lanternSwarm: { cast: 10, ok: anyOnScreen, go(w, p) { seek(w, p, 'lanternSwarm', 8, { mult: 0.65, v: 3.8, o: { el: 'fire', burn: 2, stun: 20 } }); } },
  shellFortress: { cast: 10, go(w, p) { w.fx.mirror = Math.max(w.fx.mirror, 240); add(w, p, 'dome', 'shellFortress', { dur: 240, mult: 1.7 }); } },
  fireDance: { cast: 8, go(w, p) { w.addBuff('firedance'); add(w, p, 'trail', 'fireDance', { spots: [], dur: 170 }); } },
  iceLance: {
    cast: 14,
    go(w, p) {
      // under the nearest fruit ahead, or a little way in front
      const near = live(w, (f) => (f.x - p.x) * p.facing > -10 && Math.abs(f.x - p.x) < 150 && Math.abs(f.y - p.y) < 90).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
      const x = near ? near.x : p.x + p.facing * 50;
      add(w, p, 'pillar', 'iceLance', { x, y: floorAt(w, x, near ? near.y : p.y, 120) ?? p.y, at: 10, dur: 60, w: 16, h: 96, mult: 3.2, o: { el: 'frost', freeze: 90 } });
    },
  },
};

// The Path of the Edge sets
const plainCut = (i) => ({ angle: i % 2 ? 0.5 : -0.5, mult: 0.85, el: null });
Object.assign(POWERS, {
  afterimage: { cast: 6, ok: (w, p) => anyNear(w, p, 150), go(w, p) {
    const cuts = (p.cuts || []).slice(-5);
    while (cuts.length < 5) cuts.unshift(plainCut(cuts.length));
    add(w, p, 'ghosts', 'afterimage', { cuts, every: 7, list: [] });
  } },
  eclipse: { cast: 16, ok: anyOnScreen, go(w, p) { p.inv = Math.max(p.inv, 60); add(w, p, 'eclipse', 'eclipse', { at: 20, dur: 52, mult: 3.4 }); } },
});

// The Path of the Mountain sets
Object.assign(POWERS, {
  fallingMountain: { cast: 16, go(w, p) {
    const near = live(w, (f) => onScreen(w, f) && Math.abs(f.x - p.x) < 170).sort((a, b) => (b.boss ? 1 : 0) - (a.boss ? 1 : 0) || Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    const x = near ? near.x : p.x + p.facing * 56;
    p.inv = Math.max(p.inv, 50);
    add(w, p, 'mountain', 'fallingMountain', { x, y: floorAt(w, x, near ? near.y : p.y, 160) ?? p.y, at: 22, dur: 74, w: 84, mult: 4.4 });
  } },
  skyquake: { cast: 16, ok: anyOnScreen, go(w, p) {
    p.inv = Math.max(p.inv, 60);
    add(w, p, 'skyquake', 'skyquake', { ids: live(w, (f) => onScreen(w, f)).map((f) => f.id), at: 34, dur: 62, mult: 2.9, o: { el: 'shock' } });
  } },
});

// The Path of Lightning sets
Object.assign(POWERS, {
  spearRain: { cast: 14, go(w, p) {
    // a row of spears along the road ahead; each leans towards a fruit near its place
    const list = [];
    for (let i = 0; i < 12; i++) {
      let x = p.x + p.facing * (34 + i * 25);
      const near = live(w, (f) => Math.abs(f.x - x) < 26 + f.r && Math.abs(f.y - p.y) < 130).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
      if (near) x = near.x + ((i % 3) - 1) * 5;
      list.push({ x, y: floorAt(w, x, near ? near.y : p.y, 160) ?? p.y, at: 6 + i * 4 });
    }
    add(w, p, 'spears', 'spearRain', { list, dur: 100, mult: 1.35, hits: {} });
  } },
  boltRider: { cast: 14, ok: anyOnScreen, go(w, p) {
    // from fruit to fruit, left to right and back; then you are where you were
    const ids = live(w, (f) => onScreen(w, f)).sort((a, b) => (a.x - b.x) * p.facing).map((f) => f.id);
    const path = [];
    while (path.length < 14 && ids.length) path.push(...ids, ...[...ids].reverse());
    path.length = Math.min(14, path.length);
    p.inv = Math.max(p.inv, 90);
    p.state = 'cast';
    p.cast = { id: 'boltRider', t: 15, dur: 15 + path.length * 4 + 12 };
    add(w, p, 'rider', 'boltRider', { path, i: 0, pts: [{ x: p.x, y: p.y - 12 }], dur: path.length * 4 + 14, mult: 0.62, o: { el: 'shock', stun: 40 } });
  } },
});

// The entries abilities.js plugs into its table.
export const SET_ACT = Object.fromEntries(Object.entries(POWERS).map(([id, d]) => [id, {
  start(w, p, f) {
    if (d.ok && !d.ok(w, p)) return false;
    if (d.dash) return d.dash(w, p, f);
    p.state = 'cast';
    p.cast = { id, t: 0, dur: d.cast + 4 };
    p.slash = null;
    p.inv = Math.max(p.inv, d.cast + 6); // the wind-up cannot be knocked out of you
    return true;
  },
  update(w, p, c) {
    if (c.t !== d.cast) return;
    w.emit('setPower', { id, x: p.x, y: p.y, facing: p.facing });
    d.go(w, p);
  },
}]));
export const SET_POWER_IDS = Object.keys(POWERS);
