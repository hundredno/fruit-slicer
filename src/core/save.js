// Versioned save data with migrations, 3 slots and export/import (P13).
// Each slot is its own localStorage key; a save code is base64 JSON plus a
// checksum so progress can move between the site, the PWA and the offline file.
import { readJSON, writeJSON, remove } from './storage.js';
import { hashStr } from './rng.js';
import { ITEMS, SLOTS } from '../data/items.js';

export const SAVE_VERSION = 3;
export const SLOT_COUNT = 3;
const key = (slot) => `fruitslicer.save.${slot}`;
const LAST = 'fruitslicer.lastSlot';

export const DEFAULT_QUICK = ['sushi_salmon', 'ramen', 'smoke_bomb', 'tamago'];

function blankFields() {
  return {
    difficulty: 'normal',
    food: { sushi_salmon: 2, ramen: 1, smoke_bomb: 1 },
    quick: DEFAULT_QUICK.slice(),
    flags: {},
    best: {},
    map: null,
    chests: {},
    baskets: {},
    shop: null,
    quests: {},
    seen: {},
    starRewards: [],
    pedia: {},
    ach: {},
    dojo: { best: 0, daily: {} },
    ng: 0, // New Game+ cycle (0 = first road)
  };
}

export function newSave({ name = 'Ronin', katana = {}, outfit = {}, difficulty = 'normal', seed } = {}) {
  const s = {
    v: SAVE_VERSION,
    name,
    created: Date.now(),
    seed: (seed ?? Math.floor(Math.random() * 0x7fffffff)) >>> 0,
    gold: 0,
    nextUid: 1,
    inventory: [],
    equipped: {},
    dyes: {},
    stats: { kills: 0, levelsCleared: 0, perfectParries: 0, bestCombo: 0, playTime: 0, killsBy: {}, chests: 0, deaths: 0, perfectCuts: 0, multiCuts: 0, abilities: 0, gearFound: 0, fused: 0, salvaged: 0, foodEaten: 0 },
    ...blankFields(),
    difficulty,
  };
  for (const slot of SLOTS) {
    const id = katana[slot] || outfit[slot];
    if (id && ITEMS[id]) {
      const it = addItem(s, id);
      s.equipped[slot] = it.uid;
    }
  }
  return s;
}

export function addItem(save, id, extra = {}) {
  const it = { uid: save.nextUid++, id, ...extra };
  save.inventory.push(it);
  return it;
}

export function removeItems(save, uids) {
  const set = new Set(uids);
  save.inventory = save.inventory.filter((it) => !set.has(it.uid));
  for (const slot in save.equipped) if (set.has(save.equipped[slot])) delete save.equipped[slot];
}

export function itemByUid(save, uid) {
  return save.inventory.find((it) => it.uid === uid) || null;
}

export function equippedIds(save) {
  const out = {};
  for (const slot of SLOTS) {
    const it = itemByUid(save, save.equipped[slot]);
    if (it) out[slot] = it.id;
  }
  return out;
}
export function equippedDyes(save) {
  const out = {};
  for (const slot of SLOTS) {
    const it = itemByUid(save, save.equipped[slot]);
    if (it && it.dye) out[slot] = it.dye;
  }
  return out;
}

export function equip(save, uid) {
  const it = itemByUid(save, uid);
  if (!it) return false;
  const def = ITEMS[it.id];
  if (!def) return false;
  save.equipped[def.slot] = uid;
  return true;
}

export function ownsItem(save, id) {
  return !!save && save.inventory.some((it) => it.id === id);
}

// Campaign levels are keyed "act-n" (e.g. "1-4"); anything else (the old
// practice level) doesn't count towards unlocks.
export const isCampaignLevel = (id) => /^\d+-\d+$/.test(id);

export function countCleared(save) {
  return Object.keys(save.best || {}).filter(isCampaignLevel).length;
}

