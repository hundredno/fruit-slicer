// Minimal scene manager: one active scene receives fixed-step updates and
// render calls from the main loop.
import { closeAll } from '../ui/dom.js';

export const scenes = {
  cur: null,
  name: '',
  registry: {},
  register(name, scene) {
    this.registry[name] = scene;
  },
  go(name, params = {}) {
    if (this.cur && this.cur.exit) this.cur.exit();
    closeAll();
    this.name = name;
    this.cur = this.registry[name];
    this.cur.enter(params);
  },
};
