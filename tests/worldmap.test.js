import { describe, it, expect } from 'vitest';
import { buildMap, MT, walkableTile, crossing } from '../src/data/worldmap.js';

const map = buildMap();

// BFS over the tile grid with the same gates the map scene uses.
const GATE_KEY = { [MT.CHASM]: 'dash', [MT.LAVA]: 'flame', [MT.CLIFF]: 'gale', [MT.RUBBLE]: 'stone', [MT.FOG]: 'spirit' };
const ALL_KEYS = { dash: true, flame: true, gale: true, stone: true, spirit: true };
function reach({ cleared = new Set(), ...keys } = {}) {
  const blocked = new Set();
  for (const id in map.thickets) if (!cleared.has(id)) for (const [x, y] of map.thickets[id]) blocked.add(y * map.w + x);
  const pass = (x, y) => {
    if (x < 0 || y < 0 || x >= map.w || y >= map.h) return false;
    const t = map.tiles[y * map.w + x];
    if (GATE_KEY[t]) return !!keys[GATE_KEY[t]] && crossing(t, x, y);
    if (t === MT.SPIRITTREE) return !!keys.spirit;
    return walkableTile(t) && !blocked.has(y * map.w + x);
  };
  const seen = new Uint8Array(map.w * map.h);
  const q = [map.start[1] * map.w + map.start[0]];
  seen[q[0]] = 1;
  for (let i = 0; i < q.length; i++) {
    const c = q[i], x = c % map.w, y = (c / map.w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = (y + dy) * map.w + x + dx;
      if (!seen[n] && pass(x + dx, y + dy)) { seen[n] = 1; q.push(n); }
    }
  }
  const near = (tx, ty) => {
    for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 2; dx++) if (seen[(ty + dy) * map.w + tx + dx]) return true;
    return false;
  };
  return { seen, near };
}

describe('world map', () => {
  it('is deterministic', () => {
    expect(Array.from(buildMap().tiles)).toEqual(Array.from(map.tiles));
  });
  it('the start, village doors and 1-1 are reachable on a new save', () => {
    const r = reach();
    expect(r.seen[map.start[1] * map.w + map.start[0]]).toBe(1);
    for (const b of map.buildings) expect(r.near(b.door[0], b.door[1]), b.id).toBe(true);
    expect(r.near(map.nodes['1-1'].x, map.nodes['1-1'].y)).toBe(true);
  });
  it('each thicket blocks the next node until its level is cleared', () => {
    const order = map.order;
    const cleared = new Set();
    for (let i = 0; i < 15; i++) {
      const next = order[i + 1];
      if (!next || !next.startsWith('1-')) break;
      const nx = map.nodes[next];
      expect(reach({ cleared }).near(nx.x, nx.y), next + ' before ' + order[i]).toBe(false);
      cleared.add(order[i]);
      expect(reach({ cleared }).near(nx.x, nx.y), next + ' after ' + order[i]).toBe(true);
    }
  });
  it('the chasm needs the Dash-Slice and the lava lake needs the Flame Guard', () => {
    const all = new Set(map.order);
    const n21 = map.nodes['2-1'], n31 = map.nodes['3-1'];
    expect(reach({ cleared: all }).near(n21.x, n21.y)).toBe(false);
    expect(reach({ cleared: all, dash: true }).near(n21.x, n21.y)).toBe(true);
    expect(reach({ cleared: all, dash: true }).near(n31.x, n31.y)).toBe(false);
    expect(reach({ cleared: all, dash: true, flame: true }).near(n31.x, n31.y)).toBe(true);
  });
  it('the cliffs need the Gale Sheath, the rockfall the Stonebreaker, the fog the Spirit Charm', () => {
    const all = new Set(map.order);
    const k3 = { cleared: all, dash: true, flame: true };
    const at = (id, opts) => reach(opts).near(map.nodes[id].x, map.nodes[id].y);
    expect(at('4-1', k3)).toBe(false);
    expect(at('4-1', { ...k3, gale: true })).toBe(true);
    expect(at('5-1', { ...k3, gale: true })).toBe(false);
    expect(at('5-1', { ...k3, gale: true, stone: true })).toBe(true);
    expect(at('6-1', { ...k3, gale: true, stone: true })).toBe(false);
    expect(at('6-1', { cleared: all, ...ALL_KEYS })).toBe(true);
    // gates are only crossable at the road
    expect(crossing(MT.CLIFF, 87, 60)).toBe(false);
    expect(crossing(MT.RUBBLE, 60, 79)).toBe(false);
    expect(crossing(MT.FOG, 60, 106)).toBe(false);
  });
  it('thickets gate every road in Acts 2-6 too', () => {
    const order = map.order;
    const cleared = new Set(order.slice(0, order.indexOf('2-1')));
    for (let i = order.indexOf('2-1'); i < order.length - 1; i++) {
      const next = order[i + 1];
      if (next === 'M-1' || next === 'S-1') { cleared.add(order[i]); continue; } // a road of its own, from the fork
      const nx = map.nodes[next];
      expect(map.thickets[order[i]], order[i]).toBeTruthy();
      expect(reach({ cleared, ...ALL_KEYS }).near(nx.x, nx.y), next + ' before ' + order[i]).toBe(false);
      cleared.add(order[i]);
      expect(reach({ cleared, ...ALL_KEYS }).near(nx.x, nx.y), next + ' after ' + order[i]).toBe(true);
    }
  });
  it('spirit chests hide behind spirit trees only Spirit Sight walks through', () => {
    const all = new Set(map.order);
    const spirit = map.chests.filter((c) => c.tier === 'spirit');
    expect(spirit.length).toBe(3);
    expect(spirit.some((c) => c.item === 'sun_kabuto')).toBe(true);
    const blind = reach({ cleared: all, dash: true, flame: true, gale: true, stone: true });
    // the 6-x region needs the charm anyway, so test the two outside it without it
    for (const c of spirit.filter((c) => c.act < 6)) expect(blind.near(c.x, c.y), c.id).toBe(false);
    const sight = reach({ cleared: all, ...ALL_KEYS });
    for (const c of spirit) expect(sight.near(c.x, c.y), c.id).toBe(true);
  });
  it('every map chest and basket is reachable once everything is open', () => {
    const r = reach({ cleared: new Set(map.order), ...ALL_KEYS });
    for (const c of map.chests) expect(r.near(c.x, c.y), c.id).toBe(true);
    for (const k of map.baskets) expect(r.near(k.x, k.y), k.id).toBe(true);
    for (const id of map.order) expect(r.near(map.nodes[id].x, map.nodes[id].y), id).toBe(true);
  });
});
