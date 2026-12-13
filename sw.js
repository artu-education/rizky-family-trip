// Naikkan angka versi setiap kali ada file yang diubah.
const CACHE = "rft-v6";
const SHELL = ["./", "index.html", "styles.css?v=6", "app.js?v=6", "art.js?v=6","tour.js?v=6", "config.js", "manifest.webmanifest", "nunito-500.woff", "nunito-800.woff", "fredoka-600.woff", "logo.svg", "icon-192.png", "icon-512.png", "maskable-512.png", "bowl.png", "beach.png", "mosque.png", "bags.png", "hotel.png", "pin.png", "gem.png", "park.png", "sparkles.png", "blossom.png", "luggage.png", "car.png", "sun.png", "cloud.png", "heart.png", "map.png", "canoe.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("rft-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // Ambil dari internet dulu supaya selalu terbaru, pakai simpanan saat offline.
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html"))));
});
