import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { sb } from './supabase'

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
  const { data, message } = useData<any[]>(async () => images(check(await sb.rpc('ventes'))))
  return <section className="grid gap-4">
    <h1 className="font-display text-4xl font-bold uppercase">Ventes</h1>
    <p className="text-dim">La vente se fait sur le site lié. Pour vendre, ouvre un film de ta collection.</p>
    <p role="status">{message}</p>
    {data?.length === 0 && <p>Aucune annonce pour le moment.</p>}
    <div className={grid}>{data?.map((v, i) => <article key={i} className={card}>
      <Cover src={v.image} /><h2 className="font-extrabold">{v.titre}</h2><p>{v.description}</p>
      <p className="text-sm text-dim">Vendeur : {v.pseudo}</p><Link href={v.lien}>Voir l’annonce</Link>
    </article>)}</div>
  </section>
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

export function Activite() {
  const { data, message, setMessage, run } = useData(async () => ({
    friends: check(await sb.rpc('amis')) as any[],
    feed: await images(check(await sb.rpc('activite'))),
  }))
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
  return <section className="grid gap-4">
    <h1 className="font-display text-4xl font-bold uppercase">Activité</h1>
    <form onSubmit={add} className="flex max-w-md gap-2"><input name="pseudo" required placeholder="Pseudo d’un ami" className={field} /><button className={main}>Ajouter</button></form>
    <p role="status">{message}</p>
    {data?.friends.map(f => <div key={f.id} className="flex flex-wrap items-center gap-2">
      <b>{f.pseudo}</b><span className="text-sm text-dim">{f.moi && f.lui ? 'ami' : f.moi ? 'en attente' : 'veut être ton ami'}</span>
      {!f.moi && <button className={main} onClick={() => run(() => follow(f.id))}>Accepter</button>}
      <button className={button} onClick={() => run(() => drop(f.id))}>Retirer</button>
    </div>)}
    {data?.feed.length === 0 && <p>Les derniers ajouts de tes amis apparaîtront ici.</p>}
    <Membres />
    <div className="grid max-w-xl gap-3">{data?.feed.map(a => <article key={`${a.pseudo}-${a.ean}`} className="grid grid-cols-[72px_1fr] items-center gap-3 rounded-2xl border border-line bg-panel p-3">
      <Cover src={a.image} />
      <div><p><b>{a.pseudo}</b> {a.envie ? 'a envie de' : 'a ajouté'} <b>{a.titre}</b></p>
        <p className="text-sm text-dim">{a.version} · {new Date(a.ajoute_le).toLocaleDateString('fr-FR')}</p></div>
    </article>)}</div>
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
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">{view.items.map(i => <article key={i.ean} className={card}>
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
      <button type="button" className={button} onClick={() => confirm('Supprimer cette fiche pour tout le monde ?') && run(async () => check(await sb.from('editions').delete().eq('ean', e.ean)))}>Supprimer</button>
    </form>)}
    <h2 className="text-xl font-extrabold">Photos à valider ({data?.photos.length ?? 0})</h2>
    {data?.photos.map(p => <article key={p.id} className={card}>
      <Cover src={p.image} /><span className="text-sm">{p.profiles.pseudo} · {p.ean}</span>
      <button className={main} onClick={() => decide(p.id, 'approuvee')}>Publier</button>
      <button className={button} onClick={() => decide(p.id, 'refusee')}>Refuser</button>
    </article>)}
  </div>
}
