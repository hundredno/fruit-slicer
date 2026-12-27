import { describe, it, expect } from 'vitest';
import { LESSONS, ScriptWorld, ComboTracker, plainStats } from '../src/game/scenes/dojo/lessons.js';
import { COMBOS } from '../src/data/combos.js';
import { endless, fieldLevel, fieldWave, FIELD_PAY } from '../src/game/scenes/dojo/endless.js';
import { parry, GOALS as PARRY_GOALS, HEARTS } from '../src/game/scenes/dojo/parry.js';
import { toss, throwSpec, TOSS_FRAMES } from '../src/game/scenes/dojo/toss.js';
import { trials, MILESTONES } from '../src/game/scenes/dojo/trials.js';
import { bankScore, medalFor, gameSave, MEDAL_GOLD } from '../src/game/scenes/dojo/common.js';
import { World } from '../src/game/sim/world.js';
import { T } from '../src/game/sim/level.js';
import { swapFruitIds } from '../src/game/sim/fruit.js';
import { Rng } from '../src/core/rng.js';
import { emptyFrame } from '../src/core/input.js';
import { newSave } from '../src/core/save.js';
import { STARTER_KATANA, STARTER_OUTFITS } from '../src/data/items.js';
import { buildMap, crossing, walkableTile, MTS, MT } from '../src/data/worldmap.js';
import { smokeTarget } from '../src/game/smokeTravel.js';
import { ACTS } from '../src/data/levels.js';
import { ACT_GATES } from '../src/game/progress.js';
import { addItem } from '../src/core/save.js';
import { closeupKind } from '../src/game/render/powerCloseup.js';
import { ABILITIES } from '../src/data/abilities.js';

const save = () => newSave({ name: 'T', katana: Object.fromEntries(Object.entries(STARTER_KATANA).map(([k, v]) => [k, v[0]])), outfit: STARTER_OUTFITS[0].items, seed: 7 });

// The scene without a screen: the same object the games are handed in arena.js.
function run(game, opts = {}, seed = 5) {
  const sv = opts.save || save();
  const s = { rng: new Rng(seed), vw: 426, ended: false, headless: true, say() {}, float() {}, end() { this.ended = true; } };
  s.world = new World({ levelData: game.level(sv), stats: plainStats(), name: 'T', seed, viewW: 426, viewH: 240 });
  s.world.loot = game.loot;
  s.st = game.start(s, opts);
  s.save = sv;
  s.step = (f = {}) => {
    s.world.step({ ...emptyFrame(), ...f });
    const ev = s.world.drainEvents();
    game.update(s, s.world, ev);
    return ev;
  };
  return s;
}

describe('Combo School', () => {
  it('has a lesson for every cutting combo', () => {
    expect(LESSONS.map((l) => l.id).sort()).toEqual(COMBOS.map((c) => c.id).sort());
  });
  it.each(LESSONS.map((l) => [l.id, l]))('the ghost really lands %s', (id, l) => {
    const sw = new ScriptWorld({ stats: plainStats(!!l.two, l.only), ...l });
    const tr = new ComboTracker();
    const got = [];
    for (let ev; (ev = sw.step());) got.push(...tr.feed(ev));
    expect(got).toContain(id);
  });
  it('a ghost world leaves the fruit ids of the level behind it alone', () => {
    const was = swapFruitIds(500);
    const sw = new ScriptWorld({ stats: plainStats(), ...LESSONS[0] });
    for (let i = 0; i < 400; i++) sw.step();
    expect(swapFruitIds(was)).toBe(500);
  });
});

describe('medals', () => {
  it('pay out once each, and the best score never drops', () => {
    const s = save();
    const g0 = s.gold;
    expect(medalFor([5, 10, 20], 12)).toBe(2);
    const a = bankScore(s, 'parry', PARRY_GOALS, 16);
    expect([a.medal, a.paid.length, s.gold - g0]).toEqual([1, 1, MEDAL_GOLD.bronze]);
    expect(bankScore(s, 'parry', PARRY_GOALS, 16).paid).toEqual([]);
    const items = s.inventory.length;
    expect(bankScore(s, 'parry', PARRY_GOALS, 60).paid.length).toBe(2);
    expect(s.inventory.length).toBe(items + 1);
    bankScore(s, 'parry', PARRY_GOALS, 3);
    expect(gameSave(s, 'parry')).toMatchObject({ best: 60, medal: 3 });
  });
});

