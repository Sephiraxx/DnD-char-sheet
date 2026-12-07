const assert = require('node:assert/strict');
const { test } = require('node:test');
const { load, LOGIC } = require('./load');
const BoardCore = require('../board-core');

const ctx = load([
  ...LOGIC,
  'monsters-data.js',
  'bestiary-blocks.js',
  'friendly-npcs.js',
  'party-view.js',
  'campaign-archive.js',
]);
const {
  BestiaryBlocks,
  Homebrew,
  FriendlyNPC,
  Rules,
  Classes,
  Combat,
  BoardSpells,
  CampaignArchive,
  MonsterData,
  OfficialMonsterData,
} = ctx;

const plain = value => JSON.parse(JSON.stringify(value));
const findMonster = id => MonsterData.find(m => m.id === id) || OfficialMonsterData.monsters.find(m => m.id === id);

const makeSheet = (monster, opts = {}) => {
  const creature = BestiaryBlocks.toCreature(monster);
  const block = Homebrew.blockFor(creature);
  return Rules.validate(FriendlyNPC.fromBlock(block, { name: monster.name, ...opts }));
};

test('Mago (SRD): convierte conjuros, espacios, CD, ataque, mini y pasa validación', () => {
  const m = findMonster('mage');
  assert.equal(BestiaryBlocks.qualifies(m), true);
  const sheet = makeSheet(m, { combatSheet: { temp: true, monsterId: m.id } });
  const sc = sheet.block.spellcasting;
  assert.equal(sc.ability, 'int');
  assert.equal(sc.dc, 14);
  assert.equal(sc.attack, 6);
  assert.equal(sc.casterLevel, 9);
  assert.deepEqual([...sc.slots], [4, 3, 3, 3, 1, 0, 0, 0, 0]);
  assert.equal(sc.spells.find(sp => sp.id === 'fire-bolt')?.use, 'will');
  assert.equal(sc.spells.find(sp => sp.id === 'fireball')?.use, 'slot');
  assert.equal(sc.spells.find(sp => sp.id === 'magic-missile')?.use, 'slot');
  assert.equal(sc.spells.find(sp => sp.id === 'cone-of-cold')?.use, 'slot');
  assert.deepEqual({ ...sheet.block.mini }, { model: 'mage' });

  const fireball = Rules.allSpells(sheet).find(sp => sp.id === 'fireball');
  assert.equal(Classes.usable(sheet).includes('fireball'), true);
  assert.deepEqual(plain(Combat.availableSlots(sheet, fireball).map(x => x.level)), [3, 4, 5]);
  Combat.cast(sheet, fireball, 3);
  assert.equal(sheet.slotsSpent[2], 1);

  const token = BoardCore.characterTokenSpec({ id: 's1', name: sheet.name, data: sheet }, { x: 1, y: 2 });
  assert.equal(token.creature_model, 'mage');
  assert.equal(token.size, 1);
});

test('Dragón rojo adulto (SRD y MM): cono de 60 pies, recarga, fx burning-hands y mini adulto', () => {
  const mm = findMonster('book-19ae44ca570d040b-dragon-rojo-adulto');
  const srd = findMonster('adult-red-dragon');
  for (const [m, expectedRecharge] of [
    [mm, '5-6'],
    [srd, '5-6'],
  ]) {
    assert.equal(BestiaryBlocks.qualifies(m), true);
    const sheet = makeSheet(m);
    const breath = sheet.block.saveActions.find(a => /aliento de fuego/i.test(a.name));
    assert.ok(breath, m.id);
    assert.equal(breath.ability, 'dex');
    assert.equal(breath.dc, 21);
    assert.equal(breath.onSave, 'half');
    assert.deepEqual([...breath.dmg[0]], ['18d6', 'fuego']);
    assert.deepEqual({ ...breath.area }, { kind: 'cone', feet: 60, width: 0, height: 0, self: true });
    assert.equal(breath.fx, 'burning-hands');
    assert.equal(breath.recharge, expectedRecharge);
    assert.deepEqual({ ...sheet.block.mini }, { model: 'dragon-red', form: 'adult' });

    const blockSp = Combat.blockActions(sheet).find(sp => sp.name === breath.name);
    assert.equal(BoardSpells.visualId(blockSp), 'burning-hands');
    assert.equal(BoardSpells.areaFor(blockSp).feet, 60);

    const token = BoardCore.characterTokenSpec({ id: 'd1', name: sheet.name, data: sheet }, { x: 4, y: 4 });
    assert.equal(token.size, 3);
    assert.equal(token.creature_model, 'dragon-red');
    assert.equal(token.model_form, 'adult');
  }
});

