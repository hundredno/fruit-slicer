// Bosses of the Path of the Edge (M10), registered when the road is loaded:
//   twins   the Twin Shoguns: two fighters, one health bar. They take turns
//           until half health, then they strike together.
//   mirror  the Mirror Ronin: your swords, your element, your combos.
// Same contract as boss.js: start(w, f) picks the first state, step advances it.
import { physics, setState, windup } from './fruitCore.js';
import { PATTERNS, BOSS_AI, runPatterns } from './boss.js';
import { TS } from './level.js';

const face = (w, f) => { f.facing = Math.sign(w.player.x - f.x) || f.facing; };
const tell = (w, f) => w.emit('windup', { x: f.x, y: f.y - f.r, id: f.id, big: true });
const shot = (w, f, o) => w.spawnProjectile({ owner: 'fruit', src: f.id, life: 90, r: 7, h: 16, dmg: f.def.wave || 18, el: w.stats.el || null, ...o });
const inside = (w, x) => { const a = w.arena; return a ? Math.max((a.x0 + 2) * TS, Math.min((a.x1 - 2) * TS, x)) : x; };

Object.assign(PATTERNS, {
  // X-Slash: a step back, then two waves crossing at your chest and your feet.
  mirrorX: {
    start(w, f) { setState(f, 'x-windup', windup(f, 30)); tell(w, f); },
    step(w, f) {
      if (f.state !== 'x-windup') return;
      face(w, f);
      f.vx = f.t > 18 ? -f.facing * 1.4 : f.vx * 0.7;
      if (f.t > 0) return;
      shot(w, f, { type: 'wave', x: f.x + f.facing * 10, y: f.y - 10, vx: f.facing * 4.4, vy: 0, angle: f.facing > 0 ? 0 : Math.PI });
      if (f.phase >= 2) shot(w, f, { type: 'wave', x: f.x + f.facing * 10, y: f.y - 34, vx: f.facing * 3.4, vy: 0, angle: f.facing > 0 ? 0 : Math.PI });
      w.emit('slash', { x: f.x, y: f.y - 10, rival: true });
      setState(f, 'recover', 34);
    },
  },
  // Crossing Step: straight through you, and the cut opens behind.
  mirrorStep: {
    start(w, f) { f.steps = f.phase >= 2 ? 3 : 2; setState(f, 'dash-windup', windup(f, 24)); tell(w, f); },
    step(w, f, c) {
      if (f.state === 'dash-windup') {
        f.vx *= 0.6;
        face(w, f);
        if (f.t <= 0) { setState(f, 'dash', 16); w.emit('charge', { x: f.x, y: f.y }); }
      } else if (f.state === 'dash') {
        f.vx = f.facing * 6 * c.speed;
        if (f.t > 0) return;
        f.vx = 0;
        if (--f.steps > 0) setState(f, 'dash-windup', windup(f, 18));
        else setState(f, 'recover', 44);
      }
    },
    wall(w, f) { if (f.state === 'dash') { f.vx = -f.facing * 1.5; f.steps = 0; setState(f, 'recover', 40); } },
  },
  // Twin Meteor: up over your head, a pause, then straight down.
  mirrorMeteor: {
    start(w, f) { setState(f, 'meteor-windup', windup(f, 18)); tell(w, f); },
    step(w, f) {
      if (f.state === 'meteor-windup') {
        f.vx = 0;
        if (f.t <= 0) { f.vy = -7.4; f.vx = Math.max(-3.4, Math.min(3.4, (inside(w, w.player.x) - f.x) / 34)); f.grounded = false; setState(f, 'meteor-air', 90); w.emit('leap', { x: f.x, y: f.y }); }
      } else if (f.state === 'meteor-air' && f.vy > -0.4) {
        f.vx = 0;
        if (!f.hung) { f.hung = 18; tell(w, f); }
        if (--f.hung > 0) f.vy = 0;
        else { f.vy = 8; setState(f, 'meteor-dive-air', 60); }
      } else if (f.state === 'meteor-dive-air') f.vy = 8;
    },
    land(w, f) {
      if (!f.state.startsWith('meteor')) return;
      f.hung = 0;
      f.vx = 0;
      for (const d of [-1, 1]) shot(w, f, { type: 'wave', x: f.x + d * 12, y: f.y - 8, vx: d * 4, vy: 0, dmg: f.def.slam || 20, angle: d > 0 ? 0 : Math.PI });
      w.emit('slam', { x: f.x, y: f.y });
      setState(f, 'recover', 50);
    },
  },
});

