// Settings overlay (P16): graphics tier (auto-detected, can cut back or
// improve), cosmetic toggles, audio, accessibility, display, and controls
// with keyboard / gamepad remapping and hold/tap options.
import { settings, saveSettings, DEFAULT_BINDINGS, DEFAULT_PAD, PAD_NAMES } from '../../core/settings.js';
import { quality } from '../../core/quality.js';
import { input } from '../../core/input.js';
import { CB_NAMES } from '../../core/a11y.js';
import { h, btn, openOverlay, toast } from './dom.js';
import { pwaEnabled, resetCache } from '../../core/pwa.js';

const KEY_NAMES = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'R-Shift', Escape: 'Esc', Enter: 'Enter', ArrowLeft: '\u2190', ArrowRight: '\u2192', ArrowUp: '\u2191', ArrowDown: '\u2193', ControlLeft: 'Ctrl', ControlRight: 'R-Ctrl', AltLeft: 'Alt', Tab: 'Tab', Backspace: 'Bksp' };
export const keyName = (c) => (c ? KEY_NAMES[c] || c.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ') : '-');

// Remappable keyboard actions, grouped. Actions in the same group can't share a key.
const KB_ACTIONS = [
  ['left', 'Move left', 'play'], ['right', 'Move right', 'play'], ['jump', 'Jump', 'play'], ['up', 'Climb', 'play'],
  ['down', 'Down / slide / drop', 'play'], ['slash', 'Slice (key)', 'play'], ['parry', 'Parry', 'play'],
  ['specialFire', 'Special', 'play'], ['specialPrev', 'Previous special', 'play'], ['specialNext', 'Next special', 'play'],
  ['item1', 'Quick slot 1', 'play'], ['item2', 'Quick slot 2', 'play'], ['item3', 'Quick slot 3', 'play'], ['item4', 'Quick slot 4', 'play'],
  ['itemCycle', 'Choose quick slot', 'play'], ['interact', 'Interact / open', 'ui'], ['gear', 'Loadout', 'play'], ['pause', 'Pause', 'play'],
  ['mapUp', 'Map: walk up', 'map'],
];
const BOTH = ['jump', 'up']; // these two may share a key
const PAD_ACTIONS = [
  ['jump', 'Jump / interact'], ['slash', 'Slice'], ['parry', 'Parry'], ['special', 'Special (hold to pick)'],
  ['specialPrev', 'Previous special'], ['specialNext', 'Next special'], ['item', 'Use quick slot'], ['itemCycle', 'Choose quick slot'],
  ['gear', 'Loadout'], ['pause', 'Pause'],
];

function row(label, control, hint) {
  return h('label', { class: 'srow' }, h('span', {}, label, hint ? h('small', {}, ' ' + hint) : null), control);
}
function select(value, options, onChange) {
  return h('select', { onchange: (e) => onChange(e.target.value) }, options.map(([v, l]) => h('option', { value: v, selected: String(v) === String(value) ? '' : null }, l)));
}
function toggle(key, after) {
  return h('input', { type: 'checkbox', checked: !!settings[key], onchange: (e) => { saveSettings({ [key]: e.target.checked }); if (after) after(); } });
}
function range(key, min, max, step) {
  return h('input', { type: 'range', min, max, step, value: settings[key], oninput: (e) => saveSettings({ [key]: parseFloat(e.target.value) }) });
}

// Capture the next key press for a binding. Escape cancels; Backspace clears.
function captureKey(onKey) {
  const note = h('div', { class: 'panel narrow capture' }, h('h2', {}, 'Press a key'), h('p', { class: 'small' }, 'Esc cancels \u00B7 Backspace clears this slot'));
  const ov = openOverlay(note, { closable: false });
  input.enabled = false;
  const done = () => {
    window.removeEventListener('keydown', onDown, true);
    input.enabled = true;
    input.clear();
    ov.close();
  };
  const onDown = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.code === 'Escape') return done();
    done();
    onKey(e.code === 'Backspace' ? null : e.code);
  };
  window.addEventListener('keydown', onDown, true);
}

// Capture the next gamepad button.
function capturePad(onBtn) {
  const note = h('div', { class: 'panel narrow capture' }, h('h2', {}, 'Press a button'), h('p', { class: 'small' }, 'on your controller \u00B7 Esc cancels'));
  const ov = openOverlay(note, { closable: false });
  input.enabled = false;
  const start = (input.pad.raw || []).slice();
  let raf = 0;
  const done = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onEsc, true);
    input.enabled = true;
    ov.close();
  };
  const onEsc = (e) => { if (e.code === 'Escape') { e.stopImmediatePropagation(); done(); } };
  window.addEventListener('keydown', onEsc, true);
  const poll = () => {
    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
    const p = pads.find((g) => g && g.connected);
    if (p) {
      for (let i = 0; i < p.buttons.length; i++) {
        const down = p.buttons[i].pressed || p.buttons[i].value > 0.5;
        if (down && !start[i]) { done(); onBtn(i); return; }
        if (!down) start[i] = false;
      }
    }
    raf = requestAnimationFrame(poll);
  };
  poll();
}

