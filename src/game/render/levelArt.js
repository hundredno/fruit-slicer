// How a level looks (M9): the sky for its time of day, its landmark, weather,
// tint and darkness, the scenery its signature piece is dressed with, and the
// skins of rides, sails and set pieces. Everything is baked into small
// canvases the first time it is seen; nothing here changes the sim.
import { makeCanvas, ctx2d } from '../../gfx/canvas.js';
import { backdrop } from '../../gfx/tiles.js';
import { disc } from '../../gfx/particles.js';
import { TS } from '../sim/level.js';
import { quality } from '../../core/quality.js';
import { Ink, OUT as O } from '../../gfx/ink.js';
import { landmark, pen } from './landmarks.js';
import { scytheAt } from '../sim/setpieces.js';

const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export function mix(a, b, k) {
  const A = rgb(a), B = rgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
}
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- sky ----------
const TIMES = {
  dawn: { sky: ['#2c3a6a', '#8a7ab0', '#f0a8a0', '#ffe0b0'], sun: '#ffd8b0', core: '#fff4dc', at: [0.24, 0.5], shade: 0 },
  day: { sky: ['#2f6ab0', '#5a9ad8', '#a0d0ec', '#e8f4f0'], sun: '#fff0b8', core: '#ffffff', at: [0.7, 0.22], shade: 0 },
  gold: { sky: ['#5a3a6a', '#c8705a', '#f0a850', '#ffe08a'], sun: '#ffcf6a', core: '#fff2c0', at: [0.76, 0.42], shade: 0.05 },
  dusk: { sky: ['#1c1440', '#54306a', '#b04a6a', '#f0885a'], sun: '#f08a6a', core: '#ffc8a0', at: [0.82, 0.52], shade: 0.18 },
  night: { sky: ['#060a1e', '#101a3a', '#1e2c54', '#344a74'], sun: '#c8d4f0', core: '#f4f8ff', at: [0.74, 0.2], shade: 0.34 },
};
// how much of the biome's own sky stays: caves and the storm keep theirs
const KEEP = { caverns: 0.62, molten: 0.5, storm: 0.45, grove: 0.5, frost: 0.2, orchard: 0.15 };

const BAMBOO = new Set(['pagoda', 'bambooTall', 'moonLake']);
const LOOKS = new Map();
export function lookBackdrop(biome, look) {
  const key = biome + JSON.stringify(look);
  if (LOOKS.has(key)) return LOOKS.get(key);
  const base = backdrop(biome, false);
  const tm = TIMES[look.time] || TIMES.day;
  const tint = look.tint || tm.sky[2];
  const keep = KEEP[biome] ?? 0.4;
  const at = (k) => {
    const st = base.sky.stops;
    let i = 0;
    while (i < st.length - 2 && k > st[i + 1][0]) i++;
    return mix(st[i][1], st[i + 1][1], Math.max(0, Math.min(1, (k - st[i][0]) / (st[i + 1][0] - st[i][0]))));
  };
  const stops = [0, 0.45, 0.8, 1].map((k, i) => [k, mix(mix(tm.sky[i], at(k), keep), tint, [0.12, 0.2, 0.3, 0.3][i])]);
  const horizon = stops[2][1];
  const body = mix(mix(horizon, '#0a0814', look.time === 'night' ? 0.5 : 0.38), tint, 0.14);
  const lit = mix(body, look.time === 'night' ? '#b8c8f0' : '#fff0d8', 0.24);
  const glow = look.time === 'night' || look.time === 'dusk' ? '#ffd27a' : mix(stops[3][1], '#ffffff', 0.35);
  // the biome's hills, washed in this level's colour
  // the busiest middle layer (bamboo, dead trees, smoke) only stays on some levels
  const pick = [...look.mark].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);
  const busy = { orchard: 3, grove: 1, molten: 1, storm: 0 }[biome];
  const keepBusy = biome === 'orchard' ? BAMBOO.has(look.mark) : biome === 'storm' ? look.time !== 'day' && pick % 3 > 0 : pick % 3 === 0;
  const layers = base.layers.filter((L, i) => i !== busy || keepBusy).map((L, i) => {
    const c = makeCanvas(L.img.width, L.img.height);
    const g = ctx2d(c);
    g.drawImage(L.img, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = 0.34 - L.k * 0.3;
    g.fillStyle = tint;
    g.fillRect(0, 0, c.width, c.height);
    if (tm.shade) { g.globalAlpha = tm.shade; g.fillStyle = '#080818'; g.fillRect(0, 0, c.width, c.height); }
    return { ...L, img: c, shift: (pick * (i + 3) * 37) % 512 };
  });
  const out = {
    sky: { stops }, layers, time: look.time, at: tm.at,
    sun: biome === 'caverns' || look.mark === 'moonLake' || (biome === 'storm' && look.time !== 'dawn' && look.time !== 'gold') ? null : tm.sun, core: tm.core,
    mark: landmark(look.mark, { a: body, b: lit, e: glow, sky: horizon, o: mix(body, O, 0.6) }),
    stars: look.time === 'night' && biome !== 'caverns',
  };
  if (LOOKS.size > 2) LOOKS.delete(LOOKS.keys().next().value);
  LOOKS.set(key, out);
  return out;
}
export function drawSun(g, bg, cam, vw, vh) {
  if (bg.stars) {
    for (let i = 0; i < 46; i++) {
      const x = Math.floor(hash(i, 1) * vw), y = Math.floor(hash(i, 2) * vh * 0.62);
      g.fillStyle = i % 5 ? '#7a8ab8' : '#f0f4ff';
      g.fillRect(x, y, 1, 1);
    }
  }
  if (bg.sun) {
    const x = Math.round(vw * bg.at[0] - cam.x * 0.015), y = Math.round(vh * bg.at[1]);
    disc(g, x, y, bg.time === 'night' ? 12 : 17, bg.sun);
    if (bg.time === 'night') disc(g, x + 5, y - 3, 10, bg.sky.stops[0][1]);
    else disc(g, x, y, 13, bg.core);
  }
}
export function drawMark(g, bg, cam, vw, vh, pxH) {
  const W = bg.mark.width, k = 0.1;
  const ox = Math.round(-((((cam.x * k + 60) % W) + W) % W));
  const oy = Math.round(vh * 0.74 - bg.mark.height + Math.min(26, Math.max(0, pxH - vh - cam.y) * 0.035));
  const foot = oy + bg.mark.height;
  for (let x = ox; x < vw; x += W) {
    g.drawImage(bg.mark, x, oy);
    // its foot runs on down, for when the ground drops away
    if (foot < vh) g.drawImage(bg.mark, 0, bg.mark.height - 1, W, 1, x, foot, W, vh - foot);
  }
}

// The ground takes a little of the level's colour too.
export function tintStrip(c, look) {
  const g = ctx2d(c);
  const tm = TIMES[look.time] || TIMES.day;
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = 0.13;
  g.fillStyle = look.tint || tm.sky[2];
  g.fillRect(0, 0, c.width, c.height);
  if (tm.shade) { g.globalAlpha = tm.shade * 0.45; g.fillStyle = '#0a0a24'; g.fillRect(0, 0, c.width, c.height); }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}

// ---------- weather ----------
// c: colours, n: how many on a full-quality screen, v: speed, s: size [w, h],
// sway, blink, up: only the lower part of the screen, fg: also a haze.
// What a road's own bosses wear, ride or trail (fruit def.extra), added with its art.
export const FRUIT_EXTRAS = {};

