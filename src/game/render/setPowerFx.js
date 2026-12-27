// Drawing for the set powers. The sim's running effects (world.fx.powers)
// are the source of truth: this only paints them, plus the sparks of each hit.
import { ring, disc } from '../../gfx/particles.js';
import { drawSamurai } from '../../gfx/samurai.js';
import { ABILITIES } from '../../data/abilities.js';
import { audio } from '../../core/audio.js';
import { PixelBuf } from '../../gfx/canvas.js';
import { quality } from '../../core/quality.js';

const FIREWORK = ['#ff5b6e', '#ffcf4a', '#6fd9ff', '#8dff9a', '#ff9ecb', '#c79bff'];
const SOUND = {
  secondBreath: 'heal', spearWall: 'rock', loneCut: 'quickDraw', ironBell: 'gong', fireworks: 'dash', trailblaze: 'dash', heavensGate: 'awaken',
  nightOfKnives: 'shadow', dragonsDescent: 'roar', tenguGale: 'wind', avalanche: 'quake', tigerPounce: 'roar', oniRampage: 'roar', thousandCranes: 'petals',
  prismPrison: 'freeze', batSwarm: 'shadow', eruption: 'fire', nineTails: 'flame', frozenGarden: 'freeze', heavensDrum: 'gong', ancestorsMarch: 'gong',
  forestWall: 'crumble', lanternSwarm: 'petals', shellFortress: 'mirror', fireDance: 'flame', iceLance: 'freeze', afterimage: 'shadow', eclipse: 'gong',
  fallingMountain: 'awaken', skyquake: 'quake', spearRain: 'wind', boltRider: 'thunder',
};
const px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const grow = (t, n) => Math.min(1, t / n);

