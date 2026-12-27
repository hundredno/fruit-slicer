// Act 4: Frost Peaks. The act is gated behind the Gale Sheath, so parkour
// leans on it: updraft columns lift you up cliffs, wide gaps want the second
// jump, and wind gusts blow on a timer. Ice floors are slippery (iron-shod
// boots grip). Fruit: Frozen Plums (ice shells), Starfruit shuriken-throwers
// and Snow Pear Yetis.
import { ACT1 } from './act1.js';
import { CH2, fillPit } from './act2.js';
import { T } from '../../game/sim/level.js';

const A1 = ACT1.chunks;

// A column of rising air from row `top` down to `bottom` (inclusive).
export function updraft(c, x, w, top, bottom) {
  for (let y = top; y <= bottom; y++) for (let i = 0; i < w; i++) if (c.b.tiles[y * c.b.w + x + i] === T.EMPTY) c.b.tiles[y * c.b.w + x + i] = T.UPDRAFT;
}
export function iceTop(c, x, w, g) {
  for (let i = 0; i < w; i++) c.b.tiles[g * c.b.w + x + i] = T.ICE;
}

export const CH4 = {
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

  // --- parkour ---
  // A cliff with an updraft at its foot: step in and ride it up.
  updraftClimb(c) {
    const x = c.x, g = c.g;
    const h = Math.min(7, g - 7);
    if (h < 4) return CH4.updraftGap(c);
    c.ground(x, 9, g);
    c.ground(x + 9, 7, g - h);
    updraft(c, x + 7, 2, g - h - 3, g - 1);
    c.b.coins(x + 7, g - h - 2, 2).coins(x + 10, g - h - 2, 3);
    c.intro('updraft', x + 1, 'UPDRAFTS LIFT YOU WITH THE GALE SHEATH - STEP IN AND RIDE UP');
    c.x += 16;
    c.g = g - h;
    if (c.rng.chance(0.4)) c.foe(x + 13, g - h);
  },
  // A wide pit with an updraft in the middle: float across on it.
  updraftGap(c) {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.ground(x + 13, 5, g);
    updraft(c, x + 7, 2, g - 4, c.b.h - 1);
    c.b.coins(x + 6, g - 5, 4);
    c.intro('updraft', x + 1, 'UPDRAFTS LIFT YOU WITH THE GALE SHEATH - STEP IN AND RIDE UP');
    c.x += 18;
  },
  // Too wide for one jump: jump, then jump again in mid-air.
  doubleGap(c) {
    const x = c.x, g = c.g;
    const w = c.n >= 5 ? 6 : 5;
    c.ground(x, 5, g);
    c.ground(x + 5 + w, 5, g);
    for (let i = 0; i < w; i++) c.b.spawn('coin', x + 5 + i, g - 3 - (i > 0 && i < w - 1 ? 2 : 0));
    c.intro('airjump', x + 1, 'JUMP AGAIN IN MID-AIR: THE GALE SHEATH CATCHES THE WIND');
    c.x += 10 + w;
  },
  // A long sheet of ice ending at a gap.
  iceRun(c) {
    const x = c.x, g = c.g;
    c.ground(x, 12, g);
    iceTop(c, x + 2, 10, g);
    c.ground(x + 15, 5, g);
    c.b.coins(x + 3, g - 2, 4, 2);
    c.intro('ice', x + 1, 'ICE IS SLIPPERY - START YOUR JUMP EARLY');
    c.x += 20;
  },
  // Gusts across a run of small gaps: wait for the calm, or push through.
  windBridge(c) {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.ground(x + 6, 3, g);
    c.ground(x + 11, 3, g);
    c.ground(x + 16, 4, g);
    const dir = c.rng.chance(0.7) ? -1 : 1;
    c.b.spawn('wind', x + 3, g - 1, { w: 14, h: 6, dir, period: 300, on: 130, phase: c.rng.int(0, 299), push: 0.9 });
    c.b.coins(x + 7, g - 2, 2).coins(x + 12, g - 2, 2);
    c.intro('wind', x + 1, 'GUSTS BLOW IN BURSTS - WAIT FOR THE CALM, THEN GO');
    c.x += 20;
  },
  // Crumbling ice ledges over a pit.
  crumbleIce(c) {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.b.crumble(x + 5, g - 1, 2);
    c.b.crumble(x + 9, g - 2, 2);
    c.b.crumble(x + 13, g - 1, 2);
    c.ground(x + 16, 4, g);
    c.b.coins(x + 5, g - 3, 2).coins(x + 9, g - 4, 2).coins(x + 13, g - 3, 2);
    c.x += 20;
  },
  // Climb a cliff on two updrafts with a ledge between.
  updraftTower(c) {
    const x = c.x, g = c.g;
    const h = Math.min(10, g - 6);
    if (h < 8) return CH4.updraftClimb(c);
    c.ground(x, 7, g);
    c.ground(x + 7, 6, g - 5);
    c.ground(x + 13, 6, g - h);
    updraft(c, x + 5, 2, g - 8, g - 1);
    updraft(c, x + 11, 2, g - h - 3, g - 6);
    c.b.coins(x + 8, g - 7, 2).coins(x + 14, g - h - 2, 3);
    c.x += 19;
    c.g = g - h;
  },

  // --- combat ---
  plumSlide(c) {
    const x = c.x, g = c.g;
    c.flat(18);
    iceTop(c, x + 4, 10, g);
    const t = c.has('plum') ? 'plum' : null;
    c.foe(x + 10, g, t);
    if (c.count(1) > 1) c.foe(x + 15, g, t);
    c.intro('plum', x + 1, 'ICE SHELLS SHRUG OFF CUTS - USE FIRE OR ONE HEAVY BLOW');
  },
  starPerch(c) {
    const x = c.x, g = c.g;
    c.flat(18);
    c.b.platform(x + 5, g - 3, 4);
    c.b.platform(x + 12, g - 4, 4);
    const t = c.has('starfruit') ? 'starfruit' : null;
    c.foe(x + 13, g - 4, t);
    if (c.count(1) > 1) c.foe(x + 6, g - 3);
    c.intro('starfruit', x + 1, 'STARFRUIT THROW THEIR POINTS - PARRY THEM BACK');
  },
  yetiField(c) {
    const x = c.x, g = c.g;
    c.flat(20);
    const t = c.has('snowpear') ? 'snowpear' : null;
    c.foe(x + 13, g, t);
    if (c.count(1) > 1) c.foe(x + 8, g);
    c.b.coins(x + 3, g - 2, 3);
    c.intro('yeti', x + 1, 'YETIS ROLL SNOWBALLS - JUMP THEM, THEN STRIKE');
  },
  frostRidge(c) {
    if (!c.fits(-2)) return CH4.plumSlide(c);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.ground(x + 5, 9, g - 2);
    iceTop(c, x + 6, 7, g - 2);
    c.ground(x + 14, 4, g);
    c.foe(x + 9, g - 2);
    if (c.count(1) > 1) c.foe(x + 16, g);
    c.x += 18;
  },
  gustFight(c) {
    const x = c.x, g = c.g;
    c.flat(18);
    c.b.spawn('wind', x + 2, g - 1, { w: 14, h: 5, dir: c.rng.chance(0.5) ? -1 : 1, period: 360, on: 120, phase: c.rng.int(0, 359), push: 0.7 });
    c.foe(x + 8, g);
    c.foe(x + 13, g);
    if (c.count(1) > 2) c.foe(x + 16, g);
  },
  windFoe(c) {
    const x0 = c.x;
    CH4.doubleGap(c);
    c.foe(x0 + 13, c.g);
  },

  // --- secrets ---
  // An updraft beside a tall ice pillar carries you to a chest on top.
  secretUpdraft(c) {
    const x = c.x, g = c.g;
    if (g - 9 < 2) return A1.secretWall(c);
    c.flat(14);
    c.b.stone(x + 7, g - 7, 3, 7);
    c.b.platform(x + 7, g - 8, 3);
    updraft(c, x + 5, 2, g - 10, g - 1);
    c.chest(x + 8, g - 9, c.n >= 6 ? 'gold' : 'iron');
    c.b.coins(x + 5, g - 9, 2);
    c.foe(x + 12, g);
  },

  // --- set pieces ---
  rivalAhead: CH2.rivalAhead,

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
    iceTop(c, x + 8, 16, g);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 32, bossX: x + 22, boss: def.captain, cutscene: 'rival_duel2' };
  },
  matriarchArena(c, def) {
    const x = c.x, g = c.g;
    c.flat(44);
    c.b.platform(x + 6, g - 3, 5);
    c.b.platform(x + 33, g - 3, 5);
    c.b.platform(x + 19, g - 5, 6);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 44, bossX: x + 28, boss: def.captain, cutscene: 'matriarch_intro' };
  },
};

