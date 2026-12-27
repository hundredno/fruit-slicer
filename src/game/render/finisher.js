// Finisher close-up (prompt_3): on a Perfect Cut kill, a triple cut, or the
// last blow on a captain or boss, the world stops. Slow motion; the camera
// pushes in on your samurai's face, with their back to the enemy; they turn
// to face it; a big slash mark opens across the enemy at an angle, and only
// then does it fall apart along that line.
//
// Presentation only: the sim is frozen while this runs (the level scene does
// not step it), and the events of the killing frame are held back and handed
// over when the cut lands, so juice, loot text and the scene's own handlers
// all happen then, in their usual order.
import { makeCanvas, ctx2d } from '../../gfx/canvas.js';
import { facePortrait } from '../../gfx/samurai.js';
import { fruitSprite } from '../../gfx/fruitArt.js';
import { font } from '../../gfx/font.js';
import { audio } from '../../core/audio.js';
import { settings } from '../../core/settings.js';
import { shownGear } from '../../core/a11y.js';

export const FIN_COOLDOWN = 480; // frames between close-ups (bosses ignore it)

// Phase ends, in frames (60 per second, real time).
const IN = 6, FACE = 34, TURN = 50, MARK = 6, SPLIT = 20, SLASH_LEN = 34, OUT = 14;

// Which kills in this frame's events earn a close-up? Returns null or
// { victims, reason }.
export function finisherTrigger(events, world, lastFrame) {
  if (settings.finishers === false) return null;
  if ((world.state !== 'play' && world.state !== 'clearing') || world.player.state === 'dead') return null;
  const kills = events.filter((e) => e.type === 'kill' && e.byPlayer && !e.summoned);
  if (!kills.length) return null;
  const boss = kills.find((k) => k.boss);
  const ready = world.frame - lastFrame >= FIN_COOLDOWN;
  let reason = null;
  if (boss) reason = boss.actBoss ? 'boss' : 'captain';
  else if (ready && kills.some((k) => k.slashKills >= 3)) reason = 'triple';
  else if (ready && kills.some((k) => k.perfect)) reason = 'perfect';
  if (!reason) return null;
  return { victims: kills, reason };
}

// Keep the mark on a clear diagonal, 25-55 degrees off level: a slash "at an
// angle", leaning the way the cut went.
export function diagonal(a, side) {
  const m = ((a % Math.PI) + Math.PI) % Math.PI; // 0..PI
  const lo = 0.44, hi = 0.88;
  if (Math.abs(m - Math.PI / 2) < 0.08) return side > 0 ? Math.PI - 0.7 : 0.7;
  if (m < Math.PI / 2) return Math.min(hi, Math.max(lo, m));
  return Math.min(Math.PI - lo, Math.max(Math.PI - hi, m));
}

const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - (1 - k) * (1 - k));
const smooth = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

export class Finisher {
  constructor(renderer, world, trig, held) {
    this.r = renderer;
    this.w = world;
    this.held = held; // the frame's events, released at the cut
    this.victims = trig.victims;
    this.reason = trig.reason;
    this.t = 0;
    this.released = false;
    const p = world.player;
    // where the enemy is: the victims' middle
    let vx = 0, vy = 0;
    for (const v of this.victims) { vx += v.x; vy += v.y; }
    this.vx = vx / this.victims.length;
    this.vy = vy / this.victims.length;
    this.side = this.vx >= p.x ? 1 : -1; // the enemy is to this side of us
    this.angle = diagonal(this.victims[0].cutAngle, this.side);
    for (const v of this.victims) {
      v.cutAngle = this.angle; // they fall apart along the mark
      v.offset = 0;
    }
    let spread = 0;
    for (const v of this.victims) spread = Math.max(spread, Math.hypot(v.x - this.vx, v.y - this.vy) + v.r);
    this.spread = Math.max(14, spread);
    this.boss = this.reason === 'boss' || this.reason === 'captain';
    this.slash = TURN + (this.boss ? 12 : 0); // when the mark opens
    this.end = this.slash + SLASH_LEN + OUT;
    // the face, open and narrowed eyes, baked once per close-up
    const gear = renderer.gear || { equipped: {}, dyes: {} };
    this.faceOpen = facePortrait(shownGear(gear.equipped), gear.dyes, 0);
    this.faceHard = facePortrait(shownGear(gear.equipped), gear.dyes, 1);
    this.bladeColor = renderer.bladeColor || '#ffffff';
    this.buf = null;
    renderer.finVictims = this.victims;
    audio.play('finisher');
  }

