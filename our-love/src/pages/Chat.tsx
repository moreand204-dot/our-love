import { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import { Check, CheckCheck, Circle, Mic, Camera, Image as ImageIcon, X, TriangleAlert, Clock, Pause, Smile, SendHorizontal, Keyboard, ArrowRight } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import Avatar from '../components/Avatar'
import EmojiPicker from '../components/EmojiPicker'
import Emo from '../components/Emo'
import BigEmoji from '../components/BigEmoji'
import { loadLottie, loadManifest, loadTgsJson, useTgsReady } from '../lib/tgsEmoji'
import Love from '../components/Love'
import VoicePlayer from '../components/ui/VoicePlayer'
import { askConfirm } from '../components/ui/Confirm'

type Att = { id: string; message_id: string; path: string; mime: string; duration_ms: number | null }
type Msg = { id: string; client_id: string; sender_id: string; body: string | null; kind: 'text' | 'image' | 'file' | 'voice'; reply_to: string | null
  delivered_at: string | null; read_at: string | null; deleted_at: string | null; created_at: string; message_attachments?: Att[] }
type Pending = { client_id: string; body: string; reply_to: string | null; failed: boolean; at?: number }
const SEL = '*, message_attachments(*)'
const MAX = 20000, COLLAPSE = 900
const dayLabel = (iso: string) => { const d = new Date(iso), t = new Date(), y = new Date(); y.setDate(t.getDate() - 1); const same = (a: Date, b: Date) => a.toDateString() === b.toDateString(); return same(d, t) ? 'النهارده' : same(d, y) ? 'امبارح' : d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }) }
const SEG: { segment: (s: string) => Iterable<{ segment: string }> } | null = typeof Intl !== 'undefined' && (Intl as unknown as { Segmenter?: new (l?: string, o?: object) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter ? new (Intl as unknown as { Segmenter: new (l?: string, o?: object) => { segment: (s: string) => Iterable<{ segment: string }> } }).Segmenter(undefined, { granularity: 'grapheme' }) : null
const EMO = /^[\p{Extended_Pictographic}\p{Emoji_Component}\u200d\ufe0f\s]+$/u
/** عدد الإيموجي لو الرسالة إيموجي فقط (1 إلى 3)، وإلا 0 — زي واتساب بتتكبّر بدون فقاعة */
function emojiOnly(t: string): number { const s = t.trim(); if (!s || s.length > 40 || !EMO.test(s) || !/\p{Extended_Pictographic}/u.test(s)) return 0; const n = SEG ? [...SEG.segment(s)].filter(x => x.segment.trim()).length : [...s].length; return n === 1 ? 1 : 0 }
const dirOf = (t: string): 'rtl' | 'ltr' => { const m = t.match(/[A-Za-z\u0590-\u08FF]/); return m && /[A-Za-z]/.test(m[0]) ? 'ltr' : 'rtl' }
const EMO_SIZE = ['', '6rem']
function LongText({ text }: { text: string }) {
  const [open, setOpen] = useState(false), long = text.length > COLLAPSE
  return <p className="whitespace-pre-wrap break-words"><Emo>{long && !open ? text.slice(0, COLLAPSE).trimEnd() + '…' : text}</Emo>{long && <button className="block mt-1 text-sm font-bold" style={{ color: 'var(--primary)' }} onClick={() => setOpen(!open)}>{open ? 'عرض أقل' : `قراءة المزيد (${text.length.toLocaleString('ar-EG')} حرف)`}</button>}<span className="inline-block w-[4.8rem]" aria-hidden /></p>
}

function Media(props: { att: Att; mine?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(false)
  useEffect(() => { const el = ref.current; if (!el || seen) return; const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setSeen(true); io.disconnect() } }, { rootMargin: '700px' }); io.observe(el); return () => io.disconnect() }, [seen])
  return <div ref={ref}>{seen ? <MediaInner {...props} /> : <div className="w-56 h-36 rounded-xl bg-white/5" />}</div>
}
function MediaInner({ att, mine }: { att: Att; mine?: boolean }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => { supabase.storage.from('chat').createSignedUrl(att.path, 3600).then(({ data }) => setUrl(data?.signedUrl)) }, [att.path])
  if (!url) return <p className="text-xs opacity-60">...</p>
  if (att.mime.startsWith('image/')) return <a href={url} target="_blank" rel="noreferrer"><img src={url} loading="lazy" alt="" className="rounded-xl max-h-64" /></a>
  if (att.mime.startsWith('audio/')) return <VoicePlayer src={url} seed={att.id} durationMs={att.duration_ms} mine={mine} />
  return <a href={url} download className="underline">تنزيل الملف</a>
}

