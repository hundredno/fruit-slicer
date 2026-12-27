// The test panel, down the side of the screen. It has a file of its own, so
// nobody downloads it unless their save has it (see data/admin.js).
import { h, toast, closeAll, overlayCount } from './dom.js';
import { profile } from '../profile.js';
import { scenes } from '../scenes/manager.js';
import { levelScene } from '../scenes/level.js';
import { dojoScene } from '../scenes/dojo/arena.js';
import { ITEMS } from '../../data/items.js';
import { partDef, slotName } from '../../data/mace.js';
import { SETS } from '../../data/sets.js';
import { RARITY } from '../../data/rarity.js';
import { FRUITS } from '../../data/fruits.js';
import { PATHS } from '../../data/paths.js';
import { levelDef } from '../../data/levels.js';
import { ABILITIES } from '../../data/abilities.js';
import { grantSecond, hasSecond } from '../../core/save.js';
import { roadIds, nextLevel, chooseWeapon, canChoose, startNewGamePlus, canNewGamePlus, healthBars } from '../progress.js';
import { input } from '../../core/input.js';
import { audio } from '../../core/audio.js';
import * as T from '../adminTools.js';

const CSS = `
#admin{position:absolute;right:0;top:calc(40px + env(safe-area-inset-top));bottom:0;z-index:15;display:flex;align-items:flex-start;pointer-events:none;font-size:var(--fs-s)}
#admin>*{pointer-events:auto}
#admin .atab{writing-mode:vertical-rl;font:inherit;background:#b3203a;color:#fff;border:2px solid #000;border-right:0;padding:10px 5px;cursor:pointer}
#admin .abody{width:min(250px,72vw);max-height:100%;overflow:auto;background:#1d1430f5;border:2px solid #000;padding:8px;display:none;touch-action:pan-y}
#admin.open .abody{display:block}
#admin h4{color:#ffcf4a;font-size:var(--fs-s);margin:10px 0 4px;text-transform:uppercase}
#admin h4:first-child{margin-top:0}
#admin .g{display:grid;grid-template-columns:1fr 1fr;gap:4px}
#admin .g .w{grid-column:1/-1}
#admin .b{font:inherit;color:#f4ecd8;background:#3b2a52;border:2px solid #000;padding:6px 4px;cursor:pointer;min-height:32px}
#admin .b:hover{background:#4b3868}#admin .b.on{background:#2f6b2f}#admin .b[disabled]{opacity:.4}
#admin select,#admin input{width:100%;max-width:none;font:inherit;background:#0d0912;color:#f4ecd8;border:2px solid #5a4a6a;padding:5px;margin-bottom:4px;text-transform:none;letter-spacing:0;text-align:left;user-select:text;-webkit-user-select:text}
#admin .i{opacity:.75;margin:3px 0}`;

let root = null, body = null, pending = 0;
const pick = { item: '', set: '', level: '', fruit: 'apple', find: '' };

const world = () => (scenes.name === 'level' ? levelScene.world : scenes.name === 'dojo' ? dojoScene.world : null);
const say = (t) => toast(t, 2200);

// After a change to the save: write it, and let the scene show it.
function changed({ map = false } = {}) {
  profile.write();
  const w = world();
  if (map) {
    if (scenes.name === 'level' || scenes.name === 'map') scenes.go('map', { arrived: map === true ? undefined : map });
  } else if (w && scenes.name === 'level') {
    w.applyStats(profile.stats());
    levelScene.renderer.setGear(profile.gear());
    Object.assign(w.food, profile.save.food);
  } else if (scenes.name === 'map') scenes.cur.refreshLook();
  render();
}
// Run something in the level; closes menus first so the game is running.
function inLevel(fn) {
  const w = scenes.name === 'level' && levelScene.world;
  if (!w || levelScene.ended) return say('Only in a level');
  if (overlayCount()) { closeAll(); levelScene.modal = null; levelScene.pause(false); }
  fn(w);
}