test('Dragón azul adulto (MM y SRD): línea de relámpago de 90x5 pies y fx lightning-bolt', () => {
  const mm = findMonster('book-19ae44ca570d040b-dragon-azul-adulto');
  const srd = findMonster('adult-blue-dragon');
  for (const [m, expectedRecharge] of [
    [mm, '5-6'],
    [srd, '5-6'],
  ]) {
    assert.equal(BestiaryBlocks.qualifies(m), true);
    const sheet = makeSheet(m);
    const breath = sheet.block.saveActions.find(a => /aliento de rel[aá]mpago/i.test(a.name));
    assert.ok(breath, m.id);
    assert.equal(breath.ability, 'dex');
    assert.equal(breath.dc, 19);
    assert.equal(breath.onSave, 'half');
    assert.deepEqual([...breath.dmg[0]], ['12d10', 'relámpago']);
    assert.deepEqual({ ...breath.area }, { kind: 'line', feet: 90, width: 5, height: 0, self: true });
    assert.equal(breath.fx, 'lightning-bolt');
    assert.equal(breath.recharge, expectedRecharge);
    assert.deepEqual({ ...sheet.block.mini }, { model: 'dragon-blue', form: 'adult' });
  }
});

test('Lanzadores innatos en español e inglés (Drow y Kraken Priest): usos por día y a voluntad', () => {
  const drow = findMonster('drow');
  assert.equal(BestiaryBlocks.qualifies(drow), true);
  const drowSheet = makeSheet(drow);
  assert.equal(drowSheet.block.spellcasting.ability, 'cha');
  assert.equal(drowSheet.block.spellcasting.dc, 11);
  assert.deepEqual(plain(drowSheet.block.spellcasting.spells), [
    { id: 'dancing-lights', use: 'will' },
    { id: 'darkness', use: '1/day' },
    { id: 'faeriefire', use: '1/day' },
  ]);
  const darkness = Rules.allSpells(drowSheet).find(sp => sp.id === 'darkness');
  assert.equal(Combat.blockPayment(drowSheet, darkness).label, '1/día · quedan 1');
  Combat.cast(drowSheet, darkness, 0);
  assert.match(Combat.spellBlock(drowSheet, darkness), /Sin usos/);

  const kraken = findMonster('book-1afbf0a7c61664c7-sacerdote-del-kraken');
  assert.equal(BestiaryBlocks.qualifies(kraken), true);
  const krakenSheet = makeSheet(kraken);
  assert.equal(krakenSheet.block.spellcasting.ability, 'wis');
  assert.equal(krakenSheet.block.spellcasting.dc, 13);
  assert.equal(krakenSheet.block.spellcasting.attack, 5);
  assert.equal(krakenSheet.block.spellcasting.spells.find(s => s.id === 'command')?.use, 'will');
  assert.equal(krakenSheet.block.spellcasting.spells.find(s => s.id === 'control-water')?.use, '3/day');
  assert.equal(krakenSheet.block.spellcasting.spells.find(s => s.id === 'call-lightning')?.use, '1/day');
  const controlWater = Rules.allSpells(krakenSheet).find(sp => sp.id === 'control-water');
  assert.equal(Combat.blockPayment(krakenSheet, controlWater).label, '3/día · quedan 3');
  Combat.cast(krakenSheet, controlWater, 0);
  assert.equal(Combat.blockPayment(krakenSheet, controlWater).label, '3/día · quedan 2');
});

