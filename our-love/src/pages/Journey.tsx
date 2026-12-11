import { FormEvent, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import { autoMarks, since } from '../lib/journey'
import DatePicker, { fmtDate } from '../components/ui/DatePicker'
import Select from '../components/ui/Select'
import FilePicker from '../components/ui/FilePicker'
import Love from '../components/Love'
import Emo from '../components/Emo'
import { Sparkles, Heart, Plane, Gift, HeartHandshake, PartyPopper, Flag, Image as ImageIcon, Trophy, Route, Plus, ArrowDownUp, Star, CalendarDays } from 'lucide-react'
import { askConfirm } from '../components/ui/Confirm'
type Kind = 'first' | 'moment' | 'trip' | 'gift' | 'promise' | 'celebration'
type Ms = { id: string; title: string; description: string; happened_on: string; kind: Kind; photo_path: string | null; created_by: string }
type Photo = { id: string; path: string; title: string; taken_on: string | null; kind?: 'image' | 'video'; thumb_path?: string | null }
type Item = { key: string; date: string; kind: Kind | 'start' | 'auto' | 'photos' | 'dream' | 'event'; title: string; desc?: string; photos?: string[]; ms?: Ms }
const KINDS: { value: Kind; label: string; icon: ReactNode }[] = [
  { value: 'first', label: 'أول مرة', icon: <Sparkles className="w-3.5 h-3.5" /> }, { value: 'moment', label: 'لحظة حلوة', icon: <Heart className="w-3.5 h-3.5" fill="currentColor" /> },
  { value: 'trip', label: 'مشوار / سفر', icon: <Plane className="w-3.5 h-3.5" /> }, { value: 'gift', label: 'هدية', icon: <Gift className="w-3.5 h-3.5" /> },
  { value: 'promise', label: 'وعد', icon: <HeartHandshake className="w-3.5 h-3.5" /> }, { value: 'celebration', label: 'احتفال', icon: <PartyPopper className="w-3.5 h-3.5" /> }]
const icon = (k: Item['kind']) => k === 'start' ? <Flag className="w-3.5 h-3.5" /> : k === 'auto' ? <Trophy className="w-3.5 h-3.5" /> : k === 'photos' ? <ImageIcon className="w-3.5 h-3.5" /> : k === 'dream' ? <Star className="w-3.5 h-3.5" fill="currentColor" /> : k === 'event' ? <CalendarDays className="w-3.5 h-3.5" /> : KINDS.find(x => x.value === k)!.icon
export default function Journey() {
  const { me, partner } = useAuth()
  const [extra, setExtra] = useState<Item[]>([]), [start, setStart] = useState<string | null>(null), [ms, setMs] = useState<Ms[]>([]), [photos, setPhotos] = useState<Photo[]>([]), [urls, setUrls] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true), [asc, setAsc] = useState(true), [adding, setAdding] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState('')
  const load = useCallback(async () => {
    const [r, m, p] = await Promise.all([supabase.from('relationship_settings').select('started_on').single(), supabase.from('milestones').select('*').order('happened_on'),
      supabase.from('photos').select('*').not('taken_on', 'is', null).limit(300)])
    setStart((r.data as { started_on: string | null } | null)?.started_on ?? null); const mm = (m.data as Ms[]) ?? [], pp = (p.data as Photo[]) ?? []; setMs(mm); setPhotos(pp); setLoading(false)
    const [dr, ev] = await Promise.all([supabase.from('dreams').select('id,title,note,done_on').not('done_on', 'is', null), supabase.from('calendar_events').select('id,title,description,event_date').eq('repeat', 'none')])
    const t = new Date(), td = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
    setExtra([...((dr.data as { id: string; title: string; note: string; done_on: string }[]) ?? []).map(d => ({ key: 'd' + d.id, date: d.done_on, kind: 'dream' as const, title: `حلم اتحقق: ${d.title}`, desc: d.note })),
      ...((ev.data as { id: string; title: string; description: string; event_date: string }[]) ?? []).filter(e => e.event_date <= td).map(e => ({ key: 'e' + e.id, date: e.event_date, kind: 'event' as const, title: e.title, desc: e.description }))])
    const paths = [...pp.map(x => x.kind === 'video' ? x.thumb_path : x.path).filter(Boolean) as string[], ...mm.map(x => x.photo_path).filter(Boolean) as string[]]
    if (paths.length) { const { data } = await supabase.storage.from('media').createSignedUrls(paths, 3600); const o: Record<string, string> = {}; data?.forEach(d => { if (d.path && d.signedUrl) o[d.path] = d.signedUrl }); setUrls(o) }
  }, [])
  useEffect(() => { load() }, [load])
  const items = useMemo(() => {
    const out: Item[] = []
    if (start) { out.push({ key: 'start', date: start, kind: 'start', title: 'بداية حكايتنا' }); autoMarks(start).forEach((a, i) => out.push({ key: 'a' + i, date: a.date, kind: 'auto', title: a.title })) }
    ms.forEach(x => out.push({ key: x.id, date: x.happened_on, kind: x.kind, title: x.title, desc: x.description, photos: x.photo_path ? [x.photo_path] : [], ms: x }))
    out.push(...extra)
    const by: Record<string, Photo[]> = {}; photos.forEach(p => { (by[p.taken_on!] ??= []).push(p) })
    Object.entries(by).forEach(([d, l]) => out.push({ key: 'p' + d, date: d, kind: 'photos', title: l.length > 1 ? `${l.length} ذكريات من اليوم ده` : (l[0].title || 'صورة من الألبوم'), photos: l.map(x => (x.kind === 'video' ? x.thumb_path : x.path) ?? '') }))
    return out.sort((a, b) => asc ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date))
  }, [start, ms, photos, extra, asc])
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form), file = f.get('photo') as File; setMsg('')
    if (!f.get('date')) return setMsg('اختار تاريخ اللحظة.')
    let photo_path: string | null = null
    setBusy(true)
    if (file?.size) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) { setBusy(false); return setMsg('الصورة JPG/PNG/WebP وأقل من 10MB.') }
      photo_path = `${me!.id}/journey/${crypto.randomUUID()}.${file.type.split('/')[1]}`
      const up = await supabase.storage.from('media').upload(photo_path, file, { contentType: file.type }); if (up.error) { setBusy(false); return setMsg('تعذّر رفع الصورة.') }
    }
    const { error } = await supabase.from('milestones').insert({ title: String(f.get('title')).trim(), description: String(f.get('description')).trim(), happened_on: f.get('date'), kind: f.get('kind'), photo_path, created_by: me!.id })
    if (error) { if (photo_path) await supabase.storage.from('media').remove([photo_path]); setMsg('تعذّر الحفظ.') } else { form.reset(); setAdding(false); load() }
    setBusy(false)
  }
  async function del(x: Ms) { if (!await askConfirm(`حذف "${x.title}"؟`)) return; const { error } = await supabase.from('milestones').delete().eq('id', x.id); if (!error) { if (x.photo_path) await supabase.storage.from('media').remove([x.photo_path]); load() } }
  const who = (id: string) => id === me?.id ? me.display_name : partner?.display_name ?? ''
  const c = start ? since(start) : null
  return (
    <main className="max-w-2xl mx-auto p-5 pb-40 space-y-4">
      <h1 className="text-xl font-bold"><Route className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em] ml-1.5" strokeWidth={1.75} aria-hidden />رحلتنا <Love /></h1>
      {c ? <section className="glass p-5 text-center"><p className="text-sm opacity-70">من يوم {fmtDate(start!)}</p><p className="text-3xl font-bold mt-1">{c.totalDays.toLocaleString('ar-EG')} يوم</p><p className="text-xs opacity-70 mt-1">{c.years} سنة · {c.months} شهر · {c.days} يوم</p></section>
        : !loading && <section className="glass p-5 text-center text-sm opacity-80">حدد تاريخ بداية حكايتنا من الإعدادات وهتظهر المحطات التلقائية هنا (100 يوم، كل شهر، كل سنة).</section>}
      <div className="flex gap-2">
        <button onClick={() => setAdding(!adding)} className="btn flex-1 flex items-center justify-center gap-2"><Plus className="w-5 h-5" aria-hidden />لحظة جديدة</button>
        <button onClick={() => setAsc(!asc)} className="glass px-4 flex items-center gap-2 text-sm" aria-label="عكس الترتيب"><ArrowDownUp className="w-4 h-4" aria-hidden />{asc ? 'الأقدم أولًا' : 'الأحدث أولًا'}</button></div>
      {adding && <form onSubmit={add} className="glass p-4 space-y-3">
        <input name="title" className="input" placeholder="إيه اللي حصل؟" required maxLength={100} />
        <textarea name="description" className="input min-h-20" placeholder="احكي اللحظة (اختياري)" maxLength={20000} />
        <div className="grid grid-cols-2 gap-3"><DatePicker name="date" placeholder="امتى؟" required /><Select name="kind" title="نوع اللحظة" options={KINDS.map(k => ({ value: k.value, label: k.label }))} defaultValue="moment" /></div>
        <FilePicker name="photo" accept="image/jpeg,image/png,image/webp" label="صورة للّحظة (اختياري)" />
        <button className="btn w-full" disabled={busy}>{busy ? 'جاري الحفظ...' : 'حفظ في رحلتنا'}</button>{msg && <p role="alert" className="text-rose-300 text-sm">{msg}</p>}</form>}
      {loading ? <p className="text-center opacity-70">...</p> : items.length === 0 ? <p className="glass p-8 text-center opacity-80">رحلتنا لسه في أولها. ضيف أول لحظة <Love /></p> :
        <div className="relative pr-10">
          <div className="tl-line" aria-hidden />
          {items.map(it => (
            <article key={it.key} className="relative mb-4">
              <span className="tl-dot text-white" aria-hidden>{icon(it.kind)}</span>
              <div className={`glass p-4 space-y-2 ${it.kind === 'auto' || it.kind === 'start' ? 'text-center' : ''}`} style={it.kind === 'auto' || it.kind === 'start' ? { background: 'rgba(167,139,250,.14)' } : undefined}>
                <p className="text-[11px] opacity-60">{fmtDate(it.date)}</p>
                <h2 className="font-bold"><Emo>{it.title}</Emo></h2>
                {it.desc && <p className="text-sm opacity-85 whitespace-pre-wrap"><Emo>{it.desc}</Emo></p>}
                {it.photos && it.photos.length > 0 && <div className={`grid gap-1.5 ${it.photos.length > 1 ? 'grid-cols-3' : ''}`}>{it.photos.slice(0, 6).map(p => urls[p] ? <img key={p} src={urls[p]} loading="lazy" alt="" className={`w-full rounded-xl object-cover ${it.photos!.length > 1 ? 'aspect-square' : 'max-h-72'}`} /> : <div key={p} className="aspect-square rounded-xl bg-white/5" />)}</div>}
                {it.ms && <p className="text-[11px] opacity-50 flex justify-between"><span>{who(it.ms.created_by)}</span>{it.ms.created_by === me?.id && <button onClick={() => del(it.ms!)} className="text-rose-300 underline">حذف</button>}</p>}
              </div>
            </article>))}
        </div>}
    </main>)
}
