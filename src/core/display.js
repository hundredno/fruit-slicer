// Integer-scale "pixel perfect fill": the canvas backing store is the virtual
// resolution and CSS stretches it by an exact number of device pixels.
// Handles live rotation, safe areas and the portrait touch layout (game on top,
// controls below).

const listeners = new Set();

// Pure layout maths (unit-tested): integer scale that fills the screen.
// Portrait touch devices get a control panel under the game view.
export function computeLayout(width, height, dpr, touchUI, chunky = false) {
  const cssW = Math.max(1, Math.round(width));
  const cssH = Math.max(1, Math.round(height));
  const portrait = cssH > cssW * 1.05;
  let game = { x: 0, y: 0, w: cssW, h: cssH };
  let ctrl = { x: 0, y: 0, w: 0, h: 0 };
  if (touchUI && portrait) {
    const ctrlH = Math.round(Math.max(190, Math.min(330, cssH * 0.34)));
    game = { x: 0, y: 0, w: cssW, h: cssH - ctrlH };
    ctrl = { x: 0, y: cssH - ctrlH, w: cssW, h: ctrlH };
  }
  const devW = game.w * dpr;
  const devH = game.h * dpr;
  // Chunky pixels: a lower virtual resolution, so every game pixel is bigger.
  const minW = portrait ? (chunky ? 208 : 260) : chunky ? 320 : 400;
  const minH = portrait ? (chunky ? 150 : 180) : chunky ? 180 : 225;
  const s = Math.max(1, Math.floor(Math.min(devW / minW, devH / minH)));
  return { vw: Math.ceil(devW / s), vh: Math.ceil(devH / s), s, portrait, game, ctrl, cssW, cssH };
}

export const display = {
  canvas: null,
  stage: null,
  app: null,
  vw: 480,
  vh: 270,
  scale: 4,
  dpr: 1,
  cssScale: 1,
  portrait: false,
  touchUI: false,
  gameRect: { x: 0, y: 0, w: 0, h: 0 },
  ctrlRect: { x: 0, y: 0, w: 0, h: 0 },

  init(canvas, stage, app) {
    this.canvas = canvas;
    this.stage = stage;
    this.app = app;
    const relayout = () => this.layout();
    window.addEventListener('resize', relayout);
    window.addEventListener('orientationchange', () => {
      relayout();
      setTimeout(relayout, 120);
      setTimeout(relayout, 450);
    });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', relayout);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(relayout).observe(app);
    this.layout();
  },

  setTouchUI(on) {
    if (this.touchUI === on) return;
    this.touchUI = on;
    this.layout();
  },

  layout() {
    const r = this.app.getBoundingClientRect();
    const dpr = Math.max(1, Math.min(4, window.devicePixelRatio || 1));
    const { vw, vh, s, portrait, game, ctrl } = computeLayout(r.width, r.height, dpr, this.touchUI, this.chunky);
    const changed = vw !== this.vw || vh !== this.vh || s !== this.scale || dpr !== this.dpr ||
      portrait !== this.portrait || game.h !== this.gameRect.h || game.w !== this.gameRect.w;
    Object.assign(this, { vw, vh, scale: s, dpr, cssScale: s / dpr, portrait, gameRect: game, ctrlRect: ctrl });
    if (this.canvas.width !== vw) this.canvas.width = vw;
    if (this.canvas.height !== vh) this.canvas.height = vh;
    this.canvas.style.width = (vw * s) / dpr + 'px';
    this.canvas.style.height = (vh * s) / dpr + 'px';
    this.applyRetro();
    const st = this.stage.style;
    st.left = game.x + 'px';
    st.top = game.y + 'px';
    st.width = game.w + 'px';
    st.height = game.h + 'px';
    if (changed) for (const fn of listeners) fn(this);
  },

  // Scanline / CRT overlay sized to the canvas, one line per game pixel row.
  // 'auto' turns scanlines on for medium/high tiers when pixels are big enough.
  retro: 'auto',
  tierName: 'medium',
  chunky: false,
  setRetro(mode, tierName, chunky) {
    this.retro = mode;
    this.tierName = tierName;
    if (chunky !== this.chunky) {
      this.chunky = chunky;
      this.layout();
    } else this.applyRetro();
  },
  retroMode() {
    let m = this.retro;
    if (m === 'auto') m = this.tierName !== 'low' && this.scale >= 3 ? 'scan' : 'off';
    if (this.scale < 2) m = 'off';
    return m;
  },
  applyRetro() {
    const el = this.stage && this.stage.querySelector('#crt');
    if (!el) return;
    const m = this.retroMode();
    el.className = m === 'off' ? '' : m;
    if (m === 'off') return;
    const s = this.scale, dpr = this.dpr;
    const dark = Math.max(1, Math.round(s * 0.34));
    const st = el.style;
    st.width = this.canvas.style.width;
    st.height = this.canvas.style.height;
    st.setProperty('--gp', s / dpr + 'px');
    st.setProperty('--gpl', (s - dark) / dpr + 'px');
    st.setProperty('--gp3', Math.round(s / 3) / dpr + 'px');
    st.setProperty('--gp6', Math.round((2 * s) / 3) / dpr + 'px');
  },

  onResize(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  // client (CSS) coordinates -> virtual pixel coordinates
  toVirtual(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    return [((clientX - r.left) / r.width) * this.vw, ((clientY - r.top) / r.height) * this.vh];
  },
};
