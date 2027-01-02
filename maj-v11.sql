alter table public.editions add column if not exists wikidata text check (wikidata ~ '^Q[0-9]+$');
-- Film issu de Wikidata : publié. Saisie manuelle : en attente.
create or replace function public.statut_fiche() returns trigger language plpgsql set search_path = '' as
$$ begin new.valide := public.is_admin() or new.wikidata is not null; return new; end $$;
drop policy lire on public.editions;
create policy lire on public.editions for select using (valide or cree_par = auth.uid() or public.is_admin()
  or exists (select 1 from public.bibliotheque b where b.ean = editions.ean and b.user_id = auth.uid()));

-- Notes de 0 à 5, demi-étoiles, plus une note générale.
alter table public.bibliotheque add column if not exists n_general numeric(2,1) check (n_general between 0 and 5);
do $$ declare c text; begin
  foreach c in array array['n_image','n_son','n_bonus','n_boitier'] loop
    execute format('alter table public.bibliotheque drop constraint if exists bibliotheque_%s_check, alter column %I type numeric(2,1), add constraint bibliotheque_%s_check check (%I between 0 and 5)', c, c, c, c);
  end loop;
end $$;
drop function public.notes_edition(text);
create function public.notes_edition(p_ean text) returns table (general numeric, image numeric, son numeric, bonus numeric, boitier numeric)
language sql stable security definer set search_path = '' as
$$ select round(avg(n_general),1), round(avg(n_image),1), round(avg(n_son),1), round(avg(n_bonus),1), round(avg(n_boitier),1) from public.bibliotheque where ean = p_ean $$;

-- « J’aime » sur les photos.
create table public.photo_likes (
  id bigint generated always as identity primary key,
  photo_id bigint not null references public.photos on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  unique (photo_id, user_id));
alter table public.photo_likes enable row level security;
grant select, insert, delete on public.photo_likes to authenticated;
grant select on public.photo_likes to anon;
create policy lire on public.photo_likes for select using (true);
create policy aimer on public.photo_likes for insert to authenticated with check (user_id = auth.uid());
create policy retirer on public.photo_likes for delete to authenticated using (user_id = auth.uid());

-- Activité : demi-étoiles, fiches validées seulement.
drop function public.activite();
create function public.activite() returns table (pseudo text, ean text, titre text, annee text, version text, ajoute_le timestamptz, envie boolean, note float8, avis text, chemin text)
language sql stable security definer set search_path = '' as $$
  select p.pseudo, b.ean, coalesce(e.film_titre, e.titre), e.annee, e.version, b.ajoute_le, b.envie, b.n_general::float8, b.avis,
    (select f.chemin from public.photos f where f.ean = b.ean and f.statut = 'approuvee' order by (select count(*) from public.photo_likes l where l.photo_id = f.id) desc, f.cree_le limit 1)
  from public.bibliotheque b
  join public.abonnements a on a.suivi = b.user_id and a.suiveur = auth.uid()
  join public.abonnements r on r.suiveur = b.user_id and r.suivi = auth.uid()
  join public.profiles p on p.id = b.user_id
  join public.editions e on e.ean = b.ean and e.valide
  order by b.ajoute_le desc limit 50 $$;
revoke execute on function public.activite from public, anon;
grant execute on function public.activite to authenticated;
