// All equipment: 6 katana slots + 4 armour slots.
// stats keys: dmg reach el aspd parry armor res{} move jump cdr draw crit kb luck
// gold magnet stunRes kbRes contact dash iceGrip
// colors: p primary, s secondary, t trim (used by the procedural sprites; dyes
// replace the primary colour).
import { RARITY } from './rarity.js';

export const KATANA_SLOTS = ['blade', 'tsuba', 'tsuka', 'saya', 'kashira', 'charm'];
export const ARMOUR_SLOTS = ['head', 'body', 'legs', 'feet'];
export const SLOTS = [...KATANA_SLOTS, ...ARMOUR_SLOTS];
export const SLOT_NAMES = {
  blade: 'Blade', tsuba: 'Tsuba (guard)', tsuka: 'Tsuka (handle)', saya: 'Saya (sheath)', kashira: 'Kashira (pommel)',
  charm: 'Charm', head: 'Head', body: 'Body', legs: 'Legs', feet: 'Feet',
};

const list = [];
const I = (slot, id, name, rarity, stats, extra = {}) => list.push({ slot, id, name, rarity, stats, ...extra });

// ---------------- Blades ----------------
I('blade', 'iron_blade', 'Iron Blade', 'common', { dmg: 10, reach: 24 }, { colors: { p: '#c9d1db', s: '#f4f7fa', t: '#7d8794' }, desc: 'Balanced and reliable.' });
I('blade', 'nodachi_steel', 'Nodachi Steel', 'common', { dmg: 11, reach: 30, aspd: -0.1 }, { colors: { p: '#b9c3cf', s: '#eef2f6', t: '#6f7a88' }, desc: 'Long reach, slower swings.' });
I('blade', 'wakizashi_steel', 'Wakizashi Steel', 'common', { dmg: 8, reach: 19, aspd: 0.15 }, { colors: { p: '#d3d9e0', s: '#ffffff', t: '#808a96' }, desc: 'Short and quick.' });
I('blade', 'tamahagane', 'Tamahagane Blade', 'uncommon', { dmg: 13, reach: 26 }, { colors: { p: '#d7dde6', s: '#ffffff', t: '#8b95a3' } });
I('blade', 'frost_iron', 'Frost-Iron Blade', 'uncommon', { dmg: 12, reach: 25, el: 'frost' }, { colors: { p: '#bfe9ff', s: '#ffffff', t: '#6fb9d9' } });
I('blade', 'jade_blade', 'Jade Blade', 'rare', { dmg: 16, reach: 27, crit: 0.03 }, { colors: { p: '#8fe0b0', s: '#e6fff0', t: '#3f9a6a' } });
I('blade', 'ember_steel', 'Ember Steel', 'rare', { dmg: 15, reach: 26, el: 'fire' }, { colors: { p: '#ffb27a', s: '#fff0c2', t: '#c2502a' } });
I('blade', 'obsidian_edge', 'Obsidian Edge', 'epic', { dmg: 20, reach: 28, crit: 0.05 }, { colors: { p: '#4b3f63', s: '#c9b6ff', t: '#241c33' } });
I('blade', 'stormglass', 'Stormglass Blade', 'epic', { dmg: 18, reach: 29, el: 'shock' }, { colors: { p: '#d9f3ff', s: '#fff9a8', t: '#7aa9c9' } });
I('blade', 'dragonfang', 'Dragonfang Blade', 'legendary', { dmg: 24, reach: 30, el: 'fire' }, { ability: 'flameArc', colors: { p: '#ff8a4a', s: '#ffe28a', t: '#a8321e' } });
I('blade', 'moonfrost', 'Moonfrost Edge', 'legendary', { dmg: 22, reach: 31, el: 'frost' }, { ability: 'frostEdge', colors: { p: '#cfe8ff', s: '#ffffff', t: '#7a9fd9' } });
// The Act 1 reward. It "sleeps" until every mythical part is found (Acts 2-6).
I('blade', 'mythic_blade', 'Sleeping Mythical Blade', 'mythical', { dmg: 17, reach: 31, crit: 0.06, aspd: 0.05 }, { ability: 'sleepingEdge', drop: false, mythical: true, set: 'mythic', colors: { p: '#f4f0ff', s: '#ff3f5e', t: '#7a6aa8' }, desc: 'Sealed past Orchard Road. It sleeps; each mythical part worn beside it wakes it a little (+2.5 damage), and all six awaken it.' });

// ---------------- Tsuba (guard) ----------------
I('tsuba', 'tsuba_iron', 'Iron Disc Guard', 'common', { armor: 2 }, { shape: 'round', colors: { p: '#5a5f66', s: '#8b9199' }, desc: 'Solid protection.' });
I('tsuba', 'tsuba_wide', 'Wide Guard', 'common', { parry: 3, armor: 1, aspd: -0.03 }, { shape: 'square', colors: { p: '#3d3a40', s: '#c9a24a' }, desc: 'Longer parry window.' });
I('tsuba', 'tsuba_open', 'Openwork Guard', 'common', { parry: -1, aspd: 0.05 }, { shape: 'ring', colors: { p: '#6b6f78', s: '#a9adb5' }, desc: 'Light, for faster swings.' });
I('tsuba', 'tsuba_bronze', 'Bronze Guard', 'uncommon', { parry: 2, armor: 4 }, { shape: 'round', colors: { p: '#b07a3a', s: '#e0b070' } });
I('tsuba', 'tsuba_lotus', 'Lotus Guard', 'rare', { parry: 4, armor: 5, res: { fire: 0.1 } }, { shape: 'flower', colors: { p: '#d98fb0', s: '#ffe0ee' } });
I('tsuba', 'tsuba_ironwood', 'Ironwood Guard', 'rare', { parry: 3, armor: 7 }, { set: 'ironwood', shape: 'square', colors: { p: '#6b4a2f', s: '#a8835a' } });
I('tsuba', 'tsuba_oni', 'Oni Guard', 'epic', { parry: 3, armor: 8, dmg: 1 }, { set: 'oni', shape: 'sun', colors: { p: '#8a1f2a', s: '#e0b040' } });
I('tsuba', 'mirror_guard', 'Mirror Guard', 'legendary', { parry: 5, armor: 9 }, { ability: 'mirrorGuard', shape: 'round', colors: { p: '#dfe9ff', s: '#8fb3ff' } });
// The Act 3 reward: the second mythical part.
I('tsuba', 'mythic_tsuba', 'Mythical Tsuba', 'mythical', { parry: 6, armor: 10, res: { fire: 0.25 } }, { ability: 'wakingGuard', drop: false, mythical: true, set: 'mythic', shape: 'sun', colors: { p: '#f4f0ff', s: '#ff3f5e' }, desc: 'Woken in the Molten Lake. Beside the Mythical Blade it hums.' });
I('tsuba', 'flame_guard', 'Flame Guard', 'legendary', { parry: 4, armor: 8, res: { fire: 0.5 } }, { ability: 'flameGuard', key: true, drop: false, shape: 'sun', colors: { p: '#ff6a2e', s: '#ffd04a' } });

// ---------------- Tsuka (handle) ----------------
I('tsuka', 'tsuka_cotton', 'Cotton Wrap', 'common', {}, { colors: { p: '#2b2f4a', s: '#e8e0c8' }, desc: 'Comfortable grip.' });
I('tsuka', 'tsuka_leather', 'Leather Wrap', 'common', { aspd: -0.05, dmg: 1 }, { colors: { p: '#5a3a22', s: '#c9a26b' }, desc: 'Heavier, harder cuts.' });
I('tsuka', 'tsuka_silk', 'Silk Wrap', 'common', { aspd: 0.08 }, { colors: { p: '#9e2230', s: '#f2d27a' }, desc: 'Quick hands.' });
I('tsuka', 'tsuka_rayskin', 'Rayskin Wrap', 'uncommon', { aspd: 0.1 }, { colors: { p: '#1d1b22', s: '#efe9df' } });
I('tsuka', 'tsuka_crane', 'Crane Wrap', 'rare', { aspd: 0.13, move: 0.03 }, { set: 'crane', colors: { p: '#efe9df', s: '#c0283a' } });
I('tsuka', 'tsuka_tiger', 'Tiger Wrap', 'epic', { aspd: 0.18, dmg: 1 }, { colors: { p: '#e2862a', s: '#1d1b22' } });
I('tsuka', 'dash_slice', 'Dash-Slice Handle', 'legendary', { aspd: 0.12 }, { ability: 'dashSlice', key: true, drop: false, colors: { p: '#3a6bd9', s: '#ffffff' } });
I('tsuka', 'vampiric_wrap', 'Vampiric Wrap', 'legendary', { aspd: 0.12 }, { ability: 'vampiric', colors: { p: '#5a0f1e', s: '#ff5b6e' } });

