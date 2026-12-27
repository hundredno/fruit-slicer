// Campaign progress (pure, testable): unlock states, stars, banking a run into
// the save, first-clear rewards, health bars, shop discovery and stock, map
// basket refills and side-quest counters.
import { addItem, ownsItem, isCampaignLevel, isStoryLevel, isPathLevel, grantSecond } from '../core/save.js';
import { ACTS, levelDef, allLevelIds } from '../data/levels.js';
import { FOOD } from '../data/food.js';
import { ITEMS, droppable, SLOTS } from '../data/items.js';
import { Rng, hashStr } from '../core/rng.js';
import { QUESTS } from '../data/quests.js';
import { DYE_IDS } from '../data/dyes.js';
import { isLastLevel, lastLevel } from '../data/campaign.js';
import { PATHS, pathIds } from '../data/paths.js';

export const isCleared = (save, id) => !!(save.best && save.best[id]);

// The first level of an act needs the previous act's boss cleared and the
// act's gate part owned (the gate is physical on the map too).
export const ACT_GATES = {
  2: { item: 'dash_slice', name: 'the chasm', ability: 'dashSlice', icon: 'DASH' },
  3: { item: 'flame_guard', name: 'the lava lake', ability: 'flameGuard', icon: 'FLAME' },
  4: { item: 'gale_sheath', name: 'the cliffs', ability: 'galeSheath', icon: 'GALE' },
  5: { item: 'stonebreaker', name: 'the rockfall', ability: 'stonebreaker', icon: 'STONE' },
  6: { item: 'spirit_charm', name: 'the blight fog', ability: 'spiritCharm', icon: 'SPIRIT' },
};

// The whole road for this save: the campaign, then the road of its weapon.
export const roadIds = (save) => (save.path ? [...allLevelIds(), ...pathIds(save.path.id)] : allLevelIds());

// ---------- the choice of weapon (prompt_4, M10.4) ----------
// Offered after the ending, once a playthrough; New Game+ opens it again.
export const storyEnded = (save) => !!save.flags['ended' + (save.ng || 0)] || (!save.ng && !!save.flags.ended);
export const canChoose = (save) => storyEnded(save) && !save.path;
// Whoever chose before a weapon was ready may choose once more when it is,
// each time a new one arrives.
export const canRechoose = (save) => !!(save.path && (save.path.early || []).some((id) => PATHS[id].ready));
export function chooseWeapon(save, id) {
  const p = PATHS[id];
  if (!p || !p.ready || !(canChoose(save) || canRechoose(save))) return false;
  save.path = { id, early: Object.keys(PATHS).filter((k) => !PATHS[k].ready) };
  save.weapon = id;
  return true;
}
export const pathDone = (save) => !!save.path && isCleared(save, pathIds(save.path.id).at(-1));

export function actCleared(save, n) {
  const act = ACTS.find((a) => a.n === n);
  return !!act && isCleared(save, act.levels[act.levels.length - 1].id);
}

export function gateOpen(save, n) {
  const g = ACT_GATES[n];
  return !g || ownsItem(save, g.item);
}

// Is the road beyond this level open? Clearing it opens the road, and so does
// having been further already (saves from before Acts 1-4 grew to 15 levels).
export function roadOpen(save, id) {
  if (isCleared(save, id)) return true;
  const ids = roadIds(save);
  const open = save.flags && save.flags.open;
  for (let i = ids.indexOf(id) + 1; i > 0 && i < ids.length; i++) if (isCleared(save, ids[i]) || (open && open[ids[i]])) return true;
  return false;
}

// The level the story goes on with: the first unbeaten one after the furthest
// beaten one; once the end is reached, whatever was left out on the way.
export function nextLevel(save) {
  const ids = roadIds(save);
  let far = -1;
  ids.forEach((id, i) => { if (isCleared(save, id) || (save.flags && save.flags.open && save.flags.open[ids[i + 1]])) far = i; });
  return ids.slice(far + 1).find((id) => !isCleared(save, id)) || ids.find((id) => !isCleared(save, id)) || null;
}

// 'done' | 'next' | 'locked' | 'gated'
export function levelState(save, id) {
  if (isCleared(save, id)) return 'done';
  const ids = roadIds(save);
  const i = ids.indexOf(id);
  if (i < 0) return 'locked';
  const def = levelDef(id);
  if (i > 0 && !roadOpen(save, ids[i - 1])) return 'locked';
  if (def.n === 1 && !isPathLevel(id) && !gateOpen(save, def.act)) return 'gated';
  return 'next';
}

export function healthBars(save) {
  let n = 1;
  for (const a of ACTS) if (actCleared(save, a.n)) n++;
  if (pathDone(save)) n++; // the road of your weapon
  return n;
}

