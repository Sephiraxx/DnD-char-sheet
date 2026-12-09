const test = require('node:test');
const assert = require('node:assert/strict');
const { load, LOGIC } = require('./load');

const g = load([...LOGIC, 'monsters-data.js', 'bestiary-blocks.js', 'board-core.js', 'monster-runtime.js']);
const { MonsterRuntime: R, Homebrew: H, BestiaryBlocks: B, BoardCore: BC } = g;
const monster = id => g.MonsterData.find(m => m.id === id);
const byId = id => monster(id) || null;
const spellById = id => g.Rules.allSpells({ customSpells: [] }).find(sp => sp.id === id);
const plain = v => JSON.parse(JSON.stringify(v));

test('el estado nuevo, y uno de otra criatura, empiezan de cero', () => {
  const s = R.fresh('mage');
  assert.deepEqual(plain(s), {
    v: 1,
    ref: 'mage',
    slots: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    uses: {},
    legendary: 0,
    concentration: '',
  });
  // La columna vacía de la base ({}) toma la criatura del secreto.
  assert.equal(R.normalize({}, 'goblin').ref, 'goblin');
  const used = { ...R.fresh('mage'), slots: [2, 0, 0, 0, 0, 0, 0, 0, 0], uses: { 'block-spell-0': 1, junk: 4 } };
  assert.deepEqual(plain(R.normalize(used, 'mage').uses), { 'block-spell-0': 1 });
  assert.deepEqual(plain(R.normalize(used, 'lich')), plain(R.fresh('lich')));
});

