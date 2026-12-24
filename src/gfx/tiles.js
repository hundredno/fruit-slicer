// Procedural tiles + parallax backdrop for Act 1 (Orchard Road).
// Static tiles are baked into 256px-wide strips of the level; dynamic tiles
// (crumbling planks, springs, gates) are drawn each frame.
import { PixelBuf, makeCanvas, ctx2d, shade } from './canvas.js';
import { TS, T } from '../game/sim/level.js';

const OUT = '#1a0f14';
const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const ORCHARD = {
  grass: '#5fae3a', grassD: '#3f7f2a', grassL: '#9be06a',
  dirt: '#7a4e2c', dirtD: '#5a3820', dirtL: '#9a6a40',
  stone: '#6b6f78', stoneD: '#4a4e57', stoneL: '#8e939c',
  bark: '#6b4428', barkD: '#4a2c18', barkL: '#9a6a44',
  bamboo: '#8cc45a', bambooD: '#5a8a32', bambooL: '#c8f08a',
  vine: '#4f9a34', vineL: '#8ad85a',
};
// Act 2: Echo Caverns (blue-grey rock, glowing moss, crystals)
const CAVERNS = {
  ...ORCHARD,
  grass: '#3a9a8a', grassD: '#27665e', grassL: '#7fe0c8',
  dirt: '#3e4660', dirtD: '#2a3046', dirtL: '#58627e',
  stone: '#56607a', stoneD: '#3a4258', stoneL: '#7a86a2',
  bamboo: '#9a8a6a', bambooD: '#6a5a40', bambooL: '#c8b890',
  vine: '#3f8a7a', vineL: '#7fe0c8',
};
// Act 3: Molten Lake (basalt, ember cracks)
const MOLTEN = {
  ...ORCHARD,
  grass: '#4a3a3a', grassD: '#2e2222', grassL: '#ff8a3a',
  dirt: '#3a2a2a', dirtD: '#241818', dirtL: '#5a3a32',
  stone: '#4a3e42', stoneD: '#2e2428', stoneL: '#6e5e60',
  bamboo: '#7a5a4a', bambooD: '#4a3428', bambooL: '#b08a6a',
  vine: '#6a4a2a', vineL: '#c08a3a',
};
const BIOMES = { orchard: ORCHARD, caverns: CAVERNS, molten: MOLTEN };
let PAL = ORCHARD;

function tileGround(top, v) {
  const pb = new PixelBuf(TS, TS);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const n = hash(x + v * 31, y + v * 17);
    let c = n < 0.08 ? PAL.dirtD : n > 0.93 ? PAL.dirtL : PAL.dirt;
    if (top) {
      if (y < 3) c = y === 0 ? PAL.grassL : PAL.grass;
      else if (y === 3) c = n < 0.5 ? PAL.grassD : c;
      else if (y === 4 && n < 0.25) c = PAL.grassD;
    }
    pb.set(x, y, c);
  }
  if (!top && v % 3 === 0) {
    pb.rect(4 + (v % 5), 6, 3, 2, PAL.stoneL);
    pb.set(4 + (v % 5), 8, PAL.stoneD);
  }
  return pb.toCanvas();
}

function tileStone(v) {
  const pb = new PixelBuf(TS, TS);
  pb.rect(0, 0, TS, TS, PAL.stone);
  const off = v % 2 ? 8 : 0;
  for (let x = 0; x < TS; x++) {
    pb.set(x, 0, PAL.stoneL);
    pb.set(x, 7, PAL.stoneD);
    pb.set(x, 15, PAL.stoneD);
  }
  for (let y = 0; y < 7; y++) pb.set((4 + off) % TS, y, PAL.stoneD);
  for (let y = 8; y < 15; y++) pb.set((12 + off) % TS, y, PAL.stoneD);
  for (let i = 0; i < 4; i++) pb.set(Math.floor(hash(v, i) * 16), Math.floor(hash(i, v) * 16), PAL.stoneL);
  return pb.toCanvas();
}

function tileBark(v) {
  const pb = new PixelBuf(TS, TS);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const groove = (x + Math.floor((y + v * 3) / 5)) % 4 === 0;
    pb.set(x, y, groove ? PAL.barkD : (x * 7 + y) % 11 === 0 ? PAL.barkL : PAL.bark);
  }
  // pale grip marks so wall-jump surfaces read clearly
  for (let y = 2; y < TS; y += 5) pb.rect(6, y, 4, 1, '#c9a26b');
  return pb.toCanvas();
}

