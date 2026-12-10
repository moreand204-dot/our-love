import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
export type NavItem = { to: string; label: string; icon: LucideIcon }
const HOME_GROUP = ['/journey', '/dreams', '/calendar', '/songs', '/surprises']
const HOLD_MS = 180, MOVE_PX = 6
/**
 * بار Liquid Glass: لمسة طويلة (أو سحب) على أي أيقونة تمسك العدسة وتكبّرها،
 * وتحركها يمين وشمال بحرية مع تمدّد حسب السرعة، وتكبير الأيقونات القريبة منها، وعند الإفلات تلتصق بأقرب قسم وتفتحه.
 * كل الحركة بتتم مباشرة على الـ DOM (بدون إعادة رسم React) عشان تفضل سلسة 60fps.
 */
export default function LiquidNav({ items, side, unread }: { items: NavItem[]; side: NavItem; unread: number }) {
  const { pathname } = useLocation(), nav = useNavigate()
  const active = items.findIndex(i => i.to === '/' ? pathname === '/' || HOME_GROUP.some(p => pathname.startsWith(p)) : pathname.startsWith(i.to))
  const bar = useRef<HTMLElement>(null), lens = useRef<HTMLSpanElement>(null), tabs = useRef<(HTMLAnchorElement | null)[]>([]), icons = useRef<(HTMLSpanElement | null)[]>([])
  const geo = useRef<{ x: number; w: number }[]>([]), activeRef = useRef(active), st = useRef({ down: false, grab: false, timer: 0, startX: 0, x: 0, vx: 0, lastX: 0, lastT: 0, raf: 0, hover: -1, tapped: false, tx: 0, cur: 0 })
  activeRef.current = active

  const paint = useCallback((x: number, grab: boolean, vx = 0, idx = -1) => {
    const l = lens.current; if (!l) return
    const g = geo.current[idx >= 0 ? idx : Math.max(activeRef.current, 0)]; if (!g) return
    const stretch = grab ? 1.22 + Math.min(Math.abs(vx) * .06, .22) : 1, squash = grab ? 1.1 - Math.min(Math.abs(vx) * .03, .08) : 1
    l.style.transform = `translate3d(${x}px,0,0) scale(${stretch},${squash})`
    const cx = x + g.w / 2
    geo.current.forEach((t, i) => { const el = icons.current[i]; if (!el) return; const d = Math.abs(cx - (t.x + t.w / 2)) / t.w, near = grab ? Math.max(0, 1 - d) : (i === activeRef.current ? 1 : 0)
      el.style.transform = `scale(${1 + near * (grab ? .32 : .14)}) translateY(${-near * (grab ? 3 : 1)}px)`; el.style.opacity = String(.62 + near * .38) })
  }, [])
  const measure = useCallback(() => {
    geo.current = tabs.current.map(t => ({ x: t?.offsetLeft ?? 0, w: t?.offsetWidth ?? 0 }))
    const l = lens.current, g = geo.current[Math.max(activeRef.current, 0)]; if (!l || !g) return
    l.style.width = g.w + 'px'; l.style.opacity = activeRef.current < 0 ? '0' : '1'; if (!st.current.grab) { st.current.cur = g.x; paint(g.x, false) }
  }, [paint])
  useLayoutEffect(() => { measure() }, [measure, active, items.length])
  useEffect(() => { addEventListener('resize', measure); document.fonts?.ready.then(measure); return () => removeEventListener('resize', measure) }, [measure])

  const nearest = (x: number) => { let b = 0, d = 1e9; geo.current.forEach((t, i) => { const c = Math.abs(x - (t.x + t.w / 2)); if (c < d) { d = c; b = i } }); return b }
  const local = (e: React.PointerEvent) => e.clientX - (bar.current?.getBoundingClientRect().left ?? 0)
  const clampX = (x: number, w: number) => Math.min(Math.max(x - w / 2, -4), (bar.current?.clientWidth ?? 0) - w + 4)
  const setGrab = (on: boolean) => { const l = lens.current; if (!l) return; st.current.grab = on; if (on) l.setAttribute('data-grab', ''); else l.removeAttribute('data-grab') }

  const loop = () => { // تتبّع الصباع بنعومة (lerp) بدل القفز
    const s = st.current; s.raf = 0; if (!s.down || !s.grab) return
    s.cur += (s.tx - s.cur) * .38; s.vx *= .85
    paint(s.cur, true, s.vx, s.hover)
    if (Math.abs(s.tx - s.cur) > .3 || Math.abs(s.vx) > .05) s.raf = requestAnimationFrame(loop)
  }
  const kick = () => { if (!st.current.raf) st.current.raf = requestAnimationFrame(loop) }
  const beginGrab = (x: number) => {
    const s = st.current; if (s.grab) return; setGrab(true); navigator.vibrate?.(10)
    s.hover = nearest(x); const g = geo.current[s.hover]; s.cur = lens.current ? (new DOMMatrix(getComputedStyle(lens.current).transform).m41) : g.x; s.tx = clampX(x, g.w); kick()
  }
  const down = (e: React.PointerEvent) => {
    const s = st.current; if (!geo.current.length) return; bar.current?.setPointerCapture(e.pointerId)
    s.down = true; s.startX = s.lastX = local(e); s.lastT = performance.now(); s.vx = 0; s.hover = nearest(s.startX)
    clearTimeout(s.timer); s.timer = window.setTimeout(() => { if (s.down) beginGrab(s.lastX) }, HOLD_MS)
    const l = lens.current; if (l) { l.style.transition = 'none' } // يتحرك مع الصباع فورًا
  }
  const move = (e: React.PointerEvent) => {
    const s = st.current; if (!s.down) return; const x = local(e), now = performance.now()
    s.vx = (x - s.lastX) / Math.max(now - s.lastT, 8) * 16; s.lastX = x; s.lastT = now
    if (!s.grab && Math.abs(x - s.startX) > MOVE_PX) { clearTimeout(s.timer); beginGrab(x) }
    if (!s.grab) return
    const n = nearest(x); if (n !== s.hover) { s.hover = n; navigator.vibrate?.(6) }
    const g = geo.current[s.hover]; s.tx = clampX(x, g.w); kick()
  }
  const up = (e: React.PointerEvent) => {
    const s = st.current; if (!s.down) return; s.down = false; clearTimeout(s.timer); cancelAnimationFrame(s.raf); s.raf = 0
    const n = nearest(local(e)), wasGrab = s.grab; setGrab(false)
    const l = lens.current; if (l) l.style.transition = '' // يرجع النابض
    s.tapped = true; setTimeout(() => { s.tapped = false }, 150)
    const g = geo.current[n]; if (g && l) { l.style.width = g.w + 'px'; l.style.opacity = '1'; s.cur = g.x; paint(g.x, false, 0, n) }
    if (wasGrab) navigator.vibrate?.(8)
    if (n !== activeRef.current) nav(items[n].to)
  }
  return (
    <div className="md:hidden fixed inset-x-3 z-40 flex items-center gap-2.5" style={{ bottom: 'calc(.75rem + env(safe-area-inset-bottom))' }}>
      <nav ref={bar} className="lq-glass relative flex-1 flex items-stretch p-1.5 touch-none select-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={e => e.preventDefault()}>
        <span ref={lens} aria-hidden className="lq-lens" />
        {items.map((it, i) => (
          <NavLink key={it.to} to={it.to} end={it.to === '/'} ref={el => { tabs.current[i] = el }} draggable={false}
            onClick={e => { e.preventDefault(); if (!st.current.tapped) nav(it.to) }}
            className="relative z-10 flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-[10.5px]" style={{ WebkitTapHighlightColor: 'transparent', WebkitTouchCallout: 'none' }}>
            <span ref={el => { icons.current[i] = el }} className="relative lq-ic">
              <it.icon className="w-[22px] h-[22px]" strokeWidth={1.9} aria-hidden />
              {it.to === '/notifications' && unread > 0 && <b className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 grid place-items-center text-[9px] rounded-full bg-pink-500 text-white">{unread > 99 ? '99+' : unread}</b>}</span>
            <span className={i === active ? 'font-bold' : 'opacity-60'}>{it.label}</span>
          </NavLink>))}
      </nav>
      <NavLink to={side.to} aria-label={side.label} onClick={() => navigator.vibrate?.(6)} className={({ isActive }) => `lq-glass lq-side w-[3.9rem] h-[3.9rem] shrink-0 grid place-items-center ${isActive ? 'on' : ''}`}>
        <side.icon className="w-6 h-6" strokeWidth={1.8} aria-hidden /></NavLink>
    </div>)
}
