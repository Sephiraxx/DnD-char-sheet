// Efectos de objetos: un mismo esquema de arma para el catálogo, el homebrew de la mesa y los ajustes de
// cada arma; el daño tipado (mágico, plateado, resistencias ignoradas) hasta las resistencias del objetivo.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { load, fixture, LOGIC } = require('./load');

const g = load([...LOGIC, 'item-ref.js', 'bestiary-blocks.js']);
const M = g.MagicItems,
  A = g.Attacks,
  D = g.Defenses,
  R = g.ItemRef;
const plain = v => JSON.parse(JSON.stringify(v));
const seq = values => () => values.shift();
const wizard = () => g.Rules.validate(fixture('wizard-3.json'));
const weapon = (equipmentId, name, extra = {}) => ({
  id: 'w-' + equipmentId,
  equipmentId,
  name,
  qty: 1,
  category: 'Armas',
  weight: 1,
  location: 'Con el personaje',
  notes: '',
  ...extra,
});
// El Diablillo del SRD, tal cual lo trae el bestiario.
const imp = (() => {
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'monsters-data.js'), 'utf8'), ctx);
  return ctx.MonsterData.find(m => m.name === 'Diablillo');
})();

test('el esquema lee el daño extra viejo («2d6 fuego») y valida el nuevo', () => {
  assert.deepEqual(plain(M.parseExtra('2d6 fuego')), [{ dice: '2d6', type: 'fire' }]);
  assert.deepEqual(plain(M.parseExtra('1d8 radiante (no muertos)')), [
    { dice: '1d8', type: 'radiant', vs: 'no muertos' },
  ]);
  assert.deepEqual(plain(M.parseExtra('3d6 (dragones)')), [{ dice: '3d6', type: '', vs: 'dragones' }]);
  assert.deepEqual(plain(M.parseExtra('+1d6 fuego + 2 frío')), [
    { dice: '1d6', type: 'fire' },
    { flat: 2, type: 'cold' },
  ]);
  assert.deepEqual(plain(M.parseExtra('texto libre')), []);

  assert.deepEqual(
    plain(
      M.cleanFx({
        hitBonus: 1,
        dmgBonus: 0,
        extraDamage: [{ dice: '1d6', type: 'fire' }, { flat: 3 }],
        silvered: true,
        adamantine: false,
        magical: false,
        ignoreResistance: ['fire', 'fire'],
        otro: 'se ignora',
      }),
    ),
    {
      hitBonus: 1,
      extraDamage: [
        { dice: '1d6', type: 'fire' },
        { flat: 3, type: '' },
      ],
      magical: false,
      silvered: true,
      ignoreResistance: ['fire'],
    },
  );
  for (const bad of [
    { extraDamage: [{ dice: 'd6', type: 'fire' }] },
    { extraDamage: [{ dice: '1d6', flat: 2 }] },
    { extraDamage: [{ flat: 0 }] },
    { extraDamage: [{ dice: '1d6', type: 'sagrado' }] },
    { extraDamage: Array(5).fill({ flat: 1 }) },
    { ignoreResistance: ['fuego'] },
    { silvered: 'sí' },
    { hitBonus: 11 },
  ])
    assert.throws(() => M.cleanFx(bad), /efectos del arma/, JSON.stringify(bad));

  const fx = M.weaponFx({ magic: 1, hitBonus: 1, extra: '1d6 fuego', silvered: true });
  assert.equal(fx.hit, 2);
  assert.equal(fx.dmg, 1);
  assert.deepEqual(plain(fx.extra), [{ dice: '1d6', type: 'fire' }]);
  assert.equal(fx.silvered, true);
  // Los ajustes nuevos mandan sobre el texto viejo.
  assert.deepEqual(plain(M.weaponFx({ extra: '1d6 fuego', extraDamage: [] }).extra), []);
});

