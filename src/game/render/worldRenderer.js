// Draws the world (backdrop, tiles, fruit, samurai + katana, projectiles,
// pickups, particles) and turns sim events into juice: sounds, slices, shakes,
// flashes, text pops and the custom animation of every special power.
import { pal, elColor, hpColor, dollGear } from '../../core/a11y.js';
import { TS, T, zapState, spiritState } from '../sim/level.js';
import { tileSprites, bakeLevel, backdrop, drawSky } from '../../gfx/tiles.js';
import { lookBackdrop, drawSun, drawMark, tintStrip, drawWeather, collectDecor, drawDecor, drawRide, drawSailArms, drawPieces, drawEcho, drawPalisade, drawDark } from './levelArt.js';
import { drawEdge } from './edgeFx.js';
import { geyserPhase, windActive, ropePoint } from '../sim/hazards.js';
import { FOOD, BUFFS } from '../../data/food.js';
import { npcSprite } from '../../gfx/npcArt.js';
import { fruitSprite, shieldSprite, fleshColor } from '../../gfx/fruitArt.js';
import { splitSprite, shatterSprite } from '../../gfx/slice.js';
import { bakeSamurai, drawSamurai, handOffset, headTop, armourIcon, sayaMouth } from '../../gfx/samurai.js';
import { FLIP_FRAMES } from '../sim/player.js';
import { drawVictim } from './finisher.js';
import { drawSetPowers, setPowerEvent } from './setPowerFx.js';
import { drawSecond, drawX } from './secondSword.js';
import { MOVES, CHARGE_FRAMES, THRUSTS } from '../sim/combat.js';
import { COMBOS } from '../../data/combos.js';
import { bakeKatana, drawKatana, partIcon } from '../../gfx/katanaArt.js';
import { bakeWeapon, maceIcon } from '../../gfx/maceArt.js';
import { spearIcon } from '../../gfx/spearArt.js';
import { spearEvent, holdsSpear, spearShift, drawPoint, drawThrust, drawSpeed, drawBoosters, drawChase } from './spearFx.js';
import { lanceAngle, levelled } from '../sim/spear.js';
import { FRUIT_EXTRAS } from './levelArt.js';
import { heldWeapon, partDef, wording } from '../../data/mace.js';
import { maceEvent, holdsMace, drawCue, drawRing, drawBack, drawHeld, drawIron, drawGifts, drawSwing, drawImpact } from './maceFx.js';
import { Particles, ring, disc } from '../../gfx/particles.js';
import { font } from '../../gfx/font.js';
import { makeCanvas, ctx2d, PixelBuf } from '../../gfx/canvas.js';
import { audio } from '../../core/audio.js';
import { settings, saveSettings } from '../../core/settings.js';
import { comboInput } from '../../data/combos.js';
import { quality } from '../../core/quality.js';
import { FRUITS } from '../../data/fruits.js';
import { ITEMS, ARMOUR_SLOTS } from '../../data/items.js';
import { RARITY } from '../../data/rarity.js';
import { ABILITIES } from '../../data/abilities.js';
import { DYES } from '../../data/dyes.js';

const TIER_I = { low: 0, medium: 1, high: 2 };
const iconCache = new Map();
// The sweep of a slash arc: start angle, span and direction (+1 / -1).
function arcOf(s) {
  const fw = Math.cos(s.angle) >= 0 ? 1 : -1;
  if (s.move === 'vertical') {
    // from overhead, slightly behind, down through the front
    const dir = fw;
    return { a0: s.angle - dir * 1.85, span: 3.1, dir };
  }
  // prompt_4 combos: spins go right round, the uppercut starts at the ankles
  if (s.move === 'swallow' || s.move === 'blossom' || s.move === 'whirl') return { a0: fw > 0 ? Math.PI : 0, span: Math.PI * 1.98, dir: -fw };
  if (s.move === 'rising' || s.move === 'scissor') return { a0: s.angle + fw * 2.1, span: 3.3, dir: -fw };
  if (s.move === 'moon') return { a0: s.angle - fw * 2.1, span: 3.9, dir: fw };
  if (s.move === 'wall') return { a0: s.angle - fw * 1.8, span: 3, dir: fw };
  if (s.move === 'horizontal' || s.move === 'sweep') {
    // behind -> under (the near side of the circle) -> in front
    return { a0: fw > 0 ? Math.PI : 0, span: Math.PI, dir: -fw };
  }
  if (s.move === 'xslash') return { a0: s.angle - fw * 1.35, span: 2.6, dir: fw };
  const span = s.step === 2 ? 2.9 : 2.4;
  const dir = s.dir * fw;
  return { a0: s.angle - (dir * span) / 2, span, dir };
}

export function itemIcon(id, dye, size = 16, weapon = heldWeapon()) {
  const key = id + '|' + (dye || '') + '|' + size + weapon[0];
  let c = iconCache.get(key);
  if (!c) {
    const d = ITEMS[id];
    c = ARMOUR_SLOTS.includes(d.slot) ? armourIcon(id, dye, size) : weapon === 'mace' ? maceIcon(id, dye, size) : weapon === 'spear' ? spearIcon(id, dye, size) : partIcon(id, dye, size);
    iconCache.set(key, c);
  }
  return c;
}

function coinFrames() {
  const frames = [];
  for (const w of [3, 2, 1, 2]) {
    const pb = new PixelBuf(9, 9);
    pb.ellipse(4.5, 4.5, w + 0.5, 3.5, (x, y, dx) => (dx < -0.2 ? '#fff3a0' : '#ffcf4a'));
    pb.outline('#7a4a10');
    frames.push(pb.toCanvas());
  }
  return frames;
}

function shrineSprite(lit) {
  const pb = new PixelBuf(14, 22);
  pb.rect(2, 19, 10, 3, '#6b6f78');
  pb.rect(4, 10, 6, 9, '#8e939c');
  pb.rect(1, 7, 12, 3, '#4a4e57');
  pb.rect(3, 4, 8, 3, '#6b6f78');
  pb.rect(6, 1, 2, 3, '#4a4e57');
  pb.rect(5, 12, 4, 4, lit ? '#ffcf4a' : '#2a2430');
  if (lit) pb.rect(6, 13, 2, 2, '#fff3c0');
  pb.outline('#1a0f14');
  return pb.toCanvas();
}

function signSprite() {
  const pb = new PixelBuf(14, 16);
  pb.rect(6, 6, 2, 10, '#6b4428');
  pb.rect(1, 1, 12, 7, '#b07a48');
  pb.rect(1, 1, 12, 1, '#d8a070');
  pb.rect(3, 3, 8, 1, '#6b4428');
  pb.rect(3, 5, 6, 1, '#6b4428');
  pb.outline('#1a0f14');
  return pb.toCanvas();
}

function oniMask() {
  const pb = new PixelBuf(24, 22);
  pb.ellipse(12, 12, 10, 9, (x, y, dx, dy) => (dy < -0.5 ? '#a8202e' : '#d8343f'));
  pb.rect(5, 9, 5, 3, '#ffcf4a');
  pb.rect(14, 9, 5, 3, '#ffcf4a');
  pb.rect(6, 10, 2, 1, '#1a0f14');
  pb.rect(16, 10, 2, 1, '#1a0f14');
  pb.rect(7, 15, 10, 3, '#1a0f14');
  for (let x = 8; x < 17; x += 2) pb.set(x, 15, '#ffffff');
  pb.line(4, 3, 1, -2, '#efe9df');
  pb.line(5, 3, 2, -2, '#efe9df');
  pb.line(19, 3, 22, -2, '#efe9df');
  pb.line(20, 3, 23, -2, '#efe9df');
  pb.outline('#1a0f14');
  return pb.toCanvas();
}

const CHEST_COL = { wood: ['#9a6a44', '#6b4428', '#c9a26b'], iron: ['#6b6f78', '#3a3e47', '#c9d1db'], gold: ['#f2c230', '#a87a10', '#fff09a'] };
function chestSprite(tier, open) {
  const [b, d, l] = CHEST_COL[tier] || CHEST_COL.wood;
  const pb = new PixelBuf(16, 14);
  if (open) {
    pb.rect(1, 6, 14, 8, b);
    pb.rect(2, 7, 12, 3, '#1a0f14');
    pb.rect(1, 0, 14, 4, b);
    pb.rect(1, 3, 14, 1, d);
    pb.rect(3, 8, 10, 1, '#ffcf4a');
  } else {
    pb.rect(1, 3, 14, 11, b);
    pb.rect(1, 3, 14, 4, l);
    pb.rect(1, 7, 14, 1, d);
    pb.rect(7, 6, 2, 3, '#ffcf4a');
  }
  pb.rect(1, 12, 14, 1, d);
  pb.outline('#1a0f14');
  return pb.toCanvas();
}

function orbSprite(id) {
  const b = BUFFS[id];
  const pb = new PixelBuf(11, 11);
  pb.ellipse(5.5, 5.5, 5, 5, (x, y, dx, dy) => (dx * -0.6 + dy * -0.8 > 0.4 ? '#ffffff' : b.color));
  pb.outline('#1a0f14');
  return pb.toCanvas();
}

function foodSprite(id) {
  const f = FOOD[id];
  const pb = new PixelBuf(10, 9);
  if (id === 'ramen') {
    pb.ellipse(5, 5, 4.5, 3.5, '#c0283a');
    pb.rect(1, 2, 8, 2, f.color);
    pb.rect(3, 0, 1, 3, '#efe9df');
    pb.rect(6, 0, 1, 3, '#efe9df');
  } else if (id === 'smoke_bomb') {
    pb.ellipse(5, 5, 4, 4, '#3a3e47');
    pb.rect(5, 0, 1, 2, '#c9a26b');
    pb.set(6, 0, '#ff7a2e');
  } else if (id === 'maki' || id === 'dragon_roll') {
    pb.ellipse(5, 5, 4, 4, '#1a2a1a');
    pb.ellipse(5, 5, 3, 3, '#f6f2e6');
    pb.ellipse(5, 5, 1.5, 1.5, f.color);
  } else {
    pb.rect(1, 5, 8, 3, '#f6f2e6');
    pb.rect(1, 3, 8, 3, f.color);
    if (id === 'tamago') pb.rect(4, 3, 2, 5, '#1a2a1a');
  }
  pb.outline('#1a0f14');
  return pb.toCanvas();
}

const MOVE_SFX = { swallow: 'sweep', step: 'dash', wall: 'swipe', rising: 'slash3', riposte: 'stab', moon: 'quickDraw', blossom: 'slash3', xslash: 'slash3', scissor: 'slash3', crossing: 'dash', twincounter: 'stab' };

export class WorldRenderer {
  constructor() {
    this.parts = new Particles();
    this.shakeT = 0;
    this.shakeMag = 0;
    this.flashT = 0;
    this.flashMax = 1;
    this.flashColor = '#fff';
    this.banners = [];
    this.titleCard = null;
    this.ghosts = [];
    this.trails = [];
    this.bolts = [];
    this.chains = [];
    this.marks = []; // ground warnings for icicles, lightning and tendrils
    this.strikes = []; // drawn lightning columns
    this.cutFlashes = [];
    this.powerMarks = []; // slash marks left on fruit by special powers
    this.glintT = 0; // light running down the blade
    this.maskT = 0;
    this.springT = new Map();
    this.levelBanner = null;
    this.comboBump = 0;
    this.slamT = 0;
    this.zanshinT = 0;
    this.cracks = [];
    this.time = 0;
    this.coins = coinFrames();
    this.shrineLit = shrineSprite(true);
    this.shrineDark = shrineSprite(false);
    this.sign = signSprite();
    this.mask = oniMask();
    this.ghostAtlas = null;
    this.chestImg = {};
    for (const t of ['wood', 'iron', 'gold']) this.chestImg[t] = [chestSprite(t, false), chestSprite(t, true)];
    this.orbImg = {};
    this.foodImg = {};
  }
  orb(id) {
    return this.orbImg[id] || (this.orbImg[id] = orbSprite(id));
  }
  foodIcon(id) {
    return this.foodImg[id] || (this.foodImg[id] = foodSprite(id));
  }

  setWorld(world, gear) {
    this.world = world;
    this.biome = world.level.meta.biome || 'orchard';
    this.dusk = !!world.level.meta.dusk;
    const look = this.look = world.level.meta.look || null;
    this.baked = bakeLevel(world.level, this.biome, look && ((c) => tintStrip(c, look)));
    this.decor = collectDecor(world.level);
    this.sp = tileSprites();
    this.parts.clear();
    this.powerMarks = [];
    this.glintT = 0;
    this.setGear(gear);
    this.levelBanner = { text: world.level.meta.name || 'Orchard Road', t: 0 };
    this.titleCard = null;
    this.banners = [];
  }