const FIGHT = {
  twin_shoguns: [['charge', 'slam', 'roll'], ['charge', 'slam', 'roll', 'wave']],
  twin_moon: [['dash', 'shuriken', 'wave'], ['dash', 'shuriken', 'wave', 'icicles']],
};
const busy = (f) => f && !f.dead && f.state !== 'idle' && f.state !== 'recover' && f.state !== 'dizzy' && f.state !== 'stagger';

BOSS_AI.twins = (w, f, c) => {
  // the first one brings the second
  if (f.def.twin && !f.twin) {
    const a = w.arena;
    const o = w.addFruit(f.def.twin, a ? inside(w, (a.x0 + 9) * TS) : f.x - 120, f.y);
    Object.assign(o, { linkTo: f, twin: f, summoned: true, aggro: true, maxHp: f.maxHp, hp: f.hp });
    f.twin = o;
  }
  if (f.linkTo) f.hp = f.linkTo.hp;
  if (!w.bossActive) { f.vx = 0; physics(w, f); return; }
  const lead = f.linkTo || f;
  if (lead.phase === 1 && lead.hp <= lead.maxHp * 0.5) {
    lead.phase = 2;
    if (lead.twin) lead.twin.phase = 2;
    w.emit('bossPhase', { x: lead.x, y: lead.y - lead.r, text: 'TWO BLADES, ONE WILL!' });
    w.slowmo(40, 0.35);
    for (const q of [lead, lead.twin]) if (q) setState(q, 'idle', q === lead ? 30 : 62);
  }
  // one at a time in the first half; in the second they only leave a short gap
  if (f.state === 'idle' && f.t < 12 && busy(f.twin) && (lead.phase === 1 || f.twin.state.endsWith('windup'))) f.t = 12;
  // and they keep to opposite sides of you
  if (f.state === 'idle' && f.grounded && f.twin && Math.sign(f.x - w.player.x) === Math.sign(f.twin.x - w.player.x) && f.linkTo) f.vx += Math.sign(w.player.x - f.x) * 0.35;
  runPatterns(w, f, c, FIGHT[f.type][lead.phase - 1], lead.phase === 1 ? 60 : 40);
};

const MIRROR = [
  ['mirrorX', 'mirrorStep', 'counter'],
  ['mirrorX', 'mirrorStep', 'mirrorMeteor', 'counter', 'blink'],
  ['mirrorX', 'mirrorStep', 'mirrorMeteor', 'blink', 'wave'],
];
BOSS_AI.mirror = (w, f, c) => {
  if (!w.bossActive) { f.vx = 0; physics(w, f); return; }
  for (const [n, k, text] of [[2, 0.65, 'IT KNOWS YOUR STEPS!'], [3, 0.3, 'ONLY ONE WALKS ON!']]) {
    if (f.phase !== n - 1 || f.hp > f.maxHp * k) continue;
    f.phase = n;
    w.emit('bossPhase', { x: f.x, y: f.y - f.r, text });
    w.slowmo(40, 0.35);
    setState(f, 'idle', 30);
  }
  if (f.state === 'idle' && f.grounded) {
    const want = c.adx < 48 ? -Math.sign(c.dx) : c.adx > 110 ? Math.sign(c.dx) : 0;
    f.vx = Math.max(-1.8, Math.min(1.8, f.vx + want * 0.28));
  }
  runPatterns(w, f, c, MIRROR[f.phase - 1], [34, 26, 20][f.phase - 1]);
};
