import { describe, it, expect } from 'vitest';
import { canFuse, fuse, salvageValue, rollItem, rollDye } from '../src/game/sim/loot.js';
import { newSave, addItem, removeItems, equippedIds, equip, migrate } from '../src/core/save.js';
import { Rng } from '../src/core/rng.js';
import { ITEMS, itemsBy, STARTER_KATANA, STARTER_OUTFITS } from '../src/data/items.js';
import { DYES } from '../src/data/dyes.js';

describe('fusion and salvage (P6)', () => {
  const commons = itemsBy('blade', 'common').map((d) => d.id);
  it('fuses 3 of the same slot and rarity into the next rarity', () => {
    const ids = [commons[0], commons[1], commons[0]];
    expect(canFuse(ids)).toBe(true);
    const out = fuse(new Rng(5), ids);
    expect(ITEMS[out].slot).toBe('blade');
    expect(ITEMS[out].rarity).toBe('uncommon');
  });
  it('rejects mixed slots, wrong counts, epics and key items', () => {
    expect(canFuse([commons[0], commons[1]])).toBe(false);
    expect(canFuse([commons[0], commons[1], itemsBy('tsuba', 'common')[0].id])).toBe(false);
    const epics = itemsBy('blade', 'epic').map((d) => d.id);
    if (epics.length) expect(canFuse([epics[0], epics[0], epics[0]])).toBe(false);
    expect(canFuse(['dash_slice', 'dash_slice', 'dash_slice'])).toBe(false);
  });
  it('salvage pays by rarity and key items are worth nothing', () => {
    expect(salvageValue(commons[0])).toBe(5);
    expect(salvageValue('dash_slice')).toBe(0);
  });
});

describe('drops', () => {
  it('never drops key items or mythicals', () => {
    const rng = new Rng(42);
    for (let i = 0; i < 3000; i++) {
      const id = rollItem(rng, { luck: 0.5 });
      expect(id).toBeTruthy();
      const d = ITEMS[id];
      expect(d.drop).not.toBe(false);
      expect(d.rarity).not.toBe('mythical');
    }
  });
  it('respects minRarity', () => {
    const rng = new Rng(7);
    for (let i = 0; i < 300; i++) {
      const d = ITEMS[rollItem(rng, { minRarity: 'rare' })];
      expect(['rare', 'epic', 'legendary']).toContain(d.rarity);
    }
  });
  it('rolls valid dyes', () => {
    const rng = new Rng(3);
    for (let i = 0; i < 50; i++) expect(DYES[rollDye(rng)]).toBeTruthy();
  });
});

describe('save data', () => {
  const katana = Object.fromEntries(Object.entries(STARTER_KATANA).map(([s, ids]) => [s, ids[1]]));
  it('newSave equips the chosen starter katana and outfit', () => {
    const s = newSave({ name: 'KENJI', katana, outfit: STARTER_OUTFITS[1].items });
    const eq = equippedIds(s);
    expect(eq.blade).toBe(katana.blade);
    expect(eq.body).toBe(STARTER_OUTFITS[1].items.body);
    expect(s.inventory.length).toBe(10);
  });
  it('equip swaps the slot, removeItems unequips', () => {
    const s = newSave({ name: 'A', katana, outfit: STARTER_OUTFITS[0].items });
    const it = addItem(s, 'jade_blade');
    expect(equip(s, it.uid)).toBe(true);
    expect(equippedIds(s).blade).toBe('jade_blade');
    removeItems(s, [it.uid]);
    expect(equippedIds(s).blade).toBeUndefined();
  });
  it('migrate drops unknown items and rejects garbage', () => {
    const s = newSave({ name: 'A', katana, outfit: STARTER_OUTFITS[0].items });
    s.inventory.push({ uid: 999, id: 'not_a_real_item' });
    const m = migrate(JSON.parse(JSON.stringify(s)));
    expect(m.inventory.some((x) => x.id === 'not_a_real_item')).toBe(false);
    expect(migrate(null)).toBe(null);
    expect(migrate({ v: 1 })).toBe(null);
  });
});
