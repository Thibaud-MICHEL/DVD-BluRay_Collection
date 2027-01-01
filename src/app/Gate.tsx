import { useEffect, useState, type FormEvent } from 'react'
import App from './App'
import { sb, load, owned } from './supabase'
import Scanner from './Scanner'
import { Validation } from './Social'

const field = 'min-h-11 rounded-lg border border-line bg-cinema px-3'

export default function Gate() {
  const [uid, setUid] = useState<string | null>()
  const [movies, setMovies] = useState<any[]>()
  const [message, setMessage] = useState('')
  const [create, setCreate] = useState(false)
  const [panel, setPanel] = useState<'check' | 'install' | 'admin' | null>(null)
  const [admin, setAdmin] = useState(false)
  useEffect(() => {
    setAdmin(false)
    if (uid) sb.from('profiles').select('is_admin').eq('id', uid).single().then(({ data }) => setAdmin(!!data?.is_admin))
  }, [uid])
  useEffect(() => {
    const { data } = sb.auth.onAuthStateChange((_event, session) => setUid(session?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    setMovies(undefined)
    if (uid) load().then(setMovies).catch(error => setMessage(error.message))
  }, [uid])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const signup = create
    const login = { email: String(data.get('email')), password: String(data.get('password')) }
    const pseudo = String(data.get('pseudo') ?? '').trim()
    if (signup && pseudo.length < 2) return setMessage('Choisis un pseudo d’au moins 2 caractères.')
    const { error } = signup ? await sb.auth.signUp({ ...login, options: { data: { pseudo } } }) : await sb.auth.signInWithPassword(login)
    setMessage(error?.message ?? '')
  }

  if (uid && movies) return <>
    <App key={uid} initialMovies={movies} />
    <div className="fixed right-3 bottom-3 z-30 flex gap-2 text-xs font-bold">
      {admin && <button type="button" onClick={() => setPanel('admin')} className="rounded-full border border-flare bg-panel px-3 py-2">À valider</button>}
      <button type="button" onClick={() => setPanel('check')} className="rounded-full bg-flare px-3 py-2 text-[#1e100c]">Je l’ai déjà ?</button>
      <button type="button" onClick={() => setPanel('install')} className="rounded-full border border-line bg-panel px-3 py-2">Installer</button>
      <button type="button" onClick={() => sb.auth.signOut()} className="rounded-full border border-line bg-panel px-3 py-2">Déconnexion</button>
    </div>
    {panel && <div className="fixed inset-0 z-40 grid place-items-center overflow-auto bg-black/80 p-4">
      <div className="grid w-full max-w-sm gap-3 rounded-2xl border border-line bg-panel p-5">
        {panel === 'admin' ? <div className="max-h-[70vh] overflow-auto"><Validation /></div> : panel === 'check' ? <><h2 className="font-extrabold">Je l’ai déjà ?</h2><Scanner onCode={owned} /></> : <>
          <h2 className="font-extrabold">Mettre le site sur ton téléphone</h2>
          <p><b>iPhone (Safari)</b> : bouton Partager, puis « Sur l’écran d’accueil », puis « Ajouter ».</p>
          <p><b>Android (Chrome)</b> : menu ⋮, puis « Ajouter à l’écran d’accueil », puis « Ajouter » ou « Installer ».</p>
        </>}
        <button type="button" onClick={() => setPanel(null)} className="min-h-11 rounded-lg border border-line">Fermer</button>
      </div>
    </div>}
  </>
  if (uid !== null) return <main className="grid min-h-full place-items-center p-6"><p>{message || 'Chargement…'}</p></main>
  return <main className="grid min-h-full place-items-center bg-[radial-gradient(ellipse_at_top,#4a1f16,transparent_60%)] p-5">
    <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-line bg-panel shadow-2xl md:grid-cols-2">
      <div className="flex flex-col justify-between gap-8 bg-[linear-gradient(160deg,#3a1a14,#151517)] p-8">
        <div><h1 className="font-display text-5xl font-extrabold uppercase">Ciné<span className="text-flare">thèque</span></h1>
          <p className="mt-3 text-lg">Ta collection de films, sur une seule étagère.</p></div>
        <div aria-hidden="true" className="flex h-32 items-end gap-1.5 border-b-8 border-[#8a5a3b] px-2">
          {['h-28 bg-flare', 'h-24 bg-[#d9b45a]', 'h-32 bg-[#47606e]', 'h-28 bg-[#7d3b52]', 'h-20 bg-[#5c7a55]', 'h-28 bg-[#d8d2c8]', 'h-24 bg-[#334]'].map((c, i) => <span key={i} className={`w-7 rounded-t-sm ${c}`} />)}
        </div>
      </div>
      <form onSubmit={submit} className="grid content-center gap-3 p-8">
        <h2 className="text-2xl font-extrabold">{create ? 'Créer un compte' : 'Bon retour !'}</h2>
        <button type="button" className="min-h-12 rounded-xl bg-white font-extrabold text-black" onClick={async () => {
          const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
          if (error) setMessage(error.message)
        }}><span className="mr-2 text-[#4285f4]">G</span>Continuer avec Google</button>
        <p className="text-center text-sm text-dim">ou avec ton e-mail</p>
        {create && <input name="pseudo" required minLength={2} maxLength={30} placeholder="Pseudo" className={field} />}
        <input name="email" type="email" required placeholder="E-mail" className={field} />
        <input name="password" type="password" required placeholder="Mot de passe" className={field} />
        <button className="min-h-12 rounded-xl bg-flare font-extrabold text-[#1e100c]">{create ? 'Créer mon compte' : 'Me connecter'}</button>
        <button type="button" className="text-sm underline" onClick={() => { setCreate(!create); setMessage('') }}>{create ? 'J’ai déjà un compte' : 'Pas encore de compte ?'}</button>
        <p role="alert" className="text-sm">{message}</p>
        <p className="text-center text-xs text-dim"><a className="underline" href="/confidentialite.html">Confidentialité</a> · <a className="underline" href="/conditions.html">Conditions d’utilisation</a></p>
      </form>
    </div>
  </main>
}