// ---------------- events ----------------
export function setPowerEvent(r, e) {
  const P = r.parts;
  if (e.type === 'setPower') {
    audio.play(SOUND[e.id] || 'special');
    if (['ironBell', 'eruption', 'avalanche', 'heavensDrum'].includes(e.id)) r.shake(5, 18);
    if (e.id === 'oniRampage') r.maskT = 40;
    return;
  }
  if (e.type === 'setBoom') {
    audio.play('fire');
    r.shake(6, 14);
    r.flash('#ff8a4a', 4);
    for (const s of e.spots) {
      P.burst(s.x, s.y - 6, 7, { color: ['#ff5a2a', '#ffc23a', '#ffe9a0'], speed: 2.4, life: 24, g: -0.04, size: 2 });
      P.spawn({ type: 'ring', x: s.x, y: s.y - 6, r: 20, size: 3, life: 12, color: '#ffc23a', g: 0 });
    }
    return;
  }
  // setHit
  const col = ABILITIES[e.id].color;
  switch (e.id) {
    case 'fireworks': {
      const c = FIREWORK[(e.k || 0) % FIREWORK.length];
      audio.play('kill');
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2, v = i % 2 ? 2.6 : 1.7;
        P.spawn({ type: 'spark', x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.04, drag: 0.95, life: 30, color: i % 3 ? c : '#ffffff' });
      }
      break;
    }
    case 'heavensDrum': {
      audio.play('thunder');
      const pts = [];
      for (let y = e.y - 190, x = e.x + 14; y < e.y; y += 18) { pts.push([x, y]); x = e.x + (Math.random() - 0.5) * 18; }
      pts.push([e.x, e.y + 4]);
      r.bolts.push({ pts, t: 12 });
      if ((e.k || 0) % 3 === 0) { r.flash('#fff6c0', 3); r.shake(3, 6); }
      P.burst(e.x, e.y, 8, { color: ['#ffe95c', '#ffffff'], speed: 2.4, life: 16, type: 'spark', g: 0 });
      break;
    }
    case 'thousandCranes':
      audio.play('swipe');
      for (let i = 0; i < 4; i++) P.spawn({ type: 'petal', x: e.x, y: e.y, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.4, g: 0.05, life: 36, r: 1, vr: 0.2, color: i % 2 ? '#fff4e0' : '#e0505e' });
      break;
    case 'afterimage':
      audio.play(e.k % 2 ? 'slash2' : 'slash');
      r.trails.push({ kind: 'cut', x: e.x, y: e.y, angle: e.side > 0 ? e.a : Math.PI - e.a, len: 54, t: 9 });
      P.burst(e.x, e.y, 6, { color: ['#9fd8ff', '#ffffff'], speed: 2, life: 16, g: 0, type: 'spark' });
      break;
    case 'eclipse':
      audio.play('slash3');
      audio.play('shatter');
      r.shake(9, 22);
      r.flash('#fff4d0', 5);
      for (let i = -14; i <= 14; i++) P.spawn({ type: 'spark', x: e.x + i * 16, y: e.y - i * 16 * 0.36, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 3, g: 0, life: 26, color: i % 2 ? '#c8b8ff' : '#fff4d0' });
      break;
    case 'fallingMountain':
      audio.play('groundSlam');
      audio.play('quake');
      r.shake(10, 26);
      r.slamT = 8;
      for (const s of [30, 60, 90]) P.spawn({ type: 'ring', x: e.x, y: e.y - 4, r: s, size: 3, life: 12 + s / 8, color: s > 60 ? '#d8b88a' : '#ffe07a', g: 0 });
      for (let i = 0; i < 34; i++) { const d = i % 2 ? 1 : -1; P.spawn({ x: e.x + d * (20 + i), y: e.y - 2, vx: d * (0.8 + Math.random() * 3), vy: -0.8 - Math.random() * 3.4, g: 0.14, life: 26 + (i % 14), size: i % 4 ? 2 : 3, color: ['#8a7260', '#b89a80', '#ffe07a', '#ffffff'][i % 4] }); }
      break;
    case 'spearRain':
      audio.play('stab');
      r.shake(2, 5);
      P.burst(e.x, e.y - 2, 6, { color: ['#7ae0c8', '#ffffff', '#d8c8a8'], speed: 2, life: 18, g: 0.1 });
      break;
    case 'boltRider':
      if (e.all) { audio.play('thunder'); r.shake(6, 14); r.flash('#fff6c0', 4); P.spawn({ type: 'ring', x: e.x, y: e.y - 12, r: 40, size: 3, life: 14, color: '#ffe95c', g: 0 }); break; }
      audio.play('zap');
      r.shake(2, 4);
      P.burst(e.x, e.y, 8, { color: ['#ffe95c', '#ffffff', '#7ae0ff'], speed: 2.8, life: 16, type: 'spark', g: 0 });
      break;
    case 'skyquake':
      if (e.all) { audio.play('thunder'); audio.play('groundSlam'); r.shake(9, 22); r.flash('#fff6c0', 4); break; }
      P.burst(e.x, e.y, 10, { color: ['#ffe95c', '#ffffff', '#c79bff'], speed: 2.8, life: 20, type: 'spark', g: 0.05 });
      P.spawn({ type: 'ring', x: e.x, y: e.y, r: e.r + 14, size: 2, life: 11, color: '#ffe95c', g: 0 });
      break;
    case 'nightOfKnives':
      audio.play('slash');
      r.cutFlashes.push({ x: e.x, y: e.y, a: Math.random() * 3, len: e.r + 14, t: 8 });
      break;
    case 'tigerPounce':
      audio.play('slash3');
      for (let i = -1; i <= 1; i++) r.trails.push({ kind: 'cut', x: e.x + i * 5, y: e.y, angle: 1.1 * e.side, len: e.r * 2 + 12, t: 8 });
      P.burst(e.x, e.y, 6, { color: ['#7de0a0', '#ffffff'], speed: 2, life: 16, g: 0 });
      break;
    case 'prismPrison':
      audio.play('shatter');
      P.burst(e.x, e.y, 16, { color: ['#9fe8ff', '#ffffff', '#b07aff'], speed: 3.2, life: 26, size: 2, g: 0.12 });
      break;
    case 'iceLance':
      audio.play('shatter');
      r.shake(7, 14);
      P.burst(e.x, e.y - 20, 24, { color: ['#e8f6ff', '#ffffff', '#8fc8ea'], speed: 3.4, life: 30, size: 2, g: 0.14 });
      break;
    case 'oniRampage':
      audio.play('groundSlam');
      r.shake(4, 8);
      r.slamT = 6;
      for (const s of [14, 26]) P.spawn({ type: 'ring', x: e.x, y: e.y - 4, r: e.r - s / 2, size: 3, life: 14, color: s > 20 ? '#ff4a5e' : '#ffb0a0', g: 0 });
      P.burst(e.x, e.y, 10, { color: ['#ff4a5e', '#8a1f2a'], speed: 2.4, life: 20, spread: Math.PI, angle: -Math.PI / 2, size: 2 });
      break;
    case 'secondBreath':
      for (let i = 0; i < 16; i++) P.spawn({ x: e.x, y: e.y, orbit: { x: e.x, y: e.y, a: i * 0.4, va: 0.14, rad: 6 + i, shrink: 1.02 }, g: 0, life: 34, size: i % 3 ? 1 : 2, color: i % 2 ? '#8fe0ff' : '#ffffff' });
      break;
    case 'batSwarm': audio.play('hit'); P.burst(e.x, e.y, 5, { color: ['#4a3a7a', '#9fd0ff'], speed: 1.6, life: 16 }); break;
    default:
      if (e.id === 'nineTails' || e.id === 'lanternSwarm') audio.play('flame');
      P.burst(e.x, e.y, 9, { color: [col, '#ffffff', col], speed: 2, life: 20, g: -0.02, size: 2 });
      P.spawn({ type: 'ring', x: e.x, y: e.y, r: 14, size: 2, life: 10, color: col, g: 0 });
  }
}

