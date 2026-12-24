// Act 2: Echo Caverns. Parkour adds moving ledges, wall-jump shafts,
// collapsing floors, shallow water and Dash-Slice rifts (the act is gated
// behind the Dash-Slice, so every rift is crossable). Blight fog pools in
// hollows; shock chains through puddles; frost freezes them.
import { ACT1 } from './act1.js';
import { T } from '../../game/sim/level.js';

const A1 = ACT1.chunks;
const H = 22;

// Fill a pit column range with a tile (CHASM rifts, LAVA, WATER).
export function fillPit(c, x, w, fromRow, t) {
  for (let y = fromRow; y < H; y++) for (let i = 0; i < w; i++) c.b.tiles[y * c.b.w + x + i] = t;
}

export const CH2 = {
  start: A1.start,
  shrine: A1.shrine,
  flat: A1.flat,
  gap: A1.gap,
  stairsUp: A1.stairsUp,
  stairsDown: A1.stairsDown,
  slideTunnel: A1.slideTunnel,
  mantleSteps: A1.mantleSteps,
  dropDown: A1.dropDown,
  secretWall: A1.secretWall,

  // --- parkour ---
  movingGap(c) {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.b.spawn('mover', x + 5, g - 1, { w: 3, dx: 4, period: 220 });
    c.ground(x + 13, 5, g);
    c.b.coins(x + 7, g - 3, 3);
    c.intro('mover', x + 1, 'RIDE THE MOVING LEDGE');
    c.x += 18;
  },

  // A bark cliff: hold toward it and keep jumping to climb it.
  wallShaft(c) {
    if (!c.fits(-5)) return CH2.stairsDown(c);
    const x = c.x, g = c.g;
    c.ground(x, 8, g);
    c.ground(x + 8, 7, g - 5);
    c.b.bark(x + 8, g - 5, 5);
    c.b.coins(x + 7, g - 3, 1).coins(x + 7, g - 5, 1).coins(x + 10, g - 7, 3);
    c.intro('wallshaft', x + 1, 'BARK WALLS: HOLD TOWARD THE WALL AND KEEP JUMPING', 'BARK WALLS: HOLD TOWARD THE WALL AND KEEP JUMPING');
    c.x += 15;
    c.g = g - 5;
    if (c.rng.chance(0.4)) c.foe(x + 12, g - 5);
  },

  collapseRun(c) {
    const x = c.x, g = c.g;
    c.ground(x, 3, g);
    // separate 2-tile slabs: each one falls a moment after you land on it
    for (const sx of [x + 3, x + 6, x + 9]) for (let i = 0; i < 2; i++) c.b.tiles[g * c.b.w + sx + i] = T.COLLAPSE;
    c.ground(x + 12, 4, g);
    c.b.coins(x + 4, g - 2, 7, 1);
    c.intro('collapse', x + 1, 'OLD FLOORS GIVE WAY - KEEP MOVING');
    c.x += 16;
  },

  dashGap(c) {
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    fillPit(c, x + 6, 7, g + 1, T.CHASM);
    c.ground(x + 13, 6, g);
    c.b.coins(x + 7, g - 2, 5, 1);
    c.intro('dash', x + 1, 'A RIFT: DASH-SLICE ACROSS (Q/R TO PICK, F OR RIGHT CLICK)', 'A RIFT: DASH-SLICE ACROSS (SPECIAL BUTTON)');
    c.x += 19;
  },

  waterWade(c) {
    if (!c.fits(2)) return CH2.collapseRun(c);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.ground(x + 4, 8, g + 2);
    for (let y = g; y < g + 2; y++) for (let i = 0; i < 8; i++) c.b.tiles[y * c.b.w + x + 4 + i] = T.WATER;
    c.ground(x + 12, 4, g);
    c.intro('water', x + 1, 'WATER SLOWS YOU - FROST FREEZES IT SOLID');
    if (c.rng.chance(0.6)) c.foe(x + 8, g + 2, c.has('lemon') ? 'lemon' : null);
    c.x += 16;
  },

  stalagSteps(c) {
    const x = c.x, g = c.g;
    c.ground(x, 3, g);
    c.b.stone(x + 4, g - 2, 1, 2);
    c.b.platform(x + 3, g - 3, 3);
    c.b.platform(x + 7, g - 5, 3).coins(x + 7, g - 6, 3);
    c.b.platform(x + 11, g - 3, 3);
    c.ground(x + 3, 12, g);
    c.x += 15;
  },

  // --- combat ---
  batRoost(c) {
    const x = c.x, g = c.g;
    c.flat(16);
    if (g - 8 >= 2) c.b.stone(x + 2, g - 8, 12, 1);
    const n = c.count(2);
    for (let i = 0; i < n; i++) c.foe(x + 4 + i * 4, g - 4, c.has('blueberry') ? 'blueberry' : null);
    c.intro('bat', x + 1, 'BATS SWOOP - PARRY OR SLICE THEM MID-DIVE');
  },
  kiwiRun(c) {
    const x = c.x, g = c.g;
    c.flat(18);
    c.b.platform(x + 6, g - 3, 4);
    const t = c.has('kiwi') ? 'kiwi' : null;
    c.foe(x + 10, g, t);
    if (c.count(1) > 1) c.foe(x + 15, g, t);
    c.intro('kiwi', x + 1, 'KIWIS ROLL - JUMP OVER, THEN STRIKE');
  },
  lemonLedge(c) {
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.ground(x + 5, 6, g - 2);
    c.ground(x + 11, 5, g);
    const t = c.has('lemon') ? 'lemon' : null;
    c.foe(x + 8, g - 2, t);
    if (c.count(1) > 1) c.foe(x + 14, g, null);
    c.b.coins(x + 6, g - 4, 4);
    c.x += 16;
  },
  durianField(c) {
    const x = c.x, g = c.g;
    c.flat(18);
    const t = c.has('durian') ? 'durian' : null;
    c.foe(x + 6, g, t);
    c.foe(x + 13, g, t);
    c.b.coins(x + 5, g - 4, 3).coins(x + 12, g - 4, 3);
    c.intro('durian', x + 1, 'DURIANS BURST WHEN YOU GET CLOSE - STRIKE AND BACK OFF');
  },
  crystalHall(c) {
    const x = c.x, g = c.g;
    c.flat(16);
    c.b.platform(x + 3, g - 3, 4);
    c.b.platform(x + 10, g - 4, 4);
    c.foe(x + 5, g - 3, c.has('lemon') ? 'lemon' : null);
    c.foe(x + 12, g);
    if (c.count(1) > 1) c.foe(x + 8, g);
  },
  puddleShock(c) {
    const x = c.x, g = c.g;
    c.ground(x, 3, g);
    c.ground(x + 3, 4, g + 1);
    c.ground(x + 7, 3, g);
    c.ground(x + 10, 4, g + 1);
    c.ground(x + 14, 3, g);
    for (const px of [x + 3, x + 10]) for (let i = 0; i < 4; i++) c.b.tiles[g * c.b.w + px + i] = T.WATER;
    c.foe(x + 5, g + 1);
    c.foe(x + 12, g + 1);
    c.intro('shock', x + 1, 'SHOCK CHAINS THROUGH WATER TO EVERY FRUIT IN IT');
    c.x += 17;
  },
  blightHollow(c) {
    if (!c.fits(2)) return CH2.durianField(c);
    const x = c.x, g = c.g;
    c.ground(x, 3, g);
    c.ground(x + 3, 10, g + 2);
    for (let y = g; y < g + 2; y++) for (let i = 0; i < 10; i++) c.b.tiles[y * c.b.w + x + 3 + i] = T.BLIGHT;
    c.ground(x + 13, 3, g);
    c.foe(x + 7, g + 2);
    c.intro('blight', x + 1, 'BLIGHT FOG DRAINS HEALTH - DO NOT LINGER');
    c.x += 16;
  },
  dashFoe(c) {
    const x0 = c.x;
    CH2.dashGap(c);
    c.foe(x0 + 16, c.g);
  },

  // --- secrets ---
  // A bark chimney: wall-jump between two hanging trunks to a hidden perch.
  secretShaft(c) {
    const x = c.x, g = c.g;
    if (g - 11 < 2) return A1.secretWall(c);
    c.flat(14);
    c.b.bark(x + 4, g - 9, 7);
    c.b.bark(x + 7, g - 9, 7);
    c.b.platform(x + 4, g - 10, 4);
    c.chest(x + 5, g - 11, c.n >= 6 ? 'gold' : 'iron');
    c.b.coins(x + 5, g - 4, 2).coins(x + 5, g - 7, 2);
    c.foe(x + 11, g);
  },

  // --- set pieces ---
  rivalAhead(c) {
    const x = c.x, g = c.g;
    c.flat(14);
    c.b.stone(x + 9, g - 2, 4, 2);
    c.b.spawn('rival', x + 10, g - 3, { cut: 'rival_cut_ahead' });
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
    c.flat(30);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 30, bossX: x + 20, boss: def.captain, cutscene: 'rival_duel' };
  },
  daimyoArena(c, def) {
    const x = c.x, g = c.g;
    c.flat(40);
    c.b.platform(x + 6, g - 3, 5);
    c.b.platform(x + 29, g - 3, 5);
    c.b.platform(x + 17, g - 6, 6);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 40, bossX: x + 26, boss: def.captain, cutscene: 'daimyo_intro' };
  },
};

