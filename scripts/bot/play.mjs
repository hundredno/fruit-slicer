#!/usr/bin/env node
// Browser bot: plays the real build with real input (keyboard + mouse on
// desktop, multi-touch on mobile) using the human-like policy, records video to
// recordings/ (git-ignored), logs console errors and FPS, and extracts review
// frames with ffmpeg.
// Usage: node scripts/bot/play.mjs [--url=http://localhost:4173/] [--only=desktop|mobile] [--headed]
//        [--level=5-8|K-1|M-1] [--style=light|heavy|balanced]
// --gear=file.json ({equipped, food}): the loadout to bring. Without it a level
// late in an act is played in the gear from the act's first level: much harder.
// --level plays a later level: after the new-game flow it loads a save with
// every earlier level cleared and the loadout the campaign sim carried into
// that act (scripts/sim/act-gear.json), then enters the level from the map.
import fs from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { BotPolicy, TerrainView } from './policy.js';

const arg = (k, d) => {
  const a = process.argv.find((x) => x.startsWith('--' + k + '='));
  return a ? a.split('=').slice(1).join('=') : d;
};
const URL_ = arg('url', 'http://localhost:4173/');
const ONLY = arg('only', '');
const HEADED = process.argv.includes('--headed');
const MAX_MS = parseInt(arg('max', '240000'), 10);
const LEVEL = arg('level', '');
const STYLE = arg('style', 'balanced');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const OUT = `recordings/${stamp}`;
fs.mkdirSync(OUT, { recursive: true });

async function ensureServer() {
  try {
    const r = await fetch(URL_);
    if (r.ok) return null;
  } catch { /* start one */ }
  const srv = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], { stdio: 'ignore', detached: true });
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 200));
    try { if ((await fetch(URL_)).ok) return srv; } catch { /* wait */ }
  }
  throw new Error('preview server did not start');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- input drivers ----------
class DesktopDriver {
  constructor(page) {
    this.page = page;
    this.held = new Set();
  }
  async key(code, down) {
    if (down && !this.held.has(code)) { this.held.add(code); await this.page.keyboard.down(code); }
    if (!down && this.held.has(code)) { this.held.delete(code); await this.page.keyboard.up(code); }
  }
  async apply(a, view) {
    await this.key('KeyD', a.moveX > 0.3);
    await this.key('KeyA', a.moveX < -0.3);
    await this.key('KeyS', a.moveY > 0.5);
    if (!a.slashHeld) await this.key('KeyJ', false); // lower the spear first: jumping with it up is a Vault
    if (a.jump && this.held.has('KeyW')) await this.key('KeyW', false);
    await this.key('KeyW', a.jump || a.jumpHeld || a.moveY < -0.5); // jump and climb
    if (a.parry) { await this.page.keyboard.down('ShiftLeft'); await this.page.keyboard.up('ShiftLeft'); }
    if (a.slash) {
      const [x, y] = view.toClient(a.slash.x, a.slash.y);
      await this.page.mouse.move(x, y);
      await this.page.mouse.down();
      if (!a.slashHeld) await this.page.mouse.up();
    }
    // the spear: slash held down (J), let go for the last thrust
    await this.key('KeyJ', !!a.slashHeld);
  }
  async release() { for (const c of [...this.held]) await this.key(c, false); }
}