describe('Endless Field', () => {
  it('is completely flat, with no platforms', () => {
    const l = fieldLevel(save());
    for (let x = 1; x < l.w - 1; x++) {
      for (let y = 0; y < 12; y++) expect(l.tiles[y * l.w + x]).toBe(T.EMPTY);
      expect(l.tiles[12 * l.w + x]).toBe(T.GROUND);
    }
  });
  it('every 5th wave is a big one', () => {
    for (const n of [5, 10]) expect(fieldWave(new Rng(1), n, 1).length).toBeGreaterThan(fieldWave(new Rng(1), n + 1, 1).length);
  });
  it('sends fruit from both sides, wave after wave, and pays milestones once', () => {
    const s = run(endless);
    const sides = new Set();
    for (let i = 0; i < 20000 && s.st.wave < 6; i++) {
      s.world.player.hp = s.world.player.maxHp;
      s.step();
      for (const f of s.world.fruits) if (!f.dead) { sides.add(Math.sign(f.x - s.world.player.x)); s.world.killFruit(f, {}); }
    }
    expect(s.st.wave).toBe(6);
    expect(sides.has(1) && sides.has(-1)).toBe(true);
    expect(s.world.pickups.every((p) => p.kind === 'coin')).toBe(true); // no gear to lose
    const g0 = s.save.gold;
    const r = endless.finish(s, s.world, s.save);
    expect(r.score).toBeGreaterThanOrEqual(5);
    expect(s.save.gold - g0).toBe(FIELD_PAY[0].gold + MEDAL_GOLD.bronze);
    expect(endless.finish(s, s.world, s.save).paid).toEqual([]);
  });
});

describe('Dojo Trials', () => {
  it('still pays its milestones, and goes on after a Captain', () => {
    const s = run(trials, { daily: false });
    let stuck = true;
    for (let i = 0; i < 6000 && s.st.wave < 7; i++) {
      s.world.player.hp = s.world.player.maxHp;
      s.step();
      for (const f of s.world.fruits) if (!f.dead) s.world.killFruit(f, {});
    }
    expect(s.st.wave).toBe(7);
    for (let i = 0; i < 400; i++) { s.world.fruits.length = 0; s.st.waveT = 999; s.step(); }
    const x = s.world.player.x;
    for (let i = 0; i < 30; i++) s.step({ moveX: 1 });
    stuck = s.world.player.x === x;
    expect(stuck).toBe(false);
    expect(trials.finish(s, s.world, s.save).paid.length).toBe(MILESTONES.filter((m) => m.wave <= 6).length);
  });
});

describe('Parry Hall', () => {
  it('counts parries, and gets faster', () => {
    const s = run(parry);
    for (let i = 0; i < 9000 && !s.ended && s.st.score < 40; i++) {
      const p = s.world.player;
      const near = s.st.shots.some((o) => (o.pr.x - p.x) * o.side < Math.abs(o.pr.vx) * 5 + 12);
      s.step({ parry: near });
    }
    expect(s.st.score).toBeGreaterThanOrEqual(40);
    expect(s.st.hearts).toBeGreaterThan(0);
  });
  it('misses cost hearts, slashing does not help, and it ends', () => {
    const s = run(parry);
    for (let i = 0; i < 3000 && !s.ended; i++) s.step({ slash: i % 20 === 0 });
    expect(s.ended).toBe(true);
    expect([s.st.score, s.st.n >= HEARTS]).toEqual([0, true]);
  });
});