test('el perfil del arma suma los bonos por separado y tira el daño extra con su tipo', () => {
  const s = wizard();
  const item = weapon('rapier', 'Estoque', {
    attack: {
      ability: 'dex',
      proficient: true,
      magic: 1,
      extra: '',
      hitBonus: 1,
      dmgBonus: 2,
      extraDamage: [
        { dice: '1d6', type: 'fire' },
        { flat: 2, type: 'cold' },
        { dice: '2d6', type: '', vs: 'dragones' },
        { flat: 7, type: '', crit: true },
      ],
      silvered: true,
      ignoreResistance: ['fire'],
    },
  });
  g.Rules.validate({ ...s, inventory: [...s.inventory, item] });
  const p = A.profile(s, item);
  const dex = g.Rules.stats(s).mods.dex;
  assert.equal(p.toHit, dex + 2 + 1 + 1);
  assert.equal(p.dmgMod, dex + 1 + 2);
  assert.equal(p.magical, true);
  assert.equal(p.silvered, true);
  assert.deepEqual(plain(p.ignoreResistance), ['fire']);
  assert.match(p.extra, /1d6 fuego \+ 2 frío \+ 2d6 \(dragones\) \+ 7 \(solo en crítico\)/);
  assert.ok(p.notes.includes('Plateada'));

  // Sin marcar «dragones» ni crítico: arma + fuego + 2 de frío.
  let dmg = A.rollDamage(p, false, seq([5, 4]));
  assert.deepEqual(plain(dmg.parts.map(x => [x.type, x.sum])), [
    ['perforante', 5],
    ['fire', 4],
    ['cold', 2],
  ]);
  assert.equal(dmg.total, 5 + 4 + 2 + p.dmgMod);
  const parts = A.damageParts(p, dmg);
  assert.deepEqual(plain(parts), [
    { amount: 5 + p.dmgMod, type: 'piercing', magical: true, silvered: true, ignoreResistance: ['fire'] },
    { amount: 4, type: 'fire', magical: true, silvered: true, ignoreResistance: ['fire'] },
    { amount: 2, type: 'cold', magical: true, silvered: true, ignoreResistance: ['fire'] },
  ]);
  assert.equal(
    parts.reduce((a, x) => a + x.amount, 0),
    dmg.total,
  );

  // Marcado «dragones» y crítico: los dados se duplican, los 7 fijos no; «dragones» es del tipo del arma.
  dmg = A.rollDamage(A.pickExtras(p, [2]), true, seq([1, 1, 2, 2, 3, 3, 3, 3]));
  assert.deepEqual(plain(dmg.parts.map(x => [x.type, x.sum])), [
    ['perforante', 2],
    ['fire', 4],
    ['cold', 2],
    ['perforante', 12],
    ['perforante', 7],
  ]);
  const merged = A.damageParts(p, dmg);
  assert.deepEqual(plain(merged.map(x => [x.type, x.amount])), [
    ['piercing', 2 + 12 + 7 + p.dmgMod],
    ['fire', 4],
    ['cold', 2],
  ]);

  // Con dados propios: lo anotado del daño extra se separa del daño del arma.
  const own = A.physicalDamage(p, 12, false, [], [5, null, null, null]);
  assert.equal(own.total, 12 + 2 + p.dmgMod);
  assert.deepEqual(plain(A.damageParts(p, own).map(x => [x.type, x.amount])), [
    ['piercing', 7 + p.dmgMod],
    ['fire', 5],
    ['cold', 2],
  ]);
  assert.throws(() => A.physicalDamage(p, 3, false, [], [5]), /supera la suma/);
});

test('las fichas viejas con daño extra en texto siguen tirándolo', () => {
  const s = wizard();
  const p = A.profile(
    s,
    weapon('rapier', 'Estoque +1', { attack: { ability: 'int', proficient: true, magic: 1, extra: '1d6 fuego' } }),
  );
  const dmg = A.rollDamage(p, false, seq([5, 4]));
  assert.equal(dmg.total, 5 + 4 + p.dmgMod);
  assert.deepEqual(plain(A.damageParts(p, dmg).map(x => [x.type, x.amount])), [
    ['piercing', 5 + p.dmgMod],
    ['fire', 4],
  ]);
});

