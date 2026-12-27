import { describe, it, expect } from 'vitest';
import { newSave, migrate, addItem, grantSecond, equipSecond, equip, equippedIds, secondIds, activeSecond, removeItems, exportCode, importCode } from '../src/core/save.js';
import { STARTER_KATANA, STARTER_OUTFITS, KATANA_SLOTS, ITEMS } from '../src/data/items.js';
import { computeStats, SECOND_DAMAGE, SECOND_SHARE } from '../src/game/sim/equipment.js';
import { ComboTracker, ScriptWorld, plainStats, addDummy, trainingShot } from '../src/game/scenes/dojo/lessons.js';
import { COMBOS } from '../src/data/combos.js';
import { bankRun, startNewGamePlus } from '../src/game/progress.js';
import { clearUpTo, clearLevel, finishStory } from '../src/game/adminTools.js';

const save = () => newSave({ name: 'T', katana: Object.fromEntries(Object.entries(STARTER_KATANA).map(([s, i]) => [s, i[0]])), outfit: STARTER_OUTFITS[0].items, outfitId: 'wanderer', seed: 7 });
const SECOND = { blade: 'wakizashi_steel', saya: 'saya_wood' };

describe('getting the second sword', () => {
  it('comes with the Flame Guard from 2-15, once, with a sword in it', () => {
    const s = save();
    clearUpTo(s, '2-15');
    expect(s.second).toBe(null);
    const r = clearLevel(s, '2-15');
    expect(r.secondSword).toBe(true);
    expect(s.inventory.some((i) => i.id === 'flame_guard')).toBe(true);
    expect(activeSecond(s).blade).toBeTruthy();
    // the first sword was not robbed
    for (const slot of KATANA_SLOTS) expect(s.second[slot] == null || s.second[slot] !== s.equipped[slot]).toBe(true);
    expect(clearLevel(s, '2-15').secondSword).toBeFalsy();
  });
  it('old saves that beat the Act 2 boss get it straight away, the others do not', () => {
    const old = (best) => migrate({ ...JSON.parse(JSON.stringify(save())), v: 4, second: undefined, best });
    expect(old({ '2-15': { time: 1 } }).second).toBeTruthy();
    expect(old({ '2-9': { time: 1 } }).second).toBe(null);
    expect(old({}).v).toBe(5);
  });
  it('survives New Game+ and export', () => {
    const s = save();
    finishStory(s);
    const uid = s.second.blade;
    startNewGamePlus(s);
    expect(s.second.blade).toBe(uid);
    expect(importCode(exportCode(s)).second).toEqual(s.second);
  });
});

describe('its parts', () => {
  it('one part is never on both swords: they trade places', () => {
    const s = save();
    grantSecond(s);
    const a = s.equipped.blade, b = s.second.blade;
    equip(s, b);
    expect([s.equipped.blade, s.second.blade]).toEqual([b, a]);
    equipSecond(s, b);
    expect([s.equipped.blade, s.second.blade]).toEqual([a, b]);
    equipSecond(s, addItem(s, 'kasa').uid);
    expect(Object.keys(s.second)).not.toContain('head');
  });
  it('selling or fusing a part takes it off', () => {
    const s = save();
    grantSecond(s);
    removeItems(s, [s.second.blade]);
    expect(activeSecond(s)).toBe(null);
  });
});

describe('what it gives', () => {
  const first = { blade: 'iron_blade', kashira: 'kashira_iron' };
  it('its cuts do 60% of its own damage, other stats 35%', () => {
    const one = computeStats(first), two = computeStats(first, { second: { blade: 'wakizashi_steel', tsuba: 'tsuba_iron' } });
    expect(two.damage).toBe(one.damage);
    expect(two.reachPx).toBe(one.reachPx);
    expect(two.second.damage).toBeCloseTo(ITEMS.wakizashi_steel.stats.dmg * (1 + two.dmgPct) * SECOND_DAMAGE);
    expect(two.armor - one.armor).toBeCloseTo(ITEMS.tsuba_iron.stats.armor * SECOND_SHARE);
  });
  it('needs a blade; set parts count fully, the same part once; powers join, passives do not stack', () => {
    expect(computeStats(first, { second: { saya: 'saya_wood' } }).second).toBe(null);
    const set = Object.values(ITEMS).filter((d) => d.set && KATANA_SLOTS.includes(d.slot));
    const blade = set.find((d) => d.slot === 'blade'), other = set.find((d) => d.set === blade.set && d.slot !== 'blade');
    const eq = { blade: 'nodachi_steel', [other.slot]: other.id };
    const base = computeStats(eq).sets[blade.set];
    expect(computeStats(eq, { second: { blade: blade.id } }).sets[blade.set]).toBe(base + 1);
    expect(computeStats({ blade: blade.id }, { second: { blade: blade.id } }).sets[blade.set]).toBe(1);
    const act = Object.values(ITEMS).find((d) => d.slot === 'blade' && d.ability);
    const s = computeStats({ blade: act.id }, { second: { blade: act.id } });
    expect([...s.actives, ...s.passives].filter((x) => x === act.ability).length).toBe(1);
  });
});

