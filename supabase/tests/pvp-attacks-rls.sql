-- Ataques entre jugadores (migración 033): quien ataca a otro personaje publica el ataque y le manda el daño;
-- la ficha atacada lo recibe y lo marca aplicado. Nadie manda daño fuera de su mesa. Cada «ok:» es una comprobación.
\set ON_ERROR_STOP 1
insert into auth.users values
 ('33000000-0000-0000-0000-0000000000d1','pvp-dm@x'),
 ('33000000-0000-0000-0000-0000000000a1','pvp-ana@x'),
 ('33000000-0000-0000-0000-0000000000b1','pvp-beto@x'),
 ('33000000-0000-0000-0000-0000000000c1','pvp-otro@x');
insert into campaigns (id,name,code,dm_id) values
 ('33000000-0000-0000-0000-0000000000f1','Mesa PvP','PVP033','33000000-0000-0000-0000-0000000000d1'),
 ('33000000-0000-0000-0000-0000000000f2','Otra mesa','PVP034','33000000-0000-0000-0000-0000000000d1');
insert into members (campaign_id,user_id,role) values
 ('33000000-0000-0000-0000-0000000000f1','33000000-0000-0000-0000-0000000000d1','dm'),
 ('33000000-0000-0000-0000-0000000000f1','33000000-0000-0000-0000-0000000000a1','player'),
 ('33000000-0000-0000-0000-0000000000f1','33000000-0000-0000-0000-0000000000b1','player'),
 ('33000000-0000-0000-0000-0000000000f2','33000000-0000-0000-0000-0000000000d1','dm'),
 ('33000000-0000-0000-0000-0000000000f2','33000000-0000-0000-0000-0000000000c1','player');
insert into characters (id,campaign_id,owner_id,name,data) values
 ('33000000-0000-0000-0000-0000000000a2','33000000-0000-0000-0000-0000000000f1','33000000-0000-0000-0000-0000000000a1','Ana','{}'),
 ('33000000-0000-0000-0000-0000000000b2','33000000-0000-0000-0000-0000000000f1','33000000-0000-0000-0000-0000000000b1','Beto','{}'),
 ('33000000-0000-0000-0000-0000000000c2','33000000-0000-0000-0000-0000000000f2','33000000-0000-0000-0000-0000000000c1','Ciro','{}');
create function pg_temp.check(label text, ok boolean) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FALLA: %', label; end if; raise notice 'ok: %', label; end $$;
-- Corre la inserción como el usuario actual y dice si la base la aceptó.
create function pg_temp.accepted(statement text) returns boolean language plpgsql as $$
begin
  execute statement;
  return true;
exception when insufficient_privilege or check_violation or invalid_text_representation then
  return false;
end $$;

set role authenticated;
set request.jwt.claim.sub = '33000000-0000-0000-0000-0000000000a1';
-- Lo que manda la ficha de Ana al atacar a Beto (table-ui.js: attackTarget y damageTarget).
select pg_temp.check('Ana publica su ataque contra Beto',
  pg_temp.accepted($q$insert into events (campaign_id, author_id, kind, payload)
    values ('33000000-0000-0000-0000-0000000000f1', auth.uid(), 'attack',
      '{"attacker":"Ana","target":"Beto","targetId":"33000000-0000-0000-0000-0000000000b2","label":"Rayo de fuego","total":17,"natural":12,"hit":true}')$q$));
select pg_temp.check('Ana le manda el daño a la ficha de Beto',
  pg_temp.accepted($q$insert into events (campaign_id, author_id, kind, target_character, visibility, payload)
    values ('33000000-0000-0000-0000-0000000000f1', auth.uid(), 'damage', '33000000-0000-0000-0000-0000000000b2', 'all',
      '{"amount":7,"source":"Rayo de fuego","type":"fuego","from":"Ana"}')$q$));
-- Proyectil mágico (rolls-ui.js): un dardo contra otro jugador.
select pg_temp.check('Ana le manda un dardo de Proyectil mágico a Beto',
  pg_temp.accepted($q$insert into events (campaign_id, author_id, kind, target_character, visibility, payload)
    values ('33000000-0000-0000-0000-0000000000f1', auth.uid(), 'damage', '33000000-0000-0000-0000-0000000000b2', 'all',
      '{"amount":3,"source":"Proyectil mágico","type":"fuerza","magicMissile":true,"from":"Ana"}')$q$));
