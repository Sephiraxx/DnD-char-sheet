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

test('tirada libre: la moneda solo da Cara o Cruz e ignora cantidad, modificador y ventaja', () => {
  const seq = [1, 2, 1, 2];
  let idx = 0;
  const rollDie = sides => {
    assert.equal(sides, 2);
    return seq[idx++];
  };
  const heads = Dice.rollFree({ die: 2, count: 5, modifier: 10, mode: 'adv', reason: 'Suerte' }, { rollDie });
  assert.equal(heads.total, 'Cara');
  assert.equal(heads.coin, 'Cara');
  assert.equal(heads.count, 1);
  assert.equal(heads.modifier, 0);
  assert.equal(heads.mode, '');
  assert.equal(heads.label, 'Suerte');
  assert.equal(heads.payload.total, 'Cara');
  assert.equal(heads.payload.bonus, 0);
  assert.equal(heads.fx.faceIcon, 'coin');

  const tails = Dice.rollFree({ die: 'moneda' }, { rollDie });
  assert.equal(tails.total, 'Cruz');
  assert.equal(tails.label, 'Tirada libre');

  const phys = Dice.rollFree({ die: 2, physical: 'Cruz' });
  assert.equal(phys.total, 'Cruz');
  assert.equal(phys.physical, true);
  assert.equal(phys.payload.physical, true);
  assert.throws(() => Dice.rollFree({ die: 2, physical: 'canto' }), /Cara o Cruz/);
});

test('tirada libre: d100 se arma con dos d10 y cubre exactamente 1–100', () => {
  const pair = (a, b) => {
    const list = [a, b];
    return () => list.shift();
  };
  assert.deepEqual(Dice.rollPercentile(pair(10, 10)), { tens: 0, units: 0, value: 100 });
  assert.deepEqual(Dice.rollPercentile(pair(10, 7)), { tens: 0, units: 7, value: 7 });
  assert.deepEqual(Dice.rollPercentile(pair(4, 10)), { tens: 40, units: 0, value: 40 });
  assert.deepEqual(Dice.rollPercentile(pair(9, 9)), { tens: 90, units: 9, value: 99 });

  const seen = new Set();
  for (let t = 1; t <= 10; t++) {
    for (let u = 1; u <= 10; u++) {
      const r = Dice.rollPercentile(pair(t, u));
      assert.ok(r.value >= 1 && r.value <= 100);
      seen.add(r.value);
    }
  }
  assert.equal(seen.size, 100);

  const res = Dice.rollFree({ die: 100, count: 1, modifier: 0 }, { rollDie: pair(3, 5) });
  assert.equal(res.total, 35);
  assert.deepEqual(res.rolls, [35]);
  assert.match(res.detail, /30 \+ 5 → 35/);
  const plan = Dice.plan({ id: 'p-100', kind: 'roll', payload: res.payload });
  assert.deepEqual(
    plan.dice.map(d => [d.die, d.v, Boolean(d.percentile), Boolean(d.percentileUnits)]),
    [
      [10, 30, true, false],
      [10, 5, false, true],
    ],
  );
});

test('tirada libre: cantidad, modificador y motivo calculan el total y el desglose', () => {
  const vals = [4, 5, 3];
  const r = Dice.rollFree({ die: 6, count: 3, modifier: 2, reason: '  Percepción  ' }, { rollDie: () => vals.shift() });
  assert.equal(r.total, 14);
  assert.deepEqual(r.rolls, [4, 5, 3]);
  assert.equal(r.label, 'Percepción');
  assert.equal(r.payload.bonus, 2);
  assert.match(r.detail, /3d6 \+ 2 = 14/);

  const neg = Dice.rollFree({ die: 8, count: 2, modifier: -5 }, { rollDie: () => 3 });
  assert.equal(neg.total, 1);
  assert.equal(neg.label, 'Tirada libre');
  assert.match(neg.detail, /2d8 - 5 = 1/);

  const longReason = Dice.rollFree({ die: 4, reason: 'a'.repeat(120) }, { rollDie: () => 2 });
  assert.equal(longReason.label.length, Dice.FREE_LIMITS.maxReason);
});

test('tirada libre: d20 con ventaja o desventaja conserva el dado correcto y marca crítico o pifia', () => {
  const seqA = [6, 17];
  const adv = Dice.rollFree({ die: 20, count: 4, mode: 'adv' }, { rollDie: () => seqA.shift() });
  assert.equal(adv.count, 1);
  assert.equal(adv.kept, 17);
  assert.equal(adv.total, 17);
  assert.deepEqual(adv.dice, [
    { die: 20, v: 6, dropped: true },
    { die: 20, v: 17 },
  ]);
  assert.equal(adv.detail, 'd20 con ventaja: 6 / 17 → 17');

  const seqD = [20, 1];
  const dis = Dice.rollFree({ die: 20, modifier: 3, mode: 'dis' }, { rollDie: () => seqD.shift() });
  assert.equal(dis.kept, 1);
  assert.equal(dis.total, 4);
  assert.equal(dis.fumble, true);
  assert.equal(dis.crit, false);

  const nonD20 = Dice.rollFree({ die: 6, count: 2, mode: 'adv' }, { rollDie: () => 4 });
  assert.equal(nonD20.mode, '');
  assert.equal(nonD20.count, 2);
  assert.equal(nonD20.total, 8);
});

test('tirada libre: límites de entrada y validación de dados físicos', () => {
  for (const badDie of [3, 7, 1000, 'd5', null]) {
    assert.throws(() => Dice.rollFree({ die: badDie }), /dado válido/);
  }
  for (const badCount of [0, 11, 1.5, NaN]) {
    assert.throws(() => Dice.rollFree({ die: 6, count: badCount }), /1 a 10/);
  }
  for (const badMod of [-21, 21, 0.5, NaN]) {
    assert.throws(() => Dice.rollFree({ die: 6, modifier: badMod }), /-20 a \+20/);
  }

  const phys3d6 = Dice.rollFree({ die: 6, count: 3, modifier: 2, physical: '4, 5, 3' });
  assert.equal(phys3d6.total, 14);
  assert.equal(phys3d6.physical, true);
  assert.deepEqual(phys3d6.rolls, [4, 5, 3]);
  assert.throws(() => Dice.rollFree({ die: 6, count: 3, physical: '4, 5' }), /3 resultados/);
  assert.throws(() => Dice.rollFree({ die: 6, count: 3, physical: '4, 7, 3' }), /1 y 6/);

  const physAdv = Dice.rollFree({ die: 20, mode: 'adv', physical: '17, 6' });
  assert.equal(physAdv.kept, 17);
  const physAdvOne = Dice.rollFree({ die: 20, mode: 'adv', physical: '19' });
  assert.equal(physAdvOne.kept, 19);
  assert.throws(() => Dice.rollFree({ die: 20, mode: 'adv', physical: '21' }), /1 y 20/);
});
