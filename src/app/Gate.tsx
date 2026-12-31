import { useEffect, useState, type FormEvent } from 'react'
import App from './App'
import { sb, load, owned } from './supabase'
import Scanner from './Scanner'

const field = 'min-h-11 rounded-lg border border-line bg-cinema px-3'

export default function Gate() {
  const [uid, setUid] = useState<string | null>()
  const [movies, setMovies] = useState<any[]>()
  const [message, setMessage] = useState('')
  const [panel, setPanel] = useState<'check' | 'install' | null>(null)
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
    const signup = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'signup'
    const login = { email: String(data.get('email')), password: String(data.get('password')) }
    const pseudo = String(data.get('pseudo')).trim()
    if (signup && pseudo.length < 2) return setMessage('Choisis un pseudo d’au moins 2 caractères.')
    const { error } = signup ? await sb.auth.signUp({ ...login, options: { data: { pseudo } } }) : await sb.auth.signInWithPassword(login)
    setMessage(error?.message ?? '')
  }

  if (uid && movies) return <>
    <App key={uid} initialMovies={movies} />
    <div className="fixed right-3 bottom-3 z-30 flex gap-2 text-xs font-bold">
      <button type="button" onClick={() => setPanel('check')} className="rounded-full bg-flare px-3 py-2 text-[#1e100c]">Je l’ai déjà ?</button>
      <button type="button" onClick={() => setPanel('install')} className="rounded-full border border-line bg-panel px-3 py-2">Installer</button>
      <button type="button" onClick={() => sb.auth.signOut()} className="rounded-full border border-line bg-panel px-3 py-2">Déconnexion</button>
    </div>
    {panel && <div className="fixed inset-0 z-40 grid place-items-center overflow-auto bg-black/80 p-4">
      <div className="grid w-full max-w-sm gap-3 rounded-2xl border border-line bg-panel p-5">
        {panel === 'check' ? <><h2 className="font-extrabold">Je l’ai déjà ?</h2><Scanner onCode={owned} /></> : <>
          <h2 className="font-extrabold">Mettre le site sur ton téléphone</h2>
          <p><b>iPhone (Safari)</b> : bouton Partager, puis « Sur l’écran d’accueil », puis « Ajouter ».</p>
          <p><b>Android (Chrome)</b> : menu ⋮, puis « Ajouter à l’écran d’accueil », puis « Ajouter » ou « Installer ».</p>
        </>}
        <button type="button" onClick={() => setPanel(null)} className="min-h-11 rounded-lg border border-line">Fermer</button>
      </div>
    </div>}
  </>
  return <main className="grid min-h-full place-items-center p-6">
    {uid === null ? <form onSubmit={submit} className="grid w-full max-w-sm gap-3 rounded-2xl border border-line bg-panel p-6">
      <h1 className="font-display text-4xl font-bold uppercase">Cinéthèque</h1>
      <button type="button" className="min-h-11 rounded-lg bg-white font-extrabold text-black" onClick={async () => {
        const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
        if (error) setMessage(error.message)
      }}>Continuer avec Google</button>
      <input name="email" type="email" required placeholder="E-mail" className={field} />
      <input name="password" type="password" required placeholder="Mot de passe" className={field} />
      <button value="login" className="min-h-11 rounded-lg bg-flare font-extrabold text-[#1e100c]">Me connecter</button>
      <input name="pseudo" placeholder="Pseudo (pour créer un compte)" maxLength={30} className={field} />
      <button value="signup" className="min-h-11 rounded-lg border border-line font-bold">Créer mon compte</button>
      <p role="alert">{message}</p>
      <p className="text-center text-xs text-dim"><a className="underline" href="/confidentialite.html">Confidentialité</a> · <a className="underline" href="/conditions.html">Conditions d’utilisation</a></p>
    </form> : <p>{message || 'Chargement…'}</p>}
  </main>
}
