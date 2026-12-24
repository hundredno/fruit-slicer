import { describe, it, expect } from 'vitest';
import { clipSwipe, wrapAngle } from '../src/game/sim/combat.js';
import { computeLayout } from '../src/core/display.js';
import { World } from '../src/game/sim/world.js';
import { computeStats } from '../src/game/sim/equipment.js';
import { LEVELS } from '../src/data/levels.js';
import { STARTER_KATANA, STARTER_OUTFITS } from '../src/data/items.js';
import { runOnce } from '../scripts/sim/balance.mjs';
import { splitSpriteGeometry } from './helpers.js';

const equipped = { ...Object.fromEntries(Object.entries(STARTER_KATANA).map(([s, ids]) => [s, ids[0]])), ...STARTER_OUTFITS[0].items };

describe('geometry', () => {
  it('wrapAngle keeps angles in [-PI, PI]', () => {
    expect(wrapAngle(3 * Math.PI)).toBeCloseTo(Math.PI);
    expect(wrapAngle(-3 * Math.PI)).toBeCloseTo(-Math.PI);
    expect(wrapAngle(0.5)).toBeCloseTo(0.5);
  });
  it('clipSwipe clips a long swipe to the reach circle', () => {
    const c = clipSwipe({ x0: -100, y0: 0, x1: 100, y1: 0 }, 0, 0, 30);
    expect(Math.hypot(c.x0, c.y0)).toBeLessThanOrEqual(30.01);
    expect(Math.hypot(c.x1, c.y1)).toBeLessThanOrEqual(30.01);
  });
  it('slice split keeps every pixel on exactly one side', () => {
    const { a, b, total } = splitSpriteGeometry(16, 16, 8, 8, 0.7, 1.5);
    expect(a + b).toBe(total);
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(0);
  });
});

describe('display layout (integer scale fill)', () => {
  it('1080p desktop -> 4x at 480x270', () => {
    const l = computeLayout(1920, 1080, 1, false);
    expect(l.s).toBe(4);
    expect(l.vw).toBe(480);
    expect(l.vh).toBe(270);
  });
  it('fills odd aspect ratios with whole pixels and no distortion', () => {
    for (const [w, h, d] of [[1366, 768, 1], [2560, 1080, 1], [1280, 800, 2], [844, 390, 3]]) {
      const l = computeLayout(w, h, d, false);
      expect(l.vw * l.s).toBeGreaterThanOrEqual(w * d);
      expect(l.vh * l.s).toBeGreaterThanOrEqual(h * d);
      expect(l.vw).toBeGreaterThanOrEqual(400);
      expect(l.vh).toBeGreaterThanOrEqual(225);
    }
  });
  it('portrait touch puts controls below the game view', () => {
    const l = computeLayout(390, 844, 3, true);
    expect(l.portrait).toBe(true);
    expect(l.ctrl.h).toBeGreaterThanOrEqual(190);
    expect(l.game.h + l.ctrl.h).toBe(844);
    expect(l.vw).toBeGreaterThanOrEqual(260);
  });
});

describe('simulation', () => {
  it('is deterministic for the same seed and inputs', () => {
    const go = () => {
      const w = new World({ levelData: LEVELS.test(), stats: computeStats(equipped), seed: 99 });
      for (let i = 0; i < 600; i++) {
        w.step({ moveX: 1, moveY: 0, jump: i % 50 === 0, jumpHeld: i % 50 < 12, slash: i % 15 === 0, aim: null, aimAngle: 0, swipe: null, parry: false, special: false, specialCycle: 0, selector: false });
        w.drainEvents();
      }
      return [w.player.x, w.player.y, w.player.hp, w.run.kills, w.run.gold];
    };
    expect(go()).toEqual(go());
  });
  it('the test level spawns the player on solid ground', () => {
    const w = new World({ levelData: LEVELS.test(), stats: computeStats(equipped), seed: 1 });
    for (let i = 0; i < 30; i++) w.step({ moveX: 0, moveY: 0 });
    expect(w.player.grounded).toBe(true);
  });
  it('the human-like bot can clear the test level (reachability + boss)', () => {
    let cleared = 0;
    for (const seed of [11, 22, 33]) if (runOnce({ equipped, seed }).cleared) cleared++;
    expect(cleared).toBeGreaterThanOrEqual(2);
  }, 30000);
});
