# next_0 — M0, M1 and M2 implemented

Answers `prompt_0.md` / `plan_0.md` (request: "start implementing M0 M1 and M2"). Nothing is committed.

## What was built

### M0 Foundation
- **Vite (vanilla JS) app.** `index.html` holds all CSS inline plus the loading/title overlay. It has the "Fork me on GitHub" ribbon, "More games on Maize.Live" and the offline download link.
- **Version stamp** `v.<4 chars of commit>` in the top-left corner. It comes from `WORKERS_CI_COMMIT_SHA` / `CF_PAGES_COMMIT_SHA` / `GITHUB_SHA` / `git rev-parse` (`vite.config.js`).
- **Display** (`src/core/display.js`): integer-scale pixel-perfect fill.
  - `computeLayout()` is pure and unit-tested.
  - Re-lays out live on resize, rotation and visualViewport changes.
  - Portrait touch layout puts the game on top and the controls in a panel below.
  - Zoom gestures are blocked.
- **Device probe and quality tiers** (`src/core/quality.js`): a static probe, then a 2 s frame sample on the title screen, then an in-game governor that only steps down. Settings offer Auto / Low / Medium / High plus toggles (shake, flashes, parallax, FPS).
- **Input** (`src/core/input.js`): keyboard, mouse (click = aimed slash, drag = swipe), touch (tap/swipe on the game view plus on-screen controls) and gamepad. Bindings are data-driven so a remap UI can be added later. `J` is an extra keyboard slash. Keyboard: **W jumps**, **Space** is up (climb vines, aim up, later interact). These were swapped at your request after M2. Saved bindings carry a version number, so old defaults are reset.
- **Single-file offline build**: `dist/fruit-slicer.html`, about 69 KB gzipped. Tested from `file://`: no network requests, no errors, the download link hides itself.
- **Cloudflare**: `wrangler.jsonc` (assets from `dist`, `preview_urls: false`, `workers_dev: true`) and `public/_headers`. `wrangler deploy --dry-run` validates.
- **Scripts**: `npm run dev | build | test | sim | bot | perf | deploy`.

### M1 Core combat slice
- **Sim** (`src/game/sim/*`): pure, fixed 60 Hz, seeded, runs headless in Node.
  - **Movement**: variable jump, coyote time, buffering, corner correction, wall slide/jump on bark, vines, slide, auto-mantle, drop-through bamboo, springboards, crumbling planks, forgiving pit falls (−10% HP, back to the last safe spot).
  - **Combat**: 3-hit combo, aimed arcs and swipes, parry with Perfect Parry (first 5 frames), Perfect Cut (precise blade-tip aim, never on aim-assisted cuts), quick-draw, combo multiplier, multi-cut slow-mo with n² coins.
  - **Fruit**: Apple, Coconut (shield; parry its bash or hit it from behind), Pineapple (aimed spikes that you can parry back or slash away), Watermelon (armour, stagger, charge), Captain Suika boss (charge / seed spray / slam shockwaves; enrage at 50% summons apples).
- **Test level "Orchard Road – Practice"** (`src/data/levels.js`, 270×20 tiles): gaps, bamboo hops, vine wall, slide tunnel, shield knight, crumbling bridge, springboard to a high ledge, bark wall-jump shaft, brute, shrine checkpoint, gauntlet, boss arena with gate. Signs give keyboard or touch hints.
- **Rendering** (`src/gfx/*`, `src/game/render/*`): everything is procedural pixel art, so there are no image downloads.
  - Fruit are sliced in half along the actual cut line, with a flesh band, spin and juice.
  - Parallax backdrop, petals, particles capped per tier.
- **HUD** (in canvas):
  - Health bar at the bottom centre, with your name above it and special cooldown chips below it.
  - Your name also appears above your head.
  - Enemy bars appear once a fruit is damaged.
  - Boss bar, combo counter, timer, gold, lanterns, loot banners, tutorial sign banner, boss title card, level card.
- **Pause screen** with links (GitHub, Maize.Live, offline download). The game auto-pauses on blur or a hidden tab.
- **Death overlay**: relight a lantern (3 per level), restart, or go to camp. **Results screen** with stats, loot reveal and best time.
- **Touch controls** (`src/game/ui/touch.js`): floating joystick plus Jump / Slash (hold to repeat) / Parry / Special (long-press opens the selector, slide to choose). Size, opacity and left-handed options.
- **SFX**: about 50 WebAudio-synthesised sounds driven by sim events.

### M2 Equipment
- **10 slots** (6 katana parts + head/body/legs/feet), about 86 items, 6 rarities, weight classes (light/medium/heavy), armour DR `A/(A+100)` capped at 60%, elements on blades and fruit weaknesses, 3 sets with 2/4/6-piece bonuses, 12 dyes.
- **Paper-doll samurai** (`src/gfx/samurai.js`): poses built from a skeleton. Armour templates are evaluated in limb space so they stay attached in every pose. Baked into a per-gear atlas covering both facings.
- **Katana** composited from its parts and pre-rotated at 32 angles (`src/gfx/katanaArt.js`), plus part and armour icons.
- **New-game flow**: name entry, then the Forge (1 of 3 commons per katana slot, live preview, stat card, Random), then the outfit (Wanderer / Ashigaru / Ronin with paper-doll previews), then a short skippable intro.
- **Quick loadout (E)**, which pauses the level: Katana / Armour tabs with stat diffs against what's equipped, set progress and weight class.
- **Full Forge at camp**: + Fuse (3 → 1 of the next rarity, up to Epic), Salvage (gold), Dye.
- **Drops**: rarity beams on pickups, sparkles for Epic+, loot banners (Legendary shine), a reveal card for fusion results and key items. The boss gives the **Dash-Slice Handle** key item on first clear.
- **8 actives with custom animations**: Dash-Slice, Shadowstep, Dragon Flame Arc, Earthsplitter, Mirror Guard, Demon Roar (oni mask), Storm Draw (screen dim + bolt), Blossom Storm (petal vortex).
  - Right click / F fires; hold right click + scroll (or Q/R, or long-press on touch) opens the selector at 30% time.
