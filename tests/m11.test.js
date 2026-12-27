// Milestone 11, the mace and the Path of the Falling Mountain: the harder you
// fall the harder you hit, twenty tall levels, two bosses, two sets, and the
// boots that make it possible.
import { describe, it, expect, beforeAll } from 'vitest';
import { loadPath, getLevel, levelDef, allLevelIds } from '../src/data/levels.js';
import { pathIds, PATHS } from '../src/data/paths.js';
import { FRUITS } from '../src/data/fruits.js';
import { ITEMS, ITEM_LIST, KATANA_SLOTS, droppable } from '../src/data/items.js';
import { SETS, setFull } from '../src/data/sets.js';
import { BLOCKS } from '../src/data/acts/blocks.js';
import { SHAPES } from '../src/data/levelCards.js';
import { combosFor, COMBOS } from '../src/data/combos.js';
import { weaponPart, partDef, slotName, setHeld } from '../src/data/mace.js';
import { STRUCTURE } from '../src/game/sim/levelgen.js';
import { BOSS_AI, PATTERNS } from '../src/game/sim/boss.js';
import { MARKS } from '../src/game/render/landmarks.js';
import { DECOR, RIDES, WEATHER } from '../src/game/render/levelArt.js';
import { World } from '../src/game/sim/world.js';
import { computeStats } from '../src/game/sim/equipment.js';
import { fallMult, dropCue } from '../src/game/sim/mace.js';
import { LevelBuilder, TS, T } from '../src/game/sim/level.js';
import { addDummy, holdDummies, lessonsFor } from '../src/game/scenes/dojo/lessons.js';
import { newSave, addItem, migrate, equip } from '../src/core/save.js';
import { healthBars, chooseWeapon, startNewGamePlus, roadIds } from '../src/game/progress.js';

const IDS = pathIds('mace');
const GEAR = { blade: 'rotbane', tsuba: 'tsuba_bronze', tsuka: 'tsuka_silk', saya: 'saya_red', kashira: 'kashira_iron', charm: 'charm_bell', head: 'kasa', body: 'haori', legs: 'hakama', feet: 'tabi' };
const HEAVY = { ...GEAR, head: 'titan_kabuto', body: 'titan_do', legs: 'titan_haidate', feet: 'iron_shod' };
const stats = (eq = GEAR, o = {}) => computeStats(eq, { weapon: 'mace', keys: ['cloudbreaker'], ...o });
const still = { moveX: 0, moveY: 0, jump: false, jumpHeld: false, slash: false, aim: null, aimAngle: null, parry: false, parryHeld: false, special: false, specialCycle: 0, item: 0, interact: false };
const world = (id, o = {}) => new World({ levelData: getLevel(id), stats: stats(), name: 'T', seed: 3, viewW: 427, viewH: 240, bars: 5, ...o });
// a bare floor under a tall sky
function room({ st = stats(), h = 40, build = null } = {}) {
  const b = new LevelBuilder(40, h);
  b.ground(0, 40, h - 4);
  if (build) build(b, h - 4);
  b.spawn('player', 12, h - 5);
  b.meta = { name: '', id: 't', biome: 'orchard', secrets: 0 };
  const w = new World({ levelData: b.build(), stats: st, name: 'T', seed: 3, viewW: 427, viewH: 240, bars: 5 });
  w.stats.critChance = 0;
  return w;
}
const run = (w, n, f = {}) => { const ev = []; for (let i = 0; i < n; i++) { w.step({ ...still, ...f }); holdDummies(w); ev.push(...w.drainEvents()); } return ev; };
// hit a straw apple with a plain slash after falling this many blocks
function hitFrom(blocks, st) {
  const w = room({ st }), p = w.player;
  addDummy(w, p.x + 14, p.y);
  if (blocks) { p.y -= blocks * TS; p.fallTop = p.y; p.grounded = false; p.vy = 0; }
  for (let i = 0; i < 200; i++) {
    const low = !blocks || w.fruits[0].y - p.y < 20;
    w.step({ ...still, slash: low && !p.slash, aim: { x: p.x + 20, y: p.y - 6 } });
    holdDummies(w);
    const hit = w.drainEvents().find((e) => e.type === 'hit');
    if (hit) return hit.dmg;
  }
  return 0;
}
let act;
beforeAll(async () => { act = await loadPath('mace'); });

