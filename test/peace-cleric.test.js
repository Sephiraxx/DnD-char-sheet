const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { load } = require('./load');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function peaceCleric(g, level = 9, extra = {}) {
  const s = g.Rules.validate({
    ...g.Rules.initial(),
    classId: 'cleric',
    classSubclass: 'cleric-peace-domain',
    level,
    abilities: { str: 10, dex: 12, con: 14, int: 10, wis: 18, cha: 10 },
    hpBase: 8 + (level - 1) * 5,
    slotsSpent: Array(9).fill(0),
    ...extra,
  });
  s.hp = g.Rules.stats(s).maxHP;
  return s;
}

function setupRollUI(g, s, { linked = true, monsters = [], allies = [] } = {}) {
  const sent = [];
  const rolled = [];
  Object.assign(g, {
    FormData,
    R: g.Rules,
    state: s,
    esc: String,
    sign: n => (n >= 0 ? '+' + n : String(n)),
    toast() {},
    commit: (label, fn) => fn(g.state),
    roll: (sides, count = 1) => Array(count).fill(2),
    spellById: id => g.Rules.allSpells(g.state).find(sp => sp.id === id),
    TableUI: {
      link: () => (linked ? { campaignId: 'c1', characterId: 'pc-peace' } : null),
      targets: () => ({ selfId: 'pc-peace', monsters, allies }),
      preferredTarget: list => list[0]?.id || '',
      statusLabel: st => st,
      sendTo: async (targetId, kind, payload) => sent.push({ targetId, kind, payload }),
      shareRoll: async payload => {
        rolled.push(payload);
        return null;
      },
      resolveTarget: async () => ({ hit: true, name: 'Objetivo' }),
      damageTarget: async (id, amount, label, details) => ({ name: 'Objetivo', status: 'herido', amount, details }),
      showEnemyAC: () => false,
    },
  });
  vm.runInContext(read('rolls-ui.js'), g);
  return { RollUI: vm.runInContext('RollUI', g), sent, rolled };
}

test('Peace Domain grants all 10 domain spells prepared by level and Implement of Peace skill choice', () => {
  const g = load();
  const s1 = peaceCleric(g, 1);
  assert.deepEqual([...g.Classes.granted(s1).prepared], ['heroism', 'sanctuary']);

  const s9 = peaceCleric(g, 9);
  assert.deepEqual(
    [...g.Classes.granted(s9).prepared],
    [
      'heroism',
      'sanctuary',
      'aid',
      'warding-bond',
      'beacon-of-hope',
      'sending',
      'aura-of-purity',
      'otilukes-resilient-sphere',
      'greater-restoration',
      'rarys-telepathic-bond',
    ],
  );

  // Implement of Peace: choice from insight, performance, or persuasion.
  const plan = g.Grants.plans(s1).find(p => p.source.id === 'cleric-peace-domain');
  assert.ok(plan);
  assert.equal(plan.proficiencies.groups.length, 1);
  assert.deepEqual([...plan.proficiencies.groups[0].from], ['skill:insight', 'skill:performance', 'skill:persuasion']);
  g.Grants.configure(s1, plan.source.key, {
    proficiencies: { [plan.proficiencies.groups[0].id]: ['skill:persuasion'] },
  });
  assert.ok(g.Grants.proficiencies(s1, 'skill').includes('persuasion'));
});

