# next_3: finishers, new animations, cutting combos

This answers prompt_3 and follows plan_3.md. Nothing has been committed.

## Done

### Finisher close-ups (`render/finisher.js`, hooks in `scenes/level.js`)
- **Triggers:**
  - a Perfect Cut kill;
  - a triple (or bigger) cut in one slash;
  - the last blow on a captain or boss.
- **Cooldown:** 8 s between close-ups. Captain and boss kills ignore it.
- **The world is frozen:** the level scene stops stepping the sim. That frame's events are held back and handed over when the cut lands, so the split, juice, loot text and the scene's own handlers all happen then, in their usual order.
- **Sequence** (about 1.6 s, in slow motion):
  1. Letterbox bars come in and the camera pushes in 2× on the samurai.
  2. A face cut-in band shows a procedural profile portrait with your equipped helmet or hat (`facePortrait` in `gfx/samurai.js`). The samurai has their back to the enemy.
  3. The head turns to face the enemy, with a glint in the eye.
  4. A big slash mark opens across the enemy on a clear diagonal (25–50° off level).
  5. The enemy falls apart along that same line, with a "PERFECT CUT" / "TRIPLE CUT" / "FINISHED" title.
- **Skipping:** slash or jump skips it. The hint shows "SLASH TO SKIP" or, on touch, "TAP SLASH TO SKIP".
- **Settings:** Display → "Finisher close-ups" turns it on or off. It defaults to off when the OS asks for reduced motion. The white flash respects "Reduce flashing".

### Player animations (`gfx/samurai.js`, `render/worldRenderer.js`)
- **Run:** a forward lean with the sword held out to the side, trailing behind. Dust kicks up behind the feet.
- **Idle and sheathing** (sim: `p.sheath` is `out` → `sheathing` → `in`):
  - After 0.75 s standing still: chiburi (a flick of the blade).
  - The blade turns to the saya and slides home ('full' → 'half' → 'hilt' katana variants), then a click.
  - Sheathed idle: hand on the hilt.
  - Moving, jumping, parrying or being hit draws the sword again.
- **Quick draw:** a slash while sheathed draws and cuts in one motion. It is faster, does ×1.3 plus the draw bonus, and shows "IAI!", a bright line and a quick-draw sound.
- **Move frames:**
  - Three-Cut: `cutHi` (vertical wind-up), a flat horizontal cut, and `stab`.
  - Low Sweep: `sweep`.
  - Back-flip Slam: `tuck` (rotated in pixel-exact quarter turns), `dive`, `slamLand` with the sword in the ground.
  - `zanshin` after a finisher.
- **Trails:**
  - vertical arc;
  - flat ellipse for the horizontal cut;
  - thrust line with a tip star for the stab;
  - ground-hugging arc for the sweep;
  - speed lines for the dive;
  - a slam shockwave with dust and a crack decal.
- **Fruit:** a knocked-over fruit lies on its side and rocks. Dizzy stars circle it.

### Combo counter (`render/hud.js`)
- Big numbers stamp across the upper screen, `2 3 4 5 COMBO!!!`, then the next row is `6 7 8 9 10 COMBO!!!`, and so on.
- Scale is 3× in landscape and 2× in portrait.
- The newest number pops in white. The row fades when the combo drops.
- It is drawn over the title cards and hidden while the level is clearing.
- The small "xN COMBO" meter stays.

### Cutting combos (sim: `sim/combat.js`, `sim/world.js` `comboMove`, `sim/player.js` flip state)

| Combo | Input | Damage | Effect |
|---|---|---|---|
| Three-Cut | slash → slash → slash | ×1 / ×1.15 / ×1.7; the stab does ×2.2 if both earlier cuts landed ("THREE-CUT!") | Vertical cut, horizontal cut, then a stab. The stab reaches ×1.35 further in a narrow line and knocks back hard |
| Low Sweep | S held (or tapped within 12 frames) + slash, or slide + slash | ×1.2 | Hits fruit at ankle height. Knocks it over (contact can't hurt you while it's down) and leaves it dizzy for 2 s. Captains and bosses only reel (0.6 s) |
| Back-flip Slam | jump, then slash within 14 frames (0.23 s), not aimed upward | ×1.6 shockwave, radius 46 px | Untouchable during the flip, then a dive and an AoE on landing (stun and knock-up). Only triggers if there is ground to land on, so it never dives into a pit; over a pit it's a normal air slash |
| Quick Draw | stand still, then slash | ×1.3 + draw bonus | See above |

- **No stun-lock:** a fruit can't be knocked down again until 1 s after its dizzy ends (4 s for captains and bosses).
- **Help:**
  - The pause menu has a new "Combos" page listing each combo with the inputs for the current device (keys, pad or touch) and its damage.
  - The first time you do each combo, a "NEW COMBO: … – input" banner appears. Seen combos are saved in settings `combosSeen`.
  - The move name pops above you each time.
- **Data:** `src/data/combos.js`.

### Enemy health (`data/fruits.js` `ENEMY_HP_BONUS`)
- Regular fruit: +25%.
- Captains and bosses in Acts 2–6: +15%.
- Act 1's captains and boss keep their old HP. This is a judgement call: with +15%, the starter-gear bot cleared the Act 1 boss in 16/27 runs, against 21/27 without.

