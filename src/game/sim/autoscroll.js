// The moving road (M10, Path of the Edge): the left edge of the screen moves on
// by itself until the boss. Let it catch you and it costs health and drops you
// at the front of the screen on safe ground.
//
// Levels that scroll have meta.scroll (share of running speed) and meta.safe
// ([x, ground row] of every spot it may put you on, worked out when the level
// is built, see safeSpots.js).
import { TS, T, isSolidTile } from './level.js';

const RUN = 1.9; // px a frame, a samurai without any speed parts
export const EDGE_DMG = 0.12;
export const EDGE_GUARD = 110; // frames of protection after being caught
const BEHIND = 0.75; // the edge is never further behind you than this much of the screen
const AHEAD = 0.55; // where on the screen you come back

// Narrow screens show less of what is coming, so the road is slower there.
export const viewSlow = (viewW) => Math.max(0.7, Math.min(1, viewW / 426));

export function initScroll(w, slow = 1) {
  const m = w.level.meta;
  if (!m.scroll) { w.scroll = null; return; }
  const p = w.player;
  w.scroll = { x0: p.x, edge: p.x - w.camera.w * BEHIND, speed: m.scroll * RUN * slow * (w.diff.id === 'easy' ? 0.75 : 1), on: false, over: false, wait: 0, hold: false, near: false, caught: 0 };
}

// Back at a lantern: the road waits until you set off again.
export function resetScroll(w) {
  const s = w.scroll;
  if (!s) return;
  s.x0 = w.player.x;
  s.edge = s.x0 - w.camera.w * BEHIND;
  s.on = s.over = s.near = false;
  s.wait = 0;
}

// It stands still while doors are shut around you or a ride waits for a fight.
const held = (w) => (w.pieces || []).some((q) => q.kind === 'room' && q.state === 'shut') || w.movers.some((m) => m.ride && (m.wait || (m.dy && !m.dx && m.s > 0 && m.s < 1)));

export function stepScroll(w) {
  const s = w.scroll, p = w.player, cam = w.camera, W = cam.w;
  if (!s || s.over) return;
  if ((w.arena && w.arena.triggered) || w.state !== 'play') {
    s.near = false;
    if (w.arena && w.arena.triggered) s.over = true;
    return;
  }
  if (w.cheat.fly || p.state === 'dead') { s.edge = Math.min(s.edge, p.x - W * 0.4); s.near = false; return; }
  if (!s.on) {
    if (p.x < s.x0 + 30) return;
    s.on = true;
    w.emit('edgeStart', { x: p.x, y: p.y });
  }
  s.hold = held(w) || !!w.fx.timestop;
  if (s.wait > 0) s.wait--;
  else if (!s.hold) s.edge += s.speed * viewSlow(W);
  s.edge = Math.max(s.edge, p.x - W * BEHIND);
  // it stops short of the boss gate
  if (w.arena) s.edge = Math.min(s.edge, w.arena.gateX * TS - W * 0.3);
  cam.x = Math.min(Math.max(cam.x, s.edge), Math.max(0, w.level.pxW - W));
  const gap = p.x - p.w / 2 - s.edge;
  s.near = gap < 74 && !s.hold;
  if (gap < 2) caught(w, s, p);
}

function caught(w, s, p) {
  const dmg = w.cheat.god ? 0 : Math.max(1, Math.round(p.maxHp * EDGE_DMG));
  p.hp -= dmg;
  w.run.damageTaken += dmg;
  w.run.edgeHits = (w.run.edgeHits || 0) + 1;
  w.combo.n = 0;
  w.combo.t = 0;
  s.caught++;
  w.emit('edgeCatch', { x: p.x, y: p.y, dmg });
  toFront(w);
  s.wait = 50;
  if (p.hp <= 0) w.killPlayer();
}

// Puts the player on safe ground at the front of the screen.
export function toFront(w) {
  const p = w.player, s = w.scroll;
  const spot = safeSpot(w, s.edge);
  if (!spot) return false;
  if (p.rope) p.rope.held = false;
  Object.assign(p, { x: spot.x, y: spot.y, vx: 0, vy: 0, h: 24, state: 'normal', dash: null, cast: null, slash: null, flip: null, rope: null, slamLanded: false, twinSlam: false, chargeT: 0, boostT: 0, rushT: 0, swift: 0, lance: null, slashBuf: null, grounded: true, inv: EDGE_GUARD, facing: 1 });
  p.lastSafe = { x: spot.x, y: spot.y };
  w.camera.follow(p, w.level, true);
  w.camera.x = Math.max(w.camera.x, s.edge);
  w.camera.clamp(w.level);
  w.emit('edgeBack', { x: p.x, y: p.y });
  return true;
}

export function safeSpot(w, edge) {
  const L = w.level, W = w.camera.w;
  const want = edge + W * AHEAD, from = edge + W * 0.25;
  let best = null, bd = 1e9;
  for (const [tx, ty] of L.meta.safe || []) {
    const x = tx * TS + 8, d = Math.abs(x - want) * (x > want ? 1 : 1.3);
    if (x < from || d >= bd || !stands(L, tx, ty)) continue;
    bd = d;
    best = { x, y: ty * TS };
  }
  return best;
}
// Still there? (planks may have crumbled, doors may have shut)
export function stands(L, tx, ty) {
  const t = L.tile(tx, ty);
  if (!isSolidTile(t) && t !== T.ONEWAY) return false;
  return [1, 2].every((k) => { const a = L.tile(tx, ty - k); return !isSolidTile(a) && a !== T.LAVA && a !== T.BLIGHT; });
}
