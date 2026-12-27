// Drops, fusion and salvage (pure).
import { ITEMS, droppable, SLOTS } from '../../data/items.js';
import { RARITIES, DROP_WEIGHTS, SALVAGE } from '../../data/rarity.js';
import { DYE_IDS } from '../../data/dyes.js';

export function rollRarity(rng, luck = 0, minRarity = 'common') {
  const minI = RARITIES.indexOf(minRarity);
  const entries = Object.entries(DROP_WEIGHTS)
    .filter(([r]) => RARITIES.indexOf(r) >= minI)
    .map(([r, w]) => [r, r === 'common' ? w : w * (1 + luck * 2)]);
  return rng.weighted(entries);
}

export function rollItem(rng, { luck = 0, minRarity = 'common', slot = null, act = 99, road = null } = {}) {
  for (let tries = 0; tries < 8; tries++) {
    const rarity = rollRarity(rng, luck, minRarity);
    const s = slot || rng.pick(SLOTS);
    const pool = droppable(s, rarity, act, road);
    if (pool.length) return rng.pick(pool).id;
  }
  return null;
}

export function rollDye(rng) {
  return rng.pick(DYE_IDS);
}

export function salvageValue(id) {
  const d = ITEMS[id];
  if (!d || d.key) return 0;
  return SALVAGE[d.rarity] || 0;
}

// Fusion (P6): 3 items of the same slot and rarity -> 1 random item of that slot
// at the next rarity, capped at Epic so Legendary/Mythical stay special.
export function canFuse(ids) {
  if (ids.length !== 3) return false;
  const defs = ids.map((id) => ITEMS[id]);
  if (defs.some((d) => !d || d.key)) return false;
  const { slot, rarity } = defs[0];
  if (!defs.every((d) => d.slot === slot && d.rarity === rarity)) return false;
  return RARITIES.indexOf(rarity) < RARITIES.indexOf('epic');
}
export function fuse(rng, ids) {
  if (!canFuse(ids)) return null;
  const d = ITEMS[ids[0]];
  const next = RARITIES[RARITIES.indexOf(d.rarity) + 1];
  const pool = droppable(d.slot, next, 99, d.road || 'none');
  return pool.length ? rng.pick(pool).id : null;
}
