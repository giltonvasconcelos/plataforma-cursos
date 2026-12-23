/* Plataforma de Cursos — service worker (PWA)
   Estratégia:
   - App shell (HTML/CSS/JS/ícones/páginas legais): cache-first com atualização em segundo plano.
   - Navegações: network-first; sem rede, serve o shell em cache ou a página offline.
   - Supabase (auth/dados) e qualquer API: network-only — nunca cacheia dados nem sessões. */
const CACHE = "plataforma-cursos-v6-ava";
const SHELL = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.webmanifest",
  "./assets/styles.css?v=20261223-ava3",
  "./assets/config.js",
  "./assets/supabase-umd.js?v=20261223-ava3",
  "./assets/quiz-extra.js?v=20261223-ava3",
  "./assets/img/modulo1-seguranca.webp",
  "./assets/img/modulo2-lgpd.webp",
  "./assets/img/modulo3-lai.webp",
  "./assets/img/modulo4-tecnologias.webp",
  "./assets/app.js?v=20261223-ava3",
  "./privacidade.html",
  "./termos.html",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // API/auth do Supabase e qualquer origem externa: só rede
  if (url.origin !== self.location.origin) return;

  // Navegação: rede primeiro; offline -> shell em cache ou página offline
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).catch(async () => {
        const cache = await caches.open(CACHE);
        return (await cache.match("./index.html")) || cache.match("./offline.html");
      })
    );
    return;
  }

  // JS/CSS: rede primeiro (versão nova aparece na hora); cache só offline
  if (/\.(js|css)$/.test(url.pathname)) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE);
          return cache.match(req, { ignoreSearch: true });
        })
    );
    return;
  }

  // Demais estáticos: cache-first, atualizando em segundo plano
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true });
      const network = fetch(req)
        .then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
