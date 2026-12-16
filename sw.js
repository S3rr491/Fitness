const V = "palestra-v58";
// font salvati nell'app: niente servizi esterni, funzionano offline
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "fonts/inter-var.woff2", "fonts/barlow-sc-500.woff2", "fonts/barlow-sc-600.woff2", "lib/jspdf.umd.min.js", "fonts/inter-pdf-regular.ttf", "fonts/inter-pdf-semibold.ttf"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // prima la rete (aggiornamenti immediati), poi la cache se sei offline
    e.respondWith(fetch(r.url, { cache: "no-cache", credentials: "same-origin" }).then(res => { const c = res.clone(); caches.open(V).then(ch => ch.put(r, c)); return res; }).catch(() => caches.match(r).then(m => m || caches.match("index.html"))));
  }
});
// promemoria: il server manda una notifica vuota, qui chiedo quale promemoria mostrare
const PUSH_URL = "https://palestra-promemoria.palestra-4346cb.workers.dev";
self.addEventListener("push", e => {
  e.waitUntil((async () => {
    let items = [];
    try {
      const sub = await self.registration.pushManager.getSubscription();
      const r = await fetch(PUSH_URL + "/due", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub && sub.endpoint }) });
      items = ((await r.json()) || {}).items || [];
    } catch (err) {}
    if (!items.length) items = [{ tag: "promemoria", title: "Promemoria", body: "Apri l'app per i dettagli." }];
    await Promise.all(items.map(it => self.registration.showNotification(it.title, { body: it.body, tag: it.tag, icon: "icon-192.png", vibrate: [200, 100, 200] })));
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => { const c = cs.find(x => "focus" in x); return c ? c.focus() : self.clients.openWindow("./"); }));
});
