import { supabase } from './supabase'
import { VAPID_PUBLIC_KEY } from './vapid'
export type PushState = 'unsupported' | 'denied' | 'off' | 'on'
const b64 = (s: string) => { const p = '='.repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)) }
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const pushOn = () => { try { return localStorage.getItem('ol-push') === '1' } catch { return false } }
const ready = () => Promise.race([navigator.serviceWorker.ready, new Promise<never>((_, rej) => setTimeout(() => rej(new Error('sw')), 6000))])
export async function pushState(): Promise<PushState> {
  if (!pushSupported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  try { const sub = await (await ready()).pushManager.getSubscription(); return sub && Notification.permission === 'granted' ? 'on' : 'off' } catch { return 'off' }
}
async function save(sub: PushSubscription) {
  const j = sub.toJSON(), k = j.keys ?? {}
  const { error } = await supabase.from('push_subscriptions').upsert({ endpoint: j.endpoint, p256dh: k.p256dh, auth: k.auth, ua: navigator.userAgent.slice(0, 200) }, { onConflict: 'endpoint' })
  return !error
}
export async function enablePush(): Promise<{ ok: boolean; why?: string }> {
  if (!pushSupported()) return { ok: false, why: 'المتصفح ده مش بيدعم الإشعارات. على الآيفون لازم تثبّت الموقع على الشاشة الرئيسية الأول.' }
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return { ok: false, why: 'الإذن اترفض. فعّل الإشعارات للموقع من إعدادات المتصفح.' }
  try {
    const reg = await ready()
    const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID_PUBLIC_KEY) })
    if (!(await save(sub))) return { ok: false, why: 'تعذّر حفظ الاشتراك (شغّل 015_push.sql).' }
    try { localStorage.setItem('ol-push', '1') } catch { /* ignored */ }
    return { ok: true }
  } catch { return { ok: false, why: 'تعذّر تفعيل الإشعارات. جرّب بعد ما الموقع يتنشر ويتثبّت.' } }
}
export async function disablePush() {
  try { const sub = await (await ready()).pushManager.getSubscription(); if (sub) { await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe() } } catch { /* ignored */ }
  try { localStorage.removeItem('ol-push') } catch { /* ignored */ }
}
export async function resyncPush() { try { const sub = await (await ready()).pushManager.getSubscription(); if (sub && Notification.permission === 'granted') await save(sub) } catch { /* ignored */ } }
export async function testPush() {
  const reg = await ready()
  await reg.showNotification('OUR LOVE 💗', { body: 'كده الإشعارات شغالة', icon: '/icon-192.png', badge: '/icon-192.png', tag: 'test', vibrate: [400, 150, 400, 150, 800], requireInteraction: true, dir: 'rtl', lang: 'ar', data: { url: '/' } })
}
