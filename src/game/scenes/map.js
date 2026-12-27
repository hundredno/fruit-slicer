// World map scene (plan 3.10.2): walk your samurai around a 3/4-view
// overworld. Level icons with labels, best times and stars; locked, next,
// done and gated states; chests and food baskets; tap-to-walk; unlock
// animations; the village with its NPCs; physical gates between acts.
import { partDef } from '../../data/mace.js';
import { dollGear } from '../../core/a11y.js';
import { h, btn, openOverlay, overlayCount, closeTop, uiRoot, toast, pixelImg } from '../ui/dom.js';
import { openGear } from '../ui/gear.js';
import { openSettings } from '../ui/settingsPanel.js';
import { openVillage, openMenu } from '../ui/village.js';
import { touchUI } from '../ui/touch.js';
import { scenes } from './manager.js';
import { profile } from '../profile.js';
import { buildMap, MT, MTS, walkableTile, crossing, ACT_REGIONS } from '../../data/worldmap.js';
import { MapRenderer, buildingSprite } from '../render/mapRenderer.js';
import { bakeSamurai, drawSamurai, handOffset, headTop, sayaMouth } from '../../gfx/samurai.js';
import { bakeKatana, drawKatana } from '../../gfx/katanaArt.js';
import { bakeWeapon } from '../../gfx/maceArt.js';
import { drawBack, drawHeld } from '../render/maceFx.js';
import { drawSecond } from '../render/secondSword.js';
import { levelDef, loadPath } from '../../data/levels.js';
import { PATHS } from '../../data/paths.js';
import { FRUITS } from '../../data/fruits.js';
import { ITEMS } from '../../data/items.js';
import { RARITY } from '../../data/rarity.js';
import { FOOD } from '../../data/food.js';
import { DYES } from '../../data/dyes.js';
import { levelState, isCleared, roadOpen, starCount, foundSecrets, totalStars, addFood, canChoose, ACT_GATES } from '../progress.js';

// Map gate terrain -> the act whose key part crosses it.
const GATE_OF = { [MT.CHASM]: 2, [MT.LAVA]: 3, [MT.CLIFF]: 4, [MT.RUBBLE]: 5, [MT.FOG]: 6 };
const REGION_MUSIC = { 0: 'village', 2: 'caverns', 3: 'molten', 4: 'frost', 5: 'storm', 6: 'grove', 7: 'edge', 8: 'mountain', 9: 'lightning' };
const REVISIT_NEEDS = { secretRift: 'Dash-Slice', secretVent: 'Flame Guard' };
import { addItem, ownsItem } from '../../core/save.js';
import { rollItem, rollDye } from '../sim/loot.js';
import { Rng, hashStr } from '../../core/rng.js';
import { input } from '../../core/input.js';
import { display } from '../../core/display.js';
import { audio } from '../../core/audio.js';
import { font } from '../../gfx/font.js';
import { fmtTime } from '../render/hud.js';
import { itemIcon } from '../render/worldRenderer.js';
import { Particles, disc } from '../../gfx/particles.js';
import { achievements } from '../achievements.js';
import { smokeTarget } from '../smokeTravel.js';
import { openComingSoon } from '../ui/soon.js';
import { settings, PAD_NAMES } from '../../core/settings.js';
import { keyName } from '../../data/combos.js';
import { Cutscene } from '../cutscene.js';
import { CUTSCENES } from '../../data/cutscenes.js';

let MAP = null;
const SPEED = 1.3;
// smoke travel, in frames: wind up, throw, smoke fills, wipe, step out
const SMOKE = { throw: 10, burst: 18, wipe: 40, end: 76 };
const FEET = { w: 8, h: 5 };

