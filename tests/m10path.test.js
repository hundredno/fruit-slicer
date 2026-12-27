// Milestone 10, the Path of the Edge: twenty scrolling levels, the edge that
// pushes you on, two bosses, two sets, and the choice that leads there.
import { describe, it, expect, beforeAll } from 'vitest';
import { loadPath, getLevel, levelDef, allLevelIds } from '../src/data/levels.js';
import { pathIds, PATHS } from '../src/data/paths.js';
import { FRUITS } from '../src/data/fruits.js';
import { ITEM_LIST } from '../src/data/items.js';
import { SETS, setFull } from '../src/data/sets.js';
import { BLOCKS } from '../src/data/acts/blocks.js';
import { levelTuning } from '../src/data/campaign.js';
import { SHAPES } from '../src/data/levelCards.js';
import { STRUCTURE } from '../src/game/sim/levelgen.js';
import { BOSS_AI, PATTERNS } from '../src/game/sim/boss.js';
import { MARKS } from '../src/game/render/landmarks.js';
import { DECOR, RIDES, WEATHER } from '../src/game/render/levelArt.js';
import { World } from '../src/game/sim/world.js';
import { computeStats } from '../src/game/sim/equipment.js';
import { safeSpot, stands, EDGE_DMG, viewSlow } from '../src/game/sim/autoscroll.js';
import { TS, isSolidTile, T } from '../src/game/sim/level.js';
import { newSave, exportCode, importCode, migrate } from '../src/core/save.js';
import { healthBars, levelState, chooseWeapon, canChoose, canRechoose, startNewGamePlus, nextLevel, roadIds } from '../src/game/progress.js';

const IDS = pathIds('katana');
const GEAR = { blade: 'rotbane', tsuba: 'tsuba_bronze', tsuka: 'tsuka_silk', saya: 'saya_red', kashira: 'kashira_iron', charm: 'charm_bell', head: 'kasa', body: 'haori', legs: 'hakama', feet: 'tabi' };
const SECOND = { blade: 'glacier_edge', tsuba: 'tsuba_iron', tsuka: 'tsuka_cotton', saya: 'saya_wood', kashira: 'kashira_horn', charm: 'charm_cord' };
const still = { moveX: 0, moveY: 0, jump: false, jumpHeld: false, slash: false, aim: null, aimAngle: 0, parry: false, parryHeld: false, special: false, specialCycle: 0, item: 0, interact: false };
const world = (id, o = {}) => new World({ levelData: getLevel(id), stats: computeStats(GEAR, { second: SECOND }), name: 'T', seed: 3, viewW: 427, viewH: 240, bars: 5, ...o });
let act;
beforeAll(async () => { act = await loadPath('katana'); });

