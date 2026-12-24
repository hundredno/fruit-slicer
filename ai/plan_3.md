# plan_3: finisher cinematics, new player animations, cutting combos

This answers prompt_3. Nothing is committed.

## What exists today
- **Perfect Cut:** a tip-of-the-blade hit (`combat.js`). It shows "PERFECT" and a short slow-mo.
- **Triple Slice:** one slash that kills 3 or more fruit (`world.multiCut`). It shows "TRIPLE CUT!".
- **Slash string:** already 3 steps (`comboStep` 0/1/2, damage ×1 / 1.1 / 1.5). All three are the same arc, alternating direction.
- **Quick draw:** "IAI" is the first slash after 1.5 s without slashing. It adds the katana's `draw` stat, but has no animation.
- **Combo counter:** small, at the bottom right of the HUD.
- **Map character:** a separate 14×18 chibi (`gfx/chibi.js`). The levels use the 28×32 paper-doll samurai (`gfx/samurai.js`).

## 1. Finisher cinematics (Perfect Cut and Triple Slice)
- **When:**
  - A Perfect Cut that kills a fruit.
  - A Triple Slice (3+ kills in one slash).
  - The final blow on a captain or boss counts too.
- **How often:** Perfect Cuts are frequent, so:
  - at most one finisher per 8 s of play;
  - boss and captain finishers always play.
- **Sequence**, about 1.2 s, with the game frozen while it plays and particles drifting in slow motion:
  1. **Close-up** (0.45 s):
     - the camera zooms into the samurai, who faces away from the enemy;
     - letterbox bars;
     - a cut-in band slides across with a pixel close-up of the face (eyes narrowing, a glint, the equipped helmet or hat).
  2. **Turn** (0.25 s): the camera pulls back and the samurai turns around to face the enemy.
  3. **Slash mark** (0.5 s):
     - a big angled slash mark rips across the enemy (one per victim for a Triple Slice), with a flash and a shake;
     - the fruit then splits along that same angle.
- **Skipping:** any action button skips ahead to the split.
- **Setting:** "Finisher cinematics: On / Off", under Gameplay.
- **Code:** presentation only (`render/finisher.js` plus hooks in `scenes/level.js`). The sim and the headless balance runs are unaffected.

## 2. Player animations
- **Running:** a forward lean with the katana held out to the side, trailing behind, and small dust kicks at full speed.
- **Idle:**
  - after about 0.75 s standing still, the samurai flicks the blade (chiburi) and slides it into the saya, with a "click";
  - then idles with the sword sheathed, hand on the hilt.
  - Moving, jumping, parrying or being hit draws the sword again.
- **Quick draw:**
  - a slash while sheathed draws and cuts in one motion, with a bright horizontal draw flash and "IAI!";
  - it gets the `draw` stat plus ×1.3 damage and slightly faster frames.
  - This lives in the sim (`p.sheath`), because it changes damage.

## 3. Combo counter across the screen
- Each hit in a combo stamps a big number across the upper part of the screen, left to right: 2, 3, 4, 5, then "COMBO!!!" with a shake. The next row is 6 7 8 9 10 COMBO!!!.
- Numbers pop in and fade.
- The scale fits portrait (2×) and landscape (3×).
- The small HUD meter, with the gold multiplier, stays.

## 4. Cutting combos (button sequences)
Harder combos hit harder. Each has an effect.

| Combo | Input | Move | Damage | Effect |
|---|---|---|---|---|
| Low Sweep | S (down) → slash; also slide → slash | crouching sweep at ankle height | ×1.2 | knocks fruit over and leaves them dizzy (2 s; captains and bosses 0.6 s) |
| Back-flip Slam | jump → slash within 0.3 s, not aimed upward | back flip (dodges hits), then plunge and slam the sword into the ground | ×1.6 to every fruit in the shockwave | shockwave knocks fruit up and stuns them; cracks the ground |
| Three-Cut | slash → slash → slash in rhythm | vertical cut, horizontal cut, then a stab | ×1, ×1.15, stab ×1.7 | the stab reaches further and pierces; ×2.2 if both earlier cuts hit ("THREE-CUT!") |

- **Upward aim:** air slashes aimed upward stay normal air slashes, so flying fruit can still be hit.
- **Inputs:** combos are read from input edges inside the sim, so they work the same on keyboard, touch and gamepad. On touch:
  - Jump → Slash button;
  - stick down → Slash;
  - three Slash taps.
- **Help:** a "Combos" list in the pause menu shows the inputs for the current device, plus a first-time name pop-up for each combo.

## 5. More enemy health
- Regular fruit get +25% HP.
- Captains and bosses get +15% (they were raised a lot in M7 already).
- Then re-check with the sims:
  - Act 1 levels 1–3 clear ≥95%;
  - campaign boss fights 60–120 s;
  - no deaths spike.

## 6. Same character on the map
- The world map draws the paper-doll samurai from the levels, with your armour, dyes and katana:
  - run frames with left/right facing (it keeps the last facing when walking up or down);
  - idle with the sword sheathed;
  - the name label above.
- `gfx/chibi.js` is then unused and removed.

## 7. Checks
- **Unit tests:** each combo triggers from its input sequence and not otherwise; sweep knockdown and dizzy; slam shockwave; stab reach; sheath and quick-draw timing and damage; HP bonus.
- **Sims:** `balance.mjs` (starter and `--geared`) and `campaign.mjs`. The bot must not spoil runs with accidental slams over pits.
- **Browser:**
  - screenshots or frames of every animation, a finisher, the combo counter and the map character;
  - bot runs on desktop and mobile;
  - FPS at 4× CPU, and the finisher on the Low tier;
  - `npm run perf` and `npm run build`.
- Then write `ai/next_3.md`.
