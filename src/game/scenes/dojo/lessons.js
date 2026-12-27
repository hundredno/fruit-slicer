// The Combo School's lessons: one per cutting combo. Each has a script for the
// ghost samurai (also run by the tests, so a lesson can never show a move that
// does not work) and a tip. No DOM here.
import { LevelBuilder } from '../../sim/level.js';
import { World } from '../../sim/world.js';
import { swapFruitIds } from '../../sim/fruit.js';
import { computeStats } from '../../sim/equipment.js';
import { CHARGE_FRAMES } from '../../sim/combat.js';
import { emptyFrame } from '../../../core/input.js';
import { STARTER_KATANA } from '../../../data/items.js';
import { COMBOS } from '../../../data/combos.js';

// The games that are about skill, not gear, use the same plain sword for everyone.
const PLAIN = Object.fromEntries(Object.entries(STARTER_KATANA).map(([s, ids]) => [s, ids[0]]));
export const PLAIN_SECOND = { blade: 'wakizashi_steel', saya: 'saya_wood' };
export const plainStats = (two = false, weapon = 'katana') => computeStats(PLAIN, { second: two ? PLAIN_SECOND : null, weapon });

// A straw apple: endless health, never moves, never bites.
// hang: it dangles at this height instead of standing (Wall Cut).
export function addDummy(w, x, y, hang = false) {
  const f = w.addFruit('apple', x, y);
  f.hp = f.maxHp = 100000;
  f.def = { ...f.def, ai: 'dummy', contact: 0 };
  f.dummyX = x;
  f.grounded = !hang;
  if (hang) f.dummyY = y;
  return f;
}
export function holdDummies(w) {
  for (const f of w.fruits) {
    if (f.dummyX == null) continue;
    f.x = f.dummyX;
    f.vx = 0;
    if (f.dummyY != null) { f.y = f.dummyY; f.vy = 0; }
    f.hp = f.maxHp;
    f.contactCd = 30;
    f.burn = null;
  }
}
// A slow seed to parry (Riposte).
export function trainingShot(w, dir, dist = 96, sp = 3.2) {
  const p = w.player;
  w.spawnProjectile({ type: 'seed', x: p.x + dir * dist, y: p.y - 12, vx: -dir * sp, vy: 0, r: 3, dmg: 1, owner: 'fruit', life: 120, passWalls: true, color: '#ffd0d8' });
}

// Which combos landed (hit something), read from the sim's own events.
export class ComboTracker {
  constructor() { this.cur = null; }
  feed(events) {
    const out = [];
    for (const e of events) {
      if (e.type === 'slash') this.cur = { ids: [e.move, ...(e.quick ? ['quick'] : [])], done: false };
      else if (e.type === 'rush') this.cur = { ids: ['rush'], done: false };
      else if (e.type === 'groundSlam') {
        if (e.n) out.push(e.drop ? 'drop' : e.twin ? 'meteor' : e.helm ? 'helm' : 'slam');
        this.cur = null;
      } else if (e.type === 'hit' && this.cur && !this.cur.done && !e.power && !e.off) {
        this.cur.done = true;
        out.push(...this.cur.ids);
      }
    }
    return out;
  }
}

