const CACHE_NAME = 'pasaya-v5'; // Subimos versión

self.addEventListener('install', event => {
  self.skipWaiting(); // Forzar actualización inmediata
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.map(key => caches.delete(key)) // BORRAR TODO LO VIEJO
      );
    })
  );
  self.clients.claim();
});

// Estrategia: NETWORK FIRST
// Intentamos internet, si no hay, usamos la caché.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then(networkResponse => {
        return caches.open(CACHE_NAME).then(cache => {
          cache.put(event.request, networkResponse.clone());
          return networkResponse;
        });
      })
      .catch(() => caches.match(event.request))
  );
});