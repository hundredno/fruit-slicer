// Milestone 9: eighty levels, each its own place, getting stronger and longer,
// and saves from before the change that lose nothing.
import { describe, it, expect, beforeEach } from 'vitest';
import { ACTS, allLevelIds, getLevel, levelDef } from '../src/data/levels.js';
import { CARDS, SHAPES } from '../src/data/levelCards.js';
import { SIGNATURES } from '../src/data/acts/signatures.js';
import { BLOCKS } from '../src/data/acts/blocks.js';
import { FRUITS } from '../src/data/fruits.js';
import { STRUCTURE } from '../src/game/sim/levelgen.js';
import { levelTuning, fruitHpMult, HP_START, ACT_GROWTH, lastLevel, ACT_LEVELS } from '../src/data/campaign.js';
import { STARTER_KATANA, STARTER_OUTFITS } from '../src/data/items.js';
import { newSave, migrate, saves, SAVE_VERSION, addItem } from '../src/core/save.js';
import { levelState, nextLevel, healthBars } from '../src/game/progress.js';
import { World } from '../src/game/sim/world.js';
import { computeStats } from '../src/game/sim/equipment.js';
import { LevelBuilder, T, TS } from '../src/game/sim/level.js';
import { PIECE_SPAWNS, PALISADE_HITS } from '../src/game/sim/setpieces.js';

const IDS = allLevelIds();
const equipped = { ...Object.fromEntries(Object.entries(STARTER_KATANA).map(([s, ids]) => [s, ids[0]])), ...STARTER_OUTFITS[0].items };
const frame = (o = {}) => ({ moveX: 0, moveY: 0, jump: false, jumpHeld: false, slash: false, aim: null, aimAngle: 0, parry: false, parryHeld: false, special: false, specialCycle: 0, item: 0, interact: false, ...o });

describe('every level is its own place', () => {
  it('has a full identity card', () => {
    expect(IDS).toHaveLength(80);
    expect(Object.keys(CARDS).sort()).toEqual([...IDS].sort());
    for (const id of IDS) {
      const c = CARDS[id];
      expect(SHAPES, id).toContain(c.shape);
      expect(c.kit.length, id).toBeGreaterThanOrEqual(8);
      expect(c.kit.length, id).toBeLessThanOrEqual(10);
      expect(new Set(c.kit).size, id).toBe(c.kit.length);
      const act = ACTS.find((a) => a.n === levelDef(id).act);
      for (const k of c.kit) expect(act.chunks[k] || BLOCKS[k], id + ' block ' + k).toBeTruthy();
      expect(c.look && c.look.time && c.look.mark, id).toBeTruthy();
    }
  });

  it('shows its signature set piece, which no other level has', () => {
    const sigs = IDS.map((id) => CARDS[id].sig);
    expect(new Set(sigs).size).toBe(80);
    for (const id of IDS) {
      expect(SIGNATURES[CARDS[id].sig], id).toBeTruthy();
      const seq = getLevel(id).meta.seq;
      expect(seq, id).toContain(CARDS[id].sig);
      for (const b of seq) if (SIGNATURES[b]) expect(b, id).toBe(CARDS[id].sig);
    }
  });

  it('never has the shape of the level before or after it', () => {
    for (let i = 1; i < IDS.length; i++) expect(CARDS[IDS[i]].shape, IDS[i]).not.toBe(CARDS[IDS[i - 1]].shape);
  });

  it('shares at most half of its block types with any other level of the act', () => {
    for (const act of ACTS) {
      const built = act.levels.map((l) => [l.id, new Set(getLevel(l.id).meta.seq.filter((b) => !STRUCTURE.has(b)))]);
      for (let i = 0; i < built.length; i++) {
        for (let j = 0; j < i; j++) {
          const [a, A] = built[i], [b, B] = built[j];
          const same = [...A].filter((x) => B.has(x)).length;
          expect(same / Math.min(A.size, B.size), a + ' and ' + b).toBeLessThanOrEqual(0.5);
          const kit = CARDS[a].kit.filter((x) => CARDS[b].kit.includes(x)).length;
          expect(kit / Math.min(CARDS[a].kit.length, CARDS[b].kit.length), a + ' and ' + b).toBeLessThanOrEqual(0.5);
        }
      }
    }
  });

  it('has its own sky: no two levels share time, weather and landmark', () => {
    expect(new Set(IDS.map((id) => CARDS[id].look.mark)).size).toBe(80);
  });

  it('has its own captain', () => {
    expect(new Set(IDS.map((id) => levelDef(id).captain)).size).toBe(80);
  });
});

