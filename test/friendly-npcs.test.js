const test = require('node:test');
const assert = require('node:assert/strict');
const { load, LOGIC, fixture } = require('./load');

const input = { name: 'Tizne', classId: 'wizard', level: 3, raceId: 'kobold-base-MPMM', campaignSources: ['PHB'] };

test('a friendly NPC starts with a usable sheet, equipment and prepared spells', () => {
  const g = load([...LOGIC, 'friendly-npcs.js', 'party-view.js']);
  const s = g.FriendlyNPC.create(input, ['magic-missile']);
  assert.equal(s.friendlyNpc, true);
  assert.equal(s.race, 'Kobold');
  assert.equal(s.miniature.race, 'kobold');
  assert.equal(s.miniature.outfit, 'robe');
  assert.equal(s.miniature.gear, 'staff');
  assert.equal(s.hp, g.Rules.stats(s).maxHP);
  assert.ok(s.inventory.some(item => g.Equipment.item(item.equipmentId)?.weapon));
  assert.equal(g.PartyView.summarize(s).friendlyNpc, true);
  assert.equal(g.PartyView.summarize(s).miniature.gear, 'staff');
  const spell = g.Rules.allSpells(s).find(sp => sp.id === 'magic-missile');
  assert.ok(g.Classes.usable(s).includes(spell.id));
  g.Combat.cast(s, spell, 1);
  assert.equal(s.slotsSpent[0], 1);
  assert.throws(() => g.FriendlyNPC.create({ ...input, level: 1 }, ['fireball']), /Revisá los conjuros/);
  const fighter = g.FriendlyNPC.create({ ...input, classId: 'fighter', raceId: 'dwarf-mountain-PHB', enemy: true }, []);
  assert.equal(fighter.enemyNpc, true);
  assert.equal(fighter.abilities.str, 17);
  assert.equal(fighter.abilities.con, 16);
  assert.equal(fighter.miniature.race, 'dwarf');
  assert.equal(fighter.miniature.outfit, 'armor');
  assert.equal(fighter.miniature.gear, 'sword');
  assert.equal(fighter.miniature.offhand, 'shield');
});

test('a DM control URL selects only its NPC and preserves the active player sheet', () => {
  const g = load([...LOGIC, 'friendly-npcs.js']);
  g.URLSearchParams = URLSearchParams;
  const pcs = g.CharacterStorage;
  const pc = pcs.add(fixture('wizard-3.json'));
  pcs.activate(pc);
  const npc = pcs.add(g.FriendlyNPC.create(input, []));
  g.location.search = '?aliado=' + npc;
  assert.equal(pcs.activeKey(), 'dnd-character-' + npc);
  assert.equal(g.localStorage.getItem('dnd-party-active-v1'), pc);
  g.location.search = '?aliado=' + pc;
  assert.equal(pcs.activeKey(), null);
  g.location.search = '';
  assert.equal(pcs.activeKey(), 'dnd-character-' + pc);
});

test('without ?aliado, the active sheet is never a PNJ copy and PNJ copies stay out of the own list', () => {
  const g = load([...LOGIC, 'friendly-npcs.js']);
  g.URLSearchParams = URLSearchParams;
  const pcs = g.CharacterStorage;
  const npc = pcs.add(g.FriendlyNPC.create(input, []));
  const enemy = pcs.add(g.FriendlyNPC.create({ ...input, enemy: true }, []));
  assert.equal(pcs.activeKey(), null);
  g.localStorage.setItem('dnd-party-active-v1', npc);
  assert.equal(pcs.activeKey(), null);
  const pc = pcs.add(fixture('wizard-3.json'));
  assert.equal(pcs.activeKey(), 'dnd-character-' + pc);
  assert.deepEqual([...pcs.list().map(x => x.id)], [npc, enemy, pc]);
  assert.deepEqual([...pcs.ownList().map(x => x.id)], [pc]);
  g.location.search = '?aliado=' + enemy;
  assert.equal(pcs.activeKey(), 'dnd-character-' + enemy);
  g.location.search = '';
  // Borrar la única ficha propia no deja abierta una copia de PNJ.
  g.localStorage.setItem('dnd-party-active-v1', pc);
  pcs.removeActive();
  assert.equal(g.localStorage.getItem('dnd-party-active-v1'), null);
  assert.equal(pcs.activeKey(), null);
  assert.deepEqual([...pcs.list().map(x => x.id)], [npc, enemy]);
});