export function foundSecrets(save, id) {
  return (save.flags.secrets && save.flags.secrets[id]) || [];
}

// Stars (P8): clear it, beat the boss without damage, find every secret.
export function starsFor(save, id, run, total) {
  const prev = (save.best[id] && save.best[id].starsMask) || 0;
  let mask = 1;
  if (run.bossKilled && run.bossHurt === 0) mask |= 2;
  // revisit caches (ids 'r…') are a bonus, not part of "every secret"
  const found = new Set([...foundSecrets(save, id), ...run.secrets].filter((s) => s[0] !== 'r'));
  if (total > 0 && found.size >= total) mask |= 4;
  return { mask: mask | prev, gained: mask & ~prev, count: popcount(mask | prev) };
}
const popcount = (m) => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1);
export const starCount = (save, id) => popcount((save.best[id] && save.best[id].starsMask) || 0);
export function totalStars(save) {
  return Object.keys(save.best).filter(isStoryLevel).reduce((a, id) => a + starCount(save, id), 0);
}

// Star-total rewards (P8).
export const STAR_REWARDS = [
  { stars: 5, gold: 150, label: '150 gold' },
  { stars: 10, dye: 'sakura', label: 'Sakura dye' },
  { stars: 15, item: 'tsuka_tiger', label: 'Tiger Wrap' },
  { stars: 20, food: { dragon_roll: 2 }, label: '2 Dragon rolls' },
  { stars: 25, item: 'charm_fortune', label: 'Fortune Knot' },
  { stars: 30, item: 'tengu_kasa', label: 'Tengu Kasa' },
];

export function claimStarRewards(save) {
  const got = [];
  const total = totalStars(save);
  for (const r of STAR_REWARDS) {
    if (total < r.stars || save.starRewards.includes(r.stars)) continue;
    save.starRewards.push(r.stars);
    if (r.gold) save.gold += r.gold;
    if (r.dye) save.dyes[r.dye] = (save.dyes[r.dye] || 0) + 1;
    if (r.item && ITEMS[r.item]) addItem(save, r.item);
    if (r.food) for (const k in r.food) addFood(save, k, r.food[k]);
    got.push(r);
  }
  return got;
}

export function addFood(save, id, n = 1) {
  const def = FOOD[id];
  if (!def) return 0;
  const before = save.food[id] || 0;
  save.food[id] = Math.min(def.max, before + n);
  return save.food[id] - before;
}

// Rewards for a level's first clear beyond the drops (boss key parts etc.).
export function firstClearRewards(id) {
  const def = levelDef(id);
  if (!def) return [];
  const out = [];
  if (def.reward) out.push(...def.reward);
  return out;
}

