-- Tiendas del DM: cada mesa puede tener varias tiendas con precios y existencias.
-- Solo el DM de la mesa las lee y las escribe; los jugadores nunca reciben estas filas.
-- Pegar en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
begin;
create table if not exists public.shops (
  campaign_id uuid not null references public.campaigns on delete cascade,
  id text not null check (char_length(id) between 1 and 100),
  revision int not null default 1 check (revision > 0),
  data jsonb not null check (
    jsonb_typeof(data) = 'object' and octet_length(data::text) <= 262144
    and data->>'id' is not distinct from id
    and coalesce(char_length(data->>'name') between 1 and 80, false)
    and jsonb_typeof(data->'items') is not distinct from 'array'
  ),
  created_at timestamptz not null default now(),
  primary key (campaign_id, id)
);
alter table public.shops enable row level security;
revoke all on public.shops from public, anon, authenticated;
grant select, insert, update, delete on public.shops to authenticated;
drop policy if exists shops_dm on public.shops;
create policy shops_dm on public.shops for all to authenticated
  using (campaign_id in (select id from public.campaigns where dm_id = auth.uid()))
  with check (campaign_id in (select id from public.campaigns where dm_id = auth.uid()));
notify pgrst, 'reload schema';
commit;