export default function Chat() {
  const nav = useNavigate(), loc = useLocation()
  const goBack = () => { if (loc.key !== 'default') nav(-1); else nav('/', { replace: true }) }
  const { me, partner } = useAuth()
  const pKey = `ol_pending_${me!.id}`
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [pending, setPending] = useState<Pending[]>(() => { try { return JSON.parse(localStorage.getItem(pKey) || '[]') } catch { return [] } })
  const [text, setText] = useState(''), [reply, setReply] = useState<Msg | null>(null)
  const [online, setOnline] = useState(false), [typing, setTyping] = useState(false), [err, setErr] = useState('')
  const [rec, setRec] = useState<'idle' | 'rec' | 'paused'>('idle'), [secs, setSecs] = useState(0)
  const chRef = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const recRef = useRef<MediaRecorder | null>(null), chunks = useRef<Blob[]>([]), recMime = useRef(''), sendOnStop = useRef(true), lastTyping = useRef(0), lastPing = useRef(0)
  const [hasMore, setHasMore] = useState(false), [loadingOld, setLoadingOld] = useState(false), scRef = useRef<HTMLDivElement>(null), innerRef = useRef<HTMLDivElement>(null), stick = useRef(true)
  const endRef = useRef<HTMLDivElement>(null), pendRef = useRef(pending), taRef = useRef<HTMLTextAreaElement>(null)
  const tgsReady = useTgsReady(), ovRef = useRef<HTMLDivElement>(null), taWrap = useRef<HTMLDivElement>(null)
  useEffect(() => { loadManifest(); loadLottie().catch(() => {}) }, [])
  useEffect(() => { if (!tgsReady) return; msgs.slice(-40).forEach(m => { if (m.body && !m.deleted_at && emojiOnly(m.body)) loadTgsJson(m.body.trim()).catch(() => {}) }) }, [tgsReady, msgs.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const [emoji, setEmoji] = useState(false), [menu, setMenu] = useState<string | null>(null), anim = useRef<Set<string>>(new Set()), known = useRef<Set<string>>(new Set()), ready = useRef(false)
  pendRef.current = pending

  const upsert = useCallback((m: Msg) => setMsgs(list => {
    const i = list.findIndex(x => x.id === m.id)
    if (i >= 0) { const c = [...list]; c[i] = { ...c[i], ...m, message_attachments: m.message_attachments ?? c[i].message_attachments }; return c }
    return [...list, m].sort((a, b) => a.created_at.localeCompare(b.created_at))
  }), [])
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('messages').select(SEL).order('created_at', { ascending: false }).limit(60)
    if (error) setErr('تعذّر تحميل الرسائل.'); else { setMsgs(((data as Msg[]) ?? []).reverse()); setHasMore((data?.length ?? 0) >= 60) }
    requestAnimationFrame(() => toBottom()); setTimeout(() => toBottom(), 350); setTimeout(() => { ready.current = true }, 800)
  }, [])

  useEffect(() => { localStorage.setItem(pKey, JSON.stringify(pending)) }, [pending, pKey])

  useEffect(() => {
    load(); let t: number
    const ch = supabase.channel('chat-room')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, p => { const m = p.new as Msg; if (m?.id) upsert(m) })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'message_attachments' }, p => {
        const a = p.new as Att
        setMsgs(l => l.map(m => m.id === a.message_id && !m.message_attachments?.some(x => x.id === a.id) ? { ...m, message_attachments: [...(m.message_attachments ?? []), a] } : m))
      })
      .on('broadcast', { event: 'typing' }, () => { setTyping(true); clearTimeout(t); t = window.setTimeout(() => setTyping(false), 2500) })
      .subscribe(s => { setOnline(s === 'SUBSCRIBED'); if (s === 'SUBSCRIBED') load() })
    chRef.current = ch
    return () => { clearTimeout(t); supabase.removeChannel(ch) }
  }, [load, upsert])

  // علامة قراءة عند ظهور رسائل من الطرف الآخر والتبويب مفتوح
  useEffect(() => {
    const mark = () => {
      const ids = msgs.filter(m => m.sender_id !== me!.id && !m.read_at).map(m => m.id)
      if (ids.length && document.visibilityState === 'visible') { const now = new Date().toISOString(); supabase.from('messages').update({ delivered_at: now, read_at: now }).in('id', ids).then(() => {}) }
    }
    mark(); document.addEventListener('visibilitychange', mark); return () => document.removeEventListener('visibilitychange', mark)
  }, [msgs, me])
  async function loadOlder(size = 400) {
    if (loadingOld || !hasMore || !msgs.length) return
    setLoadingOld(true)
    const { data, error } = await supabase.from('messages').select(SEL).lt('created_at', msgs[0].created_at).order('created_at', { ascending: false }).limit(size)
    if (error) { setErr('تعذّر تحميل الرسائل الأقدم.'); setHasMore(false); setLoadingOld(false); return }
    const older = ((data as Msg[]) ?? []).reverse(); older.forEach(m => known.current.add(m.id))
    setMsgs(l => { const ids = new Set(l.map(x => x.id)); return [...older.filter(x => !ids.has(x.id)), ...l] })
    setHasMore((data?.length ?? 0) >= size); setLoadingOld(false)
  }
  useEffect(() => { if (!hasMore || loadingOld || !msgs.length) return; const t = setTimeout(() => loadOlder(400), 350); return () => clearTimeout(t) }, [hasMore, loadingOld, msgs.length])
  const lastMsg = msgs[msgs.length - 1], lastId = lastMsg?.id, lastMine = lastMsg?.sender_id === me?.id
  function toBottom(smooth = false) { const sc = scRef.current; if (sc) sc.scrollTo({ top: sc.scrollHeight, behavior: smooth ? 'smooth' : 'auto' }) }
  useEffect(() => { if (!ready.current) { toBottom(); return } if (stick.current || lastMine) toBottom(true) }, [lastId, pending.length]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // لو المحتوى كبر (صورة اتحمّلت، مؤشر الكتابة، الكيبورد) وإنت تحت، يفضل ثابت تحت
    const sc = scRef.current, inner = innerRef.current; if (!sc || !inner) return
    const ro = new ResizeObserver(() => { if (stick.current) toBottom() }); ro.observe(inner); ro.observe(sc); return () => ro.disconnect()
  }, [])
  useEffect(() => { const el = document.documentElement; el.classList.add('chat-lock'); return () => el.classList.remove('chat-lock') }, [])
  useLayoutEffect(() => { const t = taRef.current, w = taWrap.current; if (!t || !w || w.dataset.m) return; const cs = getComputedStyle(t), sp = document.createElement('span'); sp.textContent = '😀'; sp.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font-size:${cs.fontSize};font-family:${cs.fontFamily};font-weight:${cs.fontWeight}`; document.body.appendChild(sp); const wd = sp.getBoundingClientRect().width; sp.remove(); if (wd > 4) { w.style.setProperty('--emo-w', wd + 'px'); w.dataset.m = '1' } }, [rec])
  useLayoutEffect(() => { const t = taRef.current; if (!t) return; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, innerHeight * 0.4) + 'px' }, [text, rec])
  function addEmoji(e: string) { const t = taRef.current, a = t?.selectionStart ?? text.length, b = t?.selectionEnd ?? text.length, v = text.slice(0, a) + e + text.slice(b); typed(v); requestAnimationFrame(() => { t?.focus(); t?.setSelectionRange(a + e.length, a + e.length) }) }

  async function push(p: Pending) {
    type R = { data: unknown; error: { code?: string } | null }
    const req = supabase.from('messages').insert({ client_id: p.client_id, sender_id: me!.id, body: p.body, kind: 'text', reply_to: p.reply_to }).select(SEL).single() as unknown as Promise<R>
    const res: R = await Promise.race([req, new Promise<R>(r => setTimeout(() => r({ data: null, error: { code: 'timeout' } }), 15000))])
    if (res.error && res.error.code !== '23505') return setPending(l => l.map(x => x.client_id === p.client_id ? { ...x, failed: true } : x))
    setPending(l => l.filter(x => x.client_id !== p.client_id))
    if (res.data) upsert(res.data as Msg); else load()
  }
  const dropPending = (id: string) => setPending(l => l.filter(x => x.client_id !== id))
  function send() {
    const body = text.trim(); if (!body) return
    if (body.length > MAX) return setErr(`الرسالة أطول من ${MAX.toLocaleString('ar-EG')} حرف.`)
    const p: Pending = { client_id: crypto.randomUUID(), body, reply_to: reply?.id ?? null, failed: false, at: Date.now() }
    setPending(l => [...l, p]); setText(''); setReply(null); setEmoji(false); setErr(''); push(p)
  }
  useEffect(() => { // إعادة المحاولة عند عودة الاتصال (نفس client_id يمنع التكرار)
    const f = () => pendRef.current.forEach(p => push({ ...p })); addEventListener('online', f); return () => removeEventListener('online', f)
  }, [])
  useEffect(() => { if (online) pending.filter(p => p.failed).forEach(p => push(p)) }, [online])
  useEffect(() => { pendRef.current.forEach(p => { if (p.at && Date.now() - p.at < 600000) push({ ...p, failed: false }); else setPending(l => l.map(x => x.client_id === p.client_id ? { ...x, failed: true } : x)) }) }, []) // رسالة معلّقة من آخر 10 دقايق بتتبعت تاني؛ الأقدم بتظهر بزر إعادة محاولة وحذف

  function typed(v: string) {
    setText(v); const n = Date.now()
    if (n - lastTyping.current > 1500) { lastTyping.current = n; chRef.current?.send({ type: 'broadcast', event: 'typing', payload: {} }) }
    if (v.trim() && !online && n - lastPing.current > 60000) { lastPing.current = n; supabase.rpc('send_typing').then(() => {}, () => {}) } // تنبيه "بيكتب" لو هي مش فاتحة الشات
  }
  async function sendFile(blob: Blob, kind: 'image' | 'voice', mime: string, duration?: number) {
    setErr('')
    const path = `${me!.id}/${crypto.randomUUID()}.${mime.split('/')[1]}`
    const up = await supabase.storage.from('chat').upload(path, blob, { contentType: mime })
    if (up.error) return setErr('تعذّر رفع الملف.')
    const { data: m, error } = await supabase.from('messages').insert({ client_id: crypto.randomUUID(), sender_id: me!.id, kind, body: null }).select('*').single()
    if (error || !m) return setErr('تعذّر الإرسال.')
    const { data: a } = await supabase.from('message_attachments').insert({ message_id: (m as Msg).id, path, mime, size_bytes: blob.size, duration_ms: duration ?? null }).select('*').single()
    upsert({ ...(m as Msg), message_attachments: a ? [a as Att] : [] })
  }
  function pickImage(f?: File) {
    if (!f) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) return setErr('نوع الصورة غير مسموح (JPG/PNG/WebP).')
    if (f.size > 10 * 1024 * 1024) return setErr('الصورة أكبر من 10MB.')
    sendFile(f, 'image', f.type)
  }
  async function startRec() {
    setErr('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mime = ['audio/webm', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t)) ?? ''
      if (!mime) { stream.getTracks().forEach(t => t.stop()); return setErr('متصفحك لا يدعم التسجيل الصوتي.') }
      recMime.current = mime; chunks.current = []; sendOnStop.current = true
      const r = new MediaRecorder(stream, { mimeType: mime }); recRef.current = r
      r.ondataavailable = e => e.data.size && chunks.current.push(e.data)
      r.onstop = () => { stream.getTracks().forEach(t => t.stop()); if (sendOnStop.current && chunks.current.length) sendFile(new Blob(chunks.current, { type: mime }), 'voice', mime, secsRef.current * 1000) }
      r.start(); setSecs(0); setRec('rec')
    } catch { setErr('لازم تسمح باستخدام الميكروفون من إعدادات المتصفح.') }
  }
  const secsRef = useRef(0); secsRef.current = secs
  useEffect(() => { if (rec !== 'rec') return; const i = setInterval(() => setSecs(s => s + 1), 1000); return () => clearInterval(i) }, [rec])
  function stopRec(sendIt: boolean) { sendOnStop.current = sendIt; recRef.current?.stop(); setRec('idle') }
  function togglePause() { const r = recRef.current; if (!r) return; if (rec === 'rec') { r.pause(); setRec('paused') } else { r.resume(); setRec('rec') } }

  async function del(m: Msg) { if (await askConfirm('حذف الرسالة للطرفين؟')) await supabase.from('messages').update({ deleted_at: new Date().toISOString() }).eq('id', m.id) }
  const tick = (m: Msg) => m.read_at ? <CheckCheck className="w-4 h-4" style={{ color: '#7dd3fc' }} strokeWidth={2} aria-label="تمت القراءة" /> : m.delivered_at ? <CheckCheck className="w-4 h-4" strokeWidth={2} aria-label="تم التسليم" /> : <Check className="w-4 h-4" strokeWidth={2} aria-label="تم الإرسال" />
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  const hasText = !!text.trim()
  const status = typing ? <span className="inline-flex items-center gap-1" style={{ color: 'var(--primary)' }}>بيكتب الآن<span className="wa-dots" aria-hidden><span /><span /><span /></span></span> : online ? 'متصل' : 'جاري الاتصال...'

  const listNodes = useMemo(() => (<>
        {msgs.length === 0 && pending.length === 0 && <p className="m-auto opacity-70 text-sm">ابدأ أول رسالة <Love /></p>}
        {msgs.map((m, i) => {
          const mine = m.sender_id === me!.id, big = !m.deleted_at && !m.message_attachments?.length && m.body ? emojiOnly(m.body) : 0, orig = m.reply_to ? msgs.find(x => x.id === m.reply_to) : null, prev = msgs[i - 1]
          const newDay = !prev || new Date(prev.created_at).toDateString() !== new Date(m.created_at).toDateString(), tail = newDay || prev.sender_id !== m.sender_id
          if (!known.current.has(m.id)) { known.current.add(m.id); if (ready.current) anim.current.add(m.id) }
          return (
            <div key={m.id} className={`flex flex-col ${i < msgs.length - 100 ? 'cv' : ''}`}>
              {newDay && <span className="wa-day">{dayLabel(m.created_at)}</span>}
              <div className={`wa-row ${mine ? 'mine self-start' : 'theirs self-end'} max-w-[86%] ${tail ? 'mt-2' : 'mt-0.5'} ${anim.current.has(m.id) ? 'wa-in' : ''}`}>
                <div dir={dirOf(m.body ?? '')} className={big ? 'wa-emoji' : `wa-bubble ${mine ? 'mine' : 'theirs'} ${tail ? 'tail' : ''}`} onClick={e => { e.stopPropagation(); if (big) { e.currentTarget.querySelector('.be')?.dispatchEvent(new CustomEvent('emo-play')); return } setMenu(menu === m.id ? null : m.id) }} onContextMenu={e => { if (big) { e.preventDefault(); setMenu(menu === m.id ? null : m.id) } }}>
                  {orig && <p className="text-xs opacity-75 border-r-2 pr-2 mb-1 truncate rounded-sm bg-black/15 py-1" style={{ borderColor: 'var(--primary)' }}>{orig.deleted_at ? 'رسالة محذوفة' : orig.body ? <Emo>{orig.body}</Emo> : (orig.kind === 'voice' ? 'رسالة صوتية' : 'صورة')}</p>}
                  {m.deleted_at ? <p className="text-sm opacity-60 italic">تم حذف الرسالة</p> : <>
                    {m.message_attachments?.map(a => <Media key={a.id} att={a} mine={mine} />)}
                    {m.body && (big ? <p className="wa-big leading-tight" style={{ fontSize: EMO_SIZE[big] }}><BigEmoji text={m.body.trim()} live={!mine && anim.current.has(m.id)} /></p> : <LongText text={m.body} />)}</>}
                  <span className={big ? 'wa-pill' : m.body && !m.deleted_at ? 'wa-meta' : 'flex justify-end items-center gap-1 text-[10.5px] opacity-70'}>{new Date(m.created_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}{mine && !m.deleted_at && tick(m)}</span>
                </div>
                {menu === m.id && !m.deleted_at && <div className="flex gap-4 text-xs px-2 mt-1 wa-in" onClick={e => e.stopPropagation()}>
                  <button onClick={() => { setReply(m); setMenu(null); taRef.current?.focus() }}>رد</button>
                  {m.body && <button onClick={() => { navigator.clipboard?.writeText(m.body!); setMenu(null) }}>نسخ</button>}
                  {mine && <button className="text-rose-300" onClick={() => { setMenu(null); del(m) }}>حذف</button>}</div>}
              </div>
            </div>)
        })}
        {pending.map(p => (
          <div key={p.client_id} className="wa-row mine self-start max-w-[86%] mt-0.5 wa-in">
            <div dir={dirOf(p.body)} className={emojiOnly(p.body) ? 'wa-emoji opacity-80' : 'wa-bubble mine opacity-80'}>{emojiOnly(p.body) ? <p className="wa-big leading-tight" style={{ fontSize: EMO_SIZE[emojiOnly(p.body)] }}><BigEmoji text={p.body.trim()} live /></p> : <LongText text={p.body} />}
              <span className={emojiOnly(p.body) ? 'wa-pill' : 'wa-meta'}>{p.failed ? <><button type="button" onClick={() => dropPending(p.client_id)} aria-label="حذف"><X className="w-3.5 h-3.5" /></button><button className="text-rose-300 flex items-center gap-1" onClick={() => { setPending(l => l.map(x => x.client_id === p.client_id ? { ...x, failed: false } : x)); push(p) }}><TriangleAlert className="w-3.5 h-3.5" aria-hidden />أعد المحاولة</button></> : <Clock className="w-3.5 h-3.5" aria-label="جاري الإرسال" />}</span></div>
          </div>))}
        {typing && <div className="wa-row theirs self-end mt-2 wa-in"><div className="wa-bubble theirs tail px-3 py-2.5 wa-dots" aria-label="بيكتب"><span /><span /><span /></div></div>}
  </>), [msgs, pending, typing, menu, me?.id, tgsReady])

  return (
    <div className="wa-chat fixed inset-0 flex flex-col max-w-2xl mx-auto" style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <header className="glass glass-blur rounded-t-none p-2.5 flex items-center gap-3">
        <button type="button" onClick={goBack} aria-label="رجوع" className="p-2 -mr-1 rounded-full active:bg-white/10"><ArrowRight className="w-6 h-6" strokeWidth={2} /></button>
        <Avatar path={partner?.avatar_path} name={partner?.display_name ?? '؟'} size={42} />
        <div className="min-w-0 flex-1"><p className="font-bold leading-tight truncate">{partner?.display_name ?? 'الشات'}</p><p className={`text-xs ${online || typing ? '' : 'text-amber-300'} opacity-80`}>{status}</p></div>
      </header>
      <div ref={scRef} className="flex-1 overflow-y-auto px-3 py-2 flex flex-col" onScroll={e => { const t = e.currentTarget; stick.current = t.scrollHeight - t.scrollTop - t.clientHeight < 160 }} onClick={() => { setMenu(null); setEmoji(false) }}>
        <div ref={innerRef} className="flex flex-col min-h-full">
        {msgs.length > 0 && <span className="wa-day">{hasMore ? 'جاري تحميل المحادثة كلها...' : 'بداية المحادثة'}</span>}
        {listNodes}
        <div ref={endRef} />
        </div>
      </div>
      {err && <p role="alert" className="text-rose-300 text-xs px-4 py-1">{err}</p>}
      {reply && <div className="glass rounded-none px-4 py-1.5 text-xs flex justify-between items-center border-r-4" style={{ borderRightColor: 'var(--primary)' }}><span className="truncate">رد على: {reply.body ?? 'مرفق'}</span><button onClick={() => setReply(null)} aria-label="إلغاء الرد"><X className="w-4 h-4" /></button></div>}
      {emoji && rec === 'idle' && <EmojiPicker onPick={addEmoji} />}
      <footer className="relative px-2 pt-1.5 pb-2 flex items-end gap-2">
        {rec === 'idle' ? <>
          <div className="wa-field">
            <button type="button" className="p-2 opacity-80 self-end" aria-label={emoji ? 'لوحة المفاتيح' : 'إيموجي'} onClick={() => { setEmoji(!emoji); if (emoji) taRef.current?.focus() }}>{emoji ? <Keyboard className="w-6 h-6" strokeWidth={1.75} /> : <Smile className="w-6 h-6" strokeWidth={1.75} />}</button>
            <div className="wa-ta" ref={taWrap}><div ref={ovRef} className="wa-ov" aria-hidden dir="auto"><Emo>{text}</Emo>{"\u200b"}</div><textarea ref={taRef} className="wa-text" rows={1} dir="auto" placeholder="اكتب رسالة..." value={text} maxLength={MAX} onChange={e => typed(e.target.value)} onFocus={() => setEmoji(false)} onScroll={e => { if (ovRef.current) ovRef.current.scrollTop = e.currentTarget.scrollTop }}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && window.innerWidth >= 768) { e.preventDefault(); send() } }} /></div>
            <label className="cursor-pointer p-2 opacity-80 self-end" aria-label="معرض الصور"><ImageIcon className="w-6 h-6" strokeWidth={1.75} /><input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => { pickImage(e.target.files?.[0]); e.target.value = '' }} /></label>
            <label className={`wa-cam cursor-pointer p-2 opacity-80 self-end ${hasText ? 'hide' : ''}`} aria-label="كاميرا"><Camera className="w-6 h-6" strokeWidth={1.75} /><input type="file" accept="image/*" capture="environment" hidden onChange={e => { pickImage(e.target.files?.[0]); e.target.value = '' }} /></label>
          </div>
          <button type="button" className="wa-send" onClick={hasText ? send : startRec} aria-label={hasText ? 'إرسال' : 'تسجيل صوتي'}>
            <Mic className={`wa-ic w-6 h-6 ${hasText ? 'out' : ''}`} strokeWidth={1.9} />
            <SendHorizontal className={`wa-ic send w-6 h-6 ${hasText ? '' : 'out'}`} style={{ transform: hasText ? 'scaleX(-1)' : undefined }} strokeWidth={1.9} />
          </button>
        </> : <>
          <div className="wa-field items-center px-4 py-2.5 gap-3"><span className="flex-1 text-sm flex items-center gap-2">{rec === 'rec' ? <Circle className="w-3 h-3 text-red-500 animate-pulse" fill="currentColor" aria-hidden /> : <Pause className="w-4 h-4" aria-hidden />}<span className="tabular-nums">{fmt(secs)}</span></span>
            <button className="text-sm opacity-90" onClick={togglePause}>{rec === 'rec' ? 'إيقاف مؤقت' : 'متابعة'}</button>
            <button className="text-sm text-rose-300" onClick={() => stopRec(false)}>إلغاء</button></div>
          <button type="button" className="wa-send" onClick={() => stopRec(true)} aria-label="إرسال"><SendHorizontal className="w-6 h-6" style={{ transform: 'scaleX(-1)' }} strokeWidth={1.9} /></button></>}
        {text.length > 15000 && <span className="absolute bottom-[4.2rem] left-4 text-[11px] opacity-70">{text.length.toLocaleString('ar-EG')} / {MAX.toLocaleString('ar-EG')}</span>}
      </footer>
    </div>)
}
