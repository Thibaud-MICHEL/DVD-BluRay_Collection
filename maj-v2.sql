-- Notes de l'édition
alter table public.bibliotheque
  add column if not exists n_image smallint check (n_image between 1 and 5),
  add column if not exists n_son smallint check (n_son between 1 and 5),
  add column if not exists n_bonus smallint check (n_bonus between 1 and 5),
  add column if not exists n_boitier smallint check (n_boitier between 1 and 5);
create or replace function public.notes_edition(p_ean text)
returns table (image numeric, son numeric, bonus numeric, boitier numeric)
language sql stable security definer set search_path = '' as
$$ select round(avg(n_image), 1), round(avg(n_son), 1), round(avg(n_bonus), 1), round(avg(n_boitier), 1)
   from public.bibliotheque where ean = p_ean $$;
grant update (genre, realisateur) on public.editions to authenticated;

-- Comptes Google : pas de pseudo fourni, on en crée un neutre.
create or replace function public.nouveau_profil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, pseudo)
  values (new.id, coalesce(new.raw_user_meta_data->>'pseudo', 'membre-' || left(new.id::text, 8)));
  return new;
end $$;
