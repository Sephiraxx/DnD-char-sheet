const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const B = require('../board-core');
const G = require('../board-gen');
const P = require('../board-props');

test('edges: normaliza lados, ids y desfases; ignora destinos colgantes y el propio mapa', () => {
  assert.deepEqual(
    B.edges(
      {
        n: { map: 'b', offset: -3 },
        s: { map: 'missing' },
        e: { map: 'a' },
        w: { map: 'b', offset: 1.5 },
        north: { map: 'b' },
      },
      ['a', 'b'],
      'a',
    ),
    { n: { map: 'b', offset: -3 } },
  );
  for (const raw of [
    null,
    [],
    'bad',
    { s: { map: '' } },
    { s: { map: 1 } },
    { s: { map: 'b', offset: Infinity } },
    { s: { map: 'b', offset: 201 } },
  ])
    assert.deepEqual(B.edges(raw), {});
  assert.deepEqual(B.edges({ s: { map: 'b' } }), { s: { map: 'b', offset: 0 } });
});

test('edges: unir, reemplazar, quitar y eliminar limpian ambos extremos y conservan terreno', () => {
  let maps = ['a', 'b', 'c', 'd'].map(id => ({ id, terrain: { cells: 'grass', props: [[1, 1, 'table', 0]] } }));
  const apply = (id, side, to, offset) => {
    const changes = B.edgeChanges(maps, id, side, to, offset);
    maps = maps.map(m => ({ ...m, ...changes.find(c => c.id === m.id) }));
  };
  apply('a', 's', 'b', 3);
  assert.deepEqual(maps[0].terrain.edges, { s: { map: 'b', offset: 3 } });
  assert.deepEqual(maps[1].terrain.edges, { n: { map: 'a', offset: -3 } });
  apply('c', 's', 'd', -2);
  apply('a', 's', 'd', 1);
  assert.deepEqual(maps[1].terrain.edges, {});
  assert.deepEqual(maps[2].terrain.edges, {});
  assert.deepEqual(maps[3].terrain.edges, { n: { map: 'a', offset: -1 } });
  apply('a', 's');
  assert.deepEqual(maps[0].terrain.edges, {});
  assert.deepEqual(maps[3].terrain.edges, {});
  apply('a', 's', 'b', 0);
  apply('a', 'e', 'c', -4);
  apply('a');
  assert.ok(maps.every(m => !Object.keys(m.terrain.edges || {}).length));
  assert.ok(maps.every(m => m.terrain.cells === 'grass' && m.terrain.props.length === 1));
  assert.throws(() => apply('a', 's', 'a', 0));
});

// BFS independiente del generador y de su búsqueda de pasillos.
function components(m, open = B.seamWalkable) {
  const seen = new Set(),
    list = [];
  for (let i = 0; i < m.terrain.length; i++) {
    if (seen.has(i) || !open(m.terrain[i])) continue;
    const area = [i];
    seen.add(i);
    for (let k = 0; k < area.length; k++) {
      const x = area[k] % m.cols,
        y = Math.floor(area[k] / m.cols);
      for (const [xx, yy] of [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ]) {
        const j = yy * m.cols + xx;
        if (xx < 0 || yy < 0 || xx >= m.cols || yy >= m.rows || seen.has(j) || !open(m.terrain[j])) continue;
        seen.add(j);
        area.push(j);
      }
    }
    list.push(new Set(area));
  }
  return list.sort((a, b) => b.size - a.size);
}
for (const [source, type, side] of [
  ['castle', 'trail', 's'],
  ['castle', 'woods', 's'],
  ['village', 'river', 'e'],
  ['river', 'river', 's'],
  ['river', 'swamp', 's'],
  ['cave', 'cave', 'e'],
  ['dungeon', 'dungeon', 'n'],
]) {
  test(`seam ${source} → ${type} ${side}: cruces conectados, franja continua y determinismo (12 semillas)`, () => {
    for (let seed = 1; seed <= 12; seed++) {
      const a = G.generate(source, { seed }),
        band = B.edgeBand(a, a.terrain, side),
        shared = B.OPPOSITE[side];
      // También probar aperturas hechas por el DM en cavernas y mazmorras cerradas.
      if (![...band[0]].some(B.seamWalkable)) band[0] = band[0].slice(0, 5) + 'fOf' + band[0].slice(8);
      const opts = {
        seed: seed + 111,
        size: 'large',
        ...('ns'.includes(side) ? { cols: a.cols } : { rows: a.rows }),
        seam: { side: shared, band },
      };
      const b = G.generate(type, opts),
        // Las puertas interiores de una mazmorra se abren al recorrerla.
        largest = components(b, type === 'dungeon' ? c => c === 'D' || B.seamWalkable(c) : undefined)[0];
      assert.deepEqual(b, G.generate(type, opts));
      assert.equal(B.edgeLength(a, side), B.edgeLength(b, shared));
      for (let i = 0; i < band[0].length; i++) {
        for (let depth = 0; depth <= 2; depth++) {
          const [x, y] = B.edgeCell(b, shared, i, depth),
            code = B.at(b, b.terrain, x, y);
          if (B.seamWalkable(band[0][i])) {
            assert.ok(B.seamWalkable(code), `${seed}: cruce bloqueado ${i},${depth}`);
            assert.ok(largest.has(y * b.cols + x), `${seed}: cruce aislado ${i},${depth}`);
            assert.ok(
              !b.props.some(([px, py, id, rot]) => {
                const [w, h] = P.footprint(id, rot);
                return x >= px && x < px + w && y >= py && y < py + h;
              }),
              'mueble en el cruce',
            );
          } else if (depth === 0 || !['cave', 'woods', 'swamp', 'trail'].includes(type) || 'wWpl'.includes(band[0][i]))
            assert.equal(code, band[0][i], `${seed}: agua/barrera interrumpida ${i},${depth}`);
        }
      }
      // El bioma fuera de la franja se conserva salvo pasillos de conexión.
      assert.ok(b.terrain.length === b.cols * b.rows);
    }
  });
}