test('Archimago (SRD y oficial): incluye conjuros a voluntad en prosa y lista final y notas con *', () => {
  for (const id of ['archmage', 'book-070b4cff1b7b2fae-archmage']) {
    const m = findMonster(id);
    const res = BestiaryBlocks.parseSpellcasting(m);
    assert.deepEqual(plain(res.unmatched), []);
    assert.deepEqual(plain(res.unparsedLines), []);
    assert.equal(res.spellcasting.spells.find(s => s.id === 'disguise-self')?.use, 'will');
    assert.equal(res.spellcasting.spells.find(s => s.id === 'invisibility')?.use, 'will');
    assert.equal(res.spellcasting.spells.find(s => s.id === 'mage-armor')?.use, 'slot');
    assert.equal(res.spellcasting.spells.find(s => s.id === 'stoneskin')?.use, 'slot');
    assert.equal(res.spellcasting.spells.find(s => s.id === 'mind-blank')?.use, 'slot');
    assert.deepEqual([...res.spellcasting.slots], [4, 3, 3, 3, 3, 1, 1, 1, 1]);
    const sheet = makeSheet(m);
    assert.equal(Classes.usable(sheet).includes('disguise-self'), true);
    assert.equal(Classes.usable(sheet).includes('invisibility'), true);
  }
});

test('Líneas de conjuros en español (a voluntad, 3/día cada uno, 1/day each, Level 5, notas * y prosa)', () => {
  const couatl = findMonster('couatl');
  const couatlRes = BestiaryBlocks.parseSpellcasting(couatl);
  assert.deepEqual(plain(couatlRes.unmatched), []);
  assert.deepEqual(plain(couatlRes.unparsedLines), []);
  assert.equal(couatlRes.spellcasting.spells.find(s => s.id === 'detectmagic')?.use, 'will');
  assert.equal(couatlRes.spellcasting.spells.find(s => s.id === 'cure')?.use, '3/day');
  assert.equal(couatlRes.spellcasting.spells.find(s => s.id === 'scrying')?.use, '1/day');

  const mixed = {
    id: 'test-es-innate',
    name: 'Hechicero de prueba',
    size: 'Mediano',
    type: 'humanoide',
    cr: 5,
    ac: 14,
    hp: 55,
    hd: '10d8+10',
    speed: '30 pies',
    ab: [10, 14, 12, 16, 12, 14],
    traits: [
      [
        'Lanzamiento de conjuros',
        'Es un lanzador de conjuros de nivel 9 (CD de salvación de conjuros 15, +7 al ataque). Puede lanzar paso brumoso y disfrazarse a voluntad y tiene preparados estos conjuros:\n' +
          'Level 5 (2 slots): cone of cold*\n' +
          '3/día cada uno: bola de fuego\n' +
          '1/day each: shield\n' +
          'A voluntad: detectar magia, invisibilidad\n' +
          '*Lanza estos conjuros antes del combate.',
      ],
    ],
  };
  const res = BestiaryBlocks.parseSpellcasting(mixed);
  assert.deepEqual(plain(res.unmatched), []);
  assert.deepEqual(plain(res.unparsedLines), []);
  assert.deepEqual([...res.spellcasting.slots], [0, 0, 0, 0, 2, 0, 0, 0, 0]);
  assert.equal(res.spellcasting.spells.find(s => s.id === 'misty-step')?.use, 'will');
  assert.equal(res.spellcasting.spells.find(s => s.id === 'disguise-self')?.use, 'will');
  assert.equal(res.spellcasting.spells.find(s => s.id === 'cone-of-cold')?.use, 'slot');
  assert.equal(res.spellcasting.spells.find(s => s.id === 'fireball')?.use, '3/day');
  assert.equal(res.spellcasting.spells.find(s => s.id === 'shield')?.use, '1/day');
  assert.equal(res.spellcasting.spells.find(s => s.id === 'detectmagic')?.use, 'will');
  assert.equal(res.spellcasting.spells.find(s => s.id === 'invisibility')?.use, 'will');
});

