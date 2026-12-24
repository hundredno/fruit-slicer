// Axis-separated tile collision for bodies anchored at feet-centre (x, y).
import { TS, T, isSolidTile } from './level.js';

const EPS = 0.001;

export function overlapSolid(level, l, t, r, b) {
  const tx0 = Math.floor(l / TS), tx1 = Math.floor((r - EPS) / TS);
  const ty0 = Math.floor(t / TS), ty1 = Math.floor((b - EPS) / TS);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (level.solid(tx, ty)) return true;
  return false;
}

export function bodyOverlapsSolid(level, b, h = b.h) {
  return overlapSolid(level, b.x - b.w / 2, b.y - h, b.x + b.w / 2, b.y);
}

// Returns -1/1 when blocked by a wall, 0 otherwise.
export function moveX(b, level, dx) {
  if (!dx) return 0;
  const top = b.y - b.h, bot = b.y;
  const ty0 = Math.floor(top / TS), ty1 = Math.floor((bot - EPS) / TS);
  const nx = b.x + dx;
  if (dx > 0) {
    const tx = Math.floor((nx + b.w / 2 - EPS) / TS);
    for (let ty = ty0; ty <= ty1; ty++) {
      if (level.solid(tx, ty)) {
        b.x = tx * TS - b.w / 2;
        return 1;
      }
    }
  } else {
    const tx = Math.floor((nx - b.w / 2) / TS);
    for (let ty = ty0; ty <= ty1; ty++) {
      if (level.solid(tx, ty)) {
        b.x = (tx + 1) * TS + b.w / 2;
        return -1;
      }
    }
  }
  b.x = nx;
  return 0;
}

// Returns 1 when landing, -1 when hitting a ceiling, 0 otherwise.
export function moveY(b, level, dy, dropThrough = false) {
  if (!dy) return 0;
  const l = b.x - b.w / 2, r = b.x + b.w / 2;
  const tx0 = Math.floor(l / TS), tx1 = Math.floor((r - EPS) / TS);
  if (dy > 0) {
    const oldB = b.y, newB = b.y + dy;
    const rowOld = Math.floor((oldB - EPS) / TS), rowNew = Math.floor((newB - EPS) / TS);
    for (let ty = rowOld + 1; ty <= rowNew; ty++) {
      const top = ty * TS;
      for (let tx = tx0; tx <= tx1; tx++) {
        const t = level.tile(tx, ty);
        if (isSolidTile(t) || (!dropThrough && oldB <= top + EPS && level.plat(t, tx))) {
          b.y = top;
          return 1;
        }
      }
    }
    b.y = newB;
    return 0;
  }
  const oldT = b.y - b.h, newT = oldT + dy;
  const rowOld = Math.floor(oldT / TS), rowNew = Math.floor(newT / TS);
  for (let ty = rowOld - 1; ty >= rowNew; ty--) {
    for (let tx = tx0; tx <= tx1; tx++) {
      if (level.solid(tx, ty)) {
        b.y = (ty + 1) * TS + b.h;
        return -1;
      }
    }
  }
  b.y += dy;
  return 0;
}

// Tile type the body is standing on (or -1 if airborne). Springs win, then
// crumbling planks, then any solid, then one-way platforms.
export function supportTile(b, level, dropThrough = false) {
  const ty = Math.round(b.y / TS);
  if (Math.abs(b.y - ty * TS) > 0.01) return -1;
  const l = b.x - b.w / 2, r = b.x + b.w / 2;
  let best = -1;
  for (let tx = Math.floor(l / TS); tx <= Math.floor((r - EPS) / TS); tx++) {
    const t = level.tile(tx, ty);
    if (t === T.SPRING) return t;
    if (isSolidTile(t)) {
      if (best === -1 || best === T.ONEWAY || t === T.CRUMBLE) best = t;
    } else if (!dropThrough && best === -1 && level.plat(t, tx)) best = T.ONEWAY;
  }
  return best;
}

// Both bottom corners supported by static ground (for pit respawn points).
export function safeGround(b, level) {
  const ty = Math.round(b.y / TS);
  if (Math.abs(b.y - ty * TS) > 0.01) return false;
  const ok = (px) => {
    const t = level.tile(Math.floor(px / TS), ty);
    return t === T.GROUND || t === T.STONE || t === T.BARK || t === T.ONEWAY;
  };
  return ok(b.x - b.w / 2 - 4) && ok(b.x + b.w / 2 + 4);
}
