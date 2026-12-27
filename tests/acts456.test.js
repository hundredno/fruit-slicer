// Acts 4-6 (M6): the new traversal mechanics, fruit, bosses, gear and the
// awakening, each checked in a small built level or a real campaign level.
import { describe, it, expect } from 'vitest';
import { getLevel, levelDef, ACTS } from '../src/data/levels.js';
import { FRUITS } from '../src/data/fruits.js';
import { ITEMS, STARTER_KATANA, STARTER_OUTFITS, droppable } from '../src/data/items.js';
import { ABILITIES } from '../src/data/abilities.js';
import { SETS } from '../src/data/sets.js';
import { World } from '../src/game/sim/world.js';
import { computeStats } from '../src/game/sim/equipment.js';
import { LevelBuilder, T, TS, zapState, spiritState, SPIRIT_T } from '../src/game/sim/level.js';
import { PATTERNS, BOSS_AI } from '../src/game/sim/boss.js';
import { ACT_GATES, levelState, bankRun, startNewGamePlus, canNewGamePlus, secretRewards } from '../src/game/progress.js';
import { ngTuning } from '../src/game/sim/world.js';
import { DYE_IDS, NG_DYE } from '../src/data/dyes.js';
import { ACHIEVEMENTS } from '../src/game/achievements.js';
import { newSave, migrate, addItem, SAVE_VERSION } from '../src/core/save.js';

const equipped = { ...Object.fromEntries(Object.entries(STARTER_KATANA).map(([s, ids]) => [s, ids[0]])), ...STARTER_OUTFITS[0].items };
const frame = (o = {}) => ({ moveX: 0, moveY: 0, jump: false, jumpHeld: false, slash: false, aim: null, aimAngle: 0, parry: false, parryHeld: false, special: false, specialCycle: 0, item: 0, interact: false, ...o });
const ALL_KEYS = ['dashSlice', 'flameGuard', 'galeSheath', 'stonebreaker', 'spiritCharm'];

// A flat test strip: ground row 15, player at tile 3, plus whatever `build` adds.
function strip(build, { keys = [], gear = equipped, w = 60 } = {}) {
  const b = new LevelBuilder(w, 22);
  b.ground(0, w, 15);
  b.spawn('player', 3, 14);
  build(b);
  b.meta.arena = null;
  const L = b.build();
  const world = new World({ levelData: L, stats: computeStats(gear, { keys }), seed: 5, keyParts: keys });
  return world;
}
function run(w, n, f) {
  for (let i = 0; i < n; i++) w.step(typeof f === 'function' ? f(i, w) : f);
}

