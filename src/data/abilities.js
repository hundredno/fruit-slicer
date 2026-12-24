// Ability definitions. Logic lives in game/sim/abilities.js, animation in
// game/render/abilityFx.js. Cooldowns scale with power.
export const ABILITIES = {
  // actives (right click; hold + scroll to choose)
  dashSlice: { name: 'Dash-Slice', type: 'active', cd: 2, color: '#ffffff', glyph: 'D', desc: 'Dash through fruit, slicing everything in your path. Crosses chasms.' },
  shadowstep: { name: 'Shadowstep', type: 'active', cd: 8, color: '#9b7bd6', glyph: 'S', desc: 'A ground dodge that leaves afterimages; briefly untouchable.' },
  flameArc: { name: 'Dragon Flame Arc', type: 'active', cd: 8, el: 'fire', color: '#ff7a2e', glyph: 'F', desc: 'Hurl a piercing crescent of dragon fire.' },
  earthsplitter: { name: 'Earthsplitter', type: 'active', cd: 10, color: '#c9a26b', glyph: 'E', desc: 'Slam the ground; shockwaves race both ways.' },
  mirrorGuard: { name: 'Mirror Guard', type: 'active', cd: 15, color: '#cfe8ff', glyph: 'M', desc: 'For 3s, reflect every projectile and shrug off contact.' },
  demonRoar: { name: 'Demon Roar', type: 'active', cd: 18, color: '#ff3f5e', glyph: 'R', desc: 'An oni roar that stuns nearby fruit and shatters projectiles.' },
  stormDraw: { name: 'Storm Draw', type: 'active', cd: 20, el: 'shock', color: '#ffe95c', glyph: 'T', desc: 'A lightning-fast iai cut across the whole screen.' },
  blossomStorm: { name: 'Blossom Storm', type: 'active', cd: 25, color: '#ff9ecb', glyph: 'B', desc: 'A petal vortex that drags fruit in and shreds them.' },
  // Act 2 / Act 3 actives (act: the earliest act whose loot can carry them)
  kunaiFan: { name: 'Kunai Fan', type: 'active', cd: 6, act: 2, color: '#c9d1db', glyph: 'K', desc: 'Throw a fan of five kunai toward your aim.' },
  echoStep: { name: 'Echo Step', type: 'active', cd: 7, act: 2, color: '#9ff0ff', glyph: 'P', desc: 'Hop back out of danger; your echo slashes where you stood.' },
  tidalCut: { name: 'Tidal Cut', type: 'active', cd: 9, act: 2, color: '#5ad0ff', glyph: 'W', desc: 'Send a rolling wave along the ground that sweeps fruit away.' },
  chainLightning: { name: 'Chain Lightning', type: 'active', cd: 10, act: 2, el: 'shock', color: '#ffe95c', glyph: 'C', desc: 'Lightning strikes the nearest fruit and leaps to up to 4 more.' },
  magmaBurst: { name: 'Magma Burst', type: 'active', cd: 12, act: 3, el: 'fire', color: '#ff6a2e', glyph: 'V', desc: 'Erupt in a ring of magma that burns every fruit close by.' },
  whirlwind: { name: 'Whirlwind', type: 'active', cd: 14, act: 3, color: '#d8f0ff', glyph: 'H', desc: 'Spin for a second, cutting everything around you. You can still move.' },
  // passives
  frostEdge: { name: 'Frost Edge', type: 'passive', desc: 'Hits chill hard; chilled fruit can freeze solid.' },
  vampiric: { name: 'Vampiric', type: 'passive', desc: 'Heal 3 HP for every fruit sliced.' },
  ironbark: { name: 'Ironbark', type: 'passive', desc: 'Blocks the first hit every 10 seconds.' },
  windHaori: { name: 'Wind Step', type: 'passive', desc: 'Cooldowns tick 20% faster while moving.' },
  thornward: { name: 'Thornward', type: 'passive', desc: 'Fruit that touch you take damage back.' },
  emberTrail: { name: 'Ember Trail', type: 'passive', desc: 'Leave a burning trail while running.' },
  tenguKasa: { name: 'Tengu Ward', type: 'passive', desc: 'Projectiles falling from above are deflected.' },
  ironShod: { name: 'Iron-shod', type: 'passive', desc: 'Immune to knockback; never slip on ice.' },
  counterEdge: { name: 'Counter Edge', type: 'passive', act: 2, desc: 'After a successful parry, your next slash within 1s deals 60% more damage.' },
  crystalSkin: { name: 'Crystal Skin', type: 'passive', act: 2, desc: 'When hit, burst into 6 crystal shards that cut nearby fruit (every 3s).' },
  secondWind: { name: 'Second Wind', type: 'passive', act: 3, desc: 'Once per checkpoint, dropping below 25% health heals you for 25.' },
  featherFall: { name: 'Feather Fall', type: 'passive', act: 3, desc: 'Hold jump while falling to glide gently down.' },
  wakingGuard: { name: 'Waking Guard', type: 'passive', desc: 'Perfect Parries flare fire around you (10 fire damage) and heal 3 HP.' },
  sleepingEdge: { name: 'Sleeping Edge', type: 'passive', desc: 'Perfect Cuts deal 25% more damage and heal 4 HP. It stirs; it does not yet wake.' },
  // key abilities (story rewards from later acts; not obtainable yet)
  flameGuard: { name: 'Flame Guard', type: 'passive', key: true, desc: 'Wade through molten lava for a few seconds; your heat climbs while you do.' },
  galeSheath: { name: 'Gale Sheath', type: 'passive', key: true, desc: 'Ride updrafts with a second jump.' },
  stonebreaker: { name: 'Stonebreaker', type: 'passive', key: true, desc: 'Your slam smashes rockfalls.' },
  spiritCharm: { name: 'Spirit Sight', type: 'passive', key: true, desc: 'Reveals spirit bridges; resists blight.' },
};
