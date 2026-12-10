const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { load } = require('./load.js');

const plain = v => JSON.parse(JSON.stringify(v));

test('tiendas: precios en piezas de cobre, texto y cobro', () => {
  const { Shops: S } = load();
  assert.equal(S.toCp({ gp: 12, sp: 5, cp: 3 }), 1253);
  assert.equal(S.toCp({ gp: -4, sp: 'x' }), 0);
  assert.equal(S.fromGp(0.05), 5);
  assert.deepEqual(plain(S.coins(1253)), { gp: 12, sp: 5, cp: 3 });
  assert.deepEqual(plain(S.payment(1253)), { pp: 0, ep: 0, gp: 12, sp: 5, cp: 3 });
  assert.equal(S.priceText(150000), '1.500 po');
  assert.equal(S.priceText(205), '2 po 5 pc');
  assert.equal(S.priceText(0), 'gratis');
});

test('tiendas: precio sugerido del catálogo (Manual del Jugador y rareza)', () => {
  const c = load();
  const S = c.Shops;
  assert.equal(S.suggestedCp('gear:longsword'), 1500);
  assert.equal(S.suggestedCp({ kind: 'gear', id: 'arrow' }), 5);
  const magic = c.MagicItems.ITEMS.find(x => c.Shop.magicPrice(x));
  const p = c.Shop.magicPrice(magic);
  const cp = S.suggestedCp('magic:' + magic.id);
  assert.ok(cp >= p.min * 100 && cp <= p.max * 100, magic.id);
  assert.equal(S.suggestedCp('homebrew:abc'), null);
  assert.equal(S.suggestedCp('gear:no-existe'), null);
  assert.equal(S.suggestedCp(''), null);
});

test('tiendas: crear, limpiar y editar sin perder los objetos', () => {
  const { Shops: S } = load();
  assert.throws(() => S.create({ name: '   ' }), /nombre/);
  const shop = S.create({ name: '  La Forja  ', kind: 'Herrería', location: 'Puerto' });
  assert.match(shop.id, /^shop-/);
  assert.equal(shop.name, 'La Forja');
  assert.deepEqual(plain(shop.items), []);
  const stocked = S.addItem(shop, { name: 'Espada larga', ref: { kind: 'gear', id: 'longsword' }, cp: 1500, stock: 2 });
  const edited = S.edit(stocked, { name: 'La Forja de Brom', items: [] });
  assert.equal(edited.name, 'La Forja de Brom');
  assert.equal(edited.items.length, 1, 'editar la tienda no toca sus objetos');
  assert.deepEqual(plain(edited.items[0].ref), { kind: 'gear', id: 'longsword' });
  assert.throws(() => S.edit(edited, { name: '' }), /nombre/);

  const dirty = S.clean({
    id: 'x',
    name: 'N'.repeat(200),
    items: [
      { uid: 'a', name: 'Cuerda', cp: -5, stock: 3.7 },
      { uid: 'a', name: 'Antorcha', cp: '12', stock: '' },
      { uid: 'b', name: '   ', cp: 1 },
      'basura',
    ],
  });
  assert.equal(dirty.name.length, S.LIMITS.name);
  assert.deepEqual(plain(dirty.items.map(x => [x.name, x.cp, x.stock])), [
    ['Cuerda', 0, 3],
    ['Antorcha', 12, null],
  ]);
  assert.notEqual(dirty.items[0].uid, dirty.items[1].uid, 'los uid repetidos se renuevan');
});

test('tiendas: agregar, editar y quitar objetos', () => {
  const { Shops: S } = load();
  let shop = S.create({ name: 'Alquimista' });
  assert.throws(() => S.addItem(shop, { name: '' }), /objeto/);
  shop = S.addItem(shop, { name: 'Poción de curación', cp: 5000, stock: 3 });
  shop = S.addItem(shop, { name: 'Antídoto', cp: 5000, stock: null });
  const [potion, antidote] = shop.items;
  shop = S.updateItem(shop, potion.uid, { cp: 4500, stock: 5 });
  assert.equal(shop.items[0].cp, 4500);
  assert.equal(shop.items[0].stock, 5);
  assert.equal(shop.items[0].uid, potion.uid);
  assert.throws(() => S.updateItem(shop, 'nope', { cp: 1 }), /ya no está/);
  assert.throws(() => S.updateItem(shop, potion.uid, { name: '' }), /nombre/);
  shop = S.removeItem(shop, antidote.uid);
  assert.deepEqual(plain(shop.items.map(x => x.name)), ['Poción de curación']);
  const full = S.clean({ id: 'f', name: 'Llena', items: Array.from({ length: 300 }, (_, i) => ({ name: 'x' + i })) });
  assert.throws(() => S.addItem(full, { name: 'Uno más' }), /hasta 300/);
});

