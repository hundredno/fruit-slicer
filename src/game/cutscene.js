// Cutscene engine (plan 3.12): a timeline DSL run over any scene.
// Steps: ['say', who, text], ['wait', frames], ['shake', mag, frames],
// ['flash', color, frames], ['camera', dx, dy, frames] (pan offset),
// ['title', big, small, color], ['music', track], ['sfx', name],
// ['banner', text, color], ['fade', 'in'|'out', frames], ['call', fn-name],
// ['credits', [lines]] (a scrolling roll).
// Skippable by holding Esc / Start / a tap unless the script is `important`.
import { font } from '../gfx/font.js';
import { npcPortrait, NPCS } from '../gfx/npcArt.js';
import { audio } from '../core/audio.js';
import { input } from '../core/input.js';
import { settings } from '../core/settings.js';

const SKIP_HOLD = 40; // frames (~0.65 s)

export class Cutscene {
  constructor(script, { onEnd, hooks = {}, playerName = 'RONIN', portraitFor } = {}) {
    this.script = script;
    this.steps = script.steps;
    this.i = -1;
    this.t = 0;
    this.onEnd = onEnd;
    this.hooks = hooks;
    this.playerName = playerName;
    this.portraitFor = portraitFor;
    this.done = false;
    this.say = null;
    this.title = null;
    this.flashT = 0;
    this.flashMax = 1;
    this.flashColor = '#fff';
    this.fade = 0;
    this.fadeTo = 0;
    this.fadeV = 0;
    this.cam = { x: 0, y: 0, tx: 0, ty: 0, v: 0 };
    this.bars = 0;
    this.holdT = 0;
    this.shakeT = 0;
    this.shakeMag = 0;
    this.next();
  }

  get skippable() {
    return !this.script.important;
  }

  next() {
    this.i++;
    this.t = 0;
    this.say = null;
    if (this.i >= this.steps.length) return this.finish();
    const s = this.steps[this.i];
    const [op] = s;
    switch (op) {
      case 'say': {
        const who = s[1];
        const name = who === 'player' ? this.playerName : NPCS[who] ? NPCS[who].name : who;
        this.say = { who, name: name.toUpperCase(), text: s[2].replace(/\{name\}/g, this.playerName).toUpperCase(), shown: 0, lines: null };
        audio.play('select');
        break;
      }
      case 'shake':
        this.shakeMag = s[1];
        this.shakeT = s[2] || 20;
        if (this.hooks.shake) this.hooks.shake(s[1], s[2]);
        return this.next();
      case 'flash':
        if (settings.flashes) {
          this.flashColor = s[1];
          this.flashT = this.flashMax = s[2] || 10;
        }
        return this.next();
      case 'camera':
        this.cam.tx = s[1];
        this.cam.ty = s[2];
        this.cam.v = Math.max(1, s[3] || 40);
        break;
      case 'title':
        this.title = { big: s[1], small: s[2] || '', color: s[3] || '#ffcf4a', t: 0 };
        break;
      case 'music':
        audio.music(s[1]);
        return this.next();
      case 'sfx':
        audio.play(s[1]);
        return this.next();
      case 'banner':
        if (this.hooks.banner) this.hooks.banner(s[1], s[2]);
        return this.next();
      case 'fade':
        this.fadeTo = s[1] === 'out' ? 1 : 0;
        this.fadeV = 1 / Math.max(1, s[2] || 30);
        break;
      case 'call':
        if (this.hooks[s[1]]) this.hooks[s[1]](...s.slice(2));
        return this.next();
      case 'credits':
        this.credits = { lines: s[1], y: 0 };
        break;
      default:
        break;
    }
    return null;
  }

  finish() {
    if (this.done) return;
    this.done = true;
    this.say = null;
    if (this.onEnd) this.onEnd();
  }

  skip() {
    // run any remaining 'call' steps so story state stays consistent
    for (let k = this.i + 1; k < this.steps.length; k++) {
      const s = this.steps[k];
      if (s[0] === 'call' && this.hooks[s[1]]) this.hooks[s[1]](...s.slice(2));
      if (s[0] === 'music') audio.music(s[1]);
    }
    this.finish();
  }

