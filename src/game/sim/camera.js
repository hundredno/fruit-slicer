// Camera lives in the sim so bots (headless or in the browser) share the same
// notion of "what is on screen".
export class Camera {
  constructor(w = 480, h = 270) {
    this.x = 0;
    this.y = 0;
    this.w = w;
    this.h = h;
    this.look = 0;
    this.down = 0; // 0..1: look down, to see what you are about to drop on (the mace)
    this.wantDown = 0;
    this.ahead = 0; // px further on, at speed (sim/spear.js trackSpeed)
    this.bounds = null; // optional {x0, x1} lock (boss arena)
  }
  setView(w, h) {
    this.w = w;
    this.h = h;
  }
  follow(p, level, snap = false) {
    // never so far that a narrow (upright phone) view leaves the player at its edge
    const far = this.w * 0.32;
    this.look += (Math.max(-far, Math.min(far, p.facing * 26 + this.ahead)) - this.look) * 0.045;
    const tx = p.x + this.look - this.w / 2;
    this.down += (this.wantDown - this.down) * 0.07;
    const ty = p.y - 20 - this.h * (0.55 - 0.27 * this.down);
    const k = snap ? 1 : 0.14;
    const ky = snap ? 1 : p.vy > 3 ? 0.2 : 0.09;
    this.x += (tx - this.x) * k;
    this.y += (ty - this.y) * ky;
    this.clamp(level);
  }
  clamp(level) {
    let x0 = 0, x1 = level.pxW;
    if (this.bounds) {
      x0 = this.bounds.x0;
      x1 = this.bounds.x1;
    }
    if (x1 - x0 <= this.w) this.x = (x0 + x1 - this.w) / 2;
    else this.x = Math.max(x0, Math.min(x1 - this.w, this.x));
    if (level.pxH <= this.h) this.y = level.pxH - this.h;
    else this.y = Math.max(0, Math.min(level.pxH - this.h, this.y));
  }
  visible(x, y, pad = 32) {
    return x > this.x - pad && x < this.x + this.w + pad && y > this.y - pad && y < this.y + this.h + pad;
  }
}
