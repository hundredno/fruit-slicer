// Village NPC panels (P10) and the map menu: forge, shop, sushi chef (quick
// slots), dojo (its games, practice, Fruitpedia), tailor (dyes), side
// quests; settings, achievements, save export/import, difficulty.
import { partDef } from '../../data/mace.js';
import { h, btn, openOverlay, toast, pixelImg } from './dom.js';
import { openGear, itemRow } from './gear.js';
import { dojoGames } from './dojoMenu.js';
import { openSettings } from './settingsPanel.js';
import { confirmBox } from '../scenes/title.js';
import { scenes } from '../scenes/manager.js';
import { profile } from '../profile.js';
import { npcPortrait, NPCS } from '../../gfx/npcArt.js';
import { spriteIcon } from '../../gfx/fruitArt.js';
import { itemIcon } from '../render/worldRenderer.js';
import { fmtTime } from '../render/hud.js';
import { ITEMS } from '../../data/items.js';
import { RARITY } from '../../data/rarity.js';
import { FOOD, FOOD_IDS } from '../../data/food.js';
import { DYES } from '../../data/dyes.js';
import { FRUITS } from '../../data/fruits.js';
import { ELEMENTS } from '../../data/elements.js';
import { QUESTS } from '../../data/quests.js';
import { DIFFICULTY } from '../sim/world.js';
import { buyItem, buyFood, buyDye, rollShop, claimQuest, questAvailable, isCleared, totalStars, STAR_REWARDS, canNewGamePlus, startNewGamePlus, canChoose, canRechoose } from '../progress.js';
import { openFork } from './forkPanel.js';
import { PATHS } from '../../data/paths.js';
import { exportCode, importCode, saves } from '../../core/save.js';
import { ACHIEVEMENTS, achievements } from '../achievements.js';
import { audio } from '../../core/audio.js';
import { statText } from './gear.js';

const LINES = {
  swordsmith: [
    ['fork', 'You carry a sword that has nothing left to prove. Sit. We should talk about what it becomes next.'],
    ['1-1', 'Your blade is young, but so is the road. Bring me what you find and I will make it sing.'],
    ['1-5', 'Three of a kind make one better. Bring me matching parts and watch the forge work.'],
    ['1-14', 'The Shogun waits at the keep. Go heavy if you must, but keep your feet quick.'],
    ['2-1', 'The Mythical Blade sleeps. Every part must wake before it does. Keep going.'],
    [null, 'The steel remembers every cut. So should you.'],
  ],
  merchant: [
    ['1-6', 'Kuro\u2019s stall, back in business thanks to you! Stock changes after every cleared road.'],
    [null, 'Gold for goods, goods for gold. Never mythicals, mind you. Those you earn.'],
  ],
  chef: [
    ['1-2', 'Hungry? Sushi in your quick slots keeps you on your feet. Press 1 to 4 in a level.'],
    ['1-6', 'Salmon for strength, tuna for toughness, tamago for speed. Ramen when it all goes wrong.'],
    [null, 'A smoke bomb is the best recipe I know: it saves everything you found when the road turns bad.'],
  ],
  dojo: [
    ['ended', 'The Heart is cut and the orchards breathe. But a blade at rest grows dull. Walk the road again?'],
    ['1-3', 'Parry the moment a blow lands and time itself bows. Practise here any time.'],
    ['1-6', 'A Perfect Cut comes from the tip of the blade, aimed true. Spacing, then aim.'],
    [null, 'The Trials never end. How long can your spirit last?'],
  ],
  tailor: [
    ['1-4', 'Dyes, darling! Fruit drop them, chests hide them, and I make them sing on your armour.'],
    [null, 'Heavy armour shrugs off blows but slows your feet. Light armour dances. Choose your style.'],
  ],
};

