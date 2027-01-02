import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { sb, destroy, gallery, sell } from './supabase'

const field = 'min-h-11 w-full rounded-lg border border-line bg-cinema px-3'
const button = 'min-h-11 rounded-lg border border-line px-3.5 text-sm font-bold'
const main = 'min-h-11 rounded-lg bg-flare px-4 font-extrabold text-[#1e100c]'
const card = 'grid content-start gap-2 rounded-2xl border border-line bg-panel p-4'
const grid = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
const check = ({ data, error }: any): any => { if (error) throw error; return data }

async function images(rows: any[]) {
  const paths = rows.map(r => r.chemin).filter(Boolean)
  const signed = paths.length ? check(await sb.storage.from('photos').createSignedUrls(paths, 3600)) : []
  const urls = new Map(signed.map((s: any) => [s.path, s.signedUrl]))
  return rows.map(r => ({ ...r, image: urls.get(r.chemin) as string | undefined }))
}
const Cover = ({ src }: { src?: string }) => src ? <img src={src} alt="" className="aspect-[2/3] w-full rounded-lg object-cover" /> : <div className="grid aspect-[2/3] place-items-center rounded-lg bg-cinema text-sm text-dim">Pas de photo</div>
const Link = ({ href, children }: { href: string; children: ReactNode }) => <a className="font-extrabold text-flare underline" href={href} target="_blank" rel="noopener noreferrer">{children}</a>

function useData<T>(query: () => Promise<T>) {
  const [data, setData] = useState<T>()
  const [message, setMessage] = useState('')
  const run = async (action?: () => Promise<unknown>) => {
    try { await action?.(); setData(await query()) } catch (error: any) { setMessage(error.message) }
  }
  useEffect(() => { run() }, [])
  return { data, message, setMessage, run }
}

export function Ventes() {
  const [query, setQuery] = useState('')
  const { data, message, run } = useData<any[]>(async () => images(check(await sb.rpc('ventes'))))
  const words = query.trim().toLowerCase()
  const shown = data?.filter(v => `${v.titre} ${v.description} ${v.pseudo}`.toLowerCase().includes(words))
  return <section className="grid gap-4">
    <h1 className="font-display text-4xl font-bold uppercase">Ventes</h1>
    <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher une annonce : titre, vendeur…" aria-label="Rechercher une annonce" className={`${field} max-w-md`} />
    <p className="text-dim">La vente se fait sur le site lié.</p>
    <p role="status">{message}</p>
    {shown?.length === 0 && <p>{words ? 'Aucune annonce trouvée.' : 'Aucune annonce pour le moment.'}</p>}
    <div className={grid}>{shown?.map((v, i) => <article key={`${v.lien}-${i}`} className={card}>
      <Cover src={v.image} /><h2 className="font-extrabold">{v.titre}</h2><p>{v.description}</p>
      <p className="text-sm text-dim">Vendeur : {v.pseudo}</p><Link href={v.lien}>Voir l’annonce</Link>
    </article>)}</div>
    <Annonce onChange={() => run()} />
  </section>
}

