// Level scene: runs the World, renderer and HUD; cutscenes; pause, quick
// loadout, death (lanterns / smoke bomb) and results overlays; banks the run.
import { h, btn, openOverlay, linksRow, overlayCount, closeTop, uiRoot, toast, pixelImg } from '../ui/dom.js';
import { openGear, reveal } from '../ui/gear.js';
import { celebrateSets, newFullSets } from '../ui/sets.js';
import { openSettings } from '../ui/settingsPanel.js';
import { touchUI } from '../ui/touch.js';
import { confirmBox } from './title.js';
import { scenes } from './manager.js';
import { partDef } from '../../data/mace.js';
import { profile } from '../profile.js';
import { World } from '../sim/world.js';
import { WorldRenderer, itemIcon } from '../render/worldRenderer.js';
import { Hud, fmtTime } from '../render/hud.js';
import { Finisher, finisherTrigger } from '../render/finisher.js';
import { PowerCloseup, closeupTrigger } from '../render/powerCloseup.js';
import { combosFor, comboInput } from '../../data/combos.js';
import { Cutscene } from '../cutscene.js';
import { CUTSCENES } from '../../data/cutscenes.js';
import { getLevel, levelDef, pathReady, loadPath } from '../../data/levels.js';
import { pathOfLevel } from '../../data/paths.js';
import { ITEMS } from '../../data/items.js';
import { RARITY } from '../../data/rarity.js';
import { DYES } from '../../data/dyes.js';
import { FOOD } from '../../data/food.js';
import { isCampaignLevel } from '../../core/save.js';
import { isLastLevel } from '../../data/campaign.js';
import { bankRun, healthBars, foundSecrets, starCount } from '../progress.js';
import { input } from '../../core/input.js';
import { display } from '../../core/display.js';
import { settings } from '../../core/settings.js';
import { quality } from '../../core/quality.js';
import { audio } from '../../core/audio.js';
import { font } from '../../gfx/font.js';
import { achievements } from '../achievements.js';

// The scenes an act's last level ends on (whatever number that is).
export function endScenes(id) {
  const road = pathOfLevel(id);
  if (road && id.endsWith('-20')) return [[road + '_end', true]];
  if (!isCampaignLevel(id) || !isLastLevel(id)) return [];
  const a = parseInt(id, 10);
  return a === 1 ? [['act1_end', false], ['dash_tutorial', false]] : a === 6 ? [['ending', true]] : [['act' + a + '_end', false]];
}