describe('Fruit Toss', () => {
  it('throws fruit within reach, and they land if nobody cuts them', () => {
    const s = run(toss);
    let top = 1e9;
    while (!s.ended) { s.step(); for (const f of s.world.fruits) if (!f.dead) top = Math.min(top, f.y); }
    expect(s.st.t).toBe(TOSS_FRAMES);
    expect(s.st.score).toBe(0);
    expect(s.st.missed).toBeGreaterThan(40);
    expect(14 * 16 - top).toBeGreaterThan(50);
  });
  it('a cut through several fruit is worth more', () => {
    const s = run(toss);
    s.world.emit('kill', { byPlayer: true, slashKills: 1, x: 0, y: 0 });
    s.world.emit('kill', { byPlayer: true, slashKills: 2, x: 0, y: 0 });
    s.step();
    expect(s.st.score).toBe(3);
  });
  it('a plain slasher scores', () => {
    const s = run(toss);
    while (!s.ended) {
      const p = s.world.player;
      const f = s.world.fruits.filter((o) => !o.dead && Math.hypot(o.x - p.x, o.y - o.r - p.y + 14) < 60)[0];
      const n = s.world.fruits.find((o) => !o.dead);
      s.step({ slash: !!f, aim: f ? { x: f.x, y: f.y - f.r } : null, moveX: n ? Math.sign(Math.round((n.x - p.x) / 20)) : 0 });
    }
    expect(s.st.score).toBeGreaterThan(15);
    expect(throwSpec(new Rng(2), 0, 80).length).toBeGreaterThan(0);
  });
});

describe('smoke travel', () => {
  const map = buildMap();
  const clear = (s, ids) => { for (const id of ids) s.best[id] = { time: 1, starsMask: 1 }; };
  const all = ACTS.flatMap((a) => a.levels.map((l) => l.id));
  const okTile = (t) => {
    const x = Math.floor(t.x / MTS), y = Math.floor((t.y - 2) / MTS), v = map.tiles[y * map.w + x];
    return walkableTile(v) && !crossing(v, x, y);
  };
  it('goes to the first uncleared level, for every level', () => {
    for (let i = 0; i < all.length; i++) {
      const s = save();
      clear(s, all.slice(0, i));
      for (const a in ACT_GATES) addItem(s, ACT_GATES[a].item);
      const t = smokeTarget(map, s, 'next');
      expect(t.id).toBe(all[i]);
      expect(t.gate).toBeUndefined();
      expect(okTile(t), all[i]).toBe(true);
    }
  });
  it('lands in front of the gate without the key part', () => {
    for (const a of ACTS.filter((x) => ACT_GATES[x.n])) {
      const s = save();
      clear(s, all.slice(0, all.indexOf(a.levels[0].id)));
      const t = smokeTarget(map, s, 'next');
      expect(t.gate).toBe(a.n);
      expect(okTile(t)).toBe(true);
      const tx = Math.floor(t.x / MTS), ty = Math.floor(t.y / MTS);
      let near = false;
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if ([MT.CHASM, MT.LAVA, MT.CLIFF, MT.RUBBLE, MT.FOG].includes(map.tiles[(ty + y) * map.w + tx + x])) near = true;
      expect(near, 'act ' + a.n).toBe(true);
    }
  });
  it('works with no smoke bombs, and never spends one', () => {
    for (const n of [0, 3]) {
      const s = save();
      s.food.smoke_bomb = n;
      expect(smokeTarget(map, s, 'village')).toBeTruthy();
      expect(smokeTarget(map, s, 'next')).toBeTruthy();
      expect(s.food.smoke_bomb).toBe(n);
    }
  });
  it('says so when every road is clear', () => {
    const s = save();
    clear(s, all);
    expect(smokeTarget(map, s, 'next')).toBe(null);
  });
});

describe('power close-ups', () => {
  it('follow the cooldown, the set and the setting', () => {
    expect(closeupKind('dashSlice', 'full')).toBe('none');
    expect(closeupKind('flameArc', 'full')).toBe('strip');
    expect(closeupKind('demonRoar', 'full')).toBe('full');
    for (const id in ABILITIES) if (ABILITIES[id].set) {
      expect(closeupKind(id, 'full')).toBe('full');
      expect(closeupKind(id, 'short')).toBe('strip');
      expect(closeupKind(id, 'off')).toBe('none');
    }
  });
});
