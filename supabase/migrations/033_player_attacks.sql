-- Ataques entre jugadores: un ataque contra otro personaje se publica en la mesa y su daño le llega a esa ficha,
-- que lo aplica (con Escudo, resistencias, etc.) como el daño del DM. Solo a fichas de la misma mesa.
-- Independiente de 032: se puede correr antes o después. Pegar en Supabase → SQL Editor → Run. Se puede repetir.
begin;

-- Un jugador no ve las fichas ajenas: esta consulta sí, solo para saber si la ficha es de esta mesa.
create or replace function public.character_in_campaign(p_character uuid, p_campaign uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from characters where id = p_character and campaign_id = p_campaign)
$$;

drop policy if exists events_player_combat_insert on public.events;
create policy events_player_combat_insert on public.events for insert with check (
  author_id = auth.uid() and public.is_member(campaign_id) and visibility = 'all' and (
    (kind = 'attack' and target_character is null)
    or (
      kind = 'damage'
      and target_character is not null
      and public.character_in_campaign(target_character, campaign_id)
      and case when jsonb_typeof(payload->'amount') = 'number'
        then (payload->>'amount')::numeric between 1 and 9999 else false end
    )
  )
);

notify pgrst, 'reload schema';
commit;
