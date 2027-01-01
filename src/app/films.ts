// Wikidata : données libres (CC0), sans clé. Cherche uniquement des films.
export type Film = { id: string; title: string; year: string; director: string }
const api = async (params: Record<string, string>) =>
  (await fetch(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ ...params, format: 'json', origin: '*' })}`)).json()
const labels = { languages: 'fr|mul|en', languagefallback: '1' }
const name = (entity: any) => entity?.labels?.fr?.value || entity?.labels?.mul?.value || entity?.labels?.en?.value || ''

export async function searchFilms(query: string): Promise<Film[]> {
  const found = await api({ action: 'query', list: 'search', srlimit: '6', srsearch: `${query} haswbstatement:P31=Q11424|P31=Q202866|P31=Q24869` })
  const ids: string[] = found.query?.search.map((r: any) => r.title) ?? []
  if (!ids.length) return []
  const { entities } = await api({ action: 'wbgetentities', ids: ids.join('|'), props: 'labels|claims', ...labels })
  const values = (id: string, property: string) => (entities[id].claims?.[property] ?? []).map((c: any) => c.mainsnak.datavalue?.value).filter(Boolean)
  const people = [...new Set(ids.flatMap(id => values(id, 'P57').map((v: any) => v.id)))].slice(0, 50)
  const directors = people.length ? (await api({ action: 'wbgetentities', ids: people.join('|'), props: 'labels', ...labels })).entities : {}
  return ids.map(id => ({
    id,
    title: name(entities[id]),
    year: values(id, 'P577').map((v: any) => v.time.slice(1, 5)).sort()[0] || '',
    director: values(id, 'P57').map((v: any) => name(directors[v.id])).filter(Boolean).join(', '),
  })).filter(f => f.title)
}
