-- Aplicar después de 036_object_props.sql.
-- El disparador de 027 borraba creature_model en toda ficha que no fuera monstruo ni PNJ,
-- así que los objetos perdían su apariencia «prop:<id>» al guardarse o al restaurar una copia.
begin;
create or replace function public.set_board_hp_fraction() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind not in ('monster', 'npc') then
    new.model_form := null;
    -- Un objeto conserva solo la apariencia de un mueble del catálogo (la valida la aplicación).
    if new.kind <> 'object' or new.creature_model is null or new.creature_model not like 'prop:%' then
      new.creature_model := null;
    end if;
  end if;
  if new.kind <> 'monster' then new.show_hp := false; end if;
  new.hp_fraction := null;
  if new.kind = 'monster' and new.show_hp and new.combatant_id is not null then
    select least(1.0, greatest(0.0, s.hp::real / s.max_hp)) into new.hp_fraction
    from public.combatant_secrets s
    where s.combatant_id = new.combatant_id and s.campaign_id = new.campaign_id;
  end if;
  return new;
end $$;
notify pgrst, 'reload schema';
commit;
