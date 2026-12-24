export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythical'];
export const RARITY = {
  common: { i: 0, name: 'Common', color: '#b8b2a7', icon: '\u25CB' },
  uncommon: { i: 1, name: 'Uncommon', color: '#5fc95a', icon: '\u25C7' },
  rare: { i: 2, name: 'Rare', color: '#4aa3ff', icon: '\u25A1' },
  epic: { i: 3, name: 'Epic', color: '#b36bff', icon: '\u25B3' },
  legendary: { i: 4, name: 'Legendary', color: '#ffb52e', icon: '\u2606' },
  mythical: { i: 5, name: 'Mythical', color: '#ff3f5e', icon: '\u2726' },
};
export const SALVAGE = { common: 5, uncommon: 12, rare: 30, epic: 75, legendary: 200, mythical: 0 };
// Base drop weights; luck shifts weight away from common.
export const DROP_WEIGHTS = { common: 55, uncommon: 27, rare: 12, epic: 5, legendary: 1 };
