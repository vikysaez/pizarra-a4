// Con internet se usa siempre la última versión publicada; sin internet, la última copia guardada.
// Las pizarras no pasan por aquí: están en IndexedDB y las actualizaciones no las tocan.
const CACHE = 'pizarra-app';
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'js/ink.js', 'js/shapes.js', 'js/select.js', 'js/fill.js', 'js/store.js', 'js/pdf.js', 'js/import.js', 'js/app.js',
  'fonts/fonts.css', 'fonts/lexend-latin-400-normal.woff2', 'fonts/lexend-latin-500-normal.woff2', 'fonts/lexend-latin-600-normal.woff2',
  'fonts/caveat-latin-500-normal.woff2', 'fonts/lora-latin-400-normal.woff2', 'icons/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const key = r.mode === 'navigate' ? './' : r;
  const net = fetch(r.url, { cache: 'no-cache' }).then(async res => { if (res.ok) await (await caches.open(CACHE)).put(key, res.clone()); return res; });
  e.waitUntil(net.catch(() => {}));
  const slow = new Promise(ok => setTimeout(ok, 4000)); // con mala conexión, no esperar más
  e.respondWith(Promise.race([net, slow]).catch(() => {}).then(async res => res || (await caches.match(key)) || net));
});
