// Path of the Falling Mountain (M11): the mace's road after the ending, M-1 to
// M-20. Tall levels: walls you leap with the Cloudbreaker Boots and long falls
// onto whatever waits below. Limits every block keeps to (heavy armour leaps
// 8 blocks, the rest 9): walls of 7 at most, gaps of 6. This file, its bosses
// and its art are fetched only when the road is first walked.
import { T } from '../../game/sim/level.js';
import { ACT1 } from './act1.js';
import { ACT2 } from './act2.js';
import { ACT3 } from './act3.js';
import { ACT4 } from './act4.js';
import { ACT5 } from './act5.js';
import { ACT6 } from './act6.js';
import { SKY } from '../../game/sim/levelgen.js';
import '../../game/sim/bossMountain.js';
import '../../game/render/mountArt.js';

const pick = (c, ...types) => types.find((t) => c.has(t)) || null;
const crew = (c, n) => c.mix(n);
const water = (c, x, w, row, depth) => c.tiles(x, row, w, T.WATER, depth);

// ---------- the tall blocks ----------
const KIT = {
  leapWall(c) {
    const x = c.x, g = c.g;
    if (!c.fits(-6)) return c.flat(8);
    c.ground(x, 7, g);
    c.ground(x + 7, 9, g - 6);
    c.b.coins(x + 5, g - 4, 1).coins(x + 5, g - 7, 1).coins(x + 8, g - 8, 2);
    c.foe(x + 12, g - 6);
    c.x += 16;
    c.g = g - 6;
  },
  leapTwice(c) {
    const x = c.x, g = c.g;
    if (!c.fits(-11)) return c.flat(8);
    c.ground(x, 7, g);
    c.ground(x + 7, 9, g - 5);
    c.ground(x + 16, 9, g - 11);
    c.b.coins(x + 5, g - 7, 1).coins(x + 14, g - 13, 1);
    c.foe(x + 11, g - 5);
    c.foe(x + 21, g - 11);
    c.x += 25;
    c.g = g - 11;
  },
  // A ledge with the fruit waiting under its edge.
  dropIn(c) {
    const x = c.x, g = c.g;
    if (!c.fits(8)) return c.flat(8);
    c.ground(x, 5, g);
    c.ground(x + 5, 15, g + 8);
    c.b.coins(x + 7, g + 2, 1).coins(x + 7, g + 4, 1);
    c.foe(x + 8, g + 8);
    c.foe(x + 12, g + 8);
    if (c.n > 5) c.foe(x + 16, g + 8);
    c.x += 20;
    c.g = g + 8;
  },
  dropTwo(c) {
    const x = c.x, g = c.g;
    if (!c.fits(14)) return c.flat(8);
    c.ground(x, 5, g);
    c.ground(x + 5, 10, g + 7);
    c.ground(x + 15, 13, g + 14);
    c.b.coins(x + 7, g + 3, 2).coins(x + 17, g + 10, 2);
    c.foe(x + 8, g + 7);
    c.foe(x + 18, g + 14);
    c.foe(x + 23, g + 14);
    c.x += 28;
    c.g = g + 14;
  },
  // A shelf over the road: leap up, pick your fruit, drop.
  cliffWait(c) {
    const x = c.x, g = c.g;
    if (!c.fits(-8)) return c.flat(8);
    c.g = g;
    c.flat(24);
    c.b.platform(x + 4, g - 7, 15);
    c.b.coins(x + 6, g - 9, 5, 2);
    for (const dx of [9, 13, 18]) c.foe(x + dx, g);
  },
  twinTowers(c) {
    const x = c.x, g = c.g;
    if (!c.fits(-7)) return c.flat(8);
    c.flat(25);
    c.b.stone(x + 5, g - 6, 3, 6);
    c.b.stone(x + 17, g - 6, 3, 6);
    c.b.coins(x + 9, g - 9, 4, 2);
    for (const dx of [10, 12, 14]) c.foe(x + dx, g);
  },
  bigGap(c) {
    const x = c.x, g = c.g;
    if (!c.fits(-6)) return c.flat(8);
    c.ground(x, 7, g);
    c.ground(x + 13, 10, g);
    c.b.coins(x + 7, g - 5, 3, 2);
    c.foe(x + 18, g);
    c.x += 23;
  },
  stairPillars(c) {
    const x = c.x, g = c.g;
    if (!c.fits(-9)) return c.flat(8);
    c.ground(x, 6, g);
    c.ground(x + 8, 4, g - 4);
    c.ground(x + 14, 4, g - 7);
    c.ground(x + 20, 9, g - 9);
    c.b.coins(x + 9, g - 6, 2).coins(x + 15, g - 9, 2);
    c.foe(x + 25, g - 9);
    c.x += 29;
    c.g = g - 9;
  },
  // Up a chimney of wooden floors.
  shaftUp(c) {
    const x = c.x, g = c.g;
    if (!c.fits(-15)) return c.flat(8);
    c.ground(x, 15, g);
    c.b.platform(x + 8, g - 5, 6).platform(x + 3, g - 10, 6);
    c.ground(x + 13, 11, g - 15);
    c.b.coins(x + 10, g - 7, 2).coins(x + 5, g - 12, 2);
    c.foe(x + 11, g - 5);
    c.foe(x + 18, g - 15);
    c.x += 24;
    c.g = g - 15;
  },
  // Fifteen blocks straight down: the hardest blow there is.
  wellDown(c) {
    const x = c.x, g = c.g;
    if (!c.fits(15)) return c.flat(8);
    c.ground(x, 5, g);
    c.ground(x + 5, 16, g + 15);
    c.b.platform(x + 13, g + 7, 4);
    for (let i = 0; i < 5; i++) c.b.coins(x + 7, g + 2 + i * 2, 1);
    c.foe(x + 8, g + 15, pick(c, 'jackfruit', 'durian', 'watermelon', 'blight_melon'));
    c.foe(x + 12, g + 15);
    c.foe(x + 17, g + 15);
    c.x += 21;
    c.g = g + 15;
  },
  shelfRow(c) {
    const x = c.x, g = c.g;
    if (!c.fits(-7)) return c.flat(8);
    c.flat(32);
    for (let i = 0; i < 3; i++) {
      c.b.platform(x + 4 + i * 9, g - 6, 5);
      c.b.coins(x + 5 + i * 9, g - 8, 3);
      c.foe(x + 10 + i * 9, g);
    }
  },
  liftStone(c) {
    const x = c.x, g = c.g;
    if (!c.fits(-6)) return c.flat(8);
    c.ground(x, 6, g);
    c.b.spawn('mover', x + 7, g - 3, { w: 3, dy: 3, period: 210, phase: c.rng.int(0, 200), skin: 'floatRock' });
    c.ground(x + 11, 10, g - 6);
    c.b.coins(x + 8, g - 7, 2);
    c.foe(x + 17, g - 6);
    c.x += 21;
    c.g = g - 6;
  },
  // Steps down, three at a time: land, strike, go on.
  ringRun(c) {
    const x = c.x, g = c.g;
    if (!c.fits(9)) return c.flat(8);
    c.ground(x, 5, g);
    for (let i = 0; i < 3; i++) {
      c.ground(x + 5 + i * 9, 9, g + 3 + i * 3);
      c.foe(x + 8 + i * 9, g + 3 + i * 3);
      if (i !== 1) c.foe(x + 11 + i * 9, g + 3 + i * 3);
    }
    c.x += 32;
    c.g = g + 9;
  },
  humpDrop(c) {
    const x = c.x, g = c.g;
    if (!c.fits(-7)) return c.flat(8);
    c.ground(x, 6, g);
    c.ground(x + 6, 7, g - 6);
    c.ground(x + 13, 14, g);
    c.b.coins(x + 8, g - 8, 3);
    c.foe(x + 16, g);
    c.foe(x + 20, g);
    c.x += 27;
  },
  islandLeap(c) {
    const x = c.x, g = c.g;
    if (!c.fits(-6)) return c.flat(8);
    c.ground(x, 6, g);
    c.b.stone(x + 10, g - 4, 4, 2);
    c.b.stone(x + 18, g - 1, 5, 2);
    c.ground(x + 27, 9, g - 3);
    c.b.coins(x + 11, g - 6, 2).coins(x + 19, g - 3, 3);
    c.foe(x + 20, g - 1);
    c.foe(x + 32, g - 3);
    c.x += 36;
    c.g = g - 3;
  },
  // A chest under a cracked lid: only a real drop breaks through.
  secretCrack(c) {
    const x = c.x, g = c.g;
    c.ground(x, 18, g);
    c.b.clear(x + 7, g + 1, 5, 2);
    c.b.cracked(x + 7, g, 5, 1);
    c.b.platform(x + 6, g - 6, 7);
    c.chest(x + 11, g + 2, c.n >= 6 ? 'gold' : 'iron');
    c.b.coins(x + 7, g - 8, 3, 2);
    c.intro('lid', x + 3, 'A CRACKED LID: LEAP, THEN DOWN + SLASH', 'A CRACKED LID: LEAP, THEN STICK DOWN + SLASH');
    c.foe(x + 15, g);
    c.x += 18;
  },
};

