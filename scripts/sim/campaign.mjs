#!/usr/bin/env node
// Whole-game campaign sim (M7): the human-like bot plays 1-1 to 6-10 on one
// save, banking every run with the real progress code (drops, first-clear
// rewards, key parts, star rewards), re-equipping its best gear between levels
// the way a player would, and retrying a level it fails. Then it starts New
// Game+ and plays the first act again. Writes reports/campaign-<stamp>.md.
// Usage: node scripts/sim/campaign.mjs [campaigns=3] [--difficulty normal] [--ng] [--verbose]
import fs from 'node:fs';
import { World } from '../../src/game/sim/world.js';
import { computeStats } from '../../src/game/sim/equipment.js';
import { getLevel, allLevelIds, levelDef, loadPath } from '../../src/data/levels.js';
import { pathIds } from '../../src/data/paths.js';
import { ITEMS, STARTER_KATANA, STARTER_OUTFITS, SLOTS, KATANA_SLOTS } from '../../src/data/items.js';
import { RARITIES } from '../../src/data/rarity.js';
import { newSave, equippedIds, itemByUid, activeSecond, equipSecond, migrate, addItem } from '../../src/core/save.js';
import { bankRun, chooseWeapon, healthBars, levelState, startNewGamePlus, addFood } from '../../src/game/progress.js';
import { BotPolicy, TerrainView, toFrame } from '../bot/policy.js';

const argVal = (name) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : null; };
const N = parseInt(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '3', 10);
const difficulty = argVal('--difficulty') || 'normal';
const verbose = process.argv.includes('--verbose');
const withNg = process.argv.includes('--ng');
const MAX_FRAMES = 60 * 60 * 14;
// Bot skill profiles: reaction window (frames), fumble rate, aim error.
const SKILLS = {
  skilled: { reaction: [11, 18], mistake: 0.07, aimErrDeg: 8 },
  average: { reaction: [13, 22], mistake: 0.2, aimErrDeg: 10 },
  novice: { reaction: [16, 28], mistake: 0.35, aimErrDeg: 13 },
};
const skill = SKILLS[argVal('--skill') || 'skilled'];
const MAX_TRIES = +(argVal('--tries') || 4); // --go-on: carry on after a level it cannot clear
// --no-second: never wear the second sword. --road [katana|mace|spear]: go on along that road after 6-10.
// --from save.json: start from that save (DUMP=K-1 writes one per campaign, before the road);
// with --ngplus it takes the --road weapon and starts New Game+ at 1-1 with it.
const noSecond = process.argv.includes('--no-second'), withRoad = process.argv.includes('--road');
const ROAD = ['katana', 'mace', 'spear'].includes(argVal('--road')) ? argVal('--road') : 'katana', FIRST = pathIds(ROAD)[0];
const sample = process.argv.includes('--go-on'); // each level on its own
const fromSave = argVal('--from'), ngPlus = process.argv.includes('--ngplus');
if (withRoad) await loadPath(ROAD);
const offHand = (save) => (noSecond ? null : activeSecond(save));

const keysOf = (save) => [...new Set(save.inventory.map((it) => ITEMS[it.id]).filter((d) => d && d.key && d.ability).map((d) => d.ability))];

// A scalar "how good is this loadout" a player would roughly feel: damage
// output times survivability, with a style preference for armour weight.
function power(eq, keys, style, second = null) {
  const s = computeStats(eq, { keys, second });
  const dps = s.damage * (1 + s.critChance) * s.aspdMult * (1 + (s.dmgPct || 0)) * (s.awakened ? 2.2 : 1);
  const tank = (1 + s.armor / 40) / (1 - Math.min(0.6, s.dr || 0));
  const speed = s.moveMult;
  const pref = style === 'heavy' ? tank * 1.2 : style === 'light' ? speed * 1.3 : 1;
  const off = s.second ? 1 + (0.5 * s.second.damage) / s.damage : 1;
  return off * dps * tank * speed * pref * (1 + s.actives.length * 0.06);
}

