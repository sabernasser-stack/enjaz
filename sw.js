/* إنجاز — أوفلاين + تحديث ذاتي (بياخد النسخة الجديدة من غير ما يقفل التطبيق) */
const CACHE = "enjaz-v21";
const ASSETS = [
  "./", "./index.html", "./print.html", "./manifest.webmanifest",
  "./assets/styles.css?v=21", "./assets/data.js?v=21", "./assets/app.js?v=21",
  "./assets/logo.svg", "./assets/sn.svg",
  "./assets/logo-180.png", "./assets/logo-192.png", "./assets/logo-512.png", "./assets/logo-maskable-512.png"
];
const NET_TIMEOUT = 3500;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => null))))
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isHtml(req) {
  if (req.mode === "navigate") return true;
  const acc = req.headers.get("accept") || "";
  return acc.indexOf("text/html") > -1;
}

function networkFirst(req) {
  return new Promise((resolve) => {
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      caches.match(req).then((hit) => resolve(hit || caches.match("./index.html")));
    }, NET_TIMEOUT);

    fetch(new Request(req, { cache: "no-store" }))
      .then((res) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        resolve(res);
      })
      .catch(() => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        caches.match(req)
          .then((hit) => hit || caches.match("./index.html"))
          .then((hit) => resolve(hit || Response.error()));
      });
  });
}

function cacheFirst(req) {
  return caches.match(req).then((hit) => {
    if (hit) {
      fetch(req).then((res) => {
        if (res && res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone())).catch(() => {});
      }).catch(() => {});
      return hit;
    }
    return fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match("./index.html"));
  });
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (isHtml(req)) {
    e.respondWith(networkFirst(req));
    return;
  }
  if (url.search.indexOf("v=") > -1 || /\.(png|svg|ico|webmanifest)$/.test(url.pathname)) {
    e.respondWith(cacheFirst(req));
    return;
  }
  e.respondWith(networkFirst(req));
});

self.addEventListener("message", (e) => {
  if (e.data === "check") self.registration.update().catch(() => {});
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});
