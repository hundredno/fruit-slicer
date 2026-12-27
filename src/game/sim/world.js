// The simulation: one World per level attempt. Pure logic (no DOM), fixed
// 60 Hz steps, seeded RNG. Emits events for the renderer and audio.
import { bossIntercept } from './boss23.js';
import { Level, TS, T, spiritState, isSolidTile } from './level.js';
import { createPlayer, updatePlayerMovement, P } from './player.js';
import { createFruit, updateFruit, resetFruitIds } from './fruit.js';
import { startSlash, updateSlash, tickOffHand, shoulder, PERFECT_PARRY_FRAMES, wrapAngle, MOVES, knockDown, WINDOW, CHARGE_FRAMES, BUFFER_FRAMES, X_WINDOW, X_COOLDOWN, FOLLOW } from './combat.js';
import { takeGifts, trackFall, tickDrop, maceMove, maceSlam, startDrop, falling } from './mace.js';
import { swiftMult, BOOST_V, spearInput, spearMove, tickLance, trackSpeed, zapThrough } from './spear.js';
import { useAbility, tickAbilities } from './abilities.js';
import { crackPlate } from './boss.js';
import { damageTaken } from './equipment.js';
import { rollItem, rollDye } from './loot.js';
import { RARITIES } from '../../data/rarity.js';
import { NG_DYE } from '../../data/dyes.js';
import { Camera } from './camera.js';
import { initScroll, stepScroll, resetScroll, toFront } from './autoscroll.js';
import { Rng } from '../../core/rng.js';
import { elementFactor } from '../../data/elements.js';
import { ITEMS } from '../../data/items.js';
import { FRUITS, ACT_DMG_SCALE } from '../../data/fruits.js';
import { FOOD, BUFFS, ORB_IDS } from '../../data/food.js';
import { bodyOverlapsSolid } from './physics.js';
import { updateHazards, initHazards, inWater } from './hazards.js';
import { initPieces, updatePieces, resetPieces, slashPieces, hitPalisade, ECHO_FRAMES } from './setpieces.js';
import { pool as poolAt } from './fruitCore.js';

// Projectiles a parry can't send back: ground waves, flames, pools, strikes.
const NO_REFLECT = new Set(['shockwave', 'flame', 'pool', 'bolt', 'tendril', 'blightwave']);

// Sheathing timings (frames): stand still this long, then the sheathing motion.
const PRESSES = ['jump', 'parry', 'slash', 'swipe', 'special', 'item', 'specialCycle', 'interact'];
export const SHEATH_AFTER = 45, SHEATH_FRAMES = 22;
// Back-flip Slam: slash this soon after a jump (a quick, deliberate follow-up).
export const SLAM_WINDOW = 14;

export const DIFFICULTY = {
  easy: { id: 'easy', name: 'Easy', fruitHp: 0.8, fruitSpeed: 0.95, dmgTaken: 0.6, lanterns: 5, smart: false, desc: 'Fruit hit softer and have less health. 5 lanterns.' },
  normal: { id: 'normal', name: 'Normal', fruitHp: 1, fruitSpeed: 1, dmgTaken: 1, lanterns: 3, smart: false, desc: 'The intended challenge. 3 lanterns.' },
  hard: { id: 'hard', name: 'Hard', fruitHp: 1.2, fruitSpeed: 1.08, dmgTaken: 1.3, lanterns: 2, smart: true, desc: 'Tougher, smarter fruit. 2 lanterns.' },
};

const CHEST_LOOT = {
  wood: { gold: [10, 22], item: 0.55, minRarity: 'common', food: ['sushi_salmon', 'sushi_tuna', 'tamago', 'maki'], foodChance: 0.5, dye: 0.1 },
  iron: { gold: [24, 40], item: 0.85, minRarity: 'uncommon', food: ['ramen', 'unagi', 'dragon_roll', 'smoke_bomb'], foodChance: 0.45, dye: 0.3 },
  gold: { gold: [50, 80], item: 1, minRarity: 'epic', food: ['dragon_roll', 'ramen'], foodChance: 0.3, dye: 0.5 },
};

// New Game+ tuning: elite chance, fruit HP, damage taken, extra rarity roll.
const NG_MODS = ['swift', 'armoured', 'spiked', 'regen', 'golden', 'shielded'];
export function ngTuning(ng = 0) {
  const n = Math.min(4, Math.max(0, ng | 0));
  return { elite: n ? Math.min(0.6, 0.25 + 0.1 * n) : 0, hp: 1 + 0.3 * n, dmg: 1 + 0.15 * n, extraRoll: n > 0 };
}

// player projectiles that belong to a special power (for the slash marks)
const SHOT_POWER = { flameArc: 'flameArc', quake: 'earthsplitter', kunai: 'kunaiFan', tide: 'tidalCut' };

export class World {
  constructor({
    levelData, stats, name = 'RONIN', seed = 1, difficulty = 'normal', viewW = 480, viewH = 270, bars = 1, bossRewards = [],
    aimAssist = false, food = {}, quick = [], foundSecrets = [], keyParts = [], ng = 0, cheat = null, scrollSlow = 1,
  }) {
    this.cheat = cheat || {}; // the test panel: { oneTap, god, noCd, freeze, fly, freeFood }
    resetFruitIds();
    this.level = new Level(levelData);
    this.rng = new Rng(seed);
    this.diff = DIFFICULTY[difficulty] || DIFFICULTY.normal;
    this.ng = ng;
    this.ngT = ngTuning(ng);
    const tune = (levelData.meta && levelData.meta.tune) || null;
    this.actDmg = tune ? tune.dmg : ACT_DMG_SCALE[(levelData.meta && levelData.meta.act) || 1] || 1;
    if (tune) this.diff = { ...this.diff, tune };
    if (ng) this.diff = { ...this.diff, fruitHp: this.diff.fruitHp * this.ngT.hp, dmgTaken: this.diff.dmgTaken * this.ngT.dmg };
    this.frame = 0;
    this.events = [];
    this.fruits = [];
    this.projectiles = [];
    this.pickups = [];
    this.crumbles = new Map();
    this.checkpoints = [];
    this.chests = [];
    this.camera = new Camera(viewW, viewH);
    this.hitstopT = 0;
    this.slowmoT = 0;
    this.slowmoScale = 1;
    this.slashSeq = 0;
    this.combo = { n: 0, t: 0 };
    this.fx = { mirror: 0, dim: 0, vortex: null, embers: [], echoes: [], whirl: null, drum: null, blades: null, timestop: null, awakened: 0, powers: [], off: [], cross: null };
    this.powerSrc = null; // the special power dealing damage right now
    this.blizzard = 0;
    this.state = 'play'; // play | clearing | cleared | dead | escaping | escaped
    this.stateT = 0;
    this.lanterns = this.diff.lanterns;
    this.bars = bars;
    this.bossRewards = bossRewards;
    this.aimAssist = aimAssist;
    this.keyParts = new Set(keyParts);
    this.gifts = new Set(); // a key part picked up on the way (the boots in M-1)
    this.selected = 0;
    this.selectorOpen = false;
    this.lastFrame = null;
    this.food = { ...food };
    this.loot = 'all'; // the dojo: 'gold' (no gear to lose) or 'none'
    this.quick = quick.slice(0, 4);
    this.selItem = 0;
    this.buffs = {};
    this.mods = { dmg: 1, def: 1, speed: 1, aspd: 1, cdr: 1, magnet: false, twin: false, inv: false, regen: 0, bolt: false };
    this.foundSecrets = new Set(foundSecrets);
    this.run = {
      gold: 0, items: [], dyes: {}, food: {}, foodUsed: {}, kills: 0, killsBy: {}, killsEl: {}, perfectParries: 0, perfectCuts: 0, maxCombo: 0,
      damageTaken: 0, deaths: 0, pitFalls: 0, abilities: 0, multiCuts: 0, frames: 0, secrets: [], bossHurt: 0, bossKilled: false,
      rescued: false, rivalSeen: false, chests: 0, orbs: 0, walls: 0,
    };
    const ps = this.level.spawns.find((s) => s.type === 'player') || { x: 2, y: 2 };
    this.start = { x: ps.x * TS + 8, y: (ps.y + 1) * TS };
    this.respawnPoint = { ...this.start };
    this.player = createPlayer(this.start.x, this.start.y, name);
    this.applyStats(stats, true);
    this.merchant = null;
    this.rival = null;
    for (const s of this.level.spawns) {
      const x = s.x * TS + 8, y = (s.y + 1) * TS;
      const def = FRUITS[s.type];
      if (def) {
        let mods = s.mods;
        // New Game+: regular fruit gain elite modifiers
        if (this.ngT.elite && !def.boss && !def.captain && !def.npc && !(mods && mods.length) && this.rng.chance(this.ngT.elite)) mods = [this.rng.pick(NG_MODS)];
        const opts = { mods, glowing: s.glowing };
        const f = this.addFruit(s.type, x, y, opts);
        if (def.pair) {
          const g = this.addFruit(s.type, x + 12, y, { mods: s.mods });
          f.partner = g.id;
          g.partner = f.id;
        }
      } else if (s.type === 'coin') this.pickups.push({ kind: 'coin', x, y: y - 8, vx: 0, vy: 0, w: 6, h: 6, t: 99, value: 1, fixed: true });
      else if (s.type === 'checkpoint') this.checkpoints.push({ x, y, active: false });
      else if (s.type === 'chest') this.chests.push({ id: s.id, tier: s.tier || 'wood', x, y, opened: false, found: this.foundSecrets.has(s.id), openT: 0 });
      else if (s.type === 'merchant') this.merchant = { x, y, rescued: false };
      else if (s.type === 'rival') this.rival = { x, y, seen: false, t: 0, gone: false, cut: s.cut || null };
    }
    this.secretsTotal = this.level.meta.secrets || this.chests.length;
    this.arena = this.level.meta.arena ? { ...this.level.meta.arena, triggered: false } : null;
    this.boss = null;
    this.bossActive = false;
    this.bossIntroT = 0;
    initHazards(this);
    initPieces(this);
    this.camera.follow(this.player, this.level, true);
    initScroll(this, scrollSlow);
  }

