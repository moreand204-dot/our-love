import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
/** صورة شخصية من avatar_path، أو أول حرف من الاسم لو مفيش صورة */
export default function Avatar({ path, name, size = 64 }: { path?: string | null; name: string; size?: number }) {
  const [url, setUrl] = useState<string>()
  useEffect(() => { setUrl(undefined); if (path) supabase.storage.from('media').createSignedUrl(path, 3600).then(({ data }) => setUrl(data?.signedUrl)) }, [path])
  return <div className="mx-auto rounded-full overflow-hidden grid place-items-center shrink-0" style={{ width: size, height: size, fontSize: size * .4, background: 'linear-gradient(135deg,var(--primary),var(--accent))' }}>
    {url ? <img src={url} alt={name} className="w-full h-full object-cover" /> : name.slice(0, 1)}</div>
}
