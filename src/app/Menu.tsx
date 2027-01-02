import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Menu as Burger } from 'lucide-react'
import { sb } from './supabase'
import { Validation, Catalogue } from './Social'

const apply = (light: boolean) => document.documentElement.classList.toggle('light', light)
apply(localStorage.getItem('cine-theme') === 'light')
const item = 'min-h-11 w-full rounded-lg px-3 text-left text-sm font-bold hover:bg-cinema'

export default function Menu() {
  const [open, setOpen] = useState(false)
  const [light, setLight] = useState(localStorage.getItem('cine-theme') === 'light')
  const [panel, setPanel] = useState<'install' | 'admin' | 'fiches'>()
  const [admin, setAdmin] = useState(false)
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => sb.from('profiles').select('is_admin').eq('id', data.session!.user.id).single())
      .then(({ data }) => setAdmin(!!data?.is_admin))
  }, [])
  const theme = () => { apply(!light); localStorage.setItem('cine-theme', light ? 'dark' : 'light'); setLight(!light) }
  const show = (next: 'install' | 'admin' | 'fiches') => { setPanel(next); setOpen(false) }

  return <div className="relative">
    <button type="button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)} className="grid size-11 place-items-center rounded-lg border border-line bg-panel"><Burger size={20} /></button>
    {open && <div className="absolute right-0 z-30 mt-2 w-52 rounded-xl border border-line bg-panel p-2 shadow-2xl">
      <button type="button" className={item} onClick={theme}>{light ? '🌙 Mode sombre' : '☀️ Mode clair'}</button>
      <button type="button" className={item} onClick={() => show('install')}>📲 Installer</button>
      {admin && <button type="button" className={item} onClick={() => show('admin')}>✅ À valider</button>}
      {admin && <button type="button" className={item} onClick={() => show('fiches')}>🗂️ Gérer les fiches</button>}
      <button type="button" className={item} onClick={() => sb.auth.signOut()}>🚪 Déconnexion</button>
    </div>}
    {panel && createPortal(<div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4">
      <div className="grid max-h-[85vh] w-full max-w-sm gap-3 overflow-auto rounded-2xl border border-line bg-panel p-5">
        {panel === 'admin' ? <Validation /> : panel === 'fiches' ? <Catalogue /> : <>
          <h2 className="font-extrabold">Mettre le site sur ton téléphone</h2>
          <p><b>iPhone (Safari)</b> : bouton Partager, puis « Sur l’écran d’accueil », puis « Ajouter ».</p>
          <p><b>Android (Chrome)</b> : menu ⋮, puis « Ajouter à l’écran d’accueil », puis « Ajouter » ou « Installer ».</p>
        </>}
        <button type="button" onClick={() => setPanel(undefined)} className="min-h-11 rounded-lg border border-line">Fermer</button>
      </div>
    </div>, document.body)}
  </div>
}
