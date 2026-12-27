// In-canvas HUD (spec: health bar at the bottom, your name above it, special
// cooldowns under it; enemy bars are drawn by the world renderer).
import { partDef } from '../../data/mace.js';
import { settings } from '../../core/settings.js';
import { pal } from '../../core/a11y.js';
import { font } from '../../gfx/font.js';
import { ABILITIES } from '../../data/abilities.js';
import { ITEMS } from '../../data/items.js';
import { RARITY } from '../../data/rarity.js';
import { itemIcon } from './worldRenderer.js';
import { cooldownFrames } from '../sim/abilities.js';
import { FOOD, BUFFS } from '../../data/food.js';

const BG = 'rgba(16,10,24,0.78)';
const BAR_COLORS = ['#ff5b5b', '#ffb52e', '#7dff8a', '#4aa3ff', '#b36bff'];

export function fmtTime(frames) {
  const s = frames / 60;
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1);
}

function box(g, x, y, w, h, fill = BG, edge = '#000') {
  g.fillStyle = edge;
  g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
}

function lantern(g, x, y, lit) {
  g.fillStyle = '#1a0f14';
  g.fillRect(x, y, 5, 7);
  g.fillStyle = lit ? '#ffcf4a' : '#4a3a4a';
  g.fillRect(x + 1, y + 1, 3, 5);
  if (lit) {
    g.fillStyle = '#fff3c0';
    g.fillRect(x + 2, y + 2, 1, 2);
  }
}

// Set powers wear a gold frame (brighter while chosen).
function goldFrame(g, x, y, w, h, sel) {
  g.fillStyle = sel ? '#fff0b0' : '#d9a22e';
  g.fillRect(x - 1, y - 1, w + 2, 1);
  g.fillRect(x - 1, y + h, w + 2, 1);
  g.fillRect(x - 1, y - 1, 1, h + 2);
  g.fillRect(x + w, y - 1, 1, h + 2);
}