describe('twenty levels, each its own place', () => {
  it('are all there, named and numbered like the map says', () => {
    expect(act.levels.map((l) => l.id)).toEqual(IDS);
    expect(act.levels.map((l) => l.name)).toEqual(PATHS.katana.levels);
  });
  it('have a signature, captain, landmark and shape of their own', () => {
    for (const k of ['sig', 'captain']) expect(new Set(act.levels.map((l) => l[k])).size, k).toBe(20);
    expect(new Set(act.levels.map((l) => l.look.mark)).size).toBe(20);
    const story = new Set(allLevelIds().map((id) => levelDef(id).look.mark));
    act.levels.forEach((l, i) => {
      expect(SHAPES).toContain(l.shape);
      if (i) expect(l.shape, l.id).not.toBe(act.levels[i - 1].shape);
      expect(story.has(l.look.mark), l.id).toBe(false);
      expect(MARKS[l.look.mark], l.id).toBeTruthy();
      expect(l.look.weather in WEATHER, l.id).toBe(true);
      expect(l.kit).toHaveLength(9);
      for (const b of l.kit) expect(act.chunks[b] || BLOCKS[b], l.id + ' ' + b).toBeTruthy();
      expect(FRUITS[l.captain], l.id).toBeTruthy();
      for (const f in l.pool) expect(FRUITS[f], l.id + ' ' + f).toBeTruthy();
      expect(getLevel(l.id).meta.seq).toContain(l.sig);
    });
  });
  it('share at most half of their blocks with any other', () => {
    const built = act.levels.map((l) => [l.id, new Set(getLevel(l.id).meta.seq.filter((b) => !STRUCTURE.has(b)))]);
    built.forEach(([a, A], i) => built.slice(0, i).forEach(([b, B]) => {
      expect([...A].filter((x) => B.has(x)).length / Math.min(A.size, B.size), a + ' and ' + b).toBeLessThanOrEqual(0.5);
    }));
  });
  it('only use props and rides that are drawn', () => {
    for (const id of IDS) for (const s of getLevel(id).spawns) {
      if (s.type === 'decor') expect(DECOR[s.kind], id + ' ' + s.kind).toBeTruthy();
      if (['mover', 'ride', 'sinker'].includes(s.type) && s.skin) expect(RIDES[s.skin], id + ' ' + s.skin).toBeTruthy();
    }
  });
  it('go on from where 6-10 stopped, always up', () => {
    let last = levelTuning(6, 10);
    for (let n = 1; n <= 20; n++) {
      const t = levelTuning(7, n);
      expect(t.dmg).toBeGreaterThan(last.dmg);
      for (let k = 0; k < 6; k++) expect(t.hp[k]).toBeGreaterThanOrEqual(last.hp[k] - 1e-9);
      expect(t.bossHp).toBeGreaterThanOrEqual(last.bossHp - 1e-9);
      if (n > 1) expect(t.length).toBeGreaterThanOrEqual(last.length);
      last = t;
    }
    expect(act.levels[0].scroll).toBeCloseTo(0.4);
    expect(act.levels[18].scroll).toBeGreaterThan(0.58);
    expect(act.levels[19].scroll).toBeCloseTo(0.6);
  });
  it('captains know only moves that exist', () => {
    for (const l of act.levels) {
      const d = FRUITS[l.captain];
      expect(BOSS_AI[d.ai], l.id).toBeTruthy();
      for (const k of [...(d.patterns || []), ...(d.phase2 || [])]) expect(PATTERNS[k], l.id + ' ' + k).toBeTruthy();
      if (d.minion) expect(FRUITS[d.minion], l.id).toBeTruthy();
    }
  });
});

