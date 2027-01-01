import { useEffect, useState, type FormEvent } from 'react'
import { details, rate, remove, correct, sell, gallery, addPhoto, destroy } from './supabase'

const criteria = [['image', 'Image'], ['son', 'Son'], ['bonus', 'Bonus'], ['boitier', 'Boîtier']]
const field = 'min-h-11 rounded-lg border border-line bg-cinema px-3'
const button = 'min-h-11 rounded-lg border border-line px-3.5 text-sm font-bold'

export default function Fiche({ movie, onRemove, onChange }: { movie: any; onRemove: () => void; onChange: (m: any) => void }) {
  const [data, setData] = useState<any>()
  const [message, setMessage] = useState('')
  const [photos, setPhotos] = useState<{ url: string; pseudo: string }[]>([])
  const refresh = () => Promise.all([details(movie.id).then(setData), gallery(movie.id).then(setPhotos)])
  const attempt = (action: () => Promise<unknown>) => action().catch(error => setMessage(error.message))
  useEffect(() => { attempt(refresh) }, [movie.id])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
    const next = { ...movie, ...form, year: Number(form.year) }
    attempt(async () => { await correct(next); onChange(next); setMessage('Fiche corrigée.') })
  }

  return <div className="fiche-page mt-5 grid gap-3 border-t border-line pt-4">
    {data?.mine && <details>
      <summary className="cursor-pointer text-sm font-bold">Note de l’édition</summary>
      {criteria.map(([key, label]) => <div key={key} className="flex flex-wrap items-center gap-1">
        <span className="w-16 text-sm">{label}</span>
        {[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-label={`${label} : ${n} sur 5`} className="text-2xl text-flare"
          onClick={() => attempt(async () => { await rate(movie.id, `n_${key}`, n); await refresh() })}>{n <= data.mine[`n_${key}`] ? '★' : '☆'}</button>)}
        {data.average?.[key] && <span className="ml-2 text-xs text-dim">moyenne {data.average[key]}</span>}
      </div>)}
    </details>}
    {photos.length > 0 && <div className="flex gap-2 overflow-x-auto">{photos.map(p => <figure key={p.url} className="w-24 shrink-0">
      <img src={p.url} alt="Photo du coffret" className="aspect-[2/3] w-full rounded-lg object-cover" /><figcaption className="text-xs text-dim">{p.pseudo}</figcaption></figure>)}</div>}
    {data?.mine && <label className="grid gap-1 text-sm font-bold">Proposer une photo de ton coffret
      <input type="file" accept="image/*" onChange={event => {
        const file = event.target.files?.[0]
        if (file) attempt(async () => { await addPhoto(movie.id, file); await refresh(); setMessage(data.admin ? 'Photo publiée.' : 'Photo envoyée, en attente de validation.') })
      }} /></label>}
    {data?.mine && !data.mine.envie && <details><summary className="cursor-pointer text-sm font-bold">Mon avis</summary><form className="grid gap-2" onSubmit={event => {
      event.preventDefault()
      const avis = String(new FormData(event.currentTarget).get('avis')).trim()
      attempt(async () => { await rate(movie.id, 'avis', avis); await refresh(); setMessage('Avis enregistré.') })
    }}>
      <textarea name="avis" maxLength={1000} rows={3} placeholder="Ton avis" aria-label="Ton avis" defaultValue={data.mine.avis || ''} className={`${field} py-2`} />
      <button className={button}>Publier mon avis</button>
    </form></details>}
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
        <select name="format" defaultValue={movie.format} aria-label="Format" className={field}><option>4K UHD</option><option>Blu-ray</option><option>DVD</option></select>
        <button className={button}>Enregistrer</button>
      </form>
      <button type="button" className={`${button} mt-3 w-full border-flare text-flare`} onClick={() => confirm('Supprimer cette fiche et ses photos pour TOUS les membres ?') && attempt(async () => { await destroy(movie.id); onRemove() })}>Supprimer la fiche pour tout le monde</button>
    </details>}
    <button type="button" className={button} onClick={() => confirm('Retirer ce film de ta collection ?') && attempt(async () => { await remove(movie.id); onRemove() })}>Retirer de ma collection</button>
    <p role="status" className="text-sm">{message}</p>
  </div>
}
