/* FormReady service worker — offline shell.
   This file lives at the app root, so its scope is the whole app and it can
   control index.html. Every entry below is a file that actually exists in
   this folder — nothing is cached that is not shipped. */
var CACHE = "formready-v4";
var SHELL = ["./", "./index.html", "./manifest.json", "./style.css", "./app.js",
  "./favicon.png", "./icon-192.png", "./icon-512.png",
  "./assets/pdf-lib.min.js", "./assets/pdf.min.js", "./assets/pdf.worker.min.js",
  "./assets/fonts/Inter-latin.woff2"];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(SHELL.map(function (url) {
        return cache.add(url).catch(function () { /* missing asset: skip, do not fail install */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return; /* cross-origin: network only */
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(function (cached) {
      var network = fetch(event.request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
        }
        return response;
      }).catch(function () { return cached; });
      return cached || network;
    })
  );
});
