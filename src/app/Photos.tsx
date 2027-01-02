import { useEffect, useState } from 'react'
import { gallery, like, addPhoto } from './supabase'

export default function Photos({ movie }: { movie: any }) {
  const [photos, setPhotos] = useState<any[]>([])
  const [message, setMessage] = useState('')
  const refresh = () => gallery(movie.id).then(setPhotos)
  const attempt = (action: () => Promise<unknown>) => action().catch(e => setMessage(e.message))
  useEffect(() => { attempt(refresh) }, [movie.id])
  const main = photos[0]?.url || movie.poster
  return <div className="fiche-page grid content-start gap-2">
    <div className="grid aspect-[2/3] w-44 place-items-center overflow-hidden rounded-lg bg-cinema text-sm text-dim md:w-full">
      {main ? <img src={main} alt={movie.title} className="size-full object-contain" /> : 'Pas de photo'}</div>
    <div className="flex flex-wrap gap-2">{photos.map(p => <figure key={p.id} className="w-16 text-center text-xs text-dim">
      <img src={p.url} alt={`Photo de ${p.pseudo}`} className="aspect-[2/3] w-full rounded object-cover" />
      {p.pending ? <span>en attente</span> : <button type="button" aria-pressed={p.liked} aria-label="J’aime cette photo" className="min-h-8 w-full" onClick={() => attempt(async () => { await like(p.id, p.liked); await refresh() })}>{p.liked ? '♥' : '♡'} {p.likes}</button>}
    </figure>)}</div>
    <label className="cursor-pointer rounded-lg border border-dashed border-line p-2 text-center text-sm font-bold">＋ Proposer une photo
      <input type="file" accept="image/*" className="sr-only" onChange={e => { const file = e.target.files?.[0]; if (file) attempt(async () => { await addPhoto(movie.id, file); await refresh() }) }} /></label>
    <p role="status" className="text-xs">{message}</p>
  </div>
}
