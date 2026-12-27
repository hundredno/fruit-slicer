// Gear screen. Quick loadout (E, in levels): Katana / Armour tabs with
// comparisons. Full screen (camp forge): + Fuse, Salvage and Dye tabs.
import { h, btn, openOverlay, pixelImg, toast } from './dom.js';
import { profile } from '../profile.js';
import { ITEMS, KATANA_SLOTS, ARMOUR_SLOTS } from '../../data/items.js';
import { partDef, slotName, heldWeapon, wording } from '../../data/mace.js';
import { RARITY, RARITIES } from '../../data/rarity.js';
import { ABILITIES } from '../../data/abilities.js';
import { SETS, setFull } from '../../data/sets.js';
import { renderSets, celebrateSets } from './sets.js';
import { DYES } from '../../data/dyes.js';
import { ELEMENTS } from '../../data/elements.js';
import { computeStats, statLines } from '../sim/equipment.js';
import { canFuse, fuse, salvageValue } from '../sim/loot.js';
import { equip, equipSecond, clearSecond, activeSecond, secondIds, secondDyes, hasSecond, addItem, removeItems, itemByUid, equippedIds, equippedDyes } from '../../core/save.js';
import { itemIcon } from '../render/worldRenderer.js';
import { weaponPreview } from '../../gfx/maceArt.js';
import { bakeSamurai, CELL_W, CELL_H } from '../../gfx/samurai.js';
import { makeCanvas, ctx2d } from '../../gfx/canvas.js';
import { dollGear } from '../../core/a11y.js';
import { Rng } from '../../core/rng.js';
import { audio } from '../../core/audio.js';

const DYEABLE = ['head', 'body', 'legs', 'feet', 'tsuka', 'saya'];
const pct = (v) => Math.round(v * 100) + '%';

const sg = (v) => (v > 0 ? '+' : '') + v;
const sp = (v) => (v > 0 ? '+' : '') + pct(v);
export function statText(def) {
  const s = def.stats || {};
  const out = [];
  if (s.dmg) out.push('DMG ' + s.dmg);
  if (s.reach) out.push('REACH ' + s.reach);
  if (s.el) out.push(ELEMENTS[s.el].name.toUpperCase());
  if (s.aspd) out.push('SPEED ' + sp(s.aspd));
  if (s.parry) out.push('PARRY ' + sg(s.parry));
  if (s.armor) out.push('ARMOUR ' + s.armor);
  if (s.move) out.push('MOVE ' + sp(s.move));
  if (s.jump) out.push('JUMP ' + sp(s.jump));
  if (s.cdr) out.push('CDR ' + pct(s.cdr));
  if (s.draw) out.push('IAI ' + sp(s.draw));
  if (s.drop) out.push('DROP ' + sp(s.drop));
  if (s.crit) out.push('CRIT ' + sp(s.crit));
  if (s.kb) out.push('KNOCKBACK ' + sp(s.kb));
  if (s.luck) out.push('LUCK ' + sp(s.luck));
  if (s.gold) out.push('GOLD ' + sp(s.gold));
  if (s.magnet) out.push('MAGNET ' + sg(s.magnet));
  if (s.kbRes) out.push('STEADY ' + sp(s.kbRes));
  if (s.contact) out.push('THICK SKIN ' + pct(s.contact));
  if (s.dash) out.push('DASH ' + sp(s.dash));
  if (s.iceGrip) out.push('ICE GRIP');
  if (s.res) for (const k in s.res) out.push(k.toUpperCase() + ' RES ' + pct(s.res[k]));
  if (def.weight) out.push('WT ' + def.weight);
  return out.join(' \u00B7 ');
}

export function itemRow(it, opts = {}) {
  const def = partDef(it.id, opts.weapon);
  const r = RARITY[def.rarity];
  const ab = def.ability && ABILITIES[def.ability];
  const kids = [
    pixelImg(itemIcon(it.id, it.dye, 18, opts.weapon), 2, 'icon'),
    h('div', { class: 'meta' },
      h('div', { class: 'nm', style: { color: r.color } }, r.icon + ' ' + def.name, it.dye ? h('span', { class: 'dye', style: { background: DYES[it.dye].color } }) : null),
      h('div', { class: 'sub' }, r.name + ' ' + slotName(def.slot, opts.weapon) + (def.set ? ' \u00B7 ' + SETS[def.set].name + ' set' : '') + (def.key ? ' \u00B7 KEY ITEM' : '')),
      h('div', { class: 'st' }, statText(def)),
      ab ? h('div', { class: 'ab', style: { color: ab.color || '#ffcf4a' } }, (ab.type === 'active' ? '\u2605 ' : '\u25C6 ') + wording(ab.name + ': ' + ab.desc)) : null,
      opts.diff ? h('div', { class: 'diff' }, opts.diff) : null,
    ),
  ];
  if (opts.right) kids.push(opts.right);
  return h('div', { class: 'item' + (opts.selected ? ' sel' : '') + (opts.equipped ? ' eq' : ''), onclick: opts.onclick, style: { borderColor: r.color } }, kids);
}