describe('the moving edge', () => {
  const start = (w) => { w.scroll.on = true; w.player.x = w.scroll.x0 + 40; };
  it('waits for the first step, then moves on by itself', () => {
    const w = world('K-1');
    for (let i = 0; i < 60; i++) w.step(still);
    expect(w.scroll.on).toBe(false);
    for (let i = 0; i < 40; i++) w.step({ ...still, moveX: 1 });
    expect(w.scroll.on).toBe(true);
    for (let i = 0; i < 30; i++) w.step(still); // come to a halt
    const e = w.scroll.edge;
    for (let i = 0; i < 60; i++) w.step(still);
    expect(w.scroll.edge - e).toBeCloseTo(60 * 1.9 * 0.4, 0);
  });
  it('is slower on easy, on narrow screens and with the accessibility setting', () => {
    const n = world('K-10').scroll.speed;
    expect(world('K-10', { difficulty: 'easy' }).scroll.speed).toBeCloseTo(n * 0.75);
    expect(world('K-10', { scrollSlow: 0.5 }).scroll.speed).toBeCloseTo(n * 0.5);
    expect(viewSlow(300)).toBeLessThan(viewSlow(427));
    expect(viewSlow(100)).toBe(0.7);
  });
  it('costs 12% health, protects you and puts you ahead of it', () => {
    const w = world('K-1');
    w.fruits = [];
    start(w);
    w.scroll.edge = w.player.x + 4;
    const hp = w.player.hp;
    w.step(still);
    expect(hp - w.player.hp).toBe(Math.round(w.player.maxHp * EDGE_DMG));
    expect(w.player.inv).toBeGreaterThan(60);
    expect(w.player.x - w.scroll.edge).toBeGreaterThan(427 * 0.2);
    expect(w.drainEvents().some((e) => e.type === 'edgeCatch')).toBe(true);
  });
  it('stops for the boss, for shut doors and after a lantern', () => {
    const w = world('K-10');
    w.fruits = [];
    start(w);
    const room = w.pieces.find((q) => q.kind === 'room');
    room.state = 'shut';
    room.left = [[]];
    const e = w.scroll.edge = w.player.x - 200;
    room.t = 1; // (not a sixth frame: the empty room stays shut for this step)
    w.step(still);
    expect(w.scroll.edge).toBe(e);
    w.killPlayer();
    for (let i = 0; i < 400 && w.state !== 'dead'; i++) w.step(still);
    w.respawn();
    expect(w.scroll.on).toBe(false);
    w.player.x = (w.arena.triggerX + 1) * TS;
    w.player.y = (w.arena.gateBottom + 1) * TS;
    w.step(still);
    expect(w.scroll.over).toBe(true);
  });
  it('never puts you in a pit or a wall, anywhere on any level', () => {
    for (const id of IDS) {
      const w = world(id), L = w.level, end = w.arena.gateX * TS;
      for (const [x, y] of L.meta.safe) expect(stands(L, x, y), `${id} ${x},${y}`).toBe(true);
      for (let edge = 0; edge < end - 427 * 0.3; edge += 24) {
        const s = safeSpot(w, edge);
        expect(s, id + ' edge ' + edge).toBeTruthy();
        const tx = Math.floor(s.x / TS), ty = s.y / TS;
        expect(s.x).toBeGreaterThan(edge + 60);
        expect(isSolidTile(L.tile(tx, ty)) || L.tile(tx, ty) === T.ONEWAY).toBe(true);
        for (const k of [1, 2]) for (const dx of [-5, 5]) expect(L.solidAt(s.x + dx, s.y - k * TS + 6), `${id} wall at ${tx},${ty}`).toBe(false);
        // and it stays there: a second later you are still standing on it
        if (edge % 192) continue;
        const p = w.player;
        w.fruits = []; w.projectiles = []; w.scroll.over = true;
        Object.assign(p, { x: s.x, y: s.y, vx: 0, vy: 0, hp: p.maxHp, state: 'normal', grounded: true, inv: 200, lastSafe: { x: s.x, y: s.y } });
        const pits = w.run.pitFalls;
        for (let i = 0; i < 30; i++) w.step(still);
        expect(w.run.pitFalls, id + ' fell at ' + tx).toBe(pits);
        expect(p.y, id + ' sank at ' + tx).toBeLessThanOrEqual(s.y + 20);
      }
    }
  });
  it('has somewhere to go on from every safe spot: it is never behind the edge', () => {
    for (const id of IDS) {
      const safe = getLevel(id).meta.safe;
      expect(safe[0][0], id).toBeLessThan(20);
      let gap = 0;
      for (let i = 1; i < safe.length; i++) gap = Math.max(gap, safe[i][0] - safe[i - 1][0]);
      expect(gap, id).toBeLessThanOrEqual(50); // the longest is the barge ride
    }
  });
});

describe('the bosses', () => {
  const boss = (id) => {
    const w = world(id);
    w.fruits = [];
    w.cheat = { god: true };
    w.player.x = (w.arena.triggerX + 3) * TS;
    w.player.y = (w.arena.gateBottom + 1) * TS;
    for (let i = 0; i < 170; i++) w.step(still);
    return w;
  };
  it('the Twin Shoguns share one life and fall together', () => {
    const w = boss('K-10');
    const a = w.boss, b = a.twin;
    expect(b.linkTo).toBe(a);
    expect(w.bossActive).toBe(true);
    const hp = a.hp;
    w.damageFruit(b, 100, {});
    expect(a.hp).toBeLessThan(hp);
    expect(b.hp).toBe(a.hp);
    for (let i = 0; i < 900; i++) w.step(still);
    w.damageFruit(b, 1e6, {});
    expect(a.dead && b.dead).toBe(true);
    expect(w.state).toBe('clearing');
    expect(w.drainEvents().filter((e) => e.type === 'bossDead')).toHaveLength(1);
  });
  it('they come one at a time until half health', () => {
    const w = boss('K-10');
    let both = 0;
    const busy = (f) => !['idle', 'recover', 'dizzy', 'stagger'].includes(f.state);
    for (let i = 0; i < 1200; i++) { w.step(still); if (busy(w.boss) && busy(w.boss.twin)) both++; }
    expect(both).toBeLessThan(60);
  });
  it('the Mirror Ronin uses every move and strikes with your element', () => {
    const w = boss('K-20');
    const seen = new Set();
    let el = false;
    for (let i = 0; i < 6000; i++) {
      if (i === 1500) w.boss.hp = w.boss.maxHp * 0.6;
      if (i === 3500) w.boss.hp = w.boss.maxHp * 0.25;
      w.step(still);
      seen.add(w.boss.pattern);
      if (w.projectiles.some((p) => p.owner === 'fruit' && p.el === 'fire')) el = true;
    }
    for (const k of ['mirrorX', 'mirrorStep', 'mirrorMeteor', 'counter', 'blink']) expect(seen.has(k), k).toBe(true);
    expect(w.boss.phase).toBe(3);
    expect(el).toBe(true);
  });
});

