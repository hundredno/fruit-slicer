import { describe, it, expect } from 'vitest';
import { computeStats, damageTaken, weightClass } from '../src/game/sim/equipment.js';
import { STARTER_KATANA, STARTER_OUTFITS, ITEMS, ITEM_LIST, SLOTS } from '../src/data/items.js';
import { ABILITIES } from '../src/data/abilities.js';
import { SETS } from '../src/data/sets.js';

const katana = (k = 0) => Object.fromEntries(Object.entries(STARTER_KATANA).map(([s, ids]) => [s, ids[k]]));

describe('item data', () => {
  it('every item has a valid slot, rarity colours and known ability/set', () => {
    for (const d of ITEM_LIST) {
      expect(SLOTS).toContain(d.slot);
      expect(d.colors && d.colors.p).toBeTruthy();
      if (d.ability) expect(ABILITIES[d.ability]).toBeTruthy();
      if (d.set) expect(SETS[d.set]).toBeTruthy();
    }
  });
  it('legendary items carry an ability (spec: legendary+ adds special abilities)', () => {
    for (const d of ITEM_LIST.filter((x) => x.rarity === 'legendary' || x.rarity === 'mythical')) expect(d.ability).toBeTruthy();
  });
  it('starter picks are all commons and exist', () => {
    for (const ids of Object.values(STARTER_KATANA)) for (const id of ids) expect(ITEMS[id].rarity).toBe('common');
    for (const o of STARTER_OUTFITS) for (const id of Object.values(o.items)) expect(ITEMS[id]).toBeTruthy();
  });
});

describe('computeStats', () => {
  it('starter iron blade gives base damage and reach', () => {
    const s = computeStats({ ...katana(0), ...STARTER_OUTFITS[0].items });
    expect(s.damage).toBe(10);
    expect(s.reachPx).toBe(38);
    expect(s.weightClass).toBe('light');
    expect(s.moveMult).toBeGreaterThan(1);
  });
  it('weight classes follow the thresholds', () => {
    expect(weightClass(6)).toBe('light');
    expect(weightClass(7)).toBe('medium');
    expect(weightClass(10)).toBe('heavy');
  });
  it('heavy armour slows you, lowers jumps and prevents flinching', () => {
    const heavy = computeStats({ ...katana(0), head: 'iron_kabuto', body: 'lamellar_do', legs: 'iron_haidate', feet: 'kogake' });
    expect(heavy.weight).toBe(12);
    expect(heavy.weightClass).toBe('heavy');
    expect(heavy.moveMult).toBeLessThan(1);
    expect(heavy.jumpHeightMult).toBeLessThan(1);
    expect(heavy.noFlinch).toBe(true);
  });
  it('set bonuses apply at 2 pieces', () => {
    const crane = ITEM_LIST.filter((d) => d.set === 'crane').slice(0, 2);
    expect(crane.length).toBe(2);
    const eq = { ...katana(0) };
    for (const d of crane) eq[d.slot] = d.id;
    const s = computeStats(eq);
    expect(s.sets.crane).toBe(2);
    expect(s.setBonuses.some((b) => b.set === 'crane' && b.n === 2)).toBe(true);
  });
  it('collects actives and passives from equipped legendaries', () => {
    const s = computeStats({ ...katana(0), tsuka: 'dash_slice', blade: 'moonfrost' });
    expect(s.actives).toContain('dashSlice');
    expect(s.passives).toContain('frostEdge');
  });
});

describe('damageTaken', () => {
  it('armour reduction R = A/(A+100) is capped at 60%', () => {
    const s = computeStats({ ...katana(0) });
    s.dr = Math.min(0.6, 10000 / 10100);
    expect(damageTaken(100, s)).toBe(40);
  });
  it('element resistance stacks after armour and never goes below 1', () => {
    const s = computeStats({ ...katana(0) });
    s.res.fire = 0.5;
    expect(damageTaken(20, s, { el: 'fire' })).toBe(Math.round(20 * (1 - s.dr) * 0.5));
    expect(damageTaken(0.1, s)).toBe(1);
  });
});

describe('key bindings', async () => {
  const { DEFAULT_BINDINGS } = await import('../src/core/settings.js');
  it('W and Space both jump and climb (by request)', () => {
    for (const k of ['KeyW', 'Space']) for (const a of ['jump', 'up']) expect(DEFAULT_BINDINGS[a]).toContain(k);
  });
  it('no other key drives two movement actions', () => {
    const seen = new Map();
    for (const a of ['left', 'right', 'down', 'jump']) {
      for (const k of DEFAULT_BINDINGS[a]) {
        expect(seen.get(k), `${k} bound to ${seen.get(k)} and ${a}`).toBeUndefined();
        seen.set(k, a);
      }
    }
  });
});
