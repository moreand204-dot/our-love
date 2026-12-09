import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
export type EmoMode = 'system' | 'google' | 'apple'
const KEY = 'ol-emoji', VER = '15.1.2'
const RE = /(?:\p{Regional_Indicator}{2}|[#*0-9]\uFE0F?\u20E3|(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)\p{Emoji_Modifier}?(?:\u200D(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})\uFE0F?\p{Emoji_Modifier}?)*)/gu
const read = (): EmoMode => { try { const m = localStorage.getItem(KEY); return m === 'system' || m === 'google' || m === 'apple' ? m : 'apple' } catch { return 'apple' } }
let mode: EmoMode = read(); const subs = new Set<() => void>()
export const setEmoMode = (m: EmoMode) => { mode = m; try { localStorage.setItem(KEY, m) } catch { /* ignored */ } subs.forEach(f => f()) }
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
const useMode = () => useSyncExternalStore(sub, () => mode)
const files = (s: string) => { const cps = Array.from(s, c => c.codePointAt(0)!.toString(16)), bare = cps.filter(x => x !== 'fe0f'), out = [cps.join('-'), bare.join('-')]; if (bare.length === 1) out.push(bare[0] + '-fe0f'); return [...new Set(out)] }
const src = (m: string, f: string) => `https://cdn.jsdelivr.net/npm/emoji-datasource-${m}@${VER}/img/${m}/64/${f}.png`
function Img({ s, m }: { s: string; m: EmoMode }) {
  const f = useMemo(() => files(s), [s]), [i, setI] = useState(0), [bad, setBad] = useState(false)
  if (bad) return <>{s}</>
  return <img className="emo-img" src={src(m, f[i])} alt={s} draggable={false} decoding="async" onError={() => (i + 1 < f.length ? setI(i + 1) : setBad(true))} />
}
/** يعرض الإيموجي بشكل آيفون (أو أندرويد/واتساب) كصور من حزمة emoji-datasource العامة — أو بشكل الجهاز لو اخترت "النظام" */
const Emo = memo(function Emo({ children }: { children: string }) {
  const m = useMode()
  if (m === 'system' || !children) return <>{children}</>
  const out: React.ReactNode[] = []; let last = 0, k = 0, x: RegExpExecArray | null; RE.lastIndex = 0
  while ((x = RE.exec(children))) { if (x.index > last) out.push(children.slice(last, x.index)); out.push(<Img key={m + k++} s={x[0]} m={m} />); last = x.index + x[0].length }
  if (!k) return <>{children}</>
  if (last < children.length) out.push(children.slice(last))
  return <>{out}</>
})
export default Emo
const AK = 'ol-emoji-anim'
let animOn = (() => { try { return localStorage.getItem(AK) !== '0' } catch { return true } })()
const aSubs = new Set<() => void>()
export const setAnimOn = (v: boolean) => { animOn = v; try { localStorage.setItem(AK, v ? '1' : '0') } catch { /* ignored */ } aSubs.forEach(f => f()) }
const useAnim = () => useSyncExternalStore(f => { aSubs.add(f); return () => { aSubs.delete(f) } }, () => animOn)
const anFiles = (s: string) => { const c = Array.from(s, x => x.codePointAt(0)!.toString(16)); return [...new Set([c.join('_'), c.filter(x => x !== 'fe0f').join('_')])] }
function AImg({ s }: { s: string }) {
  const f = useMemo(() => anFiles(s), [s]), [i, setI] = useState(0), [bad, setBad] = useState(false)
  if (bad) return <Emo>{s}</Emo>
  return <img className="anim-emo" src={`https://fonts.gstatic.com/s/e/notoemoji/latest/${f[i]}/512.webp`} alt={s} draggable={false} onError={() => (i + 1 < f.length ? setI(i + 1) : setBad(true))} />
}
/** إيموجي متحرك (Google Noto Emoji Animation — CC BY 4.0) للرسائل اللي فيها إيموجي لوحده؛ لو مفيش نسخة متحركة بيرجع للشكل الثابت */
export function AnimEmoji({ children }: { children: string }) {
  const on = useAnim(), [n, setN] = useState(0), ref = useRef<HTMLSpanElement>(null)
  useEffect(() => { const el = ref.current; if (!el) return; const h = () => setN(x => x + 1); el.addEventListener('emo-replay', h); return () => el.removeEventListener('emo-replay', h) }, [])
  if (!on) return <Emo>{children}</Emo>
  const out: React.ReactNode[] = []; let k = 0, x: RegExpExecArray | null; RE.lastIndex = 0
  while ((x = RE.exec(children))) out.push(<AImg key={`${n}-${k++}`} s={x[0]} />)
  if (!k) return <Emo>{children}</Emo>
  return <span ref={ref} className="anim-root">{out}</span>
}
export function EmoSwitch() {
  const m = useMode(), an = useAnim()
  return (
    <div className="glass p-4 space-y-3">
      <p className="text-sm opacity-80">شكل الإيموجي</p>
      <div className="grid grid-cols-3 gap-2">{([['apple', 'آيفون'], ['google', 'أندرويد'], ['system', 'الجهاز']] as [EmoMode, string][]).map(([k, l]) =>
        <button type="button" key={k} onClick={() => setEmoMode(k)} className={`py-2 rounded-xl text-sm ${m === k ? 'dp-sel' : 'bg-white/5'}`}>{l}</button>)}</div>
      <p className="text-center text-2xl"><Emo>😍🥹😂❤️🔥</Emo></p>
      <button type="button" onClick={() => setAnimOn(!an)} className={`w-full py-2 rounded-xl text-sm ${an ? 'dp-sel' : 'bg-white/5'}`}>{an ? 'الإيموجي المتحرك: شغّال' : 'الإيموجي المتحرك: مقفول'}</button>
      <p className="text-[10px] opacity-50 text-center">الإيموجي المتحرك: Google Noto Emoji (CC BY 4.0)</p>
    </div>)
}