// Plays a script against straw apples; returns the moves made and landed.
function play(script, { two = true, fruit = [28, 60], shot = false } = {}) {
  const sw = new ScriptWorld({ stats: plainStats(two), script, fruit });
  const tr = new ComboTracker(), landed = [], made = [];
  if (shot) trainingShot(sw.world, 1);
  for (let ev; (ev = sw.step());) {
    for (const e of ev) if (e.type === 'slash') made.push(e.move);
    landed.push(...tr.feed(ev));
  }
  return { made, landed };
}
const S = [1, { slash: true }];
describe('the two-sword combos', () => {
  it('need the second sword', () => {
    for (const c of COMBOS.filter((x) => x.two)) {
      const l = play([[30, {}], S, [6, {}], S, [40, {}]], { two: false });
      expect(l.made).not.toContain(c.id);
    }
  });
  it('two quick slashes make the X; a steady rhythm keeps the Three-Cut', () => {
    expect(play([[30, {}], S, [5, {}], S, [40, {}]]).made).toContain('xslash');
    for (const gap of [13, 16, 20, 24]) {
      const r = play([[30, {}], S, [gap, {}], S, [gap, {}], S, [40, {}]]);
      expect(r.made, gap).not.toContain('xslash');
      expect(r.made.at(-1), gap).toBe('stab');
    }
  });
  it('mashing cannot chain X after X', () => {
    const r = play([[30, {}], ...Array.from({ length: 60 }, () => [S, [3, {}]]).flat()]);
    expect(r.made.filter((m) => m === 'xslash').length).toBeLessThanOrEqual(3);
    expect(r.made).toContain('stab'); // the string goes on between them
  });
  it('the X flies: it cuts fruit far out of reach', () => {
    const sw = new ScriptWorld({ stats: plainStats(true), script: [[30, {}], S, [5, {}], S, [60, {}]], fruit: [120] });
    let hit = 0;
    for (let ev; (ev = sw.step());) hit += ev.filter((e) => e.type === 'hit').length;
    expect(hit).toBeGreaterThan(0);
  });
  it('walking, jumping and slashing now and then never sets one off', () => {
    const r = play([[30, {}], [20, { moveX: 1 }], S, [40, {}], [1, { jump: true, jumpHeld: true }], [30, {}], S, [50, {}], [10, { moveX: -1 }], S, [45, {}], S, [40, {}]]);
    for (const c of COMBOS.filter((x) => x.two)) expect(r.made).not.toContain(c.id);
  });
  it('one-sword combos still come out with two swords on', () => {
    expect(play([[30, {}], [8, { moveY: 1 }], [1, { moveY: 1, slash: true }], [60, {}]]).made).toEqual(['sweep']);
    expect(play([[30, {}], [1, { jump: true, jumpHeld: true }], [3, { jumpHeld: true }], [1, { slash: true, jumpHeld: true }], [90, {}]]).landed).toContain('slam');
  });
  it('Scissor Lift throws fruit up; Crossing Step ends behind them and never in a wall', () => {
    const lift = new ScriptWorld({ stats: plainStats(true), script: [[30, {}]], fruit: [] });
    const w = lift.world;
    const f = w.addFruit('apple', w.player.x + 26, w.player.y);
    f.hp = f.maxHp = 9999;
    f.def = { ...f.def, ai: 'dummy', contact: 0 };
    let top = 0;
    const go = (n, k = {}) => { for (let i = 0; i < n; i++) { w.step({ moveX: 0, moveY: 0, jump: false, jumpHeld: false, slash: false, ...k }); top = Math.max(top, w.player.y - f.y); } };
    go(20); go(8, { moveY: 1 }); go(1, { moveY: 1, slash: true }); go(18); go(1, { slash: true }); go(40);
    expect(top).toBeGreaterThan(30);
    const c = new ScriptWorld({ stats: plainStats(true), script: [[30, {}], [3, { moveX: 1 }], [4, {}], [2, { moveX: 1 }], [1, { moveX: 1, slash: true }], [22, {}], S, [40, {}]], fruit: [66], wall: true });
    for (let ev; (ev = c.step());) expect(c.world.level.solidAt(c.world.player.x, c.world.player.y - 6)).toBe(false);
  });
});
void addDummy; void bankRun; void SECOND; void secondIds; void equippedIds;