function controlsSection() {
  const wrap = h('div', {});
  const render = () => {
    wrap.innerHTML = '';
    const b = settings.bindings;
    const kb = h('table', { class: 'keys remap' }, KB_ACTIONS.map(([a, label, grp]) => h('tr', {},
      h('td', {}, label),
      [0, 1, ...(BOTH.includes(a) ? [2] : [])].map((i) => h('td', {}, h('button', {
        class: 'kbtn', type: 'button',
        onclick: () => captureKey((code) => {
          const next = { ...settings.bindings };
          const list = (next[a] || []).slice();
          if (code) {
            // take the key away from other actions in the same group
            for (const [o, , g2] of KB_ACTIONS) if (o !== a && g2 === grp && next[o] && !(BOTH.includes(o) && BOTH.includes(a))) next[o] = next[o].filter((c) => c !== code);
            list[i] = code;
          } else list.splice(i, 1);
          next[a] = [...new Set(list.filter(Boolean))];
          saveSettings({ bindings: next });
          render();
        }),
      }, keyName((b[a] || [])[i])))),
    )));
    const pb = settings.padBindings;
    const pad = h('table', { class: 'keys remap' }, PAD_ACTIONS.map(([a, label]) => h('tr', {},
      h('td', {}, label),
      h('td', {}, h('button', {
        class: 'kbtn', type: 'button',
        onclick: () => capturePad((i) => {
          const next = { ...settings.padBindings };
          const prev = next[a];
          for (const o in next) if (o !== a && next[o] === i) next[o] = prev; // swap
          next[a] = i;
          saveSettings({ padBindings: next });
          render();
        }),
      }, PAD_NAMES[pb[a]] || 'B' + pb[a])),
    )));
    wrap.append(
      h('div', { class: 'cols' },
        h('div', {},
          h('h3', {}, 'Keyboard'),
          kb,
        ),
        h('div', {},
          h('h3', {}, 'Options'),
          row('Parry', select(settings.parryMode, [['tap', 'Tap each time'], ['hold', 'Hold to keep parrying']], (v) => saveSettings({ parryMode: v }))),
          row('Special key', select(settings.specialMode, [['press', 'Fire on press'], ['release', 'Hold to pick, fire on release']], (v) => saveSettings({ specialMode: v }))),
          h('div', { class: 'small' }, 'Mouse: left click slices (drag to swipe); right click fires the special (hold + scroll to pick).'),
          h('h3', {}, 'Gamepad'),
          pad,
          h('div', { class: 'row' },
            btn('Reset keyboard', () => { saveSettings({ bindings: { ...DEFAULT_BINDINGS } }); render(); toast('Keyboard reset'); }, 'sm alt'),
            btn('Reset gamepad', () => { saveSettings({ padBindings: { ...DEFAULT_PAD } }); render(); toast('Gamepad reset'); }, 'sm alt')),
        ),
      ),
    );
  };
  render();
  return wrap;
}

