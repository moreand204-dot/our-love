import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
const fmt = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`
const BARS = 36
function bars(seed: string) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return Array.from({ length: BARS }, (_, i) => { h = Math.imul(h ^ (h >>> 13), 1274126177); const r = ((h >>> 0) % 1000) / 1000; return 22 + Math.round(Math.abs(Math.sin(i / 3.1 + r * 2)) * 55 + r * 23) }) }
/** مشغّل رسالة صوتية بشكل واتساب/تيليجرام: زر تشغيل + موجة صوت قابلة للسحب + المدة + السرعة */
export default function VoicePlayer({ src, seed, durationMs, mine }: { src: string; seed: string; durationMs?: number | null; mine?: boolean }) {
  const a = useRef<HTMLAudioElement>(null), [playing, setPlaying] = useState(false), [t, setT] = useState(0), [dur, setDur] = useState(durationMs ? durationMs / 1000 : 0), [rate, setRate] = useState(1)
  const h = useMemo(() => bars(seed), [seed])
  useEffect(() => { const x = a.current; if (!x) return; const stop = (e: Event) => { if ((e as CustomEvent).detail !== x) x.pause() }; addEventListener('ol-voice', stop); return () => removeEventListener('ol-voice', stop) }, [])
  const toggle = async () => { const x = a.current; if (!x) return; if (playing) return x.pause(); dispatchEvent(new CustomEvent('ol-voice', { detail: x })); try { await x.play() } catch { /* ignored */ } }
  const meta = (x: HTMLAudioElement) => { // تسجيلات webm بتيجي بمدة Infinity: نفرض حساب المدة
    if (Number.isFinite(x.duration) && x.duration > 0) return setDur(x.duration)
    x.currentTime = 1e101; x.ontimeupdate = () => { x.ontimeupdate = null; if (Number.isFinite(x.duration)) setDur(x.duration); x.currentTime = 0 } }
  const seek = (e: React.PointerEvent<HTMLDivElement>) => { const x = a.current; if (!x || !dur) return; const r = e.currentTarget.getBoundingClientRect(); x.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * dur }
  const cycle = () => { const n = rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1; setRate(n); if (a.current) a.current.playbackRate = n }
  const p = dur ? t / dur : 0
  return (
    <div className="vp flex items-center gap-3 min-w-[15rem] max-w-full py-1" dir="ltr">
      <audio ref={a} src={src} preload="metadata" onLoadedMetadata={e => meta(e.currentTarget)} onTimeUpdate={e => { if (!e.currentTarget.ontimeupdate) setT(e.currentTarget.currentTime) }}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setT(0) }} />
      <button type="button" onClick={toggle} aria-label={playing ? 'إيقاف' : 'تشغيل'} className="vp-btn w-11 h-11 rounded-full grid place-items-center shrink-0">
        {playing ? <Pause className="w-5 h-5" fill="currentColor" strokeWidth={1.5} /> : <Play className="w-5 h-5 ml-0.5" fill="currentColor" strokeWidth={1.5} />}</button>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-[2px] h-9 touch-none cursor-pointer" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); seek(e) }} onPointerMove={e => e.buttons && seek(e)} role="slider" aria-label="التقدم" aria-valuemin={0} aria-valuemax={Math.round(dur)} aria-valuenow={Math.round(t)}>
          {h.map((v, i) => <i key={i} className="flex-1 rounded-full" style={{ height: `${v}%`, background: i / BARS < p ? (mine ? '#fff' : 'var(--primary)') : 'rgba(255,255,255,.3)', transition: 'background .1s' }} />)}</div>
        <div className="flex justify-between text-[11px] opacity-75 mt-0.5"><span>{fmt(playing || t > 0 ? t : dur)}</span><button type="button" onClick={cycle} className="px-2 rounded-full bg-white/10 font-bold">{rate}x</button></div>
      </div>
    </div>)
}
