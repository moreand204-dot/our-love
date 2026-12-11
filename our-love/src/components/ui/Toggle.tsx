import { useState } from 'react'
/** مفتاح تشغيل/إيقاف بتصميم الموقع بدل الـ checkbox — القيمة بتتبعت مع الفورم لو مفعّل */
export default function Toggle({ name, label, defaultChecked, onChange }: { name?: string; label: string; defaultChecked?: boolean; onChange?: (v: boolean) => void }) {
  const [on, setOn] = useState(!!defaultChecked)
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => { setOn(!on); onChange?.(!on) }} className="w-full flex items-center justify-between gap-3 py-1.5 text-sm text-right">
      {name && on && <input type="hidden" name={name} value="on" />}
      <span>{label}</span>
      <span className="relative w-12 h-7 rounded-full shrink-0 transition-colors duration-200" style={{ background: on ? 'linear-gradient(135deg,var(--primary),var(--accent))' : 'rgba(255,255,255,.18)' }}>
        <i className="absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all duration-300" style={{ left: on ? '1.4rem' : '.12rem', transitionTimingFunction: 'cubic-bezier(.34,1.56,.64,1)' }} /></span>
    </button>)
}
