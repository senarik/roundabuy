// Newest version when online, last saved version when not.
const C = "roundabuy-caea310e";
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(C).then((c) => c.addAll(["./", "manifest.webmanifest", "icon-180.png", "icon-192.png"])),
  );
  self.skipWaiting();
});
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((k) =>
        Promise.all(k.filter((x) => x.startsWith("roundabuy-") && x !== C).map((x) => caches.delete(x))),
      )
      .then(() => clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || !(u.origin === location.origin || u.hostname.startsWith("fonts.")))
    return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) {
          const k = r.clone();
          e.waitUntil(caches.open(C).then((c) => c.put(e.request, k)));
        }
        return r;
      })
      .catch(() =>
        caches
          .match(e.request, { ignoreSearch: u.origin === location.origin })
          .then((r) => r || (e.request.mode === "navigate" ? caches.match("./") : Response.error())),
      ),
  );
});
