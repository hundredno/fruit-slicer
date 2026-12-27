# plan_4: dojo games, set powers, more combos, 80 new levels, second sword, weapon paths

This answers prompt_4, updated with your answers to my questions. It is a plan only: no game code has changed. The milestones continue from M0–M7.

| # | Milestone | You get |
|---|---|---|
| **M8** | Dojo, sets, combos and smoke travel | 4 dojo games, every part in a set, right-click set powers, power close-ups, 8 new one-sword combos, smoke travel, multiplayer "coming soon" |
| **M9** | Longer, stronger, different levels | 20 new levels (10 early, 10 middle), all 60 old ones reworked to look and play differently, a rising difficulty curve |
| **M10** | Second sword, the choice, katana path | Second sword slot with 5 two-sword combos, the choice of katana, mace or spear, 20 auto-scrolling katana levels |
| **M11** | Mace path | 20 tall levels, damage from height, high-jump boots |
| **M12** | Spear path and final balance | 20 fast levels, damage from speed, swiftness boots, lightning fruit, final balance |

The game goes from 60 levels to 140. One playthrough has 100 of them, because you take one path; New Game+ lets you take another.

**Early / middle / late:** early is Acts 1–2, middle is Acts 3–4, late is Acts 5–6, and very late is the new Act 7 after the Rotten Heart.

---

## What the code looks like today
- **Levels really are too similar.** I measured the building blocks ("chunks") of all 60 levels:
  - Most levels share 50–75% of their block types with another level in the same act. The worst pair, 6-2 and 6-5, shares 90%.
  - Only 9 of the 60 have a block that no other level in their act has.
- **Levels restart small every act.** They go from 12–13 blocks up to 17, then drop back at the next act. Boss levels are the shortest (11–12).
- **Fruit don't get stronger within an act.** Later levels have more fruit and more elites, but the same health and damage.
- **96 of the 163 parts belong to no set**, and most finished sets only give stats.
- **There are 4 one-sword combos:** Three-Cut, Low Sweep, Back-flip Slam and Quick Draw.
- **Right click** already fires special powers, and hold + scroll picks one. Set powers will use exactly that.

---

## M8: Dojo, sets, combos and smoke travel

### 8.1 Dojo games
The dojo opens a menu with the current Dojo Trials plus four new games:

| Game | What you do | Reward |
|---|---|---|
| **Endless Field** | Waves of fruit from both sides on a long, completely flat map. No platforms. A big wave every 5th. | Gold and gear at wave milestones |
| **Combo School** | One lesson per combo, for all 12 one-sword combos. A ghost samurai shows it, the buttons are drawn for your device, then you land it 3 times. Finishes with a mixed exam. | Gold per lesson, a dye for the exam |
| **Parry Hall** | Spikes and seeds fly at you, faster and faster. Only parries count. | Medals |
| **Fruit Toss** | Fruit is thrown in the air. Slice it before it lands; multi-cuts score extra. 60 seconds. | Medals |

- Each game has bronze, silver and gold medals and a saved best score. Medals pay out once.
- Combo School gains lessons in M10 (two swords), M11 (mace) and M12 (spear).
- **Code:** split `scenes/dojo.js` into a shared arena scene plus one small file per game in `scenes/dojo/`.

### 8.2 Every part belongs to a set
**Starter and utility sets** (old parts, no new items needed):

| Set | Made from | Completed-set power |
|---|---|---|
| Wanderer | 10 light commons | **Second Breath**: short speed burst and a small heal |
| Ashigaru | 10 heavy commons | **Spear Wall**: bamboo spears rise in front of you |
| Ronin | 10 mixed commons | **Lone Cut**: one long dash cut |
| Iron Guard | 7 heavy uncommons and steel parts | **Iron Bell**: a ringing shockwave that stuns |
| Festival | 8 light uncommons | **Fireworks**: rockets burst over the fruit |
| Pathfinder | the 5 key parts | **Trailblaze**: dash, flame, gust and quake in one move |
| Celestial | the 4 secret mythical armour pieces | **Heaven's Gate**: a pillar of light over the whole screen |