// ---------------- Saya (sheath) ----------------
I('saya', 'saya_lacquer', 'Black Lacquer Saya', 'common', { draw: 0.2 }, { colors: { p: '#1d1b22', s: '#c9a24a' }, desc: 'Strong first strike (iai).' });
I('saya', 'saya_wood', 'Plainwood Saya', 'common', { draw: 0.1, move: 0.03 }, { colors: { p: '#8a6a44', s: '#5a4028' }, desc: 'Light on the hip.' });
I('saya', 'saya_red', 'Red Lacquer Saya', 'common', { draw: 0.15, cdr: 0.05 }, { colors: { p: '#9e2230', s: '#1d1b22' }, desc: 'Faster special cooldowns.' });
I('saya', 'saya_ash', 'Ash Saya', 'uncommon', { draw: 0.25, cdr: 0.05 }, { colors: { p: '#b8a98a', s: '#5a4a3a' } });
I('saya', 'saya_crane', 'Crane Saya', 'rare', { move: 0.05, cdr: 0.08 }, { set: 'crane', colors: { p: '#efe9df', s: '#c0283a' } });
I('saya', 'saya_ironwood', 'Ironwood Saya', 'epic', { armor: 6, draw: 0.3 }, { set: 'ironwood', colors: { p: '#6b4a2f', s: '#a8835a' } });
I('saya', 'thunderclap', 'Thunderclap Saya', 'legendary', { draw: 0.35, cdr: 0.08 }, { ability: 'stormDraw', colors: { p: '#2b2f4a', s: '#ffe95c' } });
I('saya', 'gale_sheath', 'Gale Sheath', 'legendary', { move: 0.05 }, { ability: 'galeSheath', key: true, drop: false, colors: { p: '#6fd9c9', s: '#ffffff' } });

// ---------------- Kashira (pommel) ----------------
I('kashira', 'kashira_iron', 'Iron Cap', 'common', { crit: 0.05 }, { colors: { p: '#5a5f66', s: '#8b9199' }, desc: 'Steady crits.' });
I('kashira', 'kashira_brass', 'Brass Cap', 'common', { crit: 0.03, kb: 0.2 }, { colors: { p: '#c9a24a', s: '#f2d27a' }, desc: 'More knockback.' });
I('kashira', 'kashira_horn', 'Horn Cap', 'common', { crit: 0.07, kb: -0.1 }, { colors: { p: '#3a3028', s: '#8a6a44' }, desc: 'Sharper crits.' });
I('kashira', 'kashira_silver', 'Silver Cap', 'uncommon', { crit: 0.08, kb: 0.1 }, { colors: { p: '#c9d1db', s: '#ffffff' } });
I('kashira', 'kashira_oni', 'Oni Cap', 'rare', { crit: 0.1, kb: 0.2 }, { set: 'oni', colors: { p: '#8a1f2a', s: '#e0b040' } });
I('kashira', 'kashira_tiger', 'Tigereye Cap', 'epic', { crit: 0.13, kb: 0.15 }, { colors: { p: '#b8742a', s: '#ffd04a' } });
I('kashira', 'earthsplitter', 'Earthsplitter Pommel', 'legendary', { crit: 0.12, kb: 0.3 }, { ability: 'earthsplitter', colors: { p: '#8a6a44', s: '#e0c080' } });
I('kashira', 'stonebreaker', 'Stonebreaker Pommel', 'legendary', { crit: 0.1, kb: 0.4 }, { ability: 'stonebreaker', key: true, drop: false, colors: { p: '#5a5f66', s: '#c9a26b' } });

// ---------------- Charm ----------------
I('charm', 'charm_cord', 'Red Cord', 'common', { gold: 0.05, magnet: 16 }, { colors: { p: '#c0283a', s: '#f2d27a' }, desc: 'Pulls coins in.' });
I('charm', 'charm_bell', 'Brass Bell', 'common', { luck: 0.05, magnet: 8 }, { colors: { p: '#d9a22e', s: '#c0283a' }, desc: 'A little luck.' });
I('charm', 'charm_coin', 'Old Coin', 'common', { gold: 0.1 }, { colors: { p: '#b07a3a', s: '#3a3028' }, desc: 'More gold.' });
I('charm', 'charm_jade', 'Jade Bead', 'uncommon', { luck: 0.08, gold: 0.05, magnet: 20 }, { colors: { p: '#2f9a6a', s: '#c0283a' } });
I('charm', 'charm_crane', 'Paper Crane', 'rare', { luck: 0.1, cdr: 0.05 }, { set: 'crane', colors: { p: '#efe9df', s: '#c0283a' } });
I('charm', 'charm_fortune', 'Fortune Knot', 'epic', { luck: 0.15, gold: 0.15, magnet: 28 }, { colors: { p: '#ffb52e', s: '#c0283a' } });
I('charm', 'blossom_charm', 'Blossom Charm', 'legendary', { luck: 0.12, magnet: 24 }, { ability: 'blossomStorm', colors: { p: '#ff9ecb', s: '#ffffff' } });
I('charm', 'spirit_charm', 'Spirit Charm', 'legendary', { luck: 0.1, res: { blight: 0.5 } }, { ability: 'spiritCharm', key: true, drop: false, colors: { p: '#9fe8ff', s: '#ffffff' } });

// ---------------- Head (hats / helmets) ----------------
const A = (slot, id, name, rarity, family, weight, stats, extra) => I(slot, id, name, rarity, stats, { family, weight, ...extra });
A('head', 'kasa', 'Straw Kasa', 'common', 'light', 1, { armor: 1, luck: 0.03 }, { shape: 'kasa', colors: { p: '#d8b25a', s: '#a8823a', t: '#7a5a2a' } });
A('head', 'hachimaki', 'Hachimaki', 'common', 'light', 1, { cdr: 0.04 }, { shape: 'band', colors: { p: '#efe9df', s: '#c0283a', t: '#c0283a' } });
A('head', 'jingasa', 'Iron Jingasa', 'common', 'heavy', 2, { armor: 4, stunRes: 0.1 }, { shape: 'jingasa', colors: { p: '#4a4f57', s: '#2b2f36', t: '#c9a24a' } });
A('head', 'travel_hat', 'Wide Travel Hat', 'uncommon', 'light', 1, { armor: 2, luck: 0.06 }, { shape: 'kasa', colors: { p: '#7a5a3a', s: '#5a4028', t: '#3a2818' } });
A('head', 'iron_kabuto', 'Iron Kabuto', 'uncommon', 'heavy', 3, { armor: 8, stunRes: 0.2 }, { shape: 'kabuto', colors: { p: '#5a6068', s: '#3a3f46', t: '#c9a24a' } });
A('head', 'crane_kasa', 'Crane Kasa', 'rare', 'light', 1, { armor: 2, cdr: 0.08, luck: 0.05 }, { set: 'crane', shape: 'kasa', colors: { p: '#efe9df', s: '#c9c1b5', t: '#c0283a' } });
A('head', 'ironwood_kabuto', 'Ironwood Kabuto', 'rare', 'heavy', 3, { armor: 11, stunRes: 0.25 }, { set: 'ironwood', shape: 'kabuto', colors: { p: '#6b4a2f', s: '#4a3220', t: '#d9a22e' } });
A('head', 'dragon_kabuto', 'Dragon Kabuto', 'epic', 'heavy', 3, { armor: 14, res: { fire: 0.15 } }, { shape: 'crest', colors: { p: '#2f6b4a', s: '#1f4a33', t: '#ffd04a' } });
A('head', 'oni_menpo', 'Oni Menpo Kabuto', 'legendary', 'heavy', 3, { armor: 15, stunRes: 0.3 }, { set: 'oni', ability: 'demonRoar', shape: 'menpo', colors: { p: '#8a1f2a', s: '#5a0f1a', t: '#e0b040' } });
A('head', 'tengu_kasa', 'Tengu Kasa', 'legendary', 'light', 1, { armor: 4, cdr: 0.1, res: { pierce: 0.2 } }, { ability: 'tenguKasa', shape: 'tengu', colors: { p: '#2b2b2b', s: '#1a1a1a', t: '#c0283a' } });

