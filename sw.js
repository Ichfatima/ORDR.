// ORDR. — Cache hors connexion
const PREFIX = 'ordr-pwa-';
const CACHE = PREFIX + '1.1.0';
const BASE = self.registration.scope;
const ASSETS = ['./', './index.html', './style.css', './to%20do%20list.js',
  './favicon.svg', './manifest.json', './icon-192.png', './icon-512.png'];
const URLS = ASSETS.map(path => new URL(path, BASE).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(URLS.map(url => new Request(url, { cache: 'reload' })))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(BASE)) return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  if (!URLS.includes(url.href)) return;

  // Réseau en priorité pour recevoir les futures mises à jour.
  // En cas de coupure, utiliser la copie locale des ressources.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        try { await cache.put(url.href, response.clone()); } catch (_) {}
      }
      if (response.status < 500) return response;
      const saved = await cache.match(url.href);
      return saved || response;
    } catch (error) {
      const saved = await cache.match(url.href);
      if (saved) return saved;
      return new Response('ORDR. : ressource indisponible hors connexion.', {
        status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