**Rare to legendary sets** (old parts plus 6 new ones to fill the gaps):

| Set | Old parts | New parts | Completed-set power |
|---|---|---|---|
| Shadow | Obsidian Edge, Kagemusha Guard, Vampiric Wrap, Echo Saya, Kunai Bandolier, Shadowstep Hakama | – | **Night of Knives**: shadow clones cut every fruit nearby |
| Dragon | Dragonfang, Ember Steel, Dragon Kabuto, Ember Geta, Phoenix Feather | guard, legs | **Dragon's Descent**: a fire dragon flies across the screen |
| Tengu | Tengu Kasa, Wind Haori, Cloud-step Tabi, Cyclone Wrap, Blossom Charm | legs | **Tengu Gale**: a tornado lifts fruit and drops them |
| Avalanche | Glacier Edge, Tidebreaker, Yeti Hood, Avalanche Dō, Shoal Boots | guard, legs | **Avalanche**: a wall of snow rolls forward |
| Jade Tiger | Jade Blade, Lotus Guard, Tiger Wrap, Tigereye Cap, Fortune Knot | sheath | **Tiger Pounce**: a spirit tiger leaps between fruit |

- **Other loose legendaries and epics** join the set that fits them: Mirror Guard and Geode Dō → Crystal; Magma Edge → Magma; Moonfrost and Frostbloom → Frost Lotus; Stormglass, Thunderclap, Thunderhead and Drum Wrap → Storm; Rotbane, Sheath of Spirits and Grove Wraps → Spirit; Earthsplitter, Ironbark, Iron-shod and Thornward → Ironwood.

**The 10 older sets without a power each get one** (Mythical already has Thousand Cuts):

| Set | Power | Set | Power |
|---|---|---|---|
| Oni | Oni Rampage | Kitsune | Nine Tails |
| Crane | Thousand Cranes | Frost Lotus | Frozen Garden |
| Crystal | Prism Prison | Storm | Heaven's Drum |
| Nightwing | Bat Swarm | Spirit | Ancestor's March |
| Magma | Eruption | Ironwood | Forest Wall |

**Four brand-new sets, 6 parts each:**

| Set | Act | Weight | Power |
|---|---|---|---|
| Firefly | 1 | light | **Lantern Swarm**: fireflies seek out fruit |
| Tortoise | 2 | heavy | **Shell Fortress**: a dome that bounces hits back |
| Salamander | 3 | light | **Fire Dance**: a burning trail that explodes |
| Narwhal | 4 | heavy | **Ice Lance**: a giant horn bursts from the ground |

**Rules**
- Bonuses stay at 2 / 4 / 6 parts. The power comes with the last step: 6 parts, 8 for the three starter sets, 5 for Pathfinder and 4 for Celestial.
- **A set power is a special power you fire with right click**, like the ones in the game now. It is always themed to its set, as in the tables above.
- **You only have it while the full set is worn.** Take a part off and it leaves the wheel. Its icon has a gold frame and cooldowns are 18–30 s.
- If you wear two finished sets, you get both powers and pick with hold + scroll.
- Completing a set plays a short scene that shows the power and the right-click prompt.
- The Loadout screen gets a **Sets** tab: parts owned, parts missing, where they drop, and a preview of the power.
- **Code:** the powers are built from about 7 shared effects (burst, line, rain, summon, dome, pull, dash) with their own art and numbers. That keeps 26 new powers manageable.

### 8.3 Close-ups and slash marks for special powers
| Power | Animation |
|---|---|
| Cooldown under 8 s | No pause. A glint runs down the blade and slash marks appear on every fruit hit. |
| 8–14 s | A 0.35 s strip slides in with a close-up of your actual katana, then slash marks |
| 15 s or more, and all set powers | A full close-up of about 0.9 s: hand on the hilt, light along the blade, the power's name, then the hit |

- Slash marks take the power's colour and element and stay on the fruit for a moment.
- It builds on the existing finisher close-up, so it can be skipped and follows "Reduce flashing" and reduced motion.
- New setting: power close-ups **Full / Short / Off**.

