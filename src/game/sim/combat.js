// Slashes (aimed arcs and swipe lines), Perfect Cuts, shields, damage to fruit,
// elements and parry timing.
import { slashEnvironment } from './hazards.js';
import { floorAt } from './setPowers.js';
import { spearMult, RUSHING } from './spear.js';
import { maceMult, smash, breakShield, dent, ringReach, GOOD_DROP } from './mace.js';

export const ARC_HALF = [1.2, 1.2, 1.45];
// Three-Cut string: slash, slash, slash = vertical cut, horizontal cut, stab.
export const CUT_MOVES = ['vertical', 'horizontal', 'stab'];
// the mace's string ends in an overhead blow instead of the stab
export const MACE_CUTS = ['vertical', 'horizontal', 'crush'];
// the spear: a thrust, and a second at once is the Whirl
export const SPEAR_CUTS = ['thrust', 'whirl'];
export const COMBO_MULT = [1, 1.15, 1.7];
// Cutting combos: the harder the input, the harder the hit.
export const MOVES = {
  sweep: { name: 'Low Sweep', mult: 1.2 },
  slam: { name: 'Back-flip Slam', mult: 1.6 },
  stab: { name: 'Three-Cut', mult: 1.7, clean: 2.2 },
  // prompt_4: eight more. half: half the cut's arc, reach: x the blade's reach
  swallow: { name: 'Swallow Turn', mult: 1.3, dur: 16, half: Math.PI, reach: 1.05, flat: 24 },
  step: { name: 'Step Cut', mult: 1.4, dur: 17, half: 0.9, reach: 1.2 },
  wall: { name: 'Wall Cut', mult: 1.5, dur: 17, half: 1.5, reach: 1.15 },
  helm: { name: 'Helm Splitter', mult: 1.6 },
  rising: { name: 'Rising Dragon', mult: 1.6, dur: 18, half: 2.1, reach: 1.15 },
  riposte: { name: 'Riposte', mult: 1.8, dur: 15 },
  moon: { name: 'Moon Cut', mult: 2.2, dur: 22, half: 1.9, reach: 1.55 },
  blossom: { name: 'Blossom Ender', mult: 2.5, dur: 28, half: Math.PI, reach: 1.35 },
  // two swords (M10)
  xslash: { name: 'Flying X-Slash', mult: 1.4, dur: 18, half: 0.9, reach: 1.15, two: true },
  scissor: { name: 'Scissor Lift', mult: 1.8, dur: 22, half: 1.6, reach: 1.15, two: true },
  meteor: { name: 'Twin Meteor', mult: 2, two: true },
  crossing: { name: 'Crossing Step', mult: 2, dur: 24, half: 0.9, reach: 1, two: true },
  twincounter: { name: 'Twin Counter', mult: 2.4, dur: 18, two: true },
  // the mace (M11); what they do is in sim/mace.js
  drop: { name: 'Meteor Drop', mult: 1.6 },
  ring: { name: 'Ground Ring', mult: 1, dur: 13, half: Math.PI, reach: 1.3 },
  upswing: { name: 'Rising Swing', mult: 2.2, dur: 12, half: 2.1, reach: 1.25 },
  // the spear (M12); see sim/spear.js. ride: what the levelled point does as you run
  thrust: { mult: 1, dur: 13 },
  whirl: { name: 'Whirl', mult: 1.15, dur: 20, half: Math.PI, reach: 0.85 },
  lance: { name: 'Lance Charge', mult: 1, dur: 15, ride: 1 },
  vault: { name: 'Vault', mult: 1.25, dur: 16 },
};
// Two quick slashes make the X; a steadier rhythm makes the Three-Cut.
export const X_WINDOW = 12, X_COOLDOWN = 90;
// The other two-sword combos follow a one-sword one: a slash this soon after it.
export const FOLLOW = 38;
export const THRUSTS = new Set(['stab', 'step', 'riposte', 'twincounter', 'thrust', 'lance', 'vault']);
const SPEARS = new Set(['thrust', 'lance', 'vault']);
export const CHARGE_FRAMES = 36; // Moon Cut: hold slash this long (0.6 s)
export const BUFFER_FRAMES = 9; // a slash pressed this late in another still counts
// Inputs that lead into a combo have to follow each other this closely (frames).
export const WINDOW = { turn: 10, taps: 16, step: 12, wall: 24, rise: 14, riposte: 30, blossom: 40 };
export const STAB_HALF = 0.4; // the stab is a narrow thrust...
export const STAB_REACH = 1.35; // ...that reaches further
export const QUICK_DRAW_MULT = 1.3; // a slash straight out of the saya
export const SWEEP_KNOCK = 36, SWEEP_DIZZY = 120, SWEEP_DIZZY_BOSS = 36;
// After a knockdown a fruit keeps its feet for a while (no stun-locking):
// frames after the dizzy ends before it can be knocked down again.
export const KNOCK_IMMUNE = 60, KNOCK_IMMUNE_BOSS = 240;
export const PERFECT_PARRY_FRAMES = 5;

