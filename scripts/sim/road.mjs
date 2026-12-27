#!/usr/bin/env node
// Path sim (M10): the human-like bot plays the levels of a weapon's road with
// the gear a player has after the ending (act-gear.json, the Act 6 loadouts),
// with and without a second sword.
// Usage: node scripts/sim/road.mjs [--levels K-1,K-2] [--seeds 2] [--builds 0,1,2] [--skill average] [--no-second] [--view 427x240] [--slow 1] [--trace]
import fs from 'node:fs';
import { World } from '../../src/game/sim/world.js';
import { computeStats } from '../../src/game/sim/equipment.js';
import { getLevel, loadPath, allLevelIds } from '../../src/data/levels.js';
import { pathIds } from '../../src/data/paths.js';
import { newSave } from '../../src/core/save.js';
import { healthBars } from '../../src/game/progress.js';
import { BotPolicy, TerrainView, toFrame } from '../bot/policy.js';

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
const has = (n) => process.argv.includes('--' + n);
const path = arg('path', 'katana'); // --path mace | spear
await loadPath(path);
const SKILLS = { skilled: { reaction: [11, 18], mistake: 0.07, aimErrDeg: 8 }, average: { reaction: [13, 22], mistake: 0.2, aimErrDeg: 10 }, novice: { reaction: [16, 28], mistake: 0.35, aimErrDeg: 13 } };
const gear = JSON.parse(fs.readFileSync(new URL('./act-gear.json', import.meta.url)))[6];
const ids = arg('levels') ? arg('levels').split(',') : pathIds(path);
const builds = arg('builds', '0,1,2').split(',').map(Number), seeds = +arg('seeds', 1);
const [vw, vh] = arg('view', '427x240').split('x').map(Number);
const save = newSave({ name: 'BOT' });
for (const id of allLevelIds()) save.best[id] = { time: 1, starsMask: 1, stars: 1 };
const keys = ['dashSlice', 'flameGuard', 'galeSheath', 'stonebreaker', 'spiritCharm', ...({ mace: ['cloudbreaker'], spear: ['swiftness'] }[path] || [])];
// a plain second sword made of the starting parts of the other builds
const second = (b) => (has('no-second') ? null : { blade: 'glacier_edge', tsuba: 'tsuba_bronze', tsuka: 'tsuka_silk', saya: 'saya_red', kashira: 'kashira_iron', charm: ['charm_bell', 'charm_coin', 'charm_cord'][b % 3] });

let bad = 0;
const touch = has('touch');
for (const id of ids) {
  const line = [];
  for (const b of builds) for (let s = 1; s <= seeds; s++) {
    const g = gear[b % gear.length];
    const stats = computeStats(g.equipped, { keys, second: second(b), weapon: has('sword') ? 'katana' : path });
    const w = new World({ levelData: getLevel(id), stats, name: 'BOT', seed: s * 77 + b, viewW: vw, viewH: vh, difficulty: arg('difficulty', 'normal'), bars: healthBars(save), food: { ...g.food }, quick: save.quick, scrollSlow: +arg('slow', 1) });
    const bot = new BotPolicy({ seed: s * 5 + b, ...SKILLS[arg('skill', 'average')] }), tv = new TerrainView(w.level);
    let out = 'fail', bossAt = 0, was = null;
    const at = [], deaths = [], pits = [];
    for (let i = 0; i < 60 * 60 * 14; i++) {
      if (w.state === 'dead') { if (!w.respawn()) break; bot.reset(); }
      if (w.state === 'clearing' || w.state === 'cleared') { out = 'clear'; break; }
      // --touch: like the browser bot on a phone: no aim, a decision every 2nd frame
      let f;
      if (touch && i % 2) f = { ...was, jump: false, slash: false, parry: false, special: false, item: 0, interact: false, specialCycle: 0 };
      else {
        const o = w.observe();
        o.reach = w.stats.reachPx;
        f = toFrame(bot.decide(o, tv));
        if (touch) f.aim = null;
        was = f;
      }
      w.step(f);
      if (w.bossActive && !bossAt) bossAt = w.run.frames;
      for (const e of w.drainEvents()) {
        if (e.type === 'bossIntro' && e.cutscene) w.startBoss();
        const c = Math.round(e.x / 16);
        if (e.type === 'edgeCatch') at.push(c);
        if (e.type === 'death') deaths.push(c);
        if (e.type === 'pit') pits.push(c);
      }
    }
    if (out !== 'clear') bad++;
    line.push(`${out === 'clear' ? 'ok ' : 'NO '}${Math.round(w.run.frames / 60)}s boss ${bossAt ? Math.round((w.run.frames - bossAt) / 60) : '-'}s edge ${at.length} pits ${pits.length} deaths ${w.run.deaths} hurt ${(w.run.damageTaken / w.player.maxHp).toFixed(1)} x${Math.round(w.player.x / 16)}`);
    if (has('trace')) {
      const L = getLevel(id).meta, name = (c) => c + ':' + (c >= L.chunkX.at(-1) + 60 ? 'arena' : L.seq[L.chunkX.findLastIndex((q) => q <= c)]);
      line.push('   edge ' + at.map(name).join(' ') + ' | pits ' + pits.map(name).join(' ') + ' | deaths ' + deaths.map(name).join(' '));
    }
  }
  console.log(id.padEnd(5), line.join(has('trace') ? '\n      ' : ' | '));
}
console.log(bad ? bad + ' runs not cleared' : 'every run cleared');
