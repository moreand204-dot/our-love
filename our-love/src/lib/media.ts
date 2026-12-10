export const IMG = ['image/jpeg', 'image/png', 'image/webp'], VID = ['video/mp4', 'video/webm', 'video/quicktime']
export const MAX_IMG = 10 * 1024 * 1024, MAX_VID = 50 * 1024 * 1024
export const extOf = (t: string) => t === 'video/quicktime' ? 'mov' : t.split('/')[1]
/** صورة مصغّرة من أول ثواني الفيديو (JPEG) — بترجع null لو المتصفح مش قادر يفك الفيديو */
export function videoThumb(file: File): Promise<Blob | null> {
  return new Promise(res => {
    const v = document.createElement('video'), u = URL.createObjectURL(file); let done = false
    const fin = (b: Blob | null) => { if (done) return; done = true; URL.revokeObjectURL(u); res(b) }
    v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = u
    v.onloadeddata = () => { v.currentTime = Math.min(0.5, (v.duration || 1) / 2) }
    v.onseeked = () => { const w = 480, r = v.videoWidth ? v.videoHeight / v.videoWidth : .75, c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * r)
      c.getContext('2d')?.drawImage(v, 0, 0, c.width, c.height); c.toBlob(b => fin(b), 'image/jpeg', .8) }
    v.onerror = () => fin(null); setTimeout(() => fin(null), 8000)
  })
}
