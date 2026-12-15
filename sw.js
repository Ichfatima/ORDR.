// VYRH. 2.0 — Navigation connectée, pas de cache des pages d'authentification.
const PREFIX = 'ordr-pwa-';
const CACHE = PREFIX + '3.7-vyrh';
const BASE = self.registration.scope;
const ASSETS = ['style.css','favicon.svg','manifest.json','icon-192.png','icon-512.png'].map(p => new URL(p, BASE).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => { const cache = await caches.open(CACHE); await cache.addAll(ASSETS.map(url => new Request(url, {cache:'reload'}))); await self.skipWaiting(); })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => { for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key); await self.clients.claim(); })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(BASE)) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req, {cache:'no-store'}).catch(() => new Response('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>VYRH. — Hors connexion</title><body style="background:#f5f5f3;color:#171717;font:16px Helvetica,Arial,sans-serif;padding:32px"><h1>VYRH.</h1><p>Une connexion Internet est nécessaire pour ouvrir ton espace connecté.</p><p>Reconnecte-toi puis actualise la page.</p></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
    return;
  }
  if (!ASSETS.includes(req.url)) return;
  event.respondWith((async () => { const cache = await caches.open(CACHE); try { const res = await fetch(req); if (res.ok && res.type === 'basic') { try { await cache.put(req,res.clone()); } catch (_) {} } return res; } catch (_) { return (await cache.match(req)) || new Response('',{status:503}); } })());
});
