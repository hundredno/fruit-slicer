// Player movement: run, variable jump with coyote time + buffer, corner
// correction, wall slide/jump on bark, vine climbing, slide, auto-mantle,
// springboards, drop-through platforms and forgiving pit falls.
import { TS, T } from './level.js';
import { WINDOW } from './combat.js';
import { tickSwift, swiftMult, boostTarget, startVault } from './spear.js';
import { startLeap, tickLeap, hang } from './mace.js';
import { moveX, moveY, supportTile, bodyOverlapsSolid, safeGround } from './physics.js';

export const FLIP_FRAMES = 14; // Back-flip Slam: the flip before the dive
export const P = {
  w: 10, h: 22, hSlide: 12,
  run: 1.9, accel: 0.32, decel: 0.5, airAccel: 0.24, airDecel: 0.07,
  grav: 0.3, maxFall: 5.6, jumpV: 5.4, cut: 2.0,
  coyote: 7, buffer: 8,
  wallSlide: 1.3, wallJumpX: 2.5, wallJumpY: 5.1, wallLock: 10,
  slideTime: 26, slideSpeed: 3.1,
  climb: 1.35,
  springV: 7.7,
  airJumpV: 5.0, // Gale Sheath second jump
  updraft: 0.72, updraftMax: 4.4, // Gale Sheath lift inside an updraft column
};

export function createPlayer(x, y, name = 'RONIN') {
  return {
    name, x, y, vx: 0, vy: 0, w: P.w, h: P.h, facing: 1,
    grounded: false, coyote: 0, buffer: 0, springBoost: false,
    wallDir: 0, wallSliding: false, wallLock: 0,
    state: 'normal', // normal | slide | climb | mantle | dash | cast | hurt | flip | dead
    slideT: 0, mantle: null, dropT: 0, prevMoveY: 0, landT: 0, airT: 0,
    hp: 100, maxHp: 100, inv: 0, hurtT: 0, deadT: 0,
    slash: null, slashCd: 0, comboStep: 0, lastSlashEnd: -999, lastSlashFrame: -999,
    parry: { t: 0, recover: 0, start: -99, success: false },
    cast: null, dash: null, ironbarkT: 0, airJumps: 0, rope: null, ropeCd: 0, gripN: 0, sunT: 0,
    lastSafe: { x, y }, animT: 0,
    // cutting combos: when we last jumped / pressed down; the back-flip slam
    jumpFrame: -99, downFrame: -99, flip: null, slamLanded: false, string: null, lastMove: null,
    // inputs that open the other combos (frames they last happened)
    inDir: 0, heldDir: 0, heldT: 0, heldEnd: -99, turnFrame: -99, tapDir: 0, tapFrame: -99, tap2: -99,
    wallJumpFrame: -99, riseFrame: -99, riseY: 0, wallAway: 1, parryHitFrame: -99, cleanFrame: -99, chargeT: 0, slashBuf: null, slamKind: 'slam', xFrame: -999, twinSlam: false,
    // the sword: 'out' | 'sheathing' | 'in' (a slash from 'in' is a quick draw)
    sheath: 'out', sheathT: 0, idleT: 0,
    // falls (the mace) and the Cloudbreaker Boots, see mace.js
    fallTop: y, landFall: 0, landFrame: -99, smashFrame: -99, hangT: 0, leapT: 0, leapY: y,
    // speed (the spear), the Boots of Swiftness and the boosters, see spear.js
    fast: 0, swift: 0, boostT: 0, boostDir: 1, rushT: 0, rushCd: 0, vaultFrame: -99, lance: null,
  };
}

const approach = (v, t, a) => (v < t ? Math.min(t, v + a) : Math.max(t, v - a));

function isBark(level, px, py) {
  return level.tileAt(px, py) === T.BARK;
}

function touchingVine(level, p) {
  const t1 = level.tileAt(p.x, p.y - p.h * 0.5);
  const t2 = level.tileAt(p.x, p.y - 4);
  return t1 === T.VINE || t2 === T.VINE;
}

