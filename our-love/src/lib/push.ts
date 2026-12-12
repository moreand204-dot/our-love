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

export type Check = { ok: boolean; text: string }
/** فحص كامل: الإذن، الاشتراك، الحفظ في القاعدة، وإرسال إشعار تجريبي من السيرفر نفسه وقراءة ردّه */
export async function diagnose(): Promise<Check[]> {
  const out: Check[] = [], add = (ok: boolean, text: string) => out.push({ ok, text })
  if (!pushSupported()) { add(false, 'المتصفح مش بيدعم الإشعارات'); return out }
  add(Notification.permission === 'granted', Notification.permission === 'granted' ? 'إذن الإشعارات: مسموح' : 'إذن الإشعارات: ' + (Notification.permission === 'denied' ? 'مرفوض (افتحه من إعدادات الموقع)' : 'لسه ما اتطلبش، دوس تفعيل'))
  let sub: PushSubscription | null = null
  try { sub = await (await ready()).pushManager.getSubscription() } catch { /* ignored */ }
  add(!!sub, sub ? 'الجهاز مشترك في الإشعارات' : 'الجهاز مش مشترك: دوس "تفعيل الإشعارات"')
  if (sub) { const { data } = await supabase.from('push_subscriptions').select('id').eq('endpoint', sub.endpoint).limit(1); add(!!data?.length, data?.length ? 'الاشتراك محفوظ في القاعدة' : 'الاشتراك مش محفوظ في القاعدة (شغّل 015_push.sql وجرّب تفعيل تاني)') }
  const t = await supabase.rpc('send_test_push')
  if (t.error) { add(false, 'مش قادر أبعت اختبار من السيرفر: شغّل 016_typing_debug.sql (' + t.error.message.slice(0, 60) + ')'); return out }
  await new Promise(r => setTimeout(r, 4500))
  const d = await supabase.rpc('push_debug'), row = (d.data as { status: number | null; content: string | null; err: string | null }[] | null)?.[0]
  if (!row) { add(false, 'السيرفر ما ردّش لسه. استنى دقيقة وجرّب تاني، أو راجع إن pg_net شغّال'); return out }
  const st = row.status
  if (st === 200 && /sent [1-9]/.test(row.content ?? '')) add(true, 'السيرفر بعت الإشعار (' + row.content + ')، لازم يظهر دلوقتي')
  else if (st === 200) add(false, 'السيرفر شغال بس مفيش اشتراك للمستخدم ده: ' + (row.content ?? ''))
  else if (st === 401) add(false, 'السيرفر رفض (401): قفّل Enforce JWT Verification في إعدادات الفانكشن send-push')
  else if (st === 403) add(false, 'السيرفر رفض (403): PUSH_SECRET في Secrets مش زي اللي في 015_push.sql')
  else if (st === 404) add(false, 'الفانكشن مش موجودة (404): لازم تتنشر باسم send-push بالظبط')
  else if (st === 500) add(false, 'خطأ في الفانكشن (500): ' + (row.content ?? '').slice(0, 120) + ' — غالبًا Secrets ناقصة (VAPID)')
  else add(false, 'رد غير متوقع: ' + (st ?? row.err ?? '؟') + ' ' + (row.content ?? '').slice(0, 100))
  return out
}
