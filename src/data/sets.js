// Sets span katana parts and armour (P7). Bonuses apply at 2 / 4 / 6 pieces.
export const SETS = {
  oni: {
    name: 'Oni', color: '#e0505e',
    bonuses: [
      { n: 2, desc: '+8% damage', stats: { dmgPct: 0.08 } },
      { n: 4, desc: '+15% damage while below half health', stats: { lowHpDmg: 0.15 } },
      { n: 6, desc: 'Demon Roar cooldown -30%; slicing a fruit heals 2', stats: { roarCdr: 0.3, killHeal: 2 } },
    ],
  },
  crane: {
    name: 'Crane', color: '#efe9df',
    bonuses: [
      { n: 2, desc: '+5% move speed', stats: { move: 0.05 } },
      { n: 4, desc: '-15% special cooldowns', stats: { cdr: 0.15 } },
      { n: 6, desc: '+20% attack speed', stats: { aspd: 0.2 } },
    ],
  },
  crystal: {
    name: 'Crystal', color: '#7fe0ff', act: 2,
    bonuses: [
      { n: 2, desc: '+8 armour, +20% blight resistance', stats: { armor: 8, res: { blight: 0.2 } } },
      { n: 4, desc: '+15% shock and frost resistance, +5% damage', stats: { res: { shock: 0.15, frost: 0.15 }, dmgPct: 0.05 } },
      { n: 6, desc: 'Parries fire crystal shards at nearby fruit', stats: { crystalParry: 1 } },
    ],
  },
  nightwing: {
    name: 'Nightwing', color: '#9fd0ff', act: 2,
    bonuses: [
      { n: 2, desc: '+5% move speed', stats: { move: 0.05 } },
      { n: 4, desc: '+10% dash distance, +5% crit chance', stats: { dash: 0.1, crit: 0.05 } },
      { n: 6, desc: '+25% damage to flying fruit', stats: { flyDmg: 0.25 } },
    ],
  },
  magma: {
    name: 'Magma', color: '#ff6a2e', act: 3,
    bonuses: [
      { n: 2, desc: '+25% fire resistance', stats: { res: { fire: 0.25 } } },
      { n: 4, desc: '+10% damage', stats: { dmgPct: 0.1 } },
      { n: 6, desc: 'Lava heat builds half as fast; burning fruit take 25% more damage', stats: { heatRes: 0.5, burnDmg: 0.25 } },
    ],
  },
  kitsune: {
    name: 'Kitsune', color: '#ff8a2a', act: 3,
    bonuses: [
      { n: 2, desc: '+4% crit chance', stats: { crit: 0.04 } },
      { n: 4, desc: '-12% special cooldowns', stats: { cdr: 0.12 } },
      { n: 6, desc: '+12% damage, +5% move speed', stats: { dmgPct: 0.12, move: 0.05 } },
    ],
  },
  ironwood: {
    name: 'Ironwood', color: '#c9a26b',
    bonuses: [
      { n: 2, desc: '+10 armour', stats: { armor: 10 } },
      { n: 4, desc: '+4 frames of parry window', stats: { parry: 4 } },
      { n: 6, desc: '+10 armour, +30% knockback resistance', stats: { armor: 10, kbRes: 0.3 } },
    ],
  },
};
