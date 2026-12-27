// Path of Lightning (M12): the spear's road after the ending, S-1 to S-20.
// Long, fast levels: a run-up before every fight, boosters on the ground, and
// one Lightning Lychee in each. Limits every block keeps to: gaps of 5 at a run
// in the Boots of Swiftness, 8 off a booster, walls of 3 (more only where a
// spring or a step helps, or for a treasure a Vault reaches). This file, its
// bosses and its art are fetched only when the road is first walked.
import { T } from '../../game/sim/level.js';
import { ACT1 } from './act1.js';
import { ACT2 } from './act2.js';
import { ACT3 } from './act3.js';
import { ACT4 } from './act4.js';
import { ACT5 } from './act5.js';
import { ACT6 } from './act6.js';
import '../../game/sim/bossStorm.js';
import '../../game/render/stormArt.js';

const pick = (c, ...types) => types.find((t) => c.has(t)) || null;
const crew = (c, n) => c.mix(n);
const boost = (c, x, g, dir = 1) => c.b.spawn('booster', x, g - 1, { dir, w: 2 });

// ---------- the fast blocks ----------
const KIT = {
  boostRun(c) {
    const x = c.x, g = c.g;
    c.flat(30);
    boost(c, x + 4, g);
    c.b.coins(x + 8, g - 1, 5, 2);
    for (const dx of [13, 17, 21]) c.foe(x + dx, g);
    if (c.n > 5) c.foe(x + 25, g);
  },
  boostGap(c) {
    const x = c.x, g = c.g;
    c.ground(x, 10, g);
    boost(c, x + 5, g);
    c.b.coins(x + 11, g - 3, 3, 2);
    c.ground(x + 18, 13, g);
    c.foe(x + 26, g);
    c.x += 31;
  },
  // Low stones to clear without slowing down.
  hurdles(c) {
    const x = c.x, g = c.g;
    c.flat(33);
    for (let i = 0; i < 3; i++) {
      c.b.stone(x + 7 + i * 8, g - 1 - (i % 2), 1, 1 + (i % 2));
      c.b.coins(x + 6 + i * 8, g - 4, 3);
    }
    c.foe(x + 19, g);
    c.foe(x + 29, g);
  },
  // Five in a row: the levelled spear was made for this.
  fruitLine(c) {
    const x = c.x, g = c.g;
    c.flat(30);
    for (let i = 0; i < 4 + (c.n > 5 ? 1 : 0); i++) c.foe(x + 13 + i * 3, g);
    c.b.coins(x + 3, g - 1, 4, 2);
  },
  downHill(c) {
    const x = c.x, g = c.g;
    if (!c.fits(8)) return c.flat(12);
    c.ground(x, 6, g);
    for (let i = 0; i < 4; i++) {
      c.ground(x + 6 + i * 6, 6, g + 2 + i * 2);
      c.b.coins(x + 8 + i * 6, g + i * 2, 2);
      if (i % 2) c.foe(x + 9 + i * 6, g + 2 + i * 2);
    }
    c.x += 30;
    c.g = g + 8;
  },
  upHill(c) {
    const x = c.x, g = c.g;
    if (!c.fits(-6)) return c.flat(12);
    c.ground(x, 7, g);
    for (let i = 0; i < 3; i++) {
      c.ground(x + 7 + i * 7, 7, g - 2 - i * 2);
      c.b.coins(x + 8 + i * 7, g - 4 - i * 2, 2);
      c.foe(x + 11 + i * 7, g - 2 - i * 2);
    }
    c.x += 28;
    c.g = g - 6;
  },
  // Off a ramp, over the drop, down among them.
  rampLeap(c) {
    const x = c.x, g = c.g;
    if (!c.fits(4) || !c.fits(-2)) return c.flat(12);
    c.ground(x, 6, g);
    c.ground(x + 6, 6, g - 2);
    boost(c, x + 9, g - 2);
    c.b.coins(x + 13, g - 5, 3, 2);
    c.ground(x + 20, 15, g + 4);
    c.foe(x + 27, g + 4);
    c.foe(x + 31, g + 4);
    c.x += 35;
    c.g = g + 4;
  },
  // Under the beam at a slide.
  lowGate(c) {
    const x = c.x, g = c.g;
    c.flat(28);
    boost(c, x + 3, g);
    c.b.stone(x + 9, Math.max(0, g - 7), 5, Math.min(g - 1, 6));
    c.b.coins(x + 9, g - 1, 5);
    c.foe(x + 20, g);
    c.foe(x + 24, g);
  },
  // Shields, facing you. A full charge does not care.
  shieldRow(c) {
    const x = c.x, g = c.g;
    c.flat(30);
    boost(c, x + 5, g);
    const t = pick(c, 'coconut', 'blight_coconut');
    for (const dx of [16, 20]) c.foe(x + dx, g, t);
    c.foe(x + 25, g);
  },
  // A step up on foot; a Vault goes straight over, past the coins.
  vaultWall(c) {
    const x = c.x, g = c.g;
    if (!c.fits(-5)) return c.flat(12);
    c.ground(x, 12, g);
    c.b.platform(x + 8, g - 3, 3);
    c.ground(x + 12, 14, g - 5);
    c.b.coins(x + 10, g - 8, 3);
    c.foe(x + 18, g - 5);
    c.foe(x + 22, g - 5);
    c.x += 26;
    c.g = g - 5;
  },
  springRun(c) {
    const x = c.x, g = c.g;
    c.flat(30);
    c.b.spring(x + 6, g, 2);
    c.b.platform(x + 9, g - 6, 9);
    c.b.coins(x + 10, g - 8, 7);
    c.foe(x + 14, g - 6);
    c.foe(x + 17, g);
    c.foe(x + 24, g);
  },
  twinLane(c) {
    const x = c.x, g = c.g;
    c.flat(34);
    c.b.platform(x + 4, g - 3, 3).platform(x + 8, g - 5, 18);
    boost(c, x + 10, g - 5);
    boost(c, x + 9, g);
    c.b.coins(x + 13, g - 7, 4, 2);
    c.foe(x + 20, g - 5);
    c.foe(x + 18, g);
    c.foe(x + 23, g);
    c.foe(x + 30, g);
  },
  pitHop(c) {
    const x = c.x, g = c.g;
    c.ground(x, 7, g);
    for (let i = 0; i < 2; i++) { c.ground(x + 10 + i * 11, 8, g - i); c.b.coins(x + 7 + i * 11, g - 3 - i, 2); }
    c.ground(x + 32, 9, g);
    c.foe(x + 15, g);
    c.foe(x + 37, g);
    c.x += 41;
  },
  // Planks that hold for a runner, not for a walker.
  plankDash(c) {
    const x = c.x, g = c.g;
    c.ground(x, 8, g);
    boost(c, x + 4, g);
    c.b.crumble(x + 8, g, 12);
    c.b.coins(x + 9, g - 2, 5, 2);
    c.ground(x + 20, 11, g);
    c.foe(x + 26, g);
    c.x += 31;
  },
  tailwind(c) {
    const x = c.x, g = c.g;
    c.ground(x, 14, g);
    c.b.spawn('wind', x + 3, g - 1, { w: 24, h: 6, dir: 1, period: 240, on: 200, push: 0.9 });
    c.ground(x + 18, 15, g);
    c.b.coins(x + 14, g - 3, 3);
    c.foe(x + 9, g);
    c.foe(x + 24, g);
    c.foe(x + 28, g);
    c.x += 33;
  },
};

