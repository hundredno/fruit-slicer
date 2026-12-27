// Boot: probe the device, set up display/input/audio, bake the small amount of
// art needed for the title screen, then hand over to the scene manager.
// Everything else is baked lazily so time-to-interactive stays well under 1 s.
import { display } from './core/display.js';
import { input } from './core/input.js';
import { quality } from './core/quality.js';
import { audio } from './core/audio.js';
import { settings, onSettingsChange } from './core/settings.js';
import { startLoop } from './core/loop.js';
import { font } from './gfx/font.js';
import { installPixelFont } from './gfx/pixelFont.js';
import { closeTop, overlayCount, topOverlay, toast } from './game/ui/dom.js';
import { touchUI } from './game/ui/touch.js';
import { scenes } from './game/scenes/manager.js';
import { titleScene } from './game/scenes/title.js';
import { newGameScene } from './game/scenes/newGame.js';
import { levelScene } from './game/scenes/level.js';
import { mapScene } from './game/scenes/map.js';
import { dojoScene } from './game/scenes/dojo/arena.js';
import { profile } from './game/profile.js';
import { saves } from './core/save.js';
import { registerPwa } from './core/pwa.js';

const bar = document.querySelector('#loadbar i');
const progress = (p) => { if (bar) bar.style.width = Math.round(p * 100) + '%'; };

function boot() {
  progress(0.3);
  const canvas = document.getElementById('game');
  const g = canvas.getContext('2d', { alpha: false });
  quality.probe();
  display.init(canvas, document.getElementById('stage'), document.getElementById('app'));
  input.init(canvas);
  font.init();
  installPixelFont();
  touchUI.init();
  progress(0.7);

  if (location.protocol === 'file:' || __SINGLE_FILE__) {
    const dl = document.getElementById('dl-offline');
    if (dl) dl.remove();
  }

  scenes.register('title', titleScene);
  scenes.register('newgame', newGameScene);
  scenes.register('map', mapScene);
  scenes.register('camp', mapScene); // the M2 camp became the world map
  scenes.register('level', levelScene);
  scenes.register('dojo', dojoScene);

  quality.onAutoChange = (tier) => toast('Graphics lowered to ' + tier.toUpperCase() + ' for smoother play');
  const retro = () => display.setRetro(settings.retro, quality.tier.name, !!settings.chunky);
  onSettingsChange(() => quality.apply());
  quality.onApply = retro;
  retro();

  // Escape closes the top overlay (pause resumes); E closes the loadout.
  window.addEventListener('keydown', (e) => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (!overlayCount()) return;
    const top = topOverlay();
    if (e.code === 'Escape' || (settings.bindings.gear.includes(e.code) && top && top.el.querySelector('.gear'))) {
      if (closeTop()) {
        e.preventDefault();
        input.latch.pause = false; // the scene must not close a second overlay
        input.latch.gear = false;
      }
    }
  });

  const hide = () => {
    if (scenes.cur && scenes.cur.onBlur) scenes.cur.onBlur();
    input.clear();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hide();
      audio.suspend();
    } else audio.resume();
  });
  window.addEventListener('blur', hide);

  // The test panel ("admin mode"): only for a save that has it, fetched then.
  let panel = null;
  scenes.onGo = (name) => {
    const on = !!(profile.save && profile.save.admin) && name !== 'title' && name !== 'newgame';
    if (panel) panel.then((m) => m.show(on));
    else if (on) panel = import('./game/ui/adminPanel.js').then((m) => { m.show(!!(profile.save && profile.save.admin) && scenes.name !== 'title'); return m; }).catch(() => { panel = null; });
  };

  scenes.go('title');
  progress(1);

  startLoop({
    update() {
      if (scenes.cur) scenes.cur.update();
    },
    render(alpha, dt) {
      quality.sample(dt);
      if (scenes.name === 'level' || scenes.name === 'dojo' || scenes.name === 'map') quality.governor(dt);
      g.imageSmoothingEnabled = false;
      const vw = display.vw, vh = display.vh;
      if (scenes.cur) scenes.cur.render(g, vw, vh, dt);
      scenes.drawWipe(g, vw, vh, dt);
    },
    timeScale() {
      return scenes.cur && scenes.cur.timeScale ? scenes.cur.timeScale() : 1;
    },
  });

  // Hooks for the bot harness and debugging (read-mostly).
  window.__game = {
    scenes, display, input, settings, quality, profile, saves,
    get world() { return scenes.name === 'level' ? levelScene.world : scenes.name === 'dojo' ? dojoScene.world : null; },
    get map() { return scenes.name === 'map' ? mapScene : null; },
    get scene() { return scenes.name; },
    get paused() { return levelScene.paused; },
  };
  window.__ready = performance.now();
  document.documentElement.dataset.ready = '1';
  registerPwa();
}

boot();