// Fenêtre « Créer une annonce » : uniquement les films de sa collection.
function Annonce({ onChange }: { onChange: () => void }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState<any>()
  const { data, message, setMessage, run } = useData<any[]>(async () => {
    const uid = (await sb.auth.getSession()).data.session!.user.id
    const rows = check(await sb.from('bibliotheque').select('ean,lien,etat,editions(titre,film_titre,version)').eq('user_id', uid).eq('envie', false))
    return rows.map((r: any) => ({ ...r, titre: r.editions.film_titre || r.editions.titre, version: r.editions.version }))
  })
  useEffect(() => {
    const show = () => { setOpen(true); setChosen(undefined); setQuery(''); setMessage(''); run() }
    window.addEventListener('creer-annonce', show)
    return () => window.removeEventListener('creer-annonce', show)
  }, [])
  if (!open) return null
  const publish = (lien: string | null, etat: string | null, done: string) => run(async () => {
    await sell(chosen.ean, lien, etat)
    setChosen(undefined); setMessage(done); onChange()
  })
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const lien = String(form.get('lien')).trim()
    if (!/^https:\/\/(www\.)?(vinted\.(fr|be)|leboncoin\.fr|ebay\.(fr|be|com))\//.test(lien)) return setMessage('Colle un lien Vinted, Leboncoin ou eBay.')
    publish(lien, String(form.get('etat')), 'Annonce publiée.')
  }
  const list = data?.filter(m => `${m.titre} ${m.version} ${m.ean}`.toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="fixed inset-0 z-40 grid place-items-center bg-black/80 p-4">
    <div className="grid max-h-[85vh] w-full max-w-lg content-start gap-3 overflow-auto rounded-2xl border border-line bg-panel p-5">
      <h2 className="text-xl font-extrabold">Créer une annonce</h2>
      {chosen ? <form key={chosen.ean} onSubmit={submit} className="grid gap-2">
        <p><b>{chosen.titre}</b> <span className="text-sm text-dim">{chosen.version}</span></p>
        <input name="lien" type="url" required placeholder="Lien de l’annonce" aria-label="Lien de l’annonce" defaultValue={chosen.lien || ''} className={field} />
        <input name="etat" maxLength={500} placeholder="Description : prix, état, contenu" aria-label="Description" defaultValue={chosen.etat || ''} className={field} />
        <button className={main}>Publier</button>
        {chosen.lien && <button type="button" className={button} onClick={() => publish(null, null, 'Annonce retirée.')}>Retirer l’annonce</button>}
        <button type="button" className="text-sm underline" onClick={() => setChosen(undefined)}>Choisir un autre film</button>
      </form> : <>
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher dans ma collection" aria-label="Rechercher dans ma collection" className={field} />
        {list?.length === 0 && <p>Aucun film trouvé dans ta collection.</p>}
        {list?.map(m => <button type="button" key={m.ean} className={`${button} py-2 text-left`} onClick={() => { setChosen(m); setMessage('') }}>
          {m.titre} <span className="font-normal text-dim">{m.version}{m.lien && ' · annonce en ligne'}</span></button>)}
      </>}
      <p role="status">{message}</p>
      <button type="button" className={button} onClick={() => setOpen(false)}>Fermer</button>
    </div>
  </div>
}

export function BonsPlans() {
  const { data, message, setMessage, run } = useData(async () => {
    const uid = (await sb.auth.getSession()).data.session!.user.id
    const today = new Date().toLocaleDateString('sv')
    const deals = check(await sb.from('bons_plans').select('*,profiles(pseudo)').or(`fin.is.null,fin.gte.${today}`).order('id', { ascending: false }))
    const admin = check(await sb.from('profiles').select('is_admin').eq('id', uid).single()).is_admin
    return { uid, admin, deals: deals as any[] }
  })
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>
    run(async () => {
      check(await sb.from('bons_plans').insert({ ...values, fin: values.fin || null, valide: true }))
      form.reset()
      setMessage('Bon plan publié.')
    })
  }
  return <section className="grid gap-4">
    <h1 className="font-display text-4xl font-bold uppercase">Bons plans</h1>
    <p role="status">{message}</p>
    {data?.deals.length === 0 && <p>Aucun bon plan en cours.</p>}
    <div className={grid}>{data?.deals.map(d => <article key={d.id} className={card}>
      <h2 className="font-extrabold">{d.titre}</h2><p>{d.description}</p>
      <p className="text-sm text-dim">Par {d.profiles.pseudo}{d.fin && `, jusqu’au ${d.fin.split('-').reverse().join('/')}`}</p>
      <Link href={d.lien}>Voir l’offre</Link>
      {(data.admin || d.user_id === data.uid) && <button className={button} onClick={() => run(async () => check(await sb.from('bons_plans').delete().eq('id', d.id)))}>Supprimer</button>}
    </article>)}</div>
    <form onSubmit={submit} className={`${card} max-w-md`}>
      <h2 className="font-extrabold">Proposer un bon plan</h2>
      <input name="titre" required maxLength={150} placeholder="Titre de l’offre" className={field} />
      <input name="description" maxLength={500} placeholder="Prix et détails" className={field} />
      <input name="lien" type="url" required pattern="https://.*" placeholder="https://…" className={field} />
      <label className="text-sm">Fin (facultatif)<input name="fin" type="date" className={field} /></label>
      <button className={main} disabled={!data}>Proposer</button>
    </form>
  </section>
}

