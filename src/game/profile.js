// The active save + derived gear/stats, shared by all scenes.
import { saves, equippedIds, equippedDyes, activeSecond, secondDyes } from '../core/save.js';
import { computeStats } from './sim/equipment.js';
import { ITEMS } from '../data/items.js';
import { setHeld } from '../data/mace.js';

export const profile = {
  save: null,
  load() {
    this.save = saves.load();
    this.sync();
    return this.save;
  },
  set(save) {
    this.save = save;
    this.write();
  },
  // names and icons in the menus follow the weapon you carry
  sync() { setHeld(this.save && this.save.weapon); },
  write() {
    this.sync();
    if (this.save) saves.write(this.save);
  },
  // `weapon`: only for trying one out
  gear(weapon = this.save.weapon) {
    const second = activeSecond(this.save);
    return { equipped: equippedIds(this.save), dyes: equippedDyes(this.save), second, dyes2: second ? secondDyes(this.save) : {}, weapon: weapon || 'katana' };
  },
  stats(weapon = this.save.weapon) {
    return computeStats(equippedIds(this.save), { keys: this.keys(), second: activeSecond(this.save), weapon });
  },
  keys() {
    if (!this.save) return [];
    const out = new Set();
    for (const it of this.save.inventory) {
      const d = ITEMS[it.id];
      if (d && d.key && d.ability) out.add(d.ability);
    }
    return [...out];
  },
  owns(id) {
    return !!this.save && this.save.inventory.some((it) => it.id === id);
  },
};
