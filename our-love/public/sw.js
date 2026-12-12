// خدمة بسيطة: تخزين هيكل التطبيق فقط. لا نخزّن أي طلبات Supabase (بيانات خاصة).
const V = 'ol-shell-v24', SHELL = ['/', '/icon-192.png', '/manifest.webmanifest']
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())) })
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())) })
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url)
  if (r.method !== 'GET' || u.origin !== location.origin) return
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(() => caches.match('/'))); return }
  if (u.pathname.startsWith('/assets/')) e.respondWith(caches.match(r).then(h => h || fetch(r).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); return res })))
})

// ===== إشعارات Web Push (توصل حتى لو الموقع مقفول) =====
self.addEventListener('push', e => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { body: e.data ? e.data.text() : '' } }
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    if (wins.some(w => w.visibilityState === 'visible')) { wins.forEach(w => w.postMessage({ type: 'push', data: d })); return }
    if (d.tag === 'typing') {
      await self.registration.showNotification(d.title || 'OUR LOVE', { body: d.body || '', icon: '/icon-192.png', badge: '/icon-192.png', tag: 'typing', silent: true, dir: 'rtl', lang: 'ar', timestamp: Date.now(), data: { url: d.url || '/chat' } })
      await new Promise(r => setTimeout(r, 9000))
      ;(await self.registration.getNotifications({ tag: 'typing' })).forEach(n => n.close())
      return
    }
    await self.registration.showNotification(d.title || 'OUR LOVE', {
      body: d.body || '', icon: '/icon-192.png', badge: '/icon-192.png', tag: d.tag || 'ol', renotify: true, silent: false, dir: 'rtl', lang: 'ar',
      vibrate: d.urgent ? [400, 150, 400, 150, 800, 200, 1200] : [150, 70, 150], requireInteraction: !!d.urgent, timestamp: Date.now(), data: { url: d.url || '/' },
    })
  })())
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  const url = (e.notification.data && e.notification.data.url) || '/'
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) { if ('focus' in w) { if ('navigate' in w) w.navigate(url).catch(() => {}); return w.focus() } }
    return self.clients.openWindow(url)
  }))
})