export const WEATHER = {
  leaves: { c: ['#8ad05a', '#5aa04a', '#e8c04a'], n: 16, v: [-0.5, 0.45], s: [2, 1], sway: 8 },
  goldLeaves: { c: ['#f0c040', '#e88a3a', '#d85a3a'], n: 22, v: [-0.55, 0.5], s: [2, 1], sway: 9 },
  petals: { c: ['#ffd0e0', '#f29ac0', '#ffffff'], n: 34, v: [-0.5, 0.42], s: [2, 1], sway: 10 },
  deadPetals: { c: ['#8a4a6a', '#5a2a4a', '#b06a8a'], n: 28, v: [-0.4, 0.5], s: [2, 1], sway: 7 },
  lanterns: { c: ['#ffb84a', '#ff8a3a'], n: 9, v: [0.12, -0.22], s: [3, 4], sway: 6, glow: 1 },
  mist: { c: ['#ffffff'], n: 6, v: [-0.25, 0], s: [90, 5], haze: 0.09 },
  fog: { c: ['#c8d0c0'], n: 9, v: [-0.18, 0], s: [130, 9], haze: 0.11 },
  spray: { c: ['#e8fbff', '#a8d8f0'], n: 22, v: [-0.15, -0.35], s: [1, 1], sway: 5, up: 0.55 },
  fireflies: { c: ['#e8ff8a', '#b8f05a'], n: 20, v: [0.1, -0.06], s: [2, 2], sway: 16, blink: 1, glow: 1 },
  embers: { c: ['#ff8a2a', '#ffd24a', '#ff5a1a'], n: 24, v: [0.2, -0.65], s: [1, 2], sway: 6, blink: 1 },
  drips: { c: ['#8ad0f0'], n: 10, v: [0, 3.4], s: [1, 4] },
  dust: { c: ['#d8c0a0', '#a88a6a'], n: 20, v: [-0.3, 0.08], s: [1, 1], sway: 8 },
  sparkle: { c: ['#ffffff', '#a8f0ff', '#e0b8ff'], n: 22, v: [0.03, 0.05], s: [1, 1], sway: 3, blink: 2, cross: 1 },
  spores: { c: ['#a8e86a', '#c89aff', '#7ad0c0'], n: 26, v: [0.1, -0.2], s: [2, 2], sway: 12, blink: 1 },
  ash: { c: ['#b8b0b0', '#7a7278'], n: 30, v: [-0.35, 0.5], s: [1, 1], sway: 9 },
  fireworks: { c: ['#ffd24a', '#ff5a8a', '#5ae0ff', '#8aff7a'], n: 3, burst: 1 },
  steam: { c: ['#ffffff'], n: 10, v: [0.15, -0.5], s: [16, 8], haze: 0.1 },
  lightsnow: { c: ['#ffffff', '#d8e8ff'], n: 30, v: [-0.3, 0.6], s: [1, 1], sway: 9 },
  windsnow: { c: ['#ffffff', '#e0f0ff'], n: 40, v: [-2.6, 0.7], s: [2, 1], sway: 3 },
  blizzard: { c: ['#ffffff'], n: 70, v: [-4, 1], s: [3, 1], sway: 4, wash: ['#e8f4ff', 0.16] },
  aurora: { c: ['#ffffff'], n: 14, v: [-0.1, 0.3], s: [1, 1], sway: 9, bands: 1 },
  meteors: { c: ['#ffffff', '#ffe8a0'], n: 5, v: [-3.4, 2.2], s: [1, 1], trail: 12 },
  rain: { c: ['#8aa8c8'], n: 40, v: [-1.2, 6], s: [1, 5] },
  storm: { c: ['#8aa8c8', '#b8d0e8'], n: 60, v: [-3, 7], s: [1, 6], bolt: 1 },
  gale: { c: ['#d8e8f0', '#a8c0c8'], n: 26, v: [-5, 0.4], s: [8, 1], sway: 3 },
  bubbles: { c: ['#c8fbff', '#8ae0e8'], n: 14, v: [0.05, -0.5], s: [3, 3], sway: 8, ring: 1 },
  none: null,
};
const COUNT = { low: 0.3, medium: 0.65, high: 1 };
export function drawWeather(g, name, cam, vw, vh, time, flashes) {
  const W = WEATHER[name];
  if (!W) return;
  const area = Math.max(0.6, Math.min(1.6, (vw * vh) / (427 * 240)));
  const n = Math.max(2, Math.round(W.n * (COUNT[quality.tier.name] ?? 1) * area));
  if (W.wash) { g.globalAlpha = W.wash[1]; g.fillStyle = W.wash[0]; g.fillRect(0, 0, vw, vh); g.globalAlpha = 1; }
  if (W.bands) {
    // the aurora: curtains high in the sky
    for (let i = 0; i < 3; i++) {
      g.fillStyle = ['#5affc0', '#6ac0ff', '#c08aff'][i];
      for (let x = 0; x < vw; x += 4) {
        const y = vh * (0.12 + i * 0.07) + Math.sin(x * 0.014 + time * 0.006 + i * 2) * 13;
        g.globalAlpha = 0.09 + 0.05 * Math.sin(x * 0.05 + time * 0.02 + i);
        g.fillRect(x, Math.round(y), 4, 20 + ((x * 7) % 12));
      }
    }
    g.globalAlpha = 1;
  }
  if (W.bolt && flashes && time % 420 < 3) { g.globalAlpha = 0.16; g.fillStyle = '#d8e4ff'; g.fillRect(0, 0, vw, vh); g.globalAlpha = 1; }
  if (W.burst) {
    for (let i = 0; i < n; i++) {
      const t = (time + i * 47) % 140, r = Math.min(26, t * 0.9), k = Math.floor((time + i * 47) / 140);
      if (t > 60) continue;
      const cx = hash(k, i) * vw, cy = vh * (0.1 + hash(i, k) * 0.3);
      g.fillStyle = W.c[(k + i) % W.c.length];
      g.globalAlpha = 1 - t / 60;
      for (let a = 0; a < 12; a++) g.fillRect(Math.round(cx + Math.cos(a * 0.524) * r), Math.round(cy + Math.sin(a * 0.524) * r + t * t * 0.004), 2, 2);
    }
    g.globalAlpha = 1;
    return;
  }
  const M = W.trail || 0;
  for (let i = 0; i < n; i++) {
    const sp = 0.7 + hash(i, 5) * 0.6, par = 0.35 + hash(i, 6) * 0.65;
    const pw = vw + 40, ph = vh * (W.up || 1) + 20;
    let x = hash(i, 3) * pw + W.v[0] * sp * time - cam.x * par + (W.sway ? Math.sin(time * 0.02 * sp + i) * W.sway : 0);
    let y = hash(i, 4) * ph + W.v[1] * sp * time - cam.y * par * 0.6;
    x = ((x % pw) + pw) % pw - 20;
    y = ((y % ph) + ph) % ph - 10 + (W.up ? vh * (1 - W.up) : 0);
    const b = W.blink ? Math.sin(time * 0.05 * sp + i * 1.7) : 1;
    if (b < -0.25) continue;
    g.fillStyle = W.c[i % W.c.length];
    g.globalAlpha = W.haze ? W.haze : W.blink ? 0.45 + b * 0.5 : 0.85;
    x = Math.round(x);
    y = Math.round(y);
    if (W.ring) { const r = 2 + (i % 3); g.fillRect(x - r, y - 1, 1, 3); g.fillRect(x + r, y - 1, 1, 3); g.fillRect(x - 1, y - r, 3, 1); g.fillRect(x - 1, y + r, 3, 1); } else if (M) for (let k = 0; k < M; k++) { g.globalAlpha = 0.8 * (1 - k / M); g.fillRect(x + k * 3, y - k * 2, 2, 1); } else {
      g.fillRect(x, y, W.s[0], W.s[1]);
      if (W.cross && b > 0.8) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
      if (W.glow && quality.tier.glow) { g.globalAlpha *= 0.25; g.fillRect(x - 2, y - 2, W.s[0] + 4, W.s[1] + 4); }
    }
  }
  g.globalAlpha = 1;
}