function line(save, npc) {
  for (const [until, text] of LINES[npc] || [[null, '...']]) {
    if (until === 'fork') { if (canChoose(save)) return text; continue; }
    if (until === 'ended') { if (save.flags.ended) return text; continue; }
    if (!until || !isCleared(save, until)) return text;
  }
  return '...';
}

function header(npc, text) {
  const d = NPCS[npc];
  return h('div', { class: 'npchead' },
    pixelImg(npcPortrait(npc, 36), 2, 'portrait'),
    h('div', {}, h('h2', {}, d.name), h('p', { class: 'say' }, text)));
}

function questList(save, npc, rerender) {
  const qs = QUESTS.filter((q) => q.npc === npc && questAvailable(save, q));
  if (!qs.length) return null;
  return h('div', { class: 'quests' }, h('h3', {}, 'Side quests'), qs.map((q) => {
    const st = save.quests[q.id] || { n: 0, done: false, claimed: false };
    const rw = q.reward;
    const rtxt = [rw.gold ? rw.gold + ' gold' : '', rw.item ? partDef(rw.item).name : '', rw.dye ? DYES[rw.dye].name + ' dye' : '', rw.food ? Object.entries(rw.food).map(([k, n]) => n + ' ' + FOOD[k].name).join(', ') : ''].filter(Boolean).join(', ');
    return h('div', { class: 'quest' + (st.claimed ? ' claimed' : st.done ? ' done' : '') },
      h('div', { class: 'qn' }, q.name, h('span', { class: 'small' }, ' \u00B7 ' + q.desc)),
      h('div', { class: 'small' }, st.claimed ? 'Completed' : 'Progress ' + st.n + ' / ' + q.target + ' \u00B7 Reward: ' + rtxt),
      st.done && !st.claimed ? btn('Claim', () => {
        claimQuest(save, q.id);
        profile.write();
        audio.play('fanfare');
        toast('Quest complete: ' + q.name);
        achievements.check(save, {});
        rerender();
      }) : null);
  }));
}

export function openVillage(npc, { onChange } = {}) {
  const save = profile.save;
  const body = h('div', {});
  const panel = h('div', { class: 'panel village' }, body);
  const ov = openOverlay(panel, { onClose: () => onChange && onChange() });
  const rerender = () => {
    body.innerHTML = '';
    body.appendChild(header(npc, line(save, npc)));
    const svc = SERVICES[npc] ? SERVICES[npc](save, rerender, ov, onChange) : null;
    if (svc) body.appendChild(svc);
    const ql = questList(save, npc, rerender);
    if (ql) body.appendChild(ql);
    body.appendChild(h('div', { class: 'row-end' }, btn('Leave', () => ov.close(), 'alt')));
  };
  rerender();
  return ov;
}

