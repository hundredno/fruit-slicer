// The walkable world map (plan 3.10.2): one continuous 3/4-view overworld.
// Village in the west, Orchard Road (Act 1) winding east to the Shogun's keep,
// the chasm (needs Dash-Slice), the Echo Caverns (Act 2) beyond it, and the
// lava lake (needs Flame Guard) leading south to the Molten Lake (Act 3).
// Generated deterministically from the layout below.
import { Rng } from '../core/rng.js';

export const MT = {
  GRASS: 0, ROAD: 1, TREE: 2, WATER: 3, ROCK: 4, FLOWER: 5, BRIDGE: 6, CHASM: 7, LAVA: 8, BUILDING: 9,
  CAVE: 10, CAVEROAD: 11, BASALT: 12, ASHROAD: 13, PLAZA: 14, FENCE: 15, CRYSTAL: 16, SAND: 17,
};
const WALK = new Set([MT.GRASS, MT.ROAD, MT.FLOWER, MT.BRIDGE, MT.CAVE, MT.CAVEROAD, MT.BASALT, MT.ASHROAD, MT.PLAZA, MT.SAND]);
export const MAP_W = 136, MAP_H = 76, MTS = 16;

// Level nodes, with bends (waypoints) on the way to each node.
const NODES = {
  '1-1': [30, 37], '1-2': [36, 30, [[30, 30]]], '1-3': [45, 25, [[36, 25]]], '1-4': [53, 32, [[53, 25]]], '1-5': [58, 41, [[58, 32]]],
  '1-6': [67, 45, [[58, 45]]], '1-7': [75, 38, [[75, 45]]], '1-8': [80, 30, [[80, 38]]], '1-9': [89, 25, [[80, 25]]], '1-10': [97, 32, [[97, 25]]],
  // Act 2: a serpentine through the caverns, ending above the lava causeway
  '2-1': [110, 32, [[104, 32]]], '2-2': [118, 26, [[118, 32]]], '2-3': [118, 16], '2-4': [110, 12, [[118, 12]]], '2-5': [110, 4],
  '2-6': [122, 4], '2-7': [131, 8, [[131, 4]]], '2-8': [131, 18], '2-9': [131, 28], '2-10': [131, 38],
  // Act 3: three lanes across the molten fields
  '3-1': [131, 56], '3-2': [121, 56], '3-3': [111, 56], '3-4': [101, 56], '3-5': [94, 64, [[94, 56]]],
  '3-6': [105, 64], '3-7': [116, 64], '3-8': [126, 64], '3-9': [126, 72], '3-10': [108, 72],
};
export const ACT_REGIONS = {
  0: { name: 'Village of Kiri', x0: 0, x1: 25, y0: 20, y1: 52 },
  1: { name: 'Orchard Road', x0: 25, x1: 102, y0: 16, y1: 54 },
  2: { name: 'Echo Caverns', x0: 105, x1: MAP_W, y0: 2, y1: 42 },
  3: { name: 'Molten Lake', x0: 90, x1: MAP_W, y0: 51, y1: MAP_H },
};

export const BUILDINGS = [
  { id: 'forge', npc: 'swordsmith', name: 'Forge', x: 4, y: 26, w: 6, h: 4, roof: '#7a2a2a', door: [7, 30] },
  { id: 'shop', npc: 'merchant', name: 'Shop', x: 13, y: 26, w: 6, h: 4, roof: '#2a4a7a', door: [16, 30], needs: 'shop' },
  { id: 'chef', npc: 'chef', name: 'Sushi Bar', x: 4, y: 40, w: 6, h: 4, roof: '#c0283a', door: [7, 44] },
  { id: 'dojo', npc: 'dojo', name: 'Dojo', x: 13, y: 40, w: 7, h: 4, roof: '#3a3a3a', door: [16, 44] },
  { id: 'tailor', npc: 'tailor', name: 'Tailor', x: 19, y: 31, w: 5, h: 4, roof: '#a83a7a', door: [21, 35] },
];