const PARKOUR = ['updraftClimb', 'updraftGap', 'doubleGap', 'iceRun', 'windBridge', 'crumbleIce', 'updraftTower', 'wallShaft', 'movingGap', 'stairsDown', 'dropDown', 'mantleSteps', 'gap'];
const COMBAT = ['plumSlide', 'starPerch', 'yetiField', 'frostRidge', 'gustFight', 'windFoe'];

export const ACT4 = {
  n: 4,
  id: 'act4',
  name: 'Frost Peaks',
  biome: 'frost',
  music: 'frost',
  chunks: CH4,
  parkour: PARKOUR,
  combat: COMBAT,
  levels: [
    { id: '4-1', n: 1, name: 'Windward Cliffs', seed: 4101, pool: { plum: 3, kiwi: 1, blueberry: 1 },
      introduce: ['updraft', 'ice', 'plum'], introChunks: ['updraftClimb', 'plumSlide', 'iceRun'], captain: 'captain_sumomo', glow: 0.1 },
    { id: '4-2', n: 2, name: 'Shuriken Pass', seed: 4202, pool: { plum: 2, starfruit: 3, blueberry: 1 },
      introduce: ['airjump', 'starfruit'], introChunks: ['doubleGap', 'starPerch'], captain: 'captain_hoshi' },
    { id: '4-3', n: 3, name: 'Yeti Hollow', seed: 4303, pool: { plum: 2, starfruit: 2, snowpear: 2 },
      introduce: ['yeti', 'wind'], introChunks: ['yetiField', 'windBridge'], captain: 'captain_yuki' },
    { id: '4-4', n: 4, name: 'Frostbite Ridge', seed: 4404, pool: { plum: 3, starfruit: 2, snowpear: 1, lemon: 1 },
      captain: 'captain_shimo' },
    { id: '4-5', n: 5, name: 'The Frozen Duel', seed: 4505, pool: { plum: 2, starfruit: 2, snowpear: 1 },
      captain: 'rival_kage2', arena: 'duelArena', music: 'keep' },
    { id: '4-6', n: 6, name: 'Galaxy Steps', seed: 4606, pool: { plum: 2, starfruit: 3, snowpear: 2 }, glow: 0.14,
      introduce: ['tower'], introChunks: ['updraftTower'], captain: 'captain_ginga' },
    { id: '4-7', n: 7, name: 'Blizzard Road', seed: 4707, pool: { plum: 2, starfruit: 2, snowpear: 3, durian: 1 },
      captain: 'captain_fubuki' },
    { id: '4-8', n: 8, name: 'Icicle Hall', seed: 4808, pool: { plum: 3, starfruit: 2, snowpear: 2, blueberry: 2 }, dusk: true,
      captain: 'captain_tsurara' },
    { id: '4-9', n: 9, name: 'Aurora Summit', seed: 4909, pool: { plum: 3, starfruit: 3, snowpear: 2 }, glow: 0.12,
      captain: 'captain_kyokko', dusk: true },
    { id: '4-10', n: 10, name: 'Frozen Waterfall', seed: 5110, pool: { plum: 4, blueberry: 2, starfruit: 1 },
      captain: 'captain_hyobaku' },
    { id: '4-11', n: 11, name: 'Sled Run', seed: 5211, pool: { snowpear: 2, kiwi: 3, plum: 2 },
      captain: 'captain_sori' },
    { id: '4-12', n: 12, name: 'Avalanche Valley', seed: 5312, pool: { snowpear: 3, plum: 2, starfruit: 2 },
      captain: 'captain_nadare' },
    { id: '4-13', n: 13, name: 'Ice Fortress', seed: 5413, pool: { coconut: 3, starfruit: 3, snowpear: 2, plum: 1 },
      captain: 'captain_hyojo' },
    { id: '4-14', n: 14, name: 'Starfall Night', seed: 5514, pool: { starfruit: 4, plum: 2, blueberry: 2, snowpear: 1 }, dusk: true, glow: 0.14,
      captain: 'captain_ryusei' },
    { id: '4-15', n: 15, name: 'Throne of Snow', seed: 5010, pool: { plum: 3, starfruit: 2, snowpear: 2 },
      captain: 'frost_matriarch', arena: 'matriarchArena', music: 'keep',
      reward: [{ item: 'stonebreaker', key: true }, { item: 'mythic_saya', mythical: true }] },
  ],
};
for (const l of ACT4.levels) l.secretKinds = l.secretKinds || ['secretWall', 'secretUpdraft'];
