// Art of the Path of the Falling Mountain (M11): a landmark for each level, its
// props and the things that carry you. Fetched together with the levels. Same
// tools and the same inked style as levelArt.js (y counts up from the ground).
import { MARKS } from './landmarks.js';
import { DECOR, RIDES } from './levelArt.js';
import { OUT as O } from '../../gfx/ink.js';

const many = (n, f) => { for (let i = 0; i < n; i++) f(i, ((i * 73) % 97) / 97); };
const block = (p, x, y, w, h) => p.on('a').r(x, y, w, h).on('b').r(x, y + h - 4, w, 4);
const rockUp = (p, x, y, r) => { p.on('a').c(x, y, r, 0.45).t(x, y - 2, r * 0.8, -r); p.on('b').c(x, y + r * 0.2, r * 0.8, 0.2); };

Object.assign(MARKS, {
  quarry: (p) => { for (let i = 0; i < 6; i++) block(p, 40 + i * 34, 0, 440 - i * 68, 22 + i * 20); p.on('a').l(330, 100, 420, 168, 5).l(420, 168, 420, 118, 2).r(326, 96, 10, 30); p.on('e').r(410, 106, 20, 13); },
  greatBell: (p) => { p.on('a').r(150, 0, 16, 140).r(346, 0, 16, 140).roof(256, 134, 136, 26).r(140, 122, 232, 9); p.on('e').r(224, 62, 64, 44).c(256, 104, 32, 0.6).r(216, 56, 80, 8); p.on('a').r(224, 80, 64, 4).c(256, 52, 7); },
  overhangs: (p) => { for (const [x, y, w, s] of [[0, 90, 210, 1], [300, 50, 212, -1], [30, 24, 130, 1]]) { p.on('a').r(x, y, w, 26); for (let i = 0; i < 5; i++) p.t(x + (s > 0 ? 24 + i * 34 : w - 24 - i * 34), y + 2, 20, -30 + i * 5); p.on('b').r(x, y + 22, w, 5); } p.on('a').r(0, 0, 56, 170).r(456, 0, 56, 130); },
  cloudTemple: (p) => { p.on('b').c(256, 58, 118, 0.26).c(130, 40, 62, 0.34).c(392, 44, 70, 0.32); p.on('a').r(206, 70, 100, 34).roof(256, 100, 72, 20).r(226, 116, 60, 18).roof(256, 132, 48, 20); p.on('e').r(248, 74, 16, 18); p.on('b'); many(7, (i) => p.r(120 + i * 14, 8 + i * 9, 34, 4)); },
  pitHead: (p) => { p.on('a').r(0, 0, 512, 16).l(206, 14, 246, 134, 7).l(306, 14, 266, 134, 7).l(220, 60, 292, 60, 4).l(232, 98, 280, 98, 4); p.on('b').o(256, 140, 19, 5); p.on('a').l(256, 140, 128, 26, 2).r(92, 12, 70, 34).roof(127, 44, 48, 16).r(382, 12, 64, 24); p.on('e').r(120, 22, 12, 10).r(406, 18, 10, 8); },
  sleepingGiant: (p) => { p.on('a').c(120, 16, 52, 0.9).c(238, 20, 96, 0.5).c(356, 10, 66, 0.7).t(446, 0, 30, 60).t(474, 0, 22, 46).l(150, 48, 206, 24, 24); p.on('b').c(120, 40, 40, 0.4).t(96, 58, 7, 13).c(238, 54, 74, 0.16); p.on('e').r(98, 26, 14, 3).r(132, 26, 14, 3); },
  brokenPagoda: (p) => { for (let i = 0; i < 3; i++) p.on('a').r(200 + i * 8, i * 36, 112 - i * 16, 28).roof(256, i * 36 + 24, 92 - i * 14, 15).on('e').r(248, i * 36 + 7, 15, 13); p.on('a').l(230, 112, 214, 160, 6).l(286, 112, 290, 136, 6); p.t(352, 122, 58, 24, 26).r(350, 104, 40, 18).r(80, 0, 60, 12).t(110, 10, 34, 20, -10); },
  chainSky: (p) => { for (const [x0, y0, x1, y1] of [[0, 170, 210, 84], [512, 170, 302, 84], [256, 60, 236, 0]]) for (let i = 0; i < 12; i++) p.on(i % 2 ? 'a' : 'b').o(x0 + ((x1 - x0) * i) / 11, y0 + ((y1 - y0) * i) / 11, i % 2 ? 9 : 6, 4); rockUp(p, 256, 84, 58); p.on('a').r(236, 100, 40, 20).roof(256, 118, 32, 14); p.on('e').r(251, 104, 10, 10); },
  theDam: (p) => { p.on('a').r(0, 0, 512, 104).r(0, 104, 512, 7); p.on('b'); many(9, (i) => p.r(26 + i * 56, 0, 7, 104)); p.on('a'); many(4, (i) => p.r(50 + i * 130, 110, 24, 22).roof(62 + i * 130, 131, 20, 9)); p.on('e').t(200, 0, 22, 84).t(212, 0, 14, 96, 10).t(380, 0, 12, 56); p.on('a').l(330, 104, 356, 60, 3).l(356, 60, 340, 30, 3); },
  ironWorks: (p) => { p.on('a').r(60, 0, 392, 54); many(5, (i, h) => p.r(82 + i * 76, 50, 22, 50 + h * 44)); p.on('b'); many(5, (i, h) => p.r(78 + i * 76, 98 + h * 44, 30, 5)); p.on('e').c(256, 26, 24).r(118, 14, 20, 16).r(372, 14, 20, 16); p.on('a').r(252, 4, 8, 46); many(5, (i, h) => p.on('b').c(98 + i * 76, 116 + h * 44, 10 + i * 2, 0.7)); },
  floatRocks: (p) => { for (const [x, y, r] of [[92, 60, 34], [214, 110, 50], [352, 72, 42], [446, 130, 30], [300, 146, 18]]) { rockUp(p, x, y, r); p.on('a').r(x - 2, y + r * 0.3, 4, 16).c(x, y + r * 0.3 + 18, 9); } p.on('b').l(214, 60, 206, 0, 2).l(352, 32, 360, 0, 2); },
  upsideFalls: (p) => { p.on('a').r(0, 0, 150, 108).r(362, 0, 150, 90).r(0, 146, 512, 24); p.on('b').r(168, 0, 176, 150); p.on('e'); many(9, (i, h) => p.r(176 + i * 19, 14 + h * 40, 5, 60 + h * 40)); p.on('b').c(256, 148, 104, 0.2); p.on('a').t(120, 108, 34, 18).t(404, 90, 30, 16); },
  pistons: (p) => { p.on('a').r(0, 0, 512, 24); many(5, (i, h) => { const x = 44 + i * 98, H = 50 + h * 62; p.on('b').r(x + 14, 24, 18, H); p.on('a').r(x, 22 + H, 46, 24).r(x + 8, 20, 30, 16); p.on('e').r(x + 6, 32 + H, 34, 4); }); },
  eaglePeak: (p) => { p.on('a').t(256, 0, 150, 150, 14).t(120, 0, 96, 78).t(414, 0, 90, 92); p.on('b').t(268, 104, 44, 46, 4); p.on('a').c(270, 150, 24, 0.4); p.on('e').l(90, 142, 128, 154, 6).l(128, 154, 166, 142, 6).c(128, 150, 7); },
  hollowPeak: (p) => { p.on('a').t(170, 0, 170, 140).t(352, 0, 160, 128); p.on('e').t(260, 0, 62, 112).c(260, 24, 48, 0.6); p.on('b').t(260, 0, 34, 76); p.on('a'); many(6, (i, h) => p.t(214 + i * 18, 0, 8, 18 + h * 24)); p.on('b').c(262, 146, 40, 0.4).c(300, 158, 26, 0.4); },
  gardenWall: (p) => { p.on('a').r(0, 0, 512, 44).r(0, 44, 512, 6); p.on('b').r(0, 50, 512, 5); many(6, (i, h) => { const x = 46 + i * 88; p.on('a').c(x, 62 + h * 24, 26 + h * 8, 0.7).r(x - 3, 40, 6, 30); }); p.on('a').r(330, 50, 80, 36).roof(370, 84, 62, 22); p.on('e').c(370, 62, 15); },
  stormColumns: (p) => { many(7, (i, h) => { const x = 20 + i * 72, H = 60 + h * 92; p.on('a').r(x, 0, 34, H).r(x - 5, H, 44, 8).r(x - 4, 0, 42, 8); p.on('b').r(x + 6, 8, 5, H - 8); }); p.on('e').l(300, 170, 284, 136, 5).l(284, 136, 306, 122, 4).l(306, 122, 292, 90, 3); },
  fallCity: (p) => { for (const [x, y, w, k] of [[60, 0, 60, 6], [168, 30, 70, -14], [286, 60, 56, 16], [392, 14, 74, -8], [220, 118, 44, 10], [440, 110, 40, -12]]) { p.on('a'); for (let i = 0; i < 40; i++) p.r(x - w / 2 + (k * i) / 20, y + i, w, 1); p.roof(x + k * 2, y + 38, w * 0.7, 14); p.on('e').r(x - 6 + k * 0.6, y + 12, 11, 10); } },
  worldRoof: (p) => { p.on('b').c(256, -60, 220, 0.6); p.on('a').t(110, 0, 90, 96).t(256, 0, 110, 150).t(404, 0, 88, 104); p.on('b').t(256, 102, 35, 48).t(110, 62, 32, 34).t(404, 70, 28, 34); p.on('a').r(254, 148, 3, 20); p.on('e').t(266, 158, 5, 9, 8).r(256, 158, 16, 8); },
  kingPeak: (p) => { p.on('a').t(256, 0, 210, 132).r(206, 100, 100, 30).t(214, 126, 9, 30).t(240, 126, 9, 40).t(272, 126, 9, 40).t(298, 126, 9, 30); p.on('e').r(222, 98, 20, 9).r(270, 98, 20, 9).t(256, 0, 44, 60); p.on('b').t(140, 0, 80, 58).t(384, 0, 76, 52); },
});

