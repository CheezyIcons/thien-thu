/* Thiên Thư — service worker (PWA, cài được về màn hình chính, không cần App Store).
   NETWORK-FIRST cho HTML/JS/CSS/ảnh cùng nguồn: luôn lấy bản mới nhất từ máy chủ,
   chỉ dùng cache khi mất mạng (để mở app offline vẫn chạy). Cache key là URL đầy
   đủ — kể cả query ?v=... — nên bản deploy mới không bao giờ bị trả về file cũ
   đã lưu. Đổi CACHE khi có bản mới để dọn cache cũ. */
const CACHE = "thien-thu-v12";
const CORE = ["./", "./index.html", "./app.bundle.js?v=3.10.0", "./lichviet-features.js?v=1.0.0", "./css/styles.css?v=3.10.0", "./manifest.json", "./icon-192.png", "./icon-512.png", "./am-duong.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      // cache:'reload' để bỏ qua HTTP cache (và SW cũ) khi nạp file vào cache mới
      .then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return; // chỉ cache tài nguyên cùng nguồn
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      // Mất mạng: trả bản đã lưu trong cache (khớp đúng URL đầy đủ)
      .catch(() => caches.match(e.request))
  );
});
