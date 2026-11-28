const test = require('node:test');
const assert = require('node:assert/strict');
const { load, fixture } = require('./load');
const g = load();
const wizard = () => g.Rules.validate(fixture('wizard-3.json'));
const scores = (a1 = 'dex', a2 = a1) => ({ kind: 'scores', a1, a2 });
const feat = id => ({ kind: 'feat', feat: id, reviewed: true });
function level4(choice = feat('alert'), picks = {}) {
  const s = g.Classes.levelUp(wizard(), { ...choice, asi: choice.kind, hpMethod: 'fixed' });
  if (choice.kind === 'feat') g.FeatFX.onGain(s, choice.feat, picks);
  return s;
}
const slot = s => g.ASI.slots(s)[0];
const swap = (s, choice, picks, old) => g.ASI.plan(s, slot(s), choice, picks, old).next;

test('level-up records scores and feats without changing existing character loading', () => {
  assert.equal(wizard().progression.asiPicks, undefined);
  const s = level4();
  assert.deepEqual(JSON.parse(JSON.stringify(s.progression.asiPicks)), [
    { classId: 'wizard', classLevel: 4, kind: 'feat', feat: 'alert' },
  ]);
  const t = level4(scores('dex', 'int'));
  assert.equal(t.progression.asiPicks[0].a2, 'int');
  assert.equal(t.abilities.dex, wizard().abilities.dex + 1);
});

test('all four swap directions record the result and leave the source untouched', () => {
  const original = level4(),
    before = JSON.stringify(original);
  let s = swap(original, feat('tough'));
  assert.equal(JSON.stringify(original), before);
  assert.ok(!s.progression.learnedFeats.includes('alert'));
  assert.ok(s.progression.learnedFeats.includes('tough'));
  assert.equal(g.Rules.stats(s).maxHP, g.Rules.stats(original).maxHP + 8);
  s = swap(s, scores());
  assert.equal(s.abilities.dex, original.abilities.dex + 2);
  assert.ok(!s.progression.learnedFeats.includes('tough'));
  s = swap(s, feat('alert'));
  assert.equal(s.abilities.dex, original.abilities.dex);
  s = swap(s, scores('int'));
  s = swap(s, scores('dex', 'wis'));
  assert.equal(s.abilities.int, original.abilities.int);
  assert.equal(s.abilities.dex, original.abilities.dex + 1);
  assert.equal(s.abilities.wis, original.abilities.wis + 1);
  assert.equal(s.progression.asiPicks.length, 1);
  assert.match(s.levelHistory.at(-1).note, /Cambio de mejora en nivel 4.*→/);
});

test('feat removal reverses ability, skill, expertise, choices, grant choices and feature', () => {
  const base = wizard(),
    free = g.Rules.skills.find(([k]) => !base.proficiencies.includes(k))[0];
  const s = level4(feat('skill-expert'), { ability: 'int', skills: [free], expertise: [free] });
  s.grantChoices = { 'feat:skill-expert': { proficiencies: {} } };
  const result = g.ASI.plan(s, slot(s), feat('alert'));
  const n = result.next;
  assert.equal(n.abilities.int, base.abilities.int);
  assert.ok(!n.proficiencies.includes(free));
  assert.ok(!n.expertise.includes(free));
  assert.equal(n.progression.featChoices['skill-expert'], undefined);
  assert.equal(n.grantChoices['feat:skill-expert'], undefined);
  assert.ok(!n.features.some(f => f.name === g.Catalog.feats.find(f => f.id === 'skill-expert').name));
  assert.ok(result.changes.some(x => /Habilidades:.*−/.test(x)));
  assert.ok(result.changes.some(x => /Pericias:.*−/.test(x)));
});

test('shared removal reverses fixed boosts and respects the actual capped increase', () => {
  const s = level4(feat('durable'));
  assert.equal(swap(s, feat('alert')).abilities.con, wizard().abilities.con);
  const t = wizard();
  t.abilities.str = 20;
  t.progression.learnedFeats.push('heavily-armored');
  t.progression.bonusFeats = ['heavily-armored'];
  g.FeatFX.onGain(t, 'heavily-armored');
  t.features.push({ name: g.Catalog.feats.find(f => f.id === 'heavily-armored').name, text: 'Dote: adicional' });
  g.FeatFX.onRemove(t, 'heavily-armored', true);
  assert.equal(t.abilities.str, 20);
  assert.equal(t.progression.bonusFeats, undefined);
  assert.ok(!t.features.some(f => /^Dote: adicional/.test(f.text)));
});

