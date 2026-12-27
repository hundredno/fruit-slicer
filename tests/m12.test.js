// Milestone 12, the spear and the Path of Lightning: the faster you run the
// harder you hit, twenty long levels, two bosses, two sets, boots and a fruit
// that make you fast, and an ending for each road.
import { describe, it, expect, beforeAll } from 'vitest';
import { loadPath, getLevel, levelDef, allLevelIds } from '../src/data/levels.js';
import { pathIds, PATHS } from '../src/data/paths.js';
import { FRUITS } from '../src/data/fruits.js';
import { ITEMS, ITEM_LIST, KATANA_SLOTS, droppable } from '../src/data/items.js';
import { SETS, setFull } from '../src/data/sets.js';
import { BLOCKS } from '../src/data/acts/blocks.js';
import { combosFor, COMBOS } from '../src/data/combos.js';
import { weaponPart } from '../src/data/mace.js';
import { STRUCTURE } from '../src/game/sim/levelgen.js';
import { BOSS_AI, PATTERNS } from '../src/game/sim/boss.js';
import { MARKS } from '../src/game/render/landmarks.js';
import { DECOR, RIDES, WEATHER } from '../src/game/render/levelArt.js';
import { World } from '../src/game/sim/world.js';
import { computeStats } from '../src/game/sim/equipment.js';
import { speedMult, FULL_AT, LEVEL_AT } from '../src/game/sim/spear.js';
import { LevelBuilder, TS } from '../src/game/sim/level.js';
import { addDummy, holdDummies, lessonsFor } from '../src/game/scenes/dojo/lessons.js';
import { newSave, migrate } from '../src/core/save.js';
import { healthBars, chooseWeapon, startNewGamePlus, roadIds } from '../src/game/progress.js';
import { ACHIEVEMENTS } from '../src/game/achievements.js';
import { CUTSCENES } from '../src/data/cutscenes.js';

const IDS = pathIds('spear');
const GEAR = { blade: 'rotbane', tsuba: 'tsuba_bronze', tsuka: 'tsuka_silk', saya: 'saya_red', kashira: 'kashira_iron', charm: 'charm_bell', head: 'kasa', body: 'haori', legs: 'hakama', feet: 'tabi' };
const stats = (eq = GEAR, o = {}) => computeStats(eq, { weapon: 'spear', keys: ['swiftness'], ...o });
const still = { moveX: 0, moveY: 0, jump: false, jumpHeld: false, slash: false, slashHeld: false, aim: null, aimAngle: null, parry: false, parryHeld: false, special: false, specialCycle: 0, item: 0, interact: false };
function room({ st = stats(), at = 12, build = null } = {}) {
  const b = new LevelBuilder(160, 24);
  b.ground(0, 160, 20);
  if (build) build(b, 20);
  b.spawn('player', at, 19);
  b.meta = { name: '', id: 't', biome: 'orchard', secrets: 0 };
  const w = new World({ levelData: b.build(), stats: st, name: 'T', seed: 3, viewW: 427, viewH: 240, bars: 5 });
  w.stats.critChance = 0;
  return w;
}
const run = (w, n, f = {}) => { const ev = []; for (let i = 0; i < n; i++) { w.step({ ...still, ...(typeof f === 'function' ? f(i) : f) }); holdDummies(w); ev.push(...w.drainEvents()); } return ev; };
const moves = (w) => { const seen = new Set(); return { seen, look: () => { if (w.player.slash) seen.add(w.player.slash.move || 'thrust'); } }; };
let act;
beforeAll(async () => { act = await loadPath('spear'); });

