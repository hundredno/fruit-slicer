// The choice of weapon after the ending (prompt_4, M10.4): keep the katana, or
// have the swordsmith reforge it. It asks twice and says what it locks.
import { h, btn, openOverlay, toast, pixelImg } from './dom.js';
import { profile } from '../profile.js';
import { scenes } from '../scenes/manager.js';
import { PATHS, pathIds } from '../../data/paths.js';
import { loadPath } from '../../data/levels.js';
import { chooseWeapon, canChoose } from '../progress.js';
import { weaponPreview } from '../../gfx/maceArt.js';
import { audio } from '../../core/audio.js';

export function openFork({ onDone } = {}) {
  const save = profile.save;
  const gear = profile.gear();
  const again = !canChoose(save); // a free second choice: a new weapon is ready
  const cards = Object.values(PATHS).map((p) => h('div', { class: 'dojogame' + (p.ready ? ' next' : '') },
    h('div', { class: 'grow' },
      h('b', { style: { color: p.color } }, p.weapon), h('span', { class: 'small' }, ' \u00B7 ' + p.name),
      p.ready ? h('div', { class: 'prev', style: { minHeight: '40px', margin: '6px 0' } }, pixelImg(weaponPreview(gear.equipped, gear.dyes, 1, p.id), 2), p.id === 'katana' && gear.second ? pixelImg(weaponPreview(gear.second, gear.dyes2, 1, 'katana'), 2) : null) : null,
      h('div', { class: 'small' }, p.desc),
      h('div', { class: 'small hl' }, p.ready ? pathIds(p.id).length + ' levels. The last one gives a health bar.' : 'Still in the forge. Coming in an update.')),
    p.ready ? h('div', { class: 'menu', style: { minWidth: '0' } },
      btn('Try it', () => scenes.go('level', { levelId: 'test', practice: true, weapon: p.id }), 'sm alt'),
      btn('Choose', () => confirm(p), 'sm')) : null));
  const ov = openOverlay(h('div', { class: 'panel village' },
    h('h2', {}, again ? 'Choose once more' : 'The fork in the road'),
    h('p', { class: 'say' }, again ? 'A new weapon has left the forge. You chose before it was ready, so you may choose again, once.'
      : 'The Heart is cut, and the road splits in three. I can keep your katana as it is, or melt it into something else. Each weapon has a road of its own.'),
    h('div', { class: 'dojolist' }, cards),
    h('div', { class: 'row-end' }, btn('Not yet', () => ov.close(), 'alt'))));

  function confirm(p) {
    const early = Object.values(PATHS).filter((x) => !x.ready);
    const c = openOverlay(h('div', { class: 'panel confirm' },
      h('h2', {}, p.weapon + ': are you sure?'),
      h('p', {}, 'This choice is locked until you start New Game+. Only the ' + p.name + ' will be open to you; the other two roads stay shut.'),
      h('p', { class: 'small' }, 'Your parts, sets, powers and dyes all stay as they are' + (gear.second ? (p.id === 'katana' ? ', and so does your second sword.' : '. The second sword rides on your back: it counts for stats and sets, but the ' + p.weapon.toLowerCase() + ' needs both hands.') : '.')),
      early.length ? h('p', { class: 'small hl' }, 'The ' + early.map((x) => x.weapon.toLowerCase()).join(' and the ') + ' are not ready yet. When a new weapon arrives you may change your mind, once, for free.') : null,
      h('div', { class: 'row-end' }, btn('Go back', () => c.close(), 'alt'), btn('Lock it in: ' + p.weapon, () => {
        if (!chooseWeapon(save, p.id)) return;
        profile.write();
        audio.play('fanfare');
        c.close();
        ov.close();
        toast(p.name + ' is open: south of the Rotten Grove', 3200);
        loadPath(p.id).catch(() => {});
        if (onDone) onDone();
      }))));
  }
  return ov;
}
