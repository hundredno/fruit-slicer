// Level hazards and environmental reactions (plan 3.10.3, P4):
// moving platforms, sinking basalt, collapsing cave floors, magma conveyors,
// heat geysers, lava, water/ice, dry grass and bamboo barriers that burn,
// blight fog. Everything is tile- or entity-driven and costs nothing on
// levels that don't use it.
import { TS, T } from './level.js';
import { moveX, bodyOverlapsSolid } from './physics.js';
import { stepRide } from './setpieces.js';

const GEYSER_PERIOD = 200, GEYSER_WARN = 60, GEYSER_JET = 46, GEYSER_H = 5;

export function initHazards(w) {
  const L = w.level;
  w.movers = [];
  w.geysers = [];
  w.thaw = new Map(); // ice tiles that melt back into water
  w.burning = new Map(); // tiles on fire
  w.collapses = new Map();
  w.hz = { lava: false, water: false, blight: false, grass: false };
  w.ropes = [];
  w.winds = [];
  for (const s of L.spawns) {
    if (s.type === 'mover') {
      w.movers.push({
        kind: 'mover', x0: s.x * TS, y0: (s.y + 1) * TS, x: s.x * TS, y: (s.y + 1) * TS, w: (s.w || 3) * TS,
        dx: (s.dx || 0) * TS, dy: (s.dy || 0) * TS, period: s.period || 240, phase: s.phase || 0, vx: 0, vy: 0,
        drift: !!s.drift, skin: s.skin, stand: 0, fall: 0, gone: false, fy: 0,
      });
    } else if (s.type === 'ride') {
      // a cart, raft, lift or sled: goes from (x, y) by (dx, dy) while you stand on it
      w.movers.push({
        kind: 'mover', ride: true, skin: s.skin || 'cart', x0: s.x * TS, y0: (s.y + 1) * TS, x: s.x * TS, y: (s.y + 1) * TS, w: (s.w || 4) * TS,
        dx: (s.dx || 0) * TS, dy: (s.dy || 0) * TS, spd: s.spd || 1.1, s: 0, idle: 0, wait: false, waitT: 0, foes: [], stops: (s.stops || []).map((q) => ({ ...q })), vx: 0, vy: 0,
      });
    } else if (s.type === 'sail') {
      // the sails of a windmill: n boards going round (x, y)
      for (let i = 0; i < (s.n || 4); i++) {
        w.movers.push({
          kind: 'mover', skin: 'sail', orbit: { r: (s.r || 4) * TS, period: s.period || 520, ph: i / (s.n || 4) }, x0: s.x * TS + 8, y0: s.y * TS, x: 0, y: 0, w: (s.w || 3) * TS, vx: 0, vy: 0,
        });
      }
    } else if (s.type === 'rope') {
      // a rope hanging from (x, y) that swings by itself: angle = amp * sin(phase)
      w.ropes.push({ ax: s.x * TS + 8, ay: s.y * TS, len: (s.len || 5) * TS, amp: s.amp ?? 0.7, period: s.period || 170, phase: s.phase || 0, a: 0, k: 0.92, x: 0, y: 0, vx: 0, vy: 0, held: false });
    } else if (s.type === 'wind') {
      // a gust zone that blows on a timer
      w.winds.push({ x: s.x * TS, y: (s.y - (s.h || 4) + 1) * TS, w: (s.w || 8) * TS, h: (s.h || 4) * TS, dir: s.dir || -1, period: s.period || 300, on: s.on || 150, phase: s.phase || 0, push: s.push || 0.85 });
    } else if (s.type === 'sinker') {
      w.movers.push({ kind: 'sinker', skin: s.skin, x0: s.x * TS, y0: (s.y + 1) * TS, x: s.x * TS, y: (s.y + 1) * TS, w: (s.w || 3) * TS, depth: 0, vx: 0, vy: 0 });
    }
  }
  for (let ty = 0; ty < L.h; ty++) {
    for (let tx = 0; tx < L.w; tx++) {
      const t = L.tiles[ty * L.w + tx];
      if (t === T.GEYSER) w.geysers.push({ tx, ty, x: tx * TS + 8, y: ty * TS, off: (tx * 37) % GEYSER_PERIOD, hit: false });
      else if (t === T.LAVA) w.hz.lava = true;
      else if (t === T.WATER) w.hz.water = true;
      else if (t === T.BLIGHT) w.hz.blight = true;
      else if (t === T.DRYGRASS || t === T.BAMBOOWALL) w.hz.grass = true;
    }
  }
  // vents: geysers with their own height and beat (steam lifts, fireworks)
  for (const s of L.spawns) {
    if (s.type !== 'vent') continue;
    const g = w.geysers.find((q) => q.tx === s.x && q.ty === s.y);
    if (g) { g.high = s.h || GEYSER_H; g.off = s.off ?? g.off; g.skin = s.skin; }
  }
  w.hazardView = () => ({
    movers: w.movers.filter((m) => !m.gone).map((m) => ({ x: m.x, y: m.y, w: m.w, vx: m.vx, vy: m.vy, kind: m.kind, drift: m.drift, stand: m.stand, ride: m.ride, wait: m.wait, orbit: !!m.orbit })),
    geysers: w.geysers.map((g) => ({ x: g.x, y: g.y, phase: geyserPhase(w, g) })),
    ropes: w.ropes.map((r) => ({ ax: r.ax, ay: r.ay, len: r.len, amp: r.amp, period: r.period, phase: r.phase })),
    winds: w.winds.map((z) => ({ x: z.x, y: z.y, w: z.w, h: z.h, dir: z.dir, active: windActive(w, z), period: z.period, on: z.on, phase: z.phase })),
  });
}

