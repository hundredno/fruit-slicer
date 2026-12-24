// Act 6: Rotten Grove. Gated behind the Spirit Charm: spirit bridges (solid
// only for a bearer, and they phase with the spirits' breath) span the blight
// fog, drifting blight platforms rot away under you, and every earlier
// mechanic comes back for the last stretch. Fruit: Rotten Figs and blighted
// versions of old enemies with doubled-up defences.
import { ACT1 } from './act1.js';
import { CH2, fillPit } from './act2.js';
import { CH4 } from './act4.js';
import { CH5 } from './act5.js';
import { T } from '../../game/sim/level.js';

const A1 = ACT1.chunks;

function spiritRow(c, x, w, row) {
  for (let i = 0; i < w; i++) c.b.tiles[row * c.b.w + x + i] = T.SPIRIT;
}
function fog(c, x, w, top, bottom) {
  for (let y = top; y <= bottom; y++) for (let i = 0; i < w; i++) if (c.b.tiles[y * c.b.w + x + i] === T.EMPTY) c.b.tiles[y * c.b.w + x + i] = T.BLIGHT;
}

export const CH6 = {
  start: A1.start,
  shrine: A1.shrine,
  flat: A1.flat,
  gap: A1.gap,
  stairsUp: A1.stairsUp,
  stairsDown: A1.stairsDown,
  mantleSteps: A1.mantleSteps,
  dropDown: A1.dropDown,
  secretWall: A1.secretWall,
  secretShaft: CH2.secretShaft,
  wallShaft: CH2.wallShaft,
  collapseRun: CH2.collapseRun,
  updraftClimb: CH4.updraftClimb,
  doubleGap: CH4.doubleGap,
  ropeSwing: CH5.ropeSwing,
  zapBridge: CH5.zapBridge,
  rockfall: CH5.rockfall,

  // --- parkour ---
  // A spirit bridge over a hollow of blight fog. Falling in only stings.
  spiritBridge(c) {
    if (!c.fits(2)) return CH6.driftRot(c);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.ground(x + 4, 10, g + 3);
    fog(c, x + 4, 10, g, g + 2);
    spiritRow(c, x + 4, 10, g);
    c.b.stone(x + 13, g + 2, 1, 1);
    c.ground(x + 14, 4, g);
    c.b.coins(x + 5, g - 2, 4, 2);
    c.intro('spirit', x + 1, 'SPIRIT BRIDGES FADE WITH THE SPIRITS\' BREATH - CROSS WHILE THEY GLOW');
    c.x += 18;
  },
  // Drifting rotten platforms: they hold you for a moment, then sink away.
  driftRot(c) {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.b.spawn('mover', x + 5, g - 1, { w: 3, dx: 3, period: 260, drift: true });
    c.b.spawn('mover', x + 12, g - 2, { w: 3, dx: -2, period: 220, drift: true, phase: 110 });
    c.ground(x + 17, 4, g);
    c.b.coins(x + 6, g - 3, 2).coins(x + 13, g - 4, 2);
    c.intro('drift', x + 1, 'ROTTEN PLATFORMS SINK A MOMENT AFTER YOU LAND - KEEP HOPPING');
    c.x += 21;
  },
  // Spirit steps rising to a ledge.
  spiritSteps(c) {
    if (!c.fits(-4)) return CH6.spiritBridge(c);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.ground(x + 4, 12, g + 1);
    fog(c, x + 4, 12, g, g);
    spiritRow(c, x + 5, 3, g - 2);
    spiritRow(c, x + 10, 3, g - 4);
    c.ground(x + 16, 5, g - 4);
    c.b.stone(x + 14, g - 1, 2, 2);
    c.b.coins(x + 6, g - 4, 2).coins(x + 11, g - 6, 2);
    c.x += 21;
    c.g = g - 4;
  },
  // Blight fog in a dip with drifting platforms above.
  fogDip(c) {
    if (!c.fits(2)) return CH6.driftRot(c);
    const x = c.x, g = c.g;
    c.ground(x, 3, g);
    c.ground(x + 3, 12, g + 2);
    fog(c, x + 3, 12, g - 1, g + 1);
    c.b.spawn('mover', x + 7, g - 2, { w: 3, dx: 3, period: 240, drift: true });
    c.ground(x + 15, 3, g);
    c.x += 18;
  },

  // --- combat ---
  figPatch(c) {
    const x = c.x, g = c.g;
    c.flat(18);
    const t = c.has('fig') ? 'fig' : null;
    c.foe(x + 10, g, t);
    if (c.count(1) > 1) c.foe(x + 14, g, t);
    c.intro('fig', x + 1, 'ROTTEN FIGS SPREAD BLIGHT POOLS - DO NOT STAND IN THEM');
  },
  blightKnights(c) {
    const x = c.x, g = c.g;
    c.flat(20);
    const t = c.has('blight_coconut') ? 'blight_coconut' : null;
    c.foe(x + 12, g, t);
    if (c.count(1) > 1) c.foe(x + 16, g);
    c.intro('bcoconut', x + 1, 'BLIGHTED KNIGHTS: SHIELD AND SPINES - SLASH FROM BEHIND, NEVER TOUCH');
  },
  rotBrute(c) {
    const x = c.x, g = c.g;
    c.flat(22);
    const t = c.has('blight_melon') ? 'blight_melon' : null;
    c.foe(x + 15, g, t);
    if (c.count(1) > 1) c.foe(x + 9, g);
  },
  grapeRot(c) {
    if (!c.fits(-2)) return CH6.figPatch(c);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.ground(x + 5, 8, g - 2);
    c.ground(x + 13, 5, g);
    const t = c.has('blight_grape') ? 'blight_grape' : null;
    c.foe(x + 9, g - 2, t);
    if (c.count(1) > 1) c.foe(x + 15, g, t);
    c.x += 18;
  },
  grovePack(c) {
    const x = c.x, g = c.g;
    c.flat(20);
    c.b.platform(x + 6, g - 3, 4);
    c.foe(x + 7, g - 3);
    c.foe(x + 12, g);
    c.foe(x + 16, g);
    if (c.count(1) > 2) c.foe(x + 9, g);
  },
  spiritFoe(c) {
    const x0 = c.x;
    CH6.spiritBridge(c);
    c.foe(x0 + 16, c.g);
  },

  // --- secrets ---
  // A chest on a spirit ledge high above a hollow tree stump.
  secretSpirit(c) {
    const x = c.x, g = c.g;
    if (g - 8 < 2) return A1.secretWall(c);
    c.flat(16);
    c.b.stone(x + 4, g - 2, 2, 2);
    spiritRow(c, x + 6, 2, g - 4);
    spiritRow(c, x + 9, 2, g - 6);
    c.b.platform(x + 12, g - 8, 3);
    c.chest(x + 13, g - 9, c.n >= 6 ? 'gold' : 'iron');
    c.b.coins(x + 9, g - 8, 2);
    c.foe(x + 14, g);
  },

  // --- arenas ---
  arena(c, def) {
    const x = c.x, g = c.g;
    c.flat(34);
    c.b.platform(x + 7, g - 3, 4);
    c.b.platform(x + 23, g - 3, 4);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 34, bossX: x + 22, boss: def.captain };
  },
  duelArena(c, def) {
    const x = c.x, g = c.g;
    c.flat(32);
    c.b.platform(x + 8, g - 3, 4);
    c.b.platform(x + 20, g - 3, 4);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 32, bossX: x + 22, boss: def.captain, cutscene: 'rival_duel3' };
  },
  // The heart sits at the far end; platforms let you get above the tendrils.
  heartArena(c, def) {
    const x = c.x, g = c.g;
    // narrow enough that the (rooted) Heart is on screen from the gate
    // (the narrowest landscape view is 20 tiles)
    c.flat(28);
    c.b.platform(x + 4, g - 3, 4);
    c.b.platform(x + 9, g - 5, 4);
    c.b.stone(x + 24, g - 2, 3, 2);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 28, bossX: x + 17, boss: def.captain, cutscene: 'heart_intro' };
  },
};

