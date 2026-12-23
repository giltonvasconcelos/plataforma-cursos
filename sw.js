/* Plataforma de Cursos — service worker de limpeza (23/12/2026)
   Apaga os caches antigos, se desregistra e recarrega as abas abertas
   para destravar aparelhos presos na versão antiga. */
self.addEventListener("install", (e) => { e.waitUntil(self.skipWaiting()); });
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: "window" });
    clients.forEach((c) => c.navigate(c.url));
  })());
});
