const V = 'hajozati-v10';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'extra.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'h-dryer.png', 'h-brush.png', 'h-shampoo.png', 'mk-lipstick.png', 'mk-gloss.png', 'mk-mascara.png', 'mk-nail.png', 'hair-card.png', 'face.png',
  'st-bride.webp', 'st-brow.webp', 'st-care.webp', 'st-cut.webp', 'st-dry.webp', 'st-dye.webp', 'st-evening.webp', 'st-keratin.webp', 'st-lash.webp', 'st-light.webp', 'st-lips.webp', 'st-mbride.webp', 'st-mk.webp', 'st-nail.webp', 'st-protein.webp', 'st-skin.webp', 'st-style.webp', 'st-trial.webp', 'st-wavy.webp',
  'foz.html', 'foz.webmanifest', 'foz-icon-192.png', 'foz-logo.png', 'foz-mark.png', 'foz-dryer.png', 'foz-iron.png', 'foz-brush.png', 'foz-h1.webp', 'foz-h2.webp', 'foz-h3.webp', 'foz-h4.webp', 'foz-h5.webp', 'foz-h6.webp', 'foz-h7.webp', 'foz-h8.webp', 'foz-h9.webp', 'foz-h10.webp', 'foz-h11.webp', 'foz-h12.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)).catch(() => {}); return r; }).catch(() => caches.match(e.request)));
});