function diffLine(cur, next) {
  const parts = [];
  const d = (label, a, b, fmt = (v) => v.toFixed(0), better = 1) => {
    const delta = b - a;
    if (Math.abs(delta) < 1e-3) return;
    const good = delta * better > 0;
    parts.push(h('span', { class: good ? 'up' : 'down' }, label + ' ' + (delta > 0 ? '+' : '') + fmt(delta)));
  };
  d('DMG', cur.damage, next.damage);
  d('2ND SWORD', cur.second ? cur.second.damage : 0, next.second ? next.second.damage : 0);
  d('REACH', cur.reachPx, next.reachPx);
  d('ARMOUR', Math.round(cur.armor), Math.round(next.armor));
  d('MOVE', cur.moveMult, next.moveMult, (v) => Math.round(v * 100) + '%');
  d('SPEED', cur.aspdMult, next.aspdMult, (v) => Math.round(v * 100) + '%');
  d('PARRY', cur.parryFrames, next.parryFrames);
  d('CRIT', cur.critChance, next.critChance, (v) => Math.round(v * 100) + '%');
  for (const id of new Set([...Object.keys(cur.sets), ...Object.keys(next.sets)])) if (SETS[id]) d(SETS[id].name.toUpperCase() + ' SET', cur.sets[id] || 0, next.sets[id] || 0);
  const powers = (s) => new Set([...s.actives, ...s.passives]), pa = powers(cur), pb = powers(next);
  for (const id of pb) if (!pa.has(id)) parts.push(h('span', { class: 'up' }, '+ ' + wording(ABILITIES[id].name)));
  for (const id of pa) if (!pb.has(id)) parts.push(h('span', { class: 'down' }, '- ' + wording(ABILITIES[id].name)));
  if (cur.weightClass !== next.weightClass) parts.push(h('span', { class: 'warn' }, ' \u2192 ' + next.weightClass.toUpperCase()));
  if (!parts.length) parts.push(h('span', { class: 'same' }, 'no stat change'));
  return parts;
}

function dollCanvas(gear, scale = 4) {
  const b = bakeSamurai(...dollGear(gear));
  const c = makeCanvas(CELL_W, CELL_H);
  ctx2d(c).drawImage(b.atlas, b.index.idle0 * CELL_W, 0, CELL_W, CELL_H, 0, 0, CELL_W, CELL_H);
  return pixelImg(c, scale, 'doll');
}

function statsCard(stats) {
  const lines = statLines(stats);
  return h('div', { class: 'stats' },
    h('table', {}, lines.map(([k, v]) => h('tr', {}, h('td', {}, k), h('td', {}, v)))),
    stats.actives.length ? h('div', { class: 'small' }, 'Specials: ' + stats.actives.map((a) => (ABILITIES[a].set ? '\u2605' : '') + ABILITIES[a].name).join(', ')) : null,
    stats.passives.length ? h('div', { class: 'small' }, 'Passives: ' + stats.passives.map((a) => wording(ABILITIES[a].name)).join(', ')) : null,
    ...Object.entries(stats.sets).filter(([id]) => SETS[id]).map(([id, n]) => {
      const set = SETS[id];
      return h('div', { class: 'small setline' }, h('b', { style: { color: set.color } }, set.name + ' ' + Math.min(n, setFull(id)) + '/' + setFull(id)), ' ',
        set.bonuses.map((b) => h('span', { class: n >= b.n ? 'up' : 'faded' }, '[' + b.n + '] ' + wording(b.desc) + '  ')));
    }),
  );
}

