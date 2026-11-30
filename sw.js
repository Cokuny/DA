const CACHE_NAME = 'drive-album-v1.7.6';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// 설치 시 새 정적 리소스 캐싱 및 즉시 활성화
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .catch(() => {})
  );
  self.skipWaiting();
});

// 활성화 시 이전 버전(work-album-* 및 구버전 drive-album-*) 캐시 모두 삭제
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// 네트워크 우선(Network-First) 전략: 항상 최신 index.html을 가져오고 오프라인일 때만 캐시 사용
self.addEventListener('fetch', (e) => {
  const url = e.request.url;

  // Google API 및 로그인 인증 요청은 서비스 워커를 거치지 않고 직접 통신
  if (
    url.includes('googleapis.com') ||
    url.includes('accounts.google.com') ||
    url.includes('googleusercontent.com')
  ) {
    return;
  }

  e.respondWith(
    fetch(e.request, { cache: 'no-store' })
      .then((response) => {
        if (response && response.status === 200 && e.request.method === 'GET') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(e.request))
  );
});