alter table public.editions add column if not exists genre text, add column if not exists realisateur text;
alter table public.bibliotheque add column if not exists favori boolean not null default false,
  add column if not exists envie boolean not null default false;
