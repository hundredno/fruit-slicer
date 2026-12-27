import { readJSON, writeJSON } from './storage.js';

const KEY = 'fruitslicer.settings.v1';

// Bump only when a default change must override what players saved: saved
// keyboard bindings from an older version are reset.
export const BINDINGS_VERSION = 4;

export const DEFAULT_BINDINGS = {
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  up: ['KeyW', 'Space', 'ArrowUp'], // climb vines; the arrow alone (it does not jump) also aims up
  down: ['KeyS', 'ArrowDown'],
  jump: ['KeyW', 'Space'],
  slash: ['KeyJ'],
  parry: ['ShiftLeft', 'ShiftRight'],
  gear: ['KeyE'],
  pause: ['Escape', 'KeyP'],
  specialFire: ['KeyF'],
  specialPrev: ['KeyQ'],
  specialNext: ['KeyR'],
  item1: ['Digit1'],
  item2: ['Digit2'],
  item3: ['Digit3'],
  item4: ['Digit4'],
  itemCycle: ['KeyC'], // choose the quick slot used by the pad / touch item button
  interact: ['Space', 'Enter'], // open chests, talk, enter levels on the map
  mapUp: ['KeyW', 'ArrowUp'], // walk up on the world map (Space interacts there)
};

// Gamepad buttons (standard mapping indices), remappable in Settings.
export const DEFAULT_PAD = {
  jump: 0, parry: 1, item: 2, gear: 3, specialPrev: 4, specialNext: 5, special: 6, slash: 7, itemCycle: 8, pause: 9,
};
export const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', 'Up', 'Down', 'Left', 'Right', 'Home'];

export const DEFAULT_SETTINGS = {
  graphics: 'auto', // auto | low | medium | high
  detectedTier: null,
  shake: true,
  flashes: true,
  particles: true,
  parallax: true,
  retro: 'auto', // auto | off | scan | crt (scanline / CRT filter over the game)
  chunky: false, // bigger game pixels (lower virtual resolution)
  showFps: false,
  master: 0.8,
  music: 0.6,
  sfx: 0.8,
  roadSpeed: 1, // the moving road (Path of the Edge): 1 | 0.75 | 0.5
  aimAssist: 'auto', // auto (on for touch) | on | off
  touchSize: 1,
  touchOpacity: 0.55,
  lefty: false,
  upright: false, // a phone held upright: play that way instead of asking to turn it
  skipSeen: false,
  // controls
  parryMode: 'tap', // tap | hold (keep it held to parry again whenever ready)
  specialMode: 'press', // press | release (hold to pick with Q/R, fire on release)
  padBindings: DEFAULT_PAD,
  // accessibility / display (P16, P19)
  colorblind: 'off', // off | deut | prot | trit
  gameSpeed: 1, // 1 | 0.75 (assist mode)
  hideHeadgear: false,
  speedrunTimer: true,
  finishers: true, // slow-motion finisher close-ups (Perfect Cut / triple cut kills)
  powerCloseups: 'full', // full | short | off: close-ups when a special power is used
  combosSeen: '', // cutting combos already introduced (first-time name pop-ups)
  bindings: DEFAULT_BINDINGS,
  bindingsV: BINDINGS_VERSION,
};

function reducedMotion() {
  try {
    return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export const settings = (() => {
  const saved = readJSON(KEY, null);
  const s = { ...DEFAULT_SETTINGS, ...(saved || {}) };
  const savedB = saved && saved.bindingsV === BINDINGS_VERSION ? saved.bindings : null;
  s.bindings = { ...DEFAULT_BINDINGS, ...(savedB || {}) };
  s.bindingsV = BINDINGS_VERSION;
  s.padBindings = { ...DEFAULT_PAD, ...((saved && saved.padBindings) || {}) };
  if (!saved && reducedMotion()) {
    s.shake = false;
    s.flashes = false;
    s.powerCloseups = 'off';
    s.finishers = false; // the zooming close-ups are a lot of motion
  }
  return s;
})();

const listeners = new Set();
export function onSettingsChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function saveSettings(patch = {}) {
  Object.assign(settings, patch);
  writeJSON(KEY, settings);
  for (const fn of listeners) fn(settings, patch);
}
