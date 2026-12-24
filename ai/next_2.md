# next_2: M6–M7 implementation status

This answers prompt_2 ("start implementing m6 and m7…"), following plan_2.md. Nothing has been committed.

## Done

### Music (`core/music.js`)
- There are 17 original tracks, written in a small score DSL:
  - title, village, map, orchard, keep, boss;
  - caverns, molten, frost, storm, grove;
  - rival, heart, awaken, ending, dojo, victory.
- Voices: flute (shakuhachi-like breath), brass, pad, and pluck (koto/harp).
- The tracks are in two styles:
  - **Japanese:** pentatonic modes, led by wind and brass.
  - **Epic fantasy orchestral:** horn calls, a pastoral folk tune for the village, and a choir-like pad for the Heart.
- All melodies are new compositions; no film themes are quoted or transcribed.
- `tests/music.test.js` has 19 tests.

### Retro look
- **Font:** a bitmap pixel font (`gfx/pixelFont.js`) used everywhere.
- **CRT overlay:** scanlines (`#crt`), with a Retro on/off setting.
- **Chunky pixels mode:** a lower minimum virtual width (320 landscape / 208 portrait).
- **Art:** dithered skies; diamond-wipe scene transitions.

### M6: Acts 4–6 and the ending
- **Mechanics** (`sim/level.js`, `physics.js`, `player.js`, `hazards.js`):

  | Feature | Needs | What it does |
  |---|---|---|
  | Updrafts and air jumps | Gale Sheath | Updrafts lift you, and you get one air jump |
  | Rock walls | Stonebreaker | Slash them to break them |
  | Spirit platforms | Spirit Charm | Platforms that exist only for Spirit Charm owners |
  | Blinking zap platforms | — | Come and go on a beat |
  | Swinging ropes | — | Grab and release to cross |
  | Wind gusts, drifting ledges | — | Push you about / float across gaps |
  | Blizzard push | — | Shoves you during the blizzard |
  | Blight drain | Spirit Charm | Drains HP; the charm cuts it to ×0.35 |

- **Fruit and bosses** (`sim/fruitAct456.js`, `sim/boss456.js`):
  - Act 4–6 fruit and their captains.
  - Act bosses: Frost Matriarch (4-10), Thunder Oni (5-10), Rotten Heart (6-10).
  - Rival Kage duels at 4-5 and 6-5.
- **Abilities and gear:**
  - New actives: Frost Nova, Thunder Drum, Spirit Blades, Solar Flare, Thousand Cuts.
  - New passives include Sun Ward, Phantom, Dragon Scale, Moon Sheath and Spirit Grip.
  - New sets: Frost Lotus, Storm and Spirit.
  - The **6-piece mythical katana set** gives the awakening: Thousand Cuts plus a big damage boost.
- **Secret mythical armour**, each found once:

  | Item | How to get it |
  |---|---|
  | Dragon Dō | 3-star every level of an act |
  | Cloud Geta | Clear 1-10 in NG+ |
  | Sun Kabuto | The Rotten Grove spirit chest |
  | Phantom Hakama | Dojo wave 50 |

- **World map** (`data/worldmap.js`, `scenes/map.js`, `render/mapRenderer.js`):
  - Three new regions: Frost Peaks, Storm Coast and Rotten Grove.
  - Three new gates, each crossable only at one point once you own the matching key:
    - cliffs: updraft;
    - rockfall: gravel lane;
    - blight fog: spirit lanterns.
  - Nine new map chests and three food baskets.
  - Three **spirit chests**, hidden behind spirit trees that only show with the Spirit Charm.
- **Story:**
  - Cutscenes for the start and end of each new act, the Heart intro, the ending with credits, and the NG+ start.
  - The ending sets `flags.ended` and `ended<ng>`.
- **New Game+** (`progress.js` `startNewGamePlus`, `world.js` `ngTuning`):
  - Started from the Dojo after the ending. It keeps gear, gold and achievements, and resets progress, chests and the map.
  - Each loop adds:
    - elite modifiers on fruit;
    - HP ×(1 + 0.3n) and damage ×(1 + 0.15n), with n capped at 4;
    - gear rolled twice, keeping the rarer.
  - Unlocks the Moonlit Silver dye.
  - Difficulty is locked during NG+.