// ---------- set pieces ----------
const SIG = {
  // S-1: nothing but grass, wind and room to run.
  openPlain(c) {
    const x = c.x, g = c.g;
    c.flat(48);
    for (const [dx, v] of [[4, 0], [22, 1], [44, 0]]) c.deco('pennant', x + dx, g - 1, { v });
    boost(c, x + 8, g);
    boost(c, x + 26, g);
    c.b.coins(x + 11, g - 2, 6, 2);
    c.intro('boost', x + 6, 'BOOSTERS THROW YOU FORWARD');
    c.intro('charge', x + 24, 'HOLD SLASH TO LEVEL THE SPEAR, THEN RUN', 'HOLD SLASH TO LEVEL THE SPEAR, THEN RUN');
    for (const dx of [16, 19, 34, 37, 40]) c.foe(x + dx, g);
  },
  // S-2: rafts of ice-cold river, racing you to the far bank.
  racingRiver(c) {
    c.reach(5, 2);
    const x = c.x, g = c.g;
    c.ground(x, 8, g);
    boost(c, x + 5, g);
    c.ground(x + 8, 34, g + 2);
    c.tiles(x + 8, g + 1, 34, T.WATER, 1);
    c.ground(x + 17, 6, g);
    c.ground(x + 30, 6, g);
    boost(c, x + 19, g);
    c.deco('paddleWheel', x + 26, g + 1);
    c.b.coins(x + 10, g - 3, 3, 2).coins(x + 24, g - 3, 3, 2);
    c.foe(x + 21, g);
    c.foe(x + 33, g);
    c.ground(x + 42, 8, g);
    c.foe(x + 45, g);
    c.x += 50;
  },
  // S-3: in and out between the trunks, up and down.
  pineSlalom(c) {
    c.reach(8);
    const x = c.x, g = c.g;
    c.flat(44);
    [[7, 2], [16, 3], [25, 2], [34, 3]].forEach(([dx, h], i) => {
      c.b.stone(x + dx, g - h, 2, h);
      c.deco('bigPine', x + dx + 1, g - h - 1, { v: i % 2 });
      if (i < 3) c.b.platform(x + dx + 4, g - 5, 4).coins(x + dx + 4, g - 7, 4);
      c.foe(x + dx + 5, g);
    });
    c.foe(x + 21, g - 5);
  },
  // S-4: down one side of the canyon, off the arch, up the other.
  canyonLoop(c) {
    c.reach(6, 6);
    const x = c.x, g = c.g;
    c.ground(x, 7, g);
    c.ground(x + 7, 6, g + 3);
    c.ground(x + 13, 17, g + 6);
    boost(c, x + 15, g + 6);
    c.b.spring(x + 27, g + 6, 2);
    c.b.platform(x + 21, g + 1, 5);
    c.ground(x + 30, 6, g + 3);
    c.ground(x + 36, 10, g);
    c.deco('archRock', x + 20, g + 5);
    c.b.coins(x + 16, g + 4, 5, 2).coins(x + 22, g - 1, 3);
    c.foe(x + 20, g + 6);
    c.foe(x + 23, g + 6);
    c.foe(x + 33, g + 3);
    c.foe(x + 42, g);
    c.x += 46;
  },
  // S-5: a road of stone laid across the sea, and the storm over it.
  causeway(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.ground(x, 8, g);
    [[11, 7], [22, 7], [33, 7]].forEach(([dx, w], i) => {
      c.b.stone(x + dx, g - (i === 1 ? 2 : 0), w, 2);
      c.deco('stormLamp', x + dx + 1, g - 1 - (i === 1 ? 2 : 0), { v: i });
      c.b.coins(x + dx - 2, g - 4, 2);
      c.foe(x + dx + 4, g - (i === 1 ? 2 : 0));
    });
    boost(c, x + 5, g);
    c.b.spawn('faller', x + 10, g - 1, { skin: 'bolt', x1: x + 40, period: c.sigN ? 85 : 115 });
    c.ground(x + 43, 7, g);
    c.foe(x + 47, g);
    c.x += 50;
  },
  // S-6: jump from wagon to wagon while the caravan rolls.
  caravan(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.flat(50);
    for (let i = 0; i < 3; i++) {
      c.b.spawn('mover', x + 7 + i * 13, g - 4, { w: 6, dx: 3, period: 260, phase: i * 50, skin: 'wagon' });
      c.b.coins(x + 9 + i * 13, g - 7, 4);
      c.foe(x + 12 + i * 13, g);
    }
    boost(c, x + 3, g);
    c.deco('campFire', x + 5, g - 1);
    c.foe(x + 38, g);
    c.foe(x + 45, g);
  },
  // S-7: glass underfoot: fast, and in no mood to let you stop.
  glassDunes(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.ground(x, 6, g);
    [[6, 13, 0], [22, 9, -2], [34, 9, 0]].forEach(([dx, w, dy], i) => {
      c.ground(x + dx, w, g + dy);
      c.tiles(x + dx, g + dy, w, T.ICE, 1);
      c.deco('glassSpire', x + dx + 3, g + dy - 1, { v: i });
      c.b.coins(x + dx + 2, g + dy - 2, 4);
      c.foe(x + dx + 6, g + dy);
    });
    c.ground(x + 43, 7, g);
    c.foe(x + 46, g);
    c.x += 50;
  },
  // S-8: something large is coming down the pass behind you.
  stampede(c) {
    const x = c.x, g = c.g;
    c.flat(56);
    c.b.spawn('chaser', x + 2, g - 1, { skin: 'boulder', x1: x + 50, spd: 2.1 + c.sigN * 0.15, r: 18 });
    boost(c, x + 6, g);
    boost(c, x + 24, g);
    boost(c, x + 40, g);
    c.b.stone(x + 18, g - 1, 1, 1).stone(x + 35, g - 2, 1, 2);
    c.deco('logFence', x + 13, g - 1);
    c.deco('logFence', x + 46, g - 1, { v: 1 });
    c.b.coins(x + 9, g - 2, 4, 2).coins(x + 28, g - 2, 4, 2);
    c.foe(x + 29, g);
    c.foe(x + 45, g);
  },
  // S-9: a wall of shields across the whole road.
  shieldWall(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.flat(46);
    boost(c, x + 6, g);
    boost(c, x + 26, g);
    for (const [dx, v] of [[15, 0], [35, 1]]) c.deco('shieldStand', x + dx, g - 1, { v });
    c.b.platform(x + 12, g - 4, 7).platform(x + 32, g - 4, 7);
    c.b.coins(x + 13, g - 6, 5).coins(x + 33, g - 6, 5);
    for (const dx of [16, 19, 36, 39]) c.foe(x + dx, g, pick(c, 'coconut', 'blight_coconut'));
    c.foe(x + 15, g - 4);
    if (c.sigN) c.foe(x + 42, g, pick(c, 'coconut', 'blight_coconut'));
  },
  // S-10: the camp of the cavalry.
  warCamp(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.flat(46);
    c.deco('warTent', x + 8, g - 1);
    c.deco('warTent', x + 38, g - 1, { v: 1 });
    c.deco('cavalryFlag', x + 22, g - 1);
    c.b.spawn('room', x + 12, g - 1, { x1: x + 36, top: g - 8, bottom: g - 1, waves: [crew(c, 2 + c.sigN)] });
    c.b.stone(x + 12, g - 9, 25, 1);
    boost(c, x + 15, g);
    boost(c, x + 33, g, -1);
    c.b.coins(x + 18, g - 3, 5, 2);
    c.foe(x + 22, g);
    c.foe(x + 28, g);
  },
  // S-11: white to the edge of the world.
  saltFlats(c) {
    const x = c.x, g = c.g;
    c.flat(62);
    for (const dx of [6, 24, 42]) boost(c, x + dx, g);
    for (const [dx, v] of [[3, 0], [21, 1], [39, 0], [58, 1]]) c.deco('saltPile', x + dx, g - 1, { v });
    c.b.coins(x + 9, g - 2, 5, 2).coins(x + 27, g - 2, 5, 2).coins(x + 45, g - 2, 5, 2);
    for (const dx of [15, 18, 33, 36, 51, 54]) c.foe(x + dx, g);
  },
  // S-12: a pipe of rock that breathes one way.
  windTunnel(c) {
    c.reach(8);
    const x = c.x, g = c.g;
    c.ground(x, 14, g);
    c.ground(x + 19, 11, g);
    c.ground(x + 35, 11, g);
    c.b.stone(x + 3, g - 8, 40, 1);
    c.b.spawn('wind', x + 3, g - 1, { w: 40, h: 7, dir: 1, period: 260, on: 210, push: 0.95 });
    for (const dx of [8, 24, 40]) c.deco('windFan', x + dx, g - 1);
    c.b.coins(x + 14, g - 3, 4).coins(x + 30, g - 3, 4);
    c.foe(x + 10, g);
    c.foe(x + 23, g);
    c.foe(x + 27, g);
    c.foe(x + 41, g);
    c.x += 46;
  },
  // S-13: the islands breathe. Mind where you stand.
  whaleBacks(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.ground(x, 8, g);
    boost(c, x + 5, g);
    [[11, 0], [21, 30], [31, 60]].forEach(([dx, phase], i) => {
      c.b.spawn('mover', x + dx, g - 1, { w: 7, dy: 1, period: 240, phase, skin: 'whale' });
      c.b.coins(x + dx + 1, g - 5, 5);
    });
    c.ground(x + 41, 10, g);
    c.deco('whaleRib', x + 45, g - 1);
    c.foe(x + 44, g);
    c.foe(x + 48, g);
    c.x += 51;
  },
  // S-14: live rails. The boosters are not decoration.
  sparkRail(c) {
    c.reach(6);
    const x = c.x, g = c.g;
    c.ground(x, 10, g);
    boost(c, x + 5, g);
    c.b.stone(x + 18, g - 1, 12, 1);
    boost(c, x + 24, g - 1);
    c.b.stone(x + 38, g - 1, 4, 1);
    for (const dx of [2, 28]) c.deco('sparkCoil', x + dx, g - 1 - (dx > 9 ? 1 : 0));
    c.b.spawn('faller', x + 18, g - 2, { skin: 'spark', x1: x + 30, period: c.sigN ? 80 : 110 });
    c.b.coins(x + 12, g - 4, 3, 2).coins(x + 32, g - 4, 3, 2);
    c.foe(x + 21, g - 1);
    c.ground(x + 44, 9, g);
    c.foe(x + 48, g);
    c.foe(x + 51, g);
    c.x += 53;
  },
  // S-15: dune after dune, each one a ramp.
  duneJumps(c) {
    c.reach(6, 1);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    for (let i = 0; i < 3; i++) {
      const X = x + 5 + i * 16;
      c.ground(X, 3, g - 1);
      c.ground(X + 3, 3, g - 2);
      c.ground(X + 6, 3, g - 3);
      boost(c, X + 7, g - 3);
      c.ground(X + 9, 7, g);
      c.deco('duneGrass', X + 1, g - 2, { v: i });
      c.b.coins(X + 10, g - 5, 3);
      c.foe(X + 13, g);
    }
    c.ground(x + 53, 5, g);
    c.x += 58;
  },
  // S-16: carry the fire from post to post before the dark closes in.
  nightRelay(c) {
    c.reach(5);
    const x = c.x, g = c.g;
    c.ground(x, 15, g);
    c.ground(x + 19, 13, g - 1);
    c.ground(x + 36, 14, g);
    [3, 21, 40].forEach((dx, i) => { c.deco('relayTorch', x + dx, g - 1 - (i === 1 ? 1 : 0)); boost(c, x + dx + 5, g - (i === 1 ? 1 : 0)); });
    c.b.spawn('chaser', x + 2, g - 1, { skin: 'avalanche', x1: x + 44, spd: 1.8 + c.sigN * 0.15, r: 24 });
    c.b.coins(x + 15, g - 3, 4).coins(x + 32, g - 4, 4);
    c.foe(x + 13, g);
    c.foe(x + 29, g - 1);
    c.foe(x + 47, g);
    c.x += 50;
  },
  // S-17: curtains of light, and ledges that hang in them.
  auroraSteps(c) {
    c.reach(9);
    const x = c.x, g = c.g;
    c.ground(x, 9, g);
    boost(c, x + 5, g);
    [[13, -2], [23, -4], [33, -2]].forEach(([dx, dy], i) => {
      c.b.stone(x + dx, g + dy, 7, 1);
      c.deco('auroraPole', x + dx + 3, g + dy - 1, { v: i });
      c.b.coins(x + dx + 1, g + dy - 3, 5);
      c.foe(x + dx + 5, g + dy);
    });
    c.ground(x + 43, 9, g - 1);
    c.foe(x + 48, g - 1);
    c.x += 52;
    c.g = g - 1;
  },
  // S-18: four lanes, no railings.
  skyHighway(c) {
    c.reach(9);
    const x = c.x, g = c.g;
    c.ground(x, 8, g);
    c.b.stone(x + 12, g, 34, 2);
    c.b.platform(x + 12, g - 4, 15).platform(x + 30, g - 4, 14).platform(x + 20, g - 8, 18);
    for (const [dx, dy] of [[5, 0], [16, 0], [34, 0], [15, -4], [33, -4], [24, -8]]) boost(c, x + dx, g + dy);
    c.deco('skyGate', x + 29, g - 1);
    c.b.coins(x + 18, g - 6, 4, 2).coins(x + 26, g - 10, 5, 2).coins(x + 20, g - 2, 4, 2);
    c.foe(x + 22, g - 4);
    c.foe(x + 33, g - 8);
    c.foe(x + 28, g);
    c.foe(x + 40, g);
    c.foe(x + 40, g - 4);
    c.ground(x + 49, 8, g);
    c.x += 57;
  },
  // S-19: the eye of it. The quiet lasts as long as you keep moving.
  stormHeart(c) {
    c.reach(8, 2);
    const x = c.x, g = c.g;
    c.ground(x, 10, g);
    c.ground(x + 14, 9, g + 2);
    c.ground(x + 27, 9, g);
    c.ground(x + 40, 12, g + 2);
    for (const [dx, dy] of [[5, 0], [18, 2], [31, 0]]) boost(c, x + dx, g + dy);
    c.deco('stormEye', x + 22, g + 1);
    c.b.spawn('faller', x + 8, g - 1, { skin: 'bolt', x1: x + 44, period: c.sigN ? 62 : 80 });
    c.b.platform(x + 16, g - 3, 6);
    c.b.coins(x + 17, g - 5, 4).coins(x + 36, g - 3, 3);
    c.foe(x + 20, g + 2);
    c.foe(x + 19, g - 3);
    c.foe(x + 33, g);
    c.foe(x + 45, g + 2);
    c.foe(x + 49, g + 2);
    c.x += 52;
    c.g = g + 2;
  },
  // S-20: its own road, burnt into the hill by a thousand runs.
  beastRoad(c) {
    c.reach(7);
    const x = c.x, g = c.g;
    c.ground(x, 12, g);
    c.ground(x + 18, 12, g - 2);
    c.ground(x + 35, 15, g);
    for (const [dx, dy] of [[7, 0], [24, -2], [39, 0]]) boost(c, x + dx, g + dy);
    for (const [dx, dy, v] of [[3, 0, 0], [26, -2, 1], [47, 0, 0]]) c.deco('raijuShrine', x + dx, g + dy - 1, { v });
    c.b.spawn('faller', x + 14, g - 1, { skin: 'bolt', x1: x + 36, period: 90 });
    c.b.coins(x + 12, g - 4, 3, 2).coins(x + 30, g - 5, 3, 2);
    c.foe(x + 10, g);
    c.foe(x + 22, g - 2, pick(c, 'jackfruit', 'blight_melon'));
    c.foe(x + 27, g - 2);
    c.foe(x + 43, g);
    if (c.sigN) c.foe(x + 46, g);
    c.x += 50;
  },
};
export const PATH_SIGNATURES = SIG;

