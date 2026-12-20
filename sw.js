/* 멍때리는 아틀리에 — 오프라인일 때도 앱 화면이 열리도록 */
var V = 'az-v1';
var SHELL = ['/', '/manifest.webmanifest', '/brand/icon-192.png', '/brand/icon-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(function (res) {
      var copy = res.clone();
      caches.open(V).then(function (c) { c.put('/', copy); });
      return res;
    }).catch(function () { return caches.match('/'); }));
    return;
  }
  if (SHELL.indexOf(u.pathname) >= 0) {
    e.respondWith(caches.match(r).then(function (hit) { return hit || fetch(r); }));
  }
});