describe('Act 4-6 data', () => {
  it('every new fruit has an AI and every pattern exists', () => {
    for (const [id, d] of Object.entries(FRUITS)) {
      if ((d.act || 1) < 4) continue;
      const ai = d.ai || id;
      expect(typeof ai, id).toBe('string');
      for (const p of [...(d.patterns || []), ...(d.phase2 || [])]) expect(PATTERNS[p], id + ':' + p).toBeTruthy();
    }
    for (const b of ['matriarch', 'oni', 'heart', 'rival2', 'rival3']) expect(BOSS_AI[b], b).toBeTruthy();
  });

  it('each act has 9 captains plus a boss, and the reward chain is complete', () => {
    for (const n of [4, 5, 6]) {
      const act = ACTS.find((a) => a.n === n);
      const caps = act.levels.map((l) => l.captain);
      expect(new Set(caps).size).toBe(10);
      for (const c of caps) expect(FRUITS[c], c).toBeTruthy();
      expect(FRUITS[caps[9]].actBoss).toBe(true);
    }
    expect(levelDef('4-5').captain).toBe('rival_kage2');
    expect(levelDef('6-5').captain).toBe('rival_kage3');
    const rw = (id) => levelDef(id).reward.map((r) => r.item);
    expect(rw('4-10')).toEqual(['stonebreaker', 'mythic_saya']);
    expect(rw('5-10')).toEqual(['spirit_charm', 'mythic_kashira']);
    expect(rw('6-10')).toEqual(['mythic_charm']);
    // the gate for act n+1 is a reward of act n's boss
    for (const n of [2, 3, 4, 5, 6]) expect(rw(n - 1 + '-10'), 'act ' + n).toContain(ACT_GATES[n].item);
  });

  it('the six mythical parts make one set, and all six awaken the blade', () => {
    const parts = Object.values(ITEMS).filter((d) => d.set === 'mythic');
    expect(parts.map((d) => d.slot).sort()).toEqual(['blade', 'charm', 'kashira', 'saya', 'tsuba', 'tsuka']);
    const all = Object.fromEntries(parts.map((d) => [d.slot, d.id]));
    const s = computeStats({ ...equipped, ...all });
    expect(s.awakened).toBe(1);
    expect(s.actives).toContain('thousandCuts');
    const five = computeStats({ ...equipped, ...all, charm: 'charm_cord' });
    expect(five.awakened).toBe(0);
    expect(five.actives).not.toContain('thousandCuts');
  });

  it('Act 4-6 sets and legendaries are droppable only from their act', () => {
    for (const s of ['frostlotus', 'storm', 'spirit']) {
      expect(Object.values(ITEMS).filter((d) => d.set === s).length, s).toBeGreaterThanOrEqual(6);
      expect(SETS[s].bonuses.map((b) => b.n)).toEqual([2, 4, 6]);
    }
    for (const k of ['frostNova', 'thunderDrum', 'spiritBlades']) expect(Object.values(ITEMS).some((d) => d.ability === k), k).toBe(true);
    expect(droppable('blade', 'legendary', 3).some((d) => d.id === 'frostbloom')).toBe(false);
    expect(droppable('blade', 'legendary', 4).some((d) => d.id === 'frostbloom')).toBe(true);
    // secret mythical armour never drops, and carries an active and a passive
    for (const id of ['sun_kabuto', 'dragon_do', 'phantom_hakama', 'cloud_geta']) {
      const d = ITEMS[id];
      expect(d.drop).toBe(false);
      expect(ABILITIES[d.ability].type).toBe('active');
      expect(ABILITIES[d.ability2].type).toBe('passive');
    }
  });
});

