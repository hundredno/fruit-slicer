// On-screen touch controls, for a phone held sideways: a stick on the left to
// move (push up: jump, climb), a stick on the right to attack (tap: slash,
// flick: slash that way, hold: charge, push: aim) and the special power beside
// it, with its cooldown on the button. Hold that one and arrows come out on
// either side: tap them to change power.
// Held upright (if the player insists) they sit in a panel under the game.
import { input } from '../../core/input.js';
import { display } from '../../core/display.js';
import { settings, onSettingsChange, saveSettings } from '../../core/settings.js';
import { audio } from '../../core/audio.js';
import { ABILITIES } from '../../data/abilities.js';
import { cooldownFrames } from '../sim/abilities.js';
import { h, btn } from './dom.js';

const R = 46;
const TAP = 250; // ms: a shorter press of the attack stick is a slash, a longer one a charge
const HOLD = 280; // ms: holding the special button brings out the arrows
const PICK_FOR = 2600; // ms the arrows stay after the last touch
const now = () => performance.now();

export const touchUI = {
  el: null,
  wanted: false, // scene wants touch controls (level only)
  visible: false,

  init() {
    this.el = document.getElementById('touch');
    const el = this.el;
    el.innerHTML = '';
    this.zone = h('div', { class: 'tzone' });
    this.base = h('div', { class: 'stick' });
    this.knob = h('div', { class: 'knob' });
    this.base.append(h('span', { class: 'up' }, 'JUMP')); // push it up
    this.zone.append(this.base, this.knob);
    this.btns = {
      parry: this.button('PARRY', 'parry'),
      special: this.button('SPECIAL', 'special'),
      item: this.button('FOOD', 'item'), // tap: use the selected quick slot; swipe: pick another
    };
    this.wireSpecial();
    this.wireAttack();
    el.append(this.zone, this.atk, ...Object.values(this.btns), this.prev, this.next, this.turn);
    this.wireStick();
    let coarse = false;
    try { coarse = matchMedia('(pointer: coarse)').matches; } catch { /* ignore */ }
    if (coarse) input.setMode('touch');
    input.onModeChange(() => this.refresh());
    display.onResize(() => this.layout());
    onSettingsChange(() => this.layout());
    this.refresh();
  },

  show(on) {
    this.wanted = on;
    this.refresh();
  },

  refresh() {
    const on = this.wanted && input.mode === 'touch';
    this.visible = on;
    this.el.style.display = on ? 'block' : 'none';
    display.setTouchUI(on);
    if (!on) this.release();
    this.layout();
  },

  release() {
    input.touchState.moveX = input.touchState.moveY = 0;
    input.touchState.parry = input.touchState.slash = false;
    input.touchState.aim = null;
    this.stickId = this.atkId = null;
    this.closePick();
    for (const b of Object.values(this.btns || {})) b.classList.remove('on');
  },

  button(label, kind) {
    const b = h('div', { class: 'tbtn t-' + kind }, label);
    let lastX = 0;
    if (kind === 'special') return b; // wireSpecial
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      audio.unlock();
      input.lastTouch = performance.now();
      b.setPointerCapture?.(e.pointerId);
      b.classList.add('on');
      if (kind === 'parry') {
        input.latch.parry = true;
        input.touchState.parry = true;
      } else if (kind === 'item') {
        lastX = e.clientX;
        this.itemSwiped = false;
      }
    });
    b.addEventListener('pointermove', (e) => {
      if (kind === 'item' && b.classList.contains('on')) {
        if (Math.abs(e.clientX - lastX) > 26) {
          input.latch.itemCycle += 1;
          this.itemSwiped = true;
          lastX = e.clientX;
        }
      }
    });
    const up = (e) => {
      b.classList.remove('on');
      if (kind === 'parry') input.touchState.parry = false;
      else if (kind === 'item' && e.type === 'pointerup' && !this.itemSwiped) input.latch.item = -1;
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    return b;
  },

  wireStick() {
    const z = this.zone;
    const set = (cx, cy) => {
      const s = settings.touchSize;
      const rad = R * s;
      let dx = cx - this.ox, dy = cy - this.oy;
      const d = Math.hypot(dx, dy);
      if (d > rad) {
        // drag the base along so the stick never "runs out"
        this.ox += (dx / d) * (d - rad);
        this.oy += (dy / d) * (d - rad);
        dx = cx - this.ox;
        dy = cy - this.oy;
      }
      const nx = dx / rad, ny = dy / rad;
      input.touchState.moveX = Math.abs(nx) > 0.3 ? Math.sign(nx) : 0;
      // up jumps once per push; it has to come most of the way back to jump again
      const was = input.touchState.moveY;
      const my = ny > 0.55 ? 1 : ny < (was < 0 ? -0.3 : -0.5) ? -1 : 0;
      if (my < 0 && was >= 0 && !input.latch.jump) input.latch.jump = 'up';
      input.touchState.moveY = my;
      this.placeStick(this.ox, this.oy, this.ox + dx, this.oy + dy, true);
    };
    z.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      input.lastTouch = performance.now();
      if (this.stickId != null) return;
      this.stickId = e.pointerId;
      z.setPointerCapture?.(e.pointerId);
      const r = z.getBoundingClientRect();
      this.ox = e.clientX - r.left;
      this.oy = e.clientY - r.top;
      set(this.ox, this.oy);
    });
    z.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.stickId) return;
      const r = z.getBoundingClientRect();
      set(e.clientX - r.left, e.clientY - r.top);
    });
    const end = (e) => {
      if (e.pointerId !== this.stickId) return;
      this.stickId = null;
      input.touchState.moveX = input.touchState.moveY = 0;
      this.idleStick();
    };
    z.addEventListener('pointerup', end);
    z.addEventListener('pointercancel', end);
  },

  placeStick(bx, by, kx, ky, active, base = this.base, knob = this.knob) {
    const s = settings.touchSize;
    const bs = R * 2 * s, ks = R * 0.9 * s;
    Object.assign(base.style, { width: bs + 'px', height: bs + 'px', left: bx - bs / 2 + 'px', top: by - bs / 2 + 'px', opacity: active ? 1 : 0.6 });
    Object.assign(knob.style, { width: ks + 'px', height: ks + 'px', left: kx - ks / 2 + 'px', top: ky - ks / 2 + 'px', opacity: active ? 1 : knob === this.atkKnob ? 1 : 0.6 });
  },

  // ---------- the attack stick ----------
  wireAttack() {
    const z = this.atk = h('div', { class: 'tzone tatk' });
    this.atkBase = h('div', { class: 'stick' });
    this.atkKnob = h('div', { class: 'knob' }, 'SLASH');
    z.append(this.atkBase, this.atkKnob);
    const ts = input.touchState;
    const set = (cx, cy) => {
      const rad = R * settings.touchSize;
      let dx = cx - this.ax, dy = cy - this.ay;
      const d = Math.hypot(dx, dy);
      if (d > rad) {
        this.ax += (dx / d) * (d - rad);
        this.ay += (dy / d) * (d - rad);
        dx = cx - this.ax;
        dy = cy - this.ay;
      }
      this.placeStick(this.ax, this.ay, this.ax + dx, this.ay + dy, true, this.atkBase, this.atkKnob);
      const k = Math.min(1, d / rad);
      if (k < 0.3) { this.out = null; return; } // back in the middle: the next push is a new flick
      if (k < 0.45) return;
      const a = Math.atan2(dy, dx);
      ts.aim = a;
      ts.aimT = 3;
      const turned = this.out != null && Math.abs(Math.atan2(Math.sin(a - this.out), Math.cos(a - this.out))) > 1.2;
      if (this.out != null && !turned) return;
      this.out = a;
      const charging = !this.cuts && now() - this.at > TAP;
      if (charging || (this.cuts && input.noDrag)) return; // it only aims (always, with a levelled spear)
      input.latch.slash = { btn: true, angle: a };
      if (this.cuts) input.holdBroken = true; // cutting left and right is not a charge
      this.cuts++;
    };
    const at = (e) => { const r = z.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    z.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.unlock();
      input.lastTouch = now();
      if (this.atkId != null) return;
      this.closePick();
      this.atkId = e.pointerId;
      z.setPointerCapture?.(e.pointerId);
      [this.ax, this.ay] = at(e);
      this.at = now();
      this.cuts = 0;
      this.out = null;
      ts.aim = null;
      ts.slash = true; // held: it charges
      this.atkKnob.classList.add('on');
      set(this.ax, this.ay);
    });
    z.addEventListener('pointermove', (e) => { if (e.pointerId === this.atkId) set(...at(e)); });
    const end = (e) => {
      if (e.pointerId !== this.atkId) return;
      this.atkId = null;
      ts.slash = false;
      this.atkKnob.classList.remove('on');
      if (!this.cuts && e.type === 'pointerup' && now() - this.at <= TAP) input.latch.slash = { btn: true };
      this.idleStick();
    };
    z.addEventListener('pointerup', end);
    z.addEventListener('pointercancel', end);
    z.addEventListener('contextmenu', (e) => e.preventDefault());
  },

  // ---------- the special power ----------
  wireSpecial() {
    const b = this.btns.special;
    b.textContent = '';
    this.spGlyph = h('span', { class: 'spg' });
    this.spShade = h('span', { class: 'spshade' });
    this.spTime = h('span', { class: 'spt' });
    b.append(this.spGlyph, this.spShade, this.spTime);
    const arrow = (d, txt) => {
      const a = h('div', { class: 'tbtn t-pick' }, txt);
      a.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        input.lastTouch = now();
        input.cycleSpecial(d);
        audio.play('ui');
        this.openPick();
      });
      return a;
    };
    this.prev = arrow(-1, '\u25C0');
    this.next = arrow(1, '\u25B6');
    let id = null, timer = 0, held = false;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      audio.unlock();
      input.lastTouch = now();
      if (id != null) return;
      id = e.pointerId;
      held = false;
      b.setPointerCapture?.(id);
      b.classList.add('on');
      clearTimeout(timer);
      timer = setTimeout(() => { held = true; this.holding = true; if (this.powers > 1) this.openPick(); }, HOLD);
    });
    const up = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      clearTimeout(timer);
      b.classList.remove('on');
      this.holding = false;
      if (held) { if (this.picking) this.openPick(); return; } // that was for the arrows
      if (e.type === 'pointerup') { this.closePick(); input.latch.special = true; }
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    this.powers = 0;
    this.turn = this.turnPanel();
  },
  openPick() {
    this.picking = input.picking = true;
    this.pickAt = now();
    this.el.classList.add('pick');
  },
  closePick() {
    this.picking = this.holding = input.picking = false;
    if (this.el) this.el.classList.remove('pick');
  },
  // Every frame of play: the power on the button, and how long until it is back.
  sync(w) {
    if (!this.visible) return;
    if (this.picking && !this.holding && now() - this.pickAt > PICK_FOR) this.closePick();
    const n = this.powers = w.actives.length, id = w.actives[w.selected], b = this.btns.special;
    if (!n || !id) {
      if (this.spKey !== 'none') { this.spKey = 'none'; b.classList.add('none'); this.spGlyph.textContent = '-'; this.spTime.textContent = ''; this.spShade.style.background = 'none'; }
      return;
    }
    const def = ABILITIES[id], ab = w.ab[id], max = ab.max || cooldownFrames(w, id) || 1;
    const left = Math.max(0, ab.cd), deg = Math.ceil((60 * left) / max) * 6;
    const txt = left > 0 ? (left > 600 ? String(Math.ceil(left / 60)) : (Math.ceil(left / 6) / 10).toFixed(1)) : '';
    const key = id + deg + '|' + txt;
    if (key === this.spKey) return;
    this.spKey = key;
    b.classList.remove('none');
    b.classList.toggle('cool', left > 0);
    this.spGlyph.textContent = def.glyph;
    this.spGlyph.style.background = def.color;
    this.spShade.style.background = left > 0 ? `conic-gradient(#0d0912d8 ${deg}deg, transparent 0)` : 'none';
    this.spTime.textContent = txt;
  },

  // ---------- held upright ----------
  turnPanel() {
    const can = !!(document.documentElement.requestFullscreen && typeof screen !== 'undefined' && screen.orientation && screen.orientation.lock);
    const go = async () => {
      try {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
        await screen.orientation.lock('landscape');
      } catch { this.turnNote.textContent = 'This browser cannot do it. Turn the phone yourself, with its rotation lock off.'; }
    };
    this.turnNote = h('div', { class: 'small' }, 'The controls are made for a phone held sideways.');
    return h('div', { class: 'turn' },
      h('div', { class: 'turnpic' }),
      h('h2', {}, 'Turn your phone'),
      this.turnNote,
      h('div', { class: 'row' },
        can ? btn('Turn the screen', go) : null,
        btn('Play upright', () => { saveSettings({ upright: true }); }, 'alt')));
  },
  // The game waits while the phone is being turned.
  get waiting() { return this.visible && display.portrait && !settings.upright; },

  idleStick() {
    this.idleMove();
    const z = this.atkRect;
    if (z && this.atkId == null) this.placeStick(z.w / 2, z.h / 2, z.w / 2, z.h / 2, false, this.atkBase, this.atkKnob);
  },
  idleMove() {
    if (this.stickId != null) return;
    const zr = this.zoneRect;
    if (!zr) return;
    const s = settings.touchSize;
    const x = settings.lefty ? zr.w - R * s - 28 : R * s + 28;
    const y = zr.h - R * s - 24;
    this.placeStick(x, y, x, y, false);
  },

  layout() {
    if (!this.el || !this.visible) return;
    const el = this.el;
    const portrait = display.portrait;
    const app = display.app.getBoundingClientRect();
    let box;
    if (portrait) {
      box = display.ctrlRect;
      el.classList.add('portrait');
    } else {
      box = { x: 0, y: 0, w: app.width, h: app.height };
      el.classList.remove('portrait');
    }
    Object.assign(el.style, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px', right: 'auto', bottom: 'auto' });
    const s = settings.touchSize;
    const op = settings.touchOpacity;
    const lefty = settings.lefty;
    const B = Math.round(62 * s);
    const m = 18;
    const side = (b, fromRight, bottom, size) => {
      Object.assign(b.style, {
        width: size + 'px', height: size + 'px', bottom: bottom + 'px', top: 'auto',
        left: lefty ? fromRight + 'px' : 'auto', right: lefty ? 'auto' : fromRight + 'px',
        opacity: portrait ? 1 : op, fontSize: Math.max(9, Math.round(size / 6)) + 'px',
      });
    };
    el.classList.toggle('waiting', this.waiting);
    // the attack stick in the corner, the special beside it, the rest around them
    const Z = Math.round((R * 2 + 34) * s);
    Object.assign(this.atk.style, { width: Z + m + 'px', height: Z + m + 'px', bottom: '0px', top: 'auto', left: lefty ? '0px' : 'auto', right: lefty ? 'auto' : '0px', opacity: portrait ? 1 : op });
    this.atkRect = { w: Z + m, h: Z + m };
    const P = Math.round(B * 1.05), px = Z + m + 4, py = m + 14;
    side(this.btns.special, px, py, P);
    const A = Math.round(B * 0.8), ay = py + Math.round((P - A) / 2);
    side(lefty ? this.prev : this.next, px - A - 10, ay, A);
    side(lefty ? this.next : this.prev, px + P + 10, ay, A);
    this.prev.style.opacity = this.next.style.opacity = this.btns.special.style.opacity = 1;
    for (const x of [this.prev, this.next]) x.style.fontSize = Math.round(A * 0.42) + 'px';
    side(this.btns.parry, m + 6, Z + m + 2, B);
    side(this.btns.item, m + B + 22, Z + m + 8, Math.round(B * 0.76));
    const zw = portrait ? box.w * 0.4 : box.w * 0.42;
    const zh = portrait ? box.h : box.h * 0.72;
    Object.assign(this.zone.style, { width: zw + 'px', height: zh + 'px', bottom: '0px', top: 'auto', left: lefty ? 'auto' : '0px', right: lefty ? '0px' : 'auto', opacity: portrait ? 1 : op });
    this.zoneRect = { w: zw, h: zh };
    this.idleStick();
  },
};