const PARKOUR = ['spiritBridge', 'driftRot', 'spiritSteps', 'fogDip', 'collapseRun', 'updraftClimb', 'doubleGap', 'ropeSwing', 'zapBridge', 'rockfall', 'wallShaft', 'stairsDown', 'dropDown', 'mantleSteps'];
const COMBAT = ['figPatch', 'blightKnights', 'rotBrute', 'grapeRot', 'grovePack', 'spiritFoe'];

export const ACT6 = {
  n: 6,
  id: 'act6',
  name: 'Rotten Grove',
  biome: 'grove',
  music: 'grove',
  chunks: CH6,
  parkour: PARKOUR,
  combat: COMBAT,
  levels: [
    { id: '6-1', n: 1, name: 'Fog Gate', seed: 6101, length: 13, pool: { fig: 3, blight_grape: 1, plum: 1 },
      parkour: ['spiritBridge', 'driftRot', 'fogDip', 'stairsDown', 'dropDown', 'gap'], combat: ['figPatch', 'grovePack'],
      introduce: ['spirit', 'drift', 'fig'], introChunks: ['spiritBridge', 'figPatch', 'driftRot'], captain: 'captain_ichijiku', glow: 0.1 },
    { id: '6-2', n: 2, name: 'Husk Road', seed: 6202, length: 14, pool: { fig: 2, blight_coconut: 2, mango: 1 },
      parkour: ['spiritBridge', 'driftRot', 'spiritSteps', 'collapseRun', 'stairsDown', 'mantleSteps'], combat: ['blightKnights', 'figPatch', 'grovePack'],
      introduce: ['bcoconut'], introChunks: ['blightKnights', 'spiritSteps'], captain: 'captain_kusare' },
    { id: '6-3', n: 3, name: 'Mould Hollow', seed: 6303, length: 15, pool: { fig: 2, blight_grape: 3, starfruit: 1 },
      parkour: ['fogDip', 'spiritBridge', 'ropeSwing', 'updraftClimb', 'stairsDown', 'dropDown'], combat: ['grapeRot', 'figPatch', 'grovePack'],
      captain: 'captain_kabi' },
    { id: '6-4', n: 4, name: 'Cursed Orchard', seed: 6404, length: 15, pool: { fig: 2, blight_melon: 2, blight_coconut: 1, passionfruit: 1 }, elite: 0.18,
      captain: 'captain_noroi' },
    { id: '6-5', n: 5, name: 'Last Duel', seed: 6505, length: 11, pool: { fig: 2, blight_grape: 2, blight_coconut: 1 }, elite: 0.18,
      captain: 'rival_kage3', arena: 'duelArena', music: 'keep' },
    { id: '6-6', n: 6, name: 'Dark Seedbed', seed: 6606, length: 16, pool: { fig: 3, blight_grape: 2, jackfruit: 1, blight_melon: 1 }, elite: 0.19, dusk: true,
      captain: 'captain_yami' },
    { id: '6-7', n: 7, name: 'Stained Shrine', seed: 6707, length: 16, pool: { fig: 2, blight_coconut: 2, passionfruit: 2, blight_grape: 1 }, elite: 0.2, glow: 0.14,
      captain: 'captain_kegare' },
    { id: '6-8', n: 8, name: 'Reaper\'s Walk', seed: 6808, length: 17, pool: { fig: 2, blight_melon: 2, blight_coconut: 2, snowpear: 1 }, elite: 0.2,
      captain: 'captain_shinigami', dusk: true },
    { id: '6-9', n: 9, name: 'Blight Lord\'s Court', seed: 6909, length: 17, pool: { fig: 3, blight_melon: 2, blight_coconut: 2, blight_grape: 2 }, elite: 0.21,
      captain: 'captain_akuma', dusk: true },
    { id: '6-10', n: 10, name: 'The Rotten Heart', seed: 7010, length: 12, pool: { fig: 3, blight_grape: 2, blight_coconut: 1, blight_melon: 1 }, elite: 0.21,
      captain: 'rotten_heart', arena: 'heartArena', music: 'keep', dusk: true,
      reward: [{ item: 'mythic_charm', mythical: true }] },
  ],
};
for (const l of ACT6.levels) l.secretKinds = l.secretKinds || ['secretSpirit', 'secretShaft'];