describe('traversal', () => {
  it('an updraft lifts you with the Gale Sheath, and only slows a fall without it', () => {
    const build = (b) => b.fill(10, 4, 2, 11, T.UPDRAFT);
    const yes = strip(build, { keys: ['galeSheath'] });
    yes.player.x = 10.5 * TS;
    run(yes, 40, frame());
    expect(yes.player.y).toBeLessThan(15 * TS - 5 * TS);
    const no = strip(build, { keys: [] });
    no.player.x = 10.5 * TS;
    run(no, 40, frame());
    expect(no.player.y).toBe(15 * TS);
  });

  it('the Gale Sheath gives one mid-air jump; Cloud-walker Geta give two', () => {
    const peak = (keys, gear = equipped) => {
      const w = strip(() => {}, { keys, gear });
      let top = w.player.y, jumps = 0;
      run(w, 120, (i, ww) => {
        const p = ww.player;
        top = Math.min(top, p.y);
        const f = frame({ jumpHeld: true });
        if (i === 0 || (i > 4 && p.vy > -0.5 && !p.grounded && jumps < 3 && i % 12 === 0)) { f.jump = true; jumps++; }
        return f;
      });
      return 15 * TS - top;
    };
    const base = peak([]);
    const sheath = peak(['galeSheath']);
    const geta = peak([], { ...equipped, feet: 'cloud_geta' });
    expect(sheath).toBeGreaterThan(base + 20);
    expect(geta).toBeGreaterThan(sheath + 10);
  });

  it('a rope catches a jumping player, swings them and lets go on jump', () => {
    const w = strip((b) => { b.pit(12, 10); b.spawn('rope', 16, 7, { len: 6, amp: 0.65, period: 170, phase: 0 }); });
    let grabbed = false, landed = false;
    run(w, 400, (i, ww) => {
      const p = ww.player;
      if (p.state === 'rope') grabbed = true;
      if (grabbed && p.grounded && p.x > 22 * TS) landed = true;
      const f = frame({ moveX: 1, jumpHeld: true });
      if (p.state === 'normal' && p.grounded && p.x > 11 * TS && p.x < 12 * TS) f.jump = true;
      // let go on the forward swing
      if (p.state === 'rope' && p.rope && p.rope.vx > 1.2) f.jump = true;
      return f;
    });
    expect(grabbed).toBe(true);
    expect(landed).toBe(true);
  });

  it('lightning platforms blink on a schedule; spirit bridges need the charm', () => {
    expect(zapState(0, 0)).toBe('on');
    expect(zapState(170, 0)).toBe('warn');
    expect(zapState(210, 0)).toBe('off');
    expect(zapState(210, 4)).not.toBe(zapState(210, 0)); // neighbouring groups alternate
    const build = (b) => { b.pit(8, 10); b.fill(8, 15, 10, 1, T.SPIRIT); };
    const yes = strip(build, { keys: ['spiritCharm'] });
    yes.player.x = 12 * TS;
    run(yes, 30, frame());
    expect(yes.player.grounded).toBe(true);
    const no = strip(build, { keys: [] });
    no.player.x = 12 * TS;
    run(no, 70, frame());
    expect(no.run.pitFalls).toBe(1);
    // the bridge fades for part of every cycle
    const fade = strip(build, { keys: ['spiritCharm'] });
    fade.player.x = 12 * TS;
    run(fade, SPIRIT_T.off + 40, frame());
    expect(spiritState(fade.frame)).toBe('off');
    expect(fade.run.pitFalls).toBe(1);
  });

  it('rockfalls clang without the Stonebreaker and break with it', () => {
    const build = (b) => b.fill(6, 9, 2, 6, T.ROCK);
    const tiles = (w) => Array.from(w.level.tiles).filter((t) => t === T.ROCK).length;
    for (const [keys, broken] of [[[], false], [['stonebreaker'], true]]) {
      const w = strip(build, { keys });
      const ev = [];
      run(w, 60, (i, ww) => { ev.push(...ww.drainEvents().map((e) => e.type)); return frame({ moveX: 1, slash: i % 20 === 0, aimAngle: 0 }); });
      expect(tiles(w) === 0, keys.join()).toBe(broken);
      expect(ev.includes(broken ? 'rockBreak' : 'rockClang')).toBe(true);
    }
  });

  it('wind gusts push you while they blow', () => {
    const w = strip((b) => b.spawn('wind', 2, 14, { w: 30, h: 6, dir: 1, period: 300, on: 300, phase: 0, push: 0.9 }));
    const x0 = w.player.x;
    run(w, 60, frame());
    expect(w.player.x - x0).toBeGreaterThan(30);
  });

  it('drifting blight platforms rot away a moment after you land', () => {
    const w = strip((b) => { b.pit(6, 12); b.spawn('mover', 8, 14, { w: 3, dx: 0, period: 300, drift: true }); });
    w.player.x = 9 * TS;
    w.player.y = 15 * TS;
    run(w, 40, frame());
    expect(w.player.onMover).toBeTruthy();
    run(w, 80, frame());
    expect(w.movers[0].gone || w.movers[0].fall > 0).toBe(true);
  });
});