// Script steps: [frames, frame fields, what the ghost is doing]
const R = { moveX: 1 }, L = { moveX: -1 }, J = { jumpHeld: true };
export const LESSONS = [
  { id: 'stab', fruit: [28], tip: 'Keep the rhythm: each cut has to follow the last.', script: [[30, {}], [1, { slash: true }], [16, {}], [1, { slash: true }], [16, {}], [1, { slash: true }], [60, {}]] },
  { id: 'sweep', fruit: [28], tip: 'Hold down first, then slash.', script: [[30, {}], [8, { moveY: 1 }], [1, { moveY: 1, slash: true }], [60, {}]] },
  { id: 'slam', fruit: [26, -30], tip: 'Slash straight after the jump, as if it were one button.', script: [[30, {}], [1, { jump: true, jumpHeld: true }], [3, J], [1, { slash: true, jumpHeld: true }], [90, {}]] },
  { id: 'quick', fruit: [28], tip: 'Hands off everything until the sword is in its saya.', script: [[85, {}], [1, { slash: true }], [60, {}]] },
  { id: 'swallow', fruit: [30, -30], tip: 'Turn and slash together, in the middle of a crowd.', script: [[30, {}], [12, L], [2, R], [1, { moveX: 1, slash: true }], [60, {}]] },
  { id: 'step', fruit: [66], tip: 'Tap forward twice. Slash on the second tap.', script: [[30, {}], [3, R], [4, {}], [2, R], [1, { moveX: 1, slash: true }], [70, {}]] },
  { id: 'wall', fruit: [-10, -36], wall: true, tip: 'Jump at the wall, jump off it, slash on the way.', script: [[30, {}], [1, { moveX: 1, jump: true, jumpHeld: true }], [26, { moveX: 1, jumpHeld: true }], [1, { moveX: 1 }], [1, { jump: true, jumpHeld: true }], [14, {}], [1, { slash: true }], [70, {}]] },
  { id: 'helm', fruit: [22], tip: 'Go up first. At the top, hold down and slash.', script: [[30, {}], [1, { moveX: 0.4, jump: true, jumpHeld: true }], [18, { jumpHeld: true }], [1, { moveY: 1, slash: true }], [80, {}]] },
  { id: 'rising', fruit: [26], tip: 'Down, jump, slash: quick, one after the other.', script: [[30, {}], [3, { moveY: 1 }], [1, { moveY: 1, jump: true, jumpHeld: true }], [3, J], [1, { slash: true, jumpHeld: true }], [80, {}]] },
  { id: 'riposte', fruit: [40], shot: true, tip: 'Parry the seed, then slash while it still rings.', script: [[30, {}], [1, { act: (w) => trainingShot(w, 1) }], [22, {}], [1, { parry: true }], [16, {}], [1, { slash: true }], [60, {}]] },
  { id: 'moon', fruit: [30], tip: 'Hold slash until the blade shines. Being hit or letting go early spoils it.', script: [[30, {}], [1, { slash: true, slashHeld: true }], [CHARGE_FRAMES + 12, { slashHeld: true }], [70, {}]] },
  { id: 'blossom', fruit: [28, -30], tip: 'All three cuts must land. Then down and slash, before the petals fall.', script: [[30, {}], [1, { slash: true }], [16, {}], [1, { slash: true }], [16, {}], [1, { slash: true }], [16, {}], [6, { moveY: 1 }], [1, { moveY: 1, slash: true }], [80, {}]] },
  { id: 'xslash', two: true, fruit: [34, 78], tip: 'Twice, as fast as you can. Slower, and it is a Three-Cut.', script: [[30, {}], [1, { slash: true }], [6, {}], [1, { slash: true }], [80, {}]] },
  { id: 'scissor', two: true, fruit: [28], tip: 'Sweep first. Let go of down, then slash again.', script: [[30, {}], [8, { moveY: 1 }], [1, { moveY: 1, slash: true }], [18, {}], [1, { slash: true }], [70, {}]] },
  { id: 'meteor', two: true, fruit: [26, -30, 80], tip: 'The Back-flip Slam, with one more slash while you are in the air.', script: [[30, {}], [1, { jump: true, jumpHeld: true }], [3, J], [1, { slash: true, jumpHeld: true }], [10, {}], [1, { slash: true }], [90, {}]] },
  { id: 'crossing', two: true, fruit: [66, 96], tip: 'Step Cut, then slash again as it ends.', script: [[30, {}], [3, R], [4, {}], [2, R], [1, { moveX: 1, slash: true }], [22, {}], [1, { slash: true }], [80, {}]] },
  { id: 'twincounter', two: true, fruit: [40], shot: true, tip: 'Parry, Riposte, and straight on with the second sword.', script: [[30, {}], [1, { act: (w) => trainingShot(w, 1) }], [22, {}], [1, { parry: true }], [16, {}], [1, { slash: true }], [16, {}], [1, { slash: true }], [60, {}]] },
  { id: 'drop', only: 'mace', fruit: [22, 60], tip: 'The higher you fall from, the harder it hits. Watch the mark on the ground.', script: [[30, {}], [1, { moveX: 0.4, jump: true, jumpHeld: true }], [22, { jumpHeld: true }], [1, { moveY: 1, slash: true }], [80, {}]] },
  { id: 'ring', only: 'mace', fruit: [40, -44], tip: 'Jump as high as you can. Slash as your feet touch down.', script: [[30, {}], [1, { jump: true, jumpHeld: true }], [50, J], [1, { slash: true }], [80, {}]], land: true },
  { id: 'upswing', only: 'mace', fruit: [26], tip: 'Down, jump, slash. Then drop on it.', script: [[30, {}], [3, { moveY: 1 }], [1, { moveY: 1, jump: true, jumpHeld: true }], [3, J], [1, { slash: true, jumpHeld: true }], [100, {}]] },
  { id: 'lance', only: 'spear', fruit: [70, 92, 114], tip: 'Hold, wait for it to come up, then run right through them.', script: [[30, {}], [1, { slash: true, slashHeld: true }], [44, { slashHeld: true }], [46, { moveX: 1, slashHeld: true }], [70, {}]] },
  { id: 'whirl', only: 'spear', fruit: [34, -28], tip: 'Thrust, then slash again before it is back.', script: [[30, {}], [1, { slash: true }], [12, {}], [1, { slash: true }], [70, {}]] },
  { id: 'rush', only: 'spear', fruit: [80, 104], tip: 'Tap forward twice, and keep slash down on the second tap.', script: [[30, {}], [3, R], [4, {}], [2, R], [1, { moveX: 1, slash: true, slashHeld: true }], [44, { moveX: 1, slashHeld: true }], [80, {}]] },
  { id: 'vault', only: 'spear', fruit: [96], tip: 'Charge first, then jump. Let go when you are over them.', script: [[30, {}], [1, { slash: true, slashHeld: true }], [40, { slashHeld: true }], [8, { moveX: 1, slashHeld: true }], [1, { moveX: 1, slashHeld: true, jump: true, jumpHeld: true }], [27, { moveX: 1, slashHeld: true, jumpHeld: true }], [80, {}]] },
];
// (two swords and the blade's own combos need the katana)
export const lessonsFor = (two, weapon = 'katana') => LESSONS.filter((l) => {
  const { only, not } = COMBOS.find((c) => c.id === l.id);
  return (!only || only === weapon) && not !== weapon && (!l.two || (two && weapon === 'katana'));
});

