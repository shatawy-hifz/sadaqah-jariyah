/* تلقين القرآن — service worker: شبكة أولًا للصفحة، وكاش للأصول المرقّمة */
var CACHE = 'tq-v3.0';

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u;
  try { u = new URL(req.url); } catch (err) { return; }
  if (u.origin !== location.origin) return;

  /* الصفحة نفسها: من الشبكة دائمًا، والكاش احتياطي وقت انقطاع النت فقط */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-store' }).then(function (res) {
        var cp = res.clone();
        caches.open(CACHE).then(function (c) { c.put('/__index', cp); });
        return res;
      }).catch(function () {
        return caches.match('/__index').then(function (r) { return r || fetch(req); });
      })
    );
    return;
  }

  /* أصول ثابتة (روابطها مرقّمة ?v=): من الكاش، وإلا من الشبكة */
  if (/\.(woff2|png|jpg|jpeg|css|js|json|webmanifest)$/.test(u.pathname)) {
    e.respondWith(
      caches.open(CACHE).then(function (c) {
        return c.match(req).then(function (hit) {
          if (hit) return hit;
          return fetch(req).then(function (res) {
            if (res && res.ok) c.put(req, res.clone());
            return res;
          });
        });
      })
    );
  }
});
