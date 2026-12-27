# Next 4: M8 to M12 are built

M8 (dojo, sets, combos, smoke travel) comes first; M9 to M12 are further down; what is left to decide is at the very end.

Answers `prompt_4.md`, milestone M8 of `plan_4.md`.

## What is in

**Sets (8.2)**
- Every part now belongs to a set: 27 sets, 193 items (30 new). A test fails if a part has no set.
- Each set has its own right-click power, there only while the full set is worn. 26 are new; the Mythical set keeps Thousand Cuts. Gold frame in the HUD.
- Loadout has a **Sets** tab: parts owned and missing, where they drop, the power playing on a loop, and "Wear what you have".
- The first time a set is completed, a short scene shows the power and the button for your device.

**Special powers (8.3)**
- Slash marks in the power's colour on every fruit hit.
- Close-ups by cooldown: none under 8 s, a short strip with your katana from 8 s, the full one (hand, blade, name) from 15 s and for all set powers. Skippable. Setting: Full / Short / Off. Devices that ask for reduced motion start with Off.

**Combos (8.4)**
- Eight new ones, 12 in total, each with its own animation, trail, sound and first-time pop-up.

**Dojo (8.1)**
- Combo School (12 lessons with a ghost samurai, then an exam), Endless Field, Parry Hall, Fruit Toss, and the old Dojo Trials. Medals and milestones pay once.
- Parry Hall, Fruit Toss and Combo School give everyone the same plain sword, so scores depend on skill. Endless Field and Trials use your own gear.
- Code: `src/game/scenes/dojo/` (one shared scene, one small file per game).

**Smoke travel (8.5)**
- Village / Next level buttons on the map, also Q / R and LB / RB. Free, never touches the bag. Lands in front of a gate you can't cross yet.

**Multiplayer (8.6)**
- "Coming soon" button on the title and a boarded-up Travellers' Gate in the village. No network code.

## Bugs found and fixed on the way
- Dojo Trials froze the player about 5 s after beating the first Captain (wave 5). Old bug.
- On a phone held upright, the dojo camera showed only sky. Old bug.
- A button pressed during the short freeze after a hit or parry was lost. Now it counts when the freeze ends. This affects the whole game and makes it feel more responsive.
- Rising Dragon missed fruit right in front of you unless the slash came almost at once.
- Wall Cut flew back into the wall if you still held toward it.

## Behaviour changes to know about
- Touch: holding SLASH no longer repeats slashes. It charges the Moon Cut.
- Gear no longer drops in the dojo (it was never kept). Milestones and medals pay instead.
- Picking a matching outfit and katana at New Game can complete a starter set (8 parts) right away. Kept: it teaches the right click early.

## Checks

| Check | Result |
|---|---|
| Unit tests | 188 pass (109 before M8) |
| Load, Fast 4G / Slow 4G, slowed processor | 0.7 s / 1.9 s |
| Frame rate, PC and phone with processor slowed 4x | 60 fps, with set powers firing into a crowd |
| Campaign sim, average player | all 60 levels cleared |
| Browser bot, level 1-1 | cleared on desktop and mobile, no errors |
| Combo School, real key presses and touches | all 12 lessons and a 10/10 exam on both |
| Parry Hall, Fruit Toss | played to the end or past gold on both |
| Endless Field | played to wave 3-4 on both, then stopped from the menu; later waves only in a unit test |
| Set powers | Dragon fired by right click, pad and touch; all 26 drawn and looked at; the rest use the same button code |

Not checked: a real phone or a real gamepad (both were emulated), and how the sounds actually sound.

## Worth your eye
- **Medal goals are guesses** from bot scores: Parry Hall 15/30/50, Fruit Toss 30/70/120, Endless Field 5/10/20 waves. Tell me if gold is too easy or too hard.
- **The game is easier now.** Act 1 bosses fall about a third faster in the sims, and the bot hardly uses the new combos, so real players gain more. M9 raises fruit health; I'd set those numbers after you have played a bit.

---

# M9: eighty different levels

Milestone M9 of `plan_4.md`. Not committed.

## What is in

