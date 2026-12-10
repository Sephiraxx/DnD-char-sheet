const test = require('node:test');
const assert = require('node:assert/strict');
const { load, LOGIC } = require('./load');
const UI = require('../homebrew-enemy-ui');
const BoardCore = require('../board-core');

test('miniatures are ordered by race, aliases and type, including newly registered groups', () => {
  const { CreatureMiniatures: C } = load(LOGIC);
  const injected = {
    ...C,
    options: { ...C.options, 'test-fiend': 'Infernal de prueba', 'test-giant': 'Gigante de prueba' },
    groups: { ...C.groups, 'Infernales futuros': ['test-fiend'], 'Gigantes futuros': ['test-giant'] },
  };
  const enemy = { name: 'Skeleton', race: { id: 'orc-VGM', name: 'Orco', english: 'Orc' }, type: 'Infernal' };
  const groups = UI.miniGroups(injected, enemy);
  assert.equal(groups.first[0].tiles[0].label, 'Figura de la raza');
  assert.equal(groups.first[1].label, 'Sugeridas');
  assert.deepEqual(
    groups.first[1].tiles.map(t => t.id),
    ['skeleton', 'orc'],
  );
  assert.equal(groups.first.find(g => g.label === 'Infernales futuros').tiles[0].id, 'test-fiend');
  assert.equal(groups.all.find(g => g.label === 'Gigantes futuros').tiles[0].id, 'test-giant');
  const ids = [...groups.first, ...groups.all].flatMap(g => g.tiles.map(t => t.id)).filter(Boolean);
  assert.equal(ids.length, Object.keys(injected.options).length);
  assert.deepEqual(new Set(ids), new Set(Object.keys(injected.options)));
  const giant = UI.miniGroups(injected, { ...enemy, type: 'gigante' });
  assert.ok(giant.first.some(g => g.label === 'Gigantes futuros'));
  const byEnglish = UI.miniGroups(injected, { name: '', type: 'dragón' }, 'adult red dragon');
  assert.equal(byEnglish.first[0].tiles[0].id, 'dragon-red');
  assert.equal(UI.defaultForm(C, 'dragon-red', 'Enorme'), 'adult');
  assert.equal(UI.defaultForm(C, 'rat', 'Pequeño'), 'giant');
});

test('automatic bonuses use challenge proficiency and the chosen ability', () => {
  assert.equal(UI.proficiency(0.125), 2);
  assert.equal(UI.toHit(4, 8), 1);
  assert.equal(UI.toHit(5, 18), 7);
  assert.equal(UI.dc(9, 16), 15);
});

test('a damage type follows the last defense chip clicked', () => {
  const original = {
    resist: ['fire', 'slashing'],
    immune: [],
    vulnerable: ['cold'],
    conditions: ['cegado'],
    magicBypass: true,
  };
  const changed = UI.toggleDefense(original, 'immune', 'fire');
  assert.deepEqual(changed, { ...original, resist: ['slashing'], immune: ['fire'] });
  assert.deepEqual(UI.toggleDefense(changed, 'immune', 'fire'), { ...changed, immune: [] });
  assert.deepEqual(UI.toggleDefense(changed, 'vulnerable', 'fire').vulnerable, ['cold', 'fire']);
  assert.deepEqual(original.resist, ['fire', 'slashing']);
});

