// Slashes (aimed arcs and swipe lines), Perfect Cuts, shields, damage to fruit,
// elements and parry timing.
import { slashEnvironment } from './hazards.js';

export const ARC_HALF = [1.2, 1.2, 1.45];
// Three-Cut string: slash, slash, slash = vertical cut, horizontal cut, stab.
export const CUT_MOVES = ['vertical', 'horizontal', 'stab'];
export const COMBO_MULT = [1, 1.15, 1.7];
// Cutting combos: the harder the input, the harder the hit.
export const MOVES = {
  sweep: { name: 'Low Sweep', mult: 1.2 },
  slam: { name: 'Back-flip Slam', mult: 1.6 },
  stab: { name: 'Three-Cut', mult: 1.7, clean: 2.2 },
};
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
    if (f.moveY < -0.5) angle = -Math.PI / 2;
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
  if (move === 'sweep') {
    // a crouching cut along the ground, in front
    angle = p.facing > 0 ? 0.15 : Math.PI - 0.15;
    swipe = null;
    p.comboStep = 0;
    p.string = [false, false, false];
  } else {
    const comboOk = world.frame - p.lastSlashEnd <= 20 && p.lastMove !== 'sweep';
    p.comboStep = comboOk ? (p.comboStep + 1) % 3 : 0;
    if (p.comboStep === 0) p.string = [false, false, false];
  }
  const kind = move || (swipe ? 'swipe' : CUT_MOVES[p.comboStep]);
  let dur = Math.max(8, Math.round((kind === 'stab' ? 17 : kind === 'sweep' ? 18 : 15) / st.aspdMult));
  if (quick) dur = Math.max(7, dur - 3);
  const draw = quick || world.frame - p.lastSlashFrame > 90;
  p.lastSlashFrame = world.frame;
  p.lastMove = kind;
  p.slash = { id: ++world.slashSeq, angle, step: p.comboStep, move: kind, t: 0, dur, hit: new Set(), swipe, kills: 0, draw, quick, assisted, dir: p.comboStep === 1 ? -1 : 1 };
  p.slashCd = dur - 4;
  const c = Math.cos(angle);
  if (c > 0.2) p.facing = 1;
  else if (c < -0.2) p.facing = -1;
  world.emit('slash', { x: sx, y: sy, angle, step: p.comboStep, move: kind, swipe, draw, quick, reach: st.reachPx, sweep: p.slash.dir });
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
  if (s.move === 'stab') {
    const diff = wrapAngle(ang - s.angle);
    if (dist - f.r > reach * STAB_REACH) return null;
    if (dist > f.r + 6 && Math.abs(diff) > STAB_HALF + Math.asin(Math.min(1, f.r / Math.max(1, dist)))) return null;
    return { cutAngle: s.angle + Math.PI / 2, offset: Math.max(-f.r * 0.8, Math.min(f.r * 0.8, Math.sin(diff) * dist)), perfect: !s.assisted && Math.abs(diff) < 0.09 && dist >= reach * 0.7, ang };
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
  if (s.t >= 2 && s.t <= activeEnd) {
    const reach = st.reachPx;
    for (const f of world.fruits) {
      if (f.dead || s.hit.has(f.id)) continue;
      const h = moveHits(s, p, f, sx, sy, reach);
      if (!h) continue;
      s.hit.add(f.id);
      if (p.string && s.step < 3 && !s.swipe && s.move !== 'sweep') p.string[s.step] = true;
      slashHit(world, p, f, s, { cutAngle: h.cutAngle, offset: h.offset, perfect: h.perfect, kbAngle: h.ang });
    }
    // Slashing also knocks enemy spikes and seeds out of the air.
    for (const pr of world.projectiles) {
      if (pr.dead || pr.owner !== 'fruit' || pr.type === 'shockwave') continue;
      const dx = pr.x - sx, dy = pr.y - sy;
      const dist = Math.hypot(dx, dy);
      if (dist > reach + 4) continue;
      if (s.swipe ? segDist(pr.x, pr.y, s.swipe) > 6 : Math.abs(wrapAngle(Math.atan2(dy, dx) - s.angle)) > ARC_HALF[s.step]) continue;
      pr.dead = true;
      world.emit('deflect', { x: pr.x, y: pr.y });
    }
    // chests, cracked walls and elemental reactions (grass burns, water freezes)
    if (s.t === 2 || s.t === activeEnd) {
      const inArc = (x, y, r) => {
        if (s.swipe) return segDist(x, y, s.swipe) <= r + 3;
        const d = Math.hypot(x - sx, y - sy);
        return d <= r + 6 || Math.abs(wrapAngle(Math.atan2(y - sy, x - sx) - s.angle)) <= ARC_HALF[s.step] + Math.asin(Math.min(1, r / Math.max(1, d)));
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

function blockedByShield(f, p) {
  if (!f.shield || f.state === 'stagger' || f.stun > 0 || f.frozen > 0) return false;
  const side = Math.sign(p.x - f.x) || 1;
  if (side !== f.facing) return false;
  const overhead = p.y < f.y - f.h + 3;
  return !overhead;
}

function slashHit(world, p, f, s, hit) {
  const st = world.stats;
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
    if (clean && !s.cleanShown) {
      s.cleanShown = true;
      world.emit('move', { id: 'threeCut', x: f.x, y: f.y - f.r - 12 });
    }
  } else dmg *= COMBO_MULT[s.step];
  if (s.quick) dmg *= QUICK_DRAW_MULT;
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
    kb: { angle: hit.kbAngle, power: (s.move === 'stab' ? 3 : s.move === 'sweep' ? 0.6 : 1.5) * st.kbMult },
    slash: s,
  });
  // Low Sweep: knocked off their feet and seeing stars
  if (s.move === 'sweep' && !f.dead) knockDown(world, f);
  world.hitstop(crit || s.move === 'stab' ? 3 : 2);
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
