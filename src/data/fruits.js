// Fruit roster. Every fruit has elemental weaknesses/resistances (P4).
// shape picks the procedural sprite; ai picks the behaviour (defaults to the id).
// Captains are oversized fruits built from a pattern library (see sim/boss.js):
// 2-3 attack patterns, a phase change at 50% HP and a modifier.

const C = {
  apple: { body: '#d8343f', dark: '#8f1f2a', light: '#ff8080', flesh: '#f6e9b8', seed: '#5a3a1a', leaf: '#67b43a' },
  gold: { body: '#f2c230', dark: '#a87a10', light: '#fff09a', flesh: '#fff6c8', seed: '#7a5a10', leaf: '#67b43a' },
  cherry: { body: '#c0102a', dark: '#700818', light: '#ff6a7a', flesh: '#ff9aa8', seed: '#f0d8b0', leaf: '#3f8a2a' },
  grape: { body: '#7a3aa8', dark: '#4a1a6a', light: '#b87ae0', flesh: '#d8f0a0', seed: '#5a7a2a', leaf: '#5a8a2a' },
  darkGrape: { body: '#3a1a5a', dark: '#1e0a30', light: '#7a4aa8', flesh: '#c8e890', seed: '#4a6a2a', leaf: '#3f6a2a' },
  banana: { body: '#f6d83a', dark: '#b8961a', light: '#fff8a0', flesh: '#fff4d0', seed: '#5a4a2a', leaf: '#5a4a2a' },
  coconut: { body: '#7a4e2c', dark: '#4a2e18', light: '#a87048', flesh: '#f6f2e6', seed: '#c9b48a', leaf: '#5a3a1a' },
  pineapple: { body: '#e8b031', dark: '#9a6a12', light: '#ffe27a', flesh: '#fbe892', seed: '#c9a030', leaf: '#3f9a3a' },
  melon: { body: '#2f8a3a', dark: '#1a5a24', light: '#7fd36a', flesh: '#ef4a5a', seed: '#1d1b22', leaf: '#e8f0c8' },
  magma: { body: '#3a2a2e', dark: '#1e1418', light: '#ff7a2e', flesh: '#ff4a1a', seed: '#1d1b22', leaf: '#ffb02e' },
  kiwi: { body: '#8a6a3a', dark: '#5a4224', light: '#b8945a', flesh: '#7fc84a', seed: '#1d1b22', leaf: '#5a4224' },
  blueberry: { body: '#3a4aa8', dark: '#22296a', light: '#7a8ae0', flesh: '#c8b8f0', seed: '#5a4a8a', leaf: '#2a3a6a' },
  lemon: { body: '#f2e23a', dark: '#b8a812', light: '#fff8a0', flesh: '#fffbd0', seed: '#d8c880', leaf: '#5a8a2a' },
  durian: { body: '#8a9a3a', dark: '#5a6a1a', light: '#c8d86a', flesh: '#f6e9a0', seed: '#7a5a2a', leaf: '#5a6a1a' },
  chili: { body: '#e0281e', dark: '#901410', light: '#ff7a5a', flesh: '#ffd0a0', seed: '#f0e0a0', leaf: '#3f8a2a' },
  dragonfruit: { body: '#e8287a', dark: '#a0104a', light: '#ff7ab0', flesh: '#f6f2f0', seed: '#1d1b22', leaf: '#6ad84a' },
  pomegranate: { body: '#a8142a', dark: '#6a0a18', light: '#e84a5a', flesh: '#ff5a6a', seed: '#ffd0d8', leaf: '#6a0a18' },
  rotDurian: { body: '#5a6a2a', dark: '#36401a', light: '#9ab04a', flesh: '#e8d890', seed: '#6a4a2a', leaf: '#9b6bd6' },
  ember: { body: '#ff6a1a', dark: '#a8320a', light: '#ffd04a', flesh: '#fff0c0', seed: '#1d1b22', leaf: '#3a2a2e' },
};

export const FRUITS = {
  // ---------------- Act 1 ----------------
  apple: { name: 'Apple Grunt', shape: 'apple', act: 1, r: 7, hp: 20, contact: 8, weak: ['fire'], resist: [], gold: [2, 3], drop: 0.05, colors: C.apple,
    lore: 'The first fruit the blight touched. Hops at anything that moves.' },
  cherry: { name: 'Cherry Twins', shape: 'cherry', act: 1, r: 5, hp: 12, contact: 6, weak: ['frost'], resist: [], gold: [1, 2], drop: 0.035, colors: C.cherry, pair: true,
    lore: 'Always in pairs, always in a hurry. Slice one and the other gets angry.' },
  grape: { name: 'Grape Swarm', shape: 'grape', act: 1, r: 8, hp: 28, contact: 7, weak: ['shock'], resist: [], gold: [2, 4], drop: 0.06, colors: C.grape, splits: 'grape_mini',
    lore: 'A cluster that bursts into smaller grapes when cut.' },
  grape_mini: { name: 'Loose Grape', shape: 'grapeMini', act: 1, r: 4, hp: 6, contact: 4, weak: ['shock'], resist: [], gold: [0, 1], drop: 0.01, colors: C.grape, ai: 'mini', pedia: false },
  banana: { name: 'Banana Boomeranger', shape: 'banana', act: 1, r: 7, hp: 26, contact: 6, peel: 9, weak: ['fire'], resist: ['frost'], gold: [3, 4], drop: 0.07, colors: C.banana,
    lore: 'Keeps its distance and throws its own peel. The peel always comes back.' },
  coconut: { name: 'Coconut Knight', shape: 'coconut', act: 1, r: 8, hp: 45, contact: 8, bash: 12, shield: true, weak: ['fire'], resist: ['shock'], gold: [3, 5], drop: 0.08, colors: C.coconut,
    lore: 'Hides behind a husk shield. Parry its bash or strike from behind.' },
  watermelon: { name: 'Watermelon Brute', shape: 'watermelon', act: 1, r: 11, hp: 90, contact: 10, charge: 16, armor: 0.25, staggerAt: 18, weak: ['frost'], resist: ['fire'], gold: [6, 9], drop: 0.15, colors: C.melon,
    lore: 'Heavy, armoured and short-tempered. Jump its charge and it dizzies itself on walls.' },
  // Act 2 fruit that already appeared in the practice level.
  pineapple: { name: 'Pineapple Porcupine', shape: 'pineapple', act: 2, r: 8, hp: 35, contact: 7, spike: 9, weak: ['frost'], resist: [], gold: [3, 5], drop: 0.08, colors: C.pineapple,
    lore: 'Flashes before it fires a fan of spikes. Parry them straight back.' },

  // ---------------- Act 1 Captains ----------------
  captain_ringo: { name: 'Captain Ringo', title: 'First of the Blight', shape: 'apple', acc: 'headband', captain: true, boss: true, ai: 'captain', act: 1,
    r: 16, hp: 260, contact: 12, hopDmg: 14, seed: 8, armor: 0, staggerAt: 99999, weak: ['fire'], resist: [], gold: [30, 40], drop: 1, colors: C.apple,
    patterns: ['hop', 'summon'], phase2: ['spray'], minion: 'apple', mods: [] },
  captain_sakuranbo: { name: 'Captain Sakuranbo', title: 'The Red Blur', shape: 'cherry', acc: 'headband', captain: true, boss: true, ai: 'captain', act: 1,
    r: 14, hp: 270, contact: 11, dashDmg: 14, hopDmg: 12, seed: 8, staggerAt: 99999, weak: ['frost'], resist: [], gold: [32, 42], drop: 1, colors: C.cherry,
    patterns: ['dash', 'hop'], phase2: ['summon'], minion: 'cherry', mods: ['swift'] },
  captain_budou: { name: 'Captain Budou', title: 'The Bunch', shape: 'grape', acc: 'headband', captain: true, boss: true, ai: 'captain', act: 1,
    r: 17, hp: 300, contact: 11, seed: 9, hopDmg: 12, staggerAt: 99999, weak: ['shock'], resist: [], gold: [34, 44], drop: 1, colors: C.grape,
    patterns: ['spray', 'hop'], phase2: ['summon'], minion: 'grape_mini', mods: [] },
  captain_bananza: { name: 'Captain Bananza', title: 'Lord of Peels', shape: 'banana', acc: 'headband', captain: true, boss: true, ai: 'captain', act: 1,
    r: 16, hp: 320, contact: 11, peel: 12, hopDmg: 12, staggerAt: 99999, weak: ['fire'], resist: ['frost'], gold: [36, 46], drop: 1, colors: C.banana,
    patterns: ['boomerang', 'hop'], phase2: ['rain'], seed: 9, minion: 'banana', mods: [] },
  captain_kokonattsu: { name: 'Captain Kokonattsu', title: 'The Husk Wall', shape: 'coconut', acc: 'kabuto', captain: true, boss: true, ai: 'captain', act: 1,
    r: 16, hp: 340, contact: 12, bash: 16, charge: 16, staggerAt: 99999, weak: ['fire'], resist: ['shock'], gold: [38, 48], drop: 1, colors: C.coconut, shield: true,
    patterns: ['shieldbash', 'charge'], phase2: ['summon'], minion: 'coconut', mods: ['shielded'] },
  captain_suika: { name: 'Captain Suika', title: 'The Rolling Wall', shape: 'watermelon', acc: 'headband', captain: true, boss: true, ai: 'captain', act: 1,
    r: 22, hp: 420, contact: 14, charge: 18, slam: 16, seed: 10, armor: 0.1, staggerAt: 99999, weak: ['frost'], resist: ['fire'], gold: [40, 50], drop: 1, colors: C.melon,
    patterns: ['charge', 'spray', 'slam'], phase2: ['summon'], minion: 'apple', mods: [] },
  captain_kinringo: { name: 'Captain Kin-Ringo', title: 'The Gilded Glutton', shape: 'apple', acc: 'crown', captain: true, boss: true, ai: 'captain', act: 1,
    r: 17, hp: 400, contact: 12, hopDmg: 14, seed: 9, staggerAt: 99999, weak: ['fire'], resist: ['shock'], gold: [80, 100], drop: 1, colors: C.gold,
    patterns: ['hop', 'rain', 'summon'], phase2: ['spray'], minion: 'apple', mods: ['golden'] },
  captain_futago: { name: 'Captain Futago', title: 'Twin Stems', shape: 'cherry', acc: 'kabuto', captain: true, boss: true, ai: 'captain', act: 1,
    r: 15, hp: 420, contact: 12, dashDmg: 15, hopDmg: 13, seed: 9, staggerAt: 99999, weak: ['frost'], resist: [], gold: [44, 54], drop: 1, colors: C.cherry,
    patterns: ['dash', 'spray', 'hop'], phase2: ['summon'], minion: 'cherry', mods: ['swift', 'regen'] },
  captain_kyoho: { name: 'Captain Kyoho', title: 'The Dark Vintage', shape: 'grape', acc: 'kabuto', captain: true, boss: true, ai: 'captain', act: 1,
    r: 18, hp: 420, contact: 13, seed: 10, hopDmg: 12, staggerAt: 99999, weak: ['shock'], resist: ['frost'], gold: [46, 56], drop: 1, colors: C.darkGrape,
    patterns: ['spray', 'rain', 'hop'], phase2: ['summon'], minion: 'grape', mods: ['spiked'] },

  // ---------------- Act 1 boss ----------------
  suika_shogun: { name: 'Suika Shogun', title: 'Warlord of the Orchard', shape: 'watermelon', acc: 'shogun', captain: true, boss: true, actBoss: true, ai: 'shogun', act: 1,
    r: 26, hp: 880, contact: 15, charge: 18, slam: 16, seed: 11, armor: 0, staggerAt: 99999, weak: ['frost'], resist: ['fire'], gold: [120, 150], drop: 1, colors: C.melon,
    plates: 3, minion: 'cherry',
    lore: 'The armoured warlord who rallied the blighted orchard. Crack its plates with parries.' },
};

