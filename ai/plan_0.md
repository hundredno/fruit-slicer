# Plan 0: Fruit Slicer

Answers `ai/prompt_0.md`.

**Status (2026-12-24):** you approved all proposed additions P1–P19, the assumptions and the GitHub link. They're now part of the plan below. You also asked for one more feature, **samurai armour**, which is in section 3.6. A later follow-up added **easy parkour in levels** and a **walkable world map** with level icons and chests, both in section 3.10. Section 10 maps each approved addition to where it's specified and the milestone that builds it.

---

## 0. Summary

Fruit Slicer is a 2D retro pixel action-platformer. You play a named samurai who builds a custom katana out of six part slots and wears four slots of armour and clothing. You slice through hordes of hostile fruit.

There are six acts of 10 levels. Levels mix fruit combat with easy parkour, and every level ends in a boss. You pick levels by walking your samurai around a world map, which also hides chests full of gear, food and items. Act 1 is the journey to the Mythical Blade. Acts 2–6 each hunt the mythical version of another katana part.

Gear drops from sliced fruit and level rewards, or is bought in a shop you first have to find. Legendary and mythical gear adds passive or active abilities. Some katana parts are keys that let you cross terrain (chasms, lava, and so on).

The game ships as a static site and an installable PWA: Vite, Canvas 2D, and no image, font or audio downloads. Deployment goes to Cloudflare with wrangler, and there's also a single-file offline HTML build.

Act 1 is finished first, so a complete, balanced game is playable early. The other acts are then added on the same data-driven systems.

---

## 1. Technology decisions

| Area | Choice | Why |
|---|---|---|
| Build | **Vite, vanilla JS (ES modules)**, no framework | Matches the repo template. The bundle stays tiny and dev feedback is fast. |
| Rendering | **Canvas 2D** at a low "virtual" resolution (about 480×270), upscaled by CSS integer scaling with `image-rendering: pixelated` | The game is 2D pixel art, so **three.js isn't needed**. The draw cost is about 130k pixels a frame whatever the screen size, which is trivial for integrated GPUs and entry-level phones. |
| Physics | **Custom, no engine**: tile AABB platformer collision, circle hurtboxes, arc/segment slash tests, ballistic debris for fruit halves and particles | Platformers feel tighter with hand-tuned movement than with a rigid-body engine. It also saves about 80 KB (no matter.js) and is deterministic, which the headless balance sims need. |
| Art | Pixel sprites written **in code** as palette-indexed strings. Procedural recolors make the material, rarity and dye variants. Armour is drawn as layered overlays on the character (paper doll). Everything is baked into atlases at boot, or lazily per act. | Zero image requests, easy to version, and trivial to inline in the single-file build. |
| Text | Built-in 5×7 **bitmap pixel font** | No web-font download, and it gives a consistent retro look. |
| Audio | WebAudio-synthesized SFX and chiptune music (P1) | Zero audio bytes. |
| Multiplayer | None | Not requested, so p3p2 isn't used. |
| Saves | `localStorage`, versioned schema with migrations, 3 slots, export/import (P13) | Works offline, on static hosting, and lets players move progress between the site and the offline file. |
| Offline | Single-file build (`vite-plugin-singlefile` → `dist/fruit-slicer.html`) **and** an installable PWA (P18) | The download link was a requirement. The PWA is an approved extra. |
| Tests | **Vitest** for pure logic. **Playwright** for the human-like bots, recordings and load-time checks. | `ffmpeg` and Chrome are already on this machine, so I can turn recordings into frames I can review. |
| Hosting | **Cloudflare Workers static assets** via wrangler, with `preview_urls: false` | Cloudflare's current recommended way to host static sites. |

---

## 2. Performance and device support (Spec 1 and 2)

### 2.1 Load budget (target ≤1 s to interaction, hard limit 4 s)
- `index.html` inlines the critical CSS and the loading-screen markup: title, progress bar, the GitHub and Maize.Live links, and the version. It paints before any JS runs.
- Initial JS is **≤120 KB gzip**, and the first-interaction transfer is **≤150 KB** in total. There are no third-party requests.
- Act-specific data (levels, cutscene scripts, bosses, sprite sheets), Dojo Trials and Fruitpedia lore are loaded with dynamic `import()` after the title screen is interactive. Sprite baking per act happens during the world-map transition.
- `public/_headers` makes hashed assets immutable and keeps `index.html` at `no-cache`.
- **The service worker (P18) registers only after the first interaction is ready,** so it never competes with the initial load.
- `npm run perf` uses Playwright with Fast-4G network and 4× CPU throttling to measure navigation-to-"ready". It fails above 3 s and warns above 1.5 s.

### 2.2 Display, scaling and orientation
- **Integer-scale fill:** `s = max(1, floor(min(devW/400, devH/225)))` and virtual size = `ceil(devW/s) × ceil(devH/s)`. The canvas backing store is the virtual size, and CSS stretches it by exactly `s` device pixels. The pixels stay crisp, the whole screen is used, and the visible world grows a little on wider screens. A visible area of at least 400×225 is guaranteed.
- **Landscape:** the world view is full screen, with the HUD at the bottom centre. On touch devices, translucent controls sit in the corners.
- **Portrait (mobile):** the world view fills the top band at full width. The HUD and touch controls go in the space below, so thumbs never cover the action.
- Resizes are handled through `ResizeObserver`, `visualViewport` and `orientationchange`, re-laid out **mid-game** without restarting or distorting anything (resize the virtual canvas, re-anchor the camera, re-layout the HUD). Safe-area insets (`env(safe-area-inset-*)`) keep the HUD clear of notches.
- **Zoom prevention:** the viewport is set to `width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover`. Other measures:
  - `touch-action: none` on the game layer.
  - `preventDefault` on iOS `gesturestart`/`gesturechange` and double-tap.
  - `overscroll-behavior: none`, no text selection and no callouts.
  - The game root is sized with `100dvh`.

### 2.3 Device probe and quality tiers (Spec 2.3)
Boot runs a probe in three stages:
1. **Static heuristics**:
   - Hardware: `hardwareConcurrency`, `deviceMemory`, coarse pointer, screen class.
   - User preferences: `saveData` and `prefers-reduced-motion` (which turns off shake and flashes by default).
   - Browser features: Pointer Events, WebAudio, Gamepad and `visualViewport`.
2. **Measured**: the title screen's background animation runs for about 2 s while p50 and p90 frame times are sampled. This yields the starting tier.
3. **In-game governor** (only when Graphics = Auto): if more than 25% of frames miss budget over a rolling 5 s window, the game drops one tier and shows a toast ("Graphics lowered to Medium, change in Settings"). It never raises the tier on its own.

