// Tiny DOM helpers for menus and overlays (the game world is canvas-only).
import { audio } from '../../core/audio.js';

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  return el;
}

export function btn(label, onClick, cls = '') {
  return h('button', {
    class: 'btn ' + cls,
    type: 'button',
    onclick: (e) => {
      audio.unlock();
      audio.play('ui');
      onClick(e);
    },
  }, label);
}

export const uiRoot = () => document.getElementById('ui');

// Overlays stack; Escape closes the top one when it allows.
const stack = [];
export function openOverlay(content, { cls = 'dim', onClose = null, closable = true, id } = {}) {
  const el = h('div', { class: 'overlay ' + cls, id }, content);
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  uiRoot().appendChild(el);
  const entry = { el, onClose, closable };
  stack.push(entry);
  return {
    el,
    close() {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
      el.remove();
      if (onClose) onClose();
    },
  };
}
export function topOverlay() {
  return stack[stack.length - 1] || null;
}
export function overlayCount() {
  return stack.length;
}
export function closeTop() {
  const t = topOverlay();
  if (!t || !t.closable) return false;
  stack.pop();
  t.el.remove();
  if (t.onClose) t.onClose();
  return true;
}
export function closeAll() {
  while (stack.length) {
    const t = stack.pop();
    t.el.remove();
  }
}

let toastTimer = 0;
export function toast(text, ms = 1800) {
  let el = document.getElementById('toast');
  if (!el) {
    el = h('div', { id: 'toast', class: 'toast' });
    document.getElementById('app').appendChild(el);
  }
  el.textContent = text;
  el.style.opacity = '1';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.opacity = '0'; }, ms);
}

export function linksRow() {
  return h('div', { class: 'links' },
    h('a', { href: 'https://github.com/hundredno/fruit-slicer', target: '_blank', rel: 'noopener' }, 'Fork me on GitHub'),
    h('a', { href: 'https://maize.live', target: '_blank', rel: 'noopener' }, 'More games on Maize.Live'),
    offlineLink(),
  );
}

export function offlineLink() {
  if (typeof location !== 'undefined' && (location.protocol === 'file:' || __SINGLE_FILE__)) return null;
  return h('a', { href: './fruit-slicer.html', download: 'fruit-slicer.html' }, '\u2B07 Download offline version');
}

// Put a canvas into the DOM scaled by an integer, crisp.
export function pixelImg(canvas, scale = 2, cls = '') {
  const c = document.createElement('canvas');
  c.width = canvas.width;
  c.height = canvas.height;
  c.getContext('2d').drawImage(canvas, 0, 0);
  c.className = 'px ' + cls;
  c.style.width = canvas.width * scale + 'px';
  c.style.height = canvas.height * scale + 'px';
  return c;
}
