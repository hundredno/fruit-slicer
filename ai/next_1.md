# next_1: M3–M5 implementation status

Answers prompt "start implementing M3, M4 and M5" (plan_0.md). Nothing has been committed.

## Done

### M3: Act 1 complete
- **World map** (`scenes/map.js`, `render/mapRenderer.js`, `data/worldmap.js`):
  - Walkable 8-direction map with tap-to-walk (BFS).
  - Level torii show a label, stars and best time; locked levels are greyed out.
  - Chests and food baskets; thicket unlock animation.
  - The chasm and lava can only be crossed at fixed crossing points.
  - Region cards and music.
- **Village** (`ui/village.js`): swordsmith, merchant shop, chef quick slots, dojo, tailor dyes, side quests, menu.
- **Saves**: 3 save slots with code/file export and import. Difficulty picker on new game.
- **Other**: cutscenes, Mythical Blade (sleepingEdge), music.

### M4
- **Accessibility** (`core/a11y.js`): colourblind palettes, hide headgear, assist speed.
- **Controls**: remapping for keyboard (2 slots) and gamepad; parry hold/tap and special press/release modes.
- **PWA** (`scripts/pwa/*`, `core/pwa.js`):
  - Covers manifest, build-time icons, a network-first service worker, update toast and reset-cache.
  - Only in the normal build: not in the single-file build or dev.
- **Content**: Dojo Trials (`scenes/dojo.js`), Fruitpedia, achievements, speedrun timer toggle.
- **Touch**: FOOD button (tap to eat, swipe to cycle), portrait layout.

### M5: Acts 2 and 3
- **Fruits and bosses**:
  - 7 new fruits and 20 captains/bosses (`data/fruits.js`).
  - AIs in `sim/fruitAct23.js` and `sim/boss23.js`: Durian Daimyo, Dragonfruit Wyrm, and rival Kage with a counter-stance/riposte.
- **Levels**: `data/acts/act2.js` and `act3.js` add 10 levels each, registered in `data/levels.js`.
  - Act 2: movers, bark wall climbs, collapsing slabs, Dash-Slice rifts, water, blight.
  - Act 3: lava, sinking basalt, geysers, magma conveyors, lava dashes, burning grass and bamboo.
- **Rewards**:
  - 2-10 gives the Flame Guard.
  - 3-10 gives the new **Mythical Tsuba** (`wakingGuard`: a perfect parry flares fire and heals 3 HP).
- **Renderer**: draws pools, explosions, the rival's stance, chasm rifts, and the rival using an NPC sprite.
- **Bot** (`scripts/bot/policy.js`): now rides movers, waits for them at a gap's edge, steers onto small ledges in the air, and jumps then Dash-Slices across wide rifts.

## Checks
- `npx vitest run`: 35/35 pass.
- **Balance**: `node scripts/sim/balance.mjs 2 --act N` (9 builds × 2 seeds per level).
  - Clear rate: Act 1 97%, Act 2 96%, Act 3 95%.
  - Weak spots:

    | Level | Clears | Note |
    |---|---|---|
    | 3-7 | 9/18 | Hinode regen boss, 127 s fight, 1.8 pits/run |
    | 2-8 | 14/18 | Yoru boss, 106 s |
    | 2-10 | 15/18 | |
    | 1-10 | 14/18 | |

- **Playwright** (desktop and mobile) and `npm run build` passed before the Act 2/3 changes. **They have not been re-run since.**

## Next (in order)
1. **Balance:**
   - 3-7: drop Hinode's `regen` mod or lower HP to about 760.
   - 2-8: Yoru is too long; try about 720 HP or swap `rain` for `spray`.
   - Daimyo and Wyrm fights run 65–92 s; target 45–60 s.
2. Re-run Playwright (flow, flow2, mobile) and walk through the Act 2/3 levels for a **visual review of the cave and molten tiles, new fruit art, the rival sprite and pools**.
3. Run `npm run build`, `npm run perf` (low tier on the lava/geyser levels) and `wrangler deploy --dry-run`.
4. **Missing M5 items:**
   - Act 1 revisit secrets (need Dash or Flame).
   - Act-themed armour sets.
   - About 10 new abilities (tidalCut, chainLightning, kunaiFan, magmaBurst, echoStep, whirlwind, secondWind, counterEdge, featherFall, crystalSkin) and a `rollItem` act filter.
   - Bot does not open secrets yet (secrets 0/2 everywhere).
5. **Tests:** add unit tests for act 2/3 level generation (determinism plus every level builds), progress and stars, save migration, hazards, and boss intercept/riposte.
6. Open questions for the user:
   - Should Act 2/3 parkour be harder? The bot almost never falls.
   - Should collapse slabs or the wall climb get a tutorial dojo room?