test('legacy removal retains the existing feat undo behavior', () => {
  const s = level4(feat('skill-expert'), { ability: 'int', skills: ['athletics'], expertise: ['athletics'] });
  delete s.progression.featChoices['skill-expert'].gains;
  delete s.progression.asiPicks;
  const n = swap(s, scores('dex'));
  assert.equal(n.abilities.int, wizard().abilities.int);
  assert.ok(!n.proficiencies.includes('athletics'));
  assert.ok(!n.expertise.includes('athletics'));
});

test('20 cap, lower bound, missing old points and reached slots are enforced atomically', () => {
  const s = level4();
  s.abilities.dex = 19;
  assert.throws(() => swap(s, scores()), /20/);
  const t = level4(scores());
  t.abilities.dex = 9;
  t.raceId = '';
  assert.throws(() => swap(t, feat('alert')), /debajo de 8/);
  delete t.progression.asiPicks;
  assert.throws(() => swap(t, feat('alert')), /puntos originales/);
  assert.throws(() => g.ASI.plan(s, { classId: 'wizard', classLevel: 8 }, scores()), /nivel de clase/);
  assert.equal(s.abilities.dex, 19);
});

test('known racial and background increases protect the score floor', () => {
  const s = level4(scores('str'));
  s.raceId = 'dragonborn-base-PHB';
  s.abilities.str = 11;
  assert.equal(g.ASI.floors(s).str, 10);
  assert.throws(() => swap(s, feat('alert')), /debajo de 10/);
  delete s.progression.asiPicks;
  assert.throws(() => swap(s, feat('alert'), {}, { a1: 'str', a2: 'str' }), /debajo de 10/);
});

test('unrecorded slots exclude bonus and origin feats, reserve records and become recorded', () => {
  const s = level4();
  s.level = 12;
  delete s.progression.asiPicks;
  s.progression.learnedFeats.push('tough');
  s.progression.bonusFeats = ['tough'];
  s.raceId = 'human-variant-PHB';
  s.grantChoices = { 'race:human-variant-PHB': { feats: ['lucky'] } };
  s.progression.learnedFeats.push('lucky');
  const slots = g.ASI.slots(s);
  assert.equal(slots.length, 3);
  assert.equal(slots[0].feat, 'alert');
  assert.equal(slots[1].kind, 'scores');
  assert.match(g.ASI.label(slots[1]), /sin registro/);
  const n = g.ASI.plan(s, slots[1], feat('mobile'), {}, { a1: 'dex', a2: 'dex' }).next;
  assert.equal(g.ASI.slots(n)[0].feat, 'alert');
  assert.equal(g.ASI.slots(n)[1].feat, 'mobile');
  assert.equal(g.ASI.slots(n)[1].recorded, true);
  assert.ok(n.progression.learnedFeats.includes('tough'));
});

test('duplicate feats, book availability and picks use the same checks as level-up', () => {
  const s = level4();
  s.progression.learnedFeats.push('tough');
  s.progression.bonusFeats = ['tough'];
  assert.throws(() => swap(s, feat('tough')), /Ya tenés/);
  assert.throws(() => swap(s, feat('resilient')), /característica/);
  assert.throws(() => swap(s, { kind: 'feat', feat: 'mobile' }), /requisitos/);
  const n = swap(s, feat('resilient'), { ability: 'wis' });
  assert.equal(n.abilities.wis, s.abilities.wis + 1);
});