  // f: the frame from input.consume (edge presses advance dialogue).
  update(f) {
    if (this.done) return;
    this.bars = Math.min(1, this.bars + 0.08);
    if (this.flashT > 0) this.flashT--;
    if (this.shakeT > 0) this.shakeT--;
    if (this.title) this.title.t++;
    if (this.fade !== this.fadeTo) this.fade = this.fadeTo > this.fade ? Math.min(this.fadeTo, this.fade + this.fadeV) : Math.max(this.fadeTo, this.fade - this.fadeV);
    // hold to skip
    if (this.skippable && input.skipHeld()) {
      this.holdT++;
      if (this.holdT >= SKIP_HOLD) return this.skip();
    } else this.holdT = Math.max(0, this.holdT - 2);
    const adv = f && (f.jump || f.interact || f.slash || f.parry || f.pause);
    const s = this.steps[this.i];
    this.t++;
    switch (s[0]) {
      case 'say': {
        const sy = this.say;
        const total = sy.text.length;
        if (sy.shown < total) {
          sy.shown = Math.min(total, sy.shown + 1.2);
          if (Math.floor(sy.shown) % 3 === 0 && sy.shown < total) audio.play('tick');
          if (adv && this.t > 4) sy.shown = total;
        } else if (adv && this.t > 8) this.next();
        break;
      }
      case 'wait':
        if (this.t >= s[1]) this.next();
        break;
      case 'camera': {
        const c = this.cam;
        const k = Math.min(1, this.t / c.v);
        const e = k * k * (3 - 2 * k);
        if (c.sx == null) { c.sx = c.x; c.sy = c.y; }
        c.x = c.sx + (c.tx - c.sx) * e;
        c.y = c.sy + (c.ty - c.sy) * e;
        if (k >= 1) {
          c.sx = c.sy = null;
          this.next();
        }
        break;
      }
      case 'title':
        if (this.t >= (s[4] || 150) || (adv && this.t > 30)) {
          this.title = null;
          this.next();
        }
        break;
      case 'fade':
        if (this.fade === this.fadeTo) this.next();
        break;
      case 'credits': {
        // scrolls up at 0.5 px a frame; a press speeds it up
        const cr = this.credits;
        cr.y += adv || (f && f.moveY > 0.5) ? 3 : 0.5;
        if (cr.y > cr.lines.length * 14 + (cr.vh || 200) + 10) {
          this.credits = null;
          this.next();
        }
        break;
      }
      default:
        this.next();
    }
  }

  // Camera pan offset for the host scene.
  offset() {
    let x = this.cam.x, y = this.cam.y;
    if (this.shakeT > 0 && settings.shake) {
      x += (Math.random() - 0.5) * this.shakeMag;
      y += (Math.random() - 0.5) * this.shakeMag;
    }
    return { x, y };
  }

