import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_KEY } from './config'

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY)
const COLS = 'titre,film_titre,annee,genre,realisateur,version'
const known = new Map<string, string>()
const state = (m: any) => `${!!m.favorite}|${!!m.wanted}`
const check = ({ data, error }: any): any => { if (error) throw error; return data }
const userId = async () => (await sb.auth.getSession()).data.session!.user.id

async function posters(eans: string[]) {
  if (!eans.length) return new Map<string, string>()
  const uid = await userId()
  const all = check(await sb.from('photos').select('ean,chemin,statut,user_id,photo_likes(id)').in('ean', eans).order('cree_le', { ascending: false }))
  const list = all.filter((p: any) => p.statut === 'approuvee' || p.user_id === uid)
    .sort((a: any, b: any) => a.photo_likes.length - b.photo_likes.length)
  if (!list.length) return new Map<string, string>()
  const signed = check(await sb.storage.from('photos').createSignedUrls(list.map((p: any) => p.chemin), 3600))
  return new Map<string, string>(list.map((p: any, i: number) => [p.ean, signed[i].signedUrl]))
}

const toMovie = (ean: string, e: any, poster?: string) => ({
  id: ean, title: (e.film_titre || e.titre) as string, year: Number(e.annee) || 0,
  format: (e.version?.startsWith('4K') ? '4K UHD' : e.version?.startsWith('Blu') ? 'Blu-ray' : 'DVD') as '4K UHD' | 'Blu-ray' | 'DVD',
  version: (e.version || '') as string, genre: (e.genre || '') as string, director: (e.realisateur || '') as string, poster,
})

export async function load() {
  const rows = check(await sb.from('bibliotheque').select(`ean,favori,envie,editions(${COLS})`).eq('user_id', await userId()))
  const images = await posters(rows.map((r: any) => r.ean))
  known.clear()
  return rows.map((r: any) => {
    const movie = { ...toMovie(r.ean, r.editions, images.get(r.ean)), favorite: r.favori as boolean, wanted: r.envie as boolean }
    known.set(r.ean, state(movie))
    return movie
  })
}

export async function findEdition(ean: string) {
  const e = check(await sb.from('editions').select(COLS).eq('ean', ean).maybeSingle())
  return e ? toMovie(ean, e, (await posters([ean])).get(ean)) : null
}

export async function save(movies: any[]) {
  for (const m of movies) {
    if (!/^\d{8,14}$/.test(m.id) || known.get(m.id) === state(m)) continue
    if (!known.has(m.id)) check(await sb.from('editions').upsert(
      { ean: m.id, titre: `${m.title} – ${m.format}`, film_titre: m.title, annee: String(m.year || ''), genre: m.genre, realisateur: m.director, version: m.version || m.format, wikidata: m.wikidata || null },
      { onConflict: 'ean', ignoreDuplicates: true }))
    check(await sb.from('bibliotheque').upsert({ user_id: await userId(), ean: m.id, favori: !!m.favorite, envie: !!m.wanted }, { onConflict: 'user_id,ean' }))
    known.set(m.id, state(m))
  }
}