const post = (p, x, h, c = '#6b4428', w = 4) => p.on(O).r(x - 1, 0, w + 2, h + 1).on(c).r(x, 0, w, h).on('#a87a4a').r(x, 0, 1, h);
// a cut block with a lit top and left edge
const cut = (p, x, y, w, h, [lit, mid, low] = ['#e8dcc0', '#b8a888', '#7a6a54']) => p.on(O).r(x - 1, y - 1, w + 2, h + 2).on(mid).r(x, y, w, h).on(low).r(x, y, w, 3).on(lit).r(x, y + h - 3, w, 3).r(x, y, 2, h);
const ball = (p, x, y, r, c, lit, low) => p.on(O).c(x, y, r + 1).on(low).c(x, y, r).on(c).c(x - 1, y + 1, r - 1).on(lit).c(x - r * 0.35, y + r * 0.4, r * 0.35);
const GREY = ['#d8dce0', '#9098a0', '#565e68'], RUST = ['#ffb06a', '#a8583a', '#5a2e26'], ICEY = ['#ffffff', '#a8c8e8', '#5a7aa8'];
Object.assign(DECOR, {
  stoneCrane: [96, 112, (p) => { post(p, 20, 96, '#6b4428', 7); p.on(O).l(22, 92, 86, 104, 8).on('#8a5a34').l(23, 92, 85, 104, 5); p.on('#5a3a24').l(24, 56, 52, 96, 4); p.on(O).r(78, 58, 2, 44); cut(p, 66, 40, 26, 18); p.on('#e0b060').r(65, 57, 28, 2).r(78, 40, 2, 18); }],
  cutStone: [56, 40, (p, s) => { cut(p, 4, 1, 26, 17); cut(p, 32, 1, 19, 15); cut(p, 14, 20, 24, 15); if (s.v) p.on('#5a9a4a').r(14, 32, 10, 4).r(16, 28, 3, 4); }],
  bellFrame: [118, 70, (p) => { for (const x of [10, 100]) post(p, x, 58, '#a83a34', 6); p.on(O).r(0, 56, 118, 9).on('#d8503a').r(1, 57, 116, 7).on('#ff9080').r(1, 62, 116, 2); }],
  hangRoots: [92, 66, (p, s) => { for (let i = 0; i < 7; i++) { const x = 10 + i * 12, l = 18 + ((i * 7 + (s.v || 0) * 5) % 5) * 9; p.on(O).r(x - 1, 65 - l, 4, l).on('#7a5a3a').r(x, 66 - l, 2, l - 1); if (i % 2) p.on('#5a9a4a').c(x + 1, 64 - l, 4).on('#a8e06a').c(x, 65 - l, 1.5); } }],
  skyLamp: [34, 62, (p) => { cut(p, 8, 1, 18, 7, GREY); post(p, 15, 40, '#8a93a0', 4); p.on(O).c(17, 46, 12).on('#ffd27a').c(17, 46, 10).on('#ffffff').c(15, 48, 5); }],
  hoist: [70, 78, (p) => { post(p, 12, 60, '#6b4428', 5); post(p, 52, 60, '#6b4428', 5); p.on(O).c(35, 60, 14).on('#a8583a').c(35, 60, 12).on('#5a2e26').o(35, 60, 8, 2).on('#ffb06a').c(35, 60, 3); p.on('#e0c890').r(47, 0, 2, 60); }],
  mineProp2: [84, 70, (p) => { post(p, 8, 60, '#6b4428', 7); post(p, 68, 60, '#6b4428', 7); p.on(O).r(1, 58, 82, 10).on('#8a5a34').r(2, 59, 80, 8).on('#c9925a').r(2, 64, 80, 2); p.on(O).r(38, 44, 9, 14).on('#ffd27a').r(39, 45, 7, 11).on('#ffffff').r(41, 47, 3, 5); }],
  giantFoot: [112, 14, (p, s) => { const m = s.v ? -1 : 1, X = (x) => 56 + x * m; p.on(O).c(X(-14), 6, 32, 0.18).on('#3a2e2a').c(X(-14), 6, 29, 0.15); for (let i = 0; i < 4; i++) p.on(O).c(X(28 + i * 5), 9 - i * 2, 6, 0.5).on('#3a2e2a').c(X(28 + i * 5), 9 - i * 2, 4.5, 0.45); }],
  pagodaRoof: [430, 24, (p, s) => { const w = ((s.v || 20) * 16) / 2 + 8, c = 215; p.on(O).r(c - w, 0, w * 2, 8).t(c - w + 2, 5, 8, 17, -7).t(c + w - 2, 5, 8, 17, 7); p.on('#a83a34').r(c - w + 1, 1, w * 2 - 2, 6).on('#ff8a70').r(c - w + 1, 5, w * 2 - 2, 2).on('#6a1e24'); for (let x = c - w + 6; x < c + w - 4; x += 10) p.r(x, 1, 2, 4); }],
  bigChain: [26, 196, (p) => { for (let i = 0; i < 12; i++) { const y = 10 + i * 16, r = i % 2 ? 6 : 9; p.on(O).o(13, y, r + 1, 6).on(i % 2 ? '#7a8494' : '#9aa4b4').o(13, y, r, 4).on('#e8f0f8').r(13 - r + 1, y + 2, 2, 4); } }],
  damWall: [92, 40, (p) => { cut(p, 2, 1, 86, 22, GREY); for (const x of [16, 40, 64]) p.on(O).c(x + 5, 11, 6).on('#4ab0d8').c(x + 5, 11, 4.5).on('#e8fbff').r(x + 3, 12, 4, 2); p.on(O).r(20, 23, 4, 14).r(66, 23, 4, 14).on('#d8503a').r(16, 33, 12, 4).r(62, 33, 12, 4); }],
  anvil: [54, 34, (p) => { p.on(O).r(16, 0, 22, 8).r(21, 6, 12, 10).r(7, 14, 40, 13).t(48, 18, 6, 8, 4); p.on('#565e68').r(17, 1, 20, 6).r(22, 7, 10, 8).on('#9098a0').r(8, 15, 38, 10).on('#e8f0f8').r(8, 23, 38, 2); p.on('#ff8a2a').r(20, 26, 14, 3).on('#fff3a6').r(23, 26, 7, 2); }],
  forgeMouth: [72, 84, (p) => { cut(p, 4, 1, 62, 58, RUST); cut(p, 22, 60, 26, 20, RUST); p.on(O).c(35, 20, 21).r(14, 1, 42, 20).on('#c03a1a').c(35, 20, 18).r(17, 1, 36, 18).on('#ff8a2a').t(35, 1, 16, 30).on('#fff3a6').t(35, 1, 9, 18); p.on('#ffcf4a').r(10, 48, 4, 4).r(56, 48, 4, 4); }],
  tetherRock: [64, 58, (p) => { cut(p, 20, 1, 24, 9, GREY); p.on(O).r(30, 9, 4, 24).on('#e0b060').r(31, 9, 2, 24); ball(p, 32, 42, 13, '#a89078', '#e8dcc0', '#6a5a48'); p.on('#5a9a4a').r(23, 51, 18, 4).on('#a8e06a').r(25, 54, 10, 2); }],
  upFall: [72, 190, (p, s) => { for (let i = 0; i < 9; i++) { const x = 5 + i * 7, k = (i * 5 + (s.v || 0) * 3) % 7; p.on('#4ab0d8').r(x, 0, 5, 150 + k * 5).on('#a8f0ff').r(x + 1, 10 + k * 8, 2, 90).on('#ffffff').r(x, 146 + k * 5, 5, 5).c(x + 2, 6, 4); } }],
  pressFrame: [150, 128, (p) => { for (const x of [6, 134]) { p.on(O).r(x - 1, 0, 12, 120).on('#565e68').r(x, 0, 10, 119).on('#9098a0').r(x, 0, 4, 119); for (let y = 10; y < 116; y += 20) p.on('#e0b060').r(x + 3, y, 4, 4); } p.on(O).r(0, 104, 150, 20).on('#a8583a').r(1, 105, 148, 18).on('#ffb06a').r(1, 119, 148, 3); for (let x = 8; x < 144; x += 16) p.on('#5a2e26').r(x, 109, 4, 4); }],
  nest: [108, 44, (p) => { for (const [x, c] of [[40, '#f8f0e0'], [56, '#e8f0ff'], [70, '#f8f0e0']]) p.on(O).c(x, 22, 9, 1.25).on(c).c(x, 22, 7.5, 1.25).on('#ffffff').c(x - 2, 26, 2.5); for (let i = 0; i < 15; i++) { const x = 2 + i * 7; p.on(O).l(x, 6 + (i % 3) * 5, x + 16 - (i % 4) * 6, 2 + ((i * 5) % 14), 5).on(i % 2 ? '#a87a4a' : '#7a5434').l(x, 6 + (i % 3) * 5, x + 16 - (i % 4) * 6, 2 + ((i * 5) % 14), 3); } }],
  coreRock: [74, 74, (p) => { p.on(O).t(37, 0, 33, 72).on('#4a3438').t(37, 0, 31, 69).on('#7a5a5a').t(26, 0, 13, 52, 5); p.on('#ff5a2a').l(30, 4, 42, 24, 4).l(42, 24, 34, 48, 3).on('#ffe07a').l(31, 6, 42, 24, 1).l(42, 24, 35, 44, 1); }],
  rakedSand: [120, 12, (p, s) => { p.on('#d8c8a0').r(2, 0, 116, 5).on('#fff4d8'); for (let i = 0; i < 9; i++) p.r(4 + i * 13 + (s.v ? 4 : 0), 1, 9, 1).r(8 + i * 13, 4, 8, 1); ball(p, s.v ? 86 : 32, 5, 5, '#9098a0', '#e8f0f8', '#565e68'); }],
  rodPillar: [30, 74, (p) => { cut(p, 5, 1, 18, 8, GREY); p.on(O).r(12, 8, 5, 56).on('#e0a030').r(13, 8, 3, 55).on('#fff3a6').r(13, 8, 1, 55); p.on(O).c(14, 64, 7).on('#ffe95c').c(14, 64, 5).on('#ffffff').c(13, 66, 2); }],
  tiltHouse: [120, 100, (p, s) => { const k = [-0.16, 0.12, 0.2][(s.v || 0) % 3], X = (x, y) => x + y * k; p.on(O); for (let y = 0; y < 62; y++) p.r(X(26, y) - 1, y, 66, 1); p.on('#c8a878'); for (let y = 0; y < 60; y++) p.r(X(26, y), y, 64, 1); p.on('#8a5a3a'); for (let y = 0; y < 60; y++) p.r(X(26, y), y, 4, 1).r(X(86, y), y, 4, 1).r(X(56, y), y, 3, 1); p.on(O).r(X(36, 20), 18, 15, 18).on('#ffd27a').r(X(36, 20) + 1, 19, 13, 16); p.on(O).roof(X(58, 60), 59, 46, 26).on('#5a5a8a').roof(X(58, 60), 60, 43, 23).on('#9a9ad0').r(X(58, 60) - 34, 62, 60, 2); }],
  summitFlag: [44, 78, (p, s) => { p.on(O).t(20, 0, 18, 16).on('#9098a0').t(20, 0, 16, 14).on('#ffffff').t(18, 8, 7, 6); p.on(O).r(18, 10, 4, 66).on('#a87a4a').r(19, 10, 2, 65); const c = s.v ? ['#4a8ad8', '#a8d0ff'] : ['#d8343f', '#ff9080']; p.on(O).r(21, 56, 22, 17).on(c[0]).r(21, 57, 21, 15).on(c[1]).r(21, 69, 21, 3); }],
  kingStatue: [70, 104, (p, s) => { cut(p, 6, 1, 56, 14, GREY); p.on(O).c(34, 40, 25, 1.05).on('#565e68').c(34, 40, 23.5, 1.05).on('#9098a0').c(32, 42, 20, 1.05).on('#d8dce0').c(26, 50, 7); p.on(O).r(22, 42, 8, 5).r(38, 42, 8, 5).r(26, 28, 17, 4).on(s.v ? '#ff8a2a' : '#ffcf4a').r(24, 43, 4, 3).r(40, 43, 4, 3); for (const x of [18, 28, 40, 50]) p.on(O).t(x, 62, 7, 27).on('#e0a030').t(x, 63, 5, 23); p.on(O).r(12, 60, 45, 8).on('#e0a030').r(13, 61, 43, 6).on('#fff3a6').r(13, 65, 43, 2); }],
  bootShrine: [62, 58, (p) => { cut(p, 10, 1, 40, 11, GREY); post(p, 6, 46, '#d8503a', 4); post(p, 50, 46, '#d8503a', 4); p.on(O).roof(30, 44, 30, 13).on('#4a5a8a').roof(30, 45, 27, 10); }],
});

