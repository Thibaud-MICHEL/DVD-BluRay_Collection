import { useEffect, useState, type FormEvent } from 'react'
import QRCode from 'qrcode'
import Scanner from './Scanner'
import { findEdition, details, gallery } from './supabase'
import { searchFilms, type Film } from './films'

const field = 'min-h-11 w-full rounded-lg border border-line bg-cinema px-3'
const button = 'min-h-11 rounded-lg border border-line px-3.5 text-sm font-bold'
const main = 'min-h-11 rounded-lg bg-flare px-4 font-extrabold text-[#1e100c]'
const labels: Record<string, string> = { image: 'Image', son: 'Son', bonus: 'Bonus', boitier: 'Boîtier' }

const card = 'grid content-start gap-3 rounded-2xl border border-line bg-cinema/40 p-4 sm:p-5'
const heading = 'font-display text-2xl font-bold uppercase'
const Choices = ({ name, label, options }: { name: string; label: string; options: string[] }) => <fieldset className="grid gap-2">
  <legend className="mb-2 text-sm font-bold">{label}</legend>
  <div className="flex flex-wrap gap-2">{options.map((o, i) => <label key={o} className="min-h-11 flex-1 cursor-pointer rounded-xl border border-line px-3 py-2.5 text-center text-sm font-bold has-checked:border-flare has-checked:bg-flare has-checked:text-[#1e100c]">
    <input type="radio" name={name} value={o} defaultChecked={!i} className="sr-only" />{o}</label>)}</div>
</fieldset>

export default function ScanFlow({ movies, onAdd }: { movies: any[]; onAdd: (movie: any, photo?: File) => void }) {
  const [result, setResult] = useState<{ ean: string; found: any; average?: any; photos: { url: string }[] }>()

  const [qr, setQr] = useState('')
  useEffect(() => {
    // Souris précise et survol : on considère que c'est un ordinateur.
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) QRCode.toDataURL(`${location.origin}/?scan=1`, { width: 220, margin: 2 }).then(setQr)
  }, [])

  const [film, setFilm] = useState({ title: '', year: '', director: '' })
  const [step, setStep] = useState(false)
  const [wikidata, setWikidata] = useState('')
  const [choices, setChoices] = useState<Film[]>([])
  const [info, setInfo] = useState('')
  const [fileName, setFileName] = useState('')
  async function search() {
    if (film.title.trim().length < 2) return
    setInfo('Recherche…')
    try {
      const films = await searchFilms(film.title.trim())
      setChoices(films)
      setInfo(films.length ? 'Choisis le bon film.' : 'Aucun film trouvé : remplis les champs à la main.')
    } catch { setInfo('Recherche indisponible : remplis les champs à la main.') }
  }
  const reset = () => { setResult(undefined); setFilm({ title: '', year: '', director: '' }); setChoices([]); setInfo(''); setFileName(''); setStep(false); setWikidata('') }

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
    onAdd({ id: ean, title: text('title'), year: Number(text('year')) || 0, genre: '', director: text('director'), wikidata,
      version: [text('format'), text('type') === 'Standard' ? '' : text('type'), text('precision')].filter(Boolean).join(' ').slice(0, 80),
      format: text('format'), wanted: text('destination') === 'Mes envies' }, photo.size ? photo : undefined)
  }

  return <div className="fiche-page mx-auto grid w-full max-w-2xl gap-4">
    {found ? <>
      <div className="flex gap-4">
        {cover && <img src={cover} alt="" className="aspect-[2/3] w-32 shrink-0 rounded-lg object-cover" />}
        <div className="grid content-start gap-1">
          <h3 className="font-display text-3xl font-bold">{found.title}</h3>
          <p>{[found.year || '', found.version || found.format].filter(Boolean).join(' · ')}</p>
          {found.director && <p className="text-dim">Réalisation : {found.director}</p>}
          <p className="text-xs text-dim">Code-barres {ean}</p>
          {Object.entries(labels).map(([key, label]) => average?.[key] && <p key={key} className="text-sm">{label} : <b>{average[key]}/5</b></p>)}
        </div>
      </div>
      {photos.length > 1 && <div className="flex gap-2 overflow-x-auto">{photos.map(p => <img key={p.url} src={p.url} alt="Photo du coffret" className="aspect-[2/3] w-24 shrink-0 rounded-lg object-cover" />)}</div>}
      <p className="font-extrabold">{!mine ? '❌ Pas encore dans ta collection' : mine.wanted ? '🔖 Dans ta liste d’envies' : '✅ Dans ta collection'}</p>
      {(!mine || mine.wanted) && <button type="button" className={main} onClick={() => onAdd({ ...found, favorite: mine?.favorite, wanted: false })}>Ajouter à ma collection</button>}
      {!mine && <button type="button" className={button} onClick={() => onAdd({ ...found, wanted: true })}>Ajouter à mes envies</button>}
    </> : !step ? <section className={card}>
      <h3 className={heading}>Quel film ?</h3>
      <div className="flex gap-2">
        <input autoFocus maxLength={80} placeholder="Titre du film" value={film.title} className={field}
          onChange={e => setFilm({ ...film, title: e.target.value })} onKeyDown={e => { if (e.key === 'Enter') search() }} />
        <button type="button" className={main} onClick={search}>Chercher</button>
      </div>
      <p role="status" className="text-sm text-dim">{info}</p>
      {choices.map(c => <button type="button" key={c.id} className={`${button} py-2 text-left`} onClick={() => { setFilm(c); setWikidata(c.id); setStep(true) }}>
        {c.title} <span className="font-normal text-dim">{[c.year, c.director].filter(Boolean).join(' · ')}</span></button>)}
      {info && film.title.trim() && <button type="button" className="text-sm underline" onClick={() => { setWikidata(''); setStep(true) }}>Mon film n’est pas dans la liste : le saisir à la main</button>}
    </section> : <form onSubmit={create} className="grid gap-4">
      <section className={card}>
        <h3 className={heading}>{film.title}</h3>
        {!wikidata && <p className="text-sm text-dim">Saisie manuelle : visible par toi seul jusqu’à validation.</p>}
        <input type="hidden" name="title" value={film.title} />
        <input name="year" inputMode="numeric" placeholder="Année" aria-label="Année" defaultValue={film.year} className={field} />
        <input name="director" placeholder="Réalisation" aria-label="Réalisation" defaultValue={film.director} className={field} />
        <Choices name="format" label="Format" options={['4K UHD', 'Blu-ray', 'DVD']} />
        <Choices name="type" label="Type d’édition" options={['Standard', 'Steelbook', 'Coffret', 'Coffret steelbook', 'Collector', 'Digipack', 'Autre']} />
        <input name="precision" maxLength={40} placeholder="Nom de l’édition (facultatif) : anniversaire, limitée…" className={field} />
        <Choices name="destination" label="Ajouter à" options={['Ma collection', 'Mes envies']} />
        <label className="grid cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line p-5 text-center text-sm font-bold">
          {fileName || '📷 Photo du coffret (facultatif)'}
          <input type="file" name="photo" accept="image/*" className="sr-only" onChange={e => setFileName(e.target.files?.[0]?.name || '')} />
        </label>
      </section>
      <button className={`${main} min-h-13 text-base`}>Créer la fiche</button>
    </form>}
    <button type="button" className={button} onClick={reset}>Scanner un autre film</button>
  </div>
}
