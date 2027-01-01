alter table public.bibliotheque add column if not exists ajoute_le timestamptz not null default now();
create table if not exists public.abonnements (
  suiveur uuid default auth.uid() references public.profiles on delete cascade,
  suivi uuid references public.profiles on delete cascade,
  primary key (suiveur, suivi), check (suiveur <> suivi));
alter table public.abonnements enable row level security;
grant select, insert, delete on public.abonnements to authenticated;
create policy miens on public.abonnements for select to authenticated using (auth.uid() in (suiveur, suivi));
create policy ajouter on public.abonnements for insert to authenticated with check (suiveur = auth.uid());
create policy retirer on public.abonnements for delete to authenticated using (auth.uid() in (suiveur, suivi));

create function public.amis() returns table (id uuid, pseudo text, moi boolean, lui boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.pseudo, bool_or(a.suiveur = auth.uid()), bool_or(a.suivi = auth.uid())
  from public.abonnements a
  join public.profiles p on p.id = case when a.suiveur = auth.uid() then a.suivi else a.suiveur end
  where auth.uid() in (a.suiveur, a.suivi) group by p.id, p.pseudo $$;

-- Activité visible seulement entre amis (ajout réciproque).
create function public.activite() returns table (pseudo text, ean text, titre text, version text, ajoute_le timestamptz, envie boolean, chemin text)
language sql stable security definer set search_path = '' as $$
  select p.pseudo, b.ean, coalesce(e.film_titre, e.titre), e.version, b.ajoute_le, b.envie,
    (select f.chemin from public.photos f where f.ean = b.ean and f.statut = 'approuvee' order by (f.user_id = b.user_id) desc, f.cree_le limit 1)
  from public.bibliotheque b
  join public.abonnements a on a.suivi = b.user_id and a.suiveur = auth.uid()
  join public.abonnements r on r.suiveur = b.user_id and r.suivi = auth.uid()
  join public.profiles p on p.id = b.user_id
  join public.editions e on e.ean = b.ean
  order by b.ajoute_le desc limit 50 $$;
revoke execute on function public.amis, public.activite from public, anon;
grant execute on function public.amis, public.activite to authenticated;
