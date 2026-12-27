// Path of the Edge (M10): the katana's road after the ending, K-1 to K-20.
// The road scrolls by itself (sim/autoscroll.js), so nothing here asks you to
// go back or stand and wait for long. The levels borrow blocks from every act;
// each keeps one set piece, look, kit and captain of its own. This file, its
// bosses and its art are fetched only when the road is first walked.
import { T } from '../../game/sim/level.js';
import { ACT1 } from './act1.js';
import { ACT2 } from './act2.js';
import { ACT3 } from './act3.js';
import { ACT4 } from './act4.js';
import { ACT5 } from './act5.js';
import { ACT6 } from './act6.js';
import { zapRow } from './act5.js';
import { safeSpots } from './safeSpots.js';
import '../../game/sim/bossEdge.js';
import '../../game/render/edgeArt.js';

const pick = (c, ...types) => types.find((t) => c.has(t)) || null;
const crew = (c, n) => c.mix(n);
const water = (c, x, w, row, depth) => c.tiles(x, row, w, T.WATER, depth);

// ---------- set pieces ----------
const SIG = {
  // K-1: a sea of mist. Clouds drift from bank to bank.
  mistBanks(c) {
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.b.spawn('mover', x + 6, g - 1, { w: 4, dx: 3, period: 200, skin: 'cloud' });
    c.ground(x + 14, 6, g - 1);
    c.b.spawn('mover', x + 21, g - 2, { w: 4, dx: 3, period: 190, phase: 60, skin: 'cloud' });
    c.b.platform(x + 29, g - 1, 4);
    c.ground(x + 34, 7, g);
    c.deco('paperLamp', x + 3, g - 1, { light: 40 });
    c.deco('paperLamp', x + 17, g - 2, { light: 40 });
    c.deco('paperLamp', x + 38, g - 1, { light: 40 });
    c.b.coins(x + 7, g - 3, 4, 2).coins(x + 22, g - 4, 4, 2).coins(x + 29, g - 3, 3);
    c.foe(x + 18, g - 1);
    c.foe(x + 37, g);
    c.x += 41;
  },
  // K-2: the bridge falls from behind. Keep running.
  fallingSpan(c) {
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    c.b.crumble(x + 6, g, 12);
    c.ground(x + 18, 3, g);
    c.b.crumble(x + 21, g, 14);
    c.ground(x + 35, 7, g);
    c.b.spawn('chaser', x + 3, g - 1, { skin: 'ash', x1: x + 36, spd: 1.2 + c.sigN * 0.12 });
    for (const px of [x + 5, x + 19, x + 36]) c.deco('bridgePost', px, g - 1);
    for (const px of [x + 10, x + 27]) c.deco('ropeSpan', px, g + 3);
    c.b.coins(x + 8, g - 2, 5, 2).coins(x + 23, g - 2, 6, 2);
    c.foe(x + 39, g);
    c.x += 42;
  },
  // K-3: a street hung with paper lanterns: they hold you for a breath.
  lanternStreet(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.flat(40);
    for (let i = 0; i < 4; i++) {
      c.deco('stall', x + 6 + i * 9, g - 1, { v: i + 1 });
      c.b.platform(x + 4 + i * 9, g - 3, 5);
      c.b.spawn('sinker', x + 10 + i * 9, g - 5, { w: 2, skin: 'lanternBox' });
      c.b.coins(x + 10 + i * 9, g - 7, 2);
      if (i % 2) c.foe(x + 6 + i * 9, g - 3);
      else c.foe(x + 9 + i * 9, g);
    }
    c.foe(x + 37, g, pick(c, 'chili', 'pomegranate'));
  },
  // K-4: the barge has slipped its rope. Hold the deck.
  runawayBarge(c) {
    c.reach(1, 3);
    const x = c.x, g = c.g;
    c.ground(x, 58, g + 3);
    c.ground(x, 6, g);
    water(c, x + 6, 46, g + 1, 2);
    c.ground(x + 52, 6, g);
    c.b.stone(x + 50, g + 1, 2, 2);
    c.b.spawn('ride', x + 6, g - 1, { skin: 'barge', w: 8, dx: 38, spd: 1.9, stops: [{ at: 0.3, foes: crew(c, 2) }, { at: 0.7, foes: crew(c, 2 + c.sigN) }] });
    c.deco('winch', x + 3, g - 1);
    c.deco('winch', x + 55, g - 1);
    c.b.coins(x + 16, g - 3, 14, 2);
    c.x += 58;
  },
  // K-5: tall bamboo in a thunderstorm: run along the tops, watch the ground light up.
  stormBamboo(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.flat(38);
    for (let i = 0; i < 6; i++) c.deco('bambooPole', x + 4 + i * 6, g - 1);
    for (let i = 0; i < 4; i++) c.b.platform(x + 5 + i * 8, g - 3 - (i % 2), 5);
    c.b.spawn('faller', x + 5, g - 1, { skin: 'bolt', x1: x + 34, period: c.sigN ? 74 : 98, n: 1 + c.sigN });
    c.b.coins(x + 6, g - 5, 9, 3);
    c.foe(x + 14, g);
    c.foe(x + 23, g);
    c.foe(x + 30, g - 4, pick(c, 'mango', 'starfruit'));
  },
  // K-6: the stage is on fire, and the show goes on.
  burningStage(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.flat(42);
    c.b.stone(x + 5, g - 2, 30, 2);
    c.b.platform(x + 2, g - 1, 3);
    for (const dx of [9, 20, 31]) c.deco('curtain', x + dx, g - 3, { v: dx });
    for (let i = 0; i < 3; i++) c.b.spawn('vent', x + 13 + i * 8, g - 2, { h: 5, off: i * 66, skin: 'firework' });
    c.b.spawn('faller', x + 6, g - 3, { skin: 'spark', x1: x + 34, period: c.sigN ? 60 : 84 });
    c.b.platform(x + 10, g - 5, 4).platform(x + 26, g - 5, 4);
    c.b.coins(x + 10, g - 7, 4).coins(x + 26, g - 7, 4);
    c.foe(x + 17, g - 2, pick(c, 'chili'));
    c.foe(x + 29, g - 2, pick(c, 'pomegranate'));
    c.foe(x + 39, g);
  },
  // K-7: the mine is coming down behind you.
  mineFall(c) {
    c.reach(3, 2);
    const x = c.x, g = c.g;
    c.ground(x, 10, g);
    for (let i = 0; i < 6; i++) c.b.fill(x + 10 + i, g, 1, 1, T.COLLAPSE);
    c.ground(x + 16, 9, g + 1);
    for (let i = 0; i < 5; i++) c.b.fill(x + 25 + i, g + 1, 1, 1, T.COLLAPSE);
    c.ground(x + 30, 14, g);
    c.b.spawn('chaser', x + 1, g - 1, { skin: 'boulder', x1: x + 40, spd: 1.3 + c.sigN * 0.1, r: 18 });
    c.b.spawn('faller', x + 6, g - 1, { skin: 'spike', x1: x + 36, period: 95 });
    for (const dx of [4, 20, 35]) c.deco('mineProp', x + dx, dx === 20 ? g : g - 1);
    c.b.coins(x + 5, g - 2, 16, 2);
    c.x += 44;
  },
  // K-8: crow trees. The flock sits just above your head.
  crowRoost(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.flat(38);
    for (let i = 0; i < 4; i++) {
      c.deco('crowTree', x + 6 + i * 9, g - 1, { v: i });
      c.b.platform(x + 4 + i * 9, g - 3 - (i % 2) * 2, 4);
      c.foe(x + 6 + i * 9, g - 5 - (i % 2), pick(c, 'blueberry'));
    }
    if (c.sigN) c.foe(x + 20, g - 6, pick(c, 'dragonfruit', 'blueberry'));
    c.b.coins(x + 5, g - 7, 4, 9);
    c.foe(x + 19, g);
    c.foe(x + 33, g);
  },
  // K-9: inside the clock: ride the wheel, duck the pendulum.
  clockHeart(c) {
    c.reach(8);
    const x = c.x, g = c.g;
    c.ground(x, 16, g);
    c.b.spawn('scythe', x + 9, g - 7, { len: 5.5, amp: 1, period: 165, phase: 20 });
    c.deco('clockFace', x + 4, g - 1);
    c.b.spawn('sail', x + 23, g - 1, { n: 5, r: 5, w: 3, period: 440 });
    c.deco('bigGear', x + 23, g + 3);
    c.ground(x + 31, 14, g - 2);
    c.b.spawn('scythe', x + 38, g - 9, { len: 5.5, amp: 1, period: 165, phase: 90 });
    c.b.coins(x + 5, g - 2, 5, 2).coins(x + 22, g - 7, 3).coins(x + 34, g - 4, 4, 2);
    c.foe(x + 13, g);
    c.foe(x + 42, g - 2);
    c.x += 45;
    c.g = g - 2;
  },
  // K-10: the castle's paired gates. Two of everything.
  pairedGates(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.flat(40);
    c.b.stone(x + 4, g - 7, 32, 1);
    c.b.spawn('room', x + 4, g - 1, { x1: x + 35, top: g - 6, bottom: g - 1, waves: c.sigN ? [crew(c, 3)] : [crew(c, 2)] });
    c.b.platform(x + 10, g - 3, 5).platform(x + 25, g - 3, 5);
    for (const dx of [8, 16, 24, 32]) c.deco('banner', x + dx, g - 1, { v: dx % 16 ? 1 : 0 });
    c.foe(x + 14, g);
    c.foe(x + 26, g);
  },
  // K-11: the market is under water, and the stalls are going too.
  sinkingStalls(c) {
    c.reach(3, 3);
    const x = c.x, g = c.g;
    c.ground(x, 42, g + 3);
    c.ground(x, 5, g);
    water(c, x + 5, 32, g + 1, 2);
    c.b.stone(x + 19, g, 4, 3);
    c.b.stone(x + 35, g + 1, 2, 2);
    c.ground(x + 37, 5, g);
    for (let i = 0; i < 3; i++) {
      c.b.spawn('sinker', x + 6 + i * 4, g - 1, { w: 3, skin: 'awning' });
      c.b.spawn('sinker', x + 24 + i * 4, g - 1, { w: 3, skin: 'awning' });
    }
    c.deco('stall', x + 21, g - 1, { v: 3 });
    c.deco('stall', x + 12, g + 2, { v: 1 });
    c.b.coins(x + 7, g - 2, 6, 2).coins(x + 25, g - 2, 5, 2);
    c.foe(x + 20, g);
    c.foe(x + 39, g);
    c.x += 42;
  },
  // K-12: big kites on the wind. Hop from one to the next.
  kiteRow(c) {
    c.reach(5);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    for (let i = 0; i < 4; i++) c.b.spawn('mover', x + 7 + i * 6, g - 2 - (i % 2), { w: 4, dy: i % 2 ? 2 : -2, period: 210, phase: i * 45, skin: 'kite', v: i });
    c.ground(x + 31, 9, g - 1);
    c.deco('flag', x + 2, g - 1, { v: 1 });
    c.deco('flag', x + 36, g - 2, { v: 2 });
    c.b.coins(x + 8, g - 6, 8, 3);
    c.foe(x + 34, g - 1);
    c.foe(x + 37, g - 1);
    c.x += 40;
    c.g = g - 1;
  },
  // K-13: the mill floor runs one way and the blades swing the other.
  bladeFloor(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.flat(42);
    for (const [dx, w] of [[5, 13], [23, 13]]) c.tiles(x + dx, g, w, T.CONVR, 1);
    for (let i = 0; i < 3 + c.sigN; i++) c.b.spawn('scythe', x + 8 + i * 9, g - 7, { len: 5.6, amp: 1, period: 150, phase: i * 52 });
    c.deco('bigGear', x + 20, g - 1);
    c.deco('gear', x + 39, g - 1);
    c.b.coins(x + 6, g - 2, 14, 2);
    c.foe(x + 20, g);
    c.foe(x + 38, g);
  },
  // K-14: a lake like glass. Strike the bell and the reflection holds you.
  glassLake(c) {
    c.reach(4, 3);
    const x = c.x, g = c.g;
    c.ground(x, 42, g + 3);
    c.ground(x, 7, g);
    water(c, x + 7, 28, g + 1, 2);
    c.tiles(x + 7, g, 28, T.ICE, 1);
    c.ground(x + 35, 7, g);
    c.b.spawn('bell', x + 5, g - 3);
    for (let i = 0; i < 3; i++) { c.tiles(x + 10 + i * 8, g - 3 - (i % 2), 5, T.ECHO, 1); c.b.coins(x + 11 + i * 8, g - 5 - (i % 2), 3); }
    c.deco('mirrorStone', x + 14, g - 1);
    c.deco('mirrorStone', x + 28, g - 1);
    c.foe(x + 17, g, pick(c, 'plum'));
    c.foe(x + 25, g);
    c.foe(x + 38, g);
    c.x += 42;
  },
  // K-15: gate after gate after gate, up the hill.
  toriiStairs(c) {
    c.reach(8);
    const x = c.x, g = c.g;
    for (let i = 0; i < 4; i++) {
      c.ground(x + i * 9, 9, g - i * 2);
      c.deco('torii', x + 3 + i * 9, g - 1 - i * 2);
      c.deco('torii', x + 7 + i * 9, g - 1 - i * 2);
      if (i !== 1) c.foe(x + 5 + i * 9, g - i * 2);
      c.b.coins(x + 3 + i * 9, g - 3 - i * 2, 3);
    }
    c.tiles(x + 11, g - 9, 1, T.PALISADE, 7);
    if (c.sigN) c.tiles(x + 29, g - 13, 1, T.PALISADE, 7);
    c.x += 36;
    c.g = g - 6;
  },
  // K-16: a road painted as you walk it. The strokes dry, fade and come back.
  inkStrokes(c) {
    c.reach(4);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    zapRow(c, x + 6, 8, g - 1);
    c.ground(x + 15, 6, g - 1);
    zapRow(c, x + 22, 8, g - 2);
    c.ground(x + 31, 8, g);
    c.b.platform(x + 6, g + 2, 8).platform(x + 22, g + 1, 8);
    c.deco('inkPine', x + 18, g - 2);
    c.deco('inkPine', x + 36, g - 1, { v: 1 });
    c.b.coins(x + 7, g - 3, 4, 2).coins(x + 23, g - 4, 4, 2);
    c.foe(x + 17, g - 1);
    c.foe(x + 34, g);
    c.foe(x + 26, g + 1);
    c.x += 39;
  },
  // K-17: over the roofs with the whole moon watching.
  moonRoofs(c) {
    c.reach(5, 3);
    const x = c.x, g = c.g;
    c.ground(x, 44, g + 3);
    c.ground(x, 4, g);
    for (const [dx, dy, w] of [[6, -1, 8], [17, -2, 8], [28, -1, 8]]) {
      c.b.stone(x + dx + 1, g + dy + 1, w - 2, 3 - dy);
      c.b.platform(x + dx, g + dy, w);
      c.deco('roofRidge', x + dx + 4, g + dy - 1);
      c.foe(x + dx + 5, g + dy);
      c.b.coins(x + dx + 2, g + dy - 3, 3);
    }
    c.ground(x + 39, 5, g);
    c.b.spawn('faller', x + 8, g - 2, { skin: 'star', x1: x + 36, period: c.sigN ? 80 : 110 });
    c.x += 44;
  },
  // K-18: pieces of the sky, still falling.
  skyShards(c) {
    c.reach(5);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    [[6, -1, 4], [12, -2, 4], [18, -3, 5], [25, -2, 4], [31, -1, 4]].forEach(([dx, dy, w], i) => (i % 2
      ? c.b.spawn('mover', x + dx, g + dy, { w, dy: 2, period: 220, phase: i * 50, skin: 'skyShard' })
      : c.b.platform(x + dx, g + dy, w)));
    c.b.spawn('faller', x + 4, g - 1, { skin: 'star', x1: x + 34, period: c.sigN ? 62 : 86, n: 2 });
    c.ground(x + 36, 7, g);
    c.deco('skyCrack', x + 20, g - 4);
    c.b.coins(x + 7, g - 3, 3).coins(x + 19, g - 5, 3).coins(x + 32, g - 3, 3);
    c.foe(x + 20, g - 3, pick(c, 'starfruit'));
    c.foe(x + 39, g);
    c.x += 43;
  },
  // K-19: every road you walked, one after the other.
  echoOfRoads(c) {
    c.reach(6, 3);
    const x = c.x, g = c.g;
    // the orchard's gate, the caverns' crumbling floor, the sea's stones, the grove's fog lamp
    c.ground(x, 14, g);
    c.deco('gate', x + 7, g - 1);
    c.b.platform(x + 3, g - 3, 8);
    c.foe(x + 7, g - 3);
    c.foe(x + 11, g);
    c.b.crumble(x + 14, g, 7);
    c.ground(x + 21, 4, g);
    c.deco('crystal', x + 23, g - 1, { v: 1 });
    c.ground(x + 25, 13, g + 3);
    water(c, x + 25, 13, g + 1, 2);
    c.b.stone(x + 27, g, 3, 3).stone(x + 32, g - 1, 3, 4).stone(x + 36, g + 1, 2, 2);
    c.ground(x + 38, 10, g);
    c.deco('spiritLantern', x + 40, g - 1, { light: 50 });
    c.deco('statue', x + 45, g - 1);
    if (c.sigN) c.b.spawn('roller', x + 45, g - 1, { skin: 'boulder', period: 150, reach: 20 });
    c.b.coins(x + 15, g - 2, 3, 2).coins(x + 28, g - 2, 1).coins(x + 33, g - 3, 1);
    c.foe(x + 42, g);
    c.x += 48;
  },
  // K-20: a hall of mirrors, the same on both sides.
  mirrorHall(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.flat(42);
    c.b.stone(x + 3, g - 7, 36, 1);
    c.b.platform(x + 7, g - 3, 5).platform(x + 30, g - 3, 5).platform(x + 18, g - 4, 6);
    for (const dx of [6, 14, 21, 28, 36]) c.deco('mirror', x + dx, g - 1);
    c.b.spawn('room', x + 3, g - 1, { x1: x + 38, top: g - 6, bottom: g - 1, waves: [crew(c, 2 + c.sigN)] });
    c.foe(x + 9, g);
    c.foe(x + 21, g - 4);
    c.foe(x + 32, g);
  },
};
export const PATH_SIGNATURES = SIG;

