// The mace (prompt_4, M11): the katana's six parts, reforged. A part keeps its
// rarity, set, powers and dye; only its name, look and numbers change. Nothing
// is stored: a save holds the same parts and save.weapon says what they are.
import { ITEMS, SLOT_NAMES } from './items.js';
import { SPEAR_STATS, SPEAR_NAMES, SPEAR_WORDS, SPEAR_SLOTS, SPEAR_DESC, SPEAR_SAY } from './spear.js';

export const MACE_SPEED = 0.55; // swings take almost twice as long...
const HEAD_DMG = 1.8; // ...and land harder
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;

// drop: more damage for blows struck after a real fall
const STATS = {
  blade: (s) => ({ ...s, dmg: r1((s.dmg || 0) * HEAD_DMG), reach: Math.round((s.reach || 24) * 0.88), kb: r2((s.kb || 0) + 0.15) }),
  tsuba: (s) => ({ ...s, kb: r2((s.kb || 0) + 0.08) }),
  tsuka: ({ aspd = 0, ...s }) => ({ ...s, ...(aspd ? { aspd: r2(aspd * 0.6) } : {}), drop: r2(0.03 + Math.max(0, aspd) * 0.3) }),
  saya: ({ draw = 0, ...s }) => ({ ...s, drop: r2(0.02 + draw * 0.3) }),
  kashira: (s) => ({ ...s, drop: r2((s.drop || 0) + 0.04) }),
  charm: (s) => s,
};

const NAMES = {
  salamander_blade: 'Salamander Maul', nodachi_steel: 'Long Steel Maul', wakizashi_steel: 'Hand Mace', obsidian_edge: 'Obsidian Maul', moonfrost: 'Moonfrost Star', mythic_blade: 'Sleeping Mythical Mace',
  tidebreaker: 'Tidebreaker Maul', magma_edge: 'Magma Maul', glacier_edge: 'Glacier Maul', rotbane: 'Rotbane Censer', frostbloom: 'Frostbloom Star', narwhal_tusk: 'Narwhal Knob', kashira_storm: 'Storm Counterweight',
};
const WORDS = {
  blade: [[/ (Blade|Edge|Steel)$/, ' Mace Head'], [/$/, ' Mace Head']],
  tsuba: [[/ (Disc Guard|Guard|Tsuba)$/, ' Flange'], [/$/, ' Flange']],
  tsuka: [[/ (Wrap|Handle|Tsuka)$/, ' Haft'], [/$/, ' Haft']],
  saya: [[/^Sheath of /, 'Harness of '], [/ (Saya|Sheath)$/, ' Harness']],
  kashira: [[/ (Cap|Pommel|Kashira)$/, ' Counterweight'], [/$/, ' Counterweight']],
};
export const MACE_SLOTS = { blade: 'Mace head', tsuba: 'Flange', tsuka: 'Haft', saya: 'Back harness', kashira: 'Counterweight', charm: 'Charm' };

function rename(d, F) {
  if (F.names[d.id]) return F.names[d.id];
  for (const [re, to] of F.words[d.slot] || []) if (re.test(d.name)) return d.name.replace(re, to);
  return d.name;
}
const made = {};
// The same part as a piece of a mace or a spear (armour and katana: unchanged).
export function weaponPart(d, weapon) {
  const F = FORGE[weapon];
  if (!d || !F || !F.stats[d.slot]) return d;
  const k = weapon + ':' + d.id;
  return (made[k] = made[k] || { ...d, name: rename(d, F), stats: F.stats[d.slot](d.stats || {}), ...(F.desc[d.id] ? { desc: F.desc[d.id] } : {}) });
}
const MACE_DESC = {
  iron_blade: 'A plain iron head. Let it fall.', nodachi_steel: 'A long haft and a slow, wide swing.', wakizashi_steel: 'Short and handy.',
};

// What each weapon makes of the katana's parts.
const FORGE = {
  mace: { stats: STATS, names: NAMES, words: WORDS, slots: MACE_SLOTS, desc: MACE_DESC },
  spear: { stats: SPEAR_STATS, names: SPEAR_NAMES, words: SPEAR_WORDS, slots: SPEAR_SLOTS, desc: SPEAR_DESC },
};

// What the player on screen carries: the menus ask here for names and icons.
let held = 'katana';
export const setHeld = (w) => { held = FORGE[w] ? w : 'katana'; };
export const heldWeapon = () => held;
// Texts written for the sword, as a mace says them.
const SAY = [[/THE BLADE AWAKENS/, 'THE MACE AWAKENS'], [/Sleeping Edge/, 'Sleeping Weight'], [/Frost Edge/, 'Frost Weight'], [/Counter Edge/, 'Counter Blow'], [/Perfect Cuts/, 'Perfect hits'], [/next slash/, 'next swing'], [/run and cut faster/, 'run and swing faster']];
const SAYS = { mace: SAY, spear: SPEAR_SAY };
export const wording = (text) => (SAYS[held] && text ? SAYS[held].reduce((s, [a, b]) => s.replace(a, b), text) : text);
export const partDef = (id, weapon = held) => weaponPart(ITEMS[id], weapon);
export const slotName = (slot, weapon = held) => (FORGE[weapon] && FORGE[weapon].slots[slot]) || SLOT_NAMES[slot];
