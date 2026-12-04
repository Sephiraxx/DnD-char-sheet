const assert = require('node:assert/strict');
const { test } = require('node:test');
const { load, LOGIC } = require('./load');
const creature = require('./fixtures/stat-block-creature.json');

const api = load([...LOGIC, 'friendly-npcs.js', 'party-view.js']);
const { Homebrew, FriendlyNPC, Rules, Classes, Combat, Attacks, Defenses, BoardSpells, PartyView, Effects } = api;
const plain = value => JSON.parse(JSON.stringify(value));
const make = (input = creature, options) => FriendlyNPC.fromBlock(Homebrew.blockFor(input), options);
const spell = (s, id) => Rules.allSpells(s).find(sp => sp.id === id);

test('limpia una criatura estructurada y conserva la ficha de bestiario al cargarla de nuevo', () => {
  const stored = Homebrew.clean('creature', creature);
  assert.equal(stored.res, 'fuego, cortante');
  assert.match(stored.saves, /Constitución \+4/);
  assert.match(stored.speed, /volar 20 pies \(estacionario\)/);
  assert.equal(stored.actions.length, 2);
  assert.deepEqual(plain(Homebrew.clean('creature', stored)), plain(stored));
  const block = Homebrew.blockFor(stored);
  assert.equal(block.race, 'orc-VGM');
  assert.equal(block.acNote, 'armadura de pieles');
  assert.deepEqual(plain(block.bonus), creature.bonus);
  assert.deepEqual(plain(block.attacks), creature.attacks);
  assert.deepEqual(plain(block.saveActions), creature.saveActions);
});

test('convierte una criatura anterior sin cambiar el contenido que usa el bestiario', () => {
  const old = {
    id: 'hb-cr-vigía',
    name: 'Vigía',
    size: 'Mediano',
    type: 'humanoide',
    ac: 12,
    hp: 11,
    cr: 0.25,
    speed: '30 pies, volar 40 pies',
    saves: 'DES +4, Sabiduría +2',
    skills: 'Percepción +3',
    res: 'fuego',
    cimm: 'Envenenado',
    actions: [{ n: 'Lanza', d: 'Ataque cuerpo a cuerpo, alcance 5 pies.', atk: 3, dmg: [['1d6', 'perforante']] }],
  };
  const stored = Homebrew.clean('creature', old);
  assert.equal(stored.speed, old.speed);
  assert.equal(stored.saves, old.saves);
  assert.deepEqual(plain(stored.actions), old.actions);
  const s = make(stored, { name: 'Otro vigía' });
  assert.equal(s.name, 'Otro vigía');
  assert.equal(s.block.speed.fly, 40);
  assert.equal(s.block.attacks[0].name, 'Lanza');
  assert.equal(s.block.spellcasting, null);
  assert.equal(s.miniature, null);
  assert.equal(Rules.stats(s).prof, 2);
  assert.equal(Rules.saveBonus(s, 'dex'), 4);
  assert.equal(Rules.passive(s, 'perception'), 13);
  assert.equal(Defenses.apply(s, [{ type: 'fire', amount: 8 }]).total, 4);
});

test('la ficha privada y su proyección usan las cifras del bloque', () => {
  const s = make();
  assert.equal(s.enemyNpc, true);
  assert.equal(s.hp, 45);
  assert.equal(s.speed, 30);
  assert.equal(s.raceId, 'orc-base-VGM');
  assert.equal(s.miniature.race, 'orc');
  assert.equal(s.features.length, 4);
  assert.equal(make({ ...creature, mini: { model: 'goblin' } }).miniature, null);
  assert.deepEqual(plain(Rules.validate(s)), plain(s));
  const st = Rules.stats(s);
  assert.deepEqual(
    [st.prof, st.maxHP, st.ac, st.speed, st.dc, st.attack, st.casterLevel, st.known, st.cantrips, st.pact],
    [3, 45, 14, 30, 13, 5, 5, 3, 1, null],
  );
  assert.deepEqual(plain(st.slots), creature.spellcasting.slots);
  assert.equal(Rules.stats({ ...s, exhaustion: 4 }).maxHP, 22);
  Effects.fromSpell(s, spell(s, 'shield'));
  assert.equal(Rules.stats(s).ac, 19);
  assert.equal(Rules.saveBonus(s, 'str'), 2);
  assert.equal(Rules.saveBonus(s, 'con'), 4);
  assert.equal(Rules.skillBonus(s, 'religion'), 1);
  assert.equal(Rules.skillBonus(s, 'arcana'), -1);
  assert.equal(Rules.passive(s, 'perception'), 16);
  const summary = PartyView.summarize(s);
  assert.deepEqual([summary.ac, summary.hp, summary.maxHP, Object.fromEntries(summary.saves).wis], [19, 45, 45, 5]);
});

