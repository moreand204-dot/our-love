import { useEffect, useState } from 'react'
import { elapsed } from '../lib/journey'
/** عدّاد حي: سنين، شهور، أيام، ساعات، دقايق، ثواني — بيتحدّث كل ثانية */
export default function LoveCounter({ start }: { start: string }) {
  const [e, setE] = useState(() => elapsed(start))
  useEffect(() => { setE(elapsed(start)); const t = setInterval(() => { if (!document.hidden) setE(elapsed(start)) }, 1000); return () => clearInterval(t) }, [start])
  const cells: [number, string][] = [[e.years, 'السنين'], [e.months, 'الشهور'], [e.days, 'الأيام'], [e.hours, 'الساعات'], [e.minutes, 'الدقايق'], [e.seconds, 'الثواني']]
  return (
    <div className="grid grid-cols-3 gap-2.5" role="timer" aria-label="مدة حكايتنا">
      {cells.map(([v, l], i) => (
        <div key={l} className="rounded-2xl py-3 text-center" style={{ background: 'linear-gradient(160deg,rgba(255,255,255,.14),rgba(255,255,255,.05))', border: '1px solid rgba(255,255,255,.16)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.25)' }}>
          <p className="text-2xl font-bold tabular-nums leading-none" key={i === 5 ? v : undefined} style={i === 5 ? { animation: 'tick .35s ease-out' } : undefined}>{v.toLocaleString('ar-EG')}</p>
          <p className="text-[11px] opacity-70 mt-1.5">{l}</p>
        </div>))}
    </div>)
}
