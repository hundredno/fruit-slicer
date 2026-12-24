export const ELEMENTS = {
  fire: { name: 'Fire', color: '#ff7a2e' },
  frost: { name: 'Frost', color: '#8fe3ff' },
  shock: { name: 'Shock', color: '#ffe95c' },
  blight: { name: 'Blight', color: '#9b6bd6' },
};
export const WEAK_MULT = 1.5;
export const RESIST_MULT = 0.6;
export function elementFactor(el, fruitDef) {
  if (!el || !fruitDef) return 1;
  if (fruitDef.weak && fruitDef.weak.includes(el)) return WEAK_MULT;
  if (fruitDef.resist && fruitDef.resist.includes(el)) return RESIST_MULT;
  return 1;
}
