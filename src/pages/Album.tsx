import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import Love from '../components/Love'
import Emo from '../components/Emo'
import FilePicker from '../components/ui/FilePicker'
import DatePicker, { fmtDate } from '../components/ui/DatePicker'
import Select from '../components/ui/Select'
import { IMG, VID, MAX_IMG, MAX_VID, extOf, videoThumb } from '../lib/media'
import { Plus, Play, X, ChevronLeft, ChevronRight, Trash2, Pencil, Check, Image as ImageIcon, Film, FolderPlus } from 'lucide-react'
type Album = { id: string; title: string; description: string }
type Photo = { id: string; album_id: string | null; uploader_id: string; path: string; title: string; description: string; taken_on: string | null; created_at: string; kind?: 'image' | 'video'; thumb_path?: string | null }
type Filter = 'all' | 'image' | 'video'
export default function AlbumPage() {
  const { me, partner } = useAuth()
  const [albums, setAlbums] = useState<Album[]>([]), [photos, setPhotos] = useState<Photo[]>([]), [urls, setUrls] = useState<Record<string, string>>({})
  const [sel, setSel] = useState<string>('all'), [type, setType] = useState<Filter>('all'), [open, setOpen] = useState<number | null>(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [loading, setLoading] = useState(true), [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(false)
  const load = useCallback(async () => {
    const [a, p] = await Promise.all([supabase.from('albums').select('*').order('created_at'), supabase.from('photos').select('*').order('created_at', { ascending: false }).limit(300)])
    setAlbums((a.data as Album[]) ?? []); const ph = (p.data as Photo[]) ?? []; setPhotos(ph); setLoading(false)
    const paths = ph.flatMap(x => x.kind === 'video' ? [x.path, x.thumb_path].filter(Boolean) as string[] : [x.path])
    if (paths.length) { const { data } = await supabase.storage.from('media').createSignedUrls(paths, 3600); const m: Record<string, string> = {}; data?.forEach(d => { if (d.path && d.signedUrl) m[d.path] = d.signedUrl }); setUrls(m) }
  }, [])
  useEffect(() => { load() }, [load])
  const shown = useMemo(() => photos.filter(p => (sel === 'all' || p.album_id === sel) && (type === 'all' || (p.kind ?? 'image') === type)), [photos, sel, type])
  const cur = open !== null ? shown[open] : null
  const go = useCallback((d: number) => { setEditing(false); setOpen(i => i === null || !shown.length ? i : (i + d + shown.length) % shown.length) }, [shown.length])
  useEffect(() => { if (open === null) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); if (e.key === 'ArrowRight') go(-1); if (e.key === 'ArrowLeft') go(1) }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [open, go])
  const touchX = useRef<number | null>(null)
  async function newAlbum() {
    const title = prompt('اسم الألبوم؟')?.trim(); if (!title) return
    const { error } = await supabase.from('albums').insert({ title, created_by: me!.id }); if (error) setMsg('تعذّر إنشاء الألبوم.'); else load()
  }
  async function upload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form), file = f.get('file') as File; setMsg('')
    const isVid = VID.includes(file?.type), isImg = IMG.includes(file?.type)
    if (!file?.size || (!isVid && !isImg)) return setMsg('اختار صورة (JPG/PNG/WebP) أو فيديو (MP4/WebM/MOV).')
    if (file.size > (isVid ? MAX_VID : MAX_IMG)) return setMsg(isVid ? 'الفيديو أكبر من 50MB.' : 'الصورة أكبر من 10MB.')
    setBusy(true)
    const base = `${me!.id}/${isVid ? 'videos' : 'photos'}/${crypto.randomUUID()}`, path = `${base}.${extOf(file.type)}`
    const up = await supabase.storage.from('media').upload(path, file, { contentType: file.type })
    if (up.error) { setBusy(false); return setMsg(isVid ? 'تعذّر رفع الفيديو (تأكد إنك شغّلت 009_videos.sql).' : 'تعذّر رفع الصورة.') }
    let thumb_path: string | null = null
    if (isVid) { const b = await videoThumb(file); if (b) { const tp = `${base}_thumb.jpg`; const t = await supabase.storage.from('media').upload(tp, b, { contentType: 'image/jpeg' }); if (!t.error) thumb_path = tp } }
    const row: Record<string, unknown> = { uploader_id: me!.id, path, album_id: f.get('album_id') || null, title: String(f.get('title')).trim(), description: String(f.get('description')).trim(), taken_on: f.get('taken_on') || null }
    if (isVid) Object.assign(row, { kind: 'video', thumb_path, mime: file.type })
    const { error } = await supabase.from('photos').insert(row)
    if (error) { await supabase.storage.from('media').remove([path, ...(thumb_path ? [thumb_path] : [])]); setMsg('تعذّر الحفظ.') } else { form.reset(); setAdding(false); load() }
    setBusy(false)
  }
  async function del(p: Photo) {
    if (!confirm(p.kind === 'video' ? 'حذف الفيديو نهائيًا؟' : 'حذف الصورة نهائيًا؟')) return
    const { error } = await supabase.from('photos').delete().eq('id', p.id)
    if (!error) { await supabase.storage.from('media').remove([p.path, ...(p.thumb_path ? [p.thumb_path] : [])]); setOpen(null); load() }
  }
  async function saveEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!cur) return; const f = new FormData(e.currentTarget)
    const { error } = await supabase.from('photos').update({ title: String(f.get('title')).trim(), description: String(f.get('description')).trim(), taken_on: f.get('taken_on') || null }).eq('id', cur.id)
    if (!error) { setEditing(false); load() }
  }
  const who = (id: string) => id === me?.id ? me.display_name : partner?.display_name ?? '—'
  const nImg = photos.filter(p => (p.kind ?? 'image') === 'image').length, nVid = photos.length - nImg
  const chip = (on: boolean) => `px-4 py-1.5 rounded-full whitespace-nowrap text-sm ${on ? 'dp-sel' : 'glass opacity-80'}`
  return (
    <main className="max-w-3xl mx-auto p-5 pb-40 space-y-4">
      <header className="flex items-end justify-between gap-3">
        <div><h1 className="text-xl font-bold">صور وفيديوهات هتفضل في القلب <Love /></h1>
          <p className="text-xs opacity-60 mt-1 flex gap-3"><span className="inline-flex items-center gap-1"><ImageIcon className="w-3.5 h-3.5" aria-hidden />{nImg.toLocaleString('ar-EG')}</span><span className="inline-flex items-center gap-1"><Film className="w-3.5 h-3.5" aria-hidden />{nVid.toLocaleString('ar-EG')}</span></p></div>
        <button onClick={() => setAdding(!adding)} className="btn flex items-center gap-1.5 text-sm shrink-0">{adding ? <X className="w-4 h-4" aria-hidden /> : <Plus className="w-4 h-4" aria-hidden />}{adding ? 'إغلاق' : 'إضافة'}</button></header>
      {adding && <form onSubmit={upload} className="glass p-4 space-y-3">
        <FilePicker name="file" kind="media" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" label="اختار صورة أو فيديو" required />
        <input name="title" className="input" placeholder="عنوان" maxLength={80} />
        <textarea name="description" className="input min-h-20" placeholder="وصف الذكرى" maxLength={20000} />
        <div className="grid grid-cols-2 gap-3"><DatePicker name="taken_on" placeholder="تاريخ الذكرى" />
          <Select name="album_id" title="الألبوم" options={[{ value: '', label: 'بدون ألبوم' }, ...albums.map(a => ({ value: a.id, label: a.title }))]} /></div>
        <button className="btn w-full" disabled={busy}>{busy ? 'جاري الرفع... (الفيديو ممكن ياخد وقت)' : 'رفع'}</button></form>}
      {msg && <p role="alert" className="text-rose-300 text-sm">{msg}</p>}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {([['all', 'الكل'], ['image', 'صور'], ['video', 'فيديو']] as [Filter, string][]).map(([k, l]) => <button key={k} onClick={() => setType(k)} className={chip(type === k)}>{l}</button>)}</div>
      <div className="flex gap-2 overflow-x-auto items-center pb-1">
        {[{ id: 'all', title: 'كل الألبومات' }, ...albums].map(a => <button key={a.id} onClick={() => setSel(a.id)} className={chip(sel === a.id)}>{a.title}</button>)}
        <button onClick={newAlbum} className="px-3 whitespace-nowrap text-sm flex items-center gap-1 opacity-80"><FolderPlus className="w-4 h-4" aria-hidden />ألبوم جديد</button></div>
      {loading ? <p className="text-center opacity-70">...</p> : shown.length === 0 ? <p className="glass p-8 text-center opacity-80">مفيش حاجة هنا لسه. ضيف أول ذكرى <Love /></p> :
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">{shown.map((p, i) => { const v = p.kind === 'video', src = v ? (p.thumb_path ? urls[p.thumb_path] : undefined) : urls[p.path]
          return <button key={p.id} onClick={() => setOpen(i)} className="relative aspect-square overflow-hidden rounded-2xl glass group">
            {src ? <img src={src} loading="lazy" decoding="async" alt={p.title} className="w-full h-full object-cover transition-transform duration-300 group-active:scale-105" /> : <div className="w-full h-full grid place-items-center" style={{ background: 'linear-gradient(135deg,rgba(244,114,182,.25),rgba(167,139,250,.25))' }}>{v && <Film className="w-8 h-8 opacity-60" />}</div>}
            {v && <span className="absolute top-2 left-2 w-8 h-8 rounded-full bg-black/55 backdrop-blur grid place-items-center"><Play className="w-4 h-4 ml-0.5" fill="currentColor" aria-hidden /></span>}
            {p.title && <span className="absolute inset-x-0 bottom-0 px-2.5 pb-2 pt-6 text-xs text-right truncate" style={{ background: 'linear-gradient(transparent,rgba(0,0,0,.65))' }}>{p.title}</span>}</button> })}</div>}
      {cur && <div className="fixed inset-0 z-50 bg-black/90 flex flex-col" role="dialog" aria-modal
        onTouchStart={e => { touchX.current = e.touches[0].clientX }} onTouchEnd={e => { const s = touchX.current; touchX.current = null; if (s === null || editing) return; const d = e.changedTouches[0].clientX - s; if (Math.abs(d) > 60) go(d > 0 ? -1 : 1) }}>
        <div className="flex items-center justify-between p-3 text-sm"><span className="opacity-70">{(open! + 1).toLocaleString('ar-EG')} / {shown.length.toLocaleString('ar-EG')}</span><button onClick={() => setOpen(null)} aria-label="إغلاق" className="p-2"><X className="w-6 h-6" /></button></div>
        <div className="flex-1 min-h-0 relative grid place-items-center px-2">
          {cur.kind === 'video' ? <video key={cur.id} src={urls[cur.path]} poster={cur.thumb_path ? urls[cur.thumb_path] : undefined} controls playsInline autoPlay className="max-w-full max-h-full rounded-xl" />
            : <img key={cur.id} src={urls[cur.path]} alt={cur.title} className="max-w-full max-h-full object-contain rounded-xl" />}
          {shown.length > 1 && <><button onClick={() => go(-1)} aria-label="السابق" className="hidden md:grid absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 place-items-center"><ChevronRight className="w-6 h-6" /></button>
            <button onClick={() => go(1)} aria-label="التالي" className="hidden md:grid absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 place-items-center"><ChevronLeft className="w-6 h-6" /></button></>}</div>
        <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-2 max-w-xl w-full mx-auto">
          {editing ? <form onSubmit={saveEdit} className="space-y-2"><input name="title" defaultValue={cur.title} className="input" placeholder="عنوان" maxLength={80} /><textarea name="description" defaultValue={cur.description} className="input min-h-20" placeholder="وصف" maxLength={20000} />
            <DatePicker name="taken_on" defaultValue={cur.taken_on} placeholder="تاريخ الذكرى" />
            <div className="flex gap-2"><button className="btn flex-1 flex items-center justify-center gap-1"><Check className="w-4 h-4" />حفظ</button><button type="button" onClick={() => setEditing(false)} className="glass px-4">إلغاء</button></div></form> : <>
            {cur.title && <h2 className="font-bold"><Emo>{cur.title}</Emo></h2>}{cur.description && <p className="text-sm opacity-80 whitespace-pre-wrap"><Emo>{cur.description}</Emo></p>}
            <p className="text-xs opacity-60">{who(cur.uploader_id)}{cur.taken_on && ` · ${fmtDate(cur.taken_on)}`}</p>
            {cur.uploader_id === me?.id && <div className="flex gap-4 text-sm pt-1"><button onClick={() => setEditing(true)} className="flex items-center gap-1 opacity-80"><Pencil className="w-4 h-4" aria-hidden />تعديل</button><button onClick={() => del(cur)} className="flex items-center gap-1 text-rose-300"><Trash2 className="w-4 h-4" aria-hidden />حذف</button></div>}</>}
        </div>
      </div>}
    </main>)
}
