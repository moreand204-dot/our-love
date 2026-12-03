import { useEffect, type ReactNode } from 'react'
/** نافذة سفلية (Bottom sheet) بتصميم الموقع، بتتحول لنافذة وسط الشاشة على الكمبيوتر */
export default function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] bg-black/60 flex items-end md:items-center justify-center sheet-bg" onClick={onClose} role="dialog" aria-modal>
      <div className="sheet w-full max-h-[90dvh] overflow-y-auto max-w-sm md:rounded-3xl rounded-t-3xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]" onClick={e => e.stopPropagation()}>
        <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-3 md:hidden" />
        {title && <h3 className="font-bold text-center mb-3">{title}</h3>}
        {children}
      </div>
    </div>)
}