// ---------------- Body (shirts / chestplates) ----------------
A('body', 'kimono', 'Cotton Kimono', 'common', 'light', 1, { move: 0.03, armor: 1 }, { shape: 'kimono', colors: { p: '#3b5a8a', s: '#e8e0c8', t: '#1d1b22' } });
A('body', 'haori', 'Worn Haori', 'common', 'light', 1, { cdr: 0.05, armor: 1 }, { shape: 'haori', colors: { p: '#5a4a3a', s: '#2b2f4a', t: '#e8e0c8' } });
A('body', 'padded_do', 'Padded D\u014D', 'common', 'heavy', 2, { armor: 6 }, { shape: 'do', colors: { p: '#6b5a44', s: '#3a3028', t: '#c9a24a' } });
A('body', 'happi', 'Festival Happi', 'uncommon', 'light', 1, { move: 0.05, armor: 2 }, { shape: 'haori', colors: { p: '#c0283a', s: '#efe9df', t: '#1d1b22' } });
A('body', 'lamellar_do', 'Lamellar D\u014D', 'uncommon', 'heavy', 3, { armor: 12, kbRes: 0.2 }, { shape: 'plate', colors: { p: '#4a4f57', s: '#2b2f36', t: '#c0283a' } });
A('body', 'crane_robe', 'Crane Robe', 'rare', 'light', 1, { move: 0.05, cdr: 0.06, armor: 3 }, { set: 'crane', shape: 'kimono', colors: { p: '#efe9df', s: '#c0283a', t: '#1d1b22' } });
A('body', 'ironwood_do', 'Ironwood D\u014D', 'rare', 'heavy', 3, { armor: 16, kbRes: 0.25 }, { set: 'ironwood', shape: 'plate', colors: { p: '#6b4a2f', s: '#4a3220', t: '#d9a22e' } });
A('body', 'oni_do', 'Oni D\u014D', 'epic', 'heavy', 3, { armor: 18, kbRes: 0.3, dmg: 1 }, { set: 'oni', shape: 'plate', colors: { p: '#8a1f2a', s: '#1d1b22', t: '#e0b040' } });
A('body', 'ironbark_do', 'Ironbark D\u014D', 'legendary', 'heavy', 3, { armor: 20, kbRes: 0.35 }, { ability: 'ironbark', shape: 'plate', colors: { p: '#5b4630', s: '#3a2a1a', t: '#9fd96a' } });
A('body', 'wind_haori', 'Wind Haori', 'legendary', 'light', 1, { move: 0.07, cdr: 0.08, armor: 4 }, { ability: 'windHaori', shape: 'haori', colors: { p: '#6fb9d9', s: '#efe9df', t: '#2b5a8a' } });

// ---------------- Legs (pants / leg armour) ----------------
A('legs', 'hakama', 'Hakama', 'common', 'light', 1, { dash: 0.1, armor: 1 }, { shape: 'hakama', colors: { p: '#2b2f4a', s: '#1d1b22', t: '#e8e0c8' } });
A('legs', 'trousers', 'Travel Trousers', 'common', 'light', 1, { move: 0.02, armor: 1 }, { shape: 'pants', colors: { p: '#6b5a44', s: '#4a3d2e', t: '#3a3028' } });
A('legs', 'haidate', 'Haidate', 'common', 'heavy', 2, { armor: 4, contact: 0.1 }, { shape: 'haidate', colors: { p: '#4a4f57', s: '#2b2f4a', t: '#c9a24a' } });
A('legs', 'ninja_wraps', 'Ninja Wraps', 'uncommon', 'light', 1, { move: 0.05, dash: 0.1 }, { shape: 'pants', colors: { p: '#1d1b22', s: '#3a3640', t: '#8a8f99' } });
A('legs', 'iron_haidate', 'Iron Haidate', 'uncommon', 'heavy', 3, { armor: 8, contact: 0.15 }, { shape: 'haidate', colors: { p: '#5a6068', s: '#2b2f36', t: '#c0283a' } });
A('legs', 'crane_hakama', 'Crane Hakama', 'rare', 'light', 1, { dash: 0.15, move: 0.03, armor: 2 }, { set: 'crane', shape: 'hakama', colors: { p: '#efe9df', s: '#c9c1b5', t: '#c0283a' } });
A('legs', 'ironwood_haidate', 'Ironwood Haidate', 'rare', 'heavy', 3, { armor: 10, contact: 0.2 }, { set: 'ironwood', shape: 'haidate', colors: { p: '#6b4a2f', s: '#4a3220', t: '#d9a22e' } });
A('legs', 'oni_haidate', 'Oni Haidate', 'epic', 'heavy', 3, { armor: 12, contact: 0.2 }, { set: 'oni', shape: 'haidate', colors: { p: '#8a1f2a', s: '#1d1b22', t: '#e0b040' } });
A('legs', 'shadowstep_hakama', 'Shadowstep Hakama', 'legendary', 'light', 1, { dash: 0.2, move: 0.04, armor: 3 }, { ability: 'shadowstep', shape: 'hakama', colors: { p: '#3a2b52', s: '#241a36', t: '#b39bff' } });
A('legs', 'thornward_haidate', 'Thornward Haidate', 'legendary', 'heavy', 3, { armor: 13, contact: 0.3 }, { ability: 'thornward', shape: 'haidate', colors: { p: '#3f6b3a', s: '#24401f', t: '#c9e86a' } });

// ---------------- Feet (shoes / boots) ----------------
A('feet', 'waraji', 'Waraji Sandals', 'common', 'light', 1, { move: 0.04 }, { shape: 'sandal', colors: { p: '#d8b25a', s: '#a8823a', t: '#e8e0c8' } });
A('feet', 'tabi', 'Tabi', 'common', 'light', 1, { move: 0.02, armor: 1 }, { shape: 'tabi', colors: { p: '#e8e4da', s: '#b8b2a7', t: '#1d1b22' } });
A('feet', 'suneate', 'Suneate Boots', 'common', 'heavy', 2, { armor: 4, iceGrip: 1 }, { shape: 'boot', colors: { p: '#4a4f57', s: '#2b2f36', t: '#c9a24a' } });
A('feet', 'geta', 'Geta', 'uncommon', 'light', 1, { jump: 0.04, move: 0.02 }, { shape: 'geta', colors: { p: '#8a6a44', s: '#5a4028', t: '#c0283a' } });
A('feet', 'kogake', 'K\u014Dgake Boots', 'uncommon', 'heavy', 3, { armor: 7, iceGrip: 1 }, { shape: 'boot', colors: { p: '#5a6068', s: '#2b2f36', t: '#c0283a' } });
A('feet', 'crane_tabi', 'Crane Tabi', 'rare', 'light', 1, { move: 0.05, jump: 0.03 }, { set: 'crane', shape: 'tabi', colors: { p: '#efe9df', s: '#c9c1b5', t: '#c0283a' } });
A('feet', 'ironwood_boots', 'Ironwood Boots', 'rare', 'heavy', 3, { armor: 9, iceGrip: 1 }, { set: 'ironwood', shape: 'boot', colors: { p: '#6b4a2f', s: '#4a3220', t: '#d9a22e' } });
A('feet', 'oni_boots', 'Oni Boots', 'epic', 'heavy', 3, { armor: 11, iceGrip: 1, kbRes: 0.1 }, { set: 'oni', shape: 'boot', colors: { p: '#8a1f2a', s: '#1d1b22', t: '#e0b040' } });
A('feet', 'ember_geta', 'Ember Geta', 'legendary', 'light', 1, { move: 0.05, jump: 0.04, res: { fire: 0.2 } }, { ability: 'emberTrail', shape: 'geta', colors: { p: '#c2502a', s: '#7a2a14', t: '#ffd04a' } });
A('feet', 'iron_shod', 'Iron-shod Boots', 'legendary', 'heavy', 3, { armor: 12, iceGrip: 1, kbRes: 0.5 }, { ability: 'ironShod', shape: 'boot', colors: { p: '#3b3f47', s: '#24272d', t: '#ffb52e' } });

