// Food and items (plan 3.11): quick slots 1-4 with carry limits, plus the
// temporary power-up orbs that glowing fruit drop (plan 3.8).
export const FOOD = {
  sushi_salmon: { name: 'Salmon Nigiri', short: 'SALMON', heal: 0.25, buff: 'fed_dmg', max: 5, price: 40, color: '#ff8a5a', glyph: 'S', desc: '+25% HP and +20% damage for 30s.' },
  sushi_tuna: { name: 'Tuna Nigiri', short: 'TUNA', heal: 0.25, buff: 'fed_def', max: 5, price: 40, color: '#d8343f', glyph: 'T', desc: '+25% HP and -25% damage taken for 30s.' },
  tamago: { name: 'Tamago', short: 'TAMAGO', heal: 0.2, buff: 'fed_speed', max: 5, price: 30, color: '#ffd84a', glyph: 'E', desc: '+20% HP and +15% speed for 30s.' },
  unagi: { name: 'Unagi', short: 'UNAGI', heal: 0, buff: 'fed_regen', max: 5, price: 60, color: '#8a5a2a', glyph: 'U', desc: 'Regenerate 40% HP over 20s.' },
  maki: { name: 'Cucumber Maki', short: 'MAKI', heal: 0.15, buff: 'fed_cdr', max: 5, price: 35, color: '#5fae3a', glyph: 'M', desc: '+15% HP and 30% faster special cooldowns for 30s.' },
  dragon_roll: { name: 'Dragon Roll', short: 'DRAGON', heal: 0.5, buff: 'fed_all', max: 5, price: 160, color: '#3fbf7a', glyph: 'D', rare: true, desc: '+50% HP and every food buff for 30s.' },
  ramen: { name: 'Ramen', short: 'RAMEN', heal: 1, max: 2, price: 120, color: '#f0c070', glyph: 'R', desc: 'Full heal.' },
  smoke_bomb: { name: 'Smoke Bomb', short: 'SMOKE', escape: true, max: 2, price: 110, color: '#8a8f99', glyph: '!', desc: 'Bail out of a level and keep all the loot you found.' },
};
export const FOOD_IDS = Object.keys(FOOD);

// Buffs: food buffs last 30s; power-ups 5-20s.
export const BUFFS = {
  fed_dmg: { name: 'Fed: damage', t: 30, dmg: 0.2, color: '#ff8a5a' },
  fed_def: { name: 'Fed: defence', t: 30, def: 0.25, color: '#d8343f' },
  fed_speed: { name: 'Fed: speed', t: 30, speed: 0.15, color: '#ffd84a' },
  fed_regen: { name: 'Regen', t: 20, regen: 0.4, color: '#8a5a2a' },
  fed_cdr: { name: 'Fed: focus', t: 30, cdr: 0.3, color: '#5fae3a' },
  fed_all: { name: 'Dragon feast', t: 30, dmg: 0.2, def: 0.25, speed: 0.15, cdr: 0.3, color: '#3fbf7a' },
  // from set powers
  breath: { name: 'Second Breath', t: 5, speed: 0.25, aspd: 0.2, color: '#8fe0ff' },
  firedance: { name: 'Fire Dance', t: 2.9, speed: 0.3, color: '#ff5a2a' },
  // from a Lightning Lychee (M12)
  lightning: { name: 'Lightning speed', t: 8, speed: 0.6, bolt: true, color: '#ffe95c' },
  haste: { name: 'Haste', t: 12, speed: 0.3, aspd: 0.3, color: '#7df0ff', orb: true, glyph: 'H' },
  fury: { name: 'Fury', t: 12, dmg: 0.5, color: '#ff5b5b', orb: true, glyph: 'F' },
  ironskin: { name: 'Iron Skin', t: 15, def: 0.5, color: '#c9d1db', orb: true, glyph: 'I' },
  twin: { name: 'Twin Edge', t: 12, twin: true, color: '#ffe95c', orb: true, glyph: 'W' },
  magnet: { name: 'Magnet', t: 20, magnet: true, color: '#ffcf4a', orb: true, glyph: 'M' },
  spirit: { name: 'Spirit', t: 5, inv: true, color: '#e0d0ff', orb: true, glyph: 'S' },
};
export const ORB_IDS = Object.keys(BUFFS).filter((k) => BUFFS[k].orb);
