import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import { occurs } from '../lib/calendar'
import { since, nextAnniversary } from '../lib/journey'
import { Mail, CalendarDays, Music, Image as ImageIcon, Route, CalendarHeart, Star, Heart, Cake, History, type LucideIcon } from 'lucide-react'
import Love from '../components/Love'
import Avatar from '../components/Avatar'
import LoveCounter from '../components/LoveCounter'
import PushCard from '../components/PushCard'
type Settings = { started_on: string|null; home_quote: string; little_world_text: string }
type Ev = { id: string; title: string; event_date: string; repeat: 'none'|'yearly'|'monthly'; color: string }
type Photo = { id: string; path: string; title: string }
type Memo = { title: string; year: number }
const md = (d: string) => d.slice(5)
function nextEvent(evs: Ev[]) {
  const now = new Date(); let best: { ev: Ev; days: number } | null = null
  for (const ev of evs) for (let k = 0; k <= 366; k++) { const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k)
    if (occurs(ev, t.getFullYear(), t.getMonth() + 1, t.getDate())) { if (!best || k < best.days) best = { ev, days: k }; break } }
  return best
}
export default function Home() {
  const { me, partner, signOut } = useAuth()
  const [s, setS] = useState<Settings|null>(null), [err, setErr] = useState(false), [next, setNext] = useState<{ ev: Ev; days: number }|null>(null), [pic, setPic] = useState<{ url: string; title: string }|null>(null), [dreams, setDreams] = useState<{ done: number; total: number }|null>(null), [memos, setMemos] = useState<Memo[]>([]), [sent, setSent] = useState<'idle'|'ok'|'wait'>('idle')
  useEffect(() => {
    supabase.from('relationship_settings').select('*').single().then(({ data, error }) => error ? setErr(true) : setS(data as Settings))
    supabase.from('calendar_events').select('id,title,event_date,repeat,color').then(({ data }) => setNext(nextEvent((data as Ev[]) ?? [])))
    supabase.from('dreams').select('done_on').then(({ data }) => { const l = (data as { done_on: string|null }[]) ?? []; if (l.length) setDreams({ done: l.filter(x => x.done_on).length, total: l.length }) })
    Promise.all([supabase.from('milestones').select('title,happened_on'), supabase.from('photos').select('title,taken_on').not('taken_on', 'is', null)]).then(([m, p]) => {
      const t = new Date(), k = `${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`, y = t.getFullYear(), out: Memo[] = []
      ;((m.data as { title: string; happened_on: string }[]) ?? []).forEach(x => { if (md(x.happened_on) === k && +x.happened_on.slice(0, 4) < y) out.push({ title: x.title, year: +x.happened_on.slice(0, 4) }) })
      ;((p.data as { title: string; taken_on: string }[]) ?? []).forEach(x => { if (md(x.taken_on) === k && +x.taken_on.slice(0, 4) < y) out.push({ title: x.title || 'صورة من الألبوم', year: +x.taken_on.slice(0, 4) }) })
      setMemos(out.slice(0, 4)) })
    supabase.from('photos').select('*').limit(100).then(async ({ data }) => {
      const l = ((data as (Photo & { kind?: string })[]) ?? []).filter(x => x.kind !== 'video'); if (!l.length) return; const p = l[Math.floor(Math.random() * l.length)]
      const r = await supabase.storage.from('media').createSignedUrl(p.path, 3600); if (r.data?.signedUrl) setPic({ url: r.data.signedUrl, title: p.title })
    })
  }, [])
  const c = s?.started_on ? since(s.started_on) : null, ann = s?.started_on ? nextAnniversary(s.started_on) : null
  async function missYou() { const { error } = await supabase.rpc('send_miss_you'); setSent(error ? 'wait' : 'ok'); setTimeout(() => setSent('idle'), 3000) }
  return (
    <main className="max-w-3xl mx-auto p-5 pb-24 space-y-5">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">أهلًا يا {me?.display_name} <Love /></h1>
        <button onClick={signOut} className="text-sm opacity-70 underline">خروج</button>
      </header>
      <section className="glass p-6 text-center space-y-2">
        <h2 className="text-lg font-bold" style={{color:'var(--secondary)'}}>عالمنا الصغير <Love /></h2>
        <p className="opacity-90">{s?.little_world_text ?? (err ? 'تعذّر تحميل المحتوى.' : '...')}</p>
        <p className="text-sm opacity-70 pt-2">{s?.home_quote}</p>
      </section>
      <section className="glass p-6 text-center">
        <h3 className="text-sm opacity-70 mb-2">مدة حكايتنا</h3>
        {c && s?.started_on ? <><LoveCounter start={s.started_on} /><p className="text-sm opacity-70 mt-3">{c.totalDays.toLocaleString('ar-EG')} يوم مع بعض</p></>
           : <Link to="/settings" className="btn inline-block text-sm">حدد يوم بداية حكايتنا</Link>}
      </section>
      <PushCard compact />
      {ann && <section className="glass p-4 flex items-center gap-3"><Cake className="w-7 h-7 shrink-0" strokeWidth={1.5} aria-hidden /><div className="flex-1"><p className="text-xs opacity-60">الشهرية / السنوية الجاية</p><p className="font-bold">{ann.title}</p></div><span className="text-sm opacity-80">{ann.days === 0 ? 'النهارده!' : `بعد ${ann.days.toLocaleString('ar-EG')} يوم`}</span></section>}
      {partner && <button onClick={missYou} className="btn w-full flex items-center justify-center gap-2 py-3.5"><Heart className="w-5 h-5" fill="currentColor" aria-hidden />{sent === 'ok' ? `وصّلنا لـ ${partner.display_name} إنك وحشتها` : sent === 'wait' ? 'استنى شوية وجرب تاني' : `قول لـ ${partner.display_name} وحشتني`}</button>}
      <section className="grid grid-cols-2 gap-4">
        {[me, partner].map(p => p && (
          <div key={p.id} className="glass p-4 text-center space-y-1">
            <Avatar path={p.avatar_path} name={p.display_name} size={64} />
            <p className="font-bold">{p.display_name}</p>
            <p className="text-xs opacity-70">{p.bio || '—'}</p>
          </div>))}
      </section>
      {next && <Link to="/calendar" className="glass p-4 flex items-center gap-3" style={{ borderRight: `4px solid ${next.ev.color}` }}>
        <CalendarHeart className="w-7 h-7 shrink-0" strokeWidth={1.5} aria-hidden /><div className="flex-1 min-w-0"><p className="text-xs opacity-60">أقرب مناسبة</p><p className="font-bold truncate">{next.ev.title}</p></div>
        <span className="text-sm opacity-80 shrink-0">{next.days === 0 ? 'النهارده' : `بعد ${next.days} يوم`}</span></Link>}
      {memos.length > 0 && <section className="glass p-4 space-y-2"><h3 className="text-sm opacity-70 flex items-center gap-2"><History className="w-4 h-4" aria-hidden />في مثل هذا اليوم</h3>{memos.map((x, i) => <p key={i} className="flex justify-between gap-3"><span className="truncate">{x.title}</span><span className="text-xs opacity-60 shrink-0">{x.year}</span></p>)}</section>}
      {pic && <Link to="/album" className="block glass overflow-hidden"><img src={pic.url} alt={pic.title} className="w-full max-h-72 object-cover" /><p className="text-xs opacity-70 p-3">من ذكرياتنا{pic.title && ` — ${pic.title}`}</p></Link>}
      <section className="grid grid-cols-2 gap-3">
        {([['/journey', 'رحلتنا', Route], ['/reasons', 'بحبك عشان', Heart], ['/dreams', dreams ? `أحلامنا (${dreams.done.toLocaleString('ar-EG')}/${dreams.total.toLocaleString('ar-EG')})` : 'أحلامنا', Star], ['/surprises', 'رسالة ليك من القلب', Mail], ['/calendar', 'تقويم المناسبات', CalendarDays], ['/songs', 'أغانينا', Music], ['/album', 'صور هتفضل في القلب', ImageIcon]] as [string, string, LucideIcon][]).map(([to, l, Icon]) => <Link key={to} to={to} className="glass p-4 text-center text-sm flex flex-col items-center gap-2"><Icon className="w-6 h-6" strokeWidth={1.75} aria-hidden />{l}</Link>)}
      </section>
    </main>)
}
