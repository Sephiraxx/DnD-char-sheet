-- Aplicar después de 030_board_away.sql.
begin;

alter table public.loot add column if not exists hidden boolean not null default false;

drop policy if exists loot_select on public.loot;
create policy loot_select on public.loot for select
  using (public.is_dm(campaign_id) or (public.is_member(campaign_id) and not hidden));

-- Un jugador solo puede reclamar un objeto libre y visible para una ficha propia.
drop policy if exists loot_update on public.loot;
create policy loot_update on public.loot for update
  using (public.is_dm(campaign_id) or (public.is_member(campaign_id) and claimed_character is null and not hidden))
  with check (public.is_dm(campaign_id) or public.owns_character(claimed_character));

create or replace function public.loot_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_dm(old.campaign_id) then
    new.campaign_id := old.campaign_id;
    new.name := old.name;
    new.qty := old.qty;
    new.notes := old.notes;
    new.data := old.data;
    new.hidden := old.hidden;
    new.created_at := old.created_at;
    -- Reservado por el DM para una ficha: nadie más lo puede reclamar.
    if new.claimed_character is not null and coalesce(old.data->>'for', '') <> ''
       and old.data->>'for' <> new.claimed_character::text then
      raise exception 'Ese objeto está reservado para otra ficha.';
    end if;
  end if;
  return new;
end $$;

create or replace function public.claim_loot_for_delivery(p_loot uuid, p_character uuid) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  item loot%rowtype;
  recipient characters%rowtype;
  delivery bigint;
begin
  select * into item from loot where id = p_loot for update;
  if not found or not is_member(item.campaign_id) or (item.hidden and not is_dm(item.campaign_id)) then raise exception 'Ese objeto ya no está disponible.'; end if;
  select * into recipient
    from characters c where c.id = p_character and c.owner_id = auth.uid() and c.campaign_id = item.campaign_id;
  if not found then raise exception 'Elegí una ficha propia de esta mesa.'; end if;
  if item.claimed_character is not null then raise exception 'Alguien ya tomó ese objeto.'; end if;
  if coalesce(item.data->>'for', '') not in ('', p_character::text) then
    raise exception 'El objeto está reservado para otra ficha.';
  end if;
  update loot set claimed_character = p_character, claimed_name = recipient.name where id = p_loot;
  -- Si el DM lo toma para su propia ficha, un objeto oculto tampoco aparece en la actividad de la mesa.
  insert into events (campaign_id, author_id, kind, target_character, visibility, payload)
    values (item.campaign_id, auth.uid(), 'item', p_character, case when item.hidden then 'target' else 'all' end, jsonb_build_object(
      'name', item.name, 'qty', item.qty, 'notes', item.notes, 'ref', item.data->'ref', 'from', 'Botín'
    )) returning id into delivery;
  return delivery;
end $$;

revoke all on function public.claim_loot_for_delivery(uuid, uuid) from public;
grant execute on function public.claim_loot_for_delivery(uuid, uuid) to authenticated;
notify pgrst, 'reload schema';

commit;