function tileBamboo() {
  const pb = new PixelBuf(TS, TS);
  pb.rect(0, 0, TS, 4, PAL.bamboo);
  pb.rect(0, 0, TS, 1, PAL.bambooL);
  pb.rect(0, 3, TS, 1, PAL.bambooD);
  pb.rect(5, 0, 1, 4, PAL.bambooD);
  pb.rect(13, 0, 1, 4, PAL.bambooD);
  pb.rect(2, 4, 1, 3, PAL.bambooD);
  pb.rect(10, 4, 1, 3, PAL.bambooD);
  pb.outline(OUT);
  return pb.toCanvas();
}

function tileVine(v) {
  const pb = new PixelBuf(TS, TS);
  for (let y = 0; y < TS; y++) {
    const x1 = 4 + Math.round(Math.sin((y + v * 4) * 0.5) * 2);
    const x2 = 11 + Math.round(Math.cos((y + v * 4) * 0.45) * 2);
    pb.set(x1, y, PAL.vine);
    pb.set(x2, y, PAL.vine);
    if ((y + v) % 5 === 0) { pb.rect(x1 + 1, y, 2, 2, PAL.vineL); }
    if ((y + v) % 6 === 2) { pb.rect(x2 - 2, y, 2, 2, PAL.vineL); }
  }
  return pb.toCanvas();
}

function tileCrumble(crack) {
  const pb = new PixelBuf(TS, TS);
  pb.rect(0, 0, TS, 6, '#b07a48');
  pb.rect(0, 0, TS, 1, '#d8a070');
  pb.rect(0, 5, TS, 1, '#6b4428');
  pb.rect(7, 0, 1, 6, '#6b4428');
  pb.rect(2, 6, 2, 4, '#6b4428');
  pb.rect(12, 6, 2, 4, '#6b4428');
  if (crack) {
    pb.line(3, 1, 6, 4, '#3a2414');
    pb.line(10, 0, 12, 3, '#3a2414');
  }
  pb.outline(OUT);
  return pb.toCanvas();
}

function tileSpring(compressed) {
  // Flush with the ground: the pad is the walkable top of the tile.
  const pb = new PixelBuf(TS, TS);
  pb.rect(0, 0, TS, TS, PAL.dirtD);
  const top = compressed ? 5 : 0;
  pb.rect(1, top + 3, 14, TS - top - 6, '#2a1d14');
  for (let y = top + 4; y < TS - 3; y += 2) pb.rect(3, y, 10, 1, '#e0b040');
  pb.rect(0, TS - 3, TS, 3, '#5a5f66');
  pb.rect(0, top, TS, 3, '#d8343f');
  pb.rect(0, top, TS, 1, '#ff8080');
  pb.rect(0, top + 2, TS, 1, '#8f1f2a');
  return pb.toCanvas();
}

function tileGate() {
  const pb = new PixelBuf(TS, TS);
  for (const x of [2, 7, 12]) {
    pb.rect(x, 0, 3, TS, PAL.bambooD);
    pb.rect(x, 0, 1, TS, PAL.bamboo);
  }
  pb.rect(0, 6, TS, 2, '#6b4428');
  pb.outline(OUT);
  return pb.toCanvas();
}

function tileCracked(v) {
  const pb = new PixelBuf(TS, TS);
  pb.rect(0, 0, TS, TS, PAL.stone);
  for (let x = 0; x < TS; x++) { pb.set(x, 0, PAL.stoneL); pb.set(x, 15, PAL.stoneD); }
  // obvious cracks so secrets are fair
  pb.line(3, 1, 7, 6, OUT); pb.line(7, 6, 5, 11, OUT); pb.line(7, 6, 12, 8, OUT); pb.line(12, 8, 14, 13, OUT);
  pb.line(4, 2, 8, 7, PAL.stoneL);
  if (v % 2) pb.line(9, 1, 11, 4, OUT);
  return pb.toCanvas();
}

