// CIPHER — Service Worker
// Cacht das Spiel für Offline-Nutzung

const CACHE = 'cipher-v1';
const ASSETS = [
  './belkan-war.html',
  './belkan-leaderboard.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
];

// Install: alle Assets cachen
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activate: alte Caches löschen
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: Cache-first für lokale Assets, Network-first für Supabase
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  // Supabase API immer live abrufen (Leaderboard)
  if (url.hostname.includes('supabase.co')) {
    e.respondWith(fetch(e.request).catch(() => new Response('[]', {
      headers: { 'Content-Type': 'application/json' }
    })));
    return;
  }

  // Lokale Dateien aus Cache
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        // Neue Assets nachladen und cachen
        const clone = res.clone();
        caches.open(CACHE).then(cache => cache.put(e.request, clone));
        return res;
      });
    })
  );
});