export function windActive(w, z) {
  return (w.frame + z.phase) % z.period < z.on;
}
// Rope angle at a frame (pure, so the bot can predict swings).
export function ropeAngle(r, frame) {
  return r.amp * Math.sin(((frame + r.phase) / r.period) * Math.PI * 2);
}
export function ropePoint(r, frame, k) {
  const a = ropeAngle(r, frame);
  return { x: r.ax + Math.sin(a) * r.len * k, y: r.ay + Math.cos(a) * r.len * k };
}

export function geyserPhase(w, g) {
  const t = (w.frame + g.off) % GEYSER_PERIOD;
  return t < GEYSER_WARN ? 'warn' : t < GEYSER_WARN + GEYSER_JET ? 'jet' : 'idle';
}

function overlapsMoverX(b, m) {
  return b.x + b.w / 2 > m.x + 1 && b.x - b.w / 2 < m.x + m.w - 1;
}

export function updateHazards(w) {
  const p = w.player;
  const L = w.level;
  const alive = p.state !== 'dead';
  // --- moving + sinking platforms (one-way tops that carry the player) ---
  if (w.movers.length) {
    const prevOn = p.onMover;
    p.onMover = null;
    for (const m of w.movers) {
      const ox = m.x, oy = m.y;
      if (m.ride) stepRide(w, m, prevOn === m && alive);
      else if (m.orbit) {
        const a = (w.frame / m.orbit.period + m.orbit.ph) * Math.PI * 2;
        m.x = m.x0 + Math.cos(a) * m.orbit.r - m.w / 2;
        m.y = m.y0 + Math.sin(a) * m.orbit.r;
      } else if (m.kind === 'mover') {
        const k = (1 - Math.cos(((w.frame + m.phase) / m.period) * Math.PI * 2)) / 2;
        m.x = m.x0 + m.dx * k;
        m.y = m.y0 + m.dy * k;
        if (m.drift) {
          // drifting blight platforms rot away a moment after you land
          if (prevOn === m && !m.fall) m.stand++;
          else if (!m.fall) m.stand = Math.max(0, m.stand - 1);
          if (m.stand > 54 && !m.fall) { m.fall = 1; w.emit('driftRot', { x: m.x + m.w / 2, y: m.y }); }
          if (m.fall) {
            m.fall++;
            m.fy += Math.min(4, m.fall * 0.12);
            if (m.fall > 60) m.gone = true;
            if (m.fall > 300) { m.fall = 0; m.stand = 0; m.fy = 0; m.gone = false; }
          }
          m.y += m.fy;
        }
      } else {
        const stood = prevOn === m;
        m.depth = stood ? Math.min(44, m.depth + 0.32) : Math.max(0, m.depth - 0.7);
        m.y = m.y0 + m.depth;
      }
      m.vx = m.x - ox;
      m.vy = m.y - oy;
      if (!alive || m.gone) continue;
      const dropping = p.dropT > 0;
      if (prevOn === m && !dropping && p.vy >= 0 && overlapsMoverX(p, m) && p.state !== 'climb' && p.state !== 'mantle') {
        // carry
        if (m.vx) moveX(p, L, m.vx);
        p.y = m.y;
        p.vy = 0;
        p.grounded = true;
        p.onMover = m;
      } else if (!dropping && p.vy >= 0 && overlapsMoverX(p, m) && p.y >= m.y - 1 && p.y - p.vy - Math.max(0, m.vy) <= oy + 2) {
        // land
        p.y = m.y;
        if (p.vy > 2.2) w.emit('land', { x: p.x, y: p.y, v: p.vy });
        p.vy = 0;
        p.grounded = true;
        p.onMover = m;
        if (p.state === 'hurt') p.state = 'normal';
      }
    }
    if (p.onMover && bodyOverlapsSolid(L, p)) p.onMover = null;
  }

  if (w.ropes.length) updateRopes(w);
  if (!alive) return;
  // --- the Matriarch's blizzard ---
  if (w.blizzard && w.bossActive && p.state !== 'rope') moveX(p, L, w.blizzard * (p.grounded ? 0.6 : 0.45) * (1 - (w.stats.windRes || 0)));
  // --- wind gusts push you while they blow ---
  for (const z of w.winds) {
    if (!windActive(w, z)) continue;
    if (p.x > z.x && p.x < z.x + z.w && p.y > z.y && p.y - p.h < z.y + z.h && p.state !== 'rope') {
      const push = z.push * (w.stats.windRes ? 1 - w.stats.windRes : 1) * (p.grounded ? 1 : 0.7);
      moveX(p, L, z.dir * push);
    }
  }
  const feetT = L.tileAt(p.x, p.y - 2);
  const bodyT = L.tileAt(p.x, p.y - p.h / 2);
  const sup = p.grounded ? L.tileAt(p.x, p.y + 1) : -1;

  // --- conveyors / magma flows ---
  if (sup === T.CONVL || sup === T.CONVR) moveX(p, L, sup === T.CONVL ? -0.9 : 0.9);
  // --- ice ---
  p.onIce = sup === T.ICE && !w.stats.iceGrip && !w.stats.passives.includes('ironShod');
  // --- collapsing floors ---
  if (p.grounded) {
    for (const px of [p.x - p.w / 2 + 1, p.x + p.w / 2 - 1]) {
      const tx = Math.floor(px / TS), ty = Math.round(p.y / TS);
      if (L.tile(tx, ty) === T.COLLAPSE) startCollapse(w, tx, ty);
    }
  }
  for (const [key, c] of w.collapses) {
    c.t--;
    if (c.state === 'shake' && c.t <= 0) {
      for (const [x, y] of c.tiles) L.set(x, y, T.EMPTY);
      c.state = 'gone';
      c.t = 420;
      w.emit('collapse', { tiles: c.tiles });
    } else if (c.state === 'gone' && c.t <= 0) {
      const blocked = c.tiles.some(([x, y]) => p.x + p.w / 2 > x * TS && p.x - p.w / 2 < (x + 1) * TS && p.y > y * TS && p.y - p.h < (y + 1) * TS);
      if (blocked) c.t = 30;
      else {
        for (const [x, y] of c.tiles) L.set(x, y, T.COLLAPSE);
        w.collapses.delete(key);
      }
    }
  }
  // --- water ---
  p.inWater = feetT === T.WATER || bodyT === T.WATER;
  if (p.inWater) {
    p.vx *= 0.9;
    if (p.vy > 2.2) p.vy = 2.2;
  }
  // --- lava ---
  if (feetT === T.LAVA || bodyT === T.LAVA) {
    if (w.hasKey('flameGuard')) {
      p.heat = (p.heat || 0) + 1 - (w.stats.heatRes || 0);
      if (p.vy > 1.5) p.vy = 1.5;
      p.vx *= 0.92;
      if (w.frame % 8 === 0) w.emit('ember', { x: p.x, y: p.y - 4 });
      if (p.heat > 120) lavaFall(w);
    } else lavaFall(w);
  } else if (p.heat > 0) p.heat = Math.max(0, p.heat - 2);
  // --- blight fog ---
  // (the Spirit Charm thins it to a third; the Heart of the Grove makes you immune)
  if (w.hz.blight && (bodyT === T.BLIGHT || feetT === T.BLIGHT) && (w.stats.res.blight || 0) < 1 && !w.cheat.god) {
    const res = w.stats.res.blight || 0;
    const charm = w.hasKey('spiritCharm') ? 0.35 : 1;
    p.blightAcc = (p.blightAcc || 0) + 0.22 * (1 - res) * charm * w.diff.dmgTaken;
    if (p.blightAcc >= 1) {
      const n = Math.floor(p.blightAcc);
      p.blightAcc -= n;
      p.hp -= n;
      w.run.damageTaken += n;
      if (w.frame % 20 === 0) w.emit('blight', { x: p.x, y: p.y - 12 });
      if (p.hp <= 0) w.killPlayer();
    }
  }
  // --- geysers ---
  for (const g of w.geysers) {
    const ph = geyserPhase(w, g);
    if (ph === 'warn' && (w.frame + g.off) % 12 === 0) w.emit('steam', { x: g.x, y: g.y });
    if (ph !== 'jet') {
      g.hit = false;
      continue;
    }
    if ((w.frame + g.off) % GEYSER_PERIOD === GEYSER_WARN) w.emit('geyser', { x: g.x, y: g.y });
    const top = g.y - (g.high || GEYSER_H) * TS;
    if (Math.abs(p.x - g.x) < 10 && p.y > top && p.y - p.h < g.y) {
      p.vy = Math.min(p.vy, -6.4);
      p.grounded = false;
      p.springBoost = true;
      if (!g.hit && g.skin !== 'steam' && !w.hasKey('flameGuard')) {
        g.hit = true;
        w.damagePlayer(9, { el: 'fire', x: g.x, noKb: true, hazard: true });
      }
    }
    for (const f of w.fruits) {
      if (f.dead || f.boss || Math.abs(f.x - g.x) > 10 + f.r || f.y < top || f.y - 2 * f.r > g.y) continue;
      f.vy = -5.5;
      if (!f.burn) f.burn = { t: 91, dmg: 3 };
    }
  }
  // --- fruit in lava / blight ---
  if (w.hz.lava) {
    for (const f of w.fruits) {
      if (f.dead || f.flying) continue;
      if (L.tileAt(f.x, f.y - 2) === T.LAVA && !f.def.fireproof) {
        if (f.boss) {
          f.vy = -6;
          continue;
        }
        w.emit('sizzle', { x: f.x, y: f.y });
        w.killFruit(f, { el: 'fire' });
      }
    }
  }
  // --- fire spreading through grass and bamboo ---
  if (w.burning.size) updateBurning(w);
  if (w.hz.grass && w.frame % 6 === 0) {
    for (const f of w.fruits) {
      if (!f.dead && f.burn) {
        const t = L.tileAt(f.x, f.y - 4);
        if (t === T.DRYGRASS) ignite(w, Math.floor(f.x / TS), Math.floor((f.y - 4) / TS));
      }
    }
    for (const pr of w.projectiles) if (!pr.dead && pr.el === 'fire' && pr.owner === 'player') igniteAround(w, pr.x, pr.y, pr.r);
  }
  if (w.hz.water) {
    for (const pr of w.projectiles) if (!pr.dead && pr.el === 'frost' && pr.owner === 'player') freezeAround(w, pr.x, pr.y, pr.r + 8);
  }
  // --- ice thaw ---
  if (w.thaw.size) {
    for (const [key, t] of w.thaw) {
      if (--t.t > 0) continue;
      const blocked = p.x + p.w / 2 > t.tx * TS && p.x - p.w / 2 < (t.tx + 1) * TS && p.y > t.ty * TS && p.y - p.h < (t.ty + 1) * TS + 1;
      if (blocked && t.t > -600) continue;
      L.set(t.tx, t.ty, T.WATER);
      w.thaw.delete(key);
      w.emit('thaw', { x: t.tx * TS + 8, y: t.ty * TS + 8 });
    }
  }
}