### 8.4 Eight new one-sword combos
With the 4 existing ones that makes 12. They all work from the start of the game; harder inputs hit harder.

| Combo | Input | Effect | Damage |
|---|---|---|---|
| **Swallow Turn** | turn around, then slash at once | A cut that hits both behind and in front of you | ×1.3 |
| **Step Cut** | tap forward twice, then slash | A long lunge that closes the gap | ×1.4 |
| **Wall Cut** | jump off a wall, then slash | A diagonal flying cut across the gap | ×1.5 |
| **Helm Splitter** | in the air, S + slash | A straight drop that breaks shields | ×1.6 |
| **Rising Dragon** | S, jump, slash | An uppercut that throws fruit into the air | ×1.6 |
| **Riposte** | parry a hit, then slash | A fast stab that staggers the attacker | ×1.8 |
| **Moon Cut** | hold slash, then let go | Charge for 0.6 s, then one huge cut | ×2.2 |
| **Blossom Ender** | clean Three-Cut, then S + slash | A spinning finish with petals that hits all around | ×2.5 |

- Helm Splitter and Rising Dragon have the same protection as the Back-flip Slam: they never drop you into a pit.
- S + jump drops you through thin platforms today, so Rising Dragon only works on solid ground.
- Moon Cut only charges while the mouse stays still, so swipe cuts still work.
- A slash pressed during another slash is ignored today. I'll add a small input buffer so fast combos feel reliable.
- Each gets its own animation, a line on the pause menu's Combos page and a first-time pop-up.
- Fruit health is rechecked with the sims, since players will hit harder.

### 8.5 Smoke travel on the map
- Two buttons on the level-select map: **Village** and **Next level**. Also on key, pad and touch.
- **Animation**, about 1.2 s: your samurai throws a smoke bomb at the ground, smoke fills the spot, the screen wipes, and you step out of smoke at the destination.
- It is **free and never uses a smoke bomb from your bag**. The button says so.
- "Next level" goes to the first uncleared level. If a gate blocks it and you don't have the key part, you land in front of the gate instead.

### 8.6 Room for multiplayer
- A **"Multiplayer: coming soon"** button on the title screen, and a boarded-up **Travellers' Gate** building in the village. Both open a short page about what is planned.
- No network code yet. p3p2 is the planned library, and it won't be downloaded until multiplayer exists.
- New game code from here on is written for "a player" rather than "the player", so a second one can be added later.

**M8 is done when:** every part has a set, every set can be completed and its right-click power works on keyboard, pad and touch, and only with the full set on; all 12 combos work on every device and never fire by accident; smoke travel never changes the smoke bomb count; all four games have been played through on desktop and mobile.

---

## M9: Longer, stronger, different levels

### 9.1 Twenty new levels
Acts 1–4 go from 10 to 15 levels. The act boss moves to x-15 and the new levels are x-10 to x-14, so levels x-1 to x-9 keep their numbers.

| Act 1 (early) | Act 2 (early) | Act 3 (middle) | Act 4 (middle) |
|---|---|---|---|
| 1-10 **Firefly Marsh**: night, lily-pad hops | 2-10 **Underground River**: ride a raft | 3-10 **Obsidian Glass**: slippery black glass | 4-10 **Frozen Waterfall**: a tall ice climb |
| 1-11 **Windmill Terraces**: ride the turning sails | 2-11 **Echo Bells**: hit bells to make platforms appear | 3-11 **Steamworks**: geysers as lifts | 4-11 **Sled Run**: a long downhill slide |
| 1-12 **Bamboo Canopy**: treetop road or ground road | 2-12 **Fossil Spine**: run along a giant skeleton | 3-12 **Ash Bridge**: it collapses behind you | 4-12 **Avalanche Valley**: outrun the snow |
| 1-13 **Harvest Cart**: fight on a moving cart | 2-13 **Crystal Lift**: fights on a rising lift | 3-13 **Salamander Tunnels**: low, twisting tunnels | 4-13 **Ice Fortress**: walls above, cells below |
| 1-14 **Siege Road**: break through three walls | 2-14 **Daimyo's Barracks**: room-by-room fights | 3-14 **Caldera Rim**: the lava rises | 4-14 **Starfall Night**: dodge falling stars |