// ---------- scenery ----------
// name: [width, height, draw(p, spawn)]; drawn with its foot on the ground.
// Shapes only: decorSprite() inks them all in the house style.
const post = (p, x, h, c = '#6b4428', w = 4) => p.on(O).r(x - 1, 0, w + 2, h + 1).on(c).r(x, 0, w, h);
const treeTop = (p, x, y, r, a, b) => { p.on(O).c(x, y, r + 1); p.on(a).c(x, y, r); p.on(b).c(x - r * 0.3, y + r * 0.3, r * 0.5); };
const cloth = (v) => ['#c83a3a', '#3a6ac8', '#e0a030', '#5a9a4a', '#8a4ab0'][v % 5];
const stoneLamp = (p, cx, light) => { p.on(O).r(cx - 6, 0, 13, 3).r(cx - 3, 3, 7, 12).r(cx - 7, 15, 15, 9).r(cx - 9, 24, 19, 4); p.on('#8a90a0').r(cx - 5, 0, 11, 2).r(cx - 2, 2, 5, 13).r(cx - 6, 16, 13, 8).r(cx - 8, 24, 17, 3); p.on(light).r(cx - 3, 18, 7, 4); };
const hangCrystal = (p, x, h, c) => { p.on(O).t(x, 0, 8, h + 2); p.on(c).t(x, 0, 6, h); p.on('#ffffff').t(x + 2, 0, 2, h * 0.7); };
export const DECOR = {
  gate: [240, 132, (p) => { for (const x of [18, 214]) { p.on(O).r(x - 1, 0, 10, 118); p.on('#5a9a4a').r(x, 0, 8, 118); p.on('#a8e06a').r(x + 1, 0, 2, 118); for (let y = 12; y < 118; y += 20) p.on('#3a6a34').r(x - 1, y, 10, 2); } p.on(O).r(4, 116, 232, 11).on('#5a9a4a').r(5, 117, 230, 9).on('#a8e06a').r(5, 124, 230, 2).on('#c83a3a').r(92, 92, 56, 26).on('#ffe07a').r(96, 96, 48, 18).on(O).r(106, 100, 4, 10).r(116, 100, 4, 10).r(126, 100, 4, 10); }],
  cherry: [92, 110, (p, s) => { post(p, 42, 62, '#5a3a34', 7); p.on('#5a3a34').l(46, 48, 66, 74, 4).l(44, 52, 26, 72, 4); const c = s.v % 2 ? ['#f29ac0', '#ffd0e0'] : ['#e880ac', '#ffc0d8']; for (const [x, y, r] of [[46, 82, 22], [24, 72, 15], [68, 74, 16]]) treeTop(p, x, y, r, ...c); }],
  deadCherry: [92, 110, (p) => { post(p, 42, 64, '#3a2838', 7); p.on('#3a2838').l(46, 48, 72, 88, 4).l(44, 54, 18, 90, 4).l(46, 62, 50, 104, 3).l(64, 76, 80, 78, 2).l(26, 78, 10, 74, 2); p.on('#8a4a7a').c(18, 90, 5).c(72, 90, 6).c(50, 102, 4); }],
  trellis: [48, 40, (p) => { post(p, 4, 38, '#8a6a3a', 3); post(p, 40, 38, '#8a6a3a', 3); p.on('#8a6a3a').r(4, 34, 40, 3).r(4, 20, 40, 2); p.on('#5aa04a').c(14, 32, 5).c(30, 33, 6); p.on('#8a4ab0').c(16, 24, 3).c(20, 20, 3).c(33, 25, 3).c(30, 21, 3); }],
  stall: [96, 56, (p, s) => { post(p, 8, 46); post(p, 84, 46); p.on(O).r(4, 14, 88, 4).on('#a87848').r(5, 15, 86, 3); for (let i = 0; i < 8; i++) p.on(i % 2 ? '#efe0c0' : cloth(s.v)).r(2 + i * 11.5, 42, 12, 12); p.on('#d8343f').c(24, 21, 4).c(34, 21, 4); p.on('#ffcf4a').c(50, 21, 4).c(60, 21, 4); p.on('#7ac05a').c(74, 21, 4); }],
  bridgePost: [18, 34, (p) => { post(p, 5, 30, '#8a4a34', 7); p.on('#ffcf4a').r(4, 28, 9, 4); }],
  cart: [54, 34, (p) => { p.on(O).r(2, 10, 50, 14).on('#a87848').r(3, 11, 48, 12).on('#6b4428').r(3, 11, 48, 3); p.on(O).c(15, 8, 8).c(40, 8, 8); p.on('#c9a26b').c(15, 8, 6).c(40, 8, 6); p.on(O).c(15, 8, 2).c(40, 8, 2); p.on('#5aa04a').c(16, 27, 6).c(28, 28, 6).c(39, 27, 6); }],
  goldTree: [150, 176, (p) => { p.on(O).r(63, 0, 24, 100); p.on('#8a6a2a').r(65, 0, 20, 100); p.on('#c9a24a').r(68, 0, 5, 100); p.on('#8a6a2a').l(74, 70, 116, 112, 7).l(74, 70, 32, 112, 7); for (const [x, y, r] of [[75, 132, 38], [32, 116, 26], [118, 116, 26]]) treeTop(p, x, y, r, '#e8a830', '#ffe07a'); p.on('#fff3b0'); for (let i = 0; i < 22; i++) p.r(12 + hash(i, 1) * 126, 96 + hash(i, 2) * 66, 3, 3); }],
  waterfall: [112, 170, (p) => { p.on('#5a8ab0').r(0, 0, 112, 170); p.on('#a8dcf4').r(4, 0, 104, 170); p.on('#ffffff'); for (let i = 0; i < 60; i++) p.r(6 + hash(i, 1) * 98, hash(i, 2) * 160, 2, 12); }, 0.75],
  lantern: [18, 44, (p) => { post(p, 8, 40, '#4a3a2a', 2); p.on(O).r(2, 20, 14, 16).on('#ff8a3a').r(3, 21, 12, 14).on('#ffe07a').r(6, 23, 6, 10); }],
  spiritLantern: [18, 46, (p) => { post(p, 8, 42, '#3a3248', 2); p.on(O).r(2, 22, 14, 16).on('#5ac8d8').r(3, 23, 12, 14).on('#e8fbff').r(6, 25, 6, 10); }],
  reeds: [40, 38, (p) => { for (let i = 0; i < 9; i++) p.on(i % 2 ? '#4a8a4a' : '#7ab05a').l(3 + i * 4, 0, 2 + i * 4 + hash(i) * 6, 20 + hash(i, 2) * 14, 2); p.on('#8a5a34').r(12, 24, 3, 8).r(28, 26, 3, 8); }],
  windmill: [110, 190, (p) => { p.on('#c8b08a'); for (let i = 0; i < 126; i++) p.r(55 - 42 + i * 0.14, i, 84 - i * 0.28, 1); p.on('#8a5a3a').r(10, 0, 90, 6); p.on(O).r(47, 0, 16, 30).on('#5a3a24').r(49, 0, 12, 28); p.on(O).t(55, 126, 44, 60); p.on('#a84a3a').t(55, 126, 41, 56); p.on('#6a2a24').r(16, 124, 78, 4); }],
  bambooPole: [14, 112, (p) => { p.on(O).r(3, 0, 8, 112).on('#5aa04a').r(4, 0, 6, 112).on('#a8e06a').r(5, 0, 2, 112).on('#3a6a34'); for (let y = 14; y < 112; y += 18) p.r(3, y, 8, 2); }],
  banner: [26, 62, (p, s) => { post(p, 4, 60, '#4a3a2a', 2); p.on(O).r(5, 22, 18, 36).on(cloth(s.v)).r(6, 23, 16, 34).on('#ffffff').c(14, 42, 5).on(cloth(s.v)).c(14, 42, 2); }],
  crystal: [44, 52, (p, s) => { const c = ['#5ac8f0', '#b07aff', '#7af0c8'][s.v % 3]; hangCrystal(p, 14, 32, c); hangCrystal(p, 24, 48, c); hangCrystal(p, 33, 24, c); }],
  winch: [44, 34, (p) => { post(p, 6, 28); post(p, 34, 28); p.on(O).r(2, 26, 40, 6).on('#8a6a3a').r(3, 27, 38, 4); p.on(O).c(22, 20, 8).on('#c9d1db').c(22, 20, 6).on(O).c(22, 20, 2); }],
  mushroom: [48, 46, (p, s) => { if (s.flat) { p.on(O).c(24, 3, 22, 0.5).on('#5a6af0').c(24, 3, 20, 0.5).on('#a8f0ff').c(14, 7, 3).c(30, 9, 3); return; } p.on(O).r(18, 0, 12, 22).on('#c8d0f0').r(19, 0, 10, 22); p.on(O).r(3, 19, 42, 2); for (let i = 0; i < 20; i++) p.on('#5a6af0').r(24 - 21 * Math.sqrt(1 - (i / 20) ** 2), 20 + i, 42 * Math.sqrt(1 - (i / 20) ** 2), 1); p.on('#a8f0ff').c(14, 27, 3).c(27, 33, 4).c(37, 25, 2); }],
  sporeCap: [40, 24, (p) => { p.on(O).c(20, 4, 19, 0.7).on('#7a9a3a').c(20, 4, 17, 0.7).on('#d8f08a').c(12, 9, 3).c(26, 11, 3); }],
  well: [48, 56, (p) => { p.on(O).r(4, 0, 40, 18).on('#7a8290').r(5, 0, 38, 17).on('#5a6270').r(5, 5, 38, 1).r(5, 11, 38, 1).r(16, 0, 1, 17).r(30, 0, 1, 17); post(p, 8, 46, '#6b4428', 3); post(p, 37, 46, '#6b4428', 3); p.on(O).roof(24, 42, 22, 12).on('#8a4a3a').roof(24, 43, 20, 10); p.on('#c9a26b').r(23, 20, 2, 24); }],
  rib: [30, 86, (p, s) => { p.on(O); for (let q = 0; q < 1.5; q += 0.02) p.r(4 + Math.sin(q) * 20, 82 - q * 54, 7, 4); p.on(s.v % 2 ? '#e0d4b8' : '#d0c4a4'); for (let q = 0; q < 1.5; q += 0.02) p.r(5 + Math.sin(q) * 20, 82 - q * 54, 5, 3); }],
  skull: [74, 58, (p) => { p.on(O).c(40, 30, 27).r(8, 4, 44, 26).on('#e0d4b8').c(40, 30, 25).r(10, 6, 42, 22); p.on(O).c(34, 32, 7).c(56, 34, 5).r(12, 14, 34, 2); for (let i = 0; i < 6; i++) p.on(O).r(13 + i * 6, 6, 1, 14); }],
  bunk: [60, 44, (p) => { post(p, 4, 42); post(p, 52, 42); for (const y of [6, 26]) p.on(O).r(4, y, 52, 9).on('#6b4428').r(5, y, 50, 4).on('#8a90a0').r(5, y + 4, 50, 4).on('#efe0c0').r(6, y + 4, 10, 5); }],
  spikePillar: [36, 40, (p) => { p.on(O).r(8, 0, 20, 40).on('#7a6a4a').r(9, 0, 18, 39).on('#a8946a').r(11, 0, 4, 39); p.on('#c9d1db'); for (const y of [6, 18, 30]) p.t(4, y, 4, 7).t(32, y, 4, 7); p.on('#8a5a2a').r(8, 14, 20, 2).r(8, 26, 20, 2); }],
  basalt: [40, 34, (p) => { for (const [x, h] of [[3, 18], [12, 30], [21, 24], [30, 14]]) p.on(O).r(x - 1, 0, 9, h + 1).on('#4a4450').r(x, 0, 7, h).on('#6e6672').r(x, h - 2, 7, 2); }],
  furnace: [50, 66, (p) => { p.on(O).r(2, 0, 46, 48).on('#6a4a44').r(3, 0, 44, 47).on(O).r(17, 46, 16, 20).on('#4a3a3a').r(18, 46, 14, 19); p.on('#8a6258'); for (let y = 6; y < 46; y += 8) p.r(4, y, 42, 1); p.on(O).c(25, 18, 13).on('#ff6a1a').c(25, 18, 11).on('#ffd24a').c(25, 14, 6); p.on(O).r(18, 6, 2, 24).r(24, 6, 2, 24).r(30, 6, 2, 24); }],
  ashCloud: [80, 40, (p) => { p.on('#8a8088').c(24, 16, 14).c(42, 22, 17).c(60, 16, 13); p.on('#b0a6ae').c(38, 26, 9).c(22, 20, 7); }, 0.8],
  cloud: [96, 44, (p) => { p.on('#5a6a90').c(26, 18, 16).c(50, 24, 19).c(72, 17, 15); p.on('#8a9ac0').c(46, 30, 10).c(24, 23, 8); }, 0.8],
  brazier: [26, 42, (p) => { p.on('#5a6070').l(6, 0, 12, 20, 3).l(20, 0, 14, 20, 3).on(O).r(2, 18, 22, 8).on('#8a90a0').r(3, 19, 20, 6); p.on('#ff6a1a').t(13, 25, 9, 16).on('#ffd24a').t(13, 25, 5, 11); }],
  rocket: [16, 40, (p, s) => { p.on(O).r(5, 8, 7, 24).on(cloth(s.v)).r(6, 9, 5, 22).on('#ffe07a').r(6, 16, 5, 3).t(8, 31, 5, 7).on('#8a6a3a').r(8, 0, 1, 10); }],
  chain: [12, 90, (p) => { for (let y = 0; y < 90; y += 9) p.on(O).r(2, y, 8, 8).on('#8a90a0').r(3, y + 1, 6, 6).on(O).r(5, y + 2, 2, 4); }],
  gear: [50, 50, (p) => { p.on(O).o(25, 25, 17, 10); for (let a = 0; a < 6.28; a += 0.785) p.on(O).l(25, 25, 25 + Math.cos(a) * 24, 25 + Math.sin(a) * 24, 7); p.on('#8a7a6a').o(25, 25, 17, 7); for (let a = 0; a < 6.28; a += 0.785) p.l(25, 25, 25 + Math.cos(a) * 22, 25 + Math.sin(a) * 22, 5); p.on('#ffb02e').c(25, 25, 5); }],
  pillar: [24, 80, (p) => { p.on(O).r(3, 0, 18, 80).on('#8a2a2a').r(4, 4, 16, 72).on('#c84a3a').r(6, 4, 4, 72).on('#e0a030').r(2, 0, 20, 5).r(2, 74, 20, 5); }],
  throne: [44, 56, (p) => { p.on(O).r(4, 0, 36, 18).r(6, 0, 32, 52).on('#8a2a3a').r(8, 0, 28, 50).on('#e0a030').r(6, 14, 32, 3).r(4, 0, 4, 22).r(36, 0, 4, 22).t(22, 48, 14, 8).on('#ffe07a').c(22, 38, 4); }],
  glass: [40, 46, (p, s) => { for (const [x, h, w] of [[12, 40, 8], [26, 28 + (s.v % 9), 9]]) p.on('#6a5a9a').t(x, 0, w + 1, h + 2).on('#14101c').t(x, 0, w, h).on('#8a7ab8').t(x + 2, 0, 2, h * 0.7); }],
  pipes: [60, 60, (p) => { p.on(O).r(6, 0, 12, 50).r(6, 40, 46, 12).r(40, 0, 12, 50).on('#a87048').r(7, 0, 10, 50).r(7, 41, 44, 10).r(41, 0, 10, 50).on('#e0a878').r(9, 0, 2, 48).r(9, 47, 40, 2).on(O).r(4, 18, 16, 4).r(38, 26, 16, 4).on('#ffffff').c(28, 46, 4).on('#d83a2a').r(27, 45, 4, 2); }],
  salamander: [100, 26, (p) => { p.on(O); for (let i = 0; i < 90; i++) p.c(6 + i, 9 + Math.sin(i / 9) * 4, 5 - Math.abs(i - 60) / 22); p.on('#e84a1a'); for (let i = 0; i < 88; i++) p.c(7 + i, 9 + Math.sin(i / 9) * 4, 3.6 - Math.abs(i - 60) / 25); p.on('#ffd24a').r(90, 12, 2, 2); for (let i = 0; i < 8; i++) p.r(14 + i * 9, 11 + Math.sin((14 + i * 9) / 9) * 4, 3, 2); }],
  dragonPost: [30, 66, (p) => { post(p, 12, 48, '#8a2a2a', 7); p.on(O).c(15, 52, 11).on('#e0a030').c(15, 52, 9).on('#ff6a1a').c(15, 52, 4); p.on('#e0a030').t(7, 58, 3, 8, -3).t(23, 58, 3, 8, 3); }],
  flag: [32, 60, (p, s) => { post(p, 4, 58, '#6b4428', 2); p.on(cloth(s.v)); for (let i = 0; i < 22; i++) p.r(6 + i, 38 + Math.sin(i / 4) * 2, 1, 16 - i * 0.35); }],
  bones: [50, 16, (p) => { p.on('#e8e0d0').l(4, 4, 28, 9, 3).l(16, 9, 40, 3, 3).c(43, 6, 5).c(5, 4, 3).c(28, 9, 3).on(O).r(41, 6, 2, 2).r(45, 6, 2, 2); }],
  stoneLantern: [22, 30, (p) => stoneLamp(p, 10, '#ffe07a')],
  frozenBoat: [96, 60, (p) => { p.on(O); for (let i = 0; i < 18; i++) p.r(14 - i * 0.7, i, 66 + i * 1.4, 1); p.on('#6a5a5a'); for (let i = 0; i < 16; i++) p.r(16 - i * 0.7, i + 1, 62 + i * 1.4, 1); p.on('#6a5a5a').r(46, 16, 3, 42); p.on('#e8f8ff').r(4, 16, 88, 4); for (let i = 0; i < 9; i++) p.t(10 + i * 9, 16, 3, -(5 + hash(i) * 8)); p.on('#c8e8f8').t(60, 20, 14, 34); }],
  starStone: [26, 26, (p) => { p.on('#ffffff').t(13, 13, 5, 12).t(13, 13, 5, -12); p.on('#ffe07a').t(13, 13, 3, 9).t(13, 13, 3, -9).r(1, 12, 24, 3).on('#ffffff').r(8, 11, 10, 5); }],
  icicle: [14, 34, (p, s) => { p.on('#8ac8e8').t(7, 34, 6, -(22 + (s.v * 7) % 12)); p.on('#e8fbff').t(6, 34, 3, -(18 + (s.v * 7) % 12)); }],
  prayerFlags: [96, 46, (p) => { post(p, 4, 44, '#6b4428', 2); post(p, 88, 44, '#6b4428', 2); for (let i = 0; i < 9; i++) p.on(cloth(i)).r(10 + i * 9, 26 + Math.abs(i - 4) * 2, 7, 9); }],
  icefall: [200, 180, (p) => { p.on('#7ab8d8').r(0, 0, 200, 180); p.on('#b8e4f4'); for (let i = 0; i < 16; i++) p.r(4 + i * 12, 0, 7, 180); p.on('#f0fcff'); for (let i = 0; i < 24; i++) p.t(6 + (i % 16) * 12, 40 + hash(i) * 130, 4, -26); }, 0.75],
  cell: [60, 62, (p) => { p.on(O).r(2, 0, 56, 60).on('#2a3a5a').r(4, 0, 52, 56); p.on('#8ab8d8'); for (let i = 0; i < 6; i++) p.r(7 + i * 9, 0, 3, 56); p.r(4, 26, 52, 3); }],
  statue: [36, 60, (p) => { p.on('#8ab8e0').r(4, 0, 28, 13); p.on(O).c(18, 23, 14).c(18, 41, 9).on('#8ab8e0').c(18, 23, 13).c(18, 41, 8).on('#e8fbff').c(14, 27, 4).c(16, 44, 2).on(O).r(14, 40, 2, 2).r(20, 40, 2, 2); }],
  wreck: [310, 150, (p) => { p.on('#4a3a34'); for (let i = 0; i < 62; i++) p.r(26 - i * 0.4, i, 240 + i * 0.7, 1); p.on('#6b5244'); for (let y = 8; y < 60; y += 10) p.r(26, y, 238, 1); p.on('#2a2024').c(70, 22, 15).c(160, 14, 9); p.on('#6b5244').l(130, 60, 152, 148, 7).l(210, 60, 230, 120, 6).l(110, 112, 190, 124, 4); p.on('#b8a890').t(176, 116, 22, -52); }],
  spine: [36, 80, (p, s) => { p.on(O).t(16, 0, 14, 72, 14).on('#8a7a68').t(16, 0, 12, 70, 14).on('#b8a890').t(18, 0, 4, 60 - (s.v % 8), 12); }],
  coral: [46, 44, (p, s) => { const c = ['#f06a8a', '#ff9a5a', '#b06af0'][s.v % 3]; for (const d of [1, 0]) { p.on(d ? O : c); const k = d ? 7 : 5; p.l(22, 0, 22, 36, k).l(22, 12, 8, 28, k - 1).l(22, 16, 38, 32, k - 1).c(22, 37, k * 0.7).c(8, 29, k * 0.6).c(38, 33, k * 0.6); } }],
  drum: [60, 60, (p, s) => { if (s.flat) { p.on(O).r(2, 0, 56, 6).on('#efe0c0').r(3, 1, 54, 4); return; } p.on('#6b4428').r(10, 0, 4, 16).r(46, 0, 4, 16).on(O).c(30, 32, 26).on('#a83a2a').c(30, 32, 24).on('#efe0c0').c(30, 32, 18).on('#3a2a2a').c(33, 35, 5).c(26, 28, 5); p.on('#ffe07a'); for (let a = 0; a < 6.28; a += 0.523) p.r(29 + Math.cos(a) * 21, 31 + Math.sin(a) * 21, 2, 2); }],
  bentPalm: [70, 90, (p) => { for (const d of [1, 0]) { p.on(d ? O : '#8a6a44'); for (let i = 0; i < 66; i++) p.r(14 + (i / 66) ** 2 * 30, i, d ? 7 : 5, 1); } p.on('#4a8a5a'); for (const [dx, dy] of [[-24, 8], [-22, -8], [-14, 18], [18, -14], [22, 4]]) p.l(46, 66, 46 + dx, 66 + dy, 5); }],
  mast: [120, 150, (p) => { post(p, 57, 148, '#6b4428', 6); p.on('#6b4428').r(16, 120, 88, 4).r(26, 60, 68, 4); p.on('#2a2a38').r(20, 66, 80, 54); p.on('#c83a3a').c(60, 94, 15).on('#2a2a38').c(60, 94, 8); }],
  eyeShrine: [50, 48, (p) => { torii2(p, 25, 38, 34, '#d8e8f0'); p.on('#ffffff').c(25, 16, 7).on('#5ab0d8').c(25, 16, 3); }],
  husk: [56, 48, (p, s) => { p.on(O).c(28, 14, 17).on('#6a5040').c(28, 14, 15).on('#8a6a54').c(23, 19, 6); p.on(O).r(18, 14, 6, 4).r(32, 14, 6, 4); p.on('#8a90a0').r(12, 24, 32, 5).t(28, 29, 12, 9); p.on('#c9d1db').l(8, 0, 2 + (s.v % 3) * 3, 44, 2); }],
  root: [120, 130, (p, s) => { for (const d of [1, 0]) { p.on(d ? O : '#4a3a34'); const w = d ? 11 : 8; for (let i = 0; i < 120; i++) p.r(20 + Math.sin(i / 20 + (s.v || 0)) * 16 + i * 0.3, i, w, 2); for (let i = 0; i < 90; i++) p.r(96 - Math.sin(i / 16) * 18 - i * 0.2, i, w - 2, 2); } p.on('#7a5a4a'); for (let i = 0; i < 118; i += 3) p.r(22 + Math.sin(i / 20 + (s.v || 0)) * 16 + i * 0.3, i, 2, 2); }],
  torii: [66, 62, (p) => torii2(p, 33, 46, 48, '#c83a3a')],
  throneWall: [280, 96, (p, s) => { p.on('#2a1630').r(0, 0, 280, 96); for (let i = 0; i < 9; i++) p.on('#4a2a54').r(8 + i * 31, 0, 12, 92).on('#6a3a78').r(10 + i * 31, 0, 3, 92); p.on('#c89aff'); for (let i = 0; i < 8; i++) p.c(30 + i * 31, 58 + ((i + (s.v || 0)) % 2) * 8, 4); }],
  vein: [70, 60, (p, s) => { for (const d of [1, 0]) { p.on(d ? O : '#a82a4a'); const w = d ? 9 : 6; p.l(4, 0, 24, 30, w).l(24, 30, 14, 56, w - 1).l(24, 30, 48, 42, w - 1).l(48, 42, 66, 30, w - 2).l(48, 42, 52, 58, w - 2); } p.on('#ff8aa0').l(6, 2, 24, 30, 2).c(24, 30, 4); }],
};
function torii2(p, cx, h, w, c) {
  for (const [d, k] of [[1, O], [0, c]]) p.on(k).r(cx - w / 2 - d, 0, 5 + d * 2, h).r(cx + w / 2 - 5 - d, 0, 5 + d * 2, h).r(cx - w / 2 - 6 - d, h - d, w + 12 + d * 2, 5 + d * 2).r(cx - w / 2 - d, h - 11 - d, w + d * 2, 3 + d * 2);
}

