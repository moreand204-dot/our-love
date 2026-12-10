import { Plus } from 'lucide-react'
const ROT = [-9, 7, -4, 10], LEFT = [4, 20, 9, 22], TOP = [2, 0, 5, 3]
/** شكل ألبوم: غلاف زجاجي، ويطلع من ورا جزء صغير من أول 4 صور */
export default function AlbumTile({ title, count, imgs, onClick, add }: { title: string; count?: number; imgs?: (string | undefined)[]; onClick: () => void; add?: boolean }) {
  return (
    <button type="button" onClick={onClick} className="relative block w-full aspect-[4/5] text-right group">
      {!add && [0, 1, 2, 3].slice(0, Math.max(imgs?.length ?? 0, 1)).map(i => (
        <div key={i} className="absolute w-[72%] aspect-square rounded-xl p-[3px] transition-transform duration-300 group-active:-translate-y-1" style={{ left: `${LEFT[i]}%`, top: `${TOP[i]}%`, transform: `rotate(${ROT[i]}deg)`, background: 'rgba(255,255,255,.92)', zIndex: i, boxShadow: '0 4px 12px rgba(0,0,0,.35)' }}>
          {imgs?.[i] ? <img src={imgs[i]} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover rounded-[.55rem]" /> : <div className="w-full h-full rounded-[.55rem]" style={{ background: 'linear-gradient(135deg,rgba(244,114,182,.5),rgba(167,139,250,.5))' }} />}
        </div>))}
      <div className="absolute inset-x-0 bottom-0 h-[64%] rounded-[1.4rem] p-3.5 flex flex-col justify-end z-10"
        style={{ background: add ? 'rgba(255,255,255,.05)' : 'linear-gradient(160deg,rgba(255,255,255,.2),rgba(255,255,255,.07))', border: add ? '1.5px dashed rgba(255,255,255,.3)' : '1px solid rgba(255,255,255,.25)', boxShadow: 'inset 0 1.5px 0 rgba(255,255,255,.35),0 10px 24px rgba(0,0,0,.35)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>
        {add ? <div className="m-auto flex flex-col items-center gap-1 opacity-80"><Plus className="w-7 h-7" aria-hidden /><span className="text-sm">ألبوم جديد</span></div>
          : <><p className="font-bold truncate">{title}</p><p className="text-xs opacity-70">{(count ?? 0).toLocaleString('ar-EG')} {count === 1 ? 'ذكرى' : 'ذكريات'}</p></>}
      </div>
    </button>)
}