  get done() {
    return this.t >= this.end;
  }

  // Skip straight to the cut (any button).
  skip() {
    this.release();
    this.t = Math.max(this.t, this.end - 4);
  }

  release() {
    if (this.released) return null;
    this.released = true;
    this.r.finVictims = null;
    return this.held;
  }

  // One frame. Returns the held events on the frame they are released.
  update() {
    this.t++;
    const t = this.t;
    // slow motion: the world's particles crawl, then catch up after the cut
    const cut = this.slash + SPLIT;
    const every = t < cut ? 5 : t < cut + 12 ? 3 : 1;
    if (t % every === 0) this.r.tick();
    if (t === this.slash) audio.play(this.victims[0].smash ? 'groundSlam' : 'slash3');
    if (t === cut) {
      audio.play(this.victims[0].smash ? 'quake' : 'finisherCut');
      if (settings.flashes) this.r.flash('#ffffff', 5);
      this.r.shake(this.boss ? 8 : 4, 14);
      this.r.zanshinT = 40;
      return this.release();
    }
    if (t >= this.end) {
      this.r.poseOverride = null;
      return this.release();
    }
    return null;
  }

  // Camera: zoom and focus (world coordinates) for this frame.
  view(vw, vh) {
    const w = this.w;
    const p = w.player;
    const c = w.camera;
    const t = this.t;
    const Z = 2;
    const face = { x: p.x, y: p.y - 18 };
    const foe = { x: this.vx, y: this.vy };
    // show the enemy and us together when they fit, else the enemy
    const fit = Math.abs(foe.x - p.x) < vw / Z / 2 - 24 && Math.abs(foe.y - p.y) < vh / Z / 2 - 30;
    const target = fit ? { x: (foe.x + p.x) / 2, y: (foe.y + face.y) / 2 } : foe;
    const home = { x: c.x + vw / 2, y: c.y + vh / 2 };
    let z, f;
    if (t < IN) {
      const k = ease(t / IN);
      z = 1 + (Z - 1) * k;
      f = { x: home.x + (face.x - home.x) * k, y: home.y + (face.y - home.y) * k };
    } else if (t < FACE) {
      z = Z;
      f = face;
    } else if (t < this.slash) {
      const k = smooth((t - FACE) / (this.slash - FACE));
      z = Z;
      f = { x: face.x + (target.x - face.x) * k, y: face.y + (target.y - face.y) * k };
    } else if (t < this.slash + SLASH_LEN) {
      z = Z;
      f = target;
    } else {
      const k = ease((t - this.slash - SLASH_LEN) / OUT);
      z = Z + (1 - Z) * k;
      f = { x: target.x + (home.x - target.x) * k, y: target.y + (home.y - target.y) * k };
    }
    return { z, f };
  }