  applyStats(stats, initial = false) {
    this.stats = stats;
    const p = this.player;
    const ratio = initial ? 1 : p.hp / p.maxHp;
    p.maxHp = 100 * this.bars;
    p.hp = Math.max(1, Math.round(p.maxHp * ratio));
    const prev = this.ab || {};
    this.ab = {};
    for (const id of stats.actives) this.ab[id] = prev[id] || { cd: 0, max: 1 };
    this.actives = stats.actives.slice();
    if (this.selected >= this.actives.length) this.selected = 0;
    this.keyParts = new Set([...this.keyParts, ...stats.passives.filter((k) => ['flameGuard', 'galeSheath', 'stonebreaker', 'spiritCharm', 'cloudbreaker', 'swiftness'].includes(k)), ...(stats.actives.includes('dashSlice') ? ['dashSlice'] : [])]);
  }

  hasKey(k) {
    return this.stats.passives.includes(k) || this.stats.actives.includes(k) || this.gifts.has(k);
  }

  emit(type, data = {}) {
    this.events.push({ ...data, type, f: this.frame });
    if (this.events.length > 600) this.events.splice(0, this.events.length - 600);
  }
  drainEvents() {
    const e = this.events;
    this.events = [];
    return e;
  }

  timeScale() {
    return this.slowmoT > 0 ? this.slowmoScale : 1;
  }
  slowmo(frames, scale) {
    this.slowmoT = Math.max(this.slowmoT, frames);
    this.slowmoScale = Math.min(this.slowmoT > 0 ? this.slowmoScale : 1, scale);
  }
  hitstop(n) {
    this.hitstopT = Math.max(this.hitstopT, n);
  }

  aimAngle(p) {
    const f = this.lastFrame;
    const { x: sx, y: sy } = shoulder(p);
    if (f && f.aim) return Math.atan2(f.aim.y - sy, f.aim.x - sx);
    if (f && f.aimAngle != null) return f.aimAngle;
    return p.facing > 0 ? 0 : Math.PI;
  }

  // A gear drop; New Game+ rolls twice and keeps the rarer.
  rollGear(opts) {
    opts.road = this.level.meta.path || null;
    const a = rollItem(this.rng, opts);
    if (!this.ngT.extraRoll) return a;
    const b = rollItem(this.rng, opts);
    const r = (id) => (id ? RARITIES.indexOf(ITEMS[id].rarity) : -1);
    return r(b) > r(a) ? b : a;
  }

  addFruit(type, x, y, opts = {}) {
    const f = createFruit(type, x, y, this.diff, opts);
    f.facing = Math.sign(this.player ? this.player.x - x : -1) || -1;
    this.fruits.push(f);
    return f;
  }

  spawnProjectile(pr) {
    pr.dead = false;
    pr.age = 0;
    this.projectiles.push(pr);
    return pr;
  }

  spawnCoins(x, y, n, spread = 1) {
    for (let i = 0; i < n; i++) {
      this.pickups.push({ kind: 'coin', x, y, vx: this.rng.range(-1.6, 1.6) * spread, vy: this.rng.range(-4.2, -2), w: 6, h: 6, t: 0, value: 1 });
    }
  }
  spawnItem(id, x, y, extra = {}) {
    this.pickups.push({ kind: 'item', id, rarity: ITEMS[id].rarity, x, y, vx: this.rng.range(-0.8, 0.8), vy: -4.5, w: 10, h: 10, t: 0, ...extra });
    this.emit('drop', { id, rarity: ITEMS[id].rarity, x, y });
  }
  spawnDye(dye, x, y) {
    this.pickups.push({ kind: 'dye', dye, x, y, vx: this.rng.range(-0.8, 0.8), vy: -4, w: 8, h: 8, t: 0 });
  }
  spawnFood(id, x, y, vx = this.rng.range(-0.8, 0.8)) {
    this.pickups.push({ kind: 'food', id, x, y, vx, vy: -4, w: 8, h: 8, t: 0 });
  }
  spawnOrb(id, x, y) {
    this.pickups.push({ kind: 'orb', id, x, y, vx: 0, vy: -3, w: 10, h: 10, t: 0, float: true });
    this.emit('orbDrop', { id, x, y });
  }

  // ---------- buffs (food + power-ups) ----------
  addBuff(id) {
    const b = BUFFS[id];
    if (!b) return;
    this.buffs[id] = Math.round(b.t * 60);
    this.recomputeMods();
    this.emit('buff', { id, x: this.player.x, y: this.player.y - 26 });
  }
  recomputeMods() {
    const m = { dmg: 1, def: 1, speed: 1, aspd: 1, cdr: 1, magnet: false, twin: false, inv: false, regen: 0 };
    for (const id in this.buffs) {
      const b = BUFFS[id];
      if (b.dmg) m.dmg += b.dmg;
      if (b.def) m.def *= 1 - b.def;
      if (b.speed) m.speed += b.speed;
      if (b.aspd) m.aspd += b.aspd;
      if (b.cdr) m.cdr += b.cdr;
      if (b.magnet) m.magnet = true;
      if (b.twin) m.twin = true;
      if (b.inv) m.inv = true;
      if (b.bolt) m.bolt = true;
      if (b.regen) m.regen += (b.regen * this.player.maxHp) / (b.t * 60);
    }
    this.mods = m;
  }
  tickBuffs() {
    let changed = false;
    for (const id in this.buffs) {
      if (--this.buffs[id] <= 0) {
        delete this.buffs[id];
        changed = true;
        this.emit('buffEnd', { id });
      }
    }
    if (changed) this.recomputeMods();
    if (this.mods.regen > 0 && this.player.state !== 'dead') {
      const p = this.player;
      p.regenAcc = (p.regenAcc || 0) + this.mods.regen;
      if (p.regenAcc >= 1) {
        const n = Math.floor(p.regenAcc);
        p.regenAcc -= n;
        p.hp = Math.min(p.maxHp, p.hp + n);
      }
    }
  }

  useItem(slot) {
    const id = this.quick[slot];
    const p = this.player;
    const def = id && FOOD[id];
    if (!def || !(this.food[id] > 0) || p.state === 'dead' || this.state !== 'play') {
      this.emit('denied', { item: true });
      return false;
    }
    if (def.escape) {
      this.food[id]--;
      this.run.foodUsed[id] = (this.run.foodUsed[id] || 0) + 1;
      this.state = 'escaping';
      this.stateT = 50;
      p.inv = 999;
      this.emit('smoke', { x: p.x, y: p.y });
      return true;
    }
    if (def.heal >= 1 && p.hp >= p.maxHp && !def.buff) {
      this.emit('denied', { item: true });
      return false;
    }
    if (!this.cheat.freeFood) {
      this.food[id]--;
      this.run.foodUsed[id] = (this.run.foodUsed[id] || 0) + 1;
    }
    if (def.heal) this.heal(Math.round(p.maxHp * def.heal));
    if (def.buff) this.addBuff(def.buff);
    this.emit('eat', { id, x: p.x, y: p.y - 20 });
    return true;
  }

  // ---------- cutting combos ----------
  // Input edges the combos are read from: turning round, tapping forward twice.
  trackInputs(p, f) {
    const n = this.frame;
    const dir = Math.abs(f.moveX) > 0.5 ? Math.sign(f.moveX) : 0;
    if (dir && dir !== p.inDir) {
      p.tap2 = p.tapDir === dir && n - p.tapFrame <= WINDOW.taps ? n : -99;
      p.tapDir = dir;
      p.tapFrame = n;
      // a real turn: we were heading the other way until just now
      if (p.heldDir === -dir && p.heldT >= 10 && n - p.heldEnd <= 6) p.turnFrame = n;
      if (p.heldDir !== dir) p.heldT = 0;
      p.heldDir = dir;
    }
    p.inDir = dir;
    if (dir) {
      p.heldT++;
      p.heldEnd = n;
    } else if (n - p.heldEnd > 6) p.heldT = 0;
  }

  // Which combo does this slash finish? The harder input wins when two match.
  //   clean Three-Cut, then S -> slash = Blossom Ender   parry a hit -> slash = Riposte
  //   jump off a wall -> slash = Wall Cut                S -> jump -> slash = Rising Dragon
  //   jump -> slash = Back-flip Slam                     S + slash in the air = Helm Splitter
  //   forward, forward -> slash = Step Cut               turn round -> slash = Swallow Turn
  //   S -> slash on the ground / slide = Low Sweep       slash x3 = Three-Cut (the slash string)
  // Holding slash and letting go is the Moon Cut (see step()).
  // Two swords: parry, slash, slash = Twin Counter; forward x2, slash, slash =
  // Crossing Step; S + slash, slash = Scissor Lift. (Flying X-Slash and Twin
  // Meteor are read in step(), while the move before them still runs.)
  comboMove(p, f) {
    if (this.stats.weapon === 'spear') return spearMove(this, p, f);
    if (f.swipe) return null;
    if (this.stats.weapon === 'mace') return maceMove(this, p, f);
    const n = this.frame;
    const { x: sx, y: sy } = shoulder(p);
    let up; // how far up the slash is aimed, -1 = straight up
    if (f.aim) up = (f.aim.y - sy) / Math.max(1, Math.hypot(f.aim.x - sx, f.aim.y - sy));
    else if (f.aimAngle != null) up = Math.sin(f.aimAngle);
    else up = f.moveY < -0.5 && !f.upJump ? -1 : 0;
    const down = f.moveY > 0.5 || n - p.downFrame <= 12;
    const low = p.state === 'slide' && bodyOverlapsSolid(this.level, p, P.h); // no room to stand
    if (this.stats.second && p.grounded && !low && n - p.lastSlashFrame <= FOLLOW) {
      if (p.lastMove === 'riposte' && p.state === 'normal' && p.lastSlashFrame >= p.parryHitFrame) return 'twincounter';
      if (p.lastMove === 'step' && p.state === 'normal') return 'crossing';
      if (p.lastMove === 'sweep' && !(f.moveY > 0.5)) return 'scissor';
    }
    if ((p.grounded || p.state === 'slide') && down && !low && p.lastMove === 'stab' && n - p.cleanFrame <= WINDOW.blossom) return 'blossom';
    if (p.state === 'normal' && n - p.parryHitFrame <= WINDOW.riposte) return 'riposte';
    if (p.state === 'normal' && !p.grounded && !p.rope) {
      if (n - p.wallJumpFrame <= WINDOW.wall) return 'wall';
      if (n - p.jumpFrame <= SLAM_WINDOW) {
        if (p.riseFrame === p.jumpFrame) return 'rising';
        // only with ground to land on: never flip back and dive into a pit
        if (up > -0.55 && this.slamLandingOk(p)) return 'slam';
      }
      if (f.moveY > 0.5 && up > -0.55 && this.floorBelow(p, [p.x - 4, p.x + 4])) return 'helm';
    }
    if (p.state === 'normal' && p.grounded && !down) {
      // aiming behind you is not a lunge forward
      const aimX = f.aim ? f.aim.x - sx : f.aimAngle != null ? Math.cos(f.aimAngle) : p.tapDir;
      if (n - p.tap2 <= WINDOW.step && p.inDir === p.tapDir && aimX * p.tapDir >= 0) {
        p.facing = p.tapDir;
        return 'step';
      }
      if (n - p.turnFrame <= WINDOW.turn) return 'swallow';
    }
    if ((p.grounded || p.state === 'slide') && (down || p.state === 'slide')) return 'sweep';
    return null;
  }

