// The test panel ("admin mode"): a character with this name who sets out in the
// Ronin outfit gets it (any katana parts). Names are typed in capitals.
export const ADMIN_NAME = 'ADMINFS123';
export const isAdminName = (name) => String(name || '').trim().toUpperCase() === ADMIN_NAME;