describe('fruit and bosses', () => {
  it('ice shells shrug off small cuts until broken; fire breaks them', () => {
    const w = strip((b) => b.spawn('plum', 20, 14));
    const f = w.fruits[0];
    const hp0 = f.hp;
    w.damageFruit(f, 10, {});
    expect(hp0 - f.hp).toBeLessThan(5);
    expect(f.iceShell).toBeGreaterThan(0);
    w.damageFruit(f, 6, { el: 'fire' });
    expect(f.iceShell).toBe(0);
  });

  it('a bubble eats exactly one hit', () => {
    const w = strip((b) => b.spawn('kiwi', 20, 14));
    const f = w.fruits[0];
    f.bubble = 1;
    const hp0 = f.hp;
    expect(w.damageFruit(f, 10, {})).toBe(0);
    expect(f.hp).toBe(hp0);
    expect(w.damageFruit(f, 10, {})).toBeGreaterThan(0);
  });

  it('every Act 4-6 boss and duel runs its phases without errors', () => {
    for (const id of ['4-5', '4-10', '5-10', '6-5', '6-10', '4-1', '5-3', '6-2']) {
      const L = getLevel(id);
      const w = new World({ levelData: L, stats: computeStats(equipped, { keys: ALL_KEYS }), seed: 3, keyParts: ALL_KEYS });
      const a = L.meta.arena;
      w.player.x = (a.triggerX + 2) * 16;
      w.player.y = (L.spawns.find((s) => s.type === 'player').y + 1) * 16;
      w.mods.inv = true;
      let phases = 0;
      for (let i = 0; i < 2400; i++) {
        w.step(frame({ moveX: i % 120 < 60 ? 1 : -1, jump: i % 50 === 0, slash: i % 9 === 0, parry: i % 40 === 20 }));
        for (const e of w.drainEvents()) {
          if (e.type === 'bossIntro' && e.cutscene) w.startBoss();
          if (e.type === 'bossPhase') phases++;
        }
        // speed things up: chip the boss down
        if (w.boss && w.bossActive && i % 30 === 0) { w.boss.plates = Math.max(0, w.boss.plates - 1); w.damageFruit(w.boss, w.boss.maxHp * 0.05, { dot: true }); }
        if (w.boss && w.boss.dead) break;
      }
      expect(w.bossActive || (w.boss && w.boss.dead) || w.run.bossKilled, id).toBeTruthy();
      if (['4-10', '5-10', '6-10'].includes(id)) expect(phases, id).toBeGreaterThanOrEqual(2);
    }
  });

  it('the Rotten Heart wakes the blade in its last phase', () => {
    const L = getLevel('6-10');
    const w = new World({ levelData: L, stats: computeStats(equipped, { keys: ALL_KEYS }), seed: 3, keyParts: ALL_KEYS });
    w.mods.inv = true;
    w.player.x = (L.meta.arena.triggerX + 2) * 16;
    let awakened = false;
    for (let i = 0; i < 1200 && !awakened; i++) {
      w.step(frame());
      for (const e of w.drainEvents()) { if (e.type === 'bossIntro' && e.cutscene) w.startBoss(); if (e.type === 'awaken') awakened = true; }
      if (w.boss && w.bossActive && i % 20 === 0) w.damageFruit(w.boss, w.boss.maxHp * 0.08, { dot: true });
    }
    expect(awakened).toBe(true);
    expect(w.fx.awakened).toBe(1);
    expect(w.boss.x).toBe(w.boss.home.x); // it never moves
  });
});

describe('abilities', () => {
  const withGear = (gear, build = (b) => { b.spawn('kiwi', 5, 14); b.spawn('kiwi', 6, 14); }) => strip(build, { gear: { ...equipped, ...gear } });
  const use = (w, id) => {
    w.selected = w.actives.indexOf(id);
    expect(w.selected, id).toBeGreaterThanOrEqual(0);
    w.step(frame({ special: true }));
    run(w, 100, frame());
  };
  it('Frost Nova freezes, Thunder Drum strikes, Spirit Blades cut', () => {
    for (const [slot, id, ab] of [['blade', 'frostbloom', 'frostNova'], ['tsuka', 'drum_wrap', 'thunderDrum'], ['saya', 'spirit_sheath', 'spiritBlades']]) {
      const w = withGear({ [slot]: id });
      const hp0 = w.fruits.reduce((a, f) => a + f.hp, 0);
      use(w, ab);
      const hp1 = w.fruits.reduce((a, f) => a + Math.max(0, f.hp), 0);
      expect(hp1, ab).toBeLessThan(hp0);
    }
  });
  it('Thousand Cuts stops time and cuts everything on screen', () => {
    const parts = Object.fromEntries(Object.values(ITEMS).filter((d) => d.set === 'mythic').map((d) => [d.slot, d.id]));
    const w = withGear(parts, (b) => { b.spawn('watermelon', 12, 14); b.spawn('kiwi', 16, 14); });
    const f0 = w.fruits.map((f) => ({ x: f.x, hp: f.hp }));
    w.selected = w.actives.indexOf('thousandCuts');
    w.step(frame({ special: true }));
    run(w, 30, frame());
    expect(w.fx.timestop).toBeTruthy();
    w.fruits.forEach((f, i) => expect(f.x).toBe(f0[i].x)); // frozen
    run(w, 90, frame());
    expect(w.fx.timestop).toBe(null);
    w.fruits.forEach((f, i) => expect(f.hp).toBeLessThan(f0[i].hp));
  });
});

