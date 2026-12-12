const CACHE_NAME = 'ekoko-skp-vercel-v2.0.0';
const STATIC_ASSETS = [
  '/styles.css',
  '/app.js',
  '/icon-skp.svg',
  '/manifest.json'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Peraturan 1, 2, 3 & 6: Jangan sekali-kali simpan panggilan Google Sheets API atau POST ke dalam cache
  if (req.method !== 'GET' || url.hostname.includes('script.google.com') || url.hostname.includes('googleusercontent.com')) {
    event.respondWith(fetch(req));
    return;
  }

  // Peraturan 5: Halaman utama index.html sentiasa ambil versi terkini dari rangkaian dahulu (Network-First)
  if (req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(req).catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Peraturan 4: Cache hanya fail paparan ringan (CSS, JS, Logo) dengan kemas kini latar belakang
  event.respondWith(
    fetch(req)
      .then((networkResp) => {
        if (networkResp && networkResp.status === 200) {
          const copy = networkResp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return networkResp;
      })
      .catch(() => caches.match(req))
  );
});