// ---------------- Act 2 (Echo Caverns) and Act 3 (Molten Lake) ----------------
// act: the earliest act whose loot (fruit, chests, shop, dojo) can roll it.
const ACT2 = { act: 2 }, ACT3 = { act: 3 };
const CRYSTAL = { p: '#7fe0ff', s: '#e8fbff', t: '#4a6aa8' };
const NIGHT = { p: '#2a2a4a', s: '#4a3a7a', t: '#9fd0ff' };
const MAGMA = { p: '#2e2428', s: '#ff6a2e', t: '#ffd04a' };
const KITSUNE = { p: '#f4f0ff', s: '#ff8a2a', t: '#c0283a' };
// Crystal (heavy, Act 2)
A('head', 'crystal_kabuto', 'Crystal Kabuto', 'rare', 'heavy', 3, { armor: 12, res: { shock: 0.1 } }, { ...ACT2, set: 'crystal', shape: 'crest', colors: CRYSTAL });
A('body', 'crystal_do', 'Crystal D\u014D', 'epic', 'heavy', 3, { armor: 18, kbRes: 0.25 }, { ...ACT2, set: 'crystal', shape: 'plate', colors: CRYSTAL });
A('legs', 'crystal_haidate', 'Crystal Haidate', 'rare', 'heavy', 3, { armor: 11, contact: 0.2 }, { ...ACT2, set: 'crystal', shape: 'haidate', colors: CRYSTAL });
A('feet', 'crystal_boots', 'Crystal Boots', 'rare', 'heavy', 3, { armor: 10, iceGrip: 1 }, { ...ACT2, set: 'crystal', shape: 'boot', colors: CRYSTAL });
I('tsuba', 'tsuba_crystal', 'Geode Guard', 'rare', { parry: 3, armor: 8 }, { ...ACT2, set: 'crystal', shape: 'flower', colors: { p: CRYSTAL.p, s: CRYSTAL.s } });
I('charm', 'charm_crystal', 'Echo Crystal', 'rare', { luck: 0.06, res: { blight: 0.15 } }, { ...ACT2, set: 'crystal', colors: { p: CRYSTAL.p, s: CRYSTAL.s } });
// Nightwing (light, Act 2)
A('head', 'nightwing_kasa', 'Nightwing Kasa', 'rare', 'light', 1, { armor: 3, crit: 0.03 }, { ...ACT2, set: 'nightwing', shape: 'kasa', colors: NIGHT });
A('body', 'nightwing_robe', 'Nightwing Robe', 'epic', 'light', 1, { move: 0.06, armor: 4, cdr: 0.05 }, { ...ACT2, set: 'nightwing', shape: 'haori', colors: NIGHT });
A('legs', 'nightwing_hakama', 'Nightwing Hakama', 'rare', 'light', 1, { dash: 0.15, armor: 2 }, { ...ACT2, set: 'nightwing', shape: 'hakama', colors: NIGHT });
A('feet', 'nightwing_tabi', 'Nightwing Tabi', 'rare', 'light', 1, { move: 0.04, jump: 0.04 }, { ...ACT2, set: 'nightwing', shape: 'tabi', colors: NIGHT });
I('tsuka', 'tsuka_nightwing', 'Bat-leather Wrap', 'rare', { aspd: 0.12, crit: 0.02 }, { ...ACT2, set: 'nightwing', colors: { p: NIGHT.p, s: NIGHT.t } });
I('saya', 'saya_nightwing', 'Nightwing Saya', 'rare', { move: 0.04, cdr: 0.08 }, { ...ACT2, set: 'nightwing', colors: { p: NIGHT.p, s: NIGHT.s } });
// Magma (heavy, Act 3)
A('head', 'magma_kabuto', 'Magma Kabuto', 'rare', 'heavy', 3, { armor: 13, res: { fire: 0.1 } }, { ...ACT3, set: 'magma', shape: 'kabuto', colors: MAGMA });
A('body', 'magma_do', 'Magma D\u014D', 'epic', 'heavy', 3, { armor: 20, kbRes: 0.3, res: { fire: 0.1 } }, { ...ACT3, set: 'magma', shape: 'plate', colors: MAGMA });
A('legs', 'magma_haidate', 'Magma Haidate', 'rare', 'heavy', 3, { armor: 12, contact: 0.2 }, { ...ACT3, set: 'magma', shape: 'haidate', colors: MAGMA });
A('feet', 'magma_boots', 'Magma Boots', 'rare', 'heavy', 3, { armor: 11, kbRes: 0.1 }, { ...ACT3, set: 'magma', shape: 'boot', colors: MAGMA });
I('tsuba', 'tsuba_magma', 'Basalt Guard', 'rare', { parry: 3, armor: 9 }, { ...ACT3, set: 'magma', shape: 'sun', colors: { p: MAGMA.p, s: MAGMA.s } });
I('kashira', 'kashira_magma', 'Cinder Cap', 'rare', { crit: 0.08, kb: 0.25 }, { ...ACT3, set: 'magma', colors: { p: MAGMA.p, s: MAGMA.s } });
// Kitsune (light, Act 3)
A('head', 'kitsune_mask', 'Kitsune Mask', 'rare', 'light', 1, { armor: 3, crit: 0.04 }, { ...ACT3, set: 'kitsune', shape: 'band', colors: KITSUNE });
A('body', 'kitsune_kimono', 'Kitsune Kimono', 'epic', 'light', 1, { move: 0.06, armor: 5, cdr: 0.06 }, { ...ACT3, set: 'kitsune', shape: 'kimono', colors: KITSUNE });
A('legs', 'kitsune_hakama', 'Kitsune Hakama', 'rare', 'light', 1, { dash: 0.15, move: 0.03, armor: 3 }, { ...ACT3, set: 'kitsune', shape: 'hakama', colors: KITSUNE });
A('feet', 'kitsune_geta', 'Kitsune Geta', 'rare', 'light', 1, { jump: 0.05, move: 0.03 }, { ...ACT3, set: 'kitsune', shape: 'geta', colors: KITSUNE });
I('tsuka', 'tsuka_kitsune', 'Foxfire Wrap', 'rare', { aspd: 0.13, move: 0.03 }, { ...ACT3, set: 'kitsune', colors: { p: KITSUNE.p, s: KITSUNE.s } });
I('charm', 'charm_kitsune', 'Fox Bell', 'rare', { luck: 0.08, cdr: 0.05 }, { ...ACT3, set: 'kitsune', colors: { p: KITSUNE.s, s: KITSUNE.p } });
// Legendaries with the Act 2 / 3 abilities
I('blade', 'tidebreaker', 'Tidebreaker', 'legendary', { dmg: 23, reach: 29, el: 'frost' }, { ...ACT2, ability: 'tidalCut', colors: { p: '#9fdcff', s: '#ffffff', t: '#2a6aa8' } });
I('kashira', 'thunderhead', 'Thunderhead Pommel', 'legendary', { crit: 0.1, kb: 0.2 }, { ...ACT2, ability: 'chainLightning', colors: { p: '#ffe95c', s: '#5a6a8a' } });
I('charm', 'kunai_bandolier', 'Kunai Bandolier', 'legendary', { luck: 0.08, aspd: 0.06 }, { ...ACT2, ability: 'kunaiFan', colors: { p: '#8a8f99', s: '#c0283a' } });
I('saya', 'echo_saya', 'Echo Saya', 'legendary', { move: 0.05, cdr: 0.1 }, { ...ACT2, ability: 'echoStep', colors: { p: '#9ff0ff', s: '#2a4a6a' } });
I('tsuba', 'kagemusha_guard', 'Kagemusha Guard', 'legendary', { parry: 5, armor: 9 }, { ...ACT2, ability: 'counterEdge', shape: 'ring', colors: { p: '#3a2b52', s: '#c0283a' } });
A('body', 'geode_do', 'Geode D\u014D', 'legendary', 'heavy', 3, { armor: 21, kbRes: 0.3 }, { ...ACT2, ability: 'crystalSkin', shape: 'plate', colors: { p: '#b07aff', s: '#4a2a7a', t: '#e8fbff' } });
I('blade', 'magma_edge', 'Magma Edge', 'legendary', { dmg: 26, reach: 30, el: 'fire' }, { ...ACT3, ability: 'magmaBurst', colors: { p: '#ff6a2e', s: '#ffe28a', t: '#3a2020' } });
I('tsuka', 'cyclone_wrap', 'Cyclone Wrap', 'legendary', { aspd: 0.16, move: 0.04 }, { ...ACT3, ability: 'whirlwind', colors: { p: '#d8f0ff', s: '#5a7aa8' } });
I('charm', 'phoenix_feather', 'Phoenix Feather', 'legendary', { luck: 0.1, res: { fire: 0.15 } }, { ...ACT3, ability: 'secondWind', colors: { p: '#ff8a2a', s: '#ffe28a' } });
A('feet', 'cloudstep_tabi', 'Cloud-step Tabi', 'legendary', 'light', 1, { move: 0.06, jump: 0.05 }, { ...ACT3, ability: 'featherFall', shape: 'tabi', colors: { p: '#f4f0ff', s: '#bfd4ff', t: '#7a9fd9' } });

