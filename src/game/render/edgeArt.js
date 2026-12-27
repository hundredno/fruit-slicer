// Art of the Path of the Edge (M10): a landmark for each level, its props and
// the things you ride. Fetched together with the levels. Same tools and same
// inked style as levelArt.js and landmarks.js (y counts up from the ground).
import { MARKS } from './landmarks.js';
import { DECOR, RIDES } from './levelArt.js';
import { OUT as O } from '../../gfx/ink.js';

const many = (n, f) => { for (let i = 0; i < n; i++) f(i, ((i * 73) % 97) / 97); };
const keep = (p, x, n, w) => { for (let i = 0; i < n; i++) { const hw = w * (1 - i * 0.17); p.on('a').r(x - hw * 0.65, i * 26, hw * 1.3, 18).roof(x, i * 26 + 16, hw, 11); p.on('e').r(x - hw * 0.35, i * 26 + 5, 4, 7).r(x + hw * 0.35 - 4, i * 26 + 5, 4, 7); } };
const gate = (p, x, w, h) => p.r(x - w / 2, 0, 5, h).r(x + w / 2 - 5, 0, 5, h).r(x - w / 2 - 9, h, w + 18, 6).r(x - w / 2 - 13, h + 5, w + 26, 3).r(x - w / 2, h - 13, w, 4);
const house = (p, x, w, h) => { p.on('a').r(x - w / 2, 0, w, h).roof(x, h - 2, w * 0.62, 12); p.on('e').r(x - 5, 8, 10, 9); };
const cog = (p, x, y, r, c = 'a') => { p.on(c).o(x, y, r, 8); for (let a = 0; a < 6.28; a += 0.628) p.r(x + Math.cos(a) * (r + 6) - 4, y + Math.sin(a) * (r + 6) - 4, 8, 8); for (let a = 0; a < 6.28; a += 1.047) p.l(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, 5); p.c(x, y, 8); };