- **8 passives**: Frost Edge, Vampiric, Ironbark, Wind Step, Thornward, Ember Trail, Tengu Ward, Iron-shod.
- **Camp hub** (`src/game/scenes/camp.js`) stands in for the world map until M3: Play, Forge, Settings, best time and star.

## Verification (all run on this build)
| Check | Result |
|---|---|
| `npm run build` | JS 64.9 KB gzip (target ≤120 KB); single file 68.9 KB gzip |
| `npm test` (vitest) | 28/28 pass: item data, stats/weight/sets, DR cap, fusion/salvage/drops, save/migrate, geometry, layout maths, determinism, "bot clears the level" |
| `node scripts/perf.mjs` | Time to interactive: **541 ms** on Fast 4G + 4× CPU (spec ≤3 s, 1 s "great"); 1.1 s on Slow 4G + 4× CPU; 101 ms unthrottled |
| In-game FPS | 60 median at 1×, 4× and 6× CPU throttle (High tier) |
| `npm run sim` (54 headless bot runs, 9 starter builds) | 100% clear, ~75 s per clear, boss ~28 s, 0.22 deaths and 0.13 pit falls per run. Heavy builds also clear. |
| `npm run bot`, desktop (real keyboard + mouse, recorded) | Cleared in 87 s, 0 deaths, 60 fps, 0 console errors |
| `npm run bot`, mobile (390×844 portrait, real multi-touch over CDP, rotated to landscape and back mid-level) | Layout survives both rotations, 60 fps, 0 errors. Reaches the boss but runs out of lanterns there (see open issues). |

Recordings go to `recordings/` and balance reports to `reports/`; both are git-ignored. Frames were extracted with ffmpeg and reviewed.

### Fixes that came out of bot runs and frame review
- The springboard was a 1-tile block the bot (and players) hopped over, getting stuck under the ledge. It's now flush with the ground, 2 tiles wide.
- The gauntlet gap was narrowed from 3 to 2 tiles, and the pineapple turret moved further from the landing.
- Airborne hits barely knock you sideways now, so a stray spike can't push you back into a pit.
- Captain Suika HP 600 → 500 and charge damage 20 → 18 (the boss fight was 53 s with most deaths there).
- Perfect Cut tightened (aim < 0.09 rad at ≥60% reach) and disabled for aim-assisted cuts. Before this, almost every centred click was a guaranteed crit.
- E closing the loadout no longer reopens it (latched input is cleared on resume).
- Portrait view zoomed in (minimum width 260 virtual px instead of 320).
- Sign hints moved to a fixed banner so they never cover the action.
- Slash trail is rasterised per pixel (no overlapping-alpha mesh look).
- HUD HP text sits inside the bar.
- Text pops de-cluttered.
- The `touchmove` cancel warning fixed.

## Deviations and gaps (deliberate, for later milestones)
- Ability animations live in `worldRenderer.js` (event handlers + per-step effects) instead of a separate `abilityFx.js`.
- One save slot and Normal difficulty only. Slots and difficulty choice come in M3.
- No music yet, only SFX. The `lightmap` tier flag is unused so far.
- Food/item quick slots (sushi, ramen, smoke bomb) and the shop are M3. Input already reserves keys 1–4.
- The key remap UI is M4. The settings panel lists the controls.
- Forge "hammer-and-assemble" / "suit-up" animations are minimal: forge sound + reveal card on fusion.
- Health bars: `bars = 1 + floor(levelsCleared / 10)` is wired, but there's only one level.

## Open issues
1. **Touch boss difficulty.** Contributing factors:
   - The touch bot's CDP driver has more latency than a real thumb.
   - Aim-assisted taps can't Perfect Cut, so damage is lower and fights run longer.
   - A lantern respawn resets the boss to full HP.

   Options: let swipes Perfect Cut more easily on touch; keep the boss's damage on respawn in Easy/practice; human playtest on a real phone.
2. The bot reads fruit states directly to time parries, a stand-in for reading telegraphs. It's probably better at parrying than an average player, so treat the balance numbers as optimistic. Get a human playtest.
3. Portrait: when the view is taller than the level there's extra sky above it. The portrait HUD layout is planned for M4.
4. Abilities were checked in the browser with all 8 actives equipped plus the Wind Step and Ember Trail passives: no errors, animations reviewed. The other passives are only covered by sim code paths so far.

## Next: M3 (world map and content)
1. **Walkable world map** (3.10.2):
   - Labelled level icons; cleared levels show a star and best time; locked levels are greyed out.
   - Chests with parts, armour, food and items.
   - Tap-to-walk on touch.
   - Replaces the camp hub.
2. **Village hub**: forge (reuse `openGear({full:true})`), shop with gold, NPCs. **Save slots** (3) with export/import, and a **difficulty** choice at new game.
3. **Act 1 levels 1–10**, each ending in a boss. Reuse `LevelBuilder`, check each with `npm run sim` (aim for 100% bot clears and 1–3 min per level), and add level reachability tests per level.
4. **Food and items** (sushi buffs, ramen full heal, smoke bomb bail-out that keeps loot) in quick slots 1–4.
5. **Music** (small procedural tracks per area) and the remaining loot ceremonies (Legendary shine, Mythical cutscene).
6. Keep the per-milestone checks: vitest, `npm run sim`, `npm run bot` (review the frames), `npm run perf`, then write `next_1.md`.
