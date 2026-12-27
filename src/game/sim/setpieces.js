// Set pieces (M9): the moving and scripted parts that make each level its own
// place. Rides (carts, rafts, lifts, sleds) and windmill sails are movers and
// are stepped by hazards.js; everything else lives here:
//   chaser   something comes after you: a boulder, an avalanche, a falling bridge
//   rise     lava that climbs while you do
//   bell     slash it and echo platforms appear for a while
//   scythe   a blade on a pendulum
//   roller   melons, boulders or snowballs rolling down at you
//   faller   icicles, stars, sparks or lightning dropping where you walk
//   room     the doors shut until the room is clear
// All of it is driven by spawns in the level data and costs nothing elsewhere.
import { TS, T } from './level.js';
import { moveX, moveY } from './physics.js';
import { lavaFall } from './hazards.js';

export const ECHO_FRAMES = 600;
export const PALISADE_HITS = 3;
const ROOM_LIMIT = 60 * 45; // a stuck fruit never locks you in for good
const PIECES = new Set(['chaser', 'rise', 'bell', 'scythe', 'roller', 'faller', 'room']);
export const PIECE_SPAWNS = [...PIECES, 'vent', 'ride', 'sail', 'decor'];

export function initPieces(w) {
  w.pieces = [];
  w.balls = [];
  w.palisades = new Map();
  w.level.echoUntil = -1;
  for (const s of w.level.spawns) if (PIECES.has(s.type)) w.pieces.push({ ...s, kind: s.type, skin: s.kind || s.skin, state: 'idle', t: 0 });
  for (const q of w.pieces) {
    if (q.kind === 'faller') q.due = [];
    if (q.kind === 'rise') q.level = q.y0 * TS;
  }
}

// After a lantern respawn every piece starts over.
export function resetPieces(w) {
  for (const q of w.pieces) {
    if (q.kind === 'room' && q.state === 'shut') setDoors(w, q, false);
    if (q.kind === 'room' && q.state === 'open') continue;
    if (q.kind === 'chaser') restore(w, q);
    if (q.kind === 'rise') q.level = q.y0 * TS;
    if (q.kind === 'faller') q.due = [];
    q.state = 'idle';
    q.t = 0;
  }
  w.balls = [];
  for (const m of w.movers) if (m.ride) { m.s = 0; m.wait = false; m.idle = 0; for (const st of m.stops) st.done = false; }
}

export function updatePieces(w) {
  if (!w.pieces.length && !w.balls.length) return;
  const p = w.player;
  if (p.state !== 'dead') for (const q of w.pieces) STEP[q.kind](w, q, p);
  updateBalls(w, p);
}

const surface = (w, x, y) => {
  const tx = Math.floor(x / TS);
  for (let ty = Math.max(0, Math.floor(y / TS) - 4); ty < w.level.h; ty++) if (w.level.solid(tx, ty)) return ty * TS;
  return null;
};
const hurt = (w, q, dmg, x) => w.damagePlayer(dmg, { x, el: q.el });