describe('progress and save', () => {
  it('Acts 4-6 are gated by their key parts', () => {
    const s = newSave({ seed: 1 });
    for (const id of ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8', '1-9', '1-10', '2-1', '2-2', '2-3', '2-4', '2-5', '2-6', '2-7', '2-8', '2-9', '2-10', '3-1', '3-2', '3-3', '3-4', '3-5', '3-6', '3-7', '3-8', '3-9', '3-10']) s.best[id] = { time: 1, starsMask: 1 };
    expect(levelState(s, '4-1')).toBe('gated');
    addItem(s, 'gale_sheath');
    expect(levelState(s, '4-1')).toBe('next');
  });
  it('old saves get the boss parts the reward chain now gives', () => {
    const s = newSave({ seed: 1 });
    s.v = 2;
    s.best['2-10'] = { time: 1, starsMask: 1 };
    s.best['3-10'] = { time: 1, starsMask: 1 };
    const m = migrate(JSON.parse(JSON.stringify(s)));
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.inventory.some((it) => it.id === 'mythic_tsuka')).toBe(true);
    expect(m.inventory.some((it) => it.id === 'gale_sheath')).toBe(true);
    // migrating twice never duplicates
    const again = migrate({ ...m, v: 2 });
    expect(again.inventory.filter((it) => it.id === 'gale_sheath')).toHaveLength(1);
  });
});

// A finished run as the World leaves it (only what bankRun reads).
function fakeWorld(over = {}) {
  return {
    secretsTotal: 2,
    run: {
      gold: 10, items: [], dyes: {}, food: {}, foodUsed: {}, kills: 3, killsBy: { apple: 3 }, killsEl: {}, perfectParries: 0, perfectCuts: 0, maxCombo: 3,
      damageTaken: 0, deaths: 0, abilities: 0, multiCuts: 0, frames: 3600, secrets: [], bossHurt: 1, bossKilled: true, rescued: false, rivalSeen: false, chests: 0, ...over,
    },
  };
}
const ALL_IDS = ACTS.flatMap((a) => a.levels.map((l) => l.id));

describe('the Mythical Blade wakes part by part', () => {
  it('gains damage for every other mythical katana part worn with it', () => {
    const base = computeStats({ blade: 'mythic_blade' }).dmg;
    const two = computeStats({ blade: 'mythic_blade', tsuba: 'mythic_tsuba' }).dmg;
    const all = computeStats({ blade: 'mythic_blade', tsuba: 'mythic_tsuba', tsuka: 'mythic_tsuka', saya: 'mythic_saya', kashira: 'mythic_kashira', charm: 'mythic_charm' });
    expect(two - base).toBeCloseTo(2.5);
    expect(all.dmg - base).toBeCloseTo(12.5);
    expect(all.awakened).toBeTruthy();
    // parts without the blade don't grow anything else
    expect(computeStats({ blade: 'iron_blade', tsuba: 'mythic_tsuba' }).dmg).toBe(computeStats({ blade: 'iron_blade' }).dmg);
  });
});