const DC = new Map();
function decorSprite(s) {
  const d = DECOR[s.kind];
  if (!d) return null;
  const key = s.kind + ':' + ((s.v || 0) % 40) + (s.flat ? 'f' : '');
  let c = DC.get(key);
  if (!c) {
    const k = new Ink(d[0], d[1]);
    d[2](pen(k, {}, d[1]), { v: 0, ...s });
    c = k.ink().toCanvas();
    if (DC.size > 60) DC.delete(DC.keys().next().value);
    DC.set(key, c);
  }
  return c;
}
export function collectDecor(level) {
  return level.spawns.filter((s) => s.type === 'decor').sort((a, b) => a.x - b.x);
}
export function drawDecor(g, list, cam, vw, vh, time) {
  for (const s of list) {
    const x = s.x * TS + 8 - cam.x;
    if (x < -170 || x > vw + 170 || s.kind === 'whiteout') continue;
    const c = decorSprite(s);
    if (!c) continue;
    const y = (s.y + 1) * TS - cam.y;
    if (y < 0 || y - c.height > vh) continue;
    const a = DECOR[s.kind][3];
    if (a) g.globalAlpha = a;
    const X = Math.round(x - c.width / 2), Y = Math.round(y - c.height + 1); // the lowest line of ink is in the ground
    g.drawImage(c, X, Y);
    if (a) g.globalAlpha = 1;
    if (s.kind === 'waterfall') {
      g.fillStyle = '#ffffff';
      g.globalAlpha = 0.6;
      for (let i = 0; i < 14; i++) g.fillRect(X + 6 + ((i * 37) % 98), Y + ((time * 3 + i * 53) % c.height), 2, 9);
      g.globalAlpha = 1;
    }
    if (s.light && quality.tier.glow) {
      g.globalAlpha = 0.1 + 0.03 * Math.sin(time * 0.08 + s.x);
      disc(g, Math.round(x), Math.round(y - Math.min(28, c.height * 0.6)), Math.round(s.light * 0.55), s.kind === 'spiritLantern' || s.kind === 'mushroom' ? '#a8f0ff' : s.kind === 'vein' ? '#ff6a8a' : '#ffd27a');
      g.globalAlpha = 1;
    }
  }
}

