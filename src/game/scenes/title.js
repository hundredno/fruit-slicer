// Title: animated backdrop, quality sampling (spec 2.3), New Game / Continue /
// Settings. The DOM loading overlay doubles as the title menu so the first
// paint and the interactive menu are the same screen.
import { dollGear } from '../../core/a11y.js';
import { h, btn, openOverlay } from '../ui/dom.js';
import { openComingSoon } from '../ui/soon.js';
import { openSettings } from '../ui/settingsPanel.js';
import { drawMenuBackdrop, drawHoppers } from './backdrop.js';
import { scenes } from './manager.js';
import { profile } from '../profile.js';
import { saves, slotSummary, importCode, SLOT_COUNT } from '../../core/save.js';
import { audio } from '../../core/audio.js';
import { toast } from '../ui/dom.js';
import { fmtTime } from '../render/hud.js';
import { quality } from '../../core/quality.js';
import { input } from '../../core/input.js';
import { bakeSamurai, drawSamurai } from '../../gfx/samurai.js';
import { drawKatana } from '../../gfx/katanaArt.js';
import { bakeWeapon } from '../../gfx/maceArt.js';
import { handOffset } from '../../gfx/samurai.js';
import { STARTER_OUTFITS, STARTER_KATANA } from '../../data/items.js';

const DEFAULT_LOOK = { ...STARTER_OUTFITS[2].items, blade: STARTER_KATANA.blade[0], tsuba: STARTER_KATANA.tsuba[0], tsuka: STARTER_KATANA.tsuka[0], saya: STARTER_KATANA.saya[0], kashira: STARTER_KATANA.kashira[0] };

export const titleScene = {
  t: 0,
  enter() {
    this.t = 0;
    const loading = document.getElementById('loading');
    loading.classList.remove('hidden');
    loading.classList.add('title');
    document.getElementById('loadbar').classList.add('hidden');
    const menu = document.getElementById('titlemenu');
    menu.classList.remove('hidden');
    menu.innerHTML = '';
    const save = profile.load();
    if (save) menu.appendChild(btn('Continue - ' + save.name, () => scenes.go('map')));
    menu.appendChild(btn(save ? 'Save slots' : 'New game', () => (save || saves.all().some(Boolean) ? openSlots() : scenes.go('newgame')), save ? 'alt' : ''));
    menu.appendChild(btn('Settings', () => openSettings(), 'alt'));
    menu.appendChild(btn('Multiplayer: coming soon', () => openComingSoon(), 'alt soonbtn'));
    audio.music('title');
    const gear = save ? profile.gear() : { equipped: DEFAULT_LOOK, dyes: {} };
    this.doll = bakeSamurai(...dollGear(gear));
    this.katana = bakeWeapon(gear.weapon, gear.equipped, gear.dyes);
    if (!quality.sampled) {
      quality.startSampling();
      quality.sampled = true;
    }
  },
  exit() {
    const loading = document.getElementById('loading');
    loading.classList.add('hidden');
  },
  update() {
    this.t++;
    input.consume(() => ({ x: 0, y: 0 }));
  },
  render(g, vw, vh) {
    const gy = drawMenuBackdrop(g, vw, vh, this.t, { scroll: 0.6 });
    drawHoppers(g, vw, gy, this.t);
    const x = Math.round(vw * 0.2), frame = 'run' + (Math.floor(this.t / 6) % 6);
    drawSamurai(g, this.doll, frame, x, gy, 1);
    const ho = handOffset(this.doll, frame, 1);
    drawKatana(g, this.katana, x + ho.x, gy + ho.y, 0.5, 1);
  },
};

export function confirmBox(text, onYes, yes = 'Yes', no = 'Cancel') {
  const ov = openOverlay(h('div', { class: 'panel confirm' },
    h('p', {}, text),
    h('div', { class: 'row-end' }, btn(no, () => ov.close(), 'alt'), btn(yes, () => { ov.close(); onYes(); })),
  ));
  return ov;
}

// Three save slots (P13): continue, start new, delete or import into a slot.
export function openSlots() {
  const body = h('div', { class: 'slots3' });
  const render = () => {
    body.innerHTML = '';
    const all = saves.all();
    for (let i = 0; i < SLOT_COUNT; i++) {
      const s = all[i];
      const sum = slotSummary(s);
      const cur = i === saves.slot;
      body.appendChild(h('div', { class: 'slotcard' + (cur ? ' on' : '') },
        h('div', { class: 'nm' }, 'Slot ' + (i + 1) + (sum ? ' \u00B7 ' + sum.name : ' \u00B7 empty')),
        sum ? h('div', { class: 'small' }, 'Act ' + sum.act + ' \u00B7 ' + sum.cleared + ' roads cleared \u00B7 ' + sum.difficulty + ' \u00B7 ' + fmtTime(Math.round(sum.playTime * 60)) + ' played \u00B7 \u25CF ' + sum.gold) : h('div', { class: 'small' }, 'Start a new samurai here.'),
        h('div', { class: 'row' },
          sum ? btn('Play', () => { saves.select(i); profile.load(); ov.close(); scenes.go('map'); }) : btn('New game', () => { saves.select(i); profile.save = null; ov.close(); scenes.go('newgame'); }),
          sum ? btn('Delete', () => confirmBox('Delete ' + sum.name + ' in slot ' + (i + 1) + '? This cannot be undone.', () => { saves.clear(i); if (i === saves.slot) profile.save = null; render(); }), 'alt') : null,
          btn('Import', () => {
            const ta = h('textarea', { class: 'code', rows: 4, placeholder: 'Paste a save code' });
            const iv = openOverlay(h('div', { class: 'panel narrow' }, h('h2', {}, 'Import into slot ' + (i + 1)), ta,
              h('div', { class: 'row-end' }, btn('Cancel', () => iv.close(), 'alt'), btn('Import', () => {
                const d = importCode(ta.value);
                if (!d) return toast('That save code is not valid');
                const go = () => { saves.write(d, i); iv.close(); render(); toast('Imported ' + d.name); };
                if (sum) confirmBox('Replace ' + sum.name + '?', go); else go();
              }))));
          }, 'alt'),
        )));
    }
  };
  render();
  const ov = openOverlay(h('div', { class: 'panel narrow' }, h('h2', {}, 'Save slots'), body, h('div', { class: 'row-end' }, btn('Close', () => ov.close(), 'alt'))));
  return ov;
}
