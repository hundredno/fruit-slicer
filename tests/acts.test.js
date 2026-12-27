// Acts 1-6: every level generates the same way each time and is well formed;
// Act 2/3 fruit have AI; Act 1 revisit caches need their key part.
import { describe, it, expect } from 'vitest';
import { ACTS, allLevelIds, getLevel, levelDef } from '../src/data/levels.js';
import { FRUITS } from '../src/data/fruits.js';
import { ITEMS, droppable, STARTER_KATANA, STARTER_OUTFITS } from '../src/data/items.js';
import { ABILITIES } from '../src/data/abilities.js';
import { SETS } from '../src/data/sets.js';
import { World } from '../src/game/sim/world.js';
import { computeStats } from '../src/game/sim/equipment.js';
import { rollItem } from '../src/game/sim/loot.js';
import { Rng } from '../src/core/rng.js';
import { T } from '../src/game/sim/level.js';
import { PIECE_SPAWNS } from '../src/game/sim/setpieces.js';

const equipped = { ...Object.fromEntries(Object.entries(STARTER_KATANA).map(([s, ids]) => [s, ids[0]])), ...STARTER_OUTFITS[0].items };
const NONFRUIT = new Set(['player', 'coin', 'checkpoint', 'chest', 'mover', 'sinker', 'merchant', 'rival', 'rope', 'wind', ...PIECE_SPAWNS]);

describe('acts', () => {
  it('has four acts of fifteen levels and two of ten', () => {
    expect(ACTS.map((a) => a.levels.length)).toEqual([15, 15, 15, 15, 10, 10]);
    expect(allLevelIds()).toHaveLength(80);
  });

  it('every level is deterministic and well formed', () => {
    for (const id of allLevelIds()) {
      const a = getLevel(id), b = getLevel(id);
      expect(Array.from(a.tiles)).toEqual(Array.from(b.tiles));
      expect(a.spawns.filter((s) => s.type === 'player')).toHaveLength(1);
      expect(a.meta.seq.length).toBe(a.meta.chunkX.length);
      const arena = a.meta.arena;
      expect(arena, id).toBeTruthy();
      expect(FRUITS[arena.boss], id + ' boss').toBeTruthy();
      expect(arena.x1).toBeLessThanOrEqual(a.w);
      for (const s of a.spawns) if (!NONFRUIT.has(s.type)) expect(FRUITS[s.type], id + ' spawns ' + s.type).toBeTruthy();
      expect(a.meta.secrets, id).toBe(2);
    }
  });

  it('act bosses and rewards are wired', () => {
    expect(levelDef('2-6').captain).toBe('rival_kage');
    expect(levelDef('2-15').captain).toBe('durian_daimyo');
    expect(levelDef('3-15').captain).toBe('dragonfruit_wyrm');
    expect(levelDef('2-15').reward.some((r) => r.item === 'flame_guard')).toBe(true);
    // reward chain: each act boss gives the next act's key part and a mythical part
    const rw = (id) => levelDef(id).reward.map((r) => r.item);
    expect(rw('2-15')).toEqual(['flame_guard', 'mythic_tsuka']);
    expect(rw('3-15')).toEqual(['gale_sheath', 'mythic_tsuba']);
    for (const id of ['2-15', '3-15']) expect(levelDef(id).reward.filter((r) => ITEMS[r.item].rarity === 'mythical').length).toBe(1);
  });

  it('Act 2 rifts are Dash-Slice chasms and Act 3 pits are lava', () => {
    const count = (id, t) => Array.from(getLevel(id).tiles).filter((x) => x === t).length;
    expect(count('2-1', T.CHASM)).toBeGreaterThan(0);
    expect(count('3-1', T.LAVA)).toBeGreaterThan(0);
  });

  it('a boss fight runs without errors for every new boss', () => {
    for (const id of ['2-6', '2-15', '3-15']) {
      const L = getLevel(id);
      const w = new World({ levelData: L, stats: computeStats(equipped, { keys: ['dashSlice', 'flameGuard'] }), seed: 3 });
      const a = L.meta.arena;
      w.player.x = (a.triggerX + 2) * 16;
      w.player.y = (L.spawns.find((s) => s.type === 'player').y + 1) * 16;
      for (let i = 0; i < 900; i++) {
        if (w.state === 'dead') break;
        w.step({ moveX: i % 120 < 60 ? 1 : -1, moveY: 0, jump: i % 50 === 0, jumpHeld: false, slash: i % 9 === 0, aim: null, aimAngle: 0, parry: i % 40 === 20, parryHeld: false, special: false, specialCycle: 0, item: 0 });
        for (const e of w.drainEvents()) if (e.type === 'bossIntro' && e.cutscene) w.startBoss();
      }
      expect(w.boss || w.bossActive || w.state !== 'play', id).toBeTruthy();
    }
  });
});

