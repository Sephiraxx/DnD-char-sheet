const { test } = require('node:test');
const assert = require('node:assert/strict');
const Dice = require('../dice');
const Dice3D = require('../board-dice');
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
  assert.deepEqual(
    plan.dice.map(d => Boolean(d.percentileUnits)),
    [false, true, false, true, false, true],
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
    assert.deepEqual(Dice.plan(ev).dice, []);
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
  const run = plan => Dice3D.simulate(plan.dice, plan.seed).frames;
  const frames = run(start);
  assert.deepEqual(frames, run(start));
  assert.notDeepEqual(frames.at(-1), run(next).at(-1));
  assert.deepEqual(frames, run({ ...start, dice: Dice.faces(6, [6, 5, 4, 3, 2, 1]) }));
  assert.ok((frames.length - 1) * Dice3D.STEP >= 1.2 && (frames.length - 1) * Dice3D.STEP <= 1.8);
  const index = frames.findIndex((frame, i) => i + 1 < frames.length && frame.every(Boolean));
  const pose = Dice3D.frameAt(frames, (index + 0.5) * Dice3D.STEP)[0];
  assert.notDeepEqual(pose, frames[index][0]);
  assert.notDeepEqual(pose, frames[index + 1][0]);
  assert.ok(Math.abs(Math.hypot(...pose.q) - 1) < 1e-9);
});

// Calcula la altura a partir del cuaternión del último cuadro, como en la proyección.
function height([x, y, z, w], [a, b, c]) {
  return 2 * (x * z - w * y) * a + 2 * (y * z + w * x) * b + (1 - 2 * (x * x + y * y)) * c;
}

function landedMarks(body, { p, q }) {
  const { faces, vertices, sides } = body.mesh;
  const heights = vertices.map(v => height(q, v));
  assert.ok(Math.abs(p[2] + Math.min(...heights) * body.radius) < 1e-6);
  if (sides === 4) {
    const tip = heights.indexOf(Math.max(...heights));
    return faces.flatMap((f, i) => {
      if (!f.ids.includes(tip)) return [];
      const marks = body.marks[i];
      const tops = marks.map(m => height(q, m.p));
      return [marks[tops.indexOf(Math.max(...tops))].text];
    });
  }
  const normals = faces.map(f => height(q, f.n));
  const highest = Math.max(...normals);
  assert.ok(highest > 0.999999);
  return body.marks[normals.indexOf(highest)].map(m => m.text);
}

for (const die of [4, 6, 8, 10, 12, 20, 100]) {
  test(`d${die}: las marcas apoyadas muestran el resultado para 120 semillas`, () => {
    for (let i = 0; i < 120; i++) {
      const plan = Dice.plan(event(Dice.faces(die, [(i % die) + 1]), `d${die}-${i}`));
      const { bodies, frames } = Dice3D.simulate(plan.dice, plan.seed, (i % 5) * (Math.PI / 4));
      bodies.forEach((body, j) => {
        const { v, percentile } = plan.dice[j];
        const text = percentile ? String(v).padStart(2, '0') : String(v);
        assert.deepEqual(landedMarks(body, frames.at(-1)[j]), Array(die === 4 ? 3 : 1).fill(text));
      });
    }
  });
}

test('los doce cuerpos de una tirada asentada se separan y conservan sus caras', () => {
  const dice = Dice.faces(
    6,
    Array.from({ length: 12 }, (_, i) => (i % 6) + 1),
  );
  for (const seed of [0, 20, 87, 151]) {
    const { bodies, frames } = Dice3D.simulate(dice, seed);
    const final = frames.at(-1);
    final.forEach((pose, i) => {
      assert.deepEqual(landedMarks(bodies[i], pose), [String(dice[i].v)]);
      for (const other of final.slice(i + 1))
        assert.ok(
          Math.hypot(pose.p[0] - other.p[0], pose.p[1] - other.p[1]) >= bodies[i].radius * (2 / Math.sqrt(3)) - 0.01,
        );
    });
  }
});

test('el tipo de daño colorea cada dado sin modificar las caras compartidas', () => {
  const parts = [
    { rolls: [5, 1], sides: 8, type: 'necrótico' },
    { rolls: [6], sides: 6, label: 'fuego' },
  ];
  const dice = Dice.parts(parts);
  const ev = event(dice);
  ev.payload.diceTypes = Dice.partTypes(parts);
  const plan = Dice.plan(ev);
  const { bodies } = Dice3D.simulate(plan.dice, plan.seed);
  assert.deepEqual(
    bodies.map(b => b.color),
    ['necrotic', 'necrotic', 'fire'],
  );
  assert.deepEqual(dice, [
    { die: 8, v: 5 },
    { die: 8, v: 1 },
    { die: 6, v: 6 },
  ]);
});