describe('stronger and longer', () => {
  const tune = IDS.map((id) => { const d = levelDef(id); return { id, act: d.act, n: d.n, ...levelTuning(d.act, d.n) }; });

  it('length, damage, elites and speed never go back', () => {
    for (let i = 1; i < tune.length; i++) {
      const a = tune[i - 1], b = tune[i];
      expect(b.length, b.id).toBeGreaterThanOrEqual(a.length);
      expect(b.dmg, b.id).toBeGreaterThan(a.dmg);
      expect(b.windup, b.id).toBeLessThan(a.windup);
      expect(b.elite, b.id).toBeGreaterThanOrEqual(a.elite);
      expect(b.bossHp, b.id).toBeGreaterThan(a.bossHp);
    }
    expect(tune[0].length).toBe(12);
    expect(tune[8].length).toBe(17);
    expect(tune.at(-1).length).toBe(31);
    expect(tune[0].dmg).toBe(1);
    expect(tune.at(-1).dmg).toBeCloseTo(3.6);
    for (const id of IDS) expect(getLevel(id).meta.seq.length, id).toBe(levelTuning(levelDef(id).act, levelDef(id).n).length);
  });

  it('every fruit gains health level after level, wherever it turns up', () => {
    for (let fa = 1; fa <= 6; fa++) {
      let last = 0;
      for (const t of tune) {
        if (t.act < fa) continue;
        const m = fruitHpMult(t.act, t.n, fa);
        expect(m, t.id + ' fruit of act ' + fa).toBeGreaterThanOrEqual(last - 1e-9);
        last = m;
      }
    }
    for (const a of ACTS) expect(fruitHpMult(a.n, ACT_LEVELS[a.n - 1]) / fruitHpMult(a.n, 1)).toBeCloseTo(1.45);
  });

  it("an act's own fruit start at least as tough as the last act's ended", () => {
    let end = 0;
    for (const a of ACTS) {
      let hp = 0, n = 0;
      for (const l of a.levels) for (const [k, w] of Object.entries(l.pool)) if ((FRUITS[k].act || 1) === a.n) { hp += FRUITS[k].hp * w; n += w; }
      const start = (hp / n) * HP_START[a.n];
      expect(start, 'act ' + a.n).toBeGreaterThanOrEqual(end * 0.995);
      end = start * (1 + ACT_GROWTH);
    }
  });

  it('captains only get tougher within an act (flyers aside)', () => {
    for (const a of ACTS) {
      let last = 0;
      for (const l of a.levels) {
        const d = FRUITS[l.captain];
        if (d.flying || !d.captain) continue;
        const hp = d.hp * levelTuning(a.n, l.n).bossHp;
        expect(hp, l.id).toBeGreaterThanOrEqual(last);
        last = hp;
      }
    }
  });

  it('a shrine about every nine blocks', () => {
    for (const id of IDS) {
      const L = getLevel(id);
      const at = L.meta.seq.map((b, i) => (b === 'shrine' ? i : -1)).filter((i) => i >= 0);
      expect(at.length, id).toBeGreaterThanOrEqual(1);
      let from = -1;
      for (const i of [...at, L.meta.seq.length]) { expect(i - from, id).toBeLessThanOrEqual(12); from = i; }
    }
  });
});

