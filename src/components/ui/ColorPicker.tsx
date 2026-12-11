import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import Sheet from './Sheet'
const PALETTE = ['#f472b6', '#ec4899', '#f43f5e', '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a78bfa', '#d946ef', '#fda4af', '#fcd34d', '#86efac', '#7dd3fc', '#c4b5fd', '#ffffff']
const HEX = /^#[0-9a-fA-F]{6}$/
/** اختيار لون بلوحة ألوان بتصميم الموقع (بدل مربع اللون الأصلي). يشتغل مع الفورم (name) أو متحكَّم فيه (value/onChange) */
export default function ColorPicker({ name, defaultValue = '#f472b6', value, onChange, className = '' }: { name?: string; defaultValue?: string; value?: string; onChange?: (v: string) => void; className?: string }) {
  const [inner, setInner] = useState(defaultValue), [open, setOpen] = useState(false), cur = value ?? inner, hidden = useRef<HTMLInputElement>(null), [txt, setTxt] = useState(cur)
  useEffect(() => { setTxt(cur) }, [cur, open])
  useEffect(() => { if (value !== undefined) return; const f = hidden.current?.form; if (!f) return; const h = () => setTimeout(() => setInner(defaultValue), 0); f.addEventListener('reset', h); return () => f.removeEventListener('reset', h) }, [defaultValue, value])
  const set = (v: string) => { setInner(v); onChange?.(v) }
  return (
    <>
      {name && <input ref={hidden} type="hidden" name={name} value={cur} />}
      <button type="button" onClick={() => setOpen(true)} aria-label="اللون" className={`input flex items-center justify-center p-1.5 h-12 ${className}`}><span className="w-full h-full rounded-lg" style={{ background: cur, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.35)' }} /></button>
      <Sheet open={open} onClose={() => setOpen(false)} title="اختار اللون">
        <div className="grid grid-cols-6 gap-2.5">{PALETTE.map(c => <button type="button" key={c} onClick={() => { set(c); setOpen(false) }} aria-label={c} className="aspect-square rounded-full grid place-items-center" style={{ background: c, boxShadow: cur.toLowerCase() === c ? '0 0 0 3px rgba(255,255,255,.9)' : 'inset 0 0 0 1px rgba(255,255,255,.3)' }}>{cur.toLowerCase() === c && <Check className="w-5 h-5" style={{ color: c === '#ffffff' ? '#000' : '#fff' }} />}</button>)}</div>
        <div className="flex gap-2 mt-4"><input className="input flex-1 text-center" dir="ltr" value={txt} maxLength={7} onChange={e => setTxt(e.target.value)} placeholder="#f472b6" /><button type="button" className="btn px-5" onClick={() => { const v = txt.startsWith('#') ? txt : '#' + txt; if (HEX.test(v)) { set(v.toLowerCase()); setOpen(false) } }}>تطبيق</button></div>
      </Sheet>
    </>)
}