describe('New Game+ and secret armour', () => {
  it('needs the ending, then resets the road but keeps the gear', () => {
    const s = newSave({ seed: 4 });
    expect(canNewGamePlus(s)).toBe(false);
    expect(startNewGamePlus(s)).toBe(false);
    for (const id of ALL_IDS) s.best[id] = { time: 1, starsMask: 1 };
    addItem(s, 'mythic_blade');
    s.gold = 5000;
    s.chests = { m_o1: true };
    s.flags.ended = true;
    s.flags.shop = true;
    s.flags.secrets = { '1-1': ['s1'] };
    s.seen = { intro: true, act4_start: true };
    s.difficulty = 'hard';
    expect(startNewGamePlus(s)).toBe(true);
    expect(s.ng).toBe(1);
    expect(Object.keys(s.best)).toHaveLength(0);
    expect(s.chests).toEqual({});
    expect(s.flags.secrets).toBeUndefined();
    expect(s.flags.shop && s.flags.ended).toBe(true);
    expect(s.flags.ngDiff).toBe('hard');
    expect(s.seen.intro && !s.seen.act4_start).toBe(true);
    expect(s.gold).toBe(5000);
    expect(s.inventory.some((it) => it.id === 'mythic_blade')).toBe(true);
    expect(levelState(s, '1-1')).toBe('next');
    expect(levelState(s, '1-2')).toBe('locked');
    // the next cycle needs this cycle's ending
    expect(canNewGamePlus(s)).toBe(false);
    s.flags.ended1 = true;
    expect(canNewGamePlus(s)).toBe(true);
  });
  it('first clears never give a mythical or key part twice', () => {
    const s = newSave({ seed: 5 });
    for (const id of ALL_IDS.slice(0, ALL_IDS.indexOf('1-10'))) s.best[id] = { time: 1, starsMask: 1 };
    addItem(s, 'mythic_blade');
    addItem(s, 'dash_slice');
    s.ng = 1;
    const res = bankRun(s, '1-10', fakeWorld(), 'clear');
    expect(res.firstClear).toBe(true);
    expect(s.inventory.filter((it) => it.id === 'mythic_blade')).toHaveLength(1);
    expect(s.inventory.filter((it) => it.id === 'dash_slice')).toHaveLength(1);
    // ...but beating the Shogun on the second road gives the Cloud-walker Geta, once
    expect(res.rewards.some((r) => r.item === 'cloud_geta' && r.secret)).toBe(true);
    delete s.best['1-10'];
    bankRun(s, '1-10', fakeWorld(), 'clear');
    expect(s.inventory.filter((it) => it.id === 'cloud_geta')).toHaveLength(1);
  });
  it('3-starring a whole act gives the Dragon-scale Do', () => {
    const s = newSave({ seed: 6 });
    const act2 = ACTS[1].levels.map((l) => l.id);
    for (const id of act2) s.best[id] = { time: 1, starsMask: 7 };
    s.best[act2[9]].starsMask = 3;
    expect(secretRewards(s, act2[9])).toEqual([]);
    s.best[act2[9]].starsMask = 7;
    expect(secretRewards(s, act2[9])).toEqual(['dragon_do']);
    expect(secretRewards(s, act2[9])).toEqual([]);
  });
  it('NG+ tuning: elites, tougher fruit and the extra rarity roll', () => {
    expect(ngTuning(0)).toMatchObject({ elite: 0, hp: 1, extraRoll: false });
    const t = ngTuning(2);
    expect(t.elite).toBeGreaterThan(0.3);
    expect(t.hp).toBeGreaterThan(1.5);
    expect(ngTuning(99).hp).toBe(ngTuning(4).hp);
    const def = getLevel('4-3');
    const base = new World({ levelData: def, stats: computeStats({}), seed: 3 });
    const ng = new World({ levelData: def, stats: computeStats({}), seed: 3, ng: 2 });
    const reg = (w) => w.fruits.filter((f) => !f.def.captain && !f.boss);
    expect(reg(ng).filter((f) => f.elite).length).toBeGreaterThan(reg(base).filter((f) => f.elite).length);
    expect(ng.fruits[0].maxHp).toBeGreaterThan(base.fruits[0].maxHp);
    // two rolls keep the rarer: over many drops NG+ finds more rare-or-better gear
    const rareish = (w) => {
      let n = 0;
      for (let i = 0; i < 400; i++) { const id = w.rollGear({ act: 4 }); if (id && ['rare', 'epic', 'legendary'].includes(ITEMS[id].rarity)) n++; }
      return n;
    };
    expect(rareish(ng)).toBeGreaterThan(rareish(base));
  });
  it('the NG+ dye never drops on the first road', () => {
    expect(DYE_IDS).not.toContain(NG_DYE);
  });
  it('the new achievements test cleanly on a blank and a finished save', () => {
    const s = newSave({ seed: 7 });
    const ids = ['clear_act4', 'clear_act5', 'rival_duel2', 'rival_duel3', 'ending', 'awakened', 'spirit_chest', 'secret_armour', 'ng_1', 'ng_end', 'dojo_50'];
    const A = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
    for (const id of ids) expect(A[id], id).toBeTruthy();
    for (const id of ids) expect(!!A[id].test(s, {}), id).toBe(false);
    for (const id of ALL_IDS) s.best[id] = { time: 1, starsMask: 1 };
    for (const id of ['mythic_blade', 'mythic_tsuba', 'mythic_tsuka', 'mythic_saya', 'mythic_kashira', 'mythic_charm', 'sun_kabuto']) addItem(s, id);
    s.flags.ended = true;
    s.flags.ended1 = true;
    s.chests.sp_grove = true;
    s.ng = 1;
    s.dojo.best = 50;
    for (const id of ids) expect(!!A[id].test(s, {}), id).toBe(true);
  });
});