export function openSettings(onClose, { extra = null } = {}) {
  const det = quality.detected;
  const tierSel = () => select(settings.graphics, [
    ['auto', 'Auto (' + det + ')'],
    ['low', 'Low - fastest'],
    ['medium', 'Medium'],
    ['high', 'High - prettiest'],
  ], (v) => {
    saveSettings({ graphics: v });
    quality.apply();
  });
  const info = quality.info;
  const probe = `cores ${info.cores ?? '?'} \u00B7 mem ${info.mem ?? '?'}GB` + (info.p90 ? ` \u00B7 frame p90 ${info.p90.toFixed(1)}ms` : '');
  const tabs = [['general', 'General'], ['access', 'Accessibility'], ['controls', 'Controls']];
  const body = h('div', { class: 'sbody' });
  const tabBar = h('div', { class: 'tabs' });
  const show = (id) => {
    for (const c of tabBar.children) c.classList.toggle('on', c.dataset.id === id);
    body.innerHTML = '';
    if (id === 'general') {
      body.appendChild(h('div', { class: 'cols' },
        h('div', {},
          h('h3', {}, 'Graphics'),
          row('Quality', tierSel(), ''),
          h('div', { class: 'small' }, probe),
          row('Screen shake', toggle('shake')),
          row('Flashes', toggle('flashes')),
          row('Particles', toggle('particles')),
          row('Parallax backdrop', toggle('parallax')),
          row('Retro filter', select(settings.retro, [
            ['auto', 'Auto'],
            ['off', 'Off'],
            ['scan', 'Scanlines'],
            ['crt', 'CRT'],
          ], (v) => saveSettings({ retro: v })), ''),
          row('Chunky pixels', toggle('chunky')),
          row('Show FPS', toggle('showFps')),
          h('h3', {}, 'Audio'),
          row('Master', range('master', 0, 1, 0.05)),
          row('Music', range('music', 0, 1, 0.05)),
          row('Effects', range('sfx', 0, 1, 0.05)),
        ),
        h('div', {},
          h('h3', {}, 'Display'),
          row('Speedrun timer', toggle('speedrunTimer')),
          row('Skip cutscenes already seen', toggle('skipSeen')),
          row('Finisher close-ups', toggle('finishers'), 'slow motion on Perfect Cut and triple cut kills'),
          row('Special power close-ups', select(settings.powerCloseups, [['full', 'Full'], ['short', 'Short'], ['off', 'Off']], (v) => saveSettings({ powerCloseups: v })), 'your katana, up close, when you use a special power'),
          h('h3', {}, 'Touch controls'),
          row('Button size', range('touchSize', 0.75, 1.4, 0.05)),
          row('Opacity', range('touchOpacity', 0.25, 1, 0.05)),
          row('Left-handed', toggle('lefty'), 'swaps the two sticks'),
          row('Play upright', toggle('upright'), 'do not ask to turn the phone'),
          pwaEnabled() ? h('h3', {}, 'App') : null,
          pwaEnabled() ? h('div', { class: 'row' }, btn('Reset cache', () => resetCache(), 'sm alt'), h('span', { class: 'small' }, ' Fetch a fresh copy of the game. Saves are kept.')) : null,
          extra,
        ),
      ));
    } else if (id === 'access') {
      body.appendChild(h('div', { class: 'cols' },
        h('div', {},
          h('h3', {}, 'Pace'),
          row('Moving road', select(String(settings.roadSpeed), [['1', 'Normal'], ['0.75', 'Slower'], ['0.5', 'Half speed']], (v) => saveSettings({ roadSpeed: +v }))),
          h('div', { class: 'small' }, 'How fast the Path of the Edge pushes you on. Applies from the next level you enter.'),
          h('h3', {}, 'Vision'),
          row('Colourblind palette', select(settings.colorblind, Object.entries(CB_NAMES), (v) => saveSettings({ colorblind: v }))),
          h('div', { class: 'small' }, 'Recolours health bars, boss bars and damage numbers.'),
          row('Reduce flashing', h('input', { type: 'checkbox', checked: !settings.flashes, onchange: (e) => saveSettings({ flashes: !e.target.checked }) })),
          row('Reduce screen shake', h('input', { type: 'checkbox', checked: !settings.shake, onchange: (e) => saveSettings({ shake: !e.target.checked }) })),
          row('Hide headgear', toggle('hideHeadgear'), 'cosmetic only'),
          h('div', { class: 'small' }, 'Rarity always shows as an icon shape as well as a colour.'),
        ),
        h('div', {},
          h('h3', {}, 'Timing'),
          row('Assist mode', select(settings.gameSpeed, [[1, 'Off (100% speed)'], [0.75, 'On (75% speed)']], (v) => saveSettings({ gameSpeed: parseFloat(v) }))),
          h('div', { class: 'small' }, 'Slows the whole game, fruit and you alike.'),
          row('Aim assist', select(settings.aimAssist, [['auto', 'Auto (touch only)'], ['on', 'On'], ['off', 'Off']], (v) => saveSettings({ aimAssist: v }))),
          row('Parry', select(settings.parryMode, [['tap', 'Tap each time'], ['hold', 'Hold to keep parrying']], (v) => saveSettings({ parryMode: v }))),
          h('div', { class: 'small' }, 'Skip cutscenes: hold Esc, a pad\u2019s Start, or press and hold the screen.'),
        ),
      ));
    } else {
      body.appendChild(controlsSection());
    }
  };
  for (const [id, label] of tabs) tabBar.appendChild(h('button', { class: 'tab', type: 'button', 'data-id': id, onclick: () => show(id) }, label));
  const panel = h('div', { class: 'panel settings' }, h('h2', {}, 'Settings'), tabBar, body, h('div', { class: 'row-end' }, btn('Done', () => ov.close())));
  const ov = openOverlay(panel, { onClose });
  show('general');
  return ov;
}