// Swinging ropes: grab one by jumping into its lower half; jump to let go and
// keep the swing's momentum (player.js handles the release).
function updateRopes(w) {
  const p = w.player;
  if (p.state !== 'rope' && p.rope) { p.rope.held = false; p.rope = null; }
  for (const r of w.ropes) {
    const pt = ropePoint(r, w.frame, r.held ? r.k : 0.92);
    const prev = ropePoint(r, w.frame - 1, r.held ? r.k : 0.92);
    r.x = pt.x;
    r.y = pt.y;
    r.vx = pt.x - prev.x;
    r.vy = pt.y - prev.y;
    r.a = ropeAngle(r, w.frame);
    if (p.state === 'rope' && p.rope === r) {
      p.x = pt.x;
      p.y = pt.y + p.h - 3;
      p.vx = r.vx;
      p.vy = r.vy;
      p.grounded = false;
      continue;
    }
    if (p.state !== 'normal' || p.grounded || p.ropeCd > 0) continue;
    // hands near the rope's lower half?
    const hx = p.x, hy = p.y - p.h + 3;
    for (let k = 0.5; k <= 1.001; k += 0.1) {
      const q = ropePoint(r, w.frame, k);
      if (Math.abs(q.x - hx) < 9 && Math.abs(q.y - hy) < 12) {
        p.state = 'rope';
        p.rope = r;
        r.held = true;
        r.k = Math.max(0.5, Math.min(1, k));
        p.airJumps = 1;
        p.dash = null;
        w.emit('ropeGrab', { x: q.x, y: q.y });
        break;
      }
    }
  }
}

