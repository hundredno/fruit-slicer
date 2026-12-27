// The spear (M12). Its blows grow with your speed, and left click has two uses:
//   a tap        a thrust, straight and long; a second at once is the Whirl
//   held         the spear is raised and levelled: run, and its point goes
//                through every fruit in the way; let go for one long thrust
//   Lance Rush   forward twice, then hold slash
//   Vault        jump while the spear is levelled
// Also the Boots of Swiftness, the speed boosters on the ground and the
// Lightning Lychee's gift, which work with any weapon.
import { TS } from './level.js';
import { P } from './player.js';
import { MOVES, WINDOW, BUFFER_FRAMES, shoulder, wrapAngle, blockedByShield, clearRun } from './combat.js';
import { breakShield } from './mace.js';
import { bodyOverlapsSolid } from './physics.js';

export const LEVEL_AT = 14; // frames held before the spear is levelled
export const FULL_AT = 44; // ...and fully charged
export const SWIFT_MULT = 0.7, SWIFT_RAMP = 26; // the boots: +70% once you have run this long
export const BOOST_V = 5.4, BOOST_FRAMES = 60;
export const VAULT_V = 7.5;
const RUSH_FRAMES = 46, RUSH_CD = 80, AGAIN = 26; // a levelled spear strikes the same fruit this often
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------- speed ----------
// Standing x0.6, a run x1, with the boots x1.4, at lightning speed x1.9.
const CURVE = [[0, 0.6], [1.9, 1], [3.3, 1.4], [5.1, 1.9], [6.6, 2.1]];
export function speedMult(v) {
  v = Math.abs(v);
  for (let i = 1; i < CURVE.length; i++) {
    const [v1, m1] = CURVE[i], [v0, m0] = CURVE[i - 1];
    if (v <= v1) return m0 + ((m1 - m0) * (v - v0)) / (v1 - v0);
  }
  return CURVE.at(-1)[1];
}
export const RUSHING = 2.6; // from here the rush bonus counts and a full charge breaks shields
export const speedTier = (v) => (v >= 4.6 ? 3 : v >= RUSHING ? 2 : v >= 1.5 ? 1 : 0);
// What a blow is worth now (p.fast forgets slowly: a thrust at the end of a run counts).
export const spearMult = (w, p) => speedMult(p.fast) * (p.fast >= RUSHING ? 1 + w.stats.rush : 1);

// The boots: the longer you run one way, the faster, until a turn or a wall.
export function tickSwift(w, p, mx) {
  if (!w.hasKey('swiftness') || p.state === 'hurt') { p.swift = 0; return; }
  if (!p.grounded) return;
  if (mx && mx === Math.sign(p.vx) && Math.abs(p.vx) > 1.1) p.swift = Math.min(1, p.swift + 1 / SWIFT_RAMP);
  else p.swift = Math.max(0, p.swift - 0.12);
}
export const swiftMult = (p) => 1 + SWIFT_MULT * (p.swift || 0);
// The speed a boost asks for (0: none). Steering against it ends it.
export function boostTarget(p, mx) {
  if (!(p.boostT > 0)) return 0;
  if (mx === -p.boostDir || p.wallDir) { p.boostT = 0; return 0; }
  if (p.grounded) p.boostT--; // off the ground it carries you as far as you fly
  return p.boostDir * BOOST_V;
}
export function boost(p, dir, frames = BOOST_FRAMES) {
  p.boostDir = dir;
  p.boostT = Math.max(p.boostT, frames);
  p.vx = dir * Math.max(BOOST_V, Math.abs(p.vx));
  p.facing = dir;
}

// After every step: how fast we are going, the camera's look ahead, boosters.
export function trackSpeed(w, p) {
  const v = p.state === 'dead' ? 0 : Math.abs(p.vx);
  p.fast = Math.max(v, (p.fast || 0) - 0.14);
  if (p.rushCd > 0) p.rushCd--;
  w.camera.ahead = v > 2.4 ? Math.sign(p.vx) * Math.min(104, (v - 2) * 34) : 0;
  const list = w.boosters || (w.boosters = w.level.spawns.filter((s) => s.type === 'booster').map((s) => ({ x: s.x * TS + 8, y: (s.y + 1) * TS, dir: s.dir || 1, w: (s.w || 2) * 8, lit: 0 })));
  for (const b of list) {
    if (b.lit > 0) b.lit--;
    if (!p.grounded || Math.abs(p.x - b.x) > b.w + 2 || Math.abs(p.y - b.y) > 5 || !['normal', 'slide', 'dash'].includes(p.state)) continue;
    // walking back over it does not turn you round
    if (Math.sign(p.vx) === -b.dir && Math.abs(p.vx) > 0.5) continue;
    if (!b.lit) w.emit('boost', { x: b.x, y: b.y, dir: b.dir });
    b.lit = 24;
    boost(p, b.dir);
  }
}

