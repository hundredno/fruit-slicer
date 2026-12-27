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
      ['say', 'swordsmith', 'Two parts awake. The blade hums now, if you listen.'],
      ['title', 'Gale Sheath', 'Key part found', '#6fd9c9', 110],
      ['say', 'dojo', 'The Wyrm\'s sheath holds a wind of its own. Jump, then jump again on the air itself.'],
      ['say', 'dojo', 'The cliffs west of the lake rise into the Frost Peaks. Ride the updrafts up.'],
    ],
  },
  second_sword: {
    important: true,
    steps: [
      ['music', 'awaken'],
      ['say', 'swordsmith', 'Two trophies from one keep, {name}. I have been waiting to give you this.'],
      ['title', 'Second Sword', 'A second sheath for your hip', '#9fd8ff', 130],
      ['say', 'swordsmith', 'Fill it with parts you are not using. It cuts a moment after the first, and lends you some of its strength.'],
      ['say', 'dojo', 'Two quick slashes now cross into an X. Four more combos wait for you in my Combo School.'],
      ['banner', 'SECOND SWORD: set it up in the Loadout or at the forge', '#9fd8ff'],
    ],
  },
  // ---------------- Act 4 ----------------
  act4_start: {
    steps: [
      ['music', 'frost'],
      ['title', 'Frost Peaks', 'Act 4', '#bfe9ff', 120],
      ['say', 'swordsmith', 'Cold steel and colder fruit. The plums up here grow shells of ice: fire, or one heavy cut.'],
      ['say', 'dojo', 'The wind blows in gusts up here. Lean into it, or wait for it to pass.'],
    ],
  },
  rival_duel2: {
    important: true,
    steps: [
      ['music', 'rival'],
      ['say', 'rival', 'You again. Two parts awake, I hear. I have been climbing too.'],
      ['title', 'Kage', 'Frost Stance', '#c0283a', 100],
      ['say', 'rival', 'The ice taught me patience. Let us see what the lava taught you!'],
    ],
  },
  matriarch_intro: {
    important: true,
    steps: [
      ['music', 'boss'],
      ['shake', 6, 40],
      ['say', 'narrator', 'The snowfield cracks open. Something vast and blue rises from beneath it.'],
      ['title', 'Frost Melon Matriarch', 'Queen of the White Peaks', '#bfe9ff', 110],
      ['say', 'narrator', 'Her shell turns any blade. Parry her blows perfectly to crack it; when it shatters, the blizzard comes.'],
    ],
  },
  act4_end: {
    important: true,
    steps: [
      ['music', 'victory'],
      ['title', 'Mythical Saya', 'The sheath awakens', '#ff3f5e', 120],
      ['say', 'swordsmith', 'Three parts awake. I can hear it singing from here.'],
      ['title', 'Stonebreaker', 'Key part found', '#c9a26b', 110],
      ['say', 'dojo', 'A pommel heavy as a mountain. Rockfalls that clang off your blade will split for it now.'],
      ['say', 'dojo', 'The rockfall below the peaks hides the road to the Storm Coast.'],
    ],
  },
  // ---------------- Act 5 ----------------
  act5_start: {
    steps: [
      ['music', 'storm'],
      ['title', 'Storm Coast', 'Act 5', '#ffe95c', 120],
      ['say', 'merchant', 'Storms every day, they say. Thunder Mangoes call it down on purpose. Mind your head!'],
      ['say', 'dojo', 'Ropes hang from the cliffs. Grab one, swing, and let go at the top of the arc.'],
    ],
  },
  oni_intro: {
    important: true,
    steps: [
      ['music', 'boss'],
      ['shake', 8, 40],
      ['say', 'narrator', 'Thunder rolls like a drum. A horned shape beats the storm out of the sky.'],
      ['title', 'Thunder Jackfruit Oni', 'Demon of the Storm Coast', '#ff5b3a', 110],
      ['say', 'narrator', 'Its lightning falls in lines. One gap is always left open: find it.'],
    ],
  },
  act5_end: {
    important: true,
    steps: [
      ['music', 'victory'],
      ['title', 'Mythical Kashira', 'The pommel awakens', '#ff3f5e', 120],
      ['say', 'swordsmith', 'Four parts awake. One more, and then the charm the Rotten Heart guards.'],
      ['title', 'Spirit Charm', 'Key part found', '#9fe8ff', 110],
      ['say', 'dojo', 'With the Spirit Charm you will see the bridges the old spirits left, and the blight will not choke you.'],
      ['say', 'dojo', 'South, through the fog, is the Rotten Grove. Where all of this began.'],
    ],
  },
  // ---------------- Act 6 ----------------
  act6_start: {
    steps: [
      ['music', 'grove'],
      ['title', 'Rotten Grove', 'Act 6', '#9b6bd6', 120],
      ['say', 'swordsmith', 'The blight is thickest here. Even the platforms rot under your feet.'],
      ['say', 'dojo', 'Spirit bridges come and go with the spirits\' breath. Watch them flicker before they fade.'],
    ],
  },
  rival_duel3: {
    important: true,
    steps: [
      ['music', 'rival'],
      ['say', 'rival', 'This is as far as I go without knowing which of us is stronger.'],
      ['say', 'player', 'Then let us find out. No holding back.'],
      ['title', 'Kage', 'Last Stand', '#c0283a', 100],
      ['say', 'rival', 'All or nothing!'],
    ],
  },
  heart_intro: {
    important: true,
    steps: [
      ['music', 'heart'],
      ['shake', 5, 60],
      ['say', 'narrator', 'Under the oldest tree, something beats. Slow. Rotten. Enormous.'],
      ['title', 'The Rotten Heart', 'Source of the Blight', '#ff3f6a', 120],
      ['say', 'rival', 'I will hold the fruit back. Cut it out, {name}!'],
      ['say', 'narrator', 'It cannot move. Everything else moves for it. Watch the ground for tendrils.'],
    ],
  },
  ending: {
    important: true,
    steps: [
      ['music', 'awaken'],
      ['flash', '#ffffff', 30],
      ['say', 'narrator', 'The heart splits like an old peach. Inside, wrapped in roots, lies a charm of red jade.'],
      ['title', 'Mythical Charm', 'The last part', '#ff3f5e', 120],
      ['say', 'narrator', 'Blade, guard, grip, sheath, pommel, charm. Six parts in one sword, awake at last.'],
      ['title', 'The Mythical Blade', 'Awakened', '#ffffff', 140],
      ['say', 'rival', 'So that is what it looks like awake. Fine. It chose well.'],
      ['say', 'rival', 'I will walk the other road for a while. Maybe it leads somewhere too.'],
      ['music', 'ending'],
      ['fade', 'out', 60],
      ['say', 'swordsmith', 'The orchard is greening again. The fruit are just fruit now: sweet, and quiet.'],
      ['say', 'swordsmith', 'The village will sing about you, {name}. Badly, I expect. But loudly.'],
      ['credits', [
        'FRUIT SLICER', '',
        'A TALE OF THE BLIGHTED ORCHARD', '', '',
        'DESIGN, CODE AND PIXELS', 'GENERATED PIXEL BY PIXEL', '',
        'MUSIC', 'ORIGINAL SCORE FOR', 'SHAKUHACHI, HORNS AND KOTO', '',
        'SPECIAL THANKS', 'THE VILLAGE', 'KURO THE MERCHANT', 'THE DOJO MASTER', 'KAGE', '', '',
        'THE BLADE SLEEPS NO MORE', '', '',
        'THANK YOU FOR PLAYING',
      ]],
      ['fade', 'in', 40],
      ['say', 'dojo', 'The road does not end, ronin. A second road opens for those who want it: New Game+.'],
      ['say', 'dojo', 'Your gear goes with you. The fruit will be stronger, and the loot richer. Speak to me in the village.'],
      ['say', 'swordsmith', 'Or go on from here, {name}. Past the grove the road splits in three. Come to the forge first: we must choose what your sword becomes.'],
      ['call', 'ended'],
    ],
  },
  // The three roads end too (prompt_4, M12)
  katana_end: {
    important: true,
    steps: [
      ['music', 'awaken'],
      ['flash', '#ffffff', 24],
      ['say', 'narrator', 'The mirror cracks from top to bottom. There was never anyone behind the glass but you.'],
      ['say', 'rival', 'I said I would walk the other road. I did not say I would be first to the end of it.'],
      ['say', 'rival', 'Sit down, {name}. For once, neither of us is late.'],
      ['music', 'ending'],
      ['fade', 'out', 60],
      ['say', 'dojo', 'I have nothing left to teach you. That is the only lesson I was saving.'],
      ['title', 'The Path of the Edge', 'Walked to its end', '#c8e4ff', 150],
      ['credits', ['THE PATH OF THE EDGE', '', 'TWENTY ROADS THAT WOULD NOT WAIT', '', '', 'THE SWORD IS QUIET', 'THE HAND IS QUIETER', '', '', 'THANK YOU FOR PLAYING']],
      ['fade', 'in', 40],
      ['say', 'swordsmith', 'There are two more roads past that fork. In New Game+ I will light the forge for you again.'],
      ['call', 'roadEnded'],
    ],
  },
  mace_end: {
    important: true,
    steps: [
      ['music', 'awaken'],
      ['shake', 7, 60],
      ['say', 'narrator', 'The King of the Mountain sits down, slowly, and becomes the mountain again.'],
      ['say', 'narrator', 'From up here you can see every road you ever walked. They look very small.'],
      ['music', 'ending'],
      ['fade', 'out', 60],
      ['say', 'swordsmith', 'We heard it land from the village. The forge fell over. I am not angry, {name}. I am impressed.'],
      ['title', 'The Falling Mountain', 'Climbed, and brought down', '#ffb06a', 150],
      ['credits', ['THE PATH OF THE FALLING MOUNTAIN', '', 'TWENTY PEAKS, ALL SOMEWHAT SHORTER NOW', '', '', 'WHAT GOES UP', 'WAS WAITING FOR YOU', '', '', 'THANK YOU FOR PLAYING']],
      ['fade', 'in', 40],
      ['say', 'swordsmith', 'There are two more roads past that fork. In New Game+ I will light the forge for you again.'],
      ['call', 'roadEnded'],
    ],
  },
  spear_end: {
    important: true,
    steps: [
      ['music', 'awaken'],
      ['flash', '#fff3a6', 30],
      ['say', 'narrator', 'The Raiju stops. In all the storms there have ever been, it has never stopped.'],
      ['say', 'narrator', 'It looks at you, breathing hard. Then it bows its head, and the sky goes quiet.'],
      ['say', 'narrator', 'You run home side by side. It lets you win. You think it lets you win.'],
      ['music', 'ending'],
      ['fade', 'out', 60],
      ['say', 'merchant', 'Something yellow went past my stall and all my hats came off. Was that you, {name}? Which one was you?'],
      ['title', 'The Path of Lightning', 'Run to its end', '#ffe95c', 150],
      ['credits', ['THE PATH OF LIGHTNING', '', 'TWENTY LEVELS, VERY LITTLE BRAKING', '', '', 'THE STORM IS OVER', 'IT COULD NOT KEEP UP', '', '', 'THANK YOU FOR PLAYING']],
      ['fade', 'in', 40],
      ['say', 'swordsmith', 'There are two more roads past that fork. In New Game+ I will light the forge for you again.'],
      ['call', 'roadEnded'],
    ],
  },
  ng_start: {
    important: true,
    steps: [
      ['music', 'title'],
      ['title', 'New Game+', 'The second road', '#ff3f5e', 120],
      ['say', 'dojo', 'The orchard has forgotten you. The fruit have not forgotten your blade: they have sharpened.'],
    ],
  },
};
