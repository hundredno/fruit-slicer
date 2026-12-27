// Sets: the Loadout tab (what you own, what is missing and where it drops, the
// power on a loop) and the short scene when a set is finished for the first time.
import { PATH_ACT } from '../../data/paths.js';
import { h, btn, openOverlay, pixelImg } from './dom.js';
import { profile } from '../profile.js';
import { PATHS } from '../../data/paths.js';
import { partDef, slotName, wording } from '../../data/mace.js';
import { ITEM_LIST, ITEMS, SLOTS } from '../../data/items.js';
import { SETS, setFull } from '../../data/sets.js';
import { RARITY } from '../../data/rarity.js';
import { ABILITIES } from '../../data/abilities.js';
import { itemIcon } from '../render/worldRenderer.js';
import { activeSecond, equippedIds, equippedDyes, equip } from '../../core/save.js';
import { settings } from '../../core/settings.js';
import { input } from '../../core/input.js';
import { audio } from '../../core/audio.js';
import { powerStage } from './preview.js';

const PARTS = {};
for (const d of ITEM_LIST) (PARTS[d.set] = PARTS[d.set] || []).push(d);
for (const k in PARTS) PARTS[k].sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot));
export const setParts = (id) => PARTS[id] || [];

const KEY_ACT = { dash_slice: 1, flame_guard: 2, gale_sheath: 3, stonebreaker: 4, spirit_charm: 5 };
const MYTH_ACT = { mythic_blade: 1, mythic_tsuka: 2, mythic_tsuba: 3, mythic_saya: 4, mythic_kashira: 5, mythic_charm: 6 };
export function sourceText(d) {
  if (KEY_ACT[d.id]) return 'Act ' + KEY_ACT[d.id] + ' boss';
  if (MYTH_ACT[d.id]) return 'Act ' + MYTH_ACT[d.id] + ' boss';
  if (d.secret) return d.desc;
  if (d.id === 'swiftness_boots') return 'Open Plain (S-1)';
  if (d.id === 'cloudbreaker_boots') return 'Quarry Leap (M-1)';
  if (d.act === PATH_ACT) return PATHS[d.road].name + ': ' + (d.rarity === 'epic' ? 'chests and captains' : 'fruit and chests');
  const where = d.rarity === 'legendary' ? 'gold chests, bosses, the dojo' : d.rarity === 'epic' ? 'chests, captains, the shop' : 'fruit, chests, the shop';
  return 'Act ' + (d.act || 1) + (d.act === 6 ? '' : '+') + ': ' + where;
}

// Slots of a set you own a part for: what counts towards finishing it.
export function setProgress(save, id) {
  const owned = new Set(save.inventory.map((it) => it.id));
  const have = new Set(), worn = new Set();
  const eq = new Set([...Object.values(equippedIds(save)), ...Object.values(activeSecond(save) || {})]);
  for (const d of setParts(id)) {
    if (owned.has(d.id)) have.add(d.slot);
    if (eq.has(d.id)) worn.add(d.id);
  }
  return { have: have.size, worn: worn.size, full: setFull(id), owned };
}

// The right-click prompt, for the device in use.
export function specialPrompt() {
  if (input.mode === 'touch') return 'Tap the button beside the SLASH stick to use it. Hold it, then tap left or right to choose.';
  if (input.mode === 'pad') {
    const names = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT'];
    return 'Press ' + (names[settings.padBindings.special] || 'special') + ' to use it. Hold it and press LB / RB to choose.';
  }
  return 'RIGHT CLICK to use it. Hold right click and scroll to choose.';
}

const setWear = (save, id) => {
  // your clothes, with the whole set over them
  const eq = { ...equippedIds(save) };
  for (const d of setParts(id)) if (!ITEMS[eq[d.slot]] || ITEMS[eq[d.slot]].set !== id) eq[d.slot] = d.id;
  return eq;
};