// ---------- rides and sails ----------
const plank = (g, x, y, w, top, mid, low, h = 6) => {
  g.fillStyle = O; g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle = mid; g.fillRect(x, y, w, h);
  g.fillStyle = top; g.fillRect(x, y, w, 1);
  g.fillStyle = low; g.fillRect(x, y + h - 1, w, 1);
};
const wheel = (g, x, y, r, a) => { disc(g, x, y, r + 1, O); disc(g, x, y, r, '#c9a26b'); g.fillStyle = O; for (let k = 0; k < 2; k++) for (let i = -r; i <= r; i += 2) g.fillRect(Math.round(x + Math.cos(a + k * 1.57) * i), Math.round(y + Math.sin(a + k * 1.57) * i), 1, 1); };
export const RIDES = {
  cart: (g, x, y, w, m) => { const a = m.x * 0.12; plank(g, x, y, w, '#e0b878', '#a87848', '#6b4428', 9); g.fillStyle = '#6b4428'; for (let i = 8; i < w; i += 12) g.fillRect(x + i, y + 1, 1, 8); wheel(g, x + 18, y + 14, 8, a); wheel(g, x + w - 18, y + 14, 8, a); },
  raft: (g, x, y, w) => { for (let i = 0; i < 2; i++) plank(g, x, y + i * 5, w, '#c9a26b', '#8a5a34', '#5a3a20', 5); g.fillStyle = '#efe0c0'; for (const k of [10, w - 14]) g.fillRect(x + k, y, 3, 10); g.fillStyle = 'rgba(232,251,255,0.7)'; g.fillRect(x - 3, y + 10, w + 6, 1); },
  lift: (g, x, y, w, m, cam) => { chain(g, x + 4, y, cam); chain(g, x + w - 6, y, cam); plank(g, x, y, w, '#c9d1db', '#6a7080', '#3a4050', 7); },
  basket: (g, x, y, w, m, cam) => { chain(g, x + 4, y, cam, '#c9a26b'); chain(g, x + w - 6, y, cam, '#c9a26b'); plank(g, x, y, w, '#f0d8a0', '#c9a26b', '#8a6a3a', 10); g.fillStyle = '#8a6a3a'; for (let i = 3; i < w; i += 6) g.fillRect(x + i, y + 2 + (i % 4), 3, 2); },
  crystal: (g, x, y, w, m, cam, time) => { plank(g, x, y, w, '#ffffff', '#7ad8f0', '#3a7ab8', 7); for (const e of [1, 0]) for (let i = 6; i < w - 4; i += 12) { const h = 8 + ((i * 5) % 12); for (let k = 0; k < h; k++) { const hw = Math.round((1 - k / h) * 4), l = x + i - hw, ww = Math.max(1, hw * 2); if (e) { g.fillStyle = O; g.fillRect(l - 1, y + 8 + k, ww + 2, k === h - 1 ? 2 : 1); } else { g.fillStyle = '#b07aff'; g.fillRect(l, y + 8 + k, ww, 1); g.fillStyle = '#e0b8ff'; g.fillRect(l, y + 8 + k, Math.max(1, hw >> 1), 1); } } } g.globalAlpha = 0.18 + 0.08 * Math.sin(time * 0.1); g.fillStyle = '#c8f4ff'; g.fillRect(x - 3, y - 4, w + 6, 4); g.globalAlpha = 1; },
  sled: (g, x, y, w) => { plank(g, x, y, w, '#e0a878', '#a84a34', '#6a2a24', 6); g.fillStyle = O; for (const k of [8, w - 12]) g.fillRect(x + k - 1, y + 7, 5, 4); g.fillRect(x - 4, y + 10, w + 13, 4); g.fillRect(x + w + 5, y + 4, 4, 9); g.fillStyle = '#c9d1db'; g.fillRect(x - 3, y + 11, w + 10, 2); g.fillRect(x + w + 6, y + 5, 2, 8); g.fillStyle = '#6b4428'; for (const k of [8, w - 12]) g.fillRect(x + k, y + 7, 3, 3); },
  bubble: (g, x, y, w, m, cam, time) => { const cx = x + w / 2, r = Math.round(w * 0.56), cy = y + r - 4; g.globalAlpha = 0.28; disc(g, cx, cy, r, '#a8f4ff'); g.globalAlpha = 0.9; g.fillStyle = O; for (let a = 0; a < 6.28; a += 0.05) g.fillRect(Math.round(cx + Math.cos(a) * (r + 1)), Math.round(cy + Math.sin(a) * (r + 1 + Math.sin(time * 0.1))), 1, 1); g.fillStyle = '#e8fbff'; for (let a = 0; a < 6.28; a += 0.06) g.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * (r + Math.sin(time * 0.1))), 1, 1); g.fillRect(cx - r * 0.5, cy - r * 0.5, 4, 2); g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(x + 3, y, w - 6, 1); },
  sail: (g, x, y, w) => { plank(g, x, y, w, '#fff4d8', '#d8c09a', '#8a6a3a', 6); g.fillStyle = '#8a6a3a'; for (let i = 6; i < w; i += 10) g.fillRect(x + i, y + 1, 1, 5); },
  lily: (g, x, y, w) => { g.fillStyle = O; g.fillRect(x - 2, y - 1, w + 4, 6); g.fillStyle = '#4a9a4a'; g.fillRect(x - 1, y, w + 2, 4); g.fillStyle = '#8ad06a'; g.fillRect(x - 1, y, w + 2, 1); g.fillRect(x + w / 2, y, 1, 4); g.fillStyle = '#ffd0e0'; g.fillRect(x + w - 8, y - 3, 5, 3); g.fillStyle = '#ffffff'; g.fillRect(x + w - 7, y - 4, 3, 2); },
  vein: (g, x, y, w, m, cam, time) => { const b = Math.round(Math.sin(time * 0.12) * 1); plank(g, x - b, y, w + b * 2, '#ff8aa0', '#a82a4a', '#5a1428', 9); g.fillStyle = '#ff5a7a'; for (let i = 5; i < w; i += 11) g.fillRect(x + i, y + 3, 4, 2); },
};
function chain(g, x, y, cam, c = '#8a90a0') {
  const top = Math.max(0, y - 130);
  g.fillStyle = O;
  g.fillRect(x - 1, top, 4, Math.max(0, y - top));
  g.fillStyle = c;
  for (let k = y - 3; k > top; k -= 4) g.fillRect(x, k, 2, 3);
}
export function drawRide(g, m, x, y, cam, time) {
  const f = RIDES[m.skin];
  if (!f) return false;
  f(g, x, y, m.w, m, cam, time);
  return true;
}
// The arms of the windmill behind its boards.
export function drawSailArms(g, movers, cam) {
  for (const [c, r] of [[O, 2], ['#6b4428', 1]]) for (const m of movers) {
    if (!m.orbit) continue;
    g.fillStyle = c;
    const cx = m.x0 - cam.x, cy = m.y0 - cam.y;
    if (cx < -140 || cx > cam.w + 140) continue;
    const ex = m.x + m.w / 2 - cam.x, ey = m.y + 3 - cam.y;
    for (let i = 0; i <= 40; i++) g.fillRect(Math.round(cx + ((ex - cx) * i) / 40) - r, Math.round(cy + ((ey - cy) * i) / 40) - r, r * 2 + 1, r * 2 + 1);
  }
}

