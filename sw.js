const CACHE_NAME = "magi-shell-v1";
// GitHub Pages 프로젝트 하위 경로 배포를 위해 상대 경로만 등록
const APP_SHELL_ASSETS = ["./", "./index.html", "./manifest.json", "./icon.svg"];
const BYPASS_ORIGINS = ["https://generativelanguage.googleapis.com"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((staleKey) => caches.delete(staleKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

function shouldBypassCache(request) {
  if (request.method !== "GET") {
    return true;
  }
  const requestUrl = new URL(request.url);
  // 외부 API 요청과 인증 헤더가 포함된 통신은 캐시 계층을 거치지 않도록 차단
  if (BYPASS_ORIGINS.includes(requestUrl.origin)) {
    return true;
  }
  return requestUrl.origin !== self.location.origin;
}

self.addEventListener("fetch", (event) => {
  if (shouldBypassCache(event.request)) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(event.request, responseClone));
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request))
  );
});