// ---------------- Act 4 (Frost Peaks), Act 5 (Storm Coast), Act 6 (Rotten Grove) ----------------
const ACT4 = { act: 4 }, ACT5 = { act: 5 }, ACT6 = { act: 6 };
const LOTUS = { p: '#bfe9ff', s: '#f4f0ff', t: '#d98fb0' };
const STORM = { p: '#3a4a6a', s: '#2a2f4a', t: '#ffe95c' };
const SPIRIT = { p: '#e8fbff', s: '#9fe8ff', t: '#7a6aa8' };
// The other four mythical parts (rewards from the act bosses)
I('tsuka', 'mythic_tsuka', 'Mythical Tsuka', 'mythical', { aspd: 0.18, crit: 0.05 }, { ability: 'spiritGrip', drop: false, mythical: true, set: 'mythic', colors: { p: '#f4f0ff', s: '#ff3f5e' }, desc: 'Pried from the Durian Daimyo. The grip fits a hand that has not held it yet.' });
I('saya', 'mythic_saya', 'Mythical Saya', 'mythical', { draw: 0.4, cdr: 0.12, move: 0.04 }, { ability: 'moonSheath', drop: false, mythical: true, set: 'mythic', colors: { p: '#f4f0ff', s: '#7a6aa8' }, desc: 'Thawed out of the Frost Peaks. Cold to the touch, quick to give up its blade.' });
I('kashira', 'mythic_kashira', 'Mythical Kashira', 'mythical', { crit: 0.14, kb: 0.3 }, { ability: 'thunderPommel', drop: false, mythical: true, set: 'mythic', colors: { p: '#f4f0ff', s: '#ffe95c' }, desc: 'Still crackling from the Storm Coast.' });
I('charm', 'mythic_charm', 'Mythical Charm', 'mythical', { luck: 0.2, res: { blight: 0.5 } }, { ability: 'heartCharm', drop: false, mythical: true, set: 'mythic', colors: { p: '#ff3f5e', s: '#f4f0ff' }, desc: 'What the Rotten Heart was guarding: the last piece. Six together, and the blade wakes.' });
// Frost Lotus (light, Act 4)
A('head', 'lotus_kasa', 'Frost Lotus Kasa', 'rare', 'light', 1, { armor: 4, cdr: 0.06, res: { frost: 0.1 } }, { ...ACT4, set: 'frostlotus', shape: 'kasa', colors: LOTUS });
A('body', 'lotus_kimono', 'Frost Lotus Kimono', 'epic', 'light', 1, { move: 0.06, armor: 7, cdr: 0.06 }, { ...ACT4, set: 'frostlotus', shape: 'kimono', colors: LOTUS });
A('legs', 'lotus_hakama', 'Frost Lotus Hakama', 'rare', 'light', 1, { dash: 0.15, armor: 4, move: 0.03 }, { ...ACT4, set: 'frostlotus', shape: 'hakama', colors: LOTUS });
A('feet', 'lotus_tabi', 'Frost Lotus Tabi', 'rare', 'light', 1, { move: 0.05, iceGrip: 1 }, { ...ACT4, set: 'frostlotus', shape: 'tabi', colors: LOTUS });
I('tsuba', 'tsuba_lotus_frost', 'Frozen Lotus Guard', 'rare', { parry: 4, armor: 9, res: { frost: 0.1 } }, { ...ACT4, set: 'frostlotus', shape: 'flower', colors: { p: LOTUS.p, s: LOTUS.t } });
I('charm', 'charm_lotus', 'Ice Lotus Bead', 'rare', { luck: 0.1, cdr: 0.06 }, { ...ACT4, set: 'frostlotus', colors: { p: LOTUS.p, s: LOTUS.t } });
// Storm (heavy, Act 5)
A('head', 'storm_kabuto', 'Storm Kabuto', 'rare', 'heavy', 3, { armor: 15, stunRes: 0.25, res: { shock: 0.1 } }, { ...ACT5, set: 'storm', shape: 'crest', colors: STORM });
A('body', 'storm_do', 'Storm Dō', 'epic', 'heavy', 3, { armor: 23, kbRes: 0.3, res: { shock: 0.1 } }, { ...ACT5, set: 'storm', shape: 'plate', colors: STORM });
A('legs', 'storm_haidate', 'Storm Haidate', 'rare', 'heavy', 3, { armor: 14, contact: 0.2 }, { ...ACT5, set: 'storm', shape: 'haidate', colors: STORM });
A('feet', 'storm_boots', 'Storm Boots', 'rare', 'heavy', 3, { armor: 13, kbRes: 0.1, iceGrip: 1 }, { ...ACT5, set: 'storm', shape: 'boot', colors: STORM });
I('blade', 'storm_blade', 'Stormcaller Blade', 'epic', { dmg: 25, reach: 30, el: 'shock' }, { ...ACT5, set: 'storm', colors: { p: '#d9f3ff', s: '#ffe95c', t: '#3a4a6a' } });
I('kashira', 'kashira_storm', 'Thunderhead Cap', 'rare', { crit: 0.12, kb: 0.25 }, { ...ACT5, set: 'storm', colors: { p: STORM.p, s: STORM.t } });
// Spirit (light, Act 6)
A('head', 'spirit_eboshi', 'Spirit Eboshi', 'rare', 'light', 1, { armor: 5, cdr: 0.08, res: { blight: 0.1 } }, { ...ACT6, set: 'spirit', shape: 'band', colors: SPIRIT });
A('body', 'spirit_robe', 'Spirit Robe', 'epic', 'light', 1, { move: 0.07, armor: 8, cdr: 0.06 }, { ...ACT6, set: 'spirit', shape: 'haori', colors: SPIRIT });
A('legs', 'spirit_hakama', 'Spirit Hakama', 'rare', 'light', 1, { dash: 0.2, armor: 5, move: 0.03 }, { ...ACT6, set: 'spirit', shape: 'hakama', colors: SPIRIT });
A('feet', 'spirit_geta', 'Spirit Geta', 'rare', 'light', 1, { jump: 0.05, move: 0.04 }, { ...ACT6, set: 'spirit', shape: 'geta', colors: SPIRIT });
I('tsuka', 'tsuka_spirit', 'Spirit-thread Wrap', 'rare', { aspd: 0.15, crit: 0.03 }, { ...ACT6, set: 'spirit', colors: { p: SPIRIT.p, s: SPIRIT.t } });
I('saya', 'saya_spirit', 'Spirit Saya', 'rare', { draw: 0.3, cdr: 0.1 }, { ...ACT6, set: 'spirit', colors: { p: SPIRIT.p, s: SPIRIT.t } });
// Act 4-6 epics (fill out the late loot)
I('blade', 'glacier_edge', 'Glacier Edge', 'epic', { dmg: 23, reach: 30, el: 'frost' }, { ...ACT4, colors: { p: '#bfe9ff', s: '#ffffff', t: '#3a7aa0' } });
I('blade', 'rotbane', 'Rotbane', 'epic', { dmg: 27, reach: 29, el: 'fire', crit: 0.04 }, { ...ACT6, colors: { p: '#ffb27a', s: '#fff0c2', t: '#6a1a3a' } });
A('head', 'yeti_hood', 'Yeti Hood', 'epic', 'heavy', 2, { armor: 10, res: { frost: 0.2 }, stunRes: 0.2 }, { ...ACT4, shape: 'jingasa', colors: { p: '#e8f0d8', s: '#a8b898', t: '#3a7aa0' } });
A('feet', 'shoal_boots', 'Shoal Boots', 'epic', 'heavy', 3, { armor: 14, iceGrip: 1, kbRes: 0.2 }, { ...ACT5, shape: 'boot', colors: { p: '#2a5a6a', s: '#1a3a4a', t: '#ffe95c' } });
A('legs', 'grove_wraps', 'Grove Wraps', 'epic', 'light', 1, { move: 0.06, dash: 0.15, res: { blight: 0.15 } }, { ...ACT6, shape: 'pants', colors: { p: '#3a5a3a', s: '#1a3a24', t: '#9b6bd6' } });
// Act 4-6 legendaries
I('blade', 'frostbloom', 'Frostbloom', 'legendary', { dmg: 27, reach: 31, el: 'frost' }, { ...ACT4, ability: 'frostNova', colors: { p: '#dff4ff', s: '#ffffff', t: '#d98fb0' } });
I('tsuka', 'drum_wrap', 'Thunder Drum Wrap', 'legendary', { aspd: 0.17, crit: 0.03 }, { ...ACT5, ability: 'thunderDrum', colors: { p: '#c83a2a', s: '#ffe95c' } });
I('saya', 'spirit_sheath', 'Sheath of Spirits', 'legendary', { draw: 0.4, cdr: 0.1 }, { ...ACT6, ability: 'spiritBlades', colors: { p: '#9fe8ff', s: '#f4f0ff' } });
A('body', 'avalanche_do', 'Avalanche Dō', 'legendary', 'heavy', 3, { armor: 25, kbRes: 0.4, res: { frost: 0.2 } }, { ...ACT4, ability: 'ironShod', shape: 'plate', colors: { p: '#e8f0ff', s: '#7ab8d8', t: '#3a5a8a' } });
// Secret mythical armour: each one has an active and a passive.
A('head', 'sun_kabuto', 'Kabuto of a Thousand Suns', 'mythical', 'heavy', 2, { armor: 16, stunRes: 0.4, res: { fire: 0.2 } }, { ability: 'solarFlare', ability2: 'sunWard', drop: false, mythical: true, secret: true, shape: 'crest', colors: { p: '#ffd04a', s: '#c0283a', t: '#ffffff' }, desc: 'Hidden in a spirit chest in the Rotten Grove. It remembers the sun.' });
A('body', 'dragon_do', 'Dragon-scale Dō', 'mythical', 'heavy', 3, { armor: 26, kbRes: 0.4, res: { fire: 0.2 } }, { ability: 'magmaBurst', ability2: 'dragonScale', drop: false, mythical: true, secret: true, shape: 'plate', colors: { p: '#2f6b4a', s: '#ffd04a', t: '#c0283a' }, desc: 'Given to whoever earns three stars on every level of an act.' });
A('legs', 'phantom_hakama', 'Phantom Hakama', 'mythical', 'light', 1, { dash: 0.25, move: 0.06, armor: 6 }, { ability: 'shadowstep', ability2: 'phantom', drop: false, mythical: true, secret: true, shape: 'hakama', colors: { p: '#3a2b52', s: '#9fe8ff', t: '#f4f0ff' }, desc: 'The dojo master\'s own, for surviving fifty waves.' });
A('feet', 'cloud_geta', 'Cloud-walker Geta', 'mythical', 'light', 1, { jump: 0.08, move: 0.06 }, { ability: 'echoStep', ability2: 'cloudWalk', drop: false, mythical: true, secret: true, shape: 'geta', colors: { p: '#f4f0ff', s: '#bfd4ff', t: '#ff3f5e' }, desc: 'Only found on the second road (New Game+).' });