// ---------- set pieces ----------
export function drawPieces(g, w, cam, vw, vh, time) {
  for (const q of w.pieces) {
    const x = Math.round(q.x * TS + 8 - cam.x), y = Math.round(q.y * TS - cam.y);
    if (q.kind === 'bell') {
      if (x < -30 || x > vw + 30) continue;
      const sw = q.t > 0 ? Math.round(Math.sin(q.t * 0.6) * 3 * (q.t / 60)) : 0;
      g.fillStyle = O; g.fillRect(x - 13, y - 12, 26, 4); g.fillRect(x - 12, y - 12, 3, 60); g.fillRect(x + 9, y - 12, 3, 60);
      g.fillStyle = '#8a4a34'; g.fillRect(x - 12, y - 11, 24, 2); g.fillRect(x - 11, y - 9, 1, 57); g.fillRect(x + 10, y - 9, 1, 57);
      g.fillStyle = O; g.fillRect(x - 7 + sw, y - 6, 14, 18); g.fillRect(x - 9 + sw, y + 9, 18, 5);
      g.fillStyle = '#e0a030'; g.fillRect(x - 6 + sw, y - 5, 12, 16); g.fillRect(x - 8 + sw, y + 10, 16, 3);
      g.fillStyle = '#ffe9a0'; g.fillRect(x - 5 + sw, y - 4, 2, 14);
      if (w.level.echoUntil > w.frame) { g.globalAlpha = 0.4; const r = 14 + (time % 30); g.fillStyle = '#a8f0ff'; for (let a = 0; a < 6.28; a += 0.2) g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + 4 + Math.sin(a) * r), 1, 1); g.globalAlpha = 1; }
    } else if (q.kind === 'scythe') {
      if (x < -130 || x > vw + 130) continue;
      const b = scytheAt(q, w.frame);
      const bx = b.x - cam.x, by = b.y - cam.y;
      g.fillStyle = O;
      for (let i = 0; i <= 40; i++) g.fillRect(Math.round(x + ((bx - x) * i) / 40) - 1, Math.round(y + ((by - y) * i) / 40), 3, 3);
      g.fillStyle = '#6b5244';
      for (let i = 0; i <= 40; i++) g.fillRect(Math.round(x + ((bx - x) * i) / 40), Math.round(y + ((by - y) * i) / 40), 1, 3);
      // the blade: a crescent leading the way it swings
      const dir = Math.cos(((w.frame + (q.phase || 0)) / (q.period || 150)) * 6.283) > 0 ? 1 : -1;
      for (const edge of [1, 0]) {
        for (let k = 0; k < 28; k++) {
          const t = k / 27, h = Math.round(9 * Math.sin(t * 2.5 + 0.5)) + 1;
          const px = Math.round(bx - dir * 9 + dir * k), py = Math.round(by + 1 + t * t * 7 - h / 2);
          if (edge) { g.fillStyle = O; g.fillRect(px - 1, py - 1, 3, h + 2); continue; }
          g.fillStyle = '#c9d1db'; g.fillRect(px, py, 1, h);
          g.fillStyle = '#ffffff'; g.fillRect(px, py + h - 1, 1, 1);
        }
      }
    } else if (q.kind === 'chaser' && q.state === 'run' && q.skin !== 'ash') {
      const cx = Math.round(q.px - cam.x), cy = Math.round(q.py - cam.y);
      if (cx < -140) continue;
      if (q.skin === 'avalanche') {
        for (const e of [1, 0]) for (let i = 0; i < 26; i++) {
          const r = 9 + (i * 7) % 15, dx = -((i * 23) % 120) + Math.sin(time * 0.3 + i) * 5, dy = -((i * 31) % 74) * (1 - Math.abs(dx) / 260) + Math.sin(time * 0.4 + i * 2) * 4;
          disc(g, Math.round(cx + dx), Math.round(cy - 8 + dy), r + e, e ? O : i % 3 ? '#ffffff' : i % 2 ? '#d8ecfa' : '#a8c8e0');
        }
      } else rock(g, cx - 26, cy - 34, 34, q.px * 0.03, ['#1a0f14', '#6a5a50', '#8a7868', '#4a3e38']);
    } else if (q.kind === 'rise' && (q.state === 'run' || q.level < q.y0 * TS)) {
      const x0 = Math.max(0, Math.round(q.x * TS - cam.x)), x1 = Math.min(vw, Math.round(q.x1 * TS - cam.x));
      const ly = Math.round(q.level - cam.y);
      if (x1 <= x0 || ly > vh) continue;
      g.globalAlpha = 0.86;
      g.fillStyle = '#e84a14'; g.fillRect(x0, ly, x1 - x0, vh - ly);
      g.globalAlpha = 1;
      for (let k = x0; k < x1; k += 4) { const wv = Math.round(Math.sin((k + cam.x) * 0.09 + time * 0.08) * 2); g.fillStyle = '#ffd24a'; g.fillRect(k, ly + wv - 1, 4, 3); g.fillStyle = '#ff8a2a'; g.fillRect(k, ly + wv + 2, 4, 4); }
    } else if (q.kind === 'roller') {
      // where they come from: a dark chute mouth
      if (x < -20 || x > vw + 20) continue;
      if (q.t < 30 && q.t > 0 && time % 6 < 3) { g.fillStyle = '#ffe07a'; g.fillRect(x - 1, y - 34, 3, 8); g.fillRect(x - 1, y - 24, 3, 3); }
    }
  }
  for (const b of w.balls) {
    const x = Math.round(b.x - cam.x), y = Math.round(b.y - b.r - cam.y);
    if (x < -20 || x > vw + 20) continue;
    if (b.kind === 'melon') rock(g, x, y, b.r, b.a, [O, '#3f8a3a', '#7ac05a', '#24542a']);
    else rock(g, x, y, b.r, b.a, [O, '#7a6a5a', '#a8947c', '#4a3e34']);
  }
}
function rock(g, x, y, r, a, c) {
  disc(g, x, y, r + 1, c[0]);
  disc(g, x, y, r, c[1]);
  for (let k = 0; k < 4; k++) {
    const t = a + k * 1.571;
    disc(g, Math.round(x + Math.cos(t) * r * 0.55), Math.round(y + Math.sin(t) * r * 0.55), Math.max(1, Math.round(r * 0.2)), k % 2 ? c[2] : c[3]);
  }
  g.fillStyle = c[2];
  g.fillRect(Math.round(x - r * 0.4), Math.round(y - r * 0.75), Math.max(2, Math.round(r * 0.5)), 1);
}