describe('saves from before the eighty levels', () => {
  const old = (cleared) => {
    const s = newSave({ seed: 9 });
    s.v = 3;
    s.gold = 777;
    for (const id of cleared) s.best[id] = { time: 100, starsMask: 7, stars: 3 };
    return s;
  };
  const upTo = (act, n) => {
    const out = [];
    for (let a = 1; a <= act; a++) for (let i = 1; i <= (a === act ? n : 10); i++) out.push(a + '-' + i);
    return out;
  };

  it('act bosses move from x-10 to x-15 with their stars, times and secrets', () => {
    const s = old(upTo(2, 10));
    s.flags.secrets = { '1-10': ['s1'], '2-10': ['s1', 's2'] };
    const m = migrate(JSON.parse(JSON.stringify(s)));
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.gold).toBe(777);
    for (const a of [1, 2]) {
      expect(m.best[a + '-15']).toEqual(s.best[a + '-10']);
      expect(m.best[a + '-10']).toBeUndefined();
    }
    expect(m.flags.secrets).toEqual({ '1-15': ['s1'], '2-15': ['s1', 's2'] });
    expect(healthBars(m)).toBe(3);
  });

  it('nothing that was open is ever locked again', () => {
    const was = (cleared, id) => { // the rule before M9: cleared, or the level before is
      const [a, n] = id.split('-').map(Number);
      const before = n > 1 ? a + '-' + (n - 1) : a > 1 ? a - 1 + '-10' : null;
      return cleared.includes(id) || !before || cleared.includes(before);
    };
    const moved = (id) => (/^[1-4]-10$/.test(id) ? id.replace('-10', '-15') : id);
    const oldIds = [1, 2, 3, 4, 5, 6].flatMap((a) => Array.from({ length: 10 }, (_, i) => a + '-' + (i + 1)));
    for (let k = 0; k <= oldIds.length; k++) {
      const cleared = oldIds.slice(0, k);
      const s = old(cleared);
      for (const g of ['dash_slice', 'flame_guard', 'gale_sheath', 'stonebreaker', 'spirit_charm']) addItem(s, g);
      const m = migrate(s);
      for (const id of oldIds) if (was(cleared, id)) expect(levelState(m, moved(id)), `${k} cleared, ${id}`).not.toBe('locked');
      // and there is always somewhere to go on
      expect(['next'], `${k} cleared`).toContain(levelState(m, nextLevel(m)));
    }
  });

  it('the new roads of a beaten act are open and optional', () => {
    const s = old(upTo(1, 10));
    addItem(s, 'dash_slice');
    const m = migrate(s);
    for (const n of [10, 11, 12, 13, 14]) expect(levelState(m, '1-' + n)).toBe('next');
    expect(levelState(m, '2-1')).toBe('next');
    expect(nextLevel(m)).toBe('2-1');
  });

  it('a new game still goes one level at a time', () => {
    const s = newSave({ seed: 1 });
    expect(levelState(s, '1-1')).toBe('next');
    expect(levelState(s, '1-2')).toBe('locked');
    for (let n = 1; n <= 9; n++) s.best['1-' + n] = { time: 1, starsMask: 1 };
    expect(levelState(s, '1-10')).toBe('next');
    expect(levelState(s, '1-11')).toBe('locked');
    expect(levelState(s, lastLevel(1))).toBe('locked');
  });

  describe('storage', () => {
    let store;
    beforeEach(() => {
      store = {};
      globalThis.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
    });
    it('keeps the old save next to the new one', () => {
      const raw = JSON.stringify(old(upTo(1, 10)));
      store['fruitslicer.save.0'] = raw;
      const m = saves.load(0);
      expect(m.best['1-15']).toBeTruthy();
      expect(JSON.parse(store['fruitslicer.save.0.v3'])).toEqual(JSON.parse(raw));
      // loading again doesn't touch the backup
      saves.load(0);
      expect(JSON.parse(store['fruitslicer.save.0.v3'])).toEqual(JSON.parse(raw));
    });
  });
});

// A flat strip with set pieces on it.
function strip(build, w = 70) {
  const b = new LevelBuilder(w, 22);
  b.ground(0, w, 15);
  b.spawn('player', 3, 14);
  build(b);
  b.meta.arena = null;
  return new World({ levelData: b.build(), stats: computeStats(equipped, { keys: [] }), seed: 5 });
}
const run = (w, n, f = frame()) => { const ev = []; for (let i = 0; i < n; i++) { w.step(typeof f === 'function' ? f(i) : f); ev.push(...w.drainEvents()); } return ev; };