// ---------------- running effects ----------------
const DRAW = {
  burst(r, g, e, X, Y) {
    const x = X(e.x), y = Y(e.y);
    const k = grow(e.t, e.grow);
    if (e.id === 'frozenGarden') {
      // ice flowers opening outwards along the floor
      const fade = Math.min(1, (e.grow + e.linger - e.t) / 14);
      g.globalAlpha = Math.max(0, fade);
      for (let i = 0; i < 11; i++) {
        const d = (i - 5) * 19;
        if (Math.abs(d) > e.r * k) continue;
        const b = grow(e.t - (Math.abs(d) / e.r) * e.grow, 10);
        const h = Math.round((8 + (i * 7) % 9) * b), fy = Y(e.y + 8);
        px(g, '#8fc8ea', x + d, fy - h, 1, h);
        for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [-2, -2], [2, -2], [0, 1]]) px(g, i % 2 ? '#e8f6ff' : '#cfeeff', x + d + dx * b - 1, fy - h + dy * b - 1, 3, 3);
        px(g, '#ff9ecb', x + d, fy - h - 1, 2, 2);
      }
      g.globalAlpha = 1;
      if (k < 1) ring(g, x, y, Math.round(e.r * k), '#e8f6ff');
      return;
    }
    if (k < 1 || e.t < e.grow + 6) {
      const c = ABILITIES[e.id].color;
      for (const o of [0, 7, 15]) { const rr = Math.round(e.r * k) - o; if (rr > 2) ring(g, x, y, rr, o === 0 ? '#ffffff' : c); }
    }
    if (e.id === 'ironBell') {
      // the bell itself, swinging over your head
      const sw = Math.round(Math.sin(e.t * 0.7) * 4 * (1 - grow(e.t, 30)));
      const by = Y(e.p.y) - 62;
      g.globalAlpha = 1 - Math.max(0, e.t - e.grow - 4) / 12;
      for (let i = 0; i < 20; i++) {
        const w = i < 3 ? 4 : i > 16 ? 11 : 6 + Math.floor(i / 5);
        const ox = Math.round((sw * i) / 20);
        px(g, '#1a0f14', x - w - 1 + ox, by + i, w * 2 + 2, 1);
        px(g, i % 6 === 5 ? '#7d8794' : '#c9d1db', x - w + ox, by + i, w * 2, 1);
        px(g, '#ffffff', x - w + 2 + ox, by + i, 2, 1);
      }
      g.globalAlpha = 1;
    }
  },
  line(r, g, e, X, Y) {
    if (e.wait > 0) return;
    const T = r.time;
    if (e.id === 'dragonsDescent') {
      if (e.t > e.dur) return;
      // a long body riding a wave, scales, whiskers and an open jaw
      const by = Y(e.y - e.h / 2), d = e.dir;
      for (let i = 34; i >= 0; i--) {
        const bx = X(e.x - d * i * 5), yy = by + Math.sin(e.t * 0.28 - i * 0.3) * 14;
        const rad = i < 4 ? 8 : Math.max(2, 9 - i * 0.2);
        disc(g, bx, Math.round(yy), Math.round(rad), '#7a1a10');
        disc(g, bx, Math.round(yy) - 1, Math.max(1, Math.round(rad) - 2), i % 2 ? '#ff7a2e' : '#e2502a');
        if (i % 3 === 0) px(g, '#ffd04a', bx - 1, yy - rad - 2, 2, 3);
        if (i % 9 === 5) px(g, '#ffd04a', bx, yy + rad, 2, 4);
      }
      const hx = X(e.x + d * 8), hy = Math.round(by + Math.sin(e.t * 0.28) * 14);
      disc(g, hx, hy, 10, '#7a1a10');
      disc(g, hx, hy - 1, 8, '#ff7a2e');
      px(g, '#ff7a2e', d > 0 ? hx + 6 : hx - 18, hy - 5, 12, 5);
      px(g, '#e2502a', d > 0 ? hx + 4 : hx - 14, hy + 3 + (T % 8 < 4 ? 2 : 0), 10, 4);
      px(g, '#ffffff', hx + d * 13, hy, 1, 3);
      px(g, '#ffffff', hx + d * 9, hy, 1, 3);
      px(g, '#ffe95c', hx + d * 4 - 1, hy - 5, 3, 2);
      for (const o of [-1, 1]) for (let i = 0; i < 9; i++) px(g, '#ffd04a', hx - d * (2 + i), hy - 9 - i + o * 2, 2, 1);
      if (quality.tier.name !== 'low' || T % 2) r.parts.burst(e.x + d * 20, e.y - e.h / 2, 3, { color: ['#ff7a2e', '#ffe28a', '#ff3f1e'], speed: 2.2, life: 22, g: 0.02, size: 2, angle: d > 0 ? 0.3 : Math.PI - 0.3, spread: 1.2 });
      return;
    }
    if (e.id === 'ancestorsMarch') {
      const fade = Math.min(1, e.t / 8, (e.dur + e.linger - e.t) / 14);
      if (fade <= 0) return;
      const f = 'run' + (Math.floor(e.t / 4) % 6);
      g.globalAlpha = 0.65 * fade;
      for (let k = 0; k < 2; k++) {
        const gx = e.x - e.dir * k * 13;
        drawSamurai(g, r.ghostAtlas, f, gx - r.camX, e.y - r.camY, e.dir);
        // a spear held level
        px(g, '#bff0ff', X(gx) + (e.dir > 0 ? -4 : -22), Y(e.y - 13), 26, 1);
        px(g, '#ffffff', X(gx + e.dir * 22), Y(e.y - 14), 3, 3);
      }
      g.globalAlpha = 1;
      if (e.t % 3 === 0) r.parts.spawn({ x: e.x, y: e.y - Math.random() * 24, vx: -e.dir * 0.4, vy: -0.3, g: 0, life: 20, color: '#9fe8ff' });
      return;
    }
    if (e.id === 'avalanche') {
      for (const m of e.marks) {
        const k = Math.max(0, 1 - m.t / e.linger);
        px(g, '#d8ecff', X(m.x) - 7, Y(m.y) - 4 * k, 14, Math.max(1, Math.round(4 * k)));
      }
      if (e.t > e.dur || e.stopped) return;
      const x = X(e.x), y = Y(e.y);
      const H = Math.round(e.h * grow(e.t, 14));
      for (let i = 0; i < 9; i++) {
        const a = i * 1.7 + T * 0.35;
        const rr = 7 + ((i * 5) % 7);
        const ox = Math.round(-e.dir * i * 2.4 + Math.cos(a) * 3), oy = Math.round(-((i * 13) % Math.max(8, H)) - 4 + Math.sin(a) * 2);
        disc(g, x + ox, y + oy, rr, '#7ab8d8');
        disc(g, x + ox, y + oy - 1, rr - 2, i % 2 ? '#ffffff' : '#e8f4ff');
      }
      r.parts.spawn({ x: e.x + e.dir * 8, y: e.y - Math.random() * H, vx: e.dir * 1.4, vy: -1 - Math.random(), g: 0.08, life: 22, size: 2, color: '#ffffff' });
      return;
    }
    for (const m of e.marks) {
      const x = X(m.x), y = Y(m.y);
      const k = Math.min(grow(m.t, 5), Math.max(0, (e.linger - m.t) / 10));
      if (k <= 0) continue;
      const h = Math.round(e.h * k);
      if (e.id === 'spearWall') {
        for (const o of [-4, 0, 4]) {
          const hh = h - Math.abs(o) * 1.5, lx = x + o + Math.round(e.dir * 2);
          px(g, '#1a0f14', lx - 1, y - hh, 4, hh);
          px(g, '#8fae5a', lx, y - hh, 2, hh);
          for (let j = 6; j < hh; j += 9) px(g, '#5a7a3a', lx, y - j, 2, 1);
          px(g, '#f4f7fa', lx, y - hh - 5, 2, 6);
          px(g, '#ffffff', lx + 1, y - hh - 7, 1, 2);
        }
      } else if (e.id === 'eruption') {
        for (let j = 0; j < h; j += 2) {
          const u = j / Math.max(1, h), w = Math.round(6 * (1 - u) + 2 + Math.sin(T * 0.6 + j * 0.4) * 1.5);
          px(g, u < 0.3 ? '#ffe28a' : u < 0.65 ? '#ff8a2e' : '#c8321e', x - w, y - j - 2, w * 2, 2);
        }
        if (m.t < 14) r.parts.spawn({ x: m.x, y: m.y - h, vx: (Math.random() - 0.5) * 3, vy: -2 - Math.random() * 2, g: 0.16, life: 34, size: 2, color: Math.random() < 0.5 ? '#ff6a2e' : '#ffd04a' });
      } else {
        // Trailblaze: slabs of broken ground
        px(g, '#1a0f14', x - 5, y - h - 1, 10, h + 1);
        px(g, '#b08a5a', x - 4, y - h, 8, h);
        px(g, '#6fd9c9', x - 4, y - h, 8, 2);
      }
    }
  },
  rain(r, g, e, X, Y) {
    if (e.id === 'heavensDrum') {
      // the drum in the clouds
      const x = Math.round(r.camW / 2), y = 26 + (e.t % 7 < 3 ? 2 : 0);
      disc(g, x, y, 15, '#1a0f14');
      disc(g, x, y, 13, '#c83a2a');
      disc(g, x, y, 9, '#f4ecd8');
      ring(g, x, y, 5, '#ffe95c');
      px(g, '#c83a2a', x - 1, y - 5, 2, 10);
      for (let i = 0; i < 4; i++) disc(g, x - 30 + i * 20, y - 16, 9, '#4a5a7a');
      return;
    }
    for (const d of e.drops) {
      if (d.t >= e.fall) continue;
      const k = d.t / e.fall;
      if (e.id === 'fireworks') {
        const x = d.sx + (d.x - d.sx) * k, y = d.y + (1 - k) * 120;
        px(g, FIREWORK[d.k % 6], X(x) - 1, Y(y), 3, 5);
        px(g, '#ffffff', X(x), Y(y) - 1, 1, 2);
        r.parts.spawn({ x, y: y + 6, vx: 0, vy: 0.6, g: 0, life: 12, color: '#ffe28a' });
      } else {
        // a folded paper crane, diving
        const x = d.sx + (d.x - d.sx) * k, y = d.y - (1 - k) * 130;
        const s = d.x >= d.sx ? 1 : -1, cx = X(x), cy = Y(y), w = d.t % 6 < 3 ? -4 : 2;
        px(g, '#fff4e0', cx - 2, cy, 5, 2);
        px(g, '#ffffff', cx - s * 2 - 1, cy + (w < 0 ? w : 1), 3, Math.abs(w));
        px(g, '#d8c8b8', cx - s * 5 - 1, cy - 1, 3, 1);
        px(g, '#fff4e0', cx + s * 3, cy - 2, 1, 3);
        px(g, '#e0505e', cx + s * 4, cy - 2, 2, 1);
      }
    }
  },
  seek(r, g, e, X, Y) {
    for (const s of e.list) {
      if (s.done) continue;
      const x = X(s.x), y = Y(s.y);
      if (e.id === 'batSwarm') {
        const up = (s.t + s.k * 3) % 8 < 4;
        px(g, '#1a0f14', x - 6, y - (up ? 4 : 0), 12, 3);
        px(g, '#4a3a7a', x - 5, y - (up ? 3 : -1), 4, 2);
        px(g, '#4a3a7a', x + 1, y - (up ? 3 : -1), 4, 2);
        px(g, '#2a2a4a', x - 1, y - 2, 3, 4);
        px(g, '#ff5b6e', x - 1, y - 1);
        px(g, '#ff5b6e', x + 1, y - 1);
      } else if (e.id === 'nineTails') {
        const f = (s.t + s.k) % 6 < 3 ? 1 : 0;
        px(g, '#ff8a2a', x - 3, y - 3, 6, 6);
        px(g, '#ff8a2a', x - 2, y - 7 - f, 3, 4);
        px(g, '#ffe28a', x - 2, y - 2, 4, 4);
        px(g, '#ffffff', x - 1, y - 1, 2, 2);
        if (s.t % 2 === 0) r.parts.spawn({ x: s.x, y: s.y, vx: 0, vy: -0.3, g: 0, life: 16, size: 2, color: '#ff8a2a' });
      } else {
        g.globalAlpha = 0.3;
        disc(g, x, y, 5 + ((s.t >> 2) % 2), '#d8f26a');
        g.globalAlpha = 1;
        px(g, '#ffffe0', x - 1, y - 1, 3, 3);
        px(g, '#2a3a2e', x - 1, y - 3, 3, 2);
        if (s.t % 3 === 0) r.parts.spawn({ x: s.x, y: s.y, vx: 0, vy: 0.1, g: 0, life: 18, color: '#d8f26a' });
      }
    }
  },
  chain(r, g, e, X, Y) {
    if (!e.prev) return;
    const u = grow((e.t - 1) % e.every, e.every);
    if (e.id === 'nightOfKnives') {
      // two shadow clones: one landing its cut, one fading where it was
      for (const [p, a] of [[{ x: e.x - e.side * 14, y: e.y }, 0.8], [e.prev, 0.5 * (1 - u)]]) {
        if (a <= 0.02) continue;
        g.globalAlpha = a * 0.8;
        drawSamurai(g, r.shadowAtlas(), 'attack', p.x - r.camX, p.y - r.camY, e.side);
        g.globalAlpha = 1;
      }
      return;
    }
    if (e.n >= e.count && e.t > e.end - 4) return;
    // the spirit tiger, in an arc from one fruit to the next
    const tx = e.prev.x + (e.x - e.prev.x) * u, ty = e.prev.y + (e.y - e.prev.y) * u - Math.sin(u * Math.PI) * 26;
    const x = X(tx), y = Y(ty) - 8, d = e.side;
    g.globalAlpha = 0.85;
    const b = (c, ox, oy, w, h) => px(g, c, d > 0 ? x + ox : x - ox - w, y + oy, w, h);
    b('#1f4a33', -15, -6, 28, 11);
    b('#7de0a0', -14, -5, 26, 9);
    for (const s of [-11, -6, -1, 4]) b('#1f4a33', s, -5, 2, 5);
    b('#7de0a0', 10, -11, 11, 10);
    b('#1f4a33', 10, -13, 3, 3);
    b('#1f4a33', 17, -13, 3, 3);
    b('#ffffff', 17, -8, 2, 2);
    b('#e6fff0', 19, -4, 3, 3);
    b('#7de0a0', 8, 3, 8, 3);
    b('#7de0a0', 13, 5, 6, 3);
    b('#7de0a0', -17, 3, 7, 3);
    b('#7de0a0', -24, -9, 10, 2);
    b('#1f4a33', -26, -11, 3, 3);
    g.globalAlpha = 1;
    r.parts.spawn({ x: tx - d * 14, y: ty - 8, vx: 0, vy: -0.2, g: 0, life: 16, size: 2, color: '#7de0a0' });
  },
  dashcut(r, g, e, X, Y) {
    const x0 = X(e.x0), x1 = X(e.p.x), y = Y(e.y - 13);
    const c = ABILITIES[e.id].color, a = Math.min(x0, x1), w = Math.abs(x1 - x0);
    px(g, c, a, y - 2, w, 5);
    px(g, '#ffffff', a, y, w, 1);
    r.ghosts.push({ x: e.p.x, y: e.p.y, facing: e.dir, t: 14, color: '#fff' });
    if (e.id === 'trailblaze') r.parts.burst(e.p.x, e.p.y - 4, 3, { color: ['#ff7a2e', '#6fd9c9', '#ffe28a'], speed: 1.4, life: 20, g: -0.05, size: 2 });
    else r.trails.push({ kind: 'cut', x: e.p.x, y: e.y - 13, angle: 0, len: 60, t: 8 });
  },
  dome(r, g, e, X, Y) {
    const x = X(e.p.x), y = Y(e.p.y) - 10, R = Math.round(25 * grow(e.t, 8));
    const low = e.dur - e.t < 40 && e.t % 8 < 4;
    g.globalAlpha = low ? 0.25 : 0.4;
    for (let j = -R; j <= 10; j += 1) {
      const w = Math.floor(Math.sqrt(Math.max(0, R * R - j * j)));
      px(g, (j + 40) % 9 < 1 ? '#d8b25a' : '#5a7a4a', x - w, y + j, w * 2, 1);
    }
    g.globalAlpha = 0.9;
    for (const [hx, hy] of [[-12, -8], [0, -14], [12, -8], [-6, 1], [7, 1]]) for (const [a, b, w, h] of [[-4, -3, 8, 1], [-4, 4, 8, 1], [-5, -2, 1, 6], [4, -2, 1, 6]]) if (R > 20) px(g, '#d8b25a', x + hx + a, y + hy + b, w, h);
    ring(g, x, y, R, '#e8f0c8');
    g.globalAlpha = 1;
  },
  prison(r, g, e, X, Y) {
    const k = grow(e.t, 10);
    for (const id of e.ids) {
      const f = r.world.fruits.find((o) => o.id === id && !o.dead);
      if (!f) continue;
      const x = X(f.x), y = Y(f.y), R = f.r + 5;
      const shake = e.t > e.dur - 14 ? (e.t % 4 < 2 ? 1 : -1) : 0;
      g.globalAlpha = 0.55;
      for (let j = 0; j < R * 2 + 6; j++) {
        const u = j / (R * 2 + 6), w = Math.round(R * k * (u < 0.7 ? 1 : (1 - u) / 0.3));
        px(g, j % 7 === 0 ? '#ffffff' : j % 3 ? '#7fe0ff' : '#b07aff', x - w + shake, y - j, w * 2, 1);
      }
      g.globalAlpha = 1;
      for (const s of [-1, 1]) for (let j = 0; j < R * 1.4 * k; j++) px(g, '#e8fbff', x + s * Math.round(R * k) + shake, y - j);
      px(g, '#ffffff', x - R * 0.4 + shake, y - R * 1.3, 2, 6);
    }
  },
  gale(r, g, e, X, Y) {
    const x = X(e.x), y = Y(e.y);
    const k = Math.min(grow(e.t, 12), grow(e.dur - e.t, 12));
    for (let j = 0; j < 84 * k; j += 3) {
      const w = 5 + j * 0.34, a = e.t * 0.5 + j * 0.22;
      const ox = Math.round(Math.sin(e.t * 0.12 + j * 0.05) * 4 + Math.cos(a) * w * 0.4);
      g.globalAlpha = 0.35;
      px(g, '#d8f0e0', x - w + ox, y - j - 3, Math.round(w * 2), 2);
      g.globalAlpha = 0.95;
      px(g, '#ffffff', x + Math.cos(a) * w + ox - 3, y - j - 3, 7, 2);
      px(g, '#8fb0a0', x - Math.cos(a) * w + ox - 2, y - j - 3, 5, 1);
    }
    g.globalAlpha = 1;
    if (e.t % 2 === 0) r.parts.spawn({ type: 'petal', x: e.x, y: e.y - 30, orbit: { x: e.x, y: e.y - 20 - Math.random() * 50, a: Math.random() * 6, va: 0.3, rad: 26 }, g: 0, life: 30, color: '#d86a5a' });
  },
  aura(r, g, e, X, Y) {
    const x = X(e.p.x), y = Y(e.p.y);
    g.globalAlpha = 0.22 + 0.1 * Math.sin(e.t * 0.3);
    disc(g, x, y - 12, 19, '#ff2a4a');
    g.globalAlpha = 1;
    r.parts.spawn({ x: e.p.x + (Math.random() - 0.5) * 22, y: e.p.y - Math.random() * 10, vx: 0, vy: -1.2, g: -0.01, life: 20, size: 2, color: Math.random() < 0.5 ? '#ff4a5e' : '#5a0f1e' });
    // two horns of light
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) px(g, i > 3 ? '#ffffff' : '#ffb0a0', x + s * (4 + Math.min(i, 3)), y - 26 - i, 2, 1);
  },
  trail(r, g, e, X, Y) {
    if (e.t >= e.dur) return;
    for (let i = 0; i < e.spots.length; i++) {
      const s = e.spots[i], x = X(s.x), y = Y(s.y);
      const f = Math.round(Math.sin(e.t * 0.5 + i * 1.9) * 2), hot = e.dur - e.t < 24 && e.t % 6 < 3;
      px(g, hot ? '#ffffff' : '#ff5a2a', x - 4, y - 6 - f, 8, 6 + f);
      px(g, '#ff5a2a', x - 2, y - 10 - f, 4, 5);
      px(g, '#ffc23a', x - 2, y - 5, 5, 5);
      px(g, '#fff0c0', x - 1, y - 3, 2, 3);
    }
  },
  pillar(r, g, e, X, Y) {
    const x = X(e.x), y = Y(e.y);
    if (e.t < e.at) {
      // the ground glows where it will break
      px(g, '#ffffff', x - e.t * 2, y - 1, e.t * 4, 2);
      return;
    }
    const k = Math.min(grow(e.t - e.at + 1, 4), grow(e.dur - e.t, 10));
    const H = Math.round(e.h * k);
    for (let j = 0; j < H; j++) {
      const w = Math.max(1, Math.round(e.w * (1 - j / e.h) * 0.95));
      const tw = (j + 60) % 12 < 2; // the spiral of a narwhal's horn
      px(g, '#4a6a8a', x - w - 1, y - j - 1, w * 2 + 2, 1);
      px(g, tw ? '#9fc8e0' : '#e8f6ff', x - w, y - j - 1, w * 2, 1);
      px(g, '#ffffff', x - w + 1, y - j - 1, Math.max(1, w >> 1), 1);
    }
  },
  gate(r, g, e, X) {
    const k = Math.min(grow(e.t, 10), grow(e.dur - e.t, 14));
    const x = X(e.x), H = r.camH;
    g.globalAlpha = 0.16 * k;
    px(g, '#fff0b0', 0, 0, r.camW, H);
    for (const [w, a, c] of [[70, 0.2, '#ffe9a0'], [44, 0.3, '#fff4c8'], [20, 0.75, '#ffffff']]) {
      const ww = Math.round(w * k * (1 + 0.08 * Math.sin(e.t * 0.6)));
      g.globalAlpha = a * k;
      px(g, c, x - ww, 0, ww * 2, H);
    }
    // the gate: two pillars and a lintel of light
    g.globalAlpha = 0.95 * k;
    for (const s of [-1, 1]) { px(g, '#ffcf4a', x + s * 46 - 3, 22, 6, H); px(g, '#ffffff', x + s * 46 - 1, 22, 2, H); }
    px(g, '#ffcf4a', x - 62, 14, 124, 6);
    px(g, '#ffffff', x - 58, 16, 116, 2);
    px(g, '#ffcf4a', x - 52, 28, 104, 4);
    g.globalAlpha = 1;
    r.parts.spawn({ x: e.x + (Math.random() - 0.5) * 120, y: r.camY + H * Math.random(), vx: 0, vy: 2, g: 0, life: 26, size: 2, color: '#ffe9a0' });
  },
  wall(r, g, e, X, Y) {
    const k = Math.min(grow(e.t, 8), grow(e.dur - e.t, 12));
    for (const s of e.xs) {
      const x = X(s.x), y = Y(s.y), H = Math.round(52 * k);
      px(g, '#1a0f14', x - 4, y - H, 8, H);
      px(g, '#8a6a44', x - 3, y - H, 6, H);
      px(g, '#b08a5a', x - 2, y - H, 2, H);
      for (let i = 0; i < 4; i++) {
        const rr = Math.round((11 - i * 2) * k);
        if (rr < 1) continue;
        disc(g, x, y - H + 8 - i * 7, rr, '#2f5a2f');
        disc(g, x - 1, y - H + 6 - i * 7, Math.max(1, rr - 3), i % 2 ? '#6fbe48' : '#4f9a3f');
      }
    }
  },
};

