/** إشعار داخل الموقع لما الموقع مفتوح قدامك: رسالة صغيرة، وفي "وحشتني" اهتزاز ونغمة */
let last = { k: '', t: 0 }
export function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext, c = new Ctx()
    ;[[660, 0], [880, .18], [1175, .36]].forEach(([f, t]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, c.currentTime + t); g.gain.linearRampToValueAtTime(.25, c.currentTime + t + .03); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + t + .5); o.connect(g).connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + .55) })
    setTimeout(() => c.close(), 1500)
  } catch { /* ignored */ }
}
export function showToast(title: string, body: string, urgent = false, url?: string) {
  const k = `${title}|${body}`, now = Date.now(); if (last.k === k && now - last.t < 4000) return; last = { k, t: now }
  const el = document.createElement('div')
  el.setAttribute('role', 'status')
  el.style.cssText = `position:fixed;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top));z-index:100;padding:14px 16px;border-radius:20px;color:#fff;direction:rtl;font:500 15px/1.5 Roboto,'Noto Sans Arabic',system-ui,sans-serif;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:0 12px 32px rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.25);background:${urgent ? 'linear-gradient(135deg,rgba(244,114,182,.9),rgba(167,139,250,.9))' : 'rgba(30,20,60,.88)'};transform:translateY(-120%);transition:transform .45s cubic-bezier(.34,1.4,.64,1);cursor:pointer`
  const t = document.createElement('div'); t.style.fontWeight = '700'; t.textContent = title
  const b = document.createElement('div'); b.style.opacity = '.9'; b.textContent = body
  el.append(t, b); document.body.appendChild(el)
  requestAnimationFrame(() => { el.style.transform = 'none' })
  const close = () => { el.style.transform = 'translateY(-120%)'; setTimeout(() => el.remove(), 500) }
  el.onclick = () => { close(); if (url) location.assign(url) }
  setTimeout(close, urgent ? 6500 : 3800)
  if (urgent) { navigator.vibrate?.([400, 150, 400, 150, 800]); chime() } else navigator.vibrate?.(80)
}
export function handlePush(d: { title?: string; body?: string; urgent?: boolean; url?: string; tag?: string }) {
  if (!d) return
  if (d.tag === 'typing') return
  if (d.tag === 'msg' && location.pathname.startsWith('/chat')) return
  showToast(d.title || 'OUR LOVE', d.body || '', !!d.urgent, d.url)
}