// Greedy re-equip: per slot, try every owned item and keep what raises power.
export function autoEquip(save, style) {
  const keys = keysOf(save);
  const eq = () => equippedIds(save);
  for (let pass = 0; pass < 2; pass++) {
    for (const slot of SLOTS) {
      let best = save.equipped[slot], bestP = power(eq(), keys, style);
      for (const it of save.inventory) {
        const d = ITEMS[it.id];
        if (!d || d.slot !== slot || d.key) continue;
        const trial = { ...eq(), [slot]: it.id };
        const pw = power(trial, keys, style);
        if (pw > bestP * 1.001) { bestP = pw; best = it.uid; }
      }
      if (save.second && save.second[slot] === best) delete save.second[slot];
      save.equipped[slot] = best;
    }
  }
  // then the second sword, out of what is left
  if (!save.second || noSecond) return;
  for (const slot of KATANA_SLOTS) {
    let best = null, bestP = 0;
    for (const it of save.inventory) {
      const d = ITEMS[it.id];
      if (!d || d.slot !== slot || d.key || save.equipped[slot] === it.uid) continue;
      const sec = { ...(activeSecond(save) || { blade: 'wakizashi_steel' }), [slot]: it.id };
      const pw = power(eq(), keys, style, sec);
      if (pw > bestP) { bestP = pw; best = it.uid; }
    }
    if (best) equipSecond(save, best);
  }
}

function playLevel(save, id, seed, style) {
  const keys = keysOf(save);
  const stats = computeStats(equippedIds(save), { keys, second: offHand(save), weapon: save.weapon });
  const world = new World({
    levelData: getLevel(id), stats, name: 'BOT', seed, viewW: 427, viewH: 240, difficulty: save.difficulty, bars: healthBars(save),
    food: { ...save.food }, quick: save.quick, foundSecrets: [], ng: save.ng || 0,
  });
  const bot = new BotPolicy({ seed: seed ^ 0x5bd1, ...skill });
  const tv = new TerrainView(world.level);
  let outcome = 'fail';
  let bossAt = null, bossDeaths = 0;
  const deathXs = [], pitXs = [];
  for (let i = 0; i < MAX_FRAMES; i++) {
    if (world.bossActive && bossAt == null) bossAt = world.run.frames;
    if (world.state === 'dead' && bossAt != null) bossDeaths++;
    if (world.state === 'dead') {
      if (!world.respawn()) break;
      bot.reset();
    }
    if (world.state === 'clearing') outcome = 'clear'; // stay for the loot, like a player
    if (world.state === 'cleared') { outcome = 'clear'; break; }
    const obs = world.observe();
    obs.reach = world.stats.reachPx;
    world.step(toFrame(bot.decide(obs, tv)));
    for (const e of world.drainEvents()) {
      if (e.type === 'bossIntro' && e.cutscene) world.startBoss();
      if (e.type === 'death') deathXs.push(Math.round(e.x / 16));
      if (e.type === 'pit' || e.type === 'lava') pitXs.push(Math.round(e.x / 16));
    }
  }
  const res = bankRun(save, id, world, outcome);
  world.run.deathXs = deathXs;
  world.run.pitXs = pitXs;
  return { outcome, res, run: world.run, x: Math.round(world.player.x / 16), weight: stats.weightClass, bossFrames: bossAt != null ? world.run.frames - bossAt : 0, bossDeaths };
}