| | Low | Medium | High |
|---|---|---|---|
| Particle cap | 150 | 400 | 1000 |
| Fruit-half / debris lifetime | 0.6 s | 1.5 s | 3 s, plus juice stains on the ground |
| Parallax layers | 1–2 | 3 | 4–5 |
| Lighting overlay (glows, torches, lava light) | off | sprite glows | additive light map + bloom-lite |
| Weather (petals, embers, snow) | off | light | full |
| Render rate | 30 fps option | 60 | 60 (interpolated at 120 Hz) |

The Settings screen offers **Graphics: Auto (detected: X) / Low / Medium / High**, along with separate toggles for screen shake, flashes, particles, parallax and a CSS scanline filter. **Gameplay is identical on every tier**: only cosmetics change. The simulation always runs at a fixed 60 Hz step.

### 2.4 Runtime performance rules
- Object pools for particles, projectiles and fruit halves, with no per-frame allocations in the hot loops.
- No canvas `shadowBlur`, `filter` or per-pixel `getImageData` in the frame loop, because these are slow on mobile GPUs.
- Glows are pre-rendered sprites. Rotated katana frames are pre-baked at 32 angles using nearest-neighbour rotation, which also keeps the pixel look.
- **Character paper-doll caching:** when gear or dyes change, every animation frame of the samurai (body, armour layers and dyes) is baked once into a small per-character atlas, in a few milliseconds. At runtime the character costs one `drawImage` per frame, whatever is equipped.
- Spatial hash for collisions, and culling of anything off-screen.

---

## 3. Game design

### 3.1 Core loop
Title → pick a save slot → (new game) type a name and choose a difficulty → **Forge your first katana and pick a starter outfit** → intro cutscene → **walk the world map** (open chests, visit the village hub with its forge, shop and NPCs, then walk up to the next level icon) → level (fruit hordes mixed with easy parkour, secrets, mid-level shrine checkpoint) → **level boss** → results (stars, time, loot) → back on the map, where the next level unlocks.

### 3.2 Controls

| Action | Desktop (as specified) | Touch | Gamepad (P17) | Notes |
|---|---|---|---|---|
| Move | A / D | Floating joystick (left side) | Left stick / d-pad | |
| Up / interact / climb | Space (also ↑) | Joystick up | Left stick up | Doors, shrines, chests, NPCs, shop stalls. Climbs vines and ropes. |
| Crouch / drop through / climb down | S | Joystick down | Left stick down | |
| Slide | S while running | Joystick down while running | Left stick down while running | Slides under low gaps. |
| Jump / wall jump | W | Jump button | A | Variable height, coyote time, jump buffer. Pressed against a wall-jump surface, it kicks off the wall. W and Space were swapped at your request (2026-12-24). |
| Slice | Left click (towards the cursor). Click-drag gives a swipe slice. | Tap or swipe in the world view | RT; aim with the right stick | Repeated clicks chain a 3-hit combo, with up, air and down slashes. |
| Special | Right click | Special button (tap) | LT | Fires **on release** if no scroll happened while it was held. |
| Change special | Hold right click + scroll | Long-press Special, slide to pick | Hold LT + LB/RB | Holding slows time to 30% and shows a selector strip with the cooldowns. |
| Change equipment | E | Gear button | Y | Opens the quick loadout and pauses the game. It has **Katana** and **Armour** tabs. Used for traversal swaps (e.g. flame guard for lava). |
| Parry | Shift | Parry button | B | See 3.3. |
| Use item | 1–4 (quick slots) | Item button + slot cycle | d-pad (when the stick moves) / X | Confirmed addition. |
| Pause | Esc / P | ⏸ (top-right) | Start | Also pauses automatically on tab blur or `visibilitychange`. |

- **On the world map:**
  - WASD, the joystick or the left stick walks in 8 directions.
  - Space, A or the touch button opens chests and enters the level you're standing on. (The map is top-down with no jumping, so W walks up there.)
  - E still opens the gear loadout and Esc pauses.
  - On touch you can also **tap a level icon to walk there** automatically along the paths.
- **Remapping (P16):** every keyboard and gamepad binding can be remapped. Parry and special can be set to hold or toggle.
- The browser context menu is suppressed on the game canvas.

### 3.3 Combat
- **Slash:** an arc sweep (about 120 ms) whose angle range and reach come from the blade's length. It's tested against fruit hurt-circles. The trail is a pixel crescent in the blade's colour.
- **Slice-in-half on kill:** the fruit sprite is cut **along the actual slash line** using a clip at the moment of the kill. Both halves get ballistic physics and spin, and juice, seeds and any drops burst out. High-HP fruits take hit flashes and chunk damage until the killing cut.
- **Perfect Cut (P3):** a slash line passing near a fruit's centre is a guaranteed crit, with an extra-clean split and a sparkle.
- **Combos and multi-slices (P2):**
  - Chaining hits without taking damage raises a combo counter and a gold multiplier (×1 → ×3).
  - Cutting 3 or more fruit in one swing triggers a brief slow-motion "Triple / Quad / … Cut!" with bonus gold.
- **Enemy health bar** appears above a fruit once it's damaged and fades 3 s after the last hit.
- **Parry (Shift):**
  - A 250 ms window, with the length set by the guard and helmet. A successful parry reflects projectiles and staggers melee fruit.
  - A **Perfect Parry (P3)**, in the first 80 ms, stuns the attacker and reflects at double damage, with a freeze-frame and a spark.
  - A whiff leaves a short recovery, so it can't be spammed.
- **Defences:**
  - *Shields* (e.g. Coconut Knight) block slashes from the front. Answers: jump behind, parry its bash to knock the shield away, or use a pierce or heavy special.
  - *Spikes* (Pineapple, Durian) flash a 0.5 s tell, then fire spikes aimed at you. You can dodge, parry them back, or close in during the reload. Pierce resistance on armour reduces spike damage.
  - *Armour/high HP* (Watermelon, Pumpkin) take reduced damage from weak blades and are staggered by heavy hits.
- **Elements (P4):** fire, frost, shock and blight.
  - Blades and abilities carry an element.
  - **Fruits have weaknesses and resistances,** e.g. citrus is weak to fire, melons to frost, and coconuts resist shock. Hits on a weakness deal +50% and show a coloured damage pop.
  - **Environment reactions:** fire burns dry grass and bamboo barriers, frost freezes water into temporary platforms, and shock chains through puddles. Blight zones drain HP unless resisted.
  - Armour resistances reduce elemental damage and hazard damage.
- **Player damage taken** = raw × (1 − R) × element factor, where R = A / (A + 100) from the total armour value A, **capped at 60%**. Fruit always stays a threat.
- **Player health:** you start with **1 health bar (100 HP)** and gain **+1 bar for every 10 levels cleared** (one per act). The bars stack in colours: red → orange → gold → teal → violet → white. Armour never adds bars; it reduces damage.
- **Elites:** marked fruits get modifiers (armoured, spiked, swift, regenerating, golden) and drop better loot.