test('los objetos del catálogo llegan a la ficha con sus efectos de arma', () => {
  const s = wizard();
  const blade = M.inventoryRow('sun-blade', { uid: 'sun' });
  assert.equal(blade.equipmentId, 'longsword');
  assert.deepEqual(plain(blade.attack.extraDamage), [{ dice: '1d8', type: 'radiant', vs: 'no muertos' }]);
  s.inventory.push(blade);
  g.Rules.validate(s);
  // Sin sintonía: ni bono ni daño radiante ni daño extra.
  let p = A.profile(s, blade);
  assert.equal(p.type, 'cortante');
  assert.deepEqual(plain(p.extraDamage), []);
  blade.magic.attuned = true;
  p = A.profile(s, blade);
  assert.equal(p.type, 'radiante');
  assert.equal(p.ability, g.Rules.stats(s).mods.dex > g.Rules.stats(s).mods.str ? 'dex' : 'str');
  assert.equal(A.rollDamage(p, false, seq([4, 8])).parts.length, 1);
  assert.equal(A.rollDamage(A.pickExtras(p, [0]), false, seq([4, 8])).parts[1].sum, 8);

  const flame = M.inventoryRow('flame-tongue', { base: 'longsword', uid: 'flame' });
  flame.magic.attuned = true;
  s.inventory.push(flame);
  const fire = A.rollDamage(A.profile(s, flame), false, seq([3, 2, 6]));
  assert.deepEqual(plain(fire.parts.map(x => [x.type, x.sum])), [
    ['cortante', 3],
    ['fire', 8],
  ]);

  const vicious = M.inventoryRow('vicious-weapon', { base: 'longsword', uid: 'vicious' });
  s.inventory.push(vicious);
  const vp = A.profile(s, vicious);
  assert.equal(vp.magical, true);
  assert.equal(A.rollDamage(vp, false, seq([3])).parts.length, 1);
  assert.equal(A.rollDamage(vp, true, seq([3, 3])).parts[1].sum, 7);
  g.Rules.validate(s);
});

test('la munición del disparo suma sus efectos: plateada, mágica, daño extra', () => {
  const s = wizard();
  const bow = weapon('longbow', 'Arco largo');
  const silver = {
    id: 'silver-arrows',
    equipmentId: 'arrow',
    name: 'Flechas plateadas',
    qty: 10,
    category: 'Equipo',
    weight: 0.05,
    location: 'Carcaj',
    notes: '',
    magic: { id: 'homebrew', rarity: '', attune: false, attuned: false, silvered: true, magical: false },
  };
  s.inventory.push(bow, silver);
  g.Rules.validate(s);
  const p = A.profile(s, bow);
  assert.equal(p.magical, false);
  const shot = A.withAmmo(p, A.ammoFor(s, bow).next);
  assert.equal(shot.silvered, true);
  assert.equal(shot.magical, false);
  assert.equal(shot.toHit, p.toHit);

  const plus = M.inventoryRow('ammunition-1', { base: 'arrow', qty: 5, uid: 'plus' });
  const magic = A.withAmmo(p, plus);
  assert.equal(magic.toHit, p.toHit + 1);
  assert.equal(magic.dmgMod, p.dmgMod + 1);
  assert.equal(magic.magical, true);
});

test('Diablillo: resiste el daño físico no mágico, pero no el de un arma plateada o mágica', () => {
  assert.ok(imp, 'el bestiario trae al Diablillo');
  const traits = D.monsterTraits(imp);
  const s = wizard();
  const dagger = weapon('dagger', 'Daga');
  const silvered = weapon('dagger', 'Daga plateada', {
    attack: { ability: 'auto', proficient: 'auto', magic: 0, extra: '', silvered: true },
  });
  const hit = (item, rolls = [4]) => {
    const p = A.profile(s, item);
    return D.monsterDamage(traits, A.damageParts(p, A.rollDamage(p, false, seq(rolls))));
  };
  const mod = A.profile(s, dagger).dmgMod;
  assert.equal(hit(dagger), Math.floor((4 + mod) / 2));
  assert.equal(hit(silvered), 4 + mod);
  const plus = weapon('dagger', 'Daga +1', { attack: { ability: 'auto', proficient: 'auto', magic: 1, extra: '' } });
  assert.equal(hit(plus), 4 + mod + 1);
  // Inmune al fuego: el daño extra de fuego no pasa; ignorar resistencia no saltea una inmunidad.
  const fire = weapon('dagger', 'Daga ígnea', {
    attack: {
      ability: 'auto',
      proficient: 'auto',
      magic: 0,
      extra: '',
      silvered: true,
      extraDamage: [{ dice: '1d6', type: 'fire' }],
      ignoreResistance: ['fire', 'cold'],
    },
  });
  assert.equal(hit(fire, [4, 5]), 4 + mod);
  // Resistencia al frío: la ignora quien la ignora.
  assert.equal(D.monsterDamage(traits, [{ amount: 9, type: 'cold' }]), 4);
  assert.equal(D.monsterDamage(traits, [{ amount: 9, type: 'cold', ignoreResistance: ['cold'] }]), 9);
  assert.equal(D.monsterDamage(traits, [{ amount: 9, type: 'cold', ignoreResistance: ['fire'] }]), 4);
});