// ---------------- prompt_4: the last parts of older sets, and four new sets ----------------
const DRAGON = { p: '#2f6b4a', s: '#1f4a33', t: '#ffd04a' };
const SNOW = { p: '#e8f0ff', s: '#7ab8d8', t: '#3a5a8a' };
I('tsuba', 'tsuba_dragon', 'Dragon-eye Guard', 'epic', { parry: 4, armor: 9, res: { fire: 0.1 } }, { ...ACT3, shape: 'sun', colors: { p: DRAGON.p, s: DRAGON.t } });
A('legs', 'dragon_haidate', 'Dragon Haidate', 'epic', 'heavy', 3, { armor: 13, contact: 0.2, res: { fire: 0.1 } }, { ...ACT3, shape: 'haidate', colors: DRAGON });
A('legs', 'tengu_hakama', 'Tengu Hakama', 'epic', 'light', 1, { dash: 0.2, move: 0.04, armor: 3 }, { ...ACT2, shape: 'hakama', colors: { p: '#2b2b2b', s: '#c0283a', t: '#efe9df' } });
I('tsuba', 'tsuba_snow', 'Snowdrift Guard', 'epic', { parry: 3, armor: 11, res: { frost: 0.1 } }, { ...ACT4, shape: 'round', colors: { p: SNOW.p, s: SNOW.s } });
A('legs', 'avalanche_haidate', 'Avalanche Haidate', 'epic', 'heavy', 3, { armor: 15, contact: 0.2, res: { frost: 0.1 } }, { ...ACT4, shape: 'haidate', colors: SNOW });
I('saya', 'saya_jade', 'Jade Saya', 'rare', { draw: 0.25, cdr: 0.07 }, { colors: { p: '#2f9a6a', s: '#e6fff0' } });
// Firefly (light, Act 1)
const FIREFLY = { p: '#2a3a2e', s: '#d8f26a', t: '#ffe98a' };
A('head', 'firefly_kasa', 'Firefly Kasa', 'rare', 'light', 1, { armor: 2, luck: 0.06, crit: 0.02 }, { shape: 'kasa', colors: FIREFLY });
A('body', 'firefly_haori', 'Firefly Haori', 'epic', 'light', 1, { move: 0.06, armor: 3, cdr: 0.05 }, { shape: 'haori', colors: FIREFLY });
A('legs', 'firefly_wraps', 'Firefly Wraps', 'rare', 'light', 1, { move: 0.04, dash: 0.1, armor: 2 }, { shape: 'pants', colors: FIREFLY });
A('feet', 'firefly_sandals', 'Firefly Sandals', 'rare', 'light', 1, { move: 0.06 }, { shape: 'sandal', colors: FIREFLY });
I('saya', 'saya_firefly', 'Lantern Saya', 'rare', { draw: 0.2, cdr: 0.08 }, { colors: { p: FIREFLY.p, s: FIREFLY.s } });
I('charm', 'charm_firefly', 'Firefly Jar', 'rare', { luck: 0.1, magnet: 20 }, { colors: { p: FIREFLY.s, s: FIREFLY.p } });
// Tortoise (heavy, Act 2)
const TORTOISE = { p: '#5a7a4a', s: '#3a4a2a', t: '#d8b25a' };
A('head', 'tortoise_helm', 'Tortoise Helm', 'rare', 'heavy', 3, { armor: 13, stunRes: 0.3 }, { ...ACT2, shape: 'jingasa', colors: TORTOISE });
A('body', 'tortoise_shell', 'Tortoise Shell Dō', 'epic', 'heavy', 3, { armor: 21, kbRes: 0.35 }, { ...ACT2, shape: 'plate', colors: TORTOISE });
A('legs', 'tortoise_haidate', 'Tortoise Haidate', 'rare', 'heavy', 3, { armor: 12, contact: 0.25 }, { ...ACT2, shape: 'haidate', colors: TORTOISE });
A('feet', 'tortoise_boots', 'Tortoise Boots', 'rare', 'heavy', 3, { armor: 11, iceGrip: 1 }, { ...ACT2, shape: 'boot', colors: TORTOISE });
I('tsuba', 'tsuba_tortoise', 'Shell Guard', 'rare', { parry: 5, armor: 8 }, { ...ACT2, shape: 'round', colors: { p: TORTOISE.p, s: TORTOISE.t } });
I('kashira', 'kashira_tortoise', 'Shell Cap', 'rare', { crit: 0.06, kb: 0.3, armor: 3 }, { ...ACT2, colors: { p: TORTOISE.p, s: TORTOISE.t } });
// Salamander (light, Act 3)
const SALAMANDER = { p: '#1f1a22', s: '#ff5a2a', t: '#ffc23a' };
I('blade', 'salamander_blade', 'Salamander Tongue', 'epic', { dmg: 20, reach: 28, el: 'fire', aspd: 0.06 }, { ...ACT3, colors: { p: '#ff7a3a', s: '#ffe28a', t: '#5a1a1a' } });
A('head', 'salamander_band', 'Salamander Band', 'rare', 'light', 1, { armor: 3, crit: 0.03, res: { fire: 0.1 } }, { ...ACT3, shape: 'band', colors: SALAMANDER });
A('body', 'salamander_robe', 'Salamander Robe', 'epic', 'light', 1, { move: 0.07, armor: 5, res: { fire: 0.15 } }, { ...ACT3, shape: 'kimono', colors: SALAMANDER });
A('legs', 'salamander_wraps', 'Salamander Wraps', 'rare', 'light', 1, { dash: 0.15, move: 0.04, armor: 3 }, { ...ACT3, shape: 'pants', colors: SALAMANDER });
A('feet', 'salamander_tabi', 'Salamander Tabi', 'rare', 'light', 1, { move: 0.06, res: { fire: 0.1 } }, { ...ACT3, shape: 'tabi', colors: SALAMANDER });
I('tsuka', 'tsuka_salamander', 'Emberskin Wrap', 'rare', { aspd: 0.14, crit: 0.02 }, { ...ACT3, colors: { p: SALAMANDER.p, s: SALAMANDER.s } });
// Narwhal (heavy, Act 4)
const NARWHAL = { p: '#4a6a8a', s: '#2a3a5a', t: '#f4f0e0' };
I('blade', 'narwhal_tusk', 'Narwhal Tusk', 'epic', { dmg: 23, reach: 32, el: 'frost' }, { ...ACT4, colors: { p: '#f4f0e0', s: '#ffffff', t: '#a8b8c8' } });
A('head', 'narwhal_helm', 'Narwhal Helm', 'rare', 'heavy', 3, { armor: 14, stunRes: 0.25, res: { frost: 0.1 } }, { ...ACT4, shape: 'crest', colors: NARWHAL });
A('body', 'narwhal_do', 'Narwhal Dō', 'epic', 'heavy', 3, { armor: 22, kbRes: 0.3, res: { frost: 0.1 } }, { ...ACT4, shape: 'plate', colors: NARWHAL });
A('legs', 'narwhal_haidate', 'Narwhal Haidate', 'rare', 'heavy', 3, { armor: 13, contact: 0.2 }, { ...ACT4, shape: 'haidate', colors: NARWHAL });
A('feet', 'narwhal_boots', 'Narwhal Boots', 'rare', 'heavy', 3, { armor: 12, iceGrip: 1 }, { ...ACT4, shape: 'boot', colors: NARWHAL });
I('kashira', 'kashira_narwhal', 'Tusk Cap', 'rare', { crit: 0.11, kb: 0.2 }, { ...ACT4, colors: { p: NARWHAL.t, s: NARWHAL.p } });