// ---------------- Act 2: Echo Caverns / Act 3: Molten Lake (M5) ----------------
Object.assign(FRUITS, {
  kiwi: { name: 'Kiwi Roller', shape: 'kiwi', act: 2, r: 7, hp: 40, contact: 10, roll: 12, weak: ['fire'], resist: ['frost'], gold: [3, 5], drop: 0.08, colors: C.kiwi,
    lore: 'Curls up and rolls at intruders. Bounces off walls; dizzy after a hard thud.' },
  blueberry: { name: 'Blueberry Bat', shape: 'blueberry', act: 2, r: 5, hp: 18, contact: 8, flying: true, weak: ['shock'], resist: [], gold: [2, 3], drop: 0.05, colors: C.blueberry,
    lore: 'Hangs in the cave dark and swoops in screeching packs.' },
  lemon: { name: 'Lemon Spitter', shape: 'lemon', act: 2, r: 7, hp: 34, contact: 7, acid: 10, weak: ['frost'], resist: ['shock'], gold: [3, 5], drop: 0.07, colors: C.lemon,
    lore: 'Lobs sour acid that pools on the floor for a while.' },
  durian: { name: 'Durian Mine', shape: 'durian', act: 2, r: 8, hp: 50, contact: 13, spike: 10, weak: ['fire'], resist: ['frost'], gold: [4, 6], drop: 0.09, colors: C.durian,
    lore: 'Sits still until something walks near. Then it bristles and bursts.' },
  chili: { name: 'Chili Ninja', shape: 'chili', act: 3, r: 7, hp: 40, contact: 11, dashDmg: 13, weak: ['frost'], resist: ['fire'], gold: [4, 6], drop: 0.08, colors: C.chili,
    lore: 'A blur of heat. Dashes through you and leaves a trail of flame.' },
  dragonfruit: { name: 'Dragonfruit Drake', shape: 'dragonfruit', act: 3, r: 8, hp: 55, contact: 10, flame: 11, flying: true, weak: ['frost'], resist: ['fire'], gold: [5, 7], drop: 0.1, colors: C.dragonfruit,
    lore: 'Circles overhead and breathes fire in short bursts.' },
  pomegranate: { name: 'Pomegranate Bomber', shape: 'pomegranate', act: 3, r: 8, hp: 50, contact: 9, bomb: 14, weak: ['shock'], resist: ['fire'], gold: [5, 7], drop: 0.1, colors: C.pomegranate,
    lore: 'Lobs seed bombs that burst into a spray of shrapnel.' },

  // Act 2 Captains
  captain_kiui: { name: 'Captain Kiui', title: 'The Fuzzy Boulder', shape: 'kiwi', acc: 'headband', captain: true, boss: true, ai: 'captain', act: 2,
    r: 17, hp: 520, contact: 14, hopDmg: 14, roll: 16, staggerAt: 99999, weak: ['fire'], resist: ['frost'], gold: [50, 60], drop: 1, colors: C.kiwi,
    patterns: ['roll', 'hop'], phase2: ['summon'], minion: 'kiwi', mods: [] },
  captain_buruberi: { name: 'Captain Buruberi', title: 'Night Wing', shape: 'blueberry', acc: 'headband', captain: true, boss: true, ai: 'captain', act: 2, flying: true,
    r: 13, hp: 500, contact: 13, seed: 10, staggerAt: 99999, weak: ['shock'], resist: [], gold: [50, 60], drop: 1, colors: C.blueberry,
    patterns: ['swoop', 'spray'], phase2: ['summon'], minion: 'blueberry', mods: ['swift'] },
  captain_remon: { name: 'Captain Remon', title: 'The Sour Sentinel', shape: 'lemon', acc: 'kabuto', captain: true, boss: true, ai: 'captain', act: 2,
    r: 16, hp: 560, contact: 13, acid: 12, seed: 10, hopDmg: 13, staggerAt: 99999, weak: ['frost'], resist: ['shock'], gold: [52, 62], drop: 1, colors: C.lemon,
    patterns: ['acid', 'hop'], phase2: ['rain'], minion: 'lemon', mods: [] },
  captain_painappuru: { name: 'Captain Painappuru', title: 'The Bristling Crown', shape: 'pineapple', acc: 'crown', captain: true, boss: true, ai: 'captain', act: 2,
    r: 16, hp: 580, contact: 14, spike: 12, seed: 11, hopDmg: 14, staggerAt: 99999, weak: ['frost'], resist: [], gold: [54, 64], drop: 1, colors: C.pineapple,
    patterns: ['spray', 'hop'], phase2: ['spikeburst'], minion: 'pineapple', mods: ['spiked'] },
  captain_dorian: { name: 'Captain Dorian', title: 'The Stink Mine', shape: 'durian', acc: 'kabuto', captain: true, boss: true, ai: 'captain', act: 2,
    r: 17, hp: 600, contact: 16, spike: 12, hopDmg: 14, staggerAt: 99999, weak: ['fire'], resist: ['frost'], gold: [56, 66], drop: 1, colors: C.durian,
    patterns: ['spikeburst', 'hop'], phase2: ['summon'], minion: 'durian', mods: [] },
  rival_kage: { name: 'Kage the Rival', title: 'Blade of the Other Road', shape: 'apple', npc: 'rival', captain: true, boss: true, ai: 'rival', act: 2,
    r: 11, hp: 640, contact: 12, wave: 13, dashDmg: 15, staggerAt: 99999, weak: [], resist: [], gold: [80, 90], drop: 1, colors: C.apple,
    lore: 'A wandering samurai who wants the Mythical Blade for themself. Reads your parries; punish the recovery.' },
  captain_kiwami: { name: 'Captain Kiwami', title: 'The Rolling Thunder', shape: 'kiwi', acc: 'kabuto', captain: true, boss: true, ai: 'captain', act: 2,
    r: 17, hp: 640, contact: 15, roll: 17, dashDmg: 15, staggerAt: 99999, weak: ['fire'], resist: ['frost'], gold: [58, 68], drop: 1, colors: C.kiwi,
    patterns: ['roll', 'dash'], phase2: ['summon'], minion: 'kiwi', mods: ['swift'] },
  captain_yoru: { name: 'Captain Yoru', title: 'Eclipse of Wings', shape: 'blueberry', acc: 'kabuto', captain: true, boss: true, ai: 'captain', act: 2, flying: true,
    r: 14, hp: 540, contact: 14, seed: 11, staggerAt: 99999, weak: ['shock'], resist: ['frost'], gold: [60, 70], drop: 1, colors: C.blueberry,
    patterns: ['swoop', 'rain'], phase2: ['summon'], minion: 'blueberry', mods: ['swift'] },
  captain_sanmi: { name: 'Captain Sanmi', title: 'The Bitter End', shape: 'lemon', acc: 'crown', captain: true, boss: true, ai: 'captain', act: 2,
    r: 17, hp: 680, contact: 15, acid: 13, spike: 12, seed: 11, hopDmg: 14, staggerAt: 99999, weak: ['frost'], resist: ['shock'], gold: [62, 72], drop: 1, colors: C.lemon,
    patterns: ['acid', 'spikeburst', 'hop'], phase2: ['rain'], minion: 'lemon', mods: ['armoured'] },
  durian_daimyo: { name: 'Durian Daimyo', title: 'Lord of the Rotting Deep', shape: 'durian', acc: 'daimyo', captain: true, boss: true, actBoss: true, ai: 'daimyo', act: 2,
    r: 26, hp: 1250, contact: 17, spike: 13, slam: 17, acid: 12, staggerAt: 99999, weak: ['fire'], resist: ['frost', 'blight'], gold: [160, 200], drop: 1, colors: C.rotDurian,
    plates: 2, minion: 'durian',
    lore: 'Rules the caverns from a throne of rot. Its blight pools drain you; parries crack its husk.' },

  // Act 3 Captains
  captain_togarashi: { name: 'Captain Togarashi', title: 'The Red Wind', shape: 'chili', acc: 'headband', captain: true, boss: true, ai: 'captain', act: 3,
    r: 15, hp: 720, contact: 15, dashDmg: 16, seed: 11, staggerAt: 99999, weak: ['frost'], resist: ['fire'], gold: [70, 80], drop: 1, colors: C.chili,
    patterns: ['firedash', 'dash'], phase2: ['summon'], minion: 'chili', mods: ['swift'] },
  captain_zakuro: { name: 'Captain Zakuro', title: 'The Thousand Seeds', shape: 'pomegranate', acc: 'headband', captain: true, boss: true, ai: 'captain', act: 3,
    r: 17, hp: 740, contact: 15, bomb: 15, seed: 11, hopDmg: 15, staggerAt: 99999, weak: ['shock'], resist: ['fire'], gold: [72, 82], drop: 1, colors: C.pomegranate,
    patterns: ['bombs', 'hop'], phase2: ['rain'], minion: 'pomegranate', mods: [] },
  captain_doragon: { name: 'Captain Doragon', title: 'Ember Wings', shape: 'dragonfruit', acc: 'headband', captain: true, boss: true, ai: 'captain', act: 3, flying: true,
    r: 15, hp: 760, contact: 15, flame: 13, staggerAt: 99999, weak: ['frost'], resist: ['fire'], gold: [74, 84], drop: 1, colors: C.dragonfruit,
    patterns: ['firebreath', 'swoop'], phase2: ['summon'], minion: 'dragonfruit', mods: [] },
  captain_kazan: { name: 'Captain Kazan', title: 'The Living Volcano', shape: 'chili', acc: 'kabuto', captain: true, boss: true, ai: 'captain', act: 3,
    r: 16, hp: 800, contact: 16, dashDmg: 16, seed: 12, staggerAt: 99999, weak: ['frost'], resist: ['fire'], gold: [76, 86], drop: 1, colors: C.ember,
    patterns: ['firedash', 'spray'], phase2: ['rain'], minion: 'chili', mods: ['spiked'] },
  captain_hanabi: { name: 'Captain Hanabi', title: 'The Festival Fire', shape: 'pomegranate', acc: 'crown', captain: true, boss: true, ai: 'captain', act: 3,
    r: 17, hp: 820, contact: 15, bomb: 15, seed: 12, hopDmg: 15, staggerAt: 99999, weak: ['shock'], resist: ['fire'], gold: [140, 160], drop: 1, colors: C.pomegranate,
    patterns: ['bombs', 'spray', 'hop'], phase2: ['summon'], minion: 'pomegranate', mods: ['golden'] },
  captain_magma: { name: 'Captain Yogan-Suika', title: 'The Molten Wall', shape: 'watermelon', acc: 'kabuto', captain: true, boss: true, ai: 'captain', act: 3,
    r: 22, hp: 880, contact: 17, charge: 19, slam: 17, flame: 13, staggerAt: 99999, weak: ['frost'], resist: ['fire'], gold: [80, 90], drop: 1, colors: C.magma,
    patterns: ['charge', 'slam', 'roll'], phase2: ['firebreath'], minion: 'chili', mods: ['armoured'] },
  captain_hinode: { name: 'Captain Hinode', title: 'The Rising Sun', shape: 'dragonfruit', acc: 'crown', captain: true, boss: true, ai: 'captain', act: 3, flying: true,
    r: 16, hp: 700, contact: 16, flame: 14, seed: 12, staggerAt: 99999, weak: ['frost'], resist: ['fire'], gold: [82, 92], drop: 1, colors: C.dragonfruit,
    patterns: ['swoop', 'firebreath'], phase2: ['rain'], minion: 'dragonfruit', mods: [] },
  captain_yogan: { name: 'Captain Yogan', title: 'The Cinder Ball', shape: 'kiwi', acc: 'kabuto', captain: true, boss: true, ai: 'captain', act: 3,
    r: 17, hp: 900, contact: 17, roll: 18, dashDmg: 16, bomb: 15, staggerAt: 99999, weak: ['frost'], resist: ['fire'], gold: [84, 94], drop: 1, colors: C.ember,
    patterns: ['roll', 'firedash'], phase2: ['bombs'], minion: 'chili', mods: [] },
  captain_enma: { name: 'Captain Enma', title: 'Judge of the Embers', shape: 'chili', acc: 'kabuto', captain: true, boss: true, ai: 'captain', act: 3,
    r: 16, hp: 940, contact: 17, dashDmg: 17, seed: 12, staggerAt: 99999, weak: ['frost'], resist: ['fire'], gold: [86, 96], drop: 1, colors: C.chili,
    patterns: ['firedash', 'dash', 'spray'], phase2: ['summon'], minion: 'chili', mods: ['swift', 'spiked'] },
  dragonfruit_wyrm: { name: 'Dragonfruit Wyrm', title: 'Heart of the Molten Lake', shape: 'dragonfruit', acc: 'wyrm', captain: true, boss: true, actBoss: true, ai: 'wyrm', act: 3, flying: true,
    r: 26, hp: 1550, contact: 18, flame: 15, bomb: 16, slam: 18, seed: 13, staggerAt: 99999, weak: ['frost'], resist: ['fire'], gold: [220, 260], drop: 1, colors: C.dragonfruit,
    minion: 'dragonfruit',
    lore: 'The blight took root in a sleeping wyrm. It soars, breathes fire, and in its last fury lands to fight on foot.' },
});

