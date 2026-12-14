const key = "tf86-1";
self.oninstall = (e) =>
  e.waitUntil(
    (async () => {
      let c = await caches.open(key),
        r = await fetch("./"),
        html = await r.text();
      await c.addAll([
        "./",
        "./icon.png",
        "./app.webmanifest",
        ...Array.from(
          html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g),
          (m) => m[1],
        ),
      ]);
      await self.skipWaiting();
    })(),
  );
self.onactivate = (e) => e.waitUntil(self.clients.claim());
self.onfetch = (e) => {
  if (e.request.method === "GET")
    e.respondWith(
      fetch(e.request)
        .then(async (r) => {
          if (r.ok) (await caches.open(key)).put(e.request, r.clone());
          return r;
        })
        .catch(
          async () =>
            (await caches.match(e.request)) || (await caches.match("./")),
        ),
    );
};
