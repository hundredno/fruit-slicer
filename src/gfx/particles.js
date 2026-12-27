// Pooled cosmetic particles, fruit-half debris and text pops. Counts are capped
// by the quality tier; nothing here affects gameplay.
import { font } from './font.js';
import { quality } from '../core/quality.js';

export class Particles {
  constructor() {
    this.list = [];
    this.pool = [];
    this.debris = [];
    this.texts = [];
    this.stains = [];
  }
  get cap() { return quality.tier.particles; }

  spawn(o) {
    if (this.list.length >= this.cap) {
      if (!o.important) return null;
      this.list.shift();
    }
    const p = this.pool.pop() || {};
    p.x = o.x; p.y = o.y; p.vx = o.vx || 0; p.vy = o.vy || 0; p.g = o.g ?? 0.12;
    p.life = p.max = o.life || 30; p.color = o.color || '#fff'; p.size = o.size || 1;
    p.type = o.type || 'px'; p.drag = o.drag ?? 0.98; p.r = o.r || 0; p.vr = o.vr || 0;
    p.orbit = o.orbit || null; p.ground = o.ground || 0; p.fade = o.fade !== false;
    this.list.push(p);
    return p;
  }

  burst(x, y, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = (o.angle ?? 0) + (Math.random() - 0.5) * (o.spread ?? Math.PI * 2);
      const s = (o.speed ?? 2) * (0.4 + Math.random() * 0.8);
      this.spawn({ ...o, x: x + (Math.random() - 0.5) * (o.jitter || 0), y: y + (Math.random() - 0.5) * (o.jitter || 0), vx: Math.cos(a) * s, vy: Math.sin(a) * s - (o.up || 0), color: Array.isArray(o.color) ? o.color[i % o.color.length] : o.color, life: (o.life || 30) * (0.6 + Math.random() * 0.6) });
    }
  }

  text(x, y, str, color = '#fff', o = {}) {
    if (this.texts.length > 40) this.texts.shift();
    this.texts.push({ x, y, str: String(str), color, t: 0, life: o.life || 50, vy: o.vy ?? -0.6, scale: o.scale || 1, big: !!o.big });
  }

  addDebris(d) {
    const max = quality.tier.name === 'low' ? 12 : quality.tier.name === 'high' ? 80 : 45;
    if (this.debris.length >= max) this.debris.shift();
    this.debris.push(d);
  }

  stain(x, y, color) {
    if (!quality.tier.stains) return;
    if (this.stains.length > 260) this.stains.shift();
    this.stains.push({ x, y, color, w: 1 + Math.floor(Math.random() * 3) });
  }

  update(level) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.life--;
      if (p.orbit) {
        p.orbit.a += p.orbit.va;
        p.orbit.rad *= p.orbit.shrink || 1;
        p.x = p.orbit.x + Math.cos(p.orbit.a) * p.orbit.rad;
        p.y = p.orbit.y + Math.sin(p.orbit.a) * p.orbit.rad * 0.6;
      } else {
        p.vy += p.g;
        p.vx *= p.drag;
        p.vy *= p.drag;
        p.x += p.vx;
        p.y += p.vy;
        if (p.ground && level && level.solidAt(p.x, p.y)) {
          if (p.type === 'juice') this.stain(p.x, Math.floor(p.y / 16) * 16, p.color);
          p.life = 0;
        }
      }
      p.r += p.vr;
      if (p.life <= 0) {
        L.splice(i, 1);
        this.pool.push(p);
      }
    }
    const life = quality.tier.debrisLife;
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.t++;
      d.vy += 0.25;
      d.x += d.vx;
      d.y += d.vy;
      d.rot += d.vr;
      if (level && level.solidAt(d.x, d.y + d.rad * 0.6) && d.vy > 0) {
        d.y = Math.floor((d.y + d.rad * 0.6) / 16) * 16 - d.rad * 0.6;
        d.vy *= -0.35;
        d.vx *= 0.7;
        d.vr *= 0.6;
        if (Math.abs(d.vy) < 0.6) d.vy = 0;
      }
      if (d.t > life + 30 || d.y > (level ? level.pxH + 60 : 9999)) this.debris.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.t++;
      t.y += t.vy;
      t.vy *= 0.94;
      if (t.t > t.life) this.texts.splice(i, 1);
    }
  }

  drawWorld(g, cam) {
    for (const s of this.stains) {
      g.fillStyle = s.color;
      g.fillRect(Math.round(s.x - cam.x), Math.round(s.y - cam.y) - 1, s.w, 1);
    }
    const life = quality.tier.debrisLife;
    for (const d of this.debris) {
      const fadeStart = life;
      const a = d.t > fadeStart ? Math.max(0, 1 - (d.t - fadeStart) / 30) : 1;
      if (a <= 0) continue;
      g.save();
      g.globalAlpha = a;
      g.translate(Math.round(d.x - cam.x), Math.round(d.y - cam.y));
      g.rotate(d.rot);
      g.drawImage(d.img, -d.ox, -d.oy);
      g.restore();
    }
    for (const p of this.list) {
      const x = Math.round(p.x - cam.x), y = Math.round(p.y - cam.y);
      const a = p.fade ? Math.min(1, (p.life / p.max) * 1.6) : 1;
      if (a < 1) g.globalAlpha = a;
      g.fillStyle = p.color;
      if (p.type === 'spark') {
        const len = Math.min(6, Math.hypot(p.vx, p.vy) * 1.5);
        const n = Math.max(1, Math.round(len));
        const ux = p.vx / (Math.hypot(p.vx, p.vy) || 1), uy = p.vy / (Math.hypot(p.vx, p.vy) || 1);
        for (let k = 0; k < n; k++) g.fillRect(Math.round(x - ux * k), Math.round(y - uy * k), 1, 1);
      } else if (p.type === 'ring') {
        const r = Math.round(p.size + (1 - p.life / p.max) * p.r);
        ring(g, x, y, r, p.color);
      } else if (p.type === 'petal') {
        g.fillRect(x, y, 2, 1);
        if (Math.sin(p.r) > 0) g.fillRect(x + 1, y + 1, 1, 1);
      } else {
        g.fillRect(x, y, p.size, p.size);
      }
      if (a < 1) g.globalAlpha = 1;
    }
  }

  drawTexts(g, cam) {
    for (const t of this.texts) {
      const a = t.t > t.life - 12 ? (t.life - t.t) / 12 : 1;
      g.globalAlpha = Math.max(0, a);
      const pop = t.t < 6 ? 1 + (6 - t.t) * 0.08 : 1;
      font.draw(g, t.str, t.x - cam.x, t.y - cam.y - 4, t.color, { align: 'center', scale: t.big && pop > 1.2 ? 2 : t.scale });
      g.globalAlpha = 1;
    }
  }

  clear() {
    this.list.length = 0;
    this.debris.length = 0;
    this.texts.length = 0;
    this.stains.length = 0;
  }
}

// Pixel circle outline (no anti-aliasing).
export function ring(g, cx, cy, r, color) {
  g.fillStyle = color;
  let x = r, y = 0, err = 1 - r;
  while (x >= y) {
    const pts = [[x, y], [y, x], [-y, x], [-x, y], [-x, -y], [-y, -x], [y, -x], [x, -y]];
    for (const [px, py] of pts) g.fillRect(cx + px, cy + py, 1, 1);
    y++;
    if (err < 0) err += 2 * y + 1;
    else {
      x--;
      err += 2 * (y - x) + 1;
    }
  }
}

export function disc(g, cx, cy, r, color) {
  g.fillStyle = color;
  for (let y = -r; y <= r; y++) {
    const w = Math.floor(Math.sqrt(r * r - y * y));
    g.fillRect(cx - w, cy + y, w * 2 + 1, 1);
  }
}
