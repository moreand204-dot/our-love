import { useEffect, useState } from 'react'
import Sheet from './Sheet'
let push: ((m: { msg: string; ok: string; resolve: (v: boolean) => void }) => void) | null = null
/** بديل confirm() بنافذة بتصميم الموقع — await askConfirm('...') */
export const askConfirm = (msg: string, ok = 'تأكيد') => new Promise<boolean>(resolve => { if (push) push({ msg, ok, resolve }); else resolve(window.confirm(msg)) })
export function ConfirmHost() {
  const [q, setQ] = useState<{ msg: string; ok: string; resolve: (v: boolean) => void } | null>(null)
  useEffect(() => { push = setQ; return () => { push = null } }, [])
  const done = (v: boolean) => { q?.resolve(v); setQ(null) }
  return (
    <Sheet open={!!q} onClose={() => done(false)}>
      <p className="text-center py-3 leading-7">{q?.msg}</p>
      <div className="grid grid-cols-2 gap-3 pt-1"><button type="button" className="glass py-3" onClick={() => done(false)}>إلغاء</button><button type="button" className="btn py-3" onClick={() => done(true)}>{q?.ok}</button></div>
    </Sheet>)
}