// Every part belongs to a set. Parts that name theirs above keep it; this
// table places the rest (bonuses and powers: data/sets.js).
// ---------------- Path of the Edge (katana road, K-1 to K-20) ----------------
const PATH = { act: 7, road: 'katana' };
const ZAN = { p: '#e8ecf4', s: '#5a6a9a', t: '#9fd8ff' };
const MOON = { p: '#2c2a44', s: '#e8d8a0', t: '#c8b8ff' };
I('blade', 'zanshin_blade', 'Zanshin Blade', 'epic', { dmg: 29, reach: 30, aspd: 0.05 }, { ...PATH, set: 'zanshin', colors: { p: '#dfe8f8', s: '#ffffff', t: '#6a8ac8' }, desc: 'The cut is over. The blade has not heard yet.' });
I('tsuka', 'tsuka_zanshin', 'Still-mind Wrap', 'rare', { aspd: 0.15, crit: 0.03 }, { ...PATH, set: 'zanshin', colors: { p: ZAN.s, s: ZAN.p } });
I('saya', 'saya_zanshin', 'Lingering Saya', 'rare', { move: 0.05, cdr: 0.09, draw: 0.15 }, { ...PATH, set: 'zanshin', colors: { p: ZAN.p, s: ZAN.t } });
A('head', 'zanshin_kasa', 'Zanshin Kasa', 'rare', 'light', 1, { armor: 7, crit: 0.04 }, { ...PATH, set: 'zanshin', shape: 'kasa', colors: ZAN });
A('body', 'zanshin_haori', 'Zanshin Haori', 'epic', 'light', 1, { move: 0.07, armor: 11, cdr: 0.06 }, { ...PATH, set: 'zanshin', shape: 'haori', colors: ZAN });
A('legs', 'zanshin_hakama', 'Zanshin Hakama', 'rare', 'light', 1, { dash: 0.15, armor: 7, move: 0.03 }, { ...PATH, set: 'zanshin', shape: 'hakama', colors: ZAN });
A('feet', 'zanshin_tabi', 'Zanshin Tabi', 'rare', 'light', 1, { move: 0.06, armor: 5, jump: 0.04 }, { ...PATH, set: 'zanshin', shape: 'tabi', colors: ZAN });
I('blade', 'twinmoon_blade', 'Twin Moon Blade', 'epic', { dmg: 31, reach: 29, crit: 0.05 }, { ...PATH, set: 'twinmoon', colors: { p: '#c8b8ff', s: '#fff4d0', t: '#4a3a8a' }, desc: 'One of a pair. The other is wherever this one is not.' });
I('tsuba', 'tsuba_twinmoon', 'Crescent Guard', 'rare', { parry: 4, armor: 12 }, { ...PATH, set: 'twinmoon', shape: 'ring', colors: { p: MOON.s, s: MOON.t } });
I('kashira', 'kashira_twinmoon', 'New Moon Cap', 'rare', { crit: 0.11, kb: 0.2 }, { ...PATH, set: 'twinmoon', colors: { p: MOON.p, s: MOON.s } });
I('charm', 'charm_twinmoon', 'Two Moons Charm', 'rare', { luck: 0.12, cdr: 0.07 }, { ...PATH, set: 'twinmoon', colors: { p: MOON.s, s: MOON.t } });
A('head', 'twinmoon_kabuto', 'Twin Moon Kabuto', 'rare', 'heavy', 3, { armor: 19, crit: 0.03 }, { ...PATH, set: 'twinmoon', shape: 'kabuto', colors: MOON });
A('body', 'twinmoon_do', 'Twin Moon D\u014D', 'epic', 'heavy', 3, { armor: 28, kbRes: 0.3 }, { ...PATH, set: 'twinmoon', shape: 'plate', colors: MOON });
A('legs', 'twinmoon_haidate', 'Twin Moon Haidate', 'rare', 'heavy', 3, { armor: 18, contact: 0.15 }, { ...PATH, set: 'twinmoon', shape: 'haidate', colors: MOON });

const SET_PARTS = {
  wanderer: 'wakizashi_steel tsuba_open tsuka_silk saya_wood kashira_horn charm_cord kasa kimono hakama waraji',
  ashigaru: 'nodachi_steel tsuba_iron tsuka_leather saya_lacquer kashira_brass charm_coin jingasa padded_do haidate suneate',
  ronin: 'iron_blade tsuba_wide tsuka_cotton saya_red kashira_iron charm_bell hachimaki haori trousers tabi',
  ironguard: 'tamahagane tsuba_bronze kashira_silver iron_kabuto lamellar_do iron_haidate kogake',
  festival: 'frost_iron tsuka_rayskin saya_ash charm_jade travel_hat happi ninja_wraps geta',
  pathfinder: 'dash_slice flame_guard gale_sheath stonebreaker spirit_charm',
  celestial: 'sun_kabuto dragon_do phantom_hakama cloud_geta',
  shadow: 'obsidian_edge kagemusha_guard vampiric_wrap echo_saya kunai_bandolier shadowstep_hakama',
  dragon: 'dragonfang ember_steel dragon_kabuto ember_geta phoenix_feather tsuba_dragon dragon_haidate',
  tengu: 'tengu_kasa wind_haori cloudstep_tabi cyclone_wrap blossom_charm tengu_hakama',
  avalanche: 'glacier_edge tidebreaker yeti_hood avalanche_do shoal_boots tsuba_snow avalanche_haidate',
  jadetiger: 'jade_blade tsuba_lotus tsuka_tiger kashira_tiger charm_fortune saya_jade',
  firefly: 'firefly_kasa firefly_haori firefly_wraps firefly_sandals saya_firefly charm_firefly',
  tortoise: 'tortoise_helm tortoise_shell tortoise_haidate tortoise_boots tsuba_tortoise kashira_tortoise',
  salamander: 'salamander_blade salamander_band salamander_robe salamander_wraps salamander_tabi tsuka_salamander',
  narwhal: 'narwhal_tusk narwhal_helm narwhal_do narwhal_haidate narwhal_boots kashira_narwhal',
  crystal: 'mirror_guard geode_do',
  magma: 'magma_edge',
  frostlotus: 'moonfrost frostbloom',
  storm: 'stormglass thunderclap thunderhead drum_wrap',
  spirit: 'rotbane spirit_sheath grove_wraps',
  ironwood: 'earthsplitter ironbark_do iron_shod thornward_haidate',
};
for (const set in SET_PARTS) {
  for (const id of SET_PARTS[set].split(' ')) {
    const d = list.find((x) => x.id === id);
    if (!d || d.set) throw new Error('set table: ' + set + ' / ' + id);
    d.set = set;
  }
}