  draw(g, vw, vh) {
    // letterbox
    const bh = Math.round(Math.min(22, vh * 0.08) * this.bars);
    g.fillStyle = '#05030a';
    g.fillRect(0, 0, vw, bh);
    g.fillRect(0, vh - bh, vw, bh);
    // the fade darkens the scene only: titles, credits and dialogue stay readable over black
    if (this.fade > 0) {
      g.fillStyle = `rgba(5,3,10,${this.fade})`;
      g.fillRect(0, 0, vw, vh);
    }
    if (this.title) {
      const t = this.title.t;
      const a = Math.min(1, t / 15);
      g.globalAlpha = a;
      const y = Math.round(vh * 0.36);
      g.fillStyle = 'rgba(10,6,20,0.8)';
      g.fillRect(0, y - 8, vw, 38);
      g.fillStyle = this.title.color;
      g.fillRect(0, y - 8, vw, 1);
      g.fillRect(0, y + 29, vw, 1);
      font.draw(g, this.title.small.toUpperCase(), Math.round(vw / 2), y - 2, '#cbb8e0', { align: 'center' });
      const big = this.title.big.toUpperCase();
      font.draw(g, big, Math.round(vw / 2), y + 9, this.title.color, { align: 'center', scale: big.length * 12 < vw - 20 ? 2 : 1 });
      g.globalAlpha = 1;
    }
    if (this.credits) {
      const cr = this.credits;
      cr.vh = vh;
      g.fillStyle = '#05030a';
      g.fillRect(0, 0, vw, vh);
      cr.lines.forEach((line, k) => {
        const y = Math.round(vh - cr.y + k * 14);
        if (y < -10 || y > vh) return;
        const head = k === 0 || line === 'THANK YOU FOR PLAYING';
        const big = head && line.length * 12 < vw - 20;
        font.draw(g, line, Math.round(vw / 2), y, head ? '#ffcf4a' : '#f4ecd8', { align: 'center', scale: big ? 2 : 1 });
      });
    }
    if (this.say) this.drawSay(g, vw, vh, bh);
    if (this.flashT > 0) {
      g.globalAlpha = (this.flashT / this.flashMax) * 0.6;
      g.fillStyle = this.flashColor;
      g.fillRect(0, 0, vw, vh);
      g.globalAlpha = 1;
    }
    if (this.skippable) {
      const txt = input.mode === 'touch' ? 'HOLD TO SKIP' : input.mode === 'pad' ? 'HOLD START TO SKIP' : 'HOLD ESC TO SKIP';
      font.draw(g, txt, vw - 4, vh - bh - 9 + (bh ? 0 : -2), '#8a7aa0', { align: 'right' });
      if (this.holdT > 0) {
        g.fillStyle = '#ffcf4a';
        g.fillRect(vw - 4 - Math.round((60 * this.holdT) / SKIP_HOLD), vh - bh - 11, Math.round((60 * this.holdT) / SKIP_HOLD), 1);
      }
    }
  }

  drawSay(g, vw, vh, bh) {
    const sy = this.say;
    const pw = 36;
    const bw = Math.min(vw - 12, 380);
    const x = Math.round((vw - bw) / 2);
    const tx = x + pw + 10;
    const maxW = bw - pw - 18;
    if (!sy.lines || sy.maxW !== maxW) {
      sy.maxW = maxW;
      sy.lines = wrap(sy.text, maxW);
    }
    const lh = 10;
    const hgt = Math.max(pw + 8, 18 + sy.lines.length * lh);
    const y = vh - bh - hgt - 6;
    g.fillStyle = '#05030a';
    g.fillRect(x - 1, y - 1, bw + 2, hgt + 2);
    g.fillStyle = 'rgba(28,18,40,0.95)';
    g.fillRect(x, y, bw, hgt);
    g.fillStyle = '#ffcf4a';
    g.fillRect(x, y, bw, 1);
    const por = this.portraitFor ? this.portraitFor(sy.who) : sy.who !== 'narrator' && NPCS[sy.who] ? npcPortrait(sy.who) : null;
    if (por) {
      g.fillStyle = '#05030a';
      g.fillRect(x + 3, y + 3, pw + 2, pw + 2);
      g.drawImage(por, x + 4, y + 4, pw, pw);
    }
    const nx = por ? tx : x + 8;
    if (sy.who !== 'narrator') font.draw(g, sy.name, nx, y + 4, '#ffcf4a');
    let left = Math.floor(sy.shown);
    let ly = y + (sy.who !== 'narrator' ? 16 : 7);
    for (const line of sy.lines) {
      if (left <= 0) break;
      font.draw(g, line.slice(0, left), nx, ly, '#f4ecd8', { outline: false });
      left -= line.length + 1;
      ly += lh;
    }
    if (sy.shown >= sy.text.length && Math.floor(this.t / 20) % 2) {
      g.fillStyle = '#ffcf4a';
      g.fillRect(x + bw - 9, y + hgt - 7, 5, 3);
      g.fillRect(x + bw - 8, y + hgt - 4, 3, 1);
    }
  }
}

function wrap(text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (font.measure(t) > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
