// Stat aggregation for the 10 equipment slots: katana parts + armour, weight
// class and set bonuses. Pure (runs in Node for sims and tests).
import { ITEMS, SLOTS, KATANA_SLOTS } from '../../data/items.js';
import { SETS, setFull } from '../../data/sets.js';
import { ABILITIES } from '../../data/abilities.js';
import { weaponPart, MACE_SPEED } from '../../data/mace.js';

const RES_KEYS = ['fire', 'frost', 'shock', 'blight', 'pierce'];
export const WEIGHT_CLASSES = { light: { max: 6 }, medium: { max: 9 }, heavy: { max: 99 } };

export function weightClass(weight) {
  return weight <= 6 ? 'light' : weight <= 9 ? 'medium' : 'heavy';
}

function addStats(s, stats) {
  for (const k in stats) {
    const v = stats[k];
    if (k === 'res') {
      for (const r in v) s.res[r] = (s.res[r] || 0) + v[r];
    } else if (k === 'el') {
      s.el = v;
    } else if (k === 'iceGrip') {
      s.iceGrip = s.iceGrip || !!v;
    } else {
      s[k] = (s[k] || 0) + v;
    }
  }
}

// equipped: { slot: itemDef | itemId }
// keys: key-ability ids the player has earned (they work from the bag once
// owned, so a gate part never has to be swapped in).
export const MYTHIC_GROWTH = 2.5;
// The second sword (second: { slot: item }): its cuts do 60% of its own damage;
// everything else its parts give counts for 35%. Its parts count fully towards
// sets, but the same part twice counts once, and passives never stack.
export const SECOND_DAMAGE = 0.6, SECOND_SHARE = 0.35;
const rawOf = (x) => (typeof x === 'string' ? ITEMS[x] : x) || null;
function shareOf(stats) {
  const out = {};
  for (const k in stats) {
    if (k === 'dmg' || k === 'reach' || k === 'el') continue;
    if (k === 'res') out.res = Object.fromEntries(Object.entries(stats.res).map(([r, v]) => [r, v * SECOND_SHARE]));
    else out[k] = typeof stats[k] === 'number' ? stats[k] * SECOND_SHARE : stats[k];
  }
  return out;
}
export function computeStats(equipped, { keys = [], second = null, weapon = 'katana' } = {}) {
  const mace = weapon === 'mace', both = mace || weapon === 'spear'; // both: takes both hands
  const defOf = (x) => weaponPart(rawOf(x), weapon);
  const s = {
    dmg: 0, reach: 0, el: null, aspd: 0, parry: 0, armor: 0, res: {}, move: 0, jump: 0, cdr: 0, draw: 0,
    crit: 0, kb: 0, luck: 0, gold: 0, magnet: 24, stunRes: 0, kbRes: 0, contact: 0, dash: 0, iceGrip: false,
    dmgPct: 0, lowHpDmg: 0, killHeal: 0, roarCdr: 0, weight: 0, crystalParry: 0, flyDmg: 0, heatRes: 0, burnDmg: 0,
    chillDmg: 0, windRes: 0, awakened: 0, drop: 0, rush: 0, weapon,
    actives: [], passives: [], sets: {}, setBonuses: [], fullSets: [],
  };
  for (const r of RES_KEYS) s.res[r] = 0;
  const off = second && rawOf(second.blade) ? { dmg: 0, el: null } : null;
  const worn = SLOTS.map((slot) => [defOf(equipped[slot]), false]);
  if (off) worn.push(...KATANA_SLOTS.map((slot) => [rawOf(second[slot]), true]));
  const counted = new Set();
  for (const [def, isOff] of worn) {
    if (!def) continue;
    const st = def.stats || {};
    addStats(s, isOff ? shareOf(st) : st);
    if (isOff) {
      off.dmg += st.dmg || 0;
      off.el = st.el || off.el;
    }
    if (def.weight) s.weight += def.weight;
    if (def.set && !counted.has(def.id)) s.sets[def.set] = (s.sets[def.set] || 0) + 1;
    counted.add(def.id);
    for (const id of [def.ability, def.ability2]) {
      if (!id || !ABILITIES[id]) continue;
      const list = ABILITIES[id].type === 'active' ? s.actives : s.passives;
      if (!list.includes(id)) list.push(id);
    }
  }
  for (const k of keys) {
    const a = ABILITIES[k];
    if (!a) continue;
    const list = a.type === 'active' ? s.actives : s.passives;
    if (!list.includes(k)) list.push(k);
  }
  // The Sleeping Mythical Blade wakes as its family gathers: +2.5 damage for
  // every other mythical katana part worn beside it.
  const grown = MYTHIC_GROWTH * Math.max(0, (s.sets.mythic || 0) - 1);
  if (defOf(equipped.blade)?.id === 'mythic_blade') s.dmg += grown;
  if (off && rawOf(second.blade).id === 'mythic_blade') off.dmg += grown;
  for (const id in s.sets) {
    const set = SETS[id];
    if (!set) continue;
    for (const b of set.bonuses) {
      if (s.sets[id] >= b.n) {
        addStats(s, b.stats);
        s.setBonuses.push({ set: id, n: b.n, desc: b.desc });
        if (b.ability && ABILITIES[b.ability]) {
          const list = ABILITIES[b.ability].type === 'active' ? s.actives : s.passives;
          if (!list.includes(b.ability)) list.push(b.ability);
        }
      }
    }
    // the full set lends its power, for as long as it is worn
    if (set.power && s.sets[id] >= setFull(id)) {
      s.fullSets.push(id);
      if (!s.actives.includes(set.power)) s.actives.push(set.power);
    }
  }
  s.weightClass = weightClass(s.weight);
  let jumpMult = 1 + s.jump;
  if (s.weightClass === 'light') s.move += 0.05;
  if (s.weightClass === 'heavy') {
    s.move -= 0.12;
    jumpMult *= 0.92;
    s.kbRes += 0.5;
  }
  if (s.passives.includes('ironShod')) s.kbRes = 1;
  if (s.passives.includes('ironShod')) s.windRes = Math.max(s.windRes, 0.6);
  if (s.passives.includes('heartCharm')) s.res.blight = 1;
  if (s.passives.includes('dragonScale')) s.res.fire += 0.3;
  // derived values used by the simulation
  // a mace or a spear needs both hands: the second sword stays on your back and lends its weight
  if (both && off) s.dmg += off.dmg * SECOND_SHARE;
  s.damage = Math.max(1, s.dmg) * (1 + s.dmgPct);
  s.second = off && !both ? { damage: Math.max(1, off.dmg) * (1 + s.dmgPct) * SECOND_DAMAGE, el: off.el } : null;
  s.reachPx = 14 + Math.max(10, s.reach);
  s.aspdMult = clamp(1 + s.aspd, 0.6, 1.6) * (mace ? MACE_SPEED : 1);
  s.parryFrames = Math.round(clamp(15 + s.parry, 8, 26));
  s.dr = Math.min(0.6, s.armor / (s.armor + 100));
  s.moveMult = clamp(1 + s.move, 0.7, 1.35);
  s.jumpHeightMult = clamp(jumpMult, 0.8, 1.15);
  s.cdrTotal = Math.min(0.4, s.cdr);
  s.critChance = Math.min(0.5, s.crit);
  s.kbMult = clamp(1 + s.kb, 0.5, 2);
  s.kbResist = clamp(s.kbRes, 0, 1);
  s.contactDR = Math.min(0.5, s.contact);
  s.dashMult = 1 + s.dash;
  for (const r of RES_KEYS) s.res[r] = Math.min(r === 'blight' && s.passives.includes('heartCharm') ? 1 : 0.75, s.res[r]);
  s.windRes = Math.min(0.8, s.windRes + (s.weightClass === 'heavy' ? 0.3 : 0));
  s.noFlinch = s.weightClass === 'heavy';
  return s;
}