test('Recarga de armas de aliento: SRD 5-6 por defecto, explícita respetada, y sin inventar en no-alientos', () => {
  const blueSrd = findMonster('adult-blue-dragon');
  const blueSave = BestiaryBlocks.parseSaveActions(blueSrd).actions;
  assert.equal(blueSave.find(a => /aliento de rel[aá]mpago/i.test(a.name))?.recharge, '5-6');
  assert.equal(blueSave.find(a => /ataque con alas/i.test(a.name))?.recharge, '');

  const tiamat = findMonster('book-c2960b82d1efe861-tiamat');
  const tiamatLeg = BestiaryBlocks.parseSaveActions(tiamat).actions.filter(a => a.slot === 'legendary');
  assert.ok(tiamatLeg.length > 0);
  assert.ok(tiamatLeg.every(a => a.recharge === ''));

  const synth = {
    id: 'test-non-breath',
    actions: [
      {
        n: 'Onda arcana',
        d: 'Cada criatura en un cono de 30 pies debe hacer una salvación de Destreza CD 15 o recibir 14 (4d6) de daño de fuerza.',
        dc: ['dex', 15, 'half'],
        dmg: [['4d6', 'force']],
      },
      {
        n: 'Aliento gélido (Recharge 6)',
        d: 'Exhala aire helado en un cono de 15 pies. Salvación de Constitución CD 12: 7 (2d6) de daño de frío.',
        dc: ['con', 12, 'half'],
        dmg: [['2d6', 'cold']],
      },
    ],
  };
  const parsed = BestiaryBlocks.parseSaveActions(synth).actions;
  assert.equal(parsed.find(a => a.name === 'Onda arcana')?.recharge, '');
  assert.equal(parsed.find(a => /Aliento gélido/.test(a.name))?.recharge, '6');
});

test('formas de área en inglés y español, fallback de fx y conjuros desconocidos solo como texto', () => {
  const synthetic = {
    id: 'test-synth',
    name: 'Mago de prueba',
    size: 'Grande',
    type: 'monstruosidad',
    cr: 5,
    ac: 14,
    hp: 60,
    hd: '8d10+16',
    speed: '30 pies',
    ab: [12, 14, 14, 16, 12, 10],
    traits: [
      [
        'Spellcasting',
        'The mage is a 5th-level spellcaster. Its spellcasting ability is Intelligence (spell save DC 15, +7 to hit with spell attacks):\nCantrips (at will): Fire Bolt, Totally Invented Cantrip\nLevel 1 (3 slots): Magic Missile, Unknown Mystery Spell*',
      ],
    ],
    actions: [
      {
        n: 'Frost Sphere',
        d: 'Hurls a 20-foot-radius sphere at a point within 60 feet. Salvación de Destreza CD 15: 21 (6d6) de daño de frío, mitad si supera.',
        dc: ['dex', 15, 'half'],
        dmg: [['6d6', 'cold']],
      },
      {
        n: 'Acid Cube (Recharge 6)',
        d: 'Creates a 15-foot cube of acid within 30 feet. Salvación de Constitución CD 14: 14 (4d6) de daño de ácido.',
        dc: ['con', 14, 'none'],
        dmg: [['4d6', 'acid']],
      },
      {
        n: 'Storm Pillar',
        d: 'A 10-foot-radius, 30-foot-high cylinder of lightning erupts. DC 15 Dex save: 18 (4d8) lightning.',
        dc: ['dex', 15, 'half'],
        dmg: [['4d8', 'lightning']],
      },
    ],
  };
  assert.equal(BestiaryBlocks.qualifies(synthetic), true);
  const sheet = makeSheet(synthetic);
  assert.deepEqual(plain(sheet.block.spellcasting.spells.map(s => s.id)), ['fire-bolt', 'magic-missile']);
  assert.ok(sheet.features.some(f => f.name === 'Spellcasting' && f.text.includes('Totally Invented Cantrip')));
  const [sphere, cube, cyl] = sheet.block.saveActions;
  assert.deepEqual({ ...sphere.area }, { kind: 'circle', feet: 20, width: 0, height: 0, self: false });
  assert.equal(sphere.fx, 'otilukes-freezing-sphere');
  assert.deepEqual({ ...cube.area }, { kind: 'cube', feet: 15, width: 0, height: 0, self: false });
  assert.equal(cube.fx, 'erupting-earth');
  assert.equal(cube.recharge, '6');
  assert.deepEqual({ ...cyl.area }, { kind: 'cylinder', feet: 10, width: 0, height: 30, self: false });
  assert.equal(cyl.fx, 'call-lightning');
});

