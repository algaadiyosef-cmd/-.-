// ═══════════ ALGAADI CHAT SERVICE WORKER v3.0 ═══════════
importScripts('https://www.gstatic.com/firebasejs/10.8.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyDXTU_vBjGjx0SJQ7W7NHXuk9yWH0pxQNs",
  authDomain: "almoohtarif-7429c.firebaseapp.com",
  projectId: "almoohtarif-7429c",
  storageBucket: "almoohtarif-7429c.firebasestorage.app",
  messagingSenderId: "296448070727",
  appId: "1:296448070727:web:0b1c33adf764d6f0cb4d62"
});
const messaging = firebase.messaging();

const CACHE_VERSION = 'v3';
const STATIC_CACHE = `algaadi-static-${CACHE_VERSION}`;
const DYNAMIC_CACHE = `algaadi-dynamic-${CACHE_VERSION}`;
const OFFLINE_QUEUE = 'algaadi-offline-queue';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/css/style.css',
  '/js/app.js',
  '/js/auth.js',
  '/js/chat.js',
  '/js/friends.js',
  '/js/groups.js',
  '/js/profile.js',
  '/js/notifications.js',
  '/js/supabase-client.js',
  '/manifest.json',
  '/icons/icon-72.png',
  '/icons/icon-96.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  'https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;600;700;800&family=Outfit:wght@300;400;500;600;700&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'
];

// ── Install: Cache all static assets ──
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
      .catch(err => {
        console.error('SW Install failed:', err);
        return self.skipWaiting();
      })
  );
});

// ── Activate: Clean old caches ──
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.filter(key => key !== STATIC_CACHE && key !== DYNAMIC_CACHE && key !== OFFLINE_QUEUE)
          .map(key => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// ── Fetch: Smart caching strategy ──
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET and API/socket requests
  if (request.method !== 'GET') return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/socket.io/')) return;

  // HTML: Network-first with cache fallback
  if (request.destination === 'document' || url.pathname === '/' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(request)
        .then(res => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(STATIC_CACHE).then(cache => cache.put(request, clone));
          }
          return res;
        })
        .catch(() => caches.match(request).then(cached => cached || caches.match('/index.html')))
    );
    return;
  }

  // CSS/JS/Fonts: Stale-while-revalidate
  if (request.destination === 'style' || request.destination === 'script' || request.destination === 'font') {
    event.respondWith(
      caches.match(request).then(cached => {
        const fetchPromise = fetch(request).then(res => {
          if (res && res.status === 200) {
            caches.open(STATIC_CACHE).then(cache => cache.put(request, res.clone()));
          }
          return res;
        }).catch(() => cached);
        return cached || fetchPromise;
      })
    );
    return;
  }

  // Images: Cache-first
  if (request.destination === 'image') {
    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;
        return fetch(request).then(res => {
          if (res && res.status === 200) {
            caches.open(DYNAMIC_CACHE).then(cache => cache.put(request, res.clone()));
          }
          return res;
        }).catch(() => new Response('', { status: 404 }));
      })
    );
    return;
  }

  // Default: Network-first
  event.respondWith(
    fetch(request)
      .then(res => {
        if (res && res.status === 200 && url.protocol.startsWith('http')) {
          caches.open(DYNAMIC_CACHE).then(cache => cache.put(request, res.clone()));
        }
        return res;
      })
      .catch(() => caches.match(request))
  );
});

// ── Push Notifications (Firebase compatible) ──
messaging.onBackgroundMessage((payload) => {
  console.log('[SW] Firebase background message received: ', payload);
  const data = payload.notification || payload.data || {};
  const notificationTitle = data.title || 'الجعدي شات';
  const notificationOptions = {
    body: data.body || 'رسالة جديدة',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-72.png',
    vibrate: [200, 100, 200, 100, 200],
    data: { url: payload.data?.url || '/' },
    actions: [
      { action: 'open', title: 'فتح المحادثة' },
      { action: 'close', title: 'إغلاق' }
    ],
    dir: 'rtl',
    lang: 'ar',
    tag: `algaadi-${Date.now()}`,
    renotify: true,
    requireInteraction: true
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// ── Notification Click ──
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'close') return;

  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windowClients => {
      // Focus existing window if open
      for (const client of windowClients) {
        if (client.url.includes(self.registration.scope) && 'focus' in client) {
          client.focus();
          if (targetUrl !== '/') client.navigate(targetUrl);
          return;
        }
      }
      // Open new window
      return clients.openWindow(targetUrl);
    })
  );
});

// ── Background Sync (offline messages) ──
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-messages') {
    event.waitUntil(syncOfflineMessages());
  }
});

async function syncOfflineMessages() {
  try {
    const cache = await caches.open(OFFLINE_QUEUE);
    const requests = await cache.keys();
    await Promise.all(requests.map(async (request) => {
      try { await fetch(request.clone()); await cache.delete(request); }
      catch (e) { console.log('Sync failed, will retry:', e); }
    }));
  } catch (e) { console.error('Sync error:', e); }
}

// ── Periodic Background Sync (keep alive) ──
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'algaadi-keepalive') {
    event.waitUntil(fetch('/api/ping').catch(() => {}));
  }
});
