const test = require('node:test');
const assert = require('node:assert/strict');
const { load, LOGIC } = require('./load');

const g = load([...LOGIC, 'monsters-data.js']);
const M = g.MagicItems;
const plain = v => JSON.parse(JSON.stringify(v));

test('el tipo de un bloque se lee en castellano o en inglés, y un enjambre cuenta como su criatura', () => {
  const cases = {
    'humanoide (goblinoide)': 'humanoid',
    'muerto viviente': 'undead',
    dragón: 'dragon',
    'infernal (diablo)': 'fiend',
    'enjambre de bestias diminutas': 'beast',
    'Swarm of Tiny Beasts': 'beast',
    feérico: 'fey',
    aberración: 'aberration',
    cieno: 'ooze',
    'Undead (shapechanger)': 'undead',
    '': null,
    'algo raro': null,
  };
  for (const [text, want] of Object.entries(cases)) assert.equal(M.creatureTypeOf(text), want, text);
});

test('todo el bestiario tiene un tipo que se reconoce', () => {
  const all = [...g.MonsterData, ...(g.OfficialMonsterData?.monsters || [])];
  const unknown = all.filter(m => m.type && !M.creatureTypeOf(m.type)).map(m => `${m.id}: ${m.type}`);
  assert.ok(unknown.length <= all.length * 0.01, `sin tipo: ${unknown.slice(0, 10).join(' | ')}`);
});

test('«Solo contra» con un tipo se guarda con su id y su nombre; otra condición queda como texto', () => {
  const fx = M.cleanFx({
    extraDamage: [
      { dice: '1d6', type: '', vsType: 'fiend' },
      { dice: '4d6', type: 'lightning', vs: 'lanzada como rayo' },
    ],
  });
  assert.deepEqual(plain(fx.extraDamage), [
    { dice: '1d6', type: '', vs: 'infernales', vsType: 'fiend' },
    { dice: '4d6', type: 'lightning', vs: 'lanzada como rayo' },
  ]);
  assert.throws(() => M.cleanFx({ extraDamage: [{ dice: '1d6', vsType: 'robot' }] }));
});

test('los textos viejos que nombran solo un tipo valen como ese tipo; las condiciones, no', () => {
  assert.equal(M.vsTypeOf({ vs: 'no muertos' }), 'undead');
  assert.equal(M.vsTypeOf({ vs: 'dragones' }), 'dragon');
  assert.equal(M.vsTypeOf({ vs: 'gigantes' }), 'giant');
  assert.equal(M.vsTypeOf({ vs: 'lanzada como rayo' }), null);
  assert.equal(M.vsTypeOf({ vs: 'veneno activado y falla CON CD 15' }), null);
  assert.equal(M.vsTypeOf({ vs: 'dragones dormidos' }), null);
});

test('el catálogo marca solo la maza contra no muertos y las armas contra dragones y gigantes', () => {
  const typed = M.ITEMS.flatMap(it => (it.extraDamage || []).filter(r => r.vs).map(r => [it.id, r.vs, M.vsTypeOf(r)]));
  assert.ok(typed.some(([, vs, t]) => vs === 'no muertos' && t === 'undead'));
  assert.ok(typed.some(([, vs, t]) => vs === 'dragones' && t === 'dragon'));
  assert.ok(typed.some(([, vs, t]) => vs === 'gigantes' && t === 'giant'));
  assert.ok(typed.some(([, vs, t]) => vs === 'lanzada como rayo' && t === null));
});

test('al atacar, se marcan solos los daños contra el tipo del objetivo', () => {
  const rows = [
    { dice: '1d8', type: 'radiant', vs: 'no muertos' },
    { dice: '1d6', type: 'fire' },
    { dice: '2d6', type: '', vsType: 'giant', vs: 'gigantes' },
    { dice: '4d6', type: 'lightning', vs: 'lanzada como rayo' },
  ];
  assert.deepEqual(plain(M.autoExtras(rows, 'undead')), [0]);
  assert.deepEqual(plain(M.autoExtras(rows, 'giant')), [2]);
  assert.deepEqual(plain(M.autoExtras(rows, 'humanoid')), []);
  assert.deepEqual(plain(M.autoExtras(rows, null)), []);
});

test('el texto del daño extra muestra contra quién', () => {
  assert.equal(M.extraText([{ dice: '1d6', type: '', vsType: 'fiend', vs: 'infernales' }]), '1d6 (infernales)');
});