// Multi-touch through CDP so the joystick can be held while buttons are tapped.
class TouchDriver {
  constructor(page, cdp) {
    this.page = page;
    this.cdp = cdp;
    this.points = new Map();
    this.stickDir = 0;
  }
  async send(type) {
    const touchPoints = [...this.points.entries()].map(([id, p]) => ({ x: p.x, y: p.y, id, radiusX: 6, radiusY: 6, force: 1 }));
    await this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  }
  async down(id, x, y) { this.points.set(id, { x, y }); await this.send('touchStart'); }
  async move(id, x, y) { if (!this.points.has(id)) return this.down(id, x, y); this.points.set(id, { x, y }); await this.send('touchMove'); }
  async up(id) {
    if (!this.points.has(id)) return;
    const p = this.points.get(id);
    this.points.delete(id);
    // CDP's touchEnd releases the points it lists (the others stay down).
    await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: p.x, y: p.y, id }] });
  }
  async rects() {
    if (this.r && Date.now() - this.rt < 1500) return this.r;
    this.r = await this.page.evaluate(() => {
      const q = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, l: r.x, t: r.y }; };
      return { zone: q('.tzone'), slash: q('.tatk'), parry: q('.t-parry'), special: q('.t-special') };
    });
    this.rt = Date.now();
    return this.r;
  }
  async tap(id, b) { await this.down(id, b.x, b.y); await sleep(16); await this.up(id); }
  // a flick of the attack stick towards what the bot aims at
  async flick(a, me) {
    const s = this.r.slash, k = a.slash.x != null && me ? Math.atan2(a.slash.y - (me.y - 14), a.slash.x - me.x) : null;
    await this.down(4, s.x, s.y);
    if (k != null) await this.move(4, s.x + Math.cos(k) * 34, s.y + Math.sin(k) * 34);
    await sleep(16);
    await this.up(4);
  }
  async apply(a, view, me) {
    const r = await this.rects();
    if (!r.zone) return;
    const sx = r.zone.l + Math.min(90, r.zone.w * 0.3), sy = r.zone.t + r.zone.h - 80;
    const dx = a.moveX > 0.3 ? 1 : a.moveX < -0.3 ? -1 : 0;
    // jumping is the same stick, pushed up; down + jump (drop through) is held down
    const dy = a.moveY > 0.5 ? 1 : a.moveY < -0.5 || a.jump || a.jumpHeld ? -1 : 0;
    if (this.points.has(4) && !a.slashHeld) { await this.up(4); this.let = true; } // lower the spear first: jumping with it up is a Vault
    if (a.jump && dy < 0 && this.stickUp) { await this.move(1, sx + dx * 44, sy); await sleep(16); }
    this.stickUp = dy < 0;
    if (dx || dy) {
      if (!this.points.has(1)) await this.down(1, sx, sy);
      await this.move(1, sx + dx * 44, sy + dy * 44);
    } else await this.up(1);
    const held = this.let || this.points.has(4);
    this.let = false;
    if (a.parry) await this.tap(3, r.parry);
    if (a.slashHeld) { if (!this.points.has(4)) await this.down(4, r.slash.x, r.slash.y); }
    else if (a.slash && !held) await this.flick(a, me);
  }
  async release() { for (const id of [...this.points.keys()]) await this.up(id); }
}

