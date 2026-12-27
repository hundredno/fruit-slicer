// Art of the Path of Lightning (M12): a landmark for each level, its props, the
// things that carry you, and what its two bosses ride and trail. Fetched with
// the levels. Same tools and inked style as levelArt.js (y counts up).
import { MARKS } from './landmarks.js';
import { DECOR, RIDES, FRUIT_EXTRAS } from './levelArt.js';
import { OUT as O } from '../../gfx/ink.js';

const many = (n, f) => { for (let i = 0; i < n; i++) f(i, ((i * 73) % 97) / 97); };
const flag = (p, x, y, h, s = 1) => { p.on('a').r(x, y, 3, h); p.on('e').t(x + s * 16, y + h - 20, 14, 18, -s * 12); };

Object.assign(MARKS, {
  openHills: (p) => { p.on('b').c(120, 0, 170, 0.34).c(400, 0, 190, 0.3); p.on('a').c(250, -10, 210, 0.34).r(246, 58, 5, 74).c(248, 136, 34, 0.7).c(226, 122, 20, 0.7).c(272, 124, 22, 0.7); p.on('e'); many(6, (i, h) => p.r(40 + i * 82, 34 + h * 16, 26, 2)); },
  riverBend: (p) => { p.on('a').c(80, 0, 130, 0.5).c(440, 0, 130, 0.56); p.on('e'); for (let i = 0; i < 60; i++) { const y = i * 1.4, w = 70 - i, x = 256 + Math.sin(i * 0.11) * 50; p.r(x - w / 2, y, w, 2); } p.on('b').t(256, 80, 90, 66).t(330, 80, 60, 40); },
  pineRidge: (p) => { many(9, (i, h) => { const x = 24 + i * 58, H = 80 + h * 74; p.on(i % 2 ? 'b' : 'a'); p.r(x - 3, 0, 6, 18); for (let k = 0; k < 4; k++) p.t(x, 12 + k * H * 0.19, 28 - k * 5, H * 0.36); }); },
  redCanyon: (p) => { p.on('a').r(0, 0, 130, 150).r(0, 150, 100, 8).r(382, 0, 130, 134).r(412, 134, 100, 8); p.on('b').r(130, 0, 34, 96).r(348, 0, 34, 84); p.on('a').r(96, 118, 320, 16).c(256, 118, 90, 0.2); p.on('e'); many(6, (i) => { p.r(0, 20 + i * 22, 118 - i * 4, 3); p.r(394 + i * 4, 14 + i * 20, 118, 3); }); },
  seaRoad: (p) => { p.on('b').r(0, 0, 512, 26); p.on('a'); for (let i = 0; i < 9; i++) p.r(i * 58, 26, 44, 9 + (i % 3) * 3).r(i * 58 + 8, 0, 10, 28); p.r(396, 34, 30, 96).roof(411, 128, 28, 18); p.on('e').r(402, 108, 18, 14).t(300, 112, 110, 8); },
  caravanLine: (p) => { p.on('b').c(140, -20, 200, 0.4).c(420, -20, 160, 0.5); for (const x of [60, 180, 300, 420]) { p.on('a').r(x, 44, 70, 22).c(x + 35, 66, 35, 0.8); p.on('b').c(x + 16, 40, 12).c(x + 54, 40, 12); p.on('e').r(x + 28, 66, 12, 14); } },
  glassTowers: (p) => { many(8, (i, h) => { const x = 34 + i * 62, H = 66 + h * 90; p.on(i % 2 ? 'a' : 'b').t(x, 0, 20 + h * 12, H, (i % 3 - 1) * 10); p.on('e').t(x - 4, 6, 6, H * 0.8, (i % 3 - 1) * 8); }); },
  dustPass: (p) => { p.on('a').t(60, 0, 130, 150).t(452, 0, 130, 144); p.on('b').c(256, 0, 130, 0.5).c(180, 20, 60, 0.7).c(330, 16, 70, 0.7).c(256, 60, 60, 0.6); p.on('e'); many(7, (i, h) => p.t(130 + i * 40, 8 + h * 18, 9, 14, 6)); },
  shieldFort: (p) => { p.on('a').r(0, 0, 512, 66); many(8, (i) => { p.on('b').c(34 + i * 63, 48, 27, 1.15); p.on('e').o(34 + i * 63, 48, 20, 3).c(34 + i * 63, 48, 6); }); p.on('a').r(200, 66, 112, 40).roof(256, 104, 80, 26); },
  cavalryHill: (p) => { p.on('b').c(256, -40, 300, 0.42); p.on('a').c(256, -30, 220, 0.44); for (const x of [120, 196, 256, 316, 392]) flag(p, x, 40 + (x === 256 ? 28 : 6), 86, x < 256 ? -1 : 1); p.on('a').c(256, 76, 18, 0.7).r(240, 60, 6, 14).r(266, 60, 6, 14).c(276, 90, 8); },
  saltSun: (p) => { p.on('b').c(256, 60, 88).r(0, 0, 512, 10); p.on('e').c(256, 60, 66); p.on('a').r(0, 0, 512, 6); many(5, (i, h) => p.t(50 + i * 104, 4, 26 + h * 14, 16 + h * 10)); p.on('b'); many(7, (i) => p.r(166 + i * 6, 14 + i * 7, 180 - i * 12, 2)); },
  windMouths: (p) => { p.on('a').r(0, 0, 512, 130).c(256, 128, 256, 0.2); for (const [x, y, r] of [[90, 60, 40], [230, 44, 32], [340, 74, 44], [460, 46, 30]]) { p.on('b').c(x, y, r); p.on('e').o(x, y, r - 8, 3).o(x, y, r - 18, 3); } },
  whaleBay: (p) => { p.on('b').r(0, 0, 512, 24); p.on('a').c(210, 14, 130, 0.5).t(410, 14, 20, 72, 14).t(452, 14, 20, 72, -8).c(430, 14, 34, 0.5); p.on('e').r(196, 78, 5, 34).t(180, 104, 22, 24, -14).t(216, 104, 22, 24, 14).r(120, 34, 10, 6); },
  sparkYard: (p) => { p.on('a').r(0, 0, 512, 18); for (const x of [70, 200, 330, 450]) p.on('a').l(x - 26, 16, x, 140, 5).l(x + 26, 16, x, 140, 5).r(x - 34, 112, 68, 5).r(x - 24, 88, 48, 5); p.on('b').l(0, 104, 70, 116, 2).l(70, 116, 200, 104, 2).l(200, 104, 330, 116, 2).l(330, 116, 512, 104, 2); p.on('e').l(200, 148, 214, 128, 4).l(214, 128, 198, 124, 4).l(198, 124, 212, 100, 4).c(330, 142, 7); },
  bigDunes: (p) => { p.on('b').t(140, 0, 210, 110, 60).t(420, 0, 170, 90, -50); p.on('a').t(270, 0, 240, 96, 90); p.on('e').t(300, 0, 140, 90, 62); p.on('a').c(80, -10, 120, 0.4); },
  relayHills: (p) => { p.on('b').c(100, -20, 170, 0.5).c(400, -20, 190, 0.52); p.on('a').c(250, -30, 170, 0.6); for (const [x, y] of [[60, 62], [170, 52], [256, 72], [350, 64], [450, 74]]) { p.on('a').r(x, y - 10, 4, 34); p.on('e').t(x + 2, y + 22, 9, 24).c(x + 2, y + 24, 8); } },
  auroraSky: (p) => { p.on('e'); for (let i = 0; i < 90; i++) { const x = i * 5.7, y = 96 + Math.sin(i * 0.13) * 22; if (i % 9 < 7) p.r(x, y, 4, 40 + Math.sin(i * 0.4) * 14); } p.on('a').t(90, 0, 110, 90).t(260, 0, 130, 74).t(430, 0, 110, 100); p.on('b').t(90, 58, 40, 32).t(430, 64, 40, 36); },
  skyLanes: (p) => { for (const [y, o, w] of [[30, 0, 14], [74, 60, 11], [112, 20, 9], [144, 90, 7]]) { p.on('a').r(o, y, 440 - y, w); p.on('b'); many(6, (i) => p.c(o + 30 + i * 60, y - 4, 24, 0.4)); p.on('e').r(o + 10, y + w - 3, 410 - y, 2); } },
  stormWall: (p) => { p.on('a').c(256, 80, 236, 0.4).c(110, 110, 100, 0.5).c(400, 116, 110, 0.5); p.on('b').c(256, 80, 150, 0.4).c(256, 80, 90, 0.4); p.on('e').c(256, 80, 34, 0.5); for (const [x, y] of [[120, 60], [390, 56]]) p.l(x, y, x - 14, y - 26, 5).l(x - 14, y - 26, x + 6, y - 30, 4).l(x + 6, y - 30, x - 8, 0, 4); },
  raijuPeak: (p) => { p.on('a').t(256, 0, 230, 150).c(256, 142, 34, 0.7).t(226, 150, 8, 26, -4).t(286, 150, 8, 26, 4); p.on('e').r(236, 142, 11, 5).r(265, 142, 11, 5).l(256, 120, 236, 86, 6).l(236, 86, 268, 78, 5).l(268, 78, 246, 20, 6); p.on('b').t(90, 0, 100, 76).t(430, 0, 100, 84); },
});