- Each new level gets its own captain (20 in total) and two secrets.
- On the map the roads keep their shape. The 15 levels are spread along them, using the road's corners as well.

### 9.2 Making all 80 levels distinguishable
Every level, old and new, gets an identity card in its data:
1. **A shape**, one of 8: long road, climb, descent, valley, peaks, two lanes, islands, tunnel. Neighbouring levels never share one.
2. **A signature set piece** found in no other level.
3. **A small kit** of 8–10 blocks instead of the act's whole pool.
4. **Its own look**: time of day, weather, colours and a landmark in the background.

Signature pieces for the existing levels:
- **Act 1:** 1-1 great bamboo gate · 1-2 cherry tunnel · 1-3 vine terraces · 1-4 market rooftops · 1-5 giant broken bridge · 1-6 rolling-melon hill · 1-7 golden tree tower · 1-8 twin waterfalls · 1-9 lantern-lit dark · keep: three gates
- **Act 2:** 2-1 plunge into the cave · 2-2 bat ceiling · 2-3 rising pools · 2-4 crystal bridges · 2-5 mine lifts · 2-6 duel ridge · 2-7 boulder chase · 2-8 glowing mushrooms · 2-9 deep wells · hall: spiked pillars
- **Act 3:** 3-1 lava islands · 3-2 furnace rooms · 3-3 sky ledges · 3-4 great stair · 3-5 firework timing · 3-6 wall climb · 3-7 crater bowl · 3-8 long conveyors · 3-9 two-storey court · lake: sinking causeway
- **Act 4:** 4-1 cliff lifts · 4-2 wind corridor · 4-3 yeti den · 4-4 knife ridge · 4-5 frozen-lake duel · 4-6 star steps · 4-7 whiteout · 4-8 falling icicles · 4-9 summit climb · throne: ice stair
- **Act 5:** 5-1 shipwreck · 5-2 spine rocks · 5-3 bubble lifts · 5-4 drum-beat platforms · 5-5 gale islands · 5-6 ship's deck · 5-7 reef tunnel · 5-8 thundercloud climb · 5-9 calm eye · 5-10 drum rock
- **Act 6:** 6-1 lantern fog · 6-2 husk road · 6-3 spore pits · 6-4 a rotten copy of Cherry Lane · 6-5 last-duel bridge · 6-6 root maze lanes · 6-7 shrine stairs · 6-8 swinging scythes · 6-9 throne walls · 6-10 heart veins

**Automatic check:** a test fails if two levels in an act share more than half their block types (up to 90% today), if a signature piece is missing or reused, or if neighbours have the same shape.

### 9.3 Stronger and stronger, longer and longer
| | Today | Plan |
|---|---|---|
| Fruit health | Same through an act | Rises every level, to about +45% by an act's end, and never drops at the next act |
| Fruit damage | One step per act | Climbs smoothly from each act's value to the next (×1 in 1-1 to ×3.6 in 6-10) |
| Fruit behaviour | Same | Later levels bring faster wind-ups, mixed groups and more elites |
| Length | 12–17 blocks, resets each act | 12 at 1-1, 17 at 1-9, then one more about every 5 levels, to about 31 at 6-10 |
| Checkpoints | One per level | One about every 9 blocks |

- Boss and duel levels follow the length curve too.
- A test checks that strength and length never go down from one level to the next.
- **Expected time:** about 1–2 minutes for early levels and 5–6 for the last ones, including the boss.
- The background is drawn in pieces as you approach, so long levels don't load slower.

### 9.4 Old saves
- Save version 4 renames the four act bosses (1-10 → 1-15 and so on) in best times, stars and secrets. The old save is kept as a backup first.
- If you already beat an act, its new levels are open and optional. **Nothing you unlocked gets locked again.**
- The boss level numbers are hard-coded in cutscenes, achievements, quests, star rewards and tests. These change to "the act's last level".

