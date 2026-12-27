// prompt_4 / M8: every part in a set, set powers, eight more one-sword combos,
// the slash buffer.
import { describe, it, expect } from 'vitest';
import { STARTER_KATANA, STARTER_OUTFITS, ITEM_LIST, ITEMS } from '../src/data/items.js';
import { SETS, setFull } from '../src/data/sets.js';
import { ABILITIES } from '../src/data/abilities.js';
import { COMBOS } from '../src/data/combos.js';
import { World } from '../src/game/sim/world.js';
import { computeStats } from '../src/game/sim/equipment.js';
import { LevelBuilder, T } from '../src/game/sim/level.js';
import { MOVES, CHARGE_FRAMES } from '../src/game/sim/combat.js';
import { SET_POWER_IDS } from '../src/game/sim/setPowers.js';

const base = { ...Object.fromEntries(Object.entries(STARTER_KATANA).map(([s, ids]) => [s, ids[0]])), ...STARTER_OUTFITS[0].items };
const frame = (o = {}) => ({ moveX: 0, moveY: 0, jump: false, jumpHeld: false, slash: false, aim: null, aimAngle: null, parry: false, parryHeld: false, special: false, specialCycle: 0, item: 0, interact: false, ...o });
function strip({ equipped = base, build = () => {}, floor = [0, 80], at = 12 } = {}) {
  const b = new LevelBuilder(80, 22);
  b.ground(floor[0], floor[1], 15);
  b.spawn('player', at, 14);
  build(b);
  b.meta.arena = null;
  const w = new World({ levelData: b.build(), stats: computeStats(equipped), seed: 7 });
  w.stats.critChance = 0;
  w.stats.draw = 0;
  run(w, 20, frame());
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
function dummy(w, dx, dy = 0, type = 'apple') {
  const p = w.player;
  const f = w.addFruit(type, p.x + dx, p.y + dy);
  f.hp = f.maxHp = 100000;
  f.stun = 100000;
  f.grounded = true;
  return f;
}
const hitsOn = (ev, f) => ev.filter((e) => e.type === 'hit' && e.id === f.id);
const slashes = (ev) => ev.filter((e) => e.type === 'slash').map((e) => e.move);
const expectHit = (w, ev, f, id) => {
  const h = hitsOn(ev, f);
  expect(h.length, id + ' hits').toBeGreaterThan(0);
  expect(h[h.length - 1].dmg, id).toBe(Math.round(w.stats.damage * MOVES[id].mult));
};
const SETIDS = Object.keys(SETS);
const wear = (set, n = 99) => {
  const eq = {};
  for (const d of ITEM_LIST) if (d.set === set && !eq[d.slot] && Object.keys(eq).length < n) eq[d.slot] = d.id;
  return eq;
};

describe('every part belongs to a set', () => {
  it('no loose parts; every set can be completed and has its own power', () => {
    expect(ITEM_LIST.filter((d) => !d.set || !SETS[d.set]).map((d) => d.id)).toEqual([]);
    const powers = SETIDS.map((s) => SETS[s].power);
    expect(new Set(powers).size).toBe(SETIDS.length);
    for (const s of SETIDS) {
      expect(Object.keys(wear(s)).length, s).toBeGreaterThanOrEqual(setFull(s));
      const a = ABILITIES[SETS[s].power];
      expect(a && a.type, s).toBe('active');
      expect(a.set).toBe(s);
      expect(a.cd).toBeGreaterThanOrEqual(18);
      expect(a.cd).toBeLessThanOrEqual(30);
    }
    expect(SET_POWER_IDS.length).toBe(32);
  });
  it('the power is there with the full set on, and gone one part short', () => {
    for (const s of SETIDS) {
      expect(computeStats(wear(s)).actives, s).toContain(SETS[s].power);
      expect(computeStats(wear(s, setFull(s) - 1)).actives, s).not.toContain(SETS[s].power);
    }
  });
  it('two finished sets give both powers', () => {
    const s = computeStats({ ...wear('jadetiger'), ...wear('celestial') });
    expect(s.actives).toEqual(expect.arrayContaining(['tigerPounce', 'heavensGate']));
  });
  it('set parts can all be found: dropped, bought or earned', () => {
    for (const d of ITEM_LIST) if (d.drop === false) expect(d.key || d.mythical, d.id).toBeTruthy();
    expect(ITEM_LIST.length).toBe(235);
    expect(new Set(ITEM_LIST.map((d) => d.id)).size).toBe(ITEM_LIST.length);
  });
});

describe('set powers', () => {
  const noDamage = new Set(['secondBreath']);
  for (const s of SETIDS) {
    const id = SETS[s].power;
    it(`${SETS[s].name}: ${ABILITIES[id].name} works, costs its cooldown and ends cleanly`, () => {
      const w = strip({ equipped: { ...base, ...wear(s) } });
      const near = dummy(w, 30), far = dummy(w, 62);
      w.selected = w.actives.indexOf(id);
      w.player.hp = 50;
      const ev = run(w, 1, frame({ special: true }));
      expect(ev.some((e) => e.type === 'ability' && e.id === id)).toBe(true);
      expect(w.ab[id].cd).toBeGreaterThan(0);
      ev.push(...run(w, 420, frame()));
      if (noDamage.has(id)) expect(w.player.hp).toBeGreaterThan(50);
      else {
        expect(hitsOn(ev, near).filter((e) => e.power === id).length + hitsOn(ev, far).filter((e) => e.power === id).length).toBeGreaterThan(0);
      }
      expect(w.fx.powers.length).toBe(0);
      expect(w.player.state).toBe('normal');
      expect(Number.isFinite(w.player.x + near.x + far.x + near.hp)).toBe(true);
    });
  }
  it('are not usable once a part comes off', () => {
    const w = strip({ equipped: { ...base, ...wear('oni') } });
    expect(w.actives).toContain('oniRampage');
    const { tsuba, ...rest } = wear('oni');
    w.applyStats(computeStats({ ...base, ...rest, tsuba: 'tsuba_iron', kashira: 'kashira_iron' }));
    expect(tsuba).toBeTruthy();
    expect(w.actives).not.toContain('oniRampage');
  });
  it('Lone Cut stops at a ledge instead of flying into the pit', () => {
    const w = strip({ equipped: { ...base, ...wear('ronin') }, floor: [0, 17] });
    w.selected = w.actives.indexOf('loneCut');
    run(w, 1, frame({ special: true, moveX: 1 }));
    run(w, 90, frame());
    expect(w.player.grounded).toBe(true);
    expect(w.run.pitFalls).toBe(0);
    expect(w.player.x).toBeGreaterThan(12 * 16 + 30);
  });
  it('Shell Fortress bounces shots back', () => {
    const w = strip({ equipped: { ...base, ...wear('tortoise') } });
    w.selected = w.actives.indexOf('shellFortress');
    run(w, 1, frame({ special: true }));
    run(w, 20, frame());
    const pr = w.spawnProjectile({ type: 'spike', x: w.player.x + 60, y: w.player.y - 12, vx: -3, vy: 0, r: 3, dmg: 20, owner: 'fruit', life: 90 });
    const hp = w.player.hp;
    run(w, 30, frame());
    expect(pr.owner).toBe('player');
    expect(w.player.hp).toBe(hp);
  });
});

describe('the eight new combos', () => {
  it('Swallow Turn: turn round and slash hits in front and behind', () => {
    const w = strip({ at: 30 });
    run(w, 20, frame({ moveX: 1 }));
    const a = dummy(w, 26), b = dummy(w, -26);
    const ev = run(w, 3, frame({ moveX: -1 }));
    ev.push(...run(w, 1, frame({ moveX: -1, slash: true })), ...run(w, 16, frame()));
    expect(slashes(ev)).toEqual(['swallow']);
    expectHit(w, ev, a, 'swallow');
    expectHit(w, ev, b, 'swallow');
  });
  it('Step Cut: forward, forward, slash lunges', () => {
    const w = strip();
    const f = dummy(w, 74);
    const x0 = w.player.x;
    const ev = [];
    for (const [n, x] of [[4, 1], [4, 0], [3, 1]]) ev.push(...run(w, n, frame({ moveX: x })));
    ev.push(...run(w, 1, frame({ moveX: 1, slash: true })), ...run(w, 16, frame()));
    expect(slashes(ev)).toEqual(['step']);
    expect(w.player.x - x0).toBeGreaterThan(30);
    expectHit(w, ev, f, 'step');
  });
  it('Step Cut never lunges off a ledge', () => {
    const w = strip({ floor: [0, 15] });
    run(w, 200, (i) => frame({ moveX: w.player.x < 15 * 16 - 24 ? 0.5 : 0 }));
    for (const [n, x] of [[2, 1], [2, 0], [1, 1]]) run(w, n, frame({ moveX: x }));
    run(w, 1, frame({ moveX: 1, slash: true }));
    run(w, 90, frame());
    expect(w.run.pitFalls).toBe(0);
  });
  it('Wall Cut: slash after a wall jump', () => {
    const w = strip({ build: (b) => b.fill(16, 4, 1, 11, T.BARK) });
    run(w, 60, (i) => frame({ moveX: 1, jump: i === 20, jumpHeld: true }));
    const ev = [];
    let done = false;
    for (let i = 0; i < 80 && !done; i++) {
      ev.push(...run(w, 1, frame({ moveX: 1, jump: w.player.wallDir === 1 || w.player.grounded, jumpHeld: true })));
      done = ev.some((e) => e.type === 'walljump');
    }
    expect(done).toBe(true);
    ev.push(...run(w, 5, frame({ jumpHeld: true })), ...run(w, 1, frame({ slash: true, jumpHeld: true })));
    expect(slashes(ev)).toEqual(['wall']);
    expect(w.player.facing).toBe(-1);
  });
  it('Helm Splitter: S + slash in the air drops down and breaks a shield', () => {
    const w = strip();
    run(w, 1, frame({ jump: true, jumpHeld: true }));
    run(w, 18, frame({ jumpHeld: true }));
    const f = dummy(w, 6, w.level.pxH ? 15 * 16 - w.player.y : 0, 'coconut');
    f.shield = true;
    const ev = run(w, 1, frame({ moveY: 1, slash: true }));
    ev.push(...run(w, 40, frame()));
    expect(ev.some((e) => e.type === 'helm')).toBe(true);
    expect(ev.some((e) => e.type === 'shieldBreak')).toBe(true);
    expect(f.shield).toBe(false);
    expect(hitsOn(ev, f).length).toBe(1);
  });
  it('Helm Splitter does not dive into a pit', () => {
    const w = strip({ floor: [0, 14] });
    w.player.x = 15 * 16 + 4;
    w.player.y -= 40;
    w.player.grounded = false;
    const ev = run(w, 1, frame({ moveY: 1, slash: true }));
    expect(ev.some((e) => e.type === 'helm')).toBe(false);
  });
  it('Rising Dragon: S, jump, slash throws fruit up', () => {
    const w = strip();
    const f = dummy(w, 20);
    const ev = run(w, 2, frame({ moveY: 1 }));
    ev.push(...run(w, 1, frame({ jump: true, jumpHeld: true })), ...run(w, 3, frame({ jumpHeld: true })), ...run(w, 1, frame({ slash: true, jumpHeld: true })), ...run(w, 8, frame({ jumpHeld: true })));
    expect(slashes(ev)).toEqual(['rising']);
    expectHit(w, ev, f, 'rising');
    expect(f.y).toBeLessThan(15 * 16 - 10);
  });
  it('Riposte: parry a hit, then slash', () => {
    const w = strip();
    const f = dummy(w, 30);
    run(w, 1, frame({ parry: true }));
    w.spawnProjectile({ type: 'spike', x: w.player.x + 14, y: w.player.y - 12, vx: -3, vy: 0, r: 3, dmg: 9, owner: 'fruit', life: 60 });
    const pv = run(w, 14, frame());
    expect(pv.some((e) => /arry$/.test(e.type) && e.type !== 'parryStart')).toBe(true);
    f.stun = 0;
    const ev = run(w, 1, frame({ slash: true }));
    ev.push(...run(w, 14, frame()));
    expect(slashes(ev)).toEqual(['riposte']);
    expectHit(w, ev, f, 'riposte');
    expect(f.stun).toBeGreaterThan(40);
  });
  it('Moon Cut: hold slash, let go; a short hold does nothing', () => {
    const w = strip();
    const f = dummy(w, 50);
    let ev = run(w, 1, frame({ slash: true, slashHeld: true }));
    ev.push(...run(w, 20, frame({ slashHeld: true })), ...run(w, 25, frame()));
    expect(slashes(ev)).toEqual(['vertical']);
    ev = run(w, 1, frame({ slash: true, slashHeld: true }));
    ev.push(...run(w, CHARGE_FRAMES + 4, frame({ slashHeld: true })));
    expect(ev.filter((e) => e.type === 'charged').length).toBe(1);
    ev.push(...run(w, 24, frame()));
    expect(slashes(ev)).toEqual(['vertical', 'moon']);
    expectHit(w, ev, f, 'moon');
    // a mouse swipe breaks the hold
    ev = run(w, 1, frame({ slash: true, slashHeld: true }));
    ev.push(...run(w, CHARGE_FRAMES + 4, frame({ chargeBroken: true })), ...run(w, 24, frame({ chargeBroken: true })));
    expect(slashes(ev)).not.toContain('moon');
  });
  it('Blossom Ender: a clean Three-Cut, then S + slash hits all round', () => {
    const w = strip();
    const f = dummy(w, 24), back = dummy(w, -30);
    const ev = [];
    for (let k = 0; k < 3; k++) ev.push(...run(w, 1, frame({ slash: true })), ...run(w, 18, frame()));
    ev.push(...run(w, 1, frame({ moveY: 1, slash: true })), ...run(w, 28, frame()));
    expect(slashes(ev)).toEqual(['vertical', 'horizontal', 'stab', 'blossom']);
    expectHit(w, ev, f, 'blossom');
    expectHit(w, ev, back, 'blossom');
    // without the clean string it is just a Low Sweep
    const w2 = strip();
    const e2 = [];
    for (let k = 0; k < 3; k++) e2.push(...run(w2, 1, frame({ slash: true })), ...run(w2, 18, frame()));
    e2.push(...run(w2, 1, frame({ moveY: 1, slash: true })));
    expect(slashes(e2).pop()).toBe('sweep');
  });
  it('plain slashing, running and jumping never fire a combo by accident', () => {
    const w = strip();
    const ev = run(w, 40, (i) => frame({ moveX: 1, slash: i % 20 === 19 }));
    ev.push(...run(w, 1, frame({ jump: true, jumpHeld: true })), ...run(w, 22, frame({ jumpHeld: true })), ...run(w, 1, frame({ slash: true })), ...run(w, 60, frame()));
    // a turn long before the slash is just a turn
    ev.push(...run(w, 20, frame({ moveX: -1 })), ...run(w, 1, frame({ moveX: -1, slash: true })));
    for (const m of slashes(ev)) expect(['vertical', 'horizontal', 'stab']).toContain(m);
  });
  it('a slash pressed late in another is kept, an early one is not', () => {
    const w = strip();
    let ev = run(w, 1, frame({ slash: true }));
    const cd = w.player.slashCd;
    ev.push(...run(w, cd - 4, frame()), ...run(w, 1, frame({ slash: true })), ...run(w, 10, frame()));
    expect(slashes(ev)).toEqual(['vertical', 'horizontal']);
    run(w, 60, frame());
    ev = run(w, 1, frame({ slash: true }));
    ev.push(...run(w, 1, frame({ slash: true })), ...run(w, 30, frame()));
    expect(slashes(ev).length).toBe(1);
  });
  it('the Combos page lists 12, and five more with two swords', () => {
    expect(COMBOS.filter((c) => !c.two && !['mace', 'spear'].includes(c.only)).length).toBe(12);
    expect(COMBOS.filter((c) => c.two).length).toBe(5);
    for (const c of COMBOS) expect(c.keys.length && c.touch && c.pad.length && c.does, c.id).toBeTruthy();
    expect(ITEMS.iron_blade.set).toBe('ronin');
  });
});

describe('Rising Dragon timing', () => {
  it('hits fruit in front of you however late in its window the slash comes', async () => {
    const { ScriptWorld, plainStats } = await import('../src/game/scenes/dojo/lessons.js');
    for (const dx of [18, 26, 34, 42]) for (const wait of [1, 3, 5, 7, 9]) {
      const s = new ScriptWorld({ stats: plainStats(), fruit: [dx], script: [[30, {}], [3, { moveY: 1 }], [1, { moveY: 1, jump: true, jumpHeld: true }], [wait, { jumpHeld: true }], [1, { slash: true, jumpHeld: true }], [40, {}]] });
      const seen = [];
      for (let ev; (ev = s.step());) seen.push(...ev);
      expect(seen.some((e) => e.type === 'slash' && e.move === 'rising')).toBe(true);
      expect(seen.some((e) => e.type === 'hit'), dx + '/' + wait).toBe(true);
    }
  });
});

describe('buttons pressed during a hit freeze', () => {
  it('are kept until it ends (parry, then slash at once = Riposte)', async () => {
    const { ScriptWorld, plainStats, trainingShot } = await import('../src/game/scenes/dojo/lessons.js');
    const s = new ScriptWorld({ stats: plainStats(), fruit: [40], script: [[999, {}]] });
    const w = s.world;
    const { emptyFrame } = await import('../src/core/input.js');
    trainingShot(w, 1, 40);
    let ev = [];
    for (let i = 0; i < 60 && !ev.some((e) => /arry$/.test(e.type)); i++) {
      const near = w.projectiles.some((o) => o.x - w.player.x < 18);
      w.step({ ...emptyFrame(), parry: near });
      ev = w.drainEvents();
    }
    expect(w.hitstopT).toBeGreaterThan(0);
    w.step({ ...emptyFrame(), slash: true });
    const seen = w.drainEvents();
    for (let i = 0; i < 12; i++) { w.step(emptyFrame()); seen.push(...w.drainEvents()); }
    expect(seen.find((e) => e.type === 'slash')?.move).toBe('riposte');
  });
});

describe('Wall Cut', () => {
  it('flies away from the wall even while you still hold toward it', async () => {
    const { ScriptWorld, plainStats } = await import('../src/game/scenes/dojo/lessons.js');
    const R = { moveX: 1 };
    const s = new ScriptWorld({ stats: plainStats(), wall: true, fruit: [], script: [[30, {}], [1, { ...R, jump: true, jumpHeld: true }], [26, { ...R, jumpHeld: true }], [1, R], [1, { ...R, jump: true, jumpHeld: true }], [8, R], [1, { ...R, slash: true }], [9, R], [1, {}]] });
    const seen = [];
    let x0 = 0;
    for (let ev; s.i < 8 && (ev = s.step());) { if (ev.some((e) => e.type === 'slash')) x0 = s.world.player.x; seen.push(...ev); }
    expect(seen.find((e) => e.type === 'slash').move).toBe('wall');
    expect(x0 - s.world.player.x).toBeGreaterThan(15);
  });
});