const STEP = {
  // ---- chases ----
  chaser(w, q, p) {
    const x0 = q.x * TS, x1 = q.x1 * TS;
    if (q.state === 'idle') {
      if (p.x < x0 + 40 || p.x > x1 - 60) return;
      q.state = 'run';
      q.px = Math.max(x0 - 60, p.x - 150);
      q.py = p.y;
      q.gone = [];
      w.emit('chase', { kind: q.skin, x: q.px, y: p.y });
      return;
    }
    if (q.state !== 'run') {
      if (q.state === 'done' && ++q.t === 240) restore(w, q);
      return;
    }
    // fell back to before the start: begin again
    if (p.x < x0) { restore(w, q); q.state = 'idle'; return; }
    if (p.x > x1) {
      q.state = 'done';
      q.t = 0;
      w.emit('chaseEnd', { kind: q.skin, x: q.px, y: q.py || p.y });
      return;
    }
    q.px = Math.max(q.px + (q.spd || 1.15), p.x - 210);
    const s = surface(w, q.px, p.y);
    if (s != null) q.py += (s - q.py) * 0.3;
    if (q.skin === 'ash') {
      for (let tx = Math.max(q.x, Math.floor(q.px / TS) - 3); tx <= Math.floor(q.px / TS); tx++) {
        for (let ty = 0; ty < w.level.h; ty++) {
          if (w.level.tile(tx, ty) !== T.CRUMBLE) continue;
          w.level.set(tx, ty, T.EMPTY);
          w.crumbles.delete(tx + ',' + ty);
          q.gone.push([tx, ty]);
          w.emit('crumble', { x: tx * TS + 8, y: ty * TS + 8 });
        }
      }
      return;
    }
    if (q.px > p.x - (q.r || 16) && hurt(w, q, 12, p.x - 10)) {
      // knocked clear of it, and it loses its footing for a moment
      q.px -= 110;
      p.vx = 3.4;
    } else if (q.px > p.x - 8) q.px = p.x - 40;
  },

  // ---- rising lava ----
  rise(w, q, p) {
    const inside = p.x > q.x * TS && p.x < q.x1 * TS && p.y > q.y1 * TS - 40;
    const lo = q.y0 * TS, hi = q.y1 * TS;
    if (inside) {
      if (q.state === 'idle') { q.state = 'run'; w.emit('chase', { kind: 'lava', x: p.x, y: q.level }); }
      q.level = Math.max(hi, q.level - (q.spd || 0.32));
      // never more than a screen behind
      if (q.level > p.y + 150) q.level = Math.max(hi, q.level - 1.2);
      if (p.y - 4 > q.level) {
        lavaFall(w);
        q.level = Math.min(lo, Math.max(q.level, p.y + 90));
      }
    } else if (q.state === 'run') {
      q.level = Math.min(lo, q.level + 1.5);
      if (q.level >= lo) q.state = 'idle';
    }
  },

  // ---- bells ----
  bell(w, q) { if (q.t > 0) q.t--; },

  // ---- swinging blades ----
  scythe(w, q, p) {
    const b = scytheAt(q, w.frame);
    q.bx = b.x;
    q.by = b.y;
    if (Math.abs(p.x - b.x) < 14 && b.y > p.y - p.h - 8 && b.y - 10 < p.y) hurt(w, q, 11, b.x);
  },

  // ---- things rolling downhill ----
  roller(w, q, p) {
    const x = q.x * TS + 8;
    if (p.x > x - 24 || p.x < x - (q.reach || 26) * TS) { q.t = Math.min(q.t, 40); return; }
    if (--q.t > 0) return;
    q.t = q.period || 130;
    w.balls.push({ kind: q.skin || 'melon', x, y: (q.y + 1) * TS - 40, vx: -(q.spd || 1.9), vy: 0, w: 14, h: 16, r: 8, life: 420, a: 0 });
    w.emit('rollerGo', { kind: q.skin || 'melon', x, y: (q.y + 1) * TS - 40 });
  },

  // ---- things falling from above ----
  faller(w, q, p) {
    for (const d of q.due) d.t--;
    const now = q.due.filter((d) => d.t <= 0);
    if (now.length) {
      q.due = q.due.filter((d) => d.t > 0);
      for (const d of now) drop(w, q, d.x, p);
    }
    if (p.x < q.x * TS - 100 || p.x > q.x1 * TS + 60) return;
    if (--q.t > 0) return;
    q.t = q.period || 90;
    for (let i = 0; i < (q.n || 1); i++) {
      const x = Math.max(q.x * TS + 8, Math.min(q.x1 * TS - 8, p.x + (i ? w.rng.range(-110, 150) : w.rng.range(-10, 60))));
      const gy = surface(w, x, p.y);
      if (gy == null) continue;
      q.due.push({ x, t: 38 });
      w.emit(q.skin === 'bolt' ? 'boltWarn' : 'icicleWarn', { x, y: gy, t: q.skin === 'bolt' ? 38 : 66 });
    }
  },

  // ---- rooms ----
  room(w, q, p) {
    if (q.state === 'open') return;
    const l = (q.x + 1) * TS, r = q.x1 * TS;
    if (q.state === 'idle') {
      if (p.x < l + 14 || p.x > r - 14 || p.y > (q.bottom + 1) * TS + 4 || p.y < q.top * TS) return;
      q.state = 'shut';
      q.t = 0;
      q.left = (q.waves || []).map((v) => v.slice());
      setDoors(w, q, true);
      w.emit('roomShut', { x: (l + r) / 2, y: q.bottom * TS });
      return;
    }
    q.t++;
    if (q.t % 6) return;
    const alive = w.fruits.some((f) => !f.dead && !f.boss && f.x > l - 4 && f.x < r + 4 && f.y > (q.top - 1) * TS && f.y < (q.bottom + 2) * TS);
    if (alive && q.t < ROOM_LIMIT) return;
    const next = q.t < ROOM_LIMIT && q.left.shift();
    if (next) {
      next.forEach((type, i) => {
        const f = w.addFruit(type, l + ((i + 1) * (r - l)) / (next.length + 1), Math.max(q.top + 2, q.bottom - 5) * TS);
        f.aggro = true;
      });
      w.emit('summon', { x: (l + r) / 2, y: (q.bottom - 4) * TS });
      return;
    }
    q.state = 'open';
    setDoors(w, q, false);
    w.emit('roomOpen', { x: r, y: q.bottom * TS });
  },
};

