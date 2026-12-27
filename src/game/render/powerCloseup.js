// Close-ups for special powers (prompt_4, M8). Small powers only get a glint and
// slash marks (worldRenderer). Mid powers slide in a strip with your actual
// katana. Big powers and every set power get the full one: hand on the hilt,
// light running along the blade, the power's name, then the hit.
// Same interface as the Finisher: the sim stands still while it runs.
import { weaponPreview } from '../../gfx/maceArt.js';
import { facePortrait } from '../../gfx/samurai.js';
import { font } from '../../gfx/font.js';
import { ABILITIES } from '../../data/abilities.js';
import { ITEMS } from '../../data/items.js';
import { audio } from '../../core/audio.js';
import { settings } from '../../core/settings.js';
import { shownGear } from '../../core/a11y.js';

export const STRIP_FRAMES = 21, FULL_FRAMES = 54;

// 'none' | 'strip' | 'full' for a power, by its cooldown and the setting.
export function closeupKind(id, mode = settings.powerCloseups) {
  const a = ABILITIES[id];
  if (!a || mode === 'off' || (a.cd < 8 && !a.set)) return 'none';
  return (a.cd >= 15 || a.set) && mode !== 'short' ? 'full' : 'strip';
}
export function closeupTrigger(events) {
  const e = events.find((x) => x.type === 'ability');
  return e && closeupKind(e.id) !== 'none' ? e : null;
}

const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - (1 - k) * (1 - k));

export class PowerCloseup {
  constructor(renderer, world, ev, held) {
    this.r = renderer;
    this.held = held;
    this.id = ev.id;
    this.def = ABILITIES[ev.id];
    this.full = closeupKind(ev.id) === 'full';
    this.end = this.full ? FULL_FRAMES : STRIP_FRAMES;
    this.side = ev.facing || 1;
    this.t = 0;
    this.released = false;
    this.keepHud = !this.full;
    const gear = renderer.gear || { equipped: {}, dyes: {} };
    // the blade as it is, without the sheath underneath (we draw our own)
    this.mace = gear.weapon === 'mace' || gear.weapon === 'spear'; // no sheath
    this.katana = weaponPreview({ ...gear.equipped, saya: null }, gear.dyes, 1, gear.weapon || 'katana');
    const saya = ITEMS[gear.equipped.saya];
    this.sayaCol = saya ? saya.colors : { p: '#1d1b22', s: '#c9a24a' };
    this.sleeve = (ITEMS[gear.equipped.body] || { colors: { p: '#3b5a8a' } }).colors.p;
    if (this.full) this.face = facePortrait(shownGear(gear.equipped), gear.dyes, 1);
    audio.play(this.full ? 'unsheath' : 'quickDraw');
  }
  get done() { return this.t >= this.end; }
  skip() { this.t = Math.max(this.t, this.end - 1); }
  release() {
    if (this.released) return null;
    this.released = true;
    return this.held;
  }
  update() {
    this.t++;
    if (this.t % 4 === 0) this.r.parts.update(this.r.world.level);
    if (this.full && this.t === 24) audio.play('quickDraw');
    if (this.t < this.end) return null;
    this.r.flash(this.def.color, 5);
    return this.release();
  }

  draw(g, vw, vh) {
    this.r.draw(g, vw, vh);
    const inK = ease(this.t / (this.full ? 8 : 5)), outK = ease((this.t - (this.end - 5)) / 5);
    const open = inK * (1 - outK);
    if (open <= 0.03) return;
    if (this.full) this.drawFull(g, vw, vh, open);
    else this.drawStrip(g, vw, vh, open);
  }

  // The band both share: a dark strip with the power's colour on its edges.
  band(g, vw, y, h) {
    const c = this.def.color;
    g.fillStyle = '#0e0814';
    g.fillRect(0, y, vw, h);
    g.fillStyle = c;
    g.fillRect(0, y, vw, 2);
    g.fillRect(0, y + h - 2, vw, 2);
    g.save();
    g.beginPath();
    g.rect(0, y + 2, vw, Math.max(0, h - 4));
    g.clip();
    g.fillStyle = c;
    g.globalAlpha = 0.22;
    for (let i = 0; i < 12; i++) {
      const len = 30 + ((i * 53) % 70), ly = y + 4 + ((i * 29) % Math.max(1, h - 8));
      const lx = ((((i * 97 - this.t * (9 + (i % 4) * 4) * this.side) % (vw + len)) + vw + len) % (vw + len)) - len;
      g.fillRect(Math.round(lx), ly, len, 1);
    }
    g.globalAlpha = 1;
  }

