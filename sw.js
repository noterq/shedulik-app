// Refresh the entry page on navigation, including clients with older HTML.
const scope = self.registration.scope;
const prefix = 'shedulik-shell:' + scope + ':';
const version = prefix + '16';
const urlFor = path => new URL(path, scope).href;
const assets = ['index.html','style.css?v=17','study-day.js?v=16','app.js?v=22','studio.js?v=12','study-plan.js?v=2'].map(urlFor);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll(assets.map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await self.clients.claim();
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(prefix) && k !== version).map(k => caches.delete(k)));
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const path = url.origin + url.pathname;
  const entry = req.mode === 'navigate' && [scope,assets[0]].includes(path);
  const legacy = path === urlFor('study-day.js') && ['1','2','3','4','5','6','7','8','9', '10','11','12','13','14','15'].includes(url.searchParams.get('v'));
  if (!entry && !legacy && !assets.includes(req.url)) return;
  event.respondWith((async () => {
    const target = entry ? assets[0] : legacy ? assets[2] : req.url;
    const cache = await caches.open(version);
    try {
      // Use a fixed same-origin URL, without forwarding Telegram query parameters.
      const source = entry ? target + '?v=16' : target;
      const res = await fetch(source, {cache:entry || legacy ? 'reload' : 'default'});
      if (res.ok) {
        if (entry && !res.redirected) {
          try { await cache.put(target, res.clone()); } catch {}
        }
        return res;
      }
    } catch {}
    return (await cache.match(target)) || Response.error();
  })());
});