// ---------------- Act 4: Frost Peaks / Act 5: Storm Coast / Act 6: Rotten Grove (M6) ----------------
const C2 = {
  plum: { body: '#6a3a8a', dark: '#3a1a5a', light: '#c8d8ff', flesh: '#f0c040', seed: '#7a4a1a', leaf: '#5a8a3a' },
  star: { body: '#f2d23a', dark: '#b0901a', light: '#fff6a0', flesh: '#fff2b0', seed: '#c8a040', leaf: '#7a9a2a' },
  pear: { body: '#e8f0d8', dark: '#a8b898', light: '#ffffff', flesh: '#fffbe8', seed: '#6a4a2a', leaf: '#7a5a3a' },
  mango: { body: '#f2a02a', dark: '#c0601a', light: '#ffd86a', flesh: '#ffc040', seed: '#e8d8a0', leaf: '#3f8a2a' },
  jack: { body: '#9aa83a', dark: '#5a6a1a', light: '#d0d86a', flesh: '#ffd84a', seed: '#c8a060', leaf: '#5a6a1a' },
  passion: { body: '#6a2a5a', dark: '#3a1030', light: '#a85a90', flesh: '#ffd030', seed: '#1d1b22', leaf: '#5a8a3a' },
  fig: { body: '#5a3a5a', dark: '#2e1a2e', light: '#8a5a8a', flesh: '#c0405a', seed: '#f0d8b0', leaf: '#9b6bd6' },
  bCoco: { body: '#4a3a4a', dark: '#2a1a2a', light: '#7a5a7a', flesh: '#d8c8e0', seed: '#9b6bd6', leaf: '#9b6bd6' },
  bMelon: { body: '#3a5a3a', dark: '#1a3a24', light: '#6a8a5a', flesh: '#9b6bd6', seed: '#1d1b22', leaf: '#c8a0f0' },
  bGrape: { body: '#4a2a5a', dark: '#2a1a3a', light: '#8a5aa8', flesh: '#a8d070', seed: '#4a6a2a', leaf: '#9b6bd6' },
  frostMelon: { body: '#7ab8d8', dark: '#3a7aa0', light: '#d8f0ff', flesh: '#f0f8ff', seed: '#2a3a5a', leaf: '#ffffff' },
  oni: { body: '#c83a2a', dark: '#7a1a14', light: '#ff7a5a', flesh: '#ffd84a', seed: '#3a2a1a', leaf: '#f2c230' },
  heart: { body: '#6a1a3a', dark: '#3a0a1e', light: '#a83a6a', flesh: '#ff3a6a', seed: '#1d1b22', leaf: '#9b6bd6' },
  stormStar: { body: '#8ad8f2', dark: '#3a8ab0', light: '#e8fbff', flesh: '#fff2b0', seed: '#3a5a8a', leaf: '#2a5a8a' },
};
const cap = (o) => ({ captain: true, boss: true, ai: 'captain', staggerAt: 99999, drop: 1, ...o });
Object.assign(FRUITS, {
  plum: { name: 'Frozen Plum', shape: 'plum', act: 4, r: 7, hp: 46, contact: 11, roll: 13, iceShell: 30, weak: ['fire'], resist: ['frost'], gold: [4, 6], drop: 0.08, colors: C2.plum,
    lore: 'Wears a shell of ice that shrugs off cuts. Fire or one heavy blow cracks it.' },
  starfruit: { name: 'Starfruit Shuriken', shape: 'starfruit', act: 4, r: 7, hp: 38, contact: 9, star: 11, weak: ['shock'], resist: ['frost'], gold: [4, 6], drop: 0.08, colors: C2.star,
    lore: 'A ninja of the peaks. Keeps its distance and throws its own points. Parry them back.' },
  snowpear: { name: 'Snow Pear Yeti', shape: 'pear', act: 4, r: 11, hp: 120, contact: 13, slam: 15, snowball: 13, armor: 0.2, staggerAt: 20, weak: ['fire'], resist: ['frost'], gold: [7, 10], drop: 0.15, colors: C2.pear,
    lore: 'A shaggy brute that rolls snowballs down the slopes and slams the ice.' },
  mango: { name: 'Thunder Mango', shape: 'mango', act: 5, r: 8, hp: 50, contact: 11, bolt: 14, weak: ['frost'], resist: ['shock'], gold: [5, 7], drop: 0.09, colors: C2.mango,
    lore: 'Calls lightning down where you stand. Watch for the crackle and step aside.' },
  jackfruit: { name: 'Jackfruit Juggernaut', shape: 'jackfruit', ai: 'watermelon', act: 5, r: 12, hp: 160, contact: 14, charge: 17, armor: 0.3, staggerAt: 22, weak: ['fire'], resist: ['shock'], gold: [8, 11], drop: 0.16, colors: C2.jack, mods: ['spiked'],
    lore: 'Huge, spiny and armoured. Dodge the charge; it dizzies itself on walls.' },
  passionfruit: { name: 'Passionfruit Mage', shape: 'passionfruit', act: 5, r: 7, hp: 40, contact: 8, seed: 9, flying: true, weak: ['fire'], resist: ['shock'], gold: [5, 8], drop: 0.1, colors: C2.passion,
    lore: 'Floats behind the line and wraps its allies in bubbles. Pop the mage first.' },
  fig: { name: 'Rotten Fig', shape: 'fig', act: 6, r: 8, hp: 56, contact: 12, acid: 12, weak: ['fire'], resist: ['blight'], gold: [6, 8], drop: 0.1, colors: C2.fig,
    lore: 'Oozes blight. Everywhere it walks, the fog thickens.' },
  blight_coconut: { name: 'Blighted Coconut', shape: 'coconut', ai: 'coconut', act: 6, r: 8, hp: 70, contact: 12, bash: 15, shield: true, weak: ['fire'], resist: ['shock', 'blight'], gold: [6, 8], drop: 0.1, colors: C2.bCoco, mods: ['spiked'],
    lore: 'A knight lost to the rot: shield and spines both. Get behind it.' },
  blight_melon: { name: 'Blighted Watermelon', shape: 'watermelon', ai: 'watermelon', act: 6, r: 11, hp: 150, contact: 14, charge: 18, armor: 0.3, staggerAt: 22, weak: ['fire'], resist: ['blight'], gold: [9, 12], drop: 0.16, colors: C2.bMelon, mods: ['regen'],
    lore: 'Armoured, furious and healing. Keep the pressure on.' },
  blight_grape: { name: 'Blighted Grape', shape: 'grape', ai: 'grape', act: 6, r: 8, hp: 48, contact: 10, weak: ['fire'], resist: ['blight'], gold: [4, 6], drop: 0.08, colors: C2.bGrape, splits: 'grape_mini', deathPool: true,
    lore: 'Bursts into loose grapes and leaves a puddle of rot behind.' },

  // Act 4 Captains (4-5 is the second rival duel)
  captain_sumomo: cap({ name: 'Captain Sumomo', title: 'The Frozen Stone', shape: 'plum', acc: 'headband', act: 4, r: 15, hp: 960, contact: 16, roll: 17, hopDmg: 16, icicle: 14, iceShell: 120, weak: ['fire'], resist: ['frost'], gold: [90, 100], colors: C2.plum,
    patterns: ['roll', 'icicles'], phase2: ['summon'], minion: 'plum', mods: [] }),
  captain_hoshi: cap({ name: 'Captain Hoshi', title: 'Seven Points', shape: 'starfruit', acc: 'headband', act: 4, r: 15, hp: 940, contact: 15, star: 13, hopDmg: 15, icicle: 13, weak: ['shock'], resist: ['frost'], gold: [90, 100], colors: C2.star,
    patterns: ['shuriken', 'hop'], phase2: ['icicles'], minion: 'starfruit', mods: ['swift'] }),
  captain_yuki: cap({ name: 'Captain Yuki', title: 'The Avalanche', shape: 'pear', acc: 'headband', act: 4, r: 20, hp: 1040, contact: 17, snowball: 15, slam: 17, charge: 18, weak: ['fire'], resist: ['frost'], gold: [92, 102], colors: C2.pear, armor: 0.1,
    patterns: ['snowball', 'slam'], phase2: ['charge'], minion: 'plum', mods: [] }),
  captain_shimo: cap({ name: 'Captain Shimo', title: 'Frostbite', shape: 'plum', acc: 'kabuto', act: 4, r: 16, hp: 1020, contact: 16, roll: 17, hopDmg: 16, icicle: 14, seed: 12, iceShell: 140, weak: ['fire'], resist: ['frost'], gold: [94, 104], colors: C2.plum,
    patterns: ['icicles', 'roll', 'hop'], phase2: ['spray'], minion: 'plum', mods: ['armoured'] }),
  rival_kage2: cap({ name: 'Kage, Frost Stance', title: 'Blade of the Other Road', shape: 'apple', npc: 'rival', ai: 'rival2', act: 4, r: 11, hp: 1050, contact: 14, wave: 15, dashDmg: 17, icicle: 14, weak: [], resist: [], gold: [120, 140], colors: C.apple,
    lore: 'Kage again, colder and faster. The counter stance is still there; so is the opening after it.' }),
  captain_ginga: cap({ name: 'Captain Ginga', title: 'The Galaxy', shape: 'starfruit', acc: 'crown', act: 4, r: 16, hp: 1000, contact: 16, star: 14, icicle: 14, weak: ['shock'], resist: ['frost'], gold: [180, 200], colors: C2.stormStar,
    patterns: ['shuriken', 'icicles'], phase2: ['summon'], minion: 'starfruit', mods: ['golden'] }),
  captain_fubuki: cap({ name: 'Captain Fubuki', title: 'The Blizzard', shape: 'pear', acc: 'kabuto', act: 4, r: 21, hp: 1120, contact: 18, snowball: 16, slam: 18, charge: 19, icicle: 15, weak: ['fire'], resist: ['frost'], gold: [100, 110], colors: C2.pear, armor: 0.1,
    patterns: ['snowball', 'charge', 'slam'], phase2: ['icicles'], minion: 'plum', mods: ['armoured'] }),
  captain_tsurara: cap({ name: 'Captain Tsurara', title: 'Icicle Crown', shape: 'plum', acc: 'crown', act: 4, r: 16, hp: 1080, contact: 17, roll: 18, icicle: 15, seed: 12, iceShell: 140, weak: ['fire'], resist: ['frost'], gold: [102, 112], colors: C2.plum,
    patterns: ['icicles', 'spray', 'roll'], phase2: ['summon'], minion: 'plum', mods: ['swift'] }),
  captain_kyokko: cap({ name: 'Captain Kyokko', title: 'Aurora', shape: 'starfruit', acc: 'kabuto', act: 4, r: 16, hp: 1100, contact: 17, star: 15, hopDmg: 16, seed: 12, icicle: 15, weak: ['shock'], resist: ['frost'], gold: [104, 114], colors: C2.stormStar,
    patterns: ['shuriken', 'hop', 'spray'], phase2: ['icicles'], minion: 'starfruit', mods: ['regen'] }),
  frost_matriarch: cap({ name: 'Frost Melon Matriarch', title: 'Queen of the White Peaks', shape: 'watermelon', acc: 'tiara', actBoss: true, ai: 'matriarch', act: 4,
    r: 26, hp: 1900, contact: 18, charge: 19, slam: 18, snowball: 16, icicle: 16, seed: 13, weak: ['fire'], resist: ['frost'], gold: [260, 300], colors: C2.frostMelon,
    plates: 3, minion: 'plum',
    lore: 'Sleeps under the snowfields in a shell of blue ice. Crack it with parries; when it shatters, the blizzard comes.' }),

  // Act 5 Captains
  captain_inazuma: cap({ name: 'Captain Inazuma', title: 'The First Flash', shape: 'mango', acc: 'headband', act: 5, r: 16, hp: 1160, contact: 17, bolt: 16, hopDmg: 17, weak: ['frost'], resist: ['shock'], gold: [110, 120], colors: C2.mango,
    patterns: ['bolt', 'hop'], phase2: ['summon'], minion: 'mango', mods: [] }),
  captain_jaku: cap({ name: 'Captain Jaku', title: 'The Spiked Wall', shape: 'jackfruit', acc: 'headband', act: 5, r: 21, hp: 1240, contact: 19, charge: 19, slam: 18, seed: 13, weak: ['fire'], resist: ['shock'], gold: [112, 122], colors: C2.jack, armor: 0.1,
    patterns: ['charge', 'slam'], phase2: ['spray'], minion: 'mango', mods: ['armoured'] }),
  captain_tokei: cap({ name: 'Captain Tokei', title: 'The Bubble Sage', shape: 'passionfruit', acc: 'hat', act: 5, r: 14, hp: 1100, contact: 16, seed: 13, bolt: 15, flying: true, weak: ['fire'], resist: ['shock'], gold: [114, 124], colors: C2.passion,
    patterns: ['bubble', 'spray'], phase2: ['bolt'], minion: 'passionfruit', mods: [] }),
  captain_raijin: cap({ name: 'Captain Raijin', title: 'Drummer of the Storm', shape: 'mango', acc: 'kabuto', act: 5, r: 16, hp: 1200, contact: 18, bolt: 17, dashDmg: 18, hopDmg: 17, seed: 13, weak: ['frost'], resist: ['shock'], gold: [116, 126], colors: C2.mango,
    patterns: ['bolt', 'dash', 'hop'], phase2: ['rain'], minion: 'mango', mods: ['swift'] }),
  captain_arashi: cap({ name: 'Captain Arashi', title: 'The Gale', shape: 'jackfruit', acc: 'kabuto', act: 5, r: 21, hp: 1300, contact: 19, charge: 20, slam: 19, bolt: 16, weak: ['fire'], resist: ['shock'], gold: [118, 128], colors: C2.jack, armor: 0.1,
    patterns: ['charge', 'bolt', 'slam'], phase2: ['summon'], minion: 'jackfruit', mods: [] }),
  captain_kaminari: cap({ name: 'Captain Kaminari', title: 'The Golden Thunder', shape: 'mango', acc: 'crown', act: 5, r: 17, hp: 1240, contact: 18, bolt: 17, seed: 13, weak: ['frost'], resist: ['shock'], gold: [220, 240], colors: C.gold,
    patterns: ['bolt', 'spray'], phase2: ['summon'], minion: 'mango', mods: ['golden'] }),
  captain_mahou: cap({ name: 'Captain Mahou', title: 'The Storm Witch', shape: 'passionfruit', acc: 'hat', act: 5, r: 15, hp: 1080, contact: 17, seed: 14, bolt: 17, flying: true, weak: ['fire'], resist: ['shock'], gold: [122, 132], colors: C2.passion,
    patterns: ['bubble', 'bolt', 'spray'], phase2: ['summon'], minion: 'passionfruit' }),
  captain_ikazuchi: cap({ name: 'Captain Ikazuchi', title: 'The Rolling Storm', shape: 'jackfruit', acc: 'crown', act: 5, r: 21, hp: 1340, contact: 20, charge: 20, roll: 20, slam: 19, bolt: 17, weak: ['fire'], resist: ['shock'], gold: [124, 134], colors: C2.jack, armor: 0.1,
    patterns: ['charge', 'roll', 'slam'], phase2: ['bolt'], minion: 'jackfruit', mods: ['spiked'] }),
  captain_fujin: cap({ name: 'Captain Fujin', title: 'Keeper of the Winds', shape: 'mango', acc: 'kabuto', act: 5, r: 17, hp: 1320, contact: 19, bolt: 18, dashDmg: 19, seed: 14, weak: ['frost'], resist: ['shock'], gold: [126, 136], colors: C2.oni,
    patterns: ['bolt', 'dash', 'spray'], phase2: ['rain', 'summon'], minion: 'mango', mods: ['swift'] }),
  thunder_oni: cap({ name: 'Thunder Jackfruit Oni', title: 'Demon of the Storm Coast', shape: 'jackfruit', acc: 'oni', actBoss: true, ai: 'oni', act: 5,
    r: 27, hp: 2200, contact: 20, charge: 20, slam: 20, bolt: 18, seed: 14, roll: 20, weak: ['frost'], resist: ['shock'], gold: [300, 340], colors: C2.oni,
    plates: 2, minion: 'mango',
    lore: 'An oni of thunder and spines that beats the storm like a drum. Its lightning falls in lines; read them.' }),

  // Act 6 Captains (6-5 is the final rival duel)
  captain_ichijiku: cap({ name: 'Captain Ichijiku', title: 'The First Rot', shape: 'fig', acc: 'headband', act: 6, r: 16, hp: 1360, contact: 19, acid: 15, hopDmg: 18, weak: ['fire'], resist: ['blight'], gold: [130, 140], colors: C2.fig,
    patterns: ['blightwave', 'hop'], phase2: ['summon'], minion: 'fig', mods: [] }),
  captain_kusare: cap({ name: 'Captain Kusare', title: 'The Spined Husk', shape: 'coconut', acc: 'kabuto', act: 6, r: 16, hp: 1400, contact: 19, bash: 19, charge: 19, acid: 15, weak: ['fire'], resist: ['shock', 'blight'], gold: [132, 142], colors: C2.bCoco, shield: true,
    patterns: ['shieldbash', 'charge'], phase2: ['blightwave'], minion: 'blight_coconut', mods: ['shielded', 'spiked'] }),
  captain_kabi: cap({ name: 'Captain Kabi', title: 'The Mould', shape: 'grape', acc: 'headband', act: 6, r: 18, hp: 1380, contact: 18, seed: 15, hopDmg: 17, weak: ['fire'], resist: ['blight'], gold: [134, 144], colors: C2.bGrape,
    patterns: ['spray', 'rain', 'hop'], phase2: ['summon'], minion: 'blight_grape', mods: [] }),
  captain_noroi: cap({ name: 'Captain Noroi', title: 'The Curse', shape: 'watermelon', acc: 'kabuto', act: 6, r: 22, hp: 1460, contact: 20, charge: 20, slam: 20, acid: 15, weak: ['fire'], resist: ['blight'], gold: [136, 146], colors: C2.bMelon, armor: 0.1,
    patterns: ['charge', 'slam', 'blightwave'], phase2: ['summon'], minion: 'fig', mods: ['regen'] }),
  rival_kage3: cap({ name: 'Kage, Last Stand', title: 'Blade of the Other Road', shape: 'apple', npc: 'rival', ai: 'rival3', act: 6, r: 11, hp: 1500, contact: 16, wave: 17, dashDmg: 19, bolt: 16, weak: [], resist: [], gold: [180, 200], colors: C.apple,
    lore: 'The last duel. Kage holds nothing back: blinks, waves and lightning. Win, and the rival becomes a friend.' }),
  captain_yami: cap({ name: 'Captain Yami', title: 'The Dark Seed', shape: 'fig', acc: 'kabuto', act: 6, r: 17, hp: 1440, contact: 20, acid: 16, seed: 15, hopDmg: 18, bolt: 17, weak: ['fire'], resist: ['blight'], gold: [140, 150], colors: C2.fig,
    patterns: ['blightwave', 'spray', 'hop'], phase2: ['bolt'], minion: 'fig', mods: [] }),
  captain_kegare: cap({ name: 'Captain Kegare', title: 'The Stain', shape: 'passionfruit', acc: 'hat', act: 6, r: 15, hp: 1400, contact: 19, seed: 15, acid: 16, flying: true, weak: ['fire'], resist: ['blight'], gold: [142, 152], colors: C2.heart,
    patterns: ['bubble', 'blightwave'], phase2: ['summon'], minion: 'fig', mods: [] }),
  captain_shinigami: cap({ name: 'Captain Shinigami', title: 'The Reaper', shape: 'watermelon', acc: 'kabuto', act: 6, r: 22, hp: 1520, contact: 21, charge: 21, roll: 21, acid: 16, icicle: 16, weak: ['fire'], resist: ['blight'], gold: [144, 154], colors: C2.bMelon, armor: 0.1,
    patterns: ['charge', 'roll', 'blightwave'], phase2: ['icicles'], minion: 'blight_melon', mods: ['armoured'] }),
  captain_akuma: cap({ name: 'Captain Akuma', title: 'The Blight Lord', shape: 'fig', acc: 'crown', act: 6, r: 18, hp: 1560, contact: 21, acid: 17, dashDmg: 20, seed: 16, bolt: 18, weak: ['fire'], resist: ['blight'], gold: [146, 156], colors: C2.heart,
    patterns: ['blightwave', 'firedash', 'spray'], phase2: ['bolt', 'summon'], minion: 'fig', mods: ['swift', 'spiked'] }),
  rotten_heart: cap({ name: 'The Rotten Heart', title: 'Source of the Blight', shape: 'heart', acc: null, actBoss: true, ai: 'heart', act: 6, immovable: true,
    r: 30, hp: 2800, contact: 20, acid: 17, seed: 15, bolt: 19, tendril: 20, weak: ['fire'], resist: ['blight', 'frost'], gold: [500, 600], colors: C2.heart,
    minion: 'fig',
    lore: 'Where the blight began: a heart of rot beneath the oldest tree. It cannot move, so everything else moves for it.' }),
});