  draw(g, vw, vh) {
    const r = this.r;
    const t = this.t;
    // the pose: back turned to the enemy, then facing it
    const turned = t >= FACE + 6;
    r.poseOverride = { frame: t < this.slash ? 'zanshin' : 'attack', facing: turned ? this.side : -this.side, noTrail: true };
    if (t >= this.slash + SPLIT) r.poseOverride = { frame: 'zanshin', facing: this.side, noTrail: true };
    if (!this.buf || this.buf.width !== vw || this.buf.height !== vh) {
      this.buf = makeCanvas(vw, vh);
      this.bg = ctx2d(this.buf);
    }
    const cam = r.draw(this.bg, vw, vh);
    const { z, f } = this.view(vw, vh);
    // world -> buffer coordinates, then the zoomed window
    const fx = f.x - cam.x, fy = f.y - cam.y;
    const sw = vw / z, sh = vh / z;
    const sx = Math.max(0, Math.min(vw - sw, fx - sw / 2));
    const sy = Math.max(0, Math.min(vh - sh, fy - sh / 2));
    g.fillStyle = '#000';
    g.fillRect(0, 0, vw, vh);
    g.drawImage(this.buf, Math.round(sx), Math.round(sy), Math.round(sw), Math.round(sh), 0, 0, vw, vh);
    const toScreen = (x, y) => ({ x: (x - cam.x - Math.round(sx)) * (vw / Math.round(sw)), y: (y - cam.y - Math.round(sy)) * (vh / Math.round(sh)) });

    // the world dims while we look at the face
    const faceK = t < IN ? t / IN : t < FACE ? 1 : t < TURN ? 1 - (t - FACE) / (TURN - FACE) : 0;
    if (faceK > 0) {
      g.globalAlpha = 0.45 * faceK;
      g.fillStyle = '#0b0710';
      g.fillRect(0, 0, vw, vh);
      g.globalAlpha = 1;
    }

    // the slash mark across the enemy
    if (t >= this.slash && t < this.slash + SLASH_LEN) this[this.victims[0].smash ? 'drawCracks' : 'drawMark'](g, toScreen, z, t - this.slash);

    // letterbox
    const lbK = t < IN ? ease(t / IN) : t > this.end - OUT ? 1 - ease((t - (this.end - OUT)) / OUT) : 1;
    const bar = Math.round(vh * 0.1 * lbK);
    g.fillStyle = '#000';
    g.fillRect(0, 0, vw, bar);
    g.fillRect(0, vh - bar, vw, bar);

    // the face cut-in
    if (t < TURN + 4) this.drawFace(g, vw, vh, t);

    // what it was
    if (t >= this.slash + SPLIT - 2 && t < this.end - 4) {
      const names = { perfect: 'PERFECT CUT', triple: this.victims.length > 3 ? this.victims.length + 'x CUT' : 'TRIPLE CUT', captain: 'FINISHED', boss: 'FINISHED' };
      if (this.victims[0].smash) for (const k in names) names[k] = names[k].replace('CUT', 'SMASH');
      const a = Math.min(1, (t - (this.slash + SPLIT - 2)) / 4);
      g.globalAlpha = a;
      font.draw(g, names[this.reason], Math.round(vw / 2), Math.max(bar + 6, Math.round(vh * 0.14)), '#ffcf4a', { align: 'center', scale: vw >= 400 ? 3 : 2 });
      g.globalAlpha = 1;
    }
    if (t > 12 && t < this.slash) font.draw(g, this.r.touchMode ? 'TAP SLASH TO SKIP' : 'SLASH TO SKIP', vw - 4, vh - Math.max(10, bar - 2), '#8a7aa0', { align: 'right' });
  }

  drawFace(g, vw, vh, t) {
    const ps = vh >= 340 ? 4 : vh >= 220 ? 3 : 2; // portrait pixel size
    const img = t > FACE - 10 ? this.faceHard : this.faceOpen;
    const fw = img.width * ps, fh = img.height * ps;
    const bandH = fh + 8;
    const by = Math.round(vh * 0.5 - bandH / 2);
    // the band sweeps in from the side we face, and out at the end
    const inK = ease((t - 1) / 7);
    const outK = t > TURN - 6 ? ease((t - (TURN - 6)) / 10) : 0;
    const open = inK * (1 - outK);
    if (open <= 0.06) return;
    const h = Math.max(2, Math.round(bandH * open));
    const y = by + Math.round((bandH - h) / 2);
    g.fillStyle = '#12080c';
    g.fillRect(0, y, vw, h);
    g.fillStyle = '#c0283a';
    g.fillRect(0, y, vw, 2);
    g.fillRect(0, y + h - 2, vw, 2);
    // speed lines streaming past
    g.save();
    g.beginPath();
    g.rect(0, y + 2, vw, h - 4);
    g.clip();
    for (let i = 0; i < 14; i++) {
      const ly = y + 4 + ((i * 37) % Math.max(1, h - 8));
      const len = 30 + ((i * 53) % 60);
      const lx = ((i * 97 + t * (8 + (i % 4) * 3) * -this.side) % (vw + len) + vw + len) % (vw + len) - len;
      g.fillStyle = i % 3 ? '#3a1a24' : '#5a2a38';
      g.fillRect(Math.round(lx), ly, len, 1);
    }
    // the face looks away from the enemy, then turns toward it
    const look0 = -this.side;
    let sx = look0;
    if (t >= FACE) {
      const k = smooth((t - FACE) / 8);
      sx = look0 * Math.cos(k * Math.PI); // through 0: a turn of the head
    }
    const cx = Math.round(vw / 2 + -look0 * (1 - inK) * vw * 0.4);
    const cy = by + 4;
    if (Math.abs(sx) > 0.08) {
      g.save();
      g.translate(cx, cy);
      g.scale(sx, 1);
      g.drawImage(img, -Math.round(fw / 2), 0, fw, fh);
      g.restore();
    }
    // the glint in the eye as they turn
    if (t >= FACE - 4 && t < FACE + 4) {
      const ex = cx + Math.round(sx * (33 - 24) * ps), ey = cy + 22 * ps;
      const s = (4 - Math.abs(t - FACE)) * ps;
      g.fillStyle = '#ffffff';
      g.fillRect(ex - s, ey, s * 2 + 1, 1);
      g.fillRect(ex, ey - s, 1, s * 2 + 1);
    }
    g.restore();
  }

