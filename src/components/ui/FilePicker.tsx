import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Music2, Film, X } from 'lucide-react'
type Props = { name: string; accept: string; label: string; kind?: 'image' | 'audio' | 'media'; required?: boolean; onPick?: (f: File | null) => void }
/** اختيار ملف بتصميم الموقع: زر كبير + معاينة الصورة + اسم الملف + إزالة. الحقل الحقيقي مخفي لكنه يُرسل مع الفورم. */
export default function FilePicker({ name, accept, label, kind = 'image', required, onPick }: Props) {
  const ref = useRef<HTMLInputElement>(null), [file, setFile] = useState<File | null>(null), [url, setUrl] = useState<string>()
  useEffect(() => { if (!file || kind === 'audio' || !file.type.startsWith('image/')) { setUrl(undefined); return } const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u) }, [file, kind])
  useEffect(() => { // إعادة الضبط عند form.reset()
    const f = ref.current?.form; if (!f) return; const h = () => setTimeout(() => { if (!ref.current?.files?.length) setFile(null) }, 0)
    f.addEventListener('reset', h); return () => f.removeEventListener('reset', h) }, [])
  const Icon = kind === 'audio' ? Music2 : file?.type.startsWith('video/') ? Film : ImagePlus
  const set = (f: File | null) => { setFile(f); onPick?.(f) }
  return (
    <div>
      <input ref={ref} name={name} type="file" accept={accept} required={required} className="sr-only" tabIndex={-1} onChange={e => set(e.target.files?.[0] ?? null)} />
      {file ? (
        <div className="fp flex items-center gap-3 p-2">
          {url ? <img src={url} alt="" className="w-14 h-14 rounded-xl object-cover shrink-0" /> : <span className="w-14 h-14 rounded-xl grid place-items-center shrink-0" style={{ background: 'linear-gradient(135deg,var(--primary),var(--accent))' }}><Icon className="w-6 h-6" aria-hidden /></span>}
          <div className="min-w-0 flex-1"><p className="text-sm font-bold truncate" dir="auto">{file.name}</p><p className="text-[11px] opacity-60">{(file.size / 1048576).toFixed(1)} MB</p></div>
          <button type="button" className="p-2 opacity-70" aria-label="إزالة" onClick={() => { if (ref.current) ref.current.value = ''; set(null) }}><X className="w-5 h-5" /></button>
        </div>
      ) : (
        <button type="button" className="fp w-full flex items-center justify-center gap-2 py-4 text-sm" onClick={() => ref.current?.click()}>
          <Icon className="w-5 h-5" strokeWidth={1.75} aria-hidden /><span>{label}</span></button>)}
    </div>)
}