// ---------- left click ----------
export const levelled = (p) => p.chargeT >= LEVEL_AT;
export const chargeOf = (p) => clamp((p.chargeT - LEVEL_AT) / (FULL_AT - LEVEL_AT), 0, 1);
export const lanceReach = (w, c) => w.stats.reachPx * (1 + 0.5 * c);

// The thrust to make this step, if any. Moving the mouse while holding aims.
export function spearInput(w, p, f) {
  if (f.swipe) f = { ...f, swipe: null, slash: true, aim: null, aimAngle: Math.atan2(f.swipe.y1 - f.swipe.y0, f.swipe.x1 - f.swipe.x0) };
  const c = chargeOf(p), was = levelled(p);
  if (f.slashHeld && p.state === 'normal') {
    p.chargeT++;
    if (p.chargeT > 8) p.idleT = 0;
    if (p.chargeT === LEVEL_AT) w.emit('levelled', { x: p.x, y: p.y - 14 });
    if (p.chargeT === FULL_AT) w.emit('charged', { x: p.x, y: p.y - 14 });
  } else {
    p.chargeT = 0;
    if (was) {
      endLance(w, p);
      if (p.state === 'normal') { p.slashCd = 0; p.slash = null; return { ...f, slash: true, lance: c }; }
    }
  }
  if (p.slashBuf && --p.slashBuf.t <= 0) p.slashBuf = null;
  if (f.slash) {
    p.slashBuf = p.slashCd > 0 && p.slashCd <= BUFFER_FRAMES ? { t: BUFFER_FRAMES + 1, aim: f.aim, aimAngle: f.aimAngle } : null;
    return f;
  }
  if (p.slashBuf && p.slashCd <= 0) {
    const b = p.slashBuf;
    p.slashBuf = null;
    return { ...f, slash: true, aim: b.aim, aimAngle: b.aimAngle };
  }
  return null;
}

// Aiming back over the wall at a fruit it can reach: a plain thrust, or the
// Wall Cut would throw us off the ledge we are climbing to.
const overLedge = (w, p, f) => !!f.aim && (f.aim.x - p.x) * p.wallAway < 0 && w.fruits.some((o) => !o.dead && (o.x - p.x) * p.wallAway < 0 && Math.hypot(o.x - p.x, o.y - p.y) < w.stats.reachPx + o.r + 30);

// Which combo a thrust finishes. Shared ones keep their input.
export function spearMove(w, p, f) {
  const n = w.frame;
  if (f.lance != null) return n - p.vaultFrame <= 70 && !p.grounded ? 'vault' : 'lance';
  const down = f.moveY > 0.5 || n - p.downFrame <= 12;
  if (p.state === 'normal' && n - p.parryHitFrame <= WINDOW.riposte) return 'riposte';
  if (p.state === 'normal' && !p.grounded && !p.rope) return n - p.wallJumpFrame <= WINDOW.wall && !overLedge(w, p, f) ? 'wall' : null;
  if (p.state === 'normal' && p.grounded && !down) {
    const aimX = f.aim ? f.aim.x - p.x : f.aimAngle != null ? Math.cos(f.aimAngle) : p.tapDir;
    if (n - p.tap2 <= WINDOW.step && p.inDir === p.tapDir && aimX * p.tapDir >= 0) { p.facing = p.tapDir; return 'step'; }
    if (n - p.turnFrame <= WINDOW.turn) return 'swallow';
  }
  const low = p.state === 'slide' && bodyOverlapsSolid(w.level, p, P.h);
  if (p.state === 'slide' || (p.grounded && down)) return low || p.state === 'slide' || down ? 'sweep' : null;
  return null;
}

// Where the levelled spear points: forwards, up or down a little with the aim.
export function lanceAngle(w, p) {
  const f = w.lastFrame || {}, s = shoulder(p), base = p.facing > 0 ? 0 : Math.PI;
  let a = null;
  if (f.aim) a = Math.atan2(f.aim.y - s.y, f.aim.x - s.x);
  else if (f.aimAngle != null) a = f.aimAngle;
  if (a == null) return base + (w.frame - p.vaultFrame <= 70 && !p.grounded ? 0.55 * p.facing : 0);
  const d = wrapAngle(a - base);
  return base + (Math.abs(d) > Math.PI / 2 ? 0 : clamp(d, -0.7, 0.7));
}

