import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowDownUp, ArrowRight, Bookmark, Check, ChevronDown, Clapperboard, Disc3, Film, Grid2X2, Heart, LayoutGrid, List, Menu, Moon, Plus, Search, Shuffle, ShoppingBag, Tag, Users, X, type LucideIcon } from 'lucide-react'

const formats = ['4K UHD', 'Blu-ray', 'DVD'] as const
type Format = typeof formats[number]
type View = 'collection' | 'favorites' | 'wishlist' | 'tonight' | 'sales' | 'deals' | 'friends'
type Movie = { id: string; title: string; year: number; format: Format; genre: string; director: string; poster?: string; favorite?: boolean; wanted?: boolean }
type Deal = { movie: Movie; price: number; original: number }
const initial: Movie[] = [
  { id: 'dune', title: 'Dune : Deuxième partie', year: 2024, format: '4K UHD', genre: 'Science-fiction', director: 'Denis Villeneuve', favorite: true },
  { id: 'blade', title: 'Blade Runner 2049', year: 2017, format: '4K UHD', genre: 'Science-fiction', director: 'Denis Villeneuve' },
  { id: 'interstellar', title: 'Interstellar', year: 2014, format: 'Blu-ray', genre: 'Science-fiction', director: 'Christopher Nolan', favorite: true },
  { id: 'oppenheimer', title: 'Oppenheimer', year: 2023, format: '4K UHD', genre: 'Biographie', director: 'Christopher Nolan' },
  { id: 'matrix', title: 'Matrix', year: 1999, format: 'DVD', genre: 'Science-fiction', director: 'Lana et Lilly Wachowski' },
  { id: 'grandbudapest', title: 'The Grand Budapest Hotel', year: 2014, format: 'Blu-ray', genre: 'Comédie', director: 'Wes Anderson' },
  { id: 'parasite', title: 'Parasite', year: 2019, format: 'Blu-ray', genre: 'Thriller', director: 'Bong Joon-ho', favorite: true },
  { id: 'alien', title: 'Alien, le huitième passager', year: 1979, format: 'DVD', genre: 'Science-fiction', director: 'Ridley Scott' },
  { id: 'arrival', title: 'Premier Contact', year: 2016, format: 'Blu-ray', genre: 'Science-fiction', director: 'Denis Villeneuve' },
  { id: 'madmax', title: 'Mad Max: Fury Road', year: 2015, format: '4K UHD', genre: 'Action', director: 'George Miller' },
  { id: 'pulp', title: 'Pulp Fiction', year: 1994, format: '4K UHD', genre: 'Thriller', director: 'Quentin Tarantino', wanted: true },
  { id: 'whiplash', title: 'Whiplash', year: 2014, format: 'Blu-ray', genre: 'Drame', director: 'Damien Chazelle', wanted: true },
].map(movie => ({ ...movie, poster: `${import.meta.env.BASE_URL}images/${movie.id}.jpg` })) as Movie[]