export function lavaFall(w) {
  const p = w.player;
  const dmg = w.cheat.god ? 0 : Math.max(8, Math.round(p.maxHp * (w.hasKey('flameGuard') ? 0.08 : 0.2) * w.diff.dmgTaken));
  p.heat = 0;
  w.emit('lava', { x: p.x, y: p.y });
  p.hp -= dmg;
  w.run.damageTaken += dmg;
  w.run.pitFalls++;
  p.x = p.lastSafe.x;
  p.y = p.lastSafe.y;
  p.vx = p.vy = 0;
  p.state = 'normal';
  p.dash = null;
  p.cast = null;
  p.inv = 60;
  p.onMover = null;
  p.rope = null;
  w.camera.follow(p, w.level, true);
  if (p.hp <= 0) w.killPlayer();
}

function startCollapse(w, tx, ty) {
  const L = w.level;
  const key = tx + ',' + ty;
  for (const c of w.collapses.values()) if (c.tiles.some(([x, y]) => x === tx && y === ty)) return;
  // the connected run of collapsing tiles on this row and the rows beneath it
  const tiles = [];
  const seen = new Set();
  const stack = [[tx, ty]];
  while (stack.length && tiles.length < 40) {
    const [x, y] = stack.pop();
    const k = x + ',' + y;
    if (seen.has(k) || L.tile(x, y) !== T.COLLAPSE) continue;
    seen.add(k);
    tiles.push([x, y]);
    stack.push([x + 1, y], [x - 1, y], [x, y + 1]);
  }
  w.collapses.set(key, { state: 'shake', t: 26, tiles });
  w.emit('collapseShake', { x: tx * TS + 8, y: ty * TS, tiles });
}