test('los conjuros a voluntad, diarios y por espacios usan solo su propio recurso', () => {
  const s = make();
  const will = spell(s, 'magic-missile'),
    cantrip = spell(s, 'sacred-flame');
  const daily = spell(s, 'burning-hands'),
    paid = spell(s, 'scorching-ray');
  assert.equal(Classes.casting(s).type, 'known');
  assert.equal(Classes.member(will, s), true);
  assert.equal(Rules.spellDice(cantrip, Rules.spellOpts(s, cantrip, 0)).rows[0].dice, '2d8');
  assert.equal(Combat.blockPayment(s, will).label, 'A voluntad');
  assert.throws(() => Combat.cast(s, will, 1));
  Combat.cast(s, will, 0);
  assert.deepEqual(plain(s.slotsSpent), Array(9).fill(0));
  assert.equal(Combat.blockPayment(s, daily).label, '2/día · quedan 2');
  Combat.cast(s, daily, 0);
  Combat.cast(s, daily, 0);
  assert.match(Combat.spellBlock(s, daily), /Sin usos/);
  assert.throws(() => Combat.cast(s, daily, 0));
  assert.deepEqual(plain(Combat.availableSlots(s, paid).map(x => x.level)), [2, 3]);
  Combat.cast(s, paid, 3);
  assert.equal(s.slotsSpent[2], 1);
  assert.equal(s.slotsSpent[0], 0);
});

test('la ficha puede incorporar conjuros homebrew y propios y conserva sus definiciones', () => {
  const custom = {
    id: 'personal:manto',
    name: 'Manto',
    level: 1,
    time: 'Acción',
    range: 'Personal',
    components: '—',
    duration: 'Instantánea',
    text: 'Piel de ceniza.',
    brief: 'Piel de ceniza.',
    source: 'Propio',
    bard: false,
    concentration: false,
    ritual: false,
  };
  const homebrew = Homebrew.clean('spell', {
    name: 'Ceniza',
    level: 1,
    school: 'Evocación',
    time: 'Acción',
    range: '60 pies',
    components: ['V'],
    duration: 'Instantánea',
    text: 'Dispara cenizas.',
    classes: [],
    roll: 'ranged',
    damage: '1d6',
    damageType: 'fuego',
  });
  const s = make(
    {
      ...creature,
      spellcasting: {
        ...creature.spellcasting,
        spells: [
          { id: custom.id, use: 'will' },
          { id: homebrew.id, use: '1/day' },
        ],
      },
    },
    { customSpells: [custom], homebrew: { spell: [homebrew] } },
  );
  assert.equal(s.homebrew.spell[0].id, homebrew.id);
  assert.equal(Classes.member(spell(s, custom.id), s), true);
  assert.equal(Classes.member(spell(s, homebrew.id), s), true);
  Combat.cast(s, spell(s, custom.id), 0);
  Combat.cast(s, spell(s, homebrew.id), 0);
  assert.equal(Combat.blockPayment(s, spell(s, homebrew.id)).label, '1/día · quedan 0');
});

test('ataques naturales fijos, críticos, daños separados y ataque múltiple', () => {
  const s = make();
  const [claw, spike] = Attacks.options(s).map(item => Attacks.profile(s, item));
  assert.deepEqual(
    [claw.toHit, claw.dice, claw.dmgMod, claw.type, claw.reach, claw.magical],
    [4, '1d8', 2, 'cortante', 10, true],
  );
  assert.deepEqual(plain(claw.extraRows), [['1d4+1', 'fuego']]);
  assert.deepEqual(plain(spike.range), [30, 120]);
  assert.equal(spike.dmgMod, -1);
  assert.equal(Attacks.attacksPerAction(s), 2);
  const result = Attacks.rollDamage(claw, true, () => 2);
  assert.deepEqual(plain(result.parts.map(p => [p.label, p.sum])), [
    ['cortante', 6],
    ['fuego', 5],
  ]);
  assert.equal(result.total, 11);
  const physical = Attacks.rollDamage(claw, false, () => 1, [], [7, 3]);
  assert.deepEqual(plain(physical.parts.map(p => [p.label, p.sum])), [
    ['cortante', 9],
    ['fuego', 4],
  ]);
});