describe('the faster you run', () => {
  it('x0.6 standing, x1 at a run, x1.4 in the boots, x1.9 as lightning', () => {
    expect([0, 1.9, 3.3, 5.1].map(speedMult)).toEqual([0.6, 1, 1.4, 1.9]);
    for (let v = 0; v < 8; v += 0.2) expect(speedMult(v + 0.2)).toBeGreaterThanOrEqual(speedMult(v));
  });
  it('really lands that way, and the katana does not care', () => {
    const hit = (fast, weapon = 'spear') => {
      const w = room({ st: stats(GEAR, { weapon }) }), p = w.player;
      addDummy(w, p.x + 24, p.y);
      run(w, 2);
      p.fast = fast;
      return run(w, 30, (i) => ({ slash: i === 0, aim: { x: p.x + 30, y: p.y - 8 } })).find((e) => e.type === 'hit').dmg;
    };
    expect(hit(5.1) / hit(0)).toBeGreaterThan(2.4);
    expect(hit(5.1, 'katana') / hit(0, 'katana')).toBeCloseTo(1, 1);
  });
  it('reaches about 60% further than the katana', () => {
    const r = stats().reachPx / stats(GEAR, { weapon: 'katana' }).reachPx;
    expect(r).toBeGreaterThan(1.5);
    expect(r).toBeLessThan(1.75);
  });
  it('held, it goes through a row of fruit; standing, it does not', () => {
    const row = (go) => {
      const w = room(), p = w.player;
      const ids = [9, 13, 17, 21].map((d) => addDummy(w, p.x + d * TS, p.y).id);
      const ev = run(w, 170, (i) => ({ slashHeld: true, moveX: go && i > FULL_AT ? 1 : 0 }));
      const hit = new Set(ev.filter((e) => e.type === 'lanceHit' || e.type === 'hit').map((e) => e.id).filter((x) => x != null));
      return ids.filter((x) => hit.has(x)).length;
    };
    expect(row(true)).toBeGreaterThanOrEqual(3);
    expect(row(false)).toBe(0);
  });
  it('a full charge at a run breaks a shield; a slow one is turned aside', () => {
    const at = (fast) => {
      const w = room(), p = w.player;
      const f = w.addFruit('coconut', p.x + 60, p.y);
      f.facing = -1; f.shield = true;
      p.chargeT = FULL_AT; p.facing = 1;
      let ev = [];
      for (let i = 0; i < 30 && !ev.some((e) => ['block', 'lanceHit'].includes(e.type)); i++) { p.vx = fast; p.fast = fast; f.x = p.x + 40; f.facing = -1; f.state = 'idle'; ev = ev.concat(run(w, 1, { slashHeld: true, moveX: 1 })); }
      return ev.some((e) => e.type === 'lanceHit');
    };
    expect(at(4)).toBe(true);
    expect(at(1.7)).toBe(false);
  });
});