describe('loot by act', () => {
  it('Act 1 rolls never give Act 2/3 items', () => {
    const rng = new Rng(7);
    for (let i = 0; i < 400; i++) {
      const id = rollItem(rng, { luck: 0.5, minRarity: 'rare', act: 1 });
      if (id) expect(ITEMS[id].act || 1).toBe(1);
    }
    expect(droppable('blade', 'legendary', 1).some((d) => d.id === 'tidebreaker')).toBe(false);
    expect(droppable('blade', 'legendary', 2).some((d) => d.id === 'tidebreaker')).toBe(true);
  });

  it('new abilities and sets are carried by items', () => {
    for (const k of ['kunaiFan', 'echoStep', 'tidalCut', 'chainLightning', 'magmaBurst', 'whirlwind', 'counterEdge', 'crystalSkin', 'secondWind', 'featherFall']) {
      expect(ABILITIES[k], k).toBeTruthy();
      expect(Object.values(ITEMS).some((d) => d.ability === k), k + ' has an item').toBe(true);
    }
    for (const s of ['crystal', 'nightwing', 'magma', 'kitsune']) {
      expect(Object.values(ITEMS).filter((d) => d.set === s).length, s).toBeGreaterThanOrEqual(6);
      expect(SETS[s].bonuses.map((b) => b.n)).toEqual([2, 4, 6]);
    }
  });
});

// Scripted input over the cache chunks.
function frame(o = {}) {
  return { moveX: 0, moveY: 0, jump: false, jumpHeld: false, slash: false, aim: null, aimAngle: 0, parry: false, parryHeld: false, special: false, specialCycle: 0, item: 0, interact: false, ...o };
}
function cacheRun(levelId, keys, script) {
  const L = getLevel(levelId);
  const stats = computeStats(equipped, { keys });
  const w = new World({ levelData: L, stats, seed: 1, keyParts: keys });
  w.fruits.forEach((f) => (f.dead = true)); // just the parkour
  const c = w.chests.find((k) => k.id === 'r1');
  script(w, c);
  return { w, c };
}

describe('Act 1 revisit caches', () => {
  // 1-1 has a spirit rift: ledge 11..9 tiles left of the cache, platform row = cache row + 1
  const riftScript = (w, c) => {
    const p = w.player;
    const ledgeEnd = c.x - 8 * 16 - 8; // right edge of the ledge (px)
    p.x = ledgeEnd - 40;
    p.y = c.y;
    p.vx = p.vy = 0;
    p.grounded = true;
    let jumped = false, dashed = false;
    for (let i = 0; i < 200; i++) {
      const f = frame({ moveX: 1 });
      if (!jumped && p.x > ledgeEnd - 6) { f.jump = true; f.jumpHeld = true; jumped = true; }
      else if (jumped && !p.grounded && i % 1 === 0) f.jumpHeld = p.vy < 0;
      if (jumped && !dashed && !p.grounded && p.vy > -1.2) { f.special = true; dashed = true; }
      if (dashed && p.state !== 'dash') f.moveX = Math.abs(c.x - p.x) > 4 ? Math.sign(c.x - p.x) : 0; // steer onto the ledge
      if (dashed && p.grounded && Math.abs(p.x - c.x) < 20) { f.moveX = 0; f.interact = true; }
      w.step(f);
      if (c.opened) break;
    }
  };

  it('the rift cache opens with Dash-Slice and not without it', () => {
    expect(levelDef('1-1').revisit).toBe('secretRift');
    const yes = cacheRun('1-1', ['dashSlice'], riftScript);
    expect(yes.c.opened).toBe(true);
    const no = cacheRun('1-1', [], riftScript);
    expect(no.c.opened).toBe(false);
  });

  const ventScript = (w, c) => {
    const p = w.player;
    p.x = c.x + 8 * 16; // ground just right of the mound
    p.y = c.y;
    p.vx = p.vy = 0;
    p.grounded = true;
    let lastX = p.x, still = 0;
    for (let i = 0; i < 400; i++) {
      const near = Math.abs(p.x - c.x) < 14;
      still = Math.abs(p.x - lastX) < 0.05 ? still + 1 : 0;
      lastX = p.x;
      // like a player: hop up the step out of the lava when blocked
      const hop = !near && p.grounded && still > 3;
      w.step(frame({ moveX: near ? 0 : -1, interact: near, jump: hop, jumpHeld: hop }));
      if (c.opened) break;
    }
  };

  it('the vent cache opens with the Flame Guard and not without it', () => {
    expect(levelDef('1-2').revisit).toBe('secretVent');
    const yes = cacheRun('1-2', ['flameGuard'], ventScript);
    expect(yes.c.opened).toBe(true);
    const no = cacheRun('1-2', [], ventScript);
    expect(no.c.opened).toBe(false);
  });
});