  // Ground within reach below where the flip comes down (flip drift is ~21 px).
  slamLandingOk(p) {
    return this.floorBelow(p, [p.x - p.facing * 21, p.x - p.facing * 12]);
  }
  floorBelow(p, xs) {
    const L = this.level;
    for (const x of xs) {
      const tx = Math.floor(x / TS);
      let ok = false;
      for (let ty = Math.floor(p.y / TS); ty <= Math.floor(p.y / TS) + 7 && !ok; ty++) {
        const t = L.tile(tx, ty);
        if (isSolidTile(t) || L.plat(t, tx)) ok = true;
      }
      if (!ok) return false;
    }
    return true;
  }

  // Back-flip Slam: flip backwards (untouchable), then drive the sword down.
  startFlip(p) {
    p.state = 'flip';
    p.flip = { phase: 'flip', t: 0, dir: p.facing };
    p.vy = Math.min(p.vy, -2.6);
    p.slash = null;
    p.slashCd = 30;
    p.sheath = 'out';
    p.comboStep = 0;
    p.lastMove = 'slam';
    p.slamKind = 'slam';
    p.twinSlam = false;
    this.emit('flip', { x: p.x, y: p.y, dir: p.facing });
  }

  // Helm Splitter: straight down from the air, through any shield.
  startHelm(p) {
    p.state = 'flip';
    p.flip = { phase: 'dive', t: 0, dir: p.facing };
    p.vx = 0;
    p.vy = 7;
    p.slash = null;
    p.slashCd = 22;
    p.sheath = 'out';
    p.comboStep = 0;
    p.lastMove = 'helm';
    p.twinSlam = false;
    p.slamKind = 'helm';
    this.emit('helm', { x: p.x, y: p.y });
  }

  groundSlam(p) {
    if (p.slamKind === 'drop') return maceSlam(this, p, p.landFall);
    const st = this.stats;
    const helm = p.slamKind === 'helm';
    const twin = !helm && p.twinSlam && st.second;
    const R = helm ? 34 : twin ? 58 : 46;
    const hitSet = new Set();
    let n = 0;
    for (const f of this.fruits) {
      if (f.dead) continue;
      const dx = f.x - p.x;
      const dy = p.y - f.y; // > 0: the fruit stands above our feet
      if (Math.abs(dx) > R + f.r || dy < -18 || dy > 30) continue;
      const crit = this.rng.chance(st.critChance);
      if (helm && f.shield) {
        f.shield = false;
        if (f.boss) f.shieldBack = this.frame + 480;
        this.emit('shieldBreak', { x: f.x + f.facing * f.r, y: f.y - f.r, facing: f.facing });
      }
      const dmg = (st.damage * MOVES[twin ? 'meteor' : p.slamKind].mult + (twin ? twin.damage : 0)) * (crit ? 1.5 : 1);
      hitSet.add(f.id);
      this.damageFruit(f, dmg, {
        el: st.el, crit, player: true, cut: { angle: Math.PI / 2, offset: 0 },
        kb: { angle: dx >= 0 ? -0.9 : -Math.PI + 0.9, power: 2.4 * st.kbMult },
      });
      if (!f.dead && !f.boss && knockDown(this, f, 40, 30)) f.vy = Math.min(f.vy, -3);
      n++;
    }
    // Twin Meteor: an X runs out along the ground both ways
    if (twin) {
      p.twinSlam = false;
      for (const dir of [-1, 1]) this.spawnProjectile({ type: 'xwave', x: p.x + dir * 10, y: p.y - 7, vx: dir * 4.6, vy: 0, r: 8, h: 18, dmg: st.damage * MOVES.meteor.mult, owner: 'player', life: 26, ground: true, pierce: true, el: st.el, hitSet });
    }
    this.emit('groundSlam', { x: p.x, y: p.y, r: R, n, helm, twin: !!twin });
    this.hitstop(n ? 5 : 3);
  }

  // Sheathing: stand still for a moment and the samurai puts the sword away.
  // Moving, jumping, parrying or being hit draws it again.
  updateSheath(p, f) {
    const still = p.state === 'normal' && p.grounded && Math.abs(p.vx) < 0.25 && !p.slash && p.parry.t === 0 && !p.cast
      && !(Math.abs(f.moveX || 0) > 0.3) && !f.jump && !(f.moveY < -0.5);
    if (!still) {
      if (p.sheath === 'in') this.emit('unsheath', { x: p.x, y: p.y - 10 });
      p.sheath = 'out';
      p.idleT = 0;
      p.sheathT = 0;
      return;
    }
    p.idleT = (p.idleT || 0) + 1;
    if ((p.sheath || 'out') === 'out' && p.idleT >= SHEATH_AFTER) {
      p.sheath = 'sheathing';
      p.sheathT = 0;
    } else if (p.sheath === 'sheathing' && ++p.sheathT >= SHEATH_FRAMES) {
      p.sheath = 'in';
      this.emit('sheathed', { x: p.x, y: p.y - 10 });
    }
  }
  // ---------- combo ----------
  addCombo() {
    const c = this.combo;
    c.n++;
    c.t = 120;
    if (c.n > this.run.maxCombo) this.run.maxCombo = c.n;
    if (c.n % 5 === 0) this.emit('combo', { n: c.n });
  }
  comboMult() {
    return Math.min(3, 1 + Math.floor(this.combo.n / 5) * 0.25);
  }
  multiCut(n) {
    this.run.multiCuts++;
    const p = this.player;
    this.emit('multicut', { n, x: p.x, y: p.y - 30 });
    this.slowmo(36, 0.35);
    this.spawnCoins(p.x, p.y - 26, n * n);
  }