**Twenty new levels (9.1).** Acts 1-4 now have 15 levels each, with the boss at the end. 80 levels in all, 20 new Captains, two secrets in every level.

**Every level is its own place (9.2).**
- Each has an identity card in `src/data/levelCards.js`: road shape, one signature piece, its own kit of 8-10 building blocks, time of day, weather, tint and a landmark on the skyline.
- 80 signature pieces, each used by one level only: a cart ride, a boulder chase, an avalanche, rising lava, echo bells, windmill sails, a sled run, doors that shut until the room is clear, swinging scythes, blizzards you can barely see through, and so on.
- 80 landmarks and 26 kinds of weather. Dark levels are lit around you, the fruit, shots and lanterns.
- All new props, rides and set pieces are inked in the same style as the older sprites (`src/gfx/ink.js`): one dark pixel around the shape, lit top left, shaded bottom right. Landmarks get a softer line in their own colour so they stay in the background.
- Two levels in an act share at most 38% of their blocks (up to 90% before).

**Stronger and longer (9.3).**
- Fruit health climbs through each act. Levels grow from about 240 tiles wide to about 660; the last ones take 3-6 minutes.
- The ground is drawn in pieces as you reach it, so a long level opens as fast as a short one.

**Old saves (9.4).** Save version 4. The old file is backed up first, and nothing you had opened is locked again.

## Bugs found and fixed on the way
- A boss stunned in the middle of a leap froze in place for good. Old bug.
- Captain Mahou healed faster than a weaker build could hurt it.

## Checks

| Check | Result |
|---|---|
| Unit tests | 214 pass |
| Load, Fast 4G / Slow 4G, slowed processor | 0.78 s / 2.10 s (0.74 / 1.90 before M9) |
| Frame rate, PC and phone with processor slowed 4x | 60 fps on the 8 levels measured |
| Entering a level, same slowed phone | under 0.2 s |
| Campaign sim, average player, 3 builds | 80 of 80 levels, no retries |
| Campaign sim, novice player | heavy and balanced finish; light stops at 6-9 after 4 tries |
| New Game+ Act 1 | 15 of 15 |
| Screenshots | all 80 levels compared side by side |
| Browser bot, 4-12 (avalanche) | cleared on desktop and mobile, no errors, 60 fps |
| Browser bot, 1-13 (cart ride) | in the gear a player has by then: mobile 3 of 3, no deaths. In bare starter gear: desktop cleared with 1 death, mobile failed 3 of 3 |

Not checked: a real phone, and how the new sounds actually sound.

## Worth your eye
- **Difficulty.** The average bot never had to retry a level, so Normal may still be gentle for a good player. The bot also hardly uses the combos. The knobs are `HP_START` and `ACT_GROWTH` in `src/data/campaign.js`.
- **1-13 is hard in starter gear.** Someone who never changes equipment may get stuck near the end of Act 1.
- **6-9 is a wall** for a novice in light armour. I left it, being the next-to-last level.

---

# M10: second sword, choice of weapon, Path of the Edge, admin mode

Milestone M10 of `plan_4.md`, plus the admin panel. Not committed.

## Admin mode
- New Game, name **AdminFS123**, the **Ronin** outfit, any katana parts. A red ADMIN tab appears on the right edge; click it or press F2.
- Levels: clear next, clear next 5, win this level, finish the story, play or clear up to any level, choose a weapon, New Game+, reset.
- Fight: one-tap kills, god mode, no cooldowns, endless food, freeze fruit, fly, kill boss, go to boss, kill all in view, next shrine, refill, spawn any fruit.
- Gear: any set (give or wear, also on the second sword), any item, every item, key parts, gold, food, dyes.
- Only that character sees it. The code is a separate file, downloaded only then.
- It is a convenience, not a lock: anyone who knows the name can use it.

## What is in

**Second sword (10.1-10.3).** Drops with the Flame Guard at 2-15. Own Loadout tab. Five combos, each with a dojo lesson: Flying X-Slash, Scissor Lift, Twin Meteor, Crossing Step, Twin Counter.

