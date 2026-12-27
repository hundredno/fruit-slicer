// Accessibility helpers (P16): colourblind-safe palettes for health bars and
// damage pops, and the "hide headgear" display option.
import { settings } from './settings.js';

const BASE = {
  good: '#7dff8a', mid: '#ffcf4a', bad: '#ff5b5b',
  hurt: '#ff5b5b', heal: '#7dff8a', crit: '#ffe07a', perfect: '#9ff0ff', dmg: '#ffffff',
  boss: ['#ff8a4a', '#ff5b5b', '#ffe07a'],
  el: { fire: '#ff7a2e', frost: '#8fe3ff', shock: '#ffe95c', blight: '#9b6bd6' },
};

// Red/green confusions swap green for blue and red for orange; blue/yellow
// confusion swaps to teal and pink. Brightness differs between every pair.
export const PALETTES = {
  off: BASE,
  deut: {
    ...BASE, good: '#4ab0ff', mid: '#ffe14a', bad: '#ff8a1a', hurt: '#ff8a1a', heal: '#4ab0ff',
    boss: ['#ffb02e', '#ff7a1a', '#ffffff'],
    el: { fire: '#ff9a2a', frost: '#a8e8ff', shock: '#fff27a', blight: '#c08aff' },
  },
  prot: {
    ...BASE, good: '#3a9aff', mid: '#fff07a', bad: '#ffb000', hurt: '#ffb000', heal: '#3a9aff',
    boss: ['#ffc64a', '#ffa000', '#ffffff'],
    el: { fire: '#ffb000', frost: '#a8e8ff', shock: '#fff27a', blight: '#b08aff' },
  },
  trit: {
    ...BASE, good: '#3ad8c0', mid: '#ff9ac0', bad: '#ff3a3a', hurt: '#ff3a3a', heal: '#3ad8c0',
    boss: ['#ff6a6a', '#ff3a3a', '#ffffff'],
    el: { fire: '#ff5a3a', frost: '#e0f4ff', shock: '#ff7ab0', blight: '#a06aff' },
  },
};

export const CB_NAMES = { off: 'Off', deut: 'Deuteranopia (red-green)', prot: 'Protanopia (red-green)', trit: 'Tritanopia (blue-yellow)' };

export function pal() {
  return PALETTES[settings.colorblind] || BASE;
}
export function elColor(el) {
  const p = pal();
  return (el && p.el[el]) || '#ffffff';
}
export function hpColor(frac) {
  const p = pal();
  return frac > 0.5 ? p.good : frac > 0.25 ? p.mid : p.bad;
}

// What the paper doll wears: the gear, plus the second sword's saya (M10).
export function dollGear(gear) {
  const eq = shownGear(gear.equipped);
  // the mace rides on the back, with the second sword: nothing on the hip
  if (gear.weapon === 'mace' || gear.weapon === 'spear') { const rest = { ...eq }; delete rest.saya; return [rest, gear.dyes]; }
  const id = gear.second && gear.second.saya;
  return id ? [{ ...eq, saya2: id }, { ...gear.dyes, saya2: gear.dyes2 && gear.dyes2.saya }] : [eq, gear.dyes];
}

// Equipment as drawn: hides the head slot when "hide headgear" is on.
export function shownGear(equipped) {
  if (!settings.hideHeadgear || !equipped || !equipped.head) return equipped;
  const out = { ...equipped };
  delete out.head;
  return out;
}
