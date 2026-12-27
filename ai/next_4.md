# Next 4: M8 is built (dojo, sets, combos, smoke travel)

Answers `prompt_4.md`, milestone M8 of `plan_4.md`. Nothing is committed.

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

## Next: M9 (longer, stronger, different levels)
1. Raise fruit health and damage first, measured against M8 gear and combos.
2. Then the 20 new early and middle levels.
3. Then rework the 60 old ones act by act so they look and play differently.
