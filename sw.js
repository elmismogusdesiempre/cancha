const cacheName = "cancha-shell-20261208-1";
const shell = [
  "/",
  "/assets/cancha.css",
  "/assets/hero.webp",
  "/assets/icon.svg",
  "/assets/icon-192.png",
  "/assets/icon-512.png",
  "/manifest.webmanifest",
  "/js/app.js",
  "/js/operations.js",
  "/js/demo.js",
  "/js/repository.js",
  "/js/scoring.js",
  "/js/booking.js",
  "/js/pwa.js",
  "/vendor/qrcode.min.js",
  "/vendor/jsQR.js",
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(shell.map((url) => new Request(url, { cache: "reload" }))),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith("cancha-shell-") && key !== cacheName,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("message", (event) => {
  if (event.data === "ACTIVATE_UPDATE") self.skipWaiting();
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin)
    return;
  if (event.request.mode === "navigate") {
    if (
      url.pathname === "/" ||
      /^\/marcador(?:\/[^/]+\/[^/]+)?\/?$/.test(url.pathname)
    ) {
      event.respondWith(
        caches
          .open(cacheName)
          .then((cache) => cache.match("/"))
          .then((response) => response ?? fetch(event.request)),
      );
    }
    return;
  }
  if (shell.includes(url.pathname)) {
    event.respondWith(
      caches
        .open(cacheName)
        .then((cache) => cache.match(url.pathname))
        .then((response) => response ?? fetch(event.request)),
    );
  }
});