// The twenty Captains of the longer Acts 1-4 (M9), in level order x-10 to x-14.
const HITS = {
  1: { contact: 13, hopDmg: 14, dashDmg: 15, seed: 10, peel: 13, bash: 16, charge: 18, slam: 16, roll: 16 },
  2: { contact: 15, hopDmg: 14, seed: 11, acid: 13, spike: 12, charge: 17, slam: 16, roll: 17, bash: 16 },
  3: { contact: 17, hopDmg: 15, dashDmg: 17, seed: 12, bomb: 16, flame: 14, charge: 19, slam: 18, roll: 18 },
  4: { contact: 17, hopDmg: 16, seed: 12, star: 15, snowball: 16, icicle: 15, charge: 19, slam: 18, roll: 18, bash: 18 },
};
const cap9 = (act, r, hp, name, title, shape, acc, colors, patterns, phase2, minion, mods = []) => cap({
  name: 'Captain ' + name, title, shape, acc, act, r, hp, ...HITS[act], colors, patterns, phase2, minion, mods,
  weak: act === 1 ? ['shock'] : act === 2 || act === 3 ? ['frost'] : ['fire'], resist: act === 4 ? ['frost'] : act === 3 ? ['fire'] : [], gold: [act * 20 + 28, act * 20 + 38],
});
const BLACK = { body: '#2a2632', dark: '#121018', light: '#8a7ab8', flesh: '#ff6a3a', seed: '#1d1b22', leaf: '#5a4a7a' };
const ASH = { body: '#8a8280', dark: '#4e4848', light: '#d8d0c8', flesh: '#ff8a4a', seed: '#2a2626', leaf: '#5e5654' };
const CRYSTAL = { body: '#6ac8e8', dark: '#2a6a9a', light: '#e0fbff', flesh: '#d8b0ff', seed: '#3a4a8a', leaf: '#b07aff' };
Object.assign(FRUITS, {
  captain_hotaru: cap9(1, 16, 440, 'Hotaru', 'The Marsh Light', 'grape', 'headband', C.gold, ['spray', 'hop'], ['rain'], 'cherry'),
  captain_fusha: cap9(1, 16, 460, 'Fusha', 'The Turning Blade', 'banana', 'kabuto', C.banana, ['boomerang', 'dash', 'hop'], ['rain'], 'banana', ['swift']),
  captain_take: cap9(1, 16, 480, 'Take', 'The Canopy', 'coconut', 'headband', C.melon, ['hop', 'spray', 'shieldbash'], ['summon'], 'grape_mini'),
  captain_inaho: cap9(1, 21, 510, 'Inaho', 'The Harvest', 'watermelon', 'crown', C.gold, ['roll', 'charge', 'slam'], ['summon'], 'apple'),
  captain_yagura: cap9(1, 20, 560, 'Yagura', 'The Siege Tower', 'coconut', 'kabuto', C.coconut, ['charge', 'slam', 'spray'], ['summon'], 'coconut', ['armoured']),
  captain_nagare: cap9(2, 17, 690, 'Nagare', 'The Undertow', 'lemon', 'headband', C2.stormStar, ['acid', 'roll'], ['rain'], 'lemon', ['swift']),
  captain_kane: cap9(2, 17, 705, 'Kane', 'The Tolling Crown', 'pineapple', 'crown', C.pineapple, ['spray', 'spikeburst', 'hop'], ['rain'], 'blueberry'),
  captain_hone: cap9(2, 19, 720, 'Hone', 'The Old Bones', 'durian', 'headband', C2.pear, ['spikeburst', 'slam', 'hop'], ['summon'], 'blueberry'),
  captain_suisho: cap9(2, 17, 740, 'Suisho', 'The Facet', 'pineapple', 'kabuto', CRYSTAL, ['spray', 'rain', 'hop'], ['spikeburst'], 'pineapple', ['armoured']),
  captain_heishi: cap9(2, 19, 760, 'Heishi', 'Master of the Barracks', 'durian', 'kabuto', C.durian, ['charge', 'spikeburst', 'slam'], ['summon'], 'coconut'),
  captain_kokuyo: cap9(3, 16, 950, 'Kokuyo', 'The Black Edge', 'chili', 'kabuto', BLACK, ['dash', 'firedash', 'spray'], ['rain'], 'chili', ['swift']),
  captain_yuge: cap9(3, 18, 970, 'Yuge', 'The Boiler', 'kiwi', 'crown', C.ember, ['roll', 'bombs'], ['firebreath'], 'kiwi'),
  captain_hai: cap9(3, 17, 990, 'Hai', 'What the Fire Left', 'pomegranate', 'kabuto', ASH, ['bombs', 'rain', 'hop'], ['summon'], 'pomegranate', ['regen']),
  captain_sansho: cap9(3, 17, 1010, 'Sansho', 'The Salamander', 'chili', 'crown', C.chili, ['firedash', 'firebreath'], ['summon'], 'chili'),
  captain_kako: cap9(3, 22, 1040, 'Kako', 'The Caldera', 'watermelon', 'crown', C.magma, ['charge', 'slam', 'bombs'], ['firebreath'], 'chili', ['armoured']),
  captain_hyobaku: cap9(4, 17, 1110, 'Hyobaku', 'The Still Water', 'plum', 'headband', C2.plum, ['icicles', 'roll', 'slam'], ['rain'], 'plum'),
  captain_sori: cap9(4, 20, 1130, 'Sori', 'The Runner', 'pear', 'headband', C2.pear, ['roll', 'snowball', 'charge'], ['summon'], 'kiwi', ['swift']),
  captain_nadare: cap9(4, 22, 1150, 'Nadare', 'The White Wave', 'pear', 'crown', C2.pear, ['snowball', 'slam', 'charge'], ['icicles'], 'plum'),
  captain_hyojo: cap9(4, 18, 1170, 'Hyojo', 'Lord of the Ice Wall', 'coconut', 'kabuto', C2.frostMelon, ['charge', 'icicles', 'slam'], ['summon'], 'coconut', ['armoured']),
  captain_ryusei: cap9(4, 17, 1200, 'Ryusei', 'The Falling Star', 'starfruit', 'crown', C2.star, ['shuriken', 'spray', 'icicles'], ['summon'], 'starfruit', ['swift']),
});

