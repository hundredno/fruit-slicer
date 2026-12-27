// Seeded level generator (plan 3.10.3, reworked for M9): every level has an
// identity card (data/levelCards.js) with a shape, a signature set piece, a
// small kit of blocks and a look. The generator walks along the shape's height
// line, picking kit blocks that keep to it, and puts the signature, shrines
// and two secrets at fixed places, then the boss arena.
// A level always uses the same seed, so its layout (and secrets) never change.
import { LevelBuilder, T } from './level.js';
import { Rng } from '../../core/rng.js';
import { levelTuning, shrineCount, levelIndex, actProgress } from '../../data/campaign.js';
import { BLOCKS } from '../../data/acts/blocks.js';
import { SIGNATURES } from '../../data/acts/signatures.js';

export const LEVEL_H = 22;
const TOP = 7, FLOOR = 5; // rows kept free above the highest and below the lowest ground
export const SKY = 9; // more of it on the mace's road: a leap is nine blocks high

export class ChunkCtx {
  constructor(def, act, rng, b) {
    this.def = def;
    this.act = act;
    this.rng = rng;
    this.b = b;
    this.x = 0;
    this.g = 15;
    this.top = TOP + (def.sky || 0);
    // blocks grow through an act on a scale of 1 to 10, however many levels it has
    this.n = Math.round(1 + actProgress(act.n, def.n) * 9);
    this.index = levelIndex(act.n, def.n);
    this.secretN = 0;
    this.foes = 0;
    this.sigN = 0;
    this.missed = false; // a block that didn't fit and turned into another
    this.introduced = new Set(def.introduce || []);
    this.signed = new Set();
  }
  get H() { return this.b.h; }
  // Can the ground move by dg rows and stay in a playable band?
  fits(dg) {
    const g = this.g + dg;
    const ok = g >= this.top && g <= this.b.h - FLOOR;
    if (!ok) this.missed = true;
    return ok;
  }
  // Make room for a piece that rises `up` rows and digs `down`: plain steps
  // take the road to where it fits.
  reach(up = 0, down = 0) {
    while (this.g - up < this.top) this.step(2);
    while (this.g + down > this.b.h - FLOOR) this.step(-2);
  }
  step(dg) {
    this.ground(this.x, 4, this.g);
    this.x += 4;
    this.g += dg;
  }
  flat(w, g = this.g) {
    this.ground(this.x, w, g);
    this.x += w;
  }
  ground(x, w, g) { this.b.ground(x, w, g, this.act.groundTile || 1); }
  tiles(x, row, w, t, h = 1) { this.b.fill(x, row, w, h, t); }
  deco(kind, x, row, extra = {}) { this.b.spawn('decor', x, row, { kind, ...extra }); }
  pickType() {
    const pool = this.def.pool;
    return this.rng.weighted(Object.entries(pool));
  }
  // Up to n different fruit from this level's pool (mixed groups).
  mix(n) {
    const left = Object.entries(this.def.pool);
    const out = [];
    while (out.length < n && left.length) {
      const t = this.rng.weighted(left);
      left.splice(left.findIndex(([k]) => k === t), 1);
      out.push(t);
    }
    while (out.length < n) out.push(this.pickType());
    return out;
  }
  // Spawn a fruit standing on row `ground` (feet on that row's top).
  foe(x, ground = this.g, type = null) {
    const t = type || this.pickType();
    const extra = {};
    const d = this.def;
    if (d.tune.elite && this.rng.chance(d.tune.elite)) extra.mods = [this.rng.pick(['swift', 'armoured', 'spiked', 'regen', 'golden'])];
    if (this.rng.chance(d.glow ?? 0.07)) extra.glowing = true;
    this.b.spawn(t, x, ground - 1, extra);
    this.foes++;
    return t;
  }
  has(type) { return !!this.def.pool[type]; }
  // A tutorial sign the first time this element shows up in the act.
  intro(key, x, kb, touch = kb) {
    if (!this.introduced.has(key) || this.signed.has(key)) return;
    this.signed.add(key);
    this.b.sign(x, this.g - 1, kb, touch);
  }
  chest(x, row, tier = 'wood') {
    const id = 's' + ++this.secretN;
    this.b.spawn('chest', x, row, { id, tier });
  }
  // A revisit cache: needs a key part from a later act. Not part of the
  // "all secrets" star, so a first run can still earn three stars.
  cache(x, row, needs) {
    this.revisitN = (this.revisitN || 0) + 1;
    this.b.spawn('chest', x, row, { id: 'r' + this.revisitN, tier: 'gold', revisit: needs });
  }
  count(base) {
    // fruit per combat chunk grows through the act and through the campaign
    return Math.max(1, Math.round(base + (this.n - 1) * 0.14 + this.index * 0.012 + this.rng.range(-0.4, 0.6)));
  }
}