- **Saves:** `SAVE_VERSION` 3, with a migration.
- **Other:** 16 new achievements (62 in total); Dojo milestones at waves 35 and 50.

### M7: balance, bugs, tools
- **The late game was far too easy.** In a whole-game campaign with progressive gear, every run cleared 60/60 and took almost no damage after 1-10. The fixes:
  - **Mythical Blade:** base damage 27 → 17, plus 2.5 for every other mythical katana part worn with it (`MYTHIC_GROWTH` in `equipment.js`). The set now ramps up instead of peaking at 1-10.
  - **`BOSS_HP_SCALE`** (`data/fruits.js`): captains ×2.0–2.3 and act bosses ×1.6–3.4 in Acts 2–6. Base HP had been tuned for starter gear.
  - **`ACT_DMG_SCALE`** (`data/fruits.js`): fruit hits scale by act as 1 / 1.35 / 2.0 / 2.55 / 2.8 / 3.6. Health bars grow by one per act, so late fruit stayed harmless without this. Hazards are not scaled (they pass `hazard: true`).
- **Level fix:** the 5-8 stone-hut secret was too tall for heavy builds without an air jump, so the hut is now lower.
- **Fixes found during M6 testing:**
  - The Heart's arena was too wide; the boss is now on screen.
  - The ending fade covered the dialogue and credits.
  - Credit headings overflowed on narrow screens.
  - Two map pockets leaked (`m_l1`, `b_grove`).
  - NG+2 could start before NG+1 had been finished.
- **Bot fixes** (`scripts/bot/policy.js`):
  - It rides moving ledges instead of double-jumping at where they were.
  - Rope waits are tracked per rope, so an old wait no longer causes a blind jump.
  - It spends a spare air jump when falling into a pit.
  - It wall-double-jumps tall steps, steps off deep drops, steers onto narrow crumble ledges, and predicts rope arcs.
- **Tools:**
  - `scripts/sim/campaign.mjs`: whole-game campaigns with auto-equip and food top-ups. Options: `--skill skilled|average|novice`, `--difficulty`, `--ng`, `--dump-gear`. Reports cover boss time and first-try boss clears.
  - `scripts/sim/balance.mjs --geared`: plays each act with the loadout a campaign carried into it.
    - The loadouts live in `scripts/sim/act-gear.json` (new file).
    - Regenerate it with `node scripts/sim/campaign.mjs 3 --dump-gear` after loot or gear changes.
  - `scripts/bot/play.mjs`:
    - The new-game flow is updated for the map; it was broken since M3 by the removed "Begin" screen.
    - New options: `--level=5-8 --style=light|heavy|balanced`.
    - It advances cutscenes, takes a screenshot when stuck, and logs frames per decision.
    - Mobile now uses `lead` 3; 5 made it jump too early.

## Checks (all run this session)
- `npx vitest run`: **92/92 pass** in 7 files.
- **Campaign sim, average bot, Normal** (`campaign.mjs 3 --skill average --ng`):
  - All three builds (light, heavy, balanced) clear 60/60; NG+ Act 1 is 10/10 for each.
  - The full set awakens at 6-10.
  - Act boss fights take 48–94 s. A geared run takes 1.0–1.5× max HP on each act boss (e.g. 6-10: 857 damage against 600 HP), so food matters.
- **Hits to die on act bosses** (`hits.mjs` in the scratchpad):

  | Act | 1 | 2 | 3 | 4 | 5 | 6 |
  |---|---|---|---|---|---|---|
  | Before | 8 | 13 | 19 | 23 | 20 | 26 |
  | After | 8 | 11 | 12 | 14 | 14 | 15 |

- **Hard:**
  - Skilled bot: 3/3 campaigns clear 60/60.
  - Average bot: light and heavy clear 60/60. Balanced stalls at **1-10**, which is Act 1 and unchanged this milestone.
- **Easy:** gentle. Act boss levels cost 0.5–0.8× max HP, with no deaths.
- **Geared per-act sims** (9 runs per level):
  - Normal clear rates: Act 1 97%, Acts 2–6 100%.
  - Hard clear rates: Act 1 88%, Acts 2–6 99–100%.
  - Starter-gear Act 1: 98%; levels 1–3 at 100% (target ≥95%).
  - Pit falls are at most 1.0 per run on any level (target ≤2). The 5-8 mover and rope falls are fixed.
  - Build spread: on Normal, the light, heavy and balanced loadouts all clear 100% in Acts 2–6. In the Hard campaigns light and heavy both finish 60/60. Both are within the 10-point target.
