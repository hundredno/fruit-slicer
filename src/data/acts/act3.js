// Act 3: Molten Lake. Lava pits (falling in costs health; the Flame Guard lets
// you wade briefly), sinking basalt, heat geysers, magma conveyors, lava rifts
// to Dash-Slice over, and dry grass that the Chili Ninjas set alight.
import { ACT1 } from './act1.js';
import { CH2, fillPit } from './act2.js';
import { T } from '../../game/sim/level.js';

const A1 = ACT1.chunks;

export const CH3 = {
  start: A1.start,
  shrine: A1.shrine,
  flat: A1.flat,
  stairsUp: A1.stairsUp,
  stairsDown: A1.stairsDown,
  mantleSteps: A1.mantleSteps,
  dropDown: A1.dropDown,
  secretWall: A1.secretWall,
  secretShaft: CH2.secretShaft,
  wallShaft: CH2.wallShaft,

  // --- parkour ---
  lavaGap(c) {
    const x = c.x, g = c.g;
    const w = c.n >= 4 && c.rng.chance(0.5) ? 3 : 2;
    c.ground(x, 5, g);
    fillPit(c, x + 5, w, g + 1, T.LAVA);
    c.ground(x + 5 + w, 5, g);
    c.b.coins(x + 5, g - 3, w);
    c.intro('lava', x + 1, 'LAVA BURNS - THE FLAME GUARD LETS YOU WADE BRIEFLY');
    c.x += 10 + w;
  },
  sinkStones(c) {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    fillPit(c, x + 4, 12, g + 1, T.LAVA);
    for (let i = 0; i < 3; i++) c.b.spawn('sinker', x + 5 + i * 4, g - 1, { w: 2 });
    c.ground(x + 16, 4, g);
    c.b.coins(x + 5, g - 2, 3, 4);
    c.intro('sink', x + 1, 'BASALT SINKS UNDER YOUR WEIGHT - KEEP HOPPING');
    c.x += 20;
  },
  geyserRow(c) {
    const x = c.x, g = c.g;
    c.flat(18);
    for (const gx of [x + 5, x + 11]) c.b.tiles[g * c.b.w + gx] = T.GEYSER;
    c.b.coins(x + 7, g - 2, 3);
    c.intro('geyser', x + 1, 'HEAT VENTS ERUPT - WAIT FOR THE STEAM TO DIE DOWN');
  },
  conveyorRun(c) {
    const x = c.x, g = c.g;
    c.ground(x, 3, g);
    fillPit(c, x + 3, 10, g + 1, T.LAVA);
    // one direction per run so it reads clearly
    const dir = c.rng.chance(0.6) ? T.CONVL : T.CONVR;
    for (let i = 0; i < 10; i++) c.b.tiles[g * c.b.w + x + 3 + i] = dir;
    c.ground(x + 13, 4, g);
    c.intro('conveyor', x + 1, 'MAGMA FLOWS PUSH YOU ALONG');
    c.x += 17;
  },
  lavaDash(c) {
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    fillPit(c, x + 6, 7, g + 1, T.LAVA);
    c.ground(x + 13, 6, g);
    c.b.coins(x + 7, g - 2, 5, 1);
    c.intro('lavadash', x + 1, 'TOO WIDE TO JUMP: DASH-SLICE OVER THE LAVA');
    c.x += 19;
  },
  moverLava(c) {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    fillPit(c, x + 4, 9, g + 1, T.LAVA);
    c.b.spawn('mover', x + 5, g - 1, { w: 3, dx: 4, period: 200 });
    c.ground(x + 13, 5, g);
    c.x += 18;
  },
  collapseLava(c) {
    const x = c.x, g = c.g;
    c.ground(x, 3, g);
    fillPit(c, x + 3, 9, g + 1, T.LAVA);
    for (const sx of [x + 3, x + 6, x + 9]) for (let i = 0; i < 2; i++) c.b.tiles[g * c.b.w + sx + i] = T.COLLAPSE;
    c.ground(x + 12, 4, g);
    c.b.coins(x + 4, g - 2, 7, 1);
    c.x += 16;
  },

  // --- combat ---
  chiliRush(c) {
    const x = c.x, g = c.g;
    c.flat(18);
    for (let i = 3; i < 15; i += 2) c.b.tiles[(g - 1) * c.b.w + x + i] = T.DRYGRASS;
    const t = c.has('chili') ? 'chili' : null;
    c.foe(x + 10, g, t);
    if (c.count(1) > 1) c.foe(x + 15, g, t);
    c.intro('chili', x + 1, 'CHILI NINJAS DASH AND LEAVE FIRE - DRY GRASS BURNS');
  },
  drakeSky(c) {
    const x = c.x, g = c.g;
    c.flat(16);
    c.b.platform(x + 5, g - 3, 5);
    const n = c.count(1);
    for (let i = 0; i < n; i++) c.foe(x + 7 + i * 4, g - 5, c.has('dragonfruit') ? 'dragonfruit' : null);
    c.intro('drake', x + 1, 'DRAKES BREATHE FIRE FROM ABOVE - STEP ASIDE, THEN JUMP AND SLICE');
  },
  bomberRidge(c) {
    if (!c.fits(-2)) return CH3.chiliRush(c);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.ground(x + 5, 8, g - 2);
    c.ground(x + 13, 4, g);
    const t = c.has('pomegranate') ? 'pomegranate' : null;
    c.foe(x + 9, g - 2, t);
    if (c.count(1) > 1) c.foe(x + 15, g);
    c.b.coins(x + 6, g - 4, 4);
    c.intro('pomegranate', x + 1, 'BOMBS BURST WHERE THEY LAND - KEEP MOVING');
    c.x += 17;
  },
  emberField(c) {
    const x = c.x, g = c.g;
    c.flat(16);
    for (let i = 1; i < 15; i++) if (i % 3) c.b.tiles[(g - 1) * c.b.w + x + i] = T.DRYGRASS;
    c.b.tiles[(g - 1) * c.b.w + x + 15] = T.BAMBOOWALL;
    c.b.tiles[(g - 2) * c.b.w + x + 15] = T.BAMBOOWALL;
    c.foe(x + 7, g);
    if (c.count(1) > 1) c.foe(x + 11, g);
    c.intro('grassfire', x + 1, 'FIRE BURNS GRASS AND BAMBOO BARRIERS AWAY');
  },
  forgeYard(c) {
    const x = c.x, g = c.g;
    c.flat(18);
    c.b.tiles[g * c.b.w + x + 9] = T.GEYSER;
    c.b.platform(x + 3, g - 3, 4);
    c.b.platform(x + 12, g - 3, 4);
    c.foe(x + 5, g - 3);
    c.foe(x + 14, g);
    if (c.count(1) > 1) c.foe(x + 7, g);
  },
  lavaFoe(c) {
    const x0 = c.x;
    CH3.lavaGap(c);
    c.foe(x0 + 10, c.g);
  },

  // --- arenas ---
  arena(c, def) {
    const x = c.x, g = c.g;
    c.flat(34);
    c.b.platform(x + 7, g - 3, 4);
    c.b.platform(x + 23, g - 3, 4);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 34, bossX: x + 22, boss: def.captain };
  },
  wyrmArena(c, def) {
    const x = c.x, g = c.g;
    c.flat(44);
    c.b.platform(x + 6, g - 3, 5);
    c.b.platform(x + 19, g - 5, 6);
    c.b.platform(x + 33, g - 3, 5);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 44, bossX: x + 28, bossY: g - 6, boss: def.captain, cutscene: 'wyrm_intro' };
  },
};