// ---------- echo platforms and palisades ----------
let PAL_TILE = null;
export function drawEcho(g, x, y, on, left, time, tx) {
  if (!on) {
    g.globalAlpha = 0.22;
    g.fillStyle = '#a8f0ff';
    for (let i = tx % 2; i < TS; i += 4) g.fillRect(x + i, y + 1, 2, 1);
    g.globalAlpha = 1;
    return;
  }
  if (left < 120 && time % 12 < 5) g.globalAlpha = 0.4;
  g.fillStyle = O; g.fillRect(x, y - 1, TS, 8);
  g.fillStyle = '#2a4a7a'; g.fillRect(x, y, TS, 6);
  g.fillStyle = '#7ad8f0'; g.fillRect(x, y, TS, 4);
  g.fillStyle = '#ffffff'; g.fillRect(x, y, TS, 1);
  g.fillRect(x + ((time + tx * 5) % TS), y + 2, 2, 1);
  g.globalAlpha = 1;
}
export function drawPalisade(g, x, y, top) {
  if (!PAL_TILE) {
    PAL_TILE = [0, 1].map((t) => {
      const c = makeCanvas(TS, TS), q = ctx2d(c);
      for (let i = 0; i < 3; i++) {
        const px = i * 5 + 1, o = t ? (i === 1 ? 0 : 4) : 0;
        q.fillStyle = O; q.fillRect(px - 1, o, 6, TS - o);
        q.fillStyle = '#8a5a34'; q.fillRect(px, o + (t ? 1 : 0), 4, TS);
        q.fillStyle = '#c9a26b'; q.fillRect(px, o + (t ? 1 : 0), 1, TS);
      }
      if (!t) { q.fillStyle = '#4a2c18'; q.fillRect(0, 6, TS, 3); }
      return c;
    });
  }
  g.drawImage(PAL_TILE[top ? 1 : 0], x, y);
}

