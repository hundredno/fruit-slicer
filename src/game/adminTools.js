// What the test panel ("admin mode") does, without any DOM so it can be tested.
// It only ever touches the save and world it is given.
import { addItem, ownsItem, equip, equipSecond, grantSecond, isCampaignLevel } from '../core/save.js';
import { ITEMS, KATANA_SLOTS } from '../data/items.js';
import { SETS } from '../data/sets.js';
import { FOOD } from '../data/food.js';
import { DYES } from '../data/dyes.js';
import { FRUITS } from '../data/fruits.js';
import { RARITY } from '../data/rarity.js';
import { TS } from './sim/level.js';
import { bankRun, nextLevel, storyEnded, canChoose } from './progress.js';

// The switches; they last until turned off (save.cheats).
export const CHEATS = [
  ['oneTap', 'One-tap kills', 'Every hit kills, bosses too.'],
  ['god', 'God mode', 'Nothing hurts you.'],
  ['noCd', 'No cooldowns', 'Special powers are always ready.'],
  ['freeFood', 'Endless food', 'Eating uses nothing up.'],
  ['freeze', 'Freeze fruit', 'Fruit and their shots stand still.'],
  ['fly', 'Fly', 'Steer through anything: jump goes up, down goes down.'],
];

// ---------- progress ----------
const blankRun = () => ({ frames: 60 * 120, kills: 0, killsBy: {}, killsEl: {}, items: [], gold: 0, dyes: {}, food: {}, foodUsed: {}, secrets: [], perfectParries: 0, perfectCuts: 0, multiCuts: 0, abilities: 0, deaths: 0, chests: 0, maxCombo: 0, damageTaken: 1, bossKilled: true, bossHurt: 1 });
// Clear one level as if it had been played (rewards, bars, key parts, story).
export function clearLevel(save, id) {
  const run = blankRun();
  if (id === '1-4') run.rescued = true;
  const res = bankRun(save, id, { run, secretsTotal: 0 }, 'clear');
  if (id === '6-10') {
    save.flags.ended = true;
    save.flags['ended' + (save.ng || 0)] = true;
  }
  return res;
}
// Clear the next n levels of the story. Stops at the choice of weapon.
export function clearNext(save, n = 1) {
  const done = [];
  while (done.length < n) {
    const id = nextLevel(save);
    if (!id) break;
    clearLevel(save, id);
    done.push(id);
  }
  return done;
}
// Everything before this level is cleared, so the road to it is open.
export function clearUpTo(save, id) {
  let n = 0;
  for (let next = nextLevel(save); next && next !== id && n < 120; next = nextLevel(save), n++) clearLevel(save, next);
  return n;
}
export function resetProgress(save) {
  save.best = {};
  save.chests = {};
  save.baskets = {};
  save.map = null;
  save.path = null;
  save.weapon = 'katana';
  const keep = {};
  for (const k of ['shop', 'setsDone']) if (save.flags[k]) keep[k] = save.flags[k];
  save.flags = keep;
}
export function finishStory(save) {
  while (nextLevel(save) && isCampaignLevel(nextLevel(save))) clearLevel(save, nextLevel(save));
  save.flags.ended = true;
  save.flags['ended' + (save.ng || 0)] = true;
  return storyEnded(save) && canChoose(save);
}