const ring = (x, g, w, boss, more = {}) => ({ gateX: x + 1, gateTop: 0, gateBottom: g - 1, triggerX: x + 4, x0: x + 1, x1: x + w, bossX: x + 26, bossY: g - 2, boss, ...more });
const ARENAS = {
  // Room to turn and come again, with a booster at each end.
  arena(c, def) {
    const x = c.x, g = c.g, W = 46;
    c.flat(W);
    c.b.platform(x + 11, g - 4, 5).platform(x + 32, g - 4, 5);
    boost(c, x + 6, g);
    boost(c, x + W - 6, g, -1);
    c.b.meta.arena = ring(x, g, W, def.captain);
  },
  jousting(c, def) {
    const x = c.x, g = c.g, W = 60;
    c.flat(W);
    c.b.platform(x + 14, g - 4, 6).platform(x + 41, g - 4, 6);
    boost(c, x + 6, g);
    boost(c, x + W - 6, g, -1);
    c.deco('cavalryFlag', x + 12, g - 1);
    c.deco('cavalryFlag', x + 49, g - 1);
    c.b.meta.arena = ring(x, g, W, def.captain, { bossX: x + 34 });
  },
  // Long enough to be a race.
  raceTrack(c, def) {
    const x = c.x, g = c.g, W = 120;
    c.flat(W);
    for (let i = 0; i < 6; i++) boost(c, x + 12 + i * 19, g, i % 2 ? -1 : 1);
    for (const dx of [18, 52, 86]) c.b.platform(x + dx, g - 4, 8).coins(x + dx + 1, g - 6, 6);
    for (const [dx, v] of [[9, 0], [60, 1], [111, 0]]) c.deco('raijuShrine', x + dx, g - 1, { v });
    c.b.meta.arena = ring(x, g, W, def.captain);
  },
};