// Map chests (plan: wander the map to find them) and food baskets.
export const MAP_CHESTS = [
  { id: 'm_village', x: 2, y: 49, tier: 'wood' },
  { id: 'm_o1', x: 33, y: 42, tier: 'wood', from: [30, 37] },
  { id: 'm_o2', x: 41, y: 20, tier: 'wood', from: [41, 25] },
  { id: 'm_o3', x: 63, y: 37, tier: 'iron', from: [58, 37] },
  { id: 'm_o4', x: 70, y: 51, tier: 'wood', from: [70, 45] },
  { id: 'm_o5', x: 86, y: 19, tier: 'iron', from: [86, 25] },
  { id: 'm_o6', x: 93, y: 43, tier: 'gold', from: [93, 32] },
  { id: 'm_c1', x: 113, y: 22, tier: 'iron', from: [118, 22], act: 2 },
  { id: 'm_c2', x: 125, y: 22, tier: 'iron', from: [131, 22], act: 2 },
  { id: 'm_c3', x: 125, y: 12, tier: 'gold', from: [131, 12], act: 2 },
  { id: 'm_l1', x: 95, y: 71, tier: 'iron', from: [94, 64], act: 3 },
  { id: 'm_l2', x: 118, y: 74, tier: 'gold', from: [118, 72], act: 3 },
];
export const MAP_BASKETS = [
  { id: 'b_village', x: 10, y: 35 },
  { id: 'b_orchard', x: 62, y: 30, from: [58, 30] },
  { id: 'b_keep', x: 92, y: 36, from: [92, 32] },
  { id: 'b_caverns', x: 124, y: 32, from: [118, 32] },
  { id: 'b_lava', x: 134, y: 65, from: [126, 64] },
];
export const VILLAGE_NPCS = [
  { id: 'swordsmith', x: 10.5, y: 30.5 },
  { id: 'merchant', x: 19.5, y: 30.5, needs: 'shop' },
  { id: 'chef', x: 10.5, y: 44.5 },
  { id: 'dojo', x: 20.5, y: 44.5 },
  { id: 'tailor', x: 23, y: 36.5 },
];
export const SIGNS = [
  { x: 25, y: 35, text: 'ORCHARD ROAD - EAST' },
  { x: 101, y: 31, text: 'THE CHASM. ONLY A BLADE THAT CUTS THE AIR CROSSES HERE.' },
  { x: 129, y: 42, text: 'THE LAVA LAKE. WADE IN ONLY WITH THE FLAME GUARD.' },
];
export const START = [12, 36];
export const GATES = { chasm: { x0: 101, x1: 104, act: 2 }, lava: { y0: 44, y1: 50, act: 3 } };
// The gates can only be crossed where the road meets them: the chasm along
// the road rows, the lava lake along the causeway corridor.
export function crossing(t, x, y) {
  if (t === MT.CHASM) return y >= 31 && y <= 34;
  if (t === MT.LAVA) return x >= 130 && x <= 133;
  return false;
}