### 3.4 Equipment overview (10 slots)
- **Katana (6 slots):** Blade, Tsuba (guard), Tsuka (handle), Saya (sheath), Kashira (pommel), Charm.
- **Armour (4 slots):** Head, Body, Legs, Feet.

These rules apply to all 10 slots:
- **Rarities:**

  | Rarity | Colour | Icon |
  |---|---|---|
  | Common | grey | ○ |
  | Uncommon | green | ◇ |
  | Rare | blue | □ |
  | Epic | purple | △ |
  | Legendary | gold | ☆ |
  | Mythical | crimson, rainbow shimmer | ✦ |

  Each rarity has an icon shape as well as a colour, so it reads for colourblind players. Stat budgets rise with rarity. **Legendary gives one ability (passive or active). Mythical gives one stronger ability plus a passive.**
- **Active abilities** from all equipped katana parts *and* armour form the right-click carousel. Each one has a **cooldown scaled to its power**, from about 2 s to about 45 s, and its **own custom animation**: a character pose, a choreographed effect, screen flash or shake, and a brief freeze-frame. HUD cooldowns appear under the health bar.
- **Sources:**
  - Drops from fruit, with a rarity beam pillar when the item pops out.
  - Chests inside levels and **chests on the world map** (3.10.2).
  - Level and boss rewards.
  - The shop (up to Legendary).
- **Mythicals come only from story and secret sources.**
- **Key items** can't be sold or salvaged. These are the katana parts needed to progress, which are **guaranteed boss rewards, never random**.
- **Sets (P7):** about 8 named sets (Dragon, Moon, Storm, Frost Lotus, Oni, Crane, Ember, Spirit), each **spanning katana parts and armour**, with 2/4/6-piece bonuses. Example: Oni 4-piece gives +15% damage while below half HP.
- **Dyes (P9):** recolour the handle wrap, sheath and every armour piece (primary, secondary and trim channels). Bought in the shop or earned from stars.

### 3.5 Katana parts

| Slot | Main stats | Example abilities (Legendary+) |
|---|---|---|
| **Blade** (material) | Damage, reach (length), element | Dragon Flame Arc (active), Thousand Cuts (mythical active, a time-stop flurry), Frost Edge (passive slow) |
| **Tsuba** (guard) | Parry window, damage reduction, resistances | **Flame Guard** (passive: walk through lava), Mirror Guard (active: reflect everything for 3 s) |
| **Tsuka** (handle) | Attack speed, mobility | **Dash-Slice** (active: dash through enemies, crosses chasms), Vampiric Wrap (passive: heal on kill) |
| **Saya** (sheath) | Quick-draw (iai) first-strike bonus, move speed, special cooldowns | **Gale Sheath** (passive: updraft double-jump), Storm Draw (active: lightning iai across the screen) |
| **Kashira** (pommel) | Crit chance, knockback | **Stonebreaker** (active ground-pound: smashes boulders), Earthsplitter shockwave |
| **Charm** (sageo cord/menuki) | Luck (drop rate), gold find, pickup magnet | **Spirit Charm** (passive: reveals spirit bridges, resists blight), Blossom Storm (active vortex) |

- **Content target:** about 115 parts (roughly 19 per slot) and about 24 abilities.
- **The katana you hold** is composited from the parts you equip, so blade colour and length, guard shape, wrap pattern and sheath on the hip all change visibly.

### 3.6 Samurai armour and clothing (new)
Each of the four slots has two families: **light clothing**, which favours speed and utility, and **heavy armour**, which favours protection.

| Slot | Light clothing (examples) | Heavy armour (examples) | Main stats |
|---|---|---|---|
| **Head** | Hats: straw kasa, hachimaki headband, tengu kasa, wide-brim travel hat | **Helmets:** jingasa iron hat, kabuto (with crests), menpo face-mask kabuto | Light: luck, special cooldown. Heavy: armour, stun resistance, protection from spikes falling from above. |
| **Body** | Shirts: cotton kimono, haori jacket, monk's robe, festival happi | **Chestplates:** padded dō, lamellar dō, lacquered plate dō | Light: move speed, special cooldown. Heavy: high armour, knockback resistance. |
| **Legs** | Pants: hakama, travel trousers, ninja wraps | **Leg armour:** haidate thigh plates, armoured leggings | Light: dash distance, slide. Heavy: armour, reduced contact damage from spiky fruit. |
| **Feet** | Shoes: waraji sandals, tabi, geta | **Boots:** suneate greaves with kōgake armoured boots, iron-shod boots | Light: run speed, slightly higher jump. Heavy: armour, no slipping on ice, spiked-floor resistance. |

- **Resistances:** every piece can carry fire, frost, shock, blight or **pierce** (spike) resistance. Act-themed gear rewards adapting your build, e.g. heat-resistant gear near the lava and cold gear in the Frost Peaks.
- **Weight class:** each piece weighs 1 (light), 2 (medium) or 3 (heavy). The total sets your class:

  | Class | Total weight | Effect |
  |---|---|---|
  | Light | ≤6 | +5% run speed |
  | Medium | 7–9 | No modifier |
  | Heavy | ≥10 | −12% run speed, −8% jump height, +50% knockback resistance, no flinch from small hits |

  All required jumps and chasms are designed to be crossable in Heavy.
- **Legendary and mythical abilities** (examples; about 12 in total):
  - Oni Menpo Kabuto (helmet, active): *Demon Roar* stuns nearby fruit, 18 s cooldown.
  - Tengu Kasa (hat, passive): spikes from above are deflected.
  - Ironbark Dō (chestplate, passive): blocks the first hit every 10 s.
  - Wind Haori (shirt, passive): −20% special cooldowns while moving.
  - Thornward Haidate (leg armour, passive): reflects contact damage.
  - Shadowstep Hakama (pants, active): an afterimage dodge with brief invulnerability, 8 s cooldown. It works on the ground only.
  - Ember Geta (shoes, passive): leaves a burning trail.
  - Kabuto of a Thousand Suns (mythical helmet): auto-parries once every 20 s, plus the *Solar Flare* active.
- **Mythical armour** is secret and endgame only: hidden revisit secrets (P5), secret spirit chests on the world map, 3-starring an act (P8), Dojo Trials milestones (P12) and New Game+ (P14).
- **Armour never grants gate abilities:**
  - None of these: lava immunity, chasm crossing, double jump, boulder smashing or spirit sight.
  - So the katana-part gates from the prompt stay meaningful.
  - Armour *can* open optional secrets, e.g. a lantern kabuto lights dark side-caves and iron-shod boots allow icy secret climbs.
- **Visuals:**
  - Armour is drawn on the samurai as paper-doll layers, in the order legs → feet → body → head.
  - Pieces come from **procedural templates** (shape mask, trim pattern and palette), so there's a lot of variety without hand-drawing every frame.
  - Anchor points on each animation frame keep the layers attached while running, slashing and parrying.
  - The name above your head moves up for tall helmet crests.
  - A **"Hide headgear"** visual toggle is in Settings.
