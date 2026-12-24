#!/usr/bin/env node
// Load-time check (spec 1): time to interactive (window.__ready, measured from
// navigation start) on a cold cache with throttled network + 4x CPU slowdown.
// Fails above 3 s on "Fast 4G", warns above 1.5 s. Also reports Slow 4G.
// Usage: npm run build && node scripts/perf.mjs [--url=http://localhost:4173/]
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';

const arg = (k, d) => {
  const a = process.argv.find((x) => x.startsWith('--' + k + '='));
  return a ? a.split('=').slice(1).join('=') : d;
};
const URL_ = arg('url', 'http://localhost:4173/');
const PROFILES = [
  { name: 'Fast 4G + 4x CPU', down: 9e6, up: 1.5e6, rtt: 150, cpu: 4, limit: 3000, warn: 1500 },
  { name: 'Slow 4G + 4x CPU', down: 1.6e6, up: 0.75e6, rtt: 300, cpu: 4, limit: 4000, warn: 3000 },
  { name: 'Cable, no throttle', down: 50e6, up: 10e6, rtt: 20, cpu: 1, limit: 1000, warn: 500 },
];

async function ensureServer() {
  try { if ((await fetch(URL_)).ok) return null; } catch { /* start */ }
  const srv = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], { stdio: 'ignore', detached: true });
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 200));
    try { if ((await fetch(URL_)).ok) return srv; } catch { /* wait */ }
  }
  throw new Error('preview server did not start');
}

async function measure(browser, p) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: p.rtt, downloadThroughput: p.down / 8, uploadThroughput: p.up / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: p.cpu });
  let bytes = 0;
  cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
  await page.goto(URL_, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__ready, null, { timeout: 20000 });
  const tti = await page.evaluate(() => window.__ready);
  const fcp = await page.evaluate(() => {
    const e = performance.getEntriesByName('first-contentful-paint')[0];
    return e ? e.startTime : null;
  });
  await ctx.close();
  return { tti, fcp, bytes };
}

const srv = await ensureServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
let failed = false;
for (const p of PROFILES) {
  const runs = [];
  for (let i = 0; i < 3; i++) runs.push(await measure(browser, p));
  runs.sort((a, b) => a.tti - b.tti);
  const m = runs[1];
  const status = m.tti > p.limit ? 'FAIL' : m.tti > p.warn ? 'WARN' : 'OK';
  if (status === 'FAIL') failed = true;
  console.log(`${status.padEnd(4)} ${p.name.padEnd(20)} interactive ${Math.round(m.tti)}ms (limit ${p.limit}) first paint ${m.fcp ? Math.round(m.fcp) + 'ms' : '-'} transfer ${(m.bytes / 1024).toFixed(1)}KB`);
}
await browser.close();
if (srv) process.kill(-srv.pid);
process.exit(failed ? 1 : 0);
