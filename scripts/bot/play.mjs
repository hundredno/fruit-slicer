#!/usr/bin/env node
// Browser bot: plays the real build with real input (keyboard + mouse on
// desktop, multi-touch on mobile) using the human-like policy, records video to
// recordings/ (git-ignored), logs console errors and FPS, and extracts review
// frames with ffmpeg.
// Usage: node scripts/bot/play.mjs [--url=http://localhost:4173/] [--only=desktop|mobile] [--headed]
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
    await this.key('Space', a.moveY < -0.5); // up / climb
    await this.key('KeyS', a.moveY > 0.5);
    if (a.jump && this.held.has('KeyW')) await this.key('KeyW', false);
    await this.key('KeyW', a.jump || a.jumpHeld); // jump
    if (a.parry) { await this.page.keyboard.down('ShiftLeft'); await this.page.keyboard.up('ShiftLeft'); }
    if (a.slash) {
      const [x, y] = view.toClient(a.slash.x, a.slash.y);
      await this.page.mouse.move(x, y);
      await this.page.mouse.down();
      await this.page.mouse.up();
    }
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
      return { zone: q('.tzone'), jump: q('.t-jump'), slash: q('.t-slash'), parry: q('.t-parry'), special: q('.t-special') };
    });
    this.rt = Date.now();
    return this.r;
  }
  async tap(id, b) { await this.down(id, b.x, b.y); await sleep(16); await this.up(id); }
  async apply(a) {
    const r = await this.rects();
    if (!r.zone) return;
    const sx = r.zone.l + Math.min(90, r.zone.w * 0.3), sy = r.zone.t + r.zone.h - 80;
    const dx = a.moveX > 0.3 ? 1 : a.moveX < -0.3 ? -1 : 0;
    const dy = a.moveY > 0.5 ? 1 : a.moveY < -0.5 ? -1 : 0;
    if (dx || dy) {
      if (!this.points.has(1)) await this.down(1, sx, sy);
      await this.move(1, sx + dx * 44, sy + dy * 44);
    } else await this.up(1);
    if (a.jump) { if (this.points.has(2)) await this.up(2); await this.down(2, r.jump.x, r.jump.y); }
    else if (!a.jumpHeld) await this.up(2);
    if (a.parry) await this.tap(3, r.parry);
    if (a.slash) await this.tap(4, r.slash);
  }
  async release() { for (const id of [...this.points.keys()]) await this.up(id); }
}

// ---------- one session ----------
async function session(browser, kind) {
  const mobile = kind === 'mobile';
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 };
  const ctx = await browser.newContext({
    viewport, deviceScaleFactor: mobile ? 3 : 1, isMobile: mobile, hasTouch: mobile,
    recordVideo: { dir: OUT + '/' + kind, size: mobile ? { width: 390, height: 844 } : viewport },
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  const t0 = Date.now();
  await page.goto(URL_);
  await page.waitForFunction(() => window.__ready, null, { timeout: 15000 });
  const ready = Date.now() - t0;
  const tap = async (re) => {
    const b = page.getByRole('button', { name: re }).first();
    await b.waitFor({ timeout: 5000 });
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
  await tap(/begin/i);
  await page.screenshot({ path: `${OUT}/${kind}-camp.png` });
  await tap(/^play$/i);
  await page.waitForFunction(() => window.__game && window.__game.world);
  await page.evaluate(() => {
    window.__fps = [];
    let n = 0, t = performance.now();
    const tick = (now) => { n++; if (now - t > 1000) { window.__fps.push(Math.round((n * 1000) / (now - t))); n = 0; t = now; } requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });

  const cdp = mobile ? await ctx.newCDPSession(page) : null;
  const drv = mobile ? new TouchDriver(page, cdp) : new DesktopDriver(page);
  const bot = new BotPolicy({ seed: 1234, lead: mobile ? 5 : 3 });
  let terrain = null, tilesVersion = -1;
  const start = Date.now();
  let rotated = 0, shots = 0, lastShot = 0, outcome = 'timeout', deaths = 0;
  while (Date.now() - start < MAX_MS) {
    const s = await page.evaluate(() => {
      const g = window.__game, w = g.world;
      if (!w) return { scene: g.scene };
      const o = w.observe();
      o.reach = w.stats.reachPx;
      o.version = w.level.version;
      o.paused = g.paused;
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
    if (!s.paused) {
      const a = bot.decide(s, terrain);
      await drv.apply(a, view);
    }
    const el = Date.now() - start;
    if (el - lastShot > 15000) {
      lastShot = el;
      await page.screenshot({ path: `${OUT}/${kind}-play-${String(shots++).padStart(2, '0')}.png` });
    }
    // Mobile: rotate to landscape mid-level and back again.
    if (mobile && rotated === 0 && el > 20000) {
      rotated = 1;
      await drv.release();
      await page.setViewportSize({ width: 844, height: 390 });
      drv.r = null;
      await sleep(600);
      await page.screenshot({ path: `${OUT}/${kind}-rotated-landscape.png` });
    } else if (mobile && rotated === 1 && el > 45000) {
      rotated = 2;
      await drv.release();
      await page.setViewportSize({ width: 390, height: 844 });
      drv.r = null;
      await sleep(600);
      await page.screenshot({ path: `${OUT}/${kind}-rotated-portrait.png` });
    }
    await sleep(mobile ? 30 : 40);
  }
  await drv.release();
  const fps = await page.evaluate(() => window.__fps || []);
  const run = await page.evaluate(() => (window.__game.world ? window.__game.world.run : null));
  const video = page.video();
  await ctx.close();
  const vpath = video ? await video.path() : null;
  return { kind, ready, outcome, deaths, seconds: Math.round((Date.now() - start) / 1000), fps, errors, run: run && { ...run, items: run.items.length }, video: vpath };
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
  extractFrames(r.video, `${OUT}/${kind}-frames`);
  results.push(r);
  const fps = r.fps.length ? r.fps.slice().sort((a, b) => a - b) : [0];
  console.log(`[${kind}] ${r.outcome} in ${r.seconds}s, ready ${r.ready}ms, deaths ${r.deaths}, fps median ${fps[Math.floor(fps.length / 2)]} min ${fps[0]}, errors ${r.errors.length}`);
  if (r.run) console.log(`  run: kills ${r.run.kills} gold ${r.run.gold} items ${r.run.items} maxCombo ${r.run.maxCombo} pp ${r.run.perfectParries} pits ${r.run.pitFalls}`);
  for (const e of r.errors.slice(0, 10)) console.log('  error:', e);
}
await browser.close();
fs.writeFileSync(`${OUT}/summary.json`, JSON.stringify(results, null, 2));
console.log('recordings in', OUT);
if (srv) process.kill(-srv.pid);
const bad = results.some((r) => r.errors.length || r.outcome !== 'cleared');
process.exit(bad ? 1 : 0);
