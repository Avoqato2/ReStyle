-- SCRUM-172: Hauptsaison pro Outfit (Pflicht beim Anlegen, Filter in SCRUM-174).
-- Kein Default: in Prod gibt es noch keine Outfits.
alter table public.outfits
  add column season public.garment_season not null;

-- Berechnetes Feld für PostgREST: select('*, is_complete') bzw. .eq('is_complete', true).
-- Vollständig = shoes und (full_body oder top + bottom), outer optional.
-- Wird nicht gespeichert, damit es nach save_outfit oder Garment-Löschen nie veraltet.
-- security invoker: RLS auf outfit_items gilt auch hier.
create function public.is_complete(o public.outfits)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (select 1 from public.outfit_items i where i.outfit_id = o.id and i.layer = 'shoes')
     and (
       exists (select 1 from public.outfit_items i where i.outfit_id = o.id and i.layer = 'full_body')
       or (
         exists (select 1 from public.outfit_items i where i.outfit_id = o.id and i.layer = 'top')
         and exists (select 1 from public.outfit_items i where i.outfit_id = o.id and i.layer = 'bottom')
       )
     );
$$;

-- Nur angemeldete User (AGENTS: anon hat keinen Zugriff), wie delete_garment.
revoke execute on function public.is_complete(public.outfits) from public, anon;
grant execute on function public.is_complete(public.outfits) to authenticated;