test('seam: los cuatro rumbos, anchos de mapas hechos a mano y puertas al exterior', () => {
  for (const side of ['n', 's', 'e', 'w']) {
    const band = ['rrwWDDOffaaaggrr'];
    const m = G.generate('trail', { seed: 99, cols: band[0].length, rows: band[0].length, seam: { side, band } });
    for (let i = 0; i < band[0].length; i++) {
      const c = B.at(m, m.terrain, ...B.edgeCell(m, side, i));
      assert.equal(
        c,
        band[0][i] === 'w'
          ? 'w'
          : B.seamWalkable(band[0][i]) || 'DL'.includes(band[0][i])
            ? 'am'.includes(band[0][i])
              ? 'a'
              : 'g'
            : band[0][i],
      );
    }
  }
});

for (const [type, floor] of [
  ['cave', 'a'],
  ['lava', 'a'],
  ['woods', 'g'],
  ['trail', 'g'],
  ['swamp', 'a'],
  ['ice', 'a'],
  ['desert', 's'],
  ['dungeon', 'f'],
])
  test(`seam ${type}: suelo propio, contorno natural y origen intacto`, () => {
    for (const side of ['n', 's', 'e', 'w']) {
      const source = G.generate(type, { seed: 42 }),
        cells = B.paint(
          source,
          source.terrain,
          [9, 10, 11].map(i => B.edgeCell(source, side, i)),
          'f',
        ),
        band = B.edgeBand(source, cells, side),
        original = structuredClone(band),
        next = G.generate(type, {
          seed: 87,
          cols: source.cols,
          rows: source.rows,
          seam: { side: B.OPPOSITE[side], band },
        });
      assert.deepEqual(band, original);
      assert.equal(source.terrain, G.generate(type, { seed: 42 }).terrain);
      for (let i = 9; i <= 11; i++)
        for (let d = 0; d < 3; d++)
          assert.equal(B.at(next, next.terrain, ...B.edgeCell(next, B.OPPOSITE[side], i, d)), floor);
      if (type !== 'dungeon') assert.ok(!next.terrain.includes('f'), 'sin parche de baldosas');
      if (type === 'cave' || type === 'lava') {
        const widths = [1, 2, 3, 4, 5].map(
          d => [...B.edgeBand(next, next.terrain, B.OPPOSITE[side], 6)[d]].filter(B.seamWalkable).length,
        );
        assert.ok(new Set(widths).size > 1, 'el paso no es un rectángulo');
      }
    }
  });

test('seam: el camino del puente llega al camino propio del vecino (20 semillas)', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const castle = G.generate('castle', { seed }),
      band = B.edgeBand(castle, castle.terrain, 's'),
      opts = { seed: seed + 23, cols: castle.cols, rows: 28 };
    const native = G.generate('trail', opts),
      next = G.generate('trail', { ...opts, seam: { side: 'n', band } });
    const roads = components({ ...next, terrain: [...next.terrain].map(c => ('am'.includes(c) ? 'a' : '#')).join('') });
    for (let x = 0; x < next.cols; x++)
      if (band[0][x] === 'a') {
        const connected = roads.find(c => c.has(x));
        assert.ok(connected);
        assert.ok(
          [...connected].some(i => Math.floor(i / next.cols) >= 6 && 'am'.includes(native.terrain[i])),
          `camino cortado: ${seed},${x}`,
        );
      }
  }
});