function setDoors(w, q, shut) {
  for (const x of [q.x, q.x1]) {
    for (let y = q.top; y <= q.bottom; y++) {
      const t = w.level.tile(x, y);
      if (shut ? t === T.EMPTY : t === T.GATE) w.level.set(x, y, shut ? T.GATE : T.EMPTY);
    }
  }
}
function restore(w, q) {
  for (const [x, y] of q.gone || []) w.level.set(x, y, T.CRUMBLE);
  q.gone = [];
}

export function scytheAt(q, frame) {
  const a = (q.amp ?? 0.95) * Math.sin(((frame + (q.phase || 0)) / (q.period || 150)) * Math.PI * 2);
  const len = (q.len || 6) * TS;
  return { x: q.x * TS + 8 + Math.sin(a) * len, y: q.y * TS + Math.cos(a) * len, a };
}

const DROPS = {
  icicle: { type: 'icicle', el: 'frost', dmg: 10, vy: 2.4, r: 4 },
  star: { type: 'shuriken', dmg: 10, vy: 2.6, vx: -0.9, r: 5 },
  spark: { type: 'seed', el: 'fire', dmg: 9, vy: 2, r: 3, color: '#ffb02e' },
  spike: { type: 'spike', dmg: 10, vy: 2.6, r: 4 },
  bolt: { type: 'bolt', el: 'shock', dmg: 11 },
};
function drop(w, q, x, p) {
  const d = DROPS[q.skin] || DROPS.icicle;
  const gy = surface(w, x, p.y);
  if (gy == null) return;
  if (q.skin === 'bolt') {
    const h = 190;
    w.spawnProjectile({ type: 'bolt', x, y: gy - h / 2, vx: 0, vy: 0, r: 6, h, dmg: d.dmg, owner: 'fruit', life: 14, el: 'shock', passWalls: true, pierce: true, gy });
    w.emit('thunderStrike', { x, y: gy });
    return;
  }
  const top = Math.max(w.camera.y - 10, gy - 190);
  w.spawnProjectile({ type: d.type, x: x - (d.vx || 0) * 40, y: top, vx: d.vx || 0, vy: d.vy, g: 0.08, r: d.r, dmg: d.dmg, owner: 'fruit', el: d.el, life: 200, color: d.color, passWalls: false });
}

// Rolling things: they follow the ground, drop off ledges and burst on walls.
function updateBalls(w, p) {
  if (!w.balls.length) return;
  for (const b of w.balls) {
    b.vy = Math.min(5, b.vy + 0.3);
    const hit = moveX(b, w.level, b.vx);
    if (moveY(b, w.level, b.vy) === 1) b.vy = b.vy > 2.5 ? -b.vy * 0.35 : 0;
    b.a += b.vx * 0.12;
    if (hit || --b.life <= 0 || b.y > w.level.pxH + 40) { b.dead = true; if (hit) w.emit('ballBreak', { kind: b.kind, x: b.x, y: b.y - b.r }); continue; }
    if (p.state === 'dead') continue;
    if (Math.abs(b.x - p.x) < b.r + p.w / 2 - 1 && b.y > p.y - p.h && b.y - 2 * b.r < p.y) {
      if (w.parryActive()) { w.parrySuccess(b.x, b.y - b.r); breakBall(w, b); }
      else if (w.damagePlayer(10, { x: b.x })) breakBall(w, b);
    }
    for (const f of w.fruits) if (!f.dead && !f.boss && !b.hitF && Math.abs(f.x - b.x) < f.r + b.r - 2 && Math.abs(f.y - b.y) < 12 && f.stun <= 0) { f.stun = 20; b.hitF = true; }
  }
  w.balls = w.balls.filter((b) => !b.dead);
}
function breakBall(w, b) {
  b.dead = true;
  w.emit('ballBreak', { kind: b.kind, x: b.x, y: b.y - b.r, cut: true });
}