test('qualifies() distingue monstruos simples de lanzadores o con acciones de área', () => {
  assert.equal(BestiaryBlocks.qualifies(findMonster('goblin')), false);
  assert.equal(BestiaryBlocks.qualifies(findMonster('wolf')), false);
  assert.equal(BestiaryBlocks.qualifies(findMonster('bandit')), false);
  assert.equal(BestiaryBlocks.qualifies(findMonster('mage')), true);
  assert.equal(BestiaryBlocks.qualifies(findMonster('adult-red-dragon')), true);
  assert.equal(BestiaryBlocks.qualifies(findMonster('drow')), true);
});

test('fichas temporales: validación, exclusión en boardRoster y en CampaignArchive', async () => {
  const m = findMonster('mage');
  const tempSheet = makeSheet(m, { combatSheet: { temp: true, monsterId: m.id } });
  const permSheet = makeSheet(findMonster('adult-red-dragon'));

  // Rechaza combatSheet mal formado o fuera de PNJ enemigo.
  assert.throws(() => Rules.validate({ ...tempSheet, combatSheet: { temp: false, monsterId: 'mage' } }));
  assert.throws(() => Rules.validate({ ...tempSheet, combatSheet: { temp: true, monsterId: '' } }));
  assert.throws(() => Rules.validate({ ...tempSheet, enemyNpc: false }));

  // boardRoster oculta fichas temporales pero mantiene enemigos guardados normales.
  const roster = BoardCore.boardRoster({
    characters: [],
    enemyNpcs: [
      { id: 'temp-1', name: 'Mago', data: tempSheet },
      { id: 'perm-1', name: 'Dragón', data: permSheet },
    ],
  });
  assert.deepEqual(
    roster.enemies.map(e => e.id),
    ['perm-1'],
  );

  // CampaignArchive.build excluye fichas temporales y CampaignArchive.validate las rechaza.
  const campaign = { id: 'camp-1', name: 'Prueba', dm_id: 'dm', settings: {} };
  const prevCloud = ctx.Cloud;
  ctx.Cloud = {
    party: async () => ({
      viewerIsDM: true,
      campaign,
      characters: [],
      enemyNpcs: [
        { id: 'temp-1', owner_id: 'dm', name: 'Mago', data: tempSheet },
        { id: 'perm-1', owner_id: 'dm', name: 'Dragón', data: permSheet },
      ],
      homebrew: [],
    }),
    board: async () => ({ board: { map_id: null }, maps: [], tokens: [] }),
    preparedEncounters: async () => [],
  };
  try {
    const archive = await CampaignArchive.build('camp-1');
    assert.deepEqual(plain(archive.npcs.map(n => n.id)), ['perm-1']);
    assert.throws(() =>
      CampaignArchive.validate({
        ...archive,
        npcs: [{ id: 'temp-1', data: tempSheet }],
      }),
    );
  } finally {
    ctx.Cloud = prevCloud;
  }
});

test('todos los monstruos SRD y oficiales que califican producen una ficha válida', () => {
  const all = [...MonsterData, ...OfficialMonsterData.monsters];
  let checked = 0;
  for (const m of all) {
    if (!BestiaryBlocks.qualifies(m)) continue;
    checked++;
    const sheet = makeSheet(m, { combatSheet: { temp: true, monsterId: m.id } });
    assert.equal(sheet.combatSheet.temp, true);
  }
  assert.ok(checked >= 800, `Solo calificaron ${checked}`);
});

