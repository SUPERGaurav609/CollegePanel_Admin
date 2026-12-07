// Scripts for firebase and firebase-messaging
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

const firebaseConfig = {
  apiKey: "AIzaSyCGlmY-ior7xqv_-4PiQcs1CoePb7IDM90",
  authDomain: "collegepanel-1027b.firebaseapp.com",
  projectId: "collegepanel-1027b",
  storageBucket: "collegepanel-1027b.firebasestorage.app",
  messagingSenderId: "335340683871",
  appId: "1:335340683871:web:7437cb6a10addb315bd1ea",
  measurementId: "G-TR9VSERZ70"
};

firebase.initializeApp(firebaseConfig);

const PWA_CACHE = 'digicampus-pwa-v1';
const APP_SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/DigiCampus%20Logo.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PWA_CACHE)
      .then((cache) => cache.addAll(APP_SHELL_ASSETS).catch(() => {}))
      .finally(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== PWA_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/socket.io/') ||
    url.pathname.startsWith('/uploads/')
  ) {
    return;
  }

  // Network-first for SPA navigations so deployments show fresh UI immediately
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(PWA_CACHE).then((c) => c.put(request, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('/index.html')))
    );
    return;
  }

  // Stale-while-revalidate for static local assets
  if (
    url.pathname.startsWith('/assets/') ||
    /\.(?:png|jpg|jpeg|svg|webp|ico|css|js|mp3|wav|webmanifest)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkPromise = fetch(request)
          .then((res) => {
            if (res && res.status === 200) {
              const copy = res.clone();
              caches.open(PWA_CACHE).then((c) => c.put(request, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
  }
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  // Broadcast background message to any open window clients so lists/badges refresh automatically
  self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
    windowClients.forEach((client) => {
      client.postMessage({ type: 'FCM_BACKGROUND_MESSAGE', payload });
    });
  }).catch(() => {});

  // When payload already contains a notification block (or webpush.notification),
  // Firebase SDK handles showing the OS notification natively—only manually show for data-only payloads.
  if (payload?.notification) {
    return;
  }

  const notificationTitle = payload?.data?.title || 'DigiCampusPro Notification';
  const notificationOptions = {
    body: payload?.data?.body || payload?.data?.message || '',
    icon: '/DigiCampus%20Logo.png',
    badge: '/DigiCampus%20Logo.png',
    tag: payload?.data?.tag || payload?.data?.noticeId || payload?.data?.notificationId || 'digicampus-alert',
    renotify: true,
    data: payload?.data || {},
    vibrate: [200, 100, 200]
  };

  return self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rawTarget =
    event.notification?.data?.FCM_MSG?.data?.link ||
    event.notification?.data?.FCM_MSG?.fcmOptions?.link ||
    event.notification?.data?.link ||
    event.notification?.data?.click_action ||
    '/';
  const fullTargetUrl = new URL(rawTarget, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          if ('navigate' in client && !client.url.includes(rawTarget)) {
            return client.navigate(fullTargetUrl).then((navClient) => (navClient || client).focus());
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(fullTargetUrl);
      }
    })
  );
});
