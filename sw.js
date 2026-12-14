// 홈 화면 앱용 서비스워커: 페이지는 항상 최신을 먼저 받고, 오프라인이면 저장본을 보여줌
const C = "badaji-v5";
const SHELL = ["./", "./index.html", "./app.js", "./app.css", "./manifest.webmanifest",
  "./firebase-backend.js", "./firebase-config.js",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png",
  "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"];
self.addEventListener("install", e => {
  // 하나가 실패해도 나머지는 저장 (외부 파일 하나 때문에 설치가 멈추지 않게)
  e.waitUntil(caches.open(C).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // ?spot= ?near= 같은 바로가기 주소도 오프라인이면 저장된 첫 화면으로
    const nav = r.mode === "navigate";
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(nav ? "./" : r, cp)); } return res; })
      .catch(() => caches.match(nav ? "./" : r, { ignoreSearch: !nav }).then(m => m || caches.match("./") || caches.match("./index.html"))));
  } else if (/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u.host)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res; })));
  }
});
