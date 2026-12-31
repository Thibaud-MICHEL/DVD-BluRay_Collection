import { useEffect, useState, type FormEvent } from 'react'
import { details, rate, remove, correct } from './supabase'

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

  return <div className="mt-5 grid gap-3 border-t border-line pt-4">
    {data?.mine && <>
      <h3 className="font-extrabold">Note de l’édition</h3>
      {criteria.map(([key, label]) => <div key={key} className="flex flex-wrap items-center gap-1">
        <span className="w-16 text-sm">{label}</span>
        {[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-label={`${label} : ${n} sur 5`} className="text-2xl text-flare"
          onClick={() => attempt(async () => { await rate(movie.id, `n_${key}`, n); await refresh() })}>{n <= data.mine[`n_${key}`] ? '★' : '☆'}</button>)}
        {data.average?.[key] && <span className="ml-2 text-xs text-dim">moyenne {data.average[key]}</span>}
      </div>)}
    </>}
    {data?.admin && <details>
      <summary className="cursor-pointer text-sm font-bold">Corriger la fiche</summary>
      <form onSubmit={submit} className="mt-3 grid gap-2">
        <input name="title" required defaultValue={movie.title} aria-label="Titre" className={field} />
        <input name="year" type="number" defaultValue={movie.year || ''} aria-label="Année" className={field} />
        <input name="genre" defaultValue={movie.genre} aria-label="Genre" className={field} />
        <input name="director" defaultValue={movie.director} aria-label="Réalisation" className={field} />
        <select name="format" defaultValue={movie.format} aria-label="Format" className={field}><option>4K UHD</option><option>Blu-ray</option><option>DVD</option></select>
        <button className={button}>Enregistrer</button>
      </form>
    </details>}
    <button type="button" className={button} onClick={() => confirm('Retirer ce film de ta collection ?') && attempt(async () => { await remove(movie.id); onRemove() })}>Retirer de ma collection</button>
    <p role="status" className="text-sm">{message}</p>
  </div>
}
