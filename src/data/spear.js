// The spear (prompt_4, M12): the katana's six parts, reforged once more.
// data/mace.js picks the table; nothing here is stored in a save.
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;
const POINT_DMG = 1.3; // one narrow thrust at a time, so each counts for more

// rush: more damage for blows struck at a real run
export const SPEAR_STATS = {
  // (the reach from the shoulder, 14 + reach, grows by 60%)
  blade: (s) => ({ ...s, dmg: r1((s.dmg || 0) * POINT_DMG), reach: Math.round((14 + (s.reach || 24)) * 1.6) - 14 }),
  tsuba: (s) => s,
  tsuka: ({ aspd = 0, ...s }) => ({ ...s, ...(aspd ? { aspd: r2(aspd * 0.7) } : {}), rush: r2(0.03 + Math.max(0, aspd) * 0.25) }),
  saya: ({ draw = 0, ...s }) => ({ ...s, move: r2((s.move || 0) + 0.02), rush: r2(0.02 + draw * 0.25) }),
  kashira: (s) => ({ ...s, rush: r2((s.rush || 0) + 0.04) }),
  charm: (s) => s,
};
export const SPEAR_NAMES = {
  salamander_blade: 'Salamander Spear', nodachi_steel: 'Long Steel Pike', wakizashi_steel: 'Short Spear', obsidian_edge: 'Obsidian Point', moonfrost: 'Moonfrost Crescent', mythic_blade: 'Sleeping Mythical Spear',
  tidebreaker: 'Tidebreaker Trident', magma_edge: 'Magma Point', glacier_edge: 'Glacier Pike', rotbane: 'Rotbane Pike', frostbloom: 'Frostbloom Spear', narwhal_tusk: 'Narwhal Lance', kashira_storm: 'Storm Butt Spike',
};
export const SPEAR_WORDS = {
  blade: [[/ (Blade|Edge|Steel)$/, ' Spearhead'], [/$/, ' Spearhead']],
  tsuba: [[/ (Disc Guard|Guard|Tsuba)$/, ' Crossbar'], [/$/, ' Crossbar']],
  tsuka: [[/ (Wrap|Handle|Tsuka)$/, ' Shaft'], [/$/, ' Shaft']],
  saya: [[/^Sheath of /, 'Sling of '], [/ (Saya|Sheath)$/, ' Sling']],
  kashira: [[/ (Cap|Pommel|Kashira)$/, ' Butt Spike'], [/$/, ' Butt Spike']],
};
export const SPEAR_SLOTS = { blade: 'Spearhead', tsuba: 'Crossbar', tsuka: 'Shaft', saya: 'Back sling', kashira: 'Butt spike', charm: 'Tassel charm' };
export const SPEAR_DESC = {
  iron_blade: 'A plain iron point. Run first, then thrust.', nodachi_steel: 'Longer than you are.', wakizashi_steel: 'Short for a spear. Long for anything else.',
};
export const SPEAR_SAY = [[/THE BLADE AWAKENS/, 'THE SPEAR AWAKENS'], [/Sleeping Edge/, 'Sleeping Point'], [/Frost Edge/, 'Frost Point'], [/Counter Edge/, 'Counter Thrust'], [/Perfect Cuts/, 'Perfect hits'], [/next slash/, 'next thrust'], [/run and cut faster/, 'run and thrust faster']];
