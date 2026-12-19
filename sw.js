// Cache solo del cascarón estático de la propia app.
// Nunca se guardan respuestas de otros orígenes (Supabase u otros) porque
// contienen datos personales y de salud (molestias, restricciones, historial).
const CACHE = 'caffem-v3';
// Ruta base del sitio: '/' en la raíz o '/nombre/' si está en una subruta.
const BASE = self.location.pathname.replace(/sw\.js$/, '');
const APP_SHELL = [BASE, BASE + 'manifest.webmanifest', BASE + 'icon-192.png', BASE + 'icon-512.png', BASE + 'apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Elimina cachés anteriores (v2 podía contener respuestas de Supabase).
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;
  if (url.origin !== self.location.origin) return; // Supabase y cualquier origen externo: red directa, sin caché
  if (url.pathname.startsWith('/api/')) return;
  event.respondWith(fetch(event.request).then((response) => {
    if (response.ok && response.type === 'basic') {
      const copy = response.clone();
      caches.open(CACHE).then((cache) => cache.put(event.request, copy));
    }
    return response;
  }).catch(() => caches.match(event.request).then((cached) => cached || caches.match(BASE))));
});