const SERVICES = {
  swordsmith(save, rerender, ov, onChange) {
    return h('div', { class: 'menu' },
      canChoose(save) || canRechoose(save) ? btn('The fork in the road: choose your weapon', () => openFork({ onDone: rerender })) : null,
      save.path ? h('p', { class: 'small hl' }, 'Your weapon: ' + PATHS[save.path.id].weapon + ' \u00B7 ' + PATHS[save.path.id].name + ' (until New Game+)') : null,
      btn('Forge: gear, fuse, salvage', () => openGear({ full: true, title: 'Forge', onChange })),
      h('p', { class: 'small' }, 'Fuse three items of the same slot and rarity into one of the next rarity (up to Epic). Salvage spare parts for gold.'));
  },
  merchant(save, rerender) {
    if (!save.shop) rollShop(save);
    const sh = save.shop;
    const gold = h('div', { class: 'small hl' }, '\u25CF ' + save.gold + ' gold \u00B7 new stock after each cleared road');
    const items = h('div', { class: 'shop' }, sh.items.map((it, k) => {
      const d = partDef(it.id);
      const r = RARITY[d.rarity];
      return h('div', { class: 'shoprow' + (it.sold ? ' sold' : '') },
        pixelImg(itemIcon(it.id, null, 18), 2),
        h('div', { class: 'grow' }, h('div', { style: { color: r.color } }, r.icon + ' ' + d.name), h('div', { class: 'small' }, statText(d))),
        it.sold ? h('span', { class: 'tag' }, 'Sold') : btn('\u25CF ' + it.price, () => {
          if (!buyItem(save, k)) return toast('Not enough gold');
          audio.play('coin');
          profile.write();
          rerender();
        }, save.gold >= it.price ? '' : 'alt'));
    }));
    const food = h('div', { class: 'shop' }, FOOD_IDS.filter((id) => !FOOD[id].rare).map((id) => {
      const f = FOOD[id];
      const have = save.food[id] || 0;
      return h('div', { class: 'shoprow' },
        h('span', { class: 'sw', style: { background: f.color } }),
        h('div', { class: 'grow' }, h('div', {}, f.name + ' (' + have + '/' + f.max + ')'), h('div', { class: 'small' }, f.desc)),
        btn('\u25CF ' + f.price, () => {
          if (have >= f.max) return toast('You can carry ' + f.max + ' at most');
          if (!buyFood(save, id)) return toast('Not enough gold');
          audio.play('coin');
          profile.write();
          rerender();
        }, save.gold >= f.price && have < f.max ? '' : 'alt'));
    }));
    const dyes = h('div', { class: 'shop' }, sh.dyes.map((d, k) => h('div', { class: 'shoprow' + (d.sold ? ' sold' : '') },
      h('span', { class: 'sw', style: { background: DYES[d.dye].color } }),
      h('div', { class: 'grow' }, DYES[d.dye].name + ' dye'),
      d.sold ? h('span', { class: 'tag' }, 'Sold') : btn('\u25CF ' + d.price, () => {
        if (!buyDye(save, k)) return toast('Not enough gold');
        audio.play('coin');
        profile.write();
        rerender();
      }, save.gold >= d.price ? '' : 'alt'))));
    return h('div', {}, gold, h('h3', {}, 'Gear'), items, h('h3', {}, 'Food & items'), food, h('h3', {}, 'Dyes'), dyes);
  },
  chef(save, rerender) {
    const opts = FOOD_IDS;
    const slots = save.quick.map((id, i) => h('label', { class: 'qslot' }, 'Slot ' + (i + 1) + ' ',
      h('select', {
        onchange: (e) => {
          const v = e.target.value || null;
          const j = save.quick.indexOf(v);
          if (v && j >= 0 && j !== i) save.quick[j] = save.quick[i];
          save.quick[i] = v;
          profile.write();
          rerender();
        },
      }, h('option', { value: '' }, '(empty)'), opts.map((k) => h('option', { value: k, selected: id === k ? '' : null }, FOOD[k].name + ' (' + (save.food[k] || 0) + ')'))),
    ));
    const pouch = h('div', { class: 'small' }, 'Pouch: ' + FOOD_IDS.filter((k) => save.food[k] > 0).map((k) => FOOD[k].name + ' \u00D7' + save.food[k]).join(', ') || 'empty');
    return h('div', {}, h('h3', {}, 'Quick slots (keys 1-4)'), h('div', { class: 'qslots' }, slots), pouch,
      h('p', { class: 'small' }, 'In a level press 1-4, or on a pad press X to use the selected slot and Back to change it. Ramen heals fully; a smoke bomb escapes with your loot.'));
  },
  dojo(save, rerender, ov) {
    return h('div', { class: 'menu' },
      dojoGames(save),
      btn('Practice run (no loot)', () => scenes.go('level', { levelId: 'test', practice: true }), 'alt'),
      btn('Fruitpedia', () => openPedia(), 'alt'),
      canNewGamePlus(save) ? btn('Begin New Game+ ' + ((save.ng || 0) + 1), () => confirmBox(
        'Walk the road again from 1-1 with everything you carry. Level clears, secrets and map chests reset; fruit grow stronger, ' +
        'many turn elite, and every drop rolls twice. Difficulty stays ' + DIFFICULTY[save.difficulty].name + ' for the whole cycle.',
        () => {
          startNewGamePlus(save);
          profile.write();
          achievements.check(save, {});
          ov.close();
          scenes.go('map', { ngStart: true });
        }, 'Begin', 'Not yet')) : null,
      save.ng ? h('p', { class: 'small hl' }, 'New Game+ ' + save.ng + ': fruit hit harder and drop better loot.') : null);
  },
  tailor(save, rerender, ov, onChange) {
    const owned = Object.entries(save.dyes).filter(([, n]) => n > 0);
    return h('div', { class: 'menu' },
      btn('Dye your armour', () => openGear({ full: true, title: 'Tailor', tab: 'dye', onChange })),
      h('p', { class: 'small' }, owned.length ? 'Your dyes: ' + owned.map(([d, n]) => DYES[d].name + ' \u00D7' + n).join(', ') : 'No dyes yet. Fruit and chests drop them; the shop sells a few.'));
  },
};