### Map character (`scenes/map.js`)
- The map now uses the same paper-doll samurai and katana as the levels, at the same pixel size:
  - running frames with the sword trailing;
  - left/right facing;
  - sheathed idle;
  - name label.
- `gfx/chibi.js` is deleted (it was only used by the map).

### Bug fixed: kill events never reached the renderer (present since the first commit)
- The kill event's data carried `type: <fruit type>`, which overwrote the event's own `type`. So the renderer's `case 'kill'` never ran: no split-in-half sprites, no juice burst, no cut flash, no kill sound and no boss-kill shake.
- **Fix:**
  - The kill event now carries `fruit`.
  - `emit()` puts the event type last, so data can't overwrite it.
  - The `pop` event's projectile type is now `kind`.
- Kills now split the fruit along the cut, as designed.

### Performance
- The half-sheathed and hilt-only katana variants rotate each angle lazily on first use. The full blade is still baked up front.
- Katana bake at 4× CPU throttle is 40–75 ms, compared with about 300 ms if all three variants were baked eagerly.

## Checks
- **Unit tests:** `npx vitest run` passes 109/109 in 8 files. The new `tests/combos.test.js` has 17 tests covering:
  - the Three-Cut kinds, damage and clean-string bonus, the stab's reach, and the string resetting;
  - the sweep: holding down, a recent down tap, the slide-sweep, missing airborne fruit, knockdown and dizzy, and no stun-lock;
  - the slam: flip i-frames, moving backwards, landing damage, the up-aim and late-slash exclusions, and the pit guard;
  - sheathing, the quick draw and drawing the sword again;
  - the HP bonus;
  - the kill-event shape;
  - the finisher trigger, cooldown and diagonal.
- **Balance sims (normal):**
  - Starter-gear Act 1: 98% (1-1 to 1-3 at 27/27; 1-10 at 21/27).
  - Geared: Act 1 99%, Acts 2–6 100%.
  - Hard, geared Act 1: 89% (88% before), 1-10 at 2/9 (0/9 before).
- **Campaign sims:**
  - Normal, average bot: 3/3 campaigns clear 60/60, awakened at 6-10.
  - Hard, skilled bot: heavy and balanced clear 60/60. The light build got stuck at 1-10 after 4 tries (before this change, all three cleared). Hard 1-10 was already the hardest early wall.
- **Bot:** `scripts/bot/policy.js` gets `slamRisk()`: like a player who knows the combo, it doesn't slash in the slam window right after a jump.
  - Before that fix, accidental slams cost about 6/27 clears on 1-10. With combos patched out, the results are now identical to with them, so the bot doesn't trigger them by accident.
- **Browser checks** (desktop 1280×720 and mobile 390×844):
  - Screenshots of: sheathing, sheathed, quick draw, run, the three cuts, sweep, knocked-over fruit with stars, the flip, dive and slam, the combo row, both finishers (triple and Perfect Cut), the combos page, the map samurai (idle, running both ways) and the dojo. 0 page errors.
  - Portraits were checked with every headgear shape (none, kasa, band, jingasa, kabuto, crest, menpo, tengu).
- **Browser bot:**

  | Run | Result | Before this change |
  |---|---|---|
  | Desktop 5-8 | cleared, 118 s, 0 deaths | 107 s |
  | Mobile 4-2 | cleared, 170 s, 1 death | 142 s, 0 deaths |
  | Desktop 1-10 | died (4 deaths) | not run before |
  | Mobile 2-4 | died to Captain Painappuru (4 deaths) | not run before |

  The real-time browser bot is weaker than the sim bot at captains and bosses.
- **FPS** (production build):
  - During finishers: 57–60 fps on desktop at 1× and 6× CPU throttle (auto and Low) and on a phone at 4× (auto and Low). The worst single frame is 50 ms, on the frame where the cut lands.
  - Boss arenas 1-10 and 6-10, and level 4-7: 57–60 median on desktop at 6× throttle and phone at 4×.
- **Load:** `npm run perf`: Fast 4G 693 ms, Slow 4G 1772 ms, Cable 142 ms.
- **Build:** JS 531 KB raw / 179 KB gzip. Single file 184 KB gzip.
- The preview server I started on 4173 is stopped. The dev server on 5173 was untouched.

## What to work on next
1. **Hard 1-10 and early captains for the real-time bot.** Look at the Act 1 boss on hard (the light build) and the 2-4 captain in the browser.
   - Options: a gentler Act 1 boss phase 2 on hard, or a healing drop mid-fight.
   - Or give the browser bot faster telegraph reads before judging.
2. **Teach the combos in the dojo.** Add a combo-trial wave, e.g. "Sweep 3 fruit", "Slam 2 at once", "Clean Three-Cut", using the existing first-time banners.
3. **Finisher variety.**
   - A different portrait expression or background colour per act.
   - A two-stroke X mark for a quad cut or bigger.
   - The boss's own name on the "FINISHED" card.
   - A victim's dying pose for bosses with custom art.
4. **Pad and keyboard rebinding of combo inputs.** They follow the current bindings; check that the Settings rebinding screen mentions them.
5. **Sweep and slam for touch swipes.** Swipes are not combo inputs yet (a downward swipe after a jump could be the slam).
6. **Bot campaign with deliberate combos.** Teach the sim bot to use the sweep on grounded crowds and the slam on clusters, to measure how much the combos speed up a skilled human's clears.
