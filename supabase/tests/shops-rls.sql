\set ON_ERROR_STOP 1
begin;
create function pg_temp.check(label text, ok boolean) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FALLA: %',label; end if; raise notice 'ok: %',label; end $$;

insert into auth.users (id,email) values
 ('41000000-0000-0000-0000-000000000001','dm41@x'),
 ('41000000-0000-0000-0000-000000000002','player41@x'),
 ('41000000-0000-0000-0000-000000000003','otherdm41@x');
insert into campaigns (id,name,code,dm_id) values
 ('41000000-0000-0000-0000-000000000010','Mesa con tiendas','SHOP41','41000000-0000-0000-0000-000000000001'),
 ('41000000-0000-0000-0000-000000000011','Otra mesa','OTRA41','41000000-0000-0000-0000-000000000003');
insert into members (campaign_id,user_id,role) values
 ('41000000-0000-0000-0000-000000000010','41000000-0000-0000-0000-000000000001','dm'),
 ('41000000-0000-0000-0000-000000000010','41000000-0000-0000-0000-000000000002','player'),
 ('41000000-0000-0000-0000-000000000011','41000000-0000-0000-0000-000000000003','dm');

set role authenticated;
set request.jwt.claim.sub = '41000000-0000-0000-0000-000000000001';
insert into shops (campaign_id,id,data) values
 ('41000000-0000-0000-0000-000000000010','shop-1','{"id":"shop-1","name":"La Forja","items":[{"uid":"i1","name":"Espada larga","cp":1500,"stock":2}]}');
select pg_temp.check('el DM ve sus tiendas', (select count(*) from shops) = 1);
update shops set data = jsonb_set(data,'{name}','"La Forja de Brom"'), revision = 2 where id = 'shop-1' and revision = 1;
select pg_temp.check('el DM edita su tienda', exists(select from shops where data->>'name' = 'La Forja de Brom'));
do $$
begin
  begin
    insert into shops (campaign_id,id,data) values
      ('41000000-0000-0000-0000-000000000010','mal','{"id":"otro","name":"Mal","items":[]}');
    raise exception 'FALLA: se guardó una tienda con un id distinto al de sus datos';
  exception when check_violation then null;
  end;
  begin
    insert into shops (campaign_id,id,data) values
      ('41000000-0000-0000-0000-000000000011','ajena','{"id":"ajena","name":"Ajena","items":[]}');
    raise exception 'FALLA: el DM guardó una tienda en una mesa que no dirige';
  exception when insufficient_privilege then null;
  end;
end $$;

set request.jwt.claim.sub = '41000000-0000-0000-0000-000000000002';
select pg_temp.check('el jugador no ve las tiendas de su mesa', (select count(*) from shops) = 0);
do $$
begin
  begin
    insert into shops (campaign_id,id,data) values
      ('41000000-0000-0000-0000-000000000010','robo','{"id":"robo","name":"Robo","items":[]}');
    raise exception 'FALLA: un jugador guardó una tienda';
  exception when insufficient_privilege then null;
  end;
end $$;
with changed as (update shops set revision = 9 returning 1)
select pg_temp.check('el jugador no puede cambiar existencias', not exists(select from changed));
with gone as (delete from shops returning 1)
select pg_temp.check('el jugador no puede borrar tiendas', not exists(select from gone));

set request.jwt.claim.sub = '41000000-0000-0000-0000-000000000003';
select pg_temp.check('otro DM no ve tiendas ajenas', (select count(*) from shops) = 0);

set request.jwt.claim.sub = '41000000-0000-0000-0000-000000000001';
delete from shops where id = 'shop-1';
select pg_temp.check('el DM borra su tienda', (select count(*) from shops) = 0);
rollback;