test('save riders: Diablillo (SRD y MM), Aboleth, inglés, daño continuo y conservación de dc existente', () => {
  const impSrd = structuredClone(findMonster('imp'));
  BestiaryBlocks.normalizeMonster(impSrd);
  const stingSrd = impSrd.actions.find(a => /aguij[oó]n/i.test(a.n));
  assert.deepEqual(plain(stingSrd.dc), ['con', 11, 'half']);
  assert.deepEqual(plain(stingSrd.saveDmg), [['3d6', 'veneno']]);
  assert.deepEqual(plain(stingSrd.dmg), [['1d4+3', 'perforante']]);

  const impMm = structuredClone(findMonster('book-19ae44ca570d040b-diablillo'));
  BestiaryBlocks.normalizeMonster(impMm);
  const stingMm = impMm.actions.find(a => /aguij[oó]n/i.test(a.n));
  assert.deepEqual(plain(stingMm.dc), ['con', 11, 'half']);
  assert.deepEqual(plain(stingMm.saveDmg), [['3d6', 'veneno']]);
  assert.deepEqual(plain(stingMm.dmg), [['1d4+3', 'piercing']]);

  const aboleth = structuredClone(findMonster('aboleth'));
  BestiaryBlocks.normalizeMonster(aboleth);
  const tentacle = aboleth.actions.find(a => /tent[aá]culo/i.test(a.n));
  assert.deepEqual(plain(tentacle.dc), ['con', 14, 'none']);
  assert.deepEqual(plain(tentacle.saveDmg), []);
  assert.deepEqual(plain(tentacle.dmg), [
    ['2d6+5', 'contundente'],
    ['1d12', 'ácido'],
  ]);

  const englishHalf = BestiaryBlocks.normalizeAction({
    n: 'Sting',
    atk: 5,
    dmg: [['1d4+3', 'piercing']],
    d: 'Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 5 (1d4 + 3) piercing damage, and the target must make a DC 11 Constitution saving throw, taking 10 (3d6) poison damage on a failed save, or half as much damage on a successful one.',
  });
  assert.deepEqual(plain(englishHalf.dc), ['con', 11, 'half']);
  assert.deepEqual(plain(englishHalf.saveDmg), [['3d6', 'veneno']]);
  assert.deepEqual(plain(englishHalf.dmg), [['1d4+3', 'piercing']]);

  const englishNone = BestiaryBlocks.normalizeAction({
    n: 'Arc Strike',
    atk: 6,
    dmg: [['1d8+3', 'bludgeoning']],
    d: 'Melee Weapon Attack: +6 to hit, reach 5 ft., one target. Hit: 7 (1d8 + 3) bludgeoning damage, and the target must succeed on a DC 15 Dexterity saving throw or take 13 (3d8) lightning damage.',
  });
  assert.deepEqual(plain(englishNone.dc), ['dex', 15, 'none']);
  assert.deepEqual(plain(englishNone.saveDmg), [['3d8', 'relámpago']]);

  const englishOngoing = BestiaryBlocks.normalizeAction({
    n: 'Claw',
    atk: 9,
    dmg: [['2d6+5', 'slashing']],
    d: 'Melee Weapon Attack: +9 to hit, reach 5 ft., one target. Hit: 12 (2d6 + 5) slashing damage, and the target must make a DC 14 Constitution saving throw or take 5 (2d4) slashing damage at the start of each of its turns.',
  });
  assert.deepEqual(plain(englishOngoing.dc), ['con', 14, 'none']);
  assert.deepEqual(plain(englishOngoing.saveDmg), []);

  const keepDc = BestiaryBlocks.normalizeAction({
    n: 'Custom Sting',
    atk: 5,
    dc: ['wis', 19, 'none'],
    dmg: [['1d4+3', 'perforante']],
    d: 'Impacto: 5 (1d4 + 3) de daño perforante, y el objetivo debe hacer una salvación de Constitución CD 11: si falla recibe 10 (3d6) de daño de veneno, y la mitad si la supera.',
  });
  assert.deepEqual(plain(keepDc.dc), ['wis', 19, 'none']);

  const keepArea = BestiaryBlocks.normalizeAction({
    n: 'Aliento propio',
    dc: ['dex', 15, 'half'],
    dmg: [['6d6', 'fuego']],
    d: 'Cada criatura en un cono de 30 pies debe hacer una salvación de Destreza CD 15: si falla recibe 21 (6d6) de daño de fuego, y la mitad si la supera.',
  });
  assert.deepEqual(plain(keepArea.dc), ['dex', 15, 'half']);
  assert.deepEqual(plain(keepArea.dmg), [['6d6', 'fuego']]);
  assert.equal(Object.hasOwn(keepArea, 'saveDmg'), false);
});