// ---------- shapes ----------
// line(t) gives the ground row to aim for at 0..1 of the way; h is the level's height.
export function shapeOf(def) {
  if (def.rise) return tall(def);
  const N = def.length;
  const wave = (def.seed % 7) / 7;
  switch (def.shape) {
    case 'climb': { const rise = Math.min(30, 8 + Math.round(N * 0.8)), h = rise + TOP + FLOOR + 1; return { h, line: (t) => h - FLOOR - rise * t }; }
    case 'descent': { const rise = Math.min(30, 8 + Math.round(N * 0.8)), h = rise + TOP + FLOOR + 1; return { h, line: (t) => TOP + 1 + rise * t }; }
    case 'valley': { const deep = 10 + Math.round(N * 0.3), h = deep + TOP + FLOOR + 1; return { h, line: (t) => TOP + 1 + deep * Math.sin(Math.PI * Math.min(1, t * 1.04)) }; }
    case 'peaks': { const k = N < 20 ? 2 : 3, h = 26; return { h, line: (t) => h - FLOOR - 13 * Math.sin(Math.PI * k * t) ** 2 }; }
    case 'lanes': return { h: LEVEL_H, line: (t) => 14.5 + Math.sin((t + wave) * 9) };
    case 'islands': return { h: 24, line: (t) => 14 + 2 * Math.sin((t + wave) * 11) };
    case 'tunnel': return { h: 24, line: (t) => 15 + 3 * Math.sin((t + wave) * 8) };
    default: return { h: LEVEL_H, line: (t) => 14 + 1.6 * Math.sin((t + wave) * 7) };
  }
}
// The mace's road (M11): up to 60 blocks from the lowest ground to the highest.
function tall({ shape, rise, sky = SKY, seed }) {
  const h = rise + TOP + FLOOR + 1 + sky, low = h - FLOOR, high = TOP + sky + 1, wave = (seed % 7) / 7;
  const line = {
    climb: (t) => low - (low - high) * t,
    descent: (t) => high + (low - high) * t,
    valley: (t) => high + (low - high) * Math.sin(Math.PI * Math.min(1, t * 1.04)),
    peaks: (t) => low - (low - high) * Math.sin(Math.PI * 2 * t) ** 2,
  }[shape] || ((t) => (low + high) / 2 + Math.sin((t + wave) * 9) * (low - high) * 0.5);
  return { h, line };
}
const STEADY = new Set(['shrine', 'secretWall', 'secretHigh', 'secretShaft', 'secretUpdraft', 'secretRock', 'secretSpirit', 'secretRift', 'secretVent', 'secretVault', 'merchant', 'rival', 'rivalAhead']);
export const STRUCTURE = STEADY; // blocks every level shares, not part of a kit