// ---------- darkness and whiteouts ----------
let DARK = null, HOLE = null;
function hole() {
  if (HOLE) return HOLE;
  // a round light with a dithered edge, 128 px across
  HOLE = makeCanvas(128, 128);
  const g = ctx2d(HOLE), img = g.createImageData(128, 128);
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const d = Math.hypot(x - 63.5, y - 63.5) / 63.5;
    const a = d < 0.62 ? 1 : d > 1 ? 0 : 1 - (d - 0.62) / 0.38;
    img.data[(y * 128 + x) * 4 + 3] = a > (B[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? 255 : 0;
  }
  g.putImageData(img, 0, 0);
  return HOLE;
}
// Everything you must see keeps a light of its own: you, fruit, shots, shrines.
export function drawDark(g, w, decor, look, cam, vw, vh, time) {
  let amount = (look && look.dark) || 0, color = '#04030c', own = 78, white = false;
  const px = w.player.x, W = decor.find((s) => s.kind === 'whiteout' && Math.abs(s.x * TS - px) < (s.w * TS) / 2 + 120);
  if (W) {
    amount = 0.62 * Math.min(1, ((W.w * TS) / 2 + 120 - Math.abs(W.x * TS - px)) / 90);
    color = '#e4eef8';
    own = 84;
    white = true;
  }
  if (amount < 0.03) return;
  if (!DARK || DARK.width !== vw || DARK.height !== vh) DARK = makeCanvas(vw, vh);
  const d = ctx2d(DARK), H = hole();
  d.globalCompositeOperation = 'source-over';
  d.clearRect(0, 0, vw, vh);
  d.fillStyle = color;
  d.fillRect(0, 0, vw, vh);
  d.globalCompositeOperation = 'destination-out';
  const light = (x, y, r) => { x -= cam.x; y -= cam.y; if (x > -r && y > -r && x < vw + r && y < vh + r) d.drawImage(H, Math.round(x - r), Math.round(y - r), r * 2, r * 2); };
  const fl = Math.round(Math.sin(time * 0.11) * 2);
  light(px, w.player.y - 12, own + fl);
  for (const s of decor) if (s.light) light(s.x * TS + 8, (s.y + 1) * TS - 24, s.light * (white ? 0.6 : 1) + fl);
  for (const c of w.checkpoints) light(c.x, c.y - 12, c.active ? 56 : 30);
  for (const f of w.fruits) if (!f.dead) light(f.x, f.y - f.r, f.r + (f.boss ? 30 : 13));
  for (const p of w.projectiles) if (!p.dead) light(p.x, p.y, 16);
  if (w.arena && w.arena.triggered) light(px, w.player.y - 30, 150);
  g.globalAlpha = amount;
  g.drawImage(DARK, 0, 0);
  g.globalAlpha = 1;
}
