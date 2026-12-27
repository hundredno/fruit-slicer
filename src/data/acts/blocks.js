// Blocks any act can use (M9), next to each act's own. Same rules as there:
// start at c.x on ground row c.g, leave c.x/c.g at the exit, and every
// required jump works in heavy armour (max ~2.8 tiles up, 3 across).

const park = (fn) => Object.assign(fn, { park: true });

export const BLOCKS = {
  // --- parkour ---
  longStairs: park((c) => {
    if (!c.fits(6)) return c.flat(10);
    const x = c.x, g = c.g;
    for (let i = 0; i < 4; i++) c.ground(x + i * 5, 5, g + i * 2);
    c.b.coins(x + 6, g - 1, 2).coins(x + 11, g + 1, 2);
    c.foe(x + 12, g + 4);
    c.x += 20;
    c.g = g + 6;
  }),
  plunge: park((c) => {
    if (!c.fits(7)) return c.flat(10);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.ground(x + 5, 12, g + 7);
    c.b.platform(x + 7, g + 3, 3).coins(x + 6, g + 1, 1).coins(x + 6, g + 4, 1);
    c.foe(x + 13, g + 7);
    c.x += 17;
    c.g = g + 7;
  }),
  terraces: park((c) => {
    if (!c.fits(-6)) return c.flat(10);
    const x = c.x, g = c.g;
    for (let i = 0; i < 4; i++) c.ground(x + i * 5, 5, g - i * 2);
    c.b.coins(x + 6, g - 4, 2).coins(x + 11, g - 6, 2);
    c.foe(x + 13, g - 4);
    c.x += 20;
    c.g = g - 6;
  }),
  cascade: park((c) => {
    if (!c.fits(4)) return c.flat(10);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.ground(x + 6, 4, g + 2);
    c.ground(x + 12, 6, g + 4);
    c.b.coins(x + 4, g - 1, 2).coins(x + 10, g + 1, 2);
    c.x += 18;
    c.g = g + 4;
  }),
  risers: park((c) => {
    if (!c.fits(-4)) return c.flat(10);
    const x = c.x, g = c.g;
    c.ground(x, 5, g);
    c.ground(x + 7, 5, g - 2);
    c.ground(x + 14, 6, g - 4);
    c.b.coins(x + 5, g - 4, 2).coins(x + 12, g - 6, 2);
    c.x += 20;
    c.g = g - 4;
  }),
  stepStones: park((c) => {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.ground(x + 6, 3, g);
    c.ground(x + 11, 3, g - 1);
    c.ground(x + 16, 5, g);
    c.b.coins(x + 6, g - 2, 3).coins(x + 11, g - 3, 3);
    c.x += 21;
  }),
  poles: park((c) => {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.b.platform(x + 6, g - 1, 2).platform(x + 10, g - 2, 2).platform(x + 14, g - 1, 2);
    c.b.coins(x + 6, g - 3, 2).coins(x + 10, g - 4, 2).coins(x + 14, g - 3, 2);
    c.ground(x + 18, 4, g);
    c.x += 22;
  }),
  plankBridge: park((c) => {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.b.platform(x + 4, g, 12);
    c.ground(x + 16, 4, g);
    c.b.coins(x + 5, g - 2, 5, 2);
    c.foe(x + 11, g);
    c.x += 20;
  }),
  ravine: park((c) => {
    if (!c.fits(4)) return c.flat(10);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.ground(x + 4, 10, g + 4);
    c.ground(x + 14, 3, g + 2);
    c.ground(x + 17, 5, g);
    c.foe(x + 9, g + 4);
    if (c.count(1) > 1) c.foe(x + 12, g + 4);
    c.b.coins(x + 6, g + 2, 4);
    c.x += 22;
  }),

  // --- combat ---
  hillock(c) {
    if (!c.fits(-3)) return c.flat(10);
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    c.ground(x + 4, 3, g - 1);
    c.ground(x + 7, 7, g - 3);
    c.ground(x + 14, 3, g - 1);
    c.ground(x + 17, 3, g);
    c.foe(x + 10, g - 3);
    if (c.count(1) > 1) c.foe(x + 12, g - 3);
    c.x += 20;
  },
  // A mixed group: three different fruit at once.
  pack(c) {
    const x = c.x, g = c.g;
    c.flat(19);
    c.mix(Math.min(4, 2 + Math.round(c.count(0.6)))).forEach((t, i) => c.foe(x + 8 + i * 3, g, t));
    c.b.coins(x + 3, g - 2, 3);
  },
  gauntlet(c) {
    const x = c.x, g = c.g;
    c.flat(22);
    c.b.stone(x + 6, g - 2, 1, 2).stone(x + 14, g - 2, 1, 2);
    c.foe(x + 10, g);
    c.foe(x + 18, g);
    if (c.count(1) > 1) c.foe(x + 12, g);
  },
  arch(c) {
    const x = c.x, g = c.g;
    c.flat(17);
    c.b.platform(x + 2, g - 3, 2);
    c.b.stone(x + 5, g - 5, 8, 1);
    c.foe(x + 9, g);
    c.foe(x + 11, g - 5);
    c.b.coins(x + 6, g - 7, 5);
  },
  watchtower(c) {
    const x = c.x, g = c.g;
    c.flat(17);
    c.b.platform(x + 5, g - 3, 3).platform(x + 8, g - 5, 5);
    c.foe(x + 10, g - 5);
    c.foe(x + 13, g);
    if (c.count(1) > 1) c.foe(x + 7, g);
  },
  bumps(c) {
    const x = c.x, g = c.g;
    c.ground(x, 4, g);
    for (let i = 0; i < 3; i++) { c.ground(x + 4 + i * 5, 3, g - 1 - (i % 2)); c.ground(x + 7 + i * 5, 2, g); }
    c.ground(x + 19, 3, g);
    c.foe(x + 10, g - 2);
    c.foe(x + 15, g - 1);
    c.x += 22;
  },
};
