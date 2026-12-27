// Minimal scene manager: one active scene receives fixed-step updates and
// render calls from the main loop.
import { closeAll } from '../ui/dom.js';

export const scenes = {
  cur: null,
  onGo: null, // called after every scene change (the test panel listens)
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
    if (this.onGo) this.onGo(name);
    this.wipe = 0; // start the pixel reveal (visual only)
  },
  wipe: 1,
  // Retro pixel transition: the new scene opens out of a grid of black
  // squares that shrink outward from the centre in a diamond.
  drawWipe(g, vw, vh, dt) {
    if (this.wipe >= 1) return;
    this.wipe = Math.min(1, this.wipe + dt / 480);
    const p = this.wipe;
    const cs = 10;
    const cx = vw / 2, cy = vh / 2;
    const maxD = cx / cs + cy / cs;
    g.fillStyle = '#0d0912';
    for (let y = 0; y < vh; y += cs) {
      for (let x = 0; x < vw; x += cs) {
        const d = (Math.abs(x + cs / 2 - cx) + Math.abs(y + cs / 2 - cy)) / cs / maxD;
        const k = Math.max(0, Math.min(1, (d - p * 1.6 + 0.6) * 2.5));
        if (k <= 0) continue;
        const sz = Math.ceil(cs * k);
        const o = Math.floor((cs - sz) / 2);
        g.fillRect(x + o, y + o, sz, sz);
      }
    }
  },
};
