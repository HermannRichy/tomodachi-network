// Service worker Tomodachi : page hors ligne et cache des fichiers statiques.
const CACHE = 'tomodachi-v4';
const OFFLINE = '/hors-ligne';
const PRECACHE = [OFFLINE, '/kami/body-base.webp', '/kami/halo.webp', '/kami/shadow.webp', '/kami/body-dodo.webp', '/kami/halo-dodo.webp', '/icons/192.png', '/icons/512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Pages : le réseau d'abord, la page hors ligne si la connexion manque.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE)));
    return;
  }

  // Fichiers versionnés de Next.js, icônes, police : le cache d'abord.
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.startsWith('/kami/') ||
    url.pathname.startsWith('/badges/') ||
    url.pathname.startsWith('/demo/')
  ) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(request, copy));
            }
            return res;
          }),
      ),
    );
  }
});
