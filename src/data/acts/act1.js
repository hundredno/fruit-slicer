// Act 1: Orchard Road (bamboo and orchards). Ten levels assembled from the
// chunks below (plan 3.10.3). Act 1 parkour: gaps, platform staircases,
// bamboo springboards, vines, low gaps to slide under, crumbling bridges.
// Every required jump works in heavy armour (max ~2.8 tiles up, 3 across).

import { T } from '../../game/sim/level.js';

// ---------------- chunks ----------------
// Each chunk starts at c.x on ground row c.g and leaves c.x/c.g at its exit.
const CH = {
  start(c) {
    const x = c.x;
    c.flat(12);
    c.b.spawn('player', x + 2, c.g - 1);
    if (c.n === 1) {
      c.b.sign(x + 5, c.g - 1, 'A/D MOVE - W JUMP', 'STICK MOVES - JUMP BUTTON');
      c.b.sign(x + 9, c.g - 1, 'CLICK TO SLICE TOWARD CURSOR', 'TAP OR SWIPE TO SLICE');
    }
  },

  shrine(c) {
    const x = c.x;
    c.flat(10);
    c.b.spawn('checkpoint', x + 5, c.g - 1);
    c.b.coins(x + 2, c.g - 2, 2);
  },

  flat(c) {
    const x = c.x, w = 8;
    c.flat(w);
    c.b.coins(x + 2, c.g - 2, 3, 2);
  },

  // --- parkour ---
  gap(c) {
    const x = c.x, g = c.g;
    const w = c.n >= 4 && c.rng.chance(0.5) ? 3 : 2;
    c.ground(x, 5, g);
    c.ground(x + 5 + w, 5, g);
    c.b.coins(x + 5, g - 3, w);
    c.intro('gap', x + 1, 'JUMP THE GAP - FALLING COSTS HEALTH', 'JUMP THE GAP - FALLING COSTS HEALTH');
    c.x += 10 + w;
    if (c.rng.chance(0.4)) c.foe(x + 8 + w);
  },

  gapPlatforms(c) {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.b.platform(x + 5, g - 1, 3).coins(x + 5, g - 2, 3);
    c.b.platform(x + 9, g - 3, 3).coins(x + 9, g - 4, 3);
    c.ground(x + 14, 5, g);
    c.intro('bamboo', x + 1, 'HOP ACROSS THE BAMBOO');
    c.x += 19;
  },

  stairsUp(c) {
    if (!c.fits(-3)) return CH.stairsDown(c);
    const x = c.x, g = c.g;
    c.ground(x, 3, g);
    c.ground(x + 3, 3, g - 1);
    c.ground(x + 6, 3, g - 2);
    c.ground(x + 9, 5, g - 3);
    c.b.coins(x + 4, g - 3, 1).coins(x + 7, g - 4, 1).coins(x + 10, g - 5, 2);
    c.g = g - 3;
    c.x += 14;
    if (c.rng.chance(0.5)) c.foe(x + 12);
  },

  stairsDown(c) {
    if (!c.fits(3)) return CH.stairsUp(c);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.ground(x + 4, 3, g + 1);
    c.ground(x + 7, 3, g + 2);
    c.ground(x + 10, 4, g + 3);
    c.g = g + 3;
    c.x += 14;
    if (c.rng.chance(0.6)) c.foe(x + 10);
  },

  vineWall(c) {
    if (!c.fits(-5)) return CH.dropDown(c);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    c.b.vine(x + 5, g - 5, 5);
    c.ground(x + 6, 8, g - 5);
    c.b.coins(x + 5, g - 7, 1).coins(x + 8, g - 7, 3);
    c.intro('vine', x + 1, 'HOLD SPACE ON VINES TO CLIMB', 'PUSH UP ON VINES TO CLIMB');
    c.g = g - 5;
    c.x += 14;
    if (c.rng.chance(0.5)) c.foe(x + 11);
  },

  slideTunnel(c) {
    const x = c.x, g = c.g;
    c.ground(x, 15, g);
    c.b.stone(x + 5, Math.max(0, g - 8), 6, Math.min(g - 1, 7));
    c.b.coins(x + 6, g - 1, 4);
    c.intro('slide', x + 1, 'RUN + S TO SLIDE', 'RUN + PUSH DOWN TO SLIDE');
    c.x += 15;
  },

  crumbleBridge(c) {
    const x = c.x, g = c.g;
    const L = 7 + Math.min(3, Math.floor(c.n / 3));
    c.ground(x, 3, g);
    c.b.crumble(x + 3, g, L);
    c.ground(x + 3 + L, 4, g);
    c.b.coins(x + 4, g - 2, L - 2);
    c.intro('crumble', x + 1, 'KEEP MOVING ON CRUMBLING PLANKS');
    c.x += 7 + L;
  },

  springLedge(c) {
    if (!c.fits(-5)) return CH.dropDown(c);
    const x = c.x, g = c.g;
    c.ground(x, 8, g);
    c.b.spring(x + 4, g, 2);
    c.ground(x + 8, 8, g - 5);
    c.b.coins(x + 5, g - 5, 1).coins(x + 6, g - 7, 1).coins(x + 10, g - 7, 3);
    c.intro('spring', x + 1, 'BOUNCE ON BAMBOO SPRINGS');
    c.g = g - 5;
    c.x += 16;
    if (c.rng.chance(0.6)) c.foe(x + 13);
  },

  mantleSteps(c) {
    if (!c.fits(-4)) return CH.stairsDown(c);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.ground(x + 4, 4, g - 2);
    c.ground(x + 8, 6, g - 4);
    c.b.coins(x + 5, g - 4, 2).coins(x + 10, g - 6, 2);
    c.g = g - 4;
    c.x += 14;
  },

  dropDown(c) {
    if (!c.fits(3)) return CH.mantleSteps(c);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.ground(x + 5, 9, g + 3);
    c.b.coins(x + 6, g, 3);
    c.g = g + 3;
    c.x += 14;
    c.foe(x + 10);
  },

  pitHigh(c) {
    if (!c.fits(-1)) return CH.gapPlatforms(c);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.b.platform(x + 5, g - 2, 3).coins(x + 5, g - 3, 3);
    c.b.platform(x + 10, g - 3, 2).coins(x + 10, g - 4, 2);
    c.ground(x + 14, 5, g - 1);
    c.g = g - 1;
    c.x += 19;
  },

  // --- combat ---
  horde(c) {
    const x = c.x, g = c.g;
    c.flat(15);
    const n = c.count(2.2);
    for (let i = 0; i < n; i++) c.foe(x + 5 + Math.round((i * 9) / Math.max(1, n - 1)), g);
    c.b.coins(x + 3, g - 3, 3, 2);
  },

  platformFruit(c) {
    const x = c.x, g = c.g;
    c.flat(15);
    c.b.platform(x + 3, g - 3, 4);
    c.b.platform(x + 10, g - 3, 4);
    c.foe(x + 4, g - 3);
    c.foe(x + 12, g - 3);
    if (c.count(1) > 1) c.foe(x + 8, g);
    c.b.coins(x + 11, g - 4, 3);
  },

  knightYard(c) {
    if (!c.has('coconut')) return CH.horde(c);
    const x = c.x, g = c.g;
    c.flat(13);
    c.b.stone(x + 2, g - 1, 1, 1);
    c.intro('coconut', x + 1, 'SHIFT PARRIES - HIT SHIELDS FROM BEHIND', 'PARRY BASHES - HIT SHIELDS FROM BEHIND');
    c.foe(x + 8, g, 'coconut');
    if (c.n >= 6) c.foe(x + 11, g);
  },

  bruteAlley(c) {
    if (!c.has('watermelon')) return CH.horde(c);
    const x = c.x, g = c.g;
    c.flat(19);
    c.intro('watermelon', x + 1, 'BIG FRUIT: HIT HARD, JUMP THE CHARGE');
    c.foe(x + 12, g, 'watermelon');
    c.b.stone(x + 17, g - 2, 1, 2);
    c.b.coins(x + 4, g - 3, 3, 2);
  },

  bananaTower(c) {
    if (!c.has('banana')) return CH.platformFruit(c);
    const x = c.x, g = c.g;
    c.flat(15);
    c.b.stone(x + 5, g - 1, 2, 1);
    c.b.stone(x + 7, g - 3, 3, 3);
    c.intro('banana', x + 1, 'PARRY THE PEELS BACK - SHIFT', 'PARRY THE PEELS BACK');
    c.foe(x + 8, g - 3, 'banana');
    c.foe(x + 12, g);
  },

  grapeHill(c) {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.ground(x + 4, 7, g - 1);
    c.ground(x + 11, 4, g);
    const t = c.has('grape') ? 'grape' : null;
    c.foe(x + 6, g - 1, t);
    c.foe(x + 9, g - 1, t);
    c.b.coins(x + 5, g - 3, 4);
    c.x += 15;
  },

  cherryRun(c) {
    const x = c.x, g = c.g;
    c.flat(15);
    const t = c.has('cherry') ? 'cherry' : null;
    c.intro('cherry', x + 1, 'CHERRIES COME IN PAIRS');
    c.foe(x + 7, g, t);
    if (c.count(1) > 1) c.foe(x + 12, g, t);
  },

  ambush(c) {
    if (!c.fits(2)) return CH.horde(c);
    const x = c.x, g = c.g;
    c.ground(x, 3, g);
    c.ground(x + 3, 9, g + 2);
    c.ground(x + 12, 3, g);
    c.foe(x + 5, g + 2);
    c.foe(x + 9, g + 2);
    if (c.count(1) > 1) c.foe(x + 7, g + 2);
    c.x += 15;
  },

  canopy(c) {
    const x = c.x, g = c.g;
    c.flat(16);
    c.b.platform(x + 2, g - 3, 4);
    c.b.platform(x + 7, g - 5, 4).coins(x + 7, g - 6, 4);
    c.b.platform(x + 12, g - 3, 3);
    c.foe(x + 6, g);
    if (c.count(1) > 1) c.foe(x + 13, g - 3);
  },

  // --- mixed ---
  springFruit(c) {
    const x0 = c.x;
    CH.springLedge(c);
    c.foe(x0 + 14, c.g);
  },
  vineFruit(c) {
    const x0 = c.x;
    CH.vineWall(c);
    c.foe(x0 + 12, c.g);
  },
  gapFoe(c) {
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.ground(x + 7, 8, g);
    c.foe(x + 11, g, c.has('banana') && c.rng.chance(0.5) ? 'banana' : null);
    c.b.coins(x + 5, g - 3, 2);
    c.x += 15;
  },

  // --- secrets (optional; 2 per level, star 3) ---
  secretWall(c) {
    // A stone mound with a step; its cracked face hides a chest alcove.
    const x = c.x, g = c.g;
    c.flat(17);
    c.b.stone(x + 7, g - 1, 1, 1);
    c.b.stone(x + 8, g - 3, 6, 3);
    c.b.cracked(x + 8, g - 2, 1, 2);
    c.b.clear(x + 9, g - 2, 2, 2);
    c.chest(x + 9, g - 1, c.n >= 6 ? 'iron' : 'wood');
    c.intro('cracked', x + 2, 'CRACKED WALLS HIDE SECRETS - SLASH THEM');
    c.foe(x + 4, g);
  },

  secretHigh(c) {
    const x = c.x, g = c.g;
    if (g - 8 < 3) return CH.secretWall(c);
    c.flat(12);
    c.b.vine(x + 3, g - 7, 7);
    c.b.platform(x + 4, g - 7, 4);
    c.chest(x + 6, g - 8, c.n >= 6 ? 'iron' : 'wood');
    c.b.coins(x + 3, g - 9, 1);
    c.foe(x + 9, g);
  },

  // --- revisit caches (need a key part from a later act) ---
  // A ledge, a shimmering spirit rift too wide to jump, and a cache beyond:
  // jump and Dash-Slice across. Falling just drops you back on the path.
  secretRift(c) {
    const x = c.x, g = c.g;
    if (g - 6 < 2) return CH.flat(c);
    c.flat(24);
    c.b.stone(x + 3, g - 2, 2, 2);
    c.b.platform(x + 5, g - 4, 3);
    for (let i = 0; i < 7; i++) c.b.tiles[(g - 4) * c.b.w + x + 8 + i] = T.CHASM;
    c.b.platform(x + 15, g - 4, 4);
    c.cache(x + 16, g - 5, 'dashSlice');
    c.intro('rift', x + 1, 'A SPIRIT RIFT - SOMETHING WAITS BEYOND IT', 'A SPIRIT RIFT - SOMETHING WAITS BEYOND IT');
    c.foe(x + 20, g);
  },
  // A low tunnel under a mound with a lava floor: wade it with the Flame
  // Guard (or Dash-Slice over it). The way on climbs over the mound.
  secretVent(c) {
    const x = c.x, g = c.g;
    if (g - 6 < 2) return CH.flat(c);
    c.flat(20);
    c.b.stone(x + 5, g - 2, 1, 2);
    c.b.stone(x + 6, g - 4, 10, 4);
    c.b.clear(x + 8, g - 2, 8, 2);
    for (let i = 0; i < 4; i++) c.b.tiles[g * c.b.w + x + 10 + i] = T.LAVA;
    c.cache(x + 8, g - 1, 'flameGuard');
    c.foe(x + 18, g);
  },

  // --- set pieces ---
  merchant(c) {
    const x = c.x, g = c.g;
    c.flat(18);
    c.b.spawn('merchant', x + 9, g - 1);
    c.foe(x + 5, g, 'banana');
    c.foe(x + 12, g, 'apple');
    c.foe(x + 14, g, 'banana');
    c.foe(x + 16, g, 'cherry');
  },
  rival(c) {
    const x = c.x, g = c.g;
    c.flat(14);
    c.b.stone(x + 9, g - 2, 4, 2);
    c.b.spawn('rival', x + 10, g - 3);
  },

  // --- arenas ---
  arena(c, def) {
    const x = c.x, g = c.g;
    c.flat(34);
    c.b.platform(x + 8, g - 3, 4);
    c.b.platform(x + 22, g - 3, 4);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 34, bossX: x + 22, boss: def.captain };
  },
  shogunArena(c, def) {
    const x = c.x, g = c.g;
    c.flat(40);
    c.b.platform(x + 7, g - 3, 4);
    c.b.platform(x + 17, g - 5, 6);
    c.b.platform(x + 29, g - 3, 4);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 40, bossX: x + 26, boss: def.captain, cutscene: 'shogun_intro' };
  },
};