test('fichas (PvP y PNJ enemigos): plateada, mágica y resistencias ignoradas', () => {
  const s = wizard();
  s.defenses = { resist: ['slashing', 'cold'], immune: ['poison'], vulnerable: [], conditions: [], magicBypass: true };
  D.validate(s);
  assert.equal(D.apply(s, [{ amount: 10, type: 'slashing' }]).total, 5);
  assert.equal(D.apply(s, [{ amount: 10, type: 'slashing', silvered: true }]).total, 5);
  assert.equal(D.apply(s, [{ amount: 10, type: 'slashing', magical: true }]).total, 10);
  s.defenses.silverBypass = true;
  D.validate(s);
  assert.equal(D.apply(s, [{ amount: 10, type: 'slashing', silvered: true }]).total, 10);
  const cold = D.apply(s, [{ amount: 10, type: 'cold', ignoreResistance: ['cold'] }]);
  assert.equal(cold.total, 10);
  assert.match(cold.notes.join(' '), /ignora la resistencia a frío/);
  assert.equal(D.apply(s, [{ amount: 10, type: 'poison', ignoreResistance: ['poison'] }]).total, 0);
  assert.throws(() => D.validate({ defenses: { silverBypass: 'sí' } }), /Resistencias inválidas/);

  // Lo que viaja en el pedido de daño llega a cada parte.
  assert.deepEqual(
    plain(
      D.partsOf({
        amount: 9,
        parts: [
          { amount: 5, type: 'slashing' },
          { amount: 4, type: 'cold', ignoreResistance: ['cold'] },
        ],
        silvered: true,
        magical: false,
      }),
    ),
    [
      { amount: 5, type: 'slashing', silvered: true, magical: false },
      { amount: 4, type: 'cold', ignoreResistance: ['cold'], silvered: true, magical: false },
    ],
  );
  assert.deepEqual(plain(D.partsOf({ amount: 3, type: 'fuego' })), [{ amount: 3, type: 'fuego' }]);

  // Un PNJ enemigo armado desde el bestiario sabe que la plata le gana.
  const block = g.BestiaryBlocks.toCreature(imp).defenses;
  assert.equal(block.magicBypass, true);
  assert.equal(block.silverBypass, true);
  const enemy = { ...wizard(), defenses: block };
  D.validate(enemy);
  assert.equal(D.apply(enemy, [{ amount: 8, type: 'piercing' }]).total, 4);
  assert.equal(D.apply(enemy, [{ amount: 8, type: 'piercing', silvered: true }]).total, 8);
});

test('los ajustes del arma se validan con la ficha', () => {
  const s = wizard();
  const ok = weapon('dagger', 'Daga', {
    attack: {
      ability: 'auto',
      proficient: 'auto',
      magic: 0,
      extra: '',
      extraDamage: [{ flat: 2, type: 'fire', vs: 'no muertos' }],
      magical: false,
      silvered: true,
      ignoreResistance: ['fire'],
    },
  });
  g.Rules.validate({ ...s, inventory: [ok] });
  for (const attack of [
    { ...ok.attack, extraDamage: [{ dice: 'muchos' }] },
    { ...ok.attack, silvered: 'sí' },
    { ...ok.attack, ignoreResistance: ['todo'] },
  ])
    assert.throws(() => g.Rules.validate({ ...wizard(), inventory: [{ ...ok, attack }] }));
});

const hb = (id, name, data) => ({ id, kind: 'item', name, data });
const homebrew = [
  hb('hb-silver', 'Espada plateada', {
    text: 'Una espada bañada en plata.',
    category: 'Armas',
    weight: 3,
    itemType: 'weapon',
    base: 'longsword',
    magic: { magical: false, silvered: true },
  }),
  hb('hb-ember', 'Hoja de brasas', {
    text: 'Agrega 1d6 de daño de fuego.',
    itemType: 'weapon',
    base: 'longsword',
    magic: {
      rarity: 'raro',
      attune: true,
      weapon: 1,
      extraDamage: [{ dice: '1d6', type: 'fire' }],
      magical: true,
      ignoreResistance: ['fire'],
    },
  }),
  hb('hb-arrows', 'Flechas de escarcha', {
    text: '',
    itemType: 'ammo',
    base: 'arrow',
    magic: { rarity: 'poco común', ammo: 1, extraDamage: [{ dice: '1d4', type: 'cold' }], magical: true },
  }),
  hb('hb-ring', 'Anillo del glaciar', {
    text: 'Te protege del frío.',
    category: 'Tesoro',
    itemType: 'gear',
    magic: { rarity: 'raro', attune: true, ac: 1, save: 1, resist: ['cold'], set: { con: 17 } },
  }),
  { id: 'hb-rule', kind: 'rule', name: 'Regla', data: { text: 'Pociones como acción adicional.' } },
];

