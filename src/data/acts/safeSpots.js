// Where the moving road may put you down: every place a runner can stand and
// still get on to the end of the block from. Worked out on the finished tiles by
// walking the level backwards from the start of each block.
import { T, isSolidTile } from '../../game/sim/level.js';

const FIRM = new Set([T.GROUND, T.STONE, T.ONEWAY]);
const BAD = new Set([T.LAVA, T.WATER, T.BLIGHT]);

export function safeSpots(out, spans, end) {
  const { w, h, tiles } = out;
  const at = (x, y) => (y < 0 ? T.EMPTY : x < 0 || x >= w || y >= h ? T.STONE : tiles[y * w + x]);
  const free = (x, y) => { const t = at(x, y); return !isSolidTile(t) && !BAD.has(t); };
  const stand = (x, y) => FIRM.has(at(x, y)) && free(x, y - 1) && free(x, y - 2) && at(x, y - 1) !== T.ONEWAY;
  // room for a body to go up, over and down between two places
  const way = (x0, y0, x1, y1) => {
    const top = Math.min(y0, y1) - 1;
    for (let y = y0 - 1; y >= top - 1; y--) if (!free(x0, y)) return false;
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) if (!free(x, top) || !free(x, top - 1)) return false;
    for (let y = y1 - 1; y >= top - 1; y--) if (!free(x1, y)) return false;
    return true;
  };
  const ok = new Uint8Array(w * h), queue = [];
  const seed = (x, y) => { if (stand(x, y) && !ok[y * w + x]) { ok[y * w + x] = 1; queue.push([x, y]); } };
  for (const s of spans) for (let k = 0; k < 3; k++) seed(s.x0 + k, s.g0);
  for (let k = 0; k < 3; k++) seed(end + k, spans.at(-1).g1);
  while (queue.length) {
    const [x, y] = queue.pop();
    // from (a, b) to (x, y): up at most 2 rows, down any, 3 columns of gap
    for (let a = x - 4; a <= x + 3; a++) for (let b = Math.max(1, y - 9); b <= Math.min(h - 1, y + 2); b++) {
      if (a < 0 || a >= w || ok[b * w + a] || !stand(a, b) || !way(a, b, x, y)) continue;
      ok[b * w + a] = 1;
      queue.push([a, b]);
    }
  }
  // steady footing on both sides, and nothing nasty on the spot itself
  const traps = out.spawns.filter((s) => ['vent', 'scythe', 'roller'].includes(s.type));
  const list = [];
  let i = 0;
  for (let x = 2; x < end; x++) {
    while (i < spans.length - 1 && x >= spans[i].x1) i++;
    const s = spans[i], k = Math.min(1, Math.max(0, (x - s.x0) / Math.max(1, s.x1 - s.x0))), road = s.g0 + (s.g1 - s.g0) * k;
    let best = -1;
    for (let y = 2; y < h; y++) {
      if (!ok[y * w + x] || !FIRM.has(at(x - 1, y)) || !FIRM.has(at(x + 1, y)) || !free(x - 1, y - 1) || !free(x + 1, y - 1)) continue;
      if (best < 0 || Math.abs(y - road) < Math.abs(best - road)) best = y;
    }
    if (best >= 0 && !traps.some((t) => Math.abs(t.x - x) < 2)) list.push([x, best]);
  }
  return list;
}
