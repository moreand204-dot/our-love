export type Since = { years: number; months: number; days: number; totalDays: number }
export function since(d: string, now = new Date()): Since {
  const [y, m0, d0] = d.split('-').map(Number), a = new Date(y, m0 - 1, d0)
  let m = (now.getFullYear() - a.getFullYear()) * 12 + now.getMonth() - a.getMonth(); if (now.getDate() < a.getDate()) m--
  m = Math.max(0, m)
  const days = Math.max(0, Math.floor((+now - +new Date(a.getFullYear(), a.getMonth() + m, a.getDate())) / 864e5))
  return { years: Math.floor(m / 12), months: m % 12, days, totalDays: Math.max(0, Math.floor((+now - +a) / 864e5)) }
}
const iso = (t: Date) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
const DAY_MARKS = [100, 200, 300, 500, 1000, 1500, 2000, 3000]
/** محطات تلقائية محسوبة من تاريخ البداية: 100 يوم، كل شهر، كل سنة... (الماضي فقط) */
export function autoMarks(start: string, now = new Date()): { date: string; title: string }[] {
  const [y, m, d] = start.split('-').map(Number), out: { date: string; title: string }[] = [], today = iso(now)
  for (const n of DAY_MARKS) { const t = new Date(y, m - 1, d + n), s = iso(t); if (s <= today) out.push({ date: s, title: `${n} يوم مع بعض` }) }
  for (let k = 1; k <= 12 * 30; k++) { const t = new Date(y, m - 1 + k, 1); const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); t.setDate(Math.min(d, last)); const s = iso(t); if (s > today) break
    out.push({ date: s, title: k % 12 === 0 ? `${k / 12} ${k / 12 === 1 ? 'سنة' : 'سنين'} مع بعض` : `${k} ${k <= 10 ? 'شهور' : 'شهر'} مع بعض` }) }
  return out
}

/** أقرب شهرية أو سنوية جاية (النهارده تُحسب) */
export function nextAnniversary(start: string, now = new Date()): { date: string; days: number; title: string } | null {
  const [y, m, d] = start.split('-').map(Number), base = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  for (let k = 1; k <= 12 * 60; k++) {
    const t = new Date(y, m - 1 + k, 1), last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); t.setDate(Math.min(d, last))
    if (+t >= +base) return { date: iso(t), days: Math.round((+t - +base) / 864e5), title: k % 12 === 0 ? `${k / 12} ${k / 12 === 1 ? 'سنة' : 'سنين'} مع بعض` : `${k} ${k <= 10 ? 'شهور' : 'شهر'} مع بعض` }
  }
  return null
}

export type Elapsed = { years: number; months: number; days: number; hours: number; minutes: number; seconds: number }
/** الوقت اللي عدّى من تاريخ البداية بالسنين والشهور والأيام والساعات والدقايق والثواني */
export function elapsed(start: string, now = new Date()): Elapsed {
  const [y, m0, d0] = start.split('-').map(Number), a = new Date(y, m0 - 1, d0)
  let m = (now.getFullYear() - a.getFullYear()) * 12 + now.getMonth() - a.getMonth()
  if (new Date(a.getFullYear(), a.getMonth() + m, a.getDate()) > now) m--
  m = Math.max(0, m)
  let ms = Math.max(0, +now - +new Date(a.getFullYear(), a.getMonth() + m, a.getDate()))
  const days = Math.floor(ms / 864e5); ms -= days * 864e5
  const hours = Math.floor(ms / 36e5); ms -= hours * 36e5
  const minutes = Math.floor(ms / 6e4); ms -= minutes * 6e4
  return { years: Math.floor(m / 12), months: m % 12, days, hours, minutes, seconds: Math.floor(ms / 1000) }
}