- **Content target:** about 56 pieces (roughly 14 per slot across all rarities, split between the two families).
- **No durability.** Gear never breaks, which avoids tedium.

### 3.7 Forge, loadout, fusion and salvage
- **New game:**
  1. Type your name.
  2. **Forge:** pick one of three common starter parts per katana slot, with trade-offs, while watching a live katana preview and stat card.
  3. **Starter outfit:** pick one of three, shown on a live paper-doll preview:

     | Outfit | Weight | Pieces |
     |---|---|---|
     | Wanderer | light | straw kasa, kimono, hakama, waraji |
     | Ashigaru | heavier | jingasa, padded dō, haidate, tabi |
     | Ronin | mixed | hachimaki, haori, hakama, suneate boots |

- **Quick loadout (E) in levels:** Katana and Armour tabs, a comparison against what's equipped, set-bonus progress and the weight class. The game is paused while it's open.
- **Village forge:**
  - The full gear screen.
  - **Fusion (P6):** 3 duplicates of the same rarity make 1 of the next rarity, capped at Epic.
  - **Salvage (P6):** turns unwanted gear into gold.
  - Applying dyes.
  - A hammer-and-assemble animation whenever gear changes.

### 3.8 Fruit roster (about 30 types over 6 acts, introduced gradually)
- **Act 1:**
  - Apple Grunt (walker)
  - Cherry Twins (fast pair)
  - Grape Swarm (a cluster that splits into small grapes)
  - Banana Boomeranger (thrown peels)
  - Coconut Knight (front **shield**)
  - Watermelon Brute (**high HP**, charges)
- **Act 2:**
  - Kiwi Roller
  - Blueberry Bats (flying)
  - Pineapple Porcupine (**aimed spike volleys**)
  - Lemon Spitter (acid arcs)
  - Durian Mine (radial spike burst)
- **Act 3:**
  - Chili Ninja (fire dash)
  - Dragonfruit Drake (flying, fire breath)
  - Pomegranate Bomber (seed shrapnel)
- **Act 4:**
  - Frozen Plum (ice armour)
  - Starfruit Shuriken-thrower
  - Snow Pear Yeti
- **Act 5:**
  - Thunder Mango (lightning)
  - Jackfruit Juggernaut
  - Passionfruit Mage (shields its allies)
- **Act 6:** Blighted variants of earlier fruits that combine defences, plus the Rotten Fig (spreads blight).
- Every fruit has elemental weaknesses and resistances (P4), which the Fruitpedia records (P15).
- **Glowing fruits** drop **temporary power-up orbs** lasting 10–20 s:
  - Haste
  - Fury (+50% damage)
  - Iron Skin
  - Twin Edge (slashes fire waves)
  - Magnet
  - Spirit (5 s invulnerable)

### 3.9 Bosses
- **Level bosses (54 "Captains"):** oversized fruits built from a **pattern library** of 2–3 attack patterns, a phase change at 50% HP and a modifier. Each gets an intro title card.
- **Act bosses (6, handcrafted, multi-phase, with cutscenes):**
  1. Suika Shogun (armoured watermelon)
  2. Durian Daimyo (spike storms)
  3. Dragonfruit Wyrm (lava arena)
  4. Frost Melon Matriarch
  5. Thunder Jackfruit Oni
  6. **The Rotten Heart** (final)
- **Rival duels (P11):** in Acts 2, 4 and 6 the rival ronin fights you as an extra mid-act boss. These are human-sized sword duels built around parrying.
- **Boss kill:** slow-motion final slice, then a freeze-frame, a fruit-split shower and a loot fountain.

### 3.10 World map, acts, levels and parkour

#### 3.10.1 Acts and gates

