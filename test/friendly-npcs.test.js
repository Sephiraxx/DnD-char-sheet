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