test('a PNJ shares its creature choice, while character figures keep their own board appearance', () => {
  const g = load([...LOGIC, 'friendly-npcs.js', 'party-view.js', 'board-core.js']);
  const choice = { model: 'dragon-red', form: 'adult' };
  const s = g.FriendlyNPC.create({ ...input, creatureModel: choice }, []);
  const saved = g.Rules.validate(structuredClone(s));
  const summary = g.PartyView.summarize(saved);
  assert.deepEqual(structuredClone(saved.creatureModel), choice);
  assert.deepEqual(structuredClone(g.PartyView.rowSummary({ summary }).creatureModel), choice);
  const row = { id: 'pnj', name: 'Tizne', data: { ...saved, friendlyNpc: false, enemyNpc: true } };
  const spot = { x: 4, y: 5 };
  const figureAlly = g.BoardCore.characterTokenSpec(
    { id: 'ally-fig', name: 'Tizne', data: { ...saved, creatureModel: null } },
    spot,
  );
  assert.equal(figureAlly.kind, 'pc');
  assert.equal(figureAlly.hidden, false);
  assert.equal(Object.hasOwn(figureAlly, 'creature_model'), false);
  assert.equal(Object.hasOwn(figureAlly, 'model_form'), false);
  assert.equal(Object.hasOwn(figureAlly, 'size'), false);
  const spec = () => g.BoardCore.characterTokenSpec(row, spot);
  assert.equal(spec().kind, 'monster');
  assert.equal(spec().hidden, true);
  assert.equal(spec().creature_model, 'dragon-red');
  assert.equal(spec().model_form, 'adult');
  assert.equal(spec().size, 3);
  const ally = g.BoardCore.characterTokenSpec({ ...row, data: saved }, spot);
  assert.equal(ally.kind, 'npc');
  assert.equal(ally.hidden, false);
  assert.equal(ally.creature_model, 'dragon-red');
  assert.equal(ally.model_form, 'adult');
  assert.equal(ally.size, 3);
  delete row.data.creatureModel;
  row.data.block = { size: 'Gargantuesco', mini: { model: 'dragon-red' } };
  assert.equal(spec().creature_model, 'dragon-red');
  assert.equal(spec().model_form, 'ancient');
  assert.equal(spec().size, 4);
  row.data.block = { size: 'Mediano', mini: { model: 'bear', form: 'black' } };
  assert.equal(spec().creature_model, 'bear');
  assert.equal(spec().model_form, 'black');
  assert.equal(spec().size, 1);
  delete row.data.block;
  assert.equal(spec().kind, 'monster');
  assert.equal(Object.hasOwn(spec(), 'creature_model'), false);
  assert.equal(Object.hasOwn(spec(), 'model_form'), false);
  delete row.data.miniature;
  assert.equal(g.PartyView.boardSummary(row).miniature.gear, 'staff');
  const publicOldAlly = g.PartyView.summarize({ ...saved, miniature: null, creatureModel: null });
  assert.equal(g.PartyView.boardSummary({ summary: publicOldAlly }).miniature.race, 'kobold');
  assert.equal(g.PartyView.boardSummary({ summary: { ...publicOldAlly, friendlyNpc: false } }).miniature, null);
});

test('fromBlock with friendly creates an ally sheet with identical stats and no enemyNpc', () => {
  const g = load([...LOGIC, 'friendly-npcs.js', 'party-view.js', 'board-core.js']);
  const block = g.Homebrew.blockFor(fixture('stat-block-creature.json'));
  const enemy = g.FriendlyNPC.fromBlock(block, { name: 'Capitán' });
  const ally = g.FriendlyNPC.fromBlock(block, { name: 'Capitán', friendly: true });
  assert.equal(enemy.enemyNpc, true);
  assert.equal(enemy.friendlyNpc, undefined);
  assert.equal(ally.friendlyNpc, true);
  assert.equal(ally.enemyNpc, undefined);
  assert.equal(ally.hp, enemy.hp);
  assert.deepEqual(structuredClone(g.Rules.stats(ally)), structuredClone(g.Rules.stats(enemy)));
  assert.deepEqual(structuredClone(ally.block), structuredClone(enemy.block));
  const summary = g.PartyView.summarize(ally);
  assert.equal(summary.friendlyNpc, true);
  assert.equal(summary.ac, g.PartyView.summarize(enemy).ac);
  const spec = g.BoardCore.characterTokenSpec({ id: 'ally-1', name: ally.name, data: ally }, { x: 2, y: 3 });
  assert.notEqual(spec.kind, 'monster');
  assert.equal(spec.hidden, false);
});
