// The dojo scene: one arena that runs any of the dojo games (this folder has a
// small file for each). A game gives a level, a start state, an update and what
// to say at the end; everything else (world, HUD, pause, results) is shared.
import { h, btn, openOverlay, overlayCount, closeTop, uiRoot } from '../../ui/dom.js';
import { touchUI } from '../../ui/touch.js';
import { openSettings } from '../../ui/settingsPanel.js';
import { scenes } from '../manager.js';
import { profile } from '../../profile.js';
import { World } from '../../sim/world.js';
import { WorldRenderer } from '../../render/worldRenderer.js';
import { PowerCloseup, closeupTrigger } from '../../render/powerCloseup.js';
import { Hud } from '../../render/hud.js';
import { Rng } from '../../../core/rng.js';
import { input } from '../../../core/input.js';
import { display } from '../../../core/display.js';
import { settings } from '../../../core/settings.js';
import { audio } from '../../../core/audio.js';
import { font } from '../../../gfx/font.js';
import { healthBars } from '../../progress.js';
import { achievements } from '../../achievements.js';
import { MEDALS, MEDAL_COLORS } from './common.js';
import { plainStats } from './lessons.js';
import { trials } from './trials.js';
import { endless } from './endless.js';
import { school } from './school.js';
import { parry } from './parry.js';
import { toss } from './toss.js';

export const GAMES = { trials, endless, school, parry, toss };

export function medalText(goals, unit) {
  return MEDALS.map((m, i) => m[0].toUpperCase() + m.slice(1) + ' ' + goals[i]).join(' \u00B7 ') + ' ' + unit;
}

const assist = () => settings.aimAssist === 'on' || (settings.aimAssist === 'auto' && input.mode === 'touch');