// The Path of the Edge (M10): K-1 to K-20. Their health is as written here.
const MIST = { body: '#a8b8c8', dark: '#5a6a80', light: '#f0f8ff', flesh: '#f8f0e0', seed: '#3a4458', leaf: '#7a9aa8' };
const PAPER = { body: '#f0e4c8', dark: '#a08a68', light: '#ffffff', flesh: '#e84a3a', seed: '#2a2026', leaf: '#c83a3a' };
const INKY = { body: '#2c2a36', dark: '#121018', light: '#7a7890', flesh: '#f0ece0', seed: '#c83a3a', leaf: '#4a4658' };
const MOONLIT = { body: '#8a9ae0', dark: '#3a448a', light: '#e8ecff', flesh: '#fff4d0', seed: '#2a2a4a', leaf: '#c8b8ff' };
const capK = (r, hp, name, title, shape, acc, colors, patterns, phase2, minion, weak, resist = [], mods = [], more = {}) => cap({
  name: 'Captain ' + name, title, shape, acc, act: 7, r, hp, contact: 21, hopDmg: 19, dashDmg: 20, seed: 16, peel: 19, bash: 21, charge: 21, slam: 20, roll: 21, acid: 17, spike: 17, bomb: 19, flame: 17, star: 17, snowball: 18, icicle: 17, bolt: 18,
  colors, patterns, phase2, minion, mods, weak: [weak], resist, gold: [160, 176], ...more,
});
Object.assign(FRUITS, {
  captain_kasumi: capK(17, 5200, 'Kasumi', 'The Morning Mist', 'fig', 'hat', MIST, ['blink', 'spray', 'hop'], ['rain'], 'fig', 'fire'),
  captain_hashi: capK(19, 5260, 'Hashi', 'The Last Plank', 'coconut', 'kabuto', C.coconut, ['charge', 'shieldbash', 'slam'], ['summon'], 'coconut', 'fire', ['shock'], ['armoured']),
  captain_chochin: capK(16, 5220, 'Chochin', 'The Paper Flame', 'pineapple', 'crown', PAPER, ['bombs', 'spray', 'hop'], ['firebreath'], 'chili', 'frost', ['fire']),
  captain_sendo: capK(18, 5320, 'Sendo', 'Master of the Barge', 'lemon', 'kabuto', C2.stormStar, ['acid', 'roll', 'dash'], ['bolt'], 'lemon', 'fire', ['shock'], ['swift']),
  captain_kaze: capK(17, 5380, 'Kaze', 'The Bending Reed', 'mango', 'headband', C.melon, ['dash', 'boomerang', 'bolt'], ['rain'], 'mango', 'frost', ['shock'], ['swift']),
  captain_butai: capK(18, 5440, 'Butai', 'The Burning Actor', 'pomegranate', 'crown', C.pomegranate, ['firedash', 'bombs', 'firebreath'], ['summon'], 'pomegranate', 'frost', ['fire']),
  captain_kobo: capK(21, 5500, 'Kobo', 'The Mine Shaker', 'jackfruit', 'kabuto', C2.jack, ['slam', 'charge', 'spikeburst'], ['bombs'], 'durian', 'fire', [], ['armoured'], { armor: 0.1 }),
  captain_karasu: capK(15, 5000, 'Karasu', 'The Crow', 'passionfruit', 'hat', BLACK, ['swoop', 'shuriken', 'spray'], ['summon'], 'blueberry', 'fire', ['blight'], ['swift'], { flying: true }),
  captain_karakuri: capK(20, 5560, 'Karakuri', 'The Wound Spring', 'durian', 'crown', C.gold, ['roll', 'spikeburst', 'slam'], ['charge'], 'kiwi', 'shock', [], ['armoured']),
  twin_shoguns: cap({ name: 'The Twin Shoguns', title: 'Sun and Moon of the Castle', shape: 'watermelon', acc: 'shogun', actBoss: true, ai: 'twins', act: 7, r: 21, hp: 14500, contact: 20, charge: 20, slam: 19, roll: 20, wave: 18, dashDmg: 20, seed: 15, weak: ['frost'], resist: ['fire'], gold: [460, 520], colors: C.ember, twin: 'twin_moon',
    lore: 'Two brothers with one life between them. Hurt either one and both feel it. They take turns, until they stop taking turns.' }),
  twin_moon: cap({ name: 'The Moon Shogun', title: 'One of Two', shape: 'watermelon', acc: 'shogun', ai: 'twins', act: 7, r: 21, hp: 14500, contact: 20, charge: 20, slam: 19, star: 16, wave: 18, dashDmg: 20, icicle: 16, weak: ['fire'], resist: ['frost'], gold: [0, 1], colors: MOONLIT, pedia: false }),
  captain_ichiba: capK(17, 5600, 'Ichiba', 'The Drowned Merchant', 'banana', 'hat', MIST, ['boomerang', 'acid', 'hop'], ['bubble'], 'lemon', 'shock'),
  captain_tako: capK(16, 5200, 'Tako', 'The Cut String', 'dragonfruit', 'headband', PAPER, ['swoop', 'bombs', 'shuriken'], ['rain'], 'starfruit', 'shock', [], ['swift'], { flying: true }),
  captain_haguruma: capK(20, 5660, 'Haguruma', 'The Grinding Wheel', 'starfruit', 'crown', ASH, ['roll', 'shuriken', 'charge'], ['spikeburst'], 'starfruit', 'fire', ['frost'], ['spiked']),
  captain_kagami: capK(18, 5720, 'Kagami', 'The Still Lake', 'plum', 'tiara', CRYSTAL, ['icicles', 'blink', 'slam'], ['snowball'], 'plum', 'fire', ['frost'], [], { iceShell: 60 }),
  captain_torii: capK(21, 5780, 'Torii', 'Keeper of a Thousand Gates', 'pear', 'kabuto', C.apple, ['charge', 'slam', 'roll'], ['summon'], 'coconut', 'fire'),
  captain_sumi: capK(17, 5840, 'Sumi', 'The Wet Brush', 'grape', 'hat', INKY, ['blightwave', 'dash', 'spray'], ['blink'], 'blight_grape', 'fire', ['blight']),
  captain_yane: capK(17, 5900, 'Yane', 'The Roof Runner', 'cherry', 'headband', MOONLIT, ['dash', 'shuriken', 'hop'], ['blink'], 'starfruit', 'shock', [], ['swift']),
  captain_kakera: capK(19, 5960, 'Kakera', 'The Broken Sky', 'starfruit', 'tiara', CRYSTAL, ['icicles', 'shuriken', 'bolt'], ['stormline'], 'starfruit', 'fire', ['frost']),
  captain_yamabiko: capK(22, 6100, 'Yamabiko', 'The Answer', 'jackfruit', 'crown', C2.fig, ['stormline', 'charge', 'slam', 'blightwave'], ['icicles'], 'fig', 'fire', ['blight'], [], { armor: 0.1 }),
  mirror_ronin: cap({ name: 'The Mirror Ronin', title: 'Everything You Have Become', shape: 'apple', npc: 'rival', mirror: true, actBoss: true, ai: 'mirror', act: 7, r: 11, hp: 11800, contact: 16, wave: 18, dashDmg: 20, slam: 20, weak: [], resist: [], gold: [700, 800], colors: MOONLIT,
    lore: 'It stands where you stand and holds what you hold. It has your swords, your steps and your combos. It does not have your doubts.' }),
});

