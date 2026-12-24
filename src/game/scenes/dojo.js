// Dojo Trials (M4): endless seeded waves in a walled arena. A daily seed gives
// everyone the same waves each day; best waves are saved per day and overall,
// and milestones (every 5 waves) pay out once.
import { h, btn, openOverlay, overlayCount, closeTop, uiRoot, toast } from '../ui/dom.js';
import { touchUI } from '../ui/touch.js';
import { scenes } from './manager.js';
import { profile } from '../profile.js';
import { World } from '../sim/world.js';
import { LevelBuilder } from '../sim/level.js';
import { WorldRenderer } from '../render/worldRenderer.js';
import { Hud } from '../render/hud.js';
import { Rng, hashStr } from '../../core/rng.js';
import { addItem, ownsItem } from '../../core/save.js';
import { rollItem } from '../sim/loot.js';
import { input } from '../../core/input.js';
import { display } from '../../core/display.js';
import { settings } from '../../core/settings.js';
import { audio } from '../../core/audio.js';
import { font } from '../../gfx/font.js';
import { healthBars, currentAct } from '../progress.js';
import { achievements } from '../achievements.js';
import { ITEMS } from '../../data/items.js';

export const MILESTONES = [
  { wave: 5, gold: 100 },
  { wave: 10, gold: 200, minRarity: 'rare' },
  { wave: 15, gold: 300 },
  { wave: 20, gold: 400, minRarity: 'epic' },
  { wave: 25, gold: 600, minRarity: 'legendary' },
  { wave: 35, gold: 900, minRarity: 'legendary' },
  { wave: 50, gold: 1500, item: 'phantom_hakama' }, // secret mythical armour
];

export function dailySeed(d = new Date()) {
  return hashStr('dojo:' + d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCDate());
}
export const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);

export function arenaLevel() {
  const b = new LevelBuilder(36, 16);
  b.ground(0, 36, 13, 2);
  b.stone(0, 0, 1, 13);
  b.stone(35, 0, 1, 13);
  b.platform(5, 9, 5);
  b.platform(26, 9, 5);
  b.platform(15, 6, 6);
  b.spawn('player', 17, 12);
  b.meta = { name: 'Dojo Trials', id: 'dojo', biome: 'orchard', music: 'dojo', secrets: 0 };
  return b.build();
}

// Wave composition: more and tougher fruit as waves climb; a Captain every 5th.
export function waveSpec(rng, n) {
  const pool = [['apple', 3], ['cherry', 2], ['grape', n >= 3 ? 2 : 0], ['banana', n >= 4 ? 2 : 0], ['coconut', n >= 6 ? 2 : 0], ['watermelon', n >= 8 ? 1.5 : 0], ['pineapple', n >= 10 ? 1.5 : 0]].filter((e) => e[1] > 0);
  if (n % 5 === 0) {
    const caps = ['captain_ringo', 'captain_sakuranbo', 'captain_budou', 'captain_bananza', 'captain_kokonattsu', 'captain_suika', 'captain_kinringo', 'captain_futago', 'captain_kyoho'];
    return [{ type: caps[Math.min(caps.length - 1, n / 5 - 1 + Math.floor(rng.next() * 2))], hpMult: 0.6 + n * 0.02 }];
  }
  const count = Math.min(10, 2 + Math.floor(n * 0.7));
  const out = [];
  for (let i = 0; i < count; i++) out.push({ type: rng.weighted(pool), hpMult: 1 + n * 0.04, mods: n >= 12 && rng.chance(0.15 + n * 0.005) ? [rng.pick(['swift', 'armoured', 'spiked'])] : undefined, glowing: rng.chance(0.06) });
  return out;
}

