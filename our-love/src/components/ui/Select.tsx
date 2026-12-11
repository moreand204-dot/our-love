import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import Sheet from './Sheet'
type Opt = { value: string; label: string }
/** قائمة اختيار بتصميم الموقع — القيمة تُرسل مع الفورم */
export default function Select({ name, options, defaultValue, title, onChange }: { name: string; options: Opt[]; defaultValue?: string; title?: string; onChange?: (v: string) => void }) {
  const [val, setVal] = useState(defaultValue ?? options[0]?.value ?? ''), [open, setOpen] = useState(false), hidden = useRef<HTMLInputElement>(null)
  useEffect(() => { const f = hidden.current?.form; if (!f) return; const h = () => setTimeout(() => setVal(defaultValue ?? options[0]?.value ?? ''), 0); f.addEventListener('reset', h); return () => f.removeEventListener('reset', h) }, [defaultValue, options])
  const cur = options.find(o => o.value === val) ?? options[0]
  return (
    <>
      <input ref={hidden} type="hidden" name={name} value={val} />
      <button type="button" onClick={() => setOpen(true)} className="input flex items-center justify-between gap-2 text-right"><span className="truncate">{cur?.label}</span><ChevronDown className="w-5 h-5 opacity-70 shrink-0" aria-hidden /></button>
      <Sheet open={open} onClose={() => setOpen(false)} title={title}>
        <ul className="max-h-72 overflow-y-auto space-y-1">{options.map(o => <li key={o.value}><button type="button" className={`w-full flex items-center justify-between px-3 py-3 rounded-xl ${o.value === val ? 'dp-sel' : 'bg-white/5'}`} onClick={() => { setVal(o.value); onChange?.(o.value); setOpen(false) }}>{o.label}{o.value === val && <Check className="w-5 h-5" />}</button></li>)}</ul>
      </Sheet>
    </>)
}
