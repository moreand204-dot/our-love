import { useCallback, useEffect, useState } from 'react'
import { Bell, BellOff } from 'lucide-react'
import { diagnose, disablePush, enablePush, pushState, resyncPush, testPush, type Check, type PushState } from '../lib/push'
/** تفعيل الإشعارات خارج الموقع (Web Push). compact = بانر صغير في الرئيسية بيظهر لو الإشعارات مش مفعّلة */
export default function PushCard({ compact }: { compact?: boolean }) {
  const [st, setSt] = useState<PushState | null>(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [rep, setRep] = useState<Check[] | null>(null)
  const refresh = useCallback(async () => setSt(await pushState()), [])
  useEffect(() => { refresh().then(() => resyncPush()) }, [refresh])
  const on = async () => { setBusy(true); setMsg(''); const r = await enablePush(); setBusy(false); if (!r.ok) setMsg(r.why ?? ''); refresh() }
  const off = async () => { setBusy(true); await disablePush(); setBusy(false); refresh() }
  const check = async () => { setBusy(true); setRep(null); setRep(await diagnose()); setBusy(false) }
  if (!st) return null
  if (compact) return st === 'off' ? <button onClick={on} disabled={busy} className="glass w-full p-4 flex items-center gap-3 text-right"><Bell className="w-6 h-6 shrink-0" aria-hidden /><span className="flex-1 text-sm">فعّل الإشعارات عشان توصلك الرسايل و"وحشتني" حتى والموقع مقفول</span><span className="btn text-xs px-3 py-1.5">تفعيل</span></button> : null
  return (
    <div className="glass p-4 space-y-3">
      <p className="font-bold flex items-center gap-2">{st === 'on' ? <Bell className="w-5 h-5" aria-hidden /> : <BellOff className="w-5 h-5" aria-hidden />}الإشعارات خارج الموقع</p>
      {st === 'unsupported' && <p className="text-sm opacity-80">المتصفح ده مش بيدعم الإشعارات. على الآيفون: ثبّت الموقع على الشاشة الرئيسية الأول (مشاركة ← إضافة إلى الشاشة الرئيسية).</p>}
      {st === 'denied' && <p className="text-sm text-amber-300">الإشعارات متقفلة للموقع. افتح إعدادات المتصفح ← إعدادات الموقع ← الإشعارات ← سماح.</p>}
      {st === 'off' && <><p className="text-sm opacity-80">الرسايل و"وحشتني" هتوصلك حتى لو الموقع مقفول، ولو النت كان واقع هتوصل أول ما يرجع.</p><button className="btn w-full" onClick={on} disabled={busy}>{busy ? '...' : 'تفعيل الإشعارات'}</button></>}
      {st === 'on' && <><p className="text-sm text-emerald-300">الإشعارات شغالة على الجهاز ده.</p>
        <div className="flex gap-2"><button className="btn flex-1" onClick={() => testPush()}>جرّب إشعار</button><button className="glass px-4" onClick={off} disabled={busy}>إيقاف</button></div>
        <p className="text-[11px] opacity-60 leading-5">إشعار "وحشتني" بيظهر بنغمة واهتزاز قوي ومش بيختفي لحد ما تفتحه. لو موبايلك صامت أو على عدم الإزعاج: من إعدادات أندرويد ← التطبيقات ← الموقع (أو Chrome) ← الإشعارات ← فعّل "تجاوز عدم الإزعاج" وخلّي الصوت والاهتزاز شغّالين.</p></>}
      {msg && <p role="alert" className="text-rose-300 text-sm">{msg}</p>}
      {st !== 'unsupported' && <button type="button" onClick={check} disabled={busy} className="glass w-full py-2.5 text-sm">{busy ? 'جاري الفحص... (حوالي 5 ثواني)' : 'فحص الإشعارات'}</button>}
      {rep && <ul className="space-y-1.5 text-sm">{rep.map((c, i) => <li key={i} className={c.ok ? 'text-emerald-300' : 'text-amber-300'}>{c.ok ? '✓ ' : '✗ '}{c.text}</li>)}</ul>}
    </div>)
}
