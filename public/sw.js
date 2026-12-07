// خدمة بسيطة: تخزين هيكل التطبيق فقط. لا نخزّن أي طلبات Supabase (بيانات خاصة).
const V = 'ol-shell-v12', SHELL = ['/', '/icon-192.png', '/manifest.webmanifest']
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())) })
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())) })
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url)
  if (r.method !== 'GET' || u.origin !== location.origin) return
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(() => caches.match('/'))); return }
  if (u.pathname.startsWith('/assets/')) e.respondWith(caches.match(r).then(h => h || fetch(r).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); return res })))
})
