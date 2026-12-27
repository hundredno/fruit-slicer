// The shape of the whole campaign (prompt 4, M9): how many levels each act has
// and the curves that make level after level longer and stronger. No imports,
// so the save code can use it too.

export const ACT_LEVELS = [15, 15, 15, 15, 10, 10];
export const LEVEL_COUNT = ACT_LEVELS.reduce((a, n) => a + n, 0);
export const lastLevel = (act) => act + '-' + ACT_LEVELS[act - 1];
export const isLastLevel = (id) => {
  const [a, n] = id.split('-').map(Number);
  return ACT_LEVELS[a - 1] === n;
};

// 0 for 1-1 ... 79 for 6-10.
export function levelIndex(act, n) {
  let i = n - 1;
  for (let a = 1; a < act; a++) i += ACT_LEVELS[a - 1];
  return i;
}
// How far through its act a level is: 0 = first, 1 = the act boss.
export const actProgress = (act, n) => (n - 1) / ((ACT_LEVELS[act - 1] || PATH_LEVELS) - 1);

// ---------- the roads after the ending (M10-M12) ----------
// "Act" 7: twenty levels that go on climbing from where 6-10 stopped.
const PATH_LEVELS = 20;
// Measured with the bots, so that no weapon's road is much harder than another's.
const ROAD = { K: { boss: 0.88, dmg: 0.97 }, M: { boss: 1.12, dmg: 1.1 }, S: { boss: 0.92, dmg: 0.98 } };
function pathTuning(n, letter) {
  const r = ROAD[letter] || { boss: 1, dmg: 1 };
  const p = (n - 1) / (PATH_LEVELS - 1), last = ACT_LEVELS.length;
  return {
    length: 26 + Math.round(p * 6), dmg: (4.1 + 0.6 * p) * r.dmg, windup: 0.75 - 0.05 * p, elite: 0.27 + 0.06 * p, bossHp: (1.35 + 0.05 * p) * r.boss,
    hp: [1, 2, 3, 4, 5, 6, 7].map((fa) => fruitHpMult(last, ACT_LEVELS[last - 1], Math.min(last, fa)) * (1 + 0.6 * p)),
  };
}

// ---------- length ----------
// 12 blocks at 1-1, 17 at 1-9, then one more about every five levels, 31 at 6-10.
export function levelLength(act, n) {
  const i = levelIndex(act, n);
  if (i <= 8) return 12 + Math.floor((i * 5) / 8);
  return 17 + Math.floor(((i - 8) * 14) / (LEVEL_COUNT - 1 - 8) + 1e-9);
}
// A shrine about every nine blocks.
export const shrineCount = (length) => Math.max(1, Math.round(length / 9));

// ---------- strength ----------
// Within an act its fruit gain 45% health. HP_START is where each act's own
// fruit begin, set so the average fruit is never weaker than at the end of the
// act before. A fruit that comes along to a later act keeps all it had gained
// and grows half as fast from there.
export const ACT_GROWTH = 0.45;
export const HP_START = { 1: 1, 2: 1.35, 3: 1.5, 4: 1.7, 5: 1.87, 6: 3.17 };
export function fruitHpMult(act, n, fruitAct = act) {
  const p = actProgress(act, n);
  if (fruitAct >= act) return HP_START[act] * (1 + ACT_GROWTH * p);
  return Math.max(HP_START[act], fruitHpMult(act - 1, ACT_LEVELS[act - 2], fruitAct)) * (1 + (ACT_GROWTH / 2) * p);
}
// Captains and bosses have their own health table; this is the gentle climb on top.
// From Act 3 on they expect a second sword at your side (M10): a little more again.
export const bossHpMult = (act, n) => (1.1 + 0.15 * (levelIndex(act, n) / (LEVEL_COUNT - 1))) * (act > 2 ? 1.08 : 1);

// Hits climb from each act's value to the next one's: x1 at 1-1, x3.6 at 6-10.
const DMG = [1, 1.35, 2.0, 2.55, 2.8, 3.2, 3.6];
export const damageMult = (act, n) => {
  // the act boss sits one step before the next act's first level
  const steps = act === ACT_LEVELS.length ? ACT_LEVELS[act - 1] - 1 : ACT_LEVELS[act - 1];
  return DMG[act - 1] + (DMG[act] - DMG[act - 1]) * ((n - 1) / steps);
};
// Wind-ups get shorter: down to three quarters of the time by the last level.
export const windupMult = (act, n) => 1 - 0.25 * (levelIndex(act, n) / (LEVEL_COUNT - 1));
// Elites: none for the first four levels, then more and more of them.
export const eliteChance = (act, n) => Math.max(0, (levelIndex(act, n) - 3) / (LEVEL_COUNT - 4)) * 0.27;

// letter: K, M or S on the roads
export function levelTuning(act, n, letter) {
  if (act > ACT_LEVELS.length) return pathTuning(n, letter);
  return {
    length: levelLength(act, n), dmg: damageMult(act, n), windup: windupMult(act, n), elite: eliteChance(act, n), bossHp: bossHpMult(act, n),
    // health multiplier per home act of the fruit
    hp: [1, 2, 3, 4, 5, 6].map((fa) => fruitHpMult(act, n, fa)),
  };
}
