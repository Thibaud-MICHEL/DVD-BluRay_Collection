-- Fiches validées par l'admin (les fiches existantes le restent).
alter table public.editions add column if not exists valide boolean not null default false;
update public.editions set valide = true;
create function public.statut_fiche() returns trigger language plpgsql set search_path = '' as
$$ begin new.valide := public.is_admin(); return new; end $$;
create trigger statut_fiche before insert on public.editions for each row execute function public.statut_fiche();
grant update (valide), delete on public.editions to authenticated;
create policy effacer on public.editions for delete to authenticated using (public.is_admin());

-- Profils visibles par tous les membres.
create function public.profil(p_id uuid) returns table (ean text, titre text, version text, envie boolean, chemin text)
language sql stable security definer set search_path = '' as $$
  select b.ean, coalesce(e.film_titre, e.titre), e.version, b.envie,
    (select f.chemin from public.photos f where f.ean = b.ean and f.statut = 'approuvee' order by (f.user_id = p_id) desc, f.cree_le limit 1)
  from public.bibliotheque b join public.editions e on e.ean = b.ean
  where b.user_id = p_id and e.valide $$;
revoke execute on function public.profil from public, anon;
grant execute on function public.profil to authenticated;
