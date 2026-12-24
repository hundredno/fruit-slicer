// localStorage wrapper that never throws (private mode, file://, quota, Node).
const mem = new Map();
function ls() {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch { /* ignore */ }
  return null;
}
export function readJSON(key, fallback = null) {
  try {
    const s = ls();
    const raw = s ? s.getItem(key) : mem.get(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}
export function writeJSON(key, value) {
  const raw = JSON.stringify(value);
  try {
    const s = ls();
    if (s) s.setItem(key, raw);
    else mem.set(key, raw);
    return true;
  } catch {
    mem.set(key, raw);
    return false;
  }
}
export function remove(key) {
  try {
    const s = ls();
    if (s) s.removeItem(key);
  } catch { /* ignore */ }
  mem.delete(key);
}
