import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react'
import Sheet from './Sheet'
import { dim } from '../../lib/calendar'
const DAYS = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'], MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
const pad = (n: number) => String(n).padStart(2, '0'), iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`
export const fmtDate = (v: string) => { const [y, m, d] = v.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}` }
type Props = { name: string; defaultValue?: string | null; placeholder?: string; required?: boolean; clearable?: boolean; onChange?: (v: string) => void }
/** اختيار تاريخ بتقويم الموقع (السبت أول الأسبوع) — القيمة تُرسل مع الفورم كـ YYYY-MM-DD */
export default function DatePicker({ name, defaultValue, placeholder = 'اختار التاريخ', required, clearable = true, onChange }: Props) {
  const [val, setVal] = useState(defaultValue ?? ''), [open, setOpen] = useState(false), [years, setYears] = useState(false)
  const today = new Date(), [y, setY] = useState(today.getFullYear()), [m, setM] = useState(today.getMonth() + 1)
  const hidden = useRef<HTMLInputElement>(null)
  useEffect(() => { const f = hidden.current?.form; if (!f) return; const h = () => setTimeout(() => setVal(defaultValue ?? ''), 0); f.addEventListener('reset', h); return () => f.removeEventListener('reset', h) }, [defaultValue])
  const show = () => { const b = val ? val.split('-').map(Number) : [today.getFullYear(), today.getMonth() + 1]; setY(b[0]); setM(b[1]); setYears(false); setOpen(true) }
  const shift = (d: number) => { let nm = m + d, ny = y; if (nm < 1) { nm = 12; ny-- } if (nm > 12) { nm = 1; ny++ } setM(nm); setY(ny) }
  const pick = (v: string) => { setVal(v); onChange?.(v); setOpen(false) }
  const lead = (new Date(y, m - 1, 1).getDay() + 1) % 7, n = dim(y, m), isToday = (d: number) => iso(y, m, d) === iso(today.getFullYear(), today.getMonth() + 1, today.getDate())
  const ys = Array.from({ length: 80 }, (_, i) => today.getFullYear() + 5 - i)
  return (
    <>
      <input ref={hidden} type="text" name={name} value={val} required={required} readOnly tabIndex={-1} className="sr-only" aria-hidden />
      <button type="button" onClick={show} className="input flex items-center justify-between gap-2 text-right">
        <span className={val ? '' : 'opacity-50'}>{val ? fmtDate(val) : placeholder}</span>
        <CalendarDays className="w-5 h-5 opacity-70 shrink-0" strokeWidth={1.75} aria-hidden /></button>
      <Sheet open={open} onClose={() => setOpen(false)}>
        <div className="flex items-center justify-between mb-3">
          <button type="button" onClick={() => shift(1)} className="p-2" aria-label="الشهر التالي"><ChevronRight className="w-5 h-5" /></button>
          <button type="button" onClick={() => setYears(!years)} className="font-bold px-3 py-1 rounded-lg bg-white/10">{MONTHS[m - 1]} {y}</button>
          <button type="button" onClick={() => shift(-1)} className="p-2" aria-label="الشهر السابق"><ChevronLeft className="w-5 h-5" /></button></div>
        {years ? <div className="grid grid-cols-4 gap-2 max-h-64 overflow-y-auto">{ys.map(yy => <button type="button" key={yy} onClick={() => { setY(yy); setYears(false) }} className={`py-2 rounded-lg text-sm ${yy === y ? 'dp-sel' : 'bg-white/5'}`}>{yy}</button>)}</div> : <>
          <div className="grid grid-cols-7 gap-1 text-center text-sm">
            {DAYS.map(d => <span key={d} className="opacity-60 text-xs py-1">{d}</span>)}
            {Array.from({ length: lead }).map((_, i) => <span key={'e' + i} />)}
            {Array.from({ length: n }, (_, i) => i + 1).map(d => { const v = iso(y, m, d)
              return <button type="button" key={d} onClick={() => pick(v)} className={`h-10 rounded-full ${v === val ? 'dp-sel' : ''} ${isToday(d) && v !== val ? 'ring-1 ring-pink-400' : ''}`}>{d}</button> })}</div></>}
        <div className="flex justify-between mt-3 text-sm">
          <button type="button" className="px-3 py-2 underline" onClick={() => pick(iso(today.getFullYear(), today.getMonth() + 1, today.getDate()))}>النهارده</button>
          {clearable && !required && val && <button type="button" className="px-3 py-2 opacity-70 flex items-center gap-1" onClick={() => pick('')}><X className="w-4 h-4" />مسح</button>}
          <button type="button" className="px-3 py-2 opacity-70" onClick={() => setOpen(false)}>إغلاق</button></div>
      </Sheet>
    </>)
}