**Choosing a weapon (10.4).** After the ending the swordsmith offers katana, mace or spear. Try it first, asked twice, locked until New Game+. Mace and spear show "still in the forge". Choosing katana now gives one free change each time a new weapon arrives.

**Path of the Edge (10.5).** 20 levels, K-1 to K-20, each with its own signature piece and landmark.
- The road moves by itself. Caught by the edge: lose 12% health and return to safe ground in front.
- It waits for bosses, closed rooms, rides and close-ups. Slower on Easy, on narrow screens, and with Settings > Accessibility > Moving road.
- Bosses: The Twin Shoguns (K-10, one shared health bar) and The Mirror Ronin (K-20, uses your own combos). K-20 gives a health bar.
- Two new sets: Zanshin (Afterimage) and Twin Moon (Eclipse). Now 207 parts and 28 set powers.

**Balance (10.2).** Acts 3-6 fruit and bosses are a little tougher, to make up for the second sword.

## Checks

| Check | Result |
|---|---|
| Unit tests | 266 pass |
| Load, Fast 4G / Slow 4G, slowed processor | 0.80 s / 2.18 s (0.78 / 2.10 in M9), 260 KB |
| Frame rate, PC and phone with processor slowed 4x | 60 fps on the 7 road levels measured |
| Story without a second sword, average player, 3 builds | 80 of 80, no retries |
| Story and road with it, novice player, 3 builds | 100 of 100, no retries |
| Road only, in the gear from the start of Act 6, narrow phone view, average player | 60 of 60 runs |
| Same gear, novice | Easy 60 of 60; Normal 57 of 60 (light armour stops at K-11, K-15, K-17) |
| Browser bot | K-2 desktop and K-1 mobile cleared, no deaths, no errors, 60 fps typical (lowest second 52 and 41) |
| Two-sword combos, emulated touch | all five |
| Offline file | opens with no network and includes the road |

Not checked: a real phone, a real gamepad, how sounds actually sound. Browser bots played only two of the 20 road levels; the rest were played in the simulator and looked at in screenshots.

## Worth your eye
- **The road is hard with one sword.** Before the last balance change, the average bot without a second sword got stuck at bosses K-9, K-13 or K-15, depending on the build. I left it, since this path is "keep both swords". Not re-run since.
- **Late road bosses take 60-115 s** in the sims. If that drags, lower `bossHp` in `pathTuning`, `src/data/campaign.js`.
- **X-Slash needs a quick double tap** (0.2 s). Slower stays a Three-Cut. The window is `X_WINDOW` in `src/game/sim/combat.js`.

---

# M11: the mace, Path of the Falling Mountain

Milestone M11 of `plan_4.md`. Not committed.

## What is in

**The mace.** Choose it at the fork (or in the admin panel: "Finish the story", then "Choose Mace").
- Swings take nearly twice as long. Damage grows with the height you fall: x0.7 standing, x2 from 5 blocks, x3.5 from 10.
- A mark on the ground shows where you will land; its colour and 0 to 3 pips show how hard. The camera looks down when you are high up.
- A good hit bounces you back up. Hold jump for a higher bounce.
- Three combos, each with a dojo lesson: Meteor Drop (S + slash in the air), Ground Ring (land, then slash), Rising Swing (S, jump, slash).
- Every katana part becomes a mace part with the same rarity, set, powers and dye. The save keeps the original part, so nothing is lost if you change weapon in New Game+.
- Five kinds of mace head (morning star, studded ball, ridged, maul, fanged), redrawn bigger and rounder after the first version looked like blades. The swing is a heavy blur and hits burst; no sword slash. Fruit killed with it breaks into chunks, and the close-up shows cracks instead of a slash.
- The second sword stays on your back: it counts for stats and sets, but there are no two-sword combos.

**Cloudbreaker Boots.** Picked up in M-1. Hold jump to leap about three times as high. No feet slot needed.

**20 levels, M-1 to M-20,** 36 to 69 blocks tall, each with its own signature piece and landmark, in a new region of the map south of the fork.
- Bosses: The Iron Durian (M-10; its plate shrugs off normal blows, a hard drop dents it) and The Mountain King (M-20, an arena on three floors; gives a health bar).
- 14 new parts and two sets: Titan (Falling Mountain) and Thunderhead (Skyquake). Now 221 parts and 30 set powers.