// ---------- props ----------
const post = (p, x, h, c = '#6b4428', w = 4) => p.on(O).r(x - 1, 0, w + 2, h + 1).on(c).r(x, 0, w, h).on('#c08a5a').r(x, 0, 1, h);
const cut = (p, x, y, w, h, [lit, mid, low] = ['#e8dcc0', '#b8a888', '#7a6a54']) => p.on(O).r(x - 1, y - 1, w + 2, h + 2).on(mid).r(x, y, w, h).on(low).r(x, y, w, 3).on(lit).r(x, y + h - 3, w, 3).r(x, y, 2, h);
const orb = (p, x, y, r, c, lit, low) => p.on(O).c(x, y, r + 1).on(low).c(x, y, r).on(c).c(x - 1, y + 1, r - 1).on(lit).c(x - r * 0.35, y + r * 0.4, r * 0.35);
const zig = (p, x, y, k, c = '#ffe95c') => p.on(O).l(x, y, x - 5 * k, y - 9 * k, 5).l(x - 5 * k, y - 9 * k, x + 3 * k, y - 11 * k, 4).l(x + 3 * k, y - 11 * k, x - 3 * k, y - 21 * k, 4).on(c).l(x, y, x - 5 * k, y - 9 * k, 3).l(x - 5 * k, y - 9 * k, x + 3 * k, y - 11 * k, 2).l(x + 3 * k, y - 11 * k, x - 3 * k, y - 21 * k, 2);
const GREY = ['#d8dce0', '#9098a0', '#565e68'], CLOTH = [['#d8503a', '#ff9a7a'], ['#3a6ac8', '#9ac8ff'], ['#e8b83a', '#fff0a0']];
Object.assign(DECOR, {
  pennant: [44, 76, (p, s) => { post(p, 8, 72, '#6b4428', 3); const c = CLOTH[(s.v || 0) % 3]; p.on(O).t(24, 46, 14, 26, -14).r(11, 47, 18, 24).on(c[0]).r(12, 48, 16, 22).t(30, 50, 9, 18, 5).on(c[1]).r(12, 66, 16, 4).on('#ffffff').c(20, 58, 4); }],
  paddleWheel: [78, 84, (p) => { p.on(O).o(39, 44, 36, 8).on('#8a5a34').o(39, 44, 35, 5).on(O); for (let i = 0; i < 8; i++) { const a = i * 0.785; p.on(O).l(39, 44, 39 + Math.cos(a) * 34, 44 + Math.sin(a) * 34, 5).on('#c9925a').l(39, 44, 39 + Math.cos(a) * 33, 44 + Math.sin(a) * 33, 3); } p.on(O).c(39, 44, 8).on('#e0b060').c(39, 44, 6); }],
  bigPine: [88, 158, (p, s) => { p.on(O).r(37, 0, 14, 40).on('#6b4428').r(38, 0, 12, 40).on('#a87a4a').r(38, 0, 3, 40); for (let k = 0; k < 4; k++) { const y = 24 + k * 29, w = 41 - k * 8; p.on(O).t(44, y, w + 1, 48).on(s.v ? '#2a6a5a' : '#2f7a4a').t(44, y + 1, w - 1, 45).on(s.v ? '#5ab89a' : '#6ac06a').t(36 - k, y + 9, w * 0.42, 32, 7).on('#ffffff').r(44 - w + 9, y + 2, 9, 2).r(44 + w - 20, y + 2, 7, 2); } }],
  archRock: [170, 120, (p) => { for (const x of [6, 128]) { p.on(O).r(x - 1, 0, 38, 92).on('#b8684a').r(x, 0, 36, 91).on('#e8a070').r(x, 0, 7, 91).on('#7a3a2e').r(x + 28, 0, 8, 91); } p.on(O).c(85, 78, 84, 0.46).on('#b8684a').c(85, 79, 81, 0.44).on('#e8a070').r(22, 104, 100, 4).on('#7a3a2e').r(14, 84, 142, 4); p.on('#d88a5a'); for (let i = 0; i < 6; i++) p.r(12 + i * 26, 90 + (i % 2) * 8, 12, 2); }],
  stormLamp: [30, 66, (p) => { cut(p, 5, 1, 18, 6, GREY); post(p, 12, 42, '#565e68', 4); p.on(O).r(5, 40, 19, 19).roof(14, 57, 14, 8).on('#ffe95c').r(7, 42, 15, 15).on('#ffffff').r(11, 45, 6, 9); }],
  campFire: [44, 34, (p) => { p.on(O).l(4, 3, 40, 8, 7).l(40, 3, 4, 8, 7).on('#8a5a34').l(5, 3, 39, 8, 4).l(39, 3, 5, 8, 4).on(O).t(22, 6, 12, 26).on('#ff6a2a').t(22, 7, 10, 23).on('#ffcf4a').t(22, 7, 6, 15).on('#fff3a6').t(22, 7, 3, 9); }],
  glassSpire: [54, 104, (p, s) => { const H = 84 + ((s.v || 0) % 2) * 14; p.on(O).t(27, 0, 21, H + 3, 4).on('#7ab8a8').t(27, 0, 19, H, 4).on('#c8f0d8').t(20, 0, 9, H * 0.86, 9).on('#ffffff').t(17, 6, 3, H * 0.5, 7).on(O).t(43, 0, 10, 36, 3).on('#9ad8c0').t(43, 0, 8, 33, 3).on('#ffffff').t(41, 3, 2, 20, 2); }],
  logFence: [66, 44, (p, s) => { for (const x of [6, 30, 54]) post(p, x, 38 + (x % 4), '#7a5434', 6); for (const y of [12, 27]) p.on(O).r(0, y - 1, 66, 8).on('#a8733f').r(1, y, 64, 6).on('#e0b070').r(1, y + 4, 64, 2); if (s.v) p.on(O).l(20, 6, 48, 40, 7).on('#c9925a').l(20, 6, 48, 40, 4); }],
  shieldStand: [56, 58, (p, s) => { post(p, 10, 46); post(p, 42, 46); p.on(O).c(28, 30, 25).on(s.v ? '#3a6ac8' : '#a83a34').c(28, 30, 23).on(s.v ? '#7aa8f0' : '#e87a5a').c(26, 33, 17).on('#e0b060').o(28, 30, 22, 3).on(O).c(28, 30, 8).on('#ffd27a').c(28, 30, 6).on('#ffffff').c(26, 32, 2); }],
  warTent: [122, 88, (p, s) => { const c = CLOTH[s.v ? 1 : 0]; p.on(O).t(61, 0, 60, 74).on('#f0e4c8').t(61, 1, 57, 70).on(c[0]).t(61, 1, 40, 70).on('#f0e4c8').t(61, 1, 24, 70).on('#c8b890').r(6, 0, 110, 3).on(O).t(61, 0, 14, 40).on('#4a2e2a').t(61, 0, 12, 37); p.on(O).r(59, 70, 4, 18).on('#e0b060').c(61, 84, 3); }],
  cavalryFlag: [42, 104, (p) => { post(p, 8, 100, '#3a2a3a', 4); p.on(O).r(12, 40, 27, 58).on('#e8b83a').r(13, 41, 25, 56).on('#fff0a0').r(13, 92, 25, 4).on(O).c(25, 68, 9, 1.2).on('#c87a1a').c(25, 68, 7.5, 1.2).on('#5a9a4a').t(25, 76, 6, 9).on(O).r(12, 96, 28, 3); }],
  saltPile: [90, 34, (p, s) => { p.on(O).t(34, 0, 33, 27).on('#c8d4dc').t(34, 0, 31, 25).on('#ffffff').t(28, 2, 18, 22, 5); p.on(O).t(66, 0, 22, 17).on('#c8d4dc').t(66, 0, 20, 15).on('#ffffff').t(62, 1, 11, 13, 3); if (s.v) p.on(O).l(40, 22, 54, 33, 4).on('#a87a4a').l(40, 22, 54, 33, 2); }],
  windFan: [58, 78, (p) => { cut(p, 18, 1, 20, 8, GREY); post(p, 26, 40, '#565e68', 5); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5, x = 28 + Math.cos(a) * 16, y = 48 + Math.sin(a) * 16; p.on(O).l(28, 48, x + Math.cos(a) * 8, y + Math.sin(a) * 8, 12).on('#7ab8d8').l(28, 48, x + Math.cos(a) * 7, y + Math.sin(a) * 7, 9).on('#e8fbff').l(28, 48, x, y, 3); } p.on(O).c(28, 48, 6).on('#e0b060').c(28, 48, 4); }],
  whaleRib: [118, 88, (p) => { for (let i = 0; i < 4; i++) { const x = 14 + i * 28, h = 70 - Math.abs(i - 1.3) * 12; p.on(O).l(x, 0, x - 5, h * 0.6, 9).l(x - 5, h * 0.6, x + 12, h, 8).on('#e8dcc0').l(x, 0, x - 5, h * 0.6, 6).l(x - 5, h * 0.6, x + 12, h, 5).on('#ffffff').l(x - 1, 2, x - 6, h * 0.6, 2); } }],
  sparkCoil: [42, 78, (p) => { cut(p, 4, 1, 33, 10, GREY); p.on(O).r(15, 10, 12, 46).on('#a8583a').r(16, 10, 10, 45).on('#ffb06a'); for (let i = 0; i < 9; i++) p.r(14, 13 + i * 5, 14, 2); orb(p, 21, 62, 10, '#c8d4e0', '#ffffff', '#6a7484'); zig(p, 36, 70, 0.6); }],
  duneGrass: [62, 30, (p, s) => { for (let i = 0; i < 11; i++) { const x = 6 + i * 5, h = 14 + ((i * 7 + (s.v || 0) * 3) % 13), k = (i % 3 - 1) * 5; p.on(O).l(x, 0, x + k, h, 4).on(i % 2 ? '#c8b04a' : '#8aa84a').l(x, 0, x + k, h - 1, 2); } }],
  relayTorch: [34, 82, (p) => { cut(p, 6, 1, 20, 7, GREY); post(p, 14, 52, '#6b4428', 5); p.on(O).t(16, 48, 15, 13, 0).r(4, 52, 26, 8).on('#e0b060').r(5, 53, 24, 6).on(O).t(17, 58, 12, 23).on('#ff6a2a').t(17, 59, 10, 20).on('#ffcf4a').t(17, 59, 6, 13).on('#ffffff').t(17, 59, 3, 7); }],
  auroraPole: [44, 106, (p, s) => { const c = ['#6ae8b8', '#8ab8ff', '#e88ae8'][(s.v || 0) % 3]; cut(p, 12, 1, 20, 8, GREY); post(p, 20, 64, '#8a93a8', 4); p.on(O).t(22, 62, 13, 21).on(c).t(22, 63, 11, 18).on('#ffffff').t(20, 64, 4, 12); for (let i = 0; i < 5; i++) p.on(i % 2 ? c : '#ffffff').r(4 + i * 9, 84 + (i % 2) * 7, 3, 14); }],
  skyGate: [150, 122, (p) => { for (const x of [18, 122]) post(p, x, 98, '#d8503a', 10); p.on(O).r(0, 96, 150, 13).r(8, 74, 134, 9).on('#d8503a').r(9, 75, 132, 7).on('#ff9a7a').r(9, 80, 132, 2).on('#3a4a7a').r(1, 97, 148, 11).on('#9ac8ff').r(1, 105, 148, 3); p.on(O).r(61, 82, 28, 15).on('#ffe95c').r(62, 83, 26, 13); zig(p, 78, 96, 0.55, '#ffffff'); }],
  stormEye: [96, 100, (p) => { p.on(O).t(48, 0, 26, 34).on('#4a4a7a').t(48, 0, 24, 31).on('#8a8ac8').t(42, 0, 9, 26, 3); for (const [r, c] of [[36, O], [34, '#4a4a8a'], [27, '#7a7ad0'], [18, '#c8c8ff'], [10, O], [8, '#ffe95c']]) p.on(c).c(48, 62, r); p.on('#ffffff').c(45, 65, 3).on(O).r(47, 54, 3, 16); }],
  raijuShrine: [84, 86, (p, s) => { cut(p, 8, 1, 66, 12, GREY); post(p, 14, 58, '#3a448a', 6); post(p, 62, 58, '#3a448a', 6); p.on(O).roof(41, 56, 42, 19).on('#5a6ad0').roof(41, 57, 39, 16).on('#ffe95c').r(4, 56, 74, 3); orb(p, 41, 32, 11, s.v ? '#7ae0ff' : '#ffe95c', '#ffffff', '#8a6a10'); zig(p, 44, 42, 0.8, '#ffffff'); }],
  swiftShrine: [62, 58, (p) => { cut(p, 10, 1, 40, 11, GREY); post(p, 6, 46, '#2a6a5a', 4); post(p, 50, 46, '#2a6a5a', 4); p.on(O).roof(30, 44, 30, 13).on('#5ab88a').roof(30, 45, 27, 10).on('#ffe95c').r(4, 44, 52, 2); }],
});

