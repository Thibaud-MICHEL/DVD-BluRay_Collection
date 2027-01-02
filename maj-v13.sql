drop function public.notes_edition(text);
create function public.notes_edition(p_ean text)
returns table (general numeric, general_nb bigint, image numeric, image_nb bigint, son numeric, son_nb bigint,
  bonus numeric, bonus_nb bigint, boitier numeric, boitier_nb bigint)
language sql stable security definer set search_path = '' as $$
  select round(avg(n_general),1), count(n_general), round(avg(n_image),1), count(n_image), round(avg(n_son),1), count(n_son),
    round(avg(n_bonus),1), count(n_bonus), round(avg(n_boitier),1), count(n_boitier)
  from public.bibliotheque where ean = p_ean $$;