const ago = (date: string) => {
  const hours = Math.floor((Date.now() - new Date(date).getTime()) / 36e5)
  return hours < 1 ? 'à l’instant' : hours < 24 ? `${hours} h` : `${Math.floor(hours / 24)} j`
}
const Avatar = ({ name }: { name: string }) => <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-flare text-sm font-extrabold uppercase text-[#1e100c]">{name[0]}</span>

export function Activite() {
  const [open, setOpen] = useState(false)
  const { data, message, setMessage, run } = useData(async () => ({
    friends: check(await sb.rpc('amis')) as any[],
    feed: await images(check(await sb.rpc('activite'))),
  }))
  useEffect(() => {
    const show = () => setOpen(true)
    window.addEventListener('ajouter-ami', show)
    return () => window.removeEventListener('ajouter-ami', show)
  }, [])
  const follow = async (id: string) => check(await sb.from('abonnements').upsert({ suivi: id }, { onConflict: 'suiveur,suivi', ignoreDuplicates: true }))
  const drop = async (id: string) => {
    const me = (await sb.auth.getSession()).data.session!.user.id
    check(await sb.from('abonnements').delete().or(`and(suiveur.eq.${me},suivi.eq.${id}),and(suiveur.eq.${id},suivi.eq.${me})`))
  }
  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const pseudo = String(new FormData(event.currentTarget).get('pseudo')).trim()
    run(async () => {
      const found = check(await sb.from('profiles').select('id').eq('pseudo', pseudo).maybeSingle())
      if (!found) return setMessage('Pseudo introuvable.')
      await follow(found.id)
      setMessage('Demande envoyée.')
    })
  }
  return <section className="max-w-2xl divide-y divide-line">
    {data?.friends.filter(f => !f.moi).map(f => <div key={f.id} className="flex items-center gap-3 py-3">
      <Avatar name={f.pseudo} /><p className="flex-1 text-sm"><b>{f.pseudo}</b> veut être ton ami</p>
      <button className={main} onClick={() => run(() => follow(f.id))}>Accepter</button></div>)}
    {data?.feed.length === 0 && <p className="py-6 text-dim">Les ajouts de tes amis apparaîtront ici.</p>}
    {data?.feed.map(a => a.envie ? <article key={`${a.pseudo}-${a.ean}`} className="flex items-center gap-3 bg-panel/60 px-2 py-3 text-sm text-dim">
      <Avatar name={a.pseudo} /><p className="flex-1"><b className="text-[#f8f6f4]">{a.pseudo}</b> a envie de <b className="text-[#f8f6f4]">{a.titre}</b></p><time className="text-xs">{ago(a.ajoute_le)}</time>
    </article> : <article key={`${a.pseudo}-${a.ean}`} className="flex gap-3 px-2 py-4">
      <Avatar name={a.pseudo} />
      <div className="w-16 shrink-0"><Cover src={a.image} /></div>
      <div className="min-w-0 flex-1">
        <p className="flex justify-between gap-2 text-sm text-dim"><span><b>{a.pseudo}</b> a ajouté</span><time className="text-xs">{ago(a.ajoute_le)}</time></p>
        <h2 className="font-display text-2xl font-bold">{a.titre} <span className="text-base font-semibold text-dim">{a.annee}</span></h2>
        <p className="text-sm text-dim">{a.version}</p>
        {a.note && <p className="text-flare" aria-label={`${a.note} sur 5`}>{'★'.repeat(Math.floor(a.note))}{a.note % 1 ? '½' : ''}</p>}
        {a.avis && <p className="mt-1 whitespace-pre-line">{a.avis}</p>}
      </div>
    </article>)}
    {!open && <p role="status">{message}</p>}
    {open && <div className="fixed inset-0 z-40 grid place-items-center bg-black/80 p-4">
      <div className="grid max-h-[85vh] w-full max-w-lg gap-3 overflow-auto rounded-2xl border border-line bg-panel p-5">
        <form onSubmit={add} className="flex gap-2"><input name="pseudo" required autoFocus placeholder="Pseudo d’un ami" className={field} /><button className={main}>Ajouter</button></form>
        <p role="status">{message}</p>
        {data?.friends.map(f => <div key={f.id} className="flex items-center gap-2">
          <b className="flex-1">{f.pseudo}</b><span className="text-sm text-dim">{f.moi && f.lui ? 'ami' : f.moi ? 'en attente' : 'à accepter'}</span>
          <button className={button} onClick={() => run(() => drop(f.id))}>Retirer</button></div>)}
        <Membres />
        <button className={button} onClick={() => setOpen(false)}>Fermer</button>
      </div>
    </div>}
  </section>
}

