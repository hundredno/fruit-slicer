// Level registry: campaign levels are generated from act data (seeded, so a
// level's layout never changes); the M1 practice level stays for the Dojo.
import { LevelBuilder } from '../game/sim/level.js';
import { generateLevel } from '../game/sim/levelgen.js';
import { ACT1 } from './acts/act1.js';
import { ACT2 } from './acts/act2.js';
import { ACT3 } from './acts/act3.js';
import { ACT4 } from './acts/act4.js';
import { ACT5 } from './acts/act5.js';
import { ACT6 } from './acts/act6.js';
import { CARDS } from './levelCards.js';
import { PATHS, pathOfLevel, pathStub } from './paths.js';

export const ACTS = [ACT1, ACT2, ACT3, ACT4, ACT5, ACT6];
export const ACT_BY_N = { 1: ACT1, 2: ACT2, 3: ACT3, 4: ACT4, 5: ACT5, 6: ACT6 };

const LEVEL_DEFS = {};
for (const act of ACTS) for (const d of act.levels) LEVEL_DEFS[d.id] = { ...d, ...CARDS[d.id], act: act.n };

export function registerAct(act) {
  if (ACTS.includes(act)) return;
  ACTS.push(act);
  ACT_BY_N[act.n] = act;
  for (const d of act.levels) LEVEL_DEFS[d.id] = { ...d, ...CARDS[d.id], act: act.n };
}

// The road of a weapon: its twenty levels come in a file of their own, fetched
// when they are first needed (PATHS[id].load).
const PATH_ACTS = {};
export function registerPath(path) {
  PATH_ACTS[path.path] = path;
  for (const d of path.levels) LEVEL_DEFS[d.id] = { ...d, act: path.n, path: path.path };
}
export const pathReady = (id) => { const p = pathOfLevel(id); return !p || !!PATH_ACTS[p]; };
const loading = {};
export function loadPath(p) {
  if (PATH_ACTS[p]) return Promise.resolve(PATH_ACTS[p]);
  return (loading[p] = loading[p] || PATHS[p].load().then((m) => { registerPath(m.default); return m.default; }).catch((e) => { delete loading[p]; throw e; }));
}

// Before its road is loaded, a path level is known by its name only (stub).
export function levelDef(id) {
  return LEVEL_DEFS[id] || pathStub(id);
}
export function allLevelIds() {
  return ACTS.flatMap((a) => a.levels.map((d) => d.id));
}

const cache = new Map();
export function getLevel(id) {
  if (id === 'test' || id === 'practice') return buildTestLevel().build();
  if (!cache.has(id)) {
    const def = LEVEL_DEFS[id];
    if (!def) throw new Error('unknown level ' + id);
    cache.set(id, generateLevel(def, def.path ? PATH_ACTS[def.path] : ACT_BY_N[def.act]).build());
  }
  // a fresh copy each time (the world mutates tiles)
  const L = cache.get(id);
  return { ...L, tiles: L.tiles.slice(), spawns: L.spawns.map((s) => ({ ...s })) };
}

// M1 practice level: Orchard Road practice run mixing fruit combat with easy
// parkour and a Captain boss arena.
export function buildTestLevel() {
  const b = new LevelBuilder(270, 20);
  b.ground(0, 18, 15);
  b.ground(18, 12, 14);
  b.spawn('player', 3, 14);
  b.sign(6, 14, 'A/D MOVE - W OR SPACE JUMP', 'LEFT STICK MOVES - PUSH IT UP TO JUMP');
  b.sign(12, 14, 'CLICK TO SLICE TOWARD CURSOR', 'RIGHT STICK SLICES - TAP IT OR FLICK IT');
  b.spawn('apple', 23, 13);
  b.coins(24, 11, 3, 2);
  b.ground(33, 12, 14);
  b.spawn('apple', 38, 13);
  b.spawn('apple', 42, 13);
  b.sign(43, 13, 'HOP ACROSS THE BAMBOO');
  b.platform(46, 12, 3).coins(46, 11, 3);
  b.platform(51, 10, 3).coins(51, 9, 3);
  b.platform(56, 12, 3).coins(56, 11, 3);
  b.ground(61, 9, 14);
  b.ground(70, 10, 9);
  b.vine(69, 9, 5);
  b.sign(63, 13, 'HOLD W OR SPACE ON VINES TO CLIMB', 'PUSH UP ON VINES TO CLIMB');
  b.spawn('apple', 66, 13);
  b.coins(72, 8, 3, 2);
  b.ground(80, 31, 14);
  b.stone(88, 0, 8, 13);
  b.sign(83, 13, 'RUN + S TO SLIDE', 'RUN + PUSH DOWN TO SLIDE');
  b.coins(89, 13, 6);
  b.sign(98, 13, 'SHIFT PARRIES - HIT SHIELDS FROM BEHIND', 'PARRY BASHES - HIT SHIELDS FROM BEHIND');
  b.spawn('coconut', 104, 13);
  b.sign(108, 13, 'KEEP MOVING ON CRUMBLING PLANKS');
  b.crumble(111, 14, 12);
  b.ground(123, 8, 14);
  b.spawn('apple', 125, 13);
  b.sign(124, 13, 'BOUNCE ON SPRINGS');
  b.spring(128, 14, 2);
  b.ground(131, 12, 9);
  b.coins(133, 7, 3, 2);
  b.spawn('pineapple', 140, 8);
  b.ground(143, 13, 14);
  b.stone(147, 12, 3, 2);
  b.spawn('pineapple', 148, 11);
  b.sign(144, 13, 'JUMP OFF BARK WALLS - HOLD TOWARD A WALL TO CLIMB', 'JUMP OFF BARK WALLS TO CLIMB');
  b.bark(152, 0, 11);
  b.ground(155, 21, 7);
  b.bark(155, 7, 7);
  b.spawn('apple', 162, 6);
  b.spawn('apple', 168, 6);
  b.coins(158, 5, 4, 3);
  b.ground(176, 21, 14);
  b.sign(178, 13, 'BIG FRUIT: HIT HARD, JUMP THE CHARGE');
  b.spawn('watermelon', 190, 13);
  b.ground(197, 14, 12);
  b.spawn('checkpoint', 205, 11);
  b.coins(200, 10, 3);
  b.ground(211, 4, 12);
  b.ground(217, 19, 12);
  b.platform(221, 10, 3).spawn('pineapple', 222, 9);
  b.spawn('coconut', 227, 11);
  b.platform(230, 10, 3).spawn('pineapple', 231, 9);
  b.spawn('apple', 234, 11);
  b.ground(236, 34, 14);
  b.platform(244, 12, 4);
  b.platform(258, 12, 4);
  b.meta.arena = { gateX: 237, gateTop: 0, gateBottom: 13, triggerX: 240, x0: 237, x1: 270, bossX: 256, boss: 'captain_suika' };
  b.meta.name = 'Orchard Road - Practice';
  b.meta.id = 'test';
  return b;
}

export const LEVELS = new Proxy({}, { get: (_, id) => () => getLevel(String(id)) });