test('la ficha virtual del Mago alimenta el panel del DM sin crear una fila de characters', () => {
  const block = R.blockFor(monster('mage'), { byId });
  assert.ok(block);
  const state = R.fresh('mage');
  const sheet = R.virtualSheet(block, state, { name: 'Mago 1', hp: 30, ac: 12 });
  assert.equal(sheet.virtual, true);
  assert.equal(sheet.block, block);
  assert.deepEqual(plain(sheet.slotsSpent), [0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const model = R.dockModel(block, state, { entry: { name: 'Mago 1' }, monster: monster('mage'), spellById });
  assert.equal(model.spellDc, 14);
  assert.equal(model.spellAttack, 6);
  assert.equal(model.attacks[0].section, 'actions');
  assert.match(model.attacks[0].summary, /al ataque/);
  const fireball = model.spells.find(sp => sp.id === 'fireball');
  assert.equal(fireball.useLabel, 'Nv. 3 · 3/3 esp.');
  assert.equal(model.legendary.max, 0);
  // Combat (combat-engine.js) lee la misma ficha virtual para las acciones del bloque.
  assert.deepEqual(plain(g.Combat.blockActions(sheet)), []);
});

test('gastar espacios, usos diarios y recargas deja el estado listo para guardar', () => {
  const mage = R.blockFor(monster('mage'), { byId });
  let s = R.fresh('mage');
  assert.deepEqual(plain(R.slotOptions(mage, s, 3).map(o => o.level)), [3, 4, 5]);
  s = R.spend(s, mage, { spellId: 'fireball', level: 3, slot: 3 });
  s = R.spend(s, mage, { spellId: 'fireball', level: 3, slot: 5 });
  assert.deepEqual(plain(s.slots), [0, 0, 1, 0, 1, 0, 0, 0, 0]);
  assert.throws(() => R.spend(s, mage, { spellId: 'fireball', level: 3, slot: 5 }), /No quedan espacios de nivel 5/);
  assert.throws(() => R.spend(s, mage, { spellId: 'fireball', level: 3, slot: 2 }), /nivel del conjuro o mayor/);
  // Los trucos y lo que es a voluntad no gastan nada.
  assert.deepEqual(plain(R.spend(s, mage, { spellId: 'fire-bolt', level: 0 })), plain(s));
  assert.throws(() => R.spend(s, mage, { spellId: 'wish', level: 9 }), /no está en el bloque/);

  const block = {
    saveActions: [
      {
        name: 'Aliento',
        ability: 'dex',
        dc: 15,
        onSave: 'half',
        dmg: [['6d6', 'fuego']],
        recharge: '5-6',
        slot: 'action',
      },
      {
        name: 'Grito',
        ability: 'wis',
        dc: 13,
        onSave: 'none',
        dmg: [['2d6', 'psíquico']],
        recharge: '1/day',
        slot: 'action',
      },
    ],
    spellcasting: { slots: Array(9).fill(0), spells: [{ id: 'command', use: '2/day' }] },
  };
  let d = R.spend(R.fresh('x'), block, { actionId: 'block-save-0' });
  assert.throws(() => R.spend(d, block, { actionId: 'block-save-0' }), /todavía no se recargó/);
  d = R.spend(d, block, { actionId: 'block-save-1' });
  assert.throws(() => R.spend(d, block, { actionId: 'block-save-1' }), /ya se usó hoy/);
  d = R.spend(d, block, { spellId: 'command', level: 1 });
  d = R.spend(d, block, { spellId: 'command', level: 1 });
  assert.throws(() => R.spend(d, block, { spellId: 'command', level: 1 }), /usos diarios/);
  assert.deepEqual(plain(d.uses), { 'block-save-0': 1, 'block-save-1': 1, 'block-spell-0': 2 });

  // Recarga: 5–6 vuelve con 5; el 1/día no se recarga con dados.
  assert.equal(R.recharge(d, block, 'block-save-0', 4).success, false);
  const back = R.recharge(d, block, 'block-save-0', 5);
  assert.equal(back.success, true);
  assert.equal(back.state.uses['block-save-0'], undefined);
  assert.throws(() => R.recharge(d, block, 'block-save-1', 6), /no se recarga con dados/);

  // Inicio de turno: tira las recargas descargadas y recupera las legendarias.
  const turn = R.startTurn({ ...d, legendary: 2 }, block, () => 6);
  assert.deepEqual(plain(turn.rolls), [{ id: 'block-save-0', name: 'Aliento', roll: 6, success: true }]);
  assert.equal(turn.state.legendary, 0);
  assert.equal(turn.state.uses['block-save-1'], 1);

  // La virtual muestra lo gastado como recursos de la ficha.
  const sheet = R.virtualSheet(block, d);
  assert.deepEqual(plain(sheet.extraResources.map(r => [r.id, r.max, r.spent])), [
    ['block-spell-0', 2, 2],
    ['block-save-0', 1, 1],
    ['block-save-1', 1, 1],
  ]);
});

test('el dragón rojo adulto: aliento con recarga, legendarias y concentración', () => {
  const dragon = monster('adult-red-dragon');
  const block = R.blockFor(dragon, { byId });
  let s = R.fresh(dragon.id);
  const model = R.dockModel(block, s, { monster: dragon });
  assert.equal(model.multiattack, 3);
  const breath = model.saveActions.find(a => /Aliento/.test(a.name));
  assert.equal(breath.area, true);
  assert.match(breath.summary, /Salvación DES CD 21 · 18d6 fuego · cono 60 pies · mitad · Recarga 5-6/);
  assert.deepEqual(plain(model.legendary.actions.map(a => [a.name, a.cost])), [
    ['Detectar', 1],
    ['Ataque con la cola', 1],
    ['Ataque con alas (cuesta 2 acciones)', 2],
  ]);
  assert.equal(model.legendary.max, 3);
  s = R.spend(s, block, { actionId: breath.id });
  const spent = R.dockModel(block, s, { monster: dragon }).saveActions.find(a => a.id === breath.id);
  assert.equal(spent.disabled, true);
  assert.equal(spent.rechargeable, true);

  s = R.useLegendary(s, 3, 2);
  assert.equal(R.dockModel(block, s, { monster: dragon }).legendary.left, 1);
  assert.throws(() => R.useLegendary(s, 3, 2), /No le quedan acciones legendarias/);
  assert.equal(R.legendaryCost('Wing Attack (Costs 2 Actions)'), 2);
  assert.equal(R.legendaryCost('Mordisco'), 1);

  const c1 = R.concentrate(s, 'hold-person');
  assert.equal(c1.previous, '');
  const c2 = R.concentrate(c1.state, 'fly');
  assert.equal(c2.previous, 'hold-person');
  assert.equal(c2.state.concentration, 'fly');
});

test('el secreto de una criatura nueva lleva su bloque, defensas y estado vacío', () => {
  const dragon = monster('adult-red-dragon');
  const block = R.blockFor(dragon, { byId });
  const p = R.profile(dragon, block, { hp: 200 });
  assert.equal(p.hp, 200);
  assert.equal(p.max_hp, 200);
  assert.equal(p.ac, 19);
  assert.equal(p.monster_id, 'adult-red-dragon');
  assert.deepEqual(plain(p.saves), { str: 8, dex: 6, con: 13, int: 3, wis: 7, cha: 11 });
  assert.deepEqual(plain(p.damage_traits.immune), ['fire']);
  assert.deepEqual(plain(p.state), plain(R.fresh('adult-red-dragon')));
});

test('los ajustes por monstruo reemplazan o suman lo que el conversor leyó', () => {
  const base = B.toCreature(monster('goblin'));
  const extra = {
    name: 'Bomba',
    ability: 'dex',
    dc: 12,
    onSave: 'half',
    dmg: [['2d6', 'fuego']],
    area: { kind: 'circle', feet: 10, width: 0, height: 0, self: false },
    fx: '',
    recharge: '1/day',
    slot: 'action',
  };
  const wired = R.applyWiring(base, { saveActionsAdd: [extra], multiattack: 2, legendaryActions: 1 });
  assert.equal(wired.saveActions.at(-1).name, 'Bomba');
  assert.equal(wired.multiattack, 2);
  assert.equal(base.saveActions.length + 1, wired.saveActions.length);
  const g2 = { ...monster('goblin'), id: 'goblin-wired' };
  const block = R.blockFor(g2, {
    byId,
    overrides: { 'goblin-wired': { saveActionsAdd: [extra], legendaryActions: 1 } },
  });
  assert.equal(block.saveActions.at(-1).name, 'Bomba');
  assert.equal(block.legendaryActions, 1);
  assert.equal(R.applyWiring(base, { spellcasting: null }).spellcasting, null);
});

test('homebrew «Basado en»: se guarda la base y los cambios, y se arma la criatura final', () => {
  const mage = monster('mage');
  const base = B.toCreature(mage);
  const cleanBase = H.blockFor(base);
  const edited = {
    ...base,
    name: 'Mago gris',
    hp: 52,
    ac: 15,
    movement: { ...cleanBase.speed, fly: 30 },
    attacks: [
      ...cleanBase.attacks,
      {
        name: 'Bastón rúnico',
        kind: 'melee',
        atk: 5,
        reach: 5,
        range: null,
        dmg: [['1d8+2', 'contundente']],
        magical: true,
        slot: 'action',
      },
    ],
    spellcasting: {
      ...cleanBase.spellcasting,
      spells: [...cleanBase.spellcasting.spells.filter(sp => sp.id !== 'fireball'), { id: 'web', use: 'slot' }],
    },
  };
  const overrides = H.baseOverrides(
    {
      ...base,
      movement: cleanBase.speed,
      attacks: cleanBase.attacks,
      saveActions: cleanBase.saveActions,
      spellcasting: cleanBase.spellcasting,
    },
    edited,
  );
  assert.deepEqual(Object.keys(overrides).sort(), [
    'ac',
    'attacksAdd',
    'hp',
    'movement',
    'name',
    'spellsAdd',
    'spellsRemove',
  ]);
  assert.deepEqual(plain(overrides.spellsRemove), ['fireball']);
  assert.deepEqual(plain(overrides.spellsAdd), [{ id: 'web', use: 'slot' }]);
  assert.equal(overrides.attacksAdd[0].name, 'Bastón rúnico');

  // Se guarda con la copia (por si el catálogo no está) y la base con sus cambios.
  const saved = H.clean('creature', { ...edited, id: 'hb-cr-abc123def456', base: { id: 'mage', overrides } });
  assert.equal(saved.base.id, 'mage');
  assert.deepEqual(plain(saved.base.overrides.spellsRemove), ['fireball']);
  assert.throws(
    () => H.clean('creature', { ...edited, base: { id: 'mage', overrides: { color: 'rojo' } } }),
    /cambios/,
  );
  // Una criatura sin base sigue igual que antes.
  assert.equal('base' in H.clean('creature', { ...edited, base: null }), false);

  const resolved = H.resolveCreature(saved, base);
  assert.equal(resolved.id, 'hb-cr-abc123def456');
  assert.equal(resolved.name, 'Mago gris');
  assert.equal(resolved.hp, 52);
  assert.equal(resolved.ac, 15);
  assert.equal(resolved.movement.fly, 30);
  assert.equal(resolved.attacks.at(-1).name, 'Bastón rúnico');
  const ids = resolved.spellcasting.spells.map(sp => sp.id);
  assert.equal(ids.includes('fireball'), false);
  assert.equal(ids.at(-1), 'web');

  // En la mesa: el runtime arma la criatura desde la base actual del catálogo.
  const entry = { id: saved.id, name: saved.name, homebrew: { data: saved } };
  const block = R.blockFor(entry, { byId, Homebrew: H, BestiaryBlocks: B });
  assert.equal(block.hp, 52);
  assert.equal(
    block.spellcasting.spells.some(sp => sp.id === 'web'),
    true,
  );
  assert.equal(
    block.attacks.some(a => a.name === 'Bastón rúnico'),
    true,
  );
  // Sin la base en el catálogo se usa la copia guardada.
  const offline = R.blockFor({ ...entry, id: 'hb-cr-offline00001' }, { byId: () => null });
  assert.equal(offline.name, 'Mago gris');
  // Las criaturas homebrew de siempre (sin base) no cambian.
  const legacy = {
    id: 'hb-cr-legacy000001',
    name: 'Orco',
    homebrew: { data: H.clean('creature', { ...base, name: 'Orco', id: 'hb-cr-legacy000001' }) },
  };
  assert.equal(R.blockFor(legacy, { byId }).name, 'Orco');
  assert.equal(R.isHomebrewRef('hb-cr-legacy000001'), true);
  assert.equal(R.isHomebrewRef('mage'), false);
});

test('Empezar combate y Pedir iniciativa ofrecen los encuentros preparados sin lanzar', () => {
  const encounters = [
    { id: 'lejos', name: 'Patrulla', launched: false, monsters: [{}, {}] },
    { id: 'hecho', name: 'Ya lanzado', launched: true, monsters: [{}] },
    { id: 'vacio', name: 'Vacío', launched: false, monsters: [] },
    { id: 'aca', name: 'Emboscada', launched: false, monsters: [{}, {}, {}] },
  ];
  const tokens = [
    { map_id: 'm1', stage: 'enc:aca:u1' },
    { map_id: 'm1', stage: 'enc:aca:u2' },
    { map_id: 'm2', stage: 'enc:lejos:u1' },
  ];
  const model = BC.combatPickerModel({ encounters, tokens, mapId: 'm1', mode: 'individual', hasParticipants: true });
  assert.equal(model.show, true);
  assert.deepEqual(plain(model.choices), [
    { id: 'aca', name: 'Emboscada', count: 3, here: 2 },
    { id: 'lejos', name: 'Patrulla', count: 2, here: 0 },
  ]);
  assert.deepEqual(plain(model.extras), [
    { action: 'init-request', label: 'Solo pedir iniciativa' },
    { action: 'init-next', label: 'Empezar sin encuentro' },
  ]);
  assert.equal(model.fallback, 'init-next');
  // Otro modo de iniciativa: no se ofrece pedirla; sin participantes no se puede empezar sin encuentro.
  const boss = BC.combatPickerModel({ encounters, tokens, mapId: 'm1', mode: 'boss', kind: 'request' });
  assert.deepEqual(plain(boss.extras), []);
  assert.equal(boss.fallback, 'init-request');
  // Sin encuentros pendientes, el botón hace lo de siempre.
  const none = BC.combatPickerModel({ encounters: [encounters[1]], mode: 'individual', kind: 'request' });
  assert.equal(none.show, false);
  assert.equal(none.fallback, 'init-request');
});
