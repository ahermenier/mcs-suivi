// MCS Suivi : copie de l'appli sur le téléphone (29/11/2026), pour l'ouvrir même sans réseau.
// Page : réseau d'abord (toujours la dernière version publiée), copie si hors ligne. Fichiers fixes : copie d'abord.
// Polices : copie, rafraîchie en arrière-plan. Firebase (mesures, rapports) : jamais mis en copie ici.
const V = "mcs-20261129150354";
const CORE = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "pdfjs/pdf.min.js", "pdfjs/pdf.worker.min.js"];
const FONTS = "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Condensed:wght@400;500;600;700&display=swap";
// Polices mises en copie dès l'installation (sinon, hors ligne, l'appli s'affiche dans la police du téléphone)
async function cacheFonts(c){
  try {
    const css = await fetch(FONTS); if (!css.ok) return; await c.put(FONTS, css.clone());
    const urls = [...(await css.text()).matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
    await Promise.all(urls.map(u => fetch(u).then(r => r.ok && c.put(u, r)).catch(() => {})));
  } catch(e){}
}
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => Promise.all([c.addAll(CORE).catch(() => {}), cacheFonts(c)]))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  const fonts = u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com";
  if (u.origin !== self.location.origin && !fonts) return;
  const page = r.mode === "navigate" || (u.origin === self.location.origin && /(\/|index\.html)$/.test(u.pathname));
  if (page) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(k => k.put("index.html", c)); } return res; })
      .catch(() => caches.match("index.html")));
    return;
  }
  if (fonts) {
    e.respondWith(caches.open(V).then(k => k.match(r, { ignoreVary: true }).then(hit => { const net = fetch(r).then(res => { k.put(r, res.clone()); return res; }).catch(() => hit); return hit || net; })));
    return;
  }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(k => k.put(r, c)); } return res; })));
});