  // ---------- damage ----------
  damageFruit(f, raw, opts = {}) {
    if (f.dead) return 0;
    const pool = f.linkTo || f; // twins share one health bar
    if (this.cheat.oneTap && !opts.dot) {
      this.emit('hit', { x: f.x, y: f.y - f.r, dmg: Math.ceil(f.hp), crit: true, perfect: false, el: null, weak: false, id: f.id, draw: false, dot: false, plated: false, r: f.r, power: null });
      this.addCombo();
      this.killFruit(pool, opts);
      return f.maxHp;
    }
    if (f.boss && bossIntercept(this, f, opts)) return 0;
    // a Passionfruit Mage's bubble eats one hit
    if (f.bubble && !opts.dot) {
      f.bubble = 0;
      f.hurtT = 6;
      this.emit('bubblePop', { x: f.x, y: f.y - f.r, r: f.r });
      return 0;
    }
    const st = this.stats;
    if (!opts.dot) raw *= this.mods.dmg;
    let dmg = raw * elementFactor(opts.el, f.def);
    const weak = opts.el && f.def.weak.includes(opts.el);
    if (f.def.armor && raw < f.def.staggerAt) dmg *= 1 - f.def.armor;
    else if (f.def.staggerAt && raw >= f.def.staggerAt && !f.boss) {
      f.state = 'stagger';
      f.t = 24;
      f.attacking = false;
      this.emit('stagger', { x: f.x, y: f.y - f.r });
    }
    if (f.mods.includes('armoured')) dmg *= 0.65;
    // ice shell (Frozen Plum and friends): fire or a heavy blow cracks it
    if (f.iceShell > 0 && !opts.dot) {
      if (opts.el === 'fire' || raw >= 22) f.iceShell = 0;
      else {
        f.iceShell -= raw;
        dmg *= 0.35;
      }
      if (f.iceShell <= 0) {
        f.iceShell = 0;
        this.emit('shellBreak', { x: f.x, y: f.y - f.r, r: f.r });
      }
    }
    if (this.fx.awakened) dmg *= 2.2;
    if (st.flyDmg && f.flying) dmg *= 1 + st.flyDmg;
    if (st.chillDmg && (f.chill > 0 || f.frozen > 0)) dmg *= 1 + st.chillDmg;
    if (st.burnDmg && f.burn) dmg *= 1 + st.burnDmg;
    if (f.plates > 0) {
      if (f.state === 'dizzy' && !opts.dot) crackPlate(this, f);
      dmg *= f.plates > 0 ? 0.25 : 1;
    }
    // the Iron Durian's plate: only a real drop gets through (sim/mace.js dent)
    if (f.iron > 0) dmg *= 0.3;
    dmg = Math.max(1, Math.round(dmg));
    pool.hp -= dmg;
    if (pool !== f) f.hp = pool.hp;
    f.hurtT = 8;
    f.barT = 180;
    f.aggro = true;
    f.lastHit = this.frame;
    if (opts.kb && !f.boss) {
      const m = 7 / f.r;
      f.vx += Math.cos(opts.kb.angle) * opts.kb.power * m;
      f.vy = Math.min(f.vy, -1.4 * m * (opts.kb.power / 1.5));
    }
    if (opts.el === 'fire' && !opts.dot) f.burn = { t: 91, dmg: Math.max(1, Math.round(raw * 0.12)) };
    if (opts.el === 'frost') {
      const edge = st.passives.includes('frostEdge');
      if (edge && f.chill > 0 && !f.boss && this.rng.chance(0.25)) {
        f.frozen = 90;
        this.emit('freeze', { x: f.x, y: f.y - f.r, r: f.r });
      }
      f.chill = edge ? 150 : 90;
    }
    // Thunder Pommel / Storm Call: crits throw lightning
    if (opts.crit && !opts.chain && !opts.dot) {
      if (st.passives.includes('thunderPommel')) {
        let best = null, bd = 80;
        for (const o of this.fruits) {
          if (o === f || o.dead) continue;
          const d = Math.hypot(o.x - f.x, o.y - f.y);
          if (d < bd) { bd = d; best = o; }
        }
        if (best) {
          this.emit('chain', { x0: f.x, y0: f.y - f.r, x1: best.x, y1: best.y - best.r });
          this.damageFruit(best, raw * 0.5, { el: 'shock', chain: true });
        }
      }
      if (st.passives.includes('stormCall') && this.rng.chance(0.3)) {
        this.emit('playerBolt', { x: f.x, y: f.y, top: f.y - 140 });
        this.damageFruit(f, raw * 0.6, { el: 'shock', chain: true });
        if (f.dead) return dmg;
      }
    }
    if (opts.el === 'shock' && !opts.chain) {
      let best = null, bd = 60;
      for (const o of this.fruits) {
        if (o === f || o.dead) continue;
        const d = Math.hypot(o.x - f.x, o.y - f.y);
        if (d < bd) { bd = d; best = o; }
      }
      if (best) {
        this.emit('chain', { x0: f.x, y0: f.y - f.r, x1: best.x, y1: best.y - best.r });
        this.damageFruit(best, raw * 0.35, { el: 'shock', chain: true });
      }
      // shock conducts through water to every fruit standing in it nearby
      if (this.hz.water && inWater(this, f)) {
        for (const o of this.fruits) {
          if (o === f || o === best || o.dead || !inWater(this, o) || Math.abs(o.x - f.x) > 200) continue;
          this.emit('chain', { x0: f.x, y0: f.y - 2, x1: o.x, y1: o.y - 2, water: true });
          this.damageFruit(o, raw * 0.6, { el: 'shock', chain: true });
        }
      }
    }
    this.emit('hit', { x: f.x, y: f.y - f.r, dmg, crit: !!opts.crit, perfect: !!opts.perfect, el: opts.el || null, weak, id: f.id, draw: !!opts.draw, dot: !!opts.dot, plated: f.plates > 0, r: f.r, off: !!opts.off, power: opts.dot || opts.chain ? null : opts.power || this.powerSrc });
    if (!opts.dot) this.addCombo();
    if (pool.hp <= 0) this.killFruit(pool, opts);
    return dmg;
  }

  killFruit(f, opts = {}) {
    f.dead = true;
    f.hp = 0;
    const cut = opts.cut || { angle: this.rng.range(0, Math.PI), offset: 0 };
    // byPlayer + slashKills let the finisher close-up know a Perfect Cut or a
    // triple cut just happened (slashKills counts this kill too).
    // (the fruit's type is `fruit`: a `type` field would overwrite the event's own)
    this.emit('kill', { id: f.id, fruit: f.type, x: f.x, y: f.y - f.r, r: f.r, cutAngle: cut.angle, offset: cut.offset, vx: f.vx, vy: f.vy, facing: f.facing, boss: f.boss, actBoss: !!f.def.actBoss, perfect: !!opts.perfect, shield: f.shield, phase: f.phase, golden: f.mods.includes('golden'), byPlayer: !!opts.slash || !!opts.player, smash: opts.power === 'fallingMountain' || opts.power === 'skyquake' || (this.stats.weapon === 'mace' && (!!opts.slash || !!opts.player || !opts.cut)), slashKills: opts.slash ? opts.slash.kills + 1 : 0, summoned: !!f.summoned });
    this.run.kills++;
    this.run.killsBy[f.type] = (this.run.killsBy[f.type] || 0) + 1;
    const el = opts.el || this.stats.el;
    if (el) this.run.killsEl[f.type + ':' + el] = (this.run.killsEl[f.type + ':' + el] || 0) + 1;
    if (opts.slash) opts.slash.kills++;
    const st = this.stats;
    const [g0, g1] = f.def.gold;
    const goldMult = f.mods.includes('golden') ? 3 : 1;
    if (this.loot !== 'none') this.spawnCoins(f.x, f.y - f.r, Math.round(this.rng.int(g0, g1) * goldMult));
    if (st.passives.includes('vampiric')) this.heal(3);
    if (st.passives.includes('moonSheath')) for (const id in this.ab) this.ab[id].cd = Math.max(0, this.ab[id].cd - 30);
    if (st.killHeal) this.heal(st.killHeal);
    if (f.def.gift && !f.fellOut) { this.addBuff(f.def.gift); this.emit('lychee', { x: f.x, y: f.y - f.r }); }
    if (f.partner) {
      const o = this.fruits.find((x) => x.id === f.partner && !x.dead);
      if (o) o.partnerDead = true;
    }
    if (f.def.deathPool && !f.fellOut) poolAt(this, f.x, f.y - 4, { dmg: 6, r: 12, life: 200, el: 'blight', color: '#9b6bd6', src: f.id });
    if (f.def.splits && !f.fellOut) {
      for (let i = 0; i < 3; i++) {
        const m = this.addFruit(f.def.splits, f.x + (i - 1) * 6, f.y - 2);
        m.vx = (i - 1) * 1.6;
        m.vy = -2.5 - i * 0.3;
        m.aggro = true;
        m.t = 20 + i * 8;
        if (f.summoned) m.summoned = true;
      }
      this.emit('split', { x: f.x, y: f.y - f.r });
    }
    if (f.linkTo) {
      // the other twin: the fight ended with the first
    } else if (f.boss) {
      this.bossDefeated(f);
    } else if (this.loot === 'all') {
      const eliteBonus = f.elite ? 2 : 1;
      if (this.rng.chance(f.def.drop * (1 + st.luck) * eliteBonus)) {
        const id = this.rollGear({ luck: st.luck, minRarity: f.elite ? 'uncommon' : 'common', act: this.level.meta.act || 1 });
        if (id) this.spawnItem(id, f.x, f.y - f.r);
      }
      if (this.rng.chance(0.03 * (1 + st.luck))) this.spawnDye(this.ng && this.rng.chance(0.3) ? NG_DYE : rollDye(this.rng), f.x, f.y - f.r);
      if (f.glowing) this.spawnOrb(this.rng.pick(ORB_IDS), f.x, f.y - f.r);
      else if (this.rng.chance(0.012)) this.spawnFood(this.rng.pick(['sushi_salmon', 'sushi_tuna', 'tamago', 'maki']), f.x, f.y - f.r);
    }
  }

