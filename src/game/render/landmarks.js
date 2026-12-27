// Background landmarks (M9): one big silhouette per level, so you know where
// you are by looking up. Each is a few shapes on a 512 x 170 canvas. In these
// functions y counts UP from the ground line. Colours: a = body, b = lit
// side, e = glow (windows, fire, crystals).
import { makeCanvas, ctx2d, PixelBuf } from '../../gfx/canvas.js';
import { Ink } from '../../gfx/ink.js';

const W = 512;

export function pen(g, col, H = 170) {
  const P = {
    on(c) { g.fillStyle = col[c] || c; return P; },
    r(x, y, w, h) { g.fillRect(Math.round(x), Math.round(H - y - h), Math.round(w), Math.round(h)); return P; },
    // triangle: base centre (x, y), half width hw, height h (negative = hanging)
    t(x, y, hw, h, lean = 0) { const n = Math.abs(h), s = Math.sign(h); for (let i = 0; i < n; i++) { const k = hw * (1 - i / n); P.r(x - k + (lean * i) / n, y + i * s, Math.max(1, k * 2), 1); } return P; },
    c(x, y, r, sq = 1) { for (let i = -r; i <= r; i++) { const k = Math.sqrt(r * r - i * i); P.r(x - k, y + i * sq, k * 2, 1); } return P; },
    o(x, y, r, th = 3) { for (let a = 0; a < 6.283; a += 1 / r) P.r(x + Math.cos(a) * r - th / 2, y + Math.sin(a) * r - th / 2, th, th); return P; },
    l(x0, y0, x1, y1, w = 2) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) P.r(x0 + ((x1 - x0) * i) / n - w / 2, y0 + ((y1 - y0) * i) / n, w, Math.max(1, w * 0.7)); return P; },
    // arch opening / rainbow band
    a(x, y, r, th = 5) { for (let q = 0; q <= 3.1416; q += 0.7 / r) P.r(x + Math.cos(q) * r - th / 2, y + Math.sin(q) * r, th, th * 0.7); return P; },
    // curved eave of a pagoda roof
    roof(x, y, hw, h) { for (let i = 0; i < h; i++) { const k = hw * (1 - i / h) ** 0.7 + 3; P.r(x - k, y + i, k * 2, 1); } P.r(x - hw - 4, y + 1, 4, 2).r(x + hw, y + 1, 4, 2); return P; },
  };
  return P;
}
const pagoda = (p, x, n, w, y = 0) => { for (let i = 0; i < n; i++) { const hw = w * (1 - i * 0.15); p.on('a').r(x - hw * 0.6, y + i * 22, hw * 1.2, 14).roof(x, y + i * 22 + 12, hw, 9); p.on('e').r(x - 3, y + i * 22 + 4, 6, 5); } p.on('a').r(x - 1, y + n * 22, 2, 14); };
const tree = (p, x, h, r, leaf = 'a') => { p.on('a').r(x - 2, 0, 4, h); p.on(leaf).c(x, h, r).c(x - r * 0.7, h - r * 0.4, r * 0.7).c(x + r * 0.7, h - r * 0.3, r * 0.7); };
const deadTree = (p, x, h) => { p.on('a').t(x, 0, 6, h).l(x, h * 0.5, x + h * 0.3, h * 0.85).l(x, h * 0.65, x - h * 0.28, h * 0.95).l(x, h * 0.35, x - h * 0.22, h * 0.55); };
const torii = (p, x, w, h) => p.r(x - w / 2, 0, 4, h).r(x + w / 2 - 4, 0, 4, h).r(x - w / 2 - 8, h, w + 16, 5).r(x - w / 2 - 11, h + 4, w + 22, 3).r(x - w / 2, h - 12, w, 3);
const crystal = (p, x, h, w, lean = 0) => { p.on('a').t(x, 0, w, h, lean); p.on('b').t(x + w * 0.3, 0, w * 0.35, h * 0.85, lean); };
const mount = (p, x, h, w, cap = 'b') => { p.on('a').t(x, 0, w, h); p.on(cap).t(x, h * 0.72, w * 0.28, h * 0.28); };
const tower = (p, x, w, h) => { p.on('a').r(x - w / 2, 0, w, h); for (let i = 0; i < 4; i++) p.r(x - w / 2 + (i * w) / 3.6, h, w / 6, 5); };
const many = (n, f) => { for (let i = 0; i < n; i++) f(i, ((i * 73) % 97) / 97); };