// ---------- one session ----------
async function session(browser, kind) {
  const mobile = kind === 'mobile';
  const viewport = mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 };
  const ctx = await browser.newContext({
    viewport, deviceScaleFactor: mobile ? 3 : 1, isMobile: mobile, hasTouch: mobile,
    recordVideo: { dir: OUT + '/' + kind, size: viewport },
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  const t0 = Date.now();
  await page.goto(URL_);
  await page.waitForFunction(() => window.__ready, null, { timeout: 15000 });
  const ready = Date.now() - t0;
  const tap = async (re, timeout = 8000) => {
    const b = page.getByRole('button', { name: re }).first();
    try {
      await b.waitFor({ timeout });
    } catch (e) {
      // leave evidence of where the flow got stuck
      await page.screenshot({ path: `${OUT}/${kind}-stuck.png` });
      const st = await page.evaluate(() => ({ scene: window.__game.scene, buttons: [...document.querySelectorAll('button')].filter((x) => x.offsetParent).map((x) => x.textContent.trim()) }));
      console.log('stuck waiting for', re, JSON.stringify(st));
      throw e;
    }
    if (mobile) await b.tap(); else await b.click();
    await sleep(250);
  };
  await page.evaluate(() => { localStorage.clear(); });
  await page.reload();
  await page.waitForFunction(() => window.__ready);
  await page.screenshot({ path: `${OUT}/${kind}-title.png` });
  await tap(/new game/i);
  await page.keyboard.type('BOT');
  await tap(/^next$/i);
  await tap(/random/i);
  await page.screenshot({ path: `${OUT}/${kind}-forge.png` });
  await tap(/next: outfit/i);
  await tap(/forge & begin/i);
  await page.waitForFunction(() => window.__game.scene === 'map');
  await sleep(600);
  await page.screenshot({ path: `${OUT}/${kind}-intro.png` });
  // skip the intro the way a player would: hold Esc / press and hold the screen
  const holdSkip = async () => {
    // only while a cutscene is playing (Esc otherwise opens the pause menu)
    if (!(await page.evaluate(() => !!(window.__game.scenes.cur && window.__game.scenes.cur.cut)))) return;
    if (mobile) {
      const c = await ctx.newCDPSession(page);
      const pt = [{ x: viewport.width / 2, y: viewport.height / 2, id: 9 }];
      await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt });
      await sleep(1400);
      await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await c.detach();
    } else { await page.keyboard.down('Escape'); await sleep(1300); await page.keyboard.up('Escape'); }
    await sleep(400);
  };
  await holdSkip();
  await page.screenshot({ path: `${OUT}/${kind}-map.png` });
  if (LEVEL) {
    const gear = JSON.parse(fs.readFileSync(new URL('../sim/act-gear.json', import.meta.url)));
    const own = arg('gear', '') && JSON.parse(fs.readFileSync(arg('gear', '')));
    const road = /^[KMS]-/.test(LEVEL); // a weapon road: the whole story is done
    const kits = gear[road ? (gear[7] ? 7 : 6) : parseInt(LEVEL, 10)] || [];
    const g = own || kits.find((x) => x.style === STYLE) || kits[0];
    await page.evaluate(async ({ id, g, road }) => {
      const { allLevelIds, loadPath } = await import('/src/data/levels.js');
      const { addItem, grantSecond } = await import('/src/core/save.js');
      const { ITEMS } = await import('/src/data/items.js');
      const { ACT_GATES, chooseWeapon, roadIds } = await import('/src/game/progress.js');
      const G = window.__game, save = G.profile.save;
      let ids = allLevelIds();
      if (road) {
        for (const l of ids) save.best[l] = { time: 9000, stars: 1 };
        save.flags.ended = true;
        grantSecond(save);
        const weapon = { M: 'mace', S: 'spear' }[id[0]] || 'katana';
        chooseWeapon(save, weapon);
        await loadPath(weapon);
        if (weapon === 'mace' && id !== 'M-1') addItem(save, 'cloudbreaker_boots');
        if (weapon === 'spear' && id !== 'S-1') addItem(save, 'swiftness_boots');
        ids = roadIds(save);
      }
      for (const l of ids.slice(0, ids.indexOf(id))) save.best[l] = { time: 9000, stars: 1 };
      const act = road ? 6 : parseInt(id, 10);
      for (let a = 2; a <= act; a++) if (ACT_GATES[a] && ACT_GATES[a].item) addItem(save, ACT_GATES[a].item);
      for (const slot in g.equipped) {
        const it = addItem(save, g.equipped[slot]);
        if (it && ITEMS[g.equipped[slot]]) save.equipped[slot] = it.uid;
      }
      save.food = { ...save.food, ...g.food };
      G.profile.write();
      // arrive beside the previous level's node, as if just back from it
      G.scenes.go('map', { arrived: ids[ids.indexOf(id) - 1] || '6-10' });
    }, { id: LEVEL, g, road });
    await page.waitForFunction(() => window.__game.scene === 'map');
    await sleep(500);
    // the act's opening story may play on arrival
    await holdSkip();
  }
  // walk the map to the level's node (tap-to-walk route) and open it
  const target = LEVEL || '1-1';
  await page.evaluate((id) => { const m = window.__game.map; const n = m.map.nodes[id]; m.path = m.findPath(n.x, n.y + 1); m.onArrive = { kind: 'node', obj: id }; }, target);
  await tap(/^play$/i, 25000); // the walk there can be a long one
  await page.waitForFunction(() => window.__game && window.__game.world);
  await sleep(500);
  await holdSkip();
  await page.evaluate(() => {
    window.__fps = [];
    let n = 0, t = performance.now();
    const tick = (now) => { n++; if (now - t > 1000) { window.__fps.push(Math.round((n * 1000) / (now - t))); n = 0; t = now; } requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });

  const cdp = mobile ? await ctx.newCDPSession(page) : null;
  const drv = mobile ? new TouchDriver(page, cdp) : new DesktopDriver(page);
  const bot = new BotPolicy({ seed: 1234, lead: parseInt(arg('lead', '3'), 10) }); // both loops act every ~2.5 frames
  let terrain = null, tilesVersion = -1;
  const start = Date.now();
  let rotated = 0, shots = 0, lastShot = 0, outcome = 'timeout', deaths = 0;
  let decisions = 0, firstFrame = null, lastFrame = 0; // how often the bot gets to act
  while (Date.now() - start < MAX_MS) {
    const s = await page.evaluate(() => {
      const g = window.__game, w = g.world;
      if (!w) return { scene: g.scene };
      const o = w.observe();
      o.reach = w.stats.reachPx;
      o.version = w.level.version;
      o.paused = g.paused;
      o.cut = !!(g.scenes.cur && g.scenes.cur.cut);
      const c = document.getElementById('game').getBoundingClientRect();
      o.view = { l: c.left, t: c.top, sx: c.width / g.display.vw, sy: c.height / g.display.vh, cx: Math.round(w.camera.x), cy: Math.round(w.camera.y) };
      return o;
    });
    if (!s.player) break;
    if (s.version !== tilesVersion) {
      const lv = await page.evaluate(() => { const L = window.__game.world.level; return { w: L.w, h: L.h, tiles: Array.from(L.tiles) }; });
      terrain = terrain ? (terrain.set(lv), terrain) : new TerrainView(lv);
      tilesVersion = s.version;
    }
    const view = { toClient: (x, y) => [s.view.l + (x - s.view.cx) * s.view.sx, s.view.t + (y - s.view.cy) * s.view.sy] };
    if (s.state === 'dead') {
      deaths++;
      await drv.release();
      await sleep(400);
      const relight = page.getByRole('button', { name: /relight lantern/i });
      if (await relight.count()) await (mobile ? relight.tap() : relight.click());
      else { outcome = 'died'; break; }
      bot.reset();
      continue;
    }
    if (s.state === 'cleared') {
      await drv.release();
      await sleep(1200);
      await page.screenshot({ path: `${OUT}/${kind}-results.png` });
      outcome = 'cleared';
      break;
    }
    if (s.cut) {
      // a cutscene (boss intro): read it like a player, a press per line
      await drv.release();
      if (mobile) await page.touchscreen.tap(viewport.width / 2, viewport.height / 2);
      else await page.keyboard.press('Space');
      await sleep(350);
      continue;
    }
    if (!s.paused) {
      decisions++;
      if (firstFrame == null) firstFrame = s.frame;
      lastFrame = s.frame;
      const a = bot.decide(s, terrain);
      await drv.apply(a, view, s.player);
      // --trace: what was asked for, and what the game saw a decision later
      if (process.argv.includes('--trace')) {
        const bo = s.fruits.find((f) => f.boss);
        if (decisions % 12 === 0) console.log('T', kind, s.frame, 'x' + (s.player.x / 16).toFixed(0), s.player.state, 'hp' + Math.round(s.player.hp), 'c' + (s.player.charge || 0), 'v' + s.player.vx.toFixed(1), 'mv' + a.moveX, a.slashHeld ? 'H' : '', a.slash ? 'S' : '', a.jump ? 'J' : '', a.parry ? 'P' : '', bo ? 'boss' + Math.round(bo.hp) + '@' + Math.round(bo.x - s.player.x) : '');
      }
    }
    const el = Date.now() - start;
    if (el - lastShot > 15000) {
      lastShot = el;
      await page.screenshot({ path: `${OUT}/${kind}-play-${String(shots++).padStart(2, '0')}.png` });
    }
    // Mobile: turn the phone upright for a moment. The game asks to turn it
    // back, and waits.
    if (mobile && rotated === 0 && el > 20000) {
      rotated = 1;
      await drv.release();
      await page.setViewportSize({ width: 390, height: 844 });
      await sleep(600);
      const f0 = await page.evaluate(() => window.__game.world.frame);
      await page.screenshot({ path: `${OUT}/${kind}-rotated-portrait.png` });
      await sleep(600);
      if ((await page.evaluate(() => window.__game.world.frame)) !== f0) errors.push('the game did not wait while held upright');
      await page.setViewportSize(viewport);
      drv.r = null;
      await sleep(600);
    }
    await sleep(mobile ? 30 : 40);
  }
  await drv.release();
  const fps = await page.evaluate(() => window.__fps || []);
  const run = await page.evaluate(() => (window.__game.world ? window.__game.world.run : null));
  const video = page.video();
  await ctx.close();
  const vpath = video ? await video.path() : null;
  return { kind, ready, outcome, deaths, framesPerDecision: decisions > 1 ? +((lastFrame - firstFrame) / (decisions - 1)).toFixed(2) : null, seconds: Math.round((Date.now() - start) / 1000), fps, errors, run: run && { ...run, items: run.items.length }, video: vpath };
}

