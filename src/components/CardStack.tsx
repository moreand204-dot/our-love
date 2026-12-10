import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Play } from 'lucide-react'
export type StackItem = { id: string; src?: string; video?: boolean }
const ROT = [-1.5, -6, 5, -9], DX = [0, 8, -10, 12], DY = [0, 10, 18, 26], TR = 'transform .45s cubic-bezier(.34,1.35,.64,1), opacity .3s'
const rest = (k: number) => `translate(${DX[k]}px,${DY[k]}px) rotate(${ROT[k]}deg) scale(${1 - k * 0.045})`
/**
 * كروت صور متراصة: الكارت اللي فوق بتسحبه يمين أو شمال (نفس الحركة للاتجاهين) فيطير للجنب ويرجع ورا الكوتشينة،
 * والكارت اللي بعده بيطلع بنابض. الضغطة بتفتح الصورة. الحركة بتتم مباشرة على الـ DOM عشان تفضل سلسة.
 */
export default function CardStack({ items, index, setIndex, onOpen }: { items: StackItem[]; index: number; setIndex: (i: number) => void; onOpen: (i: number) => void }) {
  const n = items.length, wrap = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement | null>(null)
  const d = useRef({ down: false, x0: 0, dx: 0, t0: 0, moved: false, busy: false })
  const [fresh, setFresh] = useState<string | null>(null)
  useEffect(() => { if (!fresh) return; let b = 0; const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setFresh(null)) }); return () => { cancelAnimationFrame(a); cancelAnimationFrame(b) } }, [fresh])
  if (!n) return null
  const down = (e: React.PointerEvent) => { const s = d.current; if (s.busy) return; s.down = true; s.x0 = e.clientX; s.dx = 0; s.t0 = performance.now(); s.moved = false; wrap.current?.setPointerCapture(e.pointerId); if (top.current) top.current.style.transition = 'none' }
  const move = (e: React.PointerEvent) => { const s = d.current; if (!s.down) return; s.dx = e.clientX - s.x0; if (Math.abs(s.dx) > 6) s.moved = true; if (top.current) top.current.style.transform = `translate(${s.dx}px,${Math.abs(s.dx) * 0.06}px) rotate(${s.dx / 14}deg)` }
  const fly = (dir: number) => {
    const el = top.current, s = d.current; if (!el || s.busy || n < 2) return; s.busy = true
    el.style.transition = 'transform .32s cubic-bezier(.5,0,.9,.6)'; el.style.transform = `translate(${dir * innerWidth * 0.95}px,40px) rotate(${dir * 26}deg)`; navigator.vibrate?.(5)
    const cur = items[index].id, next = (index + 1) % n
    setTimeout(() => { setFresh(cur); setIndex(next); s.busy = false }, 300)
  }
  const up = () => {
    const s = d.current; if (!s.down) return; s.down = false; const el = top.current, v = s.dx / Math.max(performance.now() - s.t0, 1)
    if (!s.moved) { if (el) { el.style.transition = TR; el.style.transform = rest(0) } onOpen(index); return }
    if (n > 1 && (Math.abs(s.dx) > 80 || Math.abs(v) > 0.5)) fly(s.dx >= 0 ? 1 : -1)
    else if (el) { el.style.transition = TR; el.style.transform = rest(0) }
  }
  return (
    <div>
      <div ref={wrap} className="relative mx-auto w-[76%] max-w-xs aspect-[3/4] select-none" style={{ touchAction: 'pan-y' }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {items.map((it, i) => {
          const k = (i - index + n) % n, vis = Math.min(k, 3), hidden = k > 3 || fresh === it.id
          return (
            <div key={it.id} ref={k === 0 ? top : undefined} className="absolute inset-0 rounded-[1.3rem] p-[6px] will-change-transform"
              style={{ background: 'rgba(255,255,255,.94)', boxShadow: '0 12px 30px rgba(0,0,0,.4)', zIndex: 10 - k, transform: rest(vis), transition: fresh === it.id ? 'none' : TR, opacity: hidden ? 0 : 1, pointerEvents: k === 0 ? 'auto' : 'none' }}>
              {it.src ? <img src={it.src} alt="" draggable={false} decoding="async" className="w-full h-full object-cover rounded-[1rem] pointer-events-none" /> : <div className="w-full h-full rounded-[1rem]" style={{ background: 'linear-gradient(135deg,rgba(244,114,182,.5),rgba(167,139,250,.5))' }} />}
              {it.video && <span className="absolute bottom-4 left-4 w-9 h-9 rounded-full bg-black/55 grid place-items-center text-white"><Play className="w-4 h-4 ml-0.5" fill="currentColor" aria-hidden /></span>}
            </div>)
        })}
      </div>
      {n > 1 && <div className="flex items-center justify-center gap-6 mt-7 text-sm">
        <button type="button" onClick={() => setIndex((index - 1 + n) % n)} aria-label="السابق" className="p-2 rounded-full bg-white/10"><ChevronRight className="w-5 h-5" /></button>
        <span className="opacity-70 tabular-nums">{(index + 1).toLocaleString('ar-EG')} / {n.toLocaleString('ar-EG')}</span>
        <button type="button" onClick={() => fly(1)} aria-label="التالي" className="p-2 rounded-full bg-white/10"><ChevronLeft className="w-5 h-5" /></button></div>}
    </div>)
}
