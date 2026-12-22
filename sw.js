/* Mise en cache pour que l'appli marche sans connexion.
   Pages et questions : réseau d'abord (pour recevoir les mises à jour), cache si hors ligne.
   Icônes, polices, fond de carte : cache d'abord. */
/* Numéro de version : à augmenter à chaque mise à jour, en même temps que APPV dans index.html.
   Préfixe « histoire- » : les autres applis sur robinmacfly.github.io ont leurs propres caches. */
const VERSION = "68";
const CACHE = "histoire-v" + VERSION;
const SHELL = ["./", "index.html", "pays.json", "peintures.json", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("histoire-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if(req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const fresh = sameOrigin && (req.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith(".html") || url.pathname.endsWith("pays.json") || url.pathname.endsWith("peintures.json"));
  if(fresh){
    e.respondWith(
      fetch(req, { cache: "no-cache" }).then(res => {
        if(res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("index.html")))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if(res.ok || res.type === "opaque"){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