// The Path of the Falling Mountain (M11): the mace's captains.
const QUARRY = { body: '#c8b48c', dark: '#7a6848', light: '#fff0d0', flesh: '#ff9a4a', seed: '#3a2e24', leaf: '#8a7a5a' };
const BRONZE = { body: '#c88a3a', dark: '#6a4420', light: '#ffe0a0', flesh: '#ffcf4a', seed: '#2e2018', leaf: '#5a9a7a' };
const IRON = { body: '#7a8494', dark: '#3a4250', light: '#d8e4f0', flesh: '#ff7a2e', seed: '#1d1b22', leaf: '#a8583a' };
const KING = { body: '#8a6a54', dark: '#46342e', light: '#e8c8a0', flesh: '#ff6a3a', seed: '#241a18', leaf: '#5a8a4a' };
const capM = (...a) => ({ ...capK(...a), road: 'mace' });
Object.assign(FRUITS, {
  captain_ishikiri: capM(19, 5200, 'Ishikiri', 'First Cut of the Stone', 'coconut', 'headband', QUARRY, ['charge', 'slam', 'boulderToss'], ['summon'], 'coconut', 'fire', [], []),
  captain_tsurigane: capM(20, 5260, 'Tsurigane', 'The Unstruck Bell', 'pear', 'kabuto', BRONZE, ['slam', 'hop', 'shieldbash'], ['quake'], 'watermelon', 'shock', [], ['armoured']),
  captain_gake: capM(17, 5300, 'Gake', 'The Last Handhold', 'mango', 'headband', C2.stormStar, ['dash', 'boomerang', 'hop'], ['bolt'], 'mango', 'frost', ['shock'], ['swift']),
  captain_kumo: capM(18, 5340, 'Kumo', 'Shepherd of Clouds', 'pear', 'hat', MIST, ['snowball', 'hop', 'spray'], ['icicles'], 'snowpear', 'fire', ['frost'], []),
  captain_tateana: capM(20, 5400, 'Tateana', 'The Long Way Down', 'durian', 'kabuto', BLACK, ['charge', 'spikeburst', 'slam'], ['quake'], 'durian', 'frost', [], ['spiked']),
  captain_kyojin: capM(23, 5460, 'Kyojin', 'The Little Giant', 'watermelon', 'crown', C.melon, ['quake', 'charge', 'boulderToss'], ['roll'], 'fig', 'fire', [], []),
  captain_gojunoto: capM(18, 5500, 'Gojunoto', 'Keeper of Five Floors', 'cherry', 'kabuto', C.cherry, ['hop', 'shuriken', 'slam'], ['summon'], 'cherry', 'frost', [], ['swift']),
  captain_kusari: capM(18, 5540, 'Kusari', 'The Weakest Link', 'lemon', 'crown', ASH, ['boomerang', 'acid', 'charge'], ['bolt'], 'lemon', 'fire', ['shock'], []),
  captain_teibo: capM(21, 5600, 'Teibo', 'The Dam Keeper', 'coconut', 'hat', CRYSTAL, ['shieldbash', 'slam', 'quake'], ['bubble'], 'coconut', 'shock', ['frost'], ['armoured']),
  captain_iwa: capM(20, 5640, 'Iwa', 'The Boulder Who Floats', 'fig', 'headband', QUARRY, ['boulderToss', 'roll', 'hop'], ['quake'], 'fig', 'fire', [], []),
  captain_sakasa: capM(18, 5700, 'Sakasa', 'The Wrong Way Up', 'plum', 'tiara', CRYSTAL, ['blink', 'icicles', 'slam'], ['rain'], 'plum', 'fire', ['frost'], []),
  captain_tekkyu: capM(21, 5760, 'Tekkyu', 'The Iron Ball', 'starfruit', 'kabuto', IRON, ['roll', 'charge', 'quake'], ['spikeburst'], 'starfruit', 'shock', ['blight'], ['spiked']),
  captain_washi: capM(17, 3400, 'Washi', 'The Eagle', 'dragonfruit', 'crown', C.gold, ['swoop', 'bombs', 'shuriken'], ['rain'], 'dragonfruit', 'shock', [], ['swift'], { flying: true }),
  captain_kudo: capM(20, 5820, 'Kudo', 'What Lives in the Hollow', 'pomegranate', 'crown', C.magma, ['bombs', 'firebreath', 'slam'], ['quake'], 'chili', 'frost', ['fire'], []),
  captain_sekitei: capM(22, 5880, 'Sekitei', 'The Patient Stone', 'watermelon', 'hat', ASH, ['quake', 'boulderToss', 'slam'], ['roll'], 'coconut', 'fire', [], ['armoured']),
  captain_hashira: capM(21, 5940, 'Hashira', 'The Lightning Pillar', 'jackfruit', 'kabuto', C2.stormStar, ['stormline', 'bolt', 'slam'], ['quake'], 'mango', 'fire', ['shock'], []),
  captain_rakujo: capM(21, 6020, 'Rakujo', 'Lord of the Fallen Castle', 'coconut', 'shogun', INKY, ['charge', 'blightwave', 'boulderToss'], ['summon'], 'blight_coconut', 'fire', ['blight'], ['armoured']),
  captain_tencho: capM(20, 6100, 'Tencho', 'The Highest Cold', 'pear', 'crown', CRYSTAL, ['snowball', 'icicles', 'quake'], ['blink'], 'snowpear', 'fire', ['frost'], ['swift']),
  iron_durian: cap({ name: 'The Iron Durian', title: 'Cast in One Piece', shape: 'durian', acc: 'kabuto', actBoss: true, ai: 'iron', act: 7, road: 'mace', r: 25, hp: 12000, contact: 21, charge: 21, slam: 20, roll: 21, spike: 17, rock: 18, weak: ['shock'], resist: [], gold: [460, 520], colors: IRON,
    lore: 'Its shell was poured, not grown. Cuts ring on it like a bell. Only a mace that falls from four blocks or more puts a dent in it, and a dent is all you need.' }),
  mountain_king: cap({ name: 'The Mountain King', title: 'He Was Here Before the Road', shape: 'jackfruit', acc: 'crown', actBoss: true, ai: 'mountain', act: 7, road: 'mace', r: 27, hp: 18000, contact: 22, charge: 22, slam: 21, roll: 21, rock: 19, weak: ['fire'], resist: [], gold: [700, 800], colors: KING,
    lore: 'Each time he is hurt he climbs a floor, for he believes nothing can reach him there. When there is nowhere left to climb, he falls. Be above him.' }),
});