| Act | Region | Mythical reward | Gate needed to enter (from the previous act's boss) |
|---|---|---|---|
| 1 | Orchard Road (bamboo and orchards) | **Mythical Blade** | — |
| 2 | Echo Caverns | Mythical Tsuka | Dash-Slice Handle: cross the caverns |
| 3 | Molten Lake | Mythical Tsuba | Flame Guard: walk through the lava lake |
| 4 | Frost Peaks | Mythical Saya | Gale Sheath: updrafts up the cliffs |
| 5 | Storm Coast | Mythical Kashira | Stonebreaker Pommel: smash rockfalls |
| 6 | Rotten Grove | Mythical Charm, then **full-set awakening** | Spirit Charm: spirit bridges and blight fog |

- **Six slots, six acts:** 60 levels in total, with +1 health bar per act.
- **The gates are physical on the world map too.** The regions are separated by the gate terrain itself: a chasm, a lava lake, cliffs, a rockfall, a blighted fog bank. You walk up to it and cross with the right part equipped.

#### 3.10.2 Walkable world map (level selection)
- **What it is:** a top-down (¾-view) pixel overworld. You **walk your samurai around it freely** with the same movement keys, rather than picking levels from a menu.
  - Each act is a region with its own biome tiles, joined into one continuous map that the camera follows.
  - The map character is a smaller chibi version of your samurai. It wears simplified versions of your equipped armour and dyes, carries the katana on its back, and shows your name above its head.
- **Level icons** sit along winding paths. Each one shows a **label** like `1-3 Bamboo Bridge`. On narrow screens the label shortens to `1-3` and expands when you walk close.

  | Level state | How it looks | Can you enter? |
  |---|---|---|
  | **Completed** | Full colour, with **stars above the icon**: at least 1 for clearing it, up to 3 with the P8 star goals. Shows the **best completion time** under the label, e.g. `⏱ 02:31`. | Yes, to replay for stars, secrets or a faster time |
  | **Next available** | Full colour with a pulsing outline and a bobbing marker | Yes |
  | **Not yet reached** | **Greyed out** with a small padlock. Walking onto it shows "Clear 1-2 first". | **No** |
  | **Behind a gate** | Greyed out, with the icon of the part needed (e.g. a flame guard for the lava lake) | No, until you have the part |

  Completion times are recorded for every clear, whether or not the on-screen speedrun timer (P19) is turned on.
- **Entering a level:** stand on an icon and press interact. A **level card** opens with the name, best time, stars, secrets found (e.g. 2/3), the fruits you'll meet and their elemental weaknesses (from the Fruitpedia), and an Enter button.
- **Map chests:** scattered around the map, some in plain sight off the paths and some hidden. Walk up and press interact to open one, with a chest-opening animation and a rarity-coloured light beam.

  | Chest | Where | Contents |
  |---|---|---|
  | Wooden | Near paths, behind trees and rocks | Gold, sushi, smoke bombs, common–rare gear |
  | Iron | Off the beaten track, dead ends | Rare–epic gear, ramen, dyes |
  | Gold | Behind gate terrain, so you need a key part (come back later) | Epic–legendary gear |
  | Spirit (secret) | One per region, very well hidden, some need late key parts | Legendary gear or a secret mythical armour piece |
  | Food basket | A few per region | Sushi and food. **Refills after every 3 levels cleared**, so wandering stays worthwhile. |

  - "Gear" here means katana parts and armour.
  - Each chest except the food baskets opens once, and the save remembers it.
  - Loot tables scale with the region.
  - The pause menu shows chests found per region (e.g. 7/12), and finding them all earns an achievement.
- **The village hub** is a walkable place on the map. You enter buildings for the forge, the shop (once found) and the NPCs.
- **No fighting on the map.** It's a calm space for exploring, managing gear and choosing what to play next.
- **Unlock moments:** after you clear a level and return to the map, the path to the next icon draws itself in, the icon fills with colour, and the new stars drop onto the cleared icon.

#### 3.10.3 Levels and parkour
- **Levels:** each takes about 2–4 minutes. A seeded generator assembles **handcrafted chunks** per biome (about 25–30 per act) along a difficulty curve. It adds handcrafted story and gate set pieces, secrets (breakable walls, hidden chests) and one mid-level shrine checkpoint. A boss arena follows.
- **Easy parkour throughout**, so a level is never just walking forward in a straight line. About a third of each level's chunks are parkour-focused. The rest mix platforming into the combat, e.g. fruit on platforms or bats over gaps.
- **Movement set for parkour:**
  - Run and variable-height jump.
  - Automatic mantle onto ledges you just miss.
  - Climbing vines and ropes.
  - Sliding under low gaps.
  - Wall jumps, only on clearly marked surfaces (rough bark or bamboo walls).
- **Forgiving by design:**
  - Coyote time, jump buffering and corner correction (the player is nudged past ledge corners they clip by a few pixels).
  - **Falling into a pit isn't death.** It costs 10% HP and puts you back on the last safe ground.
  - The main path has no pixel-precise jumps. Harder optional parkour leads to secrets and chests.
  - All required jumps work in heavy armour (3.6).
- **New parkour elements by act:**

  | Act | Elements introduced |
  |---|---|
  | 1 | Gaps, platform staircases, bamboo springboards, vines, low gaps to slide under, crumbling bridges |
  | 2 | Moving platforms, wall jumps, collapsing cave floors, dash-slice gaps (with the gate part) |
  | 3 | Sinking platforms on the lava, timed heat geysers, conveyor-like magma flows |
  | 4 | Slippery ice (iron-shod boots help), wind gusts, updraft climbs (with the Gale Sheath) |
  | 5 | Swinging ropes, timed lightning platforms, breakable rock walls (with Stonebreaker) |
  | 6 | Spirit bridges that phase in and out (with the Spirit Charm), drifting blight platforms |

- **Elements help with parkour too (P4):** frost turns water into platforms, and fire burns away bamboo barriers.

#### 3.10.4 Revisits and stars
- **Revisits (P5):** earlier levels hide side paths behind lava, chasms, rockfalls and spirit bridges. These hold gear chests, dyes and some secret mythical armour, so going back with new key parts pays off. On the world map, levels with unfound secrets you can now reach get a small sparkle, and so do gold chests you can now get to.
- **Stars (P8):** up to 3 per level: clear it, beat the boss without damage, and find every secret. Star totals unlock bonus gear, dyes and cosmetics. 3-starring a whole act unlocks a mythical armour piece.

### 3.11 Economy, items and failure
- **Gold** comes from fruit coin-bursts, combo multipliers (P2), chests in levels and on the world map, level-clear bonuses and salvage (P6).
- **Drop rates** are scaled by act, luck and difficulty.
- **Food:** stored in quick slots with carry limits.

  | Item | Effect | Carry limit |
  |---|---|---|
  | Salmon nigiri | +25% HP, damage buff | 5 |
  | Tuna nigiri | +25% HP, defence buff | 5 |
  | Tamago | +20% HP, speed buff | 5 |
  | Unagi | Regenerate 40% HP over 20 s | 5 |
  | Cucumber maki | +15% HP, faster special cooldowns | 5 |
  | Dragon roll (rare) | +50% HP, all buffs | 5 |
  | **Ramen** | **Full heal** | 2 |
  | **Smoke bomb** | **Bail out of the level and keep all loot found** | 2 |

- **Shop:** **must be found first**. In Act 1 Level 4 you rescue the travelling merchant's stall (a story cutscene that can't be skipped). After that the shop lives in the village, and stalls occasionally appear inside levels.
  - Stock rotates after each cleared level.
  - It sells katana parts and armour up to Legendary, plus food, ramen, smoke bombs and dyes.
  - It never sells Mythicals or key items, which keeps "most things" true.
