const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const test = require('node:test');
const B = require('../board-core');
const G = require('../board-gen');
const P = require('../board-props');

const contains = ({ x, y, w, h }, px, py) => x <= px && px < x + w && y <= py && py < y + h;
const walkable = code => code === 'D' || B.seamWalkable(code);

function verifyDungeon(m, boss, label) {
  const main = m.rooms.filter(r => r.main);
  const side = m.rooms.filter(r => !r.main);
  assert.deepEqual(
    main.map(r => r.index),
    [...main.keys()],
    label,
  );
  assert.equal(m.terrain.split('S').length, 2, label);
  const stairs = m.terrain.indexOf('S');
  assert.ok(contains(main[0].bounds, stairs % m.cols, Math.floor(stairs / m.cols)), label);

  const owner = [...m.terrain].map((_, i) =>
    m.rooms.findIndex(r => contains(r.bounds, i % m.cols, Math.floor(i / m.cols))),
  );
  const neighbours = i => {
    const x = i % m.cols;
    return [x > 0 ? i - 1 : -1, x + 1 < m.cols ? i + 1 : -1, i - m.cols, i + m.cols].filter(j =>
      walkable(m.terrain[j]),
    );
  };
  const flood = (start, allows, seen) => {
    const cells = [start];
    seen.add(start);
    for (const i of cells)
      for (const j of neighbours(i))
        if (!seen.has(j) && allows(j)) {
          seen.add(j);
          cells.push(j);
        }
    return cells;
  };
  const reachable = flood(stairs, () => true, new Set());
  assert.equal(reachable.length, [...m.terrain].filter(walkable).length, label);
  assert.equal(new Set(reachable.map(i => owner[i]).filter(i => i >= 0)).size, m.rooms.length, label);

  const graph = m.rooms.map(() => []);
  const doors = m.rooms.map(() => new Set());
  const seen = new Set();
  let corridors = 0;
  let mainCorridors = 0;
  let sharedWalls = 0;
  for (const i of reachable) {
    if (seen.has(i) || owner[i] >= 0) continue;
    const corridor = flood(i, j => owner[j] < 0, seen);
    const ends = new Set();
    for (const j of corridor)
      for (const k of neighbours(j))
        if (owner[k] >= 0) {
          ends.add(owner[k]);
          if (m.terrain[j] === 'D') doors[owner[k]].add(j);
          else assert.equal(owner[k], 0, label + ' · entrada sin puerta');
        }
    const [a, b] = ends;
    assert.ok(ends.size === 2 || (ends.size === 1 && a === 0), label + ' · unión de salas');
    if (ends.size === 2) {
      graph[a].push(b);
      graph[b].push(a);
      if (corridor.length === 1) {
        assert.equal(m.terrain[i], 'D', label);
        sharedWalls++;
      } else {
        assert.ok(corridor.length >= 4 && corridor.length <= 10, label + ' · largo del pasillo');
        let bends = 0;
        for (const j of corridor) {
          const adjacent = neighbours(j);
          assert.equal(adjacent.length, 2, label + ' · pasillo de una casilla');
          assert.equal(m.terrain[j], adjacent.some(k => owner[k] >= 0) ? 'D' : 'f', label + ' · puerta del pasillo');
          if (Math.abs(adjacent[0] - j) !== Math.abs(adjacent[1] - j)) bends++;
        }
        assert.ok(bends <= 1, label + ' · a lo sumo un giro por pasillo');
        corridors++;
        if (a < main.length && b < main.length) mainCorridors++;
      }
    }
  }

  for (const [i, { bounds: a }] of m.rooms.entries())
    for (const { bounds: b } of m.rooms.slice(i + 1))
      assert.ok(
        a.x + a.w < b.x || b.x + b.w < a.x || a.y + a.h < b.y || b.y + b.h < a.y,
        label + ' · pared entre salas',
      );

  for (const [i, r] of main.entries()) {
    const next = graph[i].filter(j => j < main.length).sort((a, b) => a - b);
    assert.deepEqual(
      next,
      [i - 1, i + 1].filter(j => j >= 0 && j < main.length),
      label,
    );
    assert.equal(r.boss, boss && i === main.length - 1, label);
  }
  for (const [i, r] of side.entries()) {
    const next = graph[main.length + i];
    assert.ok(next.length >= 1 && next.length <= 2 && next.every(j => j === r.index), label);
    assert.equal(r.boss, false, label);
  }
  if (boss) {
    const i = main.length - 1;
    const room = main[i].bounds;
    const furniture = m.props.filter(([x, y]) => contains(room, x, y));
    assert.equal(doors[i].size, 1, label);
    assert.deepEqual(graph[i], [i - 1], label);
    assert.ok(
      m.rooms.every((r, j) => i === j || r.bounds.w * r.bounds.h < room.w * room.h),
      label,
    );
    assert.ok(
      furniture.some(([, , id]) => ['throne', 'altar'].includes(id)),
      label,
    );
    assert.ok(
      furniture.some(([, , id]) => ['brazier', 'pillar'].includes(id)),
      label,
    );
    for (const [x, y, id, rot] of furniture) {
      const [w, h] = P.footprint(id, rot);
      assert.ok(contains(room, x + w - 1, y + h - 1), label);
    }
  }
  const quadrants = [0, 0, 0, 0];
  for (const i of reachable)
    quadrants[Number(i % m.cols >= m.cols / 2) + 2 * Number(Math.floor(i / m.cols) >= m.rows / 2)]++;
  return {
    mains: main.length,
    sides: side.length,
    loops: graph.slice(main.length).filter(next => next.length === 2).length,
    quadrants: quadrants.filter(cells => cells >= reachable.length * 0.07).length,
    corridors,
    mainCorridors,
    sharedWalls,
  };
}