function stageLevel(wall) {
  const b = new LevelBuilder(34, 14);
  b.ground(0, 34, 11);
  if (wall) b.bark(18, 0, 11);
  b.spawn('player', wall ? 15 : 13, 10);
  b.meta = { name: '', id: 'preview', biome: 'orchard', secrets: 0 };
  return b.build();
}

// A small world that plays a script over and over, with its own fruit ids.
export class ScriptWorld {
  constructor({ stats, script, fruit = [30], wall = false, power = null, bars = 1, w = 230, h = 128 }) {
    this.o = { stats, script, fruit, wall, power, bars, w, h };
    this.ids = 1;
    this.reset();
  }
  own(fn) {
    const was = swapFruitIds(this.ids);
    try { return fn(); } finally { this.ids = swapFruitIds(was); }
  }
  reset() {
    const o = this.o;
    this.own(() => {
      const w = (this.world = new World({ levelData: stageLevel(o.wall), stats: o.stats, name: '', seed: 11, viewW: o.w, viewH: o.h, bars: o.bars }));
      w.loot = 'none';
      w.camera.setView(o.w, o.h);
      const p = w.player;
      p.hp = Math.round(p.maxHp * 0.6);
      for (const dx of o.fruit) addDummy(w, p.x + dx, p.y);
      if (o.power) w.selected = Math.max(0, w.actives.indexOf(o.power));
      w.camera.follow(p, w.level, true);
    });
    this.i = 0;
    this.n = 0;
  }
  // One frame. Returns the sim's events, or null when the script starts again.
  step() {
    const S = this.o.script;
    if (this.i >= S.length) { this.reset(); return null; }
    const [frames, fields] = S[this.i];
    const w = this.world;
    return this.own(() => {
      const { act, ...f } = fields;
      if (act) act(w);
      w.player.inv = Math.max(w.player.inv, 2); // the show never hurts
      w.step({ ...emptyFrame(), ...f });
      holdDummies(w);
      if (++this.n >= frames) { this.n = 0; this.i++; }
      return w.drainEvents();
    });
  }
}