  setGear(gear) {
    this.gear = gear;
    this.samurai = bakeSamurai(...dollGear(gear));
    this.katana = bakeWeapon(gear.weapon, gear.equipped, gear.dyes);
    this.katana2 = gear.second ? bakeKatana(gear.second, gear.dyes2) : null;
    // white silhouette atlas for afterimages
    const a = this.samurai.atlas;
    const c = makeCanvas(a.width, a.height);
    const g = ctx2d(c);
    g.drawImage(a, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    this.ghostAtlas = { ...this.samurai, atlas: c };
    this.shadowA = null;
    this.bladeColor = (ITEMS[gear.equipped.blade] && ITEMS[gear.equipped.blade].colors.s) || '#ffffff';
    this.bladeColor2 = (gear.second && ITEMS[gear.second.blade] && ITEMS[gear.second.blade].colors.s) || '#9fd8ff';
  }

  // The samurai as a dark silhouette (shadow clones), made on first use.
  shadowAtlas() {
    if (!this.shadowA) {
      const a = this.samurai.atlas;
      const c = makeCanvas(a.width, a.height);
      const g = ctx2d(c);
      g.drawImage(a, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = 0.8;
      g.fillStyle = '#4a2f7a';
      g.fillRect(0, 0, c.width, c.height);
      this.shadowA = { ...this.samurai, atlas: c };
    }
    return this.shadowA;
  }

  // A special power's hit: a slash mark in its colour, crossing the fruit.
  powerMark(e) {
    const def = ABILITIES[e.power];
    if (!def) return;
    if (this.powerMarks.length > 23) this.powerMarks.shift();
    const n = this.powerMarks.length;
    this.powerMarks.push({ id: e.id, x: e.x, y: e.y, r: e.r || 8, a: (n % 2 ? 0.7 : -0.7) + (Math.random() - 0.5) * 0.7, color: e.el ? elColor(e.el) : def.color, el: e.el, t: 26 });
  }

  shake(mag, t = 12) {
    if (!settings.shake) return;
    this.shakeMag = Math.max(this.shakeMag, mag);
    this.shakeT = Math.max(this.shakeT, t);
  }
  flash(color = '#fff', t = 6) {
    if (!settings.flashes) return;
    this.flashColor = color;
    this.flashT = t;
    this.flashMax = t;
  }
  // Cutting combos: call out the move; the first time, say how it is done.
  moveName(id, x, y, shown = false) {
    const name = COMBOS.find((c) => c.id === id).name.toUpperCase();
    if (this.demo) return;
    if (!shown) this.parts.text(x, y - 26, name, '#ffcf4a', { life: 40 });
    const seen = (settings.combosSeen || '').split(',');
    if (seen.includes(id)) return;
    saveSettings({ combosSeen: [...seen.filter(Boolean), id].join(',') });
    this.banner('NEW COMBO: ' + name + ' - ' + comboInput(id), '#ffcf4a');
  }

  banner(text, color, rarity = null) {
    this.banners.push({ text, color, rarity, t: 0 });
    if (this.banners.length > 3) this.banners.shift();
  }

  // ---------------- events -> juice ----------------
  handle(events) {
    const P = this.parts;
    const w = this.world;
    for (const e of events) {
      if (spearEvent(this, e) || maceEvent(this, e)) continue;
      switch (e.type) {
        case 'slash':
          audio.play(e.swipe ? 'swipe' : MOVE_SFX[e.move] ? MOVE_SFX[e.move] : e.move === 'stab' ? 'stab' : e.move === 'sweep' ? 'sweep' : e.step === 2 ? 'slash3' : 'slash');
          if (e.quick) {
            // quick draw: the blade leaves the saya in one bright line
            audio.play('quickDraw');
            const f = w.player.facing;
            for (let i = 0; i < 10; i++) P.spawn({ x: e.x + f * (4 + i * 3), y: e.y + 2, vx: f * 0.6, vy: 0, g: 0, life: 8 + (i % 3), size: 1, color: i % 2 ? '#ffffff' : '#fff3c0' });
          }
          if (e.draw && !MOVES[e.move] && w.stats.weapon === 'katana') {
            P.text(e.x, e.y - 14, 'IAI!', '#ffe07a', { life: 30 });
            P.spawn({ type: 'ring', x: e.x, y: e.y, r: 14, size: 2, life: 12, color: '#ffffff', g: 0 });
          }
          if (MOVES[e.move] && e.move !== 'stab' && e.move !== 'thrust') this.moveName(e.move, e.x, e.y);
          this.comboJuice(e);
          break;
        case 'offCut': // the second sword's cut, a moment after the first
          this.powerMarks.push({ id: 0, x: e.x, y: e.y, r: e.r * 0.8, a: e.angle, color: this.bladeColor2, t: 12 });
          break;
        case 'crossCut':
          // Crossing Step: past them already, and the cuts open behind you
          audio.play('quickDraw');
          for (let i = 0; i < 5; i++) this.powerMarks.push({ id: 0, x: e.x0 + ((e.x1 - e.x0) * (i + 0.5)) / 5, y: e.y - 12 + (i % 2 ? 5 : -5), r: 13, a: i % 2 ? 0.8 : -0.8, color: i % 2 ? this.bladeColor : this.bladeColor2, t: 20 });
          if (e.n) { this.shake(3, 8); this.flash('#fff3c0', 3); }
          break;
        case 'twinReady':
          audio.play('cooldown');
          this.glintT = 14;
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: 12, size: 2, life: 10, color: this.bladeColor2, g: 0 });
          break;
        case 'move':
          if (e.id === 'threeCut') {
            audio.play('crit');
            P.text(e.x, e.y - 8, 'THREE-CUT!', '#ff9a4a', { life: 60, big: true, scale: 2 });
            this.flash('#fff3c0', 4);
            this.shake(2, 6);
            this.moveName('stab', e.x, e.y, true);
          }
          break;
        case 'knockdown':
          audio.play('dizzy');
          P.burst(e.x, e.y + 4, 6, { color: '#d8c8a8', speed: 1.2, life: 16, g: 0.05, spread: Math.PI, angle: -Math.PI / 2 });
          if (!e.boss) P.text(e.x, e.y - 12, 'DIZZY', '#ffe07a', { life: 34 });
          break;
        case 'charged':
          audio.play('cooldown');
          audio.play('sheathClick');
          this.glintT = 18;
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: 14, size: 3, life: 12, color: '#fff3c0', g: 0 });
          break;
        case 'helm':
          audio.play('dive');
          this.moveName('helm', e.x, e.y - 20);
          break;
        case 'setPower': case 'setHit': case 'setBoom':
          setPowerEvent(this, e);
          break;
        case 'flip':
          audio.play('flip');
          this.moveName('slam', e.x, e.y - 20);
          P.burst(e.x, e.y, 5, { color: '#ffffff', speed: 1, life: 12, g: 0 });
          break;
        case 'dive':
          audio.play('dive');
          break;
        case 'groundSlam': {
          audio.play('groundSlam');
          this.slamT = 16;
          this.shake(e.n ? 5 : 3, 12);
          if (e.n) this.flash('#fff3c0', 3);
          // a shockwave running out both ways along the ground, and a crack
          for (const d of [-1, 1]) {
            for (let i = 0; i < 9; i++) {
              P.spawn({ x: e.x + d * (4 + i * 4), y: e.y - 1, vx: d * (0.9 + i * 0.12), vy: -0.6 - Math.random() * 1.1, g: 0.12, life: 14 + i, size: 2, color: i % 3 ? '#d8c8a8' : '#ffffff' });
            }
          }
          P.spawn({ type: 'ring', x: e.x, y: e.y - 2, r: e.r * 0.6, size: 2, life: 12, color: '#fff3c0', g: 0 });
          this.cracks.push({ x: e.x + w.player.facing * 6, y: e.y, t: 70 });
          if (e.twin) { this.moveName('meteor', e.x, e.y - 24, true); this.shake(6, 14); this.cracks.push({ x: e.x - w.player.facing * 10, y: e.y, t: 70 }); }
          if (e.n) P.text(e.x, e.y - 34, e.twin ? 'TWIN METEOR!' : e.helm ? 'SPLIT!' : 'SLAM!', '#ff9a4a', { life: 50, big: true, scale: 2 });
          break;
        }
        case 'sheathed':
          audio.play('sheathClick');
          P.spawn({ x: e.x - w.player.facing * 2, y: e.y, vx: 0, vy: -0.2, g: 0, life: 10, size: 1, color: '#ffffff' });
          break;
        case 'unsheath':
          audio.play('unsheath');
          break;
        case 'hit': {
          if (e.power) this.powerMark(e);
          if (e.dot) {
            P.text(e.x + (Math.random() - 0.5) * 8, e.y - 6, e.dmg, '#ffb27a', { life: 30, vy: -0.4 });
            break;
          }
          audio.play(e.crit ? 'crit' : 'hit');
          const cp = pal();
          const col = e.crit ? cp.crit : e.weak && e.el ? elColor(e.el) : cp.dmg;
          P.text(e.x, e.y - 8, e.dmg + (e.weak ? '!' : ''), col, { scale: e.crit ? 2 : 1, life: e.crit ? 46 : 36 });
          if (e.perfect) {
            P.text(e.x, e.y - 22, 'PERFECT', pal().perfect, { life: 40 });
            P.spawn({ type: 'ring', x: e.x, y: e.y, r: 12, size: 3, life: 14, color: '#9ff0ff', g: 0 });
          }
          const fr = w.fruits.find((f) => f.id === e.id);
          const jc = fr ? fleshColor(fr.type) : '#fff';
          P.burst(e.x, e.y, e.crit ? 10 : 5, { color: [jc, '#ffffff'], speed: 2.2, life: 22, g: 0.15 });
          if (e.el) P.burst(e.x, e.y, 6, { color: elColor(e.el), speed: 1.5, life: 20, g: -0.02, type: 'spark' });
          break;
        }
        case 'kill': this.onKill(e); break;
        case 'block':
          audio.play('clang');
          P.burst(e.x, e.y, 8, { color: ['#fff3c0', '#ffffff'], speed: 2.5, life: 14, type: 'spark', g: 0 });
          P.text(e.x, e.y - 10, 'BLOCKED', '#c9d1db', { life: 26 });
          break;
        case 'parryStart':
          P.spawn({ type: 'ring', x: e.x + w.player.facing * 6, y: e.y - 12, r: 6, size: 6, life: 8, color: '#cfe8ff', g: 0 });
          break;
        case 'parry':
        case 'perfectParry': {
          const perfect = e.type === 'perfectParry';
          audio.play(perfect ? 'perfect' : 'parry');
          P.burst(e.x, e.y, perfect ? 18 : 10, { color: ['#ffffff', '#9ff0ff', '#ffe07a'], speed: perfect ? 3.5 : 2.5, life: 16, type: 'spark', g: 0 });
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: perfect ? 22 : 12, size: 2, life: 14, color: '#ffffff', g: 0 });
          if (perfect) {
            P.text(e.x, e.y - 16, 'PERFECT PARRY!', '#9ff0ff', { life: 50, big: true });
            this.flash('#ffffff', 4);
            this.shake(3, 6);
          }
          break;
        }
        case 'whiff': audio.play('whiff'); break;
        case 'hurt':
          audio.play('hurt');
          P.burst(e.x, e.y, 8, { color: ['#ff5b5b', '#ffffff'], speed: 2, life: 18 });
          P.text(e.x, e.y - 14, '-' + e.dmg, pal().hurt, { life: 40 });
          this.shake(4, 10);
          this.flash('#ff2030', 4);
          break;
        case 'pit':
          audio.play('pit');
          P.text(w.player.x, w.player.y - 30, '-' + e.dmg + ' FELL', '#ff9a9a', { life: 50 });
          break;
        case 'edgeStart':
          audio.play('wind');
          break;
        case 'edgeCatch':
          audio.play('hurt');
          this.shake(6, 14);
          this.flash('#2c2a44', 8);
          P.text(w.player.x, w.player.y - 30, '-' + e.dmg + ' TOO SLOW', '#ff9a9a', { life: 60 });
          break;
        case 'edgeBack':
          for (const k of [10, 18]) P.spawn({ type: 'ring', x: e.x, y: e.y - 12, r: k, size: 2, life: 16, color: '#9fd8ff', g: 0 });
          P.burst(e.x, e.y - 12, 12, { color: ['#9fd8ff', '#ffffff'], speed: 2, life: 22, g: 0 });
          break;
        case 'jump':
          audio.play('jump');
          P.burst(e.x, e.y, 4, { color: '#d8c8a8', speed: 0.8, life: 14, g: -0.01, spread: Math.PI, angle: -Math.PI / 2 });
          break;
        case 'walljump':
          audio.play('walljump');
          P.burst(e.x, e.y, 6, { color: '#c9a26b', speed: 1.2, life: 14, g: 0.05 });
          break;
        case 'land':
          audio.play('land');
          P.burst(e.x, e.y - 1, Math.min(10, Math.round(e.v * 1.5)), { color: '#d8c8a8', speed: 1, life: 14, g: -0.01, spread: Math.PI * 0.8, angle: -Math.PI / 2 });
          break;
        case 'slide': audio.play('slide'); break;
        case 'mantle': audio.play('mantle'); break;
        case 'spring': {
          audio.play('spring');
          const k = Math.floor(e.x / TS) + ',' + Math.round(e.y / TS);
          this.springT.set(k, 10);
          P.burst(e.x, e.y, 6, { color: '#ffcf4a', speed: 1.4, life: 14, type: 'spark' });
          break;
        }
        case 'crumbleShake': audio.play('crumble'); break;
        case 'crumble':
          P.burst(e.x, e.y, 8, { color: ['#b07a48', '#6b4428'], speed: 1.4, life: 30, g: 0.2, size: 2 });
          break;
        case 'checkpoint':
          audio.play('checkpoint');
          P.text(e.x, e.y - 34, 'SHRINE LIT', '#ffe07a', { life: 60 });
          P.spawn({ type: 'ring', x: e.x, y: e.y - 12, r: 26, size: 4, life: 24, color: '#ffe07a', g: 0 });
          P.burst(e.x, e.y - 12, 14, { color: ['#ffcf4a', '#fff3c0'], speed: 1.6, life: 30, g: -0.03 });
          break;
        case 'spike': audio.play('spike'); if (e.ring) P.spawn({ type: 'ring', x: e.x, y: e.y, r: 16, size: 2, life: 12, color: '#fff3c0', g: 0 }); break;
        case 'explode':
          audio.play('slam');
          P.burst(e.x, e.y, 16, { color: ['#ffe28a', '#ff8a2a', '#ff3f1e', '#5a4a4a'], speed: 2.6, life: 24, g: 0.05 });
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: 24, size: 3, life: 14, color: '#ffb02e', g: 0 });
          this.shake(3, 8);
          break;
        case 'stance':
          audio.play('mirror');
          P.text(e.x, e.y - 26, 'STANCE', '#9ff0ff', { life: 50, vy: -0.15 });
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: 18, size: 2, life: 20, color: '#9ff0ff', g: 0 });
          break;
        case 'seed': audio.play('seed'); break;
        case 'windup':
        case 'telegraph':
          P.text(e.x, e.y - (e.big ? 34 : 18), '!', '#ffcf4a', { life: 26, vy: -0.2, scale: e.big ? 2 : 1 });
          break;
        case 'charge':
          audio.play('charge');
          P.burst(e.x, e.y, 6, { color: '#d8c8a8', speed: 1, life: 16, g: -0.01 });
          break;
        case 'thud':
          audio.play('slam');
          this.shake(e.boss ? 8 : 5, 14);
          P.burst(e.x, e.y, 10, { color: ['#d8c8a8', '#ffffff'], speed: 2, life: 18 });
          P.text(e.x, e.y - 18, 'DIZZY', '#ffe07a', { life: 40 });
          break;
        case 'slam':
          audio.play('slam');
          this.shake(9, 18);
          P.burst(e.x, e.y, 18, { color: ['#d8c8a8', '#9a6a40'], speed: 2.6, life: 24, spread: Math.PI, angle: -Math.PI / 2, size: 2 });
          break;
        case 'shieldBreak': {
          audio.play('shieldBreak');
          const s = shieldSprite();
          P.addDebris({ img: s, x: e.x, y: e.y, vx: e.facing * 2.5, vy: -3.5, rot: 0, vr: 0.25 * e.facing, ox: s.width / 2, oy: s.height / 2, rad: 6, t: 0 });
          P.text(e.x, e.y - 18, 'SHIELD BROKEN!', '#ffe07a', { life: 50 });
          break;
        }
        case 'stagger':
          audio.play('stagger');
          P.burst(e.x, e.y - 8, 5, { color: '#ffe07a', speed: 1, life: 30, g: -0.02 });
          break;
        case 'multicut': {
          audio.play('multicut', { n: e.n });
          const names = { 3: 'TRIPLE CUT!', 4: 'QUAD CUT!', 5: 'PENTA CUT!' };
          const word = holdsMace(this) ? 'SMASH' : holdsSpear(this) ? 'PIERCE' : 'CUT';
          for (const k in names) names[k] = names[k].replace('CUT', word);
          P.text(e.x, e.y, names[e.n] || e.n + 'x ' + word + '!', '#ffcf4a', { life: 70, big: true, scale: 2 });
          this.flash('#fff3c0', 6);
          break;
        }
        case 'combo':
          audio.play('combo', { n: e.n });
          this.comboBump = 10;
          break;
        case 'coin': audio.play('coin'); break;
        case 'item': {
          const d = partDef(e.id);
          const r = RARITY[d.rarity];
          audio.play(d.rarity === 'legendary' || d.rarity === 'mythical' ? 'legendary' : 'item', { rarity: r.i });
          this.banner(r.name.toUpperCase() + ': ' + d.name.toUpperCase(), r.color, d.rarity);
          if (r.i >= 3) {
            P.burst(w.player.x, w.player.y - 14, 24, { color: [r.color, '#ffffff'], speed: 3, life: 30, type: 'spark', g: 0 });
            P.spawn({ type: 'ring', x: w.player.x, y: w.player.y - 14, r: 30, size: 3, life: 20, color: r.color, g: 0 });
            if (r.i >= 4) this.flash(r.color, 8);
          }
          break;
        }
        case 'drop':
          if (RARITY[e.rarity].i >= 3) P.burst(e.x, e.y, 12, { color: RARITY[e.rarity].color, speed: 2, life: 24, type: 'spark', g: 0 });
          break;
        case 'dye':
          audio.play('item', { rarity: 0 });
          this.banner('DYE: ' + DYES[e.dye].name.toUpperCase(), DYES[e.dye].color);
          break;
        case 'ability': this.onAbility(e); break;
        case 'flameArcFire':
          audio.play('fire');
          P.burst(e.x, e.y, 12, { color: ['#ff7a2e', '#ffe28a', '#ff3f1e'], speed: 2, life: 20, g: -0.05 });
          break;
        case 'echoSlash':
          audio.play('slash3');
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: 30, size: 2, life: 12, color: '#9ff0ff', g: 0 });
          P.burst(e.x, e.y, 10, { color: ['#9ff0ff', '#ffffff'], speed: 2.4, life: 14, type: 'spark', g: 0 });
          break;
        case 'tide':
          P.burst(e.x + e.dir * 12, e.y - 4, 8, { color: ['#bfefff', '#5ad0ff'], speed: 1.8, life: 18, spread: 0.8, angle: e.dir > 0 ? -0.6 : Math.PI + 0.6, g: 0.12 });
          break;
        case 'magma':
          this.shake(6, 12);
          for (let i = 0; i < 2; i++) P.spawn({ type: 'ring', x: e.x, y: e.y, r: 44 + i * 10, size: 3 + i * 2, life: 16 + i * 4, color: i ? '#ffd04a' : '#ff5a1e', g: 0 });
          P.burst(e.x, e.y, 22, { color: ['#ff3f1e', '#ff8a2a', '#ffe28a', '#3a2020'], speed: 3, life: 26, g: 0.1, spread: Math.PI, angle: -Math.PI / 2 });
          break;
        case 'crystalBurst':
          audio.play('freeze');
          P.burst(e.x, e.y, 10, { color: ['#e8fbff', '#9ff0ff', '#b07aff'], speed: 2, life: 16, type: 'spark', g: 0 });
          break;
        case 'secondWind':
          audio.play('heal');
          P.text(e.x, e.y - 10, 'SECOND WIND', '#7dff8a', { life: 60, vy: -0.3 });
          P.spawn({ type: 'ring', x: e.x, y: e.y + 8, r: 22, size: 2, life: 20, color: '#7dff8a', g: 0 });
          break;
        case 'counter':
          P.text(e.x, e.y - 18, 'COUNTER!', '#ffe07a', { life: 36 });
          break;
        case 'quake':
          audio.play('quake');
          this.shake(8, 16);
          P.burst(e.x, e.y, 22, { color: ['#9a6a40', '#6b6f78', '#d8c8a8'], speed: 3, life: 28, spread: Math.PI, angle: -Math.PI / 2, size: 2 });
          break;
        case 'roar':
          audio.play('roar');
          this.shake(10, 20);
          this.maskT = 40;
          for (let i = 0; i < 3; i++) P.spawn({ type: 'ring', x: e.x, y: e.y, r: 90 + i * 12, size: 4 + i * 6, life: 22 + i * 6, color: i % 2 ? '#ffcf4a' : '#ff3f5e', g: 0 });
          this.flash('#ff3f5e', 6);
          break;
        case 'storm': {
          audio.play('thunder');
          this.flash('#ffffff', 10);
          this.shake(8, 16);
          const pts = [];
          const n = Math.max(6, Math.round(Math.abs(e.x1 - e.x0) / 10));
          for (let i = 0; i <= n; i++) pts.push([e.x0 + ((e.x1 - e.x0) * i) / n, e.y + (i === 0 || i === n ? 0 : (Math.random() - 0.5) * 10)]);
          this.bolts.push({ pts, t: 16 });
          for (let i = 0; i < 20; i++) {
            const k = Math.random();
            P.spawn({ type: 'spark', x: e.x0 + (e.x1 - e.x0) * k, y: e.y, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, life: 20, color: i % 2 ? '#ffe95c' : '#ffffff', g: 0 });
          }
          break;
        }
        case 'chain':
          this.chains.push({ ...e, t: 8 });
          break;
        case 'freeze':
          audio.play('clang');
          P.burst(e.x, e.y, 10, { color: ['#cff4ff', '#8fe3ff', '#ffffff'], speed: 1.8, life: 24, size: 2 });
          P.text(e.x, e.y - e.r - 8, 'FROZEN', '#9ff0ff', { life: 40 });
          break;
        case 'denied': audio.play('denied'); break;
        case 'ready': audio.play('cooldown'); break;
        case 'select': audio.play('select'); break;
        case 'ironbark':
          audio.play('clang');
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: 18, size: 6, life: 16, color: '#9fd96a', g: 0 });
          P.text(e.x, e.y - 18, 'IRONBARK', '#9fd96a', { life: 40 });
          break;
        case 'deflect':
          audio.play('clang');
          P.burst(e.x, e.y, 5, { color: '#ffffff', speed: 2, life: 10, type: 'spark', g: 0 });
          break;
        case 'pop':
          if (e.kind === 'boulder') { audio.play('rock'); P.burst(e.x, e.y - 3, 9, { color: ['#a89078', '#6a5648', '#d8c8a8'], speed: 2, life: 22, g: 0.14, size: 2 }); break; }
          P.burst(e.x, e.y, 3, { color: '#fff3c0', speed: 1, life: 8, g: 0 });
          break;
        case 'heal':
          P.text(e.x, e.y, '+' + e.n, pal().heal, { life: 34 });
          break;
        case 'bossIntro':
          audio.play('bossIntro');
          this.titleCard = { name: e.name, title: e.title, t: 0 };
          this.shake(6, 30);
          break;
        case 'bossPhase':
          audio.play('roar');
          this.flash('#ff3030', 10);
          this.shake(8, 20);
          P.text(e.x, e.y - 40, e.text || 'ENRAGED!', '#ff5b5b', { life: 70, big: true, scale: 2 });
          break;
        case 'bossDead':
          this.flash('#ffffff', 16);
          this.shake(14, 30);
          break;
        case 'death':
          audio.play('death');
          for (let i = 0; i < 40; i++) P.spawn({ type: 'petal', x: e.x + (Math.random() - 0.5) * 200, y: e.y - 120 - Math.random() * 80, vx: 0.3 + Math.random() * 0.4, vy: 0.4 + Math.random() * 0.4, g: 0, drag: 1, life: 200, color: i % 2 ? '#f29ac0' : '#ffd0e0', vr: 0.2, important: true });
          break;
        case 'respawn':
          audio.play('checkpoint');
          P.spawn({ type: 'ring', x: e.x, y: e.y - 12, r: 30, size: 2, life: 20, color: '#ffe07a', g: 0 });
          P.text(e.x, e.y - 34, 'LANTERN USED', '#ffe07a', { life: 60 });
          break;
        case 'clear':
          audio.play('fanfare');
          break;
        case 'summon':
          audio.play('roar');
          P.burst(e.x, e.y, 12, { color: ['#ffffff', '#ffe07a'], speed: 2, life: 22, g: 0 });
          break;
        case 'peel':
          audio.play('whiff');
          break;
        case 'plateBreak':
          audio.play('shieldBreak');
          this.shake(8, 16);
          this.flash('#ffe07a', 6);
          P.burst(e.x, e.y, 18, { color: ['#7a2a2a', '#5a1a1e', '#f2c230'], speed: 3, life: 40, g: 0.2, size: 2 });
          P.text(e.x, e.y - 30, e.left > 0 ? 'PLATE CRACKED! ' + e.left + ' LEFT' : 'ARMOUR BROKEN!', '#ffe07a', { life: 60 });
          break;
        case 'split':
          audio.play('pop');
          P.burst(e.x, e.y, 8, { color: ['#b87ae0', '#d8f0a0'], speed: 2, life: 20, g: 0.15 });
          break;
        case 'chestOpen':
          audio.play(e.first ? 'fanfare' : 'coin');
          P.burst(e.x, e.y - 8, 16, { color: ['#ffcf4a', '#fff3a0', '#ffffff'], speed: 2.4, life: 30, g: 0.1, type: 'spark' });
          if (e.first) {
            P.text(e.x, e.y - 30, 'SECRET FOUND!', '#ffe07a', { life: 80, big: true });
            this.banner('Secret found', '#ffe07a');
          }
          break;
        case 'chase':
          audio.play('roar');
          this.shake(4, 20);
          this.banner({ boulder: 'A BOULDER! RUN!', avalanche: 'AVALANCHE! RUN!', ash: 'THE BRIDGE IS FALLING!', lava: 'THE LAVA IS RISING!' }[e.kind] || 'RUN!', '#ff9a4a');
          break;
        case 'chaseEnd':
          if (e.kind === 'ash') break;
          audio.play('quake');
          this.shake(5, 16);
          P.burst(e.x, e.y - 16, 22, { color: e.kind === 'avalanche' ? ['#ffffff', '#c8dcf0'] : ['#8a7868', '#4a3e38'], speed: 3, life: 36, g: 0.2, size: 2 });
          break;
        case 'bell':
          audio.play('gong');
          for (const r of [16, 30]) P.spawn({ type: 'ring', x: e.x, y: e.y, r, size: 2, life: 22, color: '#a8f0ff', g: 0 });
          break;
        case 'rollerGo':
          audio.play('crumble');
          break;
        case 'ballBreak':
          audio.play(e.cut ? 'kill' : 'crumble');
          P.burst(e.x, e.y, 14, { color: e.kind === 'melon' ? ['#e8404a', '#7ac05a', '#ffd0d0'] : ['#a8947c', '#4a3e34'], speed: 2.4, life: 28, g: 0.2, size: 2 });
          break;
        case 'roomShut':
          audio.play('clang');
          this.shake(3, 8);
          this.banner('THE DOORS SHUT', '#ff9a4a');
          break;
        case 'roomOpen':
          audio.play('fanfare');
          this.banner('THE WAY IS OPEN', '#8affa0');
          break;
        case 'rideGo':
          audio.play(e.skin === 'bubble' ? 'pop' : 'sheathClick');
          break;
        case 'palisade':
          audio.play('hit');
          this.shake(1, 4);
          P.burst(e.x, e.y, 8, { color: ['#8a5a34', '#c9a26b'], speed: 2, life: 22, g: 0.2, size: 2 });
          P.text(e.x, e.y - 14, e.n + '/3', '#ffe0a0', { life: 24 });
          break;
        case 'wallBreak':
          audio.play('crumble');
          this.shake(4, 10);
          for (const [tx, ty] of e.tiles) P.burst(tx * TS + 8, ty * TS + 8, 8, { color: ['#6b6f78', '#8e939c', '#4a4e57'], speed: 2.2, life: 40, g: 0.25, size: 2, ground: 1 });
          break;
        case 'buff': {
          const b = BUFFS[e.id];
          audio.play('heal');
          P.text(e.x, e.y, b.name.toUpperCase(), b.color, { life: 60 });
          P.spawn({ type: 'ring', x: e.x, y: e.y + 14, r: 22, size: 2, life: 18, color: b.color, g: 0 });
          break;
        }
        case 'eat':
          audio.play('heal');
          break;
        case 'smoke':
          audio.play('roar');
          for (let i = 0; i < 40; i++) P.spawn({ x: e.x + (Math.random() - 0.5) * 30, y: e.y - Math.random() * 30, vx: (Math.random() - 0.5) * 1.5, vy: -Math.random() * 1.2, g: -0.01, drag: 0.96, life: 50 + Math.random() * 30, color: i % 3 ? '#8a8f99' : '#c9d1db', size: 3, important: true });
          P.text(e.x, e.y - 40, 'SMOKE BOMB!', '#c9d1db', { life: 60 });
          break;
        case 'orbDrop':
          audio.play('ready');
          break;
        case 'foodGet':
          audio.play('item');
          P.text(e.x, e.y - 14, '+' + FOOD[e.id].short, FOOD[e.id].color, { life: 50 });
          break;
        case 'rescue':
          audio.play('fanfare');
          P.text(e.x, e.y - 40, 'MERCHANT RESCUED!', '#ffe07a', { life: 90, big: true });
          break;
        case 'rivalSeen':
          audio.play('bossIntro');
          break;
        case 'collapseShake':
        case 'collapse':
          audio.play('crumble');
          if (e.type === 'collapse') for (const [tx, ty] of e.tiles) P.burst(tx * TS + 8, ty * TS + 8, 3, { color: ['#58627e', '#3e4660'], speed: 1.2, life: 30, g: 0.25, size: 2 });
          break;
        case 'geyser':
          audio.play('spring');
          break;
        case 'steam':
          P.spawn({ x: e.x + (Math.random() - 0.5) * 6, y: e.y - 2, vx: 0, vy: -0.8, g: -0.01, life: 24, color: '#d8c8c8', size: 2 });
          break;
        case 'lava':
          audio.play('pit');
          P.burst(e.x, e.y, 20, { color: ['#ff8a2a', '#ffe28a', '#a8240e'], speed: 3, life: 30, g: 0.2 });
          P.text(e.x, e.y - 30, 'TOO HOT!', '#ff8a2a', { life: 50 });
          this.flash('#ff5a1a', 8);
          break;
        case 'sizzle':
          P.burst(e.x, e.y, 10, { color: ['#ff8a2a', '#3a3a3a'], speed: 1.6, life: 30, g: -0.05 });
          break;
        case 'ember':
          P.spawn({ x: e.x + (Math.random() - 0.5) * 8, y: e.y, vx: 0, vy: -0.9, g: -0.01, life: 20, color: '#ffb02e' });
          break;
        case 'ignite':
          if (Math.random() < 0.5) audio.play('flame');
          break;
        case 'burnt':
          P.burst(e.x, e.y, 6, { color: ['#3a3a3a', '#5a5050', '#ff7a2e'], speed: 1.2, life: 30, g: -0.03 });
          break;
        case 'freezeWater':
          audio.play('freeze');
          P.burst(e.x, e.y, 10, { color: ['#e8fbff', '#a8e0f8'], speed: 1.6, life: 24, g: 0 });
          break;
        case 'thaw':
          P.burst(e.x, e.y, 4, { color: ['#a8e0f8'], speed: 1, life: 16, g: 0.1 });
          break;
        case 'blight':
          P.text(e.x, e.y - 12, 'BLIGHT', '#a06ac0', { life: 30 });
          break;
        // ---------- Acts 4-6 ----------
        case 'icicleWarn': this.marks.push({ kind: 'icicle', x: e.x, y: e.y, t: e.t || 40 }); break;
        case 'boltWarn': this.marks.push({ kind: 'bolt', x: e.x, y: e.y, t: e.t || 40 }); audio.play('zap'); break;
        case 'tendrilWarn': this.marks.push({ kind: 'tendril', x: e.x, y: e.y, t: e.t || 40 }); break;
        case 'thunderStrike':
          audio.play('thunder');
          this.shake(5, 10);
          this.flash('#fff6c0', 3);
          break;
        case 'playerBolt':
          audio.play('thunder');
          this.bolts.push({ t: 10, pts: jag(e.x, e.top, e.x, e.y - 4) });
          P.burst(e.x, e.y - 4, 8, { color: ['#ffe95c', '#ffffff'], speed: 2, life: 14 });
          break;
        case 'throw': audio.play('swipe'); break;
        case 'bubble':
          audio.play('bubble');
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: 10, size: 4, life: 14, color: '#ff9ef0', g: 0 });
          break;
        case 'bubblePop':
          audio.play('bubblePop');
          P.burst(e.x, e.y, 10, { color: ['#ff9ef0', '#ffffff', '#c08aff'], speed: 1.8, life: 16 });
          P.text(e.x, e.y - e.r - 6, 'POP', '#ff9ef0', { life: 30 });
          break;
        case 'shellBreak':
          audio.play('shatter');
          this.shake(3, 8);
          P.burst(e.x, e.y, 14, { color: ['#e8fbff', '#9fdcff', '#ffffff'], speed: 2.4, life: 26, g: 0.2, size: 2 });
          P.text(e.x, e.y - e.r - 8, 'SHELL BROKEN', '#9fdcff', { life: 50 });
          break;
        case 'frostNova':
          audio.play('freeze');
          this.shake(4, 10);
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: 60, size: 6, life: 18, color: '#cff4ff', g: 0 });
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: 44, size: 4, life: 14, color: '#ffffff', g: 0 });
          P.burst(e.x, e.y, 24, { color: ['#e8fbff', '#9fdcff', '#ffffff'], speed: 3, life: 26, size: 2 });
          break;
        case 'spiritBlades':
          audio.play('petals');
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: 26, size: 4, life: 14, color: '#9fe8ff', g: 0 });
          break;
        case 'solarFlare':
          audio.play('fanfare');
          this.flash('#ffe28a', 14);
          this.shake(5, 14);
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: 140, size: 8, life: 24, color: '#ffd04a', g: 0 });
          break;
        case 'sunWard':
          audio.play('perfect');
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: 18, size: 6, life: 16, color: '#ffd04a', g: 0 });
          P.text(e.x, e.y - 14, 'SUN WARD', '#ffd04a', { life: 40 });
          break;
        case 'evade':
          audio.play('shadow');
          P.text(e.x, e.y - 10, 'PHANTOM', '#9fe8ff', { life: 36 });
          this.ghosts.push({ x: w.player.x, y: w.player.y, facing: w.player.facing, t: 18, color: '#9fe8ff' });
          break;
        case 'timestop':
          audio.play('timestop');
          this.flash('#ffffff', 10);
          break;
        case 'timeResume':
          audio.play('slash3');
          this.shake(8, 16);
          break;
        case 'cutFlash':
          audio.play(e.n % 2 ? 'slash' : 'swipe');
          this.cutFlashes.push({ x: e.x, y: e.y, a: Math.random() * Math.PI, len: e.r + 10, t: 8 });
          break;
        case 'awaken':
          audio.play('awaken');
          this.flash('#ffffff', 30);
          this.shake(6, 30);
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: 80, size: 6, life: 30, color: '#ff3f5e', g: 0, important: true });
          P.text(e.x, e.y - 30, wording('THE BLADE AWAKENS'), '#ffffff', { life: 100, big: true, scale: 2 });
          break;
        case 'rockBreak':
          audio.play('rock');
          this.shake(7, 14);
          for (const [tx, ty] of e.tiles) P.burst(tx * TS + 8, ty * TS + 8, 6, { color: ['#6e6258', '#8a7e70', '#3a322c', '#c9b89a'], speed: 2.6, life: 44, g: 0.28, size: 2, ground: 1 });
          break;
        case 'rockClang':
          audio.play('rockClang');
          P.burst(e.x, e.y, 5, { color: ['#ffffff', '#c9b89a'], speed: 1.6, life: 10 });
          P.text(e.x, e.y - 10, 'TOO HARD', '#c9b89a', { life: 40 });
          break;
        case 'airjump':
          audio.play('airjump');
          P.spawn({ type: 'ring', x: e.x, y: e.y, r: 10, size: 2, life: 12, color: '#d8f4ff', g: 0 });
          P.burst(e.x, e.y, 6, { color: ['#ffffff', '#d8f4ff'], speed: 1.2, life: 14, angle: Math.PI / 2, spread: 1.4 });
          break;
        case 'ropeGrab': audio.play('rope'); break;
        case 'driftRot': audio.play('crumble'); break;
        case 'blink':
          audio.play('shadow');
          P.burst(e.x, e.y, 10, { color: ['#3a2b52', '#c0283a', '#ffffff'], speed: 1.6, life: 18 });
          break;
        default:
          break;
      }
    }
  }

  // Crushed, not cut: the fruit breaks into chunks that burst away from the blow.
  smashFruit(e, img, cx, cy, flesh) {
    const P = this.parts, p = this.world.player, low = quality.tier.name === 'low';
    const n = low ? 4 : e.boss ? 13 : Math.max(4, Math.min(8, Math.round(e.r / 2)));
    const hx = e.x - p.x, hy = e.y - (p.y - 14), hd = Math.hypot(hx, hy) || 1;
    const above = hy > Math.abs(hx); // hit from above: out to both sides
    const power = e.boss ? 3 : 2.3;
    for (const c of shatterSprite(img, cx, cy, e.r, n, flesh, Math.random() < 0.5 ? 0 : 1)) {
      const d = Math.hypot(c.dx, c.dy) || 1, v = power * (0.7 + Math.random() * 0.6);
      const vx = (c.dx / d) * v * (above ? 1.5 : 1) + (above ? 0 : (hx / hd) * 1.6) + e.vx * 0.2;
      const vy = (c.dy / d) * v * 0.7 - (above ? 1.4 : 2) - Math.random() * 1.2;
      P.addDebris({ x: e.x + c.dx, y: e.y + c.dy, ox: c.ox, oy: c.oy, rad: c.rad, t: 0, img: c.img, vx, vy, rot: 0, vr: (Math.random() - 0.5) * 0.5 });
    }
    // rind and pulp
    P.burst(e.x, e.y, low ? 6 : Math.round(8 + e.r * 0.6), { color: [flesh, FRUITS[e.fruit].colors.body], speed: 3.4, life: 40, g: 0.22, size: 3, ground: 1 });
    audio.play('crumble');
  }

  onKill(e) {
    const P = this.parts;
    audio.play('kill');
    const spr = fruitSprite(e.fruit, 'idle');
    const flesh = fleshColor(e.fruit);
    const cx = spr.ox, cy = spr.oy - e.r;
    if (e.smash) this.smashFruit(e, spr.canvas, cx, cy, flesh);
    else {
    const { a, b, nx, ny } = splitSprite(spr.canvas, cx, cy, e.cutAngle, e.offset || 0, flesh);
    const sp = e.boss ? 2.2 : 1.6;
    const base = { x: e.x, y: e.y, ox: cx, oy: cy, rad: e.r, t: 0 };
    P.addDebris({ ...base, img: a, vx: e.vx * 0.3 - nx * sp, vy: Math.min(-1.5, e.vy * 0.3 - ny * sp) - 1.5, rot: 0, vr: -0.08 - Math.random() * 0.1 });
    P.addDebris({ ...base, img: b, vx: e.vx * 0.3 + nx * sp, vy: Math.min(-1.5, e.vy * 0.3 + ny * sp) - 1.5, rot: 0, vr: 0.08 + Math.random() * 0.1 });
    }
    const c = FRUITS[e.fruit].colors;
    const n = e.boss ? 60 : Math.round(10 + e.r);
    P.burst(e.x, e.y, n, { color: [flesh, flesh, c.body, '#ffffff'], speed: e.boss ? 4 : 2.8, life: 34, g: 0.18, type: 'juice', ground: 1, important: e.boss });
    P.burst(e.x, e.y, e.boss ? 20 : 4, { color: c.seed, speed: 2, life: 40, g: 0.2, size: 1 });
    // slash line flash across the fruit
    this.trails.push({ kind: e.smash ? 'impact' : 'cut', x: e.x, y: e.y, angle: e.cutAngle, len: e.r * 2.6, t: 8 });
    this.shake(e.boss ? 12 : 2, e.boss ? 24 : 5);
    if (e.boss) this.flash('#ffffff', 10);
  }

  onAbility(e) {
    this.glintT = 18;
    const P = this.parts;
    const def = ABILITIES[e.id];
    const w = this.world;
    const p = w.player;
    P.text(p.x, p.y - 54, def.name.toUpperCase(), def.color, { life: 46 });
    switch (e.id) {
      case 'kunaiFan': audio.play('swipe'); break;
      case 'echoStep':
        audio.play('shadow');
        this.ghosts.push({ x: e.x, y: e.y, facing: e.facing, t: 26, color: '#9ff0ff' });
        break;
      case 'tidalCut':
        audio.play('slide');
        break;
      case 'chainLightning':
        audio.play('thunder');
        this.flash('#fff6a0', 5);
        break;
      case 'magmaBurst': audio.play('fire'); break;
      case 'whirlwind': audio.play('slash3'); break;
      case 'dashSlice':
        audio.play('dash');
        P.burst(p.x, p.y - 11, 10, { color: '#ffffff', speed: 2, life: 12, type: 'spark', spread: 0.6, angle: e.facing > 0 ? Math.PI : 0, g: 0 });
        break;
      case 'shadowstep':
        audio.play('shadow');
        P.burst(p.x, p.y - 10, 14, { color: ['#3a2b52', '#9b7bd6'], speed: 1, life: 30, g: -0.03, size: 2 });
        break;
      case 'flameArc':
        audio.play('special');
        P.burst(p.x, p.y - 14, 10, { color: ['#ff7a2e', '#ffe28a'], speed: 1, life: 20, g: -0.08 });
        break;
      case 'earthsplitter':
        audio.play('special');
        break;
      case 'mirrorGuard':
        audio.play('mirror');
        P.spawn({ type: 'ring', x: p.x, y: p.y - 12, r: 18, size: 2, life: 14, color: '#cfe8ff', g: 0 });
        break;
      case 'demonRoar':
        audio.play('special');
        break;
      case 'stormDraw':
        audio.play('special');
        break;
      case 'blossomStorm':
        audio.play('petals');
        break;
      case 'thunderDrum':
        audio.play('gong');
        this.shake(3, 10);
        break;
      case 'frostNova':
      case 'solarFlare':
        audio.play('special');
        break;
      case 'thousandCuts':
        audio.play('special');
        P.text(p.x, p.y - 34, 'THOUSAND CUTS', '#ffffff', { life: 80, big: true });
        break;
      default:
        break;
    }
  }

  // The sparks of the newer cutting combos.
  comboJuice(e) {
    const P = this.parts;
    const p = this.world.player;
    const f = p.facing;
    switch (e.move) {
      case 'step': case 'crossing':
      case 'riposte': case 'twincounter':
        for (let i = 0; i < 6; i++) P.spawn({ type: 'spark', x: p.x - f * 6, y: p.y - 4 - i * 3, vx: -f * (1.5 + Math.random()), vy: 0, g: 0, life: 12, color: '#ffffff' });
        if (e.move === 'riposte' || e.move === 'twincounter') { this.flash('#9ff0ff', 3); P.spawn({ type: 'ring', x: e.x, y: e.y, r: 16, size: 2, life: 10, color: '#9ff0ff', g: 0 }); }
        break;
      case 'xslash':
        this.flash('#ffffff', 2);
        P.spawn({ type: 'ring', x: e.x, y: e.y, r: 14, size: 2, life: 10, color: this.bladeColor2, g: 0 });
        break;
      case 'rising': case 'scissor':
        for (let i = 0; i < 12; i++) P.spawn({ type: 'spark', x: p.x + f * (8 + Math.random() * 12), y: p.y - i * 2, vx: f * 0.3, vy: -2 - Math.random() * 2, g: 0.03, life: 20, color: i % 2 ? '#ffcf4a' : '#ff8a4a' });
        break;
      case 'moon':
        this.shake(3, 8);
        this.flash('#fff3c0', 4);
        break;
      case 'blossom':
        audio.play('petals');
        for (let i = 0; i < 26; i++) P.spawn({ type: 'petal', x: p.x, y: p.y - 12, orbit: { x: p.x, y: p.y - 12, a: (i / 26) * 6.28, va: 0.2, rad: 8 + (i % 5) * 7, shrink: 1.025 }, g: 0, life: 40, r: i, vr: 0.2, color: i % 3 ? '#ff9ecb' : '#ffffff' });
        break;
      default: break;
    }
  }

  // ---------------- per-step cosmetic update ----------------
  tick() {
    this.time++;
    const w = this.world;
    const P = this.parts;
    P.update(w.level);
    if (this.shakeT > 0) this.shakeT--;
    else this.shakeMag = 0;
    if (this.flashT > 0) this.flashT--;
    if (this.maskT > 0) this.maskT--;
    if (this.comboBump > 0) this.comboBump--;
    if (this.slamT > 0) this.slamT--;
    if (this.glintT > 0) this.glintT--;
    if (this.powerMarks.length) this.powerMarks = this.powerMarks.filter((m) => --m.t > 0);
    if (this.zanshinT > 0) this.zanshinT--;
    for (const c of this.cracks) c.t--;
    if (this.cracks.length) this.cracks = this.cracks.filter((c) => c.t > 0);
    for (const [k, v] of this.springT) {
      if (v <= 1) this.springT.delete(k);
      else this.springT.set(k, v - 1);
    }
    for (const b of this.banners) b.t++;
    this.banners = this.banners.filter((b) => b.t < 180);
    if (this.titleCard) {
      this.titleCard.t++;
      if (this.titleCard.t > 170) this.titleCard = null;
    }
    if (this.levelBanner) {
      this.levelBanner.t++;
      if (this.levelBanner.t > 170) this.levelBanner = null;
    }
    this.trails = this.trails.filter((t) => --t.t > 0);
    this.bolts = this.bolts.filter((b) => --b.t > 0);
    this.chains = this.chains.filter((c) => --c.t > 0);
    this.marks = this.marks.filter((m) => --m.t > 0);
    this.cutFlashes = this.cutFlashes.filter((c) => --c.t > 0);
    const p = w.player;
    // winding up a Moon Cut: light gathers on the blade
    if (p.chargeT > 10 && this.time % (p.chargeT >= CHARGE_FRAMES ? 2 : 4) === 0) {
      const a = Math.random() * 6.28, d = 16 + Math.random() * 10;
      P.spawn({ type: 'spark', x: p.x + Math.cos(a) * d, y: p.y - 16 + Math.sin(a) * d, vx: -Math.cos(a) * 1.3, vy: -Math.sin(a) * 1.3, g: 0, life: 13, color: p.chargeT >= CHARGE_FRAMES ? '#fff3c0' : '#8fb0e0' });
    }
    // afterimages
    if (p.state === 'dash' && p.dash) {
      this.ghosts.push({ x: p.x, y: p.y, facing: p.facing, t: 14, color: p.dash.kind === 'shadowstep' ? '#9b7bd6' : '#ffffff' });
    }
    this.ghosts = this.ghosts.filter((gh) => --gh.t > 0);
    if (p.state === 'slide' && this.time % 3 === 0) P.spawn({ x: p.x - p.facing * 4, y: p.y - 1, vx: -p.facing * 0.5, vy: -0.3, life: 14, color: '#d8c8a8', g: 0 });
    if (p.wallSliding && this.time % 4 === 0) P.spawn({ x: p.x + p.wallDir * 5, y: p.y - 6, vx: 0, vy: 0.3, life: 12, color: '#c9a26b', g: 0 });
    // fruit status particles
    for (const f of w.fruits) {
      if (f.dead) continue;
      if (f.burn && this.time % 4 === 0) P.spawn({ x: f.x + (Math.random() - 0.5) * f.r * 1.5, y: f.y - f.r * 1.5, vx: 0, vy: -0.6, g: -0.01, life: 18, color: Math.random() < 0.5 ? '#ff7a2e' : '#ffe28a' });
      if (f.chill > 0 && this.time % 8 === 0) P.spawn({ x: f.x + (Math.random() - 0.5) * f.r * 2, y: f.y - f.r * 2, vx: 0, vy: 0.4, g: 0, life: 20, color: '#cff4ff' });
      if ((f.stun > 0 || f.state === 'dizzy') && this.time % 10 === 0) P.spawn({ type: 'px', x: f.x, y: f.y - f.r * 2 - 4, orbit: { x: f.x, y: f.y - f.r * 2 - 4, a: Math.random() * 6, va: 0.2, rad: 6 }, life: 20, color: '#ffe07a' });
    }
    for (const f of w.fruits) {
      if (f.dead || !f.glowing || this.time % 5) continue;
      P.spawn({ type: 'spark', x: f.x + (Math.random() - 0.5) * f.r * 2, y: f.y - f.r * 2 * Math.random(), vx: 0, vy: -0.5, g: 0, life: 18, color: '#fff3a0' });
    }
    if (this.time % 6 === 0) {
      for (const id in w.buffs) {
        const b = BUFFS[id];
        if (!b.orb) continue;
        P.spawn({ x: p.x + (Math.random() - 0.5) * 14, y: p.y - Math.random() * 22, vx: 0, vy: -0.6, g: 0, life: 16, color: b.color });
      }
    }
    // projectiles trails
    for (const pr of w.projectiles) {
      if (pr.dead) continue;
      if (pr.type === 'flameArc' && this.time % 1 === 0) P.burst(pr.x, pr.y, 2, { color: ['#ff7a2e', '#ffe28a', '#ff3f1e'], speed: 0.8, life: 16, g: -0.05, jitter: 12 });
      if ((pr.type === 'shockwave' || pr.type === 'quake') && this.time % 2 === 0) P.spawn({ x: pr.x, y: pr.y + 4, vx: -pr.vx * 0.1, vy: -1.2, life: 14, color: pr.type === 'quake' ? '#9a6a40' : '#d8c8a8', size: 2 });
    }
    const fx = w.fx;
    if (fx.vortex) {
      const v = fx.vortex;
      for (let i = 0; i < 2; i++) P.spawn({ type: 'petal', x: v.x, y: v.y, orbit: { x: v.x, y: v.y, a: Math.random() * Math.PI * 2, va: 0.12 + Math.random() * 0.1, rad: 20 + Math.random() * 60, shrink: 0.985 }, life: 50, color: Math.random() < 0.5 ? '#ff9ecb' : '#ffe0ee', vr: 0.3 });
    }
    for (const e of fx.embers) if (this.time % 6 === 0 && Math.random() < 0.4) P.spawn({ x: e.x + (Math.random() - 0.5) * 6, y: e.y - 1, vx: 0, vy: -0.5, g: -0.01, life: 14, color: '#ff7a2e' });
    if (p.state === 'cast' && p.cast && this.time % 2 === 0) {
      const col = ABILITIES[p.cast.id] ? ABILITIES[p.cast.id].color : '#fff';
      P.spawn({ x: p.x + (Math.random() - 0.5) * 16, y: p.y - Math.random() * 24, vx: 0, vy: -0.8, g: 0, life: 16, color: col });
    }
    // weather (cosmetic, tier dependent): petals, snow, rain or blight motes
    const wthr = quality.tier.weather;
    const cam = w.camera;
    if (wthr && (!this.look || w.blizzard)) {
      const b = this.biome;
      if (b === 'frost') {
        const n = w.blizzard ? 3 : 1;
        for (let i = 0; i < n; i++) if (Math.random() < 0.35 * wthr) P.spawn({ type: 'px', x: cam.x + Math.random() * (cam.w + 80) - 40, y: cam.y - 4, vx: (w.blizzard || -0.15) * (1.5 + Math.random()), vy: 0.5 + Math.random() * 0.4, g: 0, drag: 1, life: 420, color: Math.random() < 0.7 ? '#ffffff' : '#cfe8ff', fade: false });
      } else if (b === 'storm') {
        for (let i = 0; i < 2; i++) if (Math.random() < 0.5 * wthr) P.spawn({ type: 'spark', x: cam.x + Math.random() * (cam.w + 80), y: cam.y - 4, vx: -1.2, vy: 5 + Math.random() * 2, g: 0, drag: 1, life: 60, color: '#8aa8c8', fade: false });
        // distant lightning
        if (settings.flashes && Math.random() < 0.002) this.flash('#c8d8ff', 4);
      } else if (b === 'grove') {
        if (Math.random() < 0.12 * wthr) P.spawn({ x: cam.x + Math.random() * cam.w, y: cam.y + cam.h * (0.4 + Math.random() * 0.6), vx: (Math.random() - 0.5) * 0.3, vy: -0.2, g: 0, drag: 1, life: 200, color: Math.random() < 0.5 ? '#9b6bd6' : '#6a3a8a' });
      } else if (b !== 'caverns' && b !== 'molten' && Math.random() < 0.15 * wthr) {
        P.spawn({ type: 'petal', x: cam.x + Math.random() * (cam.w + 60), y: cam.y - 6, vx: -0.25 - Math.random() * 0.3, vy: 0.35 + Math.random() * 0.25, g: 0, drag: 1, life: 400, color: Math.random() < 0.5 ? '#f29ac0' : '#ffd0e0', vr: 0.15, fade: false });
      }
    }
  }

  // ---------------- drawing ----------------
  draw(g, vw, vh) {
    const w = this.world;
    const cam0 = w.camera;
    let sx = 0, sy = 0;
    if (this.shakeT > 0) {
      const m = this.shakeMag * (this.shakeT / 14);
      sx = Math.round((Math.random() - 0.5) * m);
      sy = Math.round((Math.random() - 0.5) * m);
    }
    const cam = { x: Math.round(cam0.x) + sx, y: Math.round(cam0.y) + sy, w: vw, h: vh };
    // If the view is larger than the camera's notion (portrait), centre.
    this.drawBackdrop(g, cam, vw, vh);
    if (this.decor.length) drawDecor(g, this.decor, cam, vw, vh, this.time);
    this.drawTiles(g, cam, vw, vh);
    this.drawHazards(g, cam);
    this.drawProps(g, cam);
    if (w.pieces.length || w.balls.length) drawPieces(g, w, cam, vw, vh, this.time);
    this.parts.drawWorld(g, cam);
    this.drawPickups(g, cam);
    drawBoosters(g, this, cam, vw);
    drawGifts(g, this, cam, itemIcon);
    for (const f of w.fruits) if (!f.dead) this.drawFruit(g, f, cam);
    if (this.finVictims) for (const v of this.finVictims) drawVictim(g, v, cam, this.time);
    this.drawPlayerPosed(g, cam);
    drawSetPowers(this, g, cam, vw, vh);
    drawChase(g, this, cam, vw, vh);
    this.drawPowerMarks(g, cam);
    this.drawMarks(g, cam);
    this.drawProjectiles(g, cam);
    this.drawStrikes(g, cam);
    this.drawTrails(g, cam);
    this.drawOverlays(g, cam);
    this.drawWorldFx(g, cam, vw, vh);
    if (this.look && quality.tier.weather) drawWeather(g, this.look.weather, cam, vw, vh, this.time, settings.flashes);
    drawDark(g, w, this.decor, this.look, cam, vw, vh, this.time);
    drawEdge(g, w, cam, vw, vh, this.time);
    this.parts.drawTexts(g, cam);
    if (w.fx.dim > 0) {
      g.fillStyle = 'rgba(8,4,20,' + Math.min(0.55, w.fx.dim / 40) + ')';
      g.fillRect(0, 0, vw, vh);
      // keep the samurai visible through the dim
      this.drawPlayer(g, cam);
      this.drawTrails(g, cam);
    }
    if (this.flashT > 0) {
      g.globalAlpha = (this.flashT / this.flashMax) * 0.5;
      g.fillStyle = this.flashColor;
      g.fillRect(0, 0, vw, vh);
      g.globalAlpha = 1;
    }
    return cam;
  }

  drawBackdrop(g, cam, vw, vh) {
    const look = this.look;
    const bg = look ? lookBackdrop(this.biome, look) : backdrop(this.biome, this.dusk);
    drawSky(g, bg.sky, vw, vh);
    if (look) drawSun(g, bg, cam, vw, vh);
    let mark = !!look;
    const drawM = () => { if (mark) drawMark(g, bg, cam, vw, vh, w0(this).pxH); mark = false; };
    // sun / moon / volcano glow
    if (bg.sun && !look) {
      const sunX = Math.round(vw * 0.72 - cam.x * 0.02), sunY = Math.round(vh * (this.dusk ? 0.22 : 0.3));
      disc(g, sunX, sunY, 18, bg.sun);
      disc(g, sunX, sunY, 14, this.dusk ? '#f8e0d8' : this.biome === 'molten' ? '#ffb02e' : '#fff0c0');
    }
    if (!settings.parallax) return drawM();
    const ti = TIER_I[quality.tier.name];
    const maxLayers = quality.tier.parallax;
    let drawn = 0;
    for (const L of bg.layers) {
      if (L.minTier > ti || drawn >= maxLayers) continue;
      if (L.k > 0.11) drawM(); // the landmark stands in front of the farthest hills
      drawn++;
      const W = L.img.width;
      const ox = -(((cam.x * L.k + (L.shift || 0)) % W) + W) % W;
      const oy = L.top ? Math.round(-cam.y * L.k * 0.2) : Math.round(vh * L.y - (cam.y - (w0(this).pxH - vh)) * L.k * 0.4);
      if (L.alpha) g.globalAlpha = L.alpha;
      for (let x = ox; x < vw; x += W) g.drawImage(L.img, Math.round(x), oy);
      if (!L.top) {
        g.fillStyle = sampleBottom(L.img);
        if (oy + L.img.height < vh) g.fillRect(0, oy + L.img.height, vw, vh - oy - L.img.height);
      }
      if (L.alpha) g.globalAlpha = 1;
    }
    drawM();
  }

  drawTiles(g, cam, vw, vh) {
    const { STRIP, n } = this.baked;
    const i0 = Math.max(0, Math.floor(cam.x / STRIP)), i1 = Math.min(n - 1, Math.floor((cam.x + vw) / STRIP));
    for (let i = i0; i <= i1; i++) g.drawImage(this.baked.get(i), i * STRIP - cam.x, -cam.y);
    this.baked.tend(i0, i1);
    // dynamic tiles
    const w = this.world;
    const level = w.level;
    const sp = tileSprites();
    const tx0 = Math.max(0, Math.floor(cam.x / TS)), tx1 = Math.min(level.w - 1, Math.floor((cam.x + vw) / TS));
    const ty0 = Math.max(0, Math.floor(cam.y / TS)), ty1 = Math.min(level.h - 1, Math.floor((cam.y + vh) / TS));
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const t = level.tile(tx, ty);
        if (t === T.CRUMBLE) {
          const c = w.crumbles.get(tx + ',' + ty);
          const shake = c && c.state === 'shake' ? Math.round((Math.random() - 0.5) * 2) : 0;
          g.drawImage(c ? sp.crumbleCrack : sp.crumble, tx * TS - cam.x + shake, ty * TS - cam.y);
        } else if (t === T.SPRING) {
          g.drawImage(this.springT.has(tx + ',' + ty) ? sp.springDown : sp.spring, tx * TS - cam.x, ty * TS - cam.y);
        } else if (t === T.GATE) {
          g.drawImage(sp.gate, tx * TS - cam.x, ty * TS - cam.y);
        } else if (t === T.CHASM) {
          // a dash-slice rift: dark, with drifting spirit motes
          const x = tx * TS - cam.x, y = ty * TS - cam.y;
          if (level.tile(tx, ty - 1) !== T.CHASM) {
            g.fillStyle = '#b07aff';
            g.fillRect(x, y, TS, 1);
          }
          g.globalAlpha = 0.35;
          g.fillStyle = '#140a24';
          g.fillRect(x, y, TS, TS);
          g.globalAlpha = 1;
          const k = (tx * 13 + ty * 7 + (this.time >> 3)) % 11;
          if (k < 2) { g.fillStyle = '#d8b0ff'; g.fillRect(x + ((tx * 5 + this.time) % 14), y + ((ty * 3 + (this.time >> 1)) % 14), 1, 1); }
        } else if (t === T.ECHO) {
          drawEcho(g, tx * TS - cam.x, ty * TS - cam.y, w.frame < level.echoUntil, level.echoUntil - w.frame, this.time, tx);
        } else if (t === T.PALISADE) {
          drawPalisade(g, tx * TS - cam.x, ty * TS - cam.y, level.tile(tx, ty - 1) !== T.PALISADE);
        } else if (t >= T.CRACKED) {
          const img = this.dynTile(t, tx, ty, level);
          if (img) {
            let ox = 0;
            if (t === T.COLLAPSE && w.collapses.size) for (const c of w.collapses.values()) if (c.state === 'shake' && c.tiles.some(([x, y]) => x === tx && y === ty)) ox = Math.round((Math.random() - 0.5) * 2);
            g.drawImage(img, tx * TS - cam.x + ox, ty * TS - cam.y);
          }
          if (t === T.ZAP && zapState(w.frame, tx) === 'warn' && this.time % 5 === 0 && Math.random() < 0.5) this.parts.spawn({ type: 'spark', x: tx * TS + Math.random() * TS, y: ty * TS, vx: (Math.random() - 0.5) * 1.5, vy: -0.8, g: 0.05, life: 10, color: '#fff3a0' });
          if (t === T.SPIRIT && this.time % 14 === 0 && Math.random() < 0.3 && w.hasKey('spiritCharm') && spiritState(w.frame) !== 'off') this.parts.spawn({ x: tx * TS + Math.random() * TS, y: ty * TS, vx: 0, vy: -0.3, g: 0, life: 24, color: '#e8fbff' });
          if (w.burning.size) {
            const b = w.burning.get(tx + ',' + ty);
            if (b && this.time % 3 === 0) this.parts.spawn({ x: tx * TS + 2 + Math.random() * 12, y: ty * TS + 12, vx: 0, vy: -1 - Math.random(), g: -0.02, life: 16, color: Math.random() < 0.5 ? '#ff7a2e' : '#ffe28a' });
          }
        }
      }
    }
  }

  dynTile(t, tx, ty, level) {
    const sp = this.sp;
    const f4 = Math.floor(this.time / 10) % 4;
    const v = (tx * 7 + ty * 3) % 2;
    switch (t) {
      case T.CRACKED: return sp.cracked[v];
      case T.LAVA: return level.tile(tx, ty - 1) === T.LAVA ? sp.lava[(f4 + tx) % 4] : sp.lavaTop[(f4 + tx) % 4];
      case T.WATER: return level.tile(tx, ty - 1) === T.WATER ? sp.water[(f4 + tx) % 4] : sp.waterTop[(f4 + tx) % 4];
      case T.ICE: return sp.ice;
      case T.DRYGRASS: return sp.dryGrass[v];
      case T.BAMBOOWALL: return sp.bambooWall[v];
      case T.CONVL: return sp.convL[Math.floor(this.time / 6) % 3];
      case T.CONVR: return sp.convR[Math.floor(this.time / 6) % 3];
      case T.GEYSER: return sp.geyser;
      case T.COLLAPSE: return sp.collapse;
      case T.BLIGHT: return sp.blight[(Math.floor(this.time / 12) + tx) % 4];
      case T.UPDRAFT: return sp.updraft[(Math.floor(this.time / 3) + ty) % 4];
      case T.ROCK: return sp.rock[(tx + ty * 2) % 3];
      case T.SPIRIT: return sp.spirit[this.world.hasKey('spiritCharm') ? spiritState(this.world.frame) : 'off'];
      case T.ZAP: return sp.zap[zapState(this.world.frame, tx)];
      default: return null;
    }
  }

  drawHazards(g, cam) {
    const w = this.world;
    drawSailArms(g, w.movers, cam);
    for (const m of w.movers) {
      const x = Math.round(m.x - cam.x), y = Math.round(m.y - cam.y);
      if (x > cam.w || x + m.w < 0) continue;
      if (m.skin && drawRide(g, m, x, y, cam, this.time)) continue;
      const sink = m.kind === 'sinker';
      // drifting rot platforms darken and shake as they give way
      const rot = m.drift ? Math.min(1, (m.stand || 0) / 54) : 0;
      const jx = m.drift && m.stand > 30 ? Math.round((Math.random() - 0.5) * 2) : 0;
      for (let i = 0; i < m.w; i += TS) {
        g.fillStyle = sink ? '#2e2428' : m.drift ? (rot > 0.6 ? '#3a2438' : '#5a3a5a') : '#6b4428';
        g.fillRect(x + i + jx, y, TS, 6);
        g.fillStyle = sink ? '#6e5e60' : m.drift ? '#9b6bd6' : '#c9a26b';
        g.fillRect(x + i + jx, y, TS, 1);
        g.fillStyle = sink ? (m.depth > 20 ? '#ff5a1a' : '#4a3e42') : m.drift ? '#2a1a2a' : '#4a2c18';
        g.fillRect(x + i + jx, y + 5, TS, 1);
      }
      if (m.drift && this.time % 9 === 0) this.parts.spawn({ x: m.x + Math.random() * m.w, y: m.y + 6, vx: 0, vy: 0.4, g: 0.02, life: 18, color: '#9b6bd6' });
      g.fillStyle = '#1a0f14';
      g.fillRect(x - 1, y, 1, 6);
      g.fillRect(x + m.w, y, 1, 6);
      if (!sink) {
        g.fillStyle = '#3a2414';
        g.fillRect(x + 3, y + 6, 2, 3);
        g.fillRect(x + m.w - 5, y + 6, 2, 3);
      }
    }
    // ropes: a line of rope pixels from the anchor to the swinging end
    for (const r of w.ropes) {
      const ax = Math.round(r.ax - cam.x), ay = Math.round(r.ay - cam.y);
      if (ax < -r.len || ax > cam.w + r.len) continue;
      const end = ropePoint(r, w.frame, 1);
      const n = Math.ceil(r.len / 2);
      g.fillStyle = '#3a2a1a';
      g.fillRect(ax - 3, ay - 2, 7, 3);
      for (let k = 0; k <= n; k++) {
        const u = k / n;
        const px = Math.round(ax + (end.x - r.ax) * u), py = Math.round(ay + (end.y - r.ay) * u);
        g.fillStyle = k % 3 === 0 ? '#8a6a3a' : '#c9a26b';
        g.fillRect(px, py, 1, 2);
      }
      g.fillStyle = '#5a4028';
      g.fillRect(Math.round(end.x - cam.x) - 1, Math.round(end.y - cam.y), 3, 3);
    }
    // wind gusts: streaks blowing across the zone while it is active
    for (const z of w.winds) {
      if (z.x - cam.x > cam.w || z.x + z.w - cam.x < 0) continue;
      const on = windActive(w, z);
      if (!on) continue;
      if (this.time % 2 === 0) {
        const sx = z.dir > 0 ? z.x : z.x + z.w;
        this.parts.spawn({ type: 'px', x: sx + Math.random() * z.w * 0.3 * z.dir, y: z.y + Math.random() * z.h, vx: z.dir * (3 + Math.random() * 2), vy: 0, g: 0, drag: 1, life: Math.round(z.w / 4), color: this.biome === 'frost' ? '#ffffff' : '#d8e8f0' });
      }
    }
    for (const gz of w.geysers) {
      const ph = geyserPhase(w, gz);
      if (ph !== 'jet') continue;
      const x = Math.round(gz.x - cam.x), y = Math.round(gz.y - cam.y);
      const H = (gz.high || 5) * TS, col = gz.skin === 'steam' ? ['#ffffff', '#d8e4ec', '#a8bcc8'] : gz.skin === 'firework' ? ['#ffffff', ['#ff5a8a', '#5ae0ff', '#ffd24a'][gz.tx % 3], '#ff8a2a'] : ['#fff0b0', '#ffb02e', '#ff6a1a'];
      for (let k = 0; k < H; k += 2) {
        const wv = 4 + Math.round(Math.sin((this.time + k) * 0.4) * 2);
        g.fillStyle = k % 6 === 0 ? col[0] : k % 4 === 0 ? col[1] : col[2];
        g.globalAlpha = (1 - (k / H) * 0.6) * (gz.skin === 'steam' ? 0.7 : 1);
        g.fillRect(x - wv, y - k - 2, wv * 2, 2);
      }
      if (gz.skin === 'firework' && this.time % 3 === 0) this.parts.burst(gz.x, gz.y - H, 3, { color: [col[1], '#ffffff'], speed: 2, life: 18, g: 0.05 });
      g.globalAlpha = 1;
    }
  }

  drawProps(g, cam) {
    const w = this.world;
    for (const c of w.chests) {
      const x = Math.round(c.x - 8 - cam.x), y = Math.round(c.y - 14 - cam.y);
      if (x < -20 || x > cam.w + 20) continue;
      const img = this.chestImg[c.tier] || this.chestImg.wood;
      const lift = c.openT > 0 && c.openT < 10 ? -Math.round(Math.sin((c.openT / 10) * Math.PI) * 3) : 0;
      g.drawImage(img[c.opened ? 1 : 0], x, y + lift);
      if (!c.opened && !c.found && quality.tier.glow && this.time % 9 === 0) this.parts.spawn({ type: 'spark', x: c.x + (Math.random() - 0.5) * 14, y: c.y - 8 - Math.random() * 8, vx: 0, vy: -0.4, g: 0, life: 18, color: '#fff3a0' });
    }
    if (w.merchant) {
      const m = w.merchant;
      const img = npcSprite('merchant');
      g.drawImage(img, Math.round(m.x - img.width / 2 - cam.x), Math.round(m.y - img.height - cam.y));
      if (!m.rescued && this.time % 60 < 40) font.draw(g, 'HELP!', Math.round(m.x - cam.x), Math.round(m.y - img.height - 8 - cam.y), { color: '#ffe07a', align: 'center' });
    }
    if (w.rival && !w.rival.gone) {
      const r = w.rival;
      const img = npcSprite('rival');
      const a = r.t > 140 ? Math.max(0, 1 - (r.t - 140) / 30) : 1;
      g.globalAlpha = a;
      g.save();
      g.translate(Math.round(r.x - cam.x), Math.round(r.y - cam.y));
      if (w.player.x < r.x) g.scale(-1, 1);
      g.drawImage(img, -Math.round(img.width / 2), -img.height);
      g.restore();
      g.globalAlpha = 1;
    }
    for (const c of w.checkpoints) {
      const img = c.active ? this.shrineLit : this.shrineDark;
      g.drawImage(img, Math.round(c.x - 7 - cam.x), Math.round(c.y - 22 - cam.y));
      if (c.active && quality.tier.glow && this.time % 6 === 0) this.parts.spawn({ x: c.x + (Math.random() - 0.5) * 4, y: c.y - 10, vx: 0, vy: -0.4, g: 0, life: 20, color: '#ffcf4a' });
    }
    const p = w.player;
    this.signText = null;
    for (const s of w.level.signs) {
      const x = s.x * TS + 8, y = (s.y + 1) * TS;
      g.drawImage(this.sign, Math.round(x - 7 - cam.x), Math.round(y - 16 - cam.y));
      if (Math.abs(p.x - x) < 72 && Math.abs(p.y - y) < 80) this.signText = this.touchMode ? s.touch : s.kb;
    }
  }

  drawPickups(g, cam) {
    const w = this.world;
    for (const k of w.pickups) {
      if (k.gone) continue;
      const x = Math.round(k.x - cam.x), y = Math.round(k.y - cam.y);
      if (x < -40 || x > cam.w + 40) continue;
      if (k.kind === 'coin') {
        const fr = this.coins[Math.floor((this.time + k.x) / 6) % 4];
        g.drawImage(fr, x - 4, y - 4 + (k.fixed ? Math.round(Math.sin((this.time + k.x) * 0.08) * 1.5) : 0));
      } else if (k.kind === 'item') {
        const r = RARITY[k.rarity];
        const bob = Math.round(Math.sin(this.time * 0.1 + k.x) * 2);
        g.globalAlpha = 0.28 + 0.1 * Math.sin(this.time * 0.15);
        g.fillStyle = r.color;
        g.fillRect(x - 3, y - 46, 6, 46);
        g.fillRect(x - 1, y - 60, 2, 60);
        g.globalAlpha = 1;
        g.drawImage(itemIcon(k.id, null, 16), x - 8, y - 10 + bob);
        if (r.i >= 3 && this.time % 5 === 0) this.parts.spawn({ type: 'spark', x: k.x + (Math.random() - 0.5) * 10, y: k.y - 4, vx: 0, vy: -0.8, g: 0, life: 18, color: r.color });
      } else if (k.kind === 'food') {
        g.drawImage(this.foodIcon(k.id), x - 5, y - 6);
      } else if (k.kind === 'orb') {
        const bob = Math.round(Math.sin(this.time * 0.12 + k.x) * 2);
        g.globalAlpha = 0.3;
        disc(g, x, y + bob, 8 + (this.time % 20 < 10 ? 1 : 0), BUFFS[k.id].color);
        g.globalAlpha = 1;
        g.drawImage(this.orb(k.id), x - 5, y - 5 + bob);
      } else if (k.kind === 'dye') {
        const c = DYES[k.dye].color;
        g.fillStyle = '#1a0f14';
        g.fillRect(x - 3, y - 6, 7, 9);
        g.fillStyle = c;
        g.fillRect(x - 2, y - 3, 5, 5);
        g.fillStyle = '#efe9df';
        g.fillRect(x - 1, y - 5, 3, 2);
      }
    }
  }

  // The Mirror Ronin: you, in your own gear, seen in dark glass.
  drawMirror(g, f, cam) {
    const x = f.x - cam.x, y = f.y - cam.y, s = f.state;
    if (x < -60 || x > cam.w + 60) return;
    if (!this.mirrorAtlas || this.mirrorAtlas.from !== this.samurai) {
      const src = this.samurai.atlas, c = makeCanvas(src.width, src.height), q = ctx2d(c);
      q.drawImage(src, 0, 0);
      q.globalCompositeOperation = 'source-atop';
      q.globalAlpha = 0.42;
      q.fillStyle = '#4a4ac8';
      q.fillRect(0, 0, c.width, c.height);
      const m = makeCanvas(src.width, src.height), n = ctx2d(m); // its pale rim
      n.drawImage(src, 0, 0);
      n.globalCompositeOperation = 'source-in';
      n.fillStyle = '#b8c8ff';
      n.fillRect(0, 0, m.width, m.height);
      this.mirrorAtlas = { ...this.samurai, atlas: c, from: this.samurai };
      this.mirrorRim = { ...this.samurai, atlas: m };
    }
    const wind = s.endsWith('windup');
    const frame = s === 'dash' ? 'dash' : s === 'counter-stance' ? 'parry' : s === 'riposte' || (s === 'recover' && f.t > 20) ? 'attack' : !f.grounded ? (f.vy < 0 ? 'jump' : 'fall') : wind ? 'attack' : Math.abs(f.vx) > 0.4 ? 'run' + (Math.floor(this.time / 5) % 6) : 'idle0';
    if (s === 'blink-out' || s === 'blink-in') g.globalAlpha = 0.45;
    if (s === 'dash' || s === 'riposte') for (const k of [2, 1]) { g.globalAlpha = 0.25; drawSamurai(g, this.mirrorAtlas, frame, x - f.facing * k * 9, y, f.facing); g.globalAlpha = 1; }
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1]]) drawSamurai(g, this.mirrorRim, frame, Math.round(x) + ox, Math.round(y) + oy, f.facing);
    drawSamurai(g, f.hurtT > 4 && this.time % 4 < 2 ? this.samurai : this.mirrorAtlas, frame, Math.round(x), Math.round(y), f.facing);
    g.globalAlpha = 1;
    // its two blades, copied from yours
    const hand = handOffset(this.samurai, frame, f.facing), hx = Math.round(x + hand.x), hy = Math.round(y + hand.y);
    const a0 = wind ? -2.1 : s === 'counter-stance' ? -1.5 : s === 'meteor-dive-air' ? 1.4 : s === 'dash' || s === 'riposte' || s === 'recover' ? 0.1 : -0.5;
    for (const [d, c] of this.world.stats.second ? [[0.7, '#c8b8ff'], [0, '#e8ecff']] : [[0, '#e8ecff']]) {
      const a = a0 - d;
      for (const [o, col] of [[1, '#1a0f14'], [0, c]]) for (let i = 2; i < 20; i++) { g.fillStyle = col; g.fillRect(Math.round(hx + Math.cos(a) * i * f.facing) - o, Math.round(hy + Math.sin(a) * i) - o, 2 + o * 2, 2 + o * 2); }
    }
    if (s === 'counter-stance') ring(g, Math.round(x), Math.round(y - 14), 17 + (this.time % 8 < 4 ? 1 : 0), '#9ff0ff');
    if (f.phase >= 2 && this.time % 4 < 2) ring(g, Math.round(x), Math.round(y - 14), 18, f.phase > 2 ? '#ff5b5b' : '#c8b8ff');
  }

  // Humanoid foes (the rival) use their NPC sprite with a few duel poses.
  drawNpcFoe(g, f, cam) {
    if (f.def.mirror) return this.drawMirror(g, f, cam);
    const img = npcSprite(f.def.npc, Math.floor(f.animT / 20) % 2);
    const x = Math.round(f.x - cam.x), y = Math.round(f.y - cam.y);
    if (x < -60 || x > cam.w + 60) return;
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(x - 8, y - 1, 16, 2);
    if (f.state === 'counter-stance') {
      g.globalAlpha = 0.25 + 0.15 * Math.sin(this.time * 0.3);
      disc(g, x, y - 14, 16, '#9ff0ff');
      g.globalAlpha = 1;
    }
    g.save();
    g.translate(x, y);
    if (f.facing < 0) g.scale(-1, 1);
    const lean = f.state === 'dash' || f.state === 'riposte' ? 0.25 : f.state && f.state.endsWith('-windup') ? -0.12 : 0;
    if (lean) g.rotate(lean);
    if (f.hurtT > 4) g.filter = 'brightness(2)';
    g.drawImage(img, -Math.round(img.width / 2), -img.height);
    g.filter = 'none';
    // the blade
    g.fillStyle = '#e8ecf8';
    const up = f.state === 'counter-stance' ? -14 : f.state && f.state.endsWith('-windup') ? -18 : -8;
    g.fillRect(4, up - 10, 1, 12);
    g.fillRect(3, up + 2, 3, 1);
    g.restore();
    if (f.phase >= 2 && this.time % 4 < 2) ring(g, x, y - 14, 16, '#ff5b5b');
  }

  drawFruit(g, f, cam) {
    let frame = 'idle';
    if (f.hurtT > 4) frame = 'flash';
    else if (f.state === 'telegraph' || f.state === 'spray-windup' || f.state === 'rain-windup' || f.state === 'summon') frame = Math.floor(f.t / 4) % 2 ? 'flash' : 'idle';
    else if (f.stun > 0 || f.state === 'dizzy' || f.frozen > 0) frame = 'dizzy';
    else if (f.animT % 200 < 6) frame = 'blink';
    else if (f.flying && f.def.shape === 'dragonfruit' && Math.floor(f.animT / 9) % 2) frame = 'flap';
    if (f.def.npc) return this.drawNpcFoe(g, f, cam);
    const s = fruitSprite(f.type, frame);
    let sxk = 1, syk = 1;
    if (f.squash > 0) { sxk = 1.18; syk = 0.82; }
    else if (!f.grounded && f.vy < -1) { sxk = 0.88; syk = 1.12; }
    const crouch = f.state === 'windup' || f.state === 'charge-windup' || f.state === 'hop-crouch' || f.state === 'dash-windup' || f.state === 'slam-crouch' || f.state === 'rain-windup' || (f.state && f.state.endsWith('-windup'));
    if (crouch) { sxk *= 1.06; syk *= 0.94; }
    const shake = crouch ? Math.round(Math.sin(f.t * 1.7)) : 0;
    const x = Math.round(f.x - cam.x) + shake, y = Math.round(f.y - cam.y);
    if (x < -60 || x > cam.w + 60) return;
    const dw = Math.round(s.w * sxk), dh = Math.round(s.h * syk);
    // shadow
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(x - Math.round(f.r * 0.8), y - 1, Math.round(f.r * 1.6), 2);
    if (f.glowing || f.elite) {
      g.globalAlpha = 0.22 + 0.08 * Math.sin(this.time * 0.15);
      disc(g, x, y - f.r, f.r + 4, f.glowing ? '#fff3a0' : '#ff5b5b');
      g.globalAlpha = 1;
    }
    g.save();
    g.translate(x, y - (f.def.extra === 'mount' ? 20 : 0));
    if (f.knockT > 0 && !f.boss) {
      // knocked off its feet: lying on its side, rocking a little
      const side = f.x >= this.world.player.x ? 1 : -1;
      const tip = Math.min(1, (36 - f.knockT) / 5);
      g.translate(0, -f.r);
      g.rotate(side * (Math.PI / 2) * (f.knockT > 4 ? tip : f.knockT / 4) + Math.sin(this.time * 0.4) * 0.06);
      g.translate(0, f.r - Math.round(f.r * 0.15 * tip));
    }
    if (f.facing < 0) g.scale(-1, 1);
    if (f.state === 'roll') {
      g.translate(0, -f.r);
      g.rotate((f.animT * 0.25) % (Math.PI * 2));
      g.translate(0, f.r);
    }
    g.drawImage(s.canvas, -Math.round(s.ox * sxk), -Math.round(s.oy * syk), dw, dh);
    g.restore();
    if (f.mods && f.mods.length && !f.boss) {
      const col = { swift: '#7df0ff', armoured: '#c9d1db', golden: '#ffcf4a', spiked: '#ff5b5b', regen: '#7dff8a', shielded: '#c9a26b' }[f.mods[0]] || '#fff';
      g.fillStyle = col;
      g.fillRect(x - 1, y - f.r * 2 - 4, 3, 2);
    }
    if (f.plates > 0) {
      for (let i = 0; i < f.plates; i++) {
        g.fillStyle = '#1a0f14';
        g.fillRect(x - 10 + i * 7, y - f.r * 2 - 14, 6, 5);
        g.fillStyle = '#f2c230';
        g.fillRect(x - 9 + i * 7, y - f.r * 2 - 13, 4, 3);
      }
    }
    if (f.phase >= 2 && this.time % 4 < 2) ring(g, x, y - f.r, f.r + 2, f.phase >= 3 ? '#ffe07a' : '#ff5b5b');
    if (f.frozen > 0) {
      g.globalAlpha = 0.45;
      disc(g, x, y - f.r, f.r + 1, '#bff0ff');
      g.globalAlpha = 1;
    }
    if (f.iron != null) drawIron(g, x, y, f, this.time);
    if (f.def.extra && FRUIT_EXTRAS[f.def.extra]) FRUIT_EXTRAS[f.def.extra](g, x, y, f, this.time);
    // ice shell: a cracked blue crust that thins as it is chipped
    if (f.iceShell > 0) {
      const k = f.iceShell / (f.def.iceShell || 1);
      g.globalAlpha = 0.25 + 0.3 * k;
      disc(g, x, y - f.r, f.r + 2, '#9fdcff');
      g.globalAlpha = 1;
      ring(g, x, y - f.r, f.r + 2, '#e8fbff');
      if (k < 0.6) { g.fillStyle = '#ffffff'; g.fillRect(x - 3, y - f.r - 4, 1, 4); g.fillRect(x - 2, y - f.r, 3, 1); }
    }
    // a mage's bubble
    if (f.bubble) {
      const wob = Math.round(Math.sin(this.time * 0.2) * 1);
      ring(g, x, y - f.r, f.r + 4 + wob, '#ff9ef0');
      g.fillStyle = '#ffffff';
      g.fillRect(x - Math.round(f.r * 0.6), y - f.r * 2 - 1, 2, 1);
    }
    if (f.shield) {
      const sh = shieldSprite();
      const up = f.state === 'windup' || f.state === 'bash';
      g.drawImage(sh, Math.round(x + f.facing * (f.r + (up ? 3 : 1)) - 4), Math.round(y - f.r - 8 - (up ? 2 : 0)));
    }
    if (f.burn) {
      g.fillStyle = '#ff7a2e';
      g.fillRect(x - 1, y - f.r * 2 - 2, 2, 2);
    }
    // seeing stars (Low Sweep)
    if (f.dizzyT > 0) {
      const top = f.knockT > 0 && !f.boss ? y - f.r - 6 : y - f.r * 2 - 5;
      for (let i = 0; i < 3; i++) {
        const a = this.time * 0.16 + (i * Math.PI * 2) / 3;
        const sx = Math.round(x + Math.cos(a) * (f.r * 0.7 + 3)), sy = Math.round(top + Math.sin(a) * 2);
        g.fillStyle = i === 0 ? '#ffffff' : '#ffe07a';
        g.fillRect(sx - 1, sy, 3, 1);
        g.fillRect(sx, sy - 1, 1, 3);
      }
    }
  }

  playerFrame(p) {
    const w = this.world;
    if (p.state === 'dead') return 'dead';
    if (p.state === 'mantle') return 'mantle';
    if (p.state === 'slide') return 'slide';
    if (p.state === 'climb') return Math.floor(p.y / 6) % 2 ? 'climb0' : 'climb1';
    if (p.state === 'dash') return 'dash';
    if (p.state === 'cast') return 'cast';
    if (p.state === 'hurt') return 'hurt';
    if (p.state === 'flip') return p.flip.phase === 'flip' ? 'tuck' : 'dive';
    if (p.parry.t > 0) return 'parry';
    if (p.slash) {
      const m = p.slash.move;
      if (m === 'sweep') return 'sweep';
      if (THRUSTS.has(m) || m === 'crossing') return 'stab';
      if (m === 'ring') return 'slamLand';
      if (m === 'rising' || m === 'scissor' || m === 'upswing') return p.slash.t < p.slash.dur * 0.25 ? 'sweep' : 'cutHi';
      if (m === 'moon') return p.slash.t < 3 ? 'cutHi' : p.slash.t > p.slash.dur * 0.6 ? 'zanshin' : 'attack';
      if (m === 'blossom') return (p.slash.t >> 3) % 2 ? 'attack' : 'sweep';
      if (m === 'vertical' && p.slash.t < Math.ceil(p.slash.dur * 0.22)) return 'cutHi';
      return 'attack';
    }
    if (!p.grounded) return p.wallSliding ? 'wall' : p.vy < 0 ? 'jump' : 'fall';
    if (this.slamT > 0) return 'slamLand';
    if (p.chargeT > 16 && Math.abs(p.vx) < 0.3) return holdsSpear(this) ? 'stab' : 'cutHi';
    if (this.zanshinT > 0) return 'zanshin';
    if (p.landT > 0) return 'land';
    if (Math.abs(p.vx) > 0.3) return 'run' + (Math.floor(w.frame * Math.abs(p.vx) * 0.11) % 6);
    if (holdsMace(this) || holdsSpear(this)) return Math.floor(w.frame / 32) % 2 ? 'idle1' : 'idle0';
    if (p.sheath === 'sheathing') return p.sheathT < 8 ? 'sheath0' : 'sheath1';
    if (p.sheath === 'in') return Math.floor(w.frame / 40) % 2 ? 'idleS1' : 'idleS0';
    return Math.floor(w.frame / 32) % 2 ? 'idle1' : 'idle0';
  }

  // Where the sword is: angle, offset from the hand anchor, and how much of
  // the blade shows ('full' | 'half' | 'hilt': the rest is in the saya).
  swordPose(p, frame) {
    const f = p.facing;
    const s = p.slash;
    const pose = { ang: this.katanaAngle(p, frame), ox: 0, oy: 0, variant: 'full', abs: false };
    const back = f > 0 ? Math.PI : 0; // pointing behind us
    if (holdsSpear(this)) {
      const d = spearShift(p), a = s ? s.angle : p.facing > 0 ? 0 : Math.PI;
      if (THRUSTS.has(s && s.move) || (s && s.move === 'crossing')) pose.ang = s.angle;
      pose.ox = Math.round(Math.cos(a) * d);
      pose.oy = Math.round(Math.sin(a) * d);
      if (s) return pose;
      if (!levelled(p) && (frame.startsWith('idle') || frame === 'land')) pose.oy = -6; // its butt on the ground
    }
    if (s && !s.swipe) {
      const act = Math.max(1, Math.ceil(s.dur * 0.6));
      const k = Math.min(1, s.t / act);
      const e = 1 - (1 - k) * (1 - k);
      if (s.move === 'horizontal') {
        // a flat cut around the body: the hand travels from behind to the front
        pose.ang = s.angle + f * (0.35 - 0.55 * e);
        pose.ox = f * Math.round(-8 + 11 * e);
        pose.oy = 1;
      } else if (THRUSTS.has(s.move) || s.move === 'crossing') {
        const th = Math.min(1, s.t / Math.max(1, Math.ceil(s.dur * 0.3)));
        pose.ang = s.angle;
        pose.ox = Math.round(Math.cos(s.angle) * (-6 + 12 * th));
        pose.oy = Math.round(Math.sin(s.angle) * (-6 + 12 * th));
      } else if (s.move === 'sweep') {
        const a = 2.55 - 2.45 * e; // behind-low, under, then level in front
        pose.ang = f > 0 ? a : Math.PI - a;
      }
      return pose;
    }
    if (p.state === 'flip') {
      if (p.flip.phase === 'flip') pose.ang = f > 0 ? -2.3 : -0.84;
      else { pose.ang = Math.PI / 2; pose.oy = 3; }
      return pose;
    }
    if (frame === 'slamLand') {
      // driven into the ground in front of the feet
      pose.ang = f > 0 ? 1.35 : Math.PI - 1.35;
      pose.variant = 'half';
      pose.oy = 4;
      return pose;
    }
    if (frame === 'zanshin') {
      pose.ang = f > 0 ? Math.PI - 0.35 : 0.35;
      return pose;
    }
    if (frame.startsWith('run')) {
      // sword out to the side, trailing behind as we dash forward
      const i = +frame.slice(3);
      pose.ang = back + f * (-0.28 + (i % 3 === 0 ? 0 : 0.05));
      return pose;
    }
    if ((p.sheath === 'sheathing' || p.sheath === 'in') && !holdsMace(this) && !holdsSpear(this)) {
      const m = sayaMouth(this.samurai, frame, f);
      const L = this.katana.bladeLen || 18;
      const t = p.sheathT;
      if (p.sheath === 'sheathing' && t < 8) {
        // chiburi: a sharp flick to throw the juice off the blade
        const k = Math.min(1, t / 4);
        pose.ang = f > 0 ? -0.9 + 1.5 * k : Math.PI + 0.9 - 1.5 * k;
        return pose;
      }
      // turn the blade to the saya, then slide it home
      pose.abs = true;
      let r = 0; // how much of the blade is still out
      let ang = m.angle;
      if (p.sheath === 'sheathing') {
        if (t < 14) {
          const k = (t - 8) / 6;
          const a0 = f > 0 ? 0.6 : Math.PI - 0.6;
          ang = a0 + (m.angle - a0) * k;
          r = 1;
        } else r = 1 - Math.min(1, (t - 14) / 7);
      }
      pose.ang = ang;
      const dx = Math.cos(ang), dy = Math.sin(ang);
      pose.ox = Math.round(m.x - dx * (6 + L * r));
      pose.oy = Math.round(m.y - dy * (6 + L * r));
      pose.variant = r > 0.6 ? 'full' : r > 0.15 ? 'half' : 'hilt';
      return pose;
    }
    return pose;
  }

  katanaAngle(p, frame) {
    const f = p.facing;
    const s = p.slash;
    if (s) {
      if (s.swipe) return s.angle;
      const k = Math.min(1, s.t / Math.max(1, Math.ceil(s.dur * 0.6)));
      const e = 1 - (1 - k) * (1 - k);
      const { a0, span, dir } = arcOf(s);
      return a0 + dir * span * e;
    }
    switch (frame) {
      case 'parry': return f > 0 ? -1.75 : -1.39;
      case 'climb0': case 'climb1': return Math.PI / 2;
      case 'slide': return f > 0 ? 0.25 : Math.PI - 0.25;
      case 'dash': return f > 0 ? 0.08 : Math.PI - 0.08;
      case 'cast': return -Math.PI / 2;
      case 'hurt': return f > 0 ? -2.2 : -0.94;
      case 'wall': return f > 0 ? 2.4 : 0.74;
      case 'jump': case 'fall': return f > 0 ? -0.45 : Math.PI + 0.45;
      case 'cutHi': return f > 0 ? -2.1 : -1.04; // held high: a Moon Cut waiting
      default:
        if (frame.startsWith('run')) return f > 0 ? 0.5 : Math.PI - 0.5;
        return f > 0 ? -0.8 : Math.PI + 0.8;
    }
  }

  // The finisher close-up poses the samurai (facing, frame) without touching
  // the sim: fields are swapped for the draw and put back.
  drawPlayerPosed(g, cam) {
    const ov = this.poseOverride;
    if (!ov) return this.drawPlayer(g, cam);
    const p = this.world.player;
    const keep = { facing: p.facing, slash: p.slash, inv: p.inv };
    p.facing = ov.facing;
    p.inv = 0;
    if (ov.noTrail) p.slash = null;
    try {
      this.drawPlayer(g, cam, ov.frame);
    } finally {
      Object.assign(p, keep);
    }
  }

  drawPlayer(g, cam, frameOverride = null) {
    const w = this.world;
    const p = w.player;
    const frame = frameOverride || this.playerFrame(p);
    // cracks left by the Back-flip Slam
    for (const c of this.cracks) {
      g.globalAlpha = Math.min(1, c.t / 20);
      g.fillStyle = '#1a0f14';
      const cx = Math.round(c.x - cam.x), cy = Math.round(c.y - cam.y);
      g.fillRect(cx - 1, cy, 3, 2);
      g.fillRect(cx - 5, cy, 4, 1);
      g.fillRect(cx + 2, cy, 5, 1);
      g.fillRect(cx - 7, cy + 1, 2, 1);
      g.fillRect(cx + 7, cy + 1, 2, 1);
      g.fillRect(cx, cy + 2, 1, 2);
      g.globalAlpha = 1;
    }
    // afterimages
    for (const gh of this.ghosts) {
      g.globalAlpha = (gh.t / 14) * 0.5;
      drawSamurai(g, this.ghostAtlas, 'dash', gh.x - cam.x, gh.y - cam.y, gh.facing);
      g.globalAlpha = 1;
    }
    // whirlwind (drawn even on blink frames): a spinning steel ring
    if (w.fx.whirl) {
      const t = w.fx.whirl.t;
      const x = Math.round(p.x - cam.x), y = Math.round(p.y - cam.y);
      g.globalAlpha = 0.18;
      g.fillStyle = '#d8f0ff';
      g.beginPath();
      g.ellipse(x, y - 12, 26, 13, 0, 0, Math.PI * 2);
      g.fill();
      for (let i = 0; i < 4; i++) {
        const a = t * 0.55 + (i * Math.PI) / 2;
        for (let k = 0; k < 14; k++) {
          const aa = a - k * 0.09;
          g.fillStyle = k < 3 ? '#ffffff' : k < 8 ? '#d8f0ff' : '#7a9fd9';
          g.globalAlpha = 1 - k / 15;
          g.fillRect(Math.round(x + Math.cos(aa) * 25), Math.round(y - 12 + Math.sin(aa) * 12), 2, 2);
        }
      }
      g.globalAlpha = 1;
    }
    if (p.gliding && this.time % 10 === 0) this.parts.spawn({ x: p.x + (Math.random() - 0.5) * 10, y: p.y - 22, vx: 0, vy: -0.2, g: 0, life: 18, color: '#f4f0ff' });
    if (p.inv > 0 && p.state !== 'dash' && p.state !== 'dead' && Math.floor(p.inv / 3) % 2 === 1) return;
    const x = Math.round(p.x - cam.x), y = Math.round(p.y - cam.y);
    // mirror guard bubble
    if (w.fx.mirror > 0) {
      const r = 18 + Math.round(Math.sin(this.time * 0.3));
      g.globalAlpha = 0.35 + 0.15 * Math.sin(this.time * 0.4);
      disc(g, x, y - 12, r, '#9fc8ff');
      g.globalAlpha = 1;
      ring(g, x, y - 12, r, '#ffffff');
      for (let i = 0; i < 6; i++) {
        const a = this.time * 0.05 + (i * Math.PI) / 3;
        g.fillStyle = '#ffffff';
        g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - 12 + Math.sin(a) * r), 2, 2);
      }
    }
    g.fillStyle = 'rgba(0,0,0,0.25)';
    if (p.grounded) g.fillRect(x - 5, y - 1, 10, 2);
    // running dust kicked up behind
    if (p.grounded && Math.abs(p.vx) > 1.1 && this.time % 6 === 0 && quality.tier.particles !== false) {
      this.parts.spawn({ x: p.x - p.facing * 5, y: p.y - 1, vx: -p.facing * 0.4, vy: -0.25, g: -0.005, life: 16, size: 2, color: '#d8c8a8' });
    }
    // spinning cuts turn the body with the blade
    const spin = p.slash && ['blossom', 'swallow', 'whirl'].includes(p.slash.move) && (p.slash.t >> 2) % 2 ? -1 : 1;
    const sp = this.swordPose(p, frame);
    const ang = sp.ang;
    const ho = sp.abs ? { x: sp.ox, y: sp.oy } : (() => { const h = handOffset(this.samurai, frame, p.facing); return { x: h.x + sp.ox, y: h.y + sp.oy }; })();
    const behind = frame === 'climb0' || frame === 'climb1' || frame === 'wall';
    // the back-flip turns the whole body over in quarter turns (pixel-exact)
    const flipping = p.state === 'flip' && p.flip.phase === 'flip';
    if (flipping) {
      const q = Math.min(3, Math.floor((p.flip.t * 4) / FLIP_FRAMES) + 1);
      g.save();
      g.translate(x, y - 14);
      g.rotate(-p.facing * q * (Math.PI / 2));
      g.translate(-x, -(y - 14));
    }
    const mace = holdsMace(this) || holdsSpear(this); // carried on the back
    drawSpeed(g, this, p, x, y);
    if (mace) { drawCue(g, this, cam); drawRing(g, this, p, x, y); drawBack(g, this, p, frame, x, y); }
    else if (!behind) drawSecond(g, this, p, frame, x, y);
    if (frame !== 'dead' && behind && !mace) drawKatana(g, this.katana, x + ho.x, y + ho.y, ang, p.facing, sp.variant);
    drawSamurai(g, this.samurai, frame, x, y, p.facing * spin);
    if (frame !== 'dead' && !behind) {
      if (this.katana.glow && quality.tier.glow && this.time % 3 === 0 && sp.variant === 'full') {
        const r = 10 + Math.random() * 16;
        this.parts.spawn({ x: p.x + ho.x + Math.cos(ang) * r, y: p.y + ho.y + Math.sin(ang) * r, vx: 0, vy: -0.3, g: 0, life: 14, color: this.katana.glow });
      }
      if (mace) drawHeld(g, this, p, frame, x, y, sp);
      else drawKatana(g, this.katana, x + ho.x, y + ho.y, ang, p.facing, sp.variant);
      if (holdsSpear(this)) drawPoint(g, this, p, x + ho.x, y + ho.y, lanceAngle(w, p));
      else if ((this.glintT > 0 || p.chargeT >= CHARGE_FRAMES) && sp.variant === 'full' && !(mace && !p.chargeT)) this.drawGlint(g, x + ho.x, y + ho.y, ang, p.chargeT >= CHARGE_FRAMES);
    }
    if (flipping) g.restore();
    // the dive: speed lines streaming up behind the falling blade
    if (p.state === 'flip' && p.flip.phase === 'dive') {
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 3; i++) {
        const lx = x - 4 + i * 4, len = 10 + ((this.time + i * 3) % 7);
        g.globalAlpha = 0.55 - i * 0.12;
        g.fillRect(lx, y - 30 - len, 1, len);
      }
      g.globalAlpha = 1;
    }
    // slash trail
    if (p.slash) this.drawSlashTrail(g, p, x, y + (p.state === 'slide' ? -7 : -14));
    // name above head
    if (p.state !== 'dead') {
      const lab = font.label(p.name, '#f4ecd8');
      const top = headTop(this.samurai, frame);
      g.drawImage(lab, Math.round(x - lab.width / 2), Math.round(y + top - lab.height - 3));
    }
    // demon roar mask
    if (this.maskT > 0) {
      const k = this.maskT / 40;
      g.globalAlpha = Math.min(1, k * 2);
      const m = this.mask;
      const sc = 1 + (1 - k) * 0.6;
      g.drawImage(m, Math.round(x - (m.width * sc) / 2), Math.round(y - 50 - (m.height * sc) / 2), Math.round(m.width * sc), Math.round(m.height * sc));
      g.globalAlpha = 1;
    }
  }

  drawSlashTrail(g, p, cx, cy) {
    const s = p.slash;
    const reach = this.world.stats.reachPx;
    if (s.swipe) {
      const k = 1 - s.t / s.dur;
      g.globalAlpha = Math.max(0, k);
      const sw = s.swipe;
      const cam = this.world.camera;
      const n = Math.ceil(Math.hypot(sw.x1 - sw.x0, sw.y1 - sw.y0));
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const px = Math.round(sw.x0 + (sw.x1 - sw.x0) * u - Math.round(cam.x)), py = Math.round(sw.y0 + (sw.y1 - sw.y0) * u - Math.round(cam.y));
        g.fillStyle = '#ffffff';
        g.fillRect(px, py, 2, 2);
        if (i % 2) {
          g.fillStyle = this.bladeColor;
          g.fillRect(px, py + 2, 1, 1);
        }
      }
      g.globalAlpha = 1;
      return;
    }
    const activeEnd = Math.ceil(s.dur * 0.6);
    if (s.t > activeEnd + 4) return;
    const k = Math.min(1, s.t / activeEnd);
    const e = 1 - (1 - k) * (1 - k);
    const fade = s.t > activeEnd ? 1 - (s.t - activeEnd) / 4 : 1;
    if (holdsSpear(this) && THRUSTS.has(s.move)) return drawThrust(g, this, s, cx, cy, reach * (s.reach || 1) + 4, k, fade);
    if (THRUSTS.has(s.move) || s.move === 'crossing') {
      this.drawStabTrail(g, s, cx, cy, reach * 1.35, k, fade);
      if (s.move === 'twincounter' && s.t > 2) this.drawStabTrail(g, { angle: s.angle + 0.12 }, cx, cy - 5, reach * 1.2, k, fade);
      return;
    }
    const arc = arcOf(s);
    if (s.move === 'xslash' || s.move === 'scissor') {
      // the second blade's cut, crossing the first
      const two = s.move === 'xslash' ? { a0: arc.a0 + arc.dir * arc.span, span: arc.span, dir: -arc.dir } : { a0: arc.a0 + arc.dir * 0.5, span: arc.span * 0.9, dir: arc.dir, r: 0.72 };
      this.drawArcTrail(g, p, s, cx, cy, reach, two, e, fade, this.bladeColor2);
    }
    this.drawArcTrail(g, p, s, cx, cy, reach, arc, e, fade, null);
  }

  drawArcTrail(g, p, s, cx, cy, reach, { a0, span, dir, r: rk = 1 }, e, fade, color) {
    const sweep = span * e;
    // a horizontal cut and the low sweep are flat ellipses (the cut goes round
    // the body); the sweep hugs the ground
    const flat = s.move === 'horizontal' || s.move === 'swallow' || s.move === 'whirl' ? 0.34 : s.move === 'sweep' ? 0.28 : s.move === 'blossom' ? 0.5 : 1;
    if (s.move === 'sweep') cy += p.state === 'slide' ? 4 : 10;
    const r1 = reach * (s.move === 'sweep' ? 1.1 : (MOVES[s.move] && MOVES[s.move].reach) || 1) * rk, r0 = reach * 0.45 * rk;
    if (holdsMace(this)) return drawSwing(g, this, cx, cy, r1, { a0, span, dir }, e, fade, flat);
    // Rasterise the crescent per pixel into a buffer (no overlapping alpha).
    const S = Math.ceil(r1) * 2 + 4, C = S / 2;
    if (!this.trail || this.trail.width < S) {
      this.trail = makeCanvas(S, S);
      this.trailG = ctx2d(this.trail);
      this.trailImg = this.trailG.createImageData(S, S);
    }
    const img = this.trailImg, d = img.data, W = img.width;
    d.fill(0);
    const bc = PixelBuf.rgb(color ? color : s.move === 'blossom' ? '#ff9ecb' : s.move === 'moon' ? '#ffe28a' : s.move === 'rising' ? '#ff9a4a' : this.bladeColor);
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const dx = x + 0.5 - C, dy = y + 0.5 - C;
        const r = Math.hypot(dx, dy);
        if (r > r1 || r < r0) continue;
        let da = (Math.atan2(dy, dx) - a0) * dir;
        da = ((da % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        if (da > sweep) continue;
        const u = sweep > 0 ? da / sweep : 1;
        const rIn = r1 - (r1 - r0) * (0.2 + 0.8 * u);
        if (r < rIn) continue;
        const o = (y * W + x) * 4;
        if (r > r1 - 1.6) { d[o] = 255; d[o + 1] = 255; d[o + 2] = 255; d[o + 3] = 255; }
        else if (u > 0.65) { d[o] = bc[0]; d[o + 1] = bc[1]; d[o + 2] = bc[2]; d[o + 3] = 230; }
        else { d[o] = 216; d[o + 1] = 228; d[o + 2] = 240; d[o + 3] = Math.round(70 + 130 * u); }
      }
    }
    this.trailG.putImageData(img, 0, 0);
    g.globalAlpha = 0.9 * fade;
    if (flat < 1) g.drawImage(this.trail, 0, 0, S, S, Math.round(cx - C), Math.round(cy - C * flat), S, Math.round(S * flat));
    else g.drawImage(this.trail, 0, 0, S, S, Math.round(cx - C), Math.round(cy - C), S, S);
    g.globalAlpha = 1;
  }

  // A point of light running down the blade (or resting at the tip, charged).
  drawGlint(g, hx, hy, ang, charged) {
    const L = this.katana.bladeLen || 18;
    const u = charged && !this.glintT ? 1 : 1 - this.glintT / 18;
    const d = 6 + L * u;
    const x = Math.round(hx + Math.cos(ang) * d), y = Math.round(hy + Math.sin(ang) * d);
    const r = charged ? 2 + ((this.time >> 2) % 3) : 3;
    g.fillStyle = '#ffffff';
    g.fillRect(x - r, y, r * 2 + 1, 1);
    g.fillRect(x, y - r, 1, r * 2 + 1);
    g.fillRect(x - 1, y - 1, 3, 3);
  }

  // Slash marks left by special powers: they stay on the fruit for a moment.
  drawPowerMarks(g, cam) {
    for (const m of this.powerMarks) {
      const f = this.world.fruits.find((o) => o.id === m.id && !o.dead);
      if (f) { m.x = f.x; m.y = f.y - f.r; }
      const age = 26 - m.t;
      const open = Math.min(1, age / 4), thin = m.t < 12 ? m.t / 12 : 1;
      const L = m.r * 1.5 + 9, ca = Math.cos(m.a), sa = Math.sin(m.a);
      const x = m.x - cam.x, y = m.y - cam.y;
      for (const [wide, col, al] of [[5, m.color, 0.55], [3, m.color, 1], [1, '#ffffff', 1]]) {
        g.globalAlpha = al * thin;
        g.fillStyle = col;
        for (let i = -L; i <= -L + L * 2 * open; i++) {
          const w = Math.max(1, Math.round(wide * thin * Math.min(1, (1 - Math.abs(i) / L) * 2)));
          g.fillRect(Math.round(x + ca * i - w / 2), Math.round(y + sa * i - w / 2), w, w);
        }
      }
      // a touch of the element
      if (m.el && m.t % 6 === 0) this.parts.spawn({ x: m.x + (Math.random() - 0.5) * m.r, y: m.y, vx: 0, vy: m.el === 'frost' ? 0.4 : -0.6, g: 0, life: 16, color: m.color });
    }
    g.globalAlpha = 1;
  }

  // The stab: a straight thrust line with a star at the tip.
  drawStabTrail(g, s, cx, cy, len, k, fade) {
    const th = Math.min(1, k * 1.8);
    const dx = Math.cos(s.angle), dy = Math.sin(s.angle);
    const L = Math.round(len * th);
    g.globalAlpha = 0.9 * fade;
    for (let i = 6; i <= L; i++) {
      const px = Math.round(cx + dx * i), py = Math.round(cy + dy * i);
      const u = i / Math.max(1, L);
      g.fillStyle = u > 0.7 ? '#ffffff' : this.bladeColor;
      g.fillRect(px, py, 2, u > 0.4 ? 2 : 1);
    }
    if (th >= 1) {
      const tx = Math.round(cx + dx * L), ty = Math.round(cy + dy * L);
      const r = 2 + Math.round(3 * fade);
      g.fillStyle = '#ffffff';
      g.fillRect(tx - r, ty, r * 2 + 1, 1);
      g.fillRect(tx, ty - r, 1, r * 2 + 1);
      g.fillRect(tx - 1, ty - 1, 3, 3);
    }
    g.globalAlpha = 1;
  }

  drawProjectiles(g, cam) {
    for (const pr of this.world.projectiles) {
      if (pr.dead) continue;
      const x = Math.round(pr.x - cam.x), y = Math.round(pr.y - cam.y);
      switch (pr.type) {
        case 'spike': {
          const a = Math.atan2(pr.vy, pr.vx);
          const c = pr.owner === 'player' ? '#9ff0ff' : '#fff3c0';
          for (let i = 0; i < 5; i++) {
            g.fillStyle = i === 0 ? '#1a0f14' : c;
            g.fillRect(Math.round(x - Math.cos(a) * i), Math.round(y - Math.sin(a) * i), 1, 1);
          }
          g.fillStyle = pr.owner === 'player' ? '#ffffff' : '#c9a030';
          g.fillRect(Math.round(x - Math.cos(a) * 5), Math.round(y - Math.sin(a) * 5), 1, 1);
          break;
        }
        case 'seed':
          g.fillStyle = pr.owner === 'player' ? '#9ff0ff' : '#1d1b22';
          g.fillRect(x - 1, y - 1, 3, 2);
          g.fillStyle = '#ffffff';
          g.fillRect(x - 1, y - 1, 1, 1);
          break;
        case 'shockwave':
        case 'quake': {
          const col = pr.type === 'quake' ? ['#9a6a40', '#d8c8a8'] : ['#d8c8a8', '#ffffff'];
          for (let i = -4; i <= 4; i++) {
            const h = Math.round(8 - Math.abs(i) * 1.5 + Math.sin(this.time * 0.8 + i) * 2);
            if (h <= 0) continue;
            g.fillStyle = col[(i + 8) % 2];
            g.fillRect(x + i, y + 6 - h, 1, h);
          }
          break;
        }
        case 'flameArc': {
          const a = pr.angle ?? Math.atan2(pr.vy, pr.vx);
          for (let i = -6; i <= 6; i++) {
            const t = i / 6;
            const aa = a + t * 1.2;
            for (let r = 6; r <= 12 - Math.abs(t) * 5; r++) {
              g.fillStyle = r > 10 - Math.abs(t) * 5 ? '#ffe28a' : r > 8 ? '#ff7a2e' : '#ff3f1e';
              g.fillRect(Math.round(x + Math.cos(aa) * r - Math.cos(a) * 6), Math.round(y + Math.sin(aa) * r - Math.sin(a) * 6), 1, 1);
            }
          }
          break;
        }
        case 'peel': {
          const a = pr.age * 0.35;
          const c = pr.owner === 'player' ? '#9ff0ff' : '#f6d83a';
          for (let i = -3; i <= 3; i++) {
            const px = Math.round(x + Math.cos(a) * i), py = Math.round(y + Math.sin(a) * i - Math.abs(i) * 0.6);
            g.fillStyle = '#1a0f14';
            g.fillRect(px - 1, py - 1, 3, 3);
          }
          for (let i = -3; i <= 3; i++) {
            g.fillStyle = Math.abs(i) === 3 ? '#5a4a2a' : c;
            g.fillRect(Math.round(x + Math.cos(a) * i), Math.round(y + Math.sin(a) * i - Math.abs(i) * 0.6), 1, 1);
          }
          break;
        }
        case 'rainseed':
          g.fillStyle = '#1a0f14';
          g.fillRect(x - 2, y - 3, 4, 6);
          g.fillStyle = pr.owner === 'player' ? '#9ff0ff' : pr.color || '#7a3aa8';
          g.fillRect(x - 1, y - 2, 2, 4);
          break;
        case 'xcut':
          g.globalAlpha = Math.min(1, pr.life / 10);
          drawX(g, x, y, 15, pr.angle, this.bladeColor2);
          g.globalAlpha = 1;
          break;
        case 'xwave':
          g.globalAlpha = Math.min(1, pr.life / 8);
          drawX(g, x, y - 2, 11 + (this.time % 4 < 2 ? 1 : 0), Math.PI / 2, this.bladeColor);
          g.globalAlpha = 1;
          break;
        case 'wave': {
          const a = pr.angle;
          for (let i = -5; i <= 5; i++) {
            const t = i / 5;
            const aa = a + t * 1.1;
            g.fillStyle = Math.abs(i) < 3 ? '#ffffff' : '#ffe95c';
            g.fillRect(Math.round(x + Math.cos(aa) * 6), Math.round(y + Math.sin(aa) * 6), 1, 1);
          }
          break;
        }
        case 'pool': {
          const k = Math.min(1, pr.life / 40, pr.age / 8);
          const rr = Math.round(pr.r * k);
          g.globalAlpha = 0.75;
          g.fillStyle = '#1a0f14';
          g.fillRect(x - rr - 1, y - 2, rr * 2 + 2, 4);
          g.fillStyle = pr.color || '#d8f04a';
          g.fillRect(x - rr, y - 1, rr * 2, 2);
          if ((this.time + pr.x) % 20 < 3) { g.fillStyle = '#ffffff'; g.fillRect(x - rr + ((this.time * 3) % Math.max(1, rr * 2)), y - 3, 1, 1); }
          g.globalAlpha = 1;
          break;
        }
        case 'acid':
          g.fillStyle = '#1a0f14';
          g.fillRect(x - 2, y - 2, 5, 5);
          g.fillStyle = pr.owner === 'player' ? '#9ff0ff' : '#d8f04a';
          g.fillRect(x - 1, y - 1, 3, 3);
          break;
        case 'flame': {
          // a flickering tongue of fire: wide at the base, licking upward
          const fade = pr.life < 16 ? pr.life / 16 : 1;
          const fl = (this.time + (pr.x | 0)) % 6 < 3 ? 1 : 0;
          const base = pr.lingers ? y + 4 : y + 2;
          const hgt = Math.round((pr.lingers ? 10 : 7) * fade) + fl;
          const cols = ['#c0281a', '#ff5a1e', '#ffa02a', '#ffe28a'];
          for (let r = 0; r < hgt; r++) {
            const k = r / hgt;
            const half = Math.max(0, Math.round((1 - k) * (pr.lingers ? 4 : 3) + (r % 2 && fl ? 0.5 : 0)));
            const sway = Math.round(Math.sin((this.time + r * 3 + pr.x) * 0.35) * k * 1.5);
            g.fillStyle = cols[Math.min(3, Math.floor(k * 2.2 + (half < 2 ? 1 : 0)))];
            g.fillRect(x - half + sway, base - r, half * 2 + 1, 1);
          }
          g.fillStyle = '#fff6c8';
          g.fillRect(x, base - 2, 1, 2);
          break;
        }
        case 'kunai': {
          const a = pr.angle ?? Math.atan2(pr.vy, pr.vx);
          for (let i = 0; i < 6; i++) {
            g.fillStyle = i < 2 ? '#e8ecf8' : i < 4 ? '#8a8f99' : '#c0283a';
            g.fillRect(Math.round(x - Math.cos(a) * i), Math.round(y - Math.sin(a) * i), 1, 1);
          }
          break;
        }
        case 'tide': {
          // a curling crest of water
          const d = pr.vx > 0 ? 1 : -1;
          for (let r = 0; r < 14; r++) {
            const k = r / 14;
            const w2 = Math.round(3 + (1 - k) * 5);
            g.fillStyle = r < 3 ? '#e8fbff' : r < 8 ? '#5ad0ff' : '#2a8ac0';
            g.fillRect(Math.round(x - d * w2 * 0.5 + d * k * 4) - (d < 0 ? w2 : 0), y + 8 - 14 + r, w2, 1);
          }
          g.fillStyle = '#ffffff';
          g.fillRect(x + d * 3, y - 6, 2, 1);
          break;
        }
        case 'crystal': {
          g.fillStyle = '#e8fbff';
          g.fillRect(x - 1, y - 2, 2, 4);
          g.fillStyle = '#9ff0ff';
          g.fillRect(x - 2, y - 1, 4, 2);
          break;
        }
        case 'shuriken': {
          // a spinning four-point star
          const a = pr.age * 0.5;
          const c = pr.owner === 'player' ? '#9ff0ff' : '#f2d23a';
          g.fillStyle = '#1a0f14';
          g.fillRect(x - 2, y - 2, 5, 5);
          for (let k = 0; k < 4; k++) {
            const aa = a + (k * Math.PI) / 2;
            for (let r = 1; r <= 4; r++) {
              g.fillStyle = r === 4 ? '#ffffff' : c;
              g.fillRect(Math.round(x + Math.cos(aa) * r), Math.round(y + Math.sin(aa) * r), 1, 1);
            }
          }
          g.fillStyle = '#7a5a1a';
          g.fillRect(x, y, 1, 1);
          break;
        }
        case 'snowball': {
          const r = pr.r;
          g.fillStyle = '#1a0f14';
          g.fillRect(x - r - 1, y - r, r * 2 + 2, r * 2);
          g.fillRect(x - r, y - r - 1, r * 2, r * 2 + 2);
          g.fillStyle = pr.owner === 'player' ? '#cff4ff' : '#f4fbff';
          g.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2);
          g.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2);
          g.fillStyle = '#a8c8e0';
          const sp = Math.floor(pr.age / 3) % 4;
          g.fillRect(x - r + 1 + sp, y + r - 3, 3, 2);
          g.fillRect(x + r - 4 - sp, y - 1, 2, 2);
          if (this.time % 4 === 0) this.parts.spawn({ x: pr.x - Math.sign(pr.vx) * r, y: pr.y + r - 1, vx: -pr.vx * 0.2, vy: -0.6, life: 10, color: '#ffffff' });
          break;
        }
        case 'icicle': {
          g.fillStyle = '#1a0f14';
          g.fillRect(x - 2, y - 7, 5, 12);
          for (let k = 0; k < 11; k++) {
            const hw = k < 7 ? 1 : 0;
            g.fillStyle = k < 3 ? '#e8fbff' : k < 8 ? '#9fdcff' : '#ffffff';
            g.fillRect(x - hw, y - 6 + k, hw * 2 + 1, 1);
          }
          break;
        }
        case 'bolt':
        case 'tendril':
          // drawn as strikes (see drawStrikes) so they stay visible for their whole life
          break;
        case 'blightwave': {
          const d = pr.vx > 0 ? 1 : -1;
          for (let r = 0; r < 12; r++) {
            const k = r / 12;
            const w2 = Math.round(2 + (1 - k) * 5 + Math.sin(this.time * 0.5 + r) * 1);
            g.fillStyle = r < 2 ? '#e0c0ff' : r < 7 ? '#9b6bd6' : '#5a2a7a';
            g.fillRect(Math.round(x + d * k * 3) - (d < 0 ? w2 : 0), y + 6 - 12 + r, w2, 1);
          }
          if (this.time % 3 === 0) this.parts.spawn({ x: pr.x, y: pr.y - 4, vx: -pr.vx * 0.1, vy: -0.5, g: 0, life: 16, color: '#9b6bd6' });
          break;
        }
        case 'boulder': {
          disc(g, x, y, 8, '#1a0f14');
          disc(g, x, y, 7, '#6a5a48');
          disc(g, x - 1, y - 1, 5, '#a89078');
          g.fillStyle = '#e8dcc0';
          g.fillRect(x - 4, y - 5, 3, 2);
          g.fillStyle = '#1a0f14';
          const k = Math.floor(this.time / 6) % 4;
          g.fillRect(x + [2, -1, -3, 1][k], y + [1, 3, 0, -3][k], 3, 1);
          break;
        }
        case 'bomb':
          g.fillStyle = '#1a0f14';
          g.fillRect(x - 3, y - 3, 7, 7);
          g.fillStyle = '#c0283a';
          g.fillRect(x - 2, y - 2, 5, 5);
          if (this.time % 6 < 3) { g.fillStyle = '#ffe28a'; g.fillRect(x, y - 5, 1, 2); }
          break;
        default:
          g.fillStyle = '#fff';
          g.fillRect(x - 1, y - 1, 2, 2);
      }
    }
  }

  // Ground warnings: where icicles, lightning and tendrils will land.
  drawMarks(g, cam) {
    for (const m of this.marks) {
      const x = Math.round(m.x - cam.x), y = Math.round(m.y - cam.y);
      if (x < -10 || x > cam.w + 10) continue;
      const blink = m.t < 16 ? this.time % 4 < 2 : this.time % 10 < 6;
      if (!blink) continue;
      const col = m.kind === 'icicle' ? '#cff4ff' : m.kind === 'bolt' ? '#ffe95c' : '#c08aff';
      const hw = m.kind === 'bolt' ? 6 : 5;
      g.fillStyle = '#1a0f14';
      g.fillRect(x - hw - 1, y - 2, hw * 2 + 3, 3);
      g.fillStyle = col;
      g.fillRect(x - hw, y - 1, hw * 2 + 1, 1);
      if (m.kind === 'bolt') { g.fillRect(x, y - 6, 1, 3); g.fillRect(x - 3, y - 4, 1, 2); g.fillRect(x + 3, y - 4, 1, 2); }
      if (m.kind === 'tendril') { g.fillRect(x - 2, y - 3, 1, 2); g.fillRect(x + 2, y - 3, 1, 2); }
    }
  }

  // Lightning columns and blight tendrils (strike projectiles).
  drawStrikes(g, cam) {
    for (const pr of this.world.projectiles) {
      if (pr.dead || (pr.type !== 'bolt' && pr.type !== 'tendril')) continue;
      const x = Math.round(pr.x - cam.x), y1 = Math.round(pr.gy - cam.y), y0 = Math.round(pr.gy - pr.h - cam.y);
      if (pr.type === 'bolt') {
        let px = x;
        for (let y = Math.max(-4, y0 - 200); y < y1; y += 4) {
          const nx = x + Math.round(Math.sin(y * 0.37 + pr.x + this.time * 1.7) * 3);
          g.fillStyle = '#ffe95c';
          g.fillRect(Math.min(px, nx) - 1, y, Math.abs(nx - px) + 3, 4);
          g.fillStyle = '#ffffff';
          g.fillRect(Math.min(px, nx), y, Math.abs(nx - px) + 1, 4);
          px = nx;
        }
        if (pr.age < 3) { g.globalAlpha = 0.25; g.fillStyle = '#fff6c0'; g.fillRect(x - 10, Math.max(0, y0 - 200), 21, y1 - Math.max(0, y0 - 200)); g.globalAlpha = 1; }
      } else {
        // a tendril bursts up and curls
        const life = Math.min(1, pr.age / 6) * Math.min(1, pr.life / 6);
        const top = Math.round(y1 - pr.h * life);
        for (let y = top; y < y1; y++) {
          const k = (y - top) / Math.max(1, y1 - top);
          const sway = Math.round(Math.sin(y * 0.2 + this.time * 0.3) * (1 - k) * 4);
          const hw = Math.round(1 + k * 4);
          g.fillStyle = '#1a0f14';
          g.fillRect(x - hw - 1 + sway, y, hw * 2 + 3, 1);
          g.fillStyle = k < 0.15 ? '#e0a0c0' : (y & 3) === 0 ? '#3a0a1e' : '#6a1a3a';
          g.fillRect(x - hw + sway, y, hw * 2 + 1, 1);
        }
      }
    }
  }

  // Effects that sit over the whole world: spirit blades, stopped time,
  // the awakening and the Matriarch's blizzard.
  drawWorldFx(g, cam, vw, vh) {
    const w = this.world;
    const p = w.player;
    const fx = w.fx;
    if (fx.blades) {
      const b = fx.blades;
      for (let i = 0; i < 3; i++) {
        const a = b.a + (i * Math.PI * 2) / 3;
        const bx = Math.round(p.x + Math.cos(a) * 26 - cam.x), by = Math.round(p.y - 12 + Math.sin(a) * 18 - cam.y);
        const ta = a + Math.PI / 2;
        for (let k = -4; k <= 4; k++) {
          g.fillStyle = Math.abs(k) > 2 ? '#9fe8ff' : '#ffffff';
          g.fillRect(Math.round(bx + Math.cos(ta) * k), Math.round(by + Math.sin(ta) * k), 1, 1);
        }
        if (this.time % 3 === 0) this.parts.spawn({ x: bx + cam.x, y: by + cam.y, vx: 0, vy: 0, g: 0, life: 10, color: '#9fe8ff' });
      }
    }
    if (fx.timestop) {
      // the world goes grey-violet; cuts flash white across it
      g.globalAlpha = 0.28;
      g.fillStyle = '#2a2448';
      g.fillRect(0, 0, vw, vh);
      g.globalAlpha = 1;
    }
    for (const c of this.cutFlashes) {
      const ca = Math.cos(c.a), sa = Math.sin(c.a);
      g.fillStyle = c.t > 4 ? '#ffffff' : '#ff3f5e';
      for (let i = -c.len; i <= c.len; i++) g.fillRect(Math.round(c.x + ca * i - cam.x), Math.round(c.y + sa * i - cam.y), 1, 1);
    }
    if (w.stats.awakened && !p.dead && this.time % 4 === 0 && quality.tier.glow) {
      const hues = ['#ff3f5e', '#ffcf4a', '#7dff8a', '#5ad0ff', '#b07aff'];
      this.parts.spawn({ type: 'spark', x: p.x + (Math.random() - 0.5) * 14, y: p.y - 6 - Math.random() * 20, vx: 0, vy: -0.6, g: 0, life: 16, color: hues[(this.time >> 2) % 5] });
    }
    if (w.blizzard) {
      g.globalAlpha = 0.12;
      g.fillStyle = '#e8f4ff';
      g.fillRect(0, 0, vw, vh);
      g.globalAlpha = 1;
    }
  }

  drawTrails(g, cam) {
    for (const t of this.trails) {
      if (t.kind === 'impact') drawImpact(g, t, cam);
      if (t.kind !== 'cut') continue;
      const ca = Math.cos(t.angle), sa = Math.sin(t.angle);
      g.globalAlpha = t.t / 8;
      g.fillStyle = '#ffffff';
      for (let i = -t.len / 2; i <= t.len / 2; i++) g.fillRect(Math.round(t.x + ca * i - cam.x), Math.round(t.y + sa * i - cam.y), 1, 1);
      g.globalAlpha = 1;
    }
    for (const b of this.bolts) {
      g.globalAlpha = Math.min(1, b.t / 8);
      for (let i = 1; i < b.pts.length; i++) {
        const [x0, y0] = b.pts[i - 1], [x1, y1] = b.pts[i];
        const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
        for (let k = 0; k <= n; k++) {
          const px = Math.round(x0 + ((x1 - x0) * k) / n - cam.x), py = Math.round(y0 + ((y1 - y0) * k) / n - cam.y);
          g.fillStyle = '#ffe95c';
          g.fillRect(px, py - 1, 1, 3);
          g.fillStyle = '#ffffff';
          g.fillRect(px, py, 1, 1);
        }
      }
      g.globalAlpha = 1;
    }
    for (const c of this.chains) {
      const n = 8;
      g.fillStyle = '#ffe95c';
      for (let k = 0; k <= n; k++) {
        const u = k / n;
        g.fillRect(Math.round(c.x0 + (c.x1 - c.x0) * u - cam.x + (Math.random() - 0.5) * 4), Math.round(c.y0 + (c.y1 - c.y0) * u - cam.y + (Math.random() - 0.5) * 4), 2, 2);
      }
    }
  }

  drawOverlays(g, cam) {
    const w = this.world;
    // enemy health bars (only once damaged)
    for (const f of w.fruits) {
      if (f.dead || f.barT <= 0 || f.boss) continue;
      const bw = Math.max(12, Math.round(f.r * 2));
      const x = Math.round(f.x - bw / 2 - cam.x), y = Math.round(f.y - f.r * 2 - 7 - cam.y);
      g.globalAlpha = Math.min(1, f.barT / 30);
      g.fillStyle = '#1a0f14';
      g.fillRect(x - 1, y - 1, bw + 2, 4);
      g.fillStyle = '#5a1a22';
      g.fillRect(x, y, bw, 2);
      g.fillStyle = hpColor(f.hp / f.maxHp);
      g.fillRect(x, y, Math.max(1, Math.round((bw * f.hp) / f.maxHp)), 2);
      g.globalAlpha = 1;
    }
    if (w.fx.vortex) {
      const v = w.fx.vortex;
      g.globalAlpha = 0.25;
      ring(g, Math.round(v.x - cam.x), Math.round(v.y - cam.y), 40 + Math.round(Math.sin(this.time * 0.2) * 3), '#ff9ecb');
      g.globalAlpha = 1;
    }
  }
}

function sampleBottom(img) {
  if (!img._bottom) {
    const d = img.getContext('2d').getImageData(Math.floor(img.width / 2), img.height - 1, 1, 1).data;
    img._bottom = `rgb(${d[0]},${d[1]},${d[2]})`;
  }
  return img._bottom;
}
function w0(r) {
  return r.world.level;
}

// A jagged lightning path from (x0, y0) down to (x1, y1).
function jag(x0, y0, x1, y1) {
  const pts = [[x0, y0]];
  const n = 7;
  for (let i = 1; i < n; i++) pts.push([x0 + ((x1 - x0) * i) / n + (Math.random() - 0.5) * 10, y0 + ((y1 - y0) * i) / n]);
  pts.push([x1, y1]);
  return pts;
}