// ---------- things that move ----------
const slab = (g, x, y, w, top, mid, low, h) => { g.fillStyle = O; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = mid; g.fillRect(x, y, w, h); g.fillStyle = top; g.fillRect(x, y, w, 2); g.fillStyle = low; g.fillRect(x, y + h - 2, w, 2); };
const lump = (g, cx, cy, rx, ry, c) => { g.fillStyle = c; for (let i = -ry; i <= ry; i++) { const k = Math.round(rx * Math.sqrt(1 - (i / ry) ** 2)); g.fillRect(Math.round(cx) - k, Math.round(cy + i), k * 2, 1); } };
Object.assign(RIDES, {
  floatRock: (g, x, y, w) => {
    const cx = x + w / 2;
    lump(g, cx, y + 9, w / 2 + 3, 13, O);
    lump(g, cx, y + 9, w / 2 + 2, 12, '#6a5a4c');
    lump(g, cx - 2, y + 7, w / 2 - 1, 9, '#a89078');
    slab(g, x, y, w, '#a8e06a', '#5a9a4a', '#3a6a34', 5);
    g.fillStyle = O; g.fillRect(Math.round(cx) + 5, y + 9, 1, 6); g.fillRect(Math.round(cx) + 2, y + 14, 4, 1);
  },
  puff: (g, x, y, w) => {
    const l = [[x + 10, y + 8, 9], [x + w * 0.38, y + 10, 11], [x + w * 0.66, y + 9, 10], [x + w - 9, y + 7, 8]];
    for (const [a, b, r] of l) lump(g, a, b, r + 1, r + 1, O);
    g.fillStyle = O; g.fillRect(x + 1, y - 1, w - 2, 10);
    for (const [a, b, r] of l) lump(g, a, b, r, r, '#d8b8d0');
    for (const [a, b, r] of l) lump(g, a - 1, b - 3, r - 3, r - 3, '#fff0f8');
    g.fillStyle = '#ffffff'; g.fillRect(x + 2, y, w - 4, 4);
  },
  piston: (g, x, y, w, m, cam) => {
    const mid = Math.round(x + w / 2), foot = Math.min(cam.h + 4, Math.round((m.y0 ?? m.y) - cam.y + 64 + 48));
    const H = Math.max(10, foot - y);
    g.fillStyle = O; g.fillRect(mid - 7, y + 10, 14, H - 10);
    g.fillStyle = '#9098a0'; g.fillRect(mid - 6, y + 10, 12, H - 10);
    g.fillStyle = '#e8f0f8'; g.fillRect(mid - 4, y + 10, 3, H - 10);
    slab(g, x, y, w, '#ffb06a', '#a8583a', '#5a2e26', 11);
    g.fillStyle = '#ffcf4a'; for (let i = 5; i < w - 4; i += 14) g.fillRect(x + i, y + 4, 3, 3);
  },
  fallRaft: (g, x, y, w, m, cam, time) => {
    for (let i = 0; i < 5; i++) { const h = 14 + ((i * 7 + time) % 11); g.fillStyle = i % 2 ? '#a8f0ff' : '#4ab0d8'; g.fillRect(x + 4 + i * Math.floor((w - 12) / 4), y + 8, 5, h); }
    slab(g, x, y, w, '#e0c890', '#b08a5a', '#6b4428', 8);
    g.fillStyle = O; for (let i = 14; i < w; i += 16) g.fillRect(x + i, y + 1, 1, 6);
  },
});