export const wrapAngle = (a) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

export function shoulder(p) {
  return { x: p.x, y: p.y - (p.state === 'slide' ? 7 : 14) };
}

// Clip a swipe segment to the reach circle around the shoulder. Falls back to a
// line from the shoulder along the swipe direction.
export function clipSwipe(sw, sx, sy, R) {
  const dx = sw.x1 - sw.x0, dy = sw.y1 - sw.y0;
  const len2 = dx * dx + dy * dy || 1;
  const fx = sw.x0 - sx, fy = sw.y0 - sy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - R * R;
  const disc = b * b - 4 * len2 * c;
  const len = Math.sqrt(len2);
  const ux = dx / len, uy = dy / len;
  if (disc > 0) {
    const sq = Math.sqrt(disc);
    let t0 = (-b - sq) / (2 * len2), t1 = (-b + sq) / (2 * len2);
    t0 = Math.max(0, t0);
    t1 = Math.min(1, t1);
    if (t1 > t0 && (t1 - t0) * len > 6) {
      return { x0: sw.x0 + dx * t0, y0: sw.y0 + dy * t0, x1: sw.x0 + dx * t1, y1: sw.y0 + dy * t1 };
    }
  }
  return { x0: sx - ux * R * 0.35, y0: sy - uy * R * 0.35, x1: sx + ux * R, y1: sy + uy * R };
}