**M9 is done when:** both tests pass on all 80 levels, a save from today's version loads with everything intact, whole-campaign bot runs finish on Normal, and I've compared screenshots of all 80 levels side by side.

---

## M10: Second sword, the choice, and the katana path

### 10.1 Getting the second sword
- You get it by beating the Act 2 boss (**2-15**), at the same time as the **Flame Guard** that lets you cross the lava. The swordsmith gives you a second sheath, so you first use it in Act 3.
- The Forge and Loadout get a **Second sword** tab with its own 6 katana slots, filled from parts you own but aren't using on the first sword.
- You see it on your samurai: a second sheath on the hip, and both swords drawn in fights.
- Old saves that have already beaten the Act 2 boss get it straight away.

### 10.2 How it counts

| | Second sword |
|---|---|
| Damage | Its hits do 60% of its own damage |
| Other stats | Add 35% of their value |
| Set parts | Count fully towards sets, but the same part twice counts once |
| Powers | Its right-click powers join the wheel; its passives work, without stacking |

So you could wear the full Mythical sword **and** finish an armour set using the second sword. The Loadout shows the change before you confirm.

### 10.3 Two-sword combos
These are added on top of the one-sword combos from 8.4.

| Combo | Input | Effect | Damage |
|---|---|---|---|
| **Flying X-Slash** | two quick slashes | An X flies forward and cuts through everything in its way | ×1.4 |
| **Scissor Lift** | S + slash, then slash | Sweeps the fruit, then throws it into the air | ×1.8 |
| **Twin Meteor** | jump, slash, slash | The Back-flip Slam lands with both swords and sends X-waves both ways | ×2.0 |
| **Crossing Step** | tap forward twice, slash, slash | The Step Cut goes right through, and the cuts appear behind you | ×2.0 |
| **Twin Counter** | parry a hit, slash, slash | The Riposte gets a second cut from the other sword | ×2.4 |

- **Three-Cut still works.** Two slashes within about 0.2 s make the X; a steadier rhythm makes the Three-Cut. The X has a 1.5 s cooldown so mashing isn't the best way to play.

### 10.4 Choosing a weapon
- After the Rotten Heart and the ending, the swordsmith offers to reforge your weapon: **keep the katana, turn it into a mace, or turn it into a spear.**
- You can **try each weapon in the dojo first**. The final screen asks twice and says clearly what you are locking in.
- **The choice lasts for that playthrough.** You can't switch or walk another road until you start New Game+.
- **New Game+ opens the choice again.** You carry your current weapon through the new playthrough, and at the fork you can pick any of the three, including the same one.
- **All your katana parts convert.** They keep their rarity, set, powers and dyes, and get new names, looks and stats. If you change weapon in New Game+, they convert again and nothing is lost.

| Katana part | Mace part | Spear part |
|---|---|---|
| Blade | Head | Spearhead |
| Guard | Flange | Crossbar |
| Handle | Haft | Shaft |
| Sheath | Back harness | Back sling |
| Pommel | Counterweight | Butt spike |
| Charm | Charm | Tassel charm |

- **Second sword:** the katana path keeps it and its combos. With a mace or spear it stays on your back and still counts for stats and sets, but those weapons need both hands and have their own combos.
- New map region with a fork in the road. You can only enter your own road.
- Each road has **20 levels in two halves**: a big boss at 10 and the final boss at 20, which also gives +1 health bar.
- Levels are numbered K-1 to K-20 (katana), M-1 to M-20 (mace) and S-1 to S-20 (spear).
- **While the paths are being built:** the mace and spear show as "still in the forge" until M11 and M12. A save that chose the katana before then gets one free re-choice when each new weapon arrives.