export function generateLevel(def0, act) {
  const tune = levelTuning(act.n, def0.n, String(def0.id)[0]);
  const def = { ...def0, length: tune.length + (def0.more || 0), tune };
  const rng = new Rng(def.seed);
  const shape = shapeOf(def);
  const b = new LevelBuilder(def.length * 44 + 160, shape.h);
  const c = new ChunkCtx(def, act, rng, b);
  const CH = { ...BLOCKS, ...SIGNATURES, ...act.chunks };
  c.g = Math.round(shape.line(0));
  CH.start(c);
  const N = def.length;
  const slots = fixedSlots(def);
  const park = new Set(act.parkour);
  const used = new Set();
  const seq = [], chunkX = [], spans = [];
  let parks = 0;
  for (let i = 0; i < N; i++) {
    const id = slots[i] || pickBlock({ c, CH, def, act, rng, park, used, parks, i, N, prev: seq[i - 1], target: shape.line((i + 1) / N) });
    const fn = CH[id];
    if (!fn) throw new Error('unknown chunk ' + id);
    if (park.has(id) || BLOCKS[id]?.park) parks++;
    used.add(id);
    const x0 = c.x, g0 = c.g;
    chunkX.push(x0);
    seq.push(id);
    fn(c);
    if (id === def.sig) c.sigN++;
    spans.push({ id, x0, x1: c.x, g0, g1: c.g });
    // islands: open air (or sea, or lava) between one piece of land and the next
    if (def.shape === 'islands' && i < N - 1 && !STEADY.has(id)) c.x += rng.chance(0.3 + c.n * 0.03) ? 3 : 2;
  }
  const end = c.x;
  if (def.shape === 'lanes') upperRoad(c, spans);
  if (def.shape === 'tunnel') ceiling(c, end);
  if (def.shape === 'islands') undercut(c, end, act);
  (CH[def.arena || 'arena'])(c, def);
  // crop to the used width
  const W = c.x, H = b.h;
  const out = new LevelBuilder(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out.tiles[y * W + x] = b.tiles[y * b.w + x];
  out.spawns = b.spawns.filter((s) => s.x < W);
  out.signs = b.signs;
  out.meta = {
    ...b.meta, id: def.id, name: def.name, act: act.n, path: act.path || null, n: def.n, secrets: c.secretN, revisit: c.revisitN || 0, biome: def.biome || act.biome, music: def.music || act.music,
    seq, chunkX, dusk: !!def.dusk, look: def.look || null, shape: def.shape, sig: def.sig, tune,
  };
  if (act.finish) act.finish(out, def, spans, end);
  return out;
}

// Shrines, secrets, the signature and story moments sit at fixed fractions;
// new elements come in early. Everything else is null and picked on the way.
export function fixedSlots(def) {
  const N = def.length;
  const slots = new Array(N).fill(null);
  const put = (frac, id) => {
    const want = Math.max(0, Math.min(N - 1, Math.round(frac * (N - 1))));
    for (let d = 0; d < N; d++) for (const i of [want + d, want - d]) if (i >= 0 && i < N && !slots[i]) { slots[i] = id; return; }
  };
  const shrines = shrineCount(N);
  for (let k = 1; k <= shrines; k++) put(k / (shrines + 1), 'shrine');
  if (def.sig) for (const f of N >= 20 ? [0.4, 0.86] : [0.62]) put(f, def.sig);
  for (const [frac, id] of def.setPieces || []) put(frac, id);
  (def.secretKinds || ['secretWall', 'secretHigh']).forEach((id, k) => put(0.28 + k * 0.42, id));
  if (def.revisit) put(0.55, def.revisit);
  (def.introChunks || []).forEach((id, k) => {
    let i = 1 + k;
    while (slots[i] && i < N - 1) i++;
    if (!slots[i]) slots[i] = id;
  });
  return slots;
}

// Try a block on a scratch strip: how far does it move the ground, and did it fit?
function dryRun(c, fn) {
  const s = new ChunkCtx(c.def, c.act, new Rng(7), new LevelBuilder(90, c.b.h));
  s.g = c.g;
  s.sigN = c.sigN;
  fn(s);
  return { dg: s.g - c.g, ok: !s.missed };
}

function pickBlock({ c, CH, def, act, rng, park, used, parks, i, N, prev, target }) {
  const isPark = (id) => park.has(id) || !!BLOCKS[id]?.park;
  const needPark = parks < Math.ceil((i + 1) / 3) || (i % 3 === 1 && rng.chance(0.6));
  const tries = def.kit.filter((id) => id !== prev).map((id) => ({ id, ...dryRun(c, CH[id]) })).filter((q) => q.ok);
  const err = (q) => Math.abs(c.g + q.dg - target);
  const off = Math.abs(c.g - target);
  let pool = tries.filter((q) => isPark(q.id) === needPark);
  // well off the line: whatever brings us back
  if (off > 3.5 || !pool.length) pool = tries.filter((q) => err(q) < off - 1);
  if (!pool.length) pool = tries.filter((q) => err(q) <= off + 1);
  if (!pool.length) pool = tries.length ? tries : [{ id: def.kit[0], dg: 0 }];
  void N; void act;
  return rng.weighted(pool.map((q) => [q.id, (used.has(q.id) ? 1 : 4) * ((def.rise || def.fast) && def.kit.indexOf(q.id) < 5 ? 2.5 : 1) * Math.exp(-err(q) / 2.5) + 1e-4]));
}

// ---------- what a shape does to the land ----------
const empty = (b, x, y) => y >= 0 && b.tiles[y * b.w + x] === T.EMPTY;

// Two lanes: a second road overhead, with a step up and fruit of its own.
function upperRoad(c, spans) {
  const b = c.b;
  for (const s of spans) {
    if (STEADY.has(s.id) || s.g0 !== s.g1 || s.x1 - s.x0 < 12 || s.id === c.def.sig) continue;
    const row = s.g0 - 5;
    if (row < 4) continue;
    const free = (x) => [-2, -1, 0, 1].every((d) => empty(b, x, row + d));
    let run = 0;
    for (let x = s.x0 + 3; x < s.x1; x++) {
      if ((x - s.x0 - 3) % 9 >= 7 || !free(x)) { run = 0; continue; }
      b.tiles[row * b.w + x] = T.ONEWAY;
      if (++run === 4) {
        if (c.rng.chance(0.45)) c.foe(x - 1, row);
        else b.coins(x - 2, row - 1, 3);
      }
    }
    if (empty(b, s.x0 + 1, s.g0 - 3) && empty(b, s.x0 + 2, s.g0 - 3)) b.platform(s.x0 + 1, s.g0 - 3, 2);
  }
}

// Tunnel: rock overhead that follows the road, always with room to jump.
function ceiling(c, end) {
  const b = c.b;
  const top = new Array(end).fill(99);
  for (let x = 0; x < end; x++) for (let y = 0; y < b.h; y++) if (!empty(b, x, y)) { top[x] = y; break; }
  for (const s of b.spawns) if (s.x < end && s.type !== 'coin') for (let x = s.x; x < Math.min(end, s.x + (s.w || 1)); x++) top[x] = Math.min(top[x], s.y - (s.type === 'decor' ? 0 : 1));
  const ground = [];
  for (let x = 0; x < end; x++) ground[x] = b.tiles[(b.h - 1) * b.w + x] === T.GROUND;
  for (let x = 14; x < end; x++) {
    let t = 99;
    for (let k = -5; k <= 5; k++) t = Math.min(t, top[Math.max(0, Math.min(end - 1, x + k))]);
    // over a pit the roof lifts, so a long jump has room
    let pit = false;
    for (let k = -8; k <= 8 && !pit; k++) pit = !ground[Math.max(0, Math.min(end - 1, x + k))];
    const bottom = t - (pit ? 8 : 5) - ((x * 7 + (x >> 2) * 5) % 9 === 0 ? 0 : 1) + 1;
    for (let y = 0; y < bottom; y++) if (empty(b, x, y)) b.tiles[y * b.w + x] = c.act.groundTile || T.GROUND;
  }
}

// Islands: cut the land loose from the depths, thick in the middle, thin at the shores.
function undercut(c, end, act) {
  const b = c.b;
  const surf = new Array(end).fill(-1);
  for (let x = 0; x < end; x++) for (let y = 0; y < b.h; y++) if (b.tiles[y * b.w + x] === T.GROUND) { surf[x] = y; break; }
  let left = 0;
  for (let x = 0; x < end; x++) {
    left = surf[x] < 0 ? 0 : left + 1;
    let right = 0;
    while (right < 9 && x + right < end && surf[x + right] >= 0) right++;
    const from = surf[x] < 0 ? 0 : surf[x] + Math.min(8, 2 + Math.floor(Math.min(left, right) * 0.8) + ((x * 13) % 3 === 0 ? 1 : 0));
    for (let y = from; y < b.h; y++) {
      const t = b.tiles[y * b.w + x];
      if (t === T.GROUND || ((t === T.LAVA || t === T.WATER) && surf[x] < 0)) b.tiles[y * b.w + x] = T.EMPTY;
    }
  }
  const sea = c.def.sea || act.sea;
  if (sea) for (let y = b.h - 3; y < b.h; y++) for (let x = 0; x < end; x++) if (empty(b, x, y)) b.tiles[y * b.w + x] = sea;
}