Object.assign(DRAW, {
  ghosts(r, g, e) {
    for (const s of e.list) {
      const a = s.t < 4 ? s.t / 4 : 1 - (s.t - 4) / 16;
      if (a <= 0.03) continue;
      g.globalAlpha = 0.8 * a;
      drawSamurai(g, r.ghostAtlas, 'attack', s.x - r.camX, s.y - r.camY, s.dir);
      g.globalAlpha = 1;
    }
  },
  eclipse(r, g, e) {
    const W = r.camW, H = r.camH, cx = Math.round(W / 2), slope = 0.36;
    const dark = Math.min(1, e.t / 12, (e.dur - e.t) / 14) * 0.6;
    g.globalAlpha = Math.max(0, dark);
    px(g, '#0c0a20', 0, 0, W, H);
    g.globalAlpha = 1;
    if (e.t < e.at) {
      // two moons slide over one another
      const d = Math.round(46 * (1 - grow(e.t, e.at - 3)) ** 2), y = 46;
      for (const [x, a, b] of [[cx - d, '#fff4d0', '#e8d8a0'], [cx + d, '#6a5ac8', '#c8b8ff']]) { disc(g, x, y, 21, '#1a0f14'); disc(g, x, y, 19, a); disc(g, x - 4, y - 4, 9, b); }
      if (d < 3) ring(g, cx, y, 22 + (e.t % 3), '#ffffff');
      return;
    }
    // the screen parts along the cut: a bright seam that closes again
    const k = 1 - grow(e.t - e.at, e.dur - e.at), h = Math.round(16 * k * k);
    for (let x = 0; x < W; x += 2) {
      const y = Math.round(H / 2 - (x - cx) * slope);
      px(g, '#1a0f14', x, y - h - 2, 2, h * 2 + 4);
      px(g, '#c8b8ff', x, y - h, 2, h * 2);
      px(g, '#ffffff', x, y - Math.ceil(h * 0.45), 2, Math.max(1, Math.ceil(h * 0.9)));
    }
  },
});