describe('the harder you fall', () => {
  it('x0.7 standing, x2 from five blocks, x3.5 from ten', () => {
    expect(fallMult(0)).toBeCloseTo(0.7);
    expect(fallMult(5)).toBeCloseTo(2);
    expect(fallMult(10)).toBeCloseTo(3.5);
    expect(fallMult(30)).toBeCloseTo(3.5);
    for (let b = 0; b < 12; b++) expect(fallMult(b + 1)).toBeGreaterThanOrEqual(fallMult(b));
  });
  it('really lands that way', () => {
    const g = hitFrom(0), five = hitFrom(5), ten = hitFrom(10.5);
    expect(five / g).toBeGreaterThan(2.3);
    expect(ten / g).toBeGreaterThan(4);
    // the katana does not care
    const k = stats(GEAR, { weapon: 'katana' });
    expect(hitFrom(10, k) / hitFrom(0, k)).toBeLessThan(1.6);
  });
  it('swings about 45% slower than the katana', () => {
    expect(stats().aspdMult / stats(GEAR, { weapon: 'katana' }).aspdMult).toBeLessThan(0.62);
    expect(stats().aspdMult / stats(GEAR, { weapon: 'katana' }).aspdMult).toBeGreaterThan(0.45);
  });
  it('a good hit throws you back up', () => {
    const up = (held) => {
      const w = room(), p = w.player;
      addDummy(w, p.x, p.y);
      p.y -= 8 * TS; p.fallTop = p.y; p.grounded = false;
      let hit = false, top = 1e9;
      for (let i = 0; i < 160; i++) {
        w.step({ ...still, jumpHeld: held, moveY: 1, slash: !hit && i === 3 });
        holdDummies(w);
        if (w.drainEvents().some((e) => e.type === 'smash')) hit = true;
        if (hit) top = Math.min(top, p.y);
      }
      expect(hit).toBe(true);
      return (36 * TS - top) / TS;
    };
    expect(up(false)).toBeGreaterThan(4);
    expect(up(true)).toBeGreaterThan(5);
  });
  it('waiting above beats swinging from the ground, over the same time', () => {
    const fight = (air) => {
      const w = room(), p = w.player, f = addDummy(w, p.x + 18, p.y);
      let dmg = 0;
      for (let i = 0; i < 1200; i++) {
        const inp = { ...still };
        if (!air) Object.assign(inp, { slash: i % 4 === 0, aim: { x: f.x, y: f.y - 8 } });
        else {
          inp.moveX = Math.abs(f.x - p.x) > 4 ? Math.sign(f.x - p.x) : 0;
          if (p.grounded) inp.jump = i % 6 === 0;
          inp.jumpHeld = p.vy < 1;
          if (!p.grounded && p.vy > 1 && f.y - p.y > 50) { inp.moveY = 1; inp.slash = true; inp.jumpHeld = false; }
        }
        w.step(inp);
        holdDummies(w);
        for (const e of w.drainEvents()) if (e.type === 'hit') dmg += e.dmg;
      }
      return dmg;
    };
    const ground = fight(false), above = fight(true);
    expect(above / ground).toBeGreaterThan(1.7);
  });
  it('the mark shows where, and how hard', () => {
    const w = room(), p = w.player;
    run(w, 3);
    expect(dropCue(w)).toBe(null);
    const at = (b) => { p.y = 36 * TS - b * TS; p.fallTop = p.y; p.vy = 0; p.grounded = false; return dropCue(w); };
    expect([at(2).tier, at(4).tier, at(6).tier, at(12).tier]).toEqual([0, 1, 2, 3]);
    expect(at(6).y).toBe(36 * TS);
    const f = addDummy(w, p.x, 36 * TS);
    expect(at(8).fruit).toBe(f.id);
  });
});