// ---------- set pieces ----------
const SIG = {
  // M-1: cut stone in giant steps, and one long way down.
  quarrySteps(c) {
    c.reach(13);
    const x = c.x, g = c.g;
    c.ground(x, 8, g);
    for (let i = 0; i < 3; i++) {
      c.ground(x + 8 + i * 9, 9, g - 4 * (i + 1));
      c.b.coins(x + 10 + i * 9, g - 6 - 4 * i, 3);
      if (i) c.foe(x + 13 + i * 9, g - 4 * (i + 1));
    }
    c.ground(x + 35, 13, g);
    c.deco('stoneCrane', x + 5, g - 1);
    c.deco('cutStone', x + 14, g - 5);
    c.deco('cutStone', x + 44, g - 1, { v: 1 });
    c.foe(x + 38, g, pick(c, 'coconut'));
    c.foe(x + 42, g);
    c.x += 48;
  },
  // M-2: climb the bell tower; the bell hangs over everyone below.
  bellTower(c) {
    c.reach(18);
    const x = c.x, g = c.g;
    c.flat(38);
    c.b.stone(x + 8, g - 15, 2, 11).stone(x + 26, g - 15, 2, 11);
    c.b.platform(x + 10, g - 5, 7).platform(x + 19, g - 10, 7).platform(x + 8, g - 15, 20);
    c.b.spawn('bell', x + 17, g - 18);
    c.deco('bellFrame', x + 17, g - 16);
    c.tiles(x + 28, g - 11, 4, T.ECHO, 1);
    c.b.coins(x + 11, g - 7, 3).coins(x + 21, g - 12, 3).coins(x + 29, g - 13, 2);
    c.foe(x + 13, g - 5);
    c.foe(x + 22, g - 10);
    for (const dx of [14, 18, 32]) c.foe(x + dx, g);
  },
  // M-3: shelves of rock over nothing at all.
  hangingCliffs(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    [[9, -5, 6], [19, -1, 7], [30, -5, 6]].forEach(([dx, dy, w], i) => {
      c.b.stone(x + dx, g + dy, w, 2);
      c.deco('hangRoots', x + dx + 3, g + dy + 5, { v: i });
      c.b.coins(x + dx + 1, g + dy - 2, 4);
      c.foe(x + dx + 3, g + dy);
    });
    c.ground(x + 40, 8, g);
    c.foe(x + 44, g);
    c.x += 48;
  },
  // M-4: a stair of cloud, and the edge it stops at.
  cloudStairs(c) {
    c.reach(13);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    [-3, -7, -10].forEach((dy, i) => {
      c.b.spawn('mover', x + 8 + i * 7, g + dy, { w: 5, dx: i % 2 ? -2 : 2, period: 220, phase: i * 70, skin: 'puff' });
      c.b.coins(x + 9 + i * 7, g + dy - 3, 3);
    });
    c.ground(x + 30, 7, g - 12);
    c.ground(x + 37, 11, g);
    c.deco('skyLamp', x + 33, g - 13);
    c.foe(x + 34, g - 12);
    c.foe(x + 40, g);
    c.foe(x + 44, g);
    c.x += 48;
  },
  // M-5: over the rim and down the old mine shaft.
  deepShaft(c) {
    c.reach(16);
    const x = c.x, g = c.g;
    c.flat(38);
    c.b.platform(x + 2, g - 5, 5).platform(x + 5, g - 10, 5);
    c.b.stone(x + 11, g - 14, 3, 14);
    c.deco('hoist', x + 12, g - 15);
    c.b.stone(x + 28, g - 14, 2, 10);
    for (let i = 0; i < 5; i++) c.b.coins(x + 16, g - 13 + i * 2, 1);
    c.b.platform(x + 22, g - 7, 6);
    c.deco('mineProp2', x + 24, g - 1);
    c.foe(x + 7, g - 10);
    c.foe(x + 17, g, pick(c, 'durian', 'jackfruit'));
    c.foe(x + 21, g);
    c.foe(x + 25, g - 7);
    c.foe(x + 33, g);
  },
  // M-6: someone very large walked up this hill.
  giantSteps(c) {
    c.reach(14);
    const x = c.x, g = c.g;
    c.ground(x, 8, g);
    c.ground(x + 8, 12, g - 6);
    c.ground(x + 20, 11, g - 12);
    c.ground(x + 31, 13, g - 2);
    c.deco('giantFoot', x + 14, g - 7);
    c.deco('giantFoot', x + 25, g - 13, { v: 1 });
    c.b.coins(x + 10, g - 8, 4, 2).coins(x + 22, g - 14, 4, 2);
    c.foe(x + 16, g - 6);
    c.foe(x + 27, g - 12, pick(c, 'watermelon', 'coconut'));
    c.foe(x + 34, g - 2);
    c.foe(x + 38, g - 2);
    c.x += 44;
    c.g = g - 2;
  },
  // M-7: rotten floors: a heavy drop goes through all of them.
  pagodaFloors(c) {
    c.reach(16);
    const x = c.x, g = c.g;
    c.flat(40);
    for (const [dx, dy, w] of [[6, -5, 26], [9, -10, 20], [12, -15, 14]]) {
      c.b.platform(x + dx, g + dy, w);
      if (dy > -15) c.b.cracked(x + 17, g + dy, 4, 1);
      c.deco('pagodaRoof', x + 19, g + dy - 1, { v: w });
    }
    c.b.coins(x + 14, g - 17, 5, 2).coins(x + 18, g - 7, 2).coins(x + 18, g - 3, 2);
    c.foe(x + 10, g - 5);
    c.foe(x + 26, g - 10);
    c.foe(x + 19, g);
    c.foe(x + 15, g);
    c.foe(x + 36, g);
  },
  // M-8: chains from sky to sky.
  skyChains(c) {
    c.reach(8);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    c.b.spawn('rope', x + 10, g - 8, { len: 6, amp: 0.6, period: 170, phase: 20 });
    c.b.stone(x + 14, g - 1, 6, 2);
    c.b.spawn('rope', x + 24, g - 9, { len: 6, amp: 0.6, period: 170, phase: 105 });
    c.b.stone(x + 28, g - 3, 6, 2);
    c.deco('bigChain', x + 17, g + 13);
    c.deco('bigChain', x + 31, g + 11);
    c.ground(x + 38, 9, g);
    c.b.coins(x + 9, g - 4, 3).coins(x + 23, g - 5, 3).coins(x + 35, g - 5, 2);
    c.foe(x + 17, g - 1);
    c.foe(x + 31, g - 3);
    c.foe(x + 42, g);
    c.x += 47;
  },
  // M-9: along the face of the dam while it lets go.
  damFace(c) {
    c.reach(6, 5);
    const x = c.x, g = c.g;
    c.ground(x, 44, g + 5);
    c.ground(x, 6, g);
    water(c, x + 6, 30, g + 3, 2);
    c.b.crumble(x + 8, g - 3, 6);
    c.b.stone(x + 16, g - 5, 4, 10);
    c.b.crumble(x + 22, g - 3, 6);
    c.b.stone(x + 30, g - 1, 4, 6);
    c.ground(x + 36, 8, g);
    c.b.spawn('vent', x + 14, g + 2, { h: 6, off: 0, skin: 'steam' });
    c.b.spawn('vent', x + 28, g + 2, { h: 6, off: 100, skin: 'steam' });
    c.deco('damWall', x + 18, g - 6);
    c.b.coins(x + 9, g - 5, 4).coins(x + 23, g - 5, 4);
    c.foe(x + 18, g - 5);
    c.foe(x + 32, g - 1);
    c.foe(x + 40, g);
    c.x += 44;
  },
  // M-10: the forge that cast the Iron Durian.
  forgeGate(c) {
    c.reach(9);
    const x = c.x, g = c.g;
    c.flat(40);
    c.b.stone(x + 4, g - 9, 32, 1);
    c.b.spawn('room', x + 4, g - 1, { x1: x + 35, top: g - 8, bottom: g - 1, waves: [crew(c, 2 + c.sigN)] });
    c.b.platform(x + 9, g - 5, 6).platform(x + 25, g - 5, 6);
    c.deco('anvil', x + 20, g - 1);
    c.deco('forgeMouth', x + 12, g - 1);
    c.deco('forgeMouth', x + 28, g - 1);
    c.b.coins(x + 10, g - 7, 4).coins(x + 26, g - 7, 4);
    c.foe(x + 14, g);
    c.foe(x + 26, g);
  },
  // M-11: boulders that forgot to fall.
  floatingBoulders(c) {
    c.reach(8);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    [[8, -2, 0], [15, -5, 60], [23, -2, 120], [31, -4, 30]].forEach(([dx, dy, phase], i) => c.b.spawn('mover', x + dx, g + dy, { w: 5, dy: i % 2 ? 2 : -2, period: 230, phase, skin: 'floatRock' }));
    c.b.stone(x + 18, g + 3, 6, 2);
    c.deco('tetherRock', x + 21, g + 2);
    c.ground(x + 39, 8, g);
    c.b.coins(x + 9, g - 5, 3).coins(x + 16, g - 9, 3).coins(x + 32, g - 8, 3);
    c.foe(x + 21, g + 3);
    c.foe(x + 43, g);
    c.x += 47;
  },
  // M-12: here the water falls up, and takes you with it.
  risingFalls(c) {
    c.reach(14);
    const x = c.x, g = c.g;
    c.ground(x, 12, g);
    c.b.spawn('ride', x + 6, g - 1, { skin: 'fallRaft', w: 5, dy: -11, spd: 1.1, stops: [{ at: 0.5, foes: crew(c, 1 + c.sigN) }] });
    c.b.platform(x + 1, g - 6, 4);
    c.ground(x + 12, 10, g - 12);
    c.ground(x + 22, 14, g);
    c.deco('upFall', x + 9, g - 1);
    c.deco('upFall', x + 32, g - 1, { v: 1 });
    c.b.coins(x + 14, g - 14, 4, 2).coins(x + 24, g - 8, 1).coins(x + 24, g - 5, 1);
    c.foe(x + 17, g - 12);
    c.foe(x + 25, g);
    c.foe(x + 30, g);
    c.x += 36;
  },
  // M-13: the pistons lift everything: you, and what you are about to hit.
  pistonHall(c) {
    c.reach(10);
    const x = c.x, g = c.g;
    c.flat(42);
    for (let i = 0; i < 4; i++) {
      c.b.spawn('mover', x + 5 + i * 9, g - 4, { w: 4, dy: -3, period: 130, phase: i * 33, skin: 'piston' });
      c.b.coins(x + 6 + i * 9, g - 10, 2);
      if (i < 3) c.foe(x + 11 + i * 9, g);
    }
    c.b.spawn('vent', x + 21, g - 1, { h: 5, off: 60, skin: 'steam' });
    c.deco('pressFrame', x + 21, g - 1);
    c.deco('gear', x + 39, g - 1);
    c.foe(x + 38, g);
    if (c.sigN) c.foe(x + 34, g);
  },
  // M-14: the nest is up there. So is the owner.
  eagleNest(c) {
    c.reach(15);
    const x = c.x, g = c.g;
    c.flat(40);
    c.b.stone(x + 6, g - 5, 4, 5);
    c.b.stone(x + 13, g - 9, 4, 9);
    c.b.platform(x + 19, g - 14, 9);
    c.deco('nest', x + 23, g - 15);
    c.b.coins(x + 7, g - 7, 2).coins(x + 14, g - 11, 2).coins(x + 20, g - 17, 4, 2);
    c.foe(x + 15, g - 9);
    c.foe(x + 31, g - 9, pick(c, 'dragonfruit', 'blueberry'));
    c.foe(x + 21, g);
    c.foe(x + 26, g);
    c.foe(x + 36, g);
  },
  // M-15: the mountain is hollow, and its heart is coming up.
  hollowCore(c) {
    c.reach(14);
    const x = c.x, g = c.g;
    c.ground(x, 12, g);
    c.b.platform(x + 9, g - 4, 6);
    c.ground(x + 17, 8, g - 6);
    c.b.platform(x + 26, g - 9, 5);
    c.ground(x + 32, 12, g - 12);
    for (const [dx, w] of [[12, 5], [25, 7]]) c.tiles(x + dx, g + 2, w, T.LAVA, 9);
    c.b.spawn('rise', x + 4, g - 1, { x1: x + 34, y0: g + 3, y1: g - 7, spd: 0.17 + c.sigN * 0.04 });
    c.deco('coreRock', x + 21, g - 7);
    c.b.coins(x + 10, g - 6, 3).coins(x + 27, g - 11, 3);
    c.foe(x + 22, g - 6);
    c.foe(x + 36, g - 12);
    c.foe(x + 40, g - 12);
    c.x += 44;
    c.g = g - 12;
  },
  // M-16: raked sand and standing stones. Each stone is a place to wait.
  stoneGarden(c) {
    c.reach(9);
    const x = c.x, g = c.g;
    c.flat(42);
    [[6, 5], [14, 7], [23, 5], [31, 7]].forEach(([dx, h], i) => {
      c.b.stone(x + dx, g - h, 3, h);
      c.b.coins(x + dx, g - h - 2, 3);
      c.foe(x + dx + 5, g, i === 1 ? pick(c, 'watermelon', 'coconut') : null);
    });
    for (const [dx, v] of [[11, 0], [28, 1]]) c.deco('rakedSand', x + dx, g - 1, { v });
    c.deco('stoneLantern', x + 39, g - 1);
  },
  // M-17: pillars in the storm: the sky aims for whatever stands still.
  stormPillars(c) {
    c.reach(8);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    [[9, -3, 5], [18, -6, 5], [27, -3, 5]].forEach(([dx, dy, w], i) => {
      c.ground(x + dx, w, g + dy);
      c.b.coins(x + dx + 1, g + dy - 2, 3);
      c.foe(x + dx + 2, g + dy);
      if (i === 1) c.deco('rodPillar', x + dx + 2, g + dy - 1);
    });
    c.b.spawn('faller', x + 8, g - 4, { skin: 'bolt', x1: x + 32, period: c.sigN ? 90 : 120 });
    c.ground(x + 36, 9, g);
    c.foe(x + 41, g);
    c.x += 45;
  },
  // M-18: a city coming down past you, house by house.
  fallingCity(c) {
    c.reach(11);
    const x = c.x, g = c.g;
    c.flat(46);
    [[6, -5], [17, -8], [29, -5]].forEach(([dx, dy], i) => {
      c.b.stone(x + dx + 1, g + dy, 1, -dy - 3).stone(x + dx + 7, g + dy, 1, -dy - 3);
      c.b.crumble(x + dx, g + dy - 1, 9);
      c.deco('tiltHouse', x + dx + 4, g - 1, { v: i });
      c.b.coins(x + dx + 2, g + dy - 3, 4);
      c.foe(x + dx + 4, g);
    });
    c.b.spawn('faller', x + 6, g - 1, { skin: 'spike', x1: x + 38, period: c.sigN ? 70 : 95 });
    c.foe(x + 42, g);
  },
  // M-19: ice, thin air, and the last ledges in the world.
  roofWorld(c) {
    c.reach(10);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    [[10, -5, 6], [20, -8, 6], [30, -4, 6]].forEach(([dx, dy, w]) => {
      c.b.stone(x + dx, g + dy + 1, w, 1);
      c.tiles(x + dx, g + dy, w, T.ICE, 1);
      c.b.coins(x + dx + 1, g + dy - 2, 4);
      c.foe(x + dx + 3, g + dy);
    });
    c.ground(x + 40, 9, g);
    c.deco('summitFlag', x + 3, g - 1);
    c.deco('summitFlag', x + 45, g - 1, { v: 1 });
    c.b.spawn('faller', x + 9, g - 5, { skin: 'icicle', x1: x + 36, period: c.sigN ? 80 : 110 });
    c.foe(x + 43, g);
    c.x += 49;
  },
  // M-20: the king's own stairs, cut for his feet.
  kingsStair(c) {
    c.reach(8);
    const x = c.x, g = c.g;
    c.ground(x, 7, g);
    c.ground(x + 7, 9, g - 7);
    c.ground(x + 16, 9, g - 3);
    c.ground(x + 25, 9, g - 7);
    c.ground(x + 34, 12, g);
    c.deco('kingStatue', x + 11, g - 8);
    c.deco('kingStatue', x + 30, g - 8, { v: 1 });
    c.b.coins(x + 9, g - 9, 4, 2).coins(x + 27, g - 9, 4, 2);
    c.foe(x + 14, g - 7);
    c.foe(x + 20, g - 3, pick(c, 'jackfruit', 'blight_melon'));
    c.foe(x + 32, g - 7);
    c.foe(x + 38, g);
    c.foe(x + 42, g);
    c.x += 46;
  },
};
export const PATH_SIGNATURES = SIG;