export async function addPhoto(ean: string, file: File) {
  const img = await createImageBitmap(file)
  const k = Math.min(1, 1200 / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = img.width * k
  canvas.height = img.height * k
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob>(done => canvas.toBlob(b => done(b!), 'image/jpeg', 0.85))
  const uid = await userId()
  const chemin = `${uid}/${crypto.randomUUID()}.jpg`
  check(await sb.storage.from('photos').upload(chemin, blob, { contentType: 'image/jpeg' }))
  const profile = check(await sb.from('profiles').select('is_admin').eq('id', uid).single())
  check(await sb.from('photos').insert({ ean, chemin, statut: profile.is_admin ? 'approuvee' : 'en_attente' }))
  return URL.createObjectURL(blob)
}

export async function details(ean: string) {
  const uid = await userId()
  return {
    mine: check(await sb.from('bibliotheque').select('n_general,n_image,n_son,n_bonus,n_boitier,envie,lien,etat,avis').eq('user_id', uid).eq('ean', ean).maybeSingle()),
    average: check(await sb.rpc('notes_edition', { p_ean: ean }))[0],
    admin: check(await sb.from('profiles').select('is_admin').eq('id', uid).single()).is_admin as boolean,
  }
}
export async function rate(ean: string, column: string, note: number | string) {
  check(await sb.from('bibliotheque').update({ [column]: note }).eq('user_id', await userId()).eq('ean', ean))
}
export async function remove(ean: string) {
  check(await sb.from('bibliotheque').delete().eq('user_id', await userId()).eq('ean', ean))
  known.delete(ean)
}
export async function correct(m: any) {
  const rows = check(await sb.from('editions').update({ titre: `${m.title} – ${m.format}`, film_titre: m.title, annee: String(m.year || ''), genre: m.genre, realisateur: m.director, version: m.version || m.format }).eq('ean', m.id).select('ean'))
  if (!rows.length) throw new Error('Correction refusée.')
}
export async function owned(ean: string) {
  const row = check(await sb.from('bibliotheque').select('envie,editions(titre,film_titre)').eq('user_id', await userId()).eq('ean', ean).maybeSingle())
  if (!row) return '❌ Non, cette édition n’est pas dans ta collection.'
  const title = row.editions.film_titre || row.editions.titre
  return row.envie ? `🔖 « ${title} » est dans ta liste d’envies.` : `✅ Oui, tu as déjà « ${title} ».`
}
export async function sell(ean: string, lien: string | null, etat: string | null) {
  check(await sb.from('bibliotheque').update({ lien, etat }).eq('user_id', await userId()).eq('ean', ean))
}
export async function gallery(ean: string) {
  const uid = await userId()
  const all = check(await sb.from('photos').select('id,chemin,statut,user_id,profiles(pseudo),photo_likes(user_id)').eq('ean', ean).order('cree_le'))
  const rows = all.filter((p: any) => p.statut === 'approuvee' || (p.user_id === uid && p.statut === 'en_attente'))
    .sort((a: any, b: any) => b.photo_likes.length - a.photo_likes.length)
  if (!rows.length) return []
  const signed = check(await sb.storage.from('photos').createSignedUrls(rows.map((r: any) => r.chemin), 3600))
  return rows.map((r: any, i: number) => ({ id: r.id as number, url: signed[i].signedUrl as string, pseudo: r.profiles.pseudo as string,
    pending: r.statut !== 'approuvee', likes: r.photo_likes.length as number, liked: r.photo_likes.some((l: any) => l.user_id === uid) as boolean }))
}
export async function like(id: number, liked: boolean) {
  check(liked ? await sb.from('photo_likes').delete().eq('photo_id', id).eq('user_id', await userId()) : await sb.from('photo_likes').insert({ photo_id: id }))
}
export async function destroy(ean: string) {
  const photos = check(await sb.from('photos').select('chemin').eq('ean', ean))
  if (photos.length) check(await sb.storage.from('photos').remove(photos.map((p: any) => p.chemin)))
  const gone = check(await sb.from('editions').delete().eq('ean', ean).select('ean'))
  if (!gone.length) throw new Error('Suppression refusée.')
  known.delete(ean)
  window.dispatchEvent(new CustomEvent('fiche-supprimee', { detail: ean }))
}
export async function showcase() {
  const rows = check(await sb.from('bibliotheque').select('ean,vitrine').eq('user_id', await userId()).not('vitrine', 'is', null))
  return Object.fromEntries(rows.map((r: any) => [r.vitrine, r.ean])) as Record<number, string>
}
export async function setShowcase(slot: number, ean: string | null) {
  const uid = await userId()
  check(await sb.from('bibliotheque').update({ vitrine: null }).eq('user_id', uid).eq('vitrine', slot))
  if (ean) check(await sb.from('bibliotheque').update({ vitrine: slot }).eq('user_id', uid).eq('ean', ean))
}
