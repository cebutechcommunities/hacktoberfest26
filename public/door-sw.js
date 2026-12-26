// Lets the door page open again without signal. It only looks after /door.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).pathname.startsWith("/api/")) return;
  event.respondWith(
    fetch(request).catch(async () => (await (await caches.open("door")).match(request, { ignoreVary: true })) ?? Response.error()),
  );
});
