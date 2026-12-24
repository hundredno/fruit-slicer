// Integer-scale "pixel perfect fill": the canvas backing store is the virtual
// resolution and CSS stretches it by an exact number of device pixels.
// Handles live rotation, safe areas and the portrait touch layout (game on top,
// controls below).

const listeners = new Set();

// Pure layout maths (unit-tested): integer scale that fills the screen.
// Portrait touch devices get a control panel under the game view.
export function computeLayout(width, height, dpr, touchUI) {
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
  const minW = portrait ? 260 : 400;
  const minH = portrait ? 180 : 225;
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
    const { vw, vh, s, portrait, game, ctrl } = computeLayout(r.width, r.height, dpr, this.touchUI);
    const changed = vw !== this.vw || vh !== this.vh || s !== this.scale || dpr !== this.dpr ||
      portrait !== this.portrait || game.h !== this.gameRect.h || game.w !== this.gameRect.w;
    Object.assign(this, { vw, vh, scale: s, dpr, cssScale: s / dpr, portrait, gameRect: game, ctrlRect: ctrl });
    if (this.canvas.width !== vw) this.canvas.width = vw;
    if (this.canvas.height !== vh) this.canvas.height = vh;
    this.canvas.style.width = (vw * s) / dpr + 'px';
    this.canvas.style.height = (vh * s) / dpr + 'px';
    const st = this.stage.style;
    st.left = game.x + 'px';
    st.top = game.y + 'px';
    st.width = game.w + 'px';
    st.height = game.h + 'px';
    if (changed) for (const fn of listeners) fn(this);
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
