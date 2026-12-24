// Seeded level generator (plan 3.10.3): assembles handcrafted chunks along a
// difficulty curve, adds intro signs the first time an element appears, two
// secrets, a mid-level shrine and set pieces, then the boss arena.
// A level always uses the same seed, so its layout (and secrets) never change.
import { LevelBuilder } from './level.js';
import { Rng } from '../../core/rng.js';

export const LEVEL_H = 22;

export class ChunkCtx {
  constructor(def, act, rng, b) {
    this.def = def;
    this.act = act;
    this.rng = rng;
    this.b = b;
    this.x = 0;
    this.g = 15;
    this.n = def.n;
    this.secretN = 0;
    this.foes = 0;
    this.introduced = new Set(def.introduce || []);
    this.signed = new Set();
  }
  // Can the ground move by dg rows and stay in a playable band?
  fits(dg) {
    const g = this.g + dg;
    return g >= 7 && g <= 17;
  }
  flat(w, g = this.g) {
    this.b.ground(this.x, w, g, this.act.groundTile || 1);
    this.x += w;
  }
  ground(x, w, g) { this.b.ground(x, w, g, this.act.groundTile || 1); }
  pickType() {
    const pool = this.def.pool;
    return this.rng.weighted(Object.entries(pool));
  }
  // Spawn a fruit standing on row `ground` (feet on that row's top).
  foe(x, ground = this.g, type = null) {
    const t = type || this.pickType();
    const extra = {};
    const d = this.def;
    if (d.elite && this.rng.chance(d.elite)) extra.mods = [this.rng.pick(['swift', 'armoured', 'spiked', 'regen', 'golden'])];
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
    // fruit per combat chunk grows through the act and within the level
    return Math.max(1, Math.round(base + (this.n - 1) * 0.22 + this.rng.range(-0.4, 0.6)));
  }
}

export function generateLevel(def, act) {
  const rng = new Rng(def.seed);
  const b = new LevelBuilder(900, LEVEL_H);
  const c = new ChunkCtx(def, act, rng, b);
  const CH = act.chunks;
  CH.start(c);
  const seq = planSequence(def, act, rng);
  const chunkX = [];
  for (const id of seq) {
    const fn = CH[id];
    if (!fn) throw new Error('unknown chunk ' + id);
    chunkX.push(c.x);
    fn(c);
  }
  (CH[def.arena || 'arena'])(c, def);
  // crop to the used width
  const W = c.x;
  const out = new LevelBuilder(W, LEVEL_H);
  for (let y = 0; y < LEVEL_H; y++) for (let x = 0; x < W; x++) out.tiles[y * W + x] = b.tiles[y * b.w + x];
  out.spawns = b.spawns.filter((s) => s.x < W);
  out.signs = b.signs;
  out.meta = { ...b.meta, id: def.id, name: def.name, act: act.n, n: def.n, secrets: c.secretN, revisit: c.revisitN || 0, biome: act.biome, music: def.music || act.music, seq, chunkX };
  return out;
}

// Chunk order: intro chunks early, the shrine mid-way, secrets and set pieces
// at fixed fractions, the rest weighted-random with at least a third parkour
// and no immediate repeats.
export function planSequence(def, act, rng) {
  const N = def.length;
  const slots = new Array(N).fill(null);
  const put = (frac, id) => {
    let i = Math.max(0, Math.min(N - 1, Math.round(frac * (N - 1))));
    while (slots[i] && i < N - 1) i++;
    while (slots[i] && i > 0) i--;
    slots[i] = id;
  };
  put(0.5, 'shrine');
  for (const [frac, id] of def.setPieces || []) put(frac, id);
  const secretKinds = def.secretKinds || ['secretWall', 'secretHigh'];
  secretKinds.forEach((id, k) => put(0.28 + k * 0.42, id));
  if (def.revisit) put(0.6, def.revisit);
  (def.introChunks || []).forEach((id, k) => {
    let i = 1 + k;
    while (slots[i] && i < N - 1) i++;
    if (!slots[i]) slots[i] = id;
  });
  const park = def.parkour || act.parkour;
  const fight = def.combat || act.combat;
  let parkCount = slots.filter((s) => s && park.includes(s)).length;
  for (let i = 0; i < N; i++) {
    if (slots[i]) continue;
    const prev = slots[i - 1];
    const needPark = parkCount < Math.ceil(((i + 1) * N) / 3 / N) || (i % 3 === 1 && rng.chance(0.6));
    const pool = (needPark ? park : fight).filter((id) => id !== prev);
    const id = rng.pick(pool.length ? pool : fight);
    slots[i] = id;
    if (park.includes(id)) parkCount++;
  }
  return slots;
}
