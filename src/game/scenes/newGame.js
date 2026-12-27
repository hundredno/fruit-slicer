// New game: type a name -> forge a starter katana (1 of 3 commons per slot,
// live preview + stat card) -> pick a starter outfit (paper-doll preview) ->
// short skippable intro.
import { h, btn, openOverlay, pixelImg } from '../ui/dom.js';
import { statText } from '../ui/gear.js';
import { drawMenuBackdrop } from './backdrop.js';
import { scenes } from './manager.js';
import { profile } from '../profile.js';
import { newSave } from '../../core/save.js';
import { input } from '../../core/input.js';
import { audio } from '../../core/audio.js';
import { ITEMS, KATANA_SLOTS, SLOT_NAMES, STARTER_KATANA, STARTER_OUTFITS } from '../../data/items.js';
import { computeStats, statLines } from '../sim/equipment.js';
import { setHeld } from '../../data/mace.js';
import { DIFFICULTY } from '../sim/world.js';
import { itemIcon } from '../render/worldRenderer.js';
import { katanaPreview } from '../../gfx/katanaArt.js';
import { bakeSamurai, CELL_W, CELL_H } from '../../gfx/samurai.js';
import { makeCanvas, ctx2d } from '../../gfx/canvas.js';

const NAMES = ['KENJI', 'YUKI', 'HANA', 'RYO', 'AKANE', 'TAKA', 'MIO', 'SORA', 'JIN', 'REN'];

function doll(equipped, scale = 4) {
  const b = bakeSamurai(equipped, {});
  const c = makeCanvas(CELL_W, CELL_H);
  ctx2d(c).drawImage(b.atlas, b.index.idle0 * CELL_W, 0, CELL_W, CELL_H, 0, 0, CELL_W, CELL_H);
  return pixelImg(c, scale, 'doll');
}

function statTable(stats, keys) {
  const lines = statLines(stats).filter(([k]) => keys.includes(k));
  return h('table', { class: 'stats' }, lines.map(([k, v]) => h('tr', {}, h('td', {}, k), h('td', {}, v))));
}

