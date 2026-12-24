// On-screen touch controls: floating joystick + Jump / Slash / Parry / Special.
// Landscape: translucent, over the corners of the game view.
// Portrait: in their own panel under the game view, so thumbs never cover it.
import { input } from '../../core/input.js';
import { display } from '../../core/display.js';
import { settings, onSettingsChange } from '../../core/settings.js';
import { audio } from '../../core/audio.js';
import { h } from './dom.js';

const R = 46;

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
    this.zone.append(this.base, this.knob);
    this.btns = {
      jump: this.button('JUMP', 'jump'),
      slash: this.button('SLASH', 'slash'),
      parry: this.button('PARRY', 'parry'),
      special: this.button('SPECIAL', 'special'),
      item: this.button('FOOD', 'item'), // tap: use the selected quick slot; swipe: pick another
    };
    el.append(this.zone, ...Object.values(this.btns));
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
    input.touchState.jump = input.touchState.parry = false;
    this.stickId = null;
    for (const b of Object.values(this.btns || {})) b.classList.remove('on');
    clearInterval(this.repeat);
  },

  button(label, kind) {
    const b = h('div', { class: 'tbtn t-' + kind }, label);
    let lastX = 0;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      audio.unlock();
      input.lastTouch = performance.now();
      b.setPointerCapture?.(e.pointerId);
      b.classList.add('on');
      if (kind === 'jump') {
        input.latch.jump = true;
        input.touchState.jump = true;
      } else if (kind === 'parry') {
        input.latch.parry = true;
        input.touchState.parry = true;
      } else if (kind === 'slash') {
        input.latch.slash = { btn: true };
        clearInterval(this.repeat);
        this.repeat = setInterval(() => { input.latch.slash = { btn: true }; }, 240);
      } else if (kind === 'special') {
        input.specialDown('touch');
        lastX = e.clientX;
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
        return;
      }
      if (kind !== 'special' || !input.sp.held) return;
      const dx = e.clientX - lastX;
      if (Math.abs(dx) > 26) {
        input.cycleSpecial(Math.sign(dx));
        lastX = e.clientX;
      }
    });
    const up = (e) => {
      b.classList.remove('on');
      if (kind === 'jump') input.touchState.jump = false;
      else if (kind === 'parry') input.touchState.parry = false;
      else if (kind === 'slash') clearInterval(this.repeat);
      else if (kind === 'special') {
        if (e.type === 'pointercancel') input.sp.held = false;
        else input.specialUp('touch');
      } else if (kind === 'item' && e.type === 'pointerup' && !this.itemSwiped) input.latch.item = -1;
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
      input.touchState.moveY = Math.abs(ny) > 0.55 ? Math.sign(ny) : 0;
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

  placeStick(bx, by, kx, ky, active) {
    const s = settings.touchSize;
    const bs = R * 2 * s, ks = R * 0.9 * s;
    Object.assign(this.base.style, { width: bs + 'px', height: bs + 'px', left: bx - bs / 2 + 'px', top: by - bs / 2 + 'px', opacity: active ? 1 : 0.5 });
    Object.assign(this.knob.style, { width: ks + 'px', height: ks + 'px', left: kx - ks / 2 + 'px', top: ky - ks / 2 + 'px', opacity: active ? 1 : 0.5 });
  },

  idleStick() {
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
    const J = Math.round(B * 1.2);
    side(this.btns.jump, m, m + 4, J);
    side(this.btns.slash, m + J + 14, m, B);
    side(this.btns.parry, m + 6, m + J + 18, Math.round(B * 0.86));
    side(this.btns.special, m + J + 22, m + B + 22, Math.round(B * 0.86));
    const I = Math.round(B * 0.66);
    if (portrait) side(this.btns.item, m + J + B + 34, m + 8, I);
    else side(this.btns.item, m + J + 22 + Math.round(B * 0.86) + 10, m + B + 30, I);
    const zw = portrait ? box.w * 0.5 : box.w * 0.42;
    const zh = portrait ? box.h : box.h * 0.72;
    Object.assign(this.zone.style, { width: zw + 'px', height: zh + 'px', bottom: '0px', top: 'auto', left: lefty ? 'auto' : '0px', right: lefty ? '0px' : 'auto', opacity: portrait ? 1 : op });
    this.zoneRect = { w: zw, h: zh };
    if (this.stickId == null) this.idleStick();
  },
};