test('un objeto homebrew se vuelve una fila del inventario con sus efectos', () => {
  R.useHomebrew(() => homebrew);
  const s = wizard();
  const [silver] = R.rows(R.parse('homebrew:hb-silver'), { qty: 1, uid: () => 'r1' });
  assert.equal(silver.homebrewId, 'hb-silver');
  assert.equal(silver.equipmentId, 'longsword');
  assert.equal(silver.magic, undefined, 'un arma plateada no mágica no es un objeto mágico');
  assert.equal(silver.attack.silvered, true);
  assert.equal(silver.attack.magical, false);
  assert.equal(silver.notes, 'Una espada bañada en plata.');

  const [ember] = R.rows(R.parse('homebrew:hb-ember'), { notes: 'Del dragón rojo.', uid: () => 'r2' });
  assert.equal(ember.magic.rarity, 'raro');
  assert.equal(ember.magic.attune, true);
  assert.equal(ember.attack.magic, 1);
  assert.deepEqual(plain(ember.attack.extraDamage), [{ dice: '1d6', type: 'fire' }]);
  assert.match(ember.notes, /1d6 de daño de fuego\.\n\nDel dragón rojo\./);

  const [arrows] = R.rows(R.parse('homebrew:hb-arrows'), { qty: 20, uid: () => 'r3' });
  assert.equal(arrows.equipmentId, 'arrow');
  assert.equal(arrows.qty, 20);
  const [ring] = R.rows(R.parse('homebrew:hb-ring'), { uid: () => 'r4' });
  assert.equal(ring.magic.ac, 1);
  assert.deepEqual(plain(ring.magic.resist), ['cold']);

  s.inventory.push(silver, ember, arrows, ring, weapon('longbow', 'Arco largo'));
  g.Rules.validate(s);
  M.validate(s);
  // El arma homebrew ataca con sus efectos; sin sintonía, la mágica no los da.
  let p = A.profile(s, ember);
  assert.deepEqual(plain(p.extraDamage), []);
  ember.magic.attuned = true;
  ring.magic.attuned = true;
  p = A.profile(s, ember);
  const dmg = A.rollDamage(p, false, seq([5, 6]));
  assert.deepEqual(plain(A.damageParts(p, dmg).map(x => [x.type, x.amount, x.ignoreResistance])), [
    ['slashing', 5 + p.dmgMod, ['fire']],
    ['fire', 6, ['fire']],
  ]);
  assert.equal(A.profile(s, silver).silvered, true);
  assert.equal(A.profile(s, silver).magical, false);
  const bow = s.inventory.find(x => x.equipmentId === 'longbow');
  assert.equal(A.ammoFor(s, bow).rows[0].id, 'r3');
  const shot = A.withAmmo(A.profile(s, bow), arrows);
  assert.equal(shot.magical, true);
  assert.equal(A.rollDamage(shot, false, seq([4, 3])).parts[1].type, 'cold');
  assert.ok(M.acBonuses(s).some(x => x.value === 1 && x.label === 'Anillo del glaciar'));
  assert.equal(M.setScores(s).con, 17);
  assert.ok(D.of(s).resist.has('cold'));
});