export const MARKS = {
  // Act 1
  pagoda: (p) => { pagoda(p, 300, 5, 30); tree(p, 120, 30, 16); },
  cherryHill: (p) => { p.on('a').c(270, -60, 110); for (const [x, y] of [[200, 34], [260, 46], [330, 38]]) { p.on('a').r(x, y, 4, 34); p.on('b').c(x, y + 42, 22).c(x - 18, y + 34, 13).c(x + 18, y + 35, 14); } },
  terraces: (p) => { p.on('a'); many(7, (i) => p.r(120 + i * 22, 0, 300 - i * 32, 14 + i * 14)); p.on('b'); many(7, (i) => p.r(120 + i * 22, 12 + i * 14, 300 - i * 32, 2)); },
  town: (p) => { many(9, (i, h) => { const x = 60 + i * 46; p.on('a').r(x - 16, 0, 32, 24 + h * 22).roof(x, 22 + h * 22, 22, 11); p.on('e').r(x - 9, 10, 5, 6).r(x + 4, 10, 5, 6); }); },
  greatBridge: (p) => { p.on('a').a(170, 0, 80, 9).a(342, 0, 80, 9).r(70, 78, 160, 8).r(290, 78, 140, 8); for (const x of [90, 250, 262, 420]) p.r(x, 0, 9, 92); },
  windTurn: (p) => { p.on('a').c(150, -70, 110).c(360, -60, 120); p.on('b'); many(9, (i) => p.c(290 + i * 20, 46 + Math.sin(i / 2.5) * 12, 6)); p.on('a').r(150, 38, 26, 22).roof(163, 58, 22, 14); },
  bigTree: (p) => { p.on('a').t(270, 0, 34, 90).r(262, 0, 16, 90); p.on('b').c(270, 100, 46).c(220, 84, 30).c(322, 86, 32); p.on('e'); many(12, (i, h) => p.r(208 + i * 11, 76 + h * 50, 3, 3)); },
  falls: (p) => { p.on('a').r(120, 0, 280, 104).t(180, 104, 40, 26).t(330, 104, 50, 34); p.on('b').r(196, 0, 20, 104).r(300, 0, 24, 104); p.on('e'); many(16, (i, h) => p.r(198 + (i % 2) * 104 + h * 16, i * 6, 2, 9)); },
  arbor: (p) => { p.on('a'); for (let x = 90; x < 440; x += 58) p.r(x, 0, 5, 82).l(x, 82, x + 30, 96, 3).l(x + 58, 82, x + 30, 96, 3); p.r(84, 80, 356, 4); p.on('b'); many(12, (i, h) => p.c(100 + i * 28, 70 - h * 8, 6)); },
  moonLake: (p) => { p.on('b').c(270, 96, 38); p.on('a').r(0, 0, 512, 22); p.on('e'); many(12, (i, h) => p.r(230 + h * 60, i * 2, 24 - i, 1)); p.on('a'); many(20, (i, h) => p.l(90 + i * 5, 20, 92 + i * 5 + h * 8, 50 + h * 26, 2)); },
  windmills: (p) => { for (const [x, h] of [[150, 62], [290, 88], [400, 52]]) { p.on('a').t(x, 0, 18, h * 1.5).r(x - 8, 0, 16, h); p.on('b'); for (let k = 0; k < 4; k++) { const a = 0.5 + k * 1.571; p.l(x, h, x + Math.cos(a) * h * 0.55, h + Math.sin(a) * h * 0.55, 6); } } },
  bambooTall: (p) => { many(17, (i, h) => { const x = 40 + i * 27 + h * 14; p.on(i % 3 ? 'a' : 'b').r(x, 0, 6, 118 + h * 50); for (let y = 16; y < 160; y += 22) p.r(x - 1, y, 8, 2); p.l(x, 90 + h * 30, x + 18, 100 + h * 30, 3); }); },
  barns: (p) => { for (const [x, w] of [[170, 40], [330, 54]]) { p.on('a').r(x - w, 0, w * 2, 40).t(x, 40, w + 8, 34); p.on('e').r(x - 6, 0, 12, 18).r(x - 4, 46, 8, 7); } p.on('b'); many(5, (i) => p.c(230 + i * 11, 10, 9)); },
  siegeTowers: (p) => { for (const [x, h] of [[130, 92], [260, 118], [390, 80]]) { p.on('a').r(x - 18, 8, 36, h).r(x - 24, h, 48, 8).c(x - 13, 8, 8).c(x + 13, 8, 8); p.on('b').l(x - 16, 12, x + 16, h - 8, 3).l(x + 16, 12, x - 16, h - 8, 3); p.on('e').r(x + 14, h + 8, 14, 9); } },
  castle: (p) => { p.on('a').r(130, 0, 260, 38).t(140, 38, 24, 8); pagoda(p, 260, 4, 46, 36); pagoda(p, 160, 2, 24, 36); pagoda(p, 360, 2, 24, 36); },
  // Act 2
  caveMouth: (p) => { p.on('a').r(0, 0, 512, 170); p.on('b').c(270, 40, 78).r(192, 0, 156, 44); p.on('e').c(270, 44, 46).r(224, 0, 92, 46); p.on('a').t(230, 130, 10, -34).t(300, 134, 13, -46); },
  stalactites: (p) => { p.on('a'); many(13, (i, h) => p.t(30 + i * 38, 170, 10 + h * 12, -(60 + h * 90))); p.on('e'); many(9, (i, h) => p.r(60 + i * 46, 60 + h * 40, 2, 2).r(66 + i * 46, 60 + h * 40, 2, 2)); },
  springs: (p) => { p.on('a'); many(5, (i) => p.r(120 + i * 26, 0, 280 - i * 52, 12 + i * 13)); p.on('b'); many(5, (i) => p.r(124 + i * 26, 11 + i * 13, 272 - i * 52, 4)); p.on('e'); many(6, (i, h) => p.c(210 + i * 20, 90 + h * 40, 5)); },
  crystals: (p) => { crystal(p, 200, 90, 18, -20); crystal(p, 250, 140, 24, 6); crystal(p, 306, 104, 18, 26); crystal(p, 166, 50, 12, -14); },
  mineFrame: (p) => { p.on('a').l(210, 0, 260, 118, 6).l(330, 0, 280, 118, 6).r(228, 46, 84, 5).r(240, 84, 60, 5); p.on('b').o(270, 122, 16, 4); p.on('a').r(268, 0, 3, 118).r(360, 0, 70, 34).t(395, 34, 42, 16); p.on('e').r(380, 10, 8, 9); },
  swords: (p) => { for (const [x, h, l] of [[170, 74, -12], [230, 104, 8], [300, 88, -6], [356, 112, 14]]) { p.on('b').l(x, 0, x + l, h, 6); p.on('a').l(x + l - 14, h, x + l + 14, h, 5).l(x + l, h, x + l * 1.3, h + 24, 5); } },
  boulders: (p) => { p.on('a').c(170, 34, 40).c(300, 56, 60).c(392, 26, 30); p.on('b').c(284, 76, 22).c(160, 48, 13).c(386, 36, 9); },
  shrooms: (p) => { for (const [x, h, r] of [[150, 60, 34], [270, 104, 52], [380, 74, 38]]) { p.on('a').r(x - 6, 0, 12, h); p.on('b'); for (let i = 0; i < r * 0.7; i++) p.r(x - Math.sqrt(r * r - (i / 0.7) ** 2), h + i, 2 * Math.sqrt(r * r - (i / 0.7) ** 2), 1); p.on('e').c(x - r * 0.4, h + r * 0.25, 4).c(x + r * 0.3, h + r * 0.35, 5).r(x - r + 4, h - 3, r * 2 - 8, 2); } },
  wells: (p) => { for (const x of [150, 270, 390]) { p.on('a').r(x - 30, 0, 60, 34).r(x - 26, 34, 5, 44).r(x + 21, 34, 5, 44).roof(x, 76, 38, 18); p.on('b').r(x - 30, 32, 60, 4); p.on('a').r(x - 1, 46, 2, 30); } },
  arches: (p) => { p.on('a'); for (const [x, r] of [[110, 60], [256, 86], [410, 64]]) p.a(x, 0, r, 14).a(x, 0, r - 12, 8); p.on('e'); many(14, (i, h) => p.r(40 + i * 33, 3 + h * 9, 16, 1)); },
  bellTowers: (p) => { for (const [x, h] of [[160, 74], [280, 112], [390, 64]]) { p.on('a').r(x - 22, 0, 5, h).r(x + 17, 0, 5, h).r(x - 24, h - 34, 48, 3).roof(x, h, 32, 16); p.on('e').r(x - 8, h - 24, 16, 18).c(x, h - 7, 8); } },
  bones: (p) => { p.on('b'); many(8, (i) => p.a(150 + i * 32, 0, 26 + Math.sin(i / 2.4) * 34, 6)); p.on('a').l(120, 40, 260, 84, 7).l(260, 84, 420, 30, 7); p.on('b').c(94, 40, 24).r(66, 22, 26, 13); p.on('a').c(88, 44, 6); },
  crystalSpire: (p) => { crystal(p, 270, 164, 34); crystal(p, 220, 84, 20, -24); crystal(p, 324, 96, 20, 24); p.on('e').r(268, 20, 4, 110); },
  tents: (p) => { for (const [x, w] of [[120, 40], [214, 52], [320, 46], [410, 38]]) { p.on('a').t(x, 0, w, w * 1.2); p.on('b').t(x, 0, w * 0.25, w * 0.7); p.on('a').r(x - 1, w, 2, 26); p.on('e').r(x + 1, w + 16, 14, 9); } },
  pillars: (p) => { many(6, (i) => { const x = 70 + i * 74; p.on('a').r(x - 11, 0, 22, 128).r(x - 17, 0, 34, 8).r(x - 17, 122, 34, 8); p.on('b').r(x + 4, 8, 4, 114); p.on('e').c(x, 80, 5); }); p.on('a').r(50, 130, 420, 10); },
  // Act 3
  cinderSea: (p) => { p.on('a').r(0, 0, 512, 16); for (const [x, w, h] of [[110, 34, 40], [230, 52, 70], [350, 40, 50], [440, 24, 28]]) { p.on('a').t(x, 10, w, h); p.on('e').r(x - 3, h * 0.4, 5, h * 0.55); } p.on('e'); many(12, (i, h) => p.r(20 + i * 40, 4 + h * 8, 22, 1)); },
  furnaces: (p) => { for (const x of [130, 260, 390]) { p.on('a').r(x - 34, 0, 68, 62).r(x - 14, 60, 28, 60).r(x - 18, 116, 36, 6); p.on('e').c(x, 22, 15).r(x - 15, 4, 30, 18); p.on('a').r(x - 8, 4, 3, 34).r(x + 5, 4, 3, 34); } },
  ashColumns: (p) => { many(6, (i, h) => { const x = 60 + i * 78; p.on('a').r(x, 0, 12 + h * 10, 90 + h * 60); p.on('b').c(x + 8, 100 + h * 56, 18).c(x - 8, 92 + h * 56, 12).c(x + 26, 94 + h * 56, 13); }); },
  temple: (p) => { many(8, (i) => p.on(i % 2 ? 'b' : 'a').r(120 + i * 18, i * 13, 300 - i * 36, 13)); p.on('a').r(238, 104, 64, 30).roof(270, 132, 44, 18); p.on('e').r(262, 0, 16, 104).r(262, 108, 16, 16); },
  festival: (p) => { many(8, (i, h) => { const x = 60 + i * 54; p.on('a').r(x, 0, 3, 40 + h * 20).r(x + 24, 0, 26, 24).roof(x + 37, 22, 18, 9); p.on('e').c(x + 1, 46 + h * 20, 6); }); for (const [x, y, r] of [[150, 128, 24], [280, 140, 28], [400, 120, 20]]) { p.on('b'); for (let a = 0; a < 6.28; a += 0.52) p.l(x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4, x + Math.cos(a) * r, y + Math.sin(a) * r, 2); } },
  greatWall: (p) => { p.on('a').r(0, 0, 512, 92); for (let x = 0; x < 512; x += 24) p.r(x, 92, 14, 9); p.on('b'); many(26, (i, h) => p.r(i * 20 + h * 8, 8 + ((i * 17) % 76), 14, 2)); tower(p, 270, 60, 130); p.on('e').r(258, 96, 24, 14); },
  risingSun: (p) => { p.on('e').c(270, 34, 56); p.on('b'); for (let a = 0.2; a < 3; a += 0.33) p.l(270 + Math.cos(a) * 68, 34 + Math.sin(a) * 68, 270 + Math.cos(a) * 126, 34 + Math.sin(a) * 126, 5); p.on('a').t(100, 0, 100, 62).t(430, 0, 110, 70).r(0, 0, 512, 14); },
  mills: (p) => { for (const [x, r] of [[150, 40], [270, 58], [394, 36]]) { p.on('a').o(x, r + 4, r, 8); for (let a = 0; a < 6.28; a += 0.785) p.l(x, r + 4, x + Math.cos(a) * (r + 7), r + 4 + Math.sin(a) * (r + 7), 5); p.on('b').c(x, r + 4, r * 0.25); } },
  court: (p) => { p.on('a').r(100, 0, 340, 46).roof(270, 44, 180, 16).r(170, 58, 200, 34).roof(270, 90, 112, 24); p.on('e'); many(9, (i) => p.r(122 + i * 34, 14, 12, 18)); many(5, (i) => p.r(196 + i * 32, 66, 10, 14)); },
  obelisks: (p) => { many(7, (i, h) => { const x = 60 + i * 66, H2 = 66 + h * 80; p.on('a').t(x, 0, 16, H2 * 1.3).r(x - 9, 0, 18, H2 * 0.7); p.on('b').l(x + 4, 4, x + 2, H2 * 0.8, 3); }); },
  chimneys: (p) => { many(6, (i, h) => { const x = 70 + i * 74; p.on('a').t(x, 0, 18, 220 + h * 60).r(x - 26, 0, 52, 26); p.on('b').c(x + 6, 118 + h * 24, 14).c(x + 22, 128 + h * 24, 18).c(x + 44, 138 + h * 20, 12); p.on('e').r(x - 4, 8, 8, 8); }); },
  brokenArch: (p) => { p.on('a').r(120, 0, 22, 96).r(390, 0, 22, 82); for (let q = 0; q < 1.15; q += 0.01) p.r(266 - Math.cos(q) * 136, 90 + Math.sin(q) * 60, 20, 12); for (let q = 0; q < 0.8; q += 0.01) p.r(256 + Math.cos(q) * 136, 78 + Math.sin(q) * 60, 20, 12); p.on('b').r(230, 0, 26, 12).r(270, 0, 16, 20); },
  coils: (p) => { for (let i = 0; i < 300; i++) { const x = 90 + i * 1.15, y = 50 + Math.sin(i / 22) * 34; p.on(i % 14 < 3 ? 'e' : 'a').c(x, y, 11 - i / 60); } p.on('a').c(84, 54, 17); p.on('e').r(74, 58, 5, 4); },
  eruption: (p) => { p.on('a').t(270, 0, 170, 150); p.on('sky').r(236, 108, 70, 50); p.on('e').t(270, 100, 20, 66).c(270, 110, 13).l(262, 108, 226, 30, 6).l(280, 108, 320, 20, 7); p.on('b').c(236, 156, 14).c(304, 160, 16).c(268, 166, 14); },
  dragonGate: (p) => { torii(p.on('a'), 270, 150, 108); p.on('b'); for (let i = 0; i < 130; i++) p.c(196 + i * 1.15, 122 + Math.sin(i / 10) * 9, 5); p.on('b').c(192, 126, 9).t(188, 132, 4, 12); p.on('e').r(186, 127, 3, 3).c(204, 60, 5).c(336, 60, 5); },
  // Act 4
  cliffs: (p) => { p.on('a').r(60, 0, 90, 126).r(150, 0, 60, 84).r(330, 0, 70, 104).r(400, 0, 90, 144); p.on('b').r(60, 122, 90, 6).r(150, 80, 60, 6).r(330, 100, 70, 6).r(400, 140, 90, 6); p.on('a').l(150, 110, 330, 96, 2); },
  passFlags: (p) => { mount(p, 90, 130, 100); mount(p, 440, 140, 110); p.on('a').l(140, 88, 390, 92, 2); many(13, (i) => p.on(['e', 'b', 'a'][i % 3]).t(152 + i * 18, 88 - Math.sin((i / 12) * 3.14) * 14, 6, -14)); },
  caveIce: (p) => { p.on('a').r(0, 0, 512, 150); p.on('b').c(270, 20, 72).r(198, 0, 144, 22); p.on('sky').c(270, 14, 58).r(212, 0, 116, 16); p.on('b'); many(9, (i, h) => p.t(210 + i * 15, 82, 4, -(16 + h * 26))); p.on('e').r(248, 30, 6, 5).r(284, 30, 6, 5); },
  needles: (p) => { many(11, (i, h) => { const x = 30 + i * 45, hh = 60 + h * 100; p.on('a').t(x, 0, 14 + h * 8, hh); p.on('b').t(x, hh * 0.7, 5, hh * 0.3); }); },
  frozenGate: (p) => { torii(p.on('a'), 270, 130, 96); p.on('b').r(195, 100, 150, 3); many(11, (i, h) => p.t(200 + i * 14, 98, 3, -(8 + h * 18))); p.r(0, 0, 512, 10); },
  galaxy: (p) => { many(150, (i, h) => { const a = i * 0.21, r = 6 + i * 0.62; p.on(i % 7 ? 'b' : 'e').r(270 + Math.cos(a) * r * 1.5, 92 + Math.sin(a) * r * 0.62, 2 + h * 2, 2); }); p.on('e').c(270, 92, 9); mount(p, 90, 50, 80); mount(p, 440, 44, 90); },
  lostPines: (p) => { many(13, (i, h) => { const x = 20 + i * 40, s = 0.7 + h * 0.6; p.on(i % 2 ? 'a' : 'b'); for (let k = 0; k < 4; k++) p.t(x, 10 + k * 20 * s, (26 - k * 5) * s, 30 * s); p.r(x - 2, 0, 4, 12); }); },
  iceColumns: (p) => { many(8, (i, h) => { const x = 40 + i * 62; p.on('a').t(x, 0, 24, 90).t(x, 170, 24, -90).r(x - 7, 0, 14, 170); p.on('b').r(x + 2, 0, 3, 170); }); },
  summit: (p) => { mount(p, 270, 168, 150); mount(p, 110, 84, 110); mount(p, 430, 96, 110); p.on('e').r(269, 164, 2, 6).r(271, 166, 8, 4); },
  iceFalls: (p) => { p.on('a').r(150, 0, 240, 140); p.on('b'); many(16, (i, h) => p.r(170 + i * 13, 10 + h * 20, 7, 130 - h * 20).t(173 + i * 13, 12 + h * 20, 4, -14)); p.on('e'); many(9, (i, h) => p.r(176 + i * 23, 50 + h * 40, 2, 26)); },
  slopes: (p) => { p.on('a'); for (let x = 0; x < 512; x++) p.r(x, 0, 1, 130 - x * 0.22); p.on('b'); for (let x = 0; x < 512; x++) p.r(x, 124 - x * 0.22, 1, 6); p.on('e'); many(3, (i) => { for (let k = 0; k < 90; k++) p.r(90 + i * 110 + k, 90 - i * 22 - k * 0.3 + Math.sin(k / 6) * 5, 2, 1); }); },
  snowPeaks: (p) => { mount(p, 160, 120, 130); mount(p, 330, 150, 150); p.on('b'); many(16, (i, h) => p.c(250 + i * 11 + h * 8, 90 - i * 5 + h * 12, 9)); },
  iceCastle: (p) => { p.on('a').r(140, 0, 260, 58); for (const [x, w, h] of [[150, 34, 96], [220, 30, 76], [270, 44, 134], [330, 30, 80], [392, 34, 104]]) { tower(p, x, w, h); p.on('b').t(x, h + 4, w * 0.6, 24); p.on('e').r(x - 3, h - 22, 6, 10); } },
  observatory: (p) => { p.on('a').r(220, 0, 100, 54).c(270, 54, 48).l(270, 74, 340, 132, 12); p.on('b').l(276, 76, 344, 134, 4); p.on('e').r(262, 10, 16, 20).r(236, 30, 8, 8).r(296, 30, 8, 8); mount(p, 90, 44, 90); },
  snowThrone: (p) => { p.on('a').r(200, 0, 140, 30).r(226, 30, 88, 104).t(240, 130, 14, 36).t(300, 130, 14, 36).t(270, 130, 18, 40); p.on('b').r(240, 34, 60, 60).r(214, 30, 14, 34).r(312, 30, 14, 34); p.on('e').c(270, 112, 8); },
  // Act 5
  wrecks: (p) => { for (const [x, s] of [[150, 1], [370, 0.8]]) { p.on('a'); for (let i = 0; i < 34 * s; i++) p.r(x - (40 + i * 0.7) * s, i, (86 + i) * s, 1); p.l(x, 30 * s, x + 16 * s, 130 * s, 5).l(x - 30 * s, 28, x - 40 * s, 92 * s, 4).l(x - 14 * s, 96 * s, x + 46 * s, 104 * s, 3); p.on('b').t(x + 34 * s, 100 * s, 18 * s, -46 * s); } },
  seaSpines: (p) => { many(9, (i, h) => p.on(i % 3 ? 'a' : 'b').t(40 + i * 54, 0, 14 + h * 10, 70 + h * 80, 34)); p.on('b').r(0, 0, 512, 6); },
  lagoon: (p) => { p.on('b').r(0, 0, 512, 26); p.on('a').c(130, 10, 46, 0.6).c(400, 8, 60, 0.6); p.on('e'); many(8, (i, h) => p.o(170 + i * 24, 50 + h * 80, 5 + h * 8, 1)); many(14, (i, h) => p.r(30 + i * 34, 4 + h * 16, 20, 1)); },
  drumTower: (p) => { p.on('a').r(222, 0, 96, 34).r(236, 34, 6, 62).r(298, 34, 6, 62).roof(270, 94, 62, 22); p.on('b').c(270, 64, 24); p.on('a').c(270, 64, 16); p.on('e').c(270, 64, 5); mount(p, 100, 60, 90); },
  bentPalms: (p) => { for (const [x, h] of [[90, 80], [190, 116], [310, 92], [400, 126]]) { p.on('a'); for (let i = 0; i < h; i++) p.r(x + (i / h) ** 2 * 46, i, 6 - (i / h) * 2, 1); for (const [dx, dy] of [[44, 6], [40, -10], [30, -22], [26, 14], [-6, 12]]) p.l(x + 48, h, x + 48 + dx, h + dy, 4); } },
  fleet: (p) => { for (const [x, s] of [[110, 0.8], [260, 1.2], [410, 0.8]]) { p.on('a').r(x - 40 * s, 8, 80 * s, 14 * s).t(x + 44 * s, 8, 10 * s, 24 * s).r(x - 1, 20, 3, 100 * s); p.on('b').r(x - 26 * s, 44 * s, 52 * s, 50 * s); p.on('a'); many(4, (i) => p.r(x - 26 * s, (52 + i * 11) * s, 52 * s, 1)); p.on('e').r(x + 2, 116 * s, 12, 7); } p.on('b').r(0, 0, 512, 9); },
  coralReef: (p) => { many(9, (i, h) => { const x = 40 + i * 54, k = 50 + h * 60; p.on(i % 2 ? 'a' : 'b').l(x, 0, x, k, 7).l(x, k * 0.4, x - 18, k * 0.8, 6).l(x, k * 0.5, x + 20, k * 0.95, 6).c(x, k, 6).c(x - 18, k * 0.8, 5).c(x + 20, k * 0.95, 5); }); },
  thunderheads: (p) => { for (const [x, y, s] of [[130, 60, 1], [300, 86, 1.4], [430, 56, 0.9]]) { p.on('a').c(x, y, 34 * s).c(x - 34 * s, y - 12, 24 * s).c(x + 36 * s, y - 10, 26 * s).c(x + 8, y + 26 * s, 24 * s); p.on('b').c(x + 10, y + 32 * s, 15 * s); p.on('e').l(x, y - 30 * s, x - 10, y - 50 * s, 3).l(x - 10, y - 50 * s, x + 4, y - 54 * s, 3).l(x + 4, y - 54 * s, x - 6, 4, 3); } },
  eyeWall: (p) => { for (let i = 0; i < 5; i++) { p.on(i % 2 ? 'a' : 'b'); for (let q = 0; q < 6.28; q += 0.012) p.r(270 + Math.cos(q) * (250 - i * 34), 104 + Math.sin(q) * (62 - i * 9), 5, 3); } p.on('e').c(270, 104, 12); },
  oniRock: (p) => { p.on('a').c(270, 40, 84).r(186, 0, 168, 42).t(214, 104, 16, 46, -14).t(326, 104, 16, 46, 14); p.on('e').t(240, 58, 13, 14).t(300, 58, 13, 14); p.on('b').r(226, 20, 88, 8).t(238, 27, 5, -16).t(302, 27, 5, -16); },
  // Act 6
  fogGate: (p) => { torii(p.on('a'), 270, 110, 84); torii(p.on('b'), 170, 70, 54); torii(p.on('b'), 376, 60, 46); },
  husks: (p) => { for (const [x, h] of [[120, 50], [210, 70], [316, 60], [410, 78]]) { p.on('a').c(x, h * 0.45, h * 0.45).r(x - 3, h * 0.7, 6, 40).r(x - h * 0.4, h * 0.9, h * 0.8, 4); p.on('b').l(x - 14, 8, x + 4, h * 0.8, 3); p.on('e').r(x - 8, h * 0.5, 5, 3).r(x + 5, h * 0.5, 5, 3); } },
  mouldCaps: (p) => { for (const [x, h, r] of [[110, 44, 34], [200, 82, 28], [300, 58, 52], [410, 90, 36]]) { p.on('a').r(x - 5, 0, 10, h).c(x, h, r, 0.55); p.on('e'); many(6, (i, k) => p.r(x - r * 0.7 + i * r * 0.26, h + k * r * 0.3, 3, 3)); p.on('b').r(x - r, h - 2, r * 2, 3); } },
  deadOrchard: (p) => { for (const [x, h] of [[90, 80], [180, 110], [280, 90], [370, 120], [450, 84]]) { deadTree(p, x, h); p.on('b').c(x + h * 0.3, h * 0.8, 5).c(x - h * 0.28, h * 0.88, 5); } },
  twinGates: (p) => { torii(p.on('a'), 150, 90, 100); torii(p.on('a'), 390, 90, 100); p.on('b').r(195, 34, 150, 6); many(8, (i) => p.r(200 + i * 19, 40, 2, 14)); p.on('e').c(270, 110, 22); },
  rootArches: (p) => { p.on('a').a(130, 0, 84, 14).a(290, 0, 120, 18).a(420, 0, 66, 12).a(210, 0, 50, 9); p.on('b').a(290, 0, 104, 4).a(130, 0, 70, 3); },
  shrine: (p) => { many(6, (i) => p.on(i % 2 ? 'a' : 'b').r(200 - i * 0, i * 9, 140, 9)); p.on('a').r(216, 54, 108, 44).roof(270, 96, 84, 30); p.on('e').r(258, 56, 24, 30).r(228, 66, 12, 12).r(300, 66, 12, 12); torii(p.on('e'), 110, 60, 48); torii(p.on('e'), 430, 60, 48); },
  reaperTrees: (p) => { for (const [x, h] of [[70, 130], [170, 96], [370, 110], [460, 140]]) deadTree(p, x, h); p.on('b').l(270, 0, 270, 130, 4); for (let q = 0.2; q < 1.9; q += 0.02) p.r(254 - Math.cos(q + 1.2) * 0 + Math.cos(q) * 54 - 40, 90 + Math.sin(q) * 44, 7, 3); },
  blightCastle: (p) => { for (const [x, w, h] of [[150, 30, 84], [212, 40, 116], [280, 56, 140], [350, 36, 104], [408, 28, 72]]) { p.on('a').r(x - w / 2, 0, w, h).t(x, h, w * 0.7, 36, 8); p.on('e').t(x, h * 0.6, 4, 12); } p.on('b'); many(8, (i, h) => p.l(140 + i * 36, 0, 160 + i * 36, 50 + h * 50, 3)); },
  heart: (p) => { p.on('a').c(236, 92, 44).c(306, 92, 44); for (let i = 0; i < 84; i++) p.r(196 + i * 0.9, 84 - i, 150 - i * 1.8, 1); p.on('b').l(236, 130, 210, 170, 9).l(306, 130, 340, 170, 9).l(270, 120, 274, 170, 10); p.on('e').l(270, 100, 240, 60, 3).l(240, 60, 262, 34, 3).l(270, 100, 310, 70, 3).l(310, 70, 296, 40, 3).c(270, 100, 7); },
};

// Inked like every sprite, but in a darker shade of its own colour (colors.o),
// so it still sits far behind the things you fight.
export function landmark(name, colors) {
  const k = new Ink(W, 170);
  const draw = MARKS[name];
  if (draw) {
    draw(pen(k, colors));
    if (name !== 'galaxy') k.ink(colors.o, 0.1); // loose stars are light, not things
    // the lowest row is stretched downwards where the ground drops away: no glow in it
    const d = k.pb.d, n = k.pb.w, a = PixelBuf.rgb(colors.a);
    for (let x = 0; x < n; x++) {
      const i = (170 * n + x) * 4, j = (171 * n + x) * 4;
      if (d[i + 3]) { d[i] = a[0]; d[i + 1] = a[1]; d[i + 2] = a[2]; }
      for (let c = 0; c < 4; c++) d[j + c] = d[i + c];
    }
  }
  // back to exactly 512 wide, so it still repeats without a seam
  const c = makeCanvas(W, 171);
  ctx2d(c).drawImage(k.toCanvas(), -1, -1);
  return c;
}