const PARKOUR = ['lavaGap', 'sinkStones', 'geyserRow', 'conveyorRun', 'lavaDash', 'moverLava', 'collapseLava', 'wallShaft', 'stairsUp', 'stairsDown', 'mantleSteps'];
const COMBAT = ['chiliRush', 'drakeSky', 'bomberRidge', 'emberField', 'forgeYard', 'lavaFoe'];

export const ACT3 = {
  n: 3,
  id: 'act3',
  name: 'Molten Lake',
  biome: 'molten',
  sea: T.LAVA, // what lies under the islands
  music: 'molten',
  chunks: CH3,
  parkour: PARKOUR,
  combat: COMBAT,
  levels: [
    { id: '3-1', n: 1, name: 'Cinder Shore', seed: 3101, pool: { chili: 3, kiwi: 1, durian: 1 },
      introduce: ['lava', 'geyser', 'chili', 'lavadash'], introChunks: ['lavaGap', 'chiliRush', 'geyserRow'], captain: 'captain_togarashi', glow: 0.1 },
    { id: '3-2', n: 2, name: 'Seed Furnace', seed: 3202, pool: { chili: 2, pomegranate: 3, kiwi: 1 },
      introduce: ['sink', 'pomegranate'], introChunks: ['sinkStones', 'bomberRidge'], captain: 'captain_zakuro' },
    { id: '3-3', n: 3, name: 'Ash Skies', seed: 3303, pool: { chili: 2, pomegranate: 2, dragonfruit: 3 },
      introduce: ['drake', 'conveyor'], introChunks: ['drakeSky', 'conveyorRun'], captain: 'captain_doragon' },
    { id: '3-4', n: 4, name: 'Magma Steps', seed: 3404, pool: { chili: 3, pomegranate: 2, dragonfruit: 2, durian: 1 },
      introduce: ['grassfire', 'collapse'], introChunks: ['emberField', 'collapseLava'], captain: 'captain_kazan' },
    { id: '3-5', n: 5, name: 'Festival of Sparks', seed: 3505, pool: { chili: 2, pomegranate: 3, dragonfruit: 2 }, glow: 0.14,
      captain: 'captain_hanabi' },
    { id: '3-6', n: 6, name: 'The Molten Wall', seed: 3606, pool: { chili: 2, pomegranate: 2, dragonfruit: 2, watermelon: 2 },
      introduce: ['wallshaft'], captain: 'captain_magma' },
    { id: '3-7', n: 7, name: 'Sunrise Crater', seed: 3707, pool: { chili: 2, pomegranate: 2, dragonfruit: 3, kiwi: 1 },
      captain: 'captain_hinode' },
    { id: '3-8', n: 8, name: 'Cinder Rolls', seed: 3808, pool: { chili: 3, pomegranate: 2, dragonfruit: 2, kiwi: 2 },
      captain: 'captain_yogan' },
    { id: '3-9', n: 9, name: 'Ember Court', seed: 3909, pool: { chili: 3, pomegranate: 3, dragonfruit: 3, durian: 1 },
      captain: 'captain_enma', dusk: true },
    { id: '3-10', n: 10, name: 'Obsidian Glass', seed: 4110, pool: { chili: 3, kiwi: 3, pomegranate: 1 },
      captain: 'captain_kokuyo' },
    { id: '3-11', n: 11, name: 'Steamworks', seed: 4211, pool: { pomegranate: 3, kiwi: 2, dragonfruit: 2 },
      captain: 'captain_yuge' },
    { id: '3-12', n: 12, name: 'Ash Bridge', seed: 4312, pool: { dragonfruit: 3, chili: 2, pomegranate: 2 },
      captain: 'captain_hai' },
    { id: '3-13', n: 13, name: 'Salamander Tunnels', seed: 4413, pool: { chili: 4, durian: 2, kiwi: 2, pomegranate: 1 }, dusk: true,
      captain: 'captain_sansho' },
    { id: '3-14', n: 14, name: 'Caldera Rim', seed: 4514, pool: { watermelon: 2, chili: 2, dragonfruit: 3, pomegranate: 2 },
      captain: 'captain_kako' },
    { id: '3-15', n: 15, name: "Wyrm's Lake", seed: 4010, pool: { chili: 3, pomegranate: 2, dragonfruit: 3 },
      captain: 'dragonfruit_wyrm', arena: 'wyrmArena', music: 'keep',
      reward: [{ item: 'gale_sheath', key: true }, { item: 'mythic_tsuba', mythical: true }] },
  ],
};
for (const l of ACT3.levels) l.secretKinds = l.secretKinds || ['secretWall', 'secretShaft'];
