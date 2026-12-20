// Service Worker：讓行李清單離線也能開
// 策略：頁面（index.html）「網路優先、失敗用快取」→ 有網路時一定拿到最新版；沒網路時用上次的版本。
//       其他靜態檔（圖示、manifest）「快取優先」。
// 使用者資料存在 localStorage，與這裡的快取無關，更新程式不會動到清單內容。
const CACHE = "luggage-checklist-v1"; // 改了離線檔案清單時，把版本號 +1
const SHELL = ["./", "./index.html", "./manifest.webmanifest",
               "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png"];

self.addEventListener("install", e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate", e=>{
  e.waitUntil(
    caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});
self.addEventListener("fetch", e=>{
  const req = e.request;
  if(req.method!=="GET" || new URL(req.url).origin!==self.location.origin) return;
  if(req.mode==="navigate"){
    e.respondWith(
      fetch(req).then(res=>{
        const copy = res.clone();
        caches.open(CACHE).then(c=>c.put("./index.html", copy));
        return res;
      }).catch(()=> caches.match("./index.html").then(r=> r || caches.match("./")))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(hit=> hit || fetch(req).then(res=>{
      const copy = res.clone();
      caches.open(CACHE).then(c=>c.put(req, copy));
      return res;
    }))
  );
});