// The levelled spear at a run: its point goes through whatever it meets.
export function tickLance(w, p, f) {
  if (w.stats.weapon !== 'spear') return;
  // Lance Rush: a Step Cut with slash still held turns into a charge
  if (p.slash && p.slash.move === 'step' && p.slash.t >= 7 && f.slashHeld && p.rushCd <= 0 && p.grounded && clearRun(w, p, p.facing, 60) >= 44) {
    p.rushCd = RUSH_CD + RUSH_FRAMES;
    p.rushT = RUSH_FRAMES;
    p.slash = null;
    p.slashCd = 0;
    p.chargeT = Math.max(p.chargeT, FULL_AT);
    boost(p, p.facing, RUSH_FRAMES);
    w.emit('rush', { x: p.x, y: p.y, dir: p.facing });
  }
  if (p.rushT > 0) {
    p.rushT--;
    // it never carries you off a ledge
    if (!levelled(p) || p.state !== 'normal') p.rushT = 0;
    else if (p.grounded && clearRun(w, p, p.facing, 36) < 30) { p.rushT = p.boostT = 0; p.vx *= 0.3; }
  }
  if (!levelled(p) || p.state !== 'normal' || p.slash) return;
  const c = chargeOf(p), dir = p.facing;
  if (Math.sign(p.vx) !== dir || p.fast < 1.5) return;
  const a = lanceAngle(w, p), s = shoulder(p), L = lanceReach(w, c), ux = Math.cos(a), uy = Math.sin(a);
  const run = p.lance || (p.lance = { kills: 0, move: 'lance', at: new Map() });
  for (const fr of w.fruits) {
    if (fr.dead || w.frame - (run.at.get(fr.id) ?? -99) < AGAIN) continue;
    const dx = fr.x - s.x, dy = fr.y - fr.r - s.y, t = clamp(dx * ux + dy * uy, 0, L);
    if (Math.hypot(dx - ux * t, dy - uy * t) > fr.r + 5) continue;
    run.at.set(fr.id, w.frame);
    if (blockedByShield(fr, p)) {
      if (c < 1 || p.fast < RUSHING) {
        // not fast enough: it turns the point aside
        w.emit('block', { x: fr.x + fr.facing * fr.r, y: fr.y - fr.r, id: fr.id });
        p.vx = -dir * 2.6;
        p.boostT = p.rushT = p.swift = p.chargeT = 0;
        p.inv = Math.max(p.inv, 14);
        endLance(w, p);
        w.hitstop(3);
        return;
      }
      breakShield(w, fr);
    }
    const crit = w.rng.chance(w.stats.critChance);
    p.inv = Math.max(p.inv, fr.boss ? 22 : 14); // you go through with it
    w.damageFruit(fr, w.stats.damage * spearMult(w, p) * MOVES.lance.ride * (0.6 + 0.4 * c) * (crit ? 1.5 : 1), {
      el: w.stats.el, crit, player: true, cut: { angle: a, offset: 0 }, kb: { angle: dir > 0 ? -1 : -Math.PI + 1, power: 1.6 * w.stats.kbMult }, slash: run,
    });
    w.emit('lanceHit', { x: s.x + ux * t, y: s.y + uy * t, angle: a, tier: speedTier(p.fast) });
    w.hitstop(p.fast >= RUSHING ? 2 : 1);
  }
  if (c < 1) return;
  // a full charge also brushes shots aside
  for (const pr of w.projectiles) {
    if (pr.dead || pr.owner !== 'fruit' || pr.type === 'shockwave' || pr.type === 'pool') continue;
    const dx = pr.x - s.x, dy = pr.y - s.y, t = clamp(dx * ux + dy * uy, 0, L);
    if (Math.hypot(dx - ux * t, dy - uy * t) > 9) continue;
    pr.dead = true;
    w.emit('deflect', { x: pr.x, y: pr.y });
  }
}
export function endLance(w, p) {
  if (p.lance && p.lance.kills >= 3) w.multiCut(p.lance.kills);
  p.lance = null;
}

// Vault: plant the spear and go over. True if this jump became one.
export function startVault(w, p) {
  if (w.stats.weapon !== 'spear' || !levelled(p)) return false;
  p.vy = -VAULT_V * Math.sqrt(w.stats.jumpHeightMult || 1);
  p.springBoost = true; // letting go of jump does not cut it short
  p.vaultFrame = w.frame;
  p.leapT = 0;
  p.vx = p.facing * Math.max(2.4, Math.abs(p.vx));
  w.emit('vault', { x: p.x, y: p.y, dir: p.facing });
  return true;
}

// ---------- lightning speed ----------
// Run into a fruit while it lasts, and it is the fruit that gets hurt.
export function zapThrough(w, p, f) {
  if (!w.mods.bolt || Math.abs(p.vx) < 3) return false;
  f.contactCd = 24;
  w.damageFruit(f, w.stats.damage * 0.8, { el: 'shock', kb: { angle: p.vx > 0 ? -0.9 : -Math.PI + 0.9, power: 2.4 } });
  w.emit('zap', { x: f.x, y: f.y - f.r });
  return true;
}