test('Emboldening Bond: PB uses per long rest, 10min state, +1d4 once per turn on attacks/checks/saves/death', () => {
  const g = load();
  const s = peaceCleric(g, 5);
  const bondRes = g.Classes.resources(s).find(r => r.name.includes('Vínculo alentador'));
  assert.ok(bondRes);
  assert.equal(bondRes.max, 3);
  assert.equal(bondRes.reset, 'long');

  // Activate Emboldening Bond state and check once-per-turn tracking (passing Rules.validate).
  g.SubclassFX.startState(s, 'cleric-peace-domain:Emboldening Bond');
  assert.equal(g.Effects.emboldeningBondActive(s), true);
  g.Combat.start(s);
  assert.equal(g.Effects.emboldeningBondAvailable(s), true);

  const { RollUI } = setupRollUI(g, s);
  const fd = new FormData();
  fd.set('bondDie', '1');
  const bonus = RollUI.readBonus(fd, s, () => 4);
  assert.equal(bonus.total, 4);
  assert.match(bonus.text, /Vínculo/);
  RollUI.spendBonus(s, bonus.ids);
  assert.equal(g.Effects.emboldeningBondAvailable(s), false);
  assert.ok(g.Rules.validate(s), 'fxOnce stays a valid integer');

  // Off-turn (reaction / enemy turn) gets a separate turn slot; next own turn refreshes it.
  g.Combat.end(s);
  assert.equal(g.Effects.emboldeningBondAvailable(s), true);
  const fd2 = new FormData();
  fd2.set('bondDie', '1');
  fd2.set('bondOwn', '3');
  const offBonus = RollUI.readBonus(fd2, s);
  assert.equal(offBonus.total, 3);
  RollUI.spendBonus(s, offBonus.ids);
  assert.equal(g.Effects.emboldeningBondAvailable(s), false);
  g.Combat.start(s);
  assert.equal(g.Effects.emboldeningBondAvailable(s), true);

  // Also works for an ally receiving the effect from the cleric.
  const ally = peaceCleric(g, 5, { classId: 'fighter', classSubclass: '' });
  g.Effects.applySpellEffect(
    ally,
    { id: 'emboldening-bond', name: 'Vínculo alentador' },
    { from: 'dm', link: 'c:emboldening-bond', rounds: 100 },
  );
  assert.equal(g.Effects.emboldeningBondActive(ally), true);
  assert.equal(g.Effects.emboldeningBondAvailable(ally), true);

  // Level 17 Expansive Bond updates Emboldening Bond state description to 60 ft.
  const s17 = peaceCleric(g, 17);
  g.SubclassFX.startState(s17, 'cleric-peace-domain:Emboldening Bond');
  assert.match(g.SubclassFX.states(s17)[0].text, /60 pies/);
});

test('Balm of Peace uses 2d6 + WIS (total minimum 1) and counts as disengaged on board', () => {
  const g = load();
  const lowWis = peaceCleric(g, 2, { abilities: { str: 10, dex: 10, con: 14, int: 10, wis: 10, cha: 10 } });
  const balm = g.SubclassFX.find(lowWis, 'sfx:cleric-peace-domain-channel-divinity-balm-of-peace');
  assert.ok(balm);
  assert.equal(balm.u.roll.flat(balm.x), 0);
  assert.equal(balm.u.roll.min, 1);

  const highWis = peaceCleric(g, 2); // WIS 18 -> +4
  const balmHigh = g.SubclassFX.find(highWis, 'sfx:cleric-peace-domain-channel-divinity-balm-of-peace');
  assert.equal(balmHigh.u.roll.flat(balmHigh.x), 4);
  assert.equal(balmHigh.u.roll.min, 1);

  // BoardPlayer disengaged check recognizes Bálsamo de paz.
  assert.match(read('board-player.js'), /Destrab\|Bálsamo de paz/);
});

test('Potent Spellcasting adds WIS to cleric cantrips on both sheet and board resolveBoardCast', async () => {
  const g = load();
  const s = peaceCleric(g, 8);
  const sf = g.Catalog.spells.find(sp => sp.id === 'sacred-flame');
  const { RollUI, rolled } = setupRollUI(g, s);
  const sheetBonus = g.SubclassFX.spellBonus(s, sf, { classId: 'cleric' });
  assert.equal(sheetBonus[0].value, 4);

  const res = await RollUI.resolveBoardCast(sf, 0, {
    placement: { hits: [{ combatant: 'm1', name: 'Goblin', token: 't1' }] },
    form: new FormData(),
  });
  // Level 8 Sacred Flame = 2d8 (stub roll 2+2 = 4) + WIS (+4) = 8.
  assert.equal(res.total, 8);
  assert.equal(rolled.at(-1).total, 8);
});