function tileLava(f, top) {
  const pb = new PixelBuf(TS, TS);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const n = Math.sin((x + f * 2) * 0.7) + Math.cos((y * 1.3 - f) * 0.6) + hash(x, y) * 0.6;
    pb.set(x, y, n > 1.1 ? '#ffe28a' : n > 0.3 ? '#ff8a2a' : n > -0.6 ? '#e04a1a' : '#a8240e');
  }
  if (top) for (let x = 0; x < TS; x++) {
    const h = Math.round(1 + Math.sin((x + f * 3) * 0.8));
    for (let y = 0; y < h; y++) pb.clear(x, y);
    pb.set(x, h, '#fff0b0');
  }
  return pb.toCanvas();
}

function tileWater(f, top) {
  const pb = new PixelBuf(TS, TS);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const n = Math.sin((x + f * 2) * 0.5 + y * 0.3);
    pb.set(x, y, y < 2 && top ? (n > 0 ? '#bff0ff' : '#7fd0f0') : n > 0.7 ? '#4aa0d8' : '#2a6aa8');
  }
  if (top) for (let x = 0; x < TS; x++) if (Math.sin((x + f * 3) * 0.9) > 0.6) pb.clear(x, 0);
  return pb.toCanvas();
}

function tileIce() {
  const pb = new PixelBuf(TS, TS);
  pb.rect(0, 0, TS, TS, '#a8e0f8');
  pb.rect(0, 0, TS, 2, '#e8fbff');
  pb.line(2, 4, 6, 8, '#ffffff'); pb.line(9, 3, 13, 9, '#d8f4ff'); pb.line(4, 11, 10, 13, '#7fc0e0');
  pb.rect(0, 15, TS, 1, '#5a9ac0');
  return pb.toCanvas();
}

function tileDryGrass(v) {
  const pb = new PixelBuf(TS, TS);
  for (let k = 0; k < 7; k++) {
    const x = 1 + k * 2 + (v % 2);
    const h = 6 + Math.floor(hash(v, k) * 8);
    for (let y = TS - h; y < TS; y++) pb.set(x + (y < TS - h + 2 ? (k % 2 ? 1 : -1) : 0), y, y < TS - h + 3 ? '#e8c878' : '#b8963a');
  }
  return pb.toCanvas();
}

function tileBambooWall(v) {
  const pb = new PixelBuf(TS, TS);
  for (const x of [0, 5, 10]) {
    pb.rect(x + 1, 0, 4, TS, PAL.bamboo);
    pb.rect(x + 1, 0, 1, TS, PAL.bambooL);
    pb.rect(x + 4, 0, 1, TS, PAL.bambooD);
    pb.rect(x + 1, (5 + x + v * 3) % TS, 4, 1, PAL.bambooD);
  }
  pb.rect(0, 4, TS, 1, '#c9a26b');
  pb.rect(0, 11, TS, 1, '#c9a26b');
  return pb.toCanvas();
}

function tileConveyor(f, dir) {
  const pb = new PixelBuf(TS, TS);
  pb.rect(0, 0, TS, TS, '#3a2a2a');
  pb.rect(0, 0, TS, 4, '#ff8a2a');
  for (let x = 0; x < TS; x++) if (((x - dir * f * 2) % 6 + 6) % 6 < 2) pb.rect(x, 0, 1, 4, '#ffe28a');
  pb.rect(0, 4, TS, 1, '#a8240e');
  for (let y = 6; y < TS; y += 4) pb.rect(0, y, TS, 1, '#2a1c1c');
  return pb.toCanvas();
}

function tileGeyser() {
  const pb = new PixelBuf(TS, TS);
  pb.rect(0, 0, TS, TS, PAL.stone);
  pb.rect(0, 0, TS, 1, PAL.stoneL);
  pb.rect(5, 0, 6, 3, '#1a0f14');
  pb.rect(6, 0, 4, 2, '#ff5a1a');
  pb.rect(3, 3, 10, 1, PAL.stoneD);
  return pb.toCanvas();
}

function tileCollapse(crack) {
  const pb = new PixelBuf(TS, TS);
  pb.rect(0, 0, TS, TS, PAL.dirt);
  pb.rect(0, 0, TS, 3, PAL.stoneL);
  pb.rect(0, 3, TS, 1, PAL.stoneD);
  for (let x = 2; x < TS; x += 5) pb.rect(x, 4, 1, TS - 4, PAL.dirtD);
  pb.line(4, 1, 7, 2, OUT);
  if (crack) { pb.line(1, 0, 6, 6, OUT); pb.line(9, 0, 14, 7, OUT); }
  return pb.toCanvas();
}

