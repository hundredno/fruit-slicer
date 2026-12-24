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
  ironwood: {
    name: 'Ironwood', color: '#c9a26b',
    bonuses: [
      { n: 2, desc: '+10 armour', stats: { armor: 10 } },
      { n: 4, desc: '+4 frames of parry window', stats: { parry: 4 } },
      { n: 6, desc: '+10 armour, +30% knockback resistance', stats: { armor: 10, kbRes: 0.3 } },
    ],
  },
};
