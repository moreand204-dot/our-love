import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Emo from './Emo'
import { hasTgs, loadLottie, loadTgsJson, peekLottie, peekTgsJson, reducedMotion, useTgsOn, useTgsReady } from '../lib/tgsEmoji'
type Item = { goToAndStop: (v: number, f?: boolean) => void; goToAndPlay: (v: number, f?: boolean) => void; destroy: () => void; addEventListener: (n: string, f: () => void) => void }
let alive = 0
/**
 * إيموجي مفرد كبير:
 * - لو له أنيميشن TGS: بيتبني من الكاش قبل أول رسم (مفيش فلاش لصورة الآيفون)، وبيفضل ثابت على شكل الأنيميشن طول الوقت
 * - بيشتغل مرة واحدة لما توصل رسالة جديدة، ومرة مع كل ضغطة عليه هو بس
 * - لو مفيش له أنيميشن أو حصل خطأ: بيظهر ثابت بشكل الآيفون
 */
export default function BigEmoji({ text, live }: { text: string; live?: boolean }) {
  useTgsReady()
  const on = useTgsOn(), has = hasTgs(text), root = useRef<HTMLSpanElement>(null), host = useRef<HTMLSpanElement>(null), item = useRef<Item | null>(null), playing = useRef(false)
  const [failed, setFailed] = useState(false), [ready, setReady] = useState(false), canPlay = useRef(true)
  canPlay.current = on && !reducedMotion()
  const play = () => { const a = item.current; if (!a || playing.current || !canPlay.current) return; playing.current = true; navigator.vibrate?.(8); a.goToAndPlay(0, true) }
  useLayoutEffect(() => {
    const el = root.current, box = host.current; if (!has || !el || !box) return
    let dead = false, stopIO = () => {}
    const make = (lottie: { loadAnimation: (o: object) => Item }, json: string) => {
      if (dead || item.current) return
      try {
        const a = lottie.loadAnimation({ container: box, renderer: 'svg', loop: false, autoplay: false, animationData: JSON.parse(json), rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: true } })
        a.addEventListener('complete', () => { playing.current = false; a.goToAndStop(0, true) })
        a.goToAndStop(0, true); item.current = a; alive++; setReady(true)
        if (live) play()
      } catch { setFailed(true) }
    }
    const lot = peekLottie(), js = peekTgsJson(text)
    if (lot && js && alive < 80) make(lot, js)
    else {
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); Promise.all([loadLottie(), loadTgsJson(text)]).then(([l, j]) => make(l, j)).catch(() => setFailed(true)) } }, { rootMargin: '600px' })
      io.observe(el); stopIO = () => io.disconnect()
    }
    const h = () => play(); el.addEventListener('emo-play', h)
    return () => { dead = true; stopIO(); el.removeEventListener('emo-play', h); if (item.current) { item.current.destroy(); item.current = null; alive-- } playing.current = false; setReady(false) }
  }, [text, has]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (failed) setReady(false) }, [failed])
  const staticShown = !has || failed
  return (
    <span ref={root} className="be" style={{ position: 'relative', display: 'inline-block', width: '1.22em', height: '1.22em', visibility: staticShown || ready ? 'visible' : 'hidden' }}>
      {staticShown && <Emo>{text}</Emo>}
      <span ref={host} className="tgs-host" aria-hidden />
    </span>)
}