export function renderSets(body, state, changed, render) {
  const save = profile.save;
  const ids = Object.keys(SETS).map((id) => ({ id, ...setProgress(save, id) }))
    .sort((a, b) => (b.worn >= b.full) - (a.worn >= a.full) || b.have / b.full - a.have / a.full || (SETS[a.id].act || 1) - (SETS[b.id].act || 1));
  if (!state.set) state.set = ids[0].id;
  const list = h('div', { class: 'setlist' }, ids.map((s) => h('button', {
    class: 'setbtn' + (state.set === s.id ? ' on' : '') + (s.worn >= s.full ? ' full' : ''), type: 'button',
    onclick: () => { audio.play('ui'); state.set = s.id; render(); },
  }, h('b', { style: { color: SETS[s.id].color } }, SETS[s.id].name), h('span', {}, Math.min(s.have, s.full) + '/' + s.full + (s.worn >= s.full ? ' \u2605' : '')))));

  const id = state.set, set = SETS[id], pr = setProgress(save, id), ab = ABILITIES[set.power];
  const lit = pr.worn >= pr.full;
  const wearBtn = btn('Wear what you have (' + pr.have + ')', () => {
    const best = {};
    for (const it of save.inventory) {
      const d = ITEMS[it.id];
      if (d.set === id && (!best[d.slot] || RARITY[d.rarity].i > RARITY[ITEMS[best[d.slot].id].rarity].i)) best[d.slot] = it;
    }
    for (const k in best) equip(save, best[k].uid);
    changed();
  }, 'sm' + (pr.have > pr.worn ? '' : ' alt'));
  const detail = h('div', { class: 'setdetail' },
    h('h3', { style: { color: set.color } }, set.name + ' set', h('span', { class: 'small' }, '  wearing ' + Math.min(pr.worn, pr.full) + ' of ' + pr.full)),
    h('div', { class: 'setpow' + (lit ? ' on' : '') },
      powerStage(setWear(save, id), equippedDyes(save), set.power).play(),
      h('div', {}, h('b', { style: { color: ab.color } }, '\u2605 ' + ab.name), h('div', { class: 'small' }, wording(ab.desc)),
        h('div', { class: 'small hl' }, lit ? specialPrompt() : 'Special power while you wear ' + pr.full + ' parts. Cooldown ' + ab.cd + ' s.'))),
    h('div', { class: 'small' }, set.bonuses.map((b) => h('div', { class: pr.worn >= b.n ? 'up' : 'faded' }, '[' + b.n + '] ' + wording(b.desc)))),
    pr.have ? wearBtn : null,
    h('div', { class: 'setparts' }, setParts(id).map((d) => {
      const own = pr.owned.has(d.id);
      const on = equippedIds(save)[d.slot] === d.id || (activeSecond(save) || {})[d.slot] === d.id;
      return h('div', { class: 'setpart' + (own ? '' : ' missing') },
        pixelImg(itemIcon(d.id, null, 16), 2),
        h('div', {}, h('div', { style: { color: RARITY[d.rarity].color } }, partDef(d.id).name + (on ? '  \u2713 worn' : own ? '  owned' : '')),
          h('div', { class: 'small' }, slotName(d.slot).split(' ')[0] + (own ? '' : ' \u00B7 ' + sourceText(d)))));
    })));
  body.append(h('div', { class: 'gcols sets' }, list, detail));
}

// Sets finished now that were never celebrated on this save.
export function newFullSets(save, stats) {
  const done = save.flags.setsDone || {};
  return (stats.fullSets || []).filter((id) => !done[id]);
}

// The set-complete scene: your samurai in full dress shows the power off.
export function celebrateSet(id, onDone) {
  const save = profile.save;
  save.flags.setsDone = { ...(save.flags.setsDone || {}), [id]: true };
  profile.write();
  const set = SETS[id], ab = ABILITIES[set.power];
  audio.play('fanfare');
  const ov = openOverlay(h('div', { class: 'panel narrow setdone', style: { borderColor: '#d9a22e' } },
    h('div', { class: 'small' }, 'SET COMPLETE'),
    h('h2', { style: { color: set.color } }, set.name),
    powerStage(equippedIds(save), equippedDyes(save), set.power, { w: 260, h: 140 }).play(),
    h('h3', { style: { color: ab.color } }, '\u2605 ' + ab.name),
    h('p', { class: 'small' }, wording(ab.desc)),
    h('p', { class: 'hl' }, specialPrompt()),
    h('p', { class: 'small' }, 'You keep this power for as long as you wear ' + setFull(id) + ' parts of the set.'),
    h('div', { class: 'menu' }, btn('Continue', () => ov.close())),
  ), { onClose: onDone });
  return ov;
}
export function celebrateSets(stats, onDone) {
  const id = newFullSets(profile.save, stats)[0];
  if (!id) return onDone && onDone(), false;
  celebrateSet(id, () => celebrateSets(stats, onDone));
  return true;
}