  // The katana across the band. out: how much of the blade has left the saya;
  // light: where the glint is along the blade (0..1).
  sword(g, x, cy, s, out, light, hand) {
    const k = this.katana, w = k.width * s, h = k.height * s;
    const y = Math.round(cy - h / 2), guard = 12 * s, bladeL = w - guard;
    // only the part out of the saya (the curved tip would show above it)
    if (this.mace) out = 1;
    const shown = Math.min(k.width, 12 + Math.ceil((k.width - 12) * out));
    g.drawImage(k, 0, 0, shown, k.height, x, y, shown * s, h);
    if (light > 0 && light < 1) {
      const lx = Math.round(x + guard + bladeL * light);
      g.fillStyle = this.def.color;
      g.globalAlpha = 0.6;
      g.fillRect(lx - 7 * s, cy - s, 14 * s, 2 * s);
      g.globalAlpha = 1;
      g.fillStyle = '#ffffff';
      const r = 5 * s;
      g.fillRect(lx - r, cy, r * 2 + 1, 1);
      g.fillRect(lx, cy - r, 1, r * 2 + 1);
      g.fillRect(lx - s, cy - s, s * 2 + 1, s * 2 + 1);
    }
    if (hand) {
      // your hand on the hilt: sleeve, wrist, four fingers over the wrap
      const hx = x + 4 * s, u = s;
      g.fillStyle = '#1a0f14';
      g.fillRect(hx - 9 * u, cy + 1 * u, 13 * u, 11 * u);
      g.fillStyle = this.sleeve;
      g.fillRect(hx - 8 * u, cy + 3 * u, 11 * u, 9 * u);
      g.fillStyle = '#1a0f14';
      g.fillRect(hx - 2 * u, cy - 4 * u, 9 * u, 8 * u);
      g.fillStyle = '#e8b58a';
      g.fillRect(hx - u, cy - 3 * u, 7 * u, 6 * u);
      g.fillStyle = '#b87f58';
      for (let i = 1; i < 4; i++) g.fillRect(hx - u + i * 2 * u - (u >> 1), cy - 3 * u, Math.max(1, u >> 1), 5 * u);
    }
  }

  // The saya, sliding off to the side (drawn first: it passes behind everything).
  drawSaya(g, x, cy, s, out) {
    if (this.mace) return;
    const guard = 12 * s, bladeL = this.katana.width * s - guard;
    const sx = x + guard + Math.round(bladeL * out);
    const sh = 5 * s;
    g.fillStyle = '#1a0f14';
    g.fillRect(sx - 1, cy - (sh >> 1) - 1, bladeL + 2 * s, sh + 2);
    g.fillStyle = this.sayaCol.p;
    g.fillRect(sx, cy - (sh >> 1), bladeL + s, sh);
    g.fillStyle = this.sayaCol.s;
    g.fillRect(sx, cy - (sh >> 1), 2 * s, sh);
    g.globalAlpha = 0.35;
    g.fillStyle = '#ffffff';
    g.fillRect(sx, cy - (sh >> 1) + s, bladeL, Math.max(1, s >> 1));
    g.globalAlpha = 1;
  }

  drawStrip(g, vw, vh, open) {
    const s = Math.max(2, Math.min(4, Math.floor(vw / (this.katana.width + 12))));
    const H = Math.max(26, this.katana.height * s + 10), h = Math.max(3, Math.round(H * open));
    const cy = Math.round(vh * 0.34);
    this.band(g, vw, cy - (h >> 1), h);
    const w = this.katana.width * s;
    const x = Math.round((vw - w) / 2 + (1 - ease(this.t / 7)) * -vw * 0.6);
    const out = ease((this.t - 4) / 8) * 1.4;
    this.drawSaya(g, x, cy, s, out);
    this.sword(g, x, cy, s, out, (this.t - 6) / 11, false);
    g.restore();
  }

  drawFull(g, vw, vh, open) {
    const t = this.t;
    g.fillStyle = '#0b0710';
    g.globalAlpha = 0.5 * open;
    g.fillRect(0, 0, vw, vh);
    g.globalAlpha = 1;
    const s = Math.max(2, Math.min(6, Math.floor((vw * 0.8) / this.katana.width)));
    const ps = vh >= 340 ? 3 : 2;
    const H = Math.min(Math.round(vh * 0.52), Math.max(this.katana.height * s + 36, this.face.height * ps + 10));
    const h = Math.max(3, Math.round(H * open)), cy = Math.round(vh * 0.46);
    this.band(g, vw, cy - (h >> 1), h);
    const w = this.katana.width * s;
    const x = Math.round(vw * 0.45 - w / 2 + (1 - ease(t / 10)) * -vw * 0.5);
    const sy = cy + Math.round(H * 0.12), out = t < 20 ? 0.02 : ease((t - 20) / 12) * 1.5;
    this.drawSaya(g, x, sy, s, out);
    // the face behind the blade, looking where the hit will go
    const fw = this.face.width * ps, fh = this.face.height * ps;
    g.save();
    g.translate(Math.round(vw * (this.side > 0 ? 0.8 : 0.2)), cy - (fh >> 1));
    g.scale(this.side, 1);
    g.globalAlpha = 0.75;
    g.drawImage(this.face, -(fw >> 1), 0, fw, fh);
    g.restore();
    this.sword(g, x, sy, s, out, (t - 22) / 20, true);
    g.restore();
    // its name
    if (t > 14) {
      g.globalAlpha = Math.min(1, (t - 14) / 5) * open;
      const name = this.def.name.toUpperCase();
      let sc = vw >= 400 ? 3 : 2;
      while (sc > 1 && font.measure(name) * sc > vw - 16) sc--;
      font.draw(g, name, Math.round(vw / 2), cy - (H >> 1) + 7, this.def.color, { align: 'center', scale: sc });
      g.globalAlpha = 1;
    }
    if (t > 8) font.draw(g, 'SLASH TO SKIP', vw - 4, vh - 10, '#8a7aa0', { align: 'right' });
  }
}
