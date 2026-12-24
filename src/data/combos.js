// Cutting combos (prompt_3): button sequences, how hard they hit and what else
// they do. The sim lives in sim/combat.js + sim/world.js (comboMove); this is the
// list the pause menu and the first-time pop-ups show.
import { input } from '../core/input.js';
import { settings } from '../core/settings.js';

export const COMBOS = [
  {
    id: 'stab', name: 'Three-Cut', power: 'x1 / x1.15 / x1.7 (x2.2 if all three land)',
    does: 'A vertical cut, a horizontal cut, then a long stab that reaches further.',
    keys: ['slash', 'slash', 'slash'], touch: 'SLASH, SLASH, SLASH', pad: ['slash', 'slash', 'slash'],
  },
  {
    id: 'sweep', name: 'Low Sweep', power: 'x1.2',
    does: 'A cut along the ground. Knocks fruit over and leaves them dizzy (bosses only reel).',
    keys: ['down', 'slash'], touch: 'stick DOWN + SLASH (or slide + SLASH)', pad: ['down', 'slash'],
  },
  {
    id: 'slam', name: 'Back-flip Slam', power: 'x1.6 shockwave',
    does: 'Jump, then slash at once: flip back out of harm, then drive the sword into the ground.',
    keys: ['jump', 'slash'], touch: 'JUMP then SLASH quickly', pad: ['jump', 'slash'],
  },
  {
    id: 'quick', name: 'Quick Draw', power: 'x1.3 + draw bonus',
    does: 'Stand still and the samurai sheathes the sword. Slash from the saya to draw and cut in one motion.',
    keys: ['(stand still)', 'slash'], touch: '(stand still) then SLASH', pad: ['(stand still)', 'slash'],
  },
];

const KEY_NAMES = { Space: 'SPACE', ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', ArrowDown: 'DOWN', ArrowUp: 'UP', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', Escape: 'ESC', Enter: 'ENTER' };
const keyName = (code) => KEY_NAMES[code] || code.replace(/^Key|^Digit/, '');

function bindName(action, mode) {
  if (action.startsWith('(')) return action;
  if (mode === 'pad') {
    if (action === 'down') return 'DOWN';
    const PAD = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT'];
    const i = settings.padBindings && settings.padBindings[action];
    return i != null && PAD[i] ? PAD[i] : action.toUpperCase();
  }
  const b = settings.bindings && settings.bindings[action];
  return b && b[0] ? keyName(b[0]) : action.toUpperCase();
}

// "S + J" style text for the device in use.
export function comboInput(id, mode = input.mode) {
  const c = COMBOS.find((x) => x.id === id);
  if (!c) return '';
  if (mode === 'touch') return c.touch;
  const list = mode === 'pad' ? c.pad : c.keys;
  return list.map((a) => bindName(a, mode)).join(' > ');
}
