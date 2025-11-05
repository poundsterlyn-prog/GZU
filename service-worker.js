const CACHE_NAME='scanner-register-cache-v1';
const urlsToCache=['/','/index.html','/style.css','/app.js','/manifest.json','/assets/dhl-logo.png'];

self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(urlsToCache))); });
self.addEventListener('fetch',e=>{ e.respondWith(caches.match(e.request).then(resp=>resp||fetch(e.request))); });