// prompt_3: cutting combos (Three-Cut, Low Sweep, Back-flip Slam), sheathing
// and the quick draw, and the enemy HP bonus. Each is checked in a flat strip.
import { describe, it, expect } from 'vitest';
import { FRUITS, ENEMY_HP_BONUS } from '../src/data/fruits.js';
import { STARTER_KATANA, STARTER_OUTFITS } from '../src/data/items.js';
import { World, SHEATH_AFTER, SHEATH_FRAMES } from '../src/game/sim/world.js';
import { computeStats } from '../src/game/sim/equipment.js';
import { LevelBuilder } from '../src/game/sim/level.js';
import { MOVES, COMBO_MULT, QUICK_DRAW_MULT, SWEEP_DIZZY } from '../src/game/sim/combat.js';
import { FLIP_FRAMES } from '../src/game/sim/player.js';
import { finisherTrigger, diagonal, FIN_COOLDOWN } from '../src/game/render/finisher.js';

const equipped = { ...Object.fromEntries(Object.entries(STARTER_KATANA).map(([s, ids]) => [s, ids[0]])), ...STARTER_OUTFITS[0].items };
const frame = (o = {}) => ({ moveX: 0, moveY: 0, jump: false, jumpHeld: false, slash: false, aim: null, aimAngle: 0, parry: false, parryHeld: false, special: false, specialCycle: 0, item: 0, interact: false, ...o });

// Ground row 15, player at tile 3. Crits are switched off so damage is exact.
function strip(build = () => {}) {
  const b = new LevelBuilder(60, 22);
  b.ground(0, 60, 15);
  b.spawn('player', 3, 14);
  build(b);
  b.meta.arena = null;
  const w = new World({ levelData: b.build(), stats: computeStats(equipped), seed: 7 });
  w.stats.critChance = 0;
  w.stats.draw = 0;
  run(w, 20, frame()); // settle onto the ground
  return w;
}
function run(w, n, f) {
  const ev = [];
  for (let i = 0; i < n; i++) {
    w.step(typeof f === 'function' ? f(i, w) : f);
    ev.push(...w.drainEvents());
  }
  return ev;
}
// A sturdy dummy apple that stays put (stunned) at dx px in front of the player.
function dummy(w, dx, dy = 0) {
  const p = w.player;
  const f = w.addFruit('apple', p.x + dx, p.y + dy);
  f.hp = f.maxHp = 100000;
  f.stun = 100000;
  f.grounded = true;
  return f;
}
const hitsOn = (ev, f) => ev.filter((e) => e.type === 'hit' && e.id === f.id);

describe('Three-Cut: slash -> slash -> slash', () => {
  it('is a vertical cut, a horizontal cut, then a stab that hits hardest', () => {
    const w = strip();
    const f = dummy(w, 24);
    const moves = [], dmg = [];
    for (let k = 0; k < 3; k++) {
      const ev = run(w, 1, frame({ slash: true }));
      moves.push(w.player.slash.move);
      ev.push(...run(w, 18, frame()));
      dmg.push(hitsOn(ev, f)[0].dmg);
    }
    expect(moves).toEqual(['vertical', 'horizontal', 'stab']);
    const base = w.stats.damage;
    expect(dmg[0]).toBe(Math.round(base * COMBO_MULT[0]));
    expect(dmg[1]).toBe(Math.round(base * COMBO_MULT[1]));
    // both earlier cuts landed: a clean string
    expect(dmg[2]).toBe(Math.round(base * MOVES.stab.clean));
  });

  it('the stab reaches further than a cut, in a narrow line', () => {
    const w = strip();
    const reach = w.stats.reachPx;
    const far = dummy(w, reach + 12); // past a cut's reach, inside the stab's
    let ev = [];
    for (let k = 0; k < 3; k++) {
      ev.push(...run(w, 1, frame({ slash: true })));
      ev.push(...run(w, 18, frame()));
    }
    const hits = hitsOn(ev, far);
    expect(hits.length).toBe(1); // only the stab
    // the earlier cuts missed it, so it is not a clean string
    expect(hits[0].dmg).toBe(Math.round(w.stats.damage * MOVES.stab.mult));
  });

  it('waiting too long between slashes starts the string again', () => {
    const w = strip();
    run(w, 1, frame({ slash: true }));
    run(w, 60, frame());
    run(w, 1, frame({ slash: true }));
    expect(w.player.slash.move).toBe('vertical');
  });
});

