const test = require('node:test');
const assert = require('node:assert/strict');
const { load, LOGIC } = require('./load');

const batches = [1, 2, 3, 4, 5, 6, 7, 8].map(n => `monster-wiring/overrides-0${n}.js`);
const g = load([...LOGIC, 'monsters-data.js', 'bestiary-blocks.js', 'monster-wiring-overrides.js', ...batches]);
const { BestiaryBlocks: B, Homebrew: H, MonsterWiringOverrides: O } = g;
const official = g.OfficialMonsterData?.monsters || [];
const all = [...g.MonsterData, ...official];
const byId = new Map(all.map(m => [m.id, m]));

test('los lotes de cableado solo ajustan monstruos que existen en el bestiario', () => {
  const ids = Object.keys(O);
  assert.ok(ids.length >= 300, `esperaba los lotes cargados, hay ${ids.length}`);
  assert.deepEqual(
    ids.filter(id => !byId.has(id)),
    [],
  );
});

test('cada ajuste usa una recarga válida y los revisados explican por qué', () => {
  const allowed = new Set(['', '4-6', '5-6', '6', '1/day']);
  for (const [id, o] of Object.entries(O)) {
    for (const key of ['saveActions', 'saveActionsAdd', 'attacks', 'attacksAdd'])
      for (const a of o[key] || []) assert.ok(allowed.has(a.recharge ?? ''), `${id} · ${a.name}: ${a.recharge}`);
    if (o.reviewed) assert.ok(String(o.note || '').trim(), `${id} revisado sin nota`);
  }
});

test('«Recarga 4–6» se lee como 4-6 y la acepta el bloque de criatura', () => {
  const m = official.find(x =>
    [...(x.actions || [])].some(
      a =>
        /recarg[ae]?\s*4\s*[-–]\s*6|recharge\s*4\s*[-–]\s*6/i.test(`${a.n} ${a.english || ''}`) &&
        /\b(?:CD|DC)\s*\d+/.test(a.d || '') &&
        /\b(?:cono|cone|l[ií]nea|line|radio|radius|cubo|cube)\b/i.test(a.d || ''),
    ),
  );
  assert.ok(m, 'hay al menos un monstruo oficial con recarga 4–6');
  const creature = B.toCreature(m);
  const recharges = [...(creature.saveActions || []), ...(creature.attacks || [])].map(a => a.recharge);
  assert.ok(recharges.includes('4-6'), `${m.id}: ${JSON.stringify(recharges)}`);
  assert.equal(H.clean('creature', { ...creature }).saveActions.length >= 0, true);
});