// ---------- items ----------
const have = (save, id) => save.inventory.find((it) => it.id === id && !Object.values(save.equipped).includes(it.uid) && !Object.values(save.second || {}).includes(it.uid));
export function give(save, id, wear = null) {
  if (!ITEMS[id]) return null;
  const it = (wear && have(save, id)) || addItem(save, id);
  if (it && wear === 'first') equip(save, it.uid);
  if (it && wear === 'second' && KATANA_SLOTS.includes(ITEMS[id].slot)) { grantSecond(save); equipSecond(save, it.uid); }
  return it;
}
// One part per slot of a set (the best there is).
export function setItems(setId) {
  const best = {};
  for (const id in ITEMS) {
    const d = ITEMS[id];
    if (d.set !== setId) continue;
    if (!best[d.slot] || RARITY[d.rarity].i > RARITY[ITEMS[best[d.slot]].rarity].i) best[d.slot] = id;
  }
  return Object.values(best);
}
export function giveSet(save, setId, wear = 'first') {
  if (!SETS[setId]) return [];
  const ids = setItems(setId);
  for (const id of ids) give(save, id, wear === 'second' && !KATANA_SLOTS.includes(ITEMS[id].slot) ? 'first' : wear);
  return ids;
}
export const giveKeys = (save) => Object.keys(ITEMS).filter((id) => ITEMS[id].key && !ownsItem(save, id) && addItem(save, id)).length;
export const giveAll = (save) => Object.keys(ITEMS).filter((id) => !ownsItem(save, id) && addItem(save, id)).length;
export function giveFood(save) { for (const id in FOOD) save.food[id] = FOOD[id].max; }
export function giveDyes(save, n = 5) { for (const id in DYES) save.dyes[id] = (save.dyes[id] || 0) + n; }

// ---------- in a level ----------
export function healFull(w) {
  const p = w.player;
  if (p.state === 'dead') return;
  p.hp = p.maxHp;
  for (const id in w.ab) w.ab[id].cd = 0;
  w.lanterns = Math.max(w.lanterns, 3);
}
const place = (w, x, y) => {
  Object.assign(w.player, { x, y, vx: 0, vy: 0, state: 'normal', flip: null, dash: null, rope: null, inv: 60 });
  w.player.lastSafe = { x, y };
  w.camera.follow(w.player, w.level, true);
};
export function killFruits(w) {
  let n = 0;
  for (const f of w.fruits.slice()) if (!f.dead && !f.boss && w.camera.visible(f.x, f.y - f.r, 40)) { w.killFruit(f, {}); n++; }
  return n;
}
// To the boss gate, one step short of the trigger.
export function toBoss(w) {
  const a = w.arena;
  if (!a || a.triggered) return false;
  const x = (a.triggerX - 1) * TS;
  place(w, x, groundUnder(w, x, (a.gateBottom + 1) * TS));
  return true;
}
function groundUnder(w, x, y) {
  const L = w.level;
  let gy = Math.floor(y / TS) * TS;
  while (gy > TS && L.solidAt(x, gy - 2)) gy -= TS;
  while (gy < L.pxH && !L.solidAt(x, gy + 2)) gy += TS;
  return gy;
}
export function nextShrine(w) {
  const s = w.checkpoints.filter((q) => q.x > w.player.x + 24).sort((a, b) => a.x - b.x)[0];
  if (!s) return toBoss(w);
  place(w, s.x, s.y);
  return true;
}
// 'killed' | 'coming' (the arena was not open yet: call again in a moment) | null
export function killBoss(w) {
  if (w.state !== 'play') return null;
  const live = w.fruits.filter((f) => f.boss && !f.dead);
  if (live.length) {
    w.startBoss();
    w.bossActive = true;
    for (const f of live) if (!f.dead) w.killFruit(f, {});
    return 'killed';
  }
  if (!w.arena || w.arena.triggered) return null;
  if (w.arena.cutscene) w.arena.cutscene = null;
  toBoss(w);
  w.player.x = w.arena.triggerX * TS + 4;
  return 'coming';
}
export function winLevel(w) {
  if (w.state !== 'play' && w.state !== 'clearing') return false;
  w.run.bossKilled = true;
  w.state = 'cleared';
  return true;
}
export function spawn(w, type, n = 1) {
  if (!FRUITS[type]) return 0;
  const p = w.player;
  for (let i = 0; i < n; i++) {
    const f = w.addFruit(type, Math.max(20, Math.min(w.level.pxW - 20, p.x + p.facing * (70 + i * 22))), p.y - 24);
    f.aggro = true;
  }
  return n;
}
