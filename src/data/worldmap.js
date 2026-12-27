// The walkable world map (plan 3.10.2): one continuous 3/4-view overworld.
// Village in the west, Orchard Road (Act 1) winding east to the Shogun's keep,
// the chasm (needs Dash-Slice), the Echo Caverns (Act 2) beyond it, and the
// lava lake (needs Flame Guard) leading south to the Molten Lake (Act 3).
// West of the lake the cliffs (Gale Sheath) climb to the Frost Peaks (Act 4);
// a rockfall (Stonebreaker) seals the Storm Coast (Act 5) below them; and a
// bank of blight fog (Spirit Charm) hides the Rotten Grove (Act 6) in the far
// south. Generated deterministically from the layout below.
import { Rng } from '../core/rng.js';

export const MT = {
  GRASS: 0, ROAD: 1, TREE: 2, WATER: 3, ROCK: 4, FLOWER: 5, BRIDGE: 6, CHASM: 7, LAVA: 8, BUILDING: 9,
  CAVE: 10, CAVEROAD: 11, BASALT: 12, ASHROAD: 13, PLAZA: 14, FENCE: 15, CRYSTAL: 16, SAND: 17,
  // Acts 4-6
  SNOW: 18, SNOWROAD: 19, PINE: 20, CLIFF: 21, SHORE: 22, RUBBLE: 23, GROVE: 24, GROVEROAD: 25, DEADTREE: 26, FOG: 27,
  SPIRITTREE: 28, // looks like the trees around it; walkable with the Spirit Charm (hidden paths)
  STORMROAD: 29,
  // the three roads (M10)
  EDGE: 30, EDGEROAD: 31, MOONTREE: 32,
  CRAG: 33, CRAGROAD: 34, BOULDER: 35,
  PLAIN: 36, PLAINROAD: 37, WINDTREE: 38,
};
const WALK = new Set([MT.GRASS, MT.ROAD, MT.FLOWER, MT.BRIDGE, MT.CAVE, MT.CAVEROAD, MT.BASALT, MT.ASHROAD, MT.PLAZA, MT.SAND,
  MT.SNOW, MT.SNOWROAD, MT.SHORE, MT.GROVE, MT.GROVEROAD, MT.STORMROAD, MT.EDGE, MT.EDGEROAD, MT.CRAG, MT.CRAGROAD, MT.PLAIN, MT.PLAINROAD]);
export const MAP_W = 136, MAP_H = 214, MTS = 16;
// Gate terrain: impassable except where the road crosses, with the right key part.
export const GATE_TILES = new Set([MT.CHASM, MT.LAVA, MT.CLIFF, MT.RUBBLE, MT.FOG]);