// ---------- things that move ----------
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const lump = (g, cx, cy, rx, ry, c) => { g.fillStyle = c; for (let i = -Math.floor(ry); i <= ry; i++) { const k = Math.round(rx * Math.sqrt(1 - (i / ry) ** 2)); g.fillRect(Math.round(cx) - k, Math.round(cy + i), k * 2, 1); } };
Object.assign(RIDES, {
  wagon: (g, x, y, w, m, cam, time) => {
    for (const [wx, i] of [[x + 16, 0], [x + w - 16, 1]]) {
      lump(g, wx, y + 25, 11, 11, O); lump(g, wx, y + 25, 9, 9, '#a87a4a'); lump(g, wx, y + 25, 6, 6, '#5a3a24');
      const a = time * 0.06 + i; for (let q = -8; q <= 8; q++) { R(g, '#e0b070', wx + Math.cos(a) * q, y + 25 + Math.sin(a) * q, 2, 2); R(g, '#e0b070', wx - Math.sin(a) * q, y + 25 + Math.cos(a) * q, 2, 2); }
    }
    R(g, O, x - 1, y + 5, w + 2, 17); R(g, '#a8733f', x, y + 6, w, 15); R(g, '#e0b070', x, y + 6, w, 3); R(g, '#6b4428', x, y + 18, w, 3);
    for (let i = 14; i < w; i += 16) R(g, O, x + i, y + 7, 1, 13);
    R(g, O, x - 3, y - 1, w + 6, 8); for (let i = 0; i < w + 4; i += 12) { R(g, (i / 12) % 2 ? '#f4ecd8' : '#d8503a', x - 2 + i, y, Math.min(12, w + 4 - i), 6); } R(g, '#ffffff', x - 2, y, w + 4, 1);
  },
  whale: (g, x, y, w, m, cam, time) => {
    const c = x + w / 2, d = Math.sin(time * 0.05) * 3;
    // the tail behind, then the back you stand on
    lump(g, x - 13, y + 4 + d, 11, 6, O); lump(g, x - 13, y + 4 + d, 9, 4, '#3a6a9a'); R(g, O, x - 10, y + 5, 16, 11); R(g, '#3a6a9a', x - 9, y + 6, 15, 9);
    lump(g, c, y + 15, w / 2 + 8, 16, O); lump(g, c, y + 15, w / 2 + 6, 14, '#3a6a9a'); lump(g, c, y + 22, w / 2 + 1, 6, '#c8e0f0');
    R(g, O, x - 1, y - 1, w + 2, 6); R(g, '#7ab8e0', x, y, w, 4); R(g, '#e8fbff', x + 6, y, w - 20, 1);
    R(g, O, x + w - 5, y + 12, 4, 4); R(g, '#ffffff', x + w - 5, y + 12, 2, 2);
    if (time % 90 < 30) { const h = 6 + (time % 90) / 2; R(g, '#e8fbff', x + w - 20, y - h, 2, h); R(g, '#a8d8f0', x + w - 24, y - h, 10, 2); }
  },
});