function campaign(k, ids) {
  const kat = {};
  for (const s in STARTER_KATANA) kat[s] = STARTER_KATANA[s][k % 3];
  const outfit = STARTER_OUTFITS[k % STARTER_OUTFITS.length];
  const style = outfit.id === 'ashigaru' ? 'heavy' : outfit.id === 'wanderer' ? 'light' : 'balanced';
  let save = newSave({ name: 'BOT', katana: kat, outfit: outfit.items, difficulty, seed: 1000 + k });
  if (fromSave) {
    save = migrate(JSON.parse(fs.readFileSync(fromSave.replace('%', k), 'utf8')));
    save.difficulty = difficulty;
    if (ngPlus) { save.flags.ended = true; chooseWeapon(save, ROAD); startNewGamePlus(save); }
  }
  const rows = [];
  const actGear = [];
  let stuck = null;
  const t0 = Date.now();
  for (const id of ids) {
    if (process.env.DUMP === id) fs.writeFileSync(`reports/save-c${k}-${id}.json`, JSON.stringify(save));
    if (sample) {
      // what a player has cleared, and carries, by this level
      const all = [...allLevelIds(), ...pathIds(ROAD)], n = all.indexOf(id);
      save.best = Object.fromEntries(all.slice(0, n).map((x) => [x, { time: 99, starsMask: 1, stars: 1 }]));
      const boots = { mace: 'cloudbreaker_boots', spear: 'swiftness_boots' }[ROAD];
      if (boots && n > all.indexOf(FIRST) && !save.inventory.some((it) => it.id === boots)) addItem(save, boots);
    }
    if (id === FIRST && withRoad) { save.flags.ended = save.flags['ended' + (save.ng || 0)] = true; chooseWeapon(save, ROAD); }
    if (!argVal('--levels') && (levelState(save, id) === 'locked' || levelState(save, id) === 'gated')) { stuck = id + ' (' + levelState(save, id) + ')'; break; }
    // the loadout this campaign carries into each act, for balance.mjs --geared
    if (id.endsWith('-1')) actGear.push({ act: parseInt(id, 10), style, equipped: equippedIds(save), food: { ...save.food } });
    let tries = 0, last;
    let frames = 0, deaths = 0, dmg = 0, bossFirst = null;
    while (tries < MAX_TRIES) {
      tries++;
      last = playLevel(save, id, (k + 1) * 7919 + tries * 104729 + id.length * 31 + parseInt(id, 10) * 1009 + parseInt(id.split('-')[1], 10) * 13, style);
      frames += last.run.frames;
      deaths += last.run.deaths;
      dmg += last.run.damageTaken;
      if (bossFirst == null) bossFirst = { frames: last.bossFrames, clean: last.outcome === 'clear' && last.bossDeaths === 0 };
      autoEquip(save, style);
      // between levels a player tops up food with spare gold
      if (save.gold > 400) for (const f of ['sushi_salmon', 'ramen']) if ((save.food[f] || 0) < 2 && save.gold > 200) { save.gold -= 60; addFood(save, f, 1); }
      if (last.outcome === 'clear') break;
    }
    const eq = equippedIds(save);
    const rar = SLOTS.map((s) => (eq[s] ? RARITIES.indexOf(ITEMS[eq[s]].rarity) : -1));
    const mythKatana = KATANA_SLOTS.filter((s) => eq[s] && ITEMS[eq[s]].rarity === 'mythical').length;
    const stats = computeStats(eq, { keys: keysOf(save) });
    rows.push({ id, tries, cleared: last.outcome === 'clear', frames, deaths, dmg, bossTime: bossFirst.frames, bossClean: bossFirst.clean ? 1 : 0, captain: (levelDef(id) || {}).captain, gold: save.gold, avgRarity: rar.reduce((a, b) => a + b, 0) / rar.length, mythKatana, awakened: !!stats.awakened, endX: last.x, dmgStat: Math.round(stats.damage), armor: Math.round(stats.armor) });
    if (verbose) console.log('c' + k, id, last.outcome, 'endX', last.x, 'deathsAt', (last.run.deathXs || []).join(','), 'pits', (last.run.pitXs || []).length, 'tries', tries, (frames / 60).toFixed(0) + 's', 'gold', save.gold, 'rarity', rows.at(-1).avgRarity.toFixed(2), 'myth', mythKatana, stats.awakened ? 'AWAKENED' : '', 'dmg', rows.at(-1).dmgStat, 'armor', rows.at(-1).armor);
    if (last.outcome !== 'clear') { stuck = id; if (!process.argv.includes('--go-on')) break; }
  }
  return { k, style, rows, stuck, save, actGear, secs: (Date.now() - t0) / 1000 };
}

