-- Supabase > SQL Editor : coller puis Run (une seule fois).
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  pseudo text unique not null check (char_length(pseudo) between 2 and 30),
  is_admin boolean not null default false
);
create table public.editions (
  ean text primary key check (ean ~ '^[0-9]{8,14}$'),
  titre text not null check (char_length(titre) between 1 and 150),
  cree_par uuid default auth.uid() references public.profiles on delete set null
);
create table public.bibliotheque (
  user_id uuid default auth.uid() references public.profiles on delete cascade,
  ean text references public.editions on delete cascade,
  note smallint check (note between 1 and 5),
  primary key (user_id, ean)
);
create table public.photos (
  id bigint generated always as identity primary key,
  ean text not null references public.editions on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  chemin text not null unique,
  credit text,
  statut text not null default 'en_attente' check (statut in ('en_attente','approuvee','refusee')),
  cree_le timestamptz not null default now()
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select coalesce((select is_admin from public.profiles where id = auth.uid()), false) $$;

create function public.nouveau_profil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, pseudo) values (new.id, new.raw_user_meta_data->>'pseudo');
  return new;
end $$;
create trigger apres_inscription after insert on auth.users
  for each row execute function public.nouveau_profil();

create function public.note_moyenne(p_ean text) returns numeric
language sql stable security definer set search_path = '' as
$$ select round(avg(note), 1) from public.bibliotheque where ean = p_ean $$;

-- Un signalement repasse la photo en attente.
create function public.signaler(p_id bigint) returns void
language sql security definer set search_path = '' as
$$ update public.photos set statut = 'en_attente' where id = p_id and statut = 'approuvee' $$;
revoke execute on function public.signaler from public, anon;
grant execute on function public.signaler to authenticated;

alter table public.profiles enable row level security;
alter table public.editions enable row level security;
alter table public.bibliotheque enable row level security;
alter table public.photos enable row level security;

grant select on public.profiles, public.editions, public.photos to anon, authenticated;
grant insert on public.editions to authenticated;
grant select, insert, update, delete on public.bibliotheque to authenticated;
grant insert, update, delete on public.photos to authenticated;

create policy lire on public.profiles for select using (true);
create policy lire on public.editions for select using (true);
create policy creer on public.editions for insert to authenticated with check (cree_par = auth.uid());
create policy perso on public.bibliotheque for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy lire on public.photos for select
  using (statut = 'approuvee' or user_id = auth.uid() or public.is_admin());
create policy envoyer on public.photos for insert to authenticated with check (
  user_id = auth.uid() and chemin like auth.uid()::text || '/%'
  and (public.is_admin() or (statut = 'en_attente' and credit is null)));
create policy valider on public.photos for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy supprimer on public.photos for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Stockage privé : une photo en attente n'est pas visible des autres.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 3000000, array['image/jpeg']);
create policy photos_envoi on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_lecture on storage.objects for select using (
  bucket_id = 'photos' and ((storage.foldername(name))[1] = auth.uid()::text
  or exists (select 1 from public.photos p where p.chemin = objects.name)));
create policy photos_suppression on storage.objects for delete to authenticated using (
  bucket_id = 'photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- « Vu » et annonces (simple lien, aucun paiement sur le site)
alter table public.bibliotheque
  add column vu boolean not null default false,
  add column lien text check (lien ~ '^https://(www\.)?(vinted\.(fr|be)|leboncoin\.fr|ebay\.(fr|be|com))/'),
  add column etat text check (char_length(etat) <= 500);

create function public.annonces(p_ean text) returns table (pseudo text, lien text, etat text)
language sql stable security definer set search_path = '' as
$$ select p.pseudo, b.lien, b.etat from public.bibliotheque b
   join public.profiles p on p.id = b.user_id
   where b.ean = p_ean and b.lien is not null $$;
revoke execute on function public.annonces from public, anon;
grant execute on function public.annonces to authenticated;

-- Page Ventes : photo du vendeur en priorité, sinon une autre photo validée
create function public.ventes() returns table (titre text, pseudo text, lien text, description text, chemin text)
language sql stable security definer set search_path = '' as
$$ select e.titre, p.pseudo, b.lien, b.etat,
     (select f.chemin from public.photos f where f.ean = b.ean and f.statut = 'approuvee'
      order by (f.user_id = b.user_id) desc, f.cree_le limit 1)
   from public.bibliotheque b
   join public.editions e on e.ean = b.ean
   join public.profiles p on p.id = b.user_id
   where b.lien is not null $$;
revoke execute on function public.ventes from public, anon;
grant execute on function public.ventes to authenticated;

-- Bons plans : proposés par les membres, validés par l'admin
create table public.bons_plans (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  titre text not null check (char_length(titre) between 1 and 150),
  description text check (char_length(description) <= 500),
  lien text not null check (lien ~ '^https://'),
  fin date,
  valide boolean not null default false
);
alter table public.bons_plans enable row level security;
grant select, insert, update, delete on public.bons_plans to authenticated;
create policy lire on public.bons_plans for select
  using (valide or user_id = auth.uid() or public.is_admin());
create policy proposer on public.bons_plans for insert to authenticated
  with check (user_id = auth.uid() and (public.is_admin() or not valide));
create policy valider on public.bons_plans for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy supprimer on public.bons_plans for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());
