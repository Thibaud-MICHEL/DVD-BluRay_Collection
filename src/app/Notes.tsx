import { useEffect, useState } from 'react'
import { details, rate } from './supabase'

function useNotes(ean: string) {
  const [data, setData] = useState<any>()
  const [error, setError] = useState('')
  const refresh = () => details(ean).then(setData)
  useEffect(() => { refresh().catch(e => setError(e.message)) }, [ean])
  const set = (key: string, value: number) => rate(ean, `n_${key}`, value).then(refresh).catch(e => setError(e.message))
  return { data, error, set, canRate: !!data?.mine && !data.mine.envie }
}

const Star = ({ fill, size }: { fill: number; size: string }) => <span aria-hidden="true" className={`relative inline-block leading-none ${size}`}>
  <span className="text-line">★</span><span className="absolute inset-0 overflow-hidden text-flare" style={{ width: `${fill * 100}%` }}>★</span></span>

// Moyenne : une étoile remplie selon la note, avec le nombre d'avis.
const Score = ({ value, count }: { value: number | null; count: number }) => <div className="flex items-center gap-2">
  <Star size="text-5xl" fill={(value ?? 0) / 5} />
  <p className="leading-tight"><b className="text-2xl">{value ?? '—'}</b><span className="text-xs text-dim">/5</span><br /><span className="text-xs text-dim">{count} avis</span></p>
</div>

function Mine({ label, value, onChange }: { label: string; value: number | null; onChange: (n: number) => void }) {
  return <div className="flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map(n => <span key={n} className="relative inline-block">
      <Star size="text-2xl" fill={Math.max(0, Math.min(1, (value ?? 0) - n + 1))} />
      {[n - 0.5, n].map((v, i) => <button type="button" key={v} aria-label={`${label} : ${v} sur 5`} className={`absolute inset-y-0 w-1/2 ${i ? 'right-0' : 'left-0'}`} onClick={() => onChange(v)} />)}
    </span>)}
    <button type="button" aria-label={`${label} : zéro`} className="ml-2 rounded border border-line px-2 text-xs text-dim" onClick={() => onChange(0)}>0</button>
  </div>
}

const box = 'grid content-start gap-2 rounded-xl border border-line bg-cinema/40 p-3'

export function General({ movie }: { movie: any }) {
  const { data, error, set, canRate } = useNotes(movie.id)
  return <div className={`${box} w-full`}>
    {movie.version && <p className="text-sm font-extrabold text-flare">{movie.version}</p>}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Score value={data?.average?.general ?? null} count={data?.average?.general_nb ?? 0} />
      {canRate && <div><p className="text-xs text-dim">Ma note générale</p><Mine label="Note générale" value={data.mine.n_general} onChange={v => set('general', v)} /></div>}
    </div>
    {error && <p role="alert" className="text-xs">{error}</p>}
  </div>
}

export function Criteres({ movie }: { movie: any }) {
  const { data, set, canRate } = useNotes(movie.id)
  return <div className="grid gap-2 sm:grid-cols-2">
    {[['image', 'Image'], ['son', 'Son'], ['bonus', 'Bonus'], ['boitier', 'Boîtier']].map(([key, label]) => <div key={key} className={box}>
      <h3 className="text-sm font-extrabold uppercase">{label}</h3>
      <Score value={data?.average?.[key] ?? null} count={data?.average?.[`${key}_nb`] ?? 0} />
      {canRate && <Mine label={label} value={data.mine[`n_${key}`]} onChange={v => set(key, v)} />}
    </div>)}
  </div>
}