describe('gear of the road', () => {
  it('fourteen new parts, two full sets, only found here', () => {
    const parts = ITEM_LIST.filter((d) => d.road === 'katana');
    expect(parts).toHaveLength(14);
    for (const s of ['zanshin', 'twinmoon']) {
      expect(new Set(parts.filter((d) => d.set === s).map((d) => d.slot)).size).toBeGreaterThanOrEqual(setFull(s));
      expect(SETS[s].act).toBe(7);
    }
  });
  it('Afterimage repeats the last five cuts you made', () => {
    const w = world('K-1');
    w.fruits = [];
    for (let i = 0; i < 400; i++) w.step({ ...still, slash: i % 24 === 0, aim: { x: w.player.x + 40, y: w.player.y - 12 } });
    expect(w.player.cuts).toHaveLength(5);
  });
});

describe('choosing a weapon', () => {
  const done = () => {
    const s = newSave({ seed: 4 });
    for (const id of allLevelIds()) s.best[id] = { time: 9, starsMask: 1, stars: 1 };
    s.flags.ended = true;
    return s;
  };
  it('opens its own road only, and is locked for the playthrough', () => {
    const s = done();
    expect(canChoose(s)).toBe(true);
    expect(chooseWeapon(s, 'spear')).toBeFalsy(); // still in the forge
    expect(chooseWeapon(s, 'katana')).toBeTruthy();
    expect(canChoose(s)).toBe(false);
    expect(chooseWeapon(s, 'mace')).toBeFalsy();
    expect(s.path.id).toBe('katana');
    expect(nextLevel(s)).toBe('K-1');
    expect(levelState(s, 'K-1')).toBe('next');
    expect(levelState(s, 'K-2')).toBe('locked');
    expect(roadIds(s)).toContain('K-20');
  });
  it('gives an early chooser one free change as each new weapon arrives', () => {
    const s = done();
    PATHS.mace.ready = false; // someone who chose in M10
    chooseWeapon(s, 'katana');
    expect(canRechoose(s)).toBe(false);
    try {
      PATHS.mace.ready = true;
      expect(canRechoose(s)).toBe(true);
      expect(chooseWeapon(s, 'mace')).toBe(true);
      expect(s.path.id).toBe('mace');
      expect(chooseWeapon(s, 'katana')).toBe(false); // used up
      PATHS.spear.ready = true;
      expect(chooseWeapon(s, 'spear')).toBe(true);
      expect(chooseWeapon(s, 'katana')).toBe(false);
    } finally { PATHS.mace.ready = true; PATHS.spear.ready = false; }
  });
  it('survives saving and export, and opens again in New Game+', () => {
    const s = done();
    chooseWeapon(s, 'katana');
    s.best['K-1'] = { time: 9, starsMask: 1, stars: 1 };
    const m = migrate(JSON.parse(JSON.stringify(s)));
    expect(m.path.id).toBe('katana');
    const back = importCode(exportCode(s));
    const b = back.save || back;
    expect(b.path.id).toBe('katana');
    expect(b.best['K-1']).toBeTruthy();
    startNewGamePlus(s);
    expect(s.path).toBe(null);
  });
  it('finishing the road gives a health bar', () => {
    const s = done();
    chooseWeapon(s, 'katana');
    const n = healthBars(s);
    for (const id of IDS) s.best[id] = { time: 9, starsMask: 1, stars: 1 };
    expect(healthBars(s)).toBe(n + 1);
  });
});