- **Death:** each level gives **3 spirit lanterns** (retries from the last checkpoint at full HP, keeping this run's loot). When the lanterns run out, or you quit, you **lose the level's loot** unless you use a smoke bomb. That's what makes the smoke bomb matter.

### 3.12 Story, village and cutscenes
- **Premise:** the village swordsmith tells of the Mythical Blade sealed past Orchard Road. A blight has turned the fruit aggressive, and a horde blocks the path. You forge a starter katana and set out.
- **Act 1 ending:** you claim the blade, but it "sleeps". Its true power awakens only alongside a mythical of every part, which drives Acts 2–6.
- **Finale:** the source of the blight, the Rotten Heart.
- **Rival ronin (P11):**
  - A proud swordsman who is also hunting the mythicals.
  - Taunting cutscenes in most acts and duels in Acts 2, 4 and 6.
  - Before the finale he becomes an ally, appearing in the last boss fight's cutscenes.
- **Village hub NPCs (P10).** Each reacts to your progress, with new lines every act, and offers short side quests (e.g. "slice 30 Coconut Knights with a frost blade"):

  | NPC | Role |
  |---|---|
  | Swordsmith | Forge, fusion, salvage |
  | Sushi chef | Food tips, a food side quest |
  | Merchant | Shop, once found |
  | Dojo master | Tutorials, Dojo Trials |
  | Tailor-armourer | Dyes, armour tips |

- **Cutscene engine:** a timeline DSL (`move`, `say` with a typewriter dialogue box and portrait, `camera`, `shake`, `flash`, `wait`, `spawn`, `anim`, `music`).
  - **Skippable by default** by holding Esc, holding a tap or holding Start. Scripts flagged `important` can't be skipped (first shop discovery, key-part tutorials, act climaxes).
  - "Skip all seen cutscenes" setting.
- **Planned cutscenes:** intro, each act start and end, shop discovery, each key-part acquisition and its tutorial, every act-boss intro, rival encounters, first mythical, health-bar gain, and the ending.

### 3.13 Modes and meta
- **Difficulty (P14):** chosen per save slot and changeable in the village, except in NG+.

  | Mode | Damage taken | Fruit HP | Lanterns |
  |---|---|---|---|
  | Easy | −40% | −20% | 5 |
  | Normal | baseline | baseline | 3 |
  | Hard | +30% | +20% | 2, with smarter fruit |

- **New Game+ (P14):** unlocked by finishing the game. You keep your gear, fruit gain new elite modifiers, and there's an extra rarity drop roll, unique cosmetics and NG+-only mythical armour.
- **Dojo Trials (P12):** unlocked after Act 1.
  - Endless seeded waves with a **daily seed** and local best scores.
  - Milestone rewards include gear and dyes, and a mythical armour piece at wave 50.
- **Fruitpedia (P15):** each fruit's entry unlocks when you first slice it. It shows lore, weaknesses and resistances, and the number sliced.
- **Achievements (P15):** about 40, each with a small reward (gold, a dye, a title shown under your name).
- **Speedrun timer (P19):** an optional on-screen timer. The results screen shows the level time and personal best, and the save slot tracks total game time.

### 3.14 Settings and accessibility (P16)
- **Graphics:** tier and toggles (2.3).
- **Audio:** master, music and SFX volumes.
- **Controls:**
  - Remap keyboard and gamepad.
  - Hold or toggle options.
  - Touch control size, opacity and handedness (left/right swap).
  - Aim assist (on by default on touch).
- **Accessibility:**
  - Reduced flashing and screen-shake toggles.
  - Rarity icons always shown.
  - Colourblind-safe palettes for the enemy bars and damage pops.
  - Assist mode (75% game speed).
  - Hold-to-skip timing.
- **Display:** hide headgear, speedrun timer, show FPS.

### 3.15 HUD layout
```
v.abcd                    ACT 1-3 · Orchard Road     ⏱ 02:31   ◉ 1,234   ⏸
                          [==== SUIKA SHOGUN ==========]   (boss only)

                    ▂▂▂                KENJI      <- name above head (above helmet crest)
                   [▓▓▓] <- enemy bar  (armoured samurai + custom katana)

 [1 🍣×2][2 🍜×1][3 💨×1]         KENJI              ×12 COMBO   ⚡Haste 8s
                    [██████████████████░░░░░░] (stacked bars)
                    [Flame Arc ▓▓▓░ 3.2s] [Dash ▓▓▓▓ READY] [Roar ▓░░░ 14s]
```
- The version sits in the **top-left corner**, which is otherwise unused.
- Your name appears **above your head** and **above the health bar**. Special cooldowns go **under** the health bar.
- **On the world map** the HUD shrinks to gold, the region name with its chest count, and pause. The version stays in the top-left corner.

### 3.16 Special animations
- Level-start banner and level-clear stamp with the star award.
- **World map:**
  - The path to the next level draws itself in, the icon fills with colour, and stars drop onto the cleared icon.
  - Chest openings with a lid pop, a rarity-coloured light beam and the item flying up.
  - Footstep dust as you walk.
- **Parkour:** landing dust, wall-kick puffs, vine rustle, the slide spark trail, crumbling-bridge debris and the springboard bounce.
- Combo counter pops, multi-slice slow-motion, Perfect Cut sparkle and Perfect Parry freeze-frame.
- **Rarity-specific loot reveals:** Legendary gets a gold shine. Mythical gets a rainbow burst plus a short cutscene.
- Forge hammer-and-assemble sequence when gear changes, and a paper-doll "suit-up" when armour changes.
- Health-bar-gain ceremony.
- Iai draw and sheathe flourish on level clear.
- Elemental reactions: burning grass, freezing water, chain lightning.
- Shield-break and spike-reflect effects.
- Smoke-bomb escape.
- Death "fallen petals" animation.
- Boss and rival intros, and final-slice slow-motion.
- Gate traversal moments (stepping into lava with the Flame Guard glow, the first dash across a chasm).
- Achievement toasts.

---

## 4. General requirements from the prompt

- **Loading page and pause screen** are DOM overlays, so the links are real and accessible. They contain:
  - A "Fork me on GitHub" corner ribbon linking to **`https://github.com/hundredno/fruit-slicer`** (confirmed).
  - "More games on [Maize.Live](https://maize.live)".
  - "⬇ Download offline version" linking to `/fruit-slicer.html` with the `download` attribute. It's hidden when the game is already running from `file:`.
- **Version** shows as `v.<first 4 chars of the deployed commit>`. It's injected at build time through Vite `define`, taken from `WORKERS_CI_COMMIT_SHA` / `CF_PAGES_COMMIT_SHA`, falling back to `git rev-parse HEAD`.
- **Static site and Cloudflare:** `wrangler.jsonc` looks like this:
  ```jsonc
  {
    "name": "fruit-slicer",
    "compatibility_date": "<build date>",
    "assets": { "directory": "./dist" },
    "preview_urls": false
  }
  ```
  `npm run deploy` runs `vite build && vite build --mode single && wrangler deploy`. Wrangler is a dev dependency, and I'll check the `preview_urls` key against the installed wrangler schema in M0.
- **PWA (P18):**
  - Manifest with icons generated from the pixel art at build time.
  - The service worker precaches the hashed build, keyed by commit. It's **network-first for `index.html`**, so a new deploy is picked up on the next visit, and an "Update available, reload" toast appears when a new version is waiting.
  - The service worker is left out of the single-file build and doesn't run in dev.
- **Save export/import (P13):** a copyable save code plus a `.json` file download and upload. This is how progress moves between the website, the installed PWA and the offline HTML file, which each have their own storage.
- **Responsive, full screen, mobile rotation and zoom prevention:** see section 2.2.
- **Human-player bot scripts:** see section 6. Recordings go to `recordings/`, which is git-ignored.

---

## 5. Architecture and file layout

The simulation is separate from rendering: `src/game/sim/**` has no DOM access, so the identical game logic runs headless in Node for balance sims. The sim uses fixed 60 Hz steps and seeded RNG, so every run is deterministic and reproducible.

```
index.html                 inline critical CSS + loading overlay + links + version slot
vite.config.js             version define, single-file mode, PWA manifest/SW generation
wrangler.jsonc  public/_headers
src/
  main.js                  boot: probe → settings → scenes → loop → (deferred) SW register
  core/                    loop.js (fixed step + interpolation), display.js (integer scale,
                           orientation, safe areas), quality.js (probe/tiers/governor),
                           input.js (kbd/mouse/touch/gamepad → ActionFrame, remapping),
                           audio.js (synth SFX + chiptune sequencer), rng.js,
                           save.js (slots, versioned migrations, export/import), pool.js
  gfx/                     palette.js, sprites/*.js (palette strings), atlas.js (bake/recolor/
                           rotate), paperdoll.js (armour layers + anchors + dye → cached
                           character atlas), font.js (bitmap), particles.js, slice.js
  game/
    sim/                   world.js, player.js, fruit.js, ai/*.js, combat.js (damage, armour,
                           elements, parry), projectiles.js, pickups.js, equipment.js (katana +
                           armour stat aggregation, weight class, sets), abilities/*.js,
                           bosses/*.js, rival.js, levelgen.js, combo.js, stars.js,
                           platforms.js (moving/crumbling/sinking platforms, springs, vines,
                           ropes, wall-jump surfaces, geysers, wind), overworld.js (top-down
                           walking, map collision, level-node states, chests, auto-walk paths)
    render/                world.js, overworld.js, hud.js, effects.js
    scenes/                title, slots, name, forge, outfit, map, village, level, shop,
                           results, cutscene, pause, settings, dojo, fruitpedia, achievements
    ui/                    menus.js, touch.js (joystick/buttons), loadout.js (katana/armour
                           tabs), selector.js, toasts.js
    cutscenes/engine.js + scripts/act*.js   (lazy per act)
  data/                    parts.js (katana), armour.js, sets.js, dyes.js, fruits.js, items.js,
                           powerups.js, achievements.js, npcs.js, acts/act1..6.js (chunks incl.
                           parkour chunks, level defs, drop tables, secrets), maps/act1..6.js
                           (overworld tiles, paths, level icons, chests, gate terrain), story.js
scripts/
  bot/policy.js            human-like decision making (shared), incl. gear choices
  bot/play.mjs             Playwright: real input events, desktop + mobile + gamepad-less, recording
  sim/balance.mjs          headless N-run sims → balance report
  perf.mjs                 throttled load-time check
tests/                     vitest: equipment stats/weight/sets, damage + armour + elements,
                           drops, fusion, save migration + export/import, slice geometry,
                           layout math, stars, level unlock rules, chest persistence/refills,
                           platform/jump reachability (every required jump works in Heavy)
```

Additions to `.gitignore`: `recordings/`, `reports/`, `test-results/`, `playwright-report/`, `.wrangler/`.

**npm scripts:** `dev`, `build`, `build:single`, `preview`, `test`, `sim`, `bot`, `perf`, `deploy`.

---

## 6. Bot playtesting and balance

There are two layers, and both share one **human-like policy**:
- **Perception limits:** it only reacts to what's on screen, with a reaction delay of 180–300 ms.
- **Input limits:** aim error of about ±8°, a cap on actions per minute, occasional mistakes (mistimed parries, missed jumps), and a "skill" parameter that models novice, average and skilled players.
- **Gear policy:** the bot equips gear using simple scoring, the way a casual player would, and also plays fixed builds for comparison.

1. **Headless sim** (`npm run sim`): runs the real sim in Node at more than 50× speed over hundreds of seeded runs per level, difficulty and build. It outputs `reports/balance-*.md` with these metrics:
   - Clear rate, time to clear, damage taken, deaths per level and per boss
   - Lantern and food usage, gold and loot cadence
   - Action density (slices/min), idle time, "near-death" moments
   - Build comparisons
   - Parkour: pit falls per level, and the failure rate on each jump section
2. **Playwright bot** (`npm run bot`): drives the **real built game in Chrome** using only genuine keyboard, mouse and touch events.
   - **Scenarios:** desktop 1080p; mobile portrait and landscape emulation, with **rotation flipped mid-level**; and a low-end profile (4× CPU throttle).
   - **World map:** the bot walks the map with real input to reach the next level icon and to open chests, and it checks that greyed-out levels can't be entered. On touch it also uses tap-to-walk.
   - **Recordings** go to `recordings/` as webm, which is not committed. I extract frames with ffmpeg to review visuals, scaling, HUD overlap, paper-doll layering and animation bugs.
   - **Logged:** console errors, FPS and quality-tier changes.

**Balance targets for the "average human" bot on Normal (tuned each milestone):**

| Metric | Target |
|---|---|
| Act 1 L1–3 clear rate | ≥95% (tutorial-gentle) |
| Captain first-try clear | 60–80% |
| Act boss first-try clear | 35–55%, with ≥90% cleared within 3 attempts |
| Easy / Hard | Act boss first-try roughly 75% on Easy and 20% on Hard (for the "skilled" bot) |
| Level length | 2–4 min |
| Boss fight length | 60–120 s |
| New gear | about every 1–2 levels (katana or armour); a visible stat upgrade at least every 3 levels |
| **Light, medium and heavy builds** | Clear rates within 10 points of each other, so no single armour style dominates |
| Gold | a Legendary shop item costs roughly one act's earnings |
| Difficulty curve | no level more than 1.5× the deaths of its neighbours (to smooth spikes) |
| **Parkour stays easy** | Average bot: ≤2 pit falls per level. No main-path jump section failed on more than 30% of first attempts. |
| **Map chests** | Wandering gives a useful find (food, an item or a gear upgrade) roughly every 3 levels |

---

## 7. Milestones

Each milestone is done only when all of these pass: unit tests, headless sims, Playwright bot runs with recordings reviewed, the perf check, and `next_N.md` written.

| # | Milestone | Contents |
|---|---|---|
| **M0** | Foundation | Vite scaffold, display/integer scaling with live rotation, device probe and quality tiers with the Settings screen, input layer (keyboard/mouse/touch/**gamepad P17**, built for remapping), loading overlay with the links, version stamp, single-file build and download link, wrangler config and deploy script, perf script. |
| **M1** | Core combat slice | Player movement, jump and the **parkour movement set** (mantle, vines, slide, wall jump, forgiving pit falls), basic platforms (crumbling, springboards), slash combo, parry plus **Perfect Parry/Cut (P3)**; slice-in-half visuals; **combo and multi-slice (P2)**; Apple, Coconut (shield), Pineapple (spikes) and Watermelon (HP); enemy bars; HUD with name, health and cooldowns; pause screen; basic touch controls; **basic SFX (P1)**; one test level mixing combat and parkour, and one Captain; first version of the bot harness. |
| **M2** | Equipment: katana **and armour** | All 10 slots; rarities; **paper-doll armour rendering with the cached character atlas**; weight classes; armour and elemental damage maths (**P4** elements on blades and fruit); the Forge at game start with name entry, starter katana and **starter outfit**; the E loadout with Katana/Armour tabs; drops with reveal animations; the first 8 abilities (katana and armour) with custom animations; right-click fire and hold+scroll selector; **fusion and salvage (P6)**; **sets (P7)**; **dyes (P9)**. |
| **M3** | **Act 1 complete** | The **walkable world map** for the Act 1 region: level icons with labels, completed/next/greyed/gated states, best times and stars above icons, the level card, map chests and food baskets, tap-to-walk, unlock animations, and the chasm gate at the region's edge. 10 levels with Act 1 parkour chunks; 9 Captains plus Suika Shogun; **3 save slots with export/import (P13)**; gold; sushi, ramen and smoke bomb; power-ups; lanterns; **difficulty modes (P14)**; shop discovery and the shop; the **village hub with NPCs (P10)**; **stars (P8)**; the health-bar gain; the cutscene engine with all Act 1 cutscenes and the **rival's introduction (P11)**; the Mythical Blade; the Dash-Slice gate reward; **music (P1)**. **First full balance pass. A good point to deploy and play it yourself.** |
| **M4** | Polish, meta and modes | The **accessibility pack (P16)** and remapping UI; the **PWA (P18)**; **Dojo Trials (P12)**; **Fruitpedia and achievements (P15)**; the **speedrun timer (P19)**; touch-control refinement and the portrait HUD layout; a low-tier performance pass on throttled and mobile profiles. |
| **M5** | Acts 2–3 | Caverns and lava: their fruits, chunk sets, **new parkour elements**, **map regions with chests**, gates, bosses and cutscenes; **environmental elemental reactions (P4)**; **revisit secrets in Act 1 (P5)**; the first **rival duel (P11)**; act-themed armour; about 10 more abilities. |
| **M6** | Acts 4–6 and the ending | The remaining fruits, bosses, abilities and armour; their parkour elements and map regions with chests (including the spirit chests); rival duels in Acts 4 and 6; full-set awakening; the Rotten Heart and the ending; secret mythical armour; **New Game+ (P14)**. |
| **M7** | Final balance and bug sweep | Whole-game sims across difficulties and builds, full bot campaign runs, final perf audit. |

I'd stop after M3 so you can play Act 1 and give feedback before we scale the content to all six acts.

---

## 8. Risks and mitigations
- **Content volume** (60 levels, 60 bosses plus rival duels, about 115 katana parts, about 56 armour pieces, about 36 animated abilities, the modes and the meta). Mitigations:
  - Everything is data-driven: chunk-based levels, a Captain pattern library, gear and ability registries, procedural armour templates.
  - Act 1 ships complete before the rest is scaled up.
- **Paper-doll layering across every animation frame:**
  - Pieces are generated from shape templates and per-frame anchors rather than drawn frame by frame.
  - Layered frames are baked into a cached atlas when gear changes, so runtime cost stays flat.
  - The bot recordings are reviewed specifically for clipping.
- **The world map is a second movement mode with its own sprites** (top-down walking, map tiles, a chibi character). Mitigations:
  - It reuses the same input layer, tile collision and procedural sprite pipeline.
  - The chibi samurai uses simplified recolours of your gear rather than full paper-doll layers.
  - Map tiles for each region are baked lazily, like the act sprites.
- **Parkour could frustrate players** who came for slicing. Mitigations: the forgiving rules in 3.10.3 (pits aren't death, generous timing windows, no precision jumps on the main path), the bot's parkour targets, and Easy mode.
- **Armour could trivialise combat or make one style dominant.** Mitigations: the 60% damage-reduction cap, weight trade-offs, no extra health bars from armour, and the build-parity balance target.
- **Mouse aim, WASD and platforming at once can overload new players.** Mitigations: generous slash arcs, aim assist toward the nearest fruit within ±20° (on touch by default, optional on desktop), Easy mode and a gentle Act 1 ramp.
- **Mobile Safari quirks** (audio unlock on first gesture, no iPhone Fullscreen API, gesture zoom). These are handled explicitly and tested in WebKit through Playwright.
- **Stale service-worker cache (P18).** Mitigations: network-first `index.html`, caches keyed by commit, the update toast, and a "Reset cache" button in Settings.
- **Separate storage** for the site, the PWA and the offline file. Save export/import (P13) bridges them.
- **Originality:** all names, art, story and UI are original. Fruit slicing is a generic mechanic. Nothing is borrowed from existing fruit-slicing games, and the genre here (a katana-crafting action platformer) is different anyway.

---

## 9. Confirmed decisions
1. **6 katana part slots → 6 acts × 10 levels = 60 levels**, with **+1 health bar per act**, starting from 1 bar.
2. Level bosses are Captain variants, and the 6 act bosses are the big handcrafted ones.
3. **Death costs the level's loot** unless you smoke-bomb out. There are 3 checkpoint retries (lanterns) per level on Normal.
4. Item keys **1–4** and **W = interact** are added to the specified controls.
5. Mythicals can't be bought or randomly dropped. They come only from story and secret sources (this applies to armour too).
6. The fork link is `https://github.com/hundredno/fruit-slicer`.
7. **Armour** has 4 slots: head (hats/helmets), body (shirts/chestplates), legs (pants/leg armour) and feet (shoes/boots). It uses the same rarities and ability rules as katana parts, and it never grants gate abilities.
8. **Levels include easy parkour** alongside the combat. Pits cost HP rather than a life, and harder parkour is optional.
9. **You choose levels by walking around a top-down world map.**
   - Every level icon has a label.
   - Completed levels show a star above the icon and their best completion time. Levels you haven't reached yet are greyed out and can't be entered.
   - Chests around the map give katana parts, armour, food and items.

---

## 10. Approved additions (all approved 2026-12-24)

| # | Addition | Specified in | Milestone |
|---|---|---|---|
| P1 | Chiptune audio (SFX, act music, boss themes) | 1, 3.14 | M1 (SFX), M3 (music) |
| P2 | Combo and multi-slice bonuses | 3.3, 3.11 | M1 |
| P3 | Perfect Cut and Perfect Parry | 3.3 | M1 |
| P4 | Elemental interplay | 3.3, 3.8 | M2 (combat), M5 (environment) |
| P5 | Revisit earlier levels with new key parts | 3.10.4 | M5 onwards |
| P6 | Forge fusion and salvage | 3.7 | M2 |
| P7 | Part sets (spanning katana and armour) | 3.4 | M2 |
| P8 | Level star ratings | 3.10.4 | M3 |
| P9 | Cosmetic dyes (katana and armour) | 3.4 | M2 |
| P10 | Village hub NPCs and side quests | 3.12 | M3 |
| P11 | Rival ronin | 3.9, 3.12 | M3 (intro), M5–M6 (duels) |
| P12 | Dojo Trials endless mode | 3.13 | M4 |
| P13 | Save slots and export/import | 1, 4 | M3 |
| P14 | Difficulty modes and New Game+ | 3.13 | M3 (modes), M6 (NG+) |
| P15 | Fruitpedia and achievements | 3.13 | M4 |
| P16 | Accessibility pack | 3.2, 3.14 | M0 (input design), M4 (UI) |
| P17 | Gamepad support | 3.2 | M0 |
| P18 | Installable PWA | 1, 4 | M4 |
| P19 | Speedrun timer | 3.13 | M4 |
| **New** | **Samurai armour: hats/helmets, shirts/chestplates, pants/leg armour, shoes/boots** | **3.6** | **M2** (system and starter gear), M3–M6 (content per act) |
| **New** | **Easy parkour in levels** | **3.10.3** | **M1** (movement and basic platforms), M3 (Act 1 chunks), M5–M6 (new elements per act) |
| **New** | **Walkable world map: labelled level icons, stars and best times on completed levels, greyed-out locked levels, map chests** | **3.10.2** | **M3** (Act 1 region), M5–M6 (other regions) |
