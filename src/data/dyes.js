export const DYES = {
  crimson: { name: 'Crimson', color: '#c0283a' },
  indigo: { name: 'Indigo', color: '#2f3f9a' },
  jade: { name: 'Jade', color: '#2f9a6a' },
  gold: { name: 'Gold', color: '#d9a22e' },
  ivory: { name: 'Ivory', color: '#efe9df' },
  ink: { name: 'Ink', color: '#1d1b22' },
  sakura: { name: 'Sakura', color: '#f29ac0' },
  sky: { name: 'Sky', color: '#6fb9ff' },
  plum: { name: 'Plum', color: '#6b3a8a' },
  ember: { name: 'Ember', color: '#e2682a' },
  forest: { name: 'Forest', color: '#3f6b3a' },
  ash: { name: 'Ash', color: '#8a8f99' },
  // New Game+ only
  moonlit: { name: 'Moonlit Silver', color: '#c8d4ff', ng: true },
};
// dyes that drop and sell normally (the NG+ dye only drops in New Game+)
export const DYE_IDS = Object.keys(DYES).filter((k) => !DYES[k].ng);
export const NG_DYE = 'moonlit';