const B = (label, fn, cls = '', on = false) => h('button', {
  type: 'button', class: 'b ' + cls + (on ? ' on' : ''),
  onclick: (e) => { audio.play('ui'); e.currentTarget.blur(); fn(); },
}, label);
const sel = (key, opts) => h('select', { onchange: (e) => { pick[key] = e.target.value; e.target.blur(); } }, opts.map(([v, t]) => h('option', { value: v, selected: pick[key] === v }, t)));

function itemOptions() {
  const f = pick.find.toLowerCase();
  const list = Object.values(ITEMS).filter((d) => !f || (d.name + ' ' + partDef(d.id).name + ' ' + (d.set || '') + ' ' + d.rarity + ' ' + d.slot + ' ' + (d.ability ? ABILITIES[d.ability].name : '')).toLowerCase().includes(f))
    .sort((a, b) => a.slot.localeCompare(b.slot) || RARITY[b.rarity].i - RARITY[a.rarity].i || a.name.localeCompare(b.name));
  if (!list.some((d) => d.id === pick.item)) pick.item = list.length ? list[0].id : '';
  return list.map((d) => [d.id, partDef(d.id).name + ' (' + slotName(d.slot).split(' ')[0] + ', ' + RARITY[d.rarity].name + ')']);
}

function killBoss() {
  inLevel((w) => {
    const r = T.killBoss(w);
    if (!r) return say('No boss here');
    if (r === 'killed') return say('Boss killed');
    // the arena opens first; the blow lands a moment later
    clearInterval(pending);
    let n = 0;
    pending = setInterval(() => {
      if (levelScene.world !== w || ++n > 40) return clearInterval(pending);
      if (w.fruits.some((f) => f.boss && !f.dead)) {
        clearInterval(pending);
        T.killBoss(w);
        say('Boss killed');
      }
    }, 100);
  });
}