describe('combos of its own', () => {
  it('are taught in the dojo, only to a spear', () => {
    const own = COMBOS.filter((c) => c.only === 'spear').map((c) => c.id);
    expect(own).toEqual(['lance', 'whirl', 'rush', 'vault']);
    expect(lessonsFor(true, 'spear').map((l) => l.id)).toEqual(expect.arrayContaining(own));
    expect(lessonsFor(true, 'spear').length).toBe(combosFor(true, 'spear').length);
    expect(combosFor(true, 'spear').some((c) => c.id === 'moon' || c.two)).toBe(false);
    for (const x of ['katana', 'mace']) expect(combosFor(true, x).some((c) => own.includes(c.id))).toBe(false);
  });
  it('Whirl: a second tap at once, not a slow one', () => {
    const go = (gap) => { const w = room(), m = moves(w); for (let i = 0; i < 90; i++) { run(w, 1, { slash: i === 4 || i === 4 + gap }); m.look(); } return m.seen.has('whirl'); };
    expect([12, 16, 20].some(go)).toBe(true);
    expect(go(60)).toBe(false);
  });
  it('Vault: jump with the spear levelled, not with a tap', () => {
    const go = (held) => { const w = room(); return run(w, 40, (i) => ({ slashHeld: i < held || (held > 1 && i < 30), slash: i === 0, jump: i === 24, jumpHeld: i >= 24 })).some((e) => e.type === 'vault'); };
    expect(go(30)).toBe(true);
    expect(go(1)).toBe(false);
  });
  it('Lance Rush: forward twice and hold; not from a hold, a tap or a run', () => {
    const go = (f) => { const w = room(); return run(w, 90, f).some((e) => e.type === 'rush'); };
    const twice = (i) => (i >= 2 && i < 6) || i >= 11 ? 1 : 0;
    expect(go((i) => ({ moveX: twice(i), slash: i === 14, slashHeld: i >= 14 }))).toBe(true);
    expect(go((i) => ({ moveX: twice(i), slash: i === 14 }))).toBe(false);
    expect(go((i) => ({ moveX: 1, slash: i === 30, slashHeld: i >= 30 }))).toBe(false);
    expect(go((i) => ({ slash: i === 14, slashHeld: i >= 14 }))).toBe(false);
  });
  it('Wall Cut leaves you on the wall you are climbing when you aim over it', () => {
    const go = (ax) => {
      const w = room({ build: (b, g) => b.fill(16, g - 6, 6, 6) }), p = w.player, g = 20 * TS;
      const f = w.addFruit('kiwi', p.x + 90, g - 6 * TS);
      Object.assign(p, { x: 16 * TS - 8, y: g - 5 * TS, grounded: false, wallJumpFrame: w.frame, wallAway: -1 });
      f.hp = 999;
      run(w, 2, { slash: true, aim: { x: p.x + ax, y: p.y - 20 } });
      return p.slash && p.slash.move;
    };
    expect(go(60)).not.toBe('wall');
    expect(go(-60)).toBe('wall');
  });
  it('a quick tap never levels the spear', () => {
    const w = room();
    expect(run(w, 200, (i) => ({ slash: i % 40 === 0, slashHeld: i % 40 < 6, moveX: 1 })).some((e) => e.type === 'levelled')).toBe(false);
    expect(LEVEL_AT).toBeGreaterThan(8);
  });
});

describe('speed', () => {
  const top = (keys, o = {}) => { const w = room({ st: stats(GEAR, { keys, ...o.st }) }); if (o.buff) w.addBuff(o.buff); let v = 0; for (let i = 0; i < 120; i++) { run(w, 1, { moveX: 1 }); v = Math.max(v, w.player.vx); } return v; };
  it('the boots work with any weapon, and are found at the start of S-1', () => {
    for (const weapon of ['katana', 'spear']) expect(top(['swiftness'], { st: { weapon } }) / top([], { st: { weapon } }), weapon).toBeGreaterThan(1.4);
    expect(ITEMS.swiftness_boots).toMatchObject({ key: true, drop: false, ability: 'swiftness' });
    const w = new World({ levelData: getLevel('S-1'), stats: stats(GEAR, { keys: [] }), name: 'T', seed: 3, viewW: 427, viewH: 240, bars: 5 });
    for (let i = 0; i < 500 && !w.hasKey('swiftness'); i++) w.step({ ...still, moveX: 1 });
    expect(w.hasKey('swiftness')).toBe(true);
  });
  it('buffs that promise speed give it (they did not before)', () => {
    const plain = top([]);
    expect(top([], { buff: 'lightning' }) / plain).toBeGreaterThan(1.3);
    const w = room();
    w.addBuff('lightning');
    expect(w.mods.speed).toBeGreaterThan(1);
    run(w, 8 * 60 + 5);
    expect([w.mods.speed, !!w.mods.bolt]).toEqual([1, false]);
  });
  it('a booster throws you the way it points; walking back over it does not', () => {
    const go = (dir) => { const w = room({ at: dir > 0 ? 12 : 30, build: (b, g) => b.spawn('booster', 20, g - 1, { dir: 1, w: 3 }) }); return run(w, 150, { moveX: dir }).some((e) => e.type === 'boost'); };
    expect(go(1)).toBe(true);
    expect(go(-1)).toBe(false);
  });
});