// The Path of Lightning (M12): the spear's captains, a lychee worth chasing
// (one a level), and two bosses you have to keep up with.
const PLAIN = { body: '#8ac86a', dark: '#3a6a34', light: '#d8f8b0', flesh: '#fff0c0', seed: '#5a4a2a', leaf: '#e8c04a' };
const SAND = { body: '#e8b878', dark: '#9a6a3a', light: '#fff0c8', flesh: '#ff9a6a', seed: '#5a3a24', leaf: '#c88a4a' };
const LYCHEE = { body: '#e8486a', dark: '#8a1a3a', light: '#ff9ab0', flesh: '#f8f4ff', seed: '#4a2a20', leaf: '#6ab04a' };
const SPARK = { body: '#f0d84a', dark: '#8a6a10', light: '#fffbd0', flesh: '#c8f0ff', seed: '#3a3a6a', leaf: '#7ae0ff' };
const BEAST = { body: '#5a6ad0', dark: '#262a6a', light: '#c8e8ff', flesh: '#fff3a6', seed: '#1a1a3a', leaf: '#ffe95c' };
const capS = (...a) => ({ ...capK(...a), road: 'spear' });
Object.assign(FRUITS, {
  lightning_lychee: { name: 'Lightning Lychee', shape: 'lychee', act: 7, road: 'spear', r: 7, hp: 24, contact: 0, weak: [], resist: ['shock'], gold: [8, 12], drop: 0, colors: LYCHEE, ai: 'lychee', gift: 'lightning',
    lore: 'It runs from everything, and nothing has ever caught it at a walk. Slice it, and for eight seconds you are as fast as it is.' },
  captain_nohara: capS(18, 5200, 'Nohara', 'The Open Field', 'kiwi', 'headband', PLAIN, ['charge', 'hop', 'spray'], ['summon'], 'kiwi', 'fire', [], ['swift']),
  captain_kyuryu: capS(18, 5260, 'Kyuryu', 'The White Water', 'lemon', 'hat', C2.stormStar, ['acid', 'dash', 'roll'], ['bubble'], 'lemon', 'shock', ['frost'], []),
  captain_matsu: capS(19, 5300, 'Matsu', 'The Straight Pine', 'pear', 'kabuto', CRYSTAL, ['snowball', 'charge', 'icicles'], ['slam'], 'snowpear', 'fire', ['frost'], []),
  captain_kyokoku: capS(20, 5360, 'Kyokoku', 'The Canyon Wall', 'durian', 'headband', QUARRY, ['roll', 'spikeburst', 'charge'], ['slam'], 'kiwi', 'frost', [], ['spiked']),
  captain_teichu: capS(18, 5400, 'Teichu', 'Warden of the Causeway', 'mango', 'kabuto', C2.stormStar, ['bolt', 'dash', 'boomerang'], ['stormline'], 'mango', 'frost', ['shock'], ['swift']),
  captain_kyaraban: capS(20, 5460, 'Kyaraban', 'Lord of the Wagons', 'pomegranate', 'crown', SAND, ['bombs', 'charge', 'hop'], ['summon'], 'chili', 'frost', ['fire'], ['golden']),
  captain_garasu: capS(18, 5500, 'Garasu', 'The Clear Edge', 'starfruit', 'tiara', CRYSTAL, ['shuriken', 'dash', 'icicles'], ['spikeburst'], 'starfruit', 'fire', ['frost'], []),
  captain_boso: capS(22, 5560, 'Boso', 'The One in Front', 'jackfruit', 'headband', C2.jack, ['roll', 'charge', 'slam'], ['roll'], 'jackfruit', 'frost', [], ['swift']),
  captain_tate: capS(20, 5620, 'Tate', 'A Hundred Shields', 'coconut', 'kabuto', IRON, ['shieldbash', 'charge', 'slam'], ['summon'], 'coconut', 'fire', ['shock'], ['shielded']),
  captain_shio: capS(18, 5680, 'Shio', 'The White Silence', 'plum', 'hat', MIST, ['snowball', 'dash', 'blink'], ['icicles'], 'plum', 'fire', ['frost'], []),
  captain_fuketsu: capS(18, 5720, 'Fuketsu', 'The Breathing Cave', 'fig', 'crown', ASH, ['spray', 'roll', 'boomerang'], ['rain'], 'kiwi', 'fire', ['blight'], ['swift']),
  captain_kujira: capS(23, 5780, 'Kujira', 'The Back of the Bay', 'watermelon', 'hat', CRYSTAL, ['slam', 'acid', 'roll'], ['bubble'], 'lemon', 'shock', ['frost'], []),
  captain_senro: capS(19, 5820, 'Senro', 'The Live Rail', 'starfruit', 'kabuto', SPARK, ['bolt', 'charge', 'shuriken'], ['stormline'], 'starfruit', 'frost', ['shock'], ['swift']),
  captain_sakyu: capS(19, 5880, 'Sakyu', 'The Walking Dune', 'fig', 'headband', SAND, ['hop', 'spray', 'firedash'], ['rain'], 'chili', 'frost', ['fire'], []),
  captain_yofuke: capS(18, 5940, 'Yofuke', 'The Last Runner', 'grape', 'headband', INKY, ['dash', 'blink', 'blightwave'], ['shuriken'], 'blight_grape', 'fire', ['blight'], ['swift']),
  captain_hikari: capS(19, 6000, 'Hikari', 'The Curtain of Light', 'pear', 'tiara', MOONLIT, ['icicles', 'shuriken', 'hop'], ['bolt'], 'snowpear', 'fire', ['frost'], []),
  captain_kumogakure: capS(17, 4300, 'Kumogakure', 'The Fifth Lane', 'dragonfruit', 'crown', C2.stormStar, ['swoop', 'bombs', 'spray'], ['bolt'], 'dragonfruit', 'shock', [], ['swift'], { flying: true }),
  captain_taifu: capS(21, 6100, 'Taifu', 'The Eye', 'passionfruit', 'crown', INKY, ['stormline', 'dash', 'slam'], ['bolt', 'rain'], 'mango', 'fire', ['shock'], ['swift']),
  pineapple_cavalry: cap({ name: 'The Pineapple Cavalry', title: 'It Only Takes One', shape: 'pineapple', acc: 'kabuto', actBoss: true, ai: 'cavalry', act: 7, road: 'spear', extra: 'mount', r: 23, hp: 8600, contact: 20, charge: 22, slam: 20, hopDmg: 20, spike: 17, minion: 'coconut', weak: ['frost'], resist: [], gold: [460, 520], colors: C.pineapple,
    lore: 'He charges behind a shield nobody has broken from the front. Nobody has met him at a full run with the spear levelled, either.' }),
  raiju: cap({ name: 'The Raiju', title: 'You Will Have to Run', shape: 'lychee', acc: 'storm', beast: true, extra: 'beast', actBoss: true, ai: 'raiju', act: 7, road: 'spear', r: 22, hp: 6800, contact: 21, dashDmg: 22, charge: 22, bolt: 18, weak: ['frost'], resist: ['shock'], gold: [700, 800], colors: BEAST,
    lore: 'It has run ahead of every storm since the first one. It does not fight you. It lets you try to keep up.' }),
});

