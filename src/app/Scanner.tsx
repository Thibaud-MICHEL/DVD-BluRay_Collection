import { useEffect, useState } from 'react'
import { Html5Qrcode, Html5QrcodeSupportedFormats as F } from 'html5-qrcode'

const button = 'min-h-11 rounded-lg border border-line bg-panel px-3.5 text-sm font-bold'

export default function Scanner({ onCode }: { onCode: (ean: string) => Promise<string> }) {
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [camera, setCamera] = useState(false)

  async function submit(raw: string) {
    let ean = raw.trim()
    if (!/^\d{8,14}$/.test(ean)) return setMessage('Le code-barres contient 8 à 14 chiffres.')
    if (ean.length === 12) ean = `0${ean}`
    setCode(ean)
    try { setMessage(await onCode(ean)) } catch (error: any) { setMessage(`Erreur : ${error.message}`) }
  }

  useEffect(() => {
    if (!camera) return
    const reader = new Html5Qrcode('lecteur', { formatsToSupport: [F.EAN_13, F.EAN_8, F.UPC_A], verbose: false })
    let done = false
    const started = reader.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 250, height: 120 } },
      text => { if (done) return; done = true; setCamera(false); submit(text) }, undefined)
    started.catch(() => { setMessage('Caméra indisponible : tape le code.'); setCamera(false) })
    return () => { started.then(() => reader.stop()).catch(() => {}) }
  }, [camera])

  return <div className="grid gap-2">
    <button type="button" className="min-h-11 rounded-lg bg-flare font-extrabold text-[#1e100c]" onClick={() => setCamera(!camera)}>{camera ? 'Arrêter la caméra' : 'Scanner le code-barres'}</button>
    {camera && <div id="lecteur" className="overflow-hidden rounded-lg" />}
    <div className="flex gap-2">
      <input name="ean" required inputMode="numeric" placeholder="Code-barres" value={code} onChange={e => setCode(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); submit(code) } }} className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-cinema px-3" />
      <button type="button" className={button} onClick={() => submit(code)}>Valider</button>
    </div>
    <p role="status" className="text-sm text-dim">{message}</p>
  </div>
}
