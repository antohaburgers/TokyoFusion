const key = "tf86-2";
self.oninstall = (e) =>
  e.waitUntil(
    (async () => {
      const c = await caches.open(key);
      await c.addAll([...["./assets/music-OdbpdOVO.js","./assets/stage-cD2lI_dt.js","./assets/studio-BcwYBl6-.js","./assets/studio-CPxKHdB4.css"],"./", "./icon.png", "./app.webmanifest"]);
      await self.skipWaiting();
    })(),
  );
self.onactivate = (e) => e.waitUntil(self.clients.claim());
self.onfetch = (e) => {
  if (
    e.request.method !== "GET" ||
    !e.request.url.startsWith(self.registration.scope)
  )
    return;
  e.respondWith(
    fetch(e.request)
      .then(async (r) => {
        if (r.ok) {
          let c = await caches.open(key);
          await c.put(e.request, r.clone()).catch(() => {});
        }
        return r;
      })
      .catch(
        async () =>
          (await caches.match(e.request)) ||
          (e.request.mode === "navigate"
            ? await caches.match("./")
            : Response.error()),
      ),
  );
};