describe('twenty long levels', () => {
  it('are all there, named and numbered like the map says', () => {
    expect(act.levels.map((l) => l.id)).toEqual(IDS);
    expect(act.levels.map((l) => l.name)).toEqual(PATHS.spear.levels);
    const wide = IDS.map((id) => getLevel(id).w);
    expect(Math.min(...wide)).toBeGreaterThan(700);
  });
  it('have a signature, captain and landmark of their own', async () => {
    const others = [...(await loadPath('katana')).levels, ...(await loadPath('mace')).levels];
    for (const k of ['sig', 'captain']) expect(new Set(act.levels.map((l) => l[k])).size, k).toBe(20);
    const marks = new Set([...allLevelIds().map((id) => levelDef(id).look.mark), ...others.map((l) => l.look.mark)]);
    const caps = new Set([...allLevelIds().map((id) => levelDef(id).captain), ...others.map((l) => l.captain)]);
    act.levels.forEach((l, i) => {
      if (i) expect(l.shape, l.id).not.toBe(act.levels[i - 1].shape);
      expect(marks.has(l.look.mark), l.id).toBe(false);
      expect(caps.has(l.captain), l.id).toBe(false);
      marks.add(l.look.mark);
      expect(MARKS[l.look.mark], l.id).toBeTruthy();
      expect(l.look.weather in WEATHER, l.id).toBe(true);
      for (const b of l.kit) expect(act.chunks[b] || BLOCKS[b], l.id + ' ' + b).toBeTruthy();
      for (const f in l.pool) expect(FRUITS[f], l.id + ' ' + f).toBeTruthy();
      const d = FRUITS[l.captain];
      expect(BOSS_AI[d.ai], l.id).toBeTruthy();
      for (const k of [...(d.patterns || []), ...(d.phase2 || [])]) expect(PATTERNS[k], l.id + ' ' + k).toBeTruthy();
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
  it('one Lightning Lychee and some boosters in each; everything placed is drawn', () => {
    for (const id of IDS) {
      const s = getLevel(id).spawns;
      expect(s.filter((x) => x.type === 'lightning_lychee').length, id).toBe(1);
      expect(s.filter((x) => x.type === 'booster').length, id).toBeGreaterThan(2);
      for (const x of s) {
        if (x.type === 'decor') expect(DECOR[x.kind], id + ' ' + x.kind).toBeTruthy();
        if (['mover', 'ride', 'sinker'].includes(x.type) && x.skin) expect(RIDES[x.skin], id + ' ' + x.skin).toBeTruthy();
      }
    }
  });
  it('cutting the lychee makes you lightning', () => {
    const w = room(), f = w.addFruit('lightning_lychee', w.player.x + 30, w.player.y);
    w.killFruit(f, { player: true });
    run(w, 90, (i) => ({ moveX: i < 40 ? 1 : 0 }));
    expect(w.mods.bolt).toBe(true);
  });
});

describe('the two bosses', () => {
  const boss = (id) => {
    const w = new World({ levelData: getLevel(id), stats: stats(), name: 'T', seed: 3, viewW: 427, viewH: 240, bars: 5 }), a = w.arena;
    w.fruits = [];
    w.player.x = (a.x0 + 8) * TS;
    w.player.y = (a.gateBottom + 1) * TS;
    for (let i = 0; i < 400 && !w.bossActive; i++) { w.step(still); w.player.hp = w.player.maxHp; }
    expect(w.bossActive).toBe(true);
    w.player.hp = w.player.maxHp = 1e6;
    return w;
  };
  it('the Cavalry charges behind his shield, and lowers it after', () => {
    const w = boss('S-10'), f = w.boss, seen = {};
    for (let i = 0; i < 1500; i++) { w.step(still); (seen[f.state] ||= new Set()).add(!!f.shield); }
    expect([...seen.charge]).toEqual([true]);
    expect(seen.recover.has(false)).toBe(true);
  });
  it('the Raiju runs, comes back at you, and tires', () => {
    const w = boss('S-20'), f = w.boss, seen = new Set();
    let lo = f.x, hi = f.x;
    for (let i = 0; i < 2400; i++) { w.step(still); seen.add(f.state); lo = Math.min(lo, f.x); hi = Math.max(hi, f.x); }
    expect([...seen]).toEqual(expect.arrayContaining(['flee', 'dash-windup', 'dash', 'dizzy']));
    expect(hi - lo).toBeGreaterThan(50 * TS);
    expect(lo).toBeGreaterThan(w.arena.x0 * TS);
    expect(hi).toBeLessThan((w.arena.x1 + 1) * TS);
  });
});

describe('gear of the road', () => {
  it('fourteen new parts, two sets with powers of their own', () => {
    const parts = ITEM_LIST.filter((d) => d.road === 'spear');
    expect(parts).toHaveLength(14);
    for (const s of ['windrider', 'raiju']) expect(new Set(parts.filter((d) => d.set === s).map((d) => d.slot)).size).toBeGreaterThanOrEqual(setFull(s));
    expect([SETS.windrider.power, SETS.raiju.power]).toEqual(['spearRain', 'boltRider']);
    for (const r of ['katana', 'mace']) expect(droppable('blade', 'legendary', 99, r).some((d) => d.road === 'spear')).toBe(false);
  });
  it('every sword part becomes a spear part and keeps what it is', () => {
    for (const d of ITEM_LIST.filter((x) => KATANA_SLOTS.includes(x.slot))) {
      const m = weaponPart(d, 'spear');
      for (const k of ['id', 'rarity', 'set', 'ability', 'ability2', 'slot']) expect(m[k], d.id).toEqual(d[k]);
      expect(m.name, d.id).not.toMatch(/\b(Blade|Katana|Tsuba|Tsuka|Saya|Pommel|Sheath|Mace)\b/);
    }
  });
  it('Spear Rain and Bolt Rider hurt what is on screen', () => {
    for (const s of ['windrider', 'raiju']) {
      const eq = Object.fromEntries(ITEM_LIST.filter((d) => d.set === s && !d.key).map((d) => [d.slot, d.id]));
      const st = stats({ ...GEAR, ...eq }), w = room({ st }), p = w.player;
      addDummy(w, p.x + 40, p.y); addDummy(w, p.x + 90, p.y);
      w.selected = st.actives.indexOf(SETS[s].power);
      const ev = [...run(w, 2), ...run(w, 1, { special: true }), ...run(w, 120)];
      expect(ev.filter((e) => e.type === 'hit').length, s).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('three roads, three endings', () => {
  it('weapons change through New Game+, and what a road earned stays', () => {
    const s = newSave({ seed: 4 });
    const story = () => { for (const id of allLevelIds()) s.best[id] = { time: 9, starsMask: 1, stars: 1 }; s.flags['ended' + (s.ng || '')] = true; };
    for (const k of ['katana', 'mace', 'spear']) {
      story();
      const bars = healthBars(s);
      expect(chooseWeapon(s, k), k).toBe(true);
      expect(chooseWeapon(s, k === 'mace' ? 'spear' : 'mace'), k).toBe(false); // locked for this playthrough
      expect(roadIds(s).slice(-20)).toEqual(pathIds(k));
      for (const id of pathIds(k)) s.best[id] = { time: 9, starsMask: 1, stars: 1 };
      expect(healthBars(s)).toBe(bars + 1);
      s.flags['road_' + k] = true;
      startNewGamePlus(s);
      expect([s.weapon, s.path]).toEqual([k, null]); // the weapon goes with you from 1-1
      expect(migrate(JSON.parse(JSON.stringify(s))).weapon).toBe(k);
    }
    expect(['katana', 'mace', 'spear'].every((k) => s.flags['road_' + k])).toBe(true);
    expect(ACHIEVEMENTS.find((a) => a.id === 'road_all').test(s)).toBe(true);
  });
  it('each road ends in a scene of its own', () => {
    for (const k of ['katana_end', 'mace_end', 'spear_end']) expect(CUTSCENES[k], k).toBeTruthy();
  });
});