const PARKOUR = ['gap', 'gapPlatforms', 'stairsUp', 'stairsDown', 'vineWall', 'slideTunnel', 'crumbleBridge', 'springLedge', 'mantleSteps', 'dropDown', 'pitHigh'];
const COMBAT = ['horde', 'platformFruit', 'knightYard', 'bruteAlley', 'bananaTower', 'grapeHill', 'cherryRun', 'ambush', 'canopy', 'springFruit', 'vineFruit', 'gapFoe'];

// ---------------- levels ----------------
// pool: fruit weights. introduce: elements that get a tutorial sign here.
export const ACT1 = {
  n: 1,
  id: 'act1',
  name: 'Orchard Road',
  biome: 'orchard',
  music: 'orchard',
  chunks: CH,
  parkour: PARKOUR,
  combat: COMBAT,
  levels: [
    { id: '1-1', n: 1, name: 'Bamboo Gate', seed: 1101, length: 12, pool: { apple: 1 },
      parkour: ['gap', 'gapPlatforms', 'stairsUp', 'stairsDown'], combat: ['horde', 'platformFruit', 'canopy'],
      introduce: ['gap', 'bamboo', 'cracked'], introChunks: ['gap', 'gapPlatforms'], captain: 'captain_ringo', glow: 0.1 },
    { id: '1-2', n: 2, name: 'Cherry Lane', seed: 1202, length: 13, pool: { apple: 3, cherry: 3 },
      parkour: ['gap', 'gapPlatforms', 'stairsUp', 'stairsDown', 'vineWall', 'crumbleBridge'], combat: ['horde', 'platformFruit', 'canopy', 'cherryRun', 'vineFruit'],
      introduce: ['vine', 'crumble', 'cherry'], introChunks: ['cherryRun', 'vineWall', 'crumbleBridge'], captain: 'captain_sakuranbo' },
    { id: '1-3', n: 3, name: 'Vineyard Steps', seed: 1303, length: 14, pool: { apple: 2, cherry: 2, grape: 3 },
      parkour: ['gap', 'gapPlatforms', 'stairsUp', 'vineWall', 'crumbleBridge', 'slideTunnel', 'mantleSteps', 'stairsDown'], combat: ['horde', 'platformFruit', 'grapeHill', 'cherryRun', 'ambush', 'vineFruit'],
      introduce: ['slide'], introChunks: ['grapeHill', 'slideTunnel'], captain: 'captain_budou' },
    { id: '1-4', n: 4, name: "Merchant's Rest", seed: 1404, length: 14, pool: { apple: 2, cherry: 2, grape: 2, banana: 3 },
      parkour: ['gap', 'gapPlatforms', 'vineWall', 'crumbleBridge', 'slideTunnel', 'springLedge', 'mantleSteps', 'stairsDown'], combat: ['horde', 'bananaTower', 'grapeHill', 'cherryRun', 'ambush', 'gapFoe', 'springFruit'],
      introduce: ['spring', 'banana'], introChunks: ['bananaTower', 'springLedge'], setPieces: [[0.78, 'merchant']], captain: 'captain_bananza', event: 'merchant' },
    { id: '1-5', n: 5, name: 'Husk Bridge', seed: 1505, length: 15, pool: { apple: 2, cherry: 2, grape: 2, banana: 2, coconut: 3 }, elite: 0.05,
      parkour: PARKOUR.filter((k) => k !== 'dropDown'), combat: ['horde', 'knightYard', 'bananaTower', 'grapeHill', 'cherryRun', 'ambush', 'gapFoe', 'canopy'],
      introduce: ['coconut'], introChunks: ['knightYard', 'pitHigh'], setPieces: [[0.15, 'rival']], captain: 'captain_kokonattsu' },
    { id: '1-6', n: 6, name: 'Melon Fields', seed: 1606, length: 16, pool: { apple: 2, cherry: 2, grape: 2, banana: 2, coconut: 2, watermelon: 2 }, elite: 0.06,
      introduce: ['watermelon'], introChunks: ['bruteAlley', 'dropDown'], captain: 'captain_suika' },
    { id: '1-7', n: 7, name: 'Golden Grove', seed: 1707, length: 16, pool: { apple: 3, cherry: 2, grape: 2, banana: 2, coconut: 2, watermelon: 1 }, elite: 0.08, glow: 0.12,
      captain: 'captain_kinringo' },
    { id: '1-8', n: 8, name: 'Twin Falls', seed: 1808, length: 17, pool: { apple: 2, cherry: 3, grape: 2, banana: 2, coconut: 2, watermelon: 2 }, elite: 0.09,
      captain: 'captain_futago' },
    { id: '1-9', n: 9, name: 'Shadow Vineyard', seed: 1909, length: 17, pool: { apple: 1, cherry: 2, grape: 3, banana: 2, coconut: 2, watermelon: 2 }, elite: 0.11,
      captain: 'captain_kyoho', dusk: true },
    { id: '1-10', n: 10, name: "Shogun's Keep", seed: 2010, length: 11, pool: { apple: 1, cherry: 2, grape: 2, banana: 2, coconut: 3, watermelon: 2 }, elite: 0.1,
      captain: 'suika_shogun', arena: 'shogunArena', secretKinds: ['secretWall', 'secretHigh'], music: 'keep', dusk: true,
      reward: [{ item: 'dash_slice', key: true }, { item: 'mythic_blade', mythical: true }] },
  ],
};
// Revisit caches: one per level (not the finale), alternating rift and vent.
ACT1.levels.forEach((l, i) => {
  if (l.n < 10) l.revisit = i % 2 ? 'secretVent' : 'secretRift';
});