// Every arena has places to wait above the boss.
const ring = (x, g, w, boss, more = {}) => ({ gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + w, bossX: x + 23, bossY: g - 2, boss, ...more });
const ARENAS = {
  arena(c, def) {
    const x = c.x, g = c.g;
    c.flat(36);
    c.b.platform(x + 6, g - 5, 5).platform(x + 26, g - 5, 5).platform(x + 14, g - 9, 9);
    c.b.meta.arena = ring(x, g, 36, def.captain);
  },
  // for one who flies: ledges higher than it does
  nestArena(c, def) {
    const x = c.x, g = c.g;
    c.flat(38);
    c.b.platform(x + 6, g - 5, 5).platform(x + 28, g - 5, 5).platform(x + 14, g - 9, 11).platform(x + 4, g - 14, 7).platform(x + 28, g - 14, 7);
    c.deco('nest', x + 31, g - 15);
    c.b.meta.arena = ring(x, g, 38, def.captain);
  },
  ironArena(c, def) {
    const x = c.x, g = c.g;
    c.flat(42);
    c.b.platform(x + 6, g - 5, 6).platform(x + 31, g - 5, 6).platform(x + 14, g - 10, 15);
    c.deco('forgeMouth', x + 9, g - 1);
    c.deco('forgeMouth', x + 34, g - 1);
    c.b.meta.arena = ring(x, g, 42, def.captain);
  },
  // Three floors, 7 apart. The king goes up them; so must you.
  kingArena(c, def) {
    const x = c.x, g = c.g, W = 44;
    c.flat(W);
    c.b.platform(x + 2, g - 7, W - 3).platform(x + 2, g - 14, W - 3);
    c.b.platform(x + 9, g - 20, 7).platform(x + 28, g - 20, 7);
    c.deco('kingStatue', x + 8, g - 1);
    c.deco('kingStatue', x + 37, g - 1, { v: 1 });
    c.b.meta.arena = ring(x, g, W, def.captain, { floors: [g, g - 7, g - 14] });
  },
};