test('dragones metálicos SRD: Armas de aliento gana dc, saveDmg y área de cono', () => {
  const youngGold = structuredClone(findMonster('young-gold-dragon'));
  BestiaryBlocks.normalizeMonster(youngGold);
  const youngBreath = youngGold.actions.find(a => /armas de aliento/i.test(a.n));
  assert.deepEqual(plain(youngBreath.dc), ['dex', 17, 'half']);
  assert.deepEqual(plain(youngBreath.saveDmg), [['10d10', 'fuego']]);
  assert.equal(BestiaryBlocks.qualifies(youngGold), true);
  const youngParsed = BestiaryBlocks.parseSaveActions(youngGold).actions.find(a => /armas de aliento/i.test(a.name));
  assert.ok(youngParsed);
  assert.equal(youngParsed.ability, 'dex');
  assert.equal(youngParsed.dc, 17);
  assert.equal(youngParsed.onSave, 'half');
  assert.deepEqual(plain(youngParsed.dmg), [['10d10', 'fuego']]);
  assert.deepEqual(plain(youngParsed.area), { kind: 'cone', feet: 30, width: 0, height: 0, self: true });
  assert.equal(youngParsed.fx, 'burning-hands');
  assert.equal(youngParsed.recharge, '5-6');

  const adultGold = structuredClone(findMonster('adult-gold-dragon'));
  BestiaryBlocks.normalizeMonster(adultGold);
  const adultParsed = BestiaryBlocks.parseSaveActions(adultGold).actions.find(a => /armas de aliento/i.test(a.name));
  assert.ok(adultParsed);
  assert.equal(adultParsed.dc, 21);
  assert.deepEqual(plain(adultParsed.dmg), [['12d10', 'fuego']]);
  assert.deepEqual(plain(adultParsed.area), { kind: 'cone', feet: 60, width: 0, height: 0, self: true });
});

test('MonsterUI.load normaliza el bestiario y askSave usa saveDmg para Diablillo y Aboleth', async () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const vm = require('node:vm');
  const g = load(['dice.js', 'defenses.js', 'bestiary-blocks.js']);
  const sent = [];
  let modalSubmit = null;
  let modalHtml = '';
  const listeners = {};
  const entries = [
    { id: 'e-imp', kind: 'monster', name: 'Diablillo 1', monsterId: 'imp', hp: 10, max: 10 },
    { id: 'e-aboleth', kind: 'monster', name: 'Aboleth 1', monsterId: 'aboleth', hp: 135, max: 135 },
  ];
  Object.assign(g, {
    esc: s => String(s ?? ''),
    sign: n => (n >= 0 ? '+' + n : String(n)),
    d20: () => 10,
    button: (label, action, cls, attrs) => `<button data-action="${action}" ${attrs || ''}>${label}</button>`,
    field: (label, name, val) => `<input name="${name}" value="${val}">`,
    select: () => '',
    toast() {},
    tracker: () => ({ entries }),
    party: { characters: [{ id: 'pc-1', name: 'Lyra', data: {} }] },
    PV: { summarize: () => ({ level: 3, ac: 15, hp: 20, maxHP: 20 }) },
    RollDice: { parts: p => p, partTypes: p => p.map(x => x.type) },
    send: async (kind, payload, target, scope) => {
      sent.push({ kind, payload, target, scope });
    },
    modal: (title, html, onSubmit) => {
      modalHtml = html;
      modalSubmit = onSubmit;
    },
    document: {
      addEventListener: (type, fn) => (listeners[type] = fn),
      getElementById: () => null,
      querySelector: () => null,
    },
    actions: {},
  });
  g.window = g;
  const root = path.join(__dirname, '..');
  vm.runInContext(fs.readFileSync(path.join(root, 'monsters-data.js'), 'utf8'), g);
  vm.runInContext(fs.readFileSync(path.join(root, 'monsters-ui.js'), 'utf8'), g);
  const loaded = await vm.runInContext('MonsterUI.load().then(() => MonsterUI)', g);

  const imp = loaded.byId('imp');
  const sting = imp.actions.find(a => /aguij[oó]n/i.test(a.n));
  assert.deepEqual(JSON.parse(JSON.stringify(sting.dc)), ['con', 11, 'half']);
  assert.deepEqual(JSON.parse(JSON.stringify(sting.saveDmg)), [['3d6', 'veneno']]);
  assert.deepEqual(JSON.parse(JSON.stringify(sting.dmg)), [['1d4+3', 'perforante']]);

  const aboleth = loaded.byId('aboleth');
  const tentacle = aboleth.actions.find(a => /tent[aá]culo/i.test(a.n));
  assert.deepEqual(JSON.parse(JSON.stringify(tentacle.saveDmg)), []);

  // Imp sting: askSave pide salvación de CON CD 11 con daño de veneno (no perforante)
  await g.actions['monster-save']({ dataset: { entry: 'e-imp', kind: 'actions', name: sting.n } });
  const dmgMatch = /name="damage"\s+value="(\d+)"/.exec(modalHtml);
  assert.ok(dmgMatch, 'El modal del Diablillo debe incluir campo de daño tirado');
  const rolledImp = Number(dmgMatch[1]);
  assert.ok(rolledImp >= 3 && rolledImp <= 18);
  await modalSubmit({
    getAll: k => (k === 'who' ? ['pc-1'] : []),
    get: k => (k === 'damage' ? String(rolledImp) : null),
    has: () => false,
  });
  assert.equal(sent[0].kind, 'area-save');
  assert.equal(sent[0].target, 'pc-1');
  assert.deepEqual(JSON.parse(JSON.stringify(sent[0].payload)), {
    caster: 'Diablillo 1',
    spell: sting.n,
    ability: 'con',
    abilityName: 'Constitución',
    dc: 11,
    half: true,
    damage: rolledImp,
    types: 'veneno',
  });

  // Aboleth tentacle: askSave pide roll-request sin daño
  sent.length = 0;
  await g.actions['monster-save']({ dataset: { entry: 'e-aboleth', kind: 'actions', name: tentacle.n } });
  assert.equal(/name="damage"/.test(modalHtml), false);
  await modalSubmit({
    getAll: k => (k === 'who' ? ['pc-1'] : []),
    get: () => null,
    has: () => false,
  });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].kind, 'roll-request');
  assert.equal(sent[0].target, 'pc-1');
  assert.deepEqual(JSON.parse(JSON.stringify(sent[0].payload)), {
    type: 'save',
    id: 'con',
    label: `Salvación de Constitución (${tentacle.n})`,
    dc: 14,
    showDc: true,
    secret: false,
  });
});