// ---------- the twenty levels ----------
const L = (n, name, biome, music, shape, sig, captain, pool, look, kit, more = {}) => ({
  id: 'S-' + n, n, name, seed: 10000 + n * 163, biome, music: n % 3 === 1 || n === 20 ? 'lightning' : music, shape, sig, captain, pool, look, kit: kit.split(' '), fast: true, more: 3, secretKinds: ['secretVault', 'secretHigh'], ...more,
});
const levels = [
  L(1, 'Open Plain', 'orchard', 'orchard', 'road', 'openPlain', 'captain_nohara', { kiwi: 2, coconut: 1, fig: 1, cherry: 2 },
    { time: 'day', weather: 'leaves', mark: 'openHills', tint: '#8ac86a' }, 'boostRun fruitLine boostGap hurdles tailwind risers pack arch bumps', { introduce: ['boost', 'charge'], reward: [{ item: 'swiftness_boots', key: true }] }),
  L(2, 'Racing River', 'storm', 'storm', 'islands', 'racingRiver', 'captain_kyuryu', { lemon: 2, mango: 1, plum: 1 },
    { time: 'day', weather: 'spray', mark: 'riverBend', tint: '#5ab8d0' }, 'pitHop plankDash twinLane rampLeap upHill waterWade seaStacks cascade surfFight'),
  L(3, 'Pine Slalom', 'frost', 'frost', 'lanes', 'pineSlalom', 'captain_matsu', { snowpear: 2, plum: 2, blueberry: 1 },
    { time: 'dawn', weather: 'mist', mark: 'pineRidge', tint: '#7ab89a' }, 'lowGate hurdles springRun shieldRow boostRun poles iceRun stepStones yetiField'),
  L(4, 'Canyon Loop', 'caverns', 'caverns', 'valley', 'canyonLoop', 'captain_kyokoku', { kiwi: 2, durian: 1, jackfruit: 1, fig: 1 },
    { time: 'gold', weather: 'dust', mark: 'redCanyon', tint: '#d88a5a' }, 'downHill upHill rampLeap vaultWall fruitLine terraces cascade kiwiRun stalagSteps'),
  L(5, 'Storm Causeway', 'storm', 'storm', 'islands', 'causeway', 'captain_teichu', { lemon: 1, mango: 2, passionfruit: 1, starfruit: 1 },
    { time: 'dusk', weather: 'storm', mark: 'seaRoad', tint: '#4a6a9a' }, 'boostGap plankDash hurdles twinLane tailwind plankBridge zapBridge mangoStorm puddleShock'),
  L(6, 'Caravan Chase', 'molten', 'orchard', 'road', 'caravan', 'captain_kyaraban', { chili: 2, pomegranate: 1, banana: 2, coconut: 1 },
    { time: 'gold', weather: 'dust', mark: 'caravanLine', tint: '#e0a860' }, 'shieldRow springRun pitHop lowGate downHill chiliRush gap bananaTower stairsUp'),
  L(7, 'Glass Desert', 'molten', 'molten', 'peaks', 'glassDunes', 'captain_garasu', { starfruit: 2, durian: 1, dragonfruit: 1, chili: 1 },
    { time: 'day', weather: 'sparkle', mark: 'glassTowers', tint: '#c8d8a8' }, 'rampLeap boostRun vaultWall boostGap twinLane crystalHall durianField longStairs risers'),
  L(8, 'Stampede Pass', 'caverns', 'caverns', 'descent', 'stampede', 'captain_boso', { jackfruit: 2, watermelon: 1, kiwi: 2 },
    { time: 'dusk', weather: 'dust', mark: 'dustPass', tint: '#b87a5a' }, 'downHill hurdles fruitLine lowGate plankDash stairsDown bruteAlley jackCharge plunge'),
  L(9, 'Wall of Shields', 'orchard', 'keep', 'climb', 'shieldWall', 'captain_tate', { coconut: 3, blight_coconut: 1, starfruit: 1, cherry: 1 },
    { time: 'day', weather: 'goldLeaves', mark: 'shieldFort', tint: '#b8a078' }, 'shieldRow upHill vaultWall tailwind springRun knightYard stairsUp mantleSteps blightKnights'),
  L(10, 'The Pineapple Cavalry', 'orchard', 'keep', 'lanes', 'warCamp', 'pineapple_cavalry', { pineapple: 2, coconut: 1, pomegranate: 1, watermelon: 1 },
    { time: 'dusk', weather: 'embers', mark: 'cavalryHill', tint: '#e0963a' }, 'boostRun shieldRow pitHop fruitLine rampLeap gauntlet horde hillock watchtower',
    { arena: 'jousting', reward: [{ item: 'windrider_blade' }] }),
  L(11, 'Salt Flats', 'frost', 'frost', 'road', 'saltFlats', 'captain_shio', { snowpear: 1, plum: 2, starfruit: 2 },
    { time: 'day', weather: 'sparkle', mark: 'saltSun', tint: '#d8e4e8' }, 'twinLane boostGap downHill hurdles upHill frostRidge plumSlide crumbleIce gapFoe'),
  L(12, 'Tunnel of Wind', 'caverns', 'caverns', 'tunnel', 'windTunnel', 'captain_fuketsu', { kiwi: 2, blueberry: 2, durian: 1, fig: 1 },
    { time: 'night', weather: 'gale', mark: 'windMouths', tint: '#7a9ab8', dark: 0.2 }, 'tailwind lowGate pitHop boostRun plankDash slideTunnel batRoost collapseRun kiwiRun'),
  L(13, 'Whale-back Bay', 'storm', 'storm', 'islands', 'whaleBacks', 'captain_kujira', { lemon: 2, passionfruit: 2, plum: 1 },
    { time: 'gold', weather: 'spray', mark: 'whaleBay', tint: '#4aa8b8' }, 'springRun rampLeap boostGap shieldRow fruitLine ropeSwing seaStacks movingGap lemonLedge'),
  L(14, 'Rail of Sparks', 'molten', 'molten', 'peaks', 'sparkRail', 'captain_senro', { starfruit: 3, chili: 1, mango: 1 },
    { time: 'night', weather: 'embers', mark: 'sparkYard', tint: '#e8c84a' }, 'plankDash twinLane vaultWall hurdles downHill geyserRow starPerch terraces zapBridge'),
  L(15, 'Dune Jumps', 'molten', 'orchard', 'valley', 'duneJumps', 'captain_sakyu', { chili: 2, fig: 2, pomegranate: 1 },
    { time: 'dawn', weather: 'dust', mark: 'bigDunes', tint: '#e8b878' }, 'rampLeap upHill boostRun tailwind lowGate emberField figPatch hillock bomberRidge'),
  L(16, 'Night Relay', 'grove', 'grove', 'road', 'nightRelay', 'captain_yofuke', { blueberry: 1, blight_grape: 2, fig: 1, dragonfruit: 1 },
    { time: 'night', weather: 'none', mark: 'relayHills', tint: '#5a5a9a', dark: 0.3 }, 'boostGap fruitLine springRun shieldRow pitHop grapeRot vineFruit ravine grovePack'),
  L(17, 'Aurora Run', 'frost', 'frost', 'climb', 'auroraSteps', 'captain_hikari', { snowpear: 2, starfruit: 2, dragonfruit: 1 },
    { time: 'night', weather: 'aurora', mark: 'auroraSky', tint: '#6ad8b8' }, 'upHill vaultWall plankDash boostRun twinLane iceRun longStairs windFoe stairsUp'),
  L(18, 'Sky Highway', 'storm', 'heart', 'islands', 'skyHighway', 'captain_kumogakure', { mango: 2, dragonfruit: 1, starfruit: 1, passionfruit: 1 },
    { time: 'day', weather: 'gale', mark: 'skyLanes', tint: '#8ac0f0' }, 'hurdles tailwind rampLeap springRun downHill movingGap ropeChain gapPlatforms drakeSky'),
  L(19, 'Heart of the Storm', 'storm', 'storm', 'descent', 'stormHeart', 'captain_taifu', { passionfruit: 1, jackfruit: 1, mango: 2, blight_melon: 1 },
    { time: 'dusk', weather: 'storm', mark: 'stormWall', tint: '#4a4a8a', dark: 0.15 }, 'pitHop lowGate boostGap vaultWall shieldRow stairsDown mageLine plunge rotBrute'),
  L(20, 'The Raiju', 'caverns', 'heart', 'road', 'beastRoad', 'raiju', { starfruit: 1, jackfruit: 1, blight_melon: 1, blight_coconut: 2 },
    { time: 'night', weather: 'storm', mark: 'raijuPeak', tint: '#f0d84a' }, 'fruitLine twinLane upHill boostRun plankDash knightYard doubleGap driftRot ambush',
    { arena: 'raceTrack', reward: [{ item: 'raiju_blade' }] }),
];

