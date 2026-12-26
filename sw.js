/* Service worker: menyimpan berkas tampilan saja. Permintaan ke Google Apps Script tidak pernah disimpan. Naikkan VERSI setiap rilis. */
const VERSI = 'portal-lms-1.2.0';
const ASET = ['./', './index.html', './css/app.css?v=1.2.0', './js/ikon.js?v=1.2.0', './js/inti.js?v=1.2.0', './css/panggung.css?v=1.2.0', './css/gerak.css?v=1.2.0', './js/isi-panggung.js?v=1.2.0', './js/panggung.js?v=1.2.0', './js/gerak.js?v=1.2.0', './js/publik.js?v=1.2.0', './js/member.js?v=1.2.0', './js/mulai.js?v=1.2.0', './font/figtree.woff2', './manifest.json', './img/ikon.svg', './img/ikon-192.png', './img/tentang.webp', './img/produk-uiux.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSI).then(c => c.addAll(ASET.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSI && x !== 'portal-lms-ikon').map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'pakai') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/manifest\.json$/.test(u.pathname) && !u.search) {                       // manifest berlogo Company bila sudah dibuat
    e.respondWith(caches.open('portal-lms-ikon').then(c => c.match('./manifest.json')).then(h => h || caches.match(e.request).then(a => a || fetch(e.request)))); return;
  }
  if (e.request.mode === 'navigate' || /\/config\.js$/.test(u.pathname)) {           // jaringan dulu, cadangan offline
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(VERSI).then(c => c.put(e.request.mode === 'navigate' ? './index.html' : e.request, k)); } return r; }).catch(() => caches.match(e.request.mode === 'navigate' ? './index.html' : e.request))); return;
  }
  e.respondWith(caches.match(e.request).then(h => h || fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(VERSI).then(c => c.put(e.request, k)); } return r; })));
});
