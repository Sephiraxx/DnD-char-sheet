const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { load } = require('./load');

const ROOT = path.join(__dirname, '..');
function cloud() {
  const g = load(['party-store.js']);
  g.CLOUD_CONFIG = { url: 'https://example.supabase.co', key: 'public' };
  g.supabase = { createClient: () => ({}) };
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8'), g);
  return g.Cloud;
}
const C = cloud();
const party = () => ({
  viewerIsDM: true,
  characters: [
    { id: 'b', updated_at: 'T2', data: { portrait: 'x'.repeat(1000) } },
    { id: 'a', updated_at: 'T1', data: {} },
  ],
  enemyNpcs: [{ id: 'e', updated_at: 'T3', data: {} }],
  combatants: [
    { id: 'c2', status: 'herido', init: 12, hidden: false, conditions: ['Asustado'] },
    { id: 'c1', status: 'ileso', init: null, hidden: true, conditions: [] },
  ],
  encounter: { active: true, round: 2, current_id: 'c2' },
});

test('la huella de la mesa no depende del orden ni del contenido de las fichas', () => {
  const a = party();
  const b = party();
  b.characters.reverse();
  b.combatants.reverse();
  b.characters[0].data = { portrait: 'otra cosa' };
  assert.deepEqual({ ...C.partyStamp(a) }, { ...C.partyStamp(b) });
  assert.equal(C.partyStamp(a).ev, null);
  assert.equal(C.partyStamp(a, [{ id: 7 }, { id: 41 }, { id: 9 }]).ev, '41');
});

test('la huella cambia con lo que el canal en vivo podría perderse', () => {
  const base = C.partyStamp(party());
  const changed = [
    p => (p.characters[0].updated_at = 'T9'),
    p => p.enemyNpcs.push({ id: 'f', updated_at: 'T4' }),
    p => (p.combatants[0].status = 'derrotado'),
    p => (p.combatants[1].init = 15),
    p => (p.combatants[1].hidden = false),
    p => p.combatants[0].conditions.push('Derribado'),
    p => (p.encounter.round = 3),
    p => (p.encounter.current_id = 'c1'),
    p => p.combatants.pop(),
  ];
  for (const change of changed) {
    const p = party();
    change(p);
    assert.notDeepEqual({ ...C.partyStamp(p) }, { ...base }, change.toString());
  }
});

test('la mesa del DM, la ficha y el tablero vigilan con la huella, no recargando todo cada 10 s', () => {
  const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  assert.match(read('dm.js'), /stamp: \(\) => \(\{ party, feed \}\)/);
  assert.match(read('table-ui.js'), /stamp: \(\) => \(\{ party, feed \}\)/);
  assert.equal(read('board.js').match(/stamp: \(\) => \(\{ party: S\.party \}\)/g)?.length, 2);
  assert.match(read('cloud.js'), /const every = stamp \? 30000 : 10000;/);
});
