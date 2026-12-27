// Vite plugin for the installable PWA (P18). Only runs for the normal build:
// the single-file build and the dev server get no manifest and no worker.
//  - manifest.webmanifest + icons generated from pixel art (icons.mjs)
//  - sw.js precaches the hashed build under a cache named after the commit;
//    index.html is network-first so a new deploy is seen on the next visit,
//    hashed assets are cache-first; a waiting worker is activated only when
//    the player taps "Reload" on the update toast.
import { makeIcon } from './icons.mjs';

const MANIFEST = {
  name: 'Fruit Slicer',
  short_name: 'Fruit Slicer',
  description: 'Forge your katana and slice through the fruit horde.',
  start_url: './',
  scope: './',
  display: 'fullscreen',
  display_override: ['fullscreen', 'standalone'],
  orientation: 'landscape',
  background_color: '#0d0912',
  theme_color: '#1d1430',
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};

export function swSource(version, files) {
  return `// Generated at build time. Cache: ${version}
const CACHE = 'fruit-slicer-${version}';
const PRECACHE = ${JSON.stringify(files)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('fruit-slicer-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'skip') self.skipWaiting();
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.endsWith('/fruit-slicer.html')) return; // offline download: always from the network
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  if (isPage) {
    // network-first: a new deploy is picked up on the next visit
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put('./', copy));
      return res;
    }).catch(() => caches.match('./').then((r) => r || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok && url.pathname.includes('/assets/')) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return res;
  })));
});
`;
}

export function pwaPlugin({ version, enabled }) {
  let isBuild = false;
  return {
    name: 'fs-pwa',
    configResolved(cfg) {
      isBuild = cfg.command === 'build';
    },
    transformIndexHtml(html) {
      if (!enabled || !isBuild) return html;
      return html.replace('</head>', '<link rel="manifest" href="./manifest.webmanifest">\n<link rel="apple-touch-icon" href="./icons/icon-192.png">\n</head>');
    },
    generateBundle(_opts, bundle) {
      if (!enabled) return;
      const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source });
      emit('manifest.webmanifest', JSON.stringify(MANIFEST, null, 2));
      emit('icons/icon-192.png', makeIcon(192));
      emit('icons/icon-512.png', makeIcon(512));
      emit('icons/maskable-512.png', makeIcon(512, { maskable: true }));
      const files = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', ...Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'index.html')];
      emit('sw.js', swSource(version, [...new Set(files)]));
    },
  };
}
