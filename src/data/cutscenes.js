// Act 1-3 cutscene scripts (plan 3.12). `important` scripts can't be skipped:
// shop discovery, key-part tutorials and act climaxes.
export const CUTSCENES = {
  intro: {
    steps: [
      ['music', 'title'],
      ['fade', 'in', 40],
      ['title', 'Fruit Slicer', 'A tale of the blighted orchard', '#ffcf4a', 120],
      ['say', 'swordsmith', 'So you are the ronin who answered the bell. Listen well.'],
      ['say', 'swordsmith', 'A blight crept down from the hills. The fruit of Orchard Road turned wild and angry.'],
      ['say', 'swordsmith', 'Past the road, the old tales say, lies the Mythical Blade, sealed by the first smiths.'],
      ['say', 'swordsmith', 'Take the blade you forged. Cut a path to it, {name}. The village is counting on you.'],
      ['say', 'dojo', 'Walk the map with your feet, not your eyes. Each shrine marks a road to clear.'],
    ],
  },
  level_1_1: {
    steps: [
      ['say', 'swordsmith', 'Bamboo Gate is the first road. Slice what hops at you; jump what you cannot slice.'],
      ['say', 'swordsmith', 'Shrines along the way keep your progress. You carry three lanterns: each one brings you back.'],
    ],
  },
  merchant_rescue: {
    important: true,
    steps: [
      ['shake', 3, 20],
      ['say', 'merchant', 'Help! Help! These peels have me cornered and my stall is half-eaten!'],
      ['say', 'player', 'Stay behind me.'],
    ],
  },
  merchant_thanks: {
    important: true,
    steps: [
      ['music', 'village'],
      ['say', 'merchant', 'You... you sliced through all of them! Kuro never forgets a debt.'],
      ['say', 'merchant', 'My stall will move to your village. Gear, food, dyes... everything but the legends themselves.'],
      ['say', 'merchant', 'Find me by the gate. Stock changes every time you clear a road.'],
      ['banner', 'Shop discovered! Visit Kuro in the village', '#ffe07a'],
    ],
  },
  rival_intro: {
    steps: [
      ['sfx', 'bossIntro'],
      ['say', 'rival', 'Hah. Another sword chasing the old stories.'],
      ['say', 'rival', 'The name is Kage. The Mythical Blade is mine. So is every mythical after it.'],
      ['say', 'player', 'Then we want the same road.'],
      ['say', 'rival', 'Walk it, then. Try to keep up.'],
    ],
  },
  shogun_intro: {
    important: true,
    steps: [
      ['music', 'boss'],
      ['shake', 6, 40],
      ['say', 'narrator', 'The ground trembles. A great armoured melon rolls out of the keep.'],
      ['title', 'Suika Shogun', 'Warlord of the Orchard', '#ff5b5b', 110],
      ['say', 'narrator', 'Its plates turn your blade. Parry its blows perfectly, or strike while it reels.'],
    ],
  },
  act1_end: {
    important: true,
    steps: [
      ['music', 'victory'],
      ['flash', '#ffffff', 20],
      ['say', 'narrator', 'Beyond the keep, wrapped in old rope and paper charms, lies a blade of pale steel.'],
      ['title', 'Mythical Blade', 'It sleeps', '#ff3f5e', 130],
      ['say', 'swordsmith', 'You found it! But... it sleeps. No song in the steel.'],
      ['say', 'swordsmith', 'The first smiths split their power across every part of the sword. Wake each one and the blade wakes too.'],
      ['say', 'swordsmith', 'The Shogun carried a handle. Dash-Slice, the old texts call it. It cuts the air itself.'],
      ['say', 'dojo', 'With it you can cross the chasm east of the orchard. Into the Echo Caverns.'],
    ],
  },
  health_gain: {
    important: true,
    steps: [
      ['sfx', 'legendary'],
      ['flash', '#7dff8a', 16],
      ['title', 'Spirit strengthened', 'A new health bar', '#7dff8a', 110],
      ['say', 'dojo', 'Your spirit grows with every warlord you fell. You can take more punishment now.'],
    ],
  },
  dash_tutorial: {
    important: true,
    steps: [
      ['say', 'dojo', 'Dash-Slice works from your bag. Choose it as your special and press it mid-jump.'],
      ['say', 'dojo', 'You fly straight and slice everything in the way. Chasms are no wider than a dash.'],
    ],
  },
  rival_cut_ahead: {
    steps: [
      ['say', 'rival', 'Late again. I already cleared a path through the Shogun\'s yard... or I would have, if not for you.'],
      ['say', 'rival', 'Next time we meet, we settle this with steel.'],
    ],
  },
  // ---------------- Act 2 ----------------
  act2_start: {
    steps: [
      ['music', 'caverns'],
      ['title', 'Echo Caverns', 'Act 2', '#7fe0ff', 120],
      ['say', 'dojo', 'Sound carries down here. So do bats. Mind the floors: the caves are old and tired.'],
    ],
  },
  rival_duel: {
    important: true,
    steps: [
      ['music', 'boss'],
      ['say', 'rival', 'Here. No fruit, no excuses. Just blades.'],
      ['title', 'Kage', 'Rival Ronin', '#c0283a', 100],
      ['say', 'rival', 'Parry me if you can!'],
    ],
  },
  rival_defeated: {
    steps: [
      ['say', 'rival', 'Tch. Lucky. Your parries are... not terrible.'],
      ['say', 'rival', 'The Daimyo below guards a tsuba that drinks fire. Take it. For now.'],
    ],
  },
  daimyo_intro: {
    important: true,
    steps: [
      ['music', 'boss'],
      ['shake', 5, 30],
      ['title', 'Durian Daimyo', 'Lord of the Echoing Dark', '#d8f04a', 110],
      ['say', 'narrator', 'Spikes rain from every side. Read the storm; strike between the waves.'],
    ],
  },
  act2_end: {
    important: true,
    steps: [
      ['music', 'victory'],
      ['title', 'Flame Guard', 'Key part found', '#ff8a2a', 120],
      ['say', 'dojo', 'A guard forged in a volcano. With it you can wade through the lava lake to the south.'],
      ['say', 'dojo', 'Do not dawdle in the lava: even the Flame Guard has limits. Watch your heat.'],
    ],
  },
  // ---------------- Act 3 ----------------
  act3_start: {
    steps: [
      ['music', 'molten'],
      ['title', 'Molten Lake', 'Act 3', '#ff8a2a', 120],
      ['say', 'merchant', 'Hot, hot, hot! My stock is melting. Bring me back something cool, would you?'],
    ],
  },
  wyrm_intro: {
    important: true,
    steps: [
      ['music', 'boss'],
      ['shake', 8, 40],
      ['title', 'Dragonfruit Wyrm', 'Coiled in the Molten Lake', '#ff3f5e', 110],
      ['say', 'narrator', 'It soars on burning wings. Slice it as it dives; when it lands, it fights on foot.'],
    ],
  },
  act3_end: {
    important: true,
    steps: [
      ['music', 'victory'],
      ['title', 'Mythical Tsuba', 'The guard awakens', '#ff3f5e', 120],
      ['say', 'swordsmith', 'Two parts awake. The blade hums now, if you listen.'],
      ['say', 'swordsmith', 'The Frost Peaks lie beyond. That is a story for another day.'],
    ],
  },
};