// ---------------- Path of the Mountain (mace road, M-1 to M-20) ----------------
// (listed as sword parts, like all others; data/mace.js reforges them)
const MOUNT = { act: 7, road: 'mace' };
const TITAN = { p: '#8a8078', s: '#ffb06a', t: '#4a4440' };
const THUNDER = { p: '#4a5a78', s: '#ffe95c', t: '#a8c8e8' };
I('blade', 'titan_blade', 'Titan Blade', 'epic', { dmg: 31, reach: 27, aspd: -0.05 }, { ...MOUNT, set: 'titan', colors: { p: '#9a8e84', s: '#ffd0a0', t: '#5a5048' }, desc: 'A piece of the mountain that wanted to be lower.' });
I('tsuba', 'titan_guard', 'Titan Guard', 'rare', { parry: 3, armor: 9 }, { ...MOUNT, set: 'titan', shape: 'square', colors: { p: TITAN.p, s: TITAN.s } });
I('kashira', 'titan_cap', 'Titan Cap', 'rare', { kb: 0.3, crit: 0.05 }, { ...MOUNT, set: 'titan', colors: { p: TITAN.p, s: TITAN.s } });
A('head', 'titan_kabuto', 'Titan Kabuto', 'rare', 'heavy', 3, { armor: 15, kbRes: 0.2 }, { ...MOUNT, set: 'titan', shape: 'kabuto', colors: TITAN });
A('body', 'titan_do', 'Titan Dō', 'epic', 'heavy', 3, { armor: 25, kbRes: 0.3 }, { ...MOUNT, set: 'titan', shape: 'plate', colors: TITAN });
A('legs', 'titan_haidate', 'Titan Haidate', 'rare', 'heavy', 3, { armor: 17, contact: 0.2 }, { ...MOUNT, set: 'titan', shape: 'haidate', colors: TITAN });
// The key part of the road: works from the bag, like the others
A('feet', 'cloudbreaker_boots', 'Cloudbreaker Boots', 'legendary', 'light', 1, { armor: 8, jump: 0.08, move: 0.04 }, { ...MOUNT, set: 'titan', ability: 'cloudbreaker', key: true, drop: false, shape: 'boot', colors: { p: '#e8f0ff', s: '#ffb06a', t: '#7a9fd9' }, desc: 'Hold jump. The sky is closer than it looks.' });
I('blade', 'thunder_blade', 'Thunderhead Blade', 'epic', { dmg: 28, reach: 28, el: 'shock', crit: 0.04 }, { ...MOUNT, set: 'thundermace', colors: { p: '#6a7a9a', s: '#ffe95c', t: '#2c3a5a' }, desc: 'It hums before the storm does.' });
I('tsuka', 'thunder_grip', 'Thunderhead Wrap', 'rare', { aspd: 0.14, crit: 0.02 }, { ...MOUNT, set: 'thundermace', colors: { p: THUNDER.p, s: THUNDER.s } });
I('saya', 'thunder_saya', 'Thunderhead Saya', 'rare', { draw: 0.25, cdr: 0.08 }, { ...MOUNT, set: 'thundermace', colors: { p: THUNDER.p, s: THUNDER.s } });
I('charm', 'thunder_charm', 'Bottled Thunder', 'rare', { crit: 0.05, luck: 0.05 }, { ...MOUNT, set: 'thundermace', colors: { p: '#ffe95c', s: '#7a9fd9' } });
A('head', 'thunder_kasa', 'Thunderhead Kasa', 'rare', 'light', 1, { armor: 8, jump: 0.04 }, { ...MOUNT, set: 'thundermace', shape: 'kasa', colors: THUNDER });
A('body', 'thunder_haori', 'Thunderhead Haori', 'epic', 'light', 1, { armor: 12, move: 0.05, res: { shock: 0.2 } }, { ...MOUNT, set: 'thundermace', shape: 'haori', colors: THUNDER });
A('legs', 'thunder_hakama', 'Thunderhead Hakama', 'rare', 'light', 1, { armor: 8, move: 0.04, jump: 0.03 }, { ...MOUNT, set: 'thundermace', shape: 'hakama', colors: THUNDER });

// ---------------- Path of Lightning (spear road, S-1 to S-20) ----------------
const STORMY = { act: 7, road: 'spear' };
const WINDR = { p: '#e8f4e0', s: '#5ab88a', t: '#2a6a5a' };
const RAI = { p: '#3a448a', s: '#ffe95c', t: '#a8e8ff' };
I('blade', 'windrider_blade', 'Windrider Blade', 'epic', { dmg: 30, reach: 30, aspd: 0.04 }, { ...STORMY, set: 'windrider', colors: { p: '#dff0e8', s: '#ffffff', t: '#5ab88a' }, desc: 'It leans the way you are going.' });
I('tsuba', 'windrider_guard', 'Windrider Guard', 'rare', { parry: 3, move: 0.04 }, { ...STORMY, set: 'windrider', shape: 'ring', colors: { p: WINDR.s, s: WINDR.p } });
I('saya', 'windrider_saya', 'Windrider Saya', 'rare', { move: 0.05, cdr: 0.07, draw: 0.12 }, { ...STORMY, set: 'windrider', colors: { p: WINDR.t, s: WINDR.p } });
A('head', 'windrider_band', 'Windrider Band', 'rare', 'light', 1, { armor: 7, move: 0.03 }, { ...STORMY, set: 'windrider', shape: 'band', colors: WINDR });
A('body', 'windrider_haori', 'Windrider Haori', 'epic', 'light', 1, { armor: 12, move: 0.06, windRes: 0.3 }, { ...STORMY, set: 'windrider', shape: 'haori', colors: WINDR });
A('legs', 'windrider_hakama', 'Windrider Hakama', 'rare', 'light', 1, { armor: 8, move: 0.04, dash: 0.1 }, { ...STORMY, set: 'windrider', shape: 'hakama', colors: WINDR });
// The key part of the road: works from the bag, like the others
A('feet', 'swiftness_boots', 'Boots of Swiftness', 'legendary', 'light', 1, { armor: 8, move: 0.08 }, { ...STORMY, set: 'windrider', ability: 'swiftness', key: true, drop: false, shape: 'boot', colors: { p: '#7ae0c8', s: '#ffe95c', t: '#2a6a7a' }, desc: 'They have somewhere to be.' });
I('blade', 'raiju_blade', 'Raiju Fang', 'epic', { dmg: 28, reach: 29, el: 'shock', crit: 0.05 }, { ...STORMY, set: 'raiju', colors: { p: '#fff3a6', s: '#ffffff', t: '#4a5ad0' }, desc: 'It was given, not taken. It ran back to be given.' });
I('tsuka', 'raiju_wrap', 'Raiju Wrap', 'rare', { aspd: 0.15, crit: 0.02 }, { ...STORMY, set: 'raiju', colors: { p: RAI.p, s: RAI.s } });
I('kashira', 'raiju_cap', 'Raiju Claw Cap', 'rare', { crit: 0.1, kb: 0.15 }, { ...STORMY, set: 'raiju', colors: { p: RAI.s, s: RAI.t } });
I('charm', 'raiju_charm', 'Tuft of Lightning', 'rare', { cdr: 0.07, crit: 0.04 }, { ...STORMY, set: 'raiju', colors: { p: RAI.s, s: RAI.p } });
A('head', 'raiju_mask', 'Raiju Mask', 'rare', 'light', 1, { armor: 8, crit: 0.04 }, { ...STORMY, set: 'raiju', shape: 'band', colors: RAI });
A('body', 'raiju_haori', 'Raiju Haori', 'epic', 'light', 1, { armor: 13, move: 0.05, res: { shock: 0.25 } }, { ...STORMY, set: 'raiju', shape: 'haori', colors: RAI });
A('legs', 'raiju_hakama', 'Raiju Hakama', 'rare', 'light', 1, { armor: 8, move: 0.05 }, { ...STORMY, set: 'raiju', shape: 'hakama', colors: RAI });

export const ITEMS = Object.fromEntries(list.map((d) => [d.id, d]));
export const ITEM_LIST = list;

export function itemsBy(slot, rarity) {
  return list.filter((d) => (!slot || d.slot === slot) && (!rarity || d.rarity === rarity));
}
// act: only items from this act or earlier (untagged items are Act 1)
// road: parts of the three roads only drop on their own
export function droppable(slot, rarity, act = 99, road = null) {
  return itemsBy(slot, rarity).filter((d) => d.drop !== false && d.rarity !== 'mythical' && (d.act || 1) <= act && (!d.road || !road || d.road === road));
}
export const rarityIndex = (def) => RARITY[def.rarity].i;

// New-game choices (spec: pick 1 of 3 commons per katana slot, then 1 of 3 outfits).
export const STARTER_KATANA = {
  blade: ['iron_blade', 'nodachi_steel', 'wakizashi_steel'],
  tsuba: ['tsuba_iron', 'tsuba_wide', 'tsuba_open'],
  tsuka: ['tsuka_cotton', 'tsuka_leather', 'tsuka_silk'],
  saya: ['saya_lacquer', 'saya_wood', 'saya_red'],
  kashira: ['kashira_iron', 'kashira_brass', 'kashira_horn'],
  charm: ['charm_cord', 'charm_bell', 'charm_coin'],
};
export const STARTER_OUTFITS = [
  { id: 'wanderer', name: 'Wanderer', desc: 'Light and quick.', items: { head: 'kasa', body: 'kimono', legs: 'hakama', feet: 'waraji' } },
  { id: 'ashigaru', name: 'Ashigaru', desc: 'Heavier, sturdier.', items: { head: 'jingasa', body: 'padded_do', legs: 'haidate', feet: 'tabi' } },
  { id: 'ronin', name: 'Ronin', desc: 'A bit of both.', items: { head: 'hachimaki', body: 'haori', legs: 'hakama', feet: 'suneate' } },
];