// ---------- Fruitpedia (P15) ----------
export function openPedia() {
  const save = profile.save;
  const list = Object.entries(FRUITS).filter(([, d]) => d.pedia !== false);
  const known = list.filter(([k]) => save.pedia[k]).length;
  const cards = list.map(([k, d]) => {
    const e = save.pedia[k];
    if (!e) return h('div', { class: 'pedia unknown' }, h('div', { class: 'pic' }, '?'), h('div', { class: 'nm' }, '???'), h('div', { class: 'small' }, d.captain ? 'A Captain' : 'Not yet sliced'));
    const weak = e.kills >= 5 ? d.weak.map((x) => ELEMENTS[x] ? ELEMENTS[x].name : x).join(', ') || 'none' : '? (slice 5)';
    const res = e.kills >= 10 ? d.resist.map((x) => ELEMENTS[x] ? ELEMENTS[x].name : x).join(', ') || 'none' : '? (slice 10)';
    return h('div', { class: 'pedia' },
      pixelImg(spriteIcon(k, 32), 1, 'pic'),
      h('div', { class: 'nm' }, d.name + (d.captain ? ' \u2605' : '')),
      d.title ? h('div', { class: 'small' }, d.title) : null,
      h('div', { class: 'small' }, d.lore || ''),
      h('div', { class: 'small' }, 'Sliced: ' + e.kills + ' \u00B7 Weak: ' + weak + ' \u00B7 Resists: ' + res));
  });
  const ov = openOverlay(h('div', { class: 'panel wide' }, h('h2', {}, 'Fruitpedia'), h('div', { class: 'small' }, known + ' / ' + list.length + ' recorded'), h('div', { class: 'pediagrid' }, cards), h('div', { class: 'row-end' }, btn('Close', () => ov.close(), 'alt'))));
}

export function openAchievements() {
  const save = profile.save;
  const n = achievements.count(save);
  const ov = openOverlay(h('div', { class: 'panel wide' },
    h('h2', {}, 'Achievements'),
    h('div', { class: 'small' }, n + ' / ' + ACHIEVEMENTS.length + ' \u00B7 Stars: ' + totalStars(save)),
    h('div', { class: 'achgrid' }, ACHIEVEMENTS.map((a) => h('div', { class: 'ach' + (save.ach[a.id] ? ' on' : '') }, h('div', { class: 'nm' }, (save.ach[a.id] ? '\u2605 ' : '\u2606 ') + a.name), h('div', { class: 'small' }, a.desc)))),
    h('h3', {}, 'Star rewards'),
    h('div', { class: 'small' }, STAR_REWARDS.map((r) => (save.starRewards.includes(r.stars) ? '\u2713 ' : '') + r.stars + '\u2605: ' + r.label).join(' \u00B7 ')),
    h('h3', {}, 'Records'),
    h('div', { class: 'small' }, 'Play time ' + fmtTime(Math.round((save.stats.playTime || 0) * 60)) + ' \u00B7 Fruit sliced ' + save.stats.kills + ' \u00B7 Best combo ' + save.stats.bestCombo + ' \u00B7 Perfect parries ' + save.stats.perfectParries + ' \u00B7 Perfect cuts ' + (save.stats.perfectCuts || 0)),
    h('div', { class: 'row-end' }, btn('Close', () => ov.close(), 'alt'))));
}