  heal(n) {
    const p = this.player;
    if (p.state === 'dead') return;
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + n);
    if (p.hp > before) this.emit('heal', { x: p.x, y: p.y - 26, n: p.hp - before });
  }

  damagePlayer(raw, opts = {}) {
    const p = this.player;
    if (p.state === 'dead' || p.inv > 0 || p.state === 'mantle' || p.state === 'flip' || this.mods.inv || this.cheat.god) return false;
    const st = this.stats;
    if (opts.el === 'blight' && st.res.blight >= 1) return false;
    // Sun Ward: every 20 s the next hit is parried for you
    if (st.passives.includes('sunWard') && !(p.sunT > 0)) {
      p.sunT = 1200;
      p.inv = 30;
      this.emit('sunWard', { x: p.x, y: p.y - 12 });
      this.emit('parry', { x: p.x + p.facing * 8, y: p.y - 14, perfect: true });
      return false;
    }
    if (st.passives.includes('phantom') && this.rng.chance(0.2)) {
      p.inv = 24;
      this.emit('evade', { x: p.x, y: p.y - 14 });
      return false;
    }
    if (opts.proj && st.passives.includes('dragonScale')) raw *= 0.7;
    if (st.passives.includes('ironbark') && p.ironbarkT <= 0) {
      p.ironbarkT = 600;
      p.inv = 30;
      this.emit('ironbark', { x: p.x, y: p.y - 12 });
      return false;
    }
    const diff = this.diff.dmgTaken * (opts.hazard ? 1 : this.actDmg);
    const dmg = Math.max(1, Math.round(damageTaken(raw, st, { el: opts.el, pierce: opts.pierce, contact: opts.contact, diff }) * this.mods.def));
    p.hp -= dmg;
    this.run.damageTaken += dmg;
    if (this.bossActive) this.run.bossHurt += dmg;
    this.combo.n = 0;
    this.combo.t = 0;
    p.inv = 60;
    this.emit('hurt', { x: p.x, y: p.y - 12, dmg });
    // Crystal Skin: a hit bursts into shards (every 3 s)
    if (st.passives.includes('crystalSkin') && this.frame - (p.crystalT ?? -999) >= 180) {
      p.crystalT = this.frame;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        this.spawnProjectile({ type: 'crystal', x: p.x, y: p.y - 12, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, angle: a, r: 4, dmg: 6 + st.damage * 0.3, owner: 'player', life: 22, pierce: true, passWalls: true, hitSet: new Set() });
      }
      this.emit('crystalBurst', { x: p.x, y: p.y - 12 });
    }
    // Second Wind: once per checkpoint, dropping low heals you
    if (st.passives.includes('secondWind') && !p.secondWindUsed && p.hp > 0 && p.hp < p.maxHp * 0.25) {
      p.secondWindUsed = true;
      this.heal(25);
      this.emit('secondWind', { x: p.x, y: p.y - 20 });
    }
    this.hitstop(4);
    const kbScale = 1 - st.kbResist;
    if (!(st.noFlinch && raw < 12) && kbScale > 0.05 && (p.state === 'normal' || p.state === 'cast') && !opts.noKb) {
      p.state = 'hurt';
      p.cast = null;
      p.hurtT = 12;
      const dir = Math.sign(p.x - (opts.x != null ? opts.x : p.x - p.facing)) || -p.facing;
      // Airborne hits barely push you sideways so a stray spike can't knock
      // you back into a pit you were jumping over.
      const air = !p.grounded;
      p.vx = dir * (air ? 0.8 : 2.6) * kbScale + (air ? p.vx * 0.5 : 0);
      p.vy = air ? Math.min(p.vy, -1.2 * kbScale) : -2.4 * kbScale;
      p.grounded = false;
    }
    if (p.hp <= 0) this.killPlayer();
    return true;
  }

  killPlayer() {
    const p = this.player;
    p.hp = 0;
    p.state = 'dead';
    p.deadT = 0;
    p.slash = null;
    p.cast = null;
    p.dash = null;
    this.run.deaths++;
    this.emit('death', { x: p.x, y: p.y });
    this.slowmo(40, 0.4);
  }

  pitFall() {
    const p = this.player;
    const dmg = this.cheat.god ? 0 : Math.max(5, Math.round(p.maxHp * 0.1));
    p.hp -= dmg;
    this.run.pitFalls++;
    this.emit('pit', { x: p.x, y: p.y, dmg });
    p.x = p.lastSafe.x;
    p.y = p.lastSafe.y;
    p.vx = p.vy = p.boostT = p.rushT = p.swift = p.chargeT = 0;
    p.h = P.h;
    p.state = 'normal';
    p.dash = null;
    p.cast = null;
    if (p.rope) p.rope.held = false;
    p.rope = null;
    p.grounded = true;
    p.inv = 60;
    // the moving edge has gone past the place you jumped from
    if (!this.scroll || !this.scroll.on || this.scroll.over || p.x > this.scroll.edge + 60 || !toFront(this)) this.camera.follow(p, this.level, true);
    if (p.hp <= 0) this.killPlayer();
  }

  // ---------- parry ----------
  parryActive() {
    return this.player.parry.t > 0;
  }
  parryPerfect() {
    const pa = this.player.parry;
    return pa.t > 0 && this.frame - pa.start < PERFECT_PARRY_FRAMES;
  }
  parrySuccess(x, y) {
    const pa = this.player.parry;
    const perfect = this.parryPerfect();
    pa.success = true;
    this.player.parryHitFrame = this.frame;
    pa.t = Math.max(pa.t, 6);
    if (perfect) this.run.perfectParries++;
    this.emit(perfect ? 'perfectParry' : 'parry', { x, y });
    if (this.stats.passives.includes('counterEdge')) this.player.counterT = 60;
    if (this.stats.crystalParry) {
      // Crystal set (6): parries fire shards at the nearest fruit
      const p = this.player;
      for (let i = 0; i < 3; i++) {
        const a = Math.atan2(y - (p.y - 12), x - p.x) + (i - 1) * 0.35;
        this.spawnProjectile({ type: 'crystal', x: p.x, y: p.y - 12, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, angle: a, r: 4, dmg: 5 + this.stats.damage * 0.4, owner: 'player', life: 30, pierce: true, hitSet: new Set() });
      }
    }
    if (perfect && this.stats.passives.includes('wakingGuard')) {
      // Mythical Tsuba: a perfect parry flares fire around the samurai
      const p = this.player;
      this.heal(3);
      this.emit('explode', { x: p.x, y: p.y - 10, small: true });
      for (const f of this.fruits) if (!f.dead && Math.abs(f.x - p.x) < 40 && Math.abs(f.y - p.y) < 40) this.damageFruit(f, 10, { el: 'fire', source: 'guard' });
    }
    this.hitstop(perfect ? 7 : 3);
    if (perfect) this.slowmo(14, 0.4);
    return perfect;
  }

  touchCrumble(p) {
    const ty = Math.round(p.y / TS);
    for (let tx = Math.floor((p.x - p.w / 2) / TS); tx <= Math.floor((p.x + p.w / 2 - 0.01) / TS); tx++) {
      if (this.level.tile(tx, ty) !== T.CRUMBLE) continue;
      const k = tx + ',' + ty;
      if (!this.crumbles.has(k)) {
        this.crumbles.set(k, { tx, ty, state: 'shake', t: 30, tile: T.CRUMBLE });
        this.emit('crumbleShake', { x: tx * TS + 8, y: ty * TS });
      }
    }
  }

  // ---------- props: chests and cracked walls (slash or interact) ----------
  slashProps(s, sx, sy, reach, inArc) {
    if (!s.props) s.props = new Set();
    if (this.pieces.length || this.balls.length) slashPieces(this, s, sx, sy, reach, inArc);
    for (const c of this.chests) {
      if (c.opened || s.props.has(c.id)) continue;
      const cx = c.x, cy = c.y - 6;
      const d = Math.hypot(cx - sx, cy - sy);
      if (d > reach + 6 || !inArc(cx, cy, 8)) continue;
      s.props.add(c.id);
      this.openChest(c);
    }
    // cracked walls: break the whole connected patch; rockfalls need the
    // Stonebreaker (otherwise the blade just clangs off)
    const L = this.level;
    const tx0 = Math.floor((sx - reach) / TS), tx1 = Math.floor((sx + reach) / TS);
    const ty0 = Math.floor((sy - reach) / TS), ty1 = Math.floor((sy + reach) / TS);
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const t = L.tile(tx, ty);
        if (t !== T.CRACKED && t !== T.ROCK && t !== T.PALISADE) continue;
        const cx = tx * TS + 8, cy = ty * TS + 8;
        if (Math.hypot(cx - sx, cy - sy) > reach + 8 || !inArc(cx, cy, 10)) continue;
        if (t === T.PALISADE) hitPalisade(this, s, tx, ty);
        else if (t === T.CRACKED) this.breakWall(tx, ty);
        else if (this.hasKey('stonebreaker')) this.breakWall(tx, ty, T.ROCK);
        else if (!s.props.has('rock')) {
          s.props.add('rock');
          this.emit('rockClang', { x: cx, y: cy });
        }
      }
    }
  }
  breakWall(tx, ty, kind = T.CRACKED) {
    const L = this.level;
    const stack = [[tx, ty]];
    const tiles = [];
    while (stack.length && tiles.length < 60) {
      const [x, y] = stack.pop();
      if (L.tile(x, y) !== kind) continue;
      L.set(x, y, T.EMPTY);
      tiles.push([x, y]);
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    if (tiles.length) {
      if (kind === T.CRACKED) this.run.walls++;
      else this.run.rocks = (this.run.rocks || 0) + 1;
      this.emit(kind === T.ROCK ? 'rockBreak' : 'wallBreak', { tiles, x: tx * TS + 8, y: ty * TS + 8 });
      this.hitstop(kind === T.ROCK ? 5 : 3);
    }
  }
  nearestChest(range = 22) {
    const p = this.player;
    let best = null, bd = range;
    for (const c of this.chests) {
      if (c.opened) continue;
      const d = Math.abs(c.x - p.x);
      if (d < bd && Math.abs(c.y - p.y) < 26) { bd = d; best = c; }
    }
    return best;
  }
  openChest(c) {
    c.opened = true;
    c.openT = 1;
    this.run.chests++;
    const first = !c.found && !this.foundSecrets.has(c.id);
    if (first) this.run.secrets.push(c.id);
    const L = CHEST_LOOT[c.tier] || CHEST_LOOT.wood;
    const out = Math.sign(this.player.x - c.x) || -1;
    const x = c.x, y = c.y - 10;
    if (first) {
      this.spawnCoins(x, y, this.rng.int(L.gold[0], L.gold[1]), 0.8);
      if (this.rng.chance(L.item)) {
        const id = this.rollGear({ luck: this.stats.luck, minRarity: L.minRarity, act: this.level.meta.act || 1 });
        if (id) this.spawnItem(id, x, y, { vx: out * 1.2 });
      }
      if (this.rng.chance(L.foodChance)) this.spawnFood(this.rng.pick(L.food), x, y, out * 1.4);
      if (this.rng.chance(L.dye)) this.spawnDye(rollDye(this.rng), x, y);
    } else {
      this.spawnCoins(x, y, 4, 0.6);
    }
    for (const k of this.pickups) if (k.t === 0 && Math.abs(k.x - x) < 1 && k.kind === 'coin') k.vx = Math.abs(k.vx) * out;
    this.emit('chestOpen', { id: c.id, tier: c.tier, x: c.x, y: c.y, first });
  }

  // The slash to make this step, if any: a press, one buffered from the end of
  // the last slash, or a held slash let go (Moon Cut).
  slashInput(p, f) {
    if (this.stats.weapon === 'spear') return spearInput(this, p, f);
    const canCharge = p.state === 'normal' && !f.swipe;
    if (f.slashHeld && canCharge) {
      p.chargeT++;
      if (p.chargeT > 8) p.idleT = 0; // no sheathing with a cut wound up
      if (p.chargeT === CHARGE_FRAMES) this.emit('charged', { x: p.x, y: p.y - 14 });
    } else {
      const full = p.chargeT >= CHARGE_FRAMES && canCharge && !f.slashHeld && !f.chargeBroken;
      p.chargeT = 0;
      if (full && p.slashCd <= 0) return { ...f, slash: true, moon: true };
    }
    if (p.slashBuf && --p.slashBuf.t <= 0) p.slashBuf = null;
    if (f.slash || f.swipe) {
      p.slashBuf = f.slash && !f.swipe && p.slashCd > 0 && p.slashCd <= BUFFER_FRAMES ? { t: BUFFER_FRAMES + 1, aim: f.aim, aimAngle: f.aimAngle } : null;
      return f;
    }
    if (p.slashBuf && p.slashCd <= 0) {
      const b = p.slashBuf;
      p.slashBuf = null;
      return { ...f, slash: true, aim: b.aim, aimAngle: b.aimAngle };
    }
    return null;
  }

  // ---------- main step ----------
  step(f) {
    this.lastFrame = f;
    this.ticks = (this.ticks || 0) + 1; // real time: hit-stops count too
    if (this.state === 'dead' || this.state === 'escaped') return;
    if (this.hitstopT > 0) {
      this.hitstopT--;
      // a button pressed during the freeze counts as soon as it ends
      const k = this.pressed || (this.pressed = {});
      for (const b of PRESSES) if (f[b]) k[b] = f[b];
      if (f.jump) k.softJump = f.softJump;
      if (f.slash) { k.aim = f.aim; k.aimAngle = f.aimAngle; k.slashTick = this.ticks; }
      return;
    }
    if (this.pressed) {
      f = { ...f, ...(f.slash ? { ...this.pressed, aim: f.aim, aimAngle: f.aimAngle } : this.pressed) };
      this.pressed = null;
    }
    if (this.slowmoT > 0) this.slowmoT--;
    this.frame++;
    this.run.frames++;
    const p = this.player;
    const st = this.stats;
    // timed platforms: lightning platforms tick with the world; spirit
    // bridges exist only for a Spirit Charm bearer, and phase in and out
    this.level.frame = this.frame;
    this.level.spiritOn = this.hasKey('spiritCharm') && spiritState(this.frame) !== 'off';

    // selector + special
    this.selectorOpen = !!f.selector && this.actives.length > 0;
    if (f.specialCycle && this.actives.length) {
      const n = this.actives.length;
      this.selected = (((this.selected + f.specialCycle) % n) + n) % n;
      this.emit('select', { id: this.actives[this.selected] });
    }
    if (f.itemCycle) {
      this.selItem = (((this.selItem + f.itemCycle) % 4) + 4) % 4;
      this.emit('select', { item: this.selItem });
    }
    const live = this.state === 'play' || this.state === 'clearing';
    if (this.cheat.fly && p.state !== 'dead') this.flyStep(p, f);
    if (p.state !== 'dead' && live) {
      // parry
      const pa = p.parry;
      if (pa.t > 0) {
        pa.t--;
        if (pa.t === 0 && !pa.success) {
          pa.recover = 22;
          this.emit('whiff', { x: p.x, y: p.y });
        }
      } else if (pa.recover > 0) pa.recover--;
      if ((f.parry || (f.parryHeld && f.parryRepeat)) && pa.t === 0 && pa.recover === 0 && p.state !== 'mantle') {
        p.parry = { t: st.parryFrames, start: this.frame, recover: 0, success: false };
        this.emit('parryStart', { x: p.x, y: p.y });
      }
      if (f.special && this.actives.length) useAbility(this, this.actives[this.selected], f);
      if (f.item) this.useItem(f.item > 0 ? f.item - 1 : this.selItem);
      // interact (Space / Enter / pad A) or push up next to a chest
      const upEdge = f.moveY < -0.5 && !f.upJump && !this.prevUp;
      this.prevUp = f.moveY < -0.5;
      if (f.interact || upEdge) {
        const c = this.nearestChest();
        if (c && p.state !== 'climb') {
          this.openChest(c);
          if (f.jump) f = { ...f, jump: false }; // the same key: open it, do not hop
        }
      }
      // slash, or a cutting combo (button sequences read from input edges)
      if (p.slashCd > 0) p.slashCd--;
      this.trackInputs(p, f);
      // Two swords: a second slash hard on the heels of the first is the X
      let twoCut = false;
      if (st.second && f.slash && !f.swipe) {
        if (p.state === 'normal' && p.slash && p.slash.move === 'vertical' && (f.slashTick ?? this.ticks) - p.slashTick <= X_WINDOW && this.frame - p.xFrame >= X_COOLDOWN) {
          startSlash(this, p, f, 'xslash');
          p.xFrame = this.frame;
          p.slashBuf = null;
          p.chargeT = 0;
          twoCut = true;
        } else if (p.state === 'flip' && p.slamKind === 'slam' && p.flip.t + (p.flip.phase === 'dive' ? 9 : 0) > 1 && !p.twinSlam) {
          p.twinSlam = true;
          twoCut = true;
          this.emit('twinReady', { x: p.x, y: p.y - 14 });
        }
      }
      const ff = twoCut ? null : this.slashInput(p, f);
      if (ff && p.slashCd <= 0) {
        const f = ff;
        const move = f.moon ? 'moon' : this.comboMove(p, f);
        if (move === 'slam') this.startFlip(p);
        else if (move === 'helm') this.startHelm(p);
        else if (move === 'drop') startDrop(this, p);
        else if (move === 'sweep' && p.state === 'slide') {
          // slide -> slash: sweep along the ground without standing up
          startSlash(this, p, f, 'sweep');
        } else {
          if (p.state === 'slide' && !bodyOverlapsSolid(this.level, p, P.h)) {
            p.state = 'normal';
            p.h = P.h;
          }
          if (p.state === 'normal') {
            startSlash(this, p, f, move);
            if (this.mods.twin && p.slash) this.twinWave(p);
          }
        }
      }
    }
    if (!this.cheat.fly || p.state === 'dead') updatePlayerMovement(this, p, live ? f : { moveX: 0, moveY: 0, jumpHeld: false });
    trackFall(this, p);
    tickLance(this, p, f);
    trackSpeed(this, p);
    if (this.level.meta.path) takeGifts(this, p);
    tickDrop(this, p);
    if (p.slamLanded) {
      p.slamLanded = false;
      this.groundSlam(p);
    }
    this.updateSheath(p, live ? f : {});
    updateSlash(this, p);
    tickOffHand(this);
    tickAbilities(this);
    this.tickBuffs();

    // combo timer
    if (this.combo.t > 0 && --this.combo.t === 0) this.combo.n = 0;

    // fruits (frozen in place while Thousand Cuts stops time)
    const stopped = !!this.fx.timestop || !!this.cheat.freeze;
    if (!stopped) {
      for (const fr of this.fruits) updateFruit(this, fr);
      this.contacts();
    }
    this.updateProjectiles(stopped);
    this.updatePickups();
    this.updateCrumbles();
    updateHazards(this);
    updatePieces(this);
    this.updateCheckpoints();
    this.updateArena();
    this.updateNpcs();
    for (const c of this.chests) if (c.openT > 0 && c.openT < 60) c.openT++;

    if (this.fruits.length > 80) this.fruits = this.fruits.filter((fr) => !fr.dead);
    else if (this.frame % 60 === 0) this.fruits = this.fruits.filter((fr) => !fr.dead);

    this.camera.follow(p, this.level);
    if (this.scroll) stepScroll(this);

    // death / clear / escape transitions
    if (p.state === 'dead' && this.state === 'play') {
      if (p.deadT > 100) {
        this.state = 'dead';
        this.emit('fallen', {});
      }
    }
    if (this.state === 'clearing') {
      this.stateT--;
      if (this.stateT <= 0) {
        this.state = 'cleared';
        this.emit('clear', {});
      }
    }
    if (this.state === 'escaping') {
      this.stateT--;
      if (this.stateT <= 0) {
        this.state = 'escaped';
        this.emit('escaped', {});
      }
    }
  }

  // The test panel's free flight: through anything, wherever you steer.
  flyStep(p, f) {
    const v = 4.5;
    if (Math.abs(f.moveX) > 0.3) { p.x += Math.sign(f.moveX) * v; p.facing = Math.sign(f.moveX); }
    p.y += (f.moveY > 0.4 ? v : 0) - (f.jumpHeld || f.moveY < -0.4 ? v : 0);
    p.x = Math.max(12, Math.min(this.level.pxW - 12, p.x));
    p.y = Math.max(24, Math.min(this.level.pxH, p.y));
    p.vx = p.vy = 0;
    p.state = 'normal';
    p.h = P.h;
    p.flip = p.dash = null;
    p.grounded = false;
    p.airT = 0;
    p.lastSafe = p.lastSafe || { x: p.x, y: p.y };
  }

  twinWave(p) {
    const a = p.slash.angle;
    const { x: sx, y: sy } = shoulder(p);
    this.spawnProjectile({ type: 'wave', x: sx + Math.cos(a) * 10, y: sy + Math.sin(a) * 10, vx: Math.cos(a) * 4.5, vy: Math.sin(a) * 4.5, angle: a, r: 8, dmg: this.stats.damage * 0.6, owner: 'player', pierce: true, el: this.stats.el, life: 45, hitSet: new Set() });
  }

  updateNpcs() {
    const p = this.player;
    const m = this.merchant;
    if (m && !m.rescued && p.state !== 'dead') {
      const near = Math.abs(p.x - m.x) < 150;
      const threats = this.fruits.some((f) => !f.dead && Math.abs(f.x - m.x) < 200 && Math.abs(f.y - m.y) < 120);
      if (near && !threats) {
        m.rescued = true;
        this.run.rescued = true;
        this.emit('rescue', { x: m.x, y: m.y });
      }
    }
    const r = this.rival;
    if (r && !r.gone) {
      if (!r.seen && Math.abs(p.x - r.x) < 150 && p.state !== 'dead') {
        r.seen = true;
        this.run.rivalSeen = true;
        this.emit('rivalSeen', { x: r.x, y: r.y, cut: r.cut });
      }
      if (r.seen) {
        r.t++;
        if (r.t > 170) r.gone = true;
      }
    }
  }

  contacts() {
    const p = this.player;
    if (p.state === 'dead') return;
    const pl = p.x - p.w / 2, pr = p.x + p.w / 2, pt = p.y - p.h, pb = p.y;
    const dashInv = p.state === 'dash';
    for (const f of this.fruits) {
      // frozen or knocked off its feet: harmless to bump into
      if (f.dead || f.frozen > 0 || f.knockT > 0) continue;
      const cx = f.x, cy = f.y - f.r;
      const nx = Math.max(pl, Math.min(cx, pr)), ny = Math.max(pt, Math.min(cy, pb));
      const r = f.r - 1;
      if ((cx - nx) ** 2 + (cy - ny) ** 2 > r * r) continue;
      if (f.contactCd > 0) continue;
      if (this.parryActive()) {
        if (f.attacking) {
          const perfect = this.parrySuccess((cx + p.x) / 2, (cy + p.y - 12) / 2);
          f.state = 'stagger';
          f.attacking = false;
          f.t = perfect ? 90 : 45;
          f.stun = f.boss ? (perfect ? 50 : 25) : perfect ? 90 : 45;
          f.vx = Math.sign(f.x - p.x) * (f.boss ? 1.5 : 3);
          f.vy = f.boss ? -1 : -2.5;
          if (f.shield) {
            f.shield = false;
            if (f.boss) f.shieldBack = this.frame + 480;
            this.emit('shieldBreak', { x: f.x + f.facing * f.r, y: cy, facing: f.facing });
          }
          if (f.plates > 0 && perfect) crackPlate(this, f);
          f.contactCd = 30;
        } else {
          f.vx = Math.sign(f.x - p.x) * 2;
          f.contactCd = 20;
        }
        continue;
      }
      if (this.fx.mirror > 0) {
        f.vx = Math.sign(f.x - p.x) * 2.5;
        f.contactCd = 30;
        this.damageFruit(f, 4);
        continue;
      }
      if (zapThrough(this, p, f)) continue;
      if (p.inv > 0 || dashInv || this.mods.inv) continue;
      let raw = f.attacking ? f.def.charge || f.def.bash || f.def.hopDmg || f.def.dashDmg || f.def.contact : f.def.contact;
      if (f.state === 'hop-air') raw = f.def.hopDmg || raw;
      if (f.state === 'dash' || f.state === 'firedash' || f.state === 'riposte') raw = f.def.dashDmg || raw;
      if (f.state === 'roll') raw = f.def.roll || raw;
      if (f.mods.includes('spiked')) raw *= 1.5;
      if (this.damagePlayer(raw, { x: f.x, contact: true })) {
        f.contactCd = 30;
        if (this.stats.passives.includes('thornward')) this.damageFruit(f, raw * 0.6, { kb: { angle: Math.atan2(cy - p.y, cx - p.x), power: 2 } });
      }
    }
    // a boss's shield grows back after a while
    for (const f of this.fruits) if (f.shieldBack && this.frame > f.shieldBack && !f.dead) { f.shield = true; f.shieldBack = 0; }
  }

  updateProjectiles(stopped = false) {
    const p = this.player;
    const level = this.level;
    for (const pr of this.projectiles) {
      if (pr.dead || (stopped && pr.owner === 'fruit')) continue;
      pr.age++;
      pr.life--;
      if (pr.g) pr.vy += pr.g;
      if (pr.ax) pr.vx += pr.ax;
      if (pr.ay) pr.vy += pr.ay;
      pr.x += pr.vx;
      pr.y += pr.vy;
      if (pr.ground) {
        const below = level.solidAt(pr.x, pr.y + 8);
        const wall = level.solidAt(pr.x + Math.sign(pr.vx) * 4, pr.y);
        if (!below || wall) pr.dead = true;
      } else if (!pr.passWalls && level.solidAt(pr.x, pr.y)) {
        pr.dead = true;
        this.emit('pop', { x: pr.x, y: pr.y, kind: pr.type });
        if (pr.onLand) pr.onLand(this, pr);
      }
      if (pr.life <= 0) pr.dead = true;
      if (pr.dead) continue;
      if (pr.owner === 'fruit') {
        if (p.state === 'dead') continue;
        const h = pr.h || pr.r * 2;
        const hit = pr.x + pr.r > p.x - p.w / 2 && pr.x - pr.r < p.x + p.w / 2 && pr.y + h / 2 > p.y - p.h && pr.y - h / 2 < p.y;
        if (!hit) continue;
        if (!NO_REFLECT.has(pr.type) && (this.parryActive() || this.fx.mirror > 0)) {
          const perfect = this.parryActive() ? this.parrySuccess(pr.x, pr.y) : false;
          const src = this.fruits.find((o) => o.id === pr.src && !o.dead);
          let a = Math.atan2(-pr.vy, -pr.vx);
          if (src) a = Math.atan2(src.y - src.r - pr.y, src.x - pr.x);
          const sp = Math.min(6, Math.hypot(pr.vx, pr.vy) * 1.4 + 1);
          pr.vx = Math.cos(a) * sp;
          pr.vy = Math.sin(a) * sp;
          pr.g = 0;
          pr.ax = 0;
          pr.ay = 0;
          pr.owner = 'player';
          pr.dmg = pr.dmg * (perfect ? 2 : 1.2) + 4;
          pr.hitSet = new Set();
          pr.life = 120;
          pr.reflected = true;
          pr.passWalls = false;
          continue;
        }
        if (this.stats.passives.includes('tenguKasa') && pr.vy > 0.8 && pr.y < p.y - p.h + 4) {
          pr.dead = true;
          this.emit('deflect', { x: pr.x, y: pr.y });
          continue;
        }
        if (p.inv > 0 || p.state === 'dash' || this.mods.inv) continue;
        if (this.damagePlayer(pr.dmg, { x: pr.x, pierce: !!pr.pierce, el: pr.el, proj: true })) pr.dead = !pr.lingers;
      } else {
        for (const f of this.fruits) {
          if (f.dead || pr.hitSet.has(f.id)) continue;
          const cx = f.x, cy = f.y - f.r;
          const h = pr.h ? pr.h / 2 : 0;
          const dy = Math.max(0, Math.abs(cy - pr.y) - h);
          if (Math.hypot(cx - pr.x, dy) > f.r + pr.r) continue;
          pr.hitSet.add(f.id);
          this.damageFruit(f, pr.dmg, { el: pr.el, power: SHOT_POWER[pr.type], cut: { angle: Math.atan2(pr.vy, pr.vx), offset: 0 }, kb: { angle: Math.atan2(pr.vy, pr.vx), power: pr.kbPower || 1.6 } });
          if (!pr.pierce) {
            pr.dead = true;
            break;
          }
        }
      }
    }
    if (this.projectiles.length > 40 || this.frame % 30 === 0) this.projectiles = this.projectiles.filter((pr) => !pr.dead);
  }

  updatePickups() {
    const p = this.player;
    const st = this.stats;
    const level = this.level;
    const magR = this.mods.magnet ? 220 : st.magnet;
    for (const k of this.pickups) {
      if (k.gone) continue;
      k.t++;
      if (!k.fixed) {
        const dx = p.x - k.x, dy = p.y - 10 - k.y;
        const d = Math.hypot(dx, dy);
        const pulls = k.kind === 'coin' || (this.mods.magnet && k.kind !== 'item');
        const magnet = pulls && k.t > 18 && d < magR && p.state !== 'dead';
        if (magnet) {
          k.vx += (dx / d) * 0.6;
          k.vy += (dy / d) * 0.6;
          k.vx *= 0.9;
          k.vy *= 0.9;
          k.x += k.vx;
          k.y += k.vy;
        } else if (k.float) {
          k.vy *= 0.92;
          k.vx *= 0.9;
          k.x += k.vx;
          k.y += k.vy + Math.sin(k.t * 0.08) * 0.15;
          if (k.t > 900) k.gone = true;
        } else {
          k.vy = Math.min(4, k.vy + 0.22);
          k.x += k.vx;
          if (level.solidAt(k.x, k.y)) {
            k.x -= k.vx;
            k.vx *= -0.5;
          }
          k.y += k.vy;
          if (level.solidAt(k.x, k.y + k.h / 2) || (level.tileAt(k.x, k.y + k.h / 2) === T.ONEWAY && k.vy > 0)) {
            k.y = Math.floor((k.y + k.h / 2) / TS) * TS - k.h / 2;
            k.vy = Math.abs(k.vy) > 1.2 ? -k.vy * 0.4 : 0;
            k.vx *= 0.8;
          }
          if (k.y > level.pxH + 30) k.gone = true;
        }
      }
      if (p.state === 'dead') continue;
      const reach = k.kind === 'coin' ? 12 : 14;
      if (k.t > (k.kind === 'coin' ? 10 : 30) || k.fixed) {
        if (Math.abs(p.x - k.x) < reach && Math.abs(p.y - p.h / 2 - k.y) < p.h / 2 + 6) this.collect(k);
      }
    }
    if (this.frame % 30 === 0) this.pickups = this.pickups.filter((k) => !k.gone);
  }

  collect(k) {
    k.gone = true;
    const st = this.stats;
    if (k.kind === 'coin') {
      const v = Math.max(1, Math.round(k.value * this.comboMult() * (1 + st.gold)));
      this.run.gold += v;
      this.emit('coin', { x: k.x, y: k.y, v });
    } else if (k.kind === 'item') {
      this.run.items.push(k.id);
      this.emit('item', { id: k.id, rarity: k.rarity, x: k.x, y: k.y });
    } else if (k.kind === 'dye') {
      this.run.dyes[k.dye] = (this.run.dyes[k.dye] || 0) + 1;
      this.emit('dye', { dye: k.dye, x: k.x, y: k.y });
    } else if (k.kind === 'food') {
      this.run.food[k.id] = (this.run.food[k.id] || 0) + 1;
      this.food[k.id] = (this.food[k.id] || 0) + 1;
      this.emit('foodGet', { id: k.id, x: k.x, y: k.y });
    } else if (k.kind === 'orb') {
      this.run.orbs++;
      this.addBuff(k.id);
    }
  }

  updateCrumbles() {
    for (const [key, c] of this.crumbles) {
      c.t--;
      if (c.state === 'shake' && c.t <= 0) {
        this.level.set(c.tx, c.ty, T.EMPTY);
        c.state = 'gone';
        c.t = 200;
        this.emit('crumble', { x: c.tx * TS + 8, y: c.ty * TS + 8 });
      } else if (c.state === 'gone' && c.t <= 0) {
        const p = this.player;
        const overlap = p.x + p.w / 2 > c.tx * TS && p.x - p.w / 2 < (c.tx + 1) * TS && p.y > c.ty * TS && p.y - p.h < (c.ty + 1) * TS;
        if (overlap) {
          c.t = 30;
        } else {
          this.level.set(c.tx, c.ty, c.tile || T.CRUMBLE);
          this.crumbles.delete(key);
        }
      }
    }
  }

  updateCheckpoints() {
    const p = this.player;
    if (p.state === 'dead') return;
    for (const c of this.checkpoints) {
      if (c.active) continue;
      if (Math.abs(p.x - c.x) < 16 && Math.abs(p.y - c.y) < 32) {
        for (const o of this.checkpoints) o.active = false;
        c.active = true;
        this.respawnPoint = { x: c.x, y: c.y };
        p.secondWindUsed = false;
        this.heal(Math.round(p.maxHp * 0.3));
        this.emit('checkpoint', { x: c.x, y: c.y });
      }
    }
  }

  updateArena() {
    const a = this.arena;
    if (!a) return;
    const p = this.player;
    if (!a.triggered && p.x > a.triggerX * TS && p.state !== 'dead') {
      a.triggered = true;
      for (let ty = a.gateTop; ty <= a.gateBottom; ty++) this.level.set(a.gateX, ty, T.GATE);
      this.camera.bounds = { x0: a.gateX * TS, x1: a.x1 * TS };
      this.boss = this.addFruit(a.boss, a.bossX * TS + 8, a.bossY != null ? a.bossY * TS : Math.max(-30, (a.gateBottom - 16) * TS));
      this.boss.aggro = true;
      this.bossIntroT = a.cutscene ? 9999 : 150;
      this.bossActive = false;
      this.run.bossHurt = 0;
      this.emit('bossIntro', { name: this.boss.def.name, title: this.boss.def.title, x: this.boss.x, cutscene: a.cutscene || null, boss: a.boss });
    }
    if (this.bossIntroT > 0 && --this.bossIntroT === 0) this.bossActive = true;
  }
  // The scene calls this when a boss-intro cutscene ends.
  startBoss() {
    this.bossIntroT = 1;
  }

  bossDefeated(f) {
    this.run.bossKilled = true;
    this.emit('bossDead', { x: f.x, y: f.y - f.r, actBoss: !!f.def.actBoss });
    this.slowmo(100, 0.25);
    this.spawnCoins(f.x, f.y - f.r, 12);
    for (const id of this.bossRewards) this.spawnItem(id, f.x, f.y - f.r - 10, { reward: true });
    const id = this.loot === 'all' && this.rollGear({ luck: this.stats.luck, minRarity: f.def.actBoss ? 'epic' : 'rare', act: this.level.meta.act || 1 });
    if (id) this.spawnItem(id, f.x + 10, f.y - f.r);
    if (this.loot === 'all' && this.ng && f.def.actBoss) this.spawnDye(NG_DYE, f.x - 10, f.y - f.r);
    for (const o of this.fruits) if (o.summoned && !o.dead) this.killFruit(o, {});
    for (const pr of this.projectiles) if (pr.owner === 'fruit') pr.dead = true;
    const a = this.arena;
    for (let ty = a.gateTop; ty <= a.gateBottom; ty++) this.level.set(a.gateX, ty, T.EMPTY);
    this.state = 'clearing';
    this.stateT = 300;
  }

  canRespawn() {
    return this.lanterns > 0;
  }
  respawn() {
    if (this.lanterns <= 0) return false;
    this.lanterns--;
    const p = this.player;
    if (p.rope) p.rope.held = false;
    Object.assign(p, { x: this.respawnPoint.x, y: this.respawnPoint.y, vx: 0, vy: 0, hp: p.maxHp, inv: 90, state: 'normal', h: P.h, slash: null, chargeT: 0, slashBuf: null, boostT: 0, rushT: 0, swift: 0, fast: 0, lance: null, cast: null, dash: null, grounded: true, rope: null, airJumps: 0, flip: null, slamLanded: false, sheath: 'out', idleT: 0, sheathT: 0, fallTop: this.respawnPoint.y, landFall: 0, leapT: 0 });
    p.lastSafe = { ...this.respawnPoint };
    p.parry = { t: 0, recover: 0, start: -99, success: false };
    p.secondWindUsed = false;
    this.projectiles = [];
    this.fx.vortex = null;
    this.fx.powers = [];
    this.fx.mirror = 0;
    this.fx.whirl = null;
    this.fx.echoes = [];
    this.fx.timestop = this.fx.drum = this.fx.blades = null;
    this.fx.awakened = 0;
    this.fx.off = [];
    this.fx.cross = null;
    this.blizzard = 0;
    const a = this.arena;
    if (a && a.triggered && this.boss && !this.boss.dead) {
      this.boss.dead = true;
      for (const o of this.fruits) if (o.summoned) o.dead = true;
      a.triggered = false;
      a.cutscene = null; // the intro plays once per attempt
      this.bossActive = false;
      this.boss = null;
      this.camera.bounds = null;
      for (let ty = a.gateTop; ty <= a.gateBottom; ty++) this.level.set(a.gateX, ty, T.EMPTY);
    }
    resetPieces(this);
    this.state = 'play';
    resetScroll(this);
    this.camera.follow(p, this.level, true);
    this.emit('respawn', { x: p.x, y: p.y });
    return true;
  }

  // What the HUD / touch UI can interact with right now.
  interactTarget() {
    const c = this.nearestChest();
    return c ? { kind: 'chest', x: c.x, y: c.y } : null;
  }

  // Bot perception: only what's on screen, like a human player.
  observe() {
    const cam = this.camera;
    const p = this.player;
    const vis = (x, y) => cam.visible(x, y, 8);
    return {
      frame: this.frame,
      state: this.state,
      player: {
        x: p.x, y: p.y, vx: p.vx, vy: p.vy, w: p.w, h: p.h, hp: p.hp, maxHp: p.maxHp, grounded: p.grounded, facing: p.facing,
        state: p.state, wallDir: p.wallDir, parryReady: p.parry.t === 0 && p.parry.recover === 0, slashReady: p.slashCd <= 0, inv: p.inv,
        airJumps: p.airJumps, inUpdraft: !!p.inUpdraft, rope: p.rope ? this.ropes.indexOf(p.rope) : -1,
        sheath: p.sheath, flip: p.flip ? p.flip.phase : null, jumpAge: this.frame - (p.jumpFrame ?? -99),
        // your own run speed and jump (a player learns these by feel)
        runMax: Math.max(P.run * this.stats.moveMult * this.mods.speed * swiftMult(p), p.boostT > 0 ? BOOST_V : 0), fast: p.fast, charge: p.chargeT, jumpV: P.jumpV * Math.sqrt(this.stats.jumpHeightMult || 1),
        fall: falling(p), landAge: this.frame - p.landFrame, landFall: p.landFall, leapT: p.leapT,
      },
      weapon: this.stats.weapon || 'katana',
      keys: ['dashSlice', 'flameGuard', 'galeSheath', 'stonebreaker', 'spiritCharm', 'cloudbreaker', 'swiftness'].filter((k) => this.hasKey(k)),
      spiritOn: !!this.level.spiritOn,
      bossDir: this.bossActive && this.boss && !this.boss.dead ? Math.sign(this.boss.x - p.x) : 0, // (an arrow points at it when it is off the screen)
      fruits: this.fruits.filter((f) => !f.dead && vis(f.x, f.y - f.r)).map((f) => ({
        id: f.id, type: f.type, x: f.x, y: f.y, r: f.r, hp: f.hp, maxHp: f.maxHp, state: f.state, facing: f.facing,
        attacking: f.attacking, shield: f.shield, boss: f.boss, vx: f.vx, vy: f.vy, stun: f.stun, flying: f.flying,
      })),
      projectiles: this.projectiles.filter((pr) => !pr.dead && vis(pr.x, pr.y)).map((pr) => ({ x: pr.x, y: pr.y, vx: pr.vx, vy: pr.vy, r: pr.r, h: pr.h || 0, owner: pr.owner, type: pr.type })).concat(this.balls.filter((b) => vis(b.x, b.y)).map((b) => ({ x: b.x, y: b.y - b.r, vx: b.vx, vy: b.vy, r: b.r, h: 0, owner: 'fruit', type: 'snowball' }))),
      pickups: this.pickups.filter((k) => !k.gone && k.kind !== 'coin' && vis(k.x, k.y)).map((k) => ({ x: k.x, y: k.y, kind: k.kind })),
      chests: this.chests.filter((c) => !c.opened && vis(c.x, c.y)).map((c) => ({ x: c.x, y: c.y })),
      camera: { x: cam.x, y: cam.y, w: cam.w, h: cam.h },
      actives: this.actives.slice(),
      cooldowns: this.actives.map((id) => this.ab[id].cd),
      selected: this.selected,
      arena: this.arena ? { triggered: this.arena.triggered, x0: this.arena.gateX * TS, bossActive: this.bossActive } : null,
      lanterns: this.lanterns,
      edge: this.scroll && this.scroll.on && !this.scroll.over ? this.scroll.edge : null, // the moving edge of the road
      food: { ...this.food },
      quick: this.quick.slice(),
      hazards: this.hazardView ? this.hazardView() : null,
      echo: Math.max(0, this.level.echoUntil - this.frame),
      pieces: this.pieces.filter((q) => q.kind !== 'faller' && Math.abs(q.x * TS - p.x) < 900).map((q) => ({ kind: q.kind, state: q.state, x: q.x * TS + 8, y: q.y * TS + 8, bx: q.bx, by: q.by, px: q.px, len: q.len, amp: q.amp, period: q.period, phase: q.phase, x1: (q.x1 || 0) * TS })),
      run: { ...this.run, items: this.run.items.length },
    };
  }
}

export { wrapAngle, ECHO_FRAMES };