Object.assign(MARKS, {
  mistIsles: (p) => { for (const [x, y, r] of [[120, 44, 40], [262, 74, 56], [410, 50, 42]]) { p.on('a').c(x, y, r, 0.34).t(x, y - 4, r * 0.7, -r * 0.7); p.on('b').c(x, y + 6, r * 0.8, 0.22); p.on('a').r(x - 2, y + 8, 4, 22).c(x, y + 34, 13); } },
  splitBridge: (p) => { p.on('a').r(60, 0, 26, 112).r(430, 0, 26, 112).r(86, 84, 118, 9).r(312, 84, 118, 9); p.l(204, 88, 226, 52, 8).l(312, 88, 292, 44, 8); p.on('b'); many(9, (i) => p.r(92 + i * 13, 93, 4, 13).r(316 + i * 13, 93, 4, 13)); p.on('a').t(258, 20, 10, -18).r(236, 26, 18, 6); },
  lanternTown: (p) => { many(7, (i, h) => house(p, 50 + i * 68, 48, 34 + h * 44)); p.on('a').l(20, 104, 256, 88, 2).l(256, 88, 500, 108, 2); p.on('e'); many(11, (i) => p.c(36 + i * 44, 92 - Math.sin((i / 10) * 3.14) * 10, 6)); },
  riverTown: (p) => { many(6, (i, h) => { const x = 60 + i * 80; p.on('a').r(x - 20, 0, 4, 30).r(x + 16, 0, 4, 30).r(x - 24, 28, 48, 24 + h * 14).roof(x, 50 + h * 14, 32, 13); p.on('e').r(x - 4, 36, 8, 8); }); p.on('b').r(0, 0, 512, 9); },
  bentBamboo: (p) => { many(15, (i, h) => { const x = 20 + i * 34, H = 100 + h * 54; p.on(i % 3 ? 'a' : 'b'); for (let k = 0; k < H; k++) p.r(x - (k / H) ** 2 * 60, k, 5, 1); p.t(x - 60, H - 4, 14, 8, -22); }); },
  stageFire: (p) => { p.on('a').r(110, 0, 300, 30).r(118, 30, 12, 84).r(390, 30, 12, 84).roof(260, 112, 176, 24); p.on('b').r(130, 92, 260, 18); p.on('e'); many(9, (i, h) => p.t(146 + i * 29, 30, 13, 28 + h * 36)); },
  brokenMine: (p) => { p.on('a').r(0, 0, 512, 34).l(170, 30, 240, 140, 8).l(340, 30, 262, 140, 8).l(196, 74, 316, 78, 6).l(214, 108, 330, 58, 5); p.on('b').c(256, 142, 15).on('a').c(256, 142, 7); p.l(256, 128, 300, 34, 2); many(7, (i, h) => p.t(40 + i * 72, 34, 18 + h * 14, 20 + h * 24)); },
  crowMoon: (p) => { p.on('b').c(300, 100, 50); p.on('a').t(120, 0, 9, 150).l(120, 80, 190, 132, 5).l(120, 100, 64, 146, 5).l(156, 106, 214, 100, 4).l(120, 54, 60, 90, 4); for (const [x, y] of [[196, 108], [170, 124], [74, 146], [290, 96], [330, 122], [360, 84]]) p.c(x, y, 5).t(x - 7, y, 3, 8, -6).t(x + 6, y + 1, 2, 6, 6); p.r(0, 0, 512, 14); },
  clockTower: (p) => { p.on('a').r(206, 0, 100, 118).roof(256, 114, 72, 30).r(120, 0, 86, 58).r(306, 0, 86, 58).roof(163, 56, 52, 14).roof(349, 56, 52, 14); p.on('e').c(256, 82, 27); p.on('a').c(256, 82, 3).l(256, 82, 256, 102, 4).l(256, 82, 270, 76, 4); cog(p, 86, 34, 24, 'b'); cog(p, 430, 30, 20, 'b'); },
  twinKeeps: (p) => { keep(p, 148, 5, 58); keep(p, 364, 5, 58); p.on('b').c(256, 118, 24); p.on('a').r(190, 0, 132, 26); },
  sunkRoofs: (p) => { for (const [x, y, w] of [[90, 20, 54], [220, 44, 70], [360, 12, 60], [450, 34, 44]]) { p.on('a').r(x - w * 0.6, 0, w * 1.2, y).roof(x, y, w, 24); p.on('b').r(x - w * 0.5, y + 14, w, 2); } p.on('b').r(0, 0, 512, 10); p.on('e').c(220, 28, 5).c(360, 6, 4); },
  kites: (p) => { for (const [x, y, r, c] of [[110, 112, 26, 'e'], [250, 134, 32, 'b'], [390, 104, 28, 'e'], [180, 70, 16, 'b'], [330, 64, 16, 'a']]) { p.on(c).t(x, y, r * 0.7, r).t(x, y, r * 0.7, -r * 1.2); p.on('a').l(x, y + r, x, y - r * 1.2, 2).l(x - r * 0.6, y, x + r * 0.6, y, 2).l(x, y - r * 1.2, x - 24, 8, 1); } p.on('a').r(0, 0, 512, 9); },
  bladeWheel: (p) => { p.on('a').r(170, 0, 172, 50).roof(256, 48, 104, 20); p.on('b').o(256, 94, 50, 8); p.on('a'); for (let a = 0.2; a < 6.2; a += 0.785) p.l(256, 94, 256 + Math.cos(a) * 50, 94 + Math.sin(a) * 50, 5).t(256 + Math.cos(a) * 58, 90 + Math.sin(a) * 58, 10, 14); p.on('e').c(256, 94, 9); },
  lakeMoon: (p) => { p.on('b').c(256, 118, 36); p.on('a').t(90, 26, 96, 62).t(420, 26, 104, 70).r(0, 22, 512, 6); p.on('b').r(0, 0, 512, 22); p.on('e'); many(6, (i) => p.r(256 - 34 + i * 4, 18 - i * 3, 68 - i * 8, 1)); },
  gateHill: (p) => { p.on('a').t(270, 0, 250, 74); for (let i = 0; i < 9; i++) { p.on(i % 2 ? 'b' : 'e'); gate(p, 70 + i * 38, 26 - i * 0.6, 34 + i * 11); } p.on('a').r(380, 60, 60, 24).roof(410, 82, 44, 18); },
  inkPeaks: (p) => { for (const [x, h, w] of [[100, 118, 62], [220, 156, 60], [346, 132, 70], [450, 96, 54]]) { p.on('a').t(x, 0, w, h, 10); p.on('b').t(x - w * 0.2, 0, w * 0.4, h * 0.66, 8); } p.on('a').r(0, 0, 512, 10).l(20, 150, 70, 154, 5).l(300, 160, 370, 154, 4); p.on('e').r(470, 136, 15, 15); },
  bigMoon: (p) => { p.on('b').c(270, 84, 82); many(8, (i, h) => { const x = 30 + i * 66; p.on('a').r(x - 24, 0, 48, 16 + h * 26).roof(x, 14 + h * 26, 34, 15); }); p.r(320, 60, 3, 26).c(322, 88, 4); },
  skyRift: (p) => { p.on('e').l(256, 166, 230, 122, 12).l(230, 122, 276, 88, 10).l(276, 88, 244, 46, 8).l(244, 46, 262, 8, 5); p.on('b').l(230, 122, 156, 136, 5).l(276, 88, 356, 100, 5).l(244, 46, 180, 30, 4); p.on('a'); for (const [x, y, r] of [[120, 74, 22], [390, 58, 26], [330, 136, 16], [70, 128, 14], [450, 120, 18]]) p.t(x, y, r, r, 6).t(x, y, r, -r * 1.4, -4); },
  allRoads: (p) => { gate(p.on('a'), 70, 60, 74); p.on('b').t(160, 0, 12, 84, -6).t(184, 0, 14, 112, 8); p.on('a').t(262, 0, 56, 96); p.on('e').r(250, 88, 24, 8); p.on('b').t(350, 0, 46, 116).on('a').c(436, 74, 30).r(431, 0, 10, 60); },
  mirrorGate: (p) => { for (const s of [-1, 1]) { const x = 256 + s * 96; p.on('a').r(x - 14, 0, 28, 124).roof(x, 122, 26, 16); p.on('b').r(x - 6, 14, 12, 92); p.on('a').t(256 + s * 200, 0, 60, 72); } p.on('e').c(256, 74, 54, 1).on('a').c(256, 74, 46, 1).on('b').c(256, 74, 40, 1); p.on('a').l(228, 44, 284, 104, 3); },
});