export const dojoScene = {
  renderer: new WorldRenderer(),
  hud: new Hud(),
  enter(opts = {}) {
    touchUI.show(true); // first: on a phone held upright this makes the view shorter
    const save = profile.save;
    const game = (this.game = GAMES[opts.game] || trials);
    this.opts = opts;
    this.vw = display.vw;
    const seed = opts.seed != null ? opts.seed : game.seed ? game.seed(opts) : (Date.now() & 0x7fffffff) >>> 0;
    this.rng = new Rng(seed);
    this.world = new World({
      levelData: game.level(save), stats: game.stats ? game.stats(save) : game.gear ? profile.stats() : plainStats(), name: save.name, seed, viewW: display.vw, viewH: display.vh,
      difficulty: save.difficulty, bars: healthBars(save), food: game.gear ? { ...save.food } : {}, quick: save.quick, aimAssist: assist(),
    });
    this.world.loot = game.loot;
    this.world.lanterns = 0;
    this.world.camera.setView(display.vw, display.vh);
    this.renderer.setWorld(this.world, profile.gear());
    this.renderer.levelBanner = null; // the game's own banner is smaller
    this.hud.reset(this.world);
    this.over = this.ending = this.paused = false;
    this.banner = this.fin = null;
    this.st = game.start(this, opts);
    this.say(game.title.toUpperCase());
    this.btns = h('div', { class: 'hudbtns' }, h('button', { class: 'hbtn', type: 'button', title: 'Pause (Esc)', onclick: () => this.openPause() }, '\u275A\u275A'));
    uiRoot().appendChild(this.btns);
    this.unResize = display.onResize(() => {
      if (!this.world) return;
      this.vw = display.vw;
      this.world.camera.setView(display.vw, display.vh);
      this.world.camera.clamp(this.world.level);
    });
    audio.music('dojo');
  },
  exit() {
    touchUI.show(false);
    if (this.btns) this.btns.remove();
    if (this.unResize) this.unResize();
    this.pause(false);
    this.world = this.fin = this.st = null;
  },
  pause(on) {
    this.paused = on;
    input.enabled = !on;
    if (on) input.clear();
    else input.resetLatch();
  },
  onBlur() {
    if (this.world && !this.paused && !this.over) this.openPause();
  },
  openPause() {
    if (this.paused || this.over || !this.world) return;
    this.pause(true);
    const ov = openOverlay(h('div', { class: 'panel narrow pause' },
      h('h2', {}, this.game.title),
      h('p', { class: 'small' }, this.game.desc),
      h('div', { class: 'menu' },
        btn('Resume', () => ov.close()),
        btn('Settings', () => openSettings(), 'alt'),
        btn('Start again', () => scenes.go('dojo', this.opts), 'alt'),
        btn('Stop here', () => { ov.close(); this.finish(); }, 'alt'))),
    { onClose: () => this.pause(false) });
  },
  timeScale() {
    if (!this.world || this.paused || this.fin) return 1;
    return (this.world.selectorOpen ? 0.3 : this.world.timeScale()) * (settings.gameSpeed || 1);
  },
  toWorld(x, y) {
    const c = this.world.camera;
    return { x: x + Math.round(c.x), y: y + Math.round(c.y) };
  },
  // ---------- for the games ----------
  say(text, color = '#ffcf4a') { this.banner = { text, color, t: 0 }; },
  float(x, y, text, color) { this.renderer.parts.text(x, y, text, color); },
  end() { this.ending = true; },

  finish() {
    if (this.over) return;
    this.over = true;
    const save = profile.save;
    const w = this.world;
    save.dojo = save.dojo || { best: 0, daily: {} };
    const r = this.game.finish(this, w, save);
    if (this.game.loot !== 'none') {
      save.gold += w.run.gold;
      r.rows.push(['Gold', '\u25CF ' + w.run.gold]);
      for (const k in w.run.killsBy) {
        save.stats.killsBy[k] = (save.stats.killsBy[k] || 0) + w.run.killsBy[k];
        const e = (save.pedia[k] = save.pedia[k] || { kills: 0, els: {} });
        e.kills += w.run.killsBy[k];
      }
      save.stats.kills += w.run.kills;
    }
    save.stats.playTime = (save.stats.playTime || 0) + w.run.frames / 60;
    achievements.check(save, {});
    profile.write();
    touchUI.show(false);
    this.pause(true);
    const goals = this.game.goals;
    if (r.medal) audio.play('fanfare');
    const again = r.again || [['Again', this.opts]];
    openOverlay(h('div', { class: 'panel narrow dojoend' },
      h('h2', {}, r.heading),
      goals && r.medal != null ? h('div', { class: 'medals' }, MEDALS.map((m, i) => h('div', { class: 'medal' + (r.medal > i ? ' on' : ''), style: { color: MEDAL_COLORS[m] } }, h('span', { class: 'mi' }, '\u25C9'), h('span', {}, goals[i])))) : null,
      h('table', { class: 'stats' }, r.rows.map(([k, v]) => h('tr', {}, h('td', {}, k), h('td', {}, String(v))))),
      r.paid && r.paid.length ? h('div', { class: 'small hl' }, 'You earned: ' + r.paid.join(' \u00B7 ')) : r.note ? h('div', { class: 'small' }, r.note) : null,
      h('div', { class: 'row-end' },
        again.map(([label, o], i) => btn(label, () => scenes.go('dojo', { game: this.game.id, ...o }), i ? 'alt' : '')),
        btn('Back to the village', () => scenes.go('map'), 'alt')),
    ), { closable: false });
  },

  update() {
    const w = this.world;
    if (!w) return;
    input.noDrag = !!this.world && this.world.stats.weapon === 'spear';
    const f = input.consume((x, y) => this.toWorld(x, y));
    if (touchUI.waiting) return;
    if (this.over || this.paused || overlayCount()) {
      if (f.pause && overlayCount()) closeTop();
      return;
    }
    if (f.pause) return this.openPause();
    if (this.fin) {
      if (this.fin.t > 3 && (f.slash || f.swipe || f.jump || f.special)) this.fin.skip();
      const ev = this.fin.update();
      if (ev) this.renderer.handle(ev);
      if (this.fin.done) this.fin = null;
      return;
    }
    w.aimAssist = assist();
    this.renderer.touchMode = input.mode === 'touch';
    w.step(f);
    const ev = w.drainEvents();
    this.game.update(this, w, ev);
    if (this.banner && ++this.banner.t > 90) this.banner = null;
    if (this.ending || (w.player.state === 'dead' && w.player.deadT > 80)) {
      this.renderer.handle(ev);
      return this.finish();
    }
    const pow = closeupTrigger(ev);
    if (pow) {
      this.fin = new PowerCloseup(this.renderer, w, pow, ev);
      return;
    }
    this.renderer.handle(ev);
    this.renderer.tick();
  },
  render(g, vw, vh) {
    const w = this.world;
    if (!w) return;
    touchUI.sync(w);
    if (this.fin && !this.fin.keepHud) return this.fin.draw(g, vw, vh);
    if (this.fin) this.fin.draw(g, vw, vh);
    else this.renderer.draw(g, vw, vh);
    this.hud.draw(g, w, this.renderer, vw, vh, { rightInset: 44, mode: input.mode });
    font.draw(g, this.game.label(this), 6, 16, '#ffcf4a');
    if (this.game.draw) this.game.draw(this, g, vw, vh, w);
    if (this.banner) {
      const a = Math.min(1, this.banner.t / 10, (90 - this.banner.t) / 15);
      g.globalAlpha = Math.max(0, a);
      const sc = font.measure(this.banner.text) * 2 > vw - 12 ? 1 : 2;
      font.draw(g, this.banner.text, Math.round(vw / 2), Math.round(vh * (this.game.id === 'school' ? 0.56 : 0.3)), this.banner.color, { align: 'center', scale: sc });
      g.globalAlpha = 1;
    }
  },
};