test('a catalog-repeatable feat can be chosen again and each slot removes its own increase', () => {
  const h = load(),
    f = h.Catalog.feats.find(f => f.id === 'resilient');
  f.repeatable = true;
  let s = h.Rules.validate(fixture('wizard-3.json'));
  const original = structuredClone(s.abilities);
  s = h.Classes.levelUp(s, { hpMethod: 'fixed', asi: 'feat', feat: 'resilient', reviewed: true });
  h.FeatFX.onGain(s, 'resilient', { ability: 'wis' });
  for (let level = 5; level <= 8; level++)
    s = h.Classes.levelUp(s, { hpMethod: 'fixed', asi: 'feat', feat: 'resilient', reviewed: true });
  h.FeatFX.onGain(s, 'resilient', { ability: 'cha' });
  const first = h.ASI.slots(s)[0];
  s = h.ASI.plan(s, first, feat('alert')).next;
  assert.equal(s.abilities.wis, original.wis);
  assert.equal(s.abilities.cha, original.cha + 1);
  assert.equal(s.progression.featChoices.resilient.ability, 'cha');
  assert.equal(s.progression.learnedFeats.filter(x => x === 'resilient').length, 1);
  s = h.ASI.plan(s, first, feat('resilient'), { ability: 'int' }).next;
  assert.equal(s.progression.learnedFeats.filter(x => x === 'resilient').length, 2);
  assert.equal(s.abilities.int, original.int + 1);
});

test('spell grants are removed from their source; manually learned spells are named for review', () => {
  const s = level4(feat('fey-touched'), { ability: 'int' });
  if (!s.known.includes('misty-step')) s.known.push('misty-step');
  const result = g.ASI.plan(s, slot(s), feat('alert'));
  assert.ok(result.next.known.includes('misty-step'));
  assert.ok(result.warnings.some(x => /conjuros.*Paso brumoso/i.test(x)));
});

test('multiclass slots follow class levels, including fighter 6/14 and rogue 10', () => {
  const s = wizard();
  s.level = 4;
  s.multiclass = [{ classId: 'fighter', level: 14, subclass: 'fighter-champion' }];
  assert.deepEqual(
    Array.from(g.ASI.slots(s), p => `${p.classId}:${p.classLevel}`),
    ['wizard:4', 'fighter:4', 'fighter:6', 'fighter:8', 'fighter:12', 'fighter:14'],
  );
  s.multiclass = [{ classId: 'rogue', level: 10, subclass: 'rogue-thief' }];
  assert.ok(g.ASI.slots(s).some(p => p.classId === 'rogue' && p.classLevel === 10));
  s.level = 3;
  s.multiclass = [{ classId: 'fighter', level: 3, subclass: 'fighter-champion' }];
  const n = g.Classes.levelUpSecondary(s, {
    classId: 'fighter',
    hpMethod: 'fixed',
    asi: 'scores',
    a1: 'dex',
    a2: 'dex',
  });
  assert.equal(n.progression.asiPicks[0].classId, 'fighter');
  assert.equal(n.progression.asiPicks[0].classLevel, 4);
  const replaced = g.ASI.plan(n, g.ASI.slots(n)[0], feat('alert')).next;
  assert.equal(replaced.abilities.dex, s.abilities.dex);
  assert.equal(replaced.level, 3);
  assert.equal(replaced.multiclass[0].level, 4);
  // El recorrido real de la interfaz sube una vista de la clase secundaria y copia su progresión.
  const virtual = g.Classes.views(s)[1];
  virtual.subclass = 'manual';
  virtual.slotsSpent = Array(9).fill(null);
  virtual.inspirationSpent = null;
  virtual.pactSpent = null;
  const v = g.Classes.levelUp(virtual, { hpMethod: 'fixed', asi: 'feat', feat: 'alert', reviewed: true });
  assert.equal(v.progression.asiPicks[0].classId, 'fighter');
});

test('ASI record validation rejects malformed records without requiring them on older saves', () => {
  for (const records of [
    null,
    {},
    [{ classId: 'wizard', classLevel: 5, kind: 'feat', feat: 'alert' }],
    [{ classId: 'wizard', classLevel: 4, kind: 'scores', a1: 'luck', a2: 'dex' }],
    [{ classId: 'wizard', classLevel: 4, kind: 'feat', feat: 2 }],
  ]) {
    const s = wizard();
    s.progression.asiPicks = records;
    assert.throws(() => g.Rules.validate(s));
  }
  const s = level4();
  s.progression.asiPicks.push({ ...s.progression.asiPicks[0] });
  assert.throws(() => g.Rules.validate(s));
});
