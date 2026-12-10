import { useEffect, useRef, useState } from 'react'
import Emo from './Emo'
import { loadLottie, loadTgsJson, reducedMotion, useTgsOn } from '../lib/tgsEmoji'
type Item = { goToAndStop: (v: number, f?: boolean) => void; goToAndPlay: (v: number, f?: boolean) => void; destroy: () => void; addEventListener: (n: string, f: () => void) => void }
/**
 * إيموجي مفرد كبير بأنيميشن تيليجرام (TGS):
 * - بيتحمّل ملفه وقت ما يظهر على الشاشة بس، وبيتفك ضغطه ويتخزّن في الكاش
 * - بيشتغل مرة واحدة لما توصل رسالة جديدة، ويشتغل مرة تانية لما تدوس عليه هو بس
 * - لو حصل أي خطأ أو الحركة مقفولة أو prefers-reduced-motion: بيفضل الإيموجي الثابت
 */
export default function BigEmoji({ text, live }: { text: string; live?: boolean }) {
  const on = useTgsOn(), host = useRef<HTMLSpanElement>(null), root = useRef<HTMLSpanElement>(null), item = useRef<Item | null>(null), playing = useRef(false), [ready, setReady] = useState(false)
  const animate = on && !reducedMotion()
  const play = () => { const a = item.current; if (!a || playing.current) return; playing.current = true; navigator.vibrate?.(8); a.goToAndPlay(0, true) }
  useEffect(() => {
    const el = root.current, box = host.current; if (!el || !box || !animate) return
    let dead = false, first = true
    const destroy = () => { item.current?.destroy(); item.current = null; playing.current = false; box.replaceChildren(); setReady(false) }
    const init = async () => {
      try {
        const [lottie, json] = await Promise.all([loadLottie(), loadTgsJson(text)]); if (dead || item.current) return
        const a: Item = lottie.loadAnimation({ container: box, renderer: 'svg', loop: false, autoplay: false, animationData: JSON.parse(json), rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: true } })
        a.addEventListener('complete', () => { playing.current = false; a.goToAndStop(0, true) })
        a.goToAndStop(0, true); item.current = a; setReady(true)
        if (first && live) { first = false; play() }
      } catch { /* بيفضل الإيموجي الثابت */ }
    }
    const io = new IntersectionObserver(es => { for (const e of es) { if (e.isIntersecting) { if (!item.current) init() } else if (item.current) destroy() } }, { rootMargin: '300px' })
    io.observe(el)
    const h = () => play(); el.addEventListener('emo-play', h)
    return () => { dead = true; io.disconnect(); el.removeEventListener('emo-play', h); destroy() }
  }, [text, animate]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span ref={root} className="be" style={{ position: 'relative', display: 'inline-block', width: '1.22em', height: '1.22em' }}>
      <span style={{ opacity: ready ? 0 : 1 }}><Emo>{text}</Emo></span>
      <span ref={host} className="tgs-host" aria-hidden />
    </span>)
}