function tileBlight(f) {
  const pb = new PixelBuf(TS, TS);
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const n = Math.sin((x + f) * 0.6) * Math.cos((y - f * 0.5) * 0.5) + hash(x + f, y) * 0.4;
    if (n > 0.25) pb.set(x, y, n > 0.7 ? '#a06ac0' : '#6a3a8a');
  }
  return pb.toCanvas();
}

const SPC = new Map();
let SP = null;
export function setBiome(biome = 'orchard') {
  PAL = BIOMES[biome] || ORCHARD;
  SP = SPC.get(biome) || null;
  if (!SP) {
    SP = null;
    SP = tileSprites();
    SPC.set(biome, SP);
  }
  return SP;
}
export function tileSprites() {
  if (SP) return SP;
  SP = {
    cracked: [0, 1].map(tileCracked),
    lava: [0, 1, 2, 3].map((f) => tileLava(f, false)),
    lavaTop: [0, 1, 2, 3].map((f) => tileLava(f, true)),
    water: [0, 1, 2, 3].map((f) => tileWater(f, false)),
    waterTop: [0, 1, 2, 3].map((f) => tileWater(f, true)),
    ice: tileIce(),
    dryGrass: [0, 1].map(tileDryGrass),
    bambooWall: [0, 1].map(tileBambooWall),
    convL: [0, 1, 2].map((f) => tileConveyor(f, -1)),
    convR: [0, 1, 2].map((f) => tileConveyor(f, 1)),
    geyser: tileGeyser(),
    collapse: tileCollapse(false),
    collapseCrack: tileCollapse(true),
    blight: [0, 1, 2, 3].map((f) => tileBlight(f * 3)),
    groundTop: [0, 1, 2, 3].map((v) => tileGround(true, v)),
    ground: [0, 1, 2, 3, 4, 5].map((v) => tileGround(false, v)),
    stone: [0, 1].map(tileStone),
    bark: [0, 1, 2].map(tileBark),
    bamboo: tileBamboo(),
    vine: [0, 1, 2].map(tileVine),
    crumble: tileCrumble(false),
    crumbleCrack: tileCrumble(true),
    spring: tileSpring(false),
    springDown: tileSpring(true),
    gate: tileGate(),
  };
  return SP;
}

// Bake static tiles into strips.
export function bakeLevel(level, biome = 'orchard') {
  const sp = setBiome(biome);
  const STRIP = 256;
  const n = Math.ceil(level.pxW / STRIP);
  const strips = [];
  for (let i = 0; i < n; i++) {
    const c = makeCanvas(STRIP, level.pxH);
    const g = ctx2d(c);
    const tx0 = (i * STRIP) / TS, tx1 = tx0 + STRIP / TS;
    for (let ty = 0; ty < level.h; ty++) {
      for (let tx = tx0; tx < tx1; tx++) {
        const t = level.tile(tx, ty);
        const v = Math.floor(hash(tx, ty) * 6);
        let img = null;
        switch (t) {
          case T.GROUND: {
            const above = level.tile(tx, ty - 1);
            const exposed = !(above === T.GROUND || above === T.STONE || above === T.BARK || above === T.CRACKED || above === T.LAVA || above === T.WATER);
            img = exposed ? sp.groundTop[v % 4] : sp.ground[v];
            break;
          }
          case T.STONE: img = sp.stone[(tx + ty) % 2]; break;
          case T.BARK: img = sp.bark[ty % 3]; break;
          case T.ONEWAY: img = sp.bamboo; break;
          case T.VINE: img = sp.vine[ty % 3]; break;
          default: break;
        }
        if (img) g.drawImage(img, (tx - tx0) * TS, ty * TS);
        // grass tufts on top of exposed ground
        if (t === T.GROUND && level.tile(tx, ty - 1) === T.EMPTY && v === 2) {
          g.fillStyle = PAL.grassL;
          if (biome === 'molten') g.fillStyle = '#5a3a32';
          g.fillRect((tx - tx0) * TS + 3, ty * TS - 2, 1, 2);
          g.fillRect((tx - tx0) * TS + 5, ty * TS - 3, 1, 3);
          g.fillRect((tx - tx0) * TS + 7, ty * TS - 2, 1, 2);
        }
        if (t === T.GROUND && level.tile(tx, ty - 1) === T.EMPTY && v === 4) {
          g.fillStyle = biome === 'caverns' ? '#7fe0ff' : biome === 'molten' ? '#ff8a2a' : '#f29ac0';
          g.fillRect((tx - tx0) * TS + 10, ty * TS - 2, 2, 2);
          g.fillStyle = PAL.grassD;
          g.fillRect((tx - tx0) * TS + 10, ty * TS, 2, 1);
        }
      }
    }
    strips.push(c);
  }
  return { strips, STRIP };
}