test('sesión del domingo: Sectario, Diablillo, Cambion y Diablo espinoso convierten sin errores y resuelven minis', () => {
  const cultist = findMonster('cultist');
  const imp = findMonster('imp');
  const cambion = findMonster('book-19ae44ca570d040b-cambion');
  const barbedDevil = findMonster('barbed-devil');

  assert.equal(cultist.name, 'Sectario');
  assert.equal(imp.name, 'Diablillo');
  assert.equal(cambion.name, 'Cambion');
  assert.equal(barbedDevil.name, 'Diablo espinoso');

  assert.equal(BestiaryBlocks.qualifies(cultist), false);
  assert.equal(BestiaryBlocks.qualifies(imp), false);
  assert.equal(BestiaryBlocks.qualifies(cambion), true);
  assert.equal(BestiaryBlocks.qualifies(barbedDevil), false);

  assert.deepEqual(plain(BestiaryBlocks.resolveMini(cultist)), { model: 'cultist' });
  assert.deepEqual(plain(BestiaryBlocks.resolveMini(imp)), { model: 'imp' });
  assert.deepEqual(plain(BestiaryBlocks.resolveMini(cambion)), { model: 'cambion' });
  assert.deepEqual(plain(BestiaryBlocks.resolveMini(barbedDevil)), { model: 'barbed-devil' });

  for (const m of [cultist, imp, cambion, barbedDevil]) {
    const sheet = makeSheet(m);
    assert.ok(sheet.name);
  }

  const cambionSheet = makeSheet(cambion, { combatSheet: { temp: true, monsterId: cambion.id } });
  assert.ok(cambionSheet.block.attacks.some(a => a.name === 'Fire Ray'));
  const spellIds = cambionSheet.block.spellcasting.spells.map(s => s.id);
  for (const id of ['plane-shift', 'alter-self', 'command', 'detectmagic']) {
    assert.ok(spellIds.includes(id), `Falta conjuro ${id} en Cambion`);
  }
});