describe('Low Sweep: S -> slash', () => {
  it('holding down and slashing sweeps along the ground, knocks over and dizzies', () => {
    const w = strip();
    const f = dummy(w, 22);
    f.stun = 0;
    const ev = run(w, 1, frame({ slash: true, moveY: 1 }));
    expect(w.player.slash.move).toBe('sweep');
    ev.push(...run(w, 18, frame()));
    const h = hitsOn(ev, f);
    expect(h.length).toBe(1);
    expect(h[0].dmg).toBe(Math.round(w.stats.damage * MOVES.sweep.mult));
    expect(f.knockT).toBeGreaterThan(0);
    expect(f.dizzyT).toBeGreaterThan(SWEEP_DIZZY - 30);
    expect(f.stun).toBeGreaterThan(60);
    expect(ev.some((e) => e.type === 'knockdown' && e.id === f.id)).toBe(true);
  });

  it('pressing down just before the slash also counts; a fruit up on a ledge is missed', () => {
    const w = strip((b) => b.ground(4, 6, 12));
    const air = dummy(w, 22, -48);
    run(w, 1, frame({ moveY: 1 }));
    run(w, 3, frame());
    const ev = run(w, 1, frame({ slash: true }));
    expect(w.player.slash.move).toBe('sweep');
    ev.push(...run(w, 18, frame()));
    expect(hitsOn(ev, air).length).toBe(0);
  });

  it('cannot stun-lock: a second sweep straight away does not knock down again', () => {
    const w = strip();
    const f = dummy(w, 22);
    f.stun = 0;
    let ev = run(w, 1, frame({ slash: true, moveY: 1 }));
    ev.push(...run(w, 18, frame({ moveY: 1 })));
    ev.push(...run(w, 1, frame({ slash: true, moveY: 1 })));
    ev.push(...run(w, 18, frame({ moveY: 1 })));
    expect(hitsOn(ev, f).length).toBe(2);
    expect(ev.filter((e) => e.type === 'knockdown').length).toBe(1);
  });

  it('slide -> slash sweeps without standing up', () => {
    const w = strip();
    run(w, 30, frame({ moveX: 1 }));
    run(w, 1, frame({ moveX: 1, moveY: 1 }));
    expect(w.player.state).toBe('slide');
    run(w, 1, frame({ slash: true }));
    expect(w.player.slash.move).toBe('sweep');
    expect(w.player.state).toBe('slide');
  });
});

describe('Back-flip Slam: jump -> slash', () => {
  it('flips back (untouchable), dives and slams fruit around the landing', () => {
    const w = strip();
    const p = w.player;
    const x0 = p.x;
    const near = dummy(w, -30); // behind us: the flip carries us back over it
    const ev = run(w, 1, frame({ jump: true, jumpHeld: true }));
    ev.push(...run(w, 6, frame({ jumpHeld: true })));
    ev.push(...run(w, 1, frame({ slash: true })));
    expect(p.state).toBe('flip');
    expect(w.damagePlayer(20, { x: p.x })).toBe(false);
    ev.push(...run(w, FLIP_FRAMES + 40, frame()));
    expect(p.state).toBe('normal');
    expect(p.x).toBeLessThan(x0);
    const slam = ev.find((e) => e.type === 'groundSlam');
    expect(slam).toBeTruthy();
    const h = hitsOn(ev, near);
    expect(h.length).toBe(1);
    expect(h[0].dmg).toBe(Math.round(w.stats.damage * MOVES.slam.mult));
  });

  it('aiming upward after a jump is a normal air slash; so is a late slash', () => {
    const w = strip();
    run(w, 1, frame({ jump: true, jumpHeld: true }));
    run(w, 4, frame({ jumpHeld: true }));
    run(w, 1, frame({ slash: true, aimAngle: -Math.PI / 2 }));
    expect(w.player.state).toBe('normal');
    expect(w.player.slash).toBeTruthy();

    const w2 = strip();
    run(w2, 1, frame({ jump: true, jumpHeld: true }));
    run(w2, 24, frame({ jumpHeld: true }));
    run(w2, 1, frame({ slash: true }));
    expect(w2.player.state).toBe('normal');
  });
});

