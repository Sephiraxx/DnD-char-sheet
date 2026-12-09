-- Aplicar después de 038_monster_state.sql.
-- Tipo de criatura de cada combatiente (aberración, bestia, muerto viviente…). Es público como el resto de la
-- fila de combatants: así la ficha de cada jugador marca sola el daño extra de un arma «contra» ese tipo
-- (Maza de disrupción contra muertos vivientes, flechas matadragones…). Las criaturas ocultas siguen ocultas por
-- las políticas que ya tiene la tabla.
begin;
alter table public.combatants add column if not exists creature_type text;
alter table public.combatants drop constraint if exists combatants_creature_type_known;
alter table public.combatants add constraint combatants_creature_type_known check (
  creature_type is null or creature_type in ('aberration', 'beast', 'celestial', 'construct', 'dragon', 'elemental',
    'fey', 'fiend', 'giant', 'humanoid', 'monstrosity', 'ooze', 'plant', 'undead'));
notify pgrst, 'reload schema';
commit;
