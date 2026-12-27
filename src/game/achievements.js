// Achievements (P15): ~40 goals checked after runs and at key moments.
// Each test reads only the save (and optionally the run that just ended).
import { toast } from './ui/dom.js';
import { audio } from '../core/audio.js';
import { lastLevel } from '../data/campaign.js';
import { ITEMS } from '../data/items.js';
import { FRUITS } from '../data/fruits.js';
import { isCampaignLevel } from '../core/save.js';

const cleared = (s, id) => !!s.best[id];
const owns = (s, pred) => s.inventory.some((it) => ITEMS[it.id] && pred(ITEMS[it.id]));
const stars = (s) => Object.keys(s.best).filter(isCampaignLevel).reduce((a, k) => a + (s.best[k].stars || 0), 0);
const kills = (s, t) => (s.stats.killsBy && s.stats.killsBy[t]) || 0;
const secrets = (s) => Object.values((s.flags && s.flags.secrets) || {}).reduce((a, v) => a + v.length, 0);

export const ACHIEVEMENTS = [
  { id: 'first_blood', name: 'First Slice', desc: 'Slice your first fruit.', test: (s) => s.stats.kills >= 1 },
  { id: 'slicer_100', name: 'Orchard Keeper', desc: 'Slice 100 fruit.', test: (s) => s.stats.kills >= 100 },
  { id: 'slicer_1000', name: 'Fruit Bane', desc: 'Slice 1,000 fruit.', test: (s) => s.stats.kills >= 1000 },
  { id: 'clear_1_1', name: 'The Road Begins', desc: 'Clear Bamboo Gate.', test: (s) => cleared(s, '1-1') },
  { id: 'clear_1_4', name: 'Good Samaritan', desc: 'Rescue the merchant.', test: (s) => !!s.flags.shop },
  { id: 'clear_act1', name: 'Shogun Slayer', desc: 'Defeat the Suika Shogun.', test: (s) => cleared(s, lastLevel(1)) },
  { id: 'clear_act2', name: 'Echoes Silenced', desc: 'Defeat the Durian Daimyo.', test: (s) => cleared(s, lastLevel(2)) },
  { id: 'clear_act3', name: 'Wyrmslayer', desc: 'Defeat the Dragonfruit Wyrm.', test: (s) => cleared(s, lastLevel(3)) },
  { id: 'rival_duel', name: 'Steel on Steel', desc: 'Win the duel with Kage.', test: (s) => cleared(s, '2-6') },
  { id: 'mythic_2', name: 'It Stirs', desc: 'Claim the Mythical Tsuba.', test: (s) => owns(s, (d) => d.id === 'mythic_tsuba') },
  { id: 'caches_all', name: 'Old Roads, New Eyes', desc: 'Open every hidden cache on Orchard Road.', test: (s) => ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8', '1-9'].every((id) => ((s.flags.secrets && s.flags.secrets[id]) || []).includes('r1')) },
  { id: 'pedia_act23', name: 'Spelunker', desc: 'Record every Act 2 and Act 3 fruit in the Fruitpedia.', test: (s) => Object.keys(FRUITS).filter((k) => (FRUITS[k].act === 2 || FRUITS[k].act === 3) && !FRUITS[k].captain).every((k) => s.pedia && s.pedia[k]) },
  { id: 'mythic_1', name: 'It Sleeps', desc: 'Claim the Mythical Blade.', test: (s) => owns(s, (d) => d.id === 'mythic_blade') },
  { id: 'key_dash', name: 'Cut the Air', desc: 'Earn the Dash-Slice Handle.', test: (s) => owns(s, (d) => d.id === 'dash_slice') },
  { id: 'key_flame', name: 'Fireproof', desc: 'Earn the Flame Guard.', test: (s) => owns(s, (d) => d.id === 'flame_guard') },
  { id: 'stars_10', name: 'Rising Star', desc: 'Earn 10 stars.', test: (s) => stars(s) >= 10 },
  { id: 'stars_30', name: 'Constellation', desc: 'Earn 30 stars.', test: (s) => stars(s) >= 30 },
  { id: 'secret_1', name: 'Curious', desc: 'Find a secret chest.', test: (s) => secrets(s) >= 1 },
  { id: 'secret_10', name: 'Treasure Hunter', desc: 'Find 10 secret chests.', test: (s) => secrets(s) >= 10 },
  { id: 'parry_1', name: 'Perfect Timing', desc: 'Land a perfect parry.', test: (s) => s.stats.perfectParries >= 1 },
  { id: 'parry_50', name: 'Iron Wall', desc: 'Land 50 perfect parries.', test: (s) => s.stats.perfectParries >= 50 },
  { id: 'cut_1', name: 'Clean Cut', desc: 'Land a Perfect Cut.', test: (s) => s.stats.perfectCuts >= 1 },
  { id: 'cut_100', name: 'Surgeon', desc: 'Land 100 Perfect Cuts.', test: (s) => s.stats.perfectCuts >= 100 },
  { id: 'multi_1', name: 'Fruit Salad', desc: 'Slice 3 fruit with one swing.', test: (s) => s.stats.multiCuts >= 1 },
  { id: 'combo_20', name: 'Flowing Water', desc: 'Reach a 20-hit combo.', test: (s) => s.stats.bestCombo >= 20 },
  { id: 'combo_50', name: 'Endless River', desc: 'Reach a 50-hit combo.', test: (s) => s.stats.bestCombo >= 50 },
  { id: 'nohit', name: 'Untouchable', desc: 'Clear a level without taking damage.', test: (s, c) => c && c.run && c.outcome === 'clear' && c.run.damageTaken === 0 },
  { id: 'boss_clean', name: 'Flawless Duel', desc: 'Beat a boss without taking damage.', test: (s, c) => c && c.run && c.run.bossKilled && c.run.bossHurt === 0 },
  { id: 'speed_1_1', name: 'Swift Ronin', desc: 'Clear Bamboo Gate in under 40 seconds.', test: (s) => s.best['1-1'] && s.best['1-1'].time < 40 * 60 },
  { id: 'escape', name: 'Vanishing Act', desc: 'Escape a level with a smoke bomb.', test: (s, c) => c && c.outcome === 'escape' },
  { id: 'eat_10', name: 'Gourmet', desc: 'Eat 10 dishes in levels.', test: (s) => s.stats.foodEaten >= 10 },
  { id: 'gold_1000', name: 'Deep Pockets', desc: 'Hold 1,000 gold.', test: (s) => s.gold >= 1000 },
  { id: 'legendary', name: 'Legend in Hand', desc: 'Own a Legendary item.', test: (s) => owns(s, (d) => d.rarity === 'legendary' && !d.key) },
  { id: 'epic', name: 'Epic Find', desc: 'Own an Epic item.', test: (s) => owns(s, (d) => d.rarity === 'epic') },
  { id: 'fuse', name: 'Smith\'s Apprentice', desc: 'Fuse three items.', test: (s) => s.stats.fused >= 1 },
  { id: 'salvage_10', name: 'Recycler', desc: 'Salvage 10 items.', test: (s) => s.stats.salvaged >= 10 },
  { id: 'heavy', name: 'Walking Fortress', desc: 'Clear a level in heavy armour.', test: (s, c) => c && c.outcome === 'clear' && c.heavy },
  { id: 'set', name: 'Matching Set', desc: 'Wear a full set bonus.', test: (s, c) => c && c.fullSet },
  { id: 'dye', name: 'Fashion Ronin', desc: 'Dye a piece of armour.', test: (s) => s.inventory.some((it) => it.dye) },
  { id: 'quests_3', name: 'Helping Hand', desc: 'Complete 3 village side quests.', test: (s) => Object.values(s.quests).filter((q) => q.claimed).length >= 3 },
  { id: 'pedia_all1', name: 'Naturalist', desc: 'Record every Act 1 fruit in the Fruitpedia.', test: (s) => Object.keys(FRUITS).filter((k) => FRUITS[k].act === 1 && !FRUITS[k].captain && FRUITS[k].pedia !== false).every((k) => s.pedia[k]) },
  { id: 'captains_9', name: 'Captain Collector', desc: 'Defeat the first nine Captains of Act 1.', test: (s) => ['captain_ringo', 'captain_sakuranbo', 'captain_budou', 'captain_bananza', 'captain_kokonattsu', 'captain_suika', 'captain_kinringo', 'captain_futago', 'captain_kyoho'].every((k) => kills(s, k) > 0) },
  { id: 'dojo_10', name: 'Dojo Initiate', desc: 'Survive 10 waves in the Dojo Trials.', test: (s) => (s.dojo && s.dojo.best) >= 10 },
  { id: 'dojo_25', name: 'Dojo Master', desc: 'Survive 25 waves in the Dojo Trials.', test: (s) => (s.dojo && s.dojo.best) >= 25 },
  { id: 'hard', name: 'The Hard Road', desc: 'Clear a level on Hard.', test: (s, c) => c && c.outcome === 'clear' && s.difficulty === 'hard' },
  { id: 'time_1h', name: 'Dedicated', desc: 'Play for an hour.', test: (s) => s.stats.playTime >= 3600 },
  // Acts 4-6, the ending and New Game+
  { id: 'clear_act4', name: 'Thaw', desc: 'Defeat the Frost Matriarch.', test: (s) => cleared(s, lastLevel(4)) },
  { id: 'clear_act5', name: 'Eye of the Storm', desc: 'Defeat the Thunder Oni.', test: (s) => cleared(s, lastLevel(5)) },
  { id: 'rival_duel2', name: 'Cold Steel', desc: 'Win the duel with Kage on the Frost Peaks.', test: (s) => cleared(s, '4-5') },
  { id: 'rival_duel3', name: 'Brothers in Steel', desc: 'Win the last duel with Kage.', test: (s) => cleared(s, '6-5') },
  { id: 'ending', name: 'Heart of the Orchard', desc: 'Cut the Rotten Heart and see the ending.', test: (s) => !!s.flags.ended },
  { id: 'key_gale', name: 'Ride the Wind', desc: 'Earn the Gale Sheath.', test: (s) => owns(s, (d) => d.id === 'gale_sheath') },
  { id: 'key_stone', name: 'Rockbreaker', desc: 'Earn the Stonebreaker Pommel.', test: (s) => owns(s, (d) => d.id === 'stonebreaker') },
  { id: 'key_spirit', name: 'Spirit Sight', desc: 'Earn the Spirit Charm.', test: (s) => owns(s, (d) => d.id === 'spirit_charm') },
  { id: 'awakened', name: 'A Thousand Cuts', desc: 'Own all six Mythical katana parts and wake the blade.', test: (s) => ['mythic_blade', 'mythic_tsuba', 'mythic_tsuka', 'mythic_saya', 'mythic_kashira', 'mythic_charm'].every((id) => owns(s, (d) => d.id === id)) },
  { id: 'spirit_chest', name: 'What the Spirits Hide', desc: 'Open a spirit chest on the map.', test: (s) => Object.keys(s.chests || {}).some((k) => k.startsWith('sp_')) },
  { id: 'secret_armour', name: 'Hidden Arsenal', desc: 'Own a piece of secret mythical armour.', test: (s) => owns(s, (d) => d.secret) },
  { id: 'secret_armour_all', name: 'Legend Clad', desc: 'Own all four pieces of secret mythical armour.', test: (s) => ['sun_kabuto', 'dragon_do', 'phantom_hakama', 'cloud_geta'].every((id) => owns(s, (d) => d.id === id)) },
  { id: 'pedia_act456', name: 'Far Wanderer', desc: 'Record every Act 4, 5 and 6 fruit in the Fruitpedia.', test: (s) => Object.keys(FRUITS).filter((k) => FRUITS[k].act >= 4 && FRUITS[k].act <= 6 && !FRUITS[k].captain && FRUITS[k].pedia !== false).every((k) => s.pedia && s.pedia[k]) },
  { id: 'dojo_50', name: 'Dojo Legend', desc: 'Survive 50 waves in the Dojo Trials.', test: (s) => (s.dojo && s.dojo.best) >= 50 },
  { id: 'ng_1', name: 'The Second Road', desc: 'Begin New Game+.', test: (s) => (s.ng || 0) >= 1 },
  { id: 'ng_end', name: 'Twice Told', desc: 'See the ending in New Game+.', test: (s) => !!(s.flags.ended1 || s.flags.ended2 || s.flags.ended3) },
  // the three roads (prompt_4)
  { id: 'fork', name: 'The Fork', desc: 'Choose a weapon after the ending.', test: (s) => !!s.path },
  { id: 'road_katana', name: 'Edge of Edges', desc: 'Walk the Path of the Edge to its end.', test: (s) => !!s.flags.road_katana || cleared(s, 'K-20') },
  { id: 'road_mace', name: 'Mountain Mover', desc: 'Walk the Path of the Falling Mountain to its end.', test: (s) => !!s.flags.road_mace || cleared(s, 'M-20') },
  { id: 'road_spear', name: 'Faster Than Thunder', desc: 'Run the Path of Lightning to its end.', test: (s) => !!s.flags.road_spear || cleared(s, 'S-20') },
  { id: 'road_all', name: 'All Three Roads', desc: 'Finish all three paths, one each playthrough.', test: (s) => ['katana', 'mace', 'spear'].every((k) => s.flags['road_' + k] || s.ach['road_' + k]) },
  { id: 'key_boots', name: 'Head in the Clouds', desc: 'Find the Cloudbreaker Boots.', test: (s) => owns(s, (d) => d.id === 'cloudbreaker_boots') },
  { id: 'key_swift', name: 'Somewhere to Be', desc: 'Find the Boots of Swiftness.', test: (s) => owns(s, (d) => d.id === 'swiftness_boots') },
  { id: 'lychee_1', name: 'Caught It', desc: 'Slice a Lightning Lychee.', test: (s) => kills(s, 'lightning_lychee') >= 1 },
  { id: 'lychee_15', name: 'It Never Learns', desc: 'Slice 15 Lightning Lychees.', test: (s) => kills(s, 'lightning_lychee') >= 15 },
  { id: 'pedia_roads', name: 'Roads Less Travelled', desc: 'Record every fruit of one of the three roads in the Fruitpedia.', test: (s) => ['katana', 'mace', 'spear'].some((r) => { const l = Object.keys(FRUITS).filter((k) => FRUITS[k].act === 7 && (FRUITS[k].road || 'katana') === r); return l.length > 0 && l.every((k) => (s.pedia || {})[k]); }) },
];

export const achievements = {
  // Returns the newly unlocked achievements and toasts them.
  check(save, ctx = {}) {
    if (!save) return [];
    save.ach = save.ach || {};
    const got = [];
    for (const a of ACHIEVEMENTS) {
      if (save.ach[a.id]) continue;
      let ok = false;
      try {
        ok = !!a.test(save, ctx);
      } catch {
        ok = false;
      }
      if (ok) {
        save.ach[a.id] = Date.now();
        got.push(a);
      }
    }
    got.forEach((a, i) => setTimeout(() => {
      toast('\u2605 Achievement: ' + a.name, 2600);
      audio.play('uiOk');
    }, 400 + i * 900));
    return got;
  },
  count(save) {
    return Object.keys((save && save.ach) || {}).length;
  },
};