// ---------- the twenty levels ----------
const L = (n, name, biome, music, shape, rise, sig, captain, pool, look, kit, more = {}) => ({
  id: 'M-' + n, n, name, seed: 9000 + n * 151, biome, music: n % 3 === 1 || n === 20 ? 'mountain' : music, shape, rise, sky: SKY, sig, captain, pool, look, kit: kit.split(' '), secretKinds: ['secretCrack', 'secretHigh'], ...more,
});
const levels = [
  L(1, 'Quarry Leap', 'caverns', 'caverns', 'road', 14, 'quarrySteps', 'captain_ishikiri', { coconut: 2, fig: 2, kiwi: 1 },
    { time: 'day', weather: 'dust', mark: 'quarry', tint: '#c8a878' }, 'leapWall dropIn cliffWait humpDrop gap stepStones risers pack bumps', { introduce: ['lid', 'boots'], reward: [{ item: 'cloudbreaker_boots', key: true }] }),
  L(2, 'Bell Tower', 'orchard', 'keep', 'climb', 34, 'bellTower', 'captain_tsurigane', { watermelon: 1, coconut: 2, cherry: 2 },
    { time: 'gold', weather: 'goldLeaves', mark: 'greatBell', tint: '#d8a050' }, 'leapTwice shaftUp shelfRow dropIn stairsUp arch poles mantleSteps gauntlet'),
  L(3, 'Hanging Cliffs', 'storm', 'storm', 'islands', 18, 'hangingCliffs', 'captain_gake', { mango: 2, lemon: 2, starfruit: 1 },
    { time: 'day', weather: 'gale', mark: 'overhangs', tint: '#7ab0a8' }, 'islandLeap bigGap leapWall dropTwo liftStone ropeSwing gapPlatforms cliffFoes stairsDown'),
  L(4, 'Cloud Stairs', 'frost', 'frost', 'peaks', 36, 'cloudStairs', 'captain_kumo', { snowpear: 2, starfruit: 2, plum: 1 },
    { time: 'dawn', weather: 'mist', mark: 'cloudTemple', tint: '#e8b8c8' }, 'stairPillars wellDown twinTowers leapTwice ringRun terraces starPerch crumbleIce longStairs'),
  L(5, 'Deep Shaft', 'caverns', 'caverns', 'descent', 44, 'deepShaft', 'captain_tateana', { durian: 2, kiwi: 2, jackfruit: 1 },
    { time: 'night', weather: 'dust', mark: 'pitHead', tint: '#8a7a9a', dark: 0.3 }, 'wellDown dropTwo ringRun leapWall humpDrop collapseRun plunge durianField dropDown'),
  L(6, "Giant's Steps", 'grove', 'orchard', 'climb', 38, 'giantSteps', 'captain_kyojin', { watermelon: 2, fig: 2, coconut: 1 },
    { time: 'dawn', weather: 'leaves', mark: 'sleepingGiant', tint: '#7aa86a' }, 'leapTwice stairPillars cliffWait dropIn risers hillock vineWall bruteAlley figPatch'),
  L(7, 'Broken Pagoda', 'orchard', 'orchard', 'valley', 34, 'pagodaFloors', 'captain_gojunoto', { cherry: 2, pomegranate: 1, banana: 2 },
    { time: 'dusk', weather: 'petals', mark: 'brokenPagoda', tint: '#c86a8a' }, 'dropTwo shaftUp shelfRow humpDrop bigGap crumbleBridge canopy watchtower platformFruit'),
  L(8, 'Sky Chains', 'storm', 'storm', 'islands', 24, 'skyChains', 'captain_kusari', { lemon: 1, mango: 2, passionfruit: 1 },
    { time: 'night', weather: 'storm', mark: 'chainSky', tint: '#5a6a9a' }, 'liftStone islandLeap stairPillars ringRun cliffWait ropeChain movingGap mangoStorm seaStacks'),
  L(9, 'Crumbling Dam', 'storm', 'grove', 'descent', 40, 'damFace', 'captain_teibo', { lemon: 2, coconut: 1, jackfruit: 1 },
    { time: 'day', weather: 'spray', mark: 'theDam', tint: '#6a9ab8' }, 'dropIn wellDown twinTowers bigGap leapWall waterWade cascade jackCharge plankBridge'),
  L(10, 'The Iron Durian', 'molten', 'molten', 'road', 16, 'forgeGate', 'iron_durian', { chili: 2, durian: 1, pomegranate: 1 },
    { time: 'night', weather: 'embers', mark: 'ironWorks', tint: '#d86a3a' }, 'shelfRow leapWall ringRun twinTowers liftStone geyserRow chiliRush emberField horde',
    { arena: 'ironArena', reward: [{ item: 'titan_blade' }] }),
  L(11, 'Floating Boulders', 'grove', 'grove', 'peaks', 34, 'floatingBoulders', 'captain_iwa', { fig: 2, blueberry: 2, coconut: 1 },
    { time: 'gold', weather: 'sparkle', mark: 'floatRocks', tint: '#b8a868' }, 'liftStone wellDown leapTwice islandLeap humpDrop springLedge vineFruit terraces batRoost'),
  L(12, 'Upside-down Falls', 'storm', 'storm', 'climb', 44, 'risingFalls', 'captain_sakasa', { passionfruit: 1, lemon: 2, plum: 1 },
    { time: 'dawn', weather: 'spray', mark: 'upsideFalls', tint: '#6ac8c8' }, 'shaftUp stairPillars cliffWait dropTwo bigGap risers driftRot mageLine longStairs'),
  L(13, 'Hall of Pistons', 'molten', 'keep', 'road', 20, 'pistonHall', 'captain_tekkyu', { starfruit: 2, durian: 1, chili: 2 },
    { time: 'gold', weather: 'steam', mark: 'pistons', tint: '#c88a4a' }, 'twinTowers dropIn liftStone humpDrop shelfRow movingGap slideTunnel bomberRidge gauntlet'),
  L(14, "Eagle's Nest", 'frost', 'frost', 'peaks', 46, 'eagleNest', 'captain_washi', { dragonfruit: 2, snowpear: 1, starfruit: 1 },
    { time: 'day', weather: 'gale', mark: 'eaglePeak', tint: '#8ab0e0' }, 'leapTwice dropTwo ringRun bigGap stairPillars windBridge starPerch cliffFoes doubleGap', { arena: 'nestArena' }),
  L(15, 'Hollow Mountain', 'molten', 'molten', 'climb', 46, 'hollowCore', 'captain_kudo', { chili: 1, pomegranate: 2, dragonfruit: 1 },
    { time: 'night', weather: 'embers', mark: 'hollowPeak', tint: '#e84a2a', dark: 0.2 }, 'leapWall shaftUp dropIn islandLeap twinTowers collapseRun stalagSteps emberField mantleSteps'),
  L(16, 'Stone Gardens', 'orchard', 'grove', 'lanes', 18, 'stoneGarden', 'captain_sekitei', { watermelon: 2, coconut: 2, plum: 1 },
    { time: 'dusk', weather: 'none', mark: 'gardenWall', tint: '#a89ab8' }, 'cliffWait humpDrop shelfRow liftStone ringRun arch poles hillock bruteAlley'),
  L(17, 'Storm Pillars', 'storm', 'storm', 'valley', 42, 'stormPillars', 'captain_hashira', { mango: 2, jackfruit: 1, passionfruit: 1 },
    { time: 'dusk', weather: 'storm', mark: 'stormColumns', tint: '#5a5a9a' }, 'wellDown stairPillars islandLeap leapWall dropTwo zapBridge seaStacks surfFight puddleShock'),
  L(18, 'Falling City', 'caverns', 'heart', 'descent', 45, 'fallingCity', 'captain_rakujo', { blight_coconut: 2, starfruit: 1, durian: 1 },
    { time: 'gold', weather: 'dust', mark: 'fallCity', tint: '#c87a5a' }, 'bigGap ringRun dropIn leapTwice shelfRow crumbleBridge doubleGap blightKnights cascade'),
  L(19, 'Roof of the World', 'frost', 'frost', 'climb', 47, 'roofWorld', 'captain_tencho', { snowpear: 2, plum: 1, dragonfruit: 1, starfruit: 1 },
    { time: 'night', weather: 'aurora', mark: 'worldRoof', tint: '#8a9ae8' }, 'stairPillars shaftUp liftStone humpDrop dropTwo iceRun yetiField frostRidge windFoe'),
  L(20, 'The Mountain King', 'caverns', 'heart', 'descent', 42, 'kingsStair', 'mountain_king', { jackfruit: 1, blight_melon: 1, coconut: 2, watermelon: 1 },
    { time: 'dusk', weather: 'meteors', mark: 'kingPeak', tint: '#b86a4a' }, 'twinTowers wellDown cliffWait islandLeap dropIn stairsDown rotBrute knightYard ravine',
    { arena: 'kingArena', reward: [{ item: 'thunder_blade' }] }),
];