## Bugs found and fixed on the way
- The production build failed on a doubled import that the dev server did not report.
- The Mountain King's boulders fell through the floor. They break on it now.
- The M-14 eagle took longer to beat than the final boss (up to 7 minutes in one run). Its health is cut from 4300 to 3400.
- After drops were made stronger, the Mountain King died in about a minute. His health went from 12500 to 18000.

## Checks

| Check | Result |
|---|---|
| Unit tests | 298 pass |
| Load, Fast 4G / Slow 4G, slowed processor | 0.81 s / 2.25 s (0.80 / 2.18 in M10), 272 KB |
| The road's own download | 12 KB, only for those who choose the mace |
| Frame rate, PC and phone with processor slowed 4x | 60 fps on the 6 mountain levels measured |
| Mountain road, 3 builds | average 60 of 60, novice 60 of 60, no deaths |
| Damage per second on a dummy | drops with the boots 347, mace from the ground 185, katana from the ground 411 |
| Mace in story levels (as in New Game+), 8 levels, 3 builds | 24 of 24 |
| Katana road and full story again | 60 of 60, and every story level |
| Browser bot | M-1 desktop and M-2 mobile cleared, no deaths, no errors, median 60 fps (lowest second 38 and 57) |
| Offline file | opens with no network and includes both roads |

Not checked: a real phone, a real gamepad, how sounds actually sound. Browser bots played two of the 20 levels; the rest were played in the simulator and looked at in screenshots. Skipping gates with the boots is covered by a unit test over the story levels, not by playing them.

## Worth your eye
- **The road may be easy.** Even the novice bot cleared everything. The knob is `pathTuning` in `src/data/campaign.js`, or the fruit health in `src/data/fruits.js`.
- **The mace does less damage per second than the katana** on a still target, even with drops. It makes up for it with big single hits, wide smashes and staying out of reach. If it feels weak, raise `HEAD_DMG` in `src/data/mace.js`.
- **The Mountain King takes 1.5 to 3 minutes,** sometimes longer when he is on another floor.
- **M-14 is the hardest to finish** because its captain flies.

---

# M12: the spear, Path of Lightning, and the finish

Milestone M12 of `plan_4.md`, the last one. Not committed.

## What is in