// ---------- elemental reactions ----------
export function ignite(w, tx, ty) {
  const L = w.level;
  const t = L.tile(tx, ty);
  if (t !== T.DRYGRASS && t !== T.BAMBOOWALL && t !== T.BLIGHT) return false;
  const key = tx + ',' + ty;
  if (w.burning.has(key)) return false;
  w.burning.set(key, { tx, ty, t: t === T.BAMBOOWALL ? 40 : 24, tile: t });
  w.emit('ignite', { x: tx * TS + 8, y: ty * TS + 8 });
  return true;
}

function updateBurning(w) {
  const L = w.level;
  const p = w.player;
  for (const [key, b] of w.burning) {
    b.t--;
    if (b.t === 12) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) ignite(w, b.tx + dx, b.ty + dy);
    }
    // fire hurts fruit in it; the player is only singed if standing in it
    if (w.frame % 10 === 0) {
      const cx = b.tx * TS + 8, cy = b.ty * TS + 8;
      for (const f of w.fruits) if (!f.dead && Math.abs(f.x - cx) < 10 + f.r && Math.abs(f.y - f.r - cy) < 10 + f.r && !f.burn) f.burn = { t: 61, dmg: 3 };
      if (Math.abs(p.x - cx) < 10 && p.y > cy - 8 && p.y - p.h < cy + 8 && !w.hasKey('flameGuard')) w.damagePlayer(4, { el: 'fire', x: cx, noKb: true, hazard: true });
    }
    if (b.t <= 0) {
      L.set(b.tx, b.ty, T.EMPTY);
      w.burning.delete(key);
      w.emit('burnt', { x: b.tx * TS + 8, y: b.ty * TS + 8, tile: b.tile });
    }
  }
}