const seeds = [...Array(71).keys(), 4294967295];
for (const [size, [min, max]] of Object.entries({ small: [4, 5], medium: [6, 8], large: [9, 12] }))
  test(`mazmorra ${size}: 72 semillas × 3 cantidades de ramas × con y sin jefe`, () => {
    for (const boss of [false, true]) {
      let loops = 0,
        spread = 0,
        fullBranches = 0,
        corridors = 0,
        sharedWalls = 0;
      const layouts = new Set();
      for (const seed of seeds) {
        let previous = -1;
        let main;
        for (const branches of ['none', 'few', 'many']) {
          const opts = { seed, size, branches, boss };
          const m = G.generate('dungeon', opts);
          const label = `${size} · ${branches} · jefe ${boss} · semilla ${seed}`;
          const result = verifyDungeon(m, boss, label);
          assert.deepEqual(m, G.generate('dungeon', opts), label);
          assert.ok(min <= result.mains && result.mains <= max, label + ` · ${result.mains} salas principales`);
          assert.ok(result.sides > previous, label);
          if (branches === 'none') {
            assert.equal(result.sides, 0, label);
            assert.ok(result.mainCorridors > (result.mains - 1) / 2, label + ' · predominan los pasillos');
            if (result.quadrants >= 3) spread++;
            main = m.rooms;
            layouts.add(JSON.stringify(main.map(r => r.bounds)));
          } else
            assert.deepEqual(
              main,
              m.rooms.filter(r => r.main),
              label + ' · las ramas conservan el recorrido',
            );
          if (branches === 'few') assert.equal(result.sides, Math.round(result.mains / 3), label);
          if (branches === 'many') {
            assert.ok(result.sides <= result.mains, label);
            if (result.sides >= result.mains - 1) fullBranches++;
            corridors += result.corridors;
            sharedWalls += result.sharedWalls;
          }
          if (branches !== 'many') assert.equal(result.loops, 0, label);
          previous = result.sides;
          loops += result.loops;
        }
      }
      assert.ok(loops > 0, 'Muchas genera vueltas en algunas semillas');
      assert.ok(layouts.size >= seeds.length * 0.9, 'las semillas varían el recorrido');
      assert.ok(fullBranches >= seeds.length * 0.8, `Muchas se acerca al total de salas principales: ${fullBranches}`);
      assert.ok(
        corridors > sharedWalls && sharedWalls > 0,
        `${corridors} pasillos y ${sharedWalls} puertas compartidas`,
      );
      if (size !== 'small')
        assert.ok(spread >= seeds.length * 0.9, `tres cuadrantes o más en ${spread} mapas sin ramas`);
    }
  });

