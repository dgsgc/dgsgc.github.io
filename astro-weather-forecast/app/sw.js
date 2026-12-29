// Keeps the page's own files on the device, so it opens without a connection. Forecasts and pictures always come from their own services.
const KEEP = 'awf-e4169294e4a6', FILES = ['./', 'app.css', 'app.mjs', 'clouds.mjs', 'coming.mjs', 'drift.mjs', 'engine.mjs', 'forecast.mjs', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'live.mjs', 'manifest.webmanifest', 'net.mjs', 'sky/best-date.mjs', 'sky/horizon.js', 'sky/jupiter-moons.mjs', 'sky/moon-events.mjs', 'sky/planets.js', 'sky/pluto.mjs', 'sky/red-spot.mjs', 'sky/saturn-moons.mjs', 'sky/sky.js', 'suite.css', 'sun.mjs', 'widget.mjs'];
addEventListener('install', (e) => e.waitUntil(caches.open(KEEP).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('awf-') && k !== KEEP).map((k) => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(registration.scope)) return;
  e.respondWith(caches.open(KEEP).then((c) => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then((r) => r ?? fetch(e.request)));
});