// Level nodes, with bends (waypoints) on the way to each node.
const NODES = {
  '1-1': [30, 37], '1-2': [32, 30, [[30, 30]]], '1-3': [36, 25, [[36, 30]]], '1-4': [45, 25], '1-5': [53, 26, [[53, 25]]],
  '1-6': [56, 32, [[53, 32]]], '1-7': [58, 39, [[58, 32]]], '1-8': [66, 45, [[58, 45]]], '1-9': [74, 45], '1-10': [75, 38, [[75, 45]]],
  '1-11': [80, 34, [[80, 38]]], '1-12': [80, 26], '1-13': [87, 25, [[80, 25]]], '1-14': [95, 25], '1-15': [97, 32, [[97, 25]]],
  // Act 2: a serpentine through the caverns, ending above the lava causeway
  '2-1': [106, 32], '2-2': [113, 32], '2-3': [118, 29, [[118, 32]]], '2-4': [118, 22], '2-5': [118, 15],
  '2-6': [113, 12, [[118, 12]]], '2-7': [110, 7, [[110, 12]]], '2-8': [115, 4, [[110, 4]]], '2-9': [122, 4], '2-10': [129, 4],
  '2-11': [131, 10, [[131, 4]]], '2-12': [131, 17], '2-13': [131, 24], '2-14': [131, 31], '2-15': [131, 38],
  // Act 3: three lanes across the molten fields
  '3-1': [131, 56], '3-2': [124, 56], '3-3': [116, 56], '3-4': [109, 56], '3-5': [102, 56],
  '3-6': [94, 56], '3-7': [94, 63], '3-8': [101, 64, [[94, 64]]], '3-9': [108, 64], '3-10': [115, 64],
  '3-11': [122, 64], '3-12': [126, 70, [[126, 64]]], '3-13': [119, 72, [[126, 72]]], '3-14': [113, 72], '3-15': [106, 72],
  // Act 4: up the cliffs and west across the snowfields in switchbacks
  '4-1': [80, 72], '4-2': [78, 65, [[78, 72]]], '4-3': [73, 62, [[78, 62]]], '4-4': [68, 58, [[68, 62]]], '4-5': [60, 58],
  '4-6': [57, 64, [[58, 58], [58, 64]]], '4-7': [50, 66, [[50, 64]]], '4-8': [46, 72, [[50, 72]]], '4-9': [42, 67, [[42, 72]]], '4-10': [37, 64, [[42, 64]]],
  '4-11': [33, 58, [[34, 64], [34, 58]]], '4-12': [26, 58], '4-13': [26, 66], '4-14': [27, 74, [[26, 74]]], '4-15': [36, 74],
  // Act 5: down through the rockfall, then east along the coast
  '5-1': [31, 85, [[31, 74]]], '5-2': [42, 92, [[31, 92]]], '5-3': [52, 85, [[52, 92]]], '5-4': [62, 92, [[62, 85]]], '5-5': [72, 85, [[72, 92]]],
  '5-6': [82, 92, [[82, 85]]], '5-7': [92, 85, [[92, 92]]], '5-8': [102, 92, [[102, 85]]], '5-9': [112, 85, [[112, 92]]], '5-10': [122, 92, [[122, 85]]],
  // Act 6: over the sea, through the fog, and west into the grove
  '6-1': [129, 111, [[129, 92]]], '6-2': [118, 118, [[129, 118]]], '6-3': [106, 111, [[106, 118]]], '6-4': [94, 118, [[94, 111]]], '6-5': [82, 111, [[82, 118]]],
  '6-6': [70, 118, [[70, 111]]], '6-7': [58, 111, [[58, 118]]], '6-8': [46, 118, [[46, 111]]], '6-9': [34, 111, [[34, 118]]], '6-10': [14, 116, [[22, 111], [22, 116]]],
  // The three roads: past the fork, the Path of the Edge runs east and back
  'K-1': [25, 135, [[14, 135]]], 'K-2': [37, 140, [[37, 135]]], 'K-3': [48, 134, [[48, 140]]], 'K-4': [59, 139, [[59, 134]]], 'K-5': [70, 134, [[70, 139]]],
  'K-6': [81, 140, [[81, 134]]], 'K-7': [92, 134, [[92, 140]]], 'K-8': [103, 139, [[103, 134]]], 'K-9': [114, 134, [[114, 139]]], 'K-10': [127, 138, [[127, 134]]],
  'K-11': [124, 150, [[127, 150]]], 'K-12': [113, 146, [[113, 150]]], 'K-13': [102, 151, [[102, 146]]], 'K-14': [91, 146, [[91, 151]]], 'K-15': [80, 151, [[80, 146]]],
  'K-16': [69, 146, [[69, 151]]], 'K-17': [58, 151, [[58, 146]]], 'K-18': [47, 146, [[47, 151]]], 'K-19': [36, 151, [[36, 146]]], 'K-20': [24, 148, [[24, 151]]],
  // and the Path of the Falling Mountain south, then east and back
  'M-1': [25, 159, [[14, 159]]], 'M-2': [37, 164, [[37, 159]]], 'M-3': [48, 158, [[48, 164]]], 'M-4': [59, 163, [[59, 158]]], 'M-5': [70, 158, [[70, 163]]],
  'M-6': [81, 164, [[81, 158]]], 'M-7': [92, 158, [[92, 164]]], 'M-8': [103, 163, [[103, 158]]], 'M-9': [114, 158, [[114, 163]]], 'M-10': [127, 162, [[127, 158]]],
  'M-11': [124, 174, [[127, 174]]], 'M-12': [113, 170, [[113, 174]]], 'M-13': [102, 175, [[102, 170]]], 'M-14': [91, 170, [[91, 175]]], 'M-15': [80, 175, [[80, 170]]],
  'M-16': [69, 170, [[69, 175]]], 'M-17': [58, 175, [[58, 170]]], 'M-18': [47, 170, [[47, 175]]], 'M-19': [36, 175, [[36, 170]]], 'M-20': [24, 172, [[24, 175]]],
  // and the Path of Lightning: west from the fork, down the edge of the world, then east and back
  'S-1': [22, 189, [[5, 135], [5, 189]]], 'S-2': [34, 194, [[34, 189]]], 'S-3': [46, 188, [[46, 194]]], 'S-4': [58, 193, [[58, 188]]], 'S-5': [70, 188, [[70, 193]]],
  'S-6': [81, 194, [[81, 188]]], 'S-7': [92, 188, [[92, 194]]], 'S-8': [103, 193, [[103, 188]]], 'S-9': [114, 188, [[114, 193]]], 'S-10': [127, 192, [[127, 188]]],
  'S-11': [124, 205, [[127, 205]]], 'S-12': [113, 200, [[113, 205]]], 'S-13': [102, 206, [[102, 200]]], 'S-14': [91, 200, [[91, 206]]], 'S-15': [80, 206, [[80, 200]]],
  'S-16': [69, 200, [[69, 206]]], 'S-17': [58, 206, [[58, 200]]], 'S-18': [47, 200, [[47, 206]]], 'S-19': [36, 206, [[36, 200]]], 'S-20': [22, 203, [[22, 206]]],
};
// The act a node belongs to (7: the roads after the ending).
export const nodeAct = (id) => parseInt(id, 10) || 7;
export const FORK = [14, 135];
const CRAG_Y = 155; // the mace's mountain begins
const PLAIN_Y = 184; // the spear's plain
const lane = (x, y) => y >= PLAIN_Y || (y >= 128 && x <= 8); // ...and the long way down to it
// The open space around a node, in tiles: Acts 1-4 have closer levels, so theirs
// is smaller (except the act bosses and one that a hidden path starts from).
const clearing = (id) => (id === '6-10' || id === 'K-20' || id === 'M-20' || id === 'S-20' ? 4 : nodeAct(id) > 4 || id.endsWith('-15') || id === '4-11' ? 2 : 1);
export const ACT_REGIONS = {
  0: { name: 'Village of Kiri', x0: 0, x1: 25, y0: 20, y1: 52 },
  1: { name: 'Orchard Road', x0: 25, x1: 102, y0: 16, y1: 54 },
  2: { name: 'Echo Caverns', x0: 105, x1: MAP_W, y0: 2, y1: 42 },
  3: { name: 'Molten Lake', x0: 90, x1: MAP_W, y0: 51, y1: 78 },
  4: { name: 'Frost Peaks', x0: 20, x1: 86, y0: 53, y1: 78 },
  5: { name: 'Storm Coast', x0: 0, x1: MAP_W, y0: 81, y1: 105 },
  6: { name: 'Rotten Grove', x0: 0, x1: MAP_W, y0: 108, y1: 127 },
  7: { name: 'The Three Roads', x0: 0, x1: MAP_W, y0: 129, y1: 155 },
  8: { name: 'The Falling Mountain', x0: 9, x1: MAP_W, y0: 155, y1: 184 },
  9: { name: 'The Lightning Plain', x0: 0, x1: MAP_W, y0: 184, y1: MAP_H },
};

