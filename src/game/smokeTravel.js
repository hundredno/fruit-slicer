// Free smoke travel on the world map: where the samurai steps out. It is a
// skill of your own, so it never looks at (or spends) the smoke bombs in the bag.
import { MT, MTS, START, crossing, walkableTile } from '../data/worldmap.js';
import { levelState, nextLevel, canChoose, ACT_GATES } from './progress.js';
import { levelDef } from '../data/levels.js';
import { ITEMS } from '../data/items.js';

const GATES = [MT.CHASM, MT.LAVA, MT.CLIFF, MT.RUBBLE, MT.FOG];
const at = (tx, ty) => ({ x: tx * MTS + 8, y: ty * MTS + 12 });

// The last open tile before the gate on the road from one level to the next.
export function gateSpot(map, from, to) {
  const W = map.w;
  const a = map.nodes[from], b = map.nodes[to];
  const start = (a.y + 1) * W + a.x + 1, goal = (b.y + 1) * W + b.x + 1;
  const prev = new Int32Array(W * map.h).fill(-1);
  const q = [start];
  prev[start] = start;
  for (let i = 0; i < q.length && prev[goal] < 0; i++) {
    const c = q[i], x = c % W, y = (c / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, n = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= map.h || prev[n] >= 0) continue;
      const t = map.tiles[n];
      if (n !== goal && !walkableTile(t) && !crossing(t, nx, ny)) continue;
      prev[n] = c;
      q.push(n);
    }
  }
  if (prev[goal] < 0) return null;
  const path = [];
  for (let c = goal; c !== start; c = prev[c]) path.push(c);
  path.reverse();
  const k = path.findIndex((c) => GATES.includes(map.tiles[c]));
  if (k < 1) return null;
  const c = path[Math.max(0, k - 2)];
  return { tx: c % W, ty: (c / W) | 0 };
}

// kind: 'village' | 'next'. Returns { x, y, text, id } or null (nothing left).
export function smokeTarget(map, save, kind) {
  if (kind === 'village') return { ...at(START[0], START[1] - 1), text: 'the village', id: null };
  const ids = map.order.filter((id) => levelDef(id));
  const id = nextLevel(save);
  if (!id) return canChoose(save) ? { ...at(START[0], START[1] - 1), text: 'the village: the swordsmith is waiting', id: null } : null;
  const n = map.nodes[id], def = levelDef(id);
  if (levelState(save, id) === 'gated') {
    const s = gateSpot(map, ids[ids.indexOf(id) - 1], id);
    if (s) return { ...at(s.tx, s.ty), id, gate: def.act, text: ACT_GATES[def.act].name + '. You need the ' + ITEMS[ACT_GATES[def.act].item].name + ' to cross' };
  }
  return { x: n.x * MTS + MTS, y: n.y * MTS + MTS + 30, id, text: id + ' ' + def.name };
}
