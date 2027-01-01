alter table public.bibliotheque add column if not exists avis text check (char_length(avis) <= 1000);
drop function public.activite();
create function public.activite() returns table (pseudo text, ean text, titre text, annee text, version text, ajoute_le timestamptz, envie boolean, note int, avis text, chemin text)
language sql stable security definer set search_path = '' as $$
  select p.pseudo, b.ean, coalesce(e.film_titre, e.titre), e.annee, e.version, b.ajoute_le, b.envie,
    (select round(avg(v))::int from unnest(array[b.n_image, b.n_son, b.n_bonus, b.n_boitier]) v),
    b.avis,
    (select f.chemin from public.photos f where f.ean = b.ean and f.statut = 'approuvee' order by (f.user_id = b.user_id) desc, f.cree_le limit 1)
  from public.bibliotheque b
  join public.abonnements a on a.suivi = b.user_id and a.suiveur = auth.uid()
  join public.abonnements r on r.suiveur = b.user_id and r.suivi = auth.uid()
  join public.profiles p on p.id = b.user_id
  join public.editions e on e.ean = b.ean
  order by b.ajoute_le desc limit 50 $$;
revoke execute on function public.activite from public, anon;
grant execute on function public.activite to authenticated;