// ---------- parallax backdrop ----------
function hillLayer(w, h, base, amp, freq, color, seed, trees) {
  const c = makeCanvas(w, h);
  const g = ctx2d(c);
  g.fillStyle = color;
  const top = [];
  for (let x = 0; x < w; x++) {
    const y = Math.round(base + Math.sin((x / w) * Math.PI * 2 * freq + seed) * amp + Math.sin((x / w) * Math.PI * 2 * freq * 2.7 + seed * 2) * amp * 0.35);
    top.push(y);
    g.fillRect(x, y, 1, h - y);
  }
  if (trees) {
    for (let i = 0; i < trees.n; i++) {
      const x = Math.floor(((i + 0.5) / trees.n) * w + (hash(i, seed) - 0.5) * 20);
      const y = top[Math.max(0, Math.min(w - 1, x))];
      const r = trees.r + Math.floor(hash(seed, i) * 3);
      g.fillStyle = trees.trunk;
      g.fillRect(x - 1, y - r, 2, r + 2);
      g.fillStyle = trees.leaf;
      for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy * 1.4 <= r * r) g.fillRect(x + xx, y - r * 1.6 + yy, 1, 1);
      if (trees.fruit) {
        g.fillStyle = trees.fruit;
        for (let k = 0; k < 3; k++) g.fillRect(x - r + 2 + Math.floor(hash(i, k) * (r * 2 - 3)), Math.floor(y - r * 1.6 - r / 2 + hash(k, i) * r), 1, 1);
      }
    }
  }
  return c;
}

function bambooLayer(w, h, color, light) {
  const c = makeCanvas(w, h);
  const g = ctx2d(c);
  for (let i = 0; i < 22; i++) {
    const x = Math.floor(hash(i, 7) * w);
    const bw = 3 + Math.floor(hash(7, i) * 3);
    g.fillStyle = color;
    g.fillRect(x, 0, bw, h);
    g.fillStyle = light;
    g.fillRect(x, 0, 1, h);
    for (let y = Math.floor(hash(i, 3) * 20); y < h; y += 22) {
      g.fillStyle = light;
      g.fillRect(x - 1, y, bw + 2, 1);
      g.fillStyle = color;
      g.fillRect(x + bw, y - 4, 4, 1);
      g.fillRect(x + bw + 3, y - 5, 3, 1);
    }
  }
  return c;
}

function skyGrad(stops) {
  const sky = makeCanvas(1, 256);
  const sg = ctx2d(sky);
  const grad = sg.createLinearGradient(0, 0, 0, 256);
  stops.forEach(([k, c]) => grad.addColorStop(k, c));
  sg.fillStyle = grad;
  sg.fillRect(0, 0, 1, 256);
  return sky;
}

// Hanging rock (stalactites) for the caverns: a ceiling band at the top.
function stalactiteLayer(w, h, color, seed, crystals) {
  const c = makeCanvas(w, h);
  const g = ctx2d(c);
  g.fillStyle = color;
  g.fillRect(0, 0, w, 14);
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(hash(i, seed) * w);
    const len = 10 + Math.floor(hash(seed, i) * (h - 30));
    const bw = 3 + Math.floor(hash(i + 3, seed) * 6);
    for (let y = 0; y < len; y++) {
      const ww = Math.max(1, Math.round(bw * (1 - y / len)));
      g.fillRect(x - (ww >> 1), 14 + y, ww, 1);
    }
    if (crystals && i % 5 === 0) {
      g.fillStyle = crystals;
      g.fillRect(x - 1, 14 + len - 2, 2, 3);
      g.fillStyle = color;
    }
  }
  return c;
}

function smokeLayer(w, h, color) {
  const c = makeCanvas(w, h);
  const g = ctx2d(c);
  g.fillStyle = color;
  for (let i = 0; i < 30; i++) {
    const x = hash(i, 9) * w, y = hash(9, i) * h * 0.6, r = 8 + hash(i, i) * 18;
    for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy * 2 <= r * r && hash(xx + i, yy) > 0.35) g.fillRect(Math.round(x + xx), Math.round(y + yy), 1, 1);
  }
  return c;
}

