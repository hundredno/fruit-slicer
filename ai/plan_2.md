# Plan 2: M6 (Acts 4–6 and the ending), M7 (final balance and bug sweep), retro look, new score

Answers prompt_2.md. Builds on plan_0.md (sections 3.8–3.13 and 7) and next_1.md.

## 1. Music: Japanese winds and brass, epic-fantasy style

Everything stays generated in WebAudio, so the score adds no downloads. Only the generator code ships.

**All melodies are original.**
- The tracks borrow the *style* of epic-fantasy film scores:
  - pastoral folk tunes on whistle and flute over a drone;
  - noble horn calls built on fourths and fifths;
  - low brass and choir for menace;
  - harp-like arpeggios, frame drums and timpani.
- They also borrow the *sound* of Japanese instruments: shakuhachi, shinobue/ryūteki, koto, shamisen, taiko and shō.
- No existing film melodies are quoted or reproduced.

**Engine** (`core/music.js`, rewritten):
- **Composed scores in a compact note DSL**, replacing the random motifs:
  - Each track has sections and parts: lead, counter, bass, pad/drone, arpeggio and percussion.
  - Each part has an instrument, a note string, a loop length and a key.
- **Synthesised instruments** (cheap WebAudio graphs):

  | Group | Instruments | How |
  |---|---|---|
  | Bamboo flutes | shakuhachi (breathy, with vibrato and pitch bends), shinobue (bright), tin whistle (pure, with grace notes) | Sine/triangle plus band-passed breath noise |
  | Brass | horn (2 detuned saws through an opening low-pass "swell"), trombone/tuba (low, darker) | Subtractive |
  | Pads | shō or choir (slow-attack cluster with formant filtering), string drone | Layered oscillators |
  | Plucked | koto (fast decay, slight pitch drop), shamisen (sharper, buzzy) | Short envelopes |
  | Percussion | taiko (deep sine drop plus skin noise), frame drum, timpani, kane bell, wood clap | Sine drops and filtered noise |

- **Shared reverb send**: a generated impulse-response convolver on Medium/High tiers, and a cheap feedback delay on Low.
- **Polyphony cap** per tier, so low-end phones stay smooth.

**Tracks**: all existing names are kept, and new ones are added.
- A shared original **main theme** (a pentatonic "blade" motif) recurs in the title, village, Act 1 and ending tracks.

| Track | Feel |
|---|---|
| title | Slow horn call over a choir pad and timpani, then the shakuhachi takes the theme |
| village | Pastoral: tin whistle and ryūteki over a koto "harp" and a drone, gentle frame drum (yo scale, D) |
| map | Travelling: horn melody, flute counter-line, steady walking frame drum and taiko |
| orchard (Act 1) | Lively folk adventure: shinobue, shamisen strums, taiko, horn swells |
| keep | In-scale, low brass ostinato, taiko |
| caverns (Act 2) | Deep-earth feel: low male choir pad, slow heavy drums, shakuhachi, drips |
| molten (Act 3) | Hirajōshi, driving taiko, brass stabs |
| frost (Act 4) | Ethereal: high flute, airy choir, koto arpeggios, sparse bells (Lydian colour) |
| storm (Act 5) | Heroic: brass fanfares, koto tremolo, taiko, rising horn line |
| grove (Act 6) | Eerie in-scale drones, broken flute phrases, slow pulse |
| boss / rival / finale | 6/8 battle ostinato with low brass, choir, taiko and shrieking flute. The rival duel is sparse, with shakuhachi against taiko strikes |
| victory, ending | Horn fanfare; the farewell song reprises the theme from flute to the full ensemble |
| dojo | Taiko-led, shamisen ostinato |

## 2. A stronger retro pixel look
- **Pixel UI font**: a TrueType font generated at runtime from the existing 5×7 bitmap glyphs.
  - It is built from rectangles and added through the FontFace API, with no download.
  - It is used across all DOM menus at device-pixel-aligned sizes.
  - Lowercase maps onto the uppercase glyphs. Missing symbols fall back to monospace.
- **Pixel-art panel frames**:
  - Generated 9-slice canvas borders with stepped corners, highlight and shadow, used as CSS `border-image`.
  - Buttons get a pixel bevel and press offset.
- **Dithered backdrops**: sky and parallax gradients are baked with a 4×4 Bayer ordered dither into a few colour bands, instead of smooth gradients. Bake time only, so no runtime cost.
- **Retro filter setting**: Off / Scanlines / CRT.
  - A CSS overlay with one scanline per game pixel row, plus a vignette and a faint RGB aperture for CRT.
  - Defaults to Scanlines on Medium/High tiers and Off on Low.
- **Pixel transitions**: a stepped iris/diamond wipe between scenes and on level start or exit.
- Camera and parallax are snapped to whole pixels everywhere.

## 3. M6: Acts 4–6 and the ending

### 3.1 Gate and reward chain (fixed to match plan_0 3.10.1)

| Boss | Key part (opens the next act) | Mythical |
|---|---|---|
| 1-10 Suika Shogun | Dash-Slice | Blade (exists) |
| 2-10 Durian Daimyo | Flame Guard | **Tsuka** (missing, add) |
| 3-10 Dragonfruit Wyrm | **Gale Sheath** (add) | Tsuba (exists) |
| 4-10 Frost Melon Matriarch | Stonebreaker | Saya |
| 5-10 Thunder Jackfruit Oni | Spirit Charm | Kashira |
| 6-10 The Rotten Heart | — | Charm, then **full-set awakening** |

### 3.2 New mechanics

