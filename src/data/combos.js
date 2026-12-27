// Cutting combos (prompt_3, prompt_4): button sequences, how hard they hit and what else
// they do. The sim lives in sim/combat.js + sim/world.js (comboMove); this is the
// list the pause menu and the first-time pop-ups show.
import { input } from '../core/input.js';
import { settings } from '../core/settings.js';

export const COMBOS = [
  {
    id: 'stab', only: 'katana', name: 'Three-Cut', power: 'x1 / x1.15 / x1.7 (x2.2 if all three land)',
    does: 'A vertical cut, a horizontal cut, then a long stab that reaches further.',
    keys: ['slash', 'slash', 'slash'], touch: 'SLASH, SLASH, SLASH', pad: ['slash', 'slash', 'slash'],
  },
  {
    id: 'sweep', name: 'Low Sweep', power: 'x1.2',
    does: 'A cut along the ground. Knocks fruit over and leaves them dizzy (bosses only reel).',
    keys: ['down', 'slash'], touch: 'stick DOWN + SLASH (or slide + SLASH)', pad: ['down', 'slash'],
  },
  {
    id: 'slam', only: 'katana', name: 'Back-flip Slam', power: 'x1.6 shockwave',
    does: 'Jump, then slash at once: flip back out of harm, then drive the sword into the ground.',
    keys: ['jump', 'slash'], touch: 'stick UP then SLASH quickly', pad: ['jump', 'slash'],
  },
  {
    id: 'quick', only: 'katana', name: 'Quick Draw', power: 'x1.3 + draw bonus',
    does: 'Stand still and the samurai sheathes the sword. Slash from the saya to draw and cut in one motion.',
    keys: ['(stand still)', 'slash'], touch: '(stand still) then SLASH', pad: ['(stand still)', 'slash'],
  },
  {
    id: 'swallow', name: 'Swallow Turn', power: 'x1.3',
    does: 'Turn round and slash at once: one cut that hits behind and in front of you.',
    keys: ['(turn round)', 'slash'], touch: '(turn round) then SLASH', pad: ['(turn round)', 'slash'],
  },
  {
    id: 'step', name: 'Step Cut', power: 'x1.4',
    does: 'A long lunge that closes the gap. It never carries you off a ledge.',
    keys: ['right', 'right', 'slash'], touch: 'flick the stick FORWARD twice, SLASH', pad: ['forward', 'forward', 'slash'],
  },
  {
    id: 'wall', name: 'Wall Cut', power: 'x1.5',
    does: 'Jump off a wall and slash: a flying cut across the gap.',
    keys: ['(wall jump)', 'slash'], touch: '(wall jump) then SLASH', pad: ['(wall jump)', 'slash'],
  },
  {
    id: 'helm', only: 'katana', name: 'Helm Splitter', power: 'x1.6, breaks shields',
    does: 'Drop straight down on their heads. Splits any shield below you.',
    keys: ['(in the air)', 'down + slash'], touch: '(in the air) stick DOWN + SLASH', pad: ['(in the air)', 'down + slash'],
  },
  {
    id: 'rising', only: 'katana', name: 'Rising Dragon', power: 'x1.6',
    does: 'An uppercut that throws fruit into the air. Needs solid ground (S + jump drops through thin platforms).',
    keys: ['down', 'jump', 'slash'], touch: 'stick DOWN, then UP, SLASH', pad: ['down', 'jump', 'slash'],
  },
  {
    id: 'riposte', name: 'Riposte', power: 'x1.8',
    does: 'Parry a hit, then slash: a fast stab that staggers the attacker.',
    keys: ['parry', '(a hit)', 'slash'], touch: 'PARRY a hit, then SLASH', pad: ['parry', '(a hit)', 'slash'],
  },
  {
    id: 'moon', not: 'spear', name: 'Moon Cut', power: 'x2.2',
    does: 'Hold slash until the blade shines, then let go: one huge cut.',
    keys: ['(hold)', 'slash', '(let go)'], touch: 'hold SLASH, let go when it shines', pad: ['(hold)', 'slash', '(let go)'],
  },
  {
    id: 'blossom', only: 'katana', name: 'Blossom Ender', power: 'x2.5',
    does: 'Land all three cuts of a Three-Cut, then finish with a spin that hits all round.',
    keys: ['slash', 'slash', 'slash', 'down + slash'], touch: 'SLASH x3 (all land), then stick DOWN + SLASH', pad: ['slash', 'slash', 'slash', 'down + slash'],
  },
  // two swords (M10): needs the second sword
  {
    id: 'xslash', two: true, name: 'Flying X-Slash', power: 'x1.4',
    does: 'Two quick slashes cross into an X that flies on, cutting everything in its way. A steadier rhythm still makes the Three-Cut.',
    keys: ['slash', 'slash', '(very quick)'], touch: 'SLASH, SLASH, very quick', pad: ['slash', 'slash', '(very quick)'],
  },
  {
    id: 'scissor', two: true, name: 'Scissor Lift', power: 'x1.8',
    does: 'Sweep their feet, then both swords close underneath and throw them into the air.',
    keys: ['down + slash', '(let go)', 'slash'], touch: 'stick DOWN + SLASH, then SLASH', pad: ['down + slash', '(let go)', 'slash'],
  },
  {
    id: 'meteor', two: true, name: 'Twin Meteor', power: 'x2',
    does: 'Slash again during the back flip: the slam lands with both swords and an X runs out both ways.',
    keys: ['jump', 'slash', 'slash'], touch: 'stick UP, SLASH, SLASH quickly', pad: ['jump', 'slash', 'slash'],
  },
  {
    id: 'crossing', two: true, name: 'Crossing Step', power: 'x2',
    does: 'Follow a Step Cut with another slash: you go right through, and the cuts open behind you.',
    keys: ['right', 'right', 'slash', 'slash'], touch: 'flick the stick FORWARD twice, SLASH, SLASH', pad: ['forward', 'forward', 'slash', 'slash'],
  },
  {
    id: 'twincounter', two: true, name: 'Twin Counter', power: 'x2.4',
    does: 'Follow a Riposte with the second sword.',
    keys: ['parry', '(a hit)', 'slash', 'slash'], touch: 'PARRY a hit, then SLASH, SLASH', pad: ['parry', '(a hit)', 'slash', 'slash'],
  },
  // the mace (M11)
  {
    id: 'drop', only: 'mace', name: 'Meteor Drop', power: 'x1.1 to x5.6, by how far you fall',
    does: 'Straight down onto a fruit, or beside it. From 3 blocks up it breaks shields and cracked floors. A hit throws you back up: hold jump to go higher.',
    keys: ['(in the air)', 'down + slash'], touch: '(in the air) stick DOWN + SLASH', pad: ['(in the air)', 'down + slash'],
  },
  {
    id: 'ring', only: 'mace', name: 'Ground Ring', power: 'x1.3 to x2.5, by how far you fell',
    does: 'Strike the ground just as you land: the shock runs out both ways.',
    keys: ['(land)', 'slash'], touch: '(land), then SLASH at once', pad: ['(land)', 'slash'],
  },
  {
    id: 'upswing', only: 'mace', name: 'Rising Swing', power: 'x1.5',
    does: 'Throws the fruit up and takes you with it, ready for a drop.',
    keys: ['down', 'jump', 'slash'], touch: 'stick DOWN, then UP, SLASH', pad: ['down', 'jump', 'slash'],
  },
  // the spear (M12)
  {
    id: 'lance', only: 'spear', name: 'Lance Charge', power: 'x0.4 to x2 for each fruit in the way, then up to x4.8, by your speed',
    does: 'Hold slash: the spear comes up. Run, and its point goes through one fruit after another. Let go for a long last thrust. A full charge at a run breaks shields.',
    keys: ['(hold)', 'slash', '(run)', '(let go)'], touch: 'hold SLASH, run, let go', pad: ['(hold)', 'slash', '(run)', '(let go)'],
  },
  {
    id: 'whirl', only: 'spear', name: 'Whirl', power: 'x1.15, by your speed',
    does: 'A second thrust at once becomes a spin that hits all round.',
    keys: ['slash', 'slash'], touch: 'SLASH, SLASH', pad: ['slash', 'slash'],
  },
  {
    id: 'rush', only: 'spear', name: 'Lance Rush', power: 'x2 for each fruit in the way',
    does: 'Straight into a full charge at top speed. It stops at ledges.',
    keys: ['right', 'right', '(hold)', 'slash'], touch: 'flick the stick FORWARD twice, hold SLASH', pad: ['forward', 'forward', '(hold)', 'slash'],
  },
  {
    id: 'vault', only: 'spear', name: 'Vault', power: 'x0.75 to x6, by your speed and charge',
    does: 'Jump with the spear levelled: twice as high. Let go of slash in the air and you come down on them, point first.',
    keys: ['(hold)', 'slash', 'jump', '(let go)'], touch: 'hold SLASH, stick UP, let go', pad: ['(hold)', 'slash', 'jump', '(let go)'],
  },
];
// The combos this samurai can do with this weapon; five need the second sword.
export const combosFor = (two, weapon = 'katana') => COMBOS.filter((c) => (!c.only || c.only === weapon) && c.not !== weapon && (!c.two || (two && weapon === 'katana')));

const KEY_NAMES = { Space: 'SPACE', ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', ArrowDown: 'DOWN', ArrowUp: 'UP', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', Escape: 'ESC', Enter: 'ENTER' };
export const keyName = (code) => KEY_NAMES[code] || code.replace(/^Key|^Digit/, '');

function bindName(action, mode) {
  if (action.includes(' + ')) return action.split(' + ').map((a) => bindName(a, mode)).join(' + ');
  if (action.startsWith('(')) return action;
  if (mode === 'pad') {
    if (action === 'down' || action === 'forward') return action.toUpperCase();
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
