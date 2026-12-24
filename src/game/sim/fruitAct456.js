// Act 4-6 fruit behaviours (M6), built on the Act 2-3 runner: each fruit has
// its own idle movement and fires a pattern from the library when in range.
import { ACT2_AI, runner, walk, hover, near } from './fruitAct23.js';

export const ACT456_AI = {
  // Frozen Plum: belly-slides along the ice (its shell is handled in damage).
  plum(w, f, c) {
    runner(w, f, c, { pattern: 'kroll', cd: 60, move: (ww, ff, cc) => walk(ww, ff, cc, 0.45), can: (ww, ff, cc) => near(cc, 160, 22) && cc.adx > 24 });
  },
  starfruit(w, f, c) {
    runner(w, f, c, { pattern: 'shuriken', cd: 60, move: (ww, ff, cc) => walk(ww, ff, cc, 0.55, 120), can: (ww, ff, cc) => near(cc, 210, 90) });
  },
  // Snow Pear Yeti: snowballs from range, a slam up close.
  snowpear(w, f, c) {
    runner(w, f, c, {
      pattern: (ww, ff, cc) => (cc.adx < 64 ? 'slam' : 'snowball'), cd: 50,
      move: (ww, ff, cc) => walk(ww, ff, cc, 0.4),
      can: (ww, ff, cc) => near(cc, 200, 40),
    });
  },
  mango(w, f, c) {
    runner(w, f, c, { pattern: 'bolt', cd: 70, move: (ww, ff, cc) => walk(ww, ff, cc, 0.5, 90), can: (ww, ff, cc) => near(cc, 220, 110) });
  },
  // Passionfruit Mage: hangs back and bubbles its friends.
  passionfruit(w, f, c) {
    runner(w, f, c, { pattern: 'bubble', cd: 120, height: 50, range: 110, move: (ww, ff) => hover(ww, ff, 50, 110), can: (ww, ff, cc) => near(cc, 240, 140) });
  },
  fig(w, f, c) {
    runner(w, f, c, { pattern: 'rot', cd: 70, move: (ww, ff, cc) => walk(ww, ff, cc, 0.5, 90), can: (ww, ff, cc) => near(cc, 200, 90) });
  },
};
Object.assign(ACT2_AI, ACT456_AI);
