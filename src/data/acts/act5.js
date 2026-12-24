// Act 5: Storm Coast. Gated behind the Stonebreaker: rockfalls block the
// road and split for it. Parkour adds swinging ropes over the surf,
// lightning platforms that blink out on a timer (they crackle first), and
// the Act 4 updrafts on the sea cliffs. Fruit: Thunder Mangoes call down
// lightning, Jackfruit Juggernauts charge, Passionfruit Mages bubble-shield
// their friends.
import { ACT1 } from './act1.js';
import { CH2, fillPit } from './act2.js';
import { CH4, updraft } from './act4.js';
import { T } from '../../game/sim/level.js';

const A1 = ACT1.chunks;

export function rockWall(c, x, y, w, h) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c.b.tiles[(y + j) * c.b.w + x + i] = T.ROCK;
}
export function zapRow(c, x, w, row) {
  for (let i = 0; i < w; i++) c.b.tiles[row * c.b.w + x + i] = T.ZAP;
}

export const CH5 = {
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
  movingGap: CH2.movingGap,
  updraftClimb: CH4.updraftClimb,
  doubleGap: CH4.doubleGap,

  // --- parkour ---
  // A rope over the surf: jump to it, swing, let go at the top of the arc.
  ropeSwing(c) {
    const x = c.x, g = c.g;
    const w = 8;
    c.ground(x, 5, g);
    fillPit(c, x + 5, w, 20, T.WATER);
    c.ground(x + 5 + w, 5, g);
    c.b.spawn('rope', x + 9, Math.max(1, g - 8), { len: 6, amp: 0.65, period: 170, phase: c.rng.int(0, 169) });
    c.b.coins(x + 7, g - 6, 4);
    c.intro('rope', x + 1, 'JUMP TO THE ROPE - SWING - JUMP TO LET GO');
    c.x += 10 + w;
  },
  // Two ropes in a row over a wider stretch of water.
  ropeChain(c) {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    fillPit(c, x + 4, 14, 20, T.WATER);
    c.ground(x + 18, 5, g);
    const ph = c.rng.int(0, 169);
    c.b.spawn('rope', x + 8, Math.max(1, g - 8), { len: 6, amp: 0.65, period: 170, phase: ph });
    c.b.spawn('rope', x + 14, Math.max(1, g - 8), { len: 6, amp: 0.65, period: 170, phase: ph + 85 });
    c.b.coins(x + 10, g - 6, 3);
    c.x += 23;
  },
  // Lightning platforms over a trench: they crackle, then blink out.
  zapBridge(c) {
    if (!c.fits(2)) return CH5.ropeSwing(c);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.ground(x + 4, 12, g + 3);
    zapRow(c, x + 4, 12, g);
    c.b.stone(x + 9, g + 2, 1, 1);
    c.ground(x + 16, 4, g);
    c.b.coins(x + 5, g - 2, 5, 2);
    c.intro('zap', x + 1, 'LIGHTNING PLATFORMS CRACKLE, THEN VANISH - CROSS BETWEEN FLASHES');
    c.x += 20;
  },
  // A rockfall across the road. Only the Stonebreaker splits it.
  rockfall(c) {
    const x = c.x, g = c.g;
    c.flat(14);
    rockWall(c, x + 7, Math.max(0, g - 7), 2, Math.min(7, g));
    c.b.coins(x + 10, g - 2, 3);
    c.intro('rock', x + 1, 'ROCKFALLS BLOCK THE ROAD - SLASH THEM WITH THE STONEBREAKER');
  },
  // Sea stacks: small rock pillars over the surf.
  seaStacks(c) {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    fillPit(c, x + 4, 14, 20, T.WATER);
    c.ground(x + 6, 2, g - 1);
    c.ground(x + 11, 2, g - 2);
    c.ground(x + 15, 2, g - 1);
    c.ground(x + 18, 4, g);
    c.b.coins(x + 6, g - 3, 2).coins(x + 11, g - 4, 2).coins(x + 15, g - 3, 2);
    c.x += 22;
  },
  // A cliff updraft that ends on lightning platforms.
  stormClimb(c) {
    const x = c.x, g = c.g;
    if (g - 5 < 7) return CH5.zapBridge(c);
    c.ground(x, 11, g);
    updraft(c, x + 5, 2, g - 8, g - 1);
    zapRow(c, x + 7, 4, g - 5);
    c.ground(x + 11, 6, g - 5);
    c.b.coins(x + 8, g - 7, 3);
    c.x += 17;
    c.g = g - 5;
  },

  // --- combat ---
  mangoStorm(c) {
    const x = c.x, g = c.g;
    c.flat(18);
    const t = c.has('mango') ? 'mango' : null;
    c.foe(x + 11, g, t);
    if (c.count(1) > 1) c.foe(x + 15, g, t);
    c.intro('mango', x + 1, 'A CRACKLE MARKS WHERE LIGHTNING WILL FALL - MOVE!');
  },
  jackCharge(c) {
    const x = c.x, g = c.g;
    c.flat(22);
    const t = c.has('jackfruit') ? 'jackfruit' : null;
    c.foe(x + 16, g, t);
    if (c.count(1) > 1) c.foe(x + 9, g);
    c.intro('jackfruit', x + 1, 'JUGGERNAUTS CHARGE - DODGE, AND THEY STUN THEMSELVES ON WALLS');
  },
  mageLine(c) {
    const x = c.x, g = c.g;
    c.flat(20);
    const t = c.has('passionfruit') ? 'passionfruit' : null;
    c.foe(x + 15, g - 4, t);
    c.foe(x + 9, g);
    if (c.count(1) > 1) c.foe(x + 12, g);
    c.intro('mage', x + 1, 'MAGES BUBBLE THEIR FRIENDS - EACH BUBBLE EATS ONE HIT. POP THE MAGE FIRST');
  },
  cliffFoes(c) {
    if (!c.fits(-2)) return CH5.mangoStorm(c);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.ground(x + 5, 9, g - 2);
    c.b.platform(x + 8, g - 5, 3);
    c.ground(x + 14, 4, g);
    c.foe(x + 9, g - 2);
    if (c.count(1) > 1) c.foe(x + 9, g - 5);
    c.x += 18;
  },
  rockFoe(c) {
    const x0 = c.x;
    CH5.rockfall(c);
    c.foe(x0 + 12, c.g);
  },
  surfFight(c) {
    const x = c.x, g = c.g;
    c.flat(18);
    for (let i = 4; i < 14; i++) c.b.tiles[(g - 1) * c.b.w + x + i] = T.WATER;
    c.foe(x + 8, g);
    c.foe(x + 13, g);
    if (c.count(1) > 2) c.foe(x + 16, g);
    c.intro('surf', x + 1, 'SHOCK CHAINS THROUGH WATER - CATCH FRUIT WADING IN IT');
  },

  // --- secrets ---
  // A cave sealed by a rockfall: break in for the chest.
  secretRock(c) {
    const x = c.x, g = c.g;
    if (g - 5 < 2) return A1.secretWall(c);
    c.flat(18);
    // a stone hut on the road: hop the step and the roof; the rock door on its
    // face cracks open with the Stonebreaker
    c.b.stone(x + 4, g - 1, 2, 1);
    c.b.stone(x + 6, g - 3, 8, 3);
    c.b.clear(x + 7, g - 2, 6, 2);
    rockWall(c, x + 6, g - 2, 1, 2);
    c.b.stone(x + 14, g - 1, 2, 1);
    c.chest(x + 10, g - 1, c.n >= 6 ? 'gold' : 'iron');
    c.foe(x + 3, g);
  },

  // --- arenas ---
  arena(c, def) {
    const x = c.x, g = c.g;
    c.flat(34);
    c.b.platform(x + 7, g - 3, 4);
    c.b.platform(x + 23, g - 3, 4);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 34, bossX: x + 22, boss: def.captain };
  },
  oniArena(c, def) {
    const x = c.x, g = c.g;
    c.flat(46);
    zapRow(c, x + 6, 5, g - 3);
    zapRow(c, x + 35, 5, g - 3);
    c.b.platform(x + 19, g - 5, 8);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 46, bossX: x + 30, boss: def.captain, cutscene: 'oni_intro' };
  },
};

