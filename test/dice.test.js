const { test } = require('node:test');
const assert = require('node:assert/strict');
const Dice = require('../dice');
const { load } = require('./load');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const event = (dice, id = 'tirada-1') => ({ id, kind: 'roll', payload: { dice } });
const values = plan => Array.from(plan.dice, ({ die, v }) => [die, v]);

test('ventaja, desventaja y empates marcan solo el d20 descartado', () => {
  assert.deepEqual(Dice.d20([5, 17], 17), [
    { die: 20, v: 5, dropped: true },
    { die: 20, v: 17 },
  ]);
  assert.deepEqual(Dice.d20([5, 17], 5), [
    { die: 20, v: 5 },
    { die: 20, v: 17, dropped: true },
  ]);
  assert.deepEqual(Dice.d20([8, 8], 8), [
    { die: 20, v: 8 },
    { die: 20, v: 8, dropped: true },
  ]);
});

test('Bola de fuego conserva los ocho d6 y separa el modificador', () => {
  const g = load();
  g.roll = (sides, n) => Array.from({ length: n }, (_, i) => 1 + (i % sides));
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../rolls-ui.js'), 'utf8'), g);
  const result = vm.runInContext('RollUI.boardDamageDice("8d6", 3)', g);
  assert.deepEqual(
    values(Dice.plan(event(result.dice))),
    [1, 2, 3, 4, 5, 6, 1, 2].map(v => [6, v]),
  );
  assert.equal(result.total, 27);
});

test('el daño combinado conserva 2d8 + 1d6, y salta valores fijos', () => {
  const dice = Dice.parts([
    { rolls: [7, 8], sides: 8 },
    { rolls: [5], sides: 6 },
    { rolls: [], sum: 3 },
  ]);
  assert.deepEqual(values(Dice.plan(event(dice))), [
    [8, 7],
    [8, 8],
    [6, 5],
  ]);
});

test('el d100 aparece como unidades y decenas en dos d10', () => {
  const plan = Dice.plan(event(Dice.faces(100, [7, 30, 100])));
  assert.deepEqual(values(plan), [
    [10, 0],
    [10, 7],
    [10, 30],
    [10, 0],
    [10, 0],
    [10, 0],
  ]);
  assert.deepEqual(
    plan.dice.map(d => Boolean(d.percentile)),
    [true, false, true, false, true, false],
  );
});

test('los dados físicos muestran caras identificables; una suma ambigua no inventa dados', () => {
  const g = load();
  g.FormData = FormData;
  g.characterD20 = () => 9;
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../rolls-ui.js'), 'utf8'), g);
  assert.deepEqual(
    values(
      Dice.plan(
        event(vm.runInContext('const form = new FormData(); form.set("myD20", "1"); RollUI.readD20(form).dice', g)),
      ),
    ),
    [[20, 1]],
  );
  assert.deepEqual(Dice.physical(Dice.groups('1d8+3'), 7), [{ die: 8, v: 7 }]);
  assert.deepEqual(Dice.physical(Dice.groups('2d8+1d6'), 12), []);
  assert.deepEqual(Dice.physical(Dice.groups('1d8', 2), 7), []);
});

test('los eventos anteriores identifican d20 de pruebas, salvaciones, iniciativa y ataques', () => {
  for (const [kind, label] of [
    ['roll', 'Sigilo'],
    ['roll-response', 'Salvación secreta'],
    ['initiative', 'Orden de combate'],
    ['attack', 'Bastón'],
    ['roll', 'Ataque con daga'],
  ]) {
    const ev = { id: 1, kind, payload: { label, rolls: [19, 4], total: 7, bonus: 3 } };
    const plan = Dice.plan(ev);
    assert.deepEqual(values(plan), [
      [20, 19],
      [20, 4],
    ]);
    assert.equal(plan.dice[0].dropped, true);
  }
  for (const label of ['Bola de fuego', 'Curación', '8d6', 'Daño con bastón']) {
    const ev = { id: 2, kind: 'roll', payload: { label, rolls: [4, 5], total: 9 } };
    assert.deepEqual(Dice.plan(ev), { dice: [], extra: 0, duration: 0 });
  }
  assert.deepEqual(Dice.fromEvent({ kind: 'roll', payload: { label: 'Sigilo', rolls: [12], dice: [] } }), []);
});

test('la capa limita a doce figuras después de expandir los percentiles', () => {
  const plan = Dice.plan(event(Dice.faces(100, Array(8).fill(91))));
  assert.equal(plan.dice.length, 12);
  assert.equal(plan.extra, 4);
});

test('el identificador determina el lanzamiento, sin usar el reloj ni cambiar las caras', () => {
  const dice = Dice.faces(6, [1, 2, 3, 4, 5, 6]);
  const start = Dice.plan(event(dice));
  assert.deepEqual(start, Dice.plan({ ...event(structuredClone(dice)), created_at: 'otra fecha' }));
  const next = Dice.plan(event(dice, 'tirada-2'));
  assert.notDeepEqual(start, next);
  assert.deepEqual(values(start), values(next));
  assert.ok(start.duration >= 1000 && start.duration <= 1500);
});