function Membres() {
  const [view, setView] = useState<{ pseudo: string; items: any[] }>()
  const { data, message, run } = useData<any[]>(async () => check(await sb.from('profiles').select('id,pseudo').order('pseudo').limit(200)))
  const open = (m: any) => run(async () => setView({ pseudo: m.pseudo, items: await images(check(await sb.rpc('profil', { p_id: m.id }))) }))
  return <div className="grid gap-3">
    <h2 className="text-xl font-extrabold">Les membres</h2>
    <p role="status">{message}</p>
    <div className="flex flex-wrap gap-2">{data?.map(m => <button key={m.id} className={button} onClick={() => open(m)}>{m.pseudo}</button>)}</div>
    {view && <><h3 className="font-extrabold">Collection de {view.pseudo} ({view.items.filter(i => !i.envie).length})</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{view.items.map(i => <article key={i.ean} className={card}>
        <Cover src={i.image} /><b>{i.titre}</b><span className="text-sm text-dim">{i.version}{i.envie && ' · envie'}</span>
      </article>)}</div></>}
  </div>
}

export function Validation() {
  const { data, message, run } = useData(async () => ({
    editions: check(await sb.from('editions').select('ean,titre').eq('valide', false)) as any[],
    photos: await images(check(await sb.from('photos').select('id,ean,chemin,profiles(pseudo)').eq('statut', 'en_attente'))),
  }))
  const decide = (id: number, statut: string) => run(async () => check(await sb.from('photos').update({ statut }).eq('id', id)))
  return <div className="grid gap-3">
    <h2 className="text-xl font-extrabold">Fiches à valider ({data?.editions.length ?? 0})</h2>
    <p role="status">{message}</p>
    {data?.editions.map(e => <form key={e.ean} className={card} onSubmit={event => {
      event.preventDefault()
      const titre = String(new FormData(event.currentTarget).get('titre'))
      run(async () => check(await sb.from('editions').update({ titre, film_titre: titre.split(' – ')[0], valide: true }).eq('ean', e.ean)))
    }}>
      <input name="titre" required defaultValue={e.titre} className={field} /><span className="text-xs text-dim">{e.ean}</span>
      <button className={main}>Valider</button>
      <button type="button" className={button} onClick={() => confirm('Supprimer cette fiche pour tout le monde ?') && run(() => destroy(e.ean))}>Supprimer</button>
    </form>)}
    <h2 className="text-xl font-extrabold">Photos à valider ({data?.photos.length ?? 0})</h2>
    {data?.photos.map(p => <article key={p.id} className={card}>
      <Cover src={p.image} /><span className="text-sm">{p.profiles.pseudo} · {p.ean}</span>
      <button className={main} onClick={() => decide(p.id, 'approuvee')}>Publier</button>
      <button className={button} onClick={() => decide(p.id, 'refusee')}>Refuser</button>
    </article>)}
  </div>
}