export const BUILDINGS = [
  { id: 'forge', npc: 'swordsmith', name: 'Forge', x: 4, y: 26, w: 6, h: 4, roof: '#7a2a2a', door: [7, 30] },
  { id: 'shop', npc: 'merchant', name: 'Shop', x: 13, y: 26, w: 6, h: 4, roof: '#2a4a7a', door: [16, 30], needs: 'shop' },
  { id: 'chef', npc: 'chef', name: 'Sushi Bar', x: 4, y: 40, w: 6, h: 4, roof: '#c0283a', door: [7, 44] },
  { id: 'dojo', npc: 'dojo', name: 'Dojo', x: 13, y: 40, w: 7, h: 4, roof: '#3a3a3a', door: [16, 44] },
  { id: 'tailor', npc: 'tailor', name: 'Tailor', x: 19, y: 31, w: 5, h: 4, roof: '#a83a7a', door: [21, 35] },
  // boarded up until multiplayer exists
  { id: 'travel', npc: null, name: "Travellers' Gate", x: 9, y: 22, w: 6, h: 4, roof: '#4a4458', door: [11, 26], soon: true },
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
  { id: 'm_l1', x: 98, y: 68, tier: 'iron', from: [98, 64], act: 3 },
  { id: 'm_l2', x: 118, y: 74, tier: 'gold', from: [118, 72], act: 3 },
  { id: 'm_f1', x: 70, y: 68, tier: 'iron', from: [70, 62], act: 4 },
  { id: 'm_f2', x: 54, y: 59, tier: 'gold', from: [54, 64], act: 4 },
  { id: 'm_f3', x: 30, y: 66, tier: 'iron', from: [26, 66], act: 4 },
  { id: 'm_s1', x: 36, y: 96, tier: 'iron', from: [36, 92], act: 5 },
  { id: 'm_s2', x: 67, y: 88, tier: 'iron', from: [67, 92], act: 5 },
  { id: 'm_s3', x: 108, y: 96, tier: 'gold', from: [108, 92], act: 5 },
  { id: 'm_g1', x: 124, y: 124, tier: 'iron', from: [124, 118], act: 6 },
  { id: 'm_g2', x: 88, y: 124, tier: 'gold', from: [88, 118], act: 6 },
  { id: 'm_g3', x: 64, y: 124, tier: 'gold', from: [64, 118], act: 6 },
  // Spirit chests: hidden behind trees that only Spirit Sight walks through.
  // `path` lists the hidden tiles from the open ground to the chest's pocket.
  { id: 'sp_frost', x: 41, y: 56, tier: 'spirit', act: 4, path: [[37, 57], [38, 57], [39, 57]] },
  { id: 'sp_storm', x: 46, y: 82, tier: 'spirit', act: 5, path: [[48, 83], [49, 83]] },
  { id: 'sp_grove', x: 6, y: 124, tier: 'spirit', act: 6, item: 'sun_kabuto', path: [[12, 122], [12, 123], [11, 123], [10, 123], [9, 123], [8, 123]] },
];
export const MAP_BASKETS = [
  { id: 'b_village', x: 10, y: 35 },
  { id: 'b_orchard', x: 62, y: 30, from: [58, 30] },
  { id: 'b_keep', x: 92, y: 36, from: [92, 32] },
  { id: 'b_caverns', x: 124, y: 32, from: [118, 32] },
  { id: 'b_lava', x: 134, y: 65, from: [126, 64] },
  { id: 'b_frost', x: 60, y: 70, from: [58, 64] },
  { id: 'b_storm', x: 86, y: 96, from: [82, 92] },
  { id: 'b_grove', x: 112, y: 124, from: [112, 118] },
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
  { x: 92, y: 70, text: 'THE CLIFFS. ONLY A SHEATH THAT RIDES THE WIND CLIMBS HERE.' },
  { x: 33, y: 76, text: 'A ROCKFALL. ONLY A POMMEL THAT BREAKS STONE CLEARS IT.' },
  { x: 17, y: 132, text: 'THE FORK. EAST: PATH OF THE EDGE. YOUR WEAPON CHOOSES YOUR ROAD: ASK THE SWORDSMITH.' },
  { x: 12, y: 142, text: 'SOUTH: PATH OF THE FALLING MOUNTAIN. FOR THOSE WHO CARRY A MACE.' },
  { x: 8, y: 133, text: 'WEST: PATH OF LIGHTNING. FOR THOSE WHO CARRY A SPEAR.' },
  { x: 127, y: 96, text: 'THE BLIGHT FOG. ONLY SPIRIT SIGHT FINDS THE PATH.' },
];
export const START = [12, 36];
export const GATES = {
  chasm: { x0: 101, x1: 104, act: 2 }, lava: { y0: 44, y1: 50, act: 3 },
  cliff: { x0: 86, x1: 89, act: 4 }, rubble: { y0: 78, y1: 80, act: 5 }, fog: { y0: 105, y1: 107, act: 6 },
};
// The gates can only be crossed where the road meets them: the chasm along
// the road rows, the lava lake along the causeway corridor, and so on.
export function crossing(t, x, y) {
  if (t === MT.CHASM) return y >= 31 && y <= 34;
  if (t === MT.LAVA) return x >= 130 && x <= 133;
  if (t === MT.CLIFF) return y >= 72 && y <= 73;
  if (t === MT.RUBBLE) return x >= 31 && x <= 32;
  if (t === MT.FOG) return x >= 129 && x <= 130;
  return false;
}
// The floor and road tiles for a map position (by region).
export function floorAt(x, y) {
  if (lane(x, y)) return MT.PLAIN;
  if (y >= CRAG_Y) return MT.CRAG;
  if (y >= 128) return MT.EDGE;
  if (y >= 108) return MT.GROVE;
  if (y >= 81) return MT.SHORE;
  if (y > 51) return x >= 86 ? MT.BASALT : MT.SNOW;
  return x >= 105 ? MT.CAVE : MT.GRASS;
}
function roadAt(x, y) {
  if (lane(x, y)) return MT.PLAINROAD;
  if (y >= CRAG_Y) return MT.CRAGROAD;
  if (y >= 128) return MT.EDGEROAD;
  if (y >= 108) return MT.GROVEROAD;
  if (y >= 81) return MT.STORMROAD;
  if (y > 51) return x >= 86 ? MT.ASHROAD : MT.SNOWROAD;
  return x >= 105 ? MT.CAVEROAD : MT.ROAD;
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
  fill(86, 51, W - 1, 77, MT.ROCK);
  // Act 4-6 regions and their gates
  fill(0, 53, 85, 77, MT.PINE);
  fill(86, 52, 89, 77, MT.CLIFF);
  fill(0, 78, W - 1, 80, MT.RUBBLE);
  fill(0, 81, W - 1, 104, MT.ROCK);
  fill(0, 98, W - 1, 104, MT.WATER);
  fill(0, 105, W - 1, 107, MT.FOG);
  fill(0, 108, W - 1, 127, MT.DEADTREE);
  fill(0, 128, W - 1, CRAG_Y - 1, MT.MOONTREE);
  fill(0, CRAG_Y, W - 1, H - 1, MT.BOULDER);
  fill(0, PLAIN_Y, W - 1, H - 1, MT.WINDTREE);
  fill(0, 128, 8, PLAIN_Y - 1, MT.WINDTREE);
  fill(FORK[0] - 4, FORK[1] - 3, FORK[0] + 5, FORK[1] + 4, MT.EDGE); // the fork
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
        else if (GATE_TILES.has(cur)) { /* gate terrain stays */ } else set(x + dx, y + dy, t(x + dx, y + dy));
      }
      pts.push([x, y]);
    };
    put();
    while (x !== x1) { x += Math.sign(x1 - x); put(); }
    while (y !== y1) { y += Math.sign(y1 - y); put(); }
    return pts;
  };
  const roadType = (x, y) => roadAt(x, y);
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
    const tf = act3 ? (x, y) => (y > 51 ? MT.ASHROAD : roadAt(x, y)) : roadType;
    const pts = [];
    if (id === 'M-1' || id === 'S-1') prev = FORK; // every road begins at the fork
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
    const a = nodeAct(id);
    const t = a === 7 ? floorAt(nx, ny) : a === 3 ? MT.BASALT : a === 2 ? MT.CAVE : a === 4 ? MT.SNOW : a === 5 ? MT.SHORE : a === 6 ? MT.GROVE : MT.GRASS;
    const r = clearing(id);
    for (let y = ny - r; y <= ny + r + 1; y++) for (let x = nx - r; x <= nx + r + 1; x++) {
      const c = get(x, y);
      if (BLOCKERS.has(c)) set(x, y, t);
    }
  }
  // spurs to chests and baskets
  const spur = (e) => {
    if (e.path) {
      // a hidden pocket reached through spirit trees
      for (let y = e.y - 1; y <= e.y + 1; y++) for (let x = e.x - 1; x <= e.x + 1; x++) set(x, y, floorAt(x, y));
      for (const [x, y] of e.path) set(x, y, MT.SPIRITTREE);
      return;
    }
    if (!e.from) return;
    road(e.from[0], e.from[1], e.x, e.y, (x) => floorAt(x, e.y));
    for (let y = e.y - 1; y <= e.y + 1; y++) for (let x = e.x - 1; x <= e.x + 1; x++) {
      const c = get(x, y);
      if (BLOCKERS.has(c)) set(x, y, floorAt(x, y));
    }
  };
  MAP_CHESTS.forEach(spur);
  MAP_BASKETS.forEach(spur);
  // soften road edges: grass / flowers / crystals next to roads
  const isRoad = (t) => t === MT.ROAD || t === MT.CAVEROAD || t === MT.ASHROAD || t === MT.SNOWROAD || t === MT.STORMROAD || t === MT.GROVEROAD || t === MT.EDGEROAD || t === MT.CRAGROAD || t === MT.PLAINROAD;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const c = get(x, y);
    if (!BLOCKERS.has(c)) continue;
    const near = isRoad(get(x - 1, y)) || isRoad(get(x + 1, y)) || isRoad(get(x, y - 1)) || isRoad(get(x, y + 1));
    if (near && rng.chance(0.45)) {
      if (c === MT.TREE) set(x, y, rng.chance(0.25) ? MT.FLOWER : MT.GRASS);
      else if (c === MT.ROCK && y <= 51) set(x, y, rng.chance(0.12) ? MT.CRYSTAL : MT.CAVE);
      else set(x, y, floorAt(x, y));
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
  // the keep beyond the last Act 1 level to the chasm edge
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
  const passT = (t, x, y) => WALK.has(t) || crossing(t, x, y) || t === MT.SPIRITTREE;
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
  const inClearing = (x, y) => order.some((n) => {
    const r = Math.min(2, clearing(n));
    return x >= NODES[n][0] - r && x <= NODES[n][0] + r + 1 && y >= NODES[n][1] - r && y <= NODES[n][1] + r + 1;
  });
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
      if (inClearing(tx, ty) || GATE_TILES.has(t) || t === MT.BRIDGE || t === MT.WATER || t === MT.PLAZA || t === MT.SPIRITTREE) return null;
    }
    return tiles;
  };
  for (const id of order.slice(1)) {
    if (id === 'M-1' || id === 'S-1') continue; // K-20 does not open it: the choice of weapon does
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
// Tiles that block (trees, rock, pines, dead trees).
const BLOCKERS = new Set([MT.TREE, MT.ROCK, MT.PINE, MT.DEADTREE, MT.MOONTREE, MT.BOULDER, MT.WINDTREE]);
