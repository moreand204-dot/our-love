import { FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import Love from '../components/Love'
import Emo from '../components/Emo'
import { Heart, Trash2, Mail } from 'lucide-react'
import { askConfirm } from '../components/ui/Confirm'
type R = { id: string; body: string; created_by: string; created_at: string }
export default function Reasons() {
  const { me, partner } = useAuth()
  const [list, setList] = useState<R[]>([]), [loading, setLoading] = useState(true), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const load = () => supabase.from('reasons').select('*').order('created_at').then(({ data, error }) => { if (error) setMsg('تعذّر التحميل (شغّل 014_reasons.sql).'); setList((data as R[]) ?? []); setLoading(false) })
  useEffect(() => { load() }, [])
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget, body = String(new FormData(form).get('body')).trim(); if (!body) return
    setBusy(true); const { error } = await supabase.from('reasons').insert({ body, created_by: me!.id }); setBusy(false)
    if (error) return setMsg('تعذّر الحفظ.'); setMsg(''); form.reset(); load()
  }
  async function del(r: R) { if (await askConfirm('حذف السبب ده؟')) { await supabase.from('reasons').delete().eq('id', r.id); load() } }
  const who = (id: string) => id === me?.id ? me.display_name : partner?.display_name ?? ''
  return (
    <main className="max-w-2xl mx-auto p-5 pb-40 space-y-5">
      <header className="text-center space-y-1 pt-2"><Heart className="w-9 h-9 mx-auto text-pink-400" fill="currentColor" aria-hidden /><h1 className="text-2xl font-bold">بحبك عشان... <Love /></h1><p className="text-sm opacity-70">{list.length.toLocaleString('ar-EG')} سبب لحد دلوقتي</p></header>
      <form onSubmit={add} className="glass p-4 space-y-3"><textarea name="body" className="input min-h-20" required maxLength={20000} placeholder="بحبك عشان..." /><button className="btn w-full" disabled={busy}>{busy ? '...' : 'ضيف سبب'}</button>{msg && <p role="alert" className="text-rose-300 text-sm">{msg}</p>}</form>
      {loading ? <p className="text-center opacity-70">...</p> : list.length === 0 ? <p className="glass p-8 text-center opacity-80">اكتب أول سبب <Love /></p> :
        <ol className="glass p-3 divide-y divide-white/10">{list.map((r, i) => (
          <li key={r.id} className="flex gap-3 py-3 px-1 items-start" style={{ animation: `rise .4s ease-out ${Math.min(i, 12) * 40}ms both` }}>
            <span className="shrink-0 w-7 h-7 rounded-full grid place-items-center text-xs font-bold" style={{ background: 'linear-gradient(135deg,var(--primary),var(--accent))' }}>{(i + 1).toLocaleString('ar-EG')}</span>
            <div className="flex-1 min-w-0"><p className="whitespace-pre-wrap leading-7"><Emo>{r.body}</Emo> <Heart className="inline-block w-3.5 h-3.5 text-pink-400 align-[-2px]" fill="currentColor" aria-hidden /></p><p className="text-[11px] opacity-50">{who(r.created_by)}</p></div>
            {r.created_by === me?.id && <button onClick={() => del(r)} aria-label="حذف" className="opacity-50 p-1"><Trash2 className="w-4 h-4" /></button>}</li>))}</ol>}
      <Link to="/surprises" className="btn w-full flex items-center justify-center gap-2"><Mail className="w-5 h-5" aria-hidden />رسالة أخيرة ليكي</Link>
    </main>)
}