const chunks = {};
for (const a of [ACT6, ACT5, ACT4, ACT3, ACT2, ACT1]) for (const k in a.chunks) chunks[k] = a.chunks[k];
const start = chunks.start;

export default {
  n: 7, id: 'mace', path: 'mace', name: 'Path of the Falling Mountain', biome: 'orchard', music: 'mountain',
  chunks: {
    ...chunks, ...KIT, ...SIG, ...ARENAS,
    // The boots lie by the first milestone, so the first wall can be leapt.
    start(c) {
      start(c);
      if (c.def.n !== 1) return;
      const x = c.x;
      c.flat(12);
      c.b.spawn('gift', x + 5, c.g - 1, { ability: 'cloudbreaker', item: 'cloudbreaker_boots' });
      c.deco('bootShrine', x + 5, c.g - 1);
      c.b.sign(x + 8, c.g - 1, 'CLOUDBREAKER BOOTS: HOLD JUMP TO LEAP');
    },
  },
  parkour: [...[ACT1, ACT2, ACT3, ACT4, ACT5, ACT6].flatMap((a) => a.parkour), 'leapWall', 'leapTwice', 'bigGap', 'stairPillars', 'shaftUp', 'liftStone', 'islandLeap', 'humpDrop'],
  combat: [],
  levels,
};
