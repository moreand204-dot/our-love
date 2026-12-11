import { useState } from 'react'
import { Heart } from 'lucide-react'
/** ظرف رسالة: ختم بقلب، الغطا بيتفتح والورقة بتطلع، وبعدها الرسالة بتظهر */
export default function Envelope({ label, onOpen }: { label: string; onOpen: () => void }) {
  const [st, setSt] = useState<'closed' | 'opening'>('closed')
  const go = () => { if (st !== 'closed') return; setSt('opening'); navigator.vibrate?.(12); setTimeout(onOpen, 1250) }
  return (
    <button type="button" onClick={go} className={`env ${st}`} aria-label={label}>
      <span className="env-letter"><i /><i /><i style={{ width: '60%' }} /></span>
      <span className="env-back" />
      <span className="env-front" />
      <span className="env-flap" />
      <span className="env-seal"><Heart className="w-5 h-5 text-white" fill="currentColor" aria-hidden /></span>
      <span className="env-label">{label}</span>
    </button>)
}