export const levelScene = {
  world: null,
  renderer: new WorldRenderer(),
  hud: new Hud(),
  paused: false,
  modal: null,
  cut: null,
  queue: [],

  enter({ levelId = '1-1', seed, practice = false, weapon } = {}) {
    this.weapon = practice ? weapon : undefined; // the dojo lets you try another one
    this.levelId = levelId;
    this.world = null;
    if (!pathReady(levelId)) {
      // the road of a weapon is fetched the first time it is walked
      const back = () => { if (scenes.cur === this && !this.world) { toast('Could not load this road. Check your connection.'); scenes.go('map'); } };
      loadPath(pathOfLevel(levelId)).then(() => { if (scenes.cur === this && this.levelId === levelId) scenes.go('level', { levelId, seed, practice, weapon }); }, back);
      return;
    }
    this.def = levelDef(levelId);
    this.practice = practice || !this.def;
    const save = profile.save;
    const stats = profile.stats(this.weapon);
    this.fin = null;
    this.finAt = -9999;
    this.world = new World({
      levelData: getLevel(levelId),
      stats,
      name: save.name,
      seed: seed ?? ((Date.now() & 0x7fffffff) >>> 0),
      viewW: display.vw,
      viewH: display.vh,
      difficulty: save.difficulty || 'normal',
      bars: healthBars(save),
      bossRewards: [],
      aimAssist: this.aimAssist(),
      food: { ...save.food },
      quick: save.quick,
      foundSecrets: foundSecrets(save, levelId),
      ng: this.practice ? 0 : save.ng || 0,
      scrollSlow: settings.roadSpeed || 1,
      cheat: save.admin ? (save.cheats = save.cheats || {}) : null,
    });
    this.renderer.setWorld(this.world, profile.gear(this.weapon));
    this.hud.reset(this.world);
    this.paused = false;
    this.modal = null;
    this.cut = null;
    this.queue = [];
    this.merchantCue = false;
    this.ended = false;
    this.banked = null;
    touchUI.show(true);
    this.buildButtons();
    this.unResize = display.onResize(() => {
      if (!this.world) return;
      this.world.camera.setView(display.vw, display.vh);
      this.world.camera.clamp(this.world.level);
    });
    this.world.camera.setView(display.vw, display.vh);
    this.fps = { t: 0, n: 0, v: 0 };
    audio.music(this.world.level.meta.music || 'orchard');
    // a set finished on the way here (or picked at the forge) shows its power
    const sets = () => {
      if (this.practice || !newFullSets(save, stats).length) return;
      this.pause(true);
      celebrateSets(stats, () => this.pause(false));
    };
    if (levelId === '1-1') this.story('level_1_1', { then: sets });
    else sets();
  },

  exit() {
    touchUI.show(false);
    if (this.btns) this.btns.remove();
    this.btns = null;
    if (this.unResize) this.unResize();
    this.unResize = null;
    this.world = null;
    this.cut = null;
  },

  aimAssist() {
    return settings.aimAssist === 'on' || (settings.aimAssist === 'auto' && input.mode === 'touch');
  },

  buildButtons() {
    if (this.btns) this.btns.remove();
    this.btns = h('div', { class: 'hudbtns' },
      h('button', { class: 'hbtn', type: 'button', title: 'Loadout (E)', onclick: () => this.openLoadout() }, '\u2694'),
      h('button', { class: 'hbtn', type: 'button', title: 'Pause (Esc)', onclick: () => this.openPause() }, '\u275A\u275A'),
    );
    uiRoot().appendChild(this.btns);
  },

  toWorld(x, y) {
    const c = this.world.camera;
    return { x: x + Math.round(c.x), y: y + Math.round(c.y) };
  },

  timeScale() {
    const w = this.world;
    if (!w || this.paused || this.cut || this.fin) return 1;
    return (w.selectorOpen ? 0.3 : w.timeScale()) * (settings.gameSpeed || 1);
  },

  pause(on) {
    this.paused = on;
    input.enabled = !on;
    if (on) input.clear();
    else input.resetLatch();
  },

  // ---------- cutscenes ----------
  // Plays a script once per save (seen flags), unless force.
  story(id, { force = false, then } = {}) {
    const save = profile.save;
    const sc = CUTSCENES[id];
    if (!sc) return then && then();
    if (!force && save.seen[id]) return then && then();
    save.seen[id] = true;
    profile.write();
    if (settings.skipSeen && !sc.important && !force) return then && then();
    this.queue.push({ id, then });
    if (!this.cut) this.nextCut();
  },
  nextCut() {
    const job = this.queue.shift();
    if (!job) {
      this.cut = null;
      return;
    }
    if (job.id === null) {
      this.cut = null;
      return job.then();
    }
    touchUI.show(false);
    this.cut = new Cutscene(CUTSCENES[job.id], {
      playerName: profile.save.name,
      hooks: {
        shake: (m, t) => this.renderer.shake(m, t),
        banner: (t, c) => this.renderer.banner(t, c),
        ended: () => {
          const save = profile.save;
          save.flags.ended = true;
          save.flags['ended' + (save.ng || 0)] = true;
          profile.write();
          achievements.check(save, {});
        },
        // a road walked to its end (kept through New Game+)
        roadEnded: () => {
          const save = profile.save;
          save.flags['road_' + pathOfLevel(this.levelId)] = true;
          profile.write();
          achievements.check(save, {});
        },
      },
      onEnd: () => {
        this.cut = null;
        input.resetLatch();
        if (!this.ended) touchUI.show(true);
        if (job.then) job.then();
        if (!this.cut) this.nextCut();
      },
    });
  },

  // ---------- overlays ----------
  openPause() {
    if (this.paused || !this.world || this.ended) return;
    audio.play('ui');
    this.pause(true);
    const w = this.world;
    const smoke = (w.food.smoke_bomb || 0) > 0 && w.quick.includes('smoke_bomb');
    const ov = openOverlay(h('div', { class: 'panel narrow pause' },
      h('h2', {}, 'Paused'),
      h('div', { class: 'small' }, (w.level.meta.name || '') + ' \u00B7 ' + fmtTime(w.run.frames) + ' \u00B7 ' + w.run.kills + ' sliced \u00B7 \u25CF ' + w.run.gold),
      h('div', { class: 'menu' },
        btn('Resume', () => ov.close()),
        btn('Loadout', () => { ov.close(); this.openLoadout(); }, 'alt'),
        btn('Settings', () => openSettings(), 'alt'),
        btn('Combos', () => this.openCombos(), 'alt'),
        smoke ? btn('Smoke bomb: escape with loot (' + w.food.smoke_bomb + ')', () => { ov.close(); w.useItem(w.quick.indexOf('smoke_bomb')); }, 'alt') : null,
        btn('Restart level', () => confirmBox('Restart? Loot from this run will be lost.', () => { this.finish('fail'); scenes.go('level', { levelId: this.levelId, practice: this.practice, weapon: this.weapon }); }), 'alt'),
        btn('Quit to map', () => confirmBox('Leave the level? Loot from this run will be lost.', () => { this.finish('fail'); scenes.go('map'); }), 'alt'),
      ),
      linksRow(),
    ), { onClose: () => this.pause(false) });
    this.modal = ov;
  },

  // The cutting combos: what to press on this device, how hard each hits.
  openCombos() {
    const ov = openOverlay(h('div', { class: 'panel narrow combos' },
      h('h2', {}, 'Cutting combos'),
      h('div', { class: 'small' }, 'The harder a combo is to pull off, the harder it hits.'),
      h('div', { class: 'combo-list' },
        ...combosFor(!!this.world.stats.second, this.world.stats.weapon).map((c) => h('div', { class: 'combo-row' },
          h('div', { class: 'combo-head' }, h('b', {}, c.name), h('span', { class: 'keys' }, comboInput(c.id))),
          h('div', { class: 'small' }, c.does),
          h('div', { class: 'small power' }, 'Damage ' + c.power),
        )),
      ),
      h('div', { class: 'menu' }, btn('Back', () => ov.close())),
    ));
  },

  openLoadout() {
    if (this.paused || !this.world || this.ended) return;
    this.pause(true);
    this.modal = openGear({
      full: false,
      title: 'Loadout',
      onChange: () => {
        const w = this.world;
        w.applyStats(profile.stats(this.weapon));
        this.renderer.setGear(profile.gear(this.weapon));
      },
      onClose: () => this.pause(false),
    });
  },

  openDeath() {
    this.pause(true);
    const w = this.world;
    const can = w.canRespawn();
    const smoke = (w.food.smoke_bomb || 0) > 0;
    const ov = openOverlay(h('div', { class: 'panel narrow death' },
      h('h2', {}, 'You fell'),
      h('p', { class: 'small' }, can
        ? 'Relight a lantern to return to the last shrine with full health. Your loot is kept.'
        : smoke ? 'No lanterns left. A smoke bomb gets you out with everything you found.' : 'No lanterns left. The loot from this run is lost.'),
      h('div', { class: 'menu' },
        can ? btn('Relight lantern (' + w.lanterns + ' left)', () => { closeIt(); w.respawn(); }) : null,
        smoke ? btn('Smoke bomb: escape with loot (' + w.food.smoke_bomb + ')', () => { closeIt(); this.smokeOut(); }, can ? 'alt' : '') : null,
        btn('Restart level', () => { this.finish('fail'); scenes.go('level', { levelId: this.levelId, practice: this.practice, weapon: this.weapon }); }, can || smoke ? 'alt' : ''),
        btn('Return to map', () => { this.finish('fail'); scenes.go('map'); }, 'alt'),
      ),
    ), { closable: false });
    const closeIt = () => {
      ov.close();
      this.pause(false);
    };
    this.modal = ov;
  },

  // Escape from the death screen: revive in a puff of smoke, then leave.
  smokeOut() {
    const w = this.world;
    w.food.smoke_bomb--;
    w.run.foodUsed.smoke_bomb = (w.run.foodUsed.smoke_bomb || 0) + 1;
    w.state = 'escaped';
    this.openResults('escape');
  },

  // Bank the run once.
  finish(outcome) {
    if (this.banked) return this.banked;
    const save = profile.save;
    const res = this.practice ? { outcome, stars: null, rewards: [], starRewards: [], quests: [] } : bankRun(save, this.levelId, this.world, outcome);
    if (this.practice && outcome !== 'fail') {
      // practice runs (dojo) keep gold only
      save.gold += this.world.run.gold;
    }
    const st = this.world.stats;
    const fullSet = Object.values(st.sets || {}).some((n) => n >= 4);
    achievements.check(save, { run: this.world.run, levelId: this.levelId, outcome, heavy: st.weightClass === 'heavy', fullSet });
    profile.write();
    this.banked = res;
    return res;
  },

  openResults(outcome = 'clear') {
    this.pause(true);
    this.ended = true;
    touchUI.show(false);
    const w = this.world;
    const run = w.run;
    const res = this.finish(outcome);
    const stat = (k, v) => h('tr', {}, h('td', {}, k), h('td', {}, String(v)));
    const items = run.items.map((id, i) => {
      const d = partDef(id);
      const r = RARITY[d.rarity];
      return h('div', { class: 'loot r-' + d.rarity, style: { animationDelay: 0.25 + i * 0.18 + 's', borderColor: r.color } },
        pixelImg(itemIcon(id, null, 18), 2), h('span', { style: { color: r.color } }, d.name));
    });
    const dyes = Object.entries(run.dyes).map(([d, n]) => h('div', { class: 'loot' }, h('span', { class: 'sw', style: { background: DYES[d].color } }), DYES[d].name + ' dye \u00D7' + n));
    const food = Object.entries(run.food).map(([k, n]) => h('div', { class: 'loot' }, FOOD[k].name + ' \u00D7' + n));
    const rewards = (res.rewards || []).map((r) => r.item ? h('div', { class: 'loot r-' + ITEMS[r.item].rarity, style: { borderColor: RARITY[ITEMS[r.item].rarity].color } },
      pixelImg(itemIcon(r.item, null, 18), 2), h('span', { style: { color: RARITY[ITEMS[r.item].rarity].color } }, partDef(r.item).name + (r.key ? ' (key part)' : ''))) : null);
    let starsEl = null;
    if (res.stars) {
      const m = res.stars.mask;
      const lab = ['Cleared', 'Boss: no damage', 'All secrets'];
      starsEl = h('div', { class: 'stars' }, lab.map((t, i) => h('div', { class: 'star' + (m & (1 << i) ? ' on' : '') + (res.stars.gained & (1 << i) ? ' new' : ''), style: { animationDelay: 0.3 + i * 0.3 + 's' } },
        h('span', { class: 'si' }, '\u2605'), h('span', {}, t))));
    }
    const title = outcome === 'escape' ? 'Escaped!' : 'Road cleared!';
    const ov = openOverlay(h('div', { class: 'panel results' },
      h('div', { class: 'stamp' }, outcome === 'escape' ? '\u2601' : '\u2605'),
      h('h2', {}, title),
      starsEl,
      h('table', { class: 'stats' },
        outcome === 'clear' ? stat('Time', fmtTime(run.frames) + (res.newBest ? '  NEW BEST!' : '')) : null,
        stat('Fruit sliced', run.kills),
        stat('Best combo', run.maxCombo),
        stat('Perfect parries', run.perfectParries),
        stat('Perfect cuts', run.perfectCuts),
        stat('Secrets', w.chests.filter((c) => c.found || c.opened).length + ' / ' + w.secretsTotal),
        stat('Gold', '\u25CF ' + run.gold),
      ),
      h('h3', {}, 'Loot'),
      h('div', { class: 'lootlist' }, items.length || dyes.length || food.length || rewards.length ? [...rewards, ...items, ...dyes, ...food] : h('span', { class: 'small' }, 'No gear this time.')),
      res.quests && res.quests.length ? h('div', { class: 'small hl' }, 'Side quest complete! Visit the village to claim your reward.') : null,
      res.starRewards && res.starRewards.length ? h('div', { class: 'small hl' }, 'Star reward: ' + res.starRewards.map((r) => r.label).join(', ')) : null,
      h('div', { class: 'row-end' },
        btn('Play again', () => scenes.go('level', { levelId: this.levelId, practice: this.practice, weapon: this.weapon }), 'alt'),
        btn('Continue', () => { ov.close(); this.afterResults(res); }),
      ),
    ), { closable: false });
    this.modal = ov;
    const key = run.items.find((id) => ITEMS[id].key) || (res.rewards || []).map((r) => r.item).find((id) => id && ITEMS[id].key);
    if (key) setTimeout(() => reveal(key), 900);
    audio.music(outcome === 'clear' ? 'victory' : null);
  },

  afterResults(res) {
    this.pause(false);
    const go = () => scenes.go('map', { arrived: this.levelId, unlocked: res.firstClear });
    if (res.outcome !== 'clear') return go();
    if (res.shopFound) this.story('merchant_thanks', { force: true });
    // the ending (6-10) plays after every first clear, once per New Game+ cycle
    for (const [id, force] of res.firstClear ? endScenes(this.levelId) : []) this.story(id, { force });
    if (res.secondSword) this.story('second_sword', { force: true });
    if (res.barGained) this.story('health_gain', { force: true });
    if (this.cut || this.queue.length) this.queue.push({ id: null, then: go });
    else go();
  },

  // ---------- loop ----------
  update() {
    const w = this.world;
    if (!w) return;
    input.noDrag = w.stats.weapon === 'spear';
    const f = input.consume((x, y) => this.toWorld(x, y));
    if (touchUI.waiting) return this.renderer.tick();
    if (this.cut) {
      if (this.fin) this.endFinisher();
      if (!this.paused) this.cut.update(f);
      this.renderer.tick();
      return;
    }
    if (this.queue.length && this.queue[0].id === null) {
      const j = this.queue.shift();
      return j.then();
    }
    if (this.paused) return;
    if (overlayCount() > 0) {
      if (f.pause) closeTop();
      return;
    }
    if (this.ended) return;
    if (f.pause) return this.openPause();
    if (this.fin) {
      // the finisher close-up: the world stands still until the cut lands
      if (this.fin.t > (this.fin.keepHud ? 3 : 8) && (f.slash || f.swipe || f.jump || f.special)) this.fin.skip();
      const held = this.fin.update();
      if (held) this.process(held);
      if (this.fin.done) this.endFinisher();
      return;
    }
    if (f.gear) return this.openLoadout();
    w.aimAssist = this.aimAssist();
    this.renderer.touchMode = input.mode === 'touch';
    const hs = w.hitstopT > 0;
    w.step(f);
    const ev = w.drainEvents();
    const trig = finisherTrigger(ev, w, this.finAt ?? -9999);
    if (trig) {
      // hold this frame's events back: they land with the cut
      this.finAt = w.frame;
      this.fin = new Finisher(this.renderer, w, trig, ev);
      return;
    }
    const pow = closeupTrigger(ev);
    if (pow) {
      this.fin = new PowerCloseup(this.renderer, w, pow, ev);
      return;
    }
    this.process(ev);
    if (!hs) this.renderer.tick();
    if (w.merchant && !w.merchant.rescued && !this.merchantCue && Math.abs(w.player.x - w.merchant.x) < 260) {
      this.merchantCue = true;
      this.story('merchant_rescue');
    }
    if (w.state === 'dead' && !this.modal) this.openDeath();
    if (w.state === 'cleared' && !this.modal) this.openResults('clear');
    if (w.state === 'escaped' && !this.modal) this.openResults('escape');
    if (this.modal && !document.body.contains(this.modal.el)) this.modal = null;
  },

  process(ev) {
    this.renderer.handle(ev);
    for (const e of ev) this.onEvent(e);
  },

  endFinisher() {
    const held = this.fin && this.fin.release();
    this.fin = null;
    this.renderer.poseOverride = null;
    this.renderer.finVictims = null;
    if (held) this.process(held);
  },

  onEvent(e) {
    const w = this.world;
    switch (e.type) {
      case 'bossIntro':
        audio.music('boss');
        if (e.cutscene) this.story(e.cutscene, { force: true, then: () => w.startBoss() });
        break;
      case 'rivalSeen':
        this.story(e.cut || 'rival_intro');
        break;
      case 'bossDead':
        audio.music(null);
        break;
      default:
        break;
    }
  },

  onBlur() {
    if (this.world && !this.paused && this.world.state === 'play' && !this.cut) this.openPause();
  },

  render(g, vw, vh, dt) {
    if (this.world) touchUI.sync(this.world);
    const w = this.world;
    if (!w) {
      g.fillStyle = '#0d0912';
      g.fillRect(0, 0, vw, vh);
      font.draw(g, 'LOADING...', vw >> 1, vh >> 1, '#ffcf4a', { align: 'center' });
      return;
    }
    if (this.cut) {
      const o = this.cut.offset();
      const c = w.camera;
      const ox = c.x, oy = c.y;
      c.x += o.x;
      c.y += o.y;
      this.renderer.draw(g, vw, vh);
      c.x = ox;
      c.y = oy;
      this.cut.draw(g, vw, vh);
    } else if (this.fin) {
      this.fin.draw(g, vw, vh);
      if (this.fin.keepHud) this.hud.draw(g, w, this.renderer, vw, vh, { rightInset: 64, mode: input.mode });
    } else {
      this.renderer.draw(g, vw, vh);
      this.hud.draw(g, w, this.renderer, vw, vh, { rightInset: 64, mode: input.mode });
      // interact hint over a nearby chest
      const t = !this.ended && w.interactTarget();
      if (t) {
        const c = w.camera;
        const txt = input.mode === 'touch' ? 'SLASH TO OPEN' : input.mode === 'pad' ? 'A: OPEN' : 'SPACE: OPEN';
        font.draw(g, txt, Math.round(t.x - c.x), Math.round(t.y - 28 - c.y), '#ffe07a', { align: 'center' });
      }
    }
    if (settings.showFps) {
      const F = this.fps;
      F.t += dt;
      F.n++;
      if (F.t > 500) {
        F.v = Math.round((F.n * 1000) / F.t);
        F.t = 0;
        F.n = 0;
      }
      font.draw(g, F.v + ' FPS ' + quality.tier.name.toUpperCase(), 4, 14, '#7dff8a');
    }
    if (this.modal && !document.body.contains(this.modal.el)) this.modal = null;
  },
};

export { starCount };
