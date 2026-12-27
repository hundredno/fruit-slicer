// A little stage in the menus and the dojo: a real World with straw apples,
// played by a script. Shows set powers (Sets tab, set-complete scene) and the
// ghost samurai of the Combo School. Silent, and it never touches the save.
import { ScriptWorld } from '../scenes/dojo/lessons.js';
import { computeStats } from '../sim/equipment.js';
import { WorldRenderer } from '../render/worldRenderer.js';
import { heldWeapon } from '../../data/mace.js';
import { audio } from '../../core/audio.js';

export class Stage {
  constructor({ equipped, dyes = {}, second = null, dyes2 = {}, weapon = heldWeapon(), stats = computeStats(equipped, { weapon }), w = 230, h = 128, ghost = false, ...o }) {
    this.w = w;
    this.h = h;
    this.sw = new ScriptWorld({ ...o, stats, w, h });
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    this.canvas.className = 'px stage';
    this.g = this.canvas.getContext('2d');
    this.r = new WorldRenderer();
    this.r.demo = true;
    this.r.setWorld(this.sw.world, { equipped, dyes, second, dyes2, weapon });
    this.r.levelBanner = null;
    if (ghost) this.r.samurai = this.r.ghostAtlas;
  }
  step() {
    const ev = this.sw.step();
    if (!ev) {
      this.r.world = this.sw.world;
      this.r.parts.clear();
      return;
    }
    audio.hush = true;
    try {
      this.r.handle(ev);
      this.r.tick();
    } finally {
      audio.hush = false;
    }
  }
  draw() {
    this.g.imageSmoothingEnabled = false;
    this.r.draw(this.g, this.w, this.h);
  }
  // Runs by itself for as long as its canvas is on the page.
  play() {
    let last = performance.now(), acc = 0, seen = false;
    const tick = (now) => {
      if (this.canvas.isConnected) seen = true;
      else if (seen) return;
      acc = Math.min(100, acc + now - last);
      last = now;
      const go = acc >= 1000 / 60;
      while (acc >= 1000 / 60) { this.step(); acc -= 1000 / 60; }
      if (go) this.draw();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return this.canvas;
  }
}

// The power of a set, on a loop.
export function powerStage(equipped, dyes, power, opts = {}) {
  const show = power === 'fireDance' ? [[45, { moveX: 1 }], [70, { moveX: -1 }], [45, { moveX: 1 }], [50, {}]] : [[power === 'shellFortress' ? 280 : 150, {}]];
  return new Stage({ equipped, dyes, power, fruit: [34, 62, -36], ...opts, script: [[24, {}], [1, { special: true }], ...show, [30, {}]] });
}