const MIGRATIONS = {
  // v1 (M0-M2: single slot, camp hub) -> v2 (slots, map, food, stars, quests)
  1(d) {
    const b = blankFields();
    for (const k in b) if (d[k] == null) d[k] = b[k];
    if (d.seed == null) d.seed = hashStr(String(d.created || Date.now()) + (d.name || '')) >>> 0;
    d.stats = { killsBy: {}, chests: 0, deaths: 0, perfectCuts: 0, multiCuts: 0, abilities: 0, gearFound: 0, fused: 0, salvaged: 0, foodEaten: 0, ...(d.stats || {}) };
    // The practice level's best time stays visible but no longer unlocks anything.
    d.stats.levelsCleared = countCleared(d);
    d.v = 2;
    return d;
  },
  // v2 -> v3 (M6): the boss reward chain was completed. Saves that already beat
  // the Durian Daimyo or the Dragonfruit Wyrm get the parts those bosses now give.
  2(d) {
    const late = { '2-10': ['mythic_tsuka'], '3-10': ['gale_sheath'] };
    for (const id in late) {
      if (!d.best || !d.best[id]) continue;
      for (const item of late[id]) if (!ownsItem(d, item)) addItem(d, item);
    }
    d.ng = d.ng || 0;
    d.v = 3;
    return d;
  },
};

export function migrate(data) {
  if (!data || typeof data !== 'object') return null;
  let d = data;
  while ((d.v || 0) < SAVE_VERSION) {
    const fn = MIGRATIONS[d.v || 0];
    if (!fn) break;
    d = fn(d);
  }
  if (!d.inventory || !d.equipped || (d.v || 0) < SAVE_VERSION) return null;
  // Drop items whose definitions no longer exist.
  d.inventory = d.inventory.filter((it) => ITEMS[it.id]);
  for (const slot in d.equipped) if (!d.inventory.some((it) => it.uid === d.equipped[slot])) delete d.equipped[slot];
  const b = blankFields();
  for (const k in b) if (d[k] == null) d[k] = b[k];
  d.dyes = d.dyes || {};
  d.stats = d.stats || {};
  d.stats.killsBy = d.stats.killsBy || {};
  return d;
}

// ---------- export / import (P13) ----------
const CODE_PREFIX = 'FRUITSLICER2:';
function b64encode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function b64decode(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function exportCode(save) {
  const json = JSON.stringify(save);
  return CODE_PREFIX + b64encode(json) + '.' + hashStr(json).toString(36);
}

// Accepts a save code or raw JSON (from a downloaded .json file).
export function importCode(text) {
  const t = String(text || '').trim();
  try {
    if (t.startsWith('{')) return migrate(JSON.parse(t));
    if (!t.startsWith(CODE_PREFIX)) return null;
    const body = t.slice(CODE_PREFIX.length);
    const dot = body.lastIndexOf('.');
    if (dot < 0) return null;
    const json = b64decode(body.slice(0, dot));
    if (hashStr(json).toString(36) !== body.slice(dot + 1)) return null;
    return migrate(JSON.parse(json));
  } catch {
    return null;
  }
}

export function slotSummary(save) {
  if (!save) return null;
  return {
    name: save.name,
    difficulty: save.difficulty,
    cleared: countCleared(save),
    gold: save.gold,
    playTime: save.stats.playTime || 0,
    act: Math.min(6, 1 + Math.floor(countCleared(save) / 10)),
  };
}

export const saves = {
  slot: Math.max(0, Math.min(SLOT_COUNT - 1, readJSON(LAST, 0) | 0)),
  select(slot) {
    this.slot = slot;
    writeJSON(LAST, slot);
  },
  load(slot = this.slot) {
    return migrate(readJSON(key(slot), null));
  },
  write(save, slot = this.slot) {
    return writeJSON(key(slot), save);
  },
  exists(slot = this.slot) {
    return !!this.load(slot);
  },
  clear(slot = this.slot) {
    remove(key(slot));
  },
  all() {
    const out = [];
    for (let i = 0; i < SLOT_COUNT; i++) out.push(this.load(i));
    return out;
  },
  // Older builds used slot 0 only; nothing else to move.
};