test('Aid raises max and current HP by 5 per slot above 1st, does not stack, and clamps on end', () => {
  const g = load();
  const s = peaceCleric(g, 5);
  const baseMax = g.Rules.stats(s).maxHP;
  s.hp = baseMax - 3;
  const aid = g.Catalog.spells.find(sp => sp.id === 'aid');

  g.Effects.applySpellEffect(s, aid, { slot: 3 }); // +10 max and current HP
  assert.equal(g.Rules.stats(s).maxHP, baseMax + 10);
  assert.equal(s.hp, baseMax + 7);
  assert.ok(g.Rules.validate(s));

  // Casting weaker Aid (2nd level) does not reduce or stack; casting 5th level raises by +10 more (total +20).
  g.Effects.applySpellEffect(s, aid, { slot: 2 });
  assert.equal(g.Rules.stats(s).maxHP, baseMax + 10);
  g.Effects.applySpellEffect(s, aid, { slot: 5 });
  assert.equal(g.Rules.stats(s).maxHP, baseMax + 20);
  assert.equal(s.hp, baseMax + 17);

  // Removing Aid clamps HP back to new maxHP.
  g.Effects.remove(s, x => x.spell === 'aid');
  assert.equal(g.Rules.stats(s).maxHP, baseMax);
  assert.equal(s.hp, baseMax);
  assert.ok(g.Rules.validate(s));
});

test('Heroism grants frightened immunity and temp HP at turn start, clearing temp HP on end', () => {
  const g = load();
  const s = peaceCleric(g, 5);
  const hero = g.Catalog.spells.find(sp => sp.id === 'heroism');
  s.concentration = 'heroism';
  g.Combat.condition(s, 'Asustado', true);
  assert.ok(s.conditions.includes('Asustado'));

  g.Effects.applySpellEffect(s, hero, { tempMod: 4 });
  assert.equal(s.conditions.includes('Asustado'), false);
  assert.equal(g.Defenses.conditionImmune(s, 'Asustado'), true);
  assert.equal(g.Combat.condition(s, 'Asustado', true), false);

  const notes = g.Combat.start(s);
  assert.equal(s.temp, 4);
  assert.ok(notes.some(n => /Heroísmo/.test(n)));

  g.Combat.endConcentration(s);
  assert.equal(s.temp, 0);
  assert.equal(g.Defenses.conditionImmune(s, 'Asustado'), false);
});

test('Warding Bond gives +1 AC, +1 saves, resistance to all damage, forwards caster damage and ends at 0 HP', () => {
  const g = load();
  const ally = peaceCleric(g, 5, { classId: 'fighter', classSubclass: '' });
  const baseAC = g.Rules.stats(ally).ac;
  const baseSave = g.Rules.saveBonus(ally, 'dex');
  const wb = g.Catalog.spells.find(sp => sp.id === 'warding-bond');

  g.Effects.applySpellEffect(ally, wb, { role: 'target', casterId: 'pc-peace', casterName: 'Clérigo' });
  assert.equal(g.Rules.stats(ally).ac, baseAC + 1);
  assert.equal(g.Rules.saveBonus(ally, 'dex'), baseSave + 1);
  assert.equal(g.Defenses.apply(ally, [{ amount: 15, type: 'fire' }]).total, 7);
  assert.equal(g.Defenses.apply(ally, [{ amount: 15, type: '' }]).total, 7);
  assert.deepEqual(JSON.parse(JSON.stringify(g.Effects.wardingBondDamage(ally, 7))), {
    casterId: 'pc-peace',
    casterName: 'Clérigo',
    amount: 7,
  });

  // Caster tracking effect ends automatically if caster drops to 0 HP.
  const caster = peaceCleric(g, 5);
  g.Effects.applySpellEffect(caster, wb, { role: 'caster', targetId: 'pc-ally', targetName: 'Guerrero' });
  assert.ok(g.Effects.wardingBondCaster(caster));
  g.Combat.takeDamage(caster, 999);
  assert.equal(g.Effects.wardingBondCaster(caster), undefined);
});