test('tiendas: vender descuenta existencias y calcula el total', () => {
  const { Shops: S } = load();
  let shop = S.create({ name: 'Mercado' });
  shop = S.addItem(shop, { name: 'Flecha', cp: 5, stock: 20 });
  shop = S.addItem(shop, { name: 'Ración', cp: 50, stock: null });
  const [arrow, ration] = shop.items;

  const sale = S.sell(shop, arrow.uid, 12);
  assert.equal(sale.total, 60);
  assert.equal(sale.qty, 12);
  assert.equal(sale.shop.items[0].stock, 8);
  assert.equal(shop.items[0].stock, 20, 'no cambia la tienda original');

  const haggled = S.sell(sale.shop, arrow.uid, 8, 3);
  assert.equal(haggled.total, 24, 'precio regateado por unidad');
  assert.equal(haggled.shop.items[0].stock, 0);
  assert.equal(S.stockText(haggled.shop.items[0]), 'Agotado');
  assert.throws(() => S.sell(haggled.shop, arrow.uid, 1), /agotado/);
  assert.throws(() => S.sell(sale.shop, arrow.uid, 9), /Solo quedan 8/);

  const free = S.sell(shop, ration.uid, 30, 0);
  assert.equal(free.total, 0, 'entregar sin cobrar');
  assert.equal(free.shop, shop, 'sin límite no se descuenta nada');
  assert.throws(() => S.sell(shop, ration.uid, 0), /cantidad/);
  assert.throws(() => S.sell(shop, ration.uid, 1.5), /cantidad/);
  assert.throws(() => S.sell(shop, 'nope', 1), /ya no está/);
});

test('tiendas: existencias y resumen para la lista', () => {
  const { Shops: S } = load();
  assert.equal(S.stockText({ stock: null }), 'Sin límite');
  assert.equal(S.stockText({ stock: 1 }), 'Queda 1');
  assert.equal(S.stockText({ stock: 1200 }), 'Quedan 1.200');
  let shop = S.create({ name: 'Vacía' });
  assert.equal(S.summary(shop), 'sin objetos');
  shop = S.addItem(shop, { name: 'A', stock: 0 });
  shop = S.addItem(shop, { name: 'B', stock: null });
  assert.equal(S.summary(shop), '2 objetos · 1 agotado');
});

test('tiendas: solo el DM de la mesa lee y escribe la tabla (migración 041)', () => {
  const dir = path.join(__dirname, '../supabase/migrations');
  const sql = fs.readFileSync(path.join(dir, '041_shops.sql'), 'utf8');
  assert.equal(fs.readdirSync(dir).filter(f => f.startsWith('041_')).length, 1, 'un solo número 041');
  assert.match(sql, /create table if not exists public\.shops/);
  assert.match(sql, /alter table public\.shops enable row level security/);
  assert.match(sql, /revoke all on public\.shops from public, anon, authenticated/);
  // Una sola política, y tanto la lectura como la escritura exigen ser el DM de la mesa.
  assert.equal((sql.match(/create policy/g) || []).length, 1);
  assert.match(
    sql,
    /using \(campaign_id in \(select id from public\.campaigns where dm_id = auth\.uid\(\)\)\)\s+with check \(campaign_id in \(select id from public\.campaigns where dm_id = auth\.uid\(\)\)\)/,
  );
  // La pantalla de jugadores nunca pide tiendas.
  for (const file of ['party-view.js', 'table-ui.js', 'board-player.js', 'app.js']) {
    const src = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    assert.ok(!/Cloud\.shops|from\('shops'\)/.test(src), file);
  }
});
