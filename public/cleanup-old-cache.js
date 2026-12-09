// 예전 index.html 단일 파일 버전이 만든 캐시를 지웁니다. (저장된 옷/코디 데이터인 IndexedDB와는 무관)
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.delete('closet-v1'));
});