**The spear.** Choose it at the fork (or in the admin panel: "Finish the story", then "Choose Spear").
- Reach is about 60% longer. Damage grows with your speed: x0.6 standing, x1 running, x1.4 in the boots, x1.9 at lightning speed.
- Click: a thrust. Hold left click (or SLASH on touch, or the pad's slash): the spear levels and charges, and goes through every fruit you run into. Let go for one long thrust. Moving the mouse while holding aims.
- A full charge at a run breaks shields. A slow one is turned aside.
- Four combos, each with a dojo lesson: Lance Charge, Whirl (two quick taps), Lance Rush (forward twice, then hold), Vault (jump with the spear levelled).
- As with the mace, every katana part becomes a spear part and the save keeps the original.

**Speed.** Boots of Swiftness (picked up in S-1, no feet slot needed, work with any weapon), boosters on the ground, and one Lightning Lychee per level: catch it for 8 seconds of lightning speed.

**20 levels, S-1 to S-20,** about 780 to 1020 blocks long, each with its own signature piece, captain and landmark, in a new region of the map.
- Bosses: The Pineapple Cavalry (S-10) and The Raiju (S-20, which runs and has to be chased; gives a health bar).
- 14 new parts and two sets: Windrider (Spear Rain) and Raiju (Bolt Rider).

**The finish.** An ending, credits and a music track for each road; ten new achievements; the new fruit are in the Fruitpedia. What a road earned is kept through New Game+.

## Bugs found and fixed on the way
- **Food and powers that promise speed gave none** (Tamago, Haste orb, Second Breath, Fire Dance). Old bug, all weapons. They work now, so the whole game is a little faster and easier with them.
- With the spear, thrusting at a fruit over the ledge while climbing threw you back off the wall. It is a plain thrust now.
- On a phone held upright, the camera looked so far ahead at lightning speed that the player was at the very edge of the screen. The look-ahead now depends on the width of the view.
- The three roads were 15 points apart on hard (katana 83%, spear 88%, mace 98%). Katana and spear bosses have less health now; the mace road hits harder and its bosses have more.

## Checks

| Check | Result |
|---|---|
| Unit tests | 333 pass (26 new for M12) |
| Load, Fast 4G / Slow 4G, slowed processor | 0.82 s / 2.34 s (0.81 / 2.25 in M11), 287 KB |
| The road's own download | 13 KB, only for those who choose the spear |
| Frame rate, PC and phone with processor slowed 4x | 60 fps on the 6 levels measured, longest one included |
| Fresh save to the end of a road, normal | all three weapons, 2 builds each: 100 of 100 levels, no retries (before the last tuning) |
| Each road, normal, average bot, 3 builds | katana 60, mace 60, spear 59 of 60; S-20 eased after that, then 9 of 9 |
| Each road, hard, weakest bot, 3 builds | katana 57, mace 59, spear 57 of 60 |
| New Game+ from 1-1 with each weapon, one try per level | normal 100 of 100 each; hard 99 of 100 each; easy 100 of 100 each (easy before the last tuning) |
| Offline file | opens with no network and includes the roads |
| The spear's ending | watched to the end in a browser |
| Browser bot, phone | S-1 and S-2 cleared, no deaths, no errors, median 60 fps (lowest second 56) |
| Browser bot, desktop | S-1 cleared with 1 death, S-2 cleared twice with none, no errors, median 60 fps (lowest second 57); all in weak gear from level 1-13 |
| Browser bot, phone, in that weak gear | failed S-1 and S-2 every time: it loses to the captains or runs out of time |

In the New Game+ check each level is played on its own, with the health and boots a player would have by then.

Not checked: a real phone, a real gamepad, how sounds actually sound. The katana and mace endings use the same code as the spear's but were not watched.

## Worth your eye
- **Phone play with the spear** is the thing to try by hand: holding SLASH, steering and jumping at once takes three fingers' worth of attention.
- **Falls in S-10.** Its small platforms are easy to overshoot in the boots; the bot falls 4 to 8 times. I widened them once.
- **Hardest on their roads:** K-15, K-17, M-14, S-10, S-20. The knobs are `ROAD` in `src/data/campaign.js` (boss health and damage per road) and each boss's `hp` in `src/data/fruits.js`.

## Next
All five milestones of `plan_4.md` are built. I would play each road by hand before adding more, then decide on the multiplayer that M8 left as "Coming soon".

---

# After M12: phone controls and keys

Asked for after M12. Not committed.

**Phone, held sideways**
- Left stick: move. Push it up to jump and to climb; hold it up to jump higher. There is no jump button. Held down while standing, it drops through a thin platform.
- Right stick (marked SLASH): tap to slash, flick to slash that way, hold to charge (Moon Cut, spear) and push to aim it.
- Special button beside the right stick: shows the power, and its cooldown as a shade and a number. Tap to use. Hold, and arrows come out on either side: tap left or right to change power, with a second finger or after letting go. The game slows down meanwhile.
- PARRY and FOOD are smaller buttons above the right stick. "Left-handed" in Settings swaps the sides.
- Held upright, the game waits and asks to turn the phone. "Turn the screen" does it where the browser can (not on iPhones); "Play upright" keeps the old way of holding it, with the same controls in a panel below. Setting: Play upright.
- The installed app opens sideways.

**Keyboard**
- W and Space both jump and climb. On a vine the key climbs; press it with A or D to jump off.
- A held jump key no longer counts as aiming up. The up arrow still aims up.
- Next to a chest, Space opens it and does not hop.
- Keyboard bindings that players changed are reset once, or the new keys would not reach them (`BINDINGS_VERSION` in `src/core/settings.js`).

Code: `src/game/ui/touch.js`, `src/core/input.js`, `src/game/sim/player.js`. Tests: `tests/controls.test.js`.
