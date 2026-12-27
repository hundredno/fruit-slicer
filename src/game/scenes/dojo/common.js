// What the dojo games share: medals, best scores, one-off payouts. No DOM here.
import { partDef } from '../../../data/mace.js';
import { addItem } from '../../../core/save.js';
import { rollItem } from '../../sim/loot.js';
import { currentAct } from '../../progress.js';
import { Rng, hashStr } from '../../../core/rng.js';
import { ITEMS } from '../../../data/items.js';

export const MEDALS = ['bronze', 'silver', 'gold'];
export const MEDAL_COLORS = { bronze: '#d08a4a', silver: '#d8e0ea', gold: '#ffcf4a' };
export const MEDAL_GOLD = { bronze: 80, silver: 160, gold: 320 };

// 0 none, 1 bronze, 2 silver, 3 gold
export const medalFor = (goals, score) => goals.filter((g) => score >= g).length;

export function gameSave(save, id) {
  save.dojo = save.dojo || { best: 0, daily: {} };
  const all = (save.dojo.games = save.dojo.games || {});
  return (all[id] = all[id] || { best: 0, medal: 0 });
}

// Give an item of at least this rarity; returns its name.
export function giveGear(save, minRarity, key) {
  const id = rollItem(new Rng(hashStr(key + ':' + save.seed)), { minRarity, act: currentAct(save) });
  if (!id) return '';
  addItem(save, id);
  return partDef(id).name;
}

// Bank a score: best, and each medal pays out once.
export function bankScore(save, id, goals, score) {
  const g = gameSave(save, id);
  const newBest = score > g.best;
  g.best = Math.max(g.best, score);
  const medal = medalFor(goals, score);
  const paid = [];
  for (let m = g.medal; m < medal; m++) {
    const name = MEDALS[m];
    save.gold += MEDAL_GOLD[name];
    let label = name[0].toUpperCase() + name.slice(1) + ' medal: ' + MEDAL_GOLD[name] + ' gold';
    if (name === 'gold') {
      const it = giveGear(save, 'rare', 'medal:' + id);
      if (it) label += ' + ' + it;
    }
    paid.push(label);
  }
  g.medal = Math.max(g.medal, medal);
  return { newBest, best: g.best, medal, paid };
}