// ---------- save export / import (P13) ----------
export function openSaveTools() {
  const save = profile.save;
  const code = exportCode(save);
  const ta = h('textarea', { class: 'code', readonly: '', rows: 4 }, code);
  const imp = h('textarea', { class: 'code', rows: 3, placeholder: 'Paste a save code here' });
  const file = h('input', { type: 'file', accept: '.txt,.json,application/json,text/plain', class: 'hidden' });
  const doImport = (text) => {
    const data = importCode(text);
    if (!data) return toast('That save code is not valid');
    confirmBox('Replace the samurai in slot ' + (saves.slot + 1) + ' (' + save.name + ') with ' + data.name + '?', () => {
      profile.set(data);
      toast('Save imported');
      ov.close();
      scenes.go('map');
    });
  };
  file.addEventListener('change', () => {
    const f = file.files && file.files[0];
    if (!f) return;
    f.text().then(doImport);
  });
  const ov = openOverlay(h('div', { class: 'panel narrow' },
    h('h2', {}, 'Save code'),
    h('p', { class: 'small' }, 'Your progress saves automatically in this browser (slot ' + (saves.slot + 1) + '). Copy this code to move it to another device, the offline file or the app.'),
    ta,
    h('div', { class: 'row' },
      btn('Copy', () => {
        ta.select();
        (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(() => toast('Copied'), () => { document.execCommand && document.execCommand('copy'); toast('Copied'); });
      }),
      btn('Download file', () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
        a.download = 'fruit-slicer-' + save.name.replace(/[^a-z0-9]/gi, '_') + '.txt';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }, 'alt'),
    ),
    h('h3', {}, 'Import'),
    imp, file,
    h('div', { class: 'row' }, btn('Import code', () => doImport(imp.value), 'alt'), btn('Load file', () => file.click(), 'alt')),
    h('div', { class: 'row-end' }, btn('Close', () => ov.close(), 'alt'))));
}

export function openMenu({ onChange } = {}) {
  const save = profile.save;
  const diffSel = h('select', {
    disabled: save.ng ? '' : null,
    title: save.ng ? 'Locked during New Game+' : null,
    onchange: (e) => {
      save.difficulty = e.target.value;
      profile.write();
      toast('Difficulty: ' + DIFFICULTY[save.difficulty].name);
    },
  }, Object.values(DIFFICULTY).map((d) => h('option', { value: d.id, selected: save.difficulty === d.id ? '' : null }, d.name)));
  const ov = openOverlay(h('div', { class: 'panel narrow' },
    h('h2', {}, 'Menu'),
    h('div', { class: 'small' }, save.name + ' \u00B7 slot ' + (saves.slot + 1) + ' \u00B7 \u25CF ' + save.gold + ' \u00B7 \u2605 ' + totalStars(save)),
    h('div', { class: 'menu' },
      btn('Resume', () => ov.close()),
      btn('Loadout', () => { ov.close(); openGear({ full: false, title: 'Loadout', onChange }); }, 'alt'),
      btn('Fruitpedia', () => openPedia(), 'alt'),
      btn('Achievements', () => openAchievements(), 'alt'),
      btn('Save code (export / import)', () => openSaveTools(), 'alt'),
      btn('Settings', () => openSettings(), 'alt'),
      h('label', { class: 'row' }, 'Difficulty ', diffSel),
      btn('Title screen', () => { ov.close(); scenes.go('title'); }, 'alt'),
    )));
  return ov;
}

export { itemRow };
