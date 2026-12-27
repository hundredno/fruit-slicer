#!/usr/bin/env node
// Headless balance runs: the human-like bot plays the test level with every
// starter build across several seeds. Writes reports/balance-<stamp>.md.
// Usage: node scripts/sim/balance.mjs [runsPerBuild=4] [--verbose]
import fs from 'node:fs';
import path from 'node:path';
import { World } from '../../src/game/sim/world.js';
import { computeStats } from '../../src/game/sim/equipment.js';
import { getLevel, allLevelIds } from '../../src/data/levels.js';
import { STARTER_KATANA, STARTER_OUTFITS } from '../../src/data/items.js';
import { BotPolicy, TerrainView, toFrame } from '../bot/policy.js';

const runs = parseInt(process.argv[2] || '4', 10);
const verbose = process.argv.includes('--verbose');
const MAX_FRAMES = 60 * 60 * 12;

export function runOnce({ equipped, seed, policySeed = seed, log = false, maxFrames = MAX_FRAMES, level = 'test', difficulty = 'normal', bars = 1, keys = [], food, quick }) {
  const stats = computeStats(equipped, { keys });
  const world = new World({
    levelData: getLevel(level), stats, name: 'BOT', seed, viewW: 427, viewH: 240, bossRewards: level === 'test' ? ['dash_slice'] : [], difficulty, bars,
    food: food || { sushi_salmon: 2, ramen: 1, smoke_bomb: 1 }, quick: quick || ['sushi_salmon', 'ramen', 'smoke_bomb', 'tamago'],
  });
  const bot = new BotPolicy({ seed: policySeed });
  const terrain = new TerrainView(world.level);
  const deaths = [];
  const pits = [];
  const timeline = [];
  let bossStart = null;
  let lastEvt = [];
  for (let i = 0; i < maxFrames; i++) {
    if (world.state === 'dead') {
      deaths.push(Math.round(world.player.x / 16));
      if (!world.respawn()) break;
      bot.reset();
    }
    if (world.state === 'cleared') break;
    const obs = world.observe();
    obs.reach = world.stats.reachPx;
    const a = bot.decide(obs, terrain);
    world.step(toFrame(a));
    const ev = world.drainEvents();
    for (const e of ev) {
      if (e.type === 'pit' || e.type === 'lava') pits.push(Math.round(e.x / 16));
      if (e.type === 'bossIntro' && e.cutscene) world.startBoss();
    }
    if (log) lastEvt = lastEvt.concat(ev.map((e) => world.frame + ':' + e.type)).slice(-40);
    if (world.bossActive && bossStart == null) bossStart = world.frame;
    if (i % 300 === 0) timeline.push(Math.round(world.player.x / 16));
  }
  const r = world.run;
  return {
    cleared: world.state === 'cleared' || world.state === 'clearing',
    frames: r.frames,
    deaths, pits, pitFalls: r.pitFalls, damageTaken: r.damageTaken, kills: r.kills, gold: r.gold, items: r.items.length,
    maxCombo: r.maxCombo, perfectParries: r.perfectParries, perfectCuts: r.perfectCuts,
    bossTime: bossStart != null ? r.frames - bossStart : null,
    endX: Math.round(world.player.x / 16), lanternsLeft: world.lanterns, timeline,
    weight: stats.weightClass, lastEvt, secrets: r.secrets.length, secretsTotal: world.secretsTotal, bossHurt: r.bossHurt, level,
  };
}

// --geared: instead of starter gear, play each act with the loadouts the
// campaign sim carried into it (scripts/sim/act-gear.json, written by
// `node scripts/sim/campaign.mjs 3 --dump-gear`).
const GEAR_FILE = new URL('./act-gear.json', import.meta.url);
const ACT_GEAR = fs.existsSync(GEAR_FILE) ? JSON.parse(fs.readFileSync(GEAR_FILE)) : {};
export function gearedBuilds(act) {
  return (ACT_GEAR[act] || []).map((g) => ({ name: 'act ' + act + ' ' + g.style, equipped: g.equipped, food: g.food }));
}
function builds() {
  const out = [];
  for (let k = 0; k < 3; k++) {
    for (const o of STARTER_OUTFITS) {
      const katana = {};
      for (const s in STARTER_KATANA) katana[s] = STARTER_KATANA[s][k];
      out.push({ name: STARTER_KATANA.blade[k] + ' + ' + o.id, equipped: { ...katana, ...o.items } });
    }
  }
  return out;
}

