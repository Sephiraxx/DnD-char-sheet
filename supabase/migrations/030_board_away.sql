-- Aplicar después de 029_board_monster_combat.sql.
-- La ausencia planar no cambia hidden: conserva la identidad y el turno de la criatura.
begin;

alter table public.map_tokens add column if not exists away jsonb;
alter table public.map_tokens drop constraint if exists map_tokens_away_object;
alter table public.map_tokens add constraint map_tokens_away_object
  check (away is null or jsonb_typeof(away) = 'object');

-- También hay jugadores autorizados a girar monstruos: eso no les permite ausentarlos.
create or replace function public.guard_token_away() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_dm(old.campaign_id) and not coalesce(public.owns_character(old.character_id), false) then
    new.away := old.away;
  end if;
  return new;
end $$;
drop trigger if exists map_tokens_away_guard on public.map_tokens;
create trigger map_tokens_away_guard before update on public.map_tokens
  for each row execute function public.guard_token_away();

-- Una sola tirada de Intermitencia por turno, aunque estén abiertos el DM y el dueño.
create unique index if not exists events_away_turn_once on public.events (campaign_id, (payload->>'key'))
  where kind = 'spell-away-turn';
drop policy if exists events_away_turn_insert on public.events;
create policy events_away_turn_insert on public.events for insert with check (
  author_id = auth.uid() and public.is_member(campaign_id) and kind = 'spell-away-turn' and visibility = 'all'
);

commit;