// What a slash does to set pieces. s.props remembers what this swing has hit.
export function slashPieces(w, s, sx, sy, reach, inArc) {
  for (const b of w.balls) {
    if (b.dead || Math.hypot(b.x - sx, b.y - b.r - sy) > reach + b.r || !inArc(b.x, b.y - b.r, b.r)) continue;
    breakBall(w, b);
    w.addCombo();
  }
  for (const q of w.pieces) {
    if (q.kind !== 'bell' || s.props.has(q)) continue;
    const bx = q.x * TS + 8, by = q.y * TS + 8;
    if (Math.hypot(bx - sx, by - sy) > reach + 12 || !inArc(bx, by, 12)) continue;
    s.props.add(q);
    q.t = 60;
    w.level.echoUntil = w.frame + ECHO_FRAMES;
    w.emit('bell', { x: bx, y: by });
  }
}
// A palisade takes three swings, wherever on it they land.
export function hitPalisade(w, s, tx, ty) {
  const L = w.level;
  let x = tx, y = ty;
  while (L.tile(x - 1, y) === T.PALISADE) x--;
  while (L.tile(x, y + 1) === T.PALISADE) y++;
  const key = 'pal' + x + ',' + y;
  if (s.props.has(key)) return;
  s.props.add(key);
  const n = (w.palisades.get(key) || 0) + 1;
  w.palisades.set(key, n);
  if (n >= PALISADE_HITS) w.breakWall(tx, ty, T.PALISADE);
  else w.emit('palisade', { x: tx * TS + 8, y: ty * TS + 8, n, key });
}

// Fruit can stand on rides, so there is something to fight up there.
export function rideSupport(w, f) {
  if (f.vy < 0) return false;
  for (const m of w.movers) {
    if (!m.ride || f.x + f.w / 2 < m.x || f.x - f.w / 2 > m.x + m.w) continue;
    if (f.y >= m.y - 3 && f.y - f.vy <= m.y + 4) {
      f.y = m.y;
      f.x += m.vx;
      return true;
    }
  }
  return false;
}

// Rides move while you stand on them, stop for fights and come back for you.
export function stepRide(w, m, stood) {
  const L = Math.hypot(m.dx, m.dy) || 1;
  if (m.wait) {
    m.waitT--;
    if (m.waitT <= 0 || !m.foes.some((f) => !f.dead)) { m.wait = false; w.emit('rideGo', { x: m.x + m.w / 2, y: m.y, skin: m.skin }); }
  } else if (stood) {
    if (m.s === 0) w.emit('rideGo', { x: m.x + m.w / 2, y: m.y, skin: m.skin });
    m.idle = 0;
    m.s = Math.min(1, m.s + m.spd / L);
    const st = m.stops.find((q) => !q.done && m.s >= q.at);
    if (st) {
      st.done = true;
      m.wait = true;
      m.waitT = 60 * 25;
      m.foes = st.foes.map((type, i) => {
        const f = w.addFruit(type, m.x + (m.w * (i + 1)) / (st.foes.length + 1), m.y - 80);
        f.aggro = true;
        return f;
      });
      w.emit('summon', { x: m.x + m.w / 2, y: m.y - 60 });
    }
  } else if (++m.idle > 80 && m.s > 0) m.s = Math.max(0, m.s - (m.spd * 2) / L);
  m.x = m.x0 + m.dx * m.s;
  m.y = m.y0 + m.dy * m.s;
}