describe('Cloudbreaker Boots', () => {
  const leap = (st, hold = 40) => {
    const w = room({ st }), p = w.player, y0 = p.y;
    let top = y0;
    run(w, 3);
    for (let i = 0; i < 120; i++) { w.step({ ...still, jump: i === 0, jumpHeld: i < hold }); top = Math.min(top, p.y); }
    return (y0 - top) / TS;
  };
  it('leap three times as high, and only when jump is held', () => {
    const plain = leap(stats(GEAR, { keys: [] }));
    expect(leap(stats()) / plain).toBeGreaterThan(2.4);
    expect(leap(stats(), 8)).toBeLessThan(plain + 0.5);
    expect(leap(stats(HEAVY))).toBeGreaterThan(7.9); // every wall is 7 at most
  });
  it('work from the bag, with any weapon', () => {
    const k = stats(GEAR, { weapon: 'katana' });
    expect(leap(k)).toBeGreaterThan(8);
    expect(ITEMS.cloudbreaker_boots).toMatchObject({ key: true, drop: false, ability: 'cloudbreaker' });
  });
  it('are found at the start of M-1', () => {
    const w = world('M-1', { stats: stats(GEAR, { keys: [] }) });
    expect(w.hasKey('cloudbreaker')).toBe(false);
    for (let i = 0; i < 400 && !w.hasKey('cloudbreaker'); i++) w.step({ ...still, moveX: 1 });
    expect(w.hasKey('cloudbreaker')).toBe(true);
    expect(levelDef('M-1').reward[0].item).toBe('cloudbreaker_boots');
  });
  it('never get you over a boss gate, in any level', () => {
    for (const id of [...allLevelIds(), ...IDS]) {
      const l = getLevel(id), a = l.meta.arena;
      if (!a) continue;
      const w = world(id);
      for (let ty = a.gateTop; ty <= a.gateBottom; ty++) w.level.set(a.gateX, ty, T.GATE);
      if (a.gateTop === 0) for (const y of [-1, -4, -20]) expect(w.level.tile(a.gateX, y), id).toBe(T.GATE);
      expect(a.gateTop, id).toBe(0);
    }
  });
});

describe('one part, two weapons', () => {
  it('every sword part becomes a mace part and keeps what it is', () => {
    for (const d of ITEM_LIST.filter((x) => KATANA_SLOTS.includes(x.slot))) {
      const m = weaponPart(d, 'mace');
      for (const k of ['id', 'rarity', 'set', 'ability', 'ability2', 'slot']) expect(m[k], d.id).toEqual(d[k]);
      expect(m.name, d.id).not.toMatch(/\b(Blade|Katana|Tsuba|Tsuka|Saya|Pommel|Sheath)\b/);
      if (d.slot === 'blade') expect(m.stats.dmg).toBeGreaterThan(d.stats.dmg);
    }
  });
  it('names follow the weapon you carry; armour does not change', () => {
    setHeld('mace');
    expect([slotName('blade'), slotName('saya'), slotName('head')]).toEqual(['Mace head', 'Back harness', slotName('head', 'katana')]);
    expect(partDef('haori')).toBe(ITEMS.haori);
    setHeld('katana');
    expect(partDef('iron_blade')).toBe(ITEMS.iron_blade);
  });
  it('the second sword stays on the back: stats and sets count, its combos do not', () => {
    const second = { blade: 'glacier_edge', tsuba: 'tsuba_iron' };
    const a = stats(), b = stats(GEAR, { second });
    expect(b.damage).toBeGreaterThan(a.damage);
    expect(b.second).toBe(null);
    expect(combosFor(true, 'mace').some((c) => c.two)).toBe(false);
  });
  it('three combos and lessons of its own', () => {
    const own = COMBOS.filter((c) => c.only === 'mace').map((c) => c.id);
    expect(own).toEqual(['drop', 'ring', 'upswing']);
    expect(lessonsFor(true, 'mace').map((l) => l.id)).toEqual(expect.arrayContaining(own));
    expect(lessonsFor(true, 'mace').length).toBe(combosFor(true, 'mace').length);
    expect(lessonsFor(true).some((l) => own.includes(l.id))).toBe(false);
  });
});

