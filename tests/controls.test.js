// Controls (after M12): W and Space jump and climb; the phone's two sticks.
import { describe, it, expect, beforeEach } from 'vitest';
import { input } from '../src/core/input.js';
import { World } from '../src/game/sim/world.js';
import { computeStats } from '../src/game/sim/equipment.js';
import { LevelBuilder } from '../src/game/sim/level.js';

const at = (x, y) => ({ x, y });
const key = (code) => { input.keys.add(code); const acts = input.actionsFor(code); for (const a of acts) input.press(a); if (acts.includes('jump') && acts.includes('up')) input.latch.jump = 'up'; };
beforeEach(() => { input.clear(); input.mode = 'kb'; input.enabled = true; });

const GEAR = { blade: 'iron_blade', tsuba: 'tsuba_iron', tsuka: 'tsuka_silk', saya: 'saya_red', kashira: 'kashira_iron', charm: 'charm_bell', head: 'kasa', body: 'haori', legs: 'hakama', feet: 'tabi' };
function room(vineAt) {
  const b = new LevelBuilder(60, 24);
  b.ground(0, 60, 20);
  if (vineAt != null) b.vine(vineAt, 6, 14);
  b.spawn('player', 12, 19);
  b.meta = { name: '', id: 't', biome: 'orchard', secrets: 0 };
  return new World({ levelData: b.build(), stats: computeStats(GEAR, {}), name: 'T', seed: 3, viewW: 427, viewH: 240, bars: 5 });
}

describe('W and Space', () => {
  for (const code of ['KeyW', 'Space']) {
    it(code + ' jumps, higher when held', () => {
      const top = (hold) => {
        const w = room(); let y = w.player.y;
        input.clear();
        for (let i = 0; i < 70; i++) { if (i === 5) key(code); if (i === 5 + hold) input.keys.delete(code); w.step(input.consume(at)); y = Math.min(y, w.player.y); }
        return 320 - y;
      };
      expect(top(2)).toBeGreaterThan(8);
      expect(top(30)).toBeGreaterThan(top(2) + 10);
    });
    it(code + ' climbs a vine, and jumps off it only towards a side', () => {
      const w = room(12), p = w.player;
      const run = (n) => { for (let i = 0; i < n; i++) w.step(input.consume(at)); };
      run(3); key(code); run(40);
      expect(p.state).toBe('climb');
      expect(p.y).toBeLessThan(290);
      input.keys.delete(code); run(3); key(code); run(3);
      expect(p.state).toBe('climb'); // pressed again: still climbing
      input.keys.delete(code); run(3); input.keys.add('KeyD'); key(code); run(6);
      expect(p.state).toBe('normal');
      expect(p.vx).toBeGreaterThan(0.5);
    });
  }
  it('a running jump does not catch on the first vine it passes', () => {
    const w = room(15), p = w.player;
    input.keys.add('KeyD');
    let caught = 0;
    for (let i = 0; i < 30; i++) { if (i === 12) key('Space'); w.step(input.consume(at)); if (p.state === 'climb' && p.vy < -1.5) caught++; if (p.y > 319 && i > 14) break; if (p.vy < -1.5) expect(p.state).toBe('normal'); }
    expect(caught).toBe(0);
  });
  it('slashing while the jump key is held cuts forwards; the up arrow still aims up', () => {
    const cut = (code) => {
      const w = room(); input.clear(); input.pointer.seen = false;
      input.keys.add(code); input.latch.slash = { key: true };
      w.step(input.consume(at));
      return w.drainEvents().find((e) => e.type === 'slash').angle;
    };
    expect(Math.abs(cut('KeyW'))).toBeLessThan(0.6);
    expect(cut('ArrowUp')).toBeLessThan(-1);
  });
});

describe('the attack stick', () => {
  it('a flick slashes that way, and the angle outlives the touch by a step or two', () => {
    input.mode = 'touch';
    const ts = input.touchState;
    Object.assign(ts, { slash: true, aim: -Math.PI / 2, aimT: 3 });
    input.latch.slash = { btn: true, angle: -Math.PI / 2 };
    let f = input.consume(at);
    expect([f.slash, f.slashHeld]).toEqual([true, true]);
    expect(f.aimAngle).toBeCloseTo(-Math.PI / 2);
    ts.slash = false;
    f = input.consume(at);
    expect([f.slashHeld, f.aimAngle]).toEqual([false, -Math.PI / 2]);
    input.consume(at); input.consume(at);
    expect(input.consume(at).aimAngle).toBe(null);
  });
  it('the left stick pushed up is a jump that is held', () => {
    input.mode = 'touch';
    input.touchState.moveY = -1; input.latch.jump = 'up';
    const f = input.consume(at);
    expect([f.jump, f.jumpHeld, f.softJump, f.upJump]).toEqual([true, true, true, true]);
    expect(input.consume(at).jump).toBe(false);
  });
  it('held down, it drops through a thin platform; a short pull does not', () => {
    const drop = (n) => {
      const b = new LevelBuilder(40, 24); b.ground(0, 40, 20); b.platform(8, 14, 10); b.spawn('player', 12, 13); b.meta = { name: '', id: 't', biome: 'orchard', secrets: 0 };
      const w = new World({ levelData: b.build(), stats: computeStats(GEAR, {}), name: 'T', seed: 3, viewW: 427, viewH: 240, bars: 5 });
      for (let i = 0; i < 90; i++) { input.touchState.moveY = i > 9 && i < 10 + n ? 1 : 0; w.step(input.consume(at)); }
      return w.player.y;
    };
    expect(drop(6)).toBe(14 * 16);
    expect(drop(25)).toBe(20 * 16);
  });
});
