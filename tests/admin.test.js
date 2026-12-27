import { describe, it, expect } from 'vitest';
import { newSave, migrate, equippedIds, secondIds } from '../src/core/save.js';
import { STARTER_KATANA, STARTER_OUTFITS, ITEMS } from '../src/data/items.js';
import { SETS } from '../src/data/sets.js';
import { World } from '../src/game/sim/world.js';
import { getLevel } from '../src/data/levels.js';
import { computeStats } from '../src/game/sim/equipment.js';
import { emptyFrame } from '../src/core/input.js';
import { nextLevel, healthBars, levelState } from '../src/game/progress.js';
import * as T from '../src/game/adminTools.js';

const outfit = (id) => STARTER_OUTFITS.find((o) => o.id === id);
const make = (name, o = 'ronin', k = 0) => newSave({ name, outfit: outfit(o).items, outfitId: o, katana: Object.fromEntries(Object.entries(STARTER_KATANA).map(([s, ids]) => [s, ids[k]])), seed: 5 });
const world = (id, cheat = {}, eq = {}) => new World({ levelData: getLevel(id), stats: computeStats({ blade: 'iron_blade', ...eq }), name: 'T', seed: 3, viewW: 480, viewH: 270, cheat });
const run = (w, n, f = {}) => { for (let i = 0; i < n; i++) { w.step({ ...emptyFrame(), ...f }); w.drainEvents(); } };

describe('who gets the test panel', () => {
  it('AdminFS123 in the Ronin outfit, whatever the katana and however it is typed', () => {
    for (const k of [0, 1, 2]) expect(make('ADMINFS123', 'ronin', k).admin).toBe(true);
    expect(make('AdminFS123').admin).toBe(true);
  });
  it('nobody else', () => {
    expect(make('ADMINFS123', 'wanderer').admin).toBe(false);
    expect(make('ADMINFS123', 'ashigaru').admin).toBe(false);
    expect(make('ADMINFS124').admin).toBe(false);
  });
  it('keeps it through export and import', () => {
    expect(migrate(JSON.parse(JSON.stringify(make('ADMINFS123')))).admin).toBe(true);
  });
});

describe('levels', () => {
  it('clears the next one, then the next five, with their rewards', () => {
    const s = make('ADMINFS123');
    expect(T.clearNext(s, 1)).toEqual(['1-1']);
    expect(T.clearNext(s, 5)).toEqual(['1-2', '1-3', '1-4', '1-5', '1-6']);
    expect(nextLevel(s)).toBe('1-7');
    expect(s.flags.shop).toBe(true);
    T.clearUpTo(s, '3-1');
    expect(nextLevel(s)).toBe('3-1');
    expect(levelState(s, '3-1')).toBe('next');
    expect(healthBars(s)).toBe(3);
    expect(s.second).toBeTruthy(); // the Act 2 boss's gift came along
  });
  it('stops at the choice of weapon, and a reset starts over', () => {
    const s = make('ADMINFS123');
    expect(T.clearNext(s, 500).length).toBe(80);
    expect(T.clearNext(s, 1)).toEqual([]);
    expect(T.finishStory(s)).toBe(true);
    T.resetProgress(s);
    expect(nextLevel(s)).toBe('1-1');
  });
});

describe('items', () => {
  it('gives and wears any item, on either sword', () => {
    const s = make('ADMINFS123');
    for (const id in ITEMS) expect(T.give(s, id), id).toBeTruthy();
    T.give(s, 'mythic_blade', 'first');
    expect(equippedIds(s).blade).toBe('mythic_blade');
    T.give(s, 'mythic_tsuba', 'second');
    expect(secondIds(s).tsuba).toBe('mythic_tsuba');
  });
  it('every set, worn, is complete', () => {
    for (const id in SETS) {
      const s = make('ADMINFS123');
      T.giveSet(s, id);
      expect(computeStats(equippedIds(s)).fullSets, id).toContain(id);
    }
  });
});

describe('in a level', () => {
  it('one tap kills whatever it hits; god mode takes no damage; no cooldowns', () => {
    const w = world('6-8', { oneTap: true, god: true, noCd: true });
    const f = w.fruits.find((o) => !o.boss);
    w.damageFruit(f, 1, {});
    expect(f.dead).toBe(true);
    expect(w.damagePlayer(50)).toBe(false);
    w.pitFall();
    expect(w.player.hp).toBe(w.player.maxHp);
    w.cheat = {};
    w.player.inv = 0;
    expect(w.damagePlayer(5)).not.toBe(false);
  });
  it('kills the boss from anywhere in the level, and the level clears', () => {
    for (const id of ['1-1', '2-15', '4-12', '6-10']) {
      const w = world(id);
      expect(T.killBoss(w), id).toBe('coming');
      run(w, 5);
      expect(T.killBoss(w), id).toBe('killed');
      run(w, 420);
      expect(w.state, id).toBe('cleared');
    }
  });
  it('flies through walls and over pits, freezes fruit, spawns fruit, finds shrines', () => {
    const w = world('1-5', { fly: true, freeze: true });
    const x = w.player.x;
    run(w, 200, { moveX: 1 });
    expect(w.player.x).toBeGreaterThan(x + 700);
    const n = w.fruits.length;
    T.spawn(w, 'chili', 5);
    expect(w.fruits.length).toBe(n + 5);
    const f = w.fruits.at(-1), at = [f.x, f.y];
    run(w, 30);
    expect([f.x, f.y]).toEqual(at);
    w.cheat = {};
    expect(T.nextShrine(w)).toBe(true);
    run(w, 30);
    expect(w.player.grounded).toBe(true);
    expect(T.winLevel(w)).toBe(true);
  });
});