export const newGameScene = {
  t: 0,
  enter() {
    setHeld('katana'); // everyone starts with a sword, whatever the last save carried
    this.t = 0;
    this.name = '';
    this.katana = {};
    for (const s of KATANA_SLOTS) this.katana[s] = STARTER_KATANA[s][0];
    this.outfit = 0;
    this.difficulty = 'normal';
    this.stepName();
  },
  exit() {
    profile.sync();
    if (this.ov) this.ov.close();
  },
  swap(content) {
    if (this.ov) this.ov.close();
    this.ov = openOverlay(content, { closable: false, cls: 'dim' });
  },

  stepName() {
    const field = h('input', { type: 'text', maxlength: 12, placeholder: NAMES[Math.floor(Math.random() * NAMES.length)], autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Your name' });
    field.value = this.name;
    field.addEventListener('input', () => {
      const v = field.value.toUpperCase().replace(/[^A-Z0-9 _-]/g, '').slice(0, 12);
      if (v !== field.value) field.value = v;
    });
    const go = () => {
      this.name = (field.value.trim() || field.placeholder).toUpperCase();
      audio.play('uiOk');
      this.stepForge();
    };
    field.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    const diffs = h('div', { class: 'diffs' }, Object.values(DIFFICULTY).map((d) => {
      const el = h('button', { type: 'button', class: 'diff' + (this.difficulty === d.id ? ' on' : ''), onclick: () => {
        this.difficulty = d.id;
        for (const c of diffs.children) c.classList.toggle('on', c === el);
        audio.play('ui');
      } }, h('b', {}, d.name), h('span', { class: 'small' }, d.desc));
      return el;
    }));
    this.swap(h('div', { class: 'panel narrow' },
      h('h2', {}, 'Who walks the Orchard Road?'),
      h('p', { class: 'small' }, 'Your name is shown above your head and above your health bar.'),
      field,
      h('h3', {}, 'Difficulty'),
      diffs,
      h('p', { class: 'small' }, 'You can change it later from the map menu.'),
      h('div', { class: 'row-end' }, btn('Back', () => scenes.go('title'), 'alt'), btn('Next', go)),
    ));
    setTimeout(() => field.focus(), 50);
  },

  stepForge() {
    const wrap = h('div', { class: 'panel forge' });
    const render = () => {
      wrap.innerHTML = '';
      const stats = computeStats({ ...this.katana, ...STARTER_OUTFITS[this.outfit].items });
      wrap.append(
        h('h2', {}, 'The Forge - craft your first katana'),
        h('div', { class: 'forgetop' },
          h('div', { class: 'prev' }, pixelImg(katanaPreview(this.katana, {}, 1), 5, 'kprev')),
          statTable(stats, ['Damage', 'Reach', 'Attack speed', 'Parry window', 'Crit chance', 'Luck', 'Quick-draw']),
        ),
        h('div', { class: 'choices' }, KATANA_SLOTS.map((slot) => h('div', { class: 'crow' },
          h('div', { class: 'clabel' }, SLOT_NAMES[slot]),
          STARTER_KATANA[slot].map((id) => {
            const d = ITEMS[id];
            return h('button', {
              class: 'choice' + (this.katana[slot] === id ? ' on' : ''), type: 'button',
              onclick: () => { this.katana[slot] = id; audio.play('forge'); render(); },
            }, pixelImg(itemIcon(id, null, 16), 2), h('span', { class: 'cn' }, d.name), h('span', { class: 'cs' }, statText(d) || d.desc || ''));
          }),
        ))),
        h('div', { class: 'row-end' },
          btn('Back', () => this.stepName(), 'alt'),
          btn('Random', () => { for (const s of KATANA_SLOTS) this.katana[s] = STARTER_KATANA[s][Math.floor(Math.random() * 3)]; audio.play('forge'); render(); }, 'alt'),
          btn('Next: outfit', () => this.stepOutfit()),
        ),
      );
    };
    render();
    this.swap(wrap);
  },

  stepOutfit() {
    const wrap = h('div', { class: 'panel forge' });
    const render = () => {
      wrap.innerHTML = '';
      wrap.append(
        h('h2', {}, 'Choose your outfit'),
        h('div', { class: 'outfits' }, STARTER_OUTFITS.map((o, i) => {
          const eq = { ...this.katana, ...o.items };
          const st = computeStats(eq);
          return h('button', {
            class: 'outfit' + (this.outfit === i ? ' on' : ''), type: 'button',
            onclick: () => { this.outfit = i; audio.play('uiOk'); render(); },
          },
          doll(eq, 4),
          h('b', {}, o.name),
          h('span', { class: 'small' }, o.desc),
          h('span', { class: 'small' }, 'Armour ' + st.armor + ' \u00B7 ' + st.weightClass + ' (' + st.weight + ')'),
          h('span', { class: 'small' }, 'Move ' + Math.round(st.moveMult * 100) + '% \u00B7 Jump ' + Math.round(st.jumpHeightMult * 100) + '%'),
          h('span', { class: 'pieces' }, Object.values(o.items).map((id) => ITEMS[id].name).join(', ')));
        })),
        h('div', { class: 'row-end' }, btn('Back', () => this.stepForge(), 'alt'), btn('Forge & begin', () => this.finish())),
      );
    };
    render();
    this.swap(wrap);
  },

  finish() {
    audio.play('fanfare');
    const save = newSave({ name: this.name, katana: this.katana, outfit: STARTER_OUTFITS[this.outfit].items, outfitId: STARTER_OUTFITS[this.outfit].id, difficulty: this.difficulty });
    profile.set(save);
    // the intro cutscene plays on the world map
    scenes.go('map');
  },

  update() {
    this.t++;
    input.consume(() => ({ x: 0, y: 0 }));
  },
  render(g, vw, vh) {
    drawMenuBackdrop(g, vw, vh, this.t, { scroll: 0.15 });
  },
};