describe('set pieces', () => {
  it('a ride carries you, stops for a fight and goes on', () => {
    const w = strip((b) => { b.clear?.(8, 15, 20, 7); b.spawn('ride', 4, 14, { w: 6, dx: 20, spd: 1.5, skin: 'cart', stops: [{ at: 0.4, foes: ['apple', 'apple'] }] }); });
    w.player.x = 7 * TS;
    w.player.y = 15 * TS - 4;
    run(w, 200);
    const m = w.movers[0];
    expect(m.wait).toBe(true);
    expect(w.fruits.filter((f) => !f.dead)).toHaveLength(2);
    w.fruits.forEach((f) => { f.dead = true; });
    w.player.hp = w.player.maxHp;
    run(w, 260);
    expect(m.s).toBe(1);
    expect(w.player.x).toBeGreaterThan(20 * TS);
  });

  it('a palisade falls to three swings', () => {
    const w = strip((b) => b.fill(5, 8, 1, 7, T.PALISADE));
    for (let i = 0; i < PALISADE_HITS; i++) {
      expect(w.level.tile(5, 14)).toBe(T.PALISADE);
      run(w, 40, (k) => frame({ slash: k === 0 }));
    }
    expect(w.level.tile(5, 14)).toBe(T.EMPTY);
  });

  it('a bell calls up echo platforms, and they fade', () => {
    const w = strip((b) => { b.spawn('bell', 4, 13); b.fill(8, 12, 3, 1, T.ECHO); });
    expect(w.level.plat(T.ECHO, 9)).toBe(false);
    run(w, 5, (k) => frame({ slash: k === 0 }));
    run(w, 10);
    expect(w.level.plat(T.ECHO, 9)).toBe(true);
    run(w, 620);
    expect(w.level.plat(T.ECHO, 9)).toBe(false);
  });

  it('a room shuts until it is cleared', () => {
    const w = strip((b) => { b.spawn('room', 8, 14, { x1: 20, top: 8, bottom: 14, waves: [['apple']] }); b.spawn('apple', 15, 14); });
    w.player.x = 12 * TS;
    run(w, 2);
    expect(w.level.tile(8, 14)).toBe(T.GATE);
    expect(w.level.tile(20, 14)).toBe(T.GATE);
    w.fruits.forEach((f) => { f.dead = true; });
    run(w, 12);
    expect(w.fruits.filter((f) => !f.dead)).toHaveLength(1); // the second wave
    w.fruits.forEach((f) => { f.dead = true; });
    run(w, 12);
    expect(w.level.tile(8, 14)).toBe(T.EMPTY);
  });

  it('something chasing you hurts if you stop, and never if you run', () => {
    const make = () => strip((b) => b.spawn('chaser', 4, 14, { x1: 60, skin: 'boulder', spd: 1.2 }));
    const still = make();
    still.player.x = 10 * TS;
    run(still, 300);
    expect(still.run.damageTaken).toBeGreaterThan(0);
    const runner = make();
    runner.player.x = 10 * TS;
    run(runner, 420, frame({ moveX: 1 }));
    expect(runner.run.damageTaken).toBe(0);
  });

  it('a boss stunned in the middle of a leap still lands', () => {
    const L = getLevel('1-14');
    const w = new World({ levelData: L, stats: computeStats(equipped, { keys: [] }), seed: 3 });
    const a = L.meta.arena;
    w.player.x = (a.triggerX + 2) * TS;
    w.player.y = (a.gateBottom + 1) * TS - 2;
    run(w, 260);
    const b = w.boss;
    b.state = 'slam-air';
    b.pattern = 'slam';
    b.grounded = true;
    run(w, 3);
    expect(b.state).not.toBe('slam-air');
  });

  it('every kind of piece is used somewhere', () => {
    const used = new Set(IDS.flatMap((id) => getLevel(id).spawns.map((s) => s.type)));
    for (const k of PIECE_SPAWNS) expect(used.has(k), k).toBe(true);
  });
});
