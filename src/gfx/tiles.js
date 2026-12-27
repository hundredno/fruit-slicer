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
// Act 4: Frost Peaks (snow over blue-grey rock)
const FROST = {
  ...ORCHARD,
  grass: '#e8f4ff', grassD: '#a8c8e0', grassL: '#ffffff',
  dirt: '#5a6a80', dirtD: '#3e4a5e', dirtL: '#7a8aa0',
  stone: '#7a8aa0', stoneD: '#56647a', stoneL: '#a8b8cc',
  bark: '#5a4a44', barkD: '#3a2e2a', barkL: '#8a7a70',
  bamboo: '#a8c0d0', bambooD: '#7890a4', bambooL: '#e0f0ff',
  vine: '#6a8aa0', vineL: '#bfe0f0',
};
// Act 5: Storm Coast (wet slate, sea grass)
const STORM = {
  ...ORCHARD,
  grass: '#4a8a6a', grassD: '#2e5e48', grassL: '#8ad0a8',
  dirt: '#3e4652', dirtD: '#2a303a', dirtL: '#5a6472',
  stone: '#525c6a', stoneD: '#363e4a', stoneL: '#7a8696',
  bark: '#4a3a30', barkD: '#2e241e', barkL: '#7a6450',
  bamboo: '#8a7a5a', bambooD: '#5a4e38', bambooL: '#c0b088',
  vine: '#3a7a5a', vineL: '#7ac0a0',
};
// Act 6: Rotten Grove (bruised soil, sickly moss)
const GROVE = {
  ...ORCHARD,
  grass: '#5a6a3a', grassD: '#3a4626', grassL: '#9aa860',
  dirt: '#3e2a3a', dirtD: '#2a1a28', dirtL: '#5a3e54',
  stone: '#4e4456', stoneD: '#342c3c', stoneL: '#6e6276',
  bark: '#3e2e2a', barkD: '#261a18', barkL: '#6a524a',
  bamboo: '#6a6a4a', bambooD: '#44442e', bambooL: '#9a9a6a',
  vine: '#5a4a6a', vineL: '#9b6bd6',
};
const BIOMES = { orchard: ORCHARD, caverns: CAVERNS, molten: MOLTEN, frost: FROST, storm: STORM, grove: GROVE };
// Accent colour for flowers on exposed ground, per biome.
const ACCENT = { caverns: '#7fe0ff', molten: '#ff8a2a', frost: '#bfe9ff', storm: '#ffe95c', grove: '#9b6bd6' };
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