// The Titan's own mace, head down: a banded block of stone and bronze.
let titan = null;
function titanMace() {
  if (titan) return titan;
  const pb = new PixelBuf(82, 122);
  pb.rect(36, 1, 10, 74, '#8a4a22'); pb.rect(36, 1, 3, 74, '#c07a3a'); pb.rect(43, 1, 3, 74, '#5a2c14');
  for (let y = 4; y < 44; y += 8) { pb.rect(36, y, 10, 3, '#f4ecd8'); pb.rect(43, y, 3, 3, '#b0a48c'); }
  pb.rect(32, 62, 18, 8, '#ffcf4a'); pb.rect(32, 62, 18, 2, '#fff0a8'); pb.rect(32, 68, 18, 2, '#a8701c');
  pb.rect(6, 72, 70, 44, '#b89a80'); pb.rect(6, 72, 70, 5, '#e8d0b0'); pb.rect(6, 72, 6, 44, '#d8b898'); pb.rect(66, 72, 10, 44, '#7a6454'); pb.rect(6, 110, 70, 6, '#6a5648');
  for (const y of [82, 102]) { pb.rect(3, y, 76, 6, '#ffcf4a'); pb.rect(3, y, 76, 2, '#fff0a8'); pb.rect(3, y + 5, 76, 1, '#a8701c'); for (let x = 10; x < 76; x += 14) pb.rect(x, y + 2, 2, 2, '#a8701c'); }
  pb.rect(34, 90, 14, 10, '#ff8a3a'); pb.rect(36, 92, 10, 6, '#ffe07a');
  pb.rect(18, 76, 1, 6, '#7a6454'); pb.rect(19, 81, 4, 1, '#7a6454'); pb.rect(56, 90, 1, 9, '#7a6454'); pb.rect(57, 96, 4, 1, '#7a6454');
  pb.outline('#1a0f14');
  return (titan = pb.toCanvas());
}