const pages = [
  { id: 'collection', label: 'Ma collection', icon: LayoutGrid },
  { id: 'tonight', label: 'Ce soir', icon: Moon },
  { id: 'friends', label: 'Amis', icon: Users },
  { id: 'sales', label: 'Ventes', icon: ShoppingBag },
  { id: 'deals', label: 'Bons plans', icon: Tag },
  { id: 'favorites', label: 'Mes favoris', icon: Heart },
  { id: 'wishlist', label: 'Liste d’envies', icon: Bookmark },
] as const
const sampleDeals: Deal[] = [
  { movie: { id: 'batman', title: 'The Batman', year: 2022, format: '4K UHD', genre: 'Action', director: 'Matt Reeves', poster: `${import.meta.env.BASE_URL}images/batman.jpg` }, price: 14.99, original: 24.99 },
  { movie: initial.find(movie => movie.id === 'whiplash')!, price: 7.99, original: 12.99 },
  { movie: { id: 'inception', title: 'Inception', year: 2010, format: 'Blu-ray', genre: 'Science-fiction', director: 'Christopher Nolan', poster: `${import.meta.env.BASE_URL}images/inception.jpg` }, price: 9.99, original: 14.99 },
]
const euro = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
const formatStyle: Record<Format, string> = {
  '4K UHD': 'text-[#ffd49a] border-[#765430] bg-[#38261c]',
  'Blu-ray': 'text-[#b0d7ff] border-[#385379] bg-[#1e3049]',
  DVD: 'text-[#dacffa] border-[#53476b] bg-[#322941]',
}
const dots: Record<Format, string> = { '4K UHD': 'bg-[#efb86d]', 'Blu-ray': 'bg-[#80b7f6]', DVD: 'bg-[#b6a2de]' }
const control = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-panel px-3.5 text-sm font-bold hover:border-dim'
const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-flare px-4 text-sm font-extrabold text-[#1e100c] hover:bg-[#ff795b]'
const field = 'min-h-11 w-full min-w-0 rounded-lg border border-line bg-cinema px-3 text-base text-white sm:text-sm'
const normalize = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('fr')

function FormatBadge({ format }: { format: Format }) {
  return <span className={`inline-flex w-fit rounded-md border px-2 py-0.5 text-xs leading-5 font-extrabold ${formatStyle[format]}`}>{format}</span>
}

function Poster({ movie }: { movie: Movie }) {
  return <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#3f2b34] via-[#262129] to-[#181719]">
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center text-dim"><Film size={24} /><span className="text-sm font-bold">{movie.title}</span></div>
    {movie.poster && <img src={movie.poster} alt="" className="relative size-full object-cover" onError={event => { event.currentTarget.hidden = true }} />}
  </div>
}

function MovieCard({ movie, list, onOpen, onFavorite }: { movie: Movie; list: boolean; onOpen: () => void; onFavorite: () => void }) {
  return <article className={`relative min-w-0 ${list ? 'rounded-xl border border-line bg-panel' : ''}`}>
    <button type="button" onClick={onOpen} className={`group flex w-full min-w-0 text-left ${list ? 'items-center gap-4 rounded-xl p-2 pr-16 sm:gap-5' : 'flex-col rounded-xl'}`}>
      <div className={`relative shrink-0 overflow-hidden rounded-xl border border-white/10 ${list ? 'h-[78px] w-[52px] rounded-md' : 'aspect-[2/3] w-full group-hover:border-flare'}`}>
        <Poster movie={movie} />
        {!list && <div className="absolute bottom-2.5 left-2.5"><FormatBadge format={movie.format} /></div>}
      </div>
      <div className={`min-w-0 ${list ? '' : 'w-full px-0.5 pt-3'}`}>
        <h3 className="line-clamp-2 text-sm font-extrabold break-words group-hover:text-[#ff947c]" title={movie.title}>{movie.title}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-dim">{movie.year}<span aria-hidden="true">·</span>{movie.genre}</p>
        {list && <div className="mt-1"><FormatBadge format={movie.format} /></div>}
      </div>
    </button>
    <button type="button" onClick={onFavorite} aria-pressed={Boolean(movie.favorite)} aria-label={`${movie.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} : ${movie.title}`} className={`absolute right-1.5 grid size-11 place-items-center rounded-full border border-white/20 bg-[#151416] hover:border-flare ${movie.favorite ? 'text-flare' : 'text-white'} ${list ? 'top-1/2 -translate-y-1/2' : 'top-1.5'}`}>
      <Heart size={17} fill={movie.favorite ? 'currentColor' : 'none'} />
    </button>
  </article>
}

function PageBanner({ icon: Icon, eyebrow, title, description, action }: { icon: LucideIcon; eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <section aria-labelledby="section-title" className="relative isolate overflow-hidden rounded-2xl border border-[#57392e] bg-gradient-to-r from-[#2a1c1d] to-[#21181b] px-5 py-7 sm:px-9 sm:py-9">
    <Icon aria-hidden="true" strokeWidth={0.65} className="absolute -right-6 -bottom-24 -z-10 hidden size-80 -rotate-12 text-[#57362f] sm:block" />
    <p className="mb-3 flex items-center gap-2 text-sm font-extrabold tracking-[.15em] text-[#ffad98] uppercase"><Icon size={17} aria-hidden="true" />{eyebrow}</p>
    <h1 id="section-title" className="font-display text-5xl leading-none font-bold uppercase sm:text-6xl">{title}</h1>
    <p className="mt-3 max-w-lg text-sm leading-relaxed font-semibold text-[#e5d8d5]">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </section>
}

function Tonight({ movie, count, onDraw, onOpen }: { movie?: Movie; count: number; onDraw: () => void; onOpen: () => void }) {
  return <section aria-labelledby="tonight-title">
    <p className="flex items-center gap-2 text-sm font-extrabold tracking-[.15em] text-[#ff947c] uppercase"><Moon size={17} aria-hidden="true" /> Séance à la maison</p>
    <h1 id="tonight-title" className="mt-2 font-display text-[clamp(3rem,6vw,5rem)] leading-none font-bold uppercase">On regarde quoi ce soir ?</h1>
    <p className="mt-3 text-sm leading-relaxed font-semibold text-dim">Laissez le hasard choisir parmi les films de votre collection.</p>
    {movie ? <div className="relative isolate mt-6 overflow-hidden rounded-2xl border border-[#57392e] bg-[#231818]">
      {movie.poster && <img key={movie.id} src={movie.poster} alt="" className="absolute inset-0 -z-20 size-full scale-110 object-cover object-center opacity-45 blur-2xl" onError={event => { event.currentTarget.hidden = true }} />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#161216]/75 to-[#171217]/95" />
      <div className="flex flex-col items-start gap-5 p-5 sm:flex-row sm:items-center sm:gap-8 sm:p-8 lg:gap-10 lg:p-10">
        <div className="aspect-[2/3] w-28 shrink-0 overflow-hidden rounded-xl border border-white/20 shadow-2xl sm:w-44 lg:w-52"><Poster key={movie.id} movie={movie} /></div>
        <div className="min-w-0 flex-1">
          <div aria-live="polite" aria-atomic="true">
            <p className="mb-3 flex items-center gap-2 text-sm font-extrabold tracking-[.12em] text-[#ffad98] uppercase"><Shuffle size={16} aria-hidden="true" /> Votre film du soir</p>
            <h2 className="font-display text-[clamp(2.5rem,5vw,5rem)] leading-[.9] font-bold break-words uppercase">{movie.title}</h2>
            <p className="mt-4 text-sm leading-relaxed font-bold text-[#e5d8d5]">{movie.year} · {movie.genre}{movie.director && ` · ${movie.director}`}</p>
            <div className="mt-3"><FormatBadge format={movie.format} /></div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button type="button" onClick={onOpen} className={primary}>Voir la fiche <ArrowRight size={17} /></button>
            {count > 1 && <button type="button" onClick={onDraw} className={control}><Shuffle size={17} /> Tirer un autre film</button>}
          </div>
        </div>
      </div>
    </div> : <p className="mt-6 rounded-xl border border-line bg-panel p-5 text-sm text-dim">Ajoutez un film à votre collection pour lancer le tirage.</p>}
    <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-dim"><Disc3 size={17} aria-hidden="true" /> {count} {count === 1 ? 'film disponible' : 'films disponibles'} pour le tirage</p>
  </section>
}

function OfferCard({ movie, price, original, children }: { movie: Movie; price: number; original?: number; children: ReactNode }) {
  return <article className="flex min-w-0 flex-col rounded-xl border border-line bg-panel p-4">
    <div className="flex items-start gap-4">
      <div className="aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-lg border border-white/10"><Poster movie={movie} /></div>
      <div className="min-w-0">
        <FormatBadge format={movie.format} />
        <h3 className="mt-2 text-base font-extrabold break-words">{movie.title}</h3>
        <p className="mt-1 text-sm text-dim">{movie.year} · {movie.genre}</p>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2 font-extrabold text-[#ffad98]">{euro.format(price)}{original !== undefined && <del className="text-sm font-semibold text-dim"><span className="sr-only">Au lieu de </span>{euro.format(original)}</del>}</p>
      </div>
    </div>
    <div className="mt-auto flex flex-wrap gap-2 pt-4">{children}</div>
  </article>
}

type Circle = { names: string[]; voter: number; votes: Partial<Record<number, string>>; picks: string[] }
const initialCircle: Circle = { names: ['Moi', 'Camille', 'Sam'], voter: 0, votes: { 1: 'interstellar', 2: 'dune' }, picks: ['dune', 'interstellar', 'grandbudapest'] }

function Friends({ movies, circle, onUpdate }: { movies: Movie[]; circle: Circle; onUpdate: (next: Circle) => void }) {
  const [error, setError] = useState('')
  const candidates = circle.picks.flatMap(id => movies.filter(movie => movie.id === id))
  const tallies = candidates.map(movie => Object.values(circle.votes).filter(id => id === movie.id).length)
  const total = tallies.reduce((sum, count) => sum + count, 0)
  const max = Math.max(0, ...tallies)
  const leaders = candidates.filter((_, i) => max > 0 && tallies[i] === max)

  function addFriend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name')).trim()
    if (!name || circle.names.some(item => normalize(item) === normalize(name))) {
      setError(name ? 'Ce prénom est déjà dans le cercle.' : 'Saisissez un prénom.')
      return
    }
    onUpdate({ ...circle, names: [...circle.names, name] })
    setError('')
    event.currentTarget.reset()
  }

  return <>
    <PageBanner icon={Users} eyebrow="Le ciné-club" title="Séance entre amis" description="Choisissez le film de votre prochaine séance ensemble. Ajoutez les prénoms, puis votez chacun votre tour sur cet appareil." />
    <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
      <section aria-labelledby="vote-title" className="min-w-0 rounded-2xl border border-line bg-panel p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-sm font-extrabold tracking-[.12em] text-[#ff947c] uppercase">Au programme</p><h2 id="vote-title" className="mt-1 font-display text-4xl leading-none font-bold uppercase">Le vote du groupe</h2></div>
          {movies.length > candidates.length && <button type="button" className={control} onClick={() => {
            const pool = movies.filter(movie => !circle.picks.includes(movie.id))
            const next = pool[Math.floor(Math.random() * pool.length)]
            if (next) onUpdate({ ...circle, votes: {}, picks: [...circle.picks.slice(1), next.id] })
          }}><Shuffle size={17} /> Nouveau vote</button>}
        </div>
        <p className="mt-3 text-sm text-dim">Un vote par personne. Un nouveau vote change un film et remet les compteurs à zéro.</p>
        <label className="mt-4 grid max-w-xs gap-1.5 text-sm font-bold">Je vote en tant que
          <select className={field} value={circle.voter} onChange={event => onUpdate({ ...circle, voter: Number(event.target.value) })}>
            {circle.names.map((name, i) => <option key={name} value={i}>{name}</option>)}
          </select>
        </label>
        <div className="mt-4 grid gap-2.5">
          {candidates.map((movie, i) => {
            const selected = circle.votes[circle.voter] === movie.id
            return <button type="button" key={movie.id} aria-pressed={selected} onClick={() => onUpdate({ ...circle, votes: { ...circle.votes, [circle.voter]: selected ? undefined : movie.id } })} className={`flex min-h-16 min-w-0 flex-wrap items-center gap-2.5 rounded-xl border p-2.5 text-left sm:gap-3 ${selected ? 'border-flare bg-[#2d211f]' : 'border-line bg-cinema hover:border-dim'}`}>
              <div className="h-14 w-9 shrink-0 overflow-hidden rounded"><Poster movie={movie} /></div>
              <span className="min-w-0 flex-[1_1_100px] text-sm font-extrabold wrap-anywhere">{movie.title}<span className="mt-1 block font-semibold text-dim">{movie.year} · {movie.format}</span></span>
              <span className="ml-auto flex shrink-0 items-center gap-1.5 rounded-full bg-[#382622] px-2.5 py-1 text-sm font-bold text-[#ffad98]">{selected && <Check size={15} aria-hidden="true" />}{tallies[i]} vote{tallies[i] === 1 ? '' : 's'}</span>
            </button>
          })}
        </div>
        <p aria-live="polite" className="mt-4 border-t border-line pt-4 text-sm font-bold wrap-anywhere text-[#ffad98]">{total} vote{total === 1 ? '' : 's'} sur {circle.names.length} · {leaders.length === 1 ? `En tête : ${leaders[0].title}` : leaders.length > 1 ? 'Égalité en tête' : 'À vous de voter !'}</p>
      </section>

      <section aria-labelledby="circle-title" className="min-w-0 self-start rounded-2xl border border-line bg-panel p-4 sm:p-6">
        <p className="text-sm font-extrabold tracking-[.12em] text-[#ff947c] uppercase">Les participants</p>
        <h2 id="circle-title" className="mt-1 font-display text-4xl leading-none font-bold uppercase">Mon cercle</h2>
        <ul className="mt-4 grid gap-2">
          {circle.names.map((name, i) => <li key={name} className="flex items-center gap-3 rounded-lg border border-line bg-cinema p-2.5">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-[#392420] text-sm font-extrabold text-[#ffad98]">{Array.from(name)[0]?.toLocaleUpperCase('fr')}</span>
            <span className="min-w-0 flex-1 text-sm font-bold wrap-anywhere">{name}</span>
            <span className="shrink-0 text-sm text-dim">{circle.votes[i] ? 'A voté' : 'En attente'}</span>
          </li>)}
        </ul>
        <form onSubmit={addFriend} className="mt-4 grid gap-2">
          <label className="grid gap-1.5 text-sm font-bold">Prénom de l’ami<input name="name" required maxLength={24} placeholder="Ex. Alex" className={field} aria-invalid={Boolean(error)} aria-describedby={error ? 'friend-error' : undefined} onChange={() => setError('')} /></label>
          {error && <p id="friend-error" role="alert" className="text-sm text-[#ffad98]">{error}</p>}
          <button type="submit" className={primary}><Plus size={17} /> Ajouter au cercle</button>
        </form>
        <p className="mt-4 text-sm leading-relaxed text-dim">Camille et Sam sont des exemples. Aucun compte ni invitation n’est créé ; le vote reste dans cette session.</p>
      </section>
    </div>
  </>
}

export default function App() {
  const [movies, setMovies] = useState(initial)
  const [view, setView] = useState<View>('collection')
  const [format, setFormat] = useState<Format | 'all'>('all')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('recent')
  const [list, setList] = useState(false)
  const [modal, setModal] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [tonightId, setTonightId] = useState<string | null>(null)
  const [sales, setSales] = useState<Record<string, number>>({ blade: 16, matrix: 5 })
  const [saleMovieId, setSaleMovieId] = useState('')
  const [saleLocked, setSaleLocked] = useState(false)
  const [circle, setCircle] = useState(initialCircle)
  const [menuOpen, setMenuOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const closeDialog = useRef<HTMLButtonElement>(null)
  const mobileMenu = useRef<HTMLButtonElement>(null)
  const active = movies.find(movie => movie.id === modal)
  const owned = movies.filter(movie => !movie.wanted)
  const tonight = owned.find(movie => movie.id === tonightId)
  const isLibrary = view === 'collection' || view === 'favorites' || view === 'wishlist'
  const matchesQuery = (movie: Movie) => normalize(`${movie.title} ${movie.director} ${movie.genre} ${movie.year}`).includes(normalize(query.trim()))
  const byView = movies.filter(movie => view === 'collection' ? !movie.wanted : view === 'wishlist' ? movie.wanted : movie.favorite)
  const visible = byView.filter(movie => (format === 'all' || movie.format === format) && matchesQuery(movie))
  const saleMovies = owned.filter(movie => sales[movie.id] !== undefined && matchesQuery(movie))
  const unlisted = owned.filter(movie => sales[movie.id] === undefined)
  const deals = sampleDeals.filter(({ movie }) => matchesQuery(movie))
  if (sort === 'title') visible.sort((a, b) => a.title.localeCompare(b.title, 'fr'))
  if (sort === 'year') visible.sort((a, b) => b.year - a.year)
  const title = pages.find(page => page.id === view)!.label

  useEffect(() => {
    if (modal) {
      if (!dialog.current?.open) dialog.current?.showModal()
      closeDialog.current?.focus()
    }
    if (!modal && dialog.current?.open) dialog.current.close()
  }, [modal])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3600)
    return () => window.clearTimeout(timer)
  }, [notice])

  function navigate(next: View, nextFormat: Format | 'all' = 'all') {
    if (next === 'tonight' && !tonight) drawMovie()
    if (menuOpen && mobileMenu.current?.getClientRects().length) mobileMenu.current.focus()
    setMenuOpen(false)
    setView(next)
    setFormat(nextFormat)
    setQuery('')
  }
  function toggleFavorite(id: string) {
    setMovies(current => current.map(movie => movie.id === id ? { ...movie, favorite: !movie.favorite } : movie))
  }
  function drawMovie() {
    const pool = owned.length > 1 ? owned.filter(movie => movie.id !== tonightId) : owned
    setTonightId(pool[Math.floor(Math.random() * pool.length)]?.id ?? null)
  }
  function openSaleEditor(id?: string) {
    setSaleMovieId(id ?? unlisted[0]?.id ?? '')
    setSaleLocked(Boolean(id))
    setModal('sell')
  }
  function saveSale(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const price = Number(new FormData(event.currentTarget).get('price'))
    if (!owned.some(movie => movie.id === saleMovieId) || !Number.isFinite(price) || price < 0.01 || price > 9999) return
    setSales(current => ({ ...current, [saleMovieId]: price }))
    setModal(null)
    navigate('sales')
    setNotice('Annonce enregistrée dans cette session.')
  }
  function removeSale(movie: Movie) {
    setSales(current => Object.fromEntries(Object.entries(current).filter(([id]) => id !== movie.id)))
    setNotice(`Annonce pour « ${movie.title} » retirée.`)
  }
  function addDealToWishlist(movie: Movie) {
    setMovies(current => current.some(item => item.id === movie.id) ? current : [...current, { ...movie, wanted: true }])
    setNotice(`« ${movie.title} » a été ajouté à votre liste d’envies.`)
  }
  function addMovie(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const movieTitle = String(data.get('title')).trim()
    if (!movieTitle) return
    const wanted = data.get('destination') === 'wishlist'
    const movie: Movie = { id: crypto.randomUUID(), title: movieTitle, year: Number(data.get('year')), genre: String(data.get('genre')), director: String(data.get('director')).trim(), format: data.get('format') as Format, wanted }
    setMovies(current => [movie, ...current])
    navigate(wanted ? 'wishlist' : 'collection')
    setSort('recent')
    setModal(null)
    setNotice(`« ${movie.title} » a bien été ajouté.`)
  }

  return (
    <div className="min-h-screen bg-cinema text-[#faf8f6] lg:grid lg:grid-cols-[232px_minmax(0,1fr)] xl:grid-cols-[244px_minmax(0,1fr)]">
      <aside className="border-b border-line bg-panel lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:border-r lg:border-b-0">
        <div className="flex min-h-[68px] items-center justify-between gap-2 px-3 min-[360px]:px-4 lg:min-h-[76px] lg:px-5">
        <button type="button" onClick={() => navigate('collection')} className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg text-left lg:gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-flare text-[#24110c]"><Clapperboard size={23} strokeWidth={2.25} /></span>
          <span><span className="block font-display text-[25px] leading-none font-bold tracking-[.035em] lg:text-[27px]">CINÉTHÈQUE<span className="text-flare">.</span></span><span className="mt-1 hidden text-sm font-semibold text-dim min-[390px]:block">Ma bibliothèque cinéma</span></span>
        </button>
        <button ref={mobileMenu} type="button" aria-expanded={menuOpen} aria-controls="site-navigation" onClick={() => setMenuOpen(current => !current)} className={`${control} shrink-0 px-2.5 lg:hidden`}>{menuOpen ? <X size={17} /> : <Menu size={17} />}Menu</button>
        </div>
        <nav id="site-navigation" aria-label="Vidéothèque" className={`${menuOpen ? 'block' : 'hidden'} px-4 pb-3 lg:block lg:px-4 lg:pt-8`}>
          <p className="mb-2 hidden px-3 text-sm font-extrabold tracking-[.12em] text-dim uppercase lg:block">Bibliothèque</p>
          <div className="grid grid-cols-2 gap-1 min-[520px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-1">
            {pages.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => navigate(id)} aria-current={view === id ? 'page' : undefined} className={`flex min-h-11 items-center gap-2 rounded-lg border px-2.5 text-left text-sm font-bold sm:gap-3 lg:w-full lg:px-3 ${view === id ? 'border-[#593128] bg-[#2d211f] text-[#ff937b]' : 'border-transparent text-dim hover:bg-[#242327] hover:text-white'}`}><Icon size={18} />{label}</button>)}
          </div>
          <div className="mt-7 hidden border-t border-line pt-6 lg:block">
            <p className="mb-2 px-3 text-sm font-extrabold tracking-[.12em] text-dim uppercase">Formats</p>
            {formats.map(item => <button key={item} type="button" aria-pressed={view === 'collection' && format === item} onClick={() => navigate('collection', view === 'collection' && format === item ? 'all' : item)} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-bold hover:bg-[#242327] ${view === 'collection' && format === item ? 'bg-[#242327] text-white' : 'text-dim'}`}><span className={`size-2 rounded-full ${dots[item]}`} />{item}<span className="ml-auto tabular-nums">{owned.filter(movie => movie.format === item).length}</span></button>)}
          </div>
        </nav>
        <div className="mt-auto hidden p-4 lg:block">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-[#1b1a1d] p-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#352521] text-[#ff937b]"><Disc3 size={19} /></span>
            <div><p className="text-sm font-extrabold">{owned.length} {owned.length === 1 ? 'édition' : 'éditions'}</p><p className="text-sm text-dim">dans la collection</p></div>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="flex min-h-[76px] flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-7 xl:px-9">
          <div className="flex items-center gap-2.5 text-sm font-bold"><span className="hidden text-dim sm:inline">Bibliothèque</span><span className="hidden text-dim sm:inline" aria-hidden="true">/</span>{title}</div>
          <div className="flex w-full items-center gap-2 sm:w-auto sm:gap-3">
            {view !== 'tonight' && view !== 'friends' && <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg border border-line bg-panel px-3 text-dim focus-within:border-flare sm:w-[245px]">
              <Search size={17} className="shrink-0" /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Rechercher un film…" aria-label="Rechercher un film" className="min-w-0 flex-1 text-base font-semibold text-white outline-none placeholder:text-dim focus-visible:outline-none sm:text-sm" />
            </label>}
            <button type="button" onClick={() => setModal('add')} className={`${primary} shrink-0`}><Plus size={18} /><span className="hidden min-[405px]:inline">Ajouter un film</span><span className="min-[405px]:hidden">Ajouter</span></button>
          </div>
        </header>

        <main className="mx-auto max-w-[1660px] px-4 pt-6 pb-12 sm:px-7 xl:px-9 xl:pt-8">
          {view === 'friends' && <Friends movies={owned} circle={circle} onUpdate={setCircle} />}
          {view === 'tonight' && <><Tonight movie={tonight} count={owned.length} onDraw={drawMovie} onOpen={() => tonight && setModal(tonight.id)} /><button type="button" onClick={() => navigate('friends')} className={`${control} mt-5`}><Users size={17} /> Choisir entre amis <ArrowRight size={17} /></button></>}
          {view === 'sales' && <>
            <PageBanner icon={ShoppingBag} eyebrow="Entre collectionneurs" title="Ventes" description="Préparez une annonce pour une édition de votre collection. Rien n’est publié et aucun paiement n’est traité dans cette démo." action={unlisted.length > 0 && <button type="button" className={primary} onClick={() => openSaleEditor()}><Plus size={18} /> Créer une annonce</button>} />
            <section aria-labelledby="sales-title" className="mt-7">
              <h2 id="sales-title" className="font-display text-4xl leading-none font-bold uppercase">Mes annonces</h2>
              <p aria-live="polite" className="mt-2 mb-5 text-sm text-dim">{saleMovies.length} {saleMovies.length === 1 ? 'annonce' : 'annonces'}</p>
              {saleMovies.length > 0 ? <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {saleMovies.map(movie => <OfferCard key={movie.id} movie={movie} price={sales[movie.id]}>
                  <button type="button" className={control} aria-label={`Modifier l’annonce : ${movie.title}`} onClick={() => openSaleEditor(movie.id)}>Modifier</button>
                  <button type="button" className={control} aria-label={`Retirer l’annonce : ${movie.title}`} onClick={() => removeSale(movie)}>Retirer</button>
                </OfferCard>)}
              </div> : <p className="rounded-xl border border-dashed border-line bg-panel p-5 text-sm text-dim">{query.trim() ? 'Aucune annonce ne correspond à cette recherche.' : 'Vous n’avez pas encore d’annonce. Créez-en une pour préparer une vente.'}</p>}
            </section>
          </>}
          {view === 'deals' && <>
            <PageBanner icon={Tag} eyebrow="À guetter" title="Bons plans" description="Une sélection d’éditions à repérer pour votre liste d’envies. Les prix sont fictifs : aucune promotion réelle n’est garantie." />
            <section aria-labelledby="deals-title" className="mt-7">
              <h2 id="deals-title" className="font-display text-4xl leading-none font-bold uppercase">Offres de démonstration</h2>
              <p aria-live="polite" className="mt-2 mb-5 text-sm text-dim">{deals.length} {deals.length === 1 ? 'offre' : 'offres'}</p>
              {deals.length > 0 ? <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {deals.map(({ movie, price, original }) => {
                  const existing = movies.find(item => item.id === movie.id)
                  return <OfferCard key={movie.id} movie={movie} price={price} original={original}>
                    {existing ? <button type="button" className={control} onClick={() => setModal(movie.id)}><ArrowRight size={17} /> {existing.wanted ? 'Dans ma liste d’envies' : 'Dans ma collection'}</button>
                      : <button type="button" className={control} onClick={() => addDealToWishlist(movie)}><Bookmark size={17} /> Ajouter à mes envies</button>}
                  </OfferCard>
                })}
              </div> : <p className="rounded-xl border border-dashed border-line bg-panel p-5 text-sm text-dim">Aucun bon plan ne correspond à cette recherche.</p>}
            </section>
          </>}
          {view === 'collection' && !query.trim() && format === 'all' && <section aria-labelledby="featured-title" className="relative isolate flex min-h-[320px] items-center overflow-hidden rounded-2xl border border-[#57392e] bg-[#231818] sm:min-h-[326px]">
            <img src={`${import.meta.env.BASE_URL}images/dunes.webp`} alt="" onError={event => { event.currentTarget.hidden = true }} className="absolute inset-0 -z-20 size-full object-cover object-[68%_53%]" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#141014] via-[#141014]/70 to-transparent sm:via-[#141014]/30" />
            <div className="relative w-full px-5 py-7 sm:px-9 xl:px-10">
              <p className="mb-3 inline-flex items-center gap-2.5 rounded-full border border-[#a65c49] bg-[#392420] px-3 py-1 text-xs font-extrabold tracking-[.15em] text-[#ffaf9b] uppercase"><span className="size-1.5 rounded-full bg-flare" />À la une</p>
              <h1 id="featured-title" className="max-w-[630px] font-display text-[clamp(2.55rem,5vw,5rem)] leading-[.88] font-bold tracking-[-.01em] uppercase">Dune : Deuxième<br />partie</h1>
              <p className="mt-4 flex flex-wrap items-center gap-2.5 text-sm font-bold text-[#e5d8d5]">2024 <span aria-hidden="true">·</span> Science-fiction <span aria-hidden="true">·</span> Denis Villeneuve</p>
              <button type="button" onClick={() => setModal('dune')} className="mt-5 inline-flex min-h-11 items-center gap-2.5 rounded-lg bg-[#f9f3ed] px-4 text-sm font-extrabold text-[#1c1716] hover:bg-[#ffd1c3]">Voir la fiche <ArrowRight size={17} /></button>
            </div>
            <div className="absolute right-5 bottom-5 hidden sm:block"><FormatBadge format="4K UHD" /></div>
          </section>}

          {isLibrary && <section aria-labelledby="library-title" className="pt-7 sm:pt-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 text-sm font-extrabold tracking-[.16em] text-[#ff947c] uppercase"><span aria-hidden="true" className="h-px w-5 bg-flare" />L’étagère</p>
                <h2 id="library-title" className="mt-1 font-display text-[clamp(2.5rem,4vw,3.5rem)] leading-none font-bold uppercase">{title}</h2>
                <p className="mt-2 text-sm font-semibold text-dim" aria-live="polite">{visible.length} {visible.length === 1 ? 'film' : 'films'}{view === 'collection' && format === 'all' && !query.trim() ? ' dans votre vidéothèque' : ''}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="relative rounded-lg">
                  <ArrowDownUp size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-dim" />
                  <select aria-label="Trier les films" value={sort} onChange={event => setSort(event.target.value)} className={`${control} appearance-none pr-9 pl-9`}>
                    <option value="recent">Ajouts récents</option><option value="title">Titre (A–Z)</option><option value="year">Année de sortie</option>
                  </select><ChevronDown size={15} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-dim" />
                </label>
                <div className="flex rounded-lg border border-line bg-panel p-0.5" aria-label="Mode d’affichage">
                  {[{ label: 'Grille', icon: Grid2X2, value: false }, { label: 'Liste', icon: List, value: true }].map(({ label, icon: Icon, value }) => <button type="button" key={label} aria-label={`Vue ${label.toLowerCase()}`} aria-pressed={list === value} onClick={() => setList(value)} className={`grid size-11 place-items-center rounded-md ${list === value ? 'bg-[#362621] text-[#ff947c]' : 'text-dim hover:bg-[#27262a]'}`}><Icon size={17} /></button>)}
                </div>
              </div>
            </div>
            <div aria-label="Filtrer par format" className="mt-5 mb-5 flex flex-wrap gap-2">
              {(['all', ...formats] as const).map(item => <button key={item} type="button" aria-pressed={format === item} onClick={() => setFormat(item)} className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3.5 text-sm font-extrabold ${format === item ? 'border-flare bg-flare text-[#1e100c]' : 'border-line bg-panel text-dim hover:border-dim hover:text-white'}`}>{item !== 'all' && <span className={`size-2 rounded-full ${format === item ? 'bg-[#422319]' : dots[item]}`} />}{item === 'all' ? 'Tous les formats' : item}</button>)}
            </div>
            {visible.length ? <div className={list ? 'grid gap-2' : 'grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 xl:grid-cols-6'}>{visible.map(movie => <MovieCard key={movie.id} movie={movie} list={list} onOpen={() => setModal(movie.id)} onFavorite={() => toggleFavorite(movie.id)} />)}</div> : <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line bg-panel p-8 text-center"><Film size={28} className="text-flare" /><p className="font-extrabold">Aucun film à afficher</p><p className="text-sm text-dim">{query || format !== 'all' ? 'Essayez une autre recherche ou retirez les filtres.' : 'Les films que vous ajoutez à cette liste apparaîtront ici.'}</p>{(query || format !== 'all') && <button type="button" className={control} onClick={() => { setQuery(''); setFormat('all') }}>Réinitialiser les filtres</button>}</div>}
          </section>}
        </main>
      </div>

      <dialog ref={dialog} aria-labelledby="dialog-title" onClose={() => setModal(null)} onClick={event => { if (event.target === event.currentTarget) setModal(null) }} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-auto rounded-2xl border border-line bg-panel p-0 text-[#faf8f6] backdrop:bg-black/75">
        <div className="p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <h2 id="dialog-title" className="min-w-0 pt-1 font-display text-4xl leading-none font-bold wrap-anywhere uppercase">{modal === 'add' ? 'Ajouter un film' : modal === 'sell' ? 'Préparer une vente' : active?.title}</h2>
            <button ref={closeDialog} type="button" aria-label="Fermer" onClick={() => setModal(null)} className={`${control} size-11 shrink-0 px-0`}><X size={20} /></button>
          </div>
          {modal === 'add' && <form onSubmit={addMovie} className="grid gap-4">
            <label className="grid gap-1.5 text-sm font-bold">Titre<input name="title" className={field} required pattern=".*\S.*" maxLength={100} placeholder="Ex. Le Samouraï" /></label>
            <div className="grid gap-3 min-[380px]:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-bold">Année<input name="year" type="number" min={1888} max={new Date().getFullYear() + 5} className={field} required placeholder="1967" /></label>
              <label className="grid gap-1.5 text-sm font-bold">Format<select name="format" className={field}>{formats.map(item => <option key={item}>{item}</option>)}</select></label>
            </div>
            <div className="grid gap-3 min-[380px]:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-bold">Réalisation<input name="director" className={field} maxLength={90} placeholder="Facultatif" /></label>
              <label className="grid gap-1.5 text-sm font-bold">Genre<select name="genre" className={field}>{['Non renseigné', 'Action', 'Animation', 'Biographie', 'Comédie', 'Drame', 'Horreur', 'Science-fiction', 'Thriller'].map(item => <option key={item}>{item}</option>)}</select></label>
            </div>
            <label className="grid gap-1.5 text-sm font-bold">Ajouter à<select name="destination" className={field} defaultValue={view === 'wishlist' ? 'wishlist' : 'collection'}><option value="collection">Ma collection</option><option value="wishlist">Liste d’envies</option></select></label>
            <button className={`${primary} mt-1`} type="submit"><Plus size={18} />Ajouter le film</button>
          </form>}
          {modal === 'sell' && <form onSubmit={saveSale} className="grid gap-4">
            {saleLocked ? <p className="text-sm font-bold">{owned.find(movie => movie.id === saleMovieId)?.title}</p> : <label className="grid gap-1.5 text-sm font-bold">Édition<select className={field} value={saleMovieId} onChange={event => setSaleMovieId(event.target.value)} required>{unlisted.map(movie => <option key={movie.id} value={movie.id}>{movie.title} · {movie.format}</option>)}</select></label>}
            <label className="grid gap-1.5 text-sm font-bold">Prix en euros<input key={saleMovieId} name="price" type="number" className={field} min="0.01" max="9999" step="0.01" placeholder="12,00" defaultValue={sales[saleMovieId]} required /></label>
            <p className="text-sm text-dim">L’annonce reste dans cette session. Elle n’est pas publiée.</p>
            <button type="submit" className={primary}>Enregistrer l’annonce</button>
          </form>}
          {active && <div className="flex flex-wrap gap-5">
            <div className="aspect-[2/3] w-[105px] shrink-0 overflow-hidden rounded-lg sm:w-36"><Poster movie={active} /></div>
            <div className="min-w-[150px] flex-1">
              <FormatBadge format={active.format} />
              <p className="mt-3 text-sm font-bold">{active.year} · {active.genre}</p>
              {active.director && <p className="mt-1 text-sm text-dim">Réalisation : {active.director}</p>}
              {active.id === 'dune' && <p className="mt-3 text-sm leading-relaxed text-dim">Sur Arrakis, Paul Atréides rejoint Chani et les Fremen pour lutter contre ceux qui ont détruit sa famille.</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" aria-pressed={Boolean(active.favorite)} className={control} onClick={() => toggleFavorite(active.id)}><Heart size={16} className={active.favorite ? 'fill-flare text-flare' : ''} />{active.favorite ? 'Dans les favoris' : 'Mettre en favori'}</button>
                {!active.wanted && <button type="button" className={control} onClick={() => openSaleEditor(active.id)}><Tag size={16} />{sales[active.id] === undefined ? 'Préparer une vente' : 'Modifier l’annonce'}</button>}
                {active.wanted && <button type="button" className={primary} onClick={() => { setMovies(current => current.map(movie => movie.id === active.id ? { ...movie, wanted: false } : movie)); setNotice(`« ${active.title} » est maintenant dans votre collection.`); setModal(null); navigate('collection') }}><Plus size={17} />Passer en collection</button>}
              </div>
            </div>
          </div>}
        </div>
      </dialog>
      <div role="status" className={notice ? 'pointer-events-none fixed right-4 bottom-4 left-4 z-10 max-w-md rounded-xl border border-[#674034] bg-[#32221f] px-4 py-3 text-sm font-bold text-[#fff2ed] sm:left-auto' : 'sr-only'}>{notice}</div>
    </div>
  )
}