  // A mace leaves no slash: cracks run out from the blow until it bursts.
  drawCracks(g, toScreen, z, u) {
    const grow = Math.min(1, u / (SPLIT * 0.7)), thin = u < SPLIT ? 1 : 1 - (u - SPLIT) / (SLASH_LEN - SPLIT);
    const px = Math.max(1, Math.round(z));
    for (const v of this.victims) {
      const c = toScreen(v.x, v.y), L = v.r * z * (u < SPLIT ? 0.95 : 1.5);
      const paths = [];
      for (let i = 0; i < 7; i++) {
        let a = (i / 7) * Math.PI * 2 + 0.4, x = c.x, y = c.y;
        const n = Math.max(2, Math.round((L * grow) / px));
        for (let k = 0; k < n; k++) {
          if (k % 5 === 4) a += Math.sin(i * 9.1 + k * 3.7) * 0.75; // a jagged way out
          x += Math.cos(a) * px; y += Math.sin(a) * px;
          paths.push(x, y, 1 - (k / n) * 0.6);
        }
      }
      for (const [add, col] of [[4, '#1a0f14'], [2, '#ffcf4a'], [0, '#ffffff']]) {
        g.globalAlpha = Math.max(0, thin);
        g.fillStyle = col;
        for (let i = 0; i < paths.length; i += 3) { const w = Math.max(px, Math.round((px + add) * paths[i + 2])); g.fillRect(Math.round(paths[i] - w / 2), Math.round(paths[i + 1] - w / 2), w, w); }
      }
    }
    g.globalAlpha = 1;
  }

  drawMark(g, toScreen, z, u) {
    const c = toScreen(this.vx, this.vy);
    const L = (this.spread * 2 + 30) * z;
    const dx = Math.cos(this.angle), dy = Math.sin(this.angle);
    // drawn from the far end toward us, in MARK frames, then it holds and thins
    const grow = Math.min(1, u / MARK);
    const thin = u < SPLIT ? 1 : 1 - (u - SPLIT) / (SLASH_LEN - SPLIT);
    const from = -this.side; // which end it starts from
    const x0 = c.x - from * dx * (L / 2), y0 = c.y - from * dy * (L / 2);
    const x1 = x0 + from * dx * L * grow, y1 = y0 + from * dy * L * grow;
    const width = Math.max(1, Math.round((u < SPLIT ? 5 : 5 * thin) * (z / 2) * (this.boss ? 1.4 : 1)));
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    // outer glow, blade colour, then the white core: a crisp pixel line
    const layer = (wd, col, alpha) => {
      g.globalAlpha = alpha;
      g.fillStyle = col;
      for (let i = 0; i <= steps; i += 1) {
        const k = i / Math.max(1, steps);
        // tapered at both ends
        const taper = Math.min(1, Math.min(k, 1 - k) * 6 + 0.2);
        const ww = Math.max(1, Math.round(wd * taper));
        g.fillRect(Math.round(x0 + (x1 - x0) * k - ww / 2), Math.round(y0 + (y1 - y0) * k - ww / 2), ww, ww);
      }
    };
    layer(width + 6, this.bladeColor, 0.25 * thin);
    layer(width + 2, this.bladeColor, 0.9 * thin);
    layer(Math.max(1, width - 2), '#ffffff', thin);
    // the leading edge flares while it is drawn
    if (grow < 1) {
      g.globalAlpha = 1;
      g.fillStyle = '#ffffff';
      g.fillRect(Math.round(x1) - 4, Math.round(y1), 9, 1);
      g.fillRect(Math.round(x1), Math.round(y1) - 4, 1, 9);
    }
    g.globalAlpha = 1;
  }
}

// The intact victims, drawn by the world renderer during the close-up (in
// the sim they are already dead).
export function drawVictim(g, v, cam, time) {
  const s = fruitSprite(v.fruit, 'dizzy');
  const shiver = Math.round(Math.sin(time * 1.3) * 0.6);
  const x = Math.round(v.x - cam.x) + shiver, y = Math.round(v.y + v.r - cam.y);
  g.save();
  g.translate(x, y);
  if (v.facing < 0) g.scale(-1, 1);
  g.drawImage(s.canvas, -s.ox, -s.oy);
  g.restore();
}
