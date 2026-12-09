-- Aplicar después de 037_object_prop_trigger.sql.
-- Monstruos sin ficha: cada criatura del combate guarda su estado (espacios y usos gastados, recargas,
-- acciones legendarias y concentración) junto a sus PG y CA secretos. Solo el DM lo ve: la columna
-- vive en combatant_secrets y usa la misma política secrets_dm que las demás columnas secretas.
begin;
alter table public.combatant_secrets add column if not exists state jsonb not null default '{}'::jsonb;
alter table public.combatant_secrets drop constraint if exists combatant_secrets_state_shape;
alter table public.combatant_secrets add constraint combatant_secrets_state_shape
  check (jsonb_typeof(state) = 'object' and pg_column_size(state) <= 8192);
notify pgrst, 'reload schema';
commit;