const BGC = new Map();
export function backdrop(biome = 'orchard', dusk = false) {
  const key = biome + (dusk ? ':dusk' : '');
  if (BGC.has(key)) return BGC.get(key);
  const W = 512;
  let BG;
  if (biome === 'caverns') {
    BG = {
      sky: skyGrad([[0, '#05060e'], [0.5, '#121a30'], [1, '#1e2c40']]),
      sun: null,
      layers: [
        { img: hillLayer(W, 160, 70, 22, 3, '#141c30', 2.3), k: 0.08, y: 0.42, minTier: 0 },
        { img: stalactiteLayer(W, 120, '#0e1424', 3, '#5ae0ff'), k: 0.12, y: 0, minTier: 0, top: true },
        { img: hillLayer(W, 160, 86, 14, 4, '#1c2640', 5.2, { n: 14, r: 4, trunk: '#2a3a4a', leaf: '#2a5a5a', fruit: '#7fe0ff' }), k: 0.3, y: 0.55, minTier: 1 },
        { img: stalactiteLayer(W, 90, '#1a2238', 7, '#b07aff'), k: 0.3, y: 0, minTier: 2, top: true },
        { img: hillLayer(W, 160, 108, 8, 6, '#232d48', 0.9), k: 0.45, y: 0.62, minTier: 1 },
      ],
    };
  } else if (biome === 'molten') {
    BG = {
      sky: skyGrad([[0, '#1a0808'], [0.5, '#4a1410'], [0.85, '#a83a14'], [1, '#ff8a2a']]),
      sun: '#ff5a1a',
      layers: [
        { img: hillLayer(W, 160, 60, 30, 1.5, '#2a0e0e', 0.4), k: 0.06, y: 0.38, minTier: 0 },
        { img: smokeLayer(W, 140, 'rgba(40,20,20,0.6)'), k: 0.1, y: 0.05, minTier: 2, alpha: 0.7 },
        { img: hillLayer(W, 160, 84, 16, 3, '#3a1414', 3.3), k: 0.2, y: 0.5, minTier: 1 },
        { img: hillLayer(W, 160, 100, 10, 5, '#221010', 1.7, { n: 8, r: 3, trunk: '#1a0a0a', leaf: '#2a1414', fruit: '#ff8a2a' }), k: 0.4, y: 0.6, minTier: 0 },
      ],
    };
  } else {
    const sky = dusk
      ? skyGrad([[0, '#120a26'], [0.5, '#3a2450'], [0.8, '#8a3a5a'], [1, '#d86a4a']])
      : skyGrad([[0, '#2a1d4a'], [0.45, '#7a4a7a'], [0.75, '#e88a6a'], [1, '#ffd08a']]);
    const tint = (c) => (dusk ? shade(c, -0.25) : c);
    BG = {
      sky,
      sun: dusk ? '#e8b0a0' : '#ffcf8a',
      layers: [
        { img: hillLayer(W, 160, 70, 18, 2, tint('#5a3a6e'), 1.3), k: 0.08, y: 0.42, minTier: 0 },
        { img: hillLayer(W, 160, 80, 12, 3, tint('#45305e'), 4.1), k: 0.18, y: 0.5, minTier: 1 },
        { img: hillLayer(W, 160, 92, 10, 4, tint('#3a4a4a'), 2.2, { n: 16, r: 6, trunk: '#2a2a2a', leaf: tint('#3f6b3a'), fruit: '#d8343f' }), k: 0.32, y: 0.55, minTier: 0 },
        { img: bambooLayer(W, 220, tint('#24402a'), tint('#3a5f3a')), k: 0.55, y: 0.25, minTier: 2, alpha: 0.85 },
        { img: hillLayer(W, 160, 110, 6, 5, tint('#2b3a2a'), 0.7, { n: 10, r: 8, trunk: '#1d1b22', leaf: tint('#2f5a2f'), fruit: '#ffb52e' }), k: 0.45, y: 0.62, minTier: 1 },
      ],
    };
  }
  BGC.set(key, BG);
  return BG;
}

export const TILE_PAL = ORCHARD;
export { shade };
