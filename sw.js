// Service worker: κάνει την εφαρμογή εγκαταστάσιμη και ανοίγει χωρίς σύνδεση.
// - Σελίδα της εφαρμογής (index.html κ.λπ.): πρώτα δίκτυο (για να έρχονται αμέσως οι ενημερώσεις), αλλιώς η αποθηκευμένη.
// - Leaflet / γραμματοσειρές: από την αποθήκευση (σταθερές εκδόσεις).
// - Διαδρομή, καιρός, τοπωνύμια, tiles χάρτη: πάντα δίκτυο, ποτέ αποθήκευση (φρέσκια πρόγνωση, πολιτική tiles OSM).
const CACHE = 'route-weather-v1';
const SHELL = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon-32.png'];
const STATIC_HOSTS = ['unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === location.origin) {               // η εφαρμογή: network-first
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match('./'))));
    return;
  }

  if (STATIC_HOSTS.includes(url.hostname)) {           // βιβλιοθήκες/fonts: cache-first
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
  }
  // όλα τα άλλα (OSRM, Open-Meteo, Nominatim, tiles): δεν τα αγγίζουμε → κανονικό δίκτυο
});
