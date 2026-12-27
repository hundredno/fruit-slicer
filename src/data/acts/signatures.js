// The signature set pieces (M9): one for each of the 80 levels and found in no
// other. A long level shows its piece twice; the second time (c.sigN = 1) it
// asks a little more. Same rules as every block: start at c.x on ground row
// c.g, leave c.x/c.g at the exit, required jumps max ~2.8 tiles up, 3 across.
import { T } from '../../game/sim/level.js';
import { fillPit } from './act2.js';
import { updraft, iceTop } from './act4.js';
import { rockWall, zapRow } from './act5.js';

const pick = (c, ...types) => types.find((t) => c.has(t)) || null; // the first of these that lives here
const row = (c, x, r, w, t) => c.tiles(x, r, w, t);
// foes on a ride: named fruit if they live here, any of the pool otherwise
const crew = (c, n) => c.mix(n);

export const SIGNATURES = {
  // ================= Act 1: Orchard Road =================
  // 1-1: the great bamboo gate. Walk under it, or up and over the beam.
  bambooGate(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.flat(26);
    c.deco('gate', x + 13, g - 1, { w: 14, h: 7 });
    c.b.platform(x + 3, g - 3, 3).platform(x + 7, g - 5, 12).platform(x + 20, g - 3, 3);
    c.b.coins(x + 8, g - 6, 5, 2);
    c.foe(x + 12, g);
    c.foe(x + 17, g);
    c.foe(x + 14, g - 5);
  },
  // 1-2: a tunnel of cherry trees; the low branches want a slide.
  cherryTunnel(c) {
    c.reach(5);
    const x = c.x, g = c.g;
    c.flat(30);
    for (let i = 0; i < 5; i++) c.deco('cherry', x + 3 + i * 6, g - 1, { v: i });
    c.b.stone(x + 9, g - 5, 5, 4);
    c.b.stone(x + 21, g - 5, 4, 4);
    c.b.coins(x + 9, g - 1, 5).coins(x + 21, g - 1, 4);
    c.foe(x + 17, g, pick(c, 'cherry'));
    c.foe(x + 28, g, pick(c, 'cherry'));
  },
  // 1-3: terraces of vines, three storeys up.
  vineTerraces(c) {
    c.reach(9);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    for (let i = 0; i < 3; i++) {
      c.b.vine(x + 5 + i * 8, g - 3 - i * 3, 3);
      c.ground(x + 6 + i * 8, 8, g - 3 - i * 3);
      c.foe(x + 11 + i * 8, g - 3 - i * 3, i === 1 ? pick(c, 'grape') : null);
      c.b.coins(x + 7 + i * 8, g - 5 - i * 3, 3);
      c.deco('trellis', x + 10 + i * 8, g - 4 - i * 3);
    }
    c.x += 30;
    c.g = g - 9;
  },
  // 1-4: the market. Fight through the stalls or run along their roofs.
  marketRoofs(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.flat(34);
    for (let i = 0; i < 4; i++) {
      c.deco('stall', x + 6 + i * 8, g - 1, { v: i });
      c.b.platform(x + 4 + i * 8, g - 3 - (i % 2), 6);
      if (i % 2) c.foe(x + 6 + i * 8, g - 3 - (i % 2), pick(c, 'banana'));
      else c.foe(x + 8 + i * 8, g);
      c.b.coins(x + 5 + i * 8, g - 5 - (i % 2), 3);
    }
  },
  // 1-5: the giant bridge, broken in the middle.
  brokenBridge(c) {
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.b.crumble(x + 5, g, 6);
    c.ground(x + 11, 3, g);
    c.b.platform(x + 16, g - 1, 3).platform(x + 21, g - 1, 3);
    c.ground(x + 26, 3, g);
    c.b.crumble(x + 29, g, 6);
    c.ground(x + 35, 6, g);
    for (const px of [x + 4, x + 12, x + 27, x + 36]) c.deco('bridgePost', px, g - 1);
    c.b.coins(x + 6, g - 2, 5).coins(x + 16, g - 3, 3).coins(x + 21, g - 3, 3).coins(x + 30, g - 2, 5);
    c.foe(x + 38, g, pick(c, 'coconut'));
    c.x += 41;
  },
  // 1-6: a hill, and melons rolling down it. Jump them or cut them.
  melonHill(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    for (let i = 0; i < 4; i++) c.ground(x + i * 7, 7, g - i * 2);
    c.ground(x + 28, 8, g - 6);
    c.b.spawn('roller', x + 33, g - 7, { skin: 'melon', period: c.sigN ? 105 : 140, reach: 30 });
    c.deco('cart', x + 34, g - 7);
    c.b.coins(x + 9, g - 5, 3).coins(x + 16, g - 7, 3).coins(x + 23, g - 9, 3);
    c.foe(x + 18, g - 4);
    c.x += 36;
    c.g = g - 6;
  },
  // 1-7: the golden tree. Its roots are the stairs, its crown holds the gold.
  goldenTree(c) {
    c.reach(9);
    const x = c.x, g = c.g;
    c.ground(x, 34, g);
    c.deco('goldTree', x + 17, g - 1);
    c.b.stone(x + 6, g - 2, 22, 2).stone(x + 10, g - 4, 14, 2);
    c.b.platform(x + 12, g - 7, 3).platform(x + 19, g - 7, 3).platform(x + 15, g - 9, 4);
    c.b.coins(x + 12, g - 8, 3).coins(x + 19, g - 8, 3).coins(x + 15, g - 10, 4).coins(x + 15, g - 11, 4);
    c.foe(x + 14, g - 4);
    c.foe(x + 20, g - 4);
    c.foe(x + 30, g);
    c.x += 34;
  },
  // 1-8: two waterfalls. Logs bob in the pools below them.
  twinFalls(c) {
    c.reach(2, 3);
    const x = c.x, g = c.g;
    c.ground(x, 35, g + 3);
    for (const [px, w] of [[x, 4], [x + 15, 5], [x + 31, 4]]) c.ground(px, w, g);
    for (const px of [x + 4, x + 20]) {
      c.tiles(px, g, 11, T.WATER, 3);
      c.deco('waterfall', px + 5, g + 2, { w: 7 });
      c.b.stone(px + 9, g + 1, 2, 2);
      c.b.spawn('mover', px + 1, g - 1, { w: 3, dy: 1, period: 170 });
      c.b.spawn('mover', px + 6, g - 2, { w: 3, dy: 2, period: 210, phase: 60 });
      c.b.coins(px + 2, g - 3, 2).coins(px + 7, g - 4, 2);
    }
    c.foe(x + 18, g);
    c.x += 35;
  },
  // 1-9: the dark between two lanterns.
  lanternDark(c) {
    c.reach(4);
    const x = c.x, g = c.g;
    c.ground(x, 9, g);
    c.b.crumble(x + 9, g, 4);
    c.ground(x + 13, 9, g);
    c.b.crumble(x + 22, g, 4);
    c.ground(x + 26, 8, g);
    for (const px of [x + 3, x + 17, x + 30]) c.deco('lantern', px, g - 1, { light: 74 });
    c.b.platform(x + 14, g - 3, 5);
    c.foe(x + 7, g);
    c.foe(x + 16, g - 3, pick(c, 'grape'));
    c.foe(x + 20, g);
    c.foe(x + 32, g);
    c.x += 34;
  },
  // 1-10: Firefly Marsh. Lily pads sink under you.
  lilyHop(c) {
    c.reach(2, 3);
    const x = c.x, g = c.g;
    c.ground(x, 33, g + 3);
    c.ground(x, 4, g);
    c.tiles(x + 4, g, 25, T.WATER, 3);
    c.b.stone(x + 27, g + 1, 2, 2);
    c.ground(x + 29, 4, g);
    for (let i = 0; i < 6; i++) c.b.spawn('sinker', x + 5 + i * 4, g - 1, { w: 2, skin: 'lily' });
    c.b.coins(x + 5, g - 2, 6, 4);
    for (const px of [x + 2, x + 31]) c.deco('reeds', px, g - 1);
    c.foe(x + 31, g);
    c.x += 33;
  },
  // 1-11: the windmill. Ride a sail over the top.
  windmillSails(c) {
    c.reach(8);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    c.ground(x + 21, 7, g - 2);
    c.deco('windmill', x + 13, g + 2);
    c.b.spawn('sail', x + 13, g - 1, { n: 5, r: 5, w: 3, period: 560 });
    c.b.coins(x + 12, g - 7, 3);
    c.foe(x + 25, g - 2);
    c.x += 28;
    c.g = g - 2;
  },
  // 1-12: bamboo treetops: a road of swaying poles above, the forest floor below.
  canopyRoad(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.flat(36);
    for (let i = 0; i < 6; i++) c.deco('bambooPole', x + 5 + i * 5, g - 1, { h: 6 });
    c.b.platform(x + 2, g - 3, 2);
    for (let i = 0; i < 5; i++) c.b.platform(x + 5 + i * 6, g - 5 - (i % 2), 4);
    c.b.coins(x + 6, g - 7, 13, 2);
    c.foe(x + 13, g - 6);
    c.foe(x + 25, g - 6);
    c.foe(x + 12, g);
    c.foe(x + 21, g);
    c.foe(x + 31, g);
  },
  // 1-13: the harvest cart. It rolls across the gorge and gets boarded.
  harvestCart(c) {
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    c.b.spawn('ride', x + 6, g - 1, { skin: 'cart', w: 7, dx: 25, spd: 1.3, stops: [{ at: 0.3, foes: crew(c, 2) }, { at: 0.7, foes: crew(c, c.sigN ? 3 : 2) }] });
    c.ground(x + 38, 6, g);
    c.deco('cart', x + 2, g - 1);
    c.b.coins(x + 14, g - 3, 8, 2);
    c.x += 44;
  },
  // 1-14: the siege road. Three palisades, and what waits behind each.
  palisades(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.flat(36);
    for (let i = 0; i < 3; i++) {
      const px = x + 7 + i * 10;
      c.tiles(px, g - 7, 1, T.PALISADE, 7);
      c.deco('banner', px + 2, g - 1, { v: i });
      c.foe(px + 5, g, i === 2 ? pick(c, 'watermelon', 'coconut') : null);
      if (i) c.foe(px + 7, g);
    }
    c.b.sign(x + 3, g - 1, 'BARRICADES: THREE SLASHES BRING THEM DOWN');
  },
  // 1-15: the keep's three gates. Each shuts until its yard is clear.
  threeGates(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.flat(42);
    for (let i = 0; i < 2; i++) {
      const a = x + 3 + i * 18, b = a + 17;
      c.b.stone(a, g - 7, 18, 1);
      c.b.spawn('room', a, g - 1, { x1: b, top: g - 6, bottom: g - 1, waves: [crew(c, 2 + c.sigN)] });
      c.deco('banner', a + 5, g - 1, { v: 2 });
      c.deco('banner', a + 12, g - 1, { v: 2 });
      c.foe(a + 9, g);
      c.foe(a + 13, g);
    }
    c.foe(x + 40, g);
  },

  // ================= Act 2: Echo Caverns =================
  // 2-1: the plunge into the cave mouth.
  cavePlunge(c) {
    c.reach(0, 9);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    c.ground(x + 6, 16, g + 9);
    c.b.platform(x + 8, g + 3, 4).platform(x + 12, g + 6, 4);
    c.b.coins(x + 7, g, 1).coins(x + 7, g + 2, 1).coins(x + 7, g + 5, 1).coins(x + 7, g + 7, 1).coins(x + 13, g + 5, 3);
    for (const dx of [10, 17]) c.deco('crystal', x + dx, g + 8, { v: dx });
    c.foe(x + 14, g + 9);
    c.foe(x + 19, g + 9);
    c.x += 22;
    c.g = g + 9;
  },
  // 2-2: a ceiling of bats.
  batCeiling(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.flat(32);
    c.b.stone(x + 3, g - 7, 26, 1);
    for (let i = 0; i < 6; i++) c.b.stone(x + 5 + i * 4, g - 6, 1, 1 + (i % 2));
    for (let i = 0; i < 5 + c.sigN; i++) c.foe(x + 7 + i * 4, g - 4, pick(c, 'blueberry'));
    c.b.coins(x + 5, g - 2, 12, 2);
  },
  // 2-3: pools whose boards rise and fall with the springs.
  risingPools(c) {
    c.reach(4, 2);
    const x = c.x, g = c.g;
    c.ground(x, 34, g + 2);
    c.ground(x, 5, g);
    c.ground(x + 14, 6, g - 2);
    c.ground(x + 29, 5, g - 2);
    c.tiles(x + 5, g, 9, T.WATER, 2);
    c.tiles(x + 20, g - 1, 9, T.WATER, 3);
    c.b.stone(x + 12, g, 2, 2).stone(x + 27, g, 2, 2);
    c.b.spawn('mover', x + 6, g, { w: 3, dy: -3, period: 260 });
    c.b.spawn('mover', x + 10, g - 1, { w: 3, dy: -2, period: 260, phase: 60 });
    c.b.spawn('mover', x + 22, g - 1, { w: 4, dy: -2, period: 240, phase: 120 });
    c.foe(x + 17, g - 2, pick(c, 'lemon'));
    c.foe(x + 31, g - 2);
    c.b.coins(x + 7, g - 3, 5).coins(x + 22, g - 5, 4);
    c.x += 34;
    c.g = g - 2;
  },
  // 2-4: crystal bridges arching over the dark.
  crystalBridges(c) {
    c.reach(3);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    for (const o of [4, 19]) {
      [[0, 0], [3, -1], [6, -2], [9, -1], [12, 0]].forEach(([dx, dy]) => c.b.platform(x + o + dx, g + dy, dx === 12 ? 2 : 3));
      c.deco('crystal', x + o + 1, g + 3, { v: 1, h: 3 });
      c.deco('crystal', x + o + 11, g + 3, { v: 2, h: 3 });
      c.b.coins(x + o + 5, g - 4, 5);
      c.foe(x + o + 8, g - 2, pick(c, 'pineapple'));
    }
    c.ground(x + 17, 3, g);
    c.ground(x + 33, 4, g);
    c.x += 37;
  },
  // 2-5: the mine lifts.
  mineLifts(c) {
    c.reach(5, 5);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.b.spawn('ride', x + 5, g - 1, { skin: 'lift', w: 4, dy: -5, spd: 0.9 });
    c.ground(x + 9, 10, g - 5);
    c.b.spawn('ride', x + 19, g - 6, { skin: 'lift', w: 4, dy: 5, spd: 1.1 });
    c.ground(x + 23, 7, g);
    c.deco('winch', x + 7, g - 8);
    c.deco('winch', x + 21, g - 8);
    c.foe(x + 13, g - 5);
    c.foe(x + 16, g - 5, pick(c, 'durian'));
    c.foe(x + 27, g);
    c.x += 30;
  },
  // 2-6: the duelling ridge: a narrow spine of rock hung with banners.
  duelRidge(c) {
    c.reach(4);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    [[6, -1, 4], [12, -3, 4], [18, -2, 8], [28, -1, 3]].forEach(([dx, dy, w]) => c.ground(x + dx, w, g + dy));
    c.ground(x + 33, 4, g);
    for (const dx of [7, 13, 19, 25]) c.deco('banner', x + dx, g + (dx < 12 ? -2 : dx < 18 ? -4 : -3), { v: dx });
    c.foe(x + 22, g - 2);
    c.foe(x + 24, g - 2);
    c.b.coins(x + 12, g - 5, 4);
    c.x += 37;
  },
  // 2-7: run! A boulder has come loose.
  boulderChase(c) {
    c.reach(1, 2);
    const x = c.x, g = c.g;
    c.ground(x, 12, g);
    c.ground(x + 14, 11, g + 1);
    c.ground(x + 27, 9, g);
    c.ground(x + 38, 10, g);
    c.b.stone(x + 18, g, 1, 1);
    c.b.spawn('chaser', x + 1, g - 1, { skin: 'boulder', x1: x + 41, spd: 1.2 + c.sigN * 0.1, r: 18 });
    c.b.coins(x + 6, g - 2, 16, 2);
    c.b.sign(x, g - 1, 'THE GROUND SHAKES - RUN!');
    c.x += 48;
  },
  // 2-8: glowing mushrooms: bounce from cap to cap.
  glowShrooms(c) {
    c.reach(5);
    const x = c.x, g = c.g;
    c.ground(x, 34, g);
    for (const dx of [5, 19]) {
      c.b.spring(x + dx, g, 2);
      c.deco('mushroom', x + dx + 1, g - 1, { flat: true, light: 46 });
      c.ground(x + dx + 4, 5, g - 5);
      c.deco('mushroom', x + dx + 6, g - 6, { v: dx, light: 40 });
      c.b.coins(x + dx + 1, g - 5, 1).coins(x + dx + 5, g - 7, 3);
      c.foe(x + dx + 7, g - 5, pick(c, 'blueberry'));
    }
    c.foe(x + 15, g);
    c.foe(x + 31, g);
    c.x += 34;
  },
  // 2-9: three deep wells. Fall in and there is a bark wall to climb out by.
  deepWells(c) {
    c.reach(0, 5);
    const x = c.x, g = c.g;
    c.ground(x, 34, g + 5);
    [[0, 6], [9, 6], [18, 6], [27, 7]].forEach(([dx, w]) => c.ground(x + dx, w, g));
    for (const dx of [6, 15, 24]) {
      c.tiles(x + dx, g + 3, 3, T.WATER, 2);
      c.b.bark(x + dx + 3, g, 5);
      c.b.coins(x + dx, g + 2, 3);
      c.deco('well', x + dx + 1, g - 1);
    }
    c.foe(x + 12, g, pick(c, 'durian'));
    c.foe(x + 21, g);
    c.foe(x + 31, g, pick(c, 'lemon'));
    c.x += 34;
  },
  // 2-10: the underground river. Step on the raft.
  raftRide(c) {
    c.reach(0, 3);
    const x = c.x, g = c.g;
    c.ground(x, 46, g + 3);
    c.ground(x, 5, g);
    c.tiles(x + 5, g + 1, 36, T.WATER, 2);
    c.ground(x + 41, 6, g);
    c.b.stone(x + 39, g + 1, 2, 2);
    c.b.spawn('ride', x + 5, g - 1, { skin: 'raft', w: 6, dx: 29, spd: 1.2, stops: [{ at: 0.35, foes: crew(c, 2) }, { at: 0.75, foes: crew(c, 2 + c.sigN) }] });
    for (const dx of [12, 22, 32]) c.deco('crystal', x + dx, g + 2, { v: dx });
    c.b.coins(x + 13, g - 3, 10, 2);
    c.x += 47;
  },
  // 2-11: strike the bell and the echo holds you.
  echoBells(c) {
    c.reach(3);
    const x = c.x, g = c.g;
    c.ground(x, 7, g);
    c.b.spawn('bell', x + 5, g - 3);
    row(c, x + 8, g - 1, 4, T.ECHO);
    row(c, x + 14, g - 2, 4, T.ECHO);
    c.ground(x + 20, 8, g - 1);
    c.b.spawn('bell', x + 26, g - 4);
    row(c, x + 29, g - 1, 4, T.ECHO);
    row(c, x + 35, g - 1, 4, T.ECHO);
    c.ground(x + 41, 5, g);
    c.b.coins(x + 9, g - 3, 2).coins(x + 15, g - 4, 2).coins(x + 30, g - 3, 2).coins(x + 36, g - 3, 2);
    c.b.sign(x + 2, g - 1, 'STRIKE THE BELL - ITS ECHO CARRIES YOU FOR A WHILE');
    c.foe(x + 23, g - 1);
    c.x += 46;
  },
  // 2-12: along the back of something very old.
  fossilSpine(c) {
    c.reach(5);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    const spine = [-1, -2, -3, -4, -4, -3, -2, -1];
    spine.forEach((dy, i) => {
      c.b.stone(x + 5 + i * 4, g + dy, 3, 1);
      c.deco('rib', x + 6 + i * 4, g + dy + 4, { v: i });
      if (i % 2) c.b.coins(x + 5 + i * 4, g + dy - 2, 3);
    });
    c.ground(x + 37, 9, g);
    c.deco('skull', x + 41, g - 1);
    c.foe(x + 18, g - 4, pick(c, 'blueberry'));
    c.foe(x + 26, g - 4, pick(c, 'blueberry'));
    c.foe(x + 43, g);
    c.x += 46;
  },
  // 2-13: the crystal lift: it stops when they board, and goes on when they fall.
  crystalLift(c) {
    c.reach(10);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    c.b.spawn('ride', x + 6, g - 1, { skin: 'crystal', w: 9, dy: -10, spd: 0.8, stops: [{ at: 0.3, foes: crew(c, 2) }, { at: 0.7, foes: crew(c, 2 + c.sigN) }] });
    c.ground(x + 15, 7, g - 10);
    c.deco('crystal', x + 3, g - 1, { v: 3 });
    c.deco('crystal', x + 19, g - 11, { v: 4 });
    c.b.coins(x + 8, g - 5, 5).coins(x + 8, g - 9, 5);
    c.x += 22;
    c.g = g - 10;
  },
  // 2-14: the barracks: room after room.
  barracks(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.flat(44);
    c.b.stone(x + 2, g - 6, 40, 1);
    for (let i = 0; i < 3; i++) {
      const a = x + 2 + i * 13;
      c.b.spawn('room', a, g - 1, { x1: a + 13, top: g - 5, bottom: g - 1, waves: i === 2 ? [crew(c, 2 + c.sigN)] : [] });
      c.deco('bunk', a + 4, g - 1);
      c.deco('lantern', a + 9, g - 1, { light: 40 });
      c.foe(a + 7, g);
      c.foe(a + 10, g);
    }
  },
  // 2-15: the hall of spiked pillars.
  spikedPillars(c) {
    c.reach(5);
    const x = c.x, g = c.g;
    c.flat(38);
    for (let i = 0; i < 4; i++) {
      c.b.stone(x + 6 + i * 8, g - 2, 2, 2);
      c.deco('spikePillar', x + 7 + i * 8, g - 3);
      c.foe(x + 11 + i * 8, g, i % 2 ? pick(c, 'durian') : null);
    }
    c.b.spawn('faller', x + 6, g - 1, { skin: 'spike', x1: x + 34, period: c.sigN ? 80 : 110 });
    c.b.coins(x + 9, g - 4, 4, 8);
  },

  // ================= Act 3: Molten Lake =================
  // 3-1: stepping islands in the lava.
  lavaIslands(c) {
    c.reach(2);
    const x = c.x, g = c.g;
    fillPit(c, x, 38, g + 2, T.LAVA);
    c.ground(x, 4, g);
    [[6, 4, 0], [12, 3, -1], [17, 6, -1], [25, 3, 0], [30, 3, -1]].forEach(([dx, w, dy]) => c.ground(x + dx, w, g + dy));
    c.ground(x + 35, 4, g);
    for (const dx of [18, 31]) c.deco('basalt', x + dx, g - 2);
    c.b.coins(x + 7, g - 2, 2).coins(x + 13, g - 3, 1).coins(x + 26, g - 2, 1).coins(x + 31, g - 3, 1);
    c.foe(x + 20, g - 1, pick(c, 'chili'));
    c.x += 39;
  },
  // 3-2: the furnace rooms: shut in with the fire.
  furnaceRooms(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.flat(38);
    c.b.stone(x + 2, g - 6, 34, 1);
    for (let i = 0; i < 2; i++) {
      const a = x + 2 + i * 17;
      c.b.spawn('room', a, g - 1, { x1: a + 16, top: g - 5, bottom: g - 1, waves: [crew(c, 2 + c.sigN)] });
      c.tiles(a + 8, g, 1, T.GEYSER);
      c.b.spawn('vent', a + 8, g, { h: 4, off: i * 90 });
      c.deco('furnace', a + 4, g - 1);
      c.deco('furnace', a + 12, g - 1);
      c.foe(a + 11, g);
      c.foe(a + 13, g, pick(c, 'pomegranate'));
    }
  },
  // 3-3: ledges in the ash clouds.
  skyLedges(c) {
    c.reach(5);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.b.platform(x + 6, g - 2, 3).platform(x + 11, g - 4, 5);
    c.b.spawn('mover', x + 18, g - 5, { w: 3, dx: 4, period: 240 });
    c.b.platform(x + 27, g - 4, 5).platform(x + 34, g - 2, 3);
    c.ground(x + 39, 5, g);
    for (const dx of [8, 14, 30]) c.deco('ashCloud', x + dx, g - 1);
    c.foe(x + 14, g - 7, pick(c, 'dragonfruit'));
    c.foe(x + 29, g - 7, pick(c, 'dragonfruit'));
    c.b.coins(x + 12, g - 6, 3).coins(x + 19, g - 7, 5).coins(x + 28, g - 6, 3);
    c.x += 44;
  },
  // 3-4: the great stair.
  greatStair(c) {
    c.reach(8);
    const x = c.x, g = c.g;
    for (let i = 0; i < 9; i++) c.ground(x + i * 3, 3, g - i);
    c.ground(x + 27, 9, g - 8);
    for (const i of [2, 5, 8]) c.deco('brazier', x + i * 3 + 1, g - i - 1, { light: 40 });
    c.b.coins(x + 4, g - 4, 1).coins(x + 10, g - 6, 1).coins(x + 16, g - 8, 1).coins(x + 22, g - 10, 1);
    c.b.spawn('roller', x + 32, g - 9, { skin: 'boulder', period: c.sigN ? 120 : 160, reach: 30 });
    c.foe(x + 13, g - 4);
    c.foe(x + 29, g - 8, pick(c, 'pomegranate', 'chili'));
    c.x += 36;
    c.g = g - 8;
  },
  // 3-5: the firework battery goes off in order: walk with the beat.
  fireworkRow(c) {
    const x = c.x, g = c.g;
    c.flat(36);
    for (let i = 0; i < 6; i++) {
      c.tiles(x + 5 + i * 5, g, 1, T.GEYSER);
      c.b.spawn('vent', x + 5 + i * 5, g, { h: 6, off: (200 - i * 33) % 200, skin: 'firework' });
      c.deco('rocket', x + 6 + i * 5, g - 1, { v: i });
    }
    c.foe(x + 12, g);
    c.foe(x + 22, g, pick(c, 'pomegranate'));
    c.foe(x + 33, g);
    c.b.coins(x + 7, g - 2, 6, 5);
  },
  // 3-6: the wall. Bark all the way up.
  bigWall(c) {
    c.reach(9);
    const x = c.x, g = c.g;
    c.ground(x, 8, g);
    c.b.bark(x + 8, g - 5, 5);
    c.ground(x + 9, 6, g - 5);
    for (let y = g - 5; y < g; y++) c.b.bark(x + 8, y, 1);
    c.b.bark(x + 15, g - 9, 4);
    c.ground(x + 16, 7, g - 9);
    c.deco('chain', x + 11, g - 6);
    c.b.coins(x + 7, g - 3, 1).coins(x + 7, g - 5, 1).coins(x + 14, g - 7, 1).coins(x + 14, g - 9, 1);
    c.foe(x + 12, g - 5);
    c.foe(x + 20, g - 9, pick(c, 'watermelon'));
    c.x += 23;
    c.g = g - 9;
  },
  // 3-7: into the crater and out the other side.
  craterBowl(c) {
    c.reach(0, 6);
    const x = c.x, g = c.g;
    [[0, 5, 0], [5, 4, 2], [9, 4, 4], [13, 14, 6], [27, 4, 4], [31, 4, 2], [35, 5, 0]].forEach(([dx, w, dy]) => c.ground(x + dx, w, g + dy));
    fillPit(c, x + 18, 4, g + 7, T.LAVA);
    c.tiles(x + 18, g + 6, 4, T.EMPTY);
    c.b.spawn('sinker', x + 19, g + 5, { w: 2 });
    c.foe(x + 15, g + 6);
    c.foe(x + 24, g + 6);
    c.foe(x + 20, g + 1, pick(c, 'dragonfruit'));
    c.b.coins(x + 18, g + 3, 4);
    c.x += 40;
  },
  // 3-8: the long conveyors, this way and that.
  longConveyors(c) {
    c.reach(1);
    const x = c.x, g = c.g;
    fillPit(c, x + 3, 36, g + 1, T.LAVA);
    c.ground(x, 3, g);
    row(c, x + 3, g, 11, T.CONVL);
    c.ground(x + 14, 3, g);
    row(c, x + 19, g - 1, 9, T.CONVR);
    c.ground(x + 30, 2, g);
    row(c, x + 32, g, 7, T.CONVL);
    c.ground(x + 39, 4, g);
    for (const dx of [4, 20, 33]) c.deco('gear', x + dx, g + 1, { v: dx });
    c.foe(x + 11, g);
    c.foe(x + 24, g - 1);
    c.foe(x + 41, g);
    c.b.coins(x + 5, g - 2, 4, 2).coins(x + 20, g - 3, 4, 2);
    c.x += 43;
  },
  // 3-9: the ember court, two storeys of it.
  twoStorey(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.flat(34);
    c.b.platform(x + 3, g - 3, 3);
    c.b.stone(x + 7, g - 5, 8, 1).platform(x + 15, g - 5, 4).stone(x + 19, g - 5, 9, 1);
    c.b.platform(x + 29, g - 3, 3);
    for (const dx of [8, 14, 20, 27]) c.deco('pillar', x + dx, g - 1, { h: 4 });
    c.deco('throne', x + 17, g - 6);
    c.foe(x + 11, g);
    c.foe(x + 22, g, pick(c, 'chili'));
    c.foe(x + 11, g - 5, pick(c, 'pomegranate'));
    c.foe(x + 24, g - 5);
    c.b.coins(x + 9, g - 7, 5).coins(x + 20, g - 7, 5);
  },
  // 3-10: black glass: you slide, and it ends.
  glassRun(c) {
    const x = c.x, g = c.g;
    c.ground(x, 41, g);
    iceTop(c, x + 3, 12, g);
    iceTop(c, x + 17, 9, g);
    iceTop(c, x + 28, 10, g);
    for (const dx of [15, 26]) { c.tiles(x + dx, g, 2, T.EMPTY, 1); fillPit(c, x + dx, 2, g + 1, T.LAVA); }
    for (const dx of [6, 21, 33]) c.deco('glass', x + dx, g - 1, { v: dx });
    c.foe(x + 11, g);
    c.foe(x + 23, g);
    c.foe(x + 35, g);
    c.b.coins(x + 5, g - 2, 5, 2).coins(x + 29, g - 2, 4, 2);
    c.x += 41;
  },
  // 3-11: steam lifts: stand over the vent and let it throw you up.
  steamLifts(c) {
    c.reach(10);
    const x = c.x, g = c.g;
    c.ground(x, 9, g);
    c.tiles(x + 8, g, 1, T.GEYSER);
    c.b.spawn('vent', x + 8, g, { h: 6, off: 40, skin: 'steam' });
    c.ground(x + 9, 10, g - 5);
    c.tiles(x + 18, g - 5, 1, T.GEYSER);
    c.b.spawn('vent', x + 18, g - 5, { h: 6, off: 120, skin: 'steam' });
    c.ground(x + 19, 8, g - 10);
    c.deco('pipes', x + 5, g - 1);
    c.deco('pipes', x + 14, g - 6);
    c.b.sign(x + 2, g - 1, 'STAND ON THE VENT - THE STEAM THROWS YOU UP');
    c.b.coins(x + 8, g - 4, 1).coins(x + 8, g - 6, 1).coins(x + 18, g - 9, 1).coins(x + 18, g - 11, 1);
    c.foe(x + 13, g - 5);
    c.foe(x + 23, g - 10);
    c.x += 27;
    c.g = g - 10;
  },
  // 3-12: the ash bridge falls behind you. Do not stop.
  ashBridge(c) {
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    fillPit(c, x + 5, 39, g + 3, T.LAVA);
    c.b.crumble(x + 5, g, 11).crumble(x + 18, g, 11).crumble(x + 31, g - 1, 11);
    c.ground(x + 44, 6, g);
    c.b.spawn('chaser', x + 4, g - 1, { skin: 'ash', x1: x + 45, spd: 1.15 + c.sigN * 0.1 });
    for (const dx of [6, 18, 31, 43]) c.deco('bridgePost', x + dx, g - 1);
    c.b.coins(x + 7, g - 2, 5, 2).coins(x + 19, g - 2, 5, 2).coins(x + 32, g - 3, 5, 2);
    c.foe(x + 47, g);
    c.x += 50;
  },
  // 3-13: the salamander's tunnels: low, winding, hot.
  salamander(c) {
    c.reach(5, 2);
    const x = c.x, g = c.g;
    c.ground(x, 9, g);
    c.ground(x + 9, 9, g + 2);
    c.ground(x + 18, 9, g);
    c.ground(x + 27, 10, g - 2);
    c.b.stone(x + 4, g - 5, 5, 4);
    c.b.stone(x + 9, g - 5, 9, 3);
    c.b.stone(x + 20, g - 6, 5, 5);
    c.b.stone(x + 25, g - 8, 3, 2);
    c.b.stone(x + 29, g - 8, 5, 5);
    c.b.coins(x + 5, g - 1, 3).coins(x + 21, g - 1, 3).coins(x + 30, g - 3, 3);
    c.deco('salamander', x + 13, g + 1);
    c.foe(x + 14, g + 2, pick(c, 'chili'));
    c.foe(x + 35, g - 2);
    c.x += 37;
    c.g = g - 2;
  },
  // 3-14: the rim. The lava is coming up: climb.
  calderaRise(c) {
    c.reach(10);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    for (let i = 1; i <= 5; i++) c.ground(x + 6 + (i - 1) * 6, 6, g - i * 2);
    c.ground(x + 36, 6, g - 10);
    c.b.spawn('rise', x + 3, g - 1, { x1: x + 36, y0: g + 3, y1: g - 8, spd: 0.24 + c.sigN * 0.06 });
    for (let i = 1; i <= 5; i++) c.b.coins(x + 8 + (i - 1) * 6, g - i * 2 - 2, 2);
    c.foe(x + 20, g - 6);
    c.foe(x + 39, g - 10);
    c.b.sign(x + 1, g - 1, 'THE LAVA IS RISING - KEEP CLIMBING');
    c.x += 42;
    c.g = g - 10;
  },
  // 3-15: the causeway sinks as you cross.
  sinkingCauseway(c) {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    fillPit(c, x + 4, 32, g + 1, T.LAVA);
    for (let i = 0; i < 6; i++) c.b.spawn('sinker', x + 5 + i * 5 + (i > 2 ? 1 : 0), g - 1, { w: 4 });
    c.ground(x + 36, 5, g);
    for (const dx of [2, 38]) c.deco('dragonPost', x + dx, g - 1, { light: 36 });
    c.b.coins(x + 6, g - 2, 15, 2);
    c.foe(x + 17, g - 4, pick(c, 'dragonfruit'));
    c.foe(x + 39, g);
    c.x += 41;
  },

  // ================= Act 4: Frost Peaks =================
  // 4-1: wind lifts up the cliff.
  cliffLifts(c) {
    c.reach(9);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.b.spawn('ride', x + 5, g - 1, { skin: 'basket', w: 4, dy: -5, spd: 1.2 });
    c.ground(x + 9, 9, g - 5);
    updraft(c, x + 16, 2, g - 12, g - 6);
    c.ground(x + 18, 8, g - 9);
    c.deco('winch', x + 7, g - 8);
    c.foe(x + 13, g - 5);
    c.foe(x + 22, g - 9, pick(c, 'plum'));
    c.b.coins(x + 16, g - 11, 2);
    c.x += 26;
    c.g = g - 9;
  },
  // 4-2: the wind corridor: shelter behind the stones, go in the calm.
  windCorridor(c) {
    const x = c.x, g = c.g;
    c.flat(40);
    for (let i = 0; i < 3; i++) {
      c.b.stone(x + 4 + i * 12, g - 2, 2, 2);
      c.b.spawn('wind', x + 7 + i * 12, g - 1, { w: 9, h: 6, dir: -1, period: 280, on: 120, phase: i * 90, push: 1.1 });
      c.deco('flag', x + 6 + i * 12, g - 1, { v: i });
      c.foe(x + 11 + i * 12, g, pick(c, i % 2 ? 'starfruit' : 'plum'));
    }
    c.b.coins(x + 8, g - 2, 4, 2).coins(x + 20, g - 2, 4, 2).coins(x + 32, g - 2, 4, 2);
  },
  // 4-3: the yeti's den.
  yetiDen(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.flat(34);
    c.b.stone(x + 4, g - 7, 26, 2).stone(x + 4, g - 5, 2, 2).stone(x + 28, g - 5, 2, 2);
    c.deco('bones', x + 9, g - 1);
    c.deco('bones', x + 24, g - 1);
    c.deco('brazier', x + 17, g - 1, { light: 60 });
    c.b.platform(x + 12, g - 3, 4).platform(x + 19, g - 3, 4);
    c.foe(x + 14, g, pick(c, 'snowpear'));
    c.foe(x + 25, g, pick(c, 'snowpear'));
    if (c.sigN) c.foe(x + 20, g - 3);
    c.b.coins(x + 12, g - 4, 4).coins(x + 19, g - 4, 4);
  },
  // 4-4: the knife ridge: three tiles wide and a long way down.
  knifeRidge(c) {
    c.reach(5);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    [[6, -1], [11, -3], [16, -4], [21, -3], [26, -4], [31, -2]].forEach(([dx, dy]) => { c.ground(x + dx, 3, g + dy); c.b.coins(x + dx, g + dy - 2, 3); });
    c.ground(x + 36, 5, g);
    c.foe(x + 38, g);
    c.x += 41;
  },
  // 4-5: the frozen lake where Kage waits.
  frozenLake(c) {
    const x = c.x, g = c.g;
    c.ground(x, 40, g);
    iceTop(c, x + 4, 32, g);
    c.deco('stoneLantern', x + 2, g - 1, { light: 40 });
    c.deco('stoneLantern', x + 37, g - 1, { light: 40 });
    c.deco('frozenBoat', x + 20, g - 1);
    c.foe(x + 13, g, pick(c, 'plum'));
    c.foe(x + 21, g, pick(c, 'plum'));
    c.foe(x + 29, g);
    c.b.coins(x + 6, g - 2, 14, 2);
    c.x += 40;
  },
  // 4-6: star steps into the galaxy.
  starSteps(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    [[6, -2], [11, -4], [16, -6], [22, -5], [28, -6], [33, -4]].forEach(([dx, dy], i) => { c.b.platform(x + dx, g + dy, 3); c.deco('starStone', x + dx + 1, g + dy, { v: i, light: 26 }); c.b.coins(x + dx, g + dy - 2, 3); });
    c.ground(x + 38, 5, g - 2);
    c.foe(x + 24, g - 5, pick(c, 'starfruit'));
    c.foe(x + 40, g - 2);
    c.x += 43;
    c.g = g - 2;
  },
  // 4-7: whiteout: you see a sword's length, and so do they.
  whiteout(c) {
    c.reach(2);
    const x = c.x, g = c.g;
    c.ground(x, 42, g);
    for (const dx of [8, 19, 30]) { c.ground(x + dx, 4, g - 1); c.ground(x + dx + 1, 2, g - 2); }
    c.deco('whiteout', x + 21, g - 1, { w: 36 });
    c.b.spawn('wind', x + 5, g - 1, { w: 32, h: 7, dir: -1, period: 340, on: 130, phase: 200, push: 0.7 });
    for (const dx of [4, 15, 26, 37]) c.deco('stoneLantern', x + dx, g - 1, { light: 40 });
    c.foe(x + 14, g, pick(c, 'snowpear'));
    c.foe(x + 25, g);
    c.foe(x + 36, g, pick(c, 'snowpear', 'plum'));
    c.x += 42;
  },
  // 4-8: the icicles are listening.
  icicleHall(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.flat(38);
    c.b.stone(x + 3, g - 7, 32, 1);
    for (let i = 0; i < 8; i++) c.deco('icicle', x + 5 + i * 4, g - 5, { v: i });
    c.b.spawn('faller', x + 4, g - 1, { skin: 'icicle', x1: x + 34, period: c.sigN ? 62 : 85, n: 1 + c.sigN });
    c.foe(x + 13, g);
    c.foe(x + 23, g, pick(c, 'plum'));
    c.foe(x + 32, g);
    c.b.coins(x + 5, g - 2, 15, 2);
  },
  // 4-9: the last climb to the summit.
  summitClimb(c) {
    c.reach(10);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    c.ground(x + 6, 5, g - 2);
    updraft(c, x + 9, 2, g - 9, g - 3);
    c.ground(x + 11, 6, g - 6);
    c.ground(x + 19, 4, g - 8);
    c.ground(x + 23, 8, g - 10);
    c.deco('prayerFlags', x + 14, g - 7);
    c.deco('prayerFlags', x + 26, g - 11);
    c.b.coins(x + 9, g - 8, 2).coins(x + 20, g - 10, 2);
    c.foe(x + 14, g - 6);
    c.foe(x + 28, g - 10, pick(c, 'starfruit'));
    c.x += 31;
    c.g = g - 10;
  },
  // 4-10: up the frozen waterfall, shelf by shelf.
  icefall(c) {
    c.reach(10);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    c.deco('icefall', x + 16, g - 1, { h: 12 });
    for (let i = 1; i <= 5; i++) { c.ground(x + 1 + i * 5, 5, g - i * 2); iceTop(c, x + 1 + i * 5, 4, g - i * 2); }
    c.ground(x + 31, 7, g - 10);
    c.b.spawn('faller', x + 6, g - 1, { skin: 'icicle', x1: x + 30, period: c.sigN ? 80 : 110 });
    c.b.coins(x + 8, g - 4, 2).coins(x + 13, g - 6, 2).coins(x + 18, g - 8, 2).coins(x + 23, g - 10, 2);
    c.foe(x + 19, g - 6, pick(c, 'plum'));
    c.foe(x + 34, g - 10);
    c.x += 38;
    c.g = g - 10;
  },
  // 4-11: the sled. Hold on.
  sledRun(c) {
    c.reach(0, 10);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    c.b.spawn('ride', x + 6, g - 1, { skin: 'sled', w: 5, dx: 33, dy: 10, spd: 2.6, stops: c.sigN ? [{ at: 0.5, foes: crew(c, 2) }] : [] });
    for (let i = 0; i < 10; i++) c.ground(x + 6 + i * 4, 4, Math.min(c.b.h - 1, g + 2 + i + (i > 7 ? 1 : 0)));
    c.ground(x + 44, 10, g + 10);
    c.b.coins(x + 14, g, 3).coins(x + 22, g + 2, 3).coins(x + 30, g + 5, 3).coins(x + 38, g + 7, 3);
    c.deco('flag', x + 3, g - 1, { v: 1 });
    c.deco('flag', x + 47, g + 9, { v: 2 });
    c.foe(x + 49, g + 10);
    c.x += 54;
    c.g = g + 10;
  },
  // 4-12: the mountain comes down behind you.
  avalanche(c) {
    c.reach(0, 5);
    const x = c.x, g = c.g;
    c.ground(x, 14, g);
    c.ground(x + 14, 9, g + 1);
    c.ground(x + 25, 9, g + 2);
    c.ground(x + 34, 8, g + 3);
    c.ground(x + 44, 12, g + 4);
    c.b.stone(x + 19, g, 1, 1).stone(x + 38, g + 2, 1, 1);
    c.b.spawn('chaser', x + 2, g - 1, { skin: 'avalanche', x1: x + 48, spd: 1.25 + c.sigN * 0.1, r: 26 });
    c.b.coins(x + 8, g - 2, 18, 2);
    c.b.sign(x, g - 1, 'A RUMBLE ABOVE - RUN FROM THE SNOW!');
    c.x += 56;
    c.g = g + 4;
  },
  // 4-13: the ice fortress: the wall walk above, the cells below.
  iceFortress(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.flat(40);
    c.b.stone(x + 6, g - 5, 9, 1).platform(x + 15, g - 5, 3).stone(x + 18, g - 5, 9, 1).platform(x + 27, g - 5, 2).stone(x + 29, g - 5, 6, 1);
    c.b.platform(x + 3, g - 3, 2);
    for (const dx of [10, 22, 31]) c.deco('cell', x + dx, g - 1);
    for (const dx of [6, 14, 18, 26, 34]) c.b.stone(x + dx, g - 6, 1, 1);
    c.foe(x + 12, g);
    c.foe(x + 20, g, pick(c, 'snowpear'));
    c.foe(x + 32, g);
    c.foe(x + 10, g - 5, pick(c, 'starfruit'));
    c.foe(x + 22, g - 5, pick(c, 'starfruit'));
    c.b.coins(x + 8, g - 7, 5).coins(x + 20, g - 7, 5);
  },
  // 4-14: the night the stars fell.
  starfall(c) {
    const x = c.x, g = c.g;
    c.ground(x, 12, g);
    c.ground(x + 14, 12, g);
    c.ground(x + 28, 14, g);
    c.b.spawn('faller', x + 2, g - 1, { skin: 'star', x1: x + 40, period: c.sigN ? 55 : 75, n: 2 });
    for (const dx of [5, 20, 34]) c.deco('starStone', x + dx, g - 1, { v: dx, light: 40, fallen: true });
    c.b.platform(x + 17, g - 3, 5);
    c.foe(x + 9, g);
    c.foe(x + 22, g);
    c.foe(x + 33, g, pick(c, 'starfruit'));
    c.b.coins(x + 4, g - 2, 18, 2);
    c.x += 42;
  },
  // 4-15: the ice stair to the throne.
  iceStair(c) {
    c.reach(8);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    for (let i = 0; i < 4; i++) {
      c.ground(x + 4 + i * 7, 7, g - (i + 1) * 2);
      iceTop(c, x + 5 + i * 7, 5, g - (i + 1) * 2);
      c.deco('statue', x + 10 + i * 7, g - (i + 1) * 2 - 1, { v: i });
      if (i) c.foe(x + 8 + i * 7, g - (i + 1) * 2, i === 3 ? pick(c, 'snowpear') : null);
    }
    c.ground(x + 32, 5, g - 8);
    c.b.coins(x + 6, g - 4, 3).coins(x + 13, g - 6, 3).coins(x + 20, g - 8, 3);
    c.x += 37;
    c.g = g - 8;
  },

  // ================= Act 5: Storm Coast =================
  // 5-1: the wreck: over the hull, or in through the hole.
  shipwreck(c) {
    c.reach(8);
    const x = c.x, g = c.g;
    c.flat(38);
    c.deco('wreck', x + 19, g - 1);
    c.b.stone(x + 7, g - 2, 4, 2).stone(x + 11, g - 4, 17, 1).stone(x + 28, g - 2, 3, 2);
    c.b.platform(x + 15, g - 7, 4).platform(x + 21, g - 7, 4);
    rockWall(c, x + 11, g - 3, 1, 3);
    c.foe(x + 17, g, pick(c, 'lemon'));
    c.foe(x + 15, g - 4, pick(c, 'mango'));
    c.foe(x + 24, g - 4);
    c.foe(x + 34, g);
    c.b.coins(x + 13, g - 1, 6, 2).coins(x + 15, g - 8, 4).coins(x + 21, g - 8, 4);
  },
  // 5-2: the spine rocks: split them or hop them.
  spineRocks(c) {
    c.reach(4);
    const x = c.x, g = c.g;
    fillPit(c, x, 38, -2, T.WATER);
    c.ground(x, 5, g);
    [[7, 4, -1], [13, 3, -2], [18, 8, -2], [28, 3, -1]].forEach(([dx, w, dy]) => c.ground(x + dx, w, g + dy));
    rockWall(c, x + 21, Math.max(0, g - 8), 2, Math.min(6, g - 2));
    c.ground(x + 33, 6, g);
    for (const dx of [8, 14, 29]) c.deco('spine', x + dx, g - 2, { v: dx });
    c.foe(x + 19, g - 2);
    c.foe(x + 36, g, pick(c, 'jackfruit'));
    c.b.coins(x + 8, g - 3, 2).coins(x + 13, g - 4, 3).coins(x + 28, g - 3, 3);
    c.x += 39;
  },
  // 5-3: bubbles lift you out of the lagoon.
  bubbleLifts(c) {
    c.reach(6, 2);
    const x = c.x, g = c.g;
    c.ground(x, 36, g + 2);
    c.ground(x, 4, g);
    c.tiles(x + 4, g, 5, T.WATER, 2);
    c.b.spawn('ride', x + 4, g - 1, { skin: 'bubble', w: 3, dy: -4, spd: 1 });
    c.ground(x + 8, 7, g - 4);
    c.tiles(x + 15, g - 3, 6, T.WATER, 5);
    c.b.spawn('ride', x + 16, g - 5, { skin: 'bubble', w: 3, dy: -2, dx: 1, spd: 0.9 });
    c.ground(x + 21, 8, g - 6);
    c.deco('coral', x + 11, g - 5);
    c.deco('coral', x + 25, g - 7);
    c.foe(x + 12, g - 4, pick(c, 'passionfruit'));
    c.foe(x + 25, g - 6);
    c.b.coins(x + 5, g - 3, 1).coins(x + 5, g - 5, 1).coins(x + 17, g - 8, 3);
    c.ground(x + 29, 7, g - 4);
    c.x += 36;
    c.g = g - 4;
  },
  // 5-4: the platforms keep time with the drums.
  drumBeat(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.ground(x + 5, 14, g + 2);
    zapRow(c, x + 6, 4, g - 1);
    zapRow(c, x + 12, 4, g - 2);
    c.b.stone(x + 9, g + 1, 1, 1).stone(x + 17, g, 2, 2);
    c.ground(x + 18, 7, g - 2);
    c.ground(x + 25, 10, g);
    zapRow(c, x + 26, 4, g - 4);
    c.ground(x + 35, 5, g - 2);
    c.b.stone(x + 33, g - 1, 2, 1);
    for (const dx of [2, 21, 37]) c.deco('drum', x + dx, g - (dx === 2 ? 1 : 3), { v: dx });
    c.foe(x + 22, g - 2, pick(c, 'mango'));
    c.foe(x + 30, g);
    c.b.coins(x + 7, g - 3, 2).coins(x + 13, g - 4, 2).coins(x + 27, g - 6, 2);
    c.x += 40;
    c.g = g - 2;
  },
  // 5-5: islands in the gale: jump with the wind, not against it.
  galeIslands(c) {
    const x = c.x, g = c.g;
    fillPit(c, x, 40, -2, T.WATER);
    c.ground(x, 5, g);
    [[7, 4], [13, 4], [20, 7], [29, 4]].forEach(([dx, w]) => c.ground(x + dx, w, g));
    c.ground(x + 35, 6, g);
    c.b.spawn('wind', x + 5, g - 1, { w: 14, h: 7, dir: 1, period: 260, on: 130, phase: 0, push: 0.8 });
    c.b.spawn('wind', x + 27, g - 1, { w: 8, h: 7, dir: -1, period: 300, on: 110, phase: 120, push: 0.9 });
    for (const dx of [9, 24, 31]) c.deco('bentPalm', x + dx, g - 1);
    c.foe(x + 23, g, pick(c, 'jackfruit', 'mango'));
    c.foe(x + 38, g);
    c.b.coins(x + 8, g - 2, 3).coins(x + 14, g - 2, 3).coins(x + 30, g - 2, 3);
    c.x += 41;
  },
  // 5-6: the deck of the black ship, ropes and rigging.
  shipDeck(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    fillPit(c, x, 44, -2, T.WATER);
    c.ground(x, 4, g);
    c.b.stone(x + 6, g, 13, 2);
    c.b.stone(x + 28, g, 12, 2);
    c.b.spawn('rope', x + 23, Math.max(1, g - 8), { len: 6, amp: 0.65, period: 170, phase: 40 });
    c.deco('mast', x + 12, g - 1, { h: 9 });
    c.deco('mast', x + 34, g - 1, { h: 9 });
    c.b.platform(x + 9, g - 3, 3).platform(x + 12, g - 5, 4).platform(x + 32, g - 3, 5);
    c.foe(x + 11, g);
    c.foe(x + 16, g, pick(c, 'mango'));
    c.foe(x + 34, g);
    c.foe(x + 37, g, pick(c, 'passionfruit'));
    c.b.coins(x + 12, g - 6, 4).coins(x + 21, g - 5, 4);
    c.ground(x + 42, 4, g);
    c.x += 46;
  },
  // 5-7: through the reef: wade, slide, mind the coral.
  reefTunnel(c) {
    c.reach(5, 1);
    const x = c.x, g = c.g;
    c.ground(x, 42, g + 1);
    c.ground(x, 5, g);
    c.tiles(x + 5, g, 12, T.WATER);
    c.ground(x + 17, 13, g);
    c.tiles(x + 30, g, 8, T.WATER);
    c.ground(x + 38, 5, g);
    c.b.stone(x + 6, g - 5, 10, 2).stone(x + 23, g - 5, 5, 4).stone(x + 31, g - 5, 6, 2);
    for (const dx of [8, 13, 33]) c.deco('coral', x + dx, g, { v: dx });
    c.foe(x + 12, g + 1);
    c.foe(x + 29, g, pick(c, 'passionfruit'));
    c.foe(x + 35, g + 1);
    c.b.coins(x + 24, g - 1, 3).coins(x + 7, g - 2, 4, 2);
    c.x += 43;
  },
  // 5-8: up through the thundercloud.
  thunderClimb(c) {
    c.reach(10);
    const x = c.x, g = c.g;
    c.ground(x, 10, g);
    updraft(c, x + 5, 2, g - 8, g - 1);
    c.ground(x + 10, 9, g - 5);
    updraft(c, x + 15, 2, g - 13 < 1 ? 1 : g - 13, g - 6);
    zapRow(c, x + 7, 3, g - 5);
    zapRow(c, x + 17, 3, g - 10);
    c.ground(x + 19, 3, g - 5);
    c.ground(x + 20, 9, g - 10);
    for (const dx of [8, 18, 25]) c.deco('cloud', x + dx, g - (dx < 10 ? 4 : 9), { v: dx });
    c.b.spawn('faller', x + 10, g - 6, { skin: 'bolt', x1: x + 28, period: c.sigN ? 90 : 125 });
    c.foe(x + 12, g - 5, pick(c, 'mango'));
    c.foe(x + 25, g - 10);
    c.x += 29;
    c.g = g - 10;
  },
  // 5-9: the eye of the storm. For a moment, nothing at all.
  calmEye(c) {
    c.reach(5);
    const x = c.x, g = c.g;
    c.ground(x, 40, g);
    c.b.spawn('wind', x + 1, g - 1, { w: 7, h: 8, dir: -1, period: 260, on: 140, phase: 0, push: 0.8 });
    c.b.spawn('wind', x + 32, g - 1, { w: 7, h: 8, dir: 1, period: 260, on: 140, phase: 0, push: 0.8 });
    c.tiles(x + 13, g, 14, T.WATER);
    c.b.platform(x + 17, g - 3, 6);
    c.deco('eyeShrine', x + 20, g - 4, { light: 60 });
    for (let i = 0; i < 12; i++) c.b.spawn('coin', x + 20 + Math.round(Math.cos(i * 0.9) * (3 + i * 0.6)), g - 5 - (i % 3));
    c.x += 40;
    if (c.sigN) c.foe(x + 36, g);
  },
  // 5-10: the drum rock. Every skin is a springboard.
  drumRock(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.ground(x, 38, g);
    for (const dx of [6, 21]) {
      c.b.spring(x + dx, g, 3);
      c.deco('drum', x + dx + 1, g - 1, { flat: true });
      c.ground(x + dx + 5, 6, g - 5);
      c.deco('drum', x + dx + 9, g - 6, { v: dx });
      c.foe(x + dx + 7, g - 5, pick(c, 'mango'));
      c.b.coins(x + dx + 1, g - 6, 1).coins(x + dx + 6, g - 7, 3);
    }
    c.b.spawn('faller', x + 4, g - 1, { skin: 'bolt', x1: x + 34, period: 130 });
    c.foe(x + 18, g);
    c.foe(x + 35, g);
    c.x += 38;
  },

  // ================= Act 6: Rotten Grove =================
  // 6-1: lanterns in the fog: the light is the safe ground.
  lanternFog(c) {
    c.reach(2, 2);
    const x = c.x, g = c.g;
    c.ground(x, 40, g + 2);
    for (const [dx, w] of [[0, 5], [13, 5], [26, 5], [36, 5]]) { c.ground(x + dx, w, g); c.deco('spiritLantern', x + dx + 2, g - 1, { light: 64 }); }
    for (const [dx, w] of [[5, 8], [18, 8], [31, 5]]) c.tiles(x + dx, g, w, T.BLIGHT, 2);
    row(c, x + 6, g - 1, 6, T.SPIRIT);
    row(c, x + 19, g - 1, 6, T.SPIRIT);
    c.b.stone(x + 12, g + 1, 1, 1).stone(x + 25, g + 1, 1, 1).stone(x + 35, g + 1, 1, 1);
    c.foe(x + 15, g, pick(c, 'fig'));
    c.foe(x + 28, g);
    c.foe(x + 22, g + 2, pick(c, 'fig'));
    c.b.coins(x + 7, g - 3, 5).coins(x + 20, g - 3, 5);
    c.x += 41;
  },
  // 6-2: the husk road, lined with what is left of the knights.
  huskRoad(c) {
    c.reach(4);
    const x = c.x, g = c.g;
    c.flat(40);
    for (let i = 0; i < 3; i++) {
      const a = x + 5 + i * 12;
      c.b.stone(a, g - 1, 1, 1).stone(a + 1, g - 2, 5, 2).stone(a + 6, g - 1, 1, 1);
      c.deco('husk', a + 3, g - 3, { v: i });
      c.foe(a + 9, g, pick(c, 'blight_coconut'));
      if (i === 1) c.foe(a + 3, g - 2);
    }
    c.b.coins(x + 7, g - 4, 3).coins(x + 19, g - 4, 3).coins(x + 31, g - 4, 3);
  },
  // 6-3: spore pits: the caps throw you clear of the fog.
  sporePits(c) {
    c.reach(5, 2);
    const x = c.x, g = c.g;
    c.ground(x, 38, g + 2);
    for (const [dx, w] of [[0, 5], [14, 6], [29, 9]]) c.ground(x + dx, w, g);
    for (const dx of [5, 20]) {
      c.tiles(x + dx, g, 9, T.BLIGHT, 2);
      c.b.spring(x + dx + 1, g + 2, 2);
      c.b.spring(x + dx + 6, g + 2, 2);
      c.deco('sporeCap', x + dx + 2, g + 1);
      c.deco('sporeCap', x + dx + 7, g + 1);
      c.b.coins(x + dx + 1, g - 3, 7);
      c.b.stone(x + dx + 8, g + 1, 1, 1);
    }
    c.foe(x + 17, g, pick(c, 'blight_grape'));
    c.foe(x + 32, g, pick(c, 'fig'));
    c.foe(x + 35, g);
    c.x += 38;
  },
  // 6-4: Cherry Lane again. It has not been well.
  rottenLane(c) {
    c.reach(5, 1);
    const x = c.x, g = c.g;
    c.flat(30);
    for (let i = 0; i < 5; i++) c.deco('deadCherry', x + 3 + i * 6, g - 1, { v: i });
    c.b.stone(x + 9, g - 5, 5, 4);
    c.b.stone(x + 21, g - 5, 4, 4);
    c.tiles(x + 15, g - 1, 4, T.BLIGHT);
    c.b.coins(x + 9, g - 1, 5).coins(x + 21, g - 1, 4);
    c.foe(x + 18, g, pick(c, 'blight_melon'));
    c.foe(x + 28, g, pick(c, 'fig'));
  },
  // 6-5: the bridge to the last duel.
  duelBridge(c) {
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.b.platform(x + 5, g, 9).crumble(x + 14, g, 5).platform(x + 19, g, 6).crumble(x + 25, g, 5).platform(x + 30, g, 6);
    c.ground(x + 36, 5, g);
    for (const dx of [4, 14, 24, 36]) c.deco('spiritLantern', x + dx, g - 1, { light: 44 });
    c.foe(x + 11, g);
    c.foe(x + 22, g);
    c.foe(x + 33, g, pick(c, 'blight_coconut'));
    c.b.coins(x + 6, g - 2, 14, 2);
    c.x += 41;
  },
  // 6-6: the root maze: three ways through, all of them crooked.
  rootMaze(c) {
    c.reach(8);
    const x = c.x, g = c.g;
    c.flat(40);
    for (const dx of [7, 18, 29]) c.deco('root', x + dx, g - 1, { v: dx });
    c.b.vine(x + 4, g - 4, 4);
    c.b.platform(x + 5, g - 4, 8).platform(x + 15, g - 4, 8).platform(x + 25, g - 4, 9);
    c.b.vine(x + 14, g - 7, 4);
    c.b.platform(x + 15, g - 7, 6).platform(x + 23, g - 7, 8);
    c.b.stone(x + 9, g - 1, 2, 1).stone(x + 20, g - 2, 2, 2).stone(x + 32, g - 1, 2, 1);
    c.foe(x + 13, g, pick(c, 'fig'));
    c.foe(x + 26, g);
    c.foe(x + 9, g - 4);
    c.foe(x + 28, g - 4, pick(c, 'blight_grape'));
    c.foe(x + 26, g - 7);
    c.b.coins(x + 6, g - 5, 5).coins(x + 16, g - 8, 4).coins(x + 24, g - 8, 5);
  },
  // 6-7: the shrine stairs, a gate at every landing.
  shrineStairs(c) {
    c.reach(9);
    const x = c.x, g = c.g;
    for (let i = 0; i < 4; i++) {
      c.ground(x + i * 9, 5, g - i * 3);
      c.ground(x + i * 9 + 5, 2, g - i * 3 - 1);
      c.ground(x + i * 9 + 7, 2, g - i * 3 - 2);
      c.deco('torii', x + i * 9 + 2, g - i * 3 - 1);
      if (i) c.foe(x + i * 9 + 3, g - i * 3, i === 2 ? pick(c, 'passionfruit') : null);
    }
    c.ground(x + 32, 7, g - 9);
    c.b.coins(x + 5, g - 3, 3).coins(x + 14, g - 6, 3).coins(x + 23, g - 9, 3);
    c.x += 39;
    c.g = g - 9;
  },
  // 6-8: the reaper's walk. Watch the blades.
  scythes(c) {
    c.reach(8);
    const x = c.x, g = c.g;
    c.flat(48);
    c.b.stone(x + 5, g - 8, 40, 1);
    for (let i = 0; i < 3 + c.sigN; i++) c.b.spawn('scythe', x + 10 + i * 10, g - 7, { len: 5.5, amp: 1.05, period: 170, phase: i * 47 });
    c.foe(x + 15, g);
    c.foe(x + 25, g);
    c.foe(x + 45, g, pick(c, 'blight_melon'));
    c.b.coins(x + 5, g - 2, 18, 2);
    c.b.sign(x + 2, g - 1, 'THE BLADES SWING IN TIME - PASS WHEN THEY RISE');
  },
  // 6-9: the walls of the Blight Lord's court close in.
  throneWalls(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.flat(46);
    for (let i = 0; i < 2; i++) {
      const a = x + 3 + i * 21;
      c.b.stone(a, g - 7, 21, 1);
      c.b.spawn('room', a, g - 1, { x1: a + 20, top: g - 6, bottom: g - 1, waves: [crew(c, 2), crew(c, 2 + c.sigN)] });
      c.deco('throneWall', a + 10, g - 1, { w: 18, v: i });
      c.b.platform(a + 4, g - 3, 4).platform(a + 13, g - 3, 4);
      c.foe(a + 11, g);
      c.foe(a + 15, g - 3);
    }
  },
  // 6-10: the veins of the Heart. They beat.
  heartVeins(c) {
    c.reach(3, 3);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.ground(x + 5, 11, g + 3);
    c.tiles(x + 5, g + 1, 11, T.BLIGHT, 2);
    c.b.stone(x + 14, g + 1, 2, 2);
    c.b.spawn('mover', x + 6, g - 1, { w: 3, dy: -2, period: 150, skin: 'vein' });
    c.b.spawn('mover', x + 11, g - 1, { w: 3, dy: -2, period: 150, phase: 75, skin: 'vein' });
    c.ground(x + 16, 10, g);
    c.b.spawn('mover', x + 27, g - 1, { w: 3, dx: 3, period: 200, skin: 'vein' });
    c.ground(x + 35, 6, g);
    for (const dx of [2, 21, 37]) c.deco('vein', x + dx, g - 1, { v: dx, light: 40 });
    c.foe(x + 22, g, pick(c, 'fig'));
    c.foe(x + 38, g);
    c.b.coins(x + 7, g - 4, 7).coins(x + 28, g - 3, 4);
    c.x += 41;
  },
};