// ---------- the bosses' own ----------
Object.assign(FRUIT_EXTRAS, {
  // The Cavalry's horse: in front of him, so he sits on it; and his shield.
  mount: (g, x, y, f, time) => {
    const d = f.facing, run = Math.abs(f.vx) > 0.5, t = time * 0.35, X = (v, w) => (d > 0 ? x + v : x - v - w);
    const leg = (v, ph) => { const k = run ? Math.sin(t + ph) * 7 : 0; for (let i = 0; i < 12; i++) R(g, O, X(v + (k * i) / 12, 6) , y - 13 + i, 6, 2); for (let i = 0; i < 11; i++) R(g, i > 8 ? '#2a1a1a' : '#8a5030', X(v + 1 + (k * i) / 12, 4), y - 13 + i, 4, 1); };
    for (const [v, ph] of [[-22, 0], [-14, 2], [10, 3.1], [18, 5]]) leg(v, ph);
    lump(g, x, y - 18, 30, 10, O); lump(g, x, y - 18, 28.5, 8.5, '#8a5030'); lump(g, x - 3, y - 21, 22, 4, '#c07a4a');
    // a thick arched neck, then a long head carried low in front of it
    for (let i = 0; i < 15; i++) R(g, O, X(15 + i * 0.7, 18 - i * 0.35), y - 22 - i, 18 - i * 0.35, 2);
    for (let i = 0; i < 14; i++) { R(g, '#8a5030', X(16 + i * 0.7, 16 - i * 0.35), y - 22 - i, 16 - i * 0.35, 1); R(g, i % 3 ? '#2a1a1a' : '#4a3030', X(13 + i * 0.7, 5), y - 23 - i, 5, 2); }
    for (let i = 0; i < 21; i++) R(g, O, X(23 + i, 2), y - 39 + i * 0.55, 2, 13 - i * 0.22);
    for (let i = 0; i < 19; i++) { R(g, i > 14 ? '#c07a4a' : '#8a5030', X(24 + i, 1), y - 38 + i * 0.55, 1, 11 - i * 0.22); R(g, '#c07a4a', X(24 + i, 1), y - 38 + i * 0.55, 1, 2); }
    for (const v of [24, 28]) { R(g, O, X(v, 4), y - 44, 4, 7); R(g, '#8a5030', X(v + 1, 2), y - 43, 2, 5); }
    R(g, '#ffffff', X(30, 3), y - 33, 3, 3); R(g, O, X(31, 2), y - 32, 2, 2); R(g, O, X(41, 2), y - 24, 2, 1); R(g, '#d8503a', X(36, 2), y - 32, 2, 9); R(g, '#d8503a', X(22, 15), y - 27, 15, 1);
    // tail, saddle cloth
    const sw = Math.round(Math.sin(time * 0.12) * 3) + (run ? 5 : 0);
    for (let i = 0; i < 9; i++) { R(g, O, X(-32 - i - (sw * i) / 9, 5), y - 25 + i * (run ? 0.5 : 1.6), 5, 5); }
    for (let i = 0; i < 9; i++) { R(g, i % 3 ? '#2a1a1a' : '#5a4040', X(-31 - i - (sw * i) / 9, 3), y - 24 + i * (run ? 0.5 : 1.6), 3, 3); }
    R(g, O, X(-13, 22), y - 29, 22, 17); R(g, '#d8503a', X(-12, 20), y - 28, 20, 15); R(g, '#ffd27a', X(-12, 20), y - 15, 20, 2); R(g, '#ff9a7a', X(-12, 20), y - 28, 20, 2);
    if (f.shield) {
      const sx = x + d * 31, sy = y - 11;
      lump(g, sx, sy, 9, 13, O); lump(g, sx, sy, 7.5, 11.5, '#e0b060'); lump(g, sx, sy, 5, 8, '#a83a34'); lump(g, sx, sy, 2.5, 3.5, '#fff0c0');
    }
  },
  // The Raiju: paws, a forked tail and the storm on its coat.
  beast: (g, x, y, f, time) => {
    const d = f.facing, run = Math.abs(f.vx) > 0.6, t = time * 0.4, X = (v, w) => (d > 0 ? x + v : x - v - w);
    for (const [v, ph] of [[-17, 0], [-8, 2.2], [6, 3.1], [14, 5.2]]) { const k = run ? Math.sin(t + ph) * 6 : 0; R(g, O, X(v + k, 9), y - 6, 9, 7); R(g, '#5a6ad0', X(v + k + 1, 7), y - 5, 7, 5); R(g, '#ffe95c', X(v + k + 5, 3), y - 2, 3, 2); }
    // the tail: a bolt that never strikes the ground
    let ax = -20, ay = -20;
    for (let i = 0; i < 4; i++) {
      const bx = ax - 9, by = ay + (i % 2 ? 7 : -11) + Math.sin(time * 0.2 + i) * 2;
      for (const [o, c] of [[1, O], [0, i % 2 ? '#fff3a6' : '#ffe95c']]) for (let q = 0; q <= 9; q++) R(g, c, X(ax + ((bx - ax) * q) / 9 - o, 4 + o * 2 - (i >> 1)), y + ay + ((by - ay) * q) / 9 - o, 4 + o * 2 - (i >> 1), 3 + o * 2);
      ax = bx; ay = by;
    }
    if (time % 7 < 3) for (let i = 0; i < 3; i++) { const a = time * 1.7 + i * 2.1; R(g, i ? '#ffe95c' : '#ffffff', x + Math.cos(a) * (f.r + 3), y - f.r + Math.sin(a) * (f.r + 2), 4, 1); R(g, '#ffffff', x + Math.cos(a) * (f.r + 5), y - f.r + Math.sin(a) * (f.r + 4), 1, 3); }
  },
});