export const dojoScene = {
  renderer: new WorldRenderer(),
  hud: new Hud(),
  enter({ daily = true } = {}) {
    const save = profile.save;
    this.daily = daily;
    this.seed = daily ? dailySeed() : (Date.now() & 0x7fffffff) >>> 0;
    this.rng = new Rng(this.seed);
    this.world = new World({
      levelData: arenaLevel(), stats: profile.stats(), name: save.name, seed: this.seed, viewW: display.vw, viewH: display.vh,
      difficulty: save.difficulty, bars: healthBars(save), food: { ...save.food }, quick: save.quick, aimAssist: settings.aimAssist === 'on' || (settings.aimAssist === 'auto' && input.mode === 'touch'),
    });
    this.world.lanterns = 0;
    this.world.camera.setView(display.vw, display.vh);
    this.renderer.setWorld(this.world, profile.gear());
    this.renderer.levelBanner = { text: 'DOJO TRIALS', t: 0 };
    this.hud.reset(this.world);
    this.wave = 0;
    this.waveT = 90;
    this.over = false;
    this.paused = false;
    touchUI.show(true);
    this.btns = h('div', { class: 'hudbtns' }, h('button', { class: 'hbtn', type: 'button', onclick: () => this.quit() }, '\u2715'));
    uiRoot().appendChild(this.btns);
    audio.music('dojo');
  },
  exit() {
    touchUI.show(false);
    if (this.btns) this.btns.remove();
    this.world = null;
  },
  quit() {
    if (this.over) return;
    this.end();
  },
  timeScale() {
    return this.world && !this.paused ? this.world.timeScale() : 1;
  },
  toWorld(x, y) {
    const c = this.world.camera;
    return { x: x + Math.round(c.x), y: y + Math.round(c.y) };
  },
  spawnWave() {
    this.wave++;
    const w = this.world;
    const spec = waveSpec(this.rng, this.wave);
    spec.forEach((s, i) => {
      const side = i % 2 ? 1 : -1;
      const x = (18 + side * (6 + (i % 4) * 3)) * 16 + 8;
      const f = w.addFruit(s.type, x, 40 + (i % 3) * 10, { hpMult: s.hpMult, mods: s.mods, glowing: s.glowing });
      f.aggro = true;
      if (f.boss) {
        w.boss = f;
        w.arena = { triggered: true, gateX: 0, gateTop: 0, gateBottom: 0, x1: 36 };
      }
    });
    w.emit('combo', { n: 0 });
    this.banner = { text: 'WAVE ' + this.wave, t: 0 };
    audio.play(this.wave % 5 === 0 ? 'bossIntro' : 'checkpoint');
  },
  end() {
    this.over = true;
    const save = profile.save;
    const w = this.world;
    const waves = Math.max(0, this.wave - (w.fruits.some((f) => !f.dead) ? 1 : 0));
    save.dojo = save.dojo || { best: 0, daily: {}, milestones: [] };
    save.dojo.milestones = save.dojo.milestones || [];
    const newBest = waves > (save.dojo.best || 0);
    save.dojo.best = Math.max(save.dojo.best || 0, waves);
    if (this.daily) save.dojo.daily[dayKey()] = Math.max(save.dojo.daily[dayKey()] || 0, waves);
    save.gold += w.run.gold;
    const rewards = [];
    const rng = new Rng(hashStr('dojo-ms:' + save.seed));
    for (const m of MILESTONES) {
      if (waves < m.wave || save.dojo.milestones.includes(m.wave)) continue;
      save.dojo.milestones.push(m.wave);
      save.gold += m.gold;
      let label = m.gold + ' gold';
      if (m.minRarity) {
        const id = rollItem(rng, { minRarity: m.minRarity, act: currentAct(save) });
        if (id) { addItem(save, id); label += ' + ' + ITEMS[id].name; }
      }
      if (m.item && ITEMS[m.item] && !ownsItem(save, m.item)) {
        addItem(save, m.item);
        label += ' + ' + ITEMS[m.item].name;
      }
      rewards.push('Wave ' + m.wave + ': ' + label);
    }
    for (const k in w.run.killsBy) {
      save.stats.killsBy[k] = (save.stats.killsBy[k] || 0) + w.run.killsBy[k];
      const e = (save.pedia[k] = save.pedia[k] || { kills: 0, els: {} });
      e.kills += w.run.killsBy[k];
    }
    save.stats.kills += w.run.kills;
    save.stats.playTime = (save.stats.playTime || 0) + w.run.frames / 60;
    achievements.check(save, {});
    profile.write();
    touchUI.show(false);
    const ov = openOverlay(h('div', { class: 'panel narrow' },
      h('h2', {}, 'Trial over'),
      h('table', { class: 'stats' },
        h('tr', {}, h('td', {}, 'Waves survived'), h('td', {}, waves + (newBest ? '  NEW BEST!' : ''))),
        h('tr', {}, h('td', {}, 'Best ever'), h('td', {}, String(save.dojo.best))),
        h('tr', {}, h('td', {}, "Today's best"), h('td', {}, String(save.dojo.daily[dayKey()] || 0))),
        h('tr', {}, h('td', {}, 'Fruit sliced'), h('td', {}, String(w.run.kills))),
        h('tr', {}, h('td', {}, 'Gold'), h('td', {}, '\u25CF ' + w.run.gold))),
      rewards.length ? h('div', { class: 'small hl' }, 'Milestones: ' + rewards.join(' \u00B7 ')) : h('div', { class: 'small' }, 'Milestones pay out at waves 5, 10, 15, 20 and 25.'),
      h('div', { class: 'row-end' }, btn('Again (daily seed)', () => scenes.go('dojo', { daily: true }), 'alt'), btn('Random seed', () => scenes.go('dojo', { daily: false }), 'alt'), btn('Back to map', () => scenes.go('map'))),
    ), { closable: false });
    void ov;
  },
  update() {
    const w = this.world;
    if (!w) return;
    const f = input.consume((x, y) => this.toWorld(x, y));
    if (this.over || overlayCount()) {
      if (f.pause && overlayCount()) closeTop();
      return;
    }
    if (f.pause) return this.end();
    w.aimAssist = settings.aimAssist === 'on' || (settings.aimAssist === 'auto' && input.mode === 'touch');
    this.renderer.touchMode = input.mode === 'touch';
    w.step(f);
    this.renderer.handle(w.drainEvents());
    this.renderer.tick();
    if (this.banner && ++this.banner.t > 90) this.banner = null;
    const alive = w.fruits.some((fr) => !fr.dead);
    if (!alive) {
      if (--this.waveT <= 0) {
        this.waveT = 120;
        if (this.wave > 0) w.heal(Math.round(w.player.maxHp * 0.15));
        w.boss = null;
        w.arena = null;
        this.spawnWave();
      }
    }
    if (w.player.state === 'dead' && w.player.deadT > 80) this.end();
  },
  render(g, vw, vh) {
    const w = this.world;
    if (!w) return;
    this.renderer.draw(g, vw, vh);
    this.hud.draw(g, w, this.renderer, vw, vh, { rightInset: 44, mode: input.mode });
    font.draw(g, 'WAVE ' + this.wave, 6, 16, '#ffcf4a');
    if (this.banner) {
      const a = Math.min(1, this.banner.t / 10, (90 - this.banner.t) / 15);
      g.globalAlpha = Math.max(0, a);
      font.draw(g, this.banner.text, Math.round(vw / 2), Math.round(vh * 0.3), '#ffcf4a', { align: 'center', scale: 2 });
      g.globalAlpha = 1;
    }
  },
};

export { toast };
