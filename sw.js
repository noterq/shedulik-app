// Cache only the static shell. Telegram parameters, API data and files stay out.
const prefix = 'shedulik-shell:' + self.registration.scope + ':';
const version = prefix + '2';
const assets = ['index.html','style.css?v=10','study-day.js?v=3','app.js?v=13']
  .map(path => new URL(path, self.registration.scope).href);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(assets)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(k => k.startsWith(prefix) && k !== version).map(k => caches.delete(k)))));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const entry = req.mode === 'navigate' &&
    [self.registration.scope,assets[0]].includes(url.origin + url.pathname);
  if (!entry && !assets.includes(req.url)) return;
  event.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res.ok || res.status < 500) return res;
    } catch {}
    const cache = await caches.open(version);
    return (await cache.match(entry ? assets[0] : req.url)) || Response.error();
  })());
});
