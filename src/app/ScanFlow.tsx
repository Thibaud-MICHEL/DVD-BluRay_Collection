import { useEffect, useState, type FormEvent } from 'react'
import QRCode from 'qrcode'
import Scanner from './Scanner'
import { findEdition, details, gallery } from './supabase'

const field = 'min-h-11 w-full rounded-lg border border-line bg-cinema px-3'
const button = 'min-h-11 rounded-lg border border-line px-3.5 text-sm font-bold'
const main = 'min-h-11 rounded-lg bg-flare px-4 font-extrabold text-[#1e100c]'
const labels: Record<string, string> = { image: 'Image', son: 'Son', bonus: 'Bonus', boitier: 'Boîtier' }

export default function ScanFlow({ movies, onAdd }: { movies: any[]; onAdd: (movie: any, photo?: File) => void }) {
  const [result, setResult] = useState<{ ean: string; found: any; average?: any; photos: { url: string }[] }>()

  const [qr, setQr] = useState('')
  useEffect(() => {
    // Souris précise et survol : on considère que c'est un ordinateur.
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) QRCode.toDataURL(`${location.origin}/?scan=1`, { width: 220, margin: 2 }).then(setQr)
  }, [])

  async function lookup(ean: string) {
    const found = await findEdition(ean)
    const [info, photos] = found ? await Promise.all([details(ean), gallery(ean)]) : [undefined, []]
    setResult({ ean, found, average: info?.average, photos })
    return ''
  }
  if (!result) return <div className="grid gap-3">
    {qr ? <div className="grid justify-items-center gap-2 text-center">
      <p className="font-extrabold">Scanne avec ton téléphone</p>
      <img src={qr} alt="QR code pour ouvrir le scan sur ton téléphone" width={220} height={220} className="rounded-lg bg-white" />
      <p className="text-sm text-dim">Connecte-toi avec le même compte, ajoute tes films, puis actualise ici.</p>
      <button type="button" className={button} onClick={() => location.reload()}>Actualiser ma collection</button>
      <p className="text-sm text-dim">Ou saisis le code ci-dessous.</p>
    </div> : <p className="text-dim">Scanne le code-barres ou saisis-le.</p>}
    <Scanner onCode={lookup} />
  </div>

  const { ean, found, average, photos } = result
  const mine = movies.find(item => item.id === ean)
  const cover = found?.poster || photos[0]?.url
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name)).trim()
    const photo = data.get('photo') as File
    onAdd({ id: ean, title: text('title'), year: Number(text('year')) || 0, genre: text('genre'), director: text('director'),
      format: text('format'), wanted: text('destination') === 'envies' }, photo.size ? photo : undefined)
  }

  return <div className="grid gap-4">
    {found ? <>
      <div className="flex gap-4">
        {cover && <img src={cover} alt="" className="aspect-[2/3] w-32 shrink-0 rounded-lg object-cover" />}
        <div className="grid content-start gap-1">
          <h3 className="font-display text-3xl font-bold">{found.title}</h3>
          <p>{[found.year || '', found.format, found.genre].filter(Boolean).join(' · ')}</p>
          {found.director && <p className="text-dim">Réalisation : {found.director}</p>}
          <p className="text-xs text-dim">Code-barres {ean}</p>
          {Object.entries(labels).map(([key, label]) => average?.[key] && <p key={key} className="text-sm">{label} : <b>{average[key]}/5</b></p>)}
        </div>
      </div>
      <p className="font-extrabold">{!mine ? '❌ Pas encore dans ta collection' : mine.wanted ? '🔖 Dans ta liste d’envies' : '✅ Dans ta collection'}</p>
      {(!mine || mine.wanted) && <button type="button" className={main} onClick={() => onAdd({ ...found, favorite: mine?.favorite, wanted: false })}>Ajouter à ma collection</button>}
      {!mine && <button type="button" className={button} onClick={() => onAdd({ ...found, wanted: true })}>Ajouter à mes envies</button>}
    </> : <form onSubmit={create} className="grid gap-3">
      <h3 className="font-extrabold">Film inconnu : crée sa fiche</h3>
      <p className="text-xs text-dim">Code-barres {ean}</p>
      <input name="title" required maxLength={80} placeholder="Titre" className={field} />
      <input name="year" type="number" placeholder="Année" className={field} />
      <input name="genre" placeholder="Genre" className={field} />
      <input name="director" placeholder="Réalisation" className={field} />
      <select name="format" aria-label="Format" className={field}><option>4K UHD</option><option>Blu-ray</option><option>DVD</option></select>
      <select name="destination" aria-label="Ajouter à" className={field}><option value="collection">Ma collection</option><option value="envies">Mes envies</option></select>
      <label className="text-sm font-bold">Photo du coffret (facultatif)<input type="file" name="photo" accept="image/*" className="block" /></label>
      <button className={main}>Créer la fiche</button>
    </form>}
    <button type="button" className={button} onClick={() => setResult(undefined)}>Scanner un autre film</button>
  </div>
}
