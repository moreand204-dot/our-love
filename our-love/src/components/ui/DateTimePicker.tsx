import { useEffect, useRef, useState } from 'react'
import { CalendarClock, ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react'
import Sheet from './Sheet'
import { dim } from '../../lib/calendar'
const DAYS = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'], MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
const p2 = (n: number) => String(n).padStart(2, '0')
const show = (v: string) => { const d = new Date(v); if (isNaN(+d)) return ''; return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()} — ${d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' })}` }
/** اختيار تاريخ ووقت بتصميم الموقع (بدل نافذة الأندرويد الأصلية). القيمة YYYY-MM-DDTHH:mm بتوقيت جهازك */
export default function DateTimePicker({ name, placeholder = 'اختار الموعد', defaultValue = '' }: { name: string; placeholder?: string; defaultValue?: string }) {
  const [val, setVal] = useState(defaultValue), [open, setOpen] = useState(false), now = new Date(), hidden = useRef<HTMLInputElement>(null)
  const base = val ? new Date(val) : now
  const [y, setY] = useState(base.getFullYear()), [m, setM] = useState(base.getMonth() + 1), [d, setD] = useState(val ? base.getDate() : 0), [h, setH] = useState(base.getHours()), [mi, setMi] = useState(val ? base.getMinutes() : 0)
  useEffect(() => { const f = hidden.current?.form; if (!f) return; const r = () => setTimeout(() => setVal(defaultValue), 0); f.addEventListener('reset', r); return () => f.removeEventListener('reset', r) }, [defaultValue])
  const lead = (new Date(y, m - 1, 1).getDay() + 1) % 7, n = dim(y, m)
  const shift = (k: number) => { let nm = m + k, ny = y; if (nm < 1) { nm = 12; ny-- } if (nm > 12) { nm = 1; ny++ } setM(nm); setY(ny) }
  const h12 = h % 12 === 0 ? 12 : h % 12, pm = h >= 12
  const apply = () => { if (!d) return; setVal(`${y}-${p2(m)}-${p2(d)}T${p2(h)}:${p2(mi)}`); setOpen(false) }
  const step = 'w-10 h-10 rounded-full bg-white/10 grid place-items-center'
  return (
    <>
      <input ref={hidden} type="hidden" name={name} value={val} />
      <button type="button" onClick={() => setOpen(true)} className="input flex items-center justify-between gap-2 text-right"><span className={val ? '' : 'opacity-50'}>{val ? show(val) : placeholder}</span><CalendarClock className="w-5 h-5 opacity-70 shrink-0" strokeWidth={1.75} aria-hidden /></button>
      <Sheet open={open} onClose={() => setOpen(false)}>
        <div className="flex items-center justify-between mb-2"><button type="button" onClick={() => shift(1)} className="p-2" aria-label="الشهر التالي"><ChevronRight className="w-5 h-5" /></button><span className="font-bold">{MONTHS[m - 1]} {y}</span><button type="button" onClick={() => shift(-1)} className="p-2" aria-label="الشهر السابق"><ChevronLeft className="w-5 h-5" /></button></div>
        <div className="grid grid-cols-7 gap-1 text-center text-sm">{DAYS.map(x => <span key={x} className="opacity-60 text-xs py-1">{x}</span>)}{Array.from({ length: lead }).map((_, i) => <span key={'e' + i} />)}
          {Array.from({ length: n }, (_, i) => i + 1).map(x => <button type="button" key={x} onClick={() => setD(x)} className={`h-9 rounded-full ${x === d ? 'dp-sel' : ''}`}>{x}</button>)}</div>
        <div className="flex items-center justify-center gap-3 mt-4" dir="ltr">
          <div className="flex items-center gap-2"><button type="button" className={step} onClick={() => setH((h + 23) % 24)}><Minus className="w-4 h-4" /></button><span className="w-9 text-center text-xl tabular-nums">{p2(h12)}</span><button type="button" className={step} onClick={() => setH((h + 1) % 24)}><Plus className="w-4 h-4" /></button></div><b>:</b>
          <div className="flex items-center gap-2"><button type="button" className={step} onClick={() => setMi((mi + 55) % 60)}><Minus className="w-4 h-4" /></button><span className="w-9 text-center text-xl tabular-nums">{p2(mi)}</span><button type="button" className={step} onClick={() => setMi((mi + 5) % 60)}><Plus className="w-4 h-4" /></button></div>
          <button type="button" onClick={() => setH((h + 12) % 24)} className="px-3 h-10 rounded-full dp-sel">{pm ? 'م' : 'ص'}</button></div>
        <div className="flex justify-between mt-4 text-sm"><button type="button" className="px-3 py-2 opacity-70 flex items-center gap-1" onClick={() => { setVal(''); setOpen(false) }}><X className="w-4 h-4" />فورًا (مسح)</button><button type="button" className="btn px-6 py-2" disabled={!d} onClick={apply}>تعيين</button></div>
      </Sheet>
    </>)
}