function tryMantle(level, p, dir) {
  const edgeX = dir > 0 ? p.x + p.w / 2 + 1 : p.x - p.w / 2 - 1;
  const tx = Math.floor(edgeX / TS);
  const rowA = Math.floor((p.y - 1) / TS);
  const rowB = Math.floor((p.y - 16) / TS);
  for (let ty = rowA; ty >= rowB; ty--) {
    if (!level.solid(tx, ty) || level.solid(tx, ty - 1) || level.solid(tx, ty - 2)) continue;
    const top = ty * TS;
    const below = p.y - top;
    if (below < 0 || below > 15) continue;
    const x1 = dir > 0 ? tx * TS + p.w / 2 + 1 : (tx + 1) * TS - p.w / 2 - 1;
    // Need head room above our current column too.
    const probe = { x: p.x, y: top, w: p.w };
    if (bodyOverlapsSolid(level, probe, p.h)) return false;
    p.mantle = { t: 0, dur: 9, x0: p.x, y0: p.y, x1, y1: top };
    p.state = 'mantle';
    p.vx = p.vy = 0;
    return true;
  }
  return false;
}

// Movement for one step. Combat/abilities are handled by the world; this only
// moves the body. Returns nothing; emits events via world.emit.
export function updatePlayerMovement(world, p, f) {
  const level = world.level;
  const st = world.stats;
  if (p.inv > 0) p.inv--;
  if (p.wallLock > 0) p.wallLock--;
  if (p.dropT > 0) p.dropT--;
  if (p.vineT > 0) p.vineT--;
  if (p.landT > 0) p.landT--;
  p.animT++;

  if (p.state === 'dead') {
    p.deadT++;
    p.vy = Math.min(P.maxFall, p.vy + P.grav);
    p.vx *= 0.9;
    moveX(p, level, p.vx);
    if (moveY(p, level, p.vy) === 1) p.vy = 0;
    return;
  }

  const mx = Math.abs(f.moveX) > 0.3 ? Math.sign(f.moveX) * Math.min(1, Math.abs(f.moveX) * 1.25) : 0;
  const my = f.moveY;
  const downEdge = my > 0.5 && p.prevMoveY <= 0.5;
  p.prevMoveY = my;
  if (downEdge) p.downFrame = world.frame;

  if (f.jump) { p.buffer = P.buffer; p.softJump = !!f.softJump; }
  else if (p.buffer > 0) p.buffer--;

  // --- mantle animation ---
  if (p.state === 'mantle') {
    const m = p.mantle;
    m.t++;
    const k = Math.min(1, m.t / m.dur);
    const e = k < 0.6 ? k / 0.6 : 1;
    p.y = m.y0 + (m.y1 - m.y0) * e;
    p.x = m.x0 + (m.x1 - m.x0) * (k < 0.6 ? 0 : (k - 0.6) / 0.4);
    if (m.t >= m.dur) {
      p.x = m.x1;
      p.y = m.y1;
      p.state = 'normal';
      p.grounded = true;
      p.mantle = null;
    }
    return;
  }

  // --- hanging on a swinging rope (hazards.js moves us with it) ---
  if (p.state === 'rope') {
    const r = p.rope;
    if (mx) p.facing = mx;
    if (r && my && !f.upJump) r.k = Math.max(0.45, Math.min(1, r.k + my * 0.012));
    if (p.buffer > 0 || my > 0.7) {
      const jump = p.buffer > 0;
      p.buffer = 0;
      p.state = 'normal';
      p.rope = null;
      p.ropeCd = 20;
      p.airJumps = airJumpsMax(st);
      if (r) {
        p.vx = r.vx * 1.15 + mx * 0.8;
        p.vy = jump ? Math.min(r.vy, 0) - 4.6 : Math.max(0, r.vy);
        r.held = false;
      }
      if (jump) world.emit('jump', { x: p.x, y: p.y });
    }
    return;
  }
  if (p.ropeCd > 0) p.ropeCd--;

  // --- Back-flip Slam: a backwards flip, then a straight dive onto the sword ---
  if (p.state === 'flip') {
    const fl = p.flip;
    fl.t++;
    if (fl.phase === 'flip') {
      p.vy = Math.min(P.maxFall, p.vy + P.grav * 0.85);
      if (moveX(p, level, -fl.dir * 1.5)) p.vx = 0;
      const hy = moveY(p, level, p.vy);
      if (hy === -1) p.vy = 0;
      p.grounded = hy === 1;
      if (fl.t >= FLIP_FRAMES) {
        fl.phase = 'dive';
        fl.t = 0;
        p.vy = 7;
        world.emit('dive', { x: p.x, y: p.y });
      }
    } else {
      p.vx = 0;
      p.vy = fl.v || 8;
      const hy = moveY(p, level, p.vy);
      if (hy === 1 || p.grounded) {
        p.vy = 0;
        p.grounded = true;
        p.state = 'normal';
        p.flip = null;
        p.landT = 12;
        p.slamLanded = true;
      } else if (fl.t > (fl.max || 70)) {
        p.state = 'normal';
        p.flip = null;
      }
    }
    checkPit(world, p);
    return;
  }

  // --- dash (abilities set p.dash) ---
  if (p.state === 'dash') {
    const d = p.dash;
    d.t++;
    const hx = moveX(p, level, d.vx);
    if (d.gravity) {
      p.vy = Math.min(P.maxFall, p.vy + P.grav);
      const hy = moveY(p, level, p.vy);
      if (hy === 1) { p.vy = 0; p.grounded = true; } else if (hy === -1) p.vy = 0; else p.grounded = false;
    } else {
      p.vy = 0;
    }
    if (hx || d.t >= d.dur) {
      p.state = 'normal';
      p.vx = d.kind === 'setDash' ? 0 : d.vx * 0.35; // set dashes stop dead (ledges)
      p.dash = null;
    }
    checkPit(world, p);
    return;
  }

  // --- hurt stun: no control, keep physics ---
  let control = true;
  if (p.state === 'hurt') {
    p.hurtT--;
    control = false;
    if (p.hurtT <= 0) p.state = 'normal';
  }
  if (p.state === 'cast') control = false;

  const slashing = p.slash && p.slash.t < p.slash.dur;
  const recover = p.parry.recover > 0;
  tickSwift(world, p, mx);
  const runMax = P.run * st.moveMult * world.mods.speed * swiftMult(p) * (recover ? 0.55 : 1) * (slashing && p.grounded && st.weapon !== 'spear' ? 0.75 : 1);

  // --- climb ---
  if (p.state === 'climb') {
    p.airJumps = airJumpsMax(st);
    if (!touchingVine(level, p)) {
      p.state = 'normal';
      if (my < -0.3) p.vy = -3.0;
    } else {
      p.vy = my * P.climb;
      p.vx = mx * 0.9;
      // the key that climbs also jumps off, but only towards a side
      if (p.buffer > 0 && p.softJump && !mx) p.buffer = 0;
      if (p.buffer > 0) {
        p.buffer = 0;
        p.state = 'normal';
        if (p.softJump) p.vineT = 16;
        p.vy = -P.jumpV * 0.85;
        p.vx = mx * 1.8;
        world.emit('jump', { x: p.x, y: p.y });
      }
      const hx = moveX(p, level, p.vx);
      const hy = moveY(p, level, p.vy);
      if (hy === 1 && my > 0.3) { p.state = 'normal'; p.grounded = true; }
      if (hx) p.vx = 0;
      if (mx) p.facing = mx;
      return;
    }
  }

  // --- slide ---
  if (p.state === 'slide') {
    p.slideT--;
    p.vx *= 0.975;
    const headroom = !bodyOverlapsSolid(level, p, P.h);
    // under a low ceiling you can crawl back out the way you came
    if (!headroom && mx && mx !== p.facing) {
      p.facing = mx;
      p.vx = mx * 1.25;
    }
    if (Math.abs(p.vx) < 1.25) p.vx = p.facing * 1.25;
    if (p.buffer > 0 && headroom && p.grounded) {
      p.state = 'normal';
      p.h = P.h;
      p.buffer = 0;
      p.vy = -P.jumpV * Math.sqrt(st.jumpHeightMult);
      p.grounded = false;
      p.coyote = 0;
      startLeap(world, p);
      if (world.frame - p.downFrame <= WINDOW.rise) p.jumpFrame = p.riseFrame = world.frame; p.riseY = p.y;
      world.emit('jump', { x: p.x, y: p.y });
    } else if ((p.slideT <= 0 || !p.grounded) && headroom) {
      p.state = 'normal';
      p.h = P.h;
    }
  }

  // --- horizontal control ---
  if (p.state === 'normal' || p.state === 'hurt' || p.state === 'cast') {
    let target = control ? mx * runMax : 0;
    let a = p.grounded ? (target ? P.accel : P.decel) : target ? P.airAccel : P.airDecel;
    const push = p.state === 'normal' ? boostTarget(p, mx) : (p.boostT = 0);
    if (push && Math.abs(push) > Math.abs(target)) { target = push; a = 0.6; }
    if (p.wallLock > 0) a *= 0.25;
    if (p.onIce) a *= target ? 0.35 : 0.08;
    if (p.state === 'hurt') a = p.grounded ? 0.2 : 0.02;
    p.vx = approach(p.vx, target, a);
    if (control && mx && !slashing) p.facing = mx;
  }

  // --- vertical: gravity, walls ---
  p.wallSliding = false;
  if (p.grounded && p.state === 'normal' && world.hasKey('galeSheath') && level.tileAt(p.x, p.y - p.h * 0.5) === T.UPDRAFT) {
    p.grounded = false;
    p.vy = -1.5;
  }
  if (!p.grounded) {
    p.vy += P.grav;
    hang(world, p, f);
    if (p.wallDir && control && mx === p.wallDir && p.vy > 0) {
      p.vy = Math.min(p.vy, P.wallSlide);
      p.wallSliding = true;
    }
    p.vy = Math.min(p.vy, P.maxFall);
    // Updrafts: the Gale Sheath rides them up; without it they only slow a fall.
    p.inUpdraft = level.tileAt(p.x, p.y - p.h * 0.5) === T.UPDRAFT || level.tileAt(p.x, p.y - 2) === T.UPDRAFT;
    if (p.inUpdraft && p.state === 'normal') {
      if (world.hasKey('galeSheath')) {
        p.vy = Math.max(-P.updraftMax, p.vy - P.updraft);
        p.springBoost = true;
        p.airJumps = airJumpsMax(st);
      } else p.vy = Math.min(p.vy, 1.6);
    }
    // Feather Fall: hold jump while falling to glide
    p.gliding = false;
    if (f.jumpHeld && p.vy > 1.1 && !p.wallSliding && p.state === 'normal' && st.passives.includes('featherFall')) {
      p.vy = 1.1;
      p.gliding = true;
    }
  }

  // --- jumping ---
  if (p.grounded) p.coyote = P.coyote;
  else if (p.coyote > 0) p.coyote--;
  p.dropHold = f.dropHeld && p.grounded && !mx && p.state === 'normal' && !p.slash ? (p.dropHold || 0) + 1 : 0;
  if (control && p.dropHold === 16 && supportTile(p, level) === T.ONEWAY) {
    p.dropT = 14;
    p.grounded = false;
    p.y += 1;
  } else if (control && p.buffer > 0 && p.state !== 'slide') {
    const st0 = supportTile(p, level);
    if (my > 0.5 && p.grounded && st0 === T.ONEWAY) {
      p.dropT = 14;
      p.grounded = false;
      p.buffer = 0;
      p.y += 1;
    } else if (p.coyote > 0) {
      p.vy = -P.jumpV * Math.sqrt(st.jumpHeightMult);
      p.grounded = false;
      p.coyote = 0;
      p.buffer = 0;
      p.springBoost = false;
      p.jumpFrame = world.frame;
      if (!startVault(world, p)) startLeap(world, p);
      if (my > 0.5 || world.frame - p.downFrame <= WINDOW.rise) p.riseFrame = world.frame; p.riseY = p.y;
      world.emit('jump', { x: p.x, y: p.y });
    } else if (!p.wallDir && p.airJumps > 0 && p.state === 'normal' && p.vy > -2.6 && !p.inUpdraft && airJumpsMax(st) > 0 && !nearFloor(level, p)) {
      // Gale Sheath: a second jump on a gust of wind
      p.airJumps--;
      p.vy = -P.airJumpV * Math.sqrt(st.jumpHeightMult);
      p.buffer = 0;
      p.springBoost = false;
      p.jumpFrame = world.frame;
      p.fallTop = p.y;
      world.emit('airjump', { x: p.x, y: p.y });
    } else if (p.wallDir) {
      const toward = mx === p.wallDir;
      p.vx = -p.wallDir * (toward ? 1.1 : P.wallJumpX);
      p.vy = -P.wallJumpY;
      p.facing = p.wallAway = -p.wallDir;
      p.wallLock = toward ? 7 : P.wallLock;
      p.buffer = 0;
      p.airJumps = airJumpsMax(st);
      p.springBoost = false;
      p.jumpFrame = p.wallJumpFrame = world.frame;
      world.emit('walljump', { x: p.x + p.wallDir * 5, y: p.y - 10, dir: p.wallDir });
    }
  }
  if (control) tickLeap(world, p, f);
  if (!f.jumpHeld && p.vy < -P.cut && !p.springBoost && p.state !== 'hurt') p.vy = -P.cut;
  if (p.vy >= 0) p.springBoost = false;

  // --- move + collide ---
  const wasGrounded = p.grounded;
  const fallV = p.vy;
  const hx = moveX(p, level, p.vx);
  if (hx) {
    if (!p.grounded && control && mx === hx && p.state === 'normal' && p.vy > -2.5 && tryMantle(level, p, hx)) {
      world.emit('mantle', { x: p.x, y: p.y });
      return;
    }
    p.vx = p.boostT = 0;
    p.swift = 0;
  }
  const hy = moveY(p, level, p.vy, p.dropT > 0);
  if (hy === 1) {
    p.vy = 0;
    p.grounded = true;
  } else if (hy === -1) {
    // corner correction: nudge around ceiling corners clipped by a few px
    let fixed = false;
    for (const dx of [2, -2, 4, -4, 5, -5]) {
      const probe = { x: p.x + dx, y: p.y + fallV, w: p.w };
      if (!bodyOverlapsSolid(level, probe, p.h)) {
        p.x += dx;
        p.y += fallV;
        fixed = true;
        break;
      }
    }
    if (!fixed) p.vy = p.leapT = 0;
  } else if (p.vy !== 0) {
    p.grounded = false;
  } else {
    p.grounded = supportTile(p, level, p.dropT > 0) !== -1;
  }
  if (p.grounded && hy !== 1 && supportTile(p, level, p.dropT > 0) === -1) p.grounded = false;

  // landing effects + special ground
  if (p.grounded) {
    const sup = supportTile(p, level, p.dropT > 0);
    if (!wasGrounded) {
      if (fallV > 2.2) {
        world.emit('land', { x: p.x, y: p.y, v: fallV });
        p.landT = 6;
      }
    }
    if (sup === T.SPRING) {
      p.vy = -P.springV;
      p.fallTop = p.y;
      p.grounded = false;
      p.springBoost = true;
      p.coyote = 0;
      world.emit('spring', { x: p.x, y: p.y });
    } else if (sup === T.CRUMBLE) {
      world.touchCrumble(p);
    }
    p.airJumps = airJumpsMax(st);
    if (p.grounded && safeGround(p, level)) {
      p.lastSafe.x = p.x;
      p.lastSafe.y = p.y;
    }
    p.airT = 0;
  } else {
    p.airT++;
  }

  // wall contact (bark only)
  p.wallDir = 0;
  if (!p.grounded && p.state === 'normal') {
    const midY = p.y - p.h * 0.5;
    if (isBark(level, p.x + p.w / 2 + 2, midY) || isBark(level, p.x + p.w / 2 + 2, p.y - 3)) p.wallDir = 1;
    else if (isBark(level, p.x - p.w / 2 - 2, midY) || isBark(level, p.x - p.w / 2 - 2, p.y - 3)) p.wallDir = -1;
  }

  // vines
  // (still holding the jump key: a running jump passes a vine on its way up)
  const past = p.vineT > 0 || (f.upJump && mx && p.vy < -1.5);
  if (p.state === 'normal' && !(past && my < 0) && touchingVine(level, p) && (my < -0.5 || (!p.grounded && my > 0.5))) {
    p.state = 'climb';
    p.vx = 0;
    p.vy = 0;
  }

  // slide
  if (p.state === 'normal' && control && p.grounded && downEdge && Math.abs(p.vx) > 0.9) {
    p.state = 'slide';
    p.slideT = Math.round(P.slideTime * st.dashMult);
    p.h = P.hSlide;
    p.vx = p.facing * Math.max(P.slideSpeed * (0.9 + 0.1 * st.dashMult), Math.abs(p.vx) + 0.6);
    world.emit('slide', { x: p.x, y: p.y, dir: p.facing });
  }

  checkPit(world, p);
}

// A jump pressed just before landing should wait for the ground (buffer),
// not spend the Gale Sheath's air jump.
// Gale Sheath: one mid-air jump; Cloud-walker Geta: two, sheath or not.
function airJumpsMax(st) {
  return st.passives.includes('cloudWalk') ? 2 : st.passives.includes('galeSheath') ? 1 : 0;
}
function nearFloor(level, p) {
  if (p.vy <= 0) return false;
  for (const dx of [-p.w / 2 + 1, p.w / 2 - 1]) {
    for (let d = 2; d <= 12; d += 5) {
      const t = level.tileAt(p.x + dx, p.y + d);
      if (level.solidAt(p.x + dx, p.y + d) || level.plat(t, Math.floor((p.x + dx) / TS))) return true;
    }
  }
  return false;
}

function checkPit(world, p) {
  if (p.y > world.level.pxH + 40) world.pitFall();
}
