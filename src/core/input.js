// Unified input: keyboard + mouse, touch (fed by the touch UI and canvas
// gestures) and gamepad, mapped to one ActionFrame per simulation step.
// Edge presses are latched until a step consumes them so nothing is lost when a
// render frame runs zero or several steps.
import { settings } from './settings.js';
import { display } from './display.js';
import { audio } from './audio.js';

export function emptyFrame() {
  return {
    moveX: 0, moveY: 0,
    jump: false, jumpHeld: false,
    slash: false, slashHeld: false, chargeBroken: false, aim: null, aimAngle: null, swipe: null,
    parry: false, parryHeld: false,
    special: false, specialCycle: 0, selector: false,
    gear: false, pause: false, item: 0, itemCycle: 0, interact: false,
  };
}

const now = () => performance.now();
const DEAD = 0.25;

export const input = {
  enabled: true,
  mode: 'kb',
  keys: new Set(),
  latch: { jump: false, parry: false, gear: false, pause: false, special: false, cycle: 0, item: 0, itemCycle: 0, interact: false, slash: null, swipe: null },
  pointer: { x: 0, y: 0, seen: false },
  mouseDrag: null,
  touches: new Map(),
  // aim: the attack stick's angle while it is pushed out; aimT: steps it still
  // counts after letting go, so that a charged cut flies where it pointed
  touchState: { moveX: 0, moveY: 0, parry: false, slash: false, aim: null, aimT: 0 },
  // slash held down (Moon Cut): a swipe breaks the hold until it is let go
  mouseHeld: false,
  holdBroken: false,
  noDrag: false, // the spear: moving the mouse while slash is held aims it
  sp: { held: false, t0: 0, cycled: false, src: null },
  picking: false, // touch: the arrows beside the special button are out
  pad: { prev: [], aim: null, connected: false },
  lastTouch: 0,
  listeners: { mode: new Set() },

  init(canvas) {
    this.canvas = canvas;
    const isTyping = (e) => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');

    window.addEventListener('keydown', (e) => {
      audio.unlock();
      if (isTyping(e)) return;
      const acts = this.actionsFor(e.code);
      if (acts.length) e.preventDefault();
      if (now() - this.lastTouch > 1000) this.setMode('kb');
      if (e.repeat) return;
      this.keys.add(e.code);
      for (const a of acts) this.press(a);
      // a key that jumps and climbs: on a vine it climbs (sim/player.js)
      if (acts.includes('jump') && acts.includes('up')) this.latch.jump = 'up';
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      for (const a of this.actionsFor(e.code)) if (a === 'specialFire' && settings.specialMode === 'release') this.specialUp('key');
    });
    window.addEventListener('blur', () => this.clear());

    // Mouse: use mouse events (pointer events don't fire per button when chorded).
    canvas.addEventListener('mousedown', (e) => {
      if (now() - this.lastTouch < 800) return; // emulated mouse after touch
      audio.unlock();
      this.setMode('kb');
      const [x, y] = display.toVirtual(e.clientX, e.clientY);
      this.pointer = { x, y, seen: true };
      if (e.button === 0) {
        this.latch.slash = { x, y };
        this.mouseHeld = true;
        this.holdBroken = false;
        this.mouseDrag = { x, y, t: now() };
      } else if (e.button === 2) {
        this.specialDown('mouse');
      }
      e.preventDefault();
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.mouseDrag = null;
        this.mouseHeld = false;
      }
      if (e.button === 2) this.specialUp('mouse');
    });
    window.addEventListener('mousemove', (e) => {
      if (now() - this.lastTouch < 800) return;
      const [x, y] = display.toVirtual(e.clientX, e.clientY);
      this.pointer = { x, y, seen: true };
      const d = this.mouseDrag;
      if (d && !this.noDrag) {
        const dist = Math.hypot(x - d.x, y - d.y);
        if (dist > 16 && now() - d.t < 320) {
          this.latch.swipe = { x0: d.x, y0: d.y, x1: x, y1: y };
          this.holdBroken = true;
          this.mouseDrag = { x, y, t: now() };
        } else if (now() - d.t >= 320) {
          this.mouseDrag = { x, y, t: now() };
        }
      }
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (!this.sp.held) return;
      const d = Math.sign(e.deltaY || e.deltaX);
      if (d) this.cycleSpecial(d);
    }, { passive: false });

    // Touch / pen gestures on the world view: tap = aimed slash, swipe = swipe slash.
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      audio.unlock();
      this.lastTouch = now();
      this.setMode('touch');
      canvas.setPointerCapture?.(e.pointerId);
      this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY, t: now(), swiped: false });
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') return;
      const t = this.touches.get(e.pointerId);
      if (!t) return;
      const dist = Math.hypot(e.clientX - t.x, e.clientY - t.y);
      if (dist > 22) {
        const [x0, y0] = display.toVirtual(t.x, t.y);
        const [x1, y1] = display.toVirtual(e.clientX, e.clientY);
        this.latch.swipe = { x0, y0, x1, y1 };
        t.x = e.clientX;
        t.y = e.clientY;
        t.t = now();
        t.swiped = true;
      }
    });
    const endTouch = (e) => {
      if (e.pointerType === 'mouse') return;
      const t = this.touches.get(e.pointerId);
      this.touches.delete(e.pointerId);
      this.lastTouch = now();
      if (!t || t.swiped || e.type === 'pointercancel') return;
      if (now() - t.t < 350) {
        const [x, y] = display.toVirtual(e.clientX, e.clientY);
        this.latch.slash = { x, y };
      }
    };
    canvas.addEventListener('pointerup', endTouch);
    canvas.addEventListener('pointercancel', endTouch);

    // iOS: block pinch/double-tap zoom gestures.
    for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) {
      document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
    }
    document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('touchmove', (e) => {
      if (e.cancelable && e.touches && e.touches.length > 1) e.preventDefault();
    }, { passive: false });

    window.addEventListener('gamepadconnected', () => { this.pad.connected = true; });
    window.addEventListener('gamepaddisconnected', () => { this.pad.connected = false; });
  },

  onModeChange(fn) { this.listeners.mode.add(fn); },
  setMode(m) {
    if (this.mode === m) return;
    this.mode = m;
    for (const fn of this.listeners.mode) fn(m);
  },

  actionsFor(code) {
    const out = [];
    const b = settings.bindings;
    for (const a in b) if (b[a].includes(code)) out.push(a);
    return out;
  },
  held(action) {
    const codes = settings.bindings[action] || [];
    for (const c of codes) if (this.keys.has(c)) return true;
    return false;
  },

  press(a) {
    switch (a) {
      case 'jump': this.latch.jump = true; break;
      case 'slash': this.latch.slash = { key: true }; break;
      case 'parry': this.latch.parry = true; break;
      case 'gear': this.latch.gear = true; break;
      case 'pause': this.latch.pause = true; break;
      case 'specialFire':
        if (settings.specialMode === 'release') this.specialDown('key');
        else this.latch.special = true;
        break;
      case 'specialPrev': this.cycleSpecial(-1); break;
      case 'specialNext': this.cycleSpecial(1); break;
      case 'item1': this.latch.item = 1; break;
      case 'item2': this.latch.item = 2; break;
      case 'item3': this.latch.item = 3; break;
      case 'item4': this.latch.item = 4; break;
      case 'itemCycle': this.latch.itemCycle += 1; break;
      case 'interact': this.latch.interact = true; break;
      default: break;
    }
  },

  // --- special-power button state machine (mouse RMB, pad LT, touch button) ---
  specialDown(src) {
    this.sp = { held: true, t0: now(), cycled: false, src };
  },
  specialUp(src) {
    if (!this.sp.held || (src && this.sp.src !== src)) return;
    if (!this.sp.cycled) this.latch.special = true;
    this.sp.held = false;
  },
  cycleSpecial(d) {
    this.latch.cycle += d;
    if (this.sp.held) this.sp.cycled = true;
    this.cycleFlash = now();
  },
  selectorOpen() {
    return this.picking || (this.sp.held && this.sp.src !== 'touch' && (this.sp.cycled || now() - this.sp.t0 > 180)) || (this.cycleFlash && this.mode !== 'touch' && now() - this.cycleFlash < 900);
  },

  // Held long enough to skip a cutscene: Esc/P, pad Start, a held tap or click.
  skipHeld() {
    if (this.held('pause')) return true;
    if (this.pad.prev && this.pad.prev[9]) return true;
    if (this.mouseDrag && now() - this.mouseDrag.t > 120) return true;
    for (const t of this.touches.values()) if (now() - t.t > 120) return true;
    return false;
  },
  clear() {
    this.keys.clear();
    this.mouseDrag = null;
    this.mouseHeld = this.holdBroken = false;
    this.sp.held = false;
    this.touchState.moveX = this.touchState.moveY = 0;
    this.touchState.parry = this.touchState.slash = this.picking = false;
    this.touchState.aim = null;
    this.resetLatch();
  },
  resetLatch() {
    Object.assign(this.latch, { jump: false, parry: false, gear: false, pause: false, special: false, cycle: 0, item: 0, itemCycle: 0, interact: false, slash: null, swipe: null });
  },

  pollPad() {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    const p = pads && Array.from(pads).find((g) => g && g.connected);
    if (!p) return null;
    const btn = (i) => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5));
    const prev = this.pad.prev;
    const edge = (i) => btn(i) && !prev[i];
    const state = {
      mx: Math.abs(p.axes[0]) > DEAD ? p.axes[0] : 0,
      my: Math.abs(p.axes[1]) > DEAD ? p.axes[1] : 0,
    };
    if (btn(14)) state.mx = -1;
    if (btn(15)) state.mx = 1;
    if (btn(12)) state.my = -1;
    if (btn(13)) state.my = 1;
    const ax = p.axes[2] || 0, ay = p.axes[3] || 0;
    if (Math.hypot(ax, ay) > 0.35) this.pad.aim = Math.atan2(ay, ax);
    const any = p.buttons.some((b, i) => btn(i)) || state.mx || state.my;
    if (any) this.setMode('pad');
    const B = settings.padBindings || {};
    if (edge(B.jump)) this.latch.jump = true;
    if (edge(B.parry)) this.latch.parry = true;
    if (edge(B.gear)) this.latch.gear = true;
    if (edge(B.pause)) this.latch.pause = true;
    if (edge(B.item)) this.latch.item = -1; // use the selected quick slot
    if (edge(B.itemCycle)) this.latch.itemCycle += 1; // next quick slot
    if (edge(B.jump)) this.latch.interact = true; // jump button also interacts (map, chests)
    if (edge(B.slash)) this.latch.slash = { pad: true };
    if (edge(B.special)) this.specialDown('pad');
    if (!btn(B.special) && prev[B.special]) this.specialUp('pad');
    if (edge(B.specialPrev)) this.cycleSpecial(-1);
    if (edge(B.specialNext)) this.cycleSpecial(1);
    state.jumpHeld = btn(B.jump);
    state.parryHeld = btn(B.parry);
    state.slashHeld = btn(B.slash);
    this.pad.raw = p.buttons.map((b, i) => btn(i));
    this.pad.prev = p.buttons.map((b, i) => btn(i));
    return state;
  },

  // Called once per simulation step. toWorld maps virtual screen px -> world px.
  consume(toWorld) {
    const f = emptyFrame();
    const pad = this.pollPad();
    if (!this.enabled) {
      this.resetLatch();
      return f;
    }
    let mx = (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0);
    let my = (this.held('down') ? 1 : 0) - (this.held('up') ? 1 : 0);
    const ts = this.touchState;
    if (Math.abs(ts.moveX) > Math.abs(mx)) mx = ts.moveX;
    if (Math.abs(ts.moveY) > Math.abs(my)) my = ts.moveY;
    if (pad) {
      if (Math.abs(pad.mx) > Math.abs(mx)) mx = pad.mx;
      if (Math.abs(pad.my) > Math.abs(my)) my = pad.my;
    }
    f.moveX = mx;
    f.moveY = my;
    // up from a jump key or the stick: it climbs, but does not aim or pull on ropes
    f.upJump = my < 0 && !(pad && pad.my < 0) && !(settings.bindings.up || []).some((c) => this.keys.has(c) && !(settings.bindings.jump || []).includes(c));
    f.jumpHeld = this.held('jump') || ts.moveY < 0 || !!(pad && pad.jumpHeld);
    f.parryHeld = this.held('parry') || ts.parry || !!(pad && pad.parryHeld);
    const held = this.held('slash') || this.mouseHeld || ts.slash || !!(pad && pad.slashHeld);
    f.slashHeld = held && !this.holdBroken;
    f.chargeBroken = this.holdBroken;
    if (!held) this.holdBroken = false;
    const L = this.latch;
    f.dropHeld = ts.moveY > 0; // one stick cannot be down and jump at once: held down, it drops through
    f.jump = !!L.jump;
    f.softJump = L.jump === 'up';
    f.parry = L.parry;
    // hold mode: keep the parry button down to parry again whenever ready
    f.parryRepeat = settings.parryMode === 'hold';
    f.gear = L.gear;
    f.pause = L.pause;
    f.special = L.special;
    f.specialCycle = L.cycle;
    f.item = L.item;
    f.itemCycle = L.itemCycle;
    f.interact = L.interact;
    f.selector = this.selectorOpen();
    if (L.slash) {
      f.slash = true;
      if (L.slash.pad) f.aimAngle = this.pad.aim;
      else if (L.slash.angle != null) f.aimAngle = L.slash.angle;
      else if (L.slash.x != null) f.aim = toWorld(L.slash.x, L.slash.y);
      // touch Slash button: no aim point, sim uses facing / stick + aim assist
    }
    if (!f.aim && f.aimAngle == null && this.pointer.seen && this.mode === 'kb' && !(L.slash && L.slash.btn)) {
      f.aim = toWorld(this.pointer.x, this.pointer.y);
    }
    if (this.mode === 'pad' && this.pad.aim != null && f.aimAngle == null) f.aimAngle = this.pad.aim;
    if (this.mode === 'touch' && ts.aim != null) {
      if (!f.aim && f.aimAngle == null && !L.swipe) f.aimAngle = ts.aim;
      if (!ts.slash && --ts.aimT <= 0) ts.aim = null;
    }
    if (L.swipe) {
      const a = toWorld(L.swipe.x0, L.swipe.y0);
      const b = toWorld(L.swipe.x1, L.swipe.y1);
      f.swipe = { x0: a.x, y0: a.y, x1: b.x, y1: b.y };
    }
    this.resetLatch();
    return f;
  },
};