// Damage a player takes from a raw hit (spec: R = A/(A+100), capped at 60%).
export function damageTaken(raw, stats, { el = null, pierce = false, contact = false, diff = 1 } = {}) {
  let d = raw * (1 - stats.dr) * diff;
  if (el) d *= 1 - (stats.res[el] || 0);
  if (pierce) d *= 1 - (stats.res.pierce || 0);
  if (contact) d *= 1 - stats.contactDR;
  return Math.max(1, Math.round(d));
}

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

// Human-readable stat lines for the UI.
export function statLines(s) {
  const pct = (v) => Math.round(v * 100) + '%';
  const lines = [
    ['Damage', s.damage.toFixed(0)],
    ...(s.second ? [['Second sword', '+' + s.second.damage.toFixed(0) + ' a hit' + (s.second.el ? ' (' + s.second.el + ')' : '')]] : []),
    ['Reach', Math.round(s.reachPx) + 'px'],
    ['Attack speed', pct(s.aspdMult)],
    ['Element', s.el ? s.el[0].toUpperCase() + s.el.slice(1) : '-'],
    ['Crit chance', pct(s.critChance)],
    ['Parry window', Math.round((s.parryFrames * 1000) / 60) + 'ms'],
    ['Armour', Math.round(s.armor) + ' (-' + pct(s.dr) + ' dmg)'],
    ['Move speed', pct(s.moveMult) + (s.passives.includes('swiftness') ? ' (running: x1.7)' : '')],
    ['Jump height', pct(s.jumpHeightMult) + (s.passives.includes('cloudbreaker') ? ' (hold: x3)' : '')],
    ['Cooldowns', '-' + pct(s.cdrTotal)],
    s.weapon === 'mace' ? ['Drop damage', '+' + pct(s.drop)] : s.weapon === 'spear' ? ['Rush damage', '+' + pct(s.rush)] : ['Quick-draw', '+' + pct(s.draw)],
    ['Luck', '+' + pct(s.luck)],
    ['Weight', s.weight + ' (' + s.weightClass + ')'],
  ];
  const res = Object.entries(s.res).filter(([, v]) => v > 0).map(([k, v]) => k + ' ' + pct(v));
  if (res.length) lines.push(['Resist', res.join(', ')]);
  return lines;
}
