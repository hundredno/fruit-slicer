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
- **Content**: Dojo Trials (`scenes/dojo.js`), Fruitpedia, achievements (46), speedrun timer toggle.
- **Touch**: FOOD button (tap to eat, swipe to cycle), portrait layout.

### M5: Acts 2 and 3
- **Fruits and bosses**:
  - 7 new fruits and 20 captains/bosses (`data/fruits.js`).
  - AIs in `sim/fruitAct23.js` and `sim/boss23.js`: Durian Daimyo, Dragonfruit Wyrm, and rival Kage with a counter-stance/riposte.
- **Levels**: `data/acts/act2.js` and `act3.js` add 10 levels each, registered in `data/levels.js`.
  - Act 2: moving ledges, bark wall climbs, collapsing 2-tile slabs, Dash-Slice rifts, water, blight.
  - Act 3: lava, sinking basalt, geysers, magma conveyors, lava dashes, burning grass and bamboo.
  - Level meta records `chunkX` (where each chunk starts), for debugging and tests.
- **Rewards**:
  - 2-10 gives the Flame Guard.
  - 3-10 gives the **Mythical Tsuba** (`wakingGuard`: a perfect parry flares fire and heals 3 HP).
- **Act 1 revisit caches** (`secretRift` / `secretVent` in `acts/act1.js`, `ChunkCtx.cache`):
  - 1-1 to 1-9 each hide one gold cache.
  - The rift kind needs a jump plus Dash-Slice. The vent kind is a low lava tunnel that needs the Flame Guard (a dash also crosses it).
  - Cache ids start with `r`. They do not count toward the "all secrets" star.
  - The level card shows "Hidden cache: Needs the …".
- **10 new abilities** (`data/abilities.js`, `sim/abilities.js`, effects in `worldRenderer`):
  - Actives: Kunai Fan, Echo Step, Tidal Cut, Chain Lightning, Magma Burst, Whirlwind.
  - Passives: Counter Edge, Crystal Skin, Second Wind (resets at checkpoints), Feather Fall (hold jump to glide).
- **Items**:
  - Each new ability is carried by a new legendary.
  - Four act-themed sets of 6 pieces (4 armour + 2 katana parts):
    - Act 2: Crystal (heavy) and Nightwing (light).
    - Act 3: Magma (heavy) and Kitsune (light).
  - New set-bonus stats: `crystalParry`, `flyDmg`, `heatRes`, `burnDmg`.
- **Act-gated loot**:
  - Items can carry an `act` tag; `rollItem`/`droppable` take an `act` limit.
  - Each drop source uses the right act:
    - Level drops: the level's act.
    - Map chests: the region's act (`act` on MAP_CHESTS).
    - Dojo: `currentAct(save)`.
  - The shop already filtered by act.
- **Art**:
  - Dragonfruit drakes and the Wyrm have ribbed membrane wings with a flap frame.
  - Flames now draw as flickering tongues instead of squares.
  - New drawing for chasm rifts, pools, explosions, the rival's stance glow and the rival's NPC sprite.
- **Balance**: the flying captains were too long; Yoru (540 HP) and Hinode (700 HP) lost regen. Daimyo is now 1250 HP and Wyrm 1550 HP.
- **Bot** (`scripts/bot/policy.js`): rides and waits for movers, steers onto small ledges in the air, and jumps then Dash-Slices across wide rifts.
- **Small fix**: `rotateNN` caches the source pixels, which removed Chrome's repeated-`getImageData` warning.

## Checks (all run this session)
- `npx vitest run`: 44/44 pass. The new `tests/acts.test.js` checks:
  - All 30 levels generate deterministically and are well formed.
  - Boss fights run, and act rewards are wired.
  - Act 1 loot never rolls Act 2/3 items.
  - The new abilities and sets exist on items.
  - Each cache type opens with its key part and stays shut without it.
- **Balance** (`node scripts/sim/balance.mjs 2 --act N`, 9 builds × 2 seeds per level):
  - Clear rate: Act 1 98%, Act 2 96–98%, Act 3 95–100%.
  - Lowest single levels: 1-10 at 14/18 and 2-10 at 15/18.
  - Captain fights take 20–70 s with starter gear. Act bosses take 65–80 s; real players will have better gear by then.
- **Playwright**:
  - flow, flow2 and mobile: no errors.
  - Act 2/3 visual review (`act23.mjs`): hazard chunks and all three new bosses.
  - Ability screenshots (`ab23.mjs`, `magma.mjs`): every new active shows its effect.
  - Loadout with each new set (`gear23.mjs`).
  - Scripts and shots are in the session scratchpad.
- `npm run build`: bundle is 133 KB gzip; single-file build is 138 KB gzip.
- **`npm run perf`** (load time):

  | Network | Time to interactive | Spec |
  |---|---|---|
  | Fast 4G, 4× CPU | 0.67 s | 2–3 s, max 4 s |
  | Slow 4G, 4× CPU | 1.5 s | max 4 s |
  | Cable | 0.13 s | |

- **Frame rate**: 60 FPS on the Wyrm arena, the lava/fire levels and the blight level, even at 6× CPU throttle.
- `wrangler deploy --dry-run`: OK.

## Next (suggested)
1. **Bot and balance:**
   - Teach the bot secrets and caches, so star-3 rates show up in balance reports (currently 0/2 everywhere).
   - The bot never jump-attacks flying bosses, so their fight times are pessimistic. Add jump slashes for a fairer number.
2. **M6 prep (Act 4)**: Gale Sheath (double jump on updrafts) is already a key ability in data. The next act's parkour can build on it.
3. **Content polish:**
   - The rival only has a small NPC-sized sprite; a bigger duel sprite would help.
   - Tidal Cut and Kunai visuals are simple.
   - Echo Step's echo could flash just before it slashes.
4. **Possible design questions for the user:**
   - Should Act 2/3 parkour be harder? The bot rarely falls.
   - Should revisit caches count toward stars? Currently they don't.