select pg_temp.check('no manda daño a una ficha de otra mesa',
  not pg_temp.accepted($q$insert into events (campaign_id, author_id, kind, target_character, visibility, payload)
    values ('33000000-0000-0000-0000-0000000000f1', auth.uid(), 'damage', '33000000-0000-0000-0000-0000000000c2', 'all',
      '{"amount":7,"source":"Trampa"}')$q$));
select pg_temp.check('no manda daño sin una ficha destino',
  not pg_temp.accepted($q$insert into events (campaign_id, author_id, kind, visibility, payload)
    values ('33000000-0000-0000-0000-0000000000f1', auth.uid(), 'damage', 'all', '{"amount":7}')$q$));
select pg_temp.check('no manda daño en cero, negativo, enorme o como texto',
  not pg_temp.accepted($q$insert into events (campaign_id, author_id, kind, target_character, visibility, payload)
    values ('33000000-0000-0000-0000-0000000000f1', auth.uid(), 'damage', '33000000-0000-0000-0000-0000000000b2', 'all', '{"amount":0}')$q$)
  and not pg_temp.accepted($q$insert into events (campaign_id, author_id, kind, target_character, visibility, payload)
    values ('33000000-0000-0000-0000-0000000000f1', auth.uid(), 'damage', '33000000-0000-0000-0000-0000000000b2', 'all', '{"amount":-5}')$q$)
  and not pg_temp.accepted($q$insert into events (campaign_id, author_id, kind, target_character, visibility, payload)
    values ('33000000-0000-0000-0000-0000000000f1', auth.uid(), 'damage', '33000000-0000-0000-0000-0000000000b2', 'all', '{"amount":100000}')$q$)
  and not pg_temp.accepted($q$insert into events (campaign_id, author_id, kind, target_character, visibility, payload)
    values ('33000000-0000-0000-0000-0000000000f1', auth.uid(), 'damage', '33000000-0000-0000-0000-0000000000b2', 'all', '{"amount":"7"}')$q$));
select pg_temp.check('no publica ataques en una mesa ajena',
  not pg_temp.accepted($q$insert into events (campaign_id, author_id, kind, payload)
    values ('33000000-0000-0000-0000-0000000000f2', auth.uid(), 'attack', '{"attacker":"Ana","hit":true}')$q$));

-- Beto recibe el daño, lo marca aplicado y no puede reescribirlo.
set request.jwt.claim.sub = '33000000-0000-0000-0000-0000000000b1';
select pg_temp.check('Beto ve los dos daños pendientes',
  (select count(*) from events where kind = 'damage' and target_character = '33000000-0000-0000-0000-0000000000b2'
    and applied_at is null) = 2);
update events set applied_at = now(), payload = '{"amount":1}'
  where kind = 'damage' and target_character = '33000000-0000-0000-0000-0000000000b2';
select pg_temp.check('Beto marca el daño aplicado sin cambiar el monto',
  (select count(*) from events where kind = 'damage' and target_character = '33000000-0000-0000-0000-0000000000b2'
    and applied_at is not null) = 2
  and (select sum((payload->>'amount')::int) from events where kind = 'damage'
    and target_character = '33000000-0000-0000-0000-0000000000b2') = 10);

-- Ciro, de otra mesa, no manda nada a esta.
set request.jwt.claim.sub = '33000000-0000-0000-0000-0000000000c1';
select pg_temp.check('alguien de otra mesa no ataca ni daña acá',
  not pg_temp.accepted($q$insert into events (campaign_id, author_id, kind, payload)
    values ('33000000-0000-0000-0000-0000000000f1', auth.uid(), 'attack', '{"hit":true}')$q$)
  and not pg_temp.accepted($q$insert into events (campaign_id, author_id, kind, target_character, visibility, payload)
    values ('33000000-0000-0000-0000-0000000000f1', auth.uid(), 'damage', '33000000-0000-0000-0000-0000000000b2', 'all', '{"amount":7}')$q$));
reset role;
