-- El botín preparado por el DM queda fuera de la vista y del alcance de los jugadores.
\set ON_ERROR_STOP 1
insert into auth.users values
  ('00000000-0000-0000-0000-00000000d031', 'dm031@x'),
  ('00000000-0000-0000-0000-00000000a031', 'a031@x');
insert into campaigns (id, name, code, dm_id) values
  ('10000000-0000-0000-0000-00000000c031', 'La cripta', 'BOT031', '00000000-0000-0000-0000-00000000d031');
insert into members values
  ('10000000-0000-0000-0000-00000000c031', '00000000-0000-0000-0000-00000000d031', 'dm', 'DM'),
  ('10000000-0000-0000-0000-00000000c031', '00000000-0000-0000-0000-00000000a031', 'player', 'Ana');
insert into characters (id, campaign_id, owner_id, name, data) values
  ('20000000-0000-0000-0000-00000000d031', '10000000-0000-0000-0000-00000000c031', '00000000-0000-0000-0000-00000000d031', 'Rita', '{}'),
  ('20000000-0000-0000-0000-00000000a031', '10000000-0000-0000-0000-00000000c031', '00000000-0000-0000-0000-00000000a031', 'Ana', '{}');
create function pg_temp.check(label text, ok boolean) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FALLA: %', label; end if; raise notice 'ok: %', label; end $$;

set role authenticated; set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000d031';
insert into loot (id, campaign_id, name, hidden, data) values
  ('60000000-0000-0000-0000-000000003101', '10000000-0000-0000-0000-00000000c031', 'Llave de hueso', true, '{"chest":"Cofre de la cripta"}'),
  ('60000000-0000-0000-0000-000000003102', '10000000-0000-0000-0000-00000000c031', 'Carta sellada', true, '{}'),
  ('60000000-0000-0000-0000-000000003103', '10000000-0000-0000-0000-00000000c031', 'Cuerda', false, '{}');
insert into loot (id, campaign_id, name) values
  ('60000000-0000-0000-0000-000000003104', '10000000-0000-0000-0000-00000000c031', 'Antorcha');
select pg_temp.check('el DM ve los dos objetos ocultos',
  (select count(*) from loot where campaign_id = '10000000-0000-0000-0000-00000000c031' and hidden) = 2);
select pg_temp.check('el DM ve el nombre del cofre',
  (select data->>'chest' from loot where id = '60000000-0000-0000-0000-000000003101') = 'Cofre de la cripta');

set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000a031';
select pg_temp.check('la jugadora ve cero objetos ocultos',
  (select count(*) from loot where campaign_id = '10000000-0000-0000-0000-00000000c031' and hidden) = 0);
select pg_temp.check('la jugadora ve los objetos visibles',
  (select count(*) from loot where campaign_id = '10000000-0000-0000-0000-00000000c031') = 2);
select pg_temp.check('un objeto agregado sin indicar hidden queda visible',
  (select not hidden from loot where id = '60000000-0000-0000-0000-000000003104'));
with changed as (
  update loot set claimed_character = '20000000-0000-0000-0000-00000000a031'
    where id = '60000000-0000-0000-0000-000000003101' returning id
)
select pg_temp.check('el update directo no reclama el objeto oculto', (select count(*) from changed) = 0);
do $$ begin
  begin
    perform claim_loot_for_delivery('60000000-0000-0000-0000-000000003101', '20000000-0000-0000-0000-00000000a031');
    raise exception 'FALLA: el RPC aceptó un objeto oculto';
  exception when raise_exception then
    perform pg_temp.check('el RPC trata el objeto oculto como no disponible', sqlerrm = 'Ese objeto ya no está disponible.');
  end;
end $$;
update loot set hidden = true, claimed_character = '20000000-0000-0000-0000-00000000a031'
  where id = '60000000-0000-0000-0000-000000003103';
select pg_temp.check('la jugadora puede reclamar un objeto visible pero el guard conserva hidden',
  (select not hidden and claimed_character = '20000000-0000-0000-0000-00000000a031'
     from loot where id = '60000000-0000-0000-0000-000000003103'));

set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000d031';
select pg_temp.check('el objeto oculto sigue sin reclamar',
  (select claimed_character is null from loot where id = '60000000-0000-0000-0000-000000003101'));
select pg_temp.check('el intento de reclamar el objeto oculto no creó un evento',
  (select count(*) from events where campaign_id = '10000000-0000-0000-0000-00000000c031') = 0);
update loot set hidden = false where id = '60000000-0000-0000-0000-000000003101';
select pg_temp.check('el DM puede tomar un objeto oculto para su ficha',
  claim_loot_for_delivery('60000000-0000-0000-0000-000000003102', '20000000-0000-0000-0000-00000000d031') > 0);

set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000a031';
select pg_temp.check('la entrega oculta del DM no aparece en la actividad de la jugadora',
  (select count(*) from events where campaign_id = '10000000-0000-0000-0000-00000000c031') = 0);
select pg_temp.check('la jugadora ve el objeto que mostró el DM',
  (select name = 'Llave de hueso' and not hidden from loot where id = '60000000-0000-0000-0000-000000003101'));
select pg_temp.check('el RPC entrega el objeto revelado',
  claim_loot_for_delivery('60000000-0000-0000-0000-000000003101', '20000000-0000-0000-0000-00000000a031') > 0);
select pg_temp.check('el objeto revelado queda reclamado por la ficha',
  (select claimed_character = '20000000-0000-0000-0000-00000000a031'
     from loot where id = '60000000-0000-0000-0000-000000003101'));
select pg_temp.check('el RPC creó el evento de entrega',
  (select count(*) from events where campaign_id = '10000000-0000-0000-0000-00000000c031'
    and kind = 'item' and target_character = '20000000-0000-0000-0000-00000000a031' and payload->>'name' = 'Llave de hueso') = 1);
reset role;