test('structured builder data survives cleaning, making a block and validating an enemy sheet', () => {
  const { Homebrew: H, FriendlyNPC: NPC, Rules, CampaignData, Defenses } = load([...LOGIC, 'friendly-npcs.js']);
  const spell = H.clean('spell', {
    name: 'Ascua del chamán',
    level: 0,
    school: 'Evocación',
    time: 'Acción',
    rangeFeet: 60,
    duration: 'Instantáneo',
    text: 'Una llama.',
    fx: 'fire-bolt',
  });
  const data = {
    name: 'Chamán de ceniza',
    race: CampaignData.races.find(r => r.english === 'Orc').id,
    type: 'infernal',
    size: 'Grande',
    cr: 5,
    align: 'caótico malvado',
    ac: 14,
    acNote: 'armadura natural',
    hp: 45,
    hd: '7d8+14',
    movement: { walk: 30, fly: 40, hover: true },
    ab: [18, 16, 14, 10, 16, 10],
    saveBonuses: { con: 5 },
    skillBonuses: { perception: 7 },
    senses: 'visión en la oscuridad 60 pies',
    lang: 'orco',
    mini: { model: 'dragon-red', form: 'adult' },
    multiattack: 2,
    attacks: [
      {
        name: 'Garras',
        kind: 'melee',
        atk: UI.toHit(5, 18),
        reach: 10,
        dmg: [['1d8+4', 'cortante']],
        magical: true,
        slot: 'action',
      },
    ],
    saveActions: [
      {
        name: 'Aliento de ceniza',
        ability: 'dex',
        dc: UI.dc(5, 16),
        dmg: [['3d6', 'fuego']],
        onSave: 'half',
        area: { kind: 'cone', feet: 15, width: 0, height: 0, self: true },
        fx: 'burning-hands',
        recharge: '5-6',
        slot: 'action',
      },
    ],
    spellcasting: {
      ability: 'wis',
      dc: UI.dc(5, 16),
      attack: UI.toHit(5, 16),
      casterLevel: 3,
      slots: [2, 0, 0, 0, 0, 0, 0, 0, 0],
      spells: [
        { id: 'fire-bolt', use: 'will' },
        { id: 'magic-missile', use: 'slot' },
        { id: spell.id, use: 'will' },
      ],
    },
    traits: [['Olfato', 'Huele el humo.']],
    bonus: [['Paso veloz', 'Se mueve 10 pies.']],
    reactions: [['Protegerse', 'Se cubre.']],
    legendary: [['Rugido', 'Hace temblar el suelo.']],
    defenses: {
      resist: ['fire', 'slashing'],
      immune: ['poison'],
      vulnerable: ['cold'],
      conditions: ['envenenado'],
      magicBypass: true,
    },
  };
  const cleaned = H.clean('creature', data);
  assert.ok(H.hasCreatureBlock(cleaned));
  const block = H.blockFor(cleaned);
  const sheet = Rules.validate(NPC.fromBlock(block, { name: 'Chamán 1', homebrew: { spell: [spell] } }));
  assert.equal(sheet.name, 'Chamán 1');
  assert.equal(sheet.block.templateId, cleaned.id);
  assert.equal(sheet.block.attacks[0].atk, 7);
  assert.equal(sheet.block.saveActions[0].fx, 'burning-hands');
  assert.equal(sheet.block.saveActions[0].area.kind, 'cone');
  assert.equal(sheet.block.legendary[0][0], 'Rugido');
  assert.equal(sheet.block.speed.hover, true);
  assert.equal(sheet.block.saves.con, 5);
  assert.equal(sheet.block.spellcasting.spells[1].use, 'slot');
  assert.ok(Rules.allSpells(sheet).some(s => s.id === spell.id));
  assert.equal(Defenses.apply(sheet, [{ type: 'fire', amount: 13 }]).total, 6);
  const token = BoardCore.characterTokenSpec({ id: 'sheet', name: sheet.name, data: sheet }, { x: 3, y: 4 });
  assert.equal(token.size, 2);
  assert.equal(token.creature_model, 'dragon-red');
  assert.equal(token.model_form, 'adult');
  assert.throws(() => H.clean('creature', { ...data, mini: { model: 'dragon-red', form: 'giant' } }), /forma/);
  const old = H.clean('creature', { name: 'Viejo', size: 'Mediano', type: 'bestia', cr: 1, ac: 12, hp: 9 });
  assert.equal(H.hasCreatureBlock(old), false);
});

test('sheetFor passes friendly option through to produce an ally or enemy stat-block sheet', () => {
  const { fixture } = require('./load');
  const g = load([...LOGIC, 'friendly-npcs.js', 'homebrew-enemy-ui.js']);
  g.Cloud = { cleanSettings: settings => ({ sources: settings?.sources || ['PHB'] }) };
  const creature = fixture('stat-block-creature.json');
  const campaign = { id: 'camp-1', settings: { sources: ['PHB'] } };

  const ally = g.HomebrewEnemyUI.sheetFor(creature, campaign, { name: 'Capitán del río', friendly: true });
  assert.equal(ally.friendlyNpc, true);
  assert.equal(ally.enemyNpc, undefined);
  assert.equal(ally.name, 'Capitán del río');
  assert.ok(ally.block);
  assert.equal(ally.block.attacks[0].name, 'Garra');

  const enemy = g.HomebrewEnemyUI.sheetFor(creature, campaign, { name: 'Corsario' });
  assert.equal(enemy.enemyNpc, true);
  assert.equal(enemy.friendlyNpc, undefined);
});
