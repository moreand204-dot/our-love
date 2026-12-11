import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') ?? 'mailto:love@example.com', Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!)

const TXT: Record<string, string> = {
  new_surprise: 'بعتلك رسالة مفاجئة 💌',
  new_post: 'نشر حاجة جديدة في الموقع',
  new_section: 'أنشأ قسم جديد',
  miss_you: 'وحشتك أوي 💗',
}

Deno.serve(async (req) => {
  if (req.headers.get('x-push-secret') !== Deno.env.get('PUSH_SECRET')) return new Response('forbidden', { status: 403 })
  const { table, record: r } = await req.json()
  const { data: people } = await sb.from('profiles').select('id,display_name').limit(10)
  const nameOf = (id: string) => people?.find((p) => p.id === id)?.display_name as string | undefined
  let to: string | undefined
  let payload: Record<string, unknown> | undefined

  if (table === 'messages') {
    if (r.deleted_at) return new Response('skip')
    to = people?.find((p) => p.id !== r.sender_id)?.id
    const body = r.kind === 'voice' ? '🎤 رسالة صوتية' : r.kind === 'image' ? '📷 صورة' : r.kind === 'file' ? '📎 ملف' : String(r.body ?? '').slice(0, 140)
    payload = { title: nameOf(r.sender_id) ?? 'رسالة جديدة', body, tag: 'msg', url: '/chat' }
  } else if (table === 'notifications') {
    to = r.recipient_id
    const miss = r.type === 'miss_you'
    payload = {
      title: (r.actor_id && nameOf(r.actor_id)) || 'OUR LOVE',
      body: TXT[r.type] ?? 'عندك إشعار جديد',
      tag: miss ? 'miss' : 'n-' + r.type,
      url: miss ? '/chat' : '/notifications',
      urgent: miss,
    }
  }
  if (!to || !payload) return new Response('nothing')

  const { data: subs } = await sb.from('push_subscriptions').select('*').eq('user_id', to)
  await Promise.all((subs ?? []).map(async (s) => {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify(payload),
        { TTL: 60 * 60 * 24 * 7, urgency: 'high' },
      )
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode
      if (code === 404 || code === 410) await sb.from('push_subscriptions').delete().eq('id', s.id)
    }
  }))
  return new Response('ok')
})