test('mazmorra vecina: la junta lleva a la entrada en los cuatro rumbos y tres tamaños (96 mapas)', () => {
  for (const [size, [, cols, rows]] of Object.entries(G.SIZES))
    for (const side of ['n', 's', 'e', 'w'])
      for (let seed = 1; seed <= 8; seed++) {
        const length = 'ns'.includes(side) ? cols : rows;
        const band = ['#fOf' + '.'.repeat(length - 7) + 'gD#'];
        const m = G.generate('dungeon', { size, seed, branches: 'many', seam: { side, band } });
        const label = `${size} · ${side} · ${seed}`;
        verifyDungeon(m, true, label);
        for (const [i, code] of [...band[0]].entries())
          assert.equal(B.at(m, m.terrain, ...B.edgeCell(m, side, i)), walkable(code) ? 'f' : code, label);
      }
});

test('mazmorra: la partida por defecto tiene pocas ramas, jefe y puerta en el mapa de 16 × 12', () => {
  const options = { cols: 16, rows: 12, seed: 42 };
  const m = G.generate('dungeon', options);
  assert.deepEqual(m, G.generate('dungeon', { ...options, branches: 'few', boss: true }));
  assert.ok(m.terrain.includes('D'));
  assert.ok(verifyDungeon(m, true, '16 × 12').mains >= 3);
  for (const side of ['n', 's', 'e', 'w']) {
    const length = B.edgeLength(m, side);
    const band = ['##fOf' + '#'.repeat(length - 5)];
    const neighbour = G.generate('dungeon', { ...options, seam: { side, band } });
    assert.ok(verifyDungeon(neighbour, true, `16 × 12 · ${side}`).mains >= 3);
  }
});

test('mazmorra: las dimensiones explícitas escalan el recorrido con el área', () => {
  for (let seed = 1; seed <= 12; seed++) {
    let previous = 0;
    for (const [cols, rows, min, max] of [
      [20, 14, 4, 5],
      [24, 24, 6, 8],
      [28, 40, 9, 12],
      [54, 36, 13, 17],
    ]) {
      const label = `${cols} × ${rows} · semilla ${seed}`;
      const m = G.generate('dungeon', { cols, rows, seed, branches: 'none' });
      const { mains, quadrants } = verifyDungeon(m, true, label);
      assert.ok(mains > previous && mains >= min && mains <= max, label);
      if (min >= 6) assert.ok(quadrants >= 3, label);
      previous = mains;
    }
  }
});

test('los otros 14 generadores coinciden con main en 84 mapas, con y sin junta', () => {
  // Salidas completas de main (fc4807b6), incluyendo muebles, pisos y escaleras.
  const hashes = {
    trail: 'fd0e37e4a5ebd5f3',
    woods: '562b0acf84e6b16a',
    river: '98ad574a5a1787aa',
    coast: '6031be12a8b9dec1',
    swamp: '5f329843c9d040d0',
    desert: '0659dd28ebc1ab5d',
    ice: '2d96400296cd3458',
    cave: '4533e3771e37dc5a',
    lava: 'e8d313875ac9ece6',
    ruins: 'ad6faf4d91366e09',
    tavern: 'd3442e4864e4f9fe',
    village: '95127162e4002c51',
    castle: 'f99ec5673841ada5',
    ship: 'b8218aa4ec87724c',
  };
  for (const [type, expected] of Object.entries(hashes)) {
    const maps = [1, 42, 87217].flatMap((seed, i) => {
      const size = ['small', 'medium', 'large'][i];
      const opts = { size, seed, floors: i + 1, cellar: i !== 0 };
      const seam = { side: 'e', band: ['####fOf' + '#'.repeat(G.SIZES[size][2] - 7)] };
      return [G.generate(type, opts), G.generate(type, { ...opts, seam })];
    });
    assert.equal(createHash('sha256').update(JSON.stringify(maps)).digest('hex').slice(0, 16), expected, type);
  }
});