// Final balance (M7): captains and act bosses scale with the gear a player has
// by then. The campaign sim (scripts/sim/campaign.mjs) shows blade damage of
// ~10 through Act 1, rising to ~17/20/23/29/31 at the start of Acts 2-6, plus
// crits, set bonuses and the awakening; base HP was tuned for starter gear.
export const BOSS_HP_SCALE = {
  1: { captain: 1, boss: 1 },
  2: { captain: 2.0, boss: 1.6 },
  3: { captain: 2.2, boss: 2.05 },
  4: { captain: 2.4, boss: 1.9 },
  5: { captain: 2.5, boss: 2.1 },
  6: { captain: 2.45, boss: 3.4 },
};
// Fruit hits scale by act too, so they keep pace with the health bars and
// armour a player has gained (hazards are not scaled).
export const ACT_DMG_SCALE = { 1: 1, 2: 1.35, 3: 2.0, 4: 2.55, 5: 2.8, 6: 3.6 };
for (const d of Object.values(FRUITS)) {
  const k = d.boss && BOSS_HP_SCALE[d.act];
  if (k) d.hp = Math.round(d.hp * (d.actBoss ? k.boss : k.captain) / 10) * 10;
}
// prompt_3: "a bit more health to enemies" (combos and quick draws hit harder).
export const ENEMY_HP_BONUS = { fruit: 1.25, boss: 1.15 };
for (const d of Object.values(FRUITS)) {
  // (Act 1's captains and boss are left as they were: it is the act that teaches)
  if (d.act === 7) continue; // the road after the ending is written at its final strength
  if (d.boss) { if ((d.act || 1) > 1) d.hp = Math.round((d.hp * ENEMY_HP_BONUS.boss) / 10) * 10; }
  else d.hp = Math.round(d.hp * ENEMY_HP_BONUS.fruit);
}

// No Captain has less health than the one before it in the act (the flying ones,
// which are harder to reach, may).
{
  const most = {};
  for (const d of Object.values(FRUITS)) {
    if (!d.captain || d.actBoss || d.flying) continue;
    const k = d.act + (d.road || '');
    d.hp = most[k] = Math.max(d.hp, most[k] || 0);
  }
}

export const CAPTAIN_IDS = Object.keys(FRUITS).filter((k) => FRUITS[k].captain);

// Elite modifiers for regular fruit (plan 3.3) and captains.
export const MODS = {
  swift: { name: 'Swift', speed: 1.3, windup: 0.75 },
  armoured: { name: 'Armoured', dr: 0.35 },
  golden: { name: 'Golden', goldMult: 3 },
  spiked: { name: 'Spiked', contactMult: 1.5 },
  regen: { name: 'Regenerating', regen: 0.004 },
  shielded: { name: 'Shielded' },
};