const chunks = {};
for (const a of [ACT6, ACT5, ACT4, ACT3, ACT2, ACT1]) for (const k in a.chunks) chunks[k] = a.chunks[k];
const start = chunks.start;

export default {
  n: 7, id: 'spear', path: 'spear', name: 'Path of Lightning', biome: 'orchard', music: 'lightning',
  chunks: {
    ...chunks, ...KIT, ...SIG, ...ARENAS,
    // The boots lie by the first milestone, with a long road after them.
    start(c) {
      start(c);
      if (c.def.n !== 1) return;
      const x = c.x;
      c.flat(22);
      c.b.spawn('gift', x + 5, c.g - 1, { ability: 'swiftness', item: 'swiftness_boots' });
      c.deco('swiftShrine', x + 5, c.g - 1);
      c.b.sign(x + 9, c.g - 1, 'BOOTS OF SWIFTNESS: KEEP RUNNING, AND YOU RUN FASTER');
    },
    // A chest on a high shelf: jump with the spear levelled.
    secretVault(c) {
      const x = c.x, g = c.g;
      c.flat(20);
      if (c.fits(-6)) {
        c.b.platform(x + 9, g - 6, 6);
        c.chest(x + 12, g - 7, c.n >= 6 ? 'gold' : 'iron');
        c.b.coins(x + 9, g - 8, 2);
      } else c.chest(x + 12, g - 1, 'iron');
      c.intro('vault', x + 3, 'HOLD SLASH, THEN JUMP: VAULT');
      c.foe(x + 16, g);
    },
  },
  parkour: [...[ACT1, ACT2, ACT3, ACT4, ACT5, ACT6].flatMap((a) => a.parkour), 'boostGap', 'hurdles', 'downHill', 'upHill', 'rampLeap', 'lowGate', 'vaultWall', 'springRun', 'pitHop', 'plankDash'],
  combat: [],
  levels,
  // One Lightning Lychee a level, on the widest open ground before the middle.
  finish(out, def, spans, end) {
    let best = null;
    for (const s of spans) {
      const at = (s.x0 + s.x1) / 2 / end;
      if (at < 0.22 || at > 0.62 || s.g0 !== s.g1 || s.id.startsWith('secret') || s.id === 'shrine') continue;
      let run = 0;
      for (let x = s.x0; x < s.x1; x++) {
        const y = s.g0, open = out.tiles[y * out.w + x] === T.GROUND && out.tiles[(y - 1) * out.w + x] === T.EMPTY && out.tiles[(y - 2) * out.w + x] === T.EMPTY;
        run = open ? run + 1 : 0;
        const score = run - Math.abs(at - 0.4) * 20;
        if (run >= 6 && (!best || score > best.score)) best = { score, x: x - Math.floor(run / 2), y: y - 1 };
      }
    }
    if (best) out.spawn('lightning_lychee', best.x, best.y);
    out.meta.lychee = best && [best.x, best.y];
  },
};