describe('twenty tall levels', () => {
  it('are all there, named and numbered like the map says', () => {
    expect(IDS[0]).toBe('M-1');
    expect(act.levels.map((l) => l.id)).toEqual(IDS);
    expect(act.levels.map((l) => l.name)).toEqual(PATHS.mace.levels);
  });
  it('have a signature, captain, landmark and shape of their own', async () => {
    const edge = await loadPath('katana');
    for (const k of ['sig', 'captain']) expect(new Set(act.levels.map((l) => l[k])).size, k).toBe(20);
    const marks = new Set([...allLevelIds().map((id) => levelDef(id).look.mark), ...edge.levels.map((l) => l.look.mark)]);
    act.levels.forEach((l, i) => {
      expect(SHAPES).toContain(l.shape);
      if (i) expect(l.shape, l.id).not.toBe(act.levels[i - 1].shape);
      expect(marks.has(l.look.mark), l.id).toBe(false);
      marks.add(l.look.mark);
      expect(MARKS[l.look.mark], l.id).toBeTruthy();
      expect(l.look.weather in WEATHER, l.id).toBe(true);
      expect(l.kit).toHaveLength(9);
      for (const b of l.kit) expect(act.chunks[b] || BLOCKS[b], l.id + ' ' + b).toBeTruthy();
      for (const f in l.pool) expect(FRUITS[f], l.id + ' ' + f).toBeTruthy();
      expect(getLevel(l.id).meta.seq).toContain(l.sig);
      expect(getLevel(l.id).meta.secrets, l.id).toBe(2);
    });
  });
  it('share at most half of their blocks with any other', () => {
    const built = act.levels.map((l) => [l.id, new Set(getLevel(l.id).meta.seq.filter((b) => !STRUCTURE.has(b)))]);
    built.forEach(([a, A], i) => built.slice(0, i).forEach(([b, B]) => {
      expect([...A].filter((x) => B.has(x)).length / Math.min(A.size, B.size), a + ' and ' + b).toBeLessThanOrEqual(0.5);
    }));
  });
  it('are tall: up to sixty blocks and more', () => {
    const h = act.levels.map((l) => getLevel(l.id).h);
    expect(Math.max(...h)).toBeGreaterThanOrEqual(60);
    expect(h.filter((x) => x >= 50).length).toBeGreaterThanOrEqual(10);
  });
  it('only use props and rides that are drawn, and moves that exist', () => {
    for (const id of IDS) for (const s of getLevel(id).spawns) {
      if (s.type === 'decor') expect(DECOR[s.kind], id + ' ' + s.kind).toBeTruthy();
      if (['mover', 'ride', 'sinker'].includes(s.type) && s.skin) expect(RIDES[s.skin], id + ' ' + s.skin).toBeTruthy();
    }
    for (const l of act.levels) {
      const d = FRUITS[l.captain];
      expect(BOSS_AI[d.ai], l.id).toBeTruthy();
      for (const k of [...(d.patterns || []), ...(d.phase2 || [])]) expect(PATTERNS[k], l.id + ' ' + k).toBeTruthy();
      if (d.minion) expect(FRUITS[d.minion], l.id).toBeTruthy();
    }
  });
});

describe('the two bosses', () => {
  const boss = (id) => {
    const w = world(id), a = w.arena;
    w.fruits = [];
    w.player.x = (a.x0 + 8) * TS;
    w.player.y = (a.gateBottom + 1) * TS;
    for (let i = 0; i < 400 && !w.bossActive; i++) { w.step(still); w.player.hp = w.player.maxHp; }
    expect(w.bossActive).toBe(true);
    w.player.hp = w.player.maxHp = 1e6;
    return w;
  };
  it('the Iron Durian shrugs off cuts until a real drop dents it', () => {
    const w = boss('M-10'), f = w.boss;
    const hit = () => w.damageFruit(f, 100, {});
    const hard = hit();
    f.iron = 0; f.softT = 100;
    expect(hit() / hard).toBeGreaterThan(3);
    for (let i = 0; i < 101; i++) w.step(still);
    expect(f.iron).toBe(1); // the plate closes again
    const p = w.player;
    p.x = f.x; p.y = f.y - f.r * 2 - 6 * TS; p.vy = 0; p.grounded = false; p.state = 'normal'; p.fallTop = p.y;
    f.state = 'dizzy'; f.t = 200;
    for (let i = 0; i < 60 && f.iron; i++) w.step({ ...still, moveY: 1, slash: i === 4 });
    expect(f.iron).toBe(0);
  });
  it('the Mountain King goes up two floors, then falls', () => {
    const w = boss('M-20'), f = w.boss, fl = w.arena.floors;
    expect(f.y).toBeCloseTo(fl[0] * TS, 0);
    for (const [k, floor, phase] of [[0.7, 1, 2], [0.45, 2, 3], [0.2, 0, 4]]) {
      f.hp = f.maxHp * k;
      for (let i = 0; i < 300 && !(f.phase === phase && f.state !== 'climb-air'); i++) w.step(still);
      expect(f.phase).toBe(phase);
      expect(Math.abs(f.y - fl[floor] * TS)).toBeLessThan(6);
    }
    expect(f.state).toBe('dizzy');
  });
});