test('acciones de salvación, recarga y defensas usan las mismas partes que los conjuros', () => {
  const s = make();
  const [breath, thorns] = Combat.blockActions(s);
  assert.equal(BoardSpells.visualId(breath), 'burning-hands');
  assert.equal(BoardSpells.areaFor(breath).feet, 15);
  assert.equal(breath.blockAction.dc, 12);
  const parts = [
    { type: 'slashing', amount: 9 },
    { type: 'fire', amount: 8 },
  ];
  assert.equal(
    Defenses.partsAfterSave(parts, true, breath.onSave === 'half').reduce((n, p) => n + p.amount, 0),
    8,
  );
  assert.equal(
    Defenses.partsAfterSave(parts, true, thorns.onSave === 'half').reduce((n, p) => n + p.amount, 0),
    0,
  );
  assert.equal(
    Defenses.partsAfterSave(parts, false, false).reduce((n, p) => n + p.amount, 0),
    17,
  );
  assert.equal(Defenses.apply(s, Defenses.partsOf({ parts })).total, 8);
  assert.equal(Defenses.apply(s, Defenses.partsOf({ parts, magical: true })).total, 13);
  assert.equal(
    Defenses.apply(s, [
      { type: 'poison', amount: 8 },
      { type: 'cold', amount: 5 },
    ]).total,
    10,
  );
  assert.equal(Combat.condition(s, 'Envenenado', true), false);
  assert.equal(Combat.condition(s, 'Asustado', true), false);
  assert.equal(Combat.condition(s, 'Derribado', true), true);
  Combat.start(s);
  Combat.cast(s, breath, 0);
  assert.equal(Combat.pendingRecharge(s).length, 0);
  Combat.start(s);
  assert.equal(Combat.pendingRecharge(s)[0].id, breath.id);
  assert.equal(Combat.recharge(s, breath.id, 4), false);
  assert.throws(() => Combat.recharge(s, breath.id, 6));
  Combat.start(s);
  assert.equal(Combat.recharge(s, breath.id, 5), true);
  Combat.cast(s, thorns, 0);
  Combat.start(s);
  assert.match(Combat.spellBlock(s, thorns), /Sin usos/);
});

test('rechaza bloques malformados o con conjuros desconocidos', () => {
  const s = make();
  for (const change of [
    b => {
      b.size = 'gigante';
    },
    b => {
      b.cr = 4.5;
    },
    b => {
      b.speed.hover = 1;
    },
    b => {
      b.ac = '14';
    },
    b => {
      b.ab.pop();
    },
    b => {
      b.saves.foo = 1;
    },
    b => {
      b.attacks[0].dmg = [['2d0', 'fuego']];
    },
    b => {
      b.attacks[1].range.reverse();
    },
    b => {
      b.saveActions[0].onSave = 'all';
    },
    b => {
      b.spellcasting.slots.pop();
    },
    b => {
      b.spellcasting.spells[0].id = 'missing-spell';
    },
    b => {
      b.mini = { model: 'missing-model' };
    },
    b => {
      b.other = '';
    },
  ]) {
    const copy = structuredClone(s);
    change(copy.block);
    assert.throws(() => Rules.validate(copy), String(change));
  }
  assert.throws(() => Rules.validate({ ...s, enemyNpc: false }));
  assert.throws(() => Rules.validate({ ...s, classId: 'fighter' }));
  assert.equal(
    FriendlyNPC.choices().classes.some(c => c.id === Classes.id(s)),
    false,
  );
});

test('todas las funciones de reglas y clases tienen un resultado para un bloque válido', () => {
  const s = make(),
    sp = spell(s, 'sacred-flame');
  const args = {
    mod: [14],
    prof: [5],
    die: [5],
    song: [5],
    partsText: [[{ label: 'DES', value: 1 }]],
    hasSkill: [s, 'perception'],
    hasExpertise: [s, 'perception'],
    skillBonus: [s, 'perception'],
    passive: [s, 'perception'],
    checkParts: [s, 'wis', 'perception'],
    halfProf: [s, 'wis'],
    saveBonus: [s, 'wis'],
    spellDice: [sp, { level: 5 }],
    spellNumbers: [sp, { level: 5 }],
    spellImpact: [sp],
    castDamageTypes: [Rules.spellImpact(sp), '', {}],
    spellOpts: [s, sp, 0],
    spellNumbersFor: [s, sp, 0],
    spellHeadline: [s, sp, 0],
    slotTable: [s, sp, [0]],
    member: [sp, s],
    ritualAllowed: [s, sp],
    spellGrant: [s, sp.id],
    spellCaster: [s, sp.id],
    spent: [s, { id: 'rage' }],
    spend: [s, 'rage', 1],
    reset: [structuredClone(s), 'long'],
    levelUp: [s, {}],
    levelUpSecondary: [s, {}],
    meetsPrereq: [s, 'bard'],
    prereqOf: ['bard'],
    spendHitDice: [s, 8, 1],
    recoverHitDice: [s, 1],
  };
  for (const group of [Rules, Classes])
    for (const [name, fn] of Object.entries(group))
      if (typeof fn === 'function') assert.doesNotThrow(() => fn(...(args[name] || [s])), name);
  assert.deepEqual(plain(Classes.resources(s)), []);
  assert.deepEqual(plain(Classes.hitDiceLeft(s)), []);
  assert.deepEqual(plain(Classes.features(s)), []);
  assert.deepEqual(plain(Classes.levelUp(s, {})), plain(s));
});
