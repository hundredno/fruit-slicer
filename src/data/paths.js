// The three roads after the ending (prompt_4, M10-M12): one per weapon, twenty
// levels each. Only names and rules live here; the levels themselves are in a
// file of their own that is fetched when the road is first walked.
export const PATHS = {
  katana: {
    id: 'katana', letter: 'K', weapon: 'Katana', name: 'Path of the Edge', color: '#9fd8ff', ready: true,
    desc: 'Keep both swords. The road moves by itself: stay ahead of its edge.',
    load: () => import('./acts/pathEdge.js'),
    levels: ['Moving Mist', 'Falling Bridge', 'Paper Lantern Street', 'Runaway Barge', 'Bamboo Storm', 'Burning Theatre', 'Collapsing Mine', 'Crow Forest', 'Clockwork Castle', 'The Twin Shoguns',
      'Drowned Market', 'Kite Festival', 'Mill of Blades', 'Mirror Lake', 'Thousand Gates', 'Ink-Painting Road', 'Moonlit Rooftops', 'Shattered Sky', 'Road of Echoes', 'The Mirror Ronin'],
  },
  mace: { id: 'mace', letter: 'M', weapon: 'Mace', name: 'Path of the Falling Mountain', color: '#ffb06a', ready: true,
    desc: 'Slow and heavy. The further you fall before a hit lands, the harder it is: hang above the fruit, then drop.',
    load: () => import('./acts/pathMountain.js'),
    levels: ['Quarry Leap', 'Bell Tower', 'Hanging Cliffs', 'Cloud Stairs', 'Deep Shaft', "Giant's Steps", 'Broken Pagoda', 'Sky Chains', 'Crumbling Dam', 'The Iron Durian',
      'Floating Boulders', 'Upside-down Falls', 'Hall of Pistons', "Eagle's Nest", 'Hollow Mountain', 'Stone Gardens', 'Storm Pillars', 'Falling City', 'Roof of the World', 'The Mountain King'],
  },
  spear: { id: 'spear', letter: 'S', weapon: 'Spear', name: 'Path of Lightning', color: '#ffe95c', ready: true,
    desc: 'Long reach, and the faster you run, the harder it hits. Hold slash to level it, then run them through.',
    load: () => import('./acts/pathLightning.js'),
    levels: ['Open Plain', 'Racing River', 'Pine Slalom', 'Canyon Loop', 'Storm Causeway', 'Caravan Chase', 'Glass Desert', 'Stampede Pass', 'Wall of Shields', 'The Pineapple Cavalry',
      'Salt Flats', 'Tunnel of Wind', 'Whale-back Bay', 'Rail of Sparks', 'Dune Jumps', 'Night Relay', 'Aurora Run', 'Sky Highway', 'Heart of the Storm', 'The Raiju'] },
};
export const PATH_ACT = 7; // the "act" number of path levels (loot, colours)
export const PATH_LEVELS = 20;

export const pathOfLevel = (id) => { const p = Object.values(PATHS).find((x) => id && id[0] === x.letter && id[1] === '-'); return p ? p.id : null; };
export const pathIds = (p) => PATHS[p].levels.map((_, i) => PATHS[p].letter + '-' + (i + 1));
const stubs = {};
export function pathStub(id) {
  const p = PATHS[pathOfLevel(id)];
  const n = p && +id.slice(2);
  if (!p || !p.levels[n - 1]) return null;
  return (stubs[id] = stubs[id] || { id, n, name: p.levels[n - 1], act: PATH_ACT, path: p.id, stub: true });
}
