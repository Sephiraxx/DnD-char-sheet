const test = require('node:test');
const assert = require('node:assert/strict');
const { load, fixture } = require('./load');

const g = load([...require('./load').LOGIC, 'item-ref.js']);
const M = g.MagicItems,
  R = g.ItemRef;
const wizard = () => g.Rules.validate(fixture('wizard-3.json'));
const official = name => M.ITEMS.find(i => i.id.startsWith('official-') && i.name === name);

test('los objetos de los libros traen los bonos que la ficha sabe aplicar', () => {
  assert.equal(official('Despedazadora').weapon, 1, 'OCR «+1 alas tiradas de ataque»');
  assert.equal(official('Despedazadora').base, 'weapon');
  assert.equal(official('Guanteletes de la fuerza del ogro').set.str, 19);
  assert.equal(official('Bastón de poder').ac, 2);
  assert.equal(official('Bastón de poder').spellAttack, 2);
  assert.deepEqual([...official('Hierro de escarcha').resist], ['fire']);
  assert.equal(official('Espada vorpal').resist, undefined, 'ignora la resistencia: no la da');
  const potion = official('Poción de fuerza de gigante');
  assert.ok(potion.consumable);
  assert.equal(potion.set, undefined, 'una poción no cambia la ficha para siempre');
  assert.ok(
    M.ITEMS.filter(i => i.id.startsWith('official-') && (i.weapon || i.armor || i.ac || i.set || i.resist)).length > 80,
  );
});

test('el arma base sale del libro cuando nombra una sola', () => {
  assert.equal(M.baseFor({ base: 'weapon', baseHint: 'espada larga' }), 'longsword');
  assert.equal(M.baseFor({ base: 'weapon', baseHint: 'hacha de guerra' }), 'battleaxe');
  assert.equal(M.baseFor({ base: 'armor', baseHint: 'cota de malla' }), 'chain-mail');
  assert.equal(M.baseFor({ base: 'weapon', baseHint: 'cualquier espada' }), '');
  const row = M.inventoryRow(official('Despedazadora').id, {});
  assert.equal(row.equipmentId, 'longsword');
  assert.equal(row.name, 'Despedazadora (Espada larga)');
  assert.equal(row.attack.magic, 1);
});

test('lo que entrega el DM del catálogo llega con efectos y se puede usar', () => {
  const s = wizard(),
    ac = g.Rules.stats(s).ac;
  const ring = R.rows(R.parse('magic:ring-of-protection'), { uid: () => 'r1' });
  s.inventory.push(...ring);
  ring[0].magic.attuned = true;
  assert.equal(g.Rules.stats(s).ac, ac + 1);
  const potion = R.rows({ kind: 'magic', id: 'potion-of-healing' }, { qty: 3, uid: () => 'p1' })[0];
  assert.equal(potion.magic.heal, '2d4+2');
  assert.equal(potion.qty, 3);
  const sword = R.rows({ kind: 'magic', id: 'weapon-1', base: 'rapier' }, { uid: () => 'w1' })[0];
  assert.equal(sword.equipmentId, 'rapier');
  assert.equal(sword.name, 'Estoque +1');
  s.inventory.push(potion, sword);
  g.Rules.validate(s);
  // Un paquete se abre en sus objetos.
  const pack = Object.values(g.EquipmentData.items).find(x => x.contents);
  assert.ok(R.rows({ kind: 'gear', id: pack.id }).length > 1);
});

test('una referencia de la nube se valida contra el catálogo', () => {
  assert.equal(R.clean({ kind: 'magic', id: 'no-existe' }), null);
  assert.equal(R.clean({ kind: 'magic', id: 'weapon-1', base: 'plate-armor' }).base, undefined);
  assert.equal(R.clean({ kind: 'gear', id: '<script>' }), null);
  assert.equal(R.clean('magic:ring-of-protection'), null);
  assert.equal(R.search('anillo protec')[0].name, 'Anillo de protección');
  assert.ok(R.search('espada larga').some(x => x.ref === 'gear:longsword'));
  assert.match(R.describe({ kind: 'magic', id: 'ring-of-protection' }), /sintonía.*\+1 a la CA/);
});

test('el buscador ofrece la resistencia elegida en español o en inglés', () => {
  const potion = official('Poción de resistencia');
  for (const query of [
    'fire resistance',
    'potion of resistance',
    'resistencia al fuego',
    'resistencia fuego',
    'poción de resistencia fuego',
    'potion of fire resistance',
  ]) {
    const hit = R.search(query).find(x => x.ref === 'magic:' + potion.id);
    assert.equal(hit?.resist, 'fire', query);
  }
  assert.equal(R.search('pocion de resistencia')[0].name, potion.name);
  assert.equal(R.search('potion of cold resistance')[0].resist, 'cold');
  assert.equal(R.search('armor of cold resistance')[0].resist, 'cold');
  assert.equal(R.search('anillo de resistencia al frío')[0].resist, 'cold');
  assert.equal(R.search('dragon scale mail fire resistance')[0].resist, 'fire');
  assert.equal(R.search('potion of slashing resistance').length, 0, 'la poción tiene los diez tipos del DMG');
  const plain = R.search('resistencia', 100);
  assert.ok(plain.length <= 6);
  assert.equal(plain.length, new Set(plain.map(x => x.ref)).size);
  assert.ok(plain.every(x => !x.name.includes(' (')));
});

test('el buscador conserva los primeros resultados de las búsquedas habituales', () => {
  const queries = {
    curacion: 'Bastón de curación',
    'anillo protec': 'Anillo de protección',
    'espada larga': 'Espada larga lengua de fuego',
    armadura: 'Armadura +1',
    'baston de poder': 'Bastón de poder',
  };
  for (const [query, name] of Object.entries(queries)) assert.equal(R.search(query)[0].name, name, query);
  const english = {
    'oil of etherealness': 'Aceite de etereidad',
    'the shield of the hidden lord': 'Escudo del Señor Oculto',
    "hook of fisher's delight": 'Anzuelo de la delicia del pescador',
  };
  for (const [query, name] of Object.entries(english)) assert.equal(R.search(query)[0].name, name, query);
});

test('la poción entregada conserva el tipo y la duración sin dar resistencia pasiva', () => {
  const s = wizard();
  const ref = { kind: 'magic', id: official('Poción de resistencia').id, resist: 'fire' };
  const [potion] = R.rows(ref);
  assert.equal(R.name(ref), 'Poción de resistencia (fuego)');
  assert.equal(R.name({ kind: 'magic', id: 'ring-of-resistance', resist: 'cold' }), 'Anillo de resistencia (frío)');
  assert.equal(potion.name, 'Poción de resistencia (fuego)');
  assert.equal(potion.category, 'Consumibles');
  assert.equal(potion.magic.consumable, true);
  assert.match(potion.magic.note, /resistencia al daño de fuego durante 1 hora/);
  assert.match(R.describe(ref), /resistencia al daño de fuego durante 1 hora/);
  s.inventory.push(potion);
  assert.equal(g.Defenses.of(g.Rules.validate(s)).resist.has('fire'), false);
});

test('los objetos oficiales tienen un nombre en inglés en el catálogo', () => {
  const items = g.OfficialContentData.items;
  for (const row of items) {
    const item = M.byId(row.catalogId);
    if (row.language !== 'es' && row.book !== 'Guía del Dungeon Master') continue;
    assert.ok(row.english || row.language === 'en', row.name);
    assert.ok(item?.english, row.name);
  }
});