describe('gear of the road', () => {
  it('fourteen new parts, two sets with powers of their own', () => {
    const parts = ITEM_LIST.filter((d) => d.road === 'mace');
    expect(parts).toHaveLength(14);
    for (const s of ['titan', 'thundermace']) {
      expect(new Set(parts.filter((d) => d.set === s).map((d) => d.slot)).size).toBeGreaterThanOrEqual(setFull(s));
      expect(SETS[s].act).toBe(7);
    }
    expect(SETS.titan.power).toBe('fallingMountain');
    expect(SETS.thundermace.power).toBe('skyquake');
  });
  it('each road only drops its own', () => {
    expect(droppable('blade', 'epic', 99, 'katana').some((d) => d.road === 'mace')).toBe(false);
    expect(droppable('blade', 'epic', 99, 'mace').some((d) => d.id === 'titan_blade')).toBe(true);
    expect(droppable('blade', 'epic', 99, 'mace').some((d) => d.road === 'katana')).toBe(false);
  });
  it('Falling Mountain and Skyquake hurt what is on screen', () => {
    for (const s of ['titan', 'thundermace']) {
      const eq = Object.fromEntries(ITEM_LIST.filter((d) => d.set === s && !d.key).map((d) => [d.slot, d.id]));
      const st = stats({ ...GEAR, ...eq });
      expect(st.actives).toContain(SETS[s].power);
      const w = room({ st }), p = w.player;
      const a = addDummy(w, p.x + 40, p.y), b = addDummy(w, p.x + 90, p.y);
      void a; void b;
      w.selected = st.actives.indexOf(SETS[s].power);
      const ev = [...run(w, 2), ...run(w, 1, { special: true }), ...run(w, 120)];
      expect(ev.filter((e) => e.type === 'hit').length, s).toBeGreaterThanOrEqual(2);
      expect(ev.some((e) => e.type === 'setHit' && e.id === SETS[s].power), s).toBe(true);
    }
  });
});

describe('the choice', () => {
  const done = () => {
    const s = newSave({ seed: 4 });
    for (const id of allLevelIds()) s.best[id] = { time: 9, starsMask: 1, stars: 1 };
    s.flags.ended = true;
    return s;
  };
  it('melts the katana down without losing a thing, and goes with you into New Game+', () => {
    const s = done();
    const it0 = addItem(s, 'magma_edge');
    equip(s, it0.uid);
    const bag = JSON.stringify(s.inventory);
    expect(chooseWeapon(s, 'mace')).toBe(true);
    expect(s.weapon).toBe('mace');
    expect(JSON.stringify(s.inventory)).toBe(bag);
    expect(roadIds(s)).toContain('M-20');
    const m = migrate(JSON.parse(JSON.stringify(s)));
    expect([m.weapon, m.path.id]).toEqual(['mace', 'mace']);
    startNewGamePlus(s);
    expect([s.weapon, s.path]).toEqual(['mace', null]);
    expect(s.inventory.length).toBeGreaterThanOrEqual(JSON.parse(bag).length);
  });
  it('finishing the road gives a health bar', () => {
    const s = done();
    chooseWeapon(s, 'mace');
    const n = healthBars(s);
    for (const id of IDS) s.best[id] = { time: 9, starsMask: 1, stars: 1 };
    expect(healthBars(s)).toBe(n + 1);
  });
});

describe('how fruit falls apart', () => {
  const kill = (weapon, opts) => {
    const w = room({ st: stats(GEAR, { weapon }) });
    const f = w.addFruit('watermelon', w.player.x + 30, w.player.y);
    w.drainEvents();
    w.killFruit(f, opts);
    return w.drainEvents().find((e) => e.type === 'kill').smash;
  };
  const cut = { angle: 0, offset: 0 };
  it('a mace smashes it, a katana slices it', () => {
    expect(kill('mace', { player: true, cut })).toBe(true);
    expect(kill('katana', { player: true, cut })).toBe(false);
    expect(kill('katana', {})).toBe(false);
    // a mace out of the sky smashes whatever you carry; a power that cuts still cuts
    expect(kill('katana', { power: 'fallingMountain', cut })).toBe(true);
    expect(kill('mace', { power: 'thousandCuts', cut })).toBe(false);
  });
});
