// Service worker registration for the installed PWA (P18). Skipped in dev,
// in the single-file build and on file://. Registers after the game is
// interactive so it never competes with the initial load.
import { h, toast } from '../game/ui/dom.js';

let reg = null;
let reloading = false;

export function pwaEnabled() {
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator && !__SINGLE_FILE__ && import.meta.env.PROD && location.protocol !== 'file:';
}

function updateToast(worker) {
  const el = h('div', { class: 'updtoast' },
    h('span', {}, 'Update available'),
    h('button', { class: 'btn sm', type: 'button', onclick: () => { worker.postMessage({ type: 'skip' }); el.remove(); } }, 'Reload'),
    h('button', { class: 'btn sm alt', type: 'button', onclick: () => el.remove() }, 'Later'));
  document.getElementById('app').appendChild(el);
}

export function registerPwa() {
  if (!pwaEnabled()) return;
  const go = () => {
    navigator.serviceWorker.register('./sw.js').then((r) => {
      reg = r;
      if (r.waiting && navigator.serviceWorker.controller) updateToast(r.waiting);
      r.addEventListener('updatefound', () => {
        const w = r.installing;
        if (!w) return;
        w.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) updateToast(w);
        });
      });
    }).catch(() => { /* offline file or blocked: the game still works */ });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) return;
      reloading = true;
      location.reload();
    });
  };
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 4000 });
  else setTimeout(go, 2000);
}

// Settings > "Reset cache": drop the worker and every cache, then reload.
export async function resetCache() {
  try {
    const regs = navigator.serviceWorker ? await navigator.serviceWorker.getRegistrations() : [];
    await Promise.all(regs.map((r) => r.unregister()));
    if (typeof caches !== 'undefined') {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith('fruit-slicer-')).map((k) => caches.delete(k)));
    }
  } catch { /* ignore */ }
  toast('Cache cleared - reloading');
  setTimeout(() => location.reload(), 600);
}

export const pwaReg = () => reg;
