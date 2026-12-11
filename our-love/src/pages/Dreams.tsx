import { FormEvent, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import Love from '../components/Love'
import Emo from '../components/Emo'
import { fmtDate } from '../components/ui/DatePicker'
import { Star, Circle, CheckCircle2, Trash2 } from 'lucide-react'
import { askConfirm } from '../components/ui/Confirm'
type Dream = { id: string; title: string; note: string; done_on: string | null; created_by: string; created_at: string }
const today = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}` }
export default function Dreams() {
  const { me, partner } = useAuth()
  const [list, setList] = useState<Dream[]>([]), [loading, setLoading] = useState(true), [msg, setMsg] = useState('')
  const load = () => supabase.from('dreams').select('*').order('created_at', { ascending: false }).then(({ data, error }) => { if (error) setMsg('تعذّر التحميل (شغّل 010_dreams_missyou.sql).'); setList((data as Dream[]) ?? []); setLoading(false) })
  useEffect(() => { load() }, [])
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form)
    const { error } = await supabase.from('dreams').insert({ title: String(f.get('title')).trim(), note: String(f.get('note')).trim(), created_by: me!.id })
    if (error) return setMsg('تعذّر الحفظ.'); setMsg(''); form.reset(); load()
  }
  async function toggle(d: Dream) { const { error } = await supabase.from('dreams').update({ done_on: d.done_on ? null : today() }).eq('id', d.id); if (!error) load() }
  async function del(d: Dream) { if (await askConfirm(`حذف "${d.title}"؟`)) { await supabase.from('dreams').delete().eq('id', d.id); load() } }
  const who = (id: string) => id === me?.id ? me.display_name : partner?.display_name ?? ''
  const done = list.filter(d => d.done_on), todo = list.filter(d => !d.done_on), pct = list.length ? Math.round(done.length / list.length * 100) : 0
  const row = (d: Dream) => <div key={d.id} className="glass p-3 flex items-start gap-3">
    <button onClick={() => toggle(d)} aria-label={d.done_on ? 'إلغاء التحقق' : 'تم تحقيقه'} className="pt-0.5">{d.done_on ? <CheckCircle2 className="w-6 h-6 text-emerald-300" /> : <Circle className="w-6 h-6 opacity-60" />}</button>
    <div className="flex-1 min-w-0"><p className={`font-bold ${d.done_on ? 'line-through opacity-60' : ''}`}><Emo>{d.title}</Emo></p>{d.note && <p className="text-xs opacity-70"><Emo>{d.note}</Emo></p>}
      <p className="text-[11px] opacity-50 mt-0.5">{who(d.created_by)}{d.done_on && ` · اتحقق ${fmtDate(d.done_on)}`}</p></div>
    {d.created_by === me?.id && <button onClick={() => del(d)} aria-label="حذف" className="opacity-60 p-1"><Trash2 className="w-4 h-4" /></button>}</div>
  return (
    <main className="max-w-2xl mx-auto p-5 pb-40 space-y-4">
      <h1 className="text-xl font-bold"><Star className="inline-block w-[1.1em] h-[1.1em] align-[-0.18em] ml-1.5" strokeWidth={1.75} aria-hidden />أحلامنا <Love /></h1>
      {list.length > 0 && <section className="glass p-4 space-y-2"><div className="flex justify-between text-sm"><span>اتحقق {done.length.toLocaleString('ar-EG')} من {list.length.toLocaleString('ar-EG')}</span><b>{pct.toLocaleString('ar-EG')}٪</b></div>
        <div className="h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'linear-gradient(90deg,var(--primary),var(--accent))', transition: 'width .5s' }} /></div></section>}
      <form onSubmit={add} className="glass p-4 space-y-3"><input name="title" className="input" placeholder="حلم أو حاجة نفسنا نعملها سوا..." required maxLength={120} />
        <input name="note" className="input" placeholder="تفاصيل (اختياري)" maxLength={20000} /><button className="btn w-full">إضافة للأحلام</button>{msg && <p role="alert" className="text-rose-300 text-sm">{msg}</p>}</form>
      {loading ? <p className="text-center opacity-70">...</p> : list.length === 0 ? <p className="glass p-8 text-center opacity-80">اكتبوا أول حلم لكم <Love /></p> : <>
        {todo.length > 0 && <section className="space-y-2"><h2 className="text-sm opacity-70">لسه جاية</h2>{todo.map(row)}</section>}
        {done.length > 0 && <section className="space-y-2"><h2 className="text-sm opacity-70">اتحققت</h2>{done.map(row)}</section>}</>}
    </main>)
}
