import { useSyncExternalStore } from 'react'
/** خريطة الإيموجي المتحرك (TGS = Lottie مضغوط gzip). المفتاح = أكواد الإيموجي بالهيكس بدون FE0F، مفصولة بـ _ */
export const emojiKey = (s: string) => Array.from(s, c => c.codePointAt(0)!).filter(c => c !== 0xfe0f).map(c => c.toString(16)).join('_')
let map: Map<string, string> | null = null, loading: Promise<void> | null = null
const subs = new Set<() => void>(), emit = () => subs.forEach(f => f())
export function loadManifest(): Promise<void> {
  if (map) return Promise.resolve()
  return (loading ??= fetch('/emoji/manifest.json').then(r => (r.ok ? r.json() : Promise.reject(new Error('manifest')))).then((j: { files: Record<string, string> }) => { map = new Map(Object.entries(j.files)) })
    .catch(() => { map = new Map() }).finally(emit))
}
export const useTgsReady = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => map)
export const hasTgs = (emoji: string) => !!map?.has(emojiKey(emoji))
/* تشغيل/إيقاف الإيموجي المتحرك (إعداد المستخدم) + احترام prefers-reduced-motion */
const AK = 'ol-tgs'
let on = (() => { try { return localStorage.getItem(AK) !== '0' } catch { return true } })()
const aSubs = new Set<() => void>()
export const setTgsOn = (v: boolean) => { on = v; try { localStorage.setItem(AK, v ? '1' : '0') } catch { /* ignored */ } aSubs.forEach(f => f()) }
export const useTgsOn = () => useSyncExternalStore(f => { aSubs.add(f); return () => { aSubs.delete(f) } }, () => on)
export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
/* تحميل ملف .tgs وقت الحاجة + كاش في الذاكرة (الـ HTTP cache بيتكفل بالباقي) */
async function gunzip(buf: ArrayBuffer): Promise<string> {
  const u = new Uint8Array(buf)
  if (!(u[0] === 0x1f && u[1] === 0x8b)) return new TextDecoder().decode(u) // السيرفر فك الضغط بالفعل
  if (typeof DecompressionStream === 'undefined') throw new Error('no DecompressionStream')
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
}
const cache = new Map<string, Promise<string>>(), done = new Map<string, string>()
export const peekTgsJson = (emoji: string) => done.get(emojiKey(emoji))
export function loadTgsJson(emoji: string): Promise<string> {
  const key = emojiKey(emoji), file = map?.get(key)
  if (!file) return Promise.reject(new Error('not in map'))
  let p = cache.get(key)
  if (!p) { p = fetch(`/emoji/${file}`).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('fetch')))).then(gunzip).then(t => { done.set(key, t); return t }); cache.set(key, p); p.catch(() => cache.delete(key)) }
  return p
}
let lottieP: Promise<unknown> | null = null, lottieMod: unknown = null
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const peekLottie = (): any => lottieMod
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const loadLottie = (): Promise<any> => (lottieP ??= import('lottie-web/build/player/lottie_light').then(m => (lottieMod = m.default ?? m)))
