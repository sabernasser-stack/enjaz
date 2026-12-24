/* إنجاز — عمل أوفلاين + تحديث فوري */
const CACHE = "enjaz-v17";
const ASSETS = [
  "./", "./index.html", "./print.html", "./manifest.webmanifest",
  "./assets/styles.css?v=17", "./assets/data.js?v=17", "./assets/app.js?v=17",
  "./assets/logo.svg", "./assets/logo-180.png", "./assets/logo-192.png", "./assets/logo-512.png", "./assets/logo-maskable-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((u) => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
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
  if (url.origin !== location.origin) return;

  // الشبكة الأول دايمًا (عشان التحديثات توصل من أول زيارة)، والكاش بديل لو مفيش نت
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => {
          if (hit) return hit;
          if (req.mode === "navigate") return caches.match("./index.html");
          return caches.match(url.pathname);
        })
      )
  );
});
