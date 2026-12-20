/* Offline-Speicher fürs Songbook. Version ändert sich automatisch mit jedem Update. */
const V = 'songbook-a847f5befd';
const FILES = ["./", "index.html", "supabase.js", "qrcode.js", "cloud.js", "editor.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "atkinson-hyperlegible-latin-400-italic.woff2", "atkinson-hyperlegible-latin-400-normal.woff2", "atkinson-hyperlegible-latin-700-italic.woff2", "atkinson-hyperlegible-latin-700-normal.woff2", "courier-prime-latin-400-italic.woff2", "courier-prime-latin-400-normal.woff2", "courier-prime-latin-700-italic.woff2", "courier-prime-latin-700-normal.woff2"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  /* Erst Netz (damit Änderungen sofort da sind), ohne Netz aus dem Speicher */
  e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; })
    .catch(() => caches.match(r, {ignoreSearch: true}).then(m => m || caches.match('index.html'))));
});
