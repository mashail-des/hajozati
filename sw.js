const V = 'hajozati-v16';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'extra.js', 'codes.js', 'sub.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'h-dryer.png', 'h-brush.png', 'h-scis.png', 'mk-lipstick.png', 'mk-palette.png', 'mk-mascara.png', 'mk-nail.png', 'hair-all.webp', 'hair-wide.webp', 'makeup-all.webp', 'makeup-wide.webp',
  'pr-row.webp', 'pr-wide.webp', 'pr-mega.png', 'pr-target.png', 'pr-phone.png', 'st-prmega.webp', 'st-prtarget.webp', 'st-prmail.webp', 'st-prbox.webp', 'st-prvideo.webp', 'st-prphone.webp', 'st-prmagnet.webp', 'st-prshop.webp', 'st-prtag.webp', 'st-prgift.webp', 'st-prchart.webp', 'st-prchat.webp', 'st-prpeople.webp', 'st-prbag.webp',
  'st-bride.webp', 'st-brow.webp', 'st-care.webp', 'st-cut.webp', 'st-dry.webp', 'st-dye.webp', 'st-evening.webp', 'st-keratin.webp', 'st-lash.webp', 'st-light.webp', 'st-lips.webp', 'st-mbride.webp', 'st-mk.webp', 'st-nail.webp', 'st-protein.webp', 'st-skin.webp', 'st-style.webp', 'st-trial.webp', 'st-wavy.webp',
  'foz.html', 'foz.webmanifest', 'foz-icon-192.png', 'foz-logo.png', 'foz-mark.png', 'foz-dryer.png', 'foz-iron.png', 'foz-brush.png', 'foz-h1.webp', 'foz-h2.webp', 'foz-h3.webp', 'foz-h4.webp', 'foz-h5.webp', 'foz-h6.webp', 'foz-h7.webp', 'foz-h8.webp', 'foz-h9.webp', 'foz-h10.webp', 'foz-h11.webp', 'foz-h12.webp'];
/* الخط ينحفظ في الجوال عشان يطلع بدون نت */
const FONT = 'https://fonts.googleapis.com/css2?family=El+Messiri:wght@400..700&display=swap';
async function font(c) {
  const r = await fetch(FONT, { mode: 'cors' }); await c.put(FONT, r.clone());
  const u = [...new Set((await r.text()).match(/https:\/\/fonts\.gstatic\.com[^)]+/g) || [])];
  await Promise.all(u.map(async q => c.put(q, await fetch(q, { mode: 'cors' }))));
}
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES).then(() => font(c).catch(() => {}))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)).catch(() => {}); return r; }).catch(() => caches.match(e.request, { ignoreVary: true })));
});
