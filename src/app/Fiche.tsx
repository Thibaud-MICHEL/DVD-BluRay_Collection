import { useEffect, useState, type FormEvent } from 'react'
import { Criteres } from './Notes'
import { details, rate, remove } from './supabase'

const field = 'min-h-11 rounded-lg border border-line bg-cinema px-3'
const button = 'min-h-11 rounded-lg border border-line px-3.5 text-sm font-bold'

export default function Fiche({ movie, onRemove, onChange }: { movie: any; onRemove: () => void; onChange: (m: any) => void }) {
  const [data, setData] = useState<any>()
  const [message, setMessage] = useState('')
  const refresh = () => details(movie.id).then(setData)
  const attempt = (action: () => Promise<unknown>) => action().catch(error => setMessage(error.message))
  useEffect(() => { attempt(refresh) }, [movie.id])


  return <div className="fiche-page mt-5 grid gap-3 border-t border-line pt-4">
    <Criteres movie={movie} />
    {data?.mine && !data.mine.envie && <><h3 className="font-extrabold">Mon avis</h3><form className="grid gap-2" onSubmit={event => {
      event.preventDefault()
      const avis = String(new FormData(event.currentTarget).get('avis')).trim()
      attempt(async () => { await rate(movie.id, 'avis', avis); await refresh(); setMessage('Avis enregistré.') })
    }}>
      <textarea name="avis" maxLength={1000} rows={3} placeholder="Ton avis" aria-label="Ton avis" defaultValue={data.mine.avis || ''} className={`${field} py-2`} />
      <button className={button}>Publier mon avis</button>
    </form></>}
    <button type="button" className={button} onClick={() => confirm('Retirer ce film de ta collection ?') && attempt(async () => { await remove(movie.id); onRemove() })}>Retirer de ma collection</button>
    <p role="status" className="text-sm">{message}</p>
  </div>
}