// Rockfall: heaped boulders with a pale crack line (Stonebreaker breaks it).
function tileRock(v) {
  const pb = new PixelBuf(TS, TS);
  pb.rect(0, 0, TS, TS, '#5a5048');
  for (let k = 0; k < 4; k++) {
    const cx = 3 + ((k * 7 + v * 5) % 11), cy = 3 + ((k * 5 + v * 3) % 11), r = 3 + ((k + v) % 3);
    pb.ellipse(cx, cy, r, r - 1, (x, y, dx, dy) => (dy < -0.3 ? '#8a7e70' : dy > 0.4 ? '#3a322c' : '#6e6258'));
  }
  pb.line(2, 2 + v, 7, 6, '#c9b89a');
  pb.line(9, 9, 13, 12 - v, '#c9b89a');
  pb.rect(0, 0, TS, 1, '#9a8e7e');
  return pb.toCanvas();
}
// Updraft: drifting streaks of air, animated in 4 frames.
function tileUpdraft(f) {
  const pb = new PixelBuf(TS, TS);
  for (let k = 0; k < 4; k++) {
    const x = 1 + k * 4 + (k % 2);
    const y0 = (TS - ((f * 4 + k * 7) % TS)) % TS;
    for (let i = 0; i < 4; i++) pb.set(x, (y0 + i) % TS, i === 0 ? '#ffffff' : '#d8f4ff');
  }
  return pb.toCanvas();
}
// Spirit bridge: a pale ghostly plank. a: 'on' | 'warn' | 'off'
function tileSpirit(state) {
  const pb = new PixelBuf(TS, 6);
  const body = state === 'off' ? null : state === 'warn' ? '#7ab0d0' : '#bfefff';
  if (body) {
    pb.rect(0, 1, TS, 4, body);
    pb.rect(0, 0, TS, 1, '#ffffff');
    pb.rect(0, 5, TS, 1, '#5a8ab0');
    for (let x = 2; x < TS; x += 5) pb.set(x, 2, '#ffffff');
  } else {
    for (let x = 0; x < TS; x += 3) pb.set(x, 0, '#7ab0d0');
  }
  return pb.toCanvas();
}
// Lightning platform: charged metal, crackling when about to vanish.
function tileZap(state) {
  const pb = new PixelBuf(TS, 6);
  if (state === 'off') {
    for (let x = 1; x < TS; x += 4) pb.set(x, 1, '#5a6a8a');
    return pb.toCanvas();
  }
  pb.rect(0, 0, TS, 6, state === 'warn' ? '#6a6a5a' : '#3a4a6a');
  pb.rect(0, 0, TS, 1, state === 'warn' ? '#fff3a0' : '#ffe95c');
  pb.rect(0, 5, TS, 1, '#1a2238');
  for (let x = 3; x < TS; x += 6) pb.rect(x, 2, 2, 2, state === 'warn' ? '#ffffff' : '#9fd0ff');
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
    rock: [0, 1, 2].map(tileRock),
    updraft: [0, 1, 2, 3].map(tileUpdraft),
    spirit: { on: tileSpirit('on'), warn: tileSpirit('warn'), off: tileSpirit('off') },
    zap: { on: tileZap('on'), warn: tileZap('warn'), off: tileZap('off') },
  };
  return SP;
}

// Static tiles are drawn in strips, each baked the first time it comes near the
// screen (one ahead per frame) and dropped again far behind, so a long level
// loads as fast as a short one and takes no more memory.
const STRIP = 256, KEEP = 4;
export function bakeLevel(level, biome = 'orchard', after = null) {
  const sp = setBiome(biome);
  const n = Math.ceil(level.pxW / STRIP);
  const strips = new Map();
  const get = (i) => {
    let c = strips.get(i);
    if (!c) {
      c = bakeStrip(level, biome, sp, i);
      if (after) after(c);
      strips.set(i, c);
    }
    return c;
  };
  return {
    STRIP, n, strips, get,
    // called once a frame with the strips on screen
    tend(i0, i1) {
      for (const i of [i1 + 1, i0 - 1]) if (i >= 0 && i < n && !strips.has(i)) { get(i); break; }
      if (strips.size > i1 - i0 + 1 + KEEP * 2) for (const i of strips.keys()) if (i < i0 - KEEP || i > i1 + KEEP) strips.delete(i);
    },
  };
}
function bakeStrip(level, biome, sp, i) {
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
        else if (biome === 'frost') g.fillStyle = '#a8c8e0';
        g.fillRect((tx - tx0) * TS + 3, ty * TS - 2, 1, 2);
        g.fillRect((tx - tx0) * TS + 5, ty * TS - 3, 1, 3);
        g.fillRect((tx - tx0) * TS + 7, ty * TS - 2, 1, 2);
      }
      if (t === T.GROUND && level.tile(tx, ty - 1) === T.EMPTY && v === 4) {
        g.fillStyle = ACCENT[biome] || '#f29ac0';
        g.fillRect((tx - tx0) * TS + 10, ty * TS - 2, 2, 2);
        g.fillStyle = PAL.grassD;
        g.fillRect((tx - tx0) * TS + 10, ty * TS, 2, 1);
      }
    }
  }
  return c;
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
  sky.stops = stops;
  return sky;
}