const post = (p, x, h, c = '#6b4428', w = 4) => p.on(O).r(x - 1, 0, w + 2, h + 1).on(c).r(x, 0, w, h);
const gear = (r, c, lit) => (p) => { const m = r + 9; for (const [d, k] of [[2, O], [0, c]]) { p.on(k).o(m, m, r - 4, 8 + d * 2); for (let a = 0; a < 6.28; a += 0.698) p.r(m + Math.cos(a) * r - 4 - d, m + Math.sin(a) * r - 4 - d, 8 + d * 2, 8 + d * 2); for (let a = 0.35; a < 6.28; a += 1.256) p.l(m, m, m + Math.cos(a) * (r - 4), m + Math.sin(a) * (r - 4), 5 + d * 2); } p.on(O).c(m, m, 8).on(lit).c(m, m, 6); };
Object.assign(DECOR, {
  paperLamp: [22, 54, (p) => { post(p, 10, 50, '#5a3a34', 3); p.on(O).c(11, 34, 10).on('#f0e4c8').c(11, 34, 8).on('#ffd27a').c(11, 34, 5).on('#c83a3a').r(6, 42, 11, 3).r(6, 24, 11, 3); }],
  ropeSpan: [120, 34, (p) => { p.on('#8a6a3a'); for (let i = 0; i < 118; i++) p.r(i, 28 - Math.sin((i / 118) * 3.14) * 18, 2, 2); for (let i = 6; i < 118; i += 14) p.on('#6b4428').r(i, 30 - Math.sin((i / 118) * 3.14) * 18, 3, 6); }],
  curtain: [64, 66, (p) => { p.on(O).r(1, 58, 62, 7).on('#e0a030').r(2, 59, 60, 5); for (const s of [0, 1]) for (let i = 0; i < 4; i++) p.on(i % 2 ? '#a8202e' : '#d8343f').r(s ? 58 - i * 6 : 1 + i * 6, 4 + i * 11, 6, 55 - i * 11); p.on('#ff8a2a').t(12, 0, 6, 15).t(52, 0, 7, 18).on('#ffe07a').t(12, 0, 3, 9).t(52, 0, 4, 11); }],
  mineProp: [70, 68, (p) => { post(p, 6, 60, '#6b4428', 6); post(p, 56, 56, '#6b4428', 6); p.on(O).l(2, 60, 66, 54, 9).on('#8a5a34').l(3, 60, 65, 54, 6); p.on('#5a3a24').l(12, 44, 26, 56, 4); p.on(O).c(34, 46, 5).on('#ffd27a').c(34, 46, 3); }],
  crowTree: [90, 104, (p, s) => { p.on('#3a2e3a').t(44, 0, 8, 96); p.l(44, 46, 74, 78, 5).l(44, 58, 14, 88, 5).l(60, 62, 84, 60, 3); for (const [x, y] of [[74, 82], [16, 92], [80, 64]].slice(0, 2 + (s.v % 2))) { p.on('#1e1a2a').c(x, y, 5).t(x + 5, y, 2, 6, 5).t(x - 7, y - 2, 3, 6, -5); p.on('#ffcf4a').r(x + 1, y + 1, 1, 1); } }],
  clockFace: [54, 72, (p) => { p.on(O).r(8, 0, 38, 18).on('#6a4a34').r(9, 0, 36, 17); p.on(O).c(27, 42, 26).on('#e0a030').c(27, 42, 24).on('#fff4d8').c(27, 42, 19).on(O); for (let a = 0; a < 6.28; a += 0.523) p.r(26 + Math.cos(a) * 16, 41 + Math.sin(a) * 16, 2, 2); p.l(27, 42, 27, 55, 3).l(27, 42, 36, 38, 3); p.on('#c83a3a').c(27, 42, 2); }],
  bigGear: [98, 98, gear(40, '#a87048', '#ffcf4a')],
  mirrorStone: [34, 54, (p) => { p.on(O).t(17, 0, 15, 52).on('#6a8ab8').t(17, 0, 13, 50).on('#d8f4ff').t(15, 4, 7, 34).on('#ffffff').l(12, 10, 17, 30, 2); }],
  inkPine: [66, 84, (p, s) => { const m = s.v ? -1 : 1, X = (x) => 33 + (x - 33) * m; p.on('#2c2a36').l(X(20), 0, X(30), 34, 6).l(X(30), 34, X(24), 60, 5).l(X(28), 42, X(52), 54, 4); for (const [x, y, r] of [[20, 66, 15], [36, 74, 13], [52, 58, 12]]) p.on('#1e1c28').c(X(x), y, r, 0.5).on('#5a586a').c(X(x) - 3, y + 2, r * 0.6, 0.35); p.on('#c83a3a').r(X(56), 4, 7, 7); }],
  roofRidge: [54, 24, (p) => { p.on(O).roof(27, 0, 22, 15).on('#4a5a8a').roof(27, 0, 20, 13).on('#8a9ae0').r(12, 10, 30, 2); p.on('#e0c060').t(9, 11, 3, 11, -5).t(45, 11, 3, 11, 5); }],
  skyCrack: [86, 110, (p) => { p.on('#7a5ad8').l(44, 108, 30, 74, 7).l(30, 74, 54, 50, 7).l(54, 50, 38, 14, 5).l(30, 74, 6, 84, 4).l(54, 50, 80, 60, 4); p.on('#f0e8ff').l(44, 106, 30, 74, 2).l(30, 74, 54, 50, 2).l(54, 50, 38, 16, 2); }],
  mirror: [34, 66, (p) => { p.on(O).r(5, 0, 24, 6).on('#6a5a9a').r(6, 0, 22, 5); for (const [w, h, c] of [[16, 29, O], [15, 28, '#c8b8ff'], [11, 24, '#3a448a']]) { p.on(c); for (let i = -h; i <= h; i++) { const k = w * Math.sqrt(1 - (i / h) ** 2); p.r(17 - k, 36 + i, k * 2, 1); } } p.on('#a8c0ff').l(10, 28, 22, 50, 3).on('#ffffff').l(11, 22, 17, 34, 1); }],
});

