import { useEffect, useRef } from 'react'
/** نجوم خفيفة: رسم 8 مرات في الثانية فقط ويقف تمامًا لما الصفحة مخفية — عشان ما يثقّلش الموبايل */
export default function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d')!
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0, h = 0, raf = 0, last = 0
    const stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.3 + .3, p: Math.random() * 6.28 }))
    const resize = () => { w = cv.width = innerWidth; h = cv.height = innerHeight; draw(performance.now(), true) }
    const draw = (t: number, force = false) => {
      if (!force && t - last < 125) { raf = requestAnimationFrame(draw); return } last = t
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#fbcfe8'
      for (const s of stars) { ctx.globalAlpha = .35 + .35 * Math.sin(t / 1500 + s.p); ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, 6.28); ctx.fill() }
      if (!reduce && !document.hidden) raf = requestAnimationFrame(draw)
    }
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !reduce) raf = requestAnimationFrame(draw) }
    resize(); addEventListener('resize', resize); document.addEventListener('visibilitychange', vis); vis()
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize); document.removeEventListener('visibilitychange', vis) }
  }, [])
  return <canvas ref={ref} className="fixed inset-0 -z-10 pointer-events-none" aria-hidden />
}