export function igniteAround(w, x, y, r) {
  const L = w.level;
  let n = 0;
  for (let ty = Math.floor((y - r) / TS); ty <= Math.floor((y + r) / TS); ty++) {
    for (let tx = Math.floor((x - r) / TS); tx <= Math.floor((x + r) / TS); tx++) {
      const t = L.tile(tx, ty);
      if ((t === T.DRYGRASS || t === T.BAMBOOWALL || t === T.BLIGHT) && ignite(w, tx, ty)) n++;
    }
  }
  return n;
}

export function freezeAround(w, x, y, r) {
  const L = w.level;
  let n = 0;
  for (let ty = Math.floor((y - r) / TS); ty <= Math.floor((y + r) / TS); ty++) {
    for (let tx = Math.floor((x - r) / TS); tx <= Math.floor((x + r) / TS); tx++) {
      if (L.tile(tx, ty) !== T.WATER) continue;
      // only freeze the surface row and the row under it
      if (L.tile(tx, ty - 1) === T.WATER && L.tile(tx, ty - 2) === T.WATER) continue;
      L.set(tx, ty, T.ICE);
      w.thaw.set(tx + ',' + ty, { tx, ty, t: 600 });
      n++;
    }
  }
  if (n) w.emit('freezeWater', { x, y, n });
  return n;
}

// Slashes interact with the environment by element.
export function slashEnvironment(w, sx, sy, reach, inArc, el) {
  if (!el) return;
  const L = w.level;
  const tx0 = Math.floor((sx - reach) / TS), tx1 = Math.floor((sx + reach) / TS);
  const ty0 = Math.floor((sy - reach) / TS), ty1 = Math.floor((sy + reach) / TS);
  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      const t = L.tile(tx, ty);
      const cx = tx * TS + 8, cy = ty * TS + 8;
      if (Math.hypot(cx - sx, cy - sy) > reach + 8 || !inArc(cx, cy, 10)) continue;
      if (el === 'fire' && (t === T.DRYGRASS || t === T.BAMBOOWALL || t === T.BLIGHT)) ignite(w, tx, ty);
      else if (el === 'frost' && t === T.WATER) freezeAround(w, cx, cy, 10);
    }
  }
}

// Is a fruit standing in water? (shock chains through it)
export function inWater(w, f) {
  return w.level.tileAt(f.x, f.y - 3) === T.WATER;
}
