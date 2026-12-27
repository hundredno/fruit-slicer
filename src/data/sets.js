// Sets span katana parts and armour (P7). Bonuses apply at 2 / 4 / 6 pieces.
// power: the special power (right click) you have only while the full set is
// worn, i.e. at the last bonus step (6 parts; 8 / 5 / 4 for a few sets).
export const SETS = {
  oni: {
    name: 'Oni', color: '#e0505e', power: 'oniRampage',
    bonuses: [
      { n: 2, desc: '+8% damage', stats: { dmgPct: 0.08 } },
      { n: 4, desc: '+15% damage while below half health', stats: { lowHpDmg: 0.15 } },
      { n: 6, desc: 'Demon Roar cooldown -30%; slicing a fruit heals 2', stats: { roarCdr: 0.3, killHeal: 2 } },
    ],
  },
  crane: {
    name: 'Crane', color: '#efe9df', power: 'thousandCranes',
    bonuses: [
      { n: 2, desc: '+5% move speed', stats: { move: 0.05 } },
      { n: 4, desc: '-15% special cooldowns', stats: { cdr: 0.15 } },
      { n: 6, desc: '+20% attack speed', stats: { aspd: 0.2 } },
    ],
  },
  crystal: {
    name: 'Crystal', color: '#7fe0ff', act: 2, power: 'prismPrison',
    bonuses: [
      { n: 2, desc: '+8 armour, +20% blight resistance', stats: { armor: 8, res: { blight: 0.2 } } },
      { n: 4, desc: '+15% shock and frost resistance, +5% damage', stats: { res: { shock: 0.15, frost: 0.15 }, dmgPct: 0.05 } },
      { n: 6, desc: 'Parries fire crystal shards at nearby fruit', stats: { crystalParry: 1 } },
    ],
  },
  nightwing: {
    name: 'Nightwing', color: '#9fd0ff', act: 2, power: 'batSwarm',
    bonuses: [
      { n: 2, desc: '+5% move speed', stats: { move: 0.05 } },
      { n: 4, desc: '+10% dash distance, +5% crit chance', stats: { dash: 0.1, crit: 0.05 } },
      { n: 6, desc: '+25% damage to flying fruit', stats: { flyDmg: 0.25 } },
    ],
  },
  magma: {
    name: 'Magma', color: '#ff6a2e', act: 3, power: 'eruption',
    bonuses: [
      { n: 2, desc: '+25% fire resistance', stats: { res: { fire: 0.25 } } },
      { n: 4, desc: '+10% damage', stats: { dmgPct: 0.1 } },
      { n: 6, desc: 'Lava heat builds half as fast; burning fruit take 25% more damage', stats: { heatRes: 0.5, burnDmg: 0.25 } },
    ],
  },
  kitsune: {
    name: 'Kitsune', color: '#ff8a2a', act: 3, power: 'nineTails',
    bonuses: [
      { n: 2, desc: '+4% crit chance', stats: { crit: 0.04 } },
      { n: 4, desc: '-12% special cooldowns', stats: { cdr: 0.12 } },
      { n: 6, desc: '+12% damage, +5% move speed', stats: { dmgPct: 0.12, move: 0.05 } },
    ],
  },
  frostlotus: {
    name: 'Frost Lotus', color: '#bfe9ff', act: 4, power: 'frozenGarden',
    bonuses: [
      { n: 2, desc: '+20% frost resistance, +4% move speed', stats: { res: { frost: 0.2 }, move: 0.04 } },
      { n: 4, desc: '+10% damage', stats: { dmgPct: 0.1 } },
      { n: 6, desc: 'Chilled fruit take 25% more damage', stats: { chillDmg: 0.25 }, ability: 'frostLotus' },
    ],
  },
  storm: {
    name: 'Storm', color: '#ffe95c', act: 5, power: 'heavensDrum',
    bonuses: [
      { n: 2, desc: '+10 armour, +20% shock resistance', stats: { armor: 10, res: { shock: 0.2 } } },
      { n: 4, desc: '+8% crit chance', stats: { crit: 0.08 } },
      { n: 6, desc: 'Critical hits may call down a lightning bolt', stats: { dmgPct: 0.06 }, ability: 'stormCall' },
    ],
  },
  spirit: {
    name: 'Spirit', color: '#9fe8ff', act: 6, power: 'ancestorsMarch',
    bonuses: [
      { n: 2, desc: '+25% blight resistance', stats: { res: { blight: 0.25 } } },
      { n: 4, desc: '-15% special cooldowns', stats: { cdr: 0.15 } },
      { n: 6, desc: '+15% damage, +10% attack speed', stats: { dmgPct: 0.15, aspd: 0.1 } },
    ],
  },
  // The Mythical Blade and its five parts. All six awaken it.
  mythic: {
    name: 'Mythical', color: '#f4f0ff', power: 'thousandCuts',
    bonuses: [
      { n: 2, desc: '+5% damage', stats: { dmgPct: 0.05 } },
      { n: 4, desc: '+8% damage, +5% crit chance', stats: { dmgPct: 0.08, crit: 0.05 } },
      { n: 6, desc: 'THE BLADE AWAKENS: +25% damage, +10% attack speed, Thousand Cuts', stats: { dmgPct: 0.25, aspd: 0.1, awakened: 1 } },
    ],
  },
  ironwood: {
    name: 'Ironwood', color: '#c9a26b', power: 'forestWall',
    bonuses: [
      { n: 2, desc: '+10 armour', stats: { armor: 10 } },
      { n: 4, desc: '+4 frames of parry window', stats: { parry: 4 } },
      { n: 6, desc: '+10 armour, +30% knockback resistance', stats: { armor: 10, kbRes: 0.3 } },
    ],
  },
  // ---------------- prompt_4: starter, utility and new sets ----------------
  wanderer: {
    name: 'Wanderer', color: '#8fb0e0', power: 'secondBreath',
    bonuses: [
      { n: 2, desc: '+2% move speed', stats: { move: 0.02 } },
      { n: 4, desc: '+3% luck', stats: { luck: 0.03 } },
      { n: 6, desc: '+4% attack speed', stats: { aspd: 0.04 } },
      { n: 8, desc: '+2% crit chance', stats: { crit: 0.02 } },
    ],
  },
  ashigaru: {
    name: 'Ashigaru', color: '#a8b0ba', power: 'spearWall',
    bonuses: [
      { n: 2, desc: '+2 armour', stats: { armor: 2 } },
      { n: 4, desc: '+10% knockback', stats: { kb: 0.1 } },
      { n: 6, desc: '+3 armour', stats: { armor: 3 } },
      { n: 8, desc: '+2 frames of parry window', stats: { parry: 2 } },
    ],
  },
  ronin: {
    name: 'Ronin', color: '#d8a07a', power: 'loneCut',
    bonuses: [
      { n: 2, desc: '+2% crit chance', stats: { crit: 0.02 } },
      { n: 4, desc: '-3% special cooldowns', stats: { cdr: 0.03 } },
      { n: 6, desc: '+3% damage', stats: { dmgPct: 0.03 } },
      { n: 8, desc: '+10% quick-draw damage', stats: { draw: 0.1 } },
    ],
  },
  ironguard: {
    name: 'Iron Guard', color: '#c9d1db', power: 'ironBell',
    bonuses: [
      { n: 2, desc: '+5 armour', stats: { armor: 5 } },
      { n: 4, desc: '+2 frames of parry window', stats: { parry: 2 } },
      { n: 6, desc: '+6 armour, +5% damage', stats: { armor: 6, dmgPct: 0.05 } },
    ],
  },
  festival: {
    name: 'Festival', color: '#ff8a7a', power: 'fireworks',
    bonuses: [
      { n: 2, desc: '+6% luck', stats: { luck: 0.06 } },
      { n: 4, desc: '+5% move speed', stats: { move: 0.05 } },
      { n: 6, desc: '+8% attack speed', stats: { aspd: 0.08 } },
    ],
  },
  pathfinder: {
    name: 'Pathfinder', color: '#6fd9c9', power: 'trailblaze',
    bonuses: [
      { n: 2, desc: '+4% move speed', stats: { move: 0.04 } },
      { n: 4, desc: '-10% special cooldowns', stats: { cdr: 0.1 } },
      { n: 5, desc: '+8% damage', stats: { dmgPct: 0.08 } },
    ],
  },
  celestial: {
    name: 'Celestial', color: '#ffe9a0', power: 'heavensGate',
    bonuses: [
      { n: 2, desc: '+8% damage', stats: { dmgPct: 0.08 } },
      { n: 4, desc: '+12% damage, +10 armour', stats: { dmgPct: 0.12, armor: 10 } },
    ],
  },
  shadow: {
    name: 'Shadow', color: '#9b7bd6', act: 2, power: 'nightOfKnives',
    bonuses: [
      { n: 2, desc: '+5% crit chance', stats: { crit: 0.05 } },
      { n: 4, desc: '+10% dash distance, +4% move speed', stats: { dash: 0.1, move: 0.04 } },
      { n: 6, desc: '+12% damage', stats: { dmgPct: 0.12 } },
    ],
  },
  dragon: {
    name: 'Dragon', color: '#ff7a2e', act: 3, power: 'dragonsDescent',
    bonuses: [
      { n: 2, desc: '+15% fire resistance', stats: { res: { fire: 0.15 } } },
      { n: 4, desc: '+8% damage', stats: { dmgPct: 0.08 } },
      { n: 6, desc: 'Burning fruit take 20% more damage', stats: { burnDmg: 0.2, dmgPct: 0.05 } },
    ],
  },
  tengu: {
    name: 'Tengu', color: '#d86a5a', act: 3, power: 'tenguGale',
    bonuses: [
      { n: 2, desc: '+5% jump height', stats: { jump: 0.05 } },
      { n: 4, desc: '+6% move speed', stats: { move: 0.06 } },
      { n: 6, desc: '+20% damage to flying fruit, +5% damage', stats: { flyDmg: 0.2, dmgPct: 0.05 } },
    ],
  },
  avalanche: {
    name: 'Avalanche', color: '#a8d8f0', act: 4, power: 'avalanche',
    bonuses: [
      { n: 2, desc: '+8 armour', stats: { armor: 8 } },
      { n: 4, desc: '+20% frost resistance, +20% knockback', stats: { res: { frost: 0.2 }, kb: 0.2 } },
      { n: 6, desc: 'Chilled fruit take 20% more damage', stats: { chillDmg: 0.2, dmgPct: 0.05 } },
    ],
  },
  jadetiger: {
    name: 'Jade Tiger', color: '#7de0a0', power: 'tigerPounce',
    bonuses: [
      { n: 2, desc: '+4% crit chance', stats: { crit: 0.04 } },
      { n: 4, desc: '+8% attack speed', stats: { aspd: 0.08 } },
      { n: 6, desc: '+10% damage', stats: { dmgPct: 0.1 } },
    ],
  },
  firefly: {
    name: 'Firefly', color: '#d8f26a', power: 'lanternSwarm',
    bonuses: [
      { n: 2, desc: '+5% luck', stats: { luck: 0.05 } },
      { n: 4, desc: '+5% move speed', stats: { move: 0.05 } },
      { n: 6, desc: '-15% special cooldowns', stats: { cdr: 0.15 } },
    ],
  },
  tortoise: {
    name: 'Tortoise', color: '#a8c878', act: 2, power: 'shellFortress',
    bonuses: [
      { n: 2, desc: '+8 armour', stats: { armor: 8 } },
      { n: 4, desc: '+4 frames of parry window', stats: { parry: 4 } },
      { n: 6, desc: '+12 armour, +10% contact resistance', stats: { armor: 12, contact: 0.1 } },
    ],
  },
  salamander: {
    name: 'Salamander', color: '#ff5a2a', act: 3, power: 'fireDance',
    bonuses: [
      { n: 2, desc: '+20% fire resistance', stats: { res: { fire: 0.2 } } },
      { n: 4, desc: '+8% attack speed', stats: { aspd: 0.08 } },
      { n: 6, desc: 'Burning fruit take 20% more damage, +5% move speed', stats: { burnDmg: 0.2, move: 0.05 } },
    ],
  },
  narwhal: {
    name: 'Narwhal', color: '#bcd4ea', act: 4, power: 'iceLance',
    bonuses: [
      { n: 2, desc: '+20% frost resistance', stats: { res: { frost: 0.2 } } },
      { n: 4, desc: '+10 armour', stats: { armor: 10 } },
      { n: 6, desc: '+12% damage', stats: { dmgPct: 0.12 } },
    ],
  },
  zanshin: {
    name: 'Zanshin', color: '#9fd8ff', act: 7, power: 'afterimage',
    bonuses: [
      { n: 2, desc: '+6% attack speed', stats: { aspd: 0.06 } },
      { n: 4, desc: '+12% damage', stats: { dmgPct: 0.12 } },
      { n: 6, desc: '+6% crit chance, -10% special cooldowns', stats: { crit: 0.06, cdr: 0.1 } },
    ],
  },
  twinmoon: {
    name: 'Twin Moon', color: '#c8b8ff', act: 7, power: 'eclipse',
    bonuses: [
      { n: 2, desc: '+12 armour', stats: { armor: 12 } },
      { n: 4, desc: '+6% crit chance', stats: { crit: 0.06 } },
      { n: 6, desc: '+16% damage, +10% attack speed', stats: { dmgPct: 0.16, aspd: 0.1 } },
    ],
  },
  titan: {
    name: 'Titan', color: '#ffb06a', act: 7, power: 'fallingMountain',
    bonuses: [
      { n: 2, desc: '+14 armour', stats: { armor: 14 } },
      { n: 4, desc: '+12% damage', stats: { dmgPct: 0.12 } },
      { n: 6, desc: '+25% damage after a real fall (mace), +6% damage', stats: { drop: 0.25, dmgPct: 0.06 } },
    ],
  },
  thundermace: {
    name: 'Thunderhead', color: '#ffe95c', act: 7, power: 'skyquake',
    bonuses: [
      { n: 2, desc: '+5% jump height, +4% move speed', stats: { jump: 0.05, move: 0.04 } },
      { n: 4, desc: '+7% crit chance', stats: { crit: 0.07 } },
      { n: 6, desc: '+12% damage, -12% special cooldowns', stats: { dmgPct: 0.12, cdr: 0.12 } },
    ],
  },
  windrider: {
    name: 'Windrider', color: '#7ae0c8', act: 7, power: 'spearRain',
    bonuses: [
      { n: 2, desc: '+6% move speed', stats: { move: 0.06 } },
      { n: 4, desc: '+8% attack speed, +10 armour', stats: { aspd: 0.08, armor: 10 } },
      { n: 6, desc: '+25% damage at a run (spear), +6% damage', stats: { rush: 0.25, dmgPct: 0.06 } },
    ],
  },
  raiju: {
    name: 'Raiju', color: '#ffe95c', act: 7, power: 'boltRider',
    bonuses: [
      { n: 2, desc: '+5% crit chance', stats: { crit: 0.05 } },
      { n: 4, desc: '+12% damage', stats: { dmgPct: 0.12 } },
      { n: 6, desc: '+6% move speed, -14% special cooldowns, +5% damage', stats: { move: 0.06, cdr: 0.14, dmgPct: 0.05 } },
    ],
  },
};

// Parts needed for the full set, and so for its power.
export const setFull = (id) => SETS[id].bonuses[SETS[id].bonuses.length - 1].n;