| Act | Element | How it works |
|---|---|---|
| 4 | Slippery ice floors | ICE tile. Iron-shod boots or ice grip help |
| 4 | Wind gusts | Horizontal push zones that blow on a timer, with drifting snow streaks |
| 4 | Updrafts | Gale Sheath gives a mid-air second jump, and inside UPDRAFT columns it lifts you strongly. Required climbs use them; the act is gated on the sheath |
| 5 | Swinging ropes | Pendulum anchors: touch to grab, swing with left/right, jump to release with momentum |
| 5 | Lightning platforms | Blink on a timer, with a crackle warning before they vanish |
| 5 | Rock walls | ROCK tiles: slashing breaks them with the Stonebreaker, otherwise they clang |
| 6 | Spirit bridges | SPIRIT tiles: solid and visible only with the Spirit Charm, and they phase in and out on a timer |
| 6 | Drifting blight platforms | Slow movers that crumble a moment after you land |

### 3.3 Fruit (plan_0 3.8)
- **Act 4:**
  - Frozen Plum: an ice shell that takes reduced damage until broken by fire or a heavy hit.
  - Starfruit Shuriken-thrower.
  - Snow Pear Yeti: big, slams and throws snowballs.
- **Act 5:**
  - Thunder Mango: telegraphed lightning strikes from above.
  - Jackfruit Juggernaut: armoured charger.
  - Passionfruit Mage: shields nearby allies with bubbles.
- **Act 6:**
  - Blighted variants that combine defences: blighted coconut (shield plus spikes), blighted watermelon (armour plus regen) and blighted grape (splits and leaves blight).
  - Rotten Fig: leaves blight fog patches.

### 3.4 Bosses
- **Captains**: 27 new captains from the pattern library, plus new patterns: snowball, iceSpikes, shuriken fan, lightning strike, shield allies and blight wave.
- **Rival duels**: Kage at **4-5** (frost stance variant) and **6-5** (his final duel; afterwards he becomes an ally in the finale cutscenes).
- **Act bosses**:
  - **Frost Melon Matriarch**: ice armour plates, an icicle rain and a blizzard phase that pushes you.
  - **Thunder Jackfruit Oni**: lightning columns, charges and a storm phase on lightning platforms.
  - **The Rotten Heart**: a three-phase, mostly stationary heart.
    - Phase 1: tendrils and spawns.
    - Phase 2: blight waves and drifting platforms.
    - Phase 3: the Mythical Blade awakens and gives you a temporary power-up for the final slice.
- **Cutscenes**: each act start and end, every act-boss intro, each rival duel, and the ending with credits.

### 3.5 Levels, map and biomes
- **Level files**: `data/acts/act4.js`, `act5.js` and `act6.js`, ten levels each, with chunk sets that reuse earlier chunks.
- **Biomes**: frost, storm and grove, each with tiles, dithered backdrops and parallax.
- **World map**:
  - The map grows to fit three new regions.
  - Each region is reached through its physical gate: cliffs climbed by updraft, a rockfall smashed with the Stonebreaker, and a blight fog bank crossed with the Spirit Charm.
  - The new regions get chests, baskets and one hidden **spirit chest** each.
  - The thicket and reachability tests are extended.

### 3.6 Gear and endgame
- **Mythicals**: Tsuka, Saya, Kashira and Charm.
- **Full-set awakening**: wearing all 6 mythical katana parts awakens the blade.
  - Bonus stats, a rainbow blade glow, and the *Thousand Cuts* time-stop flurry active.
  - The awakening is implemented as a "mythic" set whose 6-piece bonus can grant an ability.
- **Act sets**: Frost Lotus (Act 4), Storm (Act 5) and Spirit (Act 6).
- **New abilities**: a few more, including Frost Nova, Thunderclap and Spirit Blades.
- **Secret mythical armour**, each with an active and a passive:

  | Piece | Source |
  |---|---|
  | Kabuto of a Thousand Suns | Rotten Grove spirit chest. Auto-parries every 20 s; Solar Flare active |
  | Dragon-scale Dō | 3-starring a whole act |
  | Phantom Hakama | Dojo wave 50 |
  | Cloud-walker Geta | New Game+ only |

- **New Game+** (unlocked by the ending):
  - Kept: gear, gold, pedia, achievements and stats.
  - Reset: level clears and map chests.
  - Fruit gain elite modifiers, every drop gets an extra rarity roll, and a NG+ dye is added.
  - Difficulty is locked.
- **Achievements**: new ones for Acts 4–6, the ending and NG+.

## 4. M7: final balance and bug sweep
- **Bot**: support for updrafts and the double jump, ropes, timed platforms, spirit bridges, rock walls and wind.
- **Balance sims**: every act across easy, normal and hard and several builds, tuning captain and boss HP and level lengths until each level's clear rate sits in the target band.
- **Full campaign bot run** (`scripts/sim/campaign.mjs`): plays all 60 levels in order with progressive gear, picking up and equipping drops by score. It reports deaths, time and the gear curve.
- **Perf audit**: load time, plus FPS on every biome and boss at 1×, 4× and 6× CPU and on the Low tier.
- **Bug sweep**:
  - Playwright flows across every scene, all 60 levels loaded in the browser, and the ending and NG+.
  - Fix everything found, and run the code-review pass on the diff.
- **Wrap-up**: `next_2.md` with the results and what remains.

## 5. Order of work
1. Music engine and score.
2. Retro look.
3. Reward chain fixes, new mechanics and tiles.
4. Fruit and bosses.
5. Act data and map regions.
6. Gear, awakening, finale and ending, then NG+.
7. Bot support and balance (M7).
8. Perf, bug sweep and `next_2.md`.
