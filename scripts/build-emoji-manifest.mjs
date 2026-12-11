// يبني public/emoji/manifest.json من أسماء ملفات .tgs
// - لو اسم الملف فيه الإيموجي نفسه (مثل 001_❤.tgs) بيتحوّل لاسم بالهيكس (001_2764.tgs)
// - المفتاح بيتحسب بدون FE0F عشان ❤ و ❤️ يبقوا نفس الإيموجي
// - ملفات فيها expressions أو text layers بتتسجل في risky للمعلومية بس (بتتحمّل عادي، ولو فشلت بيرجع الإيموجي الثابت)
import { readdirSync, readFileSync, renameSync, writeFileSync, existsSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'emoji')
if (!existsSync(dir)) { console.log('no public/emoji folder'); process.exit(0) }
const hex = s => Array.from(s, c => c.codePointAt(0).toString(16))
const entries = []
for (const f of readdirSync(dir).filter(x => x.endsWith('.tgs')).sort()) {
  const m = f.match(/^(\d+)_(.+)\.tgs$/); if (!m) { console.warn('skip name:', f); continue }
  const [, num, rest] = m; let tokens, name = f
  if (/^[0-9a-f]+(_[0-9a-f]+)*$/i.test(rest)) tokens = rest.toLowerCase().split('_')
  else { tokens = hex(rest); name = `${num}_${tokens.join('_')}.tgs`; if (name !== f) renameSync(join(dir, f), join(dir, name)) }
  entries.push({ n: Number(num), name, key: tokens.filter(t => t !== 'fe0f').join('_') })
}
entries.sort((a, b) => a.n - b.n)
const files = {}, risky = []
for (const e of entries) {
  if (files[e.key]) continue
  let bad = false
  try { const s = gunzipSync(readFileSync(join(dir, e.name))).toString('utf8'); bad = /"ty":5\b/.test(s) || /"x":"/.test(s) } catch { bad = true }
  files[e.key] = e.name; if (bad) risky.push(e.key)
}
writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ version: 1, count: Object.keys(files).length, files, risky }))
console.log(`emoji manifest: ${Object.keys(files).length} animated, ${risky.length} risky (still enabled)`)
