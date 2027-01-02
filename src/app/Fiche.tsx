import { useEffect, useState, type FormEvent } from 'react'
import { details, rate, remove, correct, sell, destroy } from './supabase'

function Stars({ label, value, onChange }: { label: string; value: number | null; onChange: (n: number) => void }) {
  return <div className="flex items-center gap-0.5">
    <span className="w-20 text-sm">{label}</span>
    <button type="button" aria-label={`${label} : zéro`} className="mr-1 px-1 text-xs text-dim" onClick={() => onChange(0)}>0</button>
    {[1, 2, 3, 4, 5].map(n => <span key={n} className="relative text-2xl leading-none">
      <span className="text-line">★</span>
      <span className="absolute inset-0 overflow-hidden text-flare" style={{ width: (value ?? 0) >= n ? '100%' : (value ?? 0) >= n - 0.5 ? '50%' : 0 }}>★</span>
      {[n - 0.5, n].map((v, i) => <button type="button" key={v} aria-label={`${label} : ${v} sur 5`} className={`absolute inset-y-0 w-1/2 ${i ? 'right-0' : 'left-0'}`} onClick={() => onChange(v)} />)}
    </span>)}
    <span className="ml-2 text-xs text-dim">{value ?? '—'}</span>
  </div>
}
const criteria = [['image', 'Image'], ['son', 'Son'], ['bonus', 'Bonus'], ['boitier', 'Boîtier']]
const field = 'min-h-11 rounded-lg border border-line bg-cinema px-3'
const button = 'min-h-11 rounded-lg border border-line px-3.5 text-sm font-bold'

export default function Fiche({ movie, onRemove, onChange }: { movie: any; onRemove: () => void; onChange: (m: any) => void }) {
  const [data, setData] = useState<any>()
  const [message, setMessage] = useState('')
  const refresh = () => details(movie.id).then(setData)
  const attempt = (action: () => Promise<unknown>) => action().catch(error => setMessage(error.message))
  useEffect(() => { attempt(refresh) }, [movie.id])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
    const next = { ...movie, ...form, year: Number(form.year) }
    attempt(async () => { await correct(next); onChange(next); setMessage('Fiche corrigée.') })
  }

  return <div className="fiche-page mt-5 grid gap-3 border-t border-line pt-4">
    {movie.version && <p className="text-sm font-bold">{movie.version}</p>}
    {data?.mine && !data.mine.envie && <>
      <h3 className="font-extrabold">Mes notes</h3>
      {[['general', 'Générale'], ...criteria].map(([key, label]) => <div key={key} className="flex flex-wrap items-center gap-x-2">
        <Stars label={label} value={data.mine[`n_${key}`]} onChange={v => attempt(async () => { await rate(movie.id, `n_${key}`, v); await refresh() })} />
        {data.average?.[key] != null && <span className="text-xs text-dim">moyenne {data.average[key]}</span>}
      </div>)}
    </>}
    {data?.mine && !data.mine.envie && <><h3 className="font-extrabold">Mon avis</h3><form className="grid gap-2" onSubmit={event => {
      event.preventDefault()
      const avis = String(new FormData(event.currentTarget).get('avis')).trim()
      attempt(async () => { await rate(movie.id, 'avis', avis); await refresh(); setMessage('Avis enregistré.') })
    }}>
      <textarea name="avis" maxLength={1000} rows={3} placeholder="Ton avis" aria-label="Ton avis" defaultValue={data.mine.avis || ''} className={`${field} py-2`} />
      <button className={button}>Publier mon avis</button>
    </form></>}
    {data?.mine && !data.mine.envie && <details>
      <summary className="cursor-pointer text-sm font-bold">{data.mine.lien ? 'Mon annonce' : 'Mettre en vente'}</summary>
      <form className="mt-3 grid gap-2" onSubmit={event => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const lien = String(form.get('lien')).trim()
        if (!/^https:\/\/(www\.)?(vinted\.(fr|be)|leboncoin\.fr|ebay\.(fr|be|com))\//.test(lien)) return setMessage('Colle un lien Vinted, Leboncoin ou eBay.')
        attempt(async () => { await sell(movie.id, lien, String(form.get('etat'))); await refresh(); setMessage('Annonce publiée.') })
      }}>
        <input name="lien" type="url" required placeholder="Lien de l’annonce" defaultValue={data.mine.lien || ''} className={field} />
        <input name="etat" maxLength={500} placeholder="Description : prix, état, contenu" defaultValue={data.mine.etat || ''} className={field} />
        <button className={button}>Enregistrer l’annonce</button>
        {data.mine.lien && <button type="button" className={button} onClick={() => attempt(async () => { await sell(movie.id, null, null); await refresh(); setMessage('Annonce retirée.') })}>Retirer l’annonce</button>}
      </form>
    </details>}
    {data?.admin && <details>
      <summary className="cursor-pointer text-sm font-bold">Corriger ou supprimer la fiche (admin)</summary>
      <form onSubmit={submit} className="mt-3 grid gap-2">
        <input name="title" required defaultValue={movie.title} aria-label="Titre" className={field} />
        <input name="year" type="number" defaultValue={movie.year || ''} aria-label="Année" className={field} />
        <input name="director" defaultValue={movie.director} aria-label="Réalisation" className={field} />
        <input name="version" defaultValue={movie.version} aria-label="Version" className={field} />
        <button className={button}>Enregistrer</button>
      </form>
      <button type="button" className={`${button} mt-3 w-full border-flare text-flare`} onClick={() => confirm('Supprimer cette fiche et ses photos pour TOUS les membres ?') && attempt(async () => { await destroy(movie.id); onRemove() })}>Supprimer la fiche pour tout le monde</button>
    </details>}
    <button type="button" className={button} onClick={() => confirm('Retirer ce film de ta collection ?') && attempt(async () => { await remove(movie.id); onRemove() })}>Retirer de ma collection</button>
    <p role="status" className="text-sm">{message}</p>
  </div>
}