// Pick levels: --levels 1-1,1-3 | --act 1 | --all (default: every campaign level)
function argVal(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : null;
}
export function pickLevels() {
  if (argVal('--levels')) return argVal('--levels').split(',');
  if (argVal('--act')) return allLevelIds().filter((id) => id.startsWith(argVal('--act') + '-'));
  if (process.argv.includes('--test')) return ['test'];
  return allLevelIds();
}
// Health bars by progress: +1 per act cleared.
const barsFor = (id) => (id === 'test' ? 1 : parseInt(id, 10));
// Key parts by progress: each act needs the one the previous act's boss gave.
const KEY_ORDER = ['dashSlice', 'flameGuard', 'galeSheath', 'stonebreaker', 'spiritCharm'];
export const keysFor = (id) => (id === 'test' ? [] : KEY_ORDER.slice(0, Math.max(0, parseInt(id, 10) - 1)));

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const rows = [];
  const t0 = Date.now();
  const levels = pickLevels();
  const difficulty = argVal('--difficulty') || 'normal';
  const bl = builds();
  const buildSel = argVal('--builds') ? bl.filter((_, i) => argVal('--builds').split(',').map(Number).includes(i)) : bl;
  const geared = process.argv.includes('--geared');
  for (const level of levels) {
    for (const b of geared ? gearedBuilds(parseInt(level, 10)) : buildSel) {
      for (let s = 1; s <= runs; s++) {
        const res = runOnce({ equipped: b.equipped, food: b.food, seed: s * 7919 + level.length, level, difficulty, bars: barsFor(level), keys: keysFor(level) });
        rows.push({ build: b.name, seed: s, ...res });
        if (verbose) console.log(level, b.name, s, res.cleared ? 'CLEAR' : 'FAIL x' + res.endX, (res.frames / 60).toFixed(1) + 's', 'deaths', res.deaths.join(','), 'pits', res.pits.join(','), 'secrets', res.secrets + '/' + res.secretsTotal);
      }
    }
  }
  const fmt = (f) => (f / 60).toFixed(1) + 's';
  const n = rows.length;
  const cleared = rows.filter((r) => r.cleared);
  const avg = (arr, k) => (arr.length ? arr.reduce((a, r) => a + (typeof r[k] === 'object' ? r[k].length : r[k] || 0), 0) / arr.length : 0);
  let md = `# Balance report ${new Date().toISOString()}\n\n`;
  md += `Runs: ${n} (${runs} per build x ${geared ? 'campaign act-start loadouts' : buildSel.length + ' builds'} x ${levels.length} levels, ${difficulty}), sim time ${((Date.now() - t0) / 1000).toFixed(1)}s\n\n`;
  md += `- Clear rate: ${cleared.length}/${n} (${Math.round((cleared.length / n) * 100)}%)\n\n`;
  md += '| level | clear | avg time | boss | deaths/run | pits/run | dmg | kills | gold | items | secrets | no-dmg boss | fail tiles | death tiles | pit tiles |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n';
  for (const level of levels) {
    const rs = rows.filter((r) => r.level === level);
    const cl = rs.filter((r) => r.cleared);
    const tally = (k) => {
      const o = {};
      for (const r of rs) for (const x of r[k]) o[x] = (o[x] || 0) + 1;
      return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([x, c]) => x + ':' + c).join(' ');
    };
    md += `| ${level} | ${cl.length}/${rs.length} | ${fmt(avg(cl, 'frames'))} | ${fmt(avg(cl, 'bossTime'))} | ${avg(rs, 'deaths').toFixed(2)} | ${avg(rs, 'pitFalls').toFixed(2)} | ${avg(rs, 'damageTaken').toFixed(0)} | ${avg(rs, 'kills').toFixed(0)} | ${avg(rs, 'gold').toFixed(0)} | ${avg(rs, 'items').toFixed(1)} | ${avg(rs, 'secrets').toFixed(1)}/${rs[0].secretsTotal} | ${cl.filter((r) => r.bossHurt === 0).length}/${cl.length} | ${rs.filter((r) => !r.cleared).map((r) => r.endX).join(' ')} | ${tally('deaths')} | ${tally('pits')} |\n`;
  }
  fs.mkdirSync('reports', { recursive: true });
  const file = `reports/balance-${new Date().toISOString().replace(/[:.]/g, '-')}.md`;
  fs.writeFileSync(file, md);
  console.log(md);
  console.log('wrote', file);
}