const ids = argVal('--levels') ? argVal('--levels').split(',') : [...allLevelIds(), ...(withRoad ? pathIds(ROAD) : [])];
const t0 = Date.now();
const results = [];
// --start k: begin with starter build k, so several processes can share the work
const START = parseInt(argVal('--start') || '0', 10);
for (let k = START; k < START + N; k++) {
  const c = campaign(k, ids);
  results.push(c);
  if (withNg && !c.stuck && c.save.best['6-10']) {
    c.save.flags.ended = true;
    startNewGamePlus(c.save);
    const act1 = ids.filter((id) => id.startsWith('1-'));
    const ng = [];
    for (const id of act1) {
      const r = playLevel(c.save, id, 777 + k * 13 + parseInt(id.split('-')[1], 10), c.style);
      autoEquip(c.save, c.style);
      ng.push({ id, cleared: r.outcome === 'clear', frames: r.run.frames, deaths: r.run.deaths, items: r.run.items.length, secretRewards: r.res.rewards.filter((x) => x.secret).map((x) => x.item) });
      if (r.outcome !== 'clear') break;
    }
    c.ng = ng;
  }
}
const fmt = (f) => (f / 60).toFixed(0) + 's';
let md = `# Campaign report ${new Date().toISOString()}\n\n`;
md += `${N} campaigns (${difficulty}, ${argVal('--skill') || 'skilled'} bot), ${ids.length} levels each, up to ${MAX_TRIES} tries per level, sim time ${((Date.now() - t0) / 1000).toFixed(0)}s\n\n`;
for (const c of results) {
  const done = c.rows.filter((r) => r.cleared).length;
  md += `- Campaign ${c.k} (${c.style}): cleared ${done}/${ids.length}${c.stuck ? ', stuck at ' + c.stuck : ''}; total play ${fmt(c.rows.reduce((a, r) => a + r.frames, 0))}; retries ${c.rows.reduce((a, r) => a + r.tries - 1, 0)}; final gold ${c.save.gold}; awakened ${c.rows.some((r) => r.awakened) ? 'at ' + c.rows.find((r) => r.awakened).id : 'no'}\n`;
  if (c.ng) md += `  - NG+ Act 1: ${c.ng.filter((r) => r.cleared).length}/${c.ng.length} cleared, deaths ${c.ng.reduce((a, r) => a + r.deaths, 0)}, secret armour ${c.ng.flatMap((r) => r.secretRewards).join(', ') || 'none'}\n`;
}
md += '\n| level | clear (1st try) | boss beaten without dying (1st try) | tries avg | time avg | boss time | deaths avg | dmg avg | gear rarity avg | mythical katana parts | blade dmg | armour |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n';
for (const id of ids) {
  const rs = results.map((c) => c.rows.find((r) => r.id === id)).filter(Boolean);
  if (!rs.length) continue;
  const avg = (k) => rs.reduce((a, r) => a + r[k], 0) / rs.length;
  md += `| ${id} | ${rs.filter((r) => r.cleared).length}/${rs.length} (${rs.filter((r) => r.cleared && r.tries === 1).length}) | ${rs.filter((r) => r.bossClean).length}/${rs.length} | ${avg('tries').toFixed(1)} | ${fmt(avg('frames'))} | ${fmt(avg('bossTime'))} | ${avg('deaths').toFixed(1)} | ${avg('dmg').toFixed(0)} | ${avg('avgRarity').toFixed(2)} | ${avg('mythKatana').toFixed(1)} | ${avg('dmgStat').toFixed(0)} | ${avg('armor').toFixed(0)} |\n`;
}
fs.mkdirSync('reports', { recursive: true });
// --dump-gear: write the act-start loadouts balance.mjs --geared plays with
if (process.argv.includes('--dump-gear')) {
  const out = {};
  for (const c of results) for (const g of c.actGear) (out[g.act] = out[g.act] || []).push({ style: g.style, equipped: g.equipped, food: g.food });
  fs.writeFileSync('scripts/sim/act-gear.json', JSON.stringify(out, null, 1) + '\n');
  console.log('wrote scripts/sim/act-gear.json');
}
const file = `reports/campaign-${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}.md`;
fs.writeFileSync(file, md);
console.log(md);
console.log('wrote', file);
void levelDef; void itemByUid;