### 10.5 Katana path: the Path of the Edge
- **The camera scrolls forward on its own until the boss.** It starts at about 40% of your running speed and reaches about 60% by K-19, slower on narrow phone screens.
- **If the left edge catches you**, you lose 12% of your health and reappear at the front of the screen, on safe ground, with a moment of protection.
- The scroll stops for the boss, close-ups, pausing and checkpoint restarts. Easy mode and an accessibility setting slow it down.
- Secrets sit where you can grab them in passing, and no level needs you to go back.
- **New katana parts:** 14, including two full sets, **Zanshin** (power: **Afterimage**, your last 5 cuts strike again) and **Twin Moon** (power: **Eclipse**, both swords cut the screen in half).

| K-1 to K-10 | K-11 to K-20 |
|---|---|
| K-1 Moving Mist | K-11 Drowned Market |
| K-2 Falling Bridge | K-12 Kite Festival |
| K-3 Paper Lantern Street | K-13 Mill of Blades |
| K-4 Runaway Barge | K-14 Mirror Lake |
| K-5 Bamboo Storm | K-15 Thousand Gates |
| K-6 Burning Theatre | K-16 Ink-Painting Road |
| K-7 Collapsing Mine | K-17 Moonlit Rooftops |
| K-8 Crow Forest | K-18 Shattered Sky |
| K-9 Clockwork Castle | K-19 Road of Echoes |
| K-10 **The Twin Shoguns** | K-20 **The Mirror Ronin**, who fights with your own swords |

**M10 is done when:** each combo triggers from its input and never by accident in tests; Acts 3–6 are rebalanced with and without the second sword (it should help, not be required); touch can do every combo; the choice survives save, export and import and reopens in New Game+; a bot clears K-1 to K-20; and the edge never puts you in a pit or a wall, tested along every level.

---

## M11: Mace path, the Path of the Falling Mountain
- **Damage grows with the height you fall** before the hit: about ×0.7 standing, ×2 from 5 blocks up, and ×3.5 from 10 or more.
- **Swings are about 45% slower.** You hang above, wait for the fruit to come into range, then drop. A shadow on the ground shows where you'll land and a colour shows how hard.
- A good hit bounces you back up, so you can chain drops.
- **Cloudbreaker Boots** from M-1: hold jump to leap about 3× as high. Like key parts, they work without using your feet slot.
- **Levels** are tall (up to 60 blocks high) with harder parkour and lots of high drops.
- **Combos:** Meteor Drop (S + slash in the air), Ground Ring (land, then slash) and Rising Swing (S, jump, slash).
- **Sets:** **Titan** (power: **Falling Mountain**, a giant mace drops from the sky) and **Thunderhead** (power: **Skyquake**, every fruit is thrown up, then slammed down).

| M-1 to M-10 | M-11 to M-20 |
|---|---|
| M-1 Quarry Leap | M-11 Floating Boulders |
| M-2 Bell Tower | M-12 Upside-down Falls |
| M-3 Hanging Cliffs | M-13 Hall of Pistons |
| M-4 Cloud Stairs | M-14 Eagle's Nest |
| M-5 Deep Shaft | M-15 Hollow Mountain |
| M-6 Giant's Steps | M-16 Stone Gardens |
| M-7 Broken Pagoda | M-17 Storm Pillars |
| M-8 Sky Chains | M-18 Falling City |
| M-9 Crumbling Dam | M-19 Roof of the World |
| M-10 **The Iron Durian** | M-20 **The Mountain King**, in an arena you climb |

**Known problems to solve**
- With high jumps you could leap over boss gates, which stop at the top of the map. Gates have to block above the map too.
- Jump height is capped in the stats code, so the boots need their own higher limit.
- The boots work in old levels too, so boss doors and secrets there need checking with them on.

**M11 is done when:** a bot clears M-1 to M-20, waiting above fruit is clearly better than swinging from the ground, and no gate or secret can be skipped with the boots.

---

## M12: Spear path, the Path of Lightning, and final balance

### 12.1 The spear
- **Longer reach**, about +60%. **Damage grows with your speed**: about ×0.6 standing, ×1 running, ×1.4 with the boots, ×1.9 with lightning speed.
- **Left click controls the spear:**
  - A quick click is a normal thrust.
  - **Hold left click** and the spear raises as you charge. It gets even more reach and goes through several fruit in a row. Let go to finish with a thrust.
  - On touch, hold the SLASH button; on a pad, hold the slash button.