export function openGear({ full = false, onChange = null, onClose = null, title = 'Loadout', tab = 'katana' } = {}) {
  const save = profile.save;
  const state = { tab, slot: tab === 'armour' || tab === 'dye' ? 'head' : 'blade', dye: null, salv: new Set() };
  const body = h('div', { class: 'gbody' });
  const tabs = h('div', { class: 'tabs' });
  const tabList = full ? [['katana', { mace: 'Mace', spear: 'Spear' }[heldWeapon()] || 'Katana'], ['armour', 'Armour'], ['sets', 'Sets'], ['fuse', 'Fuse'], ['salvage', 'Salvage'], ['dye', 'Dye']] : [['katana', { mace: 'Mace', spear: 'Spear' }[heldWeapon()] || 'Katana'], ['armour', 'Armour'], ['sets', 'Sets']];
  if (hasSecond(save)) tabList.splice(1, 0, ['second', heldWeapon() !== 'katana' ? 'On your back' : 'Second sword']);
  const goldEl = h('span', { class: 'gold' });
  const panel = h('div', { class: 'panel gear' },
    h('div', { class: 'ghead' }, h('h2', {}, title), goldEl, btn('Close', () => ov.close(), 'sm alt')),
    tabs, body,
  );
  const ov = openOverlay(panel, { onClose });

  const changed = () => {
    profile.write();
    if (onChange) onChange();
    render();
    celebrateSets(profile.stats());
  };

  function renderTabs() {
    tabs.innerHTML = '';
    for (const [id, label] of tabList) {
      tabs.appendChild(h('button', {
        class: 'tab' + (state.tab === id ? ' on' : ''), type: 'button',
        onclick: () => {
          audio.play('ui');
          state.tab = id;
          if ((id === 'katana' || id === 'second') && !KATANA_SLOTS.includes(state.slot)) state.slot = 'blade';
          if (id === 'armour' && !ARMOUR_SLOTS.includes(state.slot)) state.slot = 'head';
          render();
        },
      }, label));
    }
  }

  function renderEquip() {
    const two = state.tab === 'second';
    const slots = state.tab === 'armour' ? ARMOUR_SLOTS : KATANA_SLOTS;
    const worn = two ? save.second : save.equipped;
    const eqIds = equippedIds(save);
    const dyes = equippedDyes(save);
    const ids2 = hasSecond(save) ? secondIds(save) : {};
    const second = activeSecond(save);
    const weapon = heldWeapon();
    const cur = computeStats(eqIds, { second, weapon });
    // the stats if this part went in: on the second sword, or on the first (a
    // part taken off the second trades places)
    const tryPart = (it) => {
      if (two) return computeStats(eqIds, { second: { ...ids2, [state.slot]: it.id }, weapon });
      const fromTwo = save.second && save.second[state.slot] === it.uid;
      return computeStats({ ...eqIds, [state.slot]: it.id }, { second: fromTwo ? { ...ids2, [state.slot]: eqIds[state.slot] } : second, weapon });
    };
    const preview = two ? (ids2.blade ? pixelImg(weaponPreview(ids2, secondDyes(save), 1, 'katana'), 3, 'kprev') : h('div', { class: 'small' }, 'The sheath is empty. Pick a blade.'))
      : state.tab === 'katana' ? pixelImg(weaponPreview(eqIds, dyes, 1), 3, 'kprev') : dollCanvas(profile.gear(), 4);
    const as = two ? 'katana' : weapon; // the second sword stays a sword
    const slotBtns = h('div', { class: 'slots' }, slots.map((slot) => {
      const it = itemByUid(save, worn[slot]);
      const def = it && ITEMS[it.id];
      return h('button', {
        class: 'slot' + (state.slot === slot ? ' on' : ''), type: 'button',
        style: def ? { borderColor: RARITY[def.rarity].color } : {},
        onclick: () => { audio.play('ui'); state.slot = slot; render(); },
      }, it ? pixelImg(itemIcon(it.id, it.dye, 16, as), 2) : h('span', { class: 'empty' }, '-'), h('span', {}, slotName(slot, as).split(' ')[0]));
    }));
    const owned = save.inventory.filter((it) => ITEMS[it.id].slot === state.slot && !(two && save.equipped[state.slot] === it.uid))
      .sort((a, b) => RARITY[ITEMS[b.id].rarity].i - RARITY[ITEMS[a.id].rarity].i);
    const list = h('div', { class: 'ilist' }, owned.length ? owned.map((it) => {
      const isEq = worn[state.slot] === it.uid;
      const onTwo = !two && save.second && save.second[state.slot] === it.uid;
      const diff = isEq ? null : diffLine(cur, tryPart(it));
      return itemRow(it, {
        equipped: isEq, diff, weapon: as,
        right: isEq ? h('span', { class: 'tag eq' }, 'EQUIPPED') : h('span', { class: 'tag' }, onTwo ? 'SWAP' : 'EQUIP'),
        onclick: () => {
          if (isEq) {
            if (!two) return;
            clearSecond(save, state.slot); // tap again to take it off
          } else if (two) equipSecond(save, it.uid);
          else equip(save, it.uid);
          audio.play(ITEMS[it.id].slot in { head: 1, body: 1, legs: 1, feet: 1 } ? 'uiOk' : 'forge');
          changed();
        },
      });
    }) : h('div', { class: 'small' }, 'Nothing for this slot yet. Slice fruit to find more.'));
    body.append(h('div', { class: 'gcols' },
      h('div', { class: 'gleft' }, h('div', { class: 'prev' }, preview), slotBtns, statsCard(cur), two && weapon !== 'katana' ? h('div', { class: 'small' }, 'The ' + weapon + ' needs both hands, so this sword stays on your back. It still counts: 35% of its numbers, all of its set parts, and its special powers.') : two ? h('div', { class: 'small' }, 'It cuts just after the first sword, for 60% of its own damage. Its other stats count for 35%. Its parts count fully towards sets (the same part twice counts once), and its special powers join the wheel.') : null, h('div', { class: 'small' }, 'Weight: ' + cur.weight + ' (' + cur.weightClass + ') - light: +5% move; heavy: slower, no flinch.')),
      h('div', { class: 'gright' }, h('h3', {}, slotName(state.slot, as)), list),
    ));
  }

  function freeItems() {
    const eq = new Set([...Object.values(save.equipped), ...Object.values(save.second || {})]);
    return save.inventory.filter((it) => !eq.has(it.uid) && !ITEMS[it.id].key);
  }

  function renderFuse() {
    const groups = new Map();
    for (const it of freeItems()) {
      const d = ITEMS[it.id];
      if (RARITIES.indexOf(d.rarity) >= RARITIES.indexOf('epic')) continue;
      const k = d.slot + '|' + d.rarity;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(it);
    }
    const rows = [...groups.entries()].filter(([, v]) => v.length >= 3).map(([k, v]) => {
      const [slot, rarity] = k.split('|');
      const next = RARITIES[RARITIES.indexOf(rarity) + 1];
      return h('div', { class: 'fuserow' },
        h('div', { class: 'icons' }, v.slice(0, 3).map((it) => pixelImg(itemIcon(it.id, it.dye, 16), 2))),
        h('div', { class: 'meta' }, h('div', { style: { color: RARITY[rarity].color } }, '3 ' + RARITY[rarity].name + ' ' + slotName(slot)),
          h('div', { class: 'small' }, '\u2192 1 random ', h('b', { style: { color: RARITY[next].color } }, RARITY[next].name), ' ' + slotName(slot) + ' (' + v.length + ' available)')),
        btn('Fuse', () => {
          const pick = v.slice(0, 3);
          const ids = pick.map((it) => it.id);
          if (!canFuse(ids)) return;
          const out = fuse(new Rng((Date.now() ^ save.nextUid * 7919) >>> 0), ids);
          if (!out) return;
          removeItems(save, pick.map((it) => it.uid));
          addItem(save, out);
          save.stats.fused = (save.stats.fused || 0) + 1;
          audio.play('forge');
          setTimeout(() => audio.play('item', { rarity: RARITY[ITEMS[out].rarity].i }), 250);
          reveal(out);
          changed();
        }, 'sm'),
      );
    });
    body.append(h('div', { class: 'gpad' },
      h('p', { class: 'small' }, 'Fusion: three unequipped items of the same slot and rarity become one random item of the next rarity (up to Epic).'),
      rows.length ? rows : h('p', {}, 'No fusable sets yet. You need 3 of the same slot and rarity.'),
    ));
  }

  function renderSalvage() {
    const items = freeItems().sort((a, b) => RARITY[ITEMS[a.id].rarity].i - RARITY[ITEMS[b.id].rarity].i);
    for (const uid of state.salv) if (!items.some((it) => it.uid === uid)) state.salv.delete(uid);
    let total = 0;
    for (const it of items) if (state.salv.has(it.uid)) total += salvageValue(it.id);
    const list = h('div', { class: 'ilist' }, items.length ? items.map((it) => itemRow(it, {
      selected: state.salv.has(it.uid),
      right: h('span', { class: 'tag' }, '\u25CF ' + salvageValue(it.id)),
      onclick: () => {
        if (state.salv.has(it.uid)) state.salv.delete(it.uid);
        else state.salv.add(it.uid);
        audio.play('ui');
        render();
      },
    })) : h('p', {}, 'Nothing to salvage (equipped and key items are protected).'));
    body.append(h('div', { class: 'gpad' },
      h('div', { class: 'rowbar' },
        btn('Select commons', () => { for (const it of items) if (ITEMS[it.id].rarity === 'common') state.salv.add(it.uid); render(); }, 'sm alt'),
        btn('Clear', () => { state.salv.clear(); render(); }, 'sm alt'),
        h('button', {
          class: 'btn sm', type: 'button', disabled: total === 0,
          onclick: () => {
            if (!total) return;
            save.stats.salvaged = (save.stats.salvaged || 0) + state.salv.size;
            removeItems(save, [...state.salv]);
            save.gold += total;
            state.salv.clear();
            audio.play('coin');
            toast('Salvaged for ' + total + ' gold');
            changed();
          },
        }, 'Salvage (+' + total + ' gold)'),
      ),
      list,
    ));
  }

  function renderDye() {
    const owned = Object.entries(save.dyes).filter(([, n]) => n > 0);
    const eqIds = equippedIds(save);
    const dyes = equippedDyes(save);
    const palette = h('div', { class: 'dyes' }, owned.length ? owned.map(([id, n]) => h('button', {
      class: 'dyebtn' + (state.dye === id ? ' on' : ''), type: 'button', title: DYES[id].name,
      onclick: () => { state.dye = id; audio.play('ui'); render(); },
    }, h('span', { class: 'sw', style: { background: DYES[id].color } }), DYES[id].name + ' \u00D7' + n)) : h('p', { class: 'small' }, 'No dyes yet. Fruit sometimes drop them.'));
    const targets = h('div', { class: 'slots' }, [...DYEABLE.map((s) => [s, save.equipped]), ...(hasSecond(save) ? [['tsuka', save.second], ['saya', save.second]] : [])].map(([slot, worn]) => {
      const it = itemByUid(save, worn[slot]);
      if (!it) return null;
      return h('button', {
        class: 'slot', type: 'button',
        onclick: () => {
          if (!state.dye) return toast('Pick a dye first');
          if ((save.dyes[state.dye] || 0) <= 0) return;
          it.dye = state.dye;
          save.dyes[state.dye]--;
          audio.play('uiOk');
          changed();
        },
      }, pixelImg(itemIcon(it.id, it.dye, 16), 2), h('span', {}, slotName(slot).split(' ')[0] + (worn === save.second ? ' 2' : '')),
      it.dye ? h('span', { class: 'x', onclick: (e) => { e.stopPropagation(); delete it.dye; changed(); } }, '\u00D7') : null);
    }));
    body.append(h('div', { class: 'gcols' },
      h('div', { class: 'gleft' }, h('div', { class: 'prev' }, dollCanvas(profile.gear(), 4), pixelImg(weaponPreview(eqIds, dyes, 1), 2, 'kprev'))),
      h('div', { class: 'gright' }, h('h3', {}, 'Dyes'), palette, h('h3', {}, 'Apply to'), targets,
        h('p', { class: 'small' }, 'Dyes recolour armour, the handle wrap and the sheath. Click \u00D7 to wash a dye out (the dye is used up).')),
    ));
  }

  function render() {
    goldEl.textContent = '\u25CF ' + save.gold;
    renderTabs();
    body.innerHTML = '';
    if (state.tab === 'katana' || state.tab === 'armour' || state.tab === 'second') renderEquip();
    else if (state.tab === 'sets') renderSets(body, state, changed, render);
    else if (state.tab === 'fuse') renderFuse();
    else if (state.tab === 'salvage') renderSalvage();
    else renderDye();
  }
  render();
  return ov;
}

// Loot reveal card (fusion results, boss rewards).
export function reveal(id, onDone) {
  const def = partDef(id);
  const r = RARITY[def.rarity];
  const card = h('div', { class: 'panel reveal r-' + def.rarity, style: { borderColor: r.color } },
    h('div', { class: 'beam', style: { background: r.color } }),
    pixelImg(itemIcon(id, null, 32), 3, 'big'),
    h('h2', { style: { color: r.color } }, def.name),
    h('div', { class: 'small' }, r.name + ' ' + slotName(def.slot)),
    h('div', { class: 'st' }, statText(def)),
    def.ability ? h('div', { class: 'ab' }, wording(ABILITIES[def.ability].name + ': ' + ABILITIES[def.ability].desc)) : null,
    btn('Nice!', () => ov.close()),
  );
  const ov = openOverlay(card, { onClose: onDone, cls: 'dim' });
  return ov;
}