for (const side of ['s', 'n', 'e', 'w'])
  for (const mixed of [false, true])
    test(`arrival ${side}: conserva orden y posiciones relativas con party ${mixed ? 'mixta' : 'mediana'}`, () => {
      const source = { cols: 20, rows: 14 },
        target = { cols: 30, rows: 20 },
        party = [
          { id: 'rear', x: 4, y: 4, size: mixed ? 2 : 1 },
          { id: 'middle', x: 7, y: 7, size: 1 },
          { id: 'front', x: mixed ? 9.5 : 10, y: mixed ? 9.5 : 10, size: mixed ? 0.5 : 1 },
        ],
        axis = 'ns'.includes(side) ? 'y' : 'x',
        parallel = axis === 'x' ? 'y' : 'x',
        result = B.edgeArrival(source, target, 'g'.repeat(600), side, 3, party);
      for (let i = 0; i < party.length; i++) {
        assert.equal(result[i][parallel], party[i][parallel] + 3);
        for (let j = 0; j < party.length; j++) {
          assert.equal(result[i].x - result[j].x, party[i].x - party[j].x);
          assert.equal(result[i].y - result[j].y, party[i].y - party[j].y);
          assert.equal(Math.sign(result[i][axis] - result[j][axis]), Math.sign(party[i][axis] - party[j][axis]));
        }
      }
      if ('se'.includes(side)) assert.equal(Math.min(...result.map(t => t[axis])), 0);
      else
        assert.equal(Math.max(...result.map(t => t[axis] + B.tokenSpan(t))), axis === 'y' ? target.rows : target.cols);
      const back = B.edgeArrival(target, source, 'g'.repeat(280), B.OPPOSITE[side], -3, result);
      for (let i = 0; i < party.length; i++) {
        assert.equal(back[i][parallel], party[i][parallel]);
        assert.equal(back[i][axis] - back[0][axis], party[i][axis] - party[0][axis]);
      }
    });

test('arrival: desfase de columnas/filas y búsqueda cercana con formación intacta', () => {
  const source = { cols: 20, rows: 14 },
    target = { cols: 30, rows: 20 };
  for (const side of ['n', 's', 'e', 'w']) {
    const party = [
      { id: '1', x: 6, y: 6, size: 1 },
      { id: '2', x: 8, y: 7, size: 1 },
      { id: '3', x: 6, y: 8, size: 1 },
    ];
    const result = B.edgeArrival(source, target, 'g'.repeat(600), side, 3, party);
    for (let i = 0; i < party.length; i++) {
      assert.equal(
        'ns'.includes(side) ? result[i].x : result[i].y,
        ('ns'.includes(side) ? party[i].x : party[i].y) + 3,
      );
    }
    const back = B.edgeArrival(target, source, 'g'.repeat(280), B.OPPOSITE[side], -3, result);
    assert.equal(back[2].y - back[0].y, party[2].y - party[0].y);
    assert.equal(back[1].x - back[0].x, party[1].x - party[0].x);
  }
  const party = [
    { id: '1', x: 4, y: 13, size: 1 },
    { id: '2', x: 6, y: 12, size: 1 },
  ];
  const result = B.edgeArrival(source, target, 'g'.repeat(600), 's', 5, party);
  assert.deepEqual(
    result.map(t => [t.x, t.y]),
    [
      [9, 1],
      [11, 0],
    ],
  );
  const blocked = B.paint(target, 'g'.repeat(600), [[9, 1]], 'W');
  const nearby = B.edgeArrival(source, target, blocked, 's', 5, party);
  assert.equal(nearby[1].x - nearby[0].x, 2);
  assert.equal(nearby[1].y - nearby[0].y, -1);
  assert.ok(nearby.every(t => B.seamWalkable(B.at(target, blocked, t.x, t.y))));
  assert.throws(() => B.edgeArrival(source, target, '#'.repeat(600), 's', 5, party), /lugar libre/);
});

test('terrainPatch y ajustes conservan edges y metadatos del edificio', () => {
  const source = fs.readFileSync(require.resolve('../board.js'), 'utf8');
  const patch = source.slice(
    source.indexOf('const terrainPatch ='),
    source.indexOf('// ---------- Fichas automáticas'),
  );
  assert.match(patch, /edges: BC.edges\(S.edges, S.maps, S.mapId\)/);
  assert.match(patch, /\.\.\.currentMap\(\)\?\.terrain/);
  assert.match(source, /edges: BC.edges\(m.terrain\?\.edges, S.maps, m.id\)/);
});

test('arrival: mapas de distinta profundidad, imágenes vacías y obstáculos del destino', () => {
  const source = { cols: 20, rows: 200 },
    target = { cols: 20, rows: 14 },
    party = [
      { id: '1', x: 4, y: 199, size: 1 },
      { id: '2', x: 4, y: 0, size: 1 },
    ];
  const result = B.edgeArrival(source, target, 'g'.repeat(280), 's', 0, party);
  assert.deepEqual(
    result.map(t => [t.x, t.y]),
    [
      [4, 13],
      [4, 0],
    ],
  );
  assert.throws(() => B.edgeArrival(source, target, '.'.repeat(280), 's', 0, party), /lugar libre/);
  assert.equal(B.edgeArrival(source, target, '.'.repeat(280), 's', 0, party, [], [], [], true).length, 2);
  const one = [{ id: '1', x: 4, y: 199, size: 1 }],
    occupied = [{ x: 4, y: 0, size: 1 }];
  const free = B.edgeArrival(source, target, 'g'.repeat(280), 's', 0, one, occupied, [], [[3, 0, 'table', 0]]);
  assert.ok(!B.overlaps(free[0], occupied[0]));
  const [w, h] = P.footprint('table', 0);
  assert.ok(!B.overlaps(free[0], { x: 3, y: 0, size: Math.max(w, h) }));
});