// ---------- rides ----------
const slab = (g, x, y, w, top, mid, low, h) => { g.fillStyle = O; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = mid; g.fillRect(x, y, w, h); g.fillStyle = top; g.fillRect(x, y, w, 2); g.fillStyle = low; g.fillRect(x, y + h - 2, w, 2); };
const puffs = (g, list, c, d) => { g.fillStyle = c; for (const [x, y, r] of list) for (let i = -r; i <= r; i++) { const k = Math.round(Math.sqrt(r * r - i * i)) + d; g.fillRect(Math.round(x - k), Math.round(y + i), k * 2, 1); } };
Object.assign(RIDES, {
  cloud: (g, x, y, w) => {
    const l = [[x + 9, y + 7, 7], [x + w / 2, y + 8, 8], [x + w - 9, y + 7, 7]];
    g.fillStyle = O; g.fillRect(x + 1, y - 1, w - 2, 9);
    puffs(g, l.map(([a, b, r]) => [a, b, r + 1]), O, 0);
    puffs(g, l, '#c8d8e8', 0);
    g.fillStyle = '#ffffff'; g.fillRect(x + 2, y, w - 4, 4);
    puffs(g, l.map(([a, b, r]) => [a - 1, b - 3, r - 4]), '#ffffff', 0);
  },
  lanternBox: (g, x, y, w, m, cam, time) => {
    g.fillStyle = O; g.fillRect(Math.round(x + w / 2) - 1, y - 60, 2, 60);
    slab(g, x + 2, y, w - 4, '#ffd27a', '#e8502e', '#a8281e', 22);
    g.fillStyle = '#ffe9a0'; g.fillRect(x + 7, y + 6, w - 14, 10);
    slab(g, x, y, w, '#8a5a34', '#5a3a24', '#3a2418', 4);
    if (time % 40 < 20) { g.fillStyle = '#ffffff'; g.fillRect(Math.round(x + w / 2) - 1, y + 9, 3, 4); }
  },
  barge: (g, x, y, w) => {
    g.fillStyle = O; for (let i = 0; i < 18; i++) g.fillRect(x - 10 + Math.round(i * 0.7) - 1, y + i, w + 22 - Math.round(i * 1.4), 1);
    g.fillStyle = '#8a4a34'; for (let i = 1; i < 16; i++) g.fillRect(x - 10 + Math.round(i * 0.7), y + i, w + 20 - Math.round(i * 1.4), 1);
    slab(g, x, y, w, '#e0b878', '#b07a4a', '#6b4428', 6);
    g.fillStyle = '#ffcf4a'; for (let i = 8; i < w; i += 20) g.fillRect(x + i, y + 10, 5, 3);
    g.fillStyle = O; g.fillRect(x + w - 12, y - 25, 3, 25); g.fillRect(x + w - 17, y - 24, 13, 13);
    g.fillStyle = '#ff8a3a'; g.fillRect(x + w - 16, y - 23, 11, 11); g.fillStyle = '#ffe9a0'; g.fillRect(x + w - 13, y - 21, 5, 7);
    g.fillStyle = 'rgba(232,251,255,0.8)'; g.fillRect(x - 12, y + 17, w + 24, 1);
  },
  awning: (g, x, y, w) => {
    slab(g, x, y, w, '#ffffff', '#efe0c0', '#c8a878', 8);
    for (let i = 0; i < w; i += 12) { g.fillStyle = '#d8343f'; g.fillRect(x + i, y, 6, 8); g.fillStyle = '#ff8080'; g.fillRect(x + i, y, 6, 1); }
    g.fillStyle = O; for (const k of [3, w - 5]) g.fillRect(x + k, y + 9, 3, 12);
  },
  kite: (g, x, y, w, m, cam, time) => {
    const c = [['#ff8080', '#d8343f'], ['#8ad0ff', '#3a6ac8'], ['#ffe07a', '#e0a030'], ['#c8f0a0', '#5a9a4a']][Math.floor(m.x0 / 96) % 4], cx = x + w / 2, sw = Math.sin(time * 0.05 + m.x0) * 5;
    g.fillStyle = O; for (let i = 0; i < 20; i++) { const k = Math.round((w / 2 + 4) * (1 - i / 20)); g.fillRect(Math.round(cx - k) - 1, y + i, k * 2 + 2, 2); }
    for (let i = 0; i < 18; i++) { const k = Math.round((w / 2 + 3) * (1 - i / 19)); g.fillStyle = c[1]; g.fillRect(Math.round(cx - k), y + i, k * 2, 1); g.fillStyle = c[0]; g.fillRect(Math.round(cx - k), y + i, k, 1); }
    g.fillStyle = '#ffffff'; g.fillRect(x, y, w, 2);
    g.fillStyle = O; g.fillRect(Math.round(cx) - 1, y, 2, 19);
    for (let i = 0; i < 4; i++) { const tx = Math.round(cx + (sw * i) / 3), ty = y + 22 + i * 7; g.fillStyle = O; g.fillRect(tx - 4, ty - 1, 9, 5); g.fillStyle = c[i % 2]; g.fillRect(tx - 3, ty, 7, 3); }
  },
  skyShard: (g, x, y, w) => {
    g.fillStyle = O; for (let i = 0; i < 24; i++) { const k = Math.round((w / 2 + 2) * (1 - i / 24)); g.fillRect(Math.round(x + w / 2 - k + i * 0.2) - 1, y - 1 + i, k * 2 + 2, 2); }
    for (let i = 0; i < 21; i++) { const k = Math.round((w / 2) * (1 - i / 22)), l = Math.round(x + w / 2 - k + i * 0.2); g.fillStyle = '#4a5ab8'; g.fillRect(l, y + i, k * 2, 1); g.fillStyle = '#a8b8ff'; g.fillRect(l, y + i, Math.round(k * 0.7), 1); }
    g.fillStyle = '#ffffff'; g.fillRect(x, y, w, 2); g.fillRect(x + 10, y + 6, 1, 3); g.fillRect(x + w - 18, y + 9, 1, 1);
  },
});