// Retro sky: the gradient reduced to a few colour bands, blended with a 4x4
// ordered (Bayer) dither, baked at the exact view size so every dot is one
// game pixel. Rebuilt only when the view size or biome changes.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function gradAt(stops, t) {
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
  const [k0, c0] = stops[i], [k1, c1] = stops[i + 1];
  const f = k1 > k0 ? Math.max(0, Math.min(1, (t - k0) / (k1 - k0))) : 0;
  const a = hexRgb(c0), b = hexRgb(c1);
  return a.map((v, j) => Math.round(v + (b[j] - v) * f));
}
const SKYC = new Map();
export function ditherSky(sky, vw, vh) {
  const stops = sky.stops;
  if (!stops) return null;
  const key = stops.map((s) => s.join()).join('|') + '@' + vw + 'x' + vh;
  let c = SKYC.get(key);
  if (c) return c;
  const bands = Math.max(6, Math.min(12, Math.round(vh / 26)));
  const pal = [];
  for (let i = 0; i < bands; i++) pal.push(gradAt(stops, i / (bands - 1)));
  c = makeCanvas(vw, vh);
  const g = ctx2d(c);
  const img = g.createImageData(vw, vh);
  const d = img.data;
  for (let y = 0; y < vh; y++) {
    const f = (y / Math.max(1, vh - 1)) * (bands - 1);
    const i0 = Math.min(bands - 2, Math.floor(f));
    const frac = f - i0;
    const A = pal[i0], B = pal[i0 + 1];
    for (let x = 0; x < vw; x++) {
      const P = frac > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? B : A;
      const o = (y * vw + x) * 4;
      d[o] = P[0];
      d[o + 1] = P[1];
      d[o + 2] = P[2];
      d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  if (SKYC.size > 4) SKYC.delete(SKYC.keys().next().value);
  SKYC.set(key, c);
  return c;
}
export function drawSky(g, sky, vw, vh) {
  const d = ditherSky(sky, vw, vh);
  if (d) g.drawImage(d, 0, 0);
  else g.drawImage(sky, 0, 0, 1, 256, 0, 0, vw, vh);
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

// Snow-capped peaks.
function peakLayer(w, h, base, amp, color, snow, seed) {
  const c = makeCanvas(w, h);
  const g = ctx2d(c);
  const n = 6;
  const top = new Array(w).fill(h);
  for (let i = 0; i <= n; i++) {
    const px = Math.floor(((i + hash(i, seed) * 0.6) / n) * w);
    const ph = base - amp * (0.5 + hash(seed, i) * 0.5);
    const half = 30 + hash(i + 2, seed) * 40;
    for (let x = Math.floor(px - half); x < px + half; x++) {
      const xx = ((x % w) + w) % w;
      const y = Math.round(ph + Math.abs(x - px) * (amp / half) * 1.3);
      if (y < top[xx]) top[xx] = y;
    }
  }
  for (let x = 0; x < w; x++) {
    const y = Math.min(top[x], h - 1);
    g.fillStyle = color;
    g.fillRect(x, y, 1, h - y);
    g.fillStyle = snow;
    const cap = 3 + Math.floor(hash(x >> 2, seed) * 5);
    if (y < base - amp * 0.25) g.fillRect(x, y, 1, cap);
  }
  return c;
}
// Rolling sea with white crests.
function seaLayer(w, h, color, crest) {
  const c = makeCanvas(w, h);
  const g = ctx2d(c);
  g.fillStyle = color;
  g.fillRect(0, 10, w, h - 10);
  g.fillStyle = crest;
  for (let row = 0; row < 5; row++) for (let x = 0; x < w; x += 2) if (Math.sin(x * 0.07 + row * 1.7) > 0.6) g.fillRect(x, 12 + row * 9 + Math.round(Math.sin(x * 0.11 + row) * 2), 2, 1);
  return c;
}
// Gnarled dead trees.
function deadTreeLayer(w, h, color, seed) {
  const c = makeCanvas(w, h);
  const g = ctx2d(c);
  g.fillStyle = color;
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(((i + 0.5) / 9) * w + (hash(i, seed) - 0.5) * 30);
    const th = 90 + Math.floor(hash(seed, i) * 90);
    for (let y = 0; y < th; y++) {
      const ww = Math.max(2, Math.round(7 - (y / th) * 5));
      g.fillRect(x - (ww >> 1) + Math.round(Math.sin(y * 0.05 + i) * 3), h - y, ww, 1);
    }
    for (let b = 0; b < 4; b++) {
      const by = h - th * (0.45 + b * 0.13), dir = b % 2 ? 1 : -1, len = 14 + hash(b, i) * 16;
      for (let k = 0; k < len; k++) g.fillRect(Math.round(x + dir * k), Math.round(by - k * 0.6 - Math.abs(Math.sin(k * 0.3)) * 2), 2, 1);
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
  } else if (biome === 'frost') {
    const tint = (c) => (dusk ? shade(c, -0.3) : c);
    BG = {
      sky: dusk ? skyGrad([[0, '#0a1030'], [0.5, '#2a3a6a'], [0.85, '#7a6aa8'], [1, '#d8a8c8']]) : skyGrad([[0, '#3a5a9a'], [0.5, '#7aa8d8'], [0.85, '#c8e0f4'], [1, '#f4fbff']]),
      sun: dusk ? '#e8d8f0' : '#fff8e0',
      layers: [
        { img: peakLayer(W, 170, 60, 50, tint('#8aa8c8'), tint('#f4fbff'), 1.1), k: 0.06, y: 0.34, minTier: 0 },
        { img: peakLayer(W, 160, 80, 34, tint('#6a88aa'), tint('#e0f0ff'), 3.7), k: 0.16, y: 0.46, minTier: 1 },
        { img: hillLayer(W, 160, 96, 10, 4, tint('#4a6080'), 2.6, { n: 12, r: 5, trunk: '#2a3040', leaf: tint('#3a5a6a'), fruit: '#ffffff' }), k: 0.34, y: 0.58, minTier: 0 },
        { img: hillLayer(W, 160, 112, 6, 5, tint('#3a4a66'), 0.5), k: 0.48, y: 0.64, minTier: 1 },
      ],
    };
  } else if (biome === 'storm') {
    BG = {
      sky: skyGrad([[0, '#0e121e'], [0.45, '#2a3346'], [0.8, '#4a5466'], [1, '#6a7484']]),
      sun: null,
      layers: [
        { img: smokeLayer(W, 140, 'rgba(20,24,36,0.85)'), k: 0.05, y: 0.02, minTier: 0, top: true },
        { img: hillLayer(W, 160, 70, 26, 2, '#1e2634', 1.9), k: 0.1, y: 0.4, minTier: 0 },
        { img: seaLayer(W, 120, '#1a2a3a', '#3a5a6a'), k: 0.2, y: 0.62, minTier: 1 },
        { img: hillLayer(W, 160, 100, 12, 4, '#141a26', 3.1, { n: 8, r: 4, trunk: '#0e1018', leaf: '#1e3a30', fruit: '#ffe95c' }), k: 0.4, y: 0.6, minTier: 0 },
      ],
    };
  } else if (biome === 'grove') {
    BG = {
      sky: skyGrad([[0, '#0e0814'], [0.5, '#2a1a30'], [0.85, '#4a3048'], [1, '#6a4a5a']]),
      sun: '#8a5a7a',
      layers: [
        { img: hillLayer(W, 160, 64, 20, 2, '#1e1424', 2.8), k: 0.07, y: 0.38, minTier: 0 },
        { img: deadTreeLayer(W, 200, '#24182a', 4.4), k: 0.16, y: 0.3, minTier: 1 },
        { img: smokeLayer(W, 140, 'rgba(90,60,120,0.35)'), k: 0.12, y: 0.4, minTier: 2, alpha: 0.6 },
        { img: hillLayer(W, 160, 98, 10, 4, '#160e1a', 1.4, { n: 10, r: 5, trunk: '#0e0810', leaf: '#2a2034', fruit: '#9b6bd6' }), k: 0.38, y: 0.6, minTier: 0 },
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