// Bank a finished run. outcome: 'clear' | 'escape' | 'fail'
export function bankRun(save, id, world, outcome) {
  const run = world.run;
  const res = { outcome, firstClear: false, newBest: false, stars: null, rewards: [], starRewards: [], barGained: false, shopFound: false, quests: [] };
  const keep = outcome === 'clear' || outcome === 'escape';
  // food is consumed either way (you ate it); found food is only kept with the loot
  for (const k in run.foodUsed) save.food[k] = Math.max(0, (save.food[k] || 0) - run.foodUsed[k]);
  if (keep) {
    for (const iid of run.items) addItem(save, iid);
    save.gold += run.gold;
    for (const d in run.dyes) save.dyes[d] = (save.dyes[d] || 0) + run.dyes[d];
    for (const k in run.food) addFood(save, k, run.food[k]);
    if (run.secrets.length && isStoryLevel(id)) {
      save.flags.secrets = save.flags.secrets || {};
      save.flags.secrets[id] = [...new Set([...foundSecrets(save, id), ...run.secrets])];
    }
  }
  const st = save.stats;
  st.kills = (st.kills || 0) + run.kills;
  for (const k in run.killsBy) st.killsBy[k] = (st.killsBy[k] || 0) + run.killsBy[k];
  st.perfectParries = (st.perfectParries || 0) + run.perfectParries;
  st.perfectCuts = (st.perfectCuts || 0) + run.perfectCuts;
  st.multiCuts = (st.multiCuts || 0) + run.multiCuts;
  st.abilities = (st.abilities || 0) + run.abilities;
  st.deaths = (st.deaths || 0) + run.deaths;
  st.chests = (st.chests || 0) + (keep ? run.chests : 0);
  st.bestCombo = Math.max(st.bestCombo || 0, run.maxCombo);
  st.playTime = (st.playTime || 0) + run.frames / 60;
  st.gearFound = (st.gearFound || 0) + (keep ? run.items.length : 0);
  st.foodEaten = (st.foodEaten || 0) + Object.values(run.foodUsed).reduce((a, b) => a + b, 0);
  // Fruitpedia: everything you sliced is recorded, kept or not
  for (const k in run.killsBy) {
    const e = (save.pedia[k] = save.pedia[k] || { kills: 0, els: {} });
    e.kills += run.killsBy[k];
  }
  for (const k in run.killsEl) {
    const [type, el] = k.split(':');
    const e = (save.pedia[type] = save.pedia[type] || { kills: 0, els: {} });
    e.els[el] = (e.els[el] || 0) + run.killsEl[k];
  }
  res.quests = questProgress(save, run, id, outcome);
  if (outcome === 'clear') {
    const prev = save.best[id];
    res.firstClear = !prev;
    res.newBest = !prev || run.frames < prev.time;
    res.stars = starsFor(save, id, run, world.secretsTotal);
    save.best[id] = { time: res.newBest ? run.frames : prev.time, starsMask: res.stars.mask, stars: res.stars.count };
    if (res.firstClear && isStoryLevel(id)) {
      const barsBefore = save.flags.bars || 1;
      st.levelsCleared = Object.keys(save.best).filter(isStoryLevel).length;
      for (const r of firstClearRewards(id)) {
        // key parts and mythicals are never given twice (New Game+ replays the rewards)
        const unique = r.item && (ITEMS[r.item].key || ITEMS[r.item].mythical);
        if (r.item && !(unique && ownsItem(save, r.item))) {
          addItem(save, r.item);
          res.rewards.push(r);
        } else if (r.gold) {
          save.gold += r.gold;
          res.rewards.push(r);
        }
      }
      for (const sid of secretRewards(save, id)) {
        addItem(save, sid);
        res.rewards.push({ item: sid, secret: true });
      }
      // the swordsmith's gift for the Act 2 boss, together with the Flame Guard
      if (id === lastLevel(2) && grantSecond(save)) res.secondSword = true;
      const bars = healthBars(save);
      if (bars > barsBefore) res.barGained = true;
      save.flags.bars = bars;
      // the shop moves to the village once the merchant is rescued
      if (run.rescued && !save.flags.shop) {
        save.flags.shop = true;
        res.shopFound = true;
      }
    }
    // shop stock rotates and map baskets refill after cleared levels
    save.flags.clears = (save.flags.clears || 0) + 1;
    if (save.flags.shop) rollShop(save);
    res.starRewards = claimStarRewards(save);
  }
  if (run.rivalSeen) save.flags.rivalMet = true;
  return res;
}

// Secret mythical armour earned by play (the Grove's spirit chest and Dojo
// wave 50 give the other two): the Dragon-scale Do for 3-starring any whole
// act, the Cloud-walker Geta for beating the Shogun in New Game+.
export function secretRewards(save, id) {
  const out = [];
  const once = (flag, item) => {
    if (save.flags[flag] || !ITEMS[item]) return;
    save.flags[flag] = true;
    if (!ownsItem(save, item)) out.push(item);
  };
  if (ACTS.some((a) => a.levels.every((l) => starCount(save, l.id) === 3))) once('dragonDo', 'dragon_do');
  if ((save.ng || 0) > 0 && isCampaignLevel(id) && isLastLevel(id) && id[0] === '1') once('cloudGeta', 'cloud_geta');
  return out;
}

// ---------- New Game+ (plan 3.6) ----------
// Unlocked by the ending. Gear, gold, dyes, food, pedia, achievements, stats,
// star rewards and the shop are kept; level clears, secrets and the map's
// chests and baskets reset. The difficulty is locked for the cycle.
// each cycle's ending unlocks the next (flags.ended alone is the first road's, kept from older saves)
export const canNewGamePlus = (save) => !!(save.flags['ended' + (save.ng || 0)] || (!save.ng && save.flags.ended));
export function startNewGamePlus(save) {
  if (!canNewGamePlus(save)) return false;
  save.ng = (save.ng || 0) + 1;
  save.best = {};
  save.chests = {};
  save.baskets = {};
  save.map = null;
  save.path = null; // the weapon stays; the fork opens again after the ending
  const keep = {};
  for (const k of ['shop', 'ended', 'dragonDo', 'cloudGeta', 'rivalMet', 'clears']) if (save.flags[k] != null) keep[k] = save.flags[k];
  for (const k in save.flags) if (/^(ended\d+|road_\w+)$/.test(k)) keep[k] = save.flags[k];
  keep.bars = 1;
  keep.ngDiff = save.difficulty;
  save.flags = keep;
  // the story replays, except the tutorial-only scenes
  const seen = {};
  for (const k of ['intro', 'level_1_1', 'dash_tutorial', 'health_gain', 'merchant_rescue', 'merchant_thanks']) if (save.seen[k]) seen[k] = true;
  save.seen = seen;
  return true;
}