describe('Back-flip Slam: safety', () => {
  it('over a pit, jump -> slash stays a normal air slash', () => {
    // ground only under the start; a pit behind where the flip would land
    const b = new LevelBuilder(60, 22);
    b.ground(4, 2, 15); // tiles 4-5 only
    b.spawn('player', 4, 14);
    b.meta.arena = null;
    const w = new World({ levelData: b.build(), stats: computeStats(equipped), seed: 7 });
    run(w, 20, frame());
    run(w, 1, frame({ jump: true, jumpHeld: true }));
    run(w, 5, frame({ jumpHeld: true }));
    run(w, 1, frame({ slash: true }));
    expect(w.player.state).toBe('normal');
    expect(w.player.slash).toBeTruthy();
  });
});

describe('events', () => {
  it('a kill event keeps its own type (the fruit type is `fruit`)', () => {
    const w = strip();
    const f = dummy(w, 22);
    f.hp = 1;
    const ev = run(w, 1, frame({ slash: true }));
    ev.push(...run(w, 10, frame()));
    const k = ev.find((e) => e.type === 'kill');
    expect(k).toBeTruthy();
    expect(k.fruit).toBe('apple');
    expect(k.byPlayer).toBe(true);
    expect(k.slashKills).toBe(1);
  });
});

describe('finisher close-up trigger', () => {
  const w = { state: 'play', frame: 1000, player: { state: 'normal' } };
  const kill = (o) => ({ type: 'kill', byPlayer: true, fruit: 'apple', x: 0, y: 0, r: 7, cutAngle: 0.5, ...o });
  it('fires on a Perfect Cut kill, a triple cut, or a boss final blow', () => {
    expect(finisherTrigger([kill({ perfect: true })], w, -9999).reason).toBe('perfect');
    expect(finisherTrigger([kill({ slashKills: 1 }), kill({ slashKills: 2 }), kill({ slashKills: 3 })], w, -9999).reason).toBe('triple');
    expect(finisherTrigger([kill({ boss: true, actBoss: true })], w, 990).reason).toBe('boss');
    expect(finisherTrigger([kill({})], w, -9999)).toBe(null);
  });
  it('has a cooldown (bosses ignore it), and skips summons and stray kills', () => {
    expect(finisherTrigger([kill({ perfect: true })], w, w.frame - FIN_COOLDOWN + 10)).toBe(null);
    expect(finisherTrigger([kill({ perfect: true, summoned: true })], w, -9999)).toBe(null);
    expect(finisherTrigger([kill({ perfect: true, byPlayer: false })], w, -9999)).toBe(null);
  });
  it('the slash mark is always a clear diagonal', () => {
    for (const a of [0, 0.1, Math.PI / 2, 1.5, 2.9, -0.4, 4]) {
      const d = diagonal(a, 1);
      const off = Math.min(d, Math.PI - d); // angle off level
      expect(off).toBeGreaterThan(0.4);
      expect(off).toBeLessThan(0.9);
    }
  });
});

describe('sheathing and the quick draw', () => {
  it('standing still sheathes the sword; a slash from the saya is a quick draw', () => {
    const w = strip();
    const f = dummy(w, 24);
    run(w, SHEATH_AFTER + SHEATH_FRAMES + 4, frame());
    expect(w.player.sheath).toBe('in');
    const ev = run(w, 1, frame({ slash: true }));
    expect(w.player.slash.quick).toBe(true);
    expect(w.player.sheath).toBe('out');
    ev.push(...run(w, 18, frame()));
    expect(hitsOn(ev, f)[0].dmg).toBe(Math.round(w.stats.damage * QUICK_DRAW_MULT));
  });

  it('moving draws the sword again, and a running slash is not a quick draw', () => {
    const w = strip();
    run(w, SHEATH_AFTER + SHEATH_FRAMES + 4, frame());
    expect(w.player.sheath).toBe('in');
    const ev = run(w, 3, frame({ moveX: 1 }));
    expect(w.player.sheath).toBe('out');
    expect(ev.some((e) => e.type === 'unsheath')).toBe(true);
    run(w, 1, frame({ moveX: 1, slash: true }));
    expect(w.player.slash.quick).toBe(false);
  });
});

describe('enemy health', () => {
  it('regular fruit have 25% more HP, captains and bosses 15% more', () => {
    expect(ENEMY_HP_BONUS.fruit).toBe(1.25);
    expect(ENEMY_HP_BONUS.boss).toBe(1.15);
    expect(FRUITS.apple.hp).toBe(25); // was 20
  });
});