function segDist(px, py, s) {
  const dx = s.x1 - s.x0, dy = s.y1 - s.y0;
  const l2 = dx * dx + dy * dy || 1;
  let t = ((px - s.x0) * dx + (py - s.y0) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  const qx = s.x0 + dx * t, qy = s.y0 + dy * t;
  return Math.hypot(px - qx, py - qy);
}

// move: null for the slash string, or 'sweep' (down -> slash on the ground).
const c0 = (a) => Math.atan(Math.tan(a)); // the slant of a cut, whichever way it was swung
export function startSlash(world, p, f, move = null) {
  const st = world.stats;
  const { x: sx, y: sy } = shoulder(p);
  let angle;
  let swipe = null;
  let assisted = false;
  if (f.swipe) {
    angle = Math.atan2(f.swipe.y1 - f.swipe.y0, f.swipe.x1 - f.swipe.x0);
    swipe = clipSwipe(f.swipe, sx, sy, st.reachPx + 10);
  } else if (f.aim) {
    angle = Math.atan2(f.aim.y - sy, f.aim.x - sx);
  } else if (f.aimAngle != null) {
    angle = f.aimAngle;
  } else {
    angle = p.facing > 0 ? 0 : Math.PI;
    if (f.moveY < -0.5 && !f.upJump) angle = -Math.PI / 2;
    else if (f.moveY > 0.5 && !p.grounded) angle = Math.PI / 2;
  }
  if (world.aimAssist && !swipe) {
    let best = null, bestD = 0.36;
    for (const fr of world.fruits) {
      if (fr.dead) continue;
      const cx = fr.x, cy = fr.y - fr.r;
      const d = Math.hypot(cx - sx, cy - sy);
      if (d - fr.r > st.reachPx + 24) continue;
      const diff = Math.abs(wrapAngle(Math.atan2(cy - sy, cx - sx) - angle));
      if (diff < bestD) { bestD = diff; best = fr; }
    }
    if (best) {
      angle = Math.atan2(best.y - best.r - sy, best.x - sx);
      assisted = true;
    }
  }
  // Quick draw: slashing with the sword in its saya draws and cuts in one motion.
  const quick = p.sheath === 'in';
  p.sheath = 'out';
  p.idleT = 0;
  const mace = st.weapon === 'mace', spear = st.weapon === 'spear', cuts = mace ? MACE_CUTS : spear ? SPEAR_CUTS : CUT_MOVES;
  const M = move && MOVES[move];
  if (M && move !== 'sweep') {
    // a cutting combo: it picks its own direction (the Moon Cut follows your aim)
    if (move === 'riposte' || move === 'twincounter') {
      let best = null, bd = st.reachPx * 1.7;
      for (const fr of world.fruits) {
        const d = fr.dead ? 1e9 : Math.hypot(fr.x - sx, fr.y - fr.r - sy) - fr.r;
        if (d < bd) { bd = d; best = fr; }
      }
      if (best) angle = Math.atan2(best.y - best.r - sy, best.x - sx);
    } else if (move === 'vault' && !f.aim && f.aimAngle == null && !assisted) {
      angle = p.facing > 0 ? 0.6 : Math.PI - 0.6; // down at them from up there
    } else if (!['moon', 'xslash', 'lance', 'vault'].includes(move)) {
      if (move === 'wall') p.facing = p.wallAway; // always across the gap, even with the stick still at the wall
      const a = move === 'wall' ? 0.25 : move === 'rising' || move === 'upswing' ? -0.85 : move === 'scissor' ? -0.5 : 0;
      angle = p.facing > 0 ? a : Math.PI - a;
    }
    swipe = null;
    p.comboStep = 0;
    p.string = [false, false, false];
  } else if (move === 'sweep') {
    // a crouching cut along the ground, in front
    angle = p.facing > 0 ? 0.15 : Math.PI - 0.15;
    swipe = null;
    p.comboStep = 0;
    p.string = [false, false, false];
  } else {
    // (a slash can also start in the last few frames of the one before)
    const comboOk = (p.slash || world.frame - p.lastSlashEnd <= 20) && (p.lastMove === 'swipe' || cuts.includes(p.lastMove));
    p.comboStep = comboOk ? (p.comboStep + 1) % cuts.length : 0;
    if (p.comboStep === 0) p.string = [false, false, false];
  }
  const kind = move || (swipe ? 'swipe' : cuts[p.comboStep]);
  let dur = Math.max(8, Math.round((kind === 'stab' ? 17 : kind === 'sweep' ? 18 : (M && M.dur) || 15) / (st.aspdMult * world.mods.aspd)));
  if (quick && !spear) dur = Math.max(7, dur - 3);
  const draw = quick || world.frame - p.lastSlashFrame > 90;
  p.lastSlashFrame = world.frame;
  p.slashTick = world.ticks || 0;
  p.lastMove = kind;
  p.slash = { id: ++world.slashSeq, angle, step: p.comboStep, move: kind, t: 0, dur, hit: new Set(), swipe, kills: 0, draw, quick, assisted, air: !p.grounded, dir: p.comboStep === 1 ? -1 : 1 };
  p.slashCd = dur - 4;
  if (f.lance != null) { p.slash.lance = f.lance; p.slash.reach = 1 + 0.5 * f.lance; }
  // remembered for Afterimage: the last five cuts
  p.cuts = [...(p.cuts || []).slice(-4), { angle: c0(angle), mult: 0.6 + 0.25 * ((M && M.mult) || (kind === 'stab' ? 1.4 : 1)), el: st.el || null }];
  const c = Math.cos(angle);
  if (c > 0.2) p.facing = 1;
  else if (c < -0.2) p.facing = -1;
  world.emit('slash', { x: sx, y: sy, angle, step: p.comboStep, move: kind, swipe, draw, quick, reach: st.reachPx * (p.slash.reach || 1), sweep: p.slash.dir, two: !!(M && M.two) });
  if (move === 'crossing') startCrossing(world, p);
  // the Rising Swing takes you up with it
  if (move === 'upswing') { p.vy = Math.min(p.vy, -7); p.springBoost = true; p.leapT = 0; }
}

// ---------- the second sword ----------
// It follows the first a moment later: on the second and third cut of a string
// and on every two-sword combo.
function offHand(world, f, s, angle) {
  if (!world.stats.second || f.dead || !(s.step >= 1 || (MOVES[s.move] && MOVES[s.move].two))) return;
  world.fx.off.push({ id: f.id, t: 3, angle, s });
}
export function tickOffHand(world) {
  const list = world.fx.off;
  if (list.length) {
    world.fx.off = [];
    for (const o of list) {
      if (--o.t > 0) { world.fx.off.push(o); continue; }
      const f = world.fruits.find((g) => g.id === o.id && !g.dead);
      const two = world.stats.second;
      if (!f || !two) continue;
      const a = o.angle + 1.25;
      world.damageFruit(f, two.damage, { el: two.el, off: true, cut: { angle: a, offset: 0 }, slash: o.s });
      world.emit('offCut', { x: f.x, y: f.y - f.r, r: f.r, angle: a });
    }
  }
  const c = world.fx.cross;
  if (!c) return;
  const p = world.player;
  if (p.state === 'dash' && p.dash === c.dash) {
    c.x1 = p.x;
    return;
  }
  // past them already: the cuts open behind you
  if (++c.t < 9) return;
  world.fx.cross = null;
  const lo = Math.min(c.x0, c.x1) - 6, hi = Math.max(c.x0, c.x1) + 6;
  let n = 0;
  for (const f of world.fruits) {
    if (f.dead || f.x + f.r < lo || f.x - f.r > hi || Math.abs(f.y - f.r - (c.y - 12)) > f.r + 20) continue;
    const s = { step: 0, move: 'crossing', kills: 0 };
    world.damageFruit(f, world.stats.damage * MOVES.crossing.mult, { el: world.stats.el, player: true, crit: world.rng.chance(world.stats.critChance), cut: { angle: 0.6, offset: 0 }, kb: { angle: c.dir > 0 ? -0.5 : Math.PI + 0.5, power: 2 } });
    offHand(world, f, s, 0.6);
    n++;
  }
  world.emit('crossCut', { x0: lo, x1: hi, y: c.y, n });
  if (n) world.hitstop(4);
}
// How far a dash can go before a wall or a ledge (never into a pit).
export function clearRun(world, p, dir, max) {
  let d = 0;
  while (d < max) {
    const x = p.x + dir * (d + 6);
    const gy = floorAt(world, x, p.y, 10, 2);
    if (gy == null || Math.abs(gy - p.y) > 4 || world.level.solidAt(x + dir * 5, p.y - 4) || world.level.solidAt(x + dir * 5, p.y - 18)) break;
    d += 4;
  }
  return d;
}
function startCrossing(world, p) {
  const dir = p.facing, d = clearRun(world, p, dir, 84);
  // no room: the cut still reaches a step ahead
  world.fx.cross = { x0: p.x, x1: p.x + dir * Math.max(d, 30), y: p.y, dir, t: 0, dash: null };
  if (d < 12) return;
  const dur = Math.max(3, Math.round(d / 9));
  p.state = 'dash';
  p.dash = { kind: 'setDash', t: 0, dur, vx: (dir * d) / dur, gravity: false, lastX: p.x };
  world.fx.cross.dash = p.dash;
  p.vy = 0;
  p.inv = Math.max(p.inv, dur + 10);
}

// Does a slash of this move touch fruit f? Returns the cut geometry or null.
function moveHits(s, p, f, sx, sy, reach) {
  const cx = f.x, cy = f.y - f.r;
  const dx = cx - sx, dy = cy - sy;
  const dist = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  if (s.swipe) {
    const d = segDist(cx, cy, s.swipe);
    if (d > f.r + 3) return null;
    const cutAngle = Math.atan2(s.swipe.y1 - s.swipe.y0, s.swipe.x1 - s.swipe.x0);
    const nx = -Math.sin(cutAngle), ny = Math.cos(cutAngle);
    const offset = (cx - s.swipe.x0) * nx + (cy - s.swipe.y0) * ny;
    return { cutAngle, offset, perfect: Math.abs(offset) < f.r * 0.25, ang };
  }
  if (s.move === 'sweep') {
    // ankle height, in front: fruit standing on (about) our floor
    const ahead = (f.x - p.x) * p.facing;
    if (f.flying && f.y < p.y - 18) return null;
    if (Math.abs(f.y - p.y) > 14 || ahead < -10 || ahead > reach + f.r + 6) return null;
    return { cutAngle: 0.08, offset: 0, perfect: false, ang: p.facing > 0 ? 0 : Math.PI };
  }
  if (s.move === 'crossing') return null; // it cuts once it has gone past (tickOffHand)
  const M = MOVES[s.move];
  if (s.move === 'ring') {
    // along the ground, both ways
    if (Math.abs(f.y - p.y) > 26 || Math.abs(dx) - f.r > ringReach(p, s.t)) return null;
    return { cutAngle: 0.08, offset: 0, perfect: false, ang: dx >= 0 ? -0.5 : Math.PI + 0.5 };
  }
  if (s.move === 'rising' || s.move === 'upswing') {
    // the uppercut starts at the ground you left: everything in front, from
    // there to over your head, however late in the jump the slash comes
    const ahead = (f.x - p.x) * p.facing;
    if (ahead > -10 && ahead - f.r <= reach * M.reach && f.y <= p.riseY + 6 && f.y > p.y - 44) return { cutAngle: s.angle, offset: 0, perfect: false, ang };
  }
  if (SPEARS.has(s.move)) {
    // one straight line, through everything on it
    const R = reach * (s.reach || 1), a = s.angle, t = dx * Math.cos(a) + dy * Math.sin(a), off = Math.abs(dy * Math.cos(a) - dx * Math.sin(a));
    if (t < -f.r || t - f.r > R || off > f.r + 7) return null;
    return { cutAngle: a, offset: Math.max(-f.r * 0.8, Math.min(f.r * 0.8, dy * Math.cos(a) - dx * Math.sin(a))), perfect: !s.assisted && off < f.r * 0.25 && t >= R * 0.72, ang };
  }
  if (M && M.half) {
    const diff = wrapAngle(ang - s.angle);
    if (dist - f.r > reach * M.reach || (M.flat && Math.abs(dy) > M.flat + f.r)) return null;
    if (dist > f.r + 6 && Math.abs(diff) > M.half + Math.asin(Math.min(1, f.r / Math.max(1, dist)))) return null;
    const cutAngle = s.move === 'rising' || s.move === 'upswing' ? s.angle : s.move === 'moon' || s.move === 'wall' ? ang + Math.PI / 2 - 0.5 : s.angle;
    return { cutAngle, offset: 0, perfect: false, ang };
  }
  if (s.move === 'stab' || s.move === 'riposte' || s.move === 'twincounter') {
    const diff = wrapAngle(ang - s.angle);
    if (dist - f.r > reach * STAB_REACH) return null;
    if (dist > f.r + 6 && Math.abs(diff) > STAB_HALF + Math.asin(Math.min(1, f.r / Math.max(1, dist)))) return null;
    return { cutAngle: s.angle + Math.PI / 2, offset: Math.max(-f.r * 0.8, Math.min(f.r * 0.8, Math.sin(diff) * dist)), perfect: !s.assisted && s.move === 'stab' && Math.abs(diff) < 0.09 && dist >= reach * 0.7, ang };
  }
  if (dist - f.r > reach) return null;
  const diff = wrapAngle(ang - s.angle);
  const allowed = ARC_HALF[s.step] + Math.asin(Math.min(1, f.r / Math.max(1, dist)));
  if (dist > f.r + 6 && Math.abs(diff) > allowed) return null;
  // the vertical cut splits fruit top to bottom, the horizontal one across
  const cutAngle = s.move === 'horizontal' ? s.angle : ang + Math.PI / 2;
  const offset = Math.max(-f.r * 0.8, Math.min(f.r * 0.8, Math.sin(diff) * dist));
  // Perfect Cut: precise aim with the tip of the blade (spacing + aim).
  return { cutAngle, offset, perfect: !s.assisted && Math.abs(diff) < 0.09 && dist >= reach * 0.6, ang };
}

export function updateSlash(world, p) {
  const s = p.slash;
  if (!s) return;
  s.t++;
  const st = world.stats;
  const { x: sx, y: sy } = shoulder(p);
  const activeEnd = Math.ceil(s.dur * 0.6);
  const M = MOVES[s.move];
  const half = (M && M.half) || ARC_HALF[s.step];
  // the Vault comes down point first, and stays out until you land
  if (s.move === 'vault' && p.state === 'normal') {
    if (!p.grounded && (s.dive = (s.dive || 0) + 1) < 60) {
      if (s.dive === 1) { p.vx = p.facing * Math.max(3, Math.abs(p.vx)); p.springBoost = false; }
      p.vy = Math.max(p.vy, 5.4);
      if (s.t > 5) s.t = 5;
      p.slashCd = 6;
    }
    if (s.hit.size) p.inv = Math.max(p.inv, 12);
  }
  // the combos that carry you: a lunge along solid ground, a flight off a wall
  if (s.move === 'step' && s.t <= 8 && p.state === 'normal' && p.grounded && groundAhead(world, p)) p.vx = p.facing * 4.8;
  if (s.move === 'wall' && s.t <= 9 && p.state === 'normal' && !p.grounded) {
    p.vx = p.wallAway * 3.8;
    p.vy = Math.min(p.vy, 0.4);
  }
  // the X leaves the blades and flies on, cutting whatever they did not reach
  if (s.move === 'xslash' && s.t === 4) {
    const a = s.angle, off = st.second ? st.second.damage : 0;
    world.spawnProjectile({ type: 'xcut', x: sx + Math.cos(a) * 14, y: sy + Math.sin(a) * 14, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, angle: a, r: 12, dmg: st.damage * MOVES.xslash.mult + off, owner: 'player', pierce: true, el: st.el, life: 44, hitSet: s.hit });
  }
  if (s.t >= 2 && s.t <= activeEnd) {
    const reach = st.reachPx * (s.reach || 1);
    for (const f of world.fruits) {
      if (f.dead || s.hit.has(f.id)) continue;
      const h = moveHits(s, p, f, sx, sy, reach);
      if (!h) continue;
      s.hit.add(f.id);
      if (p.string && s.step < 3 && CUT_MOVES.includes(s.move)) p.string[s.step] = true;
      slashHit(world, p, f, s, { cutAngle: h.cutAngle, offset: h.offset, perfect: h.perfect, kbAngle: h.ang });
    }
    // Slashing also knocks enemy spikes and seeds out of the air.
    for (const pr of world.projectiles) {
      if (pr.dead || pr.owner !== 'fruit' || pr.type === 'shockwave') continue;
      const dx = pr.x - sx, dy = pr.y - sy;
      const dist = Math.hypot(dx, dy);
      if (dist > reach * ((M && M.reach) || 1) + 4) continue;
      if (s.swipe ? segDist(pr.x, pr.y, s.swipe) > 6 : Math.abs(wrapAngle(Math.atan2(dy, dx) - s.angle)) > half) continue;
      pr.dead = true;
      world.emit('deflect', { x: pr.x, y: pr.y });
    }
    // chests, cracked walls and elemental reactions (grass burns, water freezes)
    if (s.t === 2 || s.t === activeEnd) {
      const inArc = (x, y, r) => {
        if (s.swipe) return segDist(x, y, s.swipe) <= r + 3;
        const d = Math.hypot(x - sx, y - sy);
        return d <= r + 6 || Math.abs(wrapAngle(Math.atan2(y - sy, x - sx) - s.angle)) <= half + Math.asin(Math.min(1, r / Math.max(1, d)));
      };
      world.slashProps(s, sx, sy, reach, inArc);
      slashEnvironment(world, sx, sy, reach, inArc, st.el);
    }
  }
  if (s.t >= s.dur) {
    if (s.kills >= 3) world.multiCut(s.kills);
    p.lastSlashEnd = world.frame;
    p.slash = null;
  }
}

// The Step Cut never lunges off a ledge: is there floor where it will land?
function groundAhead(world, p) {
  const L = world.level;
  for (const d of [14, 22]) {
    const x = p.x + p.facing * d;
    if (!L.solidAt(x, p.y + 6) && !L.plat(L.tileAt(x, p.y + 6), Math.floor(x / 16))) return false;
  }
  return true;
}

export function blockedByShield(f, p) {
  if (!f.shield || f.state === 'stagger' || f.stun > 0 || f.frozen > 0) return false;
  const side = Math.sign(p.x - f.x) || 1;
  if (side !== f.facing) return false;
  const overhead = p.y < f.y - f.h + 3;
  return !overhead;
}

const KB = { lance: 3, vault: 2.6, whirl: 2.2, thrust: 1.3, crush: 2.6, ring: 2, upswing: 0.8, xslash: 2, scissor: 0.8, twincounter: 3, stab: 3, sweep: 0.6, step: 2, wall: 2, rising: 0.8, riposte: 2.5, moon: 3.2, blossom: 3 };

function slashHit(world, p, f, s, hit) {
  const st = world.stats;
  // a full charge at a run goes through a shield
  if (s.lance >= 1 && p.fast >= RUSHING && blockedByShield(f, p)) breakShield(world, f);
  if (blockedByShield(f, p)) {
    world.emit('block', { x: f.x + f.facing * f.r, y: f.y - f.r, id: f.id });
    p.vx -= Math.sign(f.x - p.x) * 1.6;
    f.barT = Math.max(f.barT, 60);
    world.hitstop(2);
    return;
  }
  let dmg = st.damage;
  if (s.move === 'sweep') dmg *= MOVES.sweep.mult;
  else if (s.move === 'stab') {
    // Three-Cut: the stab hits hardest when both earlier cuts landed
    const clean = p.string && p.string[0] && p.string[1];
    dmg *= clean ? MOVES.stab.clean : MOVES.stab.mult;
    if (clean) p.cleanFrame = world.frame; // opens the Blossom Ender
    if (clean && !s.cleanShown) {
      s.cleanShown = true;
      world.emit('move', { id: 'threeCut', x: f.x, y: f.y - f.r - 12 });
    }
  } else if (st.weapon === 'mace') {
    dmg *= maceMult(world, p, s, MOVES[s.move] ? MOVES[s.move].mult : COMBO_MULT[s.step]);
    if (f.shield && s.blocks >= GOOD_DROP) breakShield(world, f);
    dent(world, f, s.blocks);
  } else if (st.weapon === 'spear') {
    s.speed = Math.max(s.speed || 0, spearMult(world, p));
    dmg *= s.speed * (MOVES[s.move] ? MOVES[s.move].mult : COMBO_MULT[s.step]) * (1 + 1.3 * (s.lance || 0));
  } else if (MOVES[s.move]) dmg *= MOVES[s.move].mult;
  else dmg *= COMBO_MULT[s.step];
  if (s.quick && st.weapon === 'katana') dmg *= QUICK_DRAW_MULT;
  if (s.draw) dmg *= 1 + st.draw;
  if (st.lowHpDmg && p.hp < p.maxHp / 2) dmg *= 1 + st.lowHpDmg;
  const grip = st.passives.includes('spiritGrip') && ++world.player.gripN % 5 === 0;
  const crit = hit.perfect || grip || world.rng.chance(st.critChance);
  if (crit) dmg *= 1.5;
  if (hit.perfect) world.run.perfectCuts++;
  // Sleeping Edge (Mythical Blade): perfect cuts hit harder and mend you
  if (hit.perfect && st.passives.includes('sleepingEdge')) {
    dmg *= 1.25;
    world.heal(4);
  }
  // Counter Edge: the first slash after a parry hits much harder
  if (p.counterT > 0) {
    dmg *= 1.6;
    p.counterT = 0;
    world.emit('counter', { x: f.x, y: f.y - f.r });
  }
  world.damageFruit(f, dmg, {
    el: st.el, crit, perfect: hit.perfect, draw: s.draw,
    cut: { angle: hit.cutAngle, offset: hit.offset },
    kb: { angle: hit.kbAngle, power: (KB[s.move] || 1.5) * st.kbMult },
    slash: s,
  });
  offHand(world, f, s, hit.cutAngle);
  // Scissor Lift: off the ground and into the air
  if (s.move === 'scissor' && !f.dead && !f.boss) {
    f.vy = Math.min(f.vy, -6.6);
    f.knockT = 0;
    f.grounded = false;
    f.stun = Math.max(f.stun, 45);
    f.attacking = false;
  }
  // Low Sweep: knocked off their feet and seeing stars
  if (s.move === 'sweep' && !f.dead) knockDown(world, f);
  if ((s.move === 'rising' || s.move === 'upswing') && !f.dead && !f.boss) {
    f.vy = Math.min(f.vy, s.move === 'rising' ? -6 : -7);
    f.grounded = false;
    f.stun = Math.max(f.stun, 30);
    f.attacking = false;
  }
  if ((s.move === 'riposte' || s.move === 'twincounter') && !f.dead) {
    f.stun = Math.max(f.stun, f.boss ? 24 : 70);
    f.attacking = false;
  }
  world.hitstop(s.move === 'moon' || s.move === 'blossom' ? 5 : crit || s.move === 'stab' || s.move === 'riposte' ? 3 : 2);
  if (st.weapon === 'mace' && s.blocks >= 2 && s.move !== 'upswing') {
    world.hitstop(s.blocks >= 10 ? 7 : s.blocks >= 5 ? 5 : 3);
    smash(world, p, f, s.blocks);
    s.blocks = 0;
  }
}

export function knockDown(world, f, dizzy = f.boss ? SWEEP_DIZZY_BOSS : SWEEP_DIZZY, knock = SWEEP_KNOCK) {
  if (world.frame < (f.knockImmune || 0)) return false;
  f.knockImmune = world.frame + dizzy + (f.boss ? KNOCK_IMMUNE_BOSS : KNOCK_IMMUNE);
  f.stun = Math.max(f.stun, dizzy);
  f.dizzyT = Math.max(f.dizzyT || 0, dizzy);
  if (!f.boss) {
    f.knockT = knock;
    f.attacking = false;
  }
  world.emit('knockdown', { id: f.id, x: f.x, y: f.y - f.r, boss: !!f.boss });
  return true;
}