function extractFrames(video, dir) {
  if (!video) return;
  try {
    fs.mkdirSync(dir, { recursive: true });
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', video, '-vf', 'fps=1/5', `${dir}/f%03d.png`]);
  } catch (e) {
    console.warn('ffmpeg frame extraction failed:', e.message);
  }
}

const srv = await ensureServer();
const browser = await chromium.launch({ channel: 'chrome', headless: !HEADED });
const results = [];
for (const kind of ['desktop', 'mobile']) {
  if (ONLY && ONLY !== kind) continue;
  const r = await session(browser, kind);
  r.level = LEVEL || '1-1';
  extractFrames(r.video, `${OUT}/${kind}-frames`);
  results.push(r);
  const fps = r.fps.length ? r.fps.slice().sort((a, b) => a - b) : [0];
  console.log(`[${kind} ${r.level}] ${r.outcome} in ${r.seconds}s, ready ${r.ready}ms, deaths ${r.deaths}, frames/decision ${r.framesPerDecision}, fps median ${fps[Math.floor(fps.length / 2)]} min ${fps[0]}, errors ${r.errors.length}`);
  if (r.run) console.log(`  run: kills ${r.run.kills} gold ${r.run.gold} items ${r.run.items} maxCombo ${r.run.maxCombo} pp ${r.run.perfectParries} pits ${r.run.pitFalls}`);
  for (const e of r.errors.slice(0, 10)) console.log('  error:', e);
}
await browser.close();
fs.writeFileSync(`${OUT}/summary.json`, JSON.stringify(results, null, 2));
console.log('recordings in', OUT);
if (srv) process.kill(-srv.pid);
const bad = results.some((r) => r.errors.length || r.outcome !== 'cleared');
process.exit(bad ? 1 : 0);