const PARKOUR = ['gap', 'movingGap', 'wallShaft', 'collapseRun', 'dashGap', 'waterWade', 'stalagSteps', 'stairsUp', 'stairsDown', 'slideTunnel', 'mantleSteps', 'dropDown'];
const COMBAT = ['batRoost', 'kiwiRun', 'lemonLedge', 'durianField', 'crystalHall', 'puddleShock', 'blightHollow', 'dashFoe'];

export const ACT2 = {
  n: 2,
  id: 'act2',
  name: 'Echo Caverns',
  biome: 'caverns',
  music: 'caverns',
  ceiling: 2,
  chunks: CH2,
  parkour: PARKOUR,
  combat: COMBAT,
  levels: [
    { id: '2-1', n: 1, name: 'Echo Mouth', seed: 2101, length: 13, pool: { kiwi: 3, blueberry: 2, grape: 1 },
      parkour: ['gap', 'movingGap', 'stalagSteps', 'stairsUp', 'stairsDown', 'waterWade', 'dashGap'], combat: ['kiwiRun', 'batRoost', 'crystalHall'],
      introduce: ['mover', 'water', 'kiwi', 'bat', 'dash'], introChunks: ['movingGap', 'kiwiRun', 'dashGap'], captain: 'captain_kiui', glow: 0.1 },
    { id: '2-2', n: 2, name: 'Bat Hollow', seed: 2202, length: 14, pool: { kiwi: 2, blueberry: 4 },
      parkour: ['gap', 'movingGap', 'collapseRun', 'stalagSteps', 'dashGap', 'mantleSteps'], combat: ['batRoost', 'kiwiRun', 'crystalHall', 'dashFoe'],
      introduce: ['collapse'], introChunks: ['collapseRun', 'batRoost'], captain: 'captain_buruberi' },
    { id: '2-3', n: 3, name: 'Sour Springs', seed: 2303, length: 14, pool: { kiwi: 2, blueberry: 2, lemon: 3 },
      parkour: ['gap', 'movingGap', 'collapseRun', 'waterWade', 'dashGap', 'stairsUp', 'stairsDown'], combat: ['lemonLedge', 'puddleShock', 'batRoost', 'kiwiRun'],
      introduce: ['shock', 'lemon'], introChunks: ['lemonLedge', 'puddleShock'], setPieces: [[0.2, 'rivalAhead']], captain: 'captain_remon' },
    { id: '2-4', n: 4, name: 'Crystal Gallery', seed: 2404, length: 15, pool: { kiwi: 2, blueberry: 2, lemon: 2, pineapple: 2 }, elite: 0.06,
      parkour: PARKOUR.filter((k) => k !== 'dropDown'), combat: ['lemonLedge', 'crystalHall', 'batRoost', 'kiwiRun', 'puddleShock'],
      introduce: ['wallshaft'], introChunks: ['wallShaft', 'crystalHall'], captain: 'captain_painappuru' },
    { id: '2-5', n: 5, name: 'Mine Shaft', seed: 2505, length: 15, pool: { kiwi: 2, blueberry: 2, lemon: 2, durian: 3 }, elite: 0.07,
      combat: ['durianField', 'lemonLedge', 'crystalHall', 'batRoost', 'dashFoe'],
      introduce: ['durian'], introChunks: ['durianField'], captain: 'captain_dorian' },
    { id: '2-6', n: 6, name: 'Duelling Ledge', seed: 2606, length: 11, pool: { kiwi: 2, blueberry: 2, lemon: 2, durian: 2 }, elite: 0.08,
      captain: 'rival_kage', arena: 'duelArena', music: 'keep' },
    { id: '2-7', n: 7, name: 'Rolling Deep', seed: 2707, length: 16, pool: { kiwi: 4, blueberry: 2, lemon: 2, durian: 2, pineapple: 1 }, elite: 0.09,
      introduce: ['blight'], introChunks: ['blightHollow'], captain: 'captain_kiwami' },
    { id: '2-8', n: 8, name: 'Night Roost', seed: 2808, length: 16, pool: { kiwi: 2, blueberry: 4, lemon: 2, durian: 2 }, elite: 0.1, glow: 0.12,
      captain: 'captain_yoru', dusk: true },
    { id: '2-9', n: 9, name: 'Bitter Wells', seed: 2909, length: 17, pool: { kiwi: 2, blueberry: 2, lemon: 3, durian: 3, pineapple: 1 }, elite: 0.11,
      captain: 'captain_sanmi' },
    { id: '2-10', n: 10, name: "Daimyo's Hall", seed: 3010, length: 12, pool: { kiwi: 2, blueberry: 2, lemon: 2, durian: 3, pineapple: 2 }, elite: 0.12,
      captain: 'durian_daimyo', arena: 'daimyoArena', secretKinds: ['secretWall', 'secretShaft'], music: 'keep',
      reward: [{ item: 'flame_guard', key: true }, { item: 'mythic_tsuka', mythical: true }] },
  ],
};
// every Act 2 level hides one secret behind a wall and one up a shaft
for (const l of ACT2.levels) l.secretKinds = l.secretKinds || ['secretWall', 'secretShaft'];