Object.assign(DRAW, {
  mountain(r, g, e, X, Y) {
    const x = X(e.x), y = Y(e.y), k = grow(e.t, e.at);
    if (e.t < e.at) {
      // its shadow grows where it will land
      const w = Math.round(12 + (e.w - 12) * k);
      g.globalAlpha = 0.35 + 0.35 * k;
      px(g, '#1a0f14', x - w, y - 2, w * 2, 4);
      px(g, '#1a0f14', x - w + 6, y - 4, w * 2 - 12, 8);
      g.globalAlpha = 1;
      for (const d of [-1, 1]) { px(g, '#1a0f14', x + d * w - 2, y - 8, 4, 10); px(g, '#ff4a5e', x + d * w - 1, y - 7, 2, 8); }
    }
    const fall = e.t < e.at ? (1 - k * k) * (y + 130) : 0, end = e.dur - e.t;
    const jolt = e.t >= e.at && e.t < e.at + 8 ? (e.t % 2 ? 2 : -2) : 0;
    g.globalAlpha = end < 16 ? Math.max(0, end / 16) : 1;
    if (e.t < e.at) for (const d of [-30, -14, 14, 30]) px(g, '#fff0a8', x + d, y - 124 - fall - 40, 2, 44);
    g.drawImage(titanMace(), x - 41, Math.round(y - 118 - fall + jolt));
    if (e.t >= e.at) {
      // the ground cracks around it
      const c = grow(e.t - e.at, 7);
      for (const d of [-1, 1]) for (let i = 0; i < 9 * c; i++) {
        const cx = x + d * (38 + i * 5), cy = y + ((i * 5) % 4);
        px(g, '#1a0f14', cx - 1, cy - 1, 7, 4);
        px(g, i < 4 ? '#ffe07a' : '#ff8a3a', cx, cy, 5, 2);
      }
    }
    g.globalAlpha = 1;
  },
  // Windrider: each spear falls, and stands in the ground until the rain ends.
  spears(r, g, e, X, Y) {
    const fade = Math.min(1, (e.dur - e.t) / 14);
    for (const s of e.list) {
      const left = s.at - e.t, x = X(s.x), y = Y(s.y);
      if (left > 14) continue;
      if (left > 0) { g.globalAlpha = 0.5; px(g, '#1a0f14', x - 6, y - 1, 12, 2); g.globalAlpha = 0.6; px(g, '#7ae0c8', x, y - left * 16 - 60, 1, 34); }
      g.globalAlpha = fade;
      const b = y - Math.max(0, left) * 16 + (left > 0 ? 0 : 5), w = left > -6 && left <= 0 ? (e.t % 2 ? 1 : -1) : 0;
      px(g, '#1a0f14', x - 2 + w, b - 50, 4, 40); px(g, '#c08a5a', x - 1 + w, b - 49, 1, 38); px(g, '#7a4a30', x + w, b - 49, 1, 38);
      for (let i = 0; i < 13; i++) { const h = Math.round(Math.sin(((i + 1) / 14) * Math.PI) * 4); px(g, '#1a0f14', x - h - 1 + w, b - 13 + i, h * 2 + 2, 1); if (h > 0) { px(g, '#dff0e8', x - h + w, b - 13 + i, h, 1); px(g, '#5ab88a', x + w, b - 13 + i, h, 1); } }
      px(g, '#1a0f14', x - 4 + w, b - 18, 8, 6); px(g, '#7ae0c8', x - 3 + w, b - 17, 6, 4);
    }
    g.globalAlpha = 1;
  },
  // Raiju: the bolt you have become, and the road it took.
  rider(r, g, e, X, Y) {
    const n = e.pts.length;
    for (let i = 1; i < n; i++) {
      const a = e.pts[i - 1], b = e.pts[i], age = e.t - (b.t || 0);
      if (age > 18) continue;
      const x0 = X(a.x), y0 = Y(a.y), x1 = X(b.x), y1 = Y(b.y), L = Math.max(1, Math.hypot(x1 - x0, y1 - y0)), nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
      const pt = (q) => { const u = q / 8, k = q % 8 ? (((q * 37 + i * 13 + (e.t >> 1) * 7) % 15) - 7) : 0; return [x0 + (x1 - x0) * u + nx * k, y0 + (y1 - y0) * u + ny * k]; };
      g.globalAlpha = 1 - age / 19;
      for (const [w, c] of [[7, '#1a0f14'], [5, '#ffe95c'], [2, '#ffffff']]) for (let q = 1; q <= 8; q++) { const [ax, ay] = pt(q - 1), [bx, by] = pt(q), m = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 2)); for (let z = 0; z < m; z++) px(g, c, ax + ((bx - ax) * z) / m - w / 2, ay + ((by - ay) * z) / m - w / 2, w, w); }
    }
    g.globalAlpha = 1;
    const p = e.pts[n - 1], x = X(p.x), y = Y(p.y), q = 7 + (e.t % 3) * 2;
    if (e.t < e.dur - 5) { px(g, '#ffe95c', x - q, y - 1, q * 2, 3); px(g, '#ffe95c', x - 1, y - q, 3, q * 2); px(g, '#ffffff', x - 4, y - 4, 8, 8); }
  },
  skyquake(r, g, e, X, Y) {
    const land = e.at + 8, up = e.t < e.at;
    g.globalAlpha = Math.max(0, Math.min(0.42, e.t * 0.04, (e.dur - e.t) * 0.03));
    px(g, '#140c2a', 0, 0, r.camW, r.camH);
    g.globalAlpha = 1;
    for (const f of r.world.fruits) {
      if (f.dead || !e.ids.includes(f.id) || e.t >= land) continue;
      const x = X(f.x), y = Y(f.y);
      if (up) {
        // slabs of ground carry them up
        const w = Math.round(f.r * 1.3);
        px(g, '#1a0f14', x - w - 1, y + f.r + 1, w * 2 + 2, 8);
        px(g, '#8a7260', x - w, y + f.r + 2, w * 2, 6);
        px(g, '#d8b88a', x - w, y + f.r + 2, w * 2, 2);
        for (let i = -1; i <= 1; i++) px(g, '#ffe95c', x + i * (w - 2), y + f.r + 12 + ((e.t * 3 + i * 5) % 12), 2, 8);
      } else for (let i = -1; i <= 1; i++) px(g, i ? '#ffe95c' : '#ffffff', x + i * f.r * 0.7, y - f.r - 34, 2, 30);
    }
    if (e.t >= land) {
      const k = grow(e.t - land, e.dur - land), x = X(e.p.x), y = Y(e.p.y), w = Math.round(k * r.camW * 0.6);
      for (const d of [-1, 1]) for (let i = 0; i < 5; i++) {
        const h = Math.round((14 - i * 2) * (1 - k)), wx = x + d * (w - i * 9);
        if (h < 1) continue;
        px(g, '#1a0f14', wx - 1, y - h - 1, 8, h + 2);
        px(g, i % 2 ? '#ffe95c' : '#ffffff', wx, y - h, 6, h);
      }
    }
  },
});

export function drawSetPowers(r, g, cam, vw, vh) {
  const list = r.world.fx.powers;
  if (!list.length) return;
  r.camX = cam.x; r.camY = cam.y; r.camW = vw; r.camH = vh;
  const X = (x) => Math.round(x - cam.x), Y = (y) => Math.round(y - cam.y);
  for (const e of list) DRAW[e.kind](r, g, e, X, Y);
  g.globalAlpha = 1;
}