export function Catalogue() {
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState('')
  const { data, message, run } = useData<any[]>(async () => check(await sb.from('editions').select('ean,titre').eq('valide', true).order('titre').limit(1000)))
  const shown = data?.filter(e => `${e.titre} ${e.ean}`.toLowerCase().includes(query.trim().toLowerCase()))
  if (editing) return <Editeur ean={editing} onBack={() => { setEditing(''); run() }} />
  return <div className="grid gap-3">
    <h2 className="text-xl font-extrabold">Fiches publiées ({data?.length ?? 0})</h2>
    <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Titre ou code-barres" aria-label="Rechercher une fiche" className={field} />
    <p role="status">{message}</p>
    {shown?.length === 0 && <p>Aucune fiche trouvée.</p>}
    {shown?.map(e => <div key={e.ean} className="flex items-center gap-2 border-b border-line pb-2">
      <p className="min-w-0 flex-1"><b>{e.titre}</b><br /><span className="text-xs text-dim">{e.ean}</span></p>
      <button type="button" className={button} onClick={() => setEditing(e.ean)}>Modifier</button>
      <button type="button" className={`${button} text-flare`} onClick={() => confirm(`Supprimer « ${e.titre} » et ses photos pour TOUS les membres ?`) && run(() => destroy(e.ean))}>Supprimer</button>
    </div>)}
  </div>
}

function Editeur({ ean, onBack }: { ean: string; onBack: () => void }) {
  const { data, message, setMessage, run } = useData(async () => ({
    fiche: check(await sb.from('editions').select('titre,film_titre,annee,realisateur,version').eq('ean', ean).single()),
    photos: await gallery(ean),
  }))
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const v = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>
    run(async () => {
      const titre = [v.film_titre, v.version].filter(Boolean).join(' – ').slice(0, 150)
      const rows = check(await sb.from('editions').update({ ...v, titre }).eq('ean', ean).select('ean'))
      setMessage(rows.length ? 'Fiche enregistrée.' : 'Modification refusée.')
    })
  }
  const inputs = [['film_titre', 'Titre du film'], ['annee', 'Année'], ['realisateur', 'Réalisation'], ['version', 'Version (ex. : 4K UHD Steelbook)']]
  return <div className="grid gap-3">
    <button type="button" className={button} onClick={onBack}>← Toutes les fiches</button>
    <h2 className="text-xl font-extrabold">Modifier la fiche</h2>
    <p className="text-xs text-dim">Code-barres {ean}</p>
    {data && <form onSubmit={submit} className="grid gap-2">
      {inputs.map(([name, label]) => <label key={name} className="grid gap-1 text-sm font-bold">{label}
        <input name={name} required={name === 'film_titre'} maxLength={80} defaultValue={data.fiche[name] || (name === 'film_titre' ? data.fiche.titre : '')} className={field} /></label>)}
      <button className={main}>Enregistrer</button>
    </form>}
    <p role="status">{message}</p>
    <div className="flex flex-wrap gap-3">{data?.photos.map((p: any) => <figure key={p.id} className="grid w-24 gap-1 text-center text-xs text-dim">
      <img src={p.url} alt={`Photo de ${p.pseudo}`} className="aspect-[2/3] w-full rounded object-cover" />
      <figcaption>{p.pseudo} · ♥ {p.likes}{p.pending && ' · en attente'}</figcaption>
      <button type="button" className="underline" onClick={() => confirm('Retirer cette photo du site ?') && run(async () => check(await sb.from('photos').update({ statut: 'refusee' }).eq('id', p.id)))}>Retirer</button>
    </figure>)}</div>
  </div>
}
