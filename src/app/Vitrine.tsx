import { useEffect, useState } from 'react'
import { showcase, setShowcase } from './supabase'

export default function Vitrine({ movies, onOpen }: { movies: any[]; onOpen: (id: string) => void }) {
  const [slots, setSlots] = useState<Record<number, string>>({})
  const [picking, setPicking] = useState(0)
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const refresh = () => showcase().then(setSlots)
  useEffect(() => { refresh().catch(e => setMessage(e.message)) }, [])
  const choose = (slot: number, ean: string | null) => setShowcase(slot, ean).then(refresh).then(() => { setPicking(0); setQuery('') }).catch(e => setMessage(e.message))
  const list = movies.filter(m => m.title.toLowerCase().includes(query.trim().toLowerCase()))

  return <section aria-label="Vitrine" className="mb-6 rounded-2xl border border-line bg-[linear-gradient(160deg,rgba(255,98,62,0.16),transparent_70%)] p-4 sm:p-6">
    <h2 className="mb-3 font-display text-3xl font-extrabold uppercase">Vitrine</h2>
    <div className="mx-auto grid max-w-2xl grid-cols-4 gap-2 sm:gap-5">{[1, 2, 3, 4].map(slot => {
      const movie = movies.find(m => m.id === slots[slot])
      return <div key={slot} className="grid content-start gap-1 text-center">
        <button type="button" aria-label={movie ? movie.title : `Choisir le favori ${slot}`} onClick={() => movie ? onOpen(movie.id) : setPicking(slot)}
          className={`grid aspect-[2/3] w-full place-items-center overflow-hidden rounded-lg text-3xl text-dim ${movie ? 'shadow-2xl transition hover:-translate-y-1' : 'border-2 border-dashed border-line'}`}>
          {!movie ? '+' : movie.poster ? <img src={movie.poster} alt="" className="size-full object-cover" /> : <span className="p-1 text-xs font-bold">{movie.title}</span>}
        </button>
        <div className="h-1.5 rounded bg-[#8a5a3b]" />
        {movie && <button type="button" className="text-xs text-dim underline" onClick={() => setPicking(slot)}>Changer</button>}
      </div>
    })}</div>
    <p role="status" className="text-sm">{message}</p>
    {picking > 0 && <div className="fixed inset-0 z-40 grid place-items-center bg-black/80 p-4">
      <div className="grid max-h-[85vh] w-full max-w-md content-start gap-2 overflow-auto rounded-2xl border border-line bg-panel p-5">
        <h3 className="font-extrabold">Choisir un favori</h3>
        <input type="search" autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher dans ma collection" className="min-h-11 w-full rounded-lg border border-line bg-cinema px-3" />
        {list.length === 0 && <p>Aucun film dans ta collection pour cette recherche.</p>}
        {list.map(m => <button type="button" key={m.id} className="min-h-11 rounded-lg border border-line px-3 py-2 text-left text-sm font-bold" onClick={() => choose(picking, m.id)}>{m.title} <span className="font-normal text-dim">{m.version || m.format}</span></button>)}
        {slots[picking] && <button type="button" className="min-h-11 text-sm underline" onClick={() => choose(picking, null)}>Vider cet emplacement</button>}
        <button type="button" className="min-h-11 rounded-lg border border-line" onClick={() => { setPicking(0); setQuery('') }}>Fermer</button>
      </div>
    </div>}
  </section>
}
