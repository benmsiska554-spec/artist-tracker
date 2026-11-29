// Lets the app open without internet. Upload next to index.html.
// Online: always loads the newest files. Offline (or on a very slow connection): uses the saved copy.
const V = 'beat-tracker-v2';
const FILES = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon.svg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
function netFirst(r, c) {
  return new Promise(res => {
    let done = false;
    const t = setTimeout(() => {
      c.match(r, { ignoreSearch: true }).then(h => { if (h && !done) { done = true; res(h); } });
    }, 4000);
    fetch(r).then(x => {
      clearTimeout(t);
      if (x && x.ok) c.put(r, x.clone());
      if (!done) { done = true; res(x); }
    }).catch(() => {
      clearTimeout(t);
      c.match(r, { ignoreSearch: true }).then(h => {
        if (done) return;
        done = true;
        res(h || (r.mode === 'navigate' ? c.match('index.html') : null) || new Response('Offline', { status: 503 }));
      });
    });
  });
}
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => netFirst(r, c)));
});