const PARKOUR = ['ropeSwing', 'ropeChain', 'zapBridge', 'rockfall', 'seaStacks', 'stormClimb', 'updraftClimb', 'doubleGap', 'wallShaft', 'movingGap', 'stairsDown', 'dropDown', 'mantleSteps'];
const COMBAT = ['mangoStorm', 'jackCharge', 'mageLine', 'cliffFoes', 'rockFoe', 'surfFight'];

export const ACT5 = {
  n: 5,
  id: 'act5',
  name: 'Storm Coast',
  biome: 'storm',
  music: 'storm',
  chunks: CH5,
  parkour: PARKOUR,
  combat: COMBAT,
  levels: [
    { id: '5-1', n: 1, name: 'Breaker Beach', seed: 5101, length: 13, pool: { mango: 3, kiwi: 1, lemon: 1 },
      parkour: ['rockfall', 'ropeSwing', 'seaStacks', 'stairsDown', 'dropDown', 'gap'], combat: ['mangoStorm', 'rockFoe'],
      introduce: ['rock', 'rope', 'mango'], introChunks: ['rockfall', 'mangoStorm', 'ropeSwing'], captain: 'captain_inazuma', glow: 0.1 },
    { id: '5-2', n: 2, name: 'Spiny Shore', seed: 5202, length: 14, pool: { mango: 2, jackfruit: 2, lemon: 1 },
      parkour: ['ropeSwing', 'zapBridge', 'seaStacks', 'rockfall', 'stairsDown', 'mantleSteps'], combat: ['jackCharge', 'mangoStorm', 'rockFoe'],
      introduce: ['zap', 'jackfruit'], introChunks: ['zapBridge', 'jackCharge'], captain: 'captain_jaku' },
    { id: '5-3', n: 3, name: 'Bubble Lagoon', seed: 5303, length: 14, pool: { mango: 2, jackfruit: 1, passionfruit: 2, lemon: 1 },
      parkour: ['ropeChain', 'zapBridge', 'ropeSwing', 'seaStacks', 'stairsDown', 'dropDown'], combat: ['mageLine', 'surfFight', 'mangoStorm'],
      introduce: ['mage', 'surf'], introChunks: ['mageLine', 'surfFight'], captain: 'captain_tokei' },
    { id: '5-4', n: 4, name: 'Drum Cliffs', seed: 5404, length: 15, pool: { mango: 3, jackfruit: 2, passionfruit: 1 }, elite: 0.15,
      introduce: ['stormclimb'], introChunks: ['stormClimb'], captain: 'captain_raijin' },
    { id: '5-5', n: 5, name: 'Gale Point', seed: 5505, length: 15, pool: { mango: 2, jackfruit: 3, passionfruit: 1, starfruit: 1 }, elite: 0.15,
      captain: 'captain_arashi' },
    { id: '5-6', n: 6, name: 'Golden Squall', seed: 5606, length: 16, pool: { mango: 3, jackfruit: 2, passionfruit: 2 }, elite: 0.16, glow: 0.14,
      captain: 'captain_kaminari' },
    { id: '5-7', n: 7, name: 'Witch Reef', seed: 5707, length: 16, pool: { mango: 2, jackfruit: 2, passionfruit: 3, plum: 1 }, elite: 0.17,
      captain: 'captain_mahou', dusk: true },
    { id: '5-8', n: 8, name: 'Rolling Thunder', seed: 5808, length: 17, pool: { mango: 3, jackfruit: 3, passionfruit: 2 }, elite: 0.17,
      captain: 'captain_ikazuchi' },
    { id: '5-9', n: 9, name: 'Eye of the Storm', seed: 5909, length: 17, pool: { mango: 3, jackfruit: 2, passionfruit: 2, snowpear: 1 }, elite: 0.18, dusk: true,
      captain: 'captain_fujin' },
    { id: '5-10', n: 10, name: 'Oni Drum Rock', seed: 6010, length: 12, pool: { mango: 3, jackfruit: 2, passionfruit: 2 }, elite: 0.18,
      captain: 'thunder_oni', arena: 'oniArena', music: 'keep',
      reward: [{ item: 'spirit_charm', key: true }, { item: 'mythic_kashira', mythical: true }] },
  ],
};
for (const l of ACT5.levels) l.secretKinds = l.secretKinds || ['secretRock', 'secretShaft'];
