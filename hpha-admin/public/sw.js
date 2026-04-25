// public/sw.js — HPHA admin service worker
// Strategy:
//   - App shell (HTML/JS/CSS) → cache-first, update in the background.
//   - Supabase GETs → network-first with cache fallback (stale-while-revalidate).
//   - Writes → NEVER cached; failed writes are handled by the publishQueue.
// -----------------------------------------------------------------
const SHELL_CACHE = 'hpha-admin-shell-v1';
const DATA_CACHE  = 'hpha-admin-data-v1';
const SHELL_ASSETS = ['/', '/index.html', '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys
        .filter((k) => ![SHELL_CACHE, DATA_CACHE].includes(k))
        .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  if (req.method !== 'GET') return; // writes bypass SW entirely

  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => {
        const clone = res.clone();
        caches.open(SHELL_CACHE).then((c) => c.put(req, clone));
        return res;
      }))
    );
    return;
  }

  if (url.hostname.endsWith('supabase.co')) {
    event.respondWith(
      fetch(req).then((res) => {
        const clone = res.clone();
        caches.open(DATA_CACHE).then((c) => c.put(req, clone));
        return res;
      }).catch(() => caches.match(req))
    );
  }
});

// Web Push — game-day reminders, published toast
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch {}
  const title = data.title || 'HPHA';
  const options = {
    body: data.body || '',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge.png',
    data: { url: data.url || '/admin' },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((list) => {
      const hit = list.find((c) => c.url.includes('/admin'));
      if (hit) return hit.focus();
      return clients.openWindow(event.notification.data?.url || '/admin');
    })
  );
});
