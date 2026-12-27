// Tile map + builder. Tiles are 16px. Left/right edges are walls, the bottom is
// open (pits), the top is open sky.
export const TS = 16;
export const T = {
  EMPTY: 0, GROUND: 1, STONE: 2, BARK: 3, ONEWAY: 4, VINE: 5, CRUMBLE: 6, SPRING: 7, GATE: 8,
  CRACKED: 9, // breakable wall: slash it (secrets)
  LAVA: 10, // hurts unless Flame Guard is equipped (Act 3, revisits)
  ICE: 11, // frozen water: solid for a while, slippery
  WATER: 12, // shallow water; frost freezes it, shock chains through it
  DRYGRASS: 13, // decor that fire burns away
  BAMBOOWALL: 14, // solid barrier that fire burns away
  CONVL: 15, CONVR: 16, // magma flows / conveyors (solid, push the player)
  CHASM: 17, // marks a dash-slice gap (empty, drawn as a dark rift edge)
  GEYSER: 18, // vent tile (solid); the world fires heat jets from it
  SINK: 19, // sinking basalt on lava (solid; sinks while stood on)
  COLLAPSE: 20, // collapsing cave floor (solid until stood on)
  BLIGHT: 21, // blight fog (decor; drains HP unless resisted)
  UPDRAFT: 22, // rising wind column (Act 4): lifts you with the Gale Sheath
  ROCK: 23, // rockfall (Act 5): solid; slashes break it with the Stonebreaker
  SPIRIT: 24, // spirit bridge (Act 6): a platform only with the Spirit Charm; phases in and out
  ECHO: 26, // echo platform (Act 2): a platform for a while after a bell is struck
  PALISADE: 27, // wooden barricade: solid, three slashes bring it down
  ZAP: 25, // lightning platform (Act 5): a platform that blinks out on a timer
};

// Timed platforms. Lightning platforms run in groups of four columns, offset
// so neighbouring groups alternate; spirit bridges phase together.
export const ZAP_T = { period: 240, warn: 165, off: 200 };
export function zapState(frame, tx) {
  const t = (frame + Math.floor(tx / 4) * 80) % ZAP_T.period;
  return t < ZAP_T.warn ? 'on' : t < ZAP_T.off ? 'warn' : 'off';
}
export const SPIRIT_T = { period: 330, warn: 240, off: 285 };
export function spiritState(frame) {
  const t = frame % SPIRIT_T.period;
  return t < SPIRIT_T.warn ? 'on' : t < SPIRIT_T.off ? 'warn' : 'off';
}
const SOLID = new Uint8Array(32);
for (const t of [T.GROUND, T.STONE, T.BARK, T.CRUMBLE, T.SPRING, T.GATE, T.CRACKED, T.ICE, T.BAMBOOWALL, T.CONVL, T.CONVR, T.GEYSER, T.SINK, T.COLLAPSE, T.ROCK, T.PALISADE]) SOLID[t] = 1;
export const isSolidTile = (t) => SOLID[t] === 1;

export class Level {
  constructor(data) {
    this.w = data.w;
    this.h = data.h;
    this.tiles = Uint8Array.from(data.tiles);
    this.spawns = data.spawns.map((s) => ({ ...s }));
    this.signs = (data.signs || []).map((s) => ({ ...s }));
    this.meta = { ...(data.meta || {}) };
    this.pxW = this.w * TS;
    this.pxH = this.h * TS;
    this.version = 0; // bumps when tiles change (renderer re-bakes dynamic tiles)
    this.frame = 0; // the world's frame (timed platforms)
    this.echoUntil = -1; // echo platforms hold until this frame
    this.spiritOn = false; // spirit bridges are solid (Spirit Charm + phase)
  }
  // Tiles that act as one-way platforms right now.
  plat(t, tx) {
    return t === T.ONEWAY || (t === T.ECHO && this.frame < this.echoUntil) || (t === T.SPIRIT && this.spiritOn) || (t === T.ZAP && zapState(this.frame, tx) !== 'off');
  }
  tile(tx, ty) {
    if (tx < 0 || tx >= this.w) return T.STONE;
    // a shut gate has no top to leap over
    if (ty < 0) return this.tiles[tx] === T.GATE ? T.GATE : T.EMPTY;
    if (ty >= this.h) return T.EMPTY;
    return this.tiles[ty * this.w + tx];
  }
  set(tx, ty, t) {
    if (tx < 0 || tx >= this.w || ty < 0 || ty >= this.h) return;
    this.tiles[ty * this.w + tx] = t;
    this.version++;
  }
  solid(tx, ty) { return SOLID[this.tile(tx, ty)] === 1; }
  solidAt(px, py) { return this.solid(Math.floor(px / TS), Math.floor(py / TS)); }
  tileAt(px, py) { return this.tile(Math.floor(px / TS), Math.floor(py / TS)); }
}

export class LevelBuilder {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.tiles = new Uint8Array(w * h);
    this.spawns = [];
    this.signs = [];
    this.meta = {};
  }
  fill(x, y, w, h, t) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      if (i >= 0 && i < this.w && j >= 0 && j < this.h) this.tiles[j * this.w + i] = t;
    }
    return this;
  }
  ground(x, w, top, t = T.GROUND) { return this.fill(x, top, w, this.h - top, t); }
  clear(x, y, w, h) { return this.fill(x, y, w, h, T.EMPTY); }
  pit(x, w) { return this.fill(x, 0, w, this.h, T.EMPTY); }
  stone(x, y, w, h) { return this.fill(x, y, w, h, T.STONE); }
  platform(x, y, w) { return this.fill(x, y, w, 1, T.ONEWAY); }
  bark(x, y, h) { return this.fill(x, y, 1, h, T.BARK); }
  vine(x, y, h) { return this.fill(x, y, 1, h, T.VINE); }
  crumble(x, y, w) { return this.fill(x, y, w, 1, T.CRUMBLE); }
  spring(x, y, w = 1) { return this.fill(x, y, w, 1, T.SPRING); }
  cracked(x, y, w, h) { return this.fill(x, y, w, h, T.CRACKED); }
  spawn(type, x, y, extra = {}) { this.spawns.push({ type, x, y, ...extra }); return this; }
  coins(x, y, n = 1, dx = 1) { for (let i = 0; i < n; i++) this.spawn('coin', x + i * dx, y); return this; }
  sign(x, y, kb, touch = kb) { this.signs.push({ x, y, kb, touch }); return this; }
  build() {
    return { w: this.w, h: this.h, tiles: Array.from(this.tiles), spawns: this.spawns, signs: this.signs, meta: this.meta };
  }
  // Debug helper: ASCII dump.
  ascii() {
    const ch = { 0: '.', 1: '#', 2: 'S', 3: 'B', 4: '=', 5: 'v', 6: 'C', 7: 'T', 8: 'G', 9: 'K', 10: 'L', 11: 'I', 12: 'w', 13: ',', 14: 'H', 15: '<', 16: '>', 17: '_', 18: 'Y', 19: 's', 20: 'c', 21: '%', 22: '^', 23: 'R', 24: '~', 25: 'z', 26: 'e', 27: 'P' };
    const rows = [];
    for (let y = 0; y < this.h; y++) {
      let r = '';
      for (let x = 0; x < this.w; x++) r += ch[this.tiles[y * this.w + x]];
      rows.push(r.split(''));
    }
    for (const s of this.spawns) if (rows[s.y] && rows[s.y][s.x] != null) rows[s.y][s.x] = s.type[0].toUpperCase();
    return rows.map((r) => r.join('')).join('\n');
  }
}