- **Right click stays the same as always**: special powers, and hold + scroll to change them.
- Holding and dragging the left button makes swipe cuts today. With the spear, moving the mouse while holding aims it instead.
- **Boots of Swiftness** from S-1: nearly double running speed. They don't use your feet slot either.
- **Speed boosters** on the ground throw you forward.
- **One Lightning Lychee per level**, glowing and running away from you. Slice it for 8 seconds of lightning speed.
- **Levels** are long and fast, with run-ups before the fights.
- **Combos:** Lance Rush (tap forward twice, then hold slash), Vault (jump while charging) and Whirl (slash, slash).
- **Sets:** **Raijū** (power: **Bolt Rider**, you become lightning and pass through the whole screen) and **Windrider** (power: **Spear Rain**, spears fall along your path).

| S-1 to S-10 | S-11 to S-20 |
|---|---|
| S-1 Open Plain | S-11 Salt Flats |
| S-2 Racing River | S-12 Tunnel of Wind |
| S-3 Pine Slalom | S-13 Whale-back Bay |
| S-4 Canyon Loop | S-14 Rail of Sparks |
| S-5 Storm Causeway | S-15 Dune Jumps |
| S-6 Caravan Chase | S-16 Night Relay |
| S-7 Glass Desert | S-17 Aurora Run |
| S-8 Stampede Pass | S-18 Sky Highway |
| S-9 Wall of Shields | S-19 Heart of the Storm |
| S-10 **The Pineapple Cavalry** | S-20 **The Raijū**, a running boss fight |

**Known problems to solve**
- Running speed is capped in the stats code, so the boots need their own higher limit.
- At high speed the camera has to look further ahead, or you'd hit fruit you can't see.

### 12.2 Finishing up
- Final balance across all 140 levels, all three paths, three difficulties and New Game+, including playing New Game+ from 1-1 with a mace or spear. The paths should be within 10 points of each other in clear rate.
- Achievements, Fruitpedia entries, music (one track per path) and an ending for each path.

**M12 is done when:** all three paths can be finished from a fresh save, weapons can be changed through New Game+, and all checks below pass.

---

## Checks for every milestone
- **Load time** stays inside your spec. It is 0.7 s on Fast 4G and 1.8 s on Slow 4G today. Target: 1 s and 2.5 s. The path levels download only when needed; the offline file still includes everything.
- **Frame rate:** 60 on a normal PC and at least 50 on a throttled phone profile, checked on the longest and tallest levels.
- **Unit tests, balance sims and real-browser bot runs** on desktop and mobile. The bot has to learn each new weapon and the scrolling camera.
- An `ai/next_4.md` summary, updated after each milestone. I won't commit or push.

## Main risks
- **It's a lot of content:** 80 new levels, about 80 captains and bosses, and about 75 parts. Everything reuses the block, captain and effect libraries, and each milestone is playable on its own.
- **M10 is the biggest milestone.** The second sword gets finished and tested first, then the choice, then the 20 levels.
- **Levels may still feel alike even when the numbers say otherwise.** After M9 a human playthrough matters more than the test.
- **Twelve one-sword combos plus five more could trigger by accident.** Each one gets a "doesn't fire by mistake" test, and the harder one wins when two could match.
- **Balance gets harder** with a second sword, set powers and three weapons, so each milestone rebalances before the next starts.

## Decisions (your answers)
1. The weapon choice is locked for one playthrough only. New Game+ lets you choose again.
2. The second sword comes with the Flame Guard, after the Act 2 boss (2-15).
3. Levels of 5–6 minutes near the end are fine.
4. Each weapon path has 20 levels.
5. Approved: Parry Hall and Fruit Toss, trying weapons before choosing, the mace bounce, mace and spear combos, the Sets tab, and the Easy scrolling speed.
6. Set powers are right-click special powers, themed to their set, and only usable while the full set is worn.
7. The spear charges with **left** click held, not right.
8. The single sword gets 8 more combos (8.4).