function render() {
  const save = profile.save;
  if (!root || !save) return;
  const at = body.scrollTop;
  const cheats = (save.cheats = save.cheats || {});
  const next = nextLevel(save);
  const ids = roadIds(save);
  if (!ids.includes(pick.level)) pick.level = next || ids[0];
  if (!SETS[pick.set]) pick.set = Object.keys(SETS)[0];
  const itemSel = h('span', {});
  const fillItems = () => { itemSel.innerHTML = ''; itemSel.append(sel('item', itemOptions())); };
  fillItems();
  body.innerHTML = '';
  body.append(
    h('h4', {}, 'Levels'),
    h('div', { class: 'i' }, next ? 'Next: ' + next + ' ' + levelDef(next).name : canChoose(save) ? 'Story done: choose a weapon' : 'Everything is cleared', ' \u00B7 ' + healthBars(save) + ' bars' + (save.ng ? ' \u00B7 NG+' + save.ng : '')),
    h('div', { class: 'g' },
      B('Clear next level', () => clear(1)), B('Clear next 5', () => clear(5)),
      B('Win this level', () => inLevel((w) => T.winLevel(w))), B('Finish the story', () => { T.finishStory(save); say('Story finished'); changed({ map: '6-10' }); }),
      h('div', { class: 'w' }, sel('level', ids.map((id) => [id, id + ' ' + levelDef(id).name]))),
      B('Play it', () => scenes.go('level', { levelId: pick.level })), B('Clear up to it', () => { say(T.clearUpTo(save, pick.level) + ' levels cleared'); changed({ map: true }); }),
      ...(canChoose(save) ? Object.values(PATHS).filter((p) => p.ready).map((p) => B('Choose ' + p.weapon, () => { chooseWeapon(save, p.id); say(p.name + ' is open'); changed({ map: true }); }, 'w')) : []),
      B('New Game+', () => { if (!canNewGamePlus(save)) T.finishStory(save); startNewGamePlus(save); say('New Game+ ' + save.ng); changed({ map: true }); }),
      B('Reset levels', () => { T.resetProgress(save); say('Progress reset; gear kept'); changed({ map: true }); })),
    h('h4', {}, 'Fight'),
    h('div', { class: 'g' }, T.CHEATS.map(([id, name, desc]) => {
      const b = B(name, () => {
        cheats[id] = !cheats[id];
        profile.write();
        const w = world();
        if (w && scenes.name === 'level') w.cheat = cheats;
        render();
      }, '', cheats[id]);
      b.title = desc;
      return b;
    }),
    B('Kill boss', killBoss), B('Go to boss', () => inLevel((w) => { if (!T.toBoss(w)) say('You are there'); })),
    B('Kill all in view', () => inLevel((w) => say(T.killFruits(w) + ' cut'))), B('Next shrine', () => inLevel((w) => T.nextShrine(w))),
    B('Full health, powers and lanterns', () => inLevel((w) => T.healFull(w)), 'w'),
    h('div', { class: 'w' }, sel('fruit', Object.keys(FRUITS).map((id) => [id, FRUITS[id].name + (FRUITS[id].boss ? ' (boss)' : '')]))),
    B('Spawn one', () => inLevel((w) => T.spawn(w, pick.fruit))), B('Spawn five', () => inLevel((w) => T.spawn(w, pick.fruit, 5)))),
    h('h4', {}, 'Sets'),
    sel('set', Object.keys(SETS).map((id) => [id, SETS[id].name + ': ' + ABILITIES[SETS[id].power].name])),
    h('div', { class: 'g' }, B('Give and wear', () => { T.giveSet(save, pick.set); say(SETS[pick.set].name + ' set on'); changed(); }), B('Give only', () => { T.giveSet(save, pick.set, null); say('In your bag'); changed(); }),
      B('Wear, sword parts on the 2nd', () => { T.giveSet(save, pick.set, 'second'); say(SETS[pick.set].name + ' set on'); changed(); }, 'w')),
    h('h4', {}, 'Items'),
    h('input', { type: 'text', placeholder: 'Find: name, slot, rarity...', value: pick.find, oninput: (e) => { pick.find = e.target.value; fillItems(); } }),
    itemSel,
    h('div', { class: 'g' }, B('Give', () => item(null)), B('Give and wear', () => item('first')), B('On the second sword', () => item('second'), 'w'),
      B('Key parts', () => { say(T.giveKeys(save) + ' given'); changed(); }), B('Every item', () => { say(T.giveAll(save) + ' given'); changed(); }),
      B('+10,000 gold', () => { save.gold += 10000; changed(); }), B('Full food', () => { T.giveFood(save); say('Food filled'); changed(); }),
      B('Dyes +5', () => { T.giveDyes(save); say('Dyes given'); changed(); }), hasSecond(save) ? B('Take 2nd sword', () => { save.second = null; changed(); }) : B('Second sword', () => { grantSecond(save); say('Second sword given'); changed(); })),
  );
  body.scrollTop = at;

  function item(wear) {
    if (!pick.item) return say('Pick an item');
    T.give(save, pick.item, wear);
    say(partDef(pick.item).name + (wear ? ' on' : ' given'));
    changed();
  }
  function clear(n) {
    const done = T.clearNext(save, n);
    if (!done.length) return say(canChoose(save) ? 'Choose a weapon first' : 'Nothing left to clear');
    say('Cleared ' + (done.length > 1 ? done[0] + ' to ' + done.at(-1) : done[0]));
    changed({ map: done.at(-1) });
  }
}

export function show(on) {
  if (!root) {
    if (!on) return;
    document.head.append(h('style', {}, CSS));
    body = h('div', { class: 'abody' });
    root = h('div', { id: 'admin' }, h('button', { type: 'button', class: 'atab', title: 'Test panel (F2)', onclick: toggle }, 'ADMIN'), body);
    // typing or tapping here never reaches the game
    for (const ev of ['pointerdown', 'mousedown', 'wheel', 'keydown']) root.addEventListener(ev, (e) => { if (e.code !== 'F2') e.stopPropagation(); });
    document.getElementById('app').append(root);
    window.addEventListener('keydown', (e) => { if (e.code === 'F2' && root.style.display !== 'none') { e.preventDefault(); toggle(); } });
  }
  root.style.display = on ? '' : 'none';
  if (on) render();
}
function toggle() {
  root.classList.toggle('open');
  input.clear();
  render();
}