// ---------- shop (plan 3.11) ----------
const SHOP_PRICE = { common: 40, uncommon: 110, rare: 280, epic: 650, legendary: 1500 };
// The act the player has reached (1 + acts cleared): caps loot from shops and the dojo.
export function currentAct(save) {
  return Math.min(ACTS.length, Math.max(1, ...ACTS.filter((a) => actCleared(save, a.n)).map((a) => a.n + 1)));
}

export function rollShop(save) {
  const rng = new Rng(hashStr('shop:' + save.seed + ':' + (save.flags.clears || 0)));
  const act = currentAct(save);
  const rar = (r) => (r < 0.45 ? 'common' : r < 0.75 ? 'uncommon' : r < 0.92 ? 'rare' : r < 0.985 ? 'epic' : 'legendary');
  const items = [];
  const seen = new Set();
  for (let i = 0; i < 12 && items.length < 6; i++) {
    const r = rar(rng.next() * (act >= 2 ? 1 : 0.97));
    const pool = droppable(rng.pick(SLOTS), r).filter((d) => (d.act || 1) <= act);
    if (!pool.length) continue;
    const d = rng.pick(pool);
    if (seen.has(d.id)) continue;
    seen.add(d.id);
    items.push({ id: d.id, price: Math.round(SHOP_PRICE[d.rarity] * (0.9 + rng.next() * 0.25)), sold: false });
  }
  const dyes = [];
  while (dyes.length < 3) {
    const d = rng.pick(DYE_IDS);
    if (!dyes.some((x) => x.dye === d)) dyes.push({ dye: d, price: 60 + dyes.length * 20, sold: false });
  }
  save.shop = { items, dyes, roll: save.flags.clears || 0 };
  return save.shop;
}

export function buyItem(save, k) {
  const it = save.shop && save.shop.items[k];
  if (!it || it.sold || save.gold < it.price) return false;
  save.gold -= it.price;
  it.sold = true;
  addItem(save, it.id);
  return true;
}
export function buyDye(save, k) {
  const it = save.shop && save.shop.dyes[k];
  if (!it || it.sold || save.gold < it.price) return false;
  save.gold -= it.price;
  it.sold = true;
  save.dyes[it.dye] = (save.dyes[it.dye] || 0) + 1;
  return true;
}
export function buyFood(save, id) {
  const def = FOOD[id];
  if (!def || save.gold < def.price || (save.food[id] || 0) >= def.max) return false;
  save.gold -= def.price;
  addFood(save, id, 1);
  return true;
}

// ---------- side quests (P10) ----------
export function questProgress(save, run, id, outcome) {
  const done = [];
  for (const q of QUESTS) {
    const st = (save.quests[q.id] = save.quests[q.id] || { n: 0, done: false, claimed: false });
    if (st.done || !questAvailable(save, q)) continue;
    let add = 0;
    if (q.kind === 'kill') {
      for (const k in run.killsEl) {
        const [type, el] = k.split(':');
        if ((!q.fruit || q.fruit === type) && (!q.el || q.el === el)) add += run.killsEl[k];
      }
      if (!q.el) add = q.fruit ? run.killsBy[q.fruit] || 0 : run.kills;
    } else if (q.kind === 'eat') add = Object.values(run.foodUsed).reduce((a, b) => a + b, 0);
    else if (q.kind === 'perfect') add = run.perfectParries;
    else if (q.kind === 'nodamage') add = outcome === 'clear' && run.damageTaken === 0 ? 1 : 0;
    else if (q.kind === 'secrets') add = run.secrets.length;
    else if (q.kind === 'combo') add = run.maxCombo >= q.target ? q.target - st.n : 0;
    st.n = Math.min(q.target, st.n + add);
    if (st.n >= q.target) {
      st.done = true;
      done.push(q.id);
    }
  }
  return done;
}
export function questAvailable(save, q) {
  return !q.after || isCleared(save, q.after);
}
export function claimQuest(save, qid) {
  const q = QUESTS.find((x) => x.id === qid);
  const st = save.quests[qid];
  if (!q || !st || !st.done || st.claimed) return null;
  st.claimed = true;
  if (q.reward.gold) save.gold += q.reward.gold;
  if (q.reward.item) addItem(save, q.reward.item);
  if (q.reward.food) for (const k in q.reward.food) addFood(save, k, q.reward.food[k]);
  if (q.reward.dye) save.dyes[q.reward.dye] = (save.dyes[q.reward.dye] || 0) + 1;
  return q.reward;
}