export const mapScene = {
  enter({ arrived = null, unlocked = false, ngStart = false } = {}) {
    if (!profile.save && !profile.load()) return scenes.go('newgame');
    if (!MAP) MAP = buildMap();
    this.map = MAP;
    this.r = this.r || new MapRenderer(MAP);
    this.r.spiritSight = ownsItem(profile.save, ACT_GATES[6].item);
    this.r.keys = { gale: ownsItem(profile.save, ACT_GATES[4].item), stone: ownsItem(profile.save, ACT_GATES[5].item), spirit: this.r.spiritSight };
    this.parts = new Particles();
    this.t = 0;
    this.path = null;
    this.onArrive = null;
    this.cut = null;
    this.queue = [];
    this.dir = 'down';
    this.facing = 1;
    this.walkT = 0;
    this.movedAt = -99;
    this.region = null;
    this.burn = null; // thicket unlock animation
    this.focus = null; // camera pan target during unlocks
    this.smoke = null; // smoke travel
    const save = profile.save;
    const startNode = arrived && MAP.nodes[arrived];
    if (startNode) this.pos = { x: startNode.x * MTS + MTS, y: startNode.y * MTS + MTS + 30 };
    else if (save.map && save.map.x) this.pos = { x: save.map.x, y: save.map.y };
    else this.pos = { x: MAP.start[0] * MTS + 8, y: MAP.start[1] * MTS + 8 };
    if (!this.walkable(this.pos.x, this.pos.y)) this.pos = { x: MAP.start[0] * MTS + 8, y: MAP.start[1] * MTS + 8 };
    this.cam = { x: 0, y: 0 };
    this.snapCam();
    this.refreshLook();
    this.buildButtons();
    touchUI.show(false);
    audio.music('map');
    // your road is fetched while you walk the map
    if (save.path) loadPath(save.path.id).catch(() => {});
    if (unlocked && arrived) this.startUnlock(arrived);
    if (!save.seen.intro) this.story('intro');
    if (ngStart) this.story('ng_start', true);
    this.prevArrived = arrived;
    achievements.check(save, {});
  },
  exit() {
    if (this.smoke && this.smoke.t < SMOKE.wipe) this.smokeLand(); // left in mid-cloud
    this.smoke = null;
    this.saveMapPos();
    if (this.btns) this.btns.remove();
    this.btns = null;
    if (this.actBtn) this.actBtn.remove();
    this.actBtn = null;
  },
  refreshLook() {
    const g = profile.gear();
    // the same paper-doll samurai and katana as in the levels
    this.samurai = bakeSamurai(...dollGear(g));
    this.katana2 = g.second ? bakeKatana(g.second, g.dyes2) : null;
    this.gear = g;
    this.katana = bakeWeapon(g.weapon, g.equipped, g.dyes);
    this.bImg = {};
    for (const b of MAP.buildings) this.bImg[b.id] = buildingSprite(b, !b.soon && (!b.needs || profile.save.flags[b.needs]));
  },
  saveMapPos() {
    if (profile.save && this.pos) {
      profile.save.map = { x: Math.round(this.pos.x), y: Math.round(this.pos.y) };
      profile.write();
    }
  },
  buildButtons() {
    if (this.btns) this.btns.remove();
    if (this.actBtn) this.actBtn.remove();
    const key = (act) => (input.mode === 'touch' ? '' : (input.mode === 'pad' ? PAD_NAMES[settings.padBindings[act]] : keyName(settings.bindings[act][0] || '')) + ' \u00B7 ');
    const travel = (kind, label, act) => h('button', { class: 'hbtn travel', type: 'button', title: 'Smoke travel: free, uses no smoke bombs', onclick: () => this.smokeTo(kind) }, label, h('small', {}, key(act) + 'free'));
    this.btnMode = input.mode;
    this.btns = h('div', { class: 'hudbtns mapbtns' },
      travel('village', 'Village', 'specialPrev'),
      travel('next', 'Next level', 'specialNext'),
      h('button', { class: 'hbtn', type: 'button', title: 'Loadout (E)', onclick: () => this.openLoadout() }, '\u2694'),
      h('button', { class: 'hbtn', type: 'button', title: 'Menu (Esc)', onclick: () => this.openMenu() }, '\u2630'),
    );
    uiRoot().appendChild(this.btns);
    this.actBtn = h('button', { class: 'actbtn hidden', type: 'button', onclick: () => this.interact() }, 'Enter');
    uiRoot().appendChild(this.actBtn);
  },
  // ---------- smoke travel: free, and never touches the bag's smoke bombs ----------
  smokeTo(kind) {
    if (this.smoke || this.burn || this.cut || overlayCount()) return;
    const to = smokeTarget(this.map, profile.save, kind);
    if (!to) return toast('Every road is clear. Nowhere left to rush to!');
    if (Math.hypot(to.x - this.pos.x, to.y - this.pos.y) < 40) return toast('You are already at ' + to.text + '.');
    this.path = null;
    this.onArrive = null;
    this.dir = 'down';
    this.smoke = { t: 0, to, puffs: [] };
    audio.play('ui');
  },
  smokeLand() {
    const to = this.smoke.to;
    this.pos = { x: to.x, y: to.y };
    if (!this.walkable(to.x, to.y)) this.pos = { x: MAP.start[0] * MTS + 8, y: MAP.start[1] * MTS + 8 };
    this.region = null; // no region card pop while the smoke clears
    this.snapCam();
  },
  puff(n, spread) {
    for (let i = 0; i < n; i++) this.smoke.puffs.push({ x: (Math.random() - 0.5) * spread, y: -Math.random() * spread * 0.6, vx: (Math.random() - 0.5) * 1.6, vy: -0.2 - Math.random() * 0.5, r: 5 + Math.random() * 8, t: 0, life: 26 + Math.random() * 22, c: ['#e8e4f0', '#c8c0d8', '#a89fc0'][i % 3] });
  },
  updateSmoke(f) {
    const s = this.smoke;
    s.t++;
    if (s.t < SMOKE.wipe && s.t > 2 && (f.slash || f.jump || f.interact)) s.t = SMOKE.wipe;
    if (s.t === SMOKE.throw) audio.play('swipe');
    if (s.t === SMOKE.burst) audio.play('smoke');
    if (s.t >= SMOKE.burst && s.t < SMOKE.wipe) this.puff(3, 20 + (s.t - SMOKE.burst) * 1.6);
    if (s.t === SMOKE.wipe) {
      this.smokeLand();
      s.puffs = [];
      this.puff(26, 34);
      scenes.wipe = 0;
      this.saveMapPos();
    }
    for (const p of s.puffs) { p.t++; p.x += p.vx; p.y += p.vy; p.vx *= 0.94; }
    s.puffs = s.puffs.filter((p) => p.t < p.life);
    if (s.t >= SMOKE.end) {
      this.smoke = null;
      if (s.to.gate) toast('The way is shut by ' + s.to.text + '.', 2600);
    }
  },
  drawSmoke(g, cam) {
    const s = this.smoke, x = this.pos.x - cam.x, y = this.pos.y - cam.y;
    if (s.t >= SMOKE.throw && s.t < SMOKE.burst) {
      const k = (s.t - SMOKE.throw) / (SMOKE.burst - SMOKE.throw);
      g.fillStyle = '#1a0f14';
      g.fillRect(Math.round(x + 6 * this.facing) - 3, Math.round(y - 22 + 22 * k * k) - 3, 6, 6);
      g.fillStyle = '#ffcf4a';
      g.fillRect(Math.round(x + 6 * this.facing), Math.round(y - 22 + 22 * k * k) - 5, 2, 2);
    }
    for (const p of s.puffs) {
      const k = p.t / p.life;
      g.globalAlpha = Math.min(1, (1 - k) * 1.6);
      disc(g, Math.round(x + p.x), Math.round(y + p.y - 4), Math.max(1, Math.round(p.r * (0.6 + k * 0.9))), p.c);
    }
    g.globalAlpha = 1;
  },
  openLoadout() {
    if (overlayCount() || this.cut || this.smoke) return;
    openGear({ full: false, title: 'Loadout', onChange: () => this.refreshLook() });
  },
  openMenu() {
    if (overlayCount() || this.cut || this.smoke) return;
    this.saveMapPos();
    openMenu({ onChange: () => this.refreshLook() });
  },

  // ---------- story ----------
  story(id, force = false) {
    const save = profile.save;
    if (!CUTSCENES[id] || (!force && save.seen[id])) return;
    save.seen[id] = true;
    profile.write();
    this.queue.push(id);
    if (!this.cut) this.nextCut();
  },
  nextCut() {
    const id = this.queue.shift();
    if (!id) {
      this.cut = null;
      audio.music('map');
      return;
    }
    this.cut = new Cutscene(CUTSCENES[id], { playerName: profile.save.name, onEnd: () => { this.cut = null; input.resetLatch(); this.nextCut(); } });
  },

  // ---------- terrain ----------
  tileAt(tx, ty) {
    const m = this.map;
    if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return MT.TREE;
    return m.tiles[ty * m.w + tx];
  },
  blockedByThicket(tx, ty) {
    if (!this.map.thTiles) {
      this.map.thTiles = new Map();
      for (const id in this.map.thickets) for (const [x, y] of this.map.thickets[id]) this.map.thTiles.set(y * this.map.w + x, id);
    }
    const id = this.map.thTiles.get(ty * this.map.w + tx);
    return !!id && (!roadOpen(profile.save, id) || (this.burn && this.burn.id === id));
  },
  passTile(tx, ty) {
    const t = this.tileAt(tx, ty);
    const save = profile.save;
    const gate = GATE_OF[t];
    if (gate) return crossing(t, tx, ty) && ownsItem(save, ACT_GATES[gate].item);
    if (t === MT.SPIRITTREE) return ownsItem(save, ACT_GATES[6].item);
    if (!walkableTile(t)) return false;
    if (this.blockedByThicket(tx, ty)) return false;
    return true;
  },
  walkable(px, py) {
    const l = px - FEET.w / 2, r = px + FEET.w / 2 - 0.01, t = py - FEET.h, b = py - 0.01;
    for (const [x, y] of [[l, t], [r, t], [l, b], [r, b]]) if (!this.passTile(Math.floor(x / MTS), Math.floor(y / MTS))) return false;
    return true;
  },

  // BFS over tiles for tap-to-walk.
  findPath(tx, ty) {
    const m = this.map;
    const sx = Math.floor(this.pos.x / MTS), sy = Math.floor((this.pos.y - 2) / MTS);
    if (!this.passTile(tx, ty)) {
      // snap to the nearest passable neighbour (e.g. a building door, a chest)
      let best = null, bd = 1e9;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (this.passTile(tx + dx, ty + dy) && dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; best = [tx + dx, ty + dy]; }
      }
      if (!best) return null;
      [tx, ty] = best;
    }
    const W = m.w;
    const prev = new Int32Array(m.w * m.h).fill(-1);
    const start = sy * W + sx, goal = ty * W + tx;
    const q = [start];
    prev[start] = start;
    let head = 0;
    while (head < q.length && head < 20000) {
      const c = q[head++];
      if (c === goal) break;
      const cx = c % W, cy = (c / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= m.h) continue;
        const n = ny * W + nx;
        if (prev[n] !== -1 || !this.passTile(nx, ny)) continue;
        prev[n] = c;
        q.push(n);
      }
    }
    if (prev[goal] === -1) return null;
    const out = [];
    for (let c = goal; c !== start; c = prev[c]) out.push({ x: (c % W) * MTS + 8, y: ((c / W) | 0) * MTS + 12 });
    return out.reverse();
  },

  // ---------- things you can interact with ----------
  near() {
    const save = profile.save;
    const p = this.pos;
    const ptx = p.x / MTS, pty = (p.y - 4) / MTS;
    let best = null, bd = 1.8;
    const consider = (kind, obj, x, y, label, r = 1.8) => {
      const d = Math.hypot(x - ptx, y - pty);
      if (d < Math.min(bd, r)) { bd = d; best = { kind, obj, label, x, y }; }
    };
    for (const id of this.map.order) {
      if (!levelDef(id)) continue;
      const n = this.map.nodes[id];
      const st = levelState(save, id);
      consider('node', id, n.x + 1, n.y + 1, (st === 'done' || st === 'next' ? 'ENTER ' : 'VIEW ') + id, 1.9);
    }
    for (const b of this.map.buildings) consider('building', b, b.door[0] + 0.5, b.door[1] + 1, b.soon ? 'READ THE NOTICE' : b.needs && !save.flags[b.needs] ? b.name.toUpperCase() + ' (CLOSED)' : 'ENTER ' + b.name.toUpperCase(), 1.6);
    for (const c of this.map.chests) if (!save.chests[c.id]) consider('chest', c, c.x + 0.5, c.y + 0.7, 'OPEN CHEST', 1.4);
    for (const k of this.map.baskets) consider('basket', k, k.x + 0.5, k.y + 0.7, this.basketReady(k) ? 'TAKE FOOD' : 'BASKET (EMPTY)', 1.4);
    for (const n of this.map.npcs) if (!n.needs || save.flags[n.needs]) consider('npc', n, n.x, n.y, 'TALK', 1.5);
    for (const s of this.map.signs) consider('sign', s, s.x + 0.5, s.y + 0.5, 'READ', 1.4);
    return best;
  },
  basketReady(k) {
    const save = profile.save;
    const last = save.baskets[k.id];
    return last == null || (save.flags.clears || 0) - last >= 3;
  },

  interact(target = this.near()) {
    if (!target || this.cut || this.smoke || overlayCount()) return;
    const save = profile.save;
    audio.play('ui');
    switch (target.kind) {
      case 'node': return this.openCard(target.obj);
      case 'building': {
        const b = target.obj;
        if (b.soon) return openComingSoon();
        if (b.needs && !save.flags[b.needs]) return toast('The stall is empty. Its merchant must be out on the road...');
        this.saveMapPos();
        return openVillage(b.npc, { building: b, onChange: () => this.refreshLook() });
      }
      case 'npc':
        this.saveMapPos();
        return openVillage(target.obj.id, { onChange: () => this.refreshLook() });
      case 'chest': return this.openChest(target.obj);
      case 'basket': return this.takeBasket(target.obj);
      case 'sign': return toast(target.obj.text, 3200);
      default: return null;
    }
  },

  openCard(id) {
    const save = profile.save;
    const def = levelDef(id);
    if (!def) return;
    const st = levelState(save, id);
    const best = save.best[id];
    const stars = starCount(save, id);
    const mask = (best && best.starsMask) || 0;
    const boss = FRUITS[def.captain];
    const foundIds = foundSecrets(save, id);
    const secrets = foundIds.filter((s) => s[0] !== 'r').length;
    const cache = def.revisit ? { found: foundIds.includes('r1'), needs: REVISIT_NEEDS[def.revisit] || 'a key part' } : null;
    const gate = ACT_GATES[def.act];
    const lines = [];
    if (st === 'locked') lines.push(h('p', { class: 'small' }, def.path && !save.path ? (canChoose(save) ? 'Choose your weapon at the forge to open this road.' : 'This road opens after the ending.') : 'Clear the road before this one to unlock it.'));
    if (st === 'gated') lines.push(h('p', { class: 'small hl' }, 'Blocked: you need the ' + partDef(gate.item).name + ' to cross ' + gate.name + '.'));
    const starRow = h('div', { class: 'stars small' }, ['Clear', 'Boss: no damage', 'All secrets'].map((t, i) => h('div', { class: 'star' + (mask & (1 << i) ? ' on' : '') }, h('span', { class: 'si' }, '\u2605'), h('span', {}, t))));
    const ov = openOverlay(h('div', { class: 'panel narrow card' },
      h('div', { class: 'small' }, (def.path ? PATHS[def.path].name : 'Act ' + def.act) + ' \u00B7 Level ' + def.n),
      h('h2', {}, id + ' ' + def.name),
      starRow,
      h('table', { class: 'stats' },
        h('tr', {}, h('td', {}, 'Best time'), h('td', {}, best ? fmtTime(best.time) : '-')),
        h('tr', {}, h('td', {}, 'Secrets found'), h('td', {}, secrets + ' / 2')),
        cache ? h('tr', {}, h('td', {}, 'Hidden cache'), h('td', {}, cache.found ? 'Found' : 'Needs the ' + cache.needs)) : null,
        h('tr', {}, h('td', {}, 'Boss'), h('td', {}, boss && (st === 'done' || st === 'next') ? boss.name : '???')),
        h('tr', {}, h('td', {}, 'Difficulty'), h('td', {}, save.difficulty[0].toUpperCase() + save.difficulty.slice(1))),
      ),
      lines,
      h('div', { class: 'row-end' },
        btn('Close', () => ov.close(), 'alt'),
        st === 'done' || st === 'next' ? btn(st === 'done' ? 'Play again' : 'Play', () => { ov.close(); this.saveMapPos(); scenes.go('level', { levelId: id }); }) : null,
      ),
    ));
    void stars;
  },

  openChest(c) {
    const save = profile.save;
    save.chests[c.id] = true;
    const rng = new Rng(hashStr(save.seed + ':' + c.id));
    const tier = c.tier;
    const got = [];
    const gold = { wood: [20, 40], iron: [50, 90], gold: [120, 200], spirit: [250, 400] }[tier];
    const g = rng.int(gold[0], gold[1]);
    save.gold += g;
    got.push(h('div', { class: 'loot' }, '\u25CF ' + g + ' gold'));
    const minR = { wood: 'common', iron: 'uncommon', gold: 'epic', spirit: 'legendary' }[tier];
    // a spirit chest may hold a secret mythical (the Grove's holds the Kabuto)
    if (c.item && ITEMS[c.item] && !ownsItem(save, c.item)) {
      addItem(save, c.item);
      const r = RARITY[ITEMS[c.item].rarity];
      got.push(h('div', { class: 'loot r-' + ITEMS[c.item].rarity, style: { borderColor: r.color } }, pixelImg(itemIcon(c.item, null, 18), 2), h('span', { style: { color: r.color } }, partDef(c.item).name)));
      audio.play('legendary');
    }
    if (tier !== 'wood' || rng.chance(0.6)) {
      const id = rollItem(rng, { minRarity: minR, luck: 0.1, act: c.act || 1 });
      if (id) {
        addItem(save, id);
        const r = RARITY[ITEMS[id].rarity];
        got.push(h('div', { class: 'loot r-' + ITEMS[id].rarity, style: { borderColor: r.color } }, pixelImg(itemIcon(id, null, 18), 2), h('span', { style: { color: r.color } }, partDef(id).name)));
      }
    }
    const foods = tier === 'wood' ? ['sushi_salmon', 'sushi_tuna', 'tamago'] : ['ramen', 'unagi', 'smoke_bomb', 'dragon_roll'];
    if (rng.chance(0.6)) {
      const f = rng.pick(foods);
      if (addFood(save, f, 1)) got.push(h('div', { class: 'loot' }, FOOD[f].name));
    }
    if (tier === 'gold' || tier === 'spirit' || rng.chance(0.15)) {
      const d = rollDye(rng);
      save.dyes[d] = (save.dyes[d] || 0) + 1;
      got.push(h('div', { class: 'loot' }, h('span', { class: 'sw', style: { background: DYES[d].color } }), DYES[d].name + ' dye'));
    }
    save.stats.chests = (save.stats.chests || 0) + 1;
    profile.write();
    audio.play('chest');
    this.parts.burst(c.x * MTS + 8, c.y * MTS + 4, 20, { color: ['#ffcf4a', '#fff3a0'], speed: 2, life: 30, g: 0.08, type: 'spark' });
    const ov = openOverlay(h('div', { class: 'panel narrow' }, h('h2', {}, 'Chest opened!'), h('div', { class: 'lootlist' }, got), h('div', { class: 'row-end' }, btn('Nice', () => ov.close()))));
    achievements.check(save, {});
  },

  takeBasket(k) {
    const save = profile.save;
    if (!this.basketReady(k)) return toast('Empty. It refills after you clear three roads.');
    const rng = new Rng(hashStr(save.seed + ':' + k.id + ':' + (save.flags.clears || 0)));
    const got = [];
    for (let i = 0; i < 2; i++) {
      const f = rng.pick(['sushi_salmon', 'sushi_tuna', 'tamago', 'maki', 'unagi']);
      if (addFood(save, f, 1)) got.push(FOOD[f].name);
    }
    save.baskets[k.id] = save.flags.clears || 0;
    profile.write();
    audio.play('heal');
    toast(got.length ? 'Food basket: ' + got.join(', ') : 'Your food pouch is full.', 2400);
  },

  // ---------- unlock animation (first clears) ----------
  startUnlock(id) {
    const th = this.map.thickets[id];
    const idx = this.map.order.indexOf(id);
    const next = this.map.order[idx + 1];
    // nothing to open if the road beyond was open already (an optional level)
    const others = { ...profile.save, best: { ...profile.save.best, [id]: null } };
    if (!th || roadOpen(others, id)) return;
    this.burn = { id, t: 0, tiles: th, next };
    const n = next && this.map.nodes[next];
    if (n) this.focus = { x: n.x * MTS + MTS, y: n.y * MTS + MTS };
  },

  // ---------- loop ----------
  snapCam() {
    const vw = display.vw, vh = display.vh;
    this.cam.x = Math.max(0, Math.min(this.map.w * MTS - vw, this.pos.x - vw / 2));
    this.cam.y = Math.max(0, Math.min(this.map.h * MTS - vh, this.pos.y - vh / 2));
  },
  toWorld(x, y) {
    return { x: x + Math.round(this.cam.x), y: y + Math.round(this.cam.y) };
  },
  update() {
    this.t++;
    const f = input.consume((x, y) => this.toWorld(x, y));
    this.parts.update(null);
    if (this.cut) {
      this.cut.update(f);
      return;
    }
    if (overlayCount() > 0) {
      if (f.pause) closeTop();
      return;
    }
    if (this.smoke) return this.updateSmoke(f);
    if (f.pause) return this.openMenu();
    if (f.specialCycle) return this.smokeTo(f.specialCycle < 0 ? 'village' : 'next'); // Q / R, LB / RB
    if (f.gear) return this.openLoadout();
    // unlock animation runs before control returns
    if (this.burn) {
      const b = this.burn;
      b.t++;
      if (b.t % 4 === 0) for (const [x, y] of b.tiles) this.parts.burst(x * MTS + 8, y * MTS + 8, 2, { color: ['#c07ae0', '#ff7a2e', '#ffe28a'], speed: 1.5, life: 30, g: -0.04 });
      if (b.t === 50) audio.play('unlock');
      if (b.t > 110) {
        this.burn = null;
        this.focus = null;
        const def = b.next && levelDef(b.next);
        if (def) toast(b.next + ' ' + def.name + ' unlocked!', 2200);
      }
      this.follow();
      return;
    }
    // movement: keys / stick (W and up arrow walk up; Space interacts)
    let mx = (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0);
    let my = (input.held('down') ? 1 : 0) - (input.held('mapUp') ? 1 : 0);
    if (input.mode === 'pad') {
      if (Math.abs(f.moveX) > 0.3) mx = Math.sign(f.moveX);
      if (Math.abs(f.moveY) > 0.3) my = Math.sign(f.moveY);
    }
    if (mx || my) this.path = null;
    // tap / click to walk
    if (f.slash && f.aim) {
      const tx = Math.floor(f.aim.x / MTS), ty = Math.floor(f.aim.y / MTS);
      const tgt = this.targetAt(f.aim.x, f.aim.y);
      const path = this.findPath(tgt ? Math.floor(tgt.x) : tx, tgt ? Math.floor(tgt.y) : ty);
      if (path) {
        this.path = path;
        this.onArrive = tgt;
        if (!path.length && tgt) { this.path = null; this.interact(tgt); }
      }
    }
    if (this.path && this.path.length) {
      const wp = this.path[0];
      const dx = wp.x - this.pos.x, dy = wp.y - this.pos.y;
      if (Math.hypot(dx, dy) < 2) {
        this.path.shift();
        if (!this.path.length) {
          this.path = null;
          if (this.onArrive) this.interact(this.onArrive);
          this.onArrive = null;
        }
      } else {
        mx = Math.abs(dx) > 1 ? Math.sign(dx) : 0;
        my = Math.abs(dy) > 1 ? Math.sign(dy) : 0;
      }
    }
    let moved = false;
    if (mx || my) {
      const k = mx && my ? SPEED / Math.SQRT2 : SPEED;
      const nx = this.pos.x + mx * k, ny = this.pos.y + my * k;
      if (this.walkable(nx, this.pos.y)) { this.pos.x = nx; moved = true; }
      if (this.walkable(this.pos.x, ny)) { this.pos.y = ny; moved = true; }
      if (!moved && this.path) this.path = null;
      this.dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 'right' : 'left') : my > 0 ? 'down' : my < 0 ? 'up' : this.dir;
      if (mx) this.facing = mx > 0 ? 1 : -1;
      if (moved) {
        this.movedAt = this.t;
        this.walkT++;
        if (this.walkT % 16 === 0) audio.play('step');
      }
      if (moved && this.t % 30 === 0) this.saveMapPos();
    }
    const tile = this.tileAt(Math.floor(this.pos.x / MTS), Math.floor((this.pos.y - 2) / MTS));
    if (moved && tile === MT.CHASM && this.t % 2 === 0) this.parts.spawn({ x: this.pos.x - mx * 6, y: this.pos.y - 6, vx: -mx * 0.5, vy: 0, g: 0, life: 12, color: '#ffffff' });
    if (moved && tile === MT.LAVA && this.t % 3 === 0) this.parts.spawn({ x: this.pos.x + (Math.random() - 0.5) * 6, y: this.pos.y - 2, vx: 0, vy: -0.8, g: -0.01, life: 18, color: '#ffb02e' });
    if (f.interact) this.interact();
    this.updateRegion();
    this.follow();
    // touch interact button
    const nr = this.near();
    if (this.actBtn) {
      const show = !!nr && input.mode === 'touch';
      this.actBtn.classList.toggle('hidden', !show);
      if (show && this.actBtn.textContent !== nr.label) this.actBtn.textContent = nr.label;
    }
    this.nearCache = nr;
    if (this.btnMode !== input.mode) this.buildButtons(); // the keys shown on the travel buttons
  },
  targetAt(px, py) {
    const tx = px / MTS, ty = py / MTS;
    let best = null, bd = 1.6;
    const save = profile.save;
    const add = (kind, obj, x, y) => {
      const d = Math.hypot(x - tx, y - ty);
      if (d < bd) { bd = d; best = { kind, obj, x, y }; }
    };
    for (const id of this.map.order) if (levelDef(id)) add('node', id, this.map.nodes[id].x + 1, this.map.nodes[id].y + 1);
    for (const b of this.map.buildings) if (tx >= b.x && tx <= b.x + b.w && ty >= b.y - 1 && ty <= b.y + b.h) { best = { kind: 'building', obj: b, x: b.door[0] + 0.5, y: b.door[1] + 1 }; bd = 0; }
    for (const c of this.map.chests) if (!save.chests[c.id]) add('chest', c, c.x + 0.5, c.y + 0.5);
    for (const k of this.map.baskets) add('basket', k, k.x + 0.5, k.y + 0.5);
    for (const n of this.map.npcs) if (!n.needs || save.flags[n.needs]) add('npc', n, n.x, n.y);
    return best;
  },
  updateRegion() {
    const tx = this.pos.x / MTS, ty = this.pos.y / MTS;
    let reg = null;
    for (const k in ACT_REGIONS) {
      const r = ACT_REGIONS[k];
      if (tx >= r.x0 && tx < r.x1 && ty >= r.y0 && ty < r.y1) reg = k;
    }
    if (reg != null && reg !== this.region) {
      if (this.region != null) {
        this.regionCard = { text: ACT_REGIONS[reg].name, t: 0 };
        const rm = REGION_MUSIC[reg];
        if (rm) { audio.music(rm); if (reg !== '0') this.story('act' + reg + '_start'); } else audio.music('map');
      } else if (reg === '0') audio.music('village');
      this.region = reg;
    }
    if (this.regionCard && ++this.regionCard.t > 150) this.regionCard = null;
  },
  follow() {
    const vw = display.vw, vh = display.vh;
    const tgt = this.focus || this.pos;
    const tx = Math.max(0, Math.min(this.map.w * MTS - vw, tgt.x - vw / 2));
    const ty = Math.max(0, Math.min(this.map.h * MTS - vh, tgt.y - vh / 2));
    const k = this.focus ? 0.05 : 0.18;
    this.cam.x += (tx - this.cam.x) * k;
    this.cam.y += (ty - this.cam.y) * k;
  },

  // y-sorted dynamic sprites for the renderer
  sprites() {
    const save = profile.save;
    const r = this.r;
    const out = [];
    const narrow = display.vw < 360;
    for (const b of this.map.buildings) {
      const img = this.bImg[b.id];
      out.push({ y: (b.y + b.h) * MTS, draw: (g, cam) => {
        g.drawImage(img, b.x * MTS - cam.x, (b.y + b.h) * MTS - img.height - cam.y);
        font.draw(g, b.name.toUpperCase(), (b.x + b.w / 2) * MTS - cam.x, b.y * MTS - 18 - cam.y, '#f4ecd8', { align: 'center' });
      } });
    }
    for (const id of this.map.order) {
      const def = levelDef(id);
      const n = this.map.nodes[id];
      if (!def) {
        out.push({ y: (n.y + 1) * MTS, draw: (g, cam) => { g.globalAlpha = 0.4; r.drawNode(g, cam, n, 'locked', { label: id }); g.globalAlpha = 1; } });
        continue;
      }
      const st = levelState(save, id);
      const best = save.best[id];
      const close = Math.hypot(this.pos.x - (n.x + 1) * MTS, this.pos.y - (n.y + 1) * MTS) < 56;
      const label = narrow && !close ? id : id + ' ' + def.name.toUpperCase();
      const gate = ACT_GATES[def.act];
      out.push({ y: (n.y + 1) * MTS, draw: (g, cam) => r.drawNode(g, cam, n, st, { label, stars: starCount(save, id), time: best ? fmtTime(best.time) : '', gateIcon: gate ? gate.icon : '' }) });
    }
    for (const id in this.map.thickets) {
      const burning = this.burn && this.burn.id === id;
      if (roadOpen(save, id) && !burning) continue;
      for (const [x, y] of this.map.thickets[id]) {
        out.push({ y: (y + 1) * MTS, draw: (g, cam) => r.drawThicket(g, cam, x, y, burning ? Math.max(0, 1 - this.burn.t / 90) : 1) });
      }
    }
    for (const c of this.map.chests) {
      const open = !!save.chests[c.id];
      out.push({ y: (c.y + 1) * MTS, draw: (g, cam) => {
        g.drawImage(r.chest(c.tier, open), c.x * MTS + 2 - cam.x, c.y * MTS + 4 - cam.y);
        if (!open && this.t % 40 < 20) { g.fillStyle = '#fff3a0'; g.fillRect(c.x * MTS + 12 - cam.x, c.y * MTS + 2 - cam.y, 1, 1); }
      } });
    }
    for (const k of this.map.baskets) {
      const full = this.basketReady(k);
      out.push({ y: (k.y + 1) * MTS, draw: (g, cam) => g.drawImage(r.basket(full), k.x * MTS + 2 - cam.x, k.y * MTS + 4 - cam.y) });
    }
    for (const s of this.map.signs) {
      out.push({ y: (s.y + 1) * MTS, draw: (g, cam) => {
        const x = s.x * MTS - cam.x, y = s.y * MTS - cam.y;
        g.fillStyle = '#6b4428';
        g.fillRect(x + 7, y + 6, 2, 10);
        g.fillStyle = '#b07a48';
        g.fillRect(x + 2, y + 1, 12, 7);
        g.fillStyle = '#1a0f14';
        g.fillRect(x + 2, y + 8, 12, 1);
      } });
    }
    const nr = this.nearCache;
    for (const n of this.map.npcs) {
      if (n.needs && !save.flags[n.needs]) continue;
      out.push({ y: n.y * MTS, draw: (g, cam) => r.drawNpc(g, cam, n.id, n.x * MTS, n.y * MTS, nr && nr.kind === 'npc' && nr.obj === n) });
    }
    // the player
    out.push({ y: this.pos.y, draw: (g, cam) => {
      // running with the sword out to the side; standing, it is sheathed
      const moving = this.t - this.movedAt < 3;
      const f = this.facing;
      const sm = this.smoke;
      if (sm && sm.t > SMOKE.burst + 8 && sm.t < SMOKE.wipe) return; // gone in the smoke
      const frame = sm && sm.t < SMOKE.burst + 8 ? 'cast' : moving ? 'run' + (Math.floor(this.walkT / 5) % 6) : Math.floor(this.t / 40) % 2 ? 'idleS1' : 'idleS0';
      const x = Math.round(this.pos.x - cam.x), y = Math.round(this.pos.y - cam.y);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x - 5, y - 1, 10, 2);
      const mace = this.katana.mace || this.katana.spear, who = { facing: f, slash: null, state: 'normal', grounded: true, sheath: moving ? 'out' : 'in' };
      if (mace) drawBack(g, this, who, frame, x, y);
      else drawSecond(g, this, who, frame, x, y);
      drawSamurai(g, this.samurai, frame, x, y, f);
      if (mace) drawHeld(g, this, who, frame, x, y, { ox: 0, oy: 0, ang: 0 });
      else if (moving) {
        const ho = handOffset(this.samurai, frame, f);
        drawKatana(g, this.katana, x + ho.x, y + ho.y, f > 0 ? Math.PI - 0.28 : 0.28, f);
      } else {
        const m = sayaMouth(this.samurai, frame, f);
        drawKatana(g, this.katana, x + Math.round(m.x - Math.cos(m.angle) * 6), y + Math.round(m.y - Math.sin(m.angle) * 6), m.angle, f, 'hilt');
      }
      const lab = font.label(save.name, '#f4ecd8');
      g.drawImage(lab, Math.round(x - lab.width / 2), Math.round(y + headTop(this.samurai, frame) - lab.height - 3));
    } });
    return out;
  },

  render(g, vw, vh) {
    const cam = { x: Math.round(this.cam.x), y: Math.round(this.cam.y) };
    if (this.cut) {
      const o = this.cut.offset();
      cam.x += Math.round(o.x);
      cam.y += Math.round(o.y);
    }
    g.fillStyle = '#2f5a2f';
    g.fillRect(0, 0, vw, vh);
    this.r.draw(g, cam, vw, vh, this);
    this.parts.drawWorld(g, cam);
    if (this.smoke) this.drawSmoke(g, cam);
    // path dots for tap-to-walk
    if (this.path) {
      g.fillStyle = '#ffe07a';
      for (let i = 0; i < this.path.length; i += 2) g.fillRect(Math.round(this.path[i].x - cam.x), Math.round(this.path[i].y - 4 - cam.y), 2, 2);
    }
    // HUD
    const save = profile.save;
    const hudTxt = save.name.toUpperCase() + '   \u25CF ' + save.gold + '   \u2605 ' + totalStars(save);
    const hw = font.measure(hudTxt) + 12;
    g.fillStyle = 'rgba(16,10,24,0.78)';
    g.fillRect(Math.round((vw - hw) / 2), 2, hw, 12);
    font.draw(g, hudTxt, Math.round(vw / 2), 4, '#ffcf4a', { align: 'center' });
    if (this.nearCache && !this.cut && input.mode !== 'touch') {
      const k = input.mode === 'pad' ? 'A' : 'SPACE';
      const txt = k + ': ' + this.nearCache.label;
      const w = font.measure(txt) + 12;
      g.fillStyle = 'rgba(16,10,24,0.85)';
      g.fillRect(Math.round((vw - w) / 2), vh - 20, w, 13);
      font.draw(g, txt, Math.round(vw / 2), vh - 17, '#ffe07a', { align: 'center' });
    }
    if (this.regionCard) {
      const t = this.regionCard.t;
      const a = Math.min(1, t / 12, (150 - t) / 20);
      g.globalAlpha = Math.max(0, a);
      font.draw(g, this.regionCard.text.toUpperCase(), Math.round(vw / 2), 26, '#ffcf4a', { align: 'center', scale: 2 });
      g.globalAlpha = 1;
    }
    if (this.cut) this.cut.draw(g, vw, vh);
  },
};