- **Browser bot**, with real keyboard, mouse and touch input on the dev server; recordings were reviewed:

  | Run | Result | Deaths | Pits | FPS (median / min) |
  |---|---|---|---|---|
  | desktop 1-1 | cleared, 58 s | 0 | 1 | 60 / 60 |
  | mobile 1-1 (rotated mid-level) | cleared, 74 s | 0 | 0 | 60 / 57 |
  | desktop 4-2 (light) | cleared, 85 s | 0 | 0 | 60 / 60 |
  | mobile 4-2 (light) | cleared, 142 s | 0 | 2 | 60 / 57 |
  | desktop 5-8 | cleared, 107 s | 0 | 0 | 60 / 59 |
  | mobile 6-5 (rival duel, heavy) | cleared, 117 s | 0 | 0 | 60 / 58 |
  | desktop 6-10 (Rotten Heart) | cleared, 190 s | 1 | 3 | 60 / 60 |

  No console errors in any run.
- **Map screenshots:** gates, crossings (updraft, gravel lane, lanterns), spirit trees with and without the charm, and every region. All three spirit chests are reachable only with the charm.
- **Flows:** flow, flow2, mobile and flow456 (map, levels, all three bosses to phase 3, ending → credits → NG+, NG+ 1-1 elites). No errors.
- **All 60 levels** load in the browser with 0 errors.
- **FPS** on the production build, across the three act-boss arenas and the blizzard, storm and blight levels:

  | Profile | FPS |
  |---|---|
  | Desktop, 1× and 4× CPU | 60 everywhere |
  | Phone (390×844, DPR 3), 4× CPU | 60 everywhere |
  | Desktop, 6× CPU, auto (stays High) | Matriarch median 52 / min 46; Oni 59 / 47; Heart 60 / 53 |
  | Desktop, 6× CPU, Medium | Matriarch 57 / 48 |
  | Desktop, 6× CPU, Low | Matriarch 58 / 56 |

- **`npm run perf`** (load time):

  | Network | Time to interactive | Spec |
  |---|---|---|
  | Fast 4G, 4× CPU | 0.67 s | 2–3 s, max 4 s |
  | Slow 4G, 4× CPU | 1.68 s | max 4 s |
  | Cable | 0.14 s | |

- **`npm run build`:** JS is 507 KB raw / 170 KB gzip; the single-file build is 172 KB gzip.
- **`wrangler deploy --dry-run`:** OK.

## Next (suggested)
1. **A human playtest of Acts 4–6 before more tuning.**
   - The bot still beats most Act 2–6 bosses on the first try. It takes real damage but always has food.
   - The plan's target is a 35–55% first-try clear for an "average" player. Humans get hit more often than the bot, so the real rate is probably closer, but only a playtest will tell.
   - The knobs are `ACT_DMG_SCALE` and `BOSS_HP_SCALE` in `data/fruits.js`.
2. **1-10 on Hard** is the steepest spot in the game. With starter-level gear even the skilled bot clears 0/9 there in the geared sim. Consider a Hard-only HP trim for the Watermelon Shogun.
3. **Frame rate at 6× CPU:** the auto tier stays on High, because the title-screen probe is too light to show the slowdown. The governor only steps down when more than 25% of frames run over 23 ms. The Matriarch arena sits just above that (52 FPS). Options: make the blizzard overlay and snow cheaper, or test the probe in a busier scene.
4. **Bot coverage:**
   - Secrets and revisit caches (secret stats are still 0 in reports).
   - Jump attacks on flying bosses.
   - The video recorder keeps a portrait frame size, so landscape segments look grey in the webm; the screenshots are fine.
5. **Content polish:** a bigger duel sprite for Kage (carried over from next_1).

## Questions for the user
- Is the late-game difficulty right once you've played it?
- Should NG+ keep scaling past loop 4? It is currently capped there.
- Should the Mythical Blade grow faster? It reaches full power only with all six parts, at 6-10.
