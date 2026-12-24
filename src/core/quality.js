// Device probe + quality tiers + runtime governor (spec 2.3).
// Gameplay never depends on the tier: only cosmetics do.
import { settings, saveSettings } from './settings.js';

export const TIERS = {
  low: { name: 'low', particles: 150, debrisLife: 36, parallax: 2, glow: false, lightmap: false, weather: 0, stains: false },
  medium: { name: 'medium', particles: 400, debrisLife: 90, parallax: 3, glow: true, lightmap: false, weather: 0.5, stains: false },
  high: { name: 'high', particles: 1000, debrisLife: 180, parallax: 5, glow: true, lightmap: true, weather: 1, stains: true },
};
const ORDER = ['low', 'medium', 'high'];

export const quality = {
  tier: TIERS.medium,
  detected: 'medium',
  info: {},
  sampling: false,
  samples: [],
  sampleTime: 0,
  govWindow: [],
  onAutoChange: null,
  onApply: null,

  probe() {
    const nav = typeof navigator !== 'undefined' ? navigator : {};
    const cores = nav.hardwareConcurrency || 4;
    const mem = nav.deviceMemory || 4;
    let coarse = false;
    try { coarse = matchMedia('(pointer: coarse)').matches; } catch { /* ignore */ }
    const saveData = !!(nav.connection && nav.connection.saveData);
    let score = 0;
    if (cores <= 2) score -= 2; else if (cores <= 4) score -= 1; else if (cores >= 8) score += 1;
    if (mem <= 2) score -= 2; else if (mem <= 4) score -= 0.5; else if (mem >= 8) score += 1;
    if (coarse) score -= 1;
    if (saveData) score -= 2;
    this.info = { cores, mem, coarse, saveData, score };
    this.detected = score >= 1 ? 'high' : score >= -1.5 ? 'medium' : 'low';
    if (settings.detectedTier && ORDER.includes(settings.detectedTier)) {
      // Remember a previous measured result, but never above the static estimate + 1.
      this.detected = settings.detectedTier;
    }
    this.apply();
    return this.detected;
  },

  apply() {
    const name = settings.graphics === 'auto' ? this.detected : settings.graphics;
    this.tier = TIERS[name] || TIERS.medium;
    if (this.onApply) this.onApply(this.tier);
  },

  startSampling() {
    this.sampling = true;
    this.samples = [];
    this.sampleTime = 0;
  },

  sample(dtMs) {
    if (!this.sampling) return;
    this.samples.push(dtMs);
    this.sampleTime += dtMs;
    if (this.sampleTime < 2000 || this.samples.length < 60) return;
    this.sampling = false;
    const s = this.samples.slice(10).sort((a, b) => a - b);
    const p50 = s[Math.floor(s.length * 0.5)];
    const p90 = s[Math.floor(s.length * 0.9)];
    let idx = ORDER.indexOf(this.detected);
    if (p90 > 40) idx -= 2;
    else if (p90 > 26) idx -= 1;
    else if (p50 < 17.6 && p90 < 20 && !this.info.coarse && this.info.score >= 0) idx += 1;
    idx = Math.max(0, Math.min(2, idx));
    this.detected = ORDER[idx];
    this.info.p50 = p50;
    this.info.p90 = p90;
    saveSettings({ detectedTier: this.detected });
    this.apply();
  },

  // In-game governor: only steps down, only in auto mode.
  governor(dtMs) {
    if (settings.graphics !== 'auto') return;
    const w = this.govWindow;
    w.push(dtMs);
    let total = 0;
    for (const d of w) total += d;
    while (total > 5000 && w.length) total -= w.shift();
    if (w.length < 150 || total < 4500) return;
    let slow = 0;
    for (const d of w) if (d > 23) slow++;
    if (slow / w.length > 0.25) {
      const idx = ORDER.indexOf(this.detected);
      w.length = 0;
      if (idx > 0) {
        this.detected = ORDER[idx - 1];
        saveSettings({ detectedTier: this.detected });
        this.apply();
        if (this.onAutoChange) this.onAutoChange(this.detected);
      }
    }
  },
};