export function buildMap() {
  const W = MAP_W, H = MAP_H;
  const g = new Uint8Array(W * H).fill(MT.TREE);
  const rng = new Rng(9091);
  const set = (x, y, t) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y * W + x] = t; };
  const get = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? g[y * W + x] : MT.TREE);
  const fill = (x0, y0, x1, y1, t) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, t); };
  // terrain bases
  fill(ACT_REGIONS[2].x0 - 1, 0, W - 1, 43, MT.ROCK);
  fill(86, 51, W - 1, H - 1, MT.ROCK);
  // village clearing
  fill(1, 22, 24, 50, MT.GRASS);
  fill(6, 32, 22, 38, MT.PLAZA);
  for (let y = 22; y <= 50; y++) { set(0, y, MT.FENCE); }
  fill(0, 21, 24, 21, MT.FENCE);
  fill(0, 51, 24, 51, MT.FENCE);
  fill(2, 46, 5, 48, MT.WATER);
  // chasm (gate to Act 2)
  for (let y = 0; y < 52; y++) for (let x = 101; x <= 104; x++) set(x, y, x === 101 || x === 104 ? (get(x, y) === MT.TREE ? MT.ROCK : MT.ROCK) : MT.CHASM);
  // lava lake (gate to Act 3)
  fill(86, 44, W - 1, 50, MT.LAVA);
  // river through the orchard with bridges
  for (let y = 16; y < 54; y++) {
    const x = Math.round(62 + Math.sin(y * 0.35) * 2);
    set(x, y, MT.WATER);
    set(x + 1, y, MT.WATER);
  }
  // roads
  const centre = [];
  const road = (x0, y0, x1, y1, t) => {
    let x = x0, y = y0;
    const pts = [];
    const put = () => {
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const cur = get(x + dx, y + dy);
        if (cur === MT.WATER) set(x + dx, y + dy, MT.BRIDGE);
        else if (cur === MT.CHASM || cur === MT.LAVA) { /* gate terrain stays */ } else set(x + dx, y + dy, t(x + dx));
      }
      pts.push([x, y]);
    };
    put();
    while (x !== x1) { x += Math.sign(x1 - x); put(); }
    while (y !== y1) { y += Math.sign(y1 - y); put(); }
    return pts;
  };
  const roadType = (x) => (x >= 105 ? MT.CAVEROAD : MT.ROAD);
  const ashType = () => MT.ASHROAD;
  // village gate -> 1-1
  road(22, 36, 30, 37, roadType);
  const segs = {};
  const order = Object.keys(NODES);
  let prev = [30, 37];
  for (const id of order) {
    const [nx, ny, bends] = NODES[id];
    if (id === '1-1') { prev = [nx, ny]; continue; }
    const act3 = id.startsWith('3-');
    const tf = act3 ? ashType : roadType;
    const pts = [];
    let cur = prev;
    for (const b of bends || []) {
      pts.push(...road(cur[0], cur[1], b[0], b[1], tf));
      cur = b;
    }
    pts.push(...road(cur[0], cur[1], nx, ny, tf));
    segs[id] = pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
    centre.push(...pts);
    prev = [nx, ny];
  }
  // clearings around nodes
  for (const id of order) {
    const [nx, ny] = NODES[id];
    const t = id.startsWith('3-') ? MT.BASALT : id.startsWith('2-') ? MT.CAVE : MT.GRASS;
    for (let y = ny - 2; y <= ny + 3; y++) for (let x = nx - 2; x <= nx + 3; x++) {
      const c = get(x, y);
      if (c === MT.TREE || c === MT.ROCK) set(x, y, t);
    }
  }
  // spurs to chests and baskets
  const spur = (e) => {
    if (!e.from) return;
    const floor = (x, y) => (y > 51 ? MT.BASALT : x >= 105 ? MT.CAVE : MT.GRASS);
    road(e.from[0], e.from[1], e.x, e.y, (x) => floor(x, e.y));
    for (let y = e.y - 1; y <= e.y + 1; y++) for (let x = e.x - 1; x <= e.x + 1; x++) {
      const c = get(x, y);
      if (c === MT.TREE || c === MT.ROCK) set(x, y, floor(x, y));
    }
  };
  MAP_CHESTS.forEach(spur);
  MAP_BASKETS.forEach(spur);
  // soften road edges: grass / flowers / crystals next to roads
  const isRoad = (t) => t === MT.ROAD || t === MT.CAVEROAD || t === MT.ASHROAD;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const c = get(x, y);
    if (c !== MT.TREE && c !== MT.ROCK) continue;
    const near = isRoad(get(x - 1, y)) || isRoad(get(x + 1, y)) || isRoad(get(x, y - 1)) || isRoad(get(x, y + 1));
    if (near && rng.chance(0.45)) {
      if (c === MT.TREE) set(x, y, rng.chance(0.25) ? MT.FLOWER : MT.GRASS);
      else set(x, y, y > 51 ? MT.BASALT : rng.chance(0.12) ? MT.CRYSTAL : MT.CAVE);
    }
  }
  // buildings
  for (const b of BUILDINGS) {
    fill(b.x, b.y, b.x + b.w - 1, b.y + b.h - 1, MT.BUILDING);
    set(b.door[0], b.door[1], MT.PLAZA);
    set(b.door[0], b.door[1] + 1, MT.PLAZA);
  }
  // a road link from the village plaza to each door
  for (const b of BUILDINGS) road(b.door[0], b.door[1] + 1, b.door[0], 36, () => MT.PLAZA);
  // the keep beyond 1-10 to the chasm edge
  road(97, 32, 100, 32, roadType);
  road(105, 32, 110, 32, roadType);
  // lava crossing approach (caverns -> lava -> molten)
  road(131, 39, 131, 43, roadType);
  // thicket positions: the 4th road tile after each node
  const thickets = {};
  const prevOf = {};
  for (let i = 1; i < order.length; i++) prevOf[order[i]] = order[i - 1];
  // Thickets: pick a spot on each road where a bramble grown across the whole
  // corridor really cuts the next node off (verified by flood fill, with the
  // chasm and lava counted as open so act gates can't hide a leak).
  const passT = (t, x, y) => WALK.has(t) || crossing(t, x, y);
  const blocked = new Uint8Array(W * H);
  const reachable = (a, b2) => {
    const seen = new Uint8Array(W * H);
    const q = [a[1] * W + a[0]];
    const goal = b2[1] * W + b2[0];
    seen[q[0]] = 1;
    for (let i = 0; i < q.length; i++) {
      const c = q[i];
      if (c === goal) return true;
      const x = c % W, y = (c / W) | 0;
      for (const n of [c - 1, c + 1, c - W, c + W]) {
        const nx = n % W, ny = (n / W) | 0;
        if (n < 0 || n >= W * H || Math.abs(nx - x) + Math.abs(ny - y) !== 1 || seen[n] || blocked[n] || !passT(g[n], nx, ny)) continue;
        seen[n] = 1;
        q.push(n);
      }
    }
    return false;
  };
  const inClearing = (x, y) => order.some((n) => x >= NODES[n][0] - 2 && x <= NODES[n][0] + 3 && y >= NODES[n][1] - 2 && y <= NODES[n][1] + 3);
  const tryThicket = (x, y, hz) => {
    const tiles = hz ? [[x, y], [x, y + 1]] : [[x, y], [x + 1, y]];
    // grow outwards across verges until something solid
    for (const [d, sx, sy] of hz ? [[-1, x, y - 1], [1, x, y + 2]] : [[-1, x - 1, y], [1, x + 2, y]]) {
      let tx = sx, ty = sy, n = 0;
      while (passT(get(tx, ty), tx, ty)) {
        if (++n > 4) return null; // corridor too wide here
        tiles.push([tx, ty]);
        if (hz) ty += d; else tx += d;
      }
    }
    for (const [tx, ty] of tiles) {
      const t = get(tx, ty);
      if (inClearing(tx, ty) || t === MT.CHASM || t === MT.LAVA || t === MT.BRIDGE || t === MT.WATER || t === MT.PLAZA) return null;
    }
    return tiles;
  };
  for (const id of order.slice(1)) {
    const pts = segs[id];
    if (!pts || pts.length < 5) continue;
    const from = NODES[prevOf[id]], to = NODES[id];
    // prefer the middle of the road, then work outwards
    const mid = pts.length >> 1;
    const cand = [];
    for (let d = 0; d < pts.length; d++) for (const j of d ? [mid - d, mid + d] : [mid]) if (j >= 1 && j < pts.length - 1) cand.push(j);
    let done = false;
    for (const j of cand) {
      const [x, y] = pts[j];
      const hz = pts[j - 1][1] === y && pts[j + 1][1] === y;
      const vt = pts[j - 1][0] === x && pts[j + 1][0] === x;
      if (!hz && !vt) continue; // corner
      const tiles = tryThicket(x, y, hz);
      if (!tiles) continue;
      for (const [tx, ty] of tiles) blocked[ty * W + tx] = 1;
      if (!reachable(from, to)) {
        thickets[prevOf[id]] = tiles;
        done = true;
        break;
      }
      for (const [tx, ty] of tiles) blocked[ty * W + tx] = 0;
    }
    if (!done && typeof process !== 'undefined' && process.env && process.env.VITEST) console.warn('no clean thicket spot for', id);
  }
  return {
    w: W, h: H, tiles: g, nodes: Object.fromEntries(order.map((id) => [id, { id, x: NODES[id][0], y: NODES[id][1] }])),
    order, thickets, buildings: BUILDINGS, chests: MAP_CHESTS, baskets: MAP_BASKETS, npcs: VILLAGE_NPCS, signs: SIGNS, start: START,
  };
}

export const walkableTile = (t) => WALK.has(t);