const ARENAS = {
  arena(c, def) {
    const x = c.x, g = c.g;
    c.flat(34);
    c.b.platform(x + 7, g - 3, 4);
    c.b.platform(x + 23, g - 3, 4);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 34, bossX: x + 22, boss: def.captain };
  },
  bigArena(c, def) {
    const x = c.x, g = c.g;
    c.flat(40);
    c.b.platform(x + 7, g - 3, 4).platform(x + 17, g - 5, 6).platform(x + 29, g - 3, 4);
    c.b.meta.arena = { gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + 40, bossX: x + 24, boss: def.captain };
  },
};

// ---------- the twenty levels ----------
const L = (n, name, biome, music, shape, sig, captain, pool, look, kit, more = {}) => ({
  id: 'K-' + n, n, name, seed: 8000 + n * 137, biome, music: n % 3 === 1 || n === 20 ? 'edge' : music, shape, sig, captain, pool, look, kit: kit.split(' '), scroll: 0.4 + (0.2 * (n - 1)) / 19, secretKinds: ['secretWall', 'secretHigh'], ...more,
});
const levels = [
  L(1, 'Moving Mist', 'orchard', 'orchard', 'road', 'mistBanks', 'captain_kasumi', { fig: 2, coconut: 1, blueberry: 1 },
    { time: 'dawn', weather: 'mist', mark: 'mistIsles', tint: '#a8b8c8' }, 'gap gapPlatforms poles stepStones cascade risers pack figPatch arch', { introduce: ['edge'] }),
  L(2, 'Falling Bridge', 'frost', 'frost', 'islands', 'fallingSpan', 'captain_hashi', { coconut: 2, plum: 1, starfruit: 1 },
    { time: 'day', weather: 'gale', mark: 'splitBridge', tint: '#9ab8d8' }, 'crumbleBridge crumbleIce doubleGap plankBridge stairsUp stairsDown gapFoe windFoe watchtower'),
  L(3, 'Paper Lantern Street', 'orchard', 'orchard', 'lanes', 'lanternStreet', 'captain_chochin', { chili: 2, pomegranate: 1, banana: 1 },
    { time: 'night', weather: 'lanterns', mark: 'lanternTown', tint: '#e86a3a' }, 'poles springLedge slideTunnel pitHigh bananaTower platformFruit chiliRush hillock dropDown'),
  L(4, 'Runaway Barge', 'storm', 'storm', 'road', 'runawayBarge', 'captain_sendo', { lemon: 2, mango: 2, kiwi: 1 },
    { time: 'gold', weather: 'spray', mark: 'riverTown', tint: '#5ab0c8' }, 'seaStacks ropeSwing waterWade movingGap surfFight lemonLedge stairsUp cascade gauntlet'),
  L(5, 'Bamboo Storm', 'orchard', 'storm', 'peaks', 'stormBamboo', 'captain_kaze', { mango: 2, starfruit: 1, banana: 1 },
    { time: 'dusk', weather: 'storm', mark: 'bentBamboo', tint: '#4a8a5a' }, 'mantleSteps longStairs terraces vineWall ravine mangoStorm canopy bumps plunge'),
  L(6, 'Burning Theatre', 'molten', 'molten', 'tunnel', 'burningStage', 'captain_butai', { chili: 2, pomegranate: 2, dragonfruit: 1 },
    { time: 'night', weather: 'embers', mark: 'stageFire', tint: '#e85a2a' }, 'collapseRun geyserRow slideTunnel stairsDown risers bomberRidge emberField bruteAlley gapPlatforms'),
  L(7, 'Collapsing Mine', 'caverns', 'caverns', 'descent', 'mineFall', 'captain_kobo', { durian: 2, jackfruit: 1, kiwi: 2 },
    { time: 'night', weather: 'dust', mark: 'brokenMine', tint: '#a87a4a', dark: 0.3 }, 'collapseRun crumbleBridge longStairs plunge cascade dropDown kiwiRun durianField jackCharge'),
  L(8, 'Crow Forest', 'grove', 'grove', 'valley', 'crowRoost', 'captain_karasu', { blueberry: 3, fig: 2, dragonfruit: 1 },
    { time: 'dusk', weather: 'deadPetals', mark: 'crowMoon', tint: '#7a5a8a', dark: 0.25 }, 'poles vineFruit stairsDown terraces ravine batRoost grovePack ambush plunge'),
  L(9, 'Clockwork Castle', 'caverns', 'keep', 'climb', 'clockHeart', 'captain_karakuri', { kiwi: 2, coconut: 2, starfruit: 1 },
    { time: 'gold', weather: 'steam', mark: 'clockTower', tint: '#d8a04a' }, 'movingGap springLedge mantleSteps risers stalagSteps springFruit crystalHall knightYard stairsUp'),
  L(10, 'The Twin Shoguns', 'orchard', 'keep', 'road', 'pairedGates', 'twin_shoguns', { watermelon: 2, coconut: 2, chili: 1 },
    { time: 'dusk', weather: 'goldLeaves', mark: 'twinKeeps', tint: '#c84a3a' }, 'doubleGap gapPlatforms stairsUp stairsDown movingGap gauntlet horde bruteAlley watchtower',
    { arena: 'bigArena', reward: [{ item: 'zanshin_blade' }] }),
  L(11, 'Drowned Market', 'storm', 'storm', 'islands', 'sinkingStalls', 'captain_ichiba', { lemon: 2, passionfruit: 1, banana: 2 },
    { time: 'day', weather: 'rain', mark: 'sunkRoofs', tint: '#4a9aa8' }, 'waterWade ropeChain seaStacks plankBridge cascade risers puddleShock mageLine lemonLedge'),
  L(12, 'Kite Festival', 'orchard', 'orchard', 'peaks', 'kiteRow', 'captain_tako', { starfruit: 2, dragonfruit: 1, mango: 1, cherry: 1 },
    { time: 'day', weather: 'petals', mark: 'kites', tint: '#e87a9a' }, 'windBridge springLedge longStairs vineWall terraces starPerch cherryRun drakeSky cascade'),
  L(13, 'Mill of Blades', 'molten', 'molten', 'tunnel', 'bladeFloor', 'captain_haguruma', { starfruit: 2, durian: 2, chili: 1 },
    { time: 'gold', weather: 'dust', mark: 'bladeWheel', tint: '#c89a5a' }, 'geyserRow stalagSteps gap pitHigh stairsUp dropDown durianField cliffFoes gauntlet'),
  L(14, 'Mirror Lake', 'frost', 'frost', 'road', 'glassLake', 'captain_kagami', { plum: 3, snowpear: 1, starfruit: 1 },
    { time: 'dawn', weather: 'sparkle', mark: 'lakeMoon', tint: '#8ac8e8' }, 'iceRun crumbleIce driftRot stepStones risers cascade plumSlide frostRidge yetiField'),
  L(15, 'Thousand Gates', 'grove', 'grove', 'climb', 'toriiStairs', 'captain_torii', { coconut: 2, snowpear: 1, fig: 1, watermelon: 1 },
    { time: 'dawn', weather: 'leaves', mark: 'gateHill', tint: '#d8503a' }, 'stairsUp mantleSteps vineWall terraces doubleGap vineFruit arch pack blightKnights'),
  L(16, 'Ink-Painting Road', 'frost', 'grove', 'lanes', 'inkStrokes', 'captain_sumi', { blight_grape: 2, plum: 1, blight_coconut: 1 },
    { time: 'day', weather: 'fog', mark: 'inkPeaks', tint: '#4a4a56' }, 'zapBridge poles ravine stepStones plankBridge grapeRot bumps frostRidge dropDown'),
  L(17, 'Moonlit Rooftops', 'orchard', 'keep', 'islands', 'moonRoofs', 'captain_yane', { starfruit: 2, blueberry: 1, cherry: 2 },
    { time: 'night', weather: 'none', mark: 'bigMoon', tint: '#4a5aa8' }, 'gapPlatforms springLedge doubleGap stairsDown crumbleBridge canopy gapFoe platformFruit springFruit'),
  L(18, 'Shattered Sky', 'frost', 'heart', 'peaks', 'skyShards', 'captain_kakera', { starfruit: 3, mango: 1, plum: 1 },
    { time: 'night', weather: 'meteors', mark: 'skyRift', tint: '#7a5ad8' }, 'movingGap crumbleIce longStairs terraces plunge risers starPerch windFoe mangoStorm'),
  L(19, 'Road of Echoes', 'caverns', 'caverns', 'valley', 'echoOfRoads', 'captain_yamabiko', { jackfruit: 1, fig: 2, chili: 1, coconut: 1, lemon: 1 },
    { time: 'dusk', weather: 'sparkle', mark: 'allRoads', tint: '#9a7ac8' }, 'gap ropeSwing collapseRun mantleSteps cascade longStairs horde jackCharge ambush'),
  L(20, 'The Mirror Ronin', 'storm', 'heart', 'road', 'mirrorHall', 'mirror_ronin', { blight_melon: 1, starfruit: 2, passionfruit: 1, blight_coconut: 1 },
    { time: 'night', weather: 'aurora', mark: 'mirrorGate', tint: '#5a6ad8' }, 'zapBridge driftRot doubleGap stepStones stairsUp stairsDown mageLine rotBrute watchtower',
    { arena: 'bigArena', reward: [{ item: 'twinmoon_blade' }] }),
];

const chunks = {};
for (const a of [ACT6, ACT5, ACT4, ACT3, ACT2, ACT1]) for (const k in a.chunks) chunks[k] = a.chunks[k];

export default {
  n: 7, id: 'katana', path: 'katana', name: 'Path of the Edge', biome: 'orchard', music: 'edge',
  chunks: { ...chunks, ...SIG, ...ARENAS },
  parkour: [ACT1, ACT2, ACT3, ACT4, ACT5, ACT6].flatMap((a) => a.parkour),
  combat: [],
  levels,
  finish(out, def, spans, end) {
    out.meta.scroll = def.scroll;
    out.meta.safe = safeSpots(out, spans, end);
  },
};