test('el botín busca, describe y entrega los objetos homebrew aunque el DM los borre', () => {
  R.useHomebrew(() => homebrew);
  const hits = R.search('brasas');
  assert.equal(hits[0].ref, 'homebrew:hb-ember');
  assert.match(hits[0].sub, /Homebrew de la mesa · raro/);
  assert.equal(
    R.search('regla').some(x => x.ref.startsWith('homebrew:')),
    false,
  );
  const ref = R.parse('homebrew:hb-ember');
  assert.equal(R.name(ref), 'Hoja de brasas');
  assert.match(
    R.describe(ref),
    /Homebrew de la mesa · raro · requiere sintonía · Espada larga · \+1 al ataque y al daño/,
  );
  // Lo que se guarda en el botín entra en sus 2000 bytes y lleva copia de las mecánicas.
  const data = JSON.stringify({ ref, chest: 'Cofre del volcán', for: '00000000-0000-0000-0000-000000000000' });
  assert.ok(Buffer.byteLength(data) <= 2000);
  assert.equal(ref.text, 'Agrega 1d6 de daño de fuego.');
  const long = R.homebrewRef(hb('hb-long', 'Tomo', { text: 'á'.repeat(3000) }));
  assert.equal(long.text, undefined);

  // Si el DM lo borra antes de que llegue, la copia de la referencia alcanza.
  R.useHomebrew(() => []);
  const cloud = plain(ref);
  const [row] = R.rows(R.clean(cloud), { uid: () => 'x' });
  assert.equal(row.name, 'Hoja de brasas');
  assert.equal(row.attack.magic, 1);
  assert.equal(row.notes, 'Agrega 1d6 de daño de fuego.');
  // Una referencia con mecánicas inválidas no se entrega como objeto.
  assert.equal(R.clean({ ...cloud, magic: { ac: 'mucho' } }), null);
  assert.equal(R.clean({ kind: 'homebrew', id: 'x' }), null);
});

test('Mesa: los jugadores ven solo los objetos homebrew que recibieron', () => {
  const ctx = load(['icons.js', 'party-view.js', 'board-spells.js', 'homebrew.js', 'table-extras.js']);
  ctx.actions = {};
  ctx.button =
    ctx.dmButton =
    ctx.sheetButton =
      (label, action, kind, attrs) => `<button type="button" data-action="${action}" ${attrs}>${label}</button>`;
  const extras = vm.runInContext('TableExtras', ctx);
  ctx.state = { inventory: [], customSpells: [] };
  const party = { loot: [], homebrew };
  let html = extras.playerHtml(party, 'c1');
  assert.doesNotMatch(html, /Espada plateada|Hoja de brasas|Anillo del glaciar/);
  assert.match(html, /Pociones como acción adicional/);
  ctx.state.inventory = [{ id: 'r', homebrewId: 'hb-ring', name: 'Anillo del glaciar' }];
  html = extras.playerHtml(party, 'c1');
  assert.match(html, /Anillo del glaciar/);
  assert.match(html, /En tu ficha/);
  assert.doesNotMatch(html, /Hoja de brasas|homebrew-take/);
});

test('auditoría: los objetos del catálogo con efectos de arma los tienen estructurados', () => {
  const curated = M.ITEMS.filter(x => !x.source);
  assert.equal(curated.length, 100);
  for (const it of curated) {
    assert.equal(it.extra, undefined, `${it.id}: el daño extra va en extraDamage`);
    if (it.extraDamage) M.cleanExtra(it.extraDamage);
    // Cada objeto del catálogo arma una fila válida.
    const s = wizard();
    const row = M.inventoryRow(it.id, { spell: it.scroll ? 'fire-bolt' : '', uid: 'audit' });
    s.inventory.push(row);
    g.Rules.validate(s);
  }
  const by = id => M.byId(id);
  assert.deepEqual(plain(by('frost-brand').extraDamage), [{ dice: '1d6', type: 'cold' }]);
  assert.equal(by('sun-blade').damageType, 'radiant');
  assert.equal(by('sun-blade').finesse, true);
  assert.deepEqual(plain(by('vicious-weapon').extraDamage), [{ flat: 7, type: '', crit: true }]);
  assert.equal(by('sentinel-shield').base, 'shield');
  assert.equal(by('mithral-armor').noArmorPenalty, true);
  assert.deepEqual(plain(by('brooch-of-shielding').spellImmune), ['magic-missile']);
  assert.deepEqual(plain(by('dagger-of-venom').charges), { max: 1, regain: '1' });
  assert.deepEqual(plain(by('javelin-of-lightning').charges), { max: 1, regain: '1' });
});

test('Broche de escudo: inmune a Proyectil mágico', () => {
  const s = wizard();
  const row = M.inventoryRow('brooch-of-shielding', { uid: 'brooch' });
  s.inventory.push(row);
  assert.equal(M.spellImmune(s, 'magic-missile'), null);
  row.magic.attuned = true;
  assert.equal(M.spellImmune(s, 'magic-missile').name, 'Broche de escudo');
  assert.ok(M.effects(row.magic).includes('inmune a Proyectil mágico'));
});
