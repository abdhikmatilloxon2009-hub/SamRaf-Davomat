/* SamRaf Davomat — Service Worker.
   Fayllar o'zgarganda CACHE_NAME versiyasini oshiring: v22 -> v23,
   index.html dagi app.js?v= va style.css?v= raqamini ham */
const CACHE_NAME = 'samraf-davomat-v22';
const SHELL = ['./', './index.html', './style.css', './app.js', './manifest.json', './icon.png', './icon-192.png', './icon-maskable.png', './apple-touch-icon.png'];
const CDN = ['unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE_NAME).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});

/* Faqat http/https va muvaffaqiyatli javoblar keshlanadi */
const save = async (req, res) => {
  if (res && res.ok && res.status === 200 && res.type !== 'opaque' && req.url.startsWith('http')) (await caches.open(CACHE_NAME)).put(req, res.clone()).catch(() => {});
  return res;
};

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || !url.protocol.startsWith('http')) return;
  if (CDN.includes(url.hostname)) {           // kutubxona va shrift: avval kesh
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => save(req, res))));
    return;
  }
  if (url.origin !== location.origin) return;  // Firebase va xarita to'g'ridan-to'g'ri internetdan
  e.respondWith((async () => {                 // ilova fayllari: avval internet, sekin yoki yo'q bo'lsa kesh
    const cached = () => caches.match(req, { ignoreSearch: true }).then(h => h || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));
    const net = fetch(req.mode === 'navigate' ? req.url : req, { cache: 'no-cache' }).then(res => save(req, res));
    net.catch(() => {});
    const slow = new Promise(r => setTimeout(r, 4000)).then(cached);
    try { return (await Promise.race([net, slow])) || await net; }
    catch { return (await cached()) || Response.error(); }
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const view = (e.notification.data || {}).view || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs[0];
    if (c) { c.postMessage({ view }); return c.focus(); }
    return self.clients.openWindow('./index.html');
  }));
});