test('Beacon of Hope gives advantage on WIS and death saves and maximizes healing', async () => {
  const g = load();
  const s = peaceCleric(g, 5);
  const beacon = g.Catalog.spells.find(sp => sp.id === 'beacon-of-hope');
  s.concentration = 'beacon-of-hope';
  g.Effects.applySpellEffect(s, beacon);
  const { RollUI } = setupRollUI(g, s);

  assert.equal(RollUI.conditionMods(s, 'save', 'wis').mode, 'adv');
  assert.equal(RollUI.conditionMods(s, 'save', 'dex').mode, '');
  assert.equal(RollUI.conditionMods(s, 'death').mode, 'adv');

  // Cure Wounds cast at 1st level (1d8 + 4) is maximized to 8 + 4 = 12 (stub roll() returns 2!).
  const cure = g.Catalog.spells.find(sp => sp.id === 'cure');
  const res = await RollUI.resolveBoardCast(cure, 1, {
    placement: { hits: [{ character: 'pc-peace', name: 'Clérigo', token: 't1' }] },
    form: new FormData(),
  });
  assert.equal(res.total, 12);
});

test('Sanctuary, Aura of Purity, Otiluke, Greater Restoration, and Rary behave properly', () => {
  const g = load();
  const s = peaceCleric(g, 9);
  const { RollUI } = setupRollUI(g, s);

  // Sanctuary: no immediate save on cast, targetLimit 1, ends on offensive action.
  const sanc = g.Catalog.spells.find(sp => sp.id === 'sanctuary');
  assert.equal(RollUI.spellInfo(sanc, 1).save, '');
  assert.equal(RollUI.targetLimit(sanc, 1), 1);
  g.Effects.applySpellEffect(s, sanc, { dc: 16 });
  assert.ok(g.Effects.hasSpell(s, 'sanctuary'));
  assert.equal(g.Effects.endSanctuary(s), true);
  assert.equal(g.Effects.hasSpell(s, 'sanctuary'), undefined);

  // Aura of Purity: poison resistance, disease immunity, save advantage note; ends with concentration.
  const aura = g.Catalog.spells.find(sp => sp.id === 'aura-of-purity');
  s.concentration = 'aura-of-purity';
  g.Effects.applySpellEffect(s, aura);
  assert.equal(g.Defenses.apply(s, [{ amount: 10, type: 'poison' }]).total, 5);
  assert.equal(g.Defenses.conditionImmune(s, 'disease'), true);
  assert.ok(g.Defenses.of(s).advSaves.some(([, why]) => why === 'Aura de pureza'));
  g.Combat.endConcentration(s);
  assert.equal(g.Defenses.apply(s, [{ amount: 10, type: 'poison' }]).total, 10);

  // Otiluke's Resilient Sphere: single target (not Infinity), Dex save.
  const sphere = g.Catalog.spells.find(sp => sp.id === 'otilukes-resilient-sphere');
  assert.equal(RollUI.targetLimit(sphere, 4), 1);
  assert.equal(RollUI.spellInfo(sphere, 4).save, 'dex');

  // Greater Restoration: reduces exhaustion by 1 or clears Charmed/Petrified.
  s.exhaustion = 2;
  g.Combat.condition(s, 'Hechizado', true);
  g.Effects.applyGreaterRestoration(s, 'exhaustion');
  assert.equal(s.exhaustion, 1);
  g.Effects.applyGreaterRestoration(s, 'Hechizado');
  assert.equal(s.conditions.includes('Hechizado'), false);

  // Rary's Telepathic Bond: up to 8 willing creatures, ritual allowed, 1 hour (600 rounds).
  const rary = g.Catalog.spells.find(sp => sp.id === 'rarys-telepathic-bond');
  assert.equal(RollUI.targetLimit(rary, 5), 8);
  assert.equal(g.Classes.ritualAllowed(s, rary), true);
  assert.equal(g.Effects.spellRounds(rary, 5), 600);
});