export class Hud {
  constructor() {
    this.shownHp = 100;
    this.lagHp = 100;
    this.goldShown = 0;
    this.comboPulse = 0;
    this.crow = null;
  }
  // Each hit in a combo stamps the next number across the upper screen; the
  // fifth in a row shouts COMBO!!! and the next row (6 7 8 9 10) begins.
  drawComboRow(g, world, vw, vh) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const n = world.combo.n;
    const row = this.crow || (this.crow = { last: 0, born: [], shown: null, endAt: 0 });
    if (n > row.last) for (let k = Math.max(2, row.last + 1); k <= n; k++) row.born[k] = now;
    if (n < row.last && row.shown) row.endAt = now; // the combo dropped: fade out what was there
    row.last = n;
    if (n >= 2) {
      const start = n <= 5 ? 2 : Math.floor((n - 1) / 5) * 5 + 1;
      row.shown = { start, end: start === 2 ? 5 : start + 4, n };
      row.endAt = 0;
    }
    const sh = row.shown;
    if (!sh) return;
    let alpha = 1;
    if (row.endAt) {
      alpha = 1 - (now - row.endAt) / 450;
      if (alpha <= 0) { row.shown = null; return; }
    }
    const scale = vw > vh && vw >= 400 ? 3 : 2;
    const gap = 4 * scale;
    const words = [];
    for (let k = sh.start; k <= sh.n; k++) words.push({ t: String(k), born: row.born[k] || now, k });
    const done = sh.n >= sh.end;
    if (done) words.push({ t: 'COMBO!!!', born: row.born[sh.n] || now, combo: true });
    // lay the full row out so numbers don't shift as new ones land
    const slots = [];
    for (let k = sh.start; k <= sh.end; k++) slots.push(String(k));
    slots.push('COMBO!!!');
    const widths = slots.map((t) => font.measure(t) * scale);
    const total = widths.reduce((a, b) => a + b, 0) + gap * (slots.length - 1);
    let x = Math.round((vw - total) / 2);
    const y = Math.round(vh * 0.3); // below the banner stack
    g.globalAlpha = Math.max(0, alpha);
    for (let i = 0; i < words.length; i++) {
      const wd = words[i];
      const age = now - wd.born;
      const pop = age < 110 ? 1 : 0;
      const sc = scale + pop;
      const newest = i === words.length - 1 || (done && i === words.length - 2);
      const col = wd.combo ? (Math.floor(now / 90) % 2 ? '#ff5b5b' : '#ffcf4a') : newest ? '#ffffff' : '#ffcf4a';
      const jx = wd.combo && age < 400 ? Math.round(Math.sin(now * 0.08) * 2) : 0;
      const cx = x + widths[i] / 2;
      font.draw(g, wd.t, Math.round(cx) + jx, y - (pop ? scale * 2 : 0), col, { align: 'center', scale: sc });
      x += widths[i] + gap;
    }
    g.globalAlpha = 1;
  }

  reset(world) {
    this.shownHp = this.lagHp = world.player.hp;
    this.goldShown = 0;
  }

  draw(g, world, r, vw, vh, opts = {}) {
    const p = world.player;
    // ---- top bar: level name, timer, gold (version is DOM top-left; pause/gear DOM top-right)
    const name = (world.level.meta.name || '').toUpperCase();
    if (vw >= 420) font.draw(g, name, Math.round(vw / 2), 4, '#cbb8e0', { align: 'center' });
    const right = vw - (opts.rightInset ?? 44);
    this.goldShown += Math.ceil((world.run.gold - this.goldShown) * 0.2);
    if (this.goldShown > world.run.gold) this.goldShown = world.run.gold;
    const gold = '\u25CF ' + this.goldShown;
    font.draw(g, gold, right, 4, '#ffcf4a', { align: 'right' });
    // speedrun timer (P19): times are always recorded, the display is optional
    const tstr = settings.speedrunTimer === false ? '' : fmtTime(world.run.frames);
    if (tstr) font.draw(g, tstr, right - font.measure(gold) - 10, 4, '#f4ecd8', { align: 'right' });
    if (world.secretsTotal) {
      const found = world.chests.filter((c) => c.found || c.opened).length;
      const sx = right - font.measure(gold) - (tstr ? font.measure(tstr) + 10 : 0) - 10;
      font.draw(g, '\u25C6 ' + found + '/' + world.secretsTotal, sx, 4, found >= world.secretsTotal ? '#7dff8a' : '#9fe8ff', { align: 'right' });
    }

    // ---- boss bar
    let topY = 14;
    const boss = world.boss;
    if (boss && !boss.dead && world.arena && world.arena.triggered) {
      const bw = Math.min(220, vw - 80);
      const bx = Math.round((vw - bw) / 2), by = 18;
      font.draw(g, boss.def.name.toUpperCase(), Math.round(vw / 2), by - 1, '#ffcf4a', { align: 'center' });
      box(g, bx, by + 9, bw, 5, '#3a1a22');
      const bp = pal().boss;
      g.fillStyle = boss.phase >= 3 ? bp[2] : boss.phase === 2 ? bp[1] : bp[0];
      g.fillRect(bx, by + 9, Math.round((bw * Math.max(0, boss.hp)) / boss.maxHp), 5);
      g.fillStyle = '#ffffff55';
      g.fillRect(bx, by + 9, Math.round((bw * Math.max(0, boss.hp)) / boss.maxHp), 1);
      g.fillStyle = '#000';
      g.fillRect(bx + Math.round(bw / 2), by + 9, 1, 5);
      if (boss.def.ai === 'shogun') g.fillRect(bx + Math.round(bw * 0.35), by + 9, 1, 5);
      if (boss.plates > 0) font.draw(g, 'ARMOUR x' + boss.plates + ' - PARRY OR HIT IT WHILE DIZZY', Math.round(vw / 2), by + 16, '#ffe07a', { align: 'center' });
      topY = by + (boss.plates > 0 ? 28 : 20);
    }

    // ---- tutorial sign text (fixed, never over the action)
    let y = topY + 2;
    if (r.signText) {
      const w = font.measure(r.signText) + 12;
      const x = Math.round((vw - w) / 2);
      box(g, x, y, w, 13, 'rgba(20,12,28,0.88)');
      g.fillStyle = '#ffcf4a';
      g.fillRect(x, y + 12, w, 1);
      font.draw(g, r.signText, x + 6, y + 3, '#f4ecd8', { outline: false });
      y += 17;
    }

    // ---- loot banners (drop reveals)
    for (const b of r.banners) {
      const t = b.t;
      const slide = t < 10 ? (10 - t) * 4 : 0;
      const a = t > 150 ? (180 - t) / 30 : 1;
      g.globalAlpha = Math.max(0, a);
      const w = font.measure(b.text) + 26;
      const x = Math.round((vw - w) / 2) + slide;
      box(g, x, y, w, 13);
      g.fillStyle = b.color;
      g.fillRect(x, y, 2, 13);
      g.fillRect(x + w - 2, y, 2, 13);
      if (b.rarity && (b.rarity === 'legendary' || b.rarity === 'mythical')) {
        const sx = x + ((t * 3) % (w + 20)) - 10;
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.fillRect(sx, y, 3, 13);
      }
      font.draw(g, b.text, x + 13, y + 3, b.color, { outline: false });
      g.globalAlpha = 1;
      y += 16;
    }

    // ---- bottom-centre: name, health (stacked bars), cooldowns
    const n = world.actives.length;
    const cdRow = n ? 12 : 0;
    const barW = Math.min(170, Math.max(120, Math.round(vw * 0.36)));
    const bx = Math.round((vw - barW) / 2);
    const barY = vh - 6 - cdRow - 10 - (opts.bottomInset || 0);
    // name above health bar
    const lab = font.label(p.name, '#f4ecd8');
    g.drawImage(lab, bx, barY - 11);
    // lanterns (retries) to the right of the name
    for (let i = 0; i < world.diff.lanterns; i++) lantern(g, bx + barW - 6 - i * 7, barY - 10, i < world.lanterns);
    // active buffs above the name
    let bxx = bx;
    for (const id in world.buffs) {
      const b = BUFFS[id];
      const t = world.buffs[id], max = b.t * 60;
      box(g, bxx, barY - 21, 8, 8, '#1a0f14');
      g.fillStyle = b.color;
      g.fillRect(bxx + 1, barY - 20, 6, 6);
      g.fillStyle = '#1a0f14';
      g.fillRect(bxx + 1, barY - 20, 6, Math.round(6 * (1 - t / max)));
      if (t < 180 && Math.floor(t / 8) % 2) {
        g.fillStyle = '#ffffff';
        g.fillRect(bxx + 1, barY - 20, 6, 6);
      }
      bxx += 10;
    }
    // quick slots (food) to the left of the health bar
    if (world.quick && world.quick.length && !opts.hideQuick) this.drawQuick(g, world, r, bx - 6, barY - 1, opts);
    // heat meter while wading through lava with the Flame Guard
    if (p.heat > 0) {
      const hw = 40;
      box(g, Math.round(vw / 2 - hw / 2), barY - 30, hw, 3, '#2a1010');
      g.fillStyle = p.heat > 90 ? '#ff3f1e' : '#ff8a2a';
      g.fillRect(Math.round(vw / 2 - hw / 2), barY - 30, Math.round((hw * Math.min(120, p.heat)) / 120), 3);
      font.draw(g, 'HEAT', Math.round(vw / 2), barY - 40, '#ff8a2a', { align: 'center' });
    }
    // health
    this.shownHp += (p.hp - this.shownHp) * 0.35;
    if (this.lagHp < p.hp) this.lagHp = p.hp;
    else this.lagHp += (p.hp - this.lagHp) * 0.04;
    const BH = 8;
    box(g, bx, barY, barW, BH, '#2a1420');
    const per = 100;
    const bars = Math.max(1, Math.round(p.maxHp / per));
    const hpNow = Math.max(0, this.shownHp);
    const full = Math.min(bars - 1, Math.floor(hpNow / per - 1e-6));
    if (full > 0) {
      g.fillStyle = BAR_COLORS[(full - 1) % BAR_COLORS.length];
      g.fillRect(bx, barY, barW, BH);
    }
    const lagIn = Math.max(0, Math.min(per, this.lagHp - full * per));
    g.fillStyle = '#ffffffaa';
    g.fillRect(bx, barY, Math.round((barW * lagIn) / per), BH);
    const inBar = Math.max(0, Math.min(per, hpNow - full * per));
    const low = p.hp / p.maxHp < 0.25;
    g.fillStyle = low && Math.floor(world.frame / 10) % 2 ? '#ff9a9a' : BAR_COLORS[full % BAR_COLORS.length];
    g.fillRect(bx, barY, Math.round((barW * inBar) / per), BH);
    g.fillStyle = '#ffffff55';
    g.fillRect(bx, barY, Math.round((barW * inBar) / per), 1);
    g.fillStyle = '#00000033';
    g.fillRect(bx, barY + BH - 2, Math.round((barW * inBar) / per), 2);
    for (let i = 1; i < 10; i++) {
      g.fillStyle = '#00000044';
      g.fillRect(bx + Math.round((barW * i) / 10), barY + BH - 3, 1, 3);
    }
    const hpText = Math.max(0, Math.ceil(p.hp)) + ' / ' + p.maxHp;
    font.draw(g, hpText, Math.round(vw / 2), barY + 1, '#ffffff', { align: 'center' });
    if (bars > 1) font.draw(g, 'x' + bars, bx - 3, barY + 1, '#ffcf4a', { align: 'right' });

    this.touch = opts.mode === 'touch';
    // cooldowns under the health bar
    if (n) {
      const cw = Math.min(42, Math.floor((barW + 40) / n) - 2);
      const total = n * (cw + 2) - 2;
      let cx = Math.round((vw - total) / 2);
      const cy = barY + 11;
      for (let i = 0; i < n; i++) {
        const id = world.actives[i];
        const def = ABILITIES[id];
        const ab = world.ab[id];
        const sel = i === world.selected;
        box(g, cx, cy, cw, 9, sel ? '#3b2a52' : BG, sel ? '#ffcf4a' : '#000');
        if (def.set) goldFrame(g, cx, cy, cw, 9, sel);
        g.fillStyle = def.color;
        g.fillRect(cx + 1, cy + 1, 7, 7);
        font.draw(g, def.glyph, cx + 2, cy + 1, '#1a0f14', { outline: false });
        const max = ab.max || cooldownFrames(world, id) || 1;
        const k = ab.cd > 0 ? 1 - ab.cd / max : 1;
        const mw = cw - 11;
        g.fillStyle = '#1a0f14';
        g.fillRect(cx + 9, cy + 6, mw, 2);
        g.fillStyle = ab.cd > 0 ? '#8a7aa0' : def.color;
        g.fillRect(cx + 9, cy + 6, Math.round(mw * k), 2);
        if (cw >= 30) {
          const txt = ab.cd > 0 ? (ab.cd / 60).toFixed(ab.cd > 600 ? 0 : 1) : 'OK';
          font.draw(g, txt, cx + cw - 1, cy - 1, ab.cd > 0 ? '#cbb8e0' : '#7dff8a', { align: 'right', outline: false });
        }
        cx += cw + 2;
      }
    }

    // ---- combo counter (bottom right of the bar)
    const c = world.combo;
    if (c.n >= 3) {
      const bump = r.comboBump > 0 ? 2 : 1;
      const cxr = Math.min(vw - 6, bx + barW + 70);
      font.draw(g, 'x' + c.n, cxr, barY - 14, '#ffcf4a', { align: 'right', scale: bump > 1 || c.n >= 10 ? 2 : 1 });
      font.draw(g, 'COMBO', cxr, barY + 1, '#f4ecd8', { align: 'right' });
      const mult = world.comboMult();
      if (mult > 1) font.draw(g, '\u25CF x' + mult.toFixed(2), cxr, barY + 10, '#ffe07a', { align: 'right' });
      g.fillStyle = '#ffcf4a';
      g.fillRect(cxr - 30, barY + 19, Math.round((30 * c.t) / 120), 1);
    }

    // ---- special selector strip (hold right click / long-press special)
    if (world.selectorOpen && n) this.drawSelector(g, world, vw, vh, barY);

    // ---- banners and title cards
    if (r.levelBanner) this.drawCard(g, vw, vh, r.levelBanner.t, r.levelBanner.text, 'SLICE A PATH THROUGH', '#ffcf4a');
    if (r.titleCard) this.drawCard(g, vw, vh, r.titleCard.t, r.titleCard.name.toUpperCase(), r.titleCard.title.toUpperCase(), '#ff5b5b');
    // ---- the big combo count across the screen: 2 3 4 5 COMBO!!! (over the cards)
    if (world.state === 'play') this.drawComboRow(g, world, vw, vh);
    else this.crow = null;
    if (world.state === 'clearing') {
      const t = 300 - world.stateT;
      if (t > 40) {
        const k = Math.min(1, (t - 40) / 12);
        const sc = k < 1 ? 3 : 2;
        g.globalAlpha = k;
        font.draw(g, 'ROAD CLEARED', Math.round(vw / 2), Math.round(vh * 0.32), '#ffcf4a', { align: 'center', scale: sc });
        font.draw(g, 'COLLECT YOUR LOOT', Math.round(vw / 2), Math.round(vh * 0.32) + 20, '#f4ecd8', { align: 'center' });
        g.globalAlpha = 1;
      }
    }
    if (world.state === 'escaping' || world.state === 'escaped') {
      const k = Math.min(1, (50 - world.stateT) / 40);
      g.fillStyle = `rgba(140,145,155,${k * 0.8})`;
      g.fillRect(0, 0, vw, vh);
      font.draw(g, 'ESCAPED WITH YOUR LOOT', Math.round(vw / 2), Math.round(vh * 0.4), '#1a0f14', { align: 'center', scale: 2 });
    }
    if (p.state === 'dead') {
      const k = Math.min(1, p.deadT / 60);
      g.fillStyle = `rgba(20,0,10,${k * 0.5})`;
      g.fillRect(0, 0, vw, vh);
      if (p.deadT > 30) font.draw(g, 'YOU FELL', Math.round(vw / 2), Math.round(vh * 0.36), '#ff5b5b', { align: 'center', scale: 2 });
    }
  }

  drawQuick(g, world, r, xr, y, opts) {
    const n = world.quick.length;
    const cell = 13;
    const showKeys = opts.mode === 'kb';
    for (let i = 0; i < n; i++) {
      const id = world.quick[i];
      const x = xr - (n - i) * (cell + 2);
      const sel = opts.mode !== 'kb' && i === world.selItem;
      const cnt = id ? world.food[id] || 0 : 0;
      box(g, x, y, cell, cell, sel ? '#3b2a52' : BG, sel ? '#ffcf4a' : '#000');
      if (id && FOOD[id]) {
        g.globalAlpha = cnt > 0 ? 1 : 0.3;
        g.drawImage(r.foodIcon(id), x + 2, y + 2);
        g.globalAlpha = 1;
        if (cnt > 0) font.draw(g, String(cnt), x + cell, y + cell - 6, '#ffffff', { align: 'right' });
      }
      if (showKeys) font.draw(g, String(i + 1), x + 1, y - 7, '#8a7aa0');
    }
  }

  drawSelector(g, world, vw, vh, barY) {
    const n = world.actives.length;
    const cell = 22;
    const w = n * (cell + 4) - 4;
    const x0 = Math.round((vw - w) / 2);
    const y0 = barY - 52;
    g.fillStyle = 'rgba(10,6,20,0.55)';
    g.fillRect(0, 0, vw, vh);
    for (let i = 0; i < n; i++) {
      const id = world.actives[i];
      const def = ABILITIES[id];
      const ab = world.ab[id];
      const sel = i === world.selected;
      const x = x0 + i * (cell + 4), y = y0 - (sel ? 3 : 0);
      box(g, x, y, cell, cell, sel ? '#3b2a52' : '#1d1430', sel ? '#ffcf4a' : '#000');
      if (def.set) goldFrame(g, x, y, cell, cell, sel);
      g.fillStyle = def.color;
      g.fillRect(x + 4, y + 4, cell - 8, cell - 8);
      font.draw(g, def.glyph, x + cell / 2, y + 8, '#1a0f14', { align: 'center', outline: false });
      if (ab.cd > 0) {
        const max = ab.max || 1;
        const h = Math.round((cell * ab.cd) / max);
        g.fillStyle = 'rgba(0,0,0,0.6)';
        g.fillRect(x, y, cell, h);
        font.draw(g, Math.ceil(ab.cd / 60), x + cell / 2, y + cell - 9, '#ffffff', { align: 'center' });
      }
    }
    const sel = ABILITIES[world.actives[world.selected]];
    font.draw(g, sel.name.toUpperCase(), Math.round(vw / 2), y0 - 14, sel.color, { align: 'center' });
    font.draw(g, this.touch ? 'TAP LEFT OR RIGHT TO CHOOSE' : 'SCROLL TO CHOOSE', Math.round(vw / 2), y0 + cell + 5, '#cbb8e0', { align: 'center' });
  }

  drawCard(g, vw, vh, t, big, small, color) {
    if (t > 170) return;
    const inK = Math.min(1, t / 14);
    const outK = t > 140 ? (170 - t) / 30 : 1;
    const a = Math.min(inK, outK);
    const y = Math.round(vh * 0.3);
    g.globalAlpha = a * 0.85;
    g.fillStyle = '#100a18';
    const bw = Math.round(vw * inK);
    g.fillRect(Math.round((vw - bw) / 2), y - 6, bw, 34);
    g.fillStyle = color;
    g.fillRect(Math.round((vw - bw) / 2), y - 6, bw, 1);
    g.fillRect(Math.round((vw - bw) / 2), y + 27, bw, 1);
    g.globalAlpha = a;
    font.draw(g, small, Math.round(vw / 2), y - 1, '#cbb8e0', { align: 'center' });
    const sc = big.length * 12 < vw - 20 ? 2 : 1;
    font.draw(g, big, Math.round(vw / 2), y + 9 + (sc === 1 ? 3 : 0), color, { align: 'center', scale: sc });
    g.globalAlpha = 1;
  }
}

// Small helper so scenes can show item names with rarity colour.
export function itemLabel(id) {
  const d = partDef(id);
  return { text: d.name, color: RARITY[d.rarity].color, icon: itemIcon(id) };
}
