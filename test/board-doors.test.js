const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const B = require('../board-core');
const { load, fixture } = require('./load');
const g = { cols: 5, rows: 4 },
  cells = 'f'.repeat(7) + 'L' + 'f'.repeat(12),
  wall = [2, 1, 3, 1, 1],
  ref = '2,1';
const tools = { inventory: [{ name: 'Herramientas de ladrón', qty: 1, location: 'Mochila' }] };
test('locks: normalize defaults, limits, unbreakable, key and notice', () => {
  assert.deepEqual(B.normLock(), { pickDC: 15, breakDC: 20, key: '', notify: true, broken: false });
  assert.deepEqual(B.normLock({ pickDC: -1, breakDC: null, key: ' Llave ', notify: false }), {
    pickDC: 15,
    breakDC: null,
    key: 'Llave',
    notify: false,
    broken: false,
  });
  assert.equal(B.normLock({ pickDC: 101, breakDC: 'garbage', key: 9 }).pickDC, 15);
});
test('locks: orphaned cell and wall records are dropped, locked paint receives defaults', () => {
  const locks = B.normLocks(g, cells, [wall], {
    '0,0': { pickDC: 4 },
    'w:0,0,1,0': { pickDC: 6 },
    '2,1': { pickDC: 12 },
  });
  assert.deepEqual(Object.keys(locks), [ref]);
  assert.equal(locks[ref].pickDC, 12);
  assert.deepEqual(B.normLocks(g, 'f'.repeat(20), [], locks), {});
  assert.equal(B.normLocks(g, cells, [], {})[ref].pickDC, 15);
});
test('doors: stable wall keys use rounded coordinates and ignore direction', () => {
  assert.equal(B.wallDoorKey([3.001, 1, 2, 1, 3]), B.wallDoorKey(wall));
});
test('doors: parallel edge and crossing wall doors join the painted door', () => {
  for (const w of [wall, [2.5, 1, 2.5, 2, 1], [2, 1.5, 3, 1.5, 1]]) {
    const group = B.doorGroup(g, cells, [w], B.wallDoorKey(w));
    assert.equal(group.key, ref);
    assert.deepEqual(group.cells, [ref]);
    assert.deepEqual(group.walls, [0]);
  }
  assert.equal(B.doorGroup(g, cells, [[1, 1, 2, 1, 1]], 'w:1,1,2,1').cells.length, 0);
});
test('doors: perpendicular edges and corner touches never group, following the pixel doorway orientation', () => {
  const grid = { cols: 5, rows: 5 };
  for (const vertical of [false, true]) {
    const terrain = vertical ? 'ff#ffff#ffffLffff#ffff#ff' : 'ffffffffff##L##ffffffffff';
    const parallel = vertical
      ? [
          [2, 2, 2, 3, 1],
          [3, 2, 3, 3, 1],
        ]
      : [
          [2, 2, 3, 2, 1],
          [2, 3, 3, 3, 1],
        ];
    const perpendicular = vertical
      ? [
          [2, 2, 3, 2, 1],
          [2, 3, 3, 3, 1],
        ]
      : [
          [2, 2, 2, 3, 1],
          [3, 2, 3, 3, 1],
        ];
    for (const w of parallel) assert.deepEqual(B.doorGroup(grid, terrain, [w], B.wallDoorKey(w)).cells, ['2,2']);
    for (const w of [...perpendicular, [1, 1, 2, 2, 1], [3, 3, 4, 4, 1], [1, 2, 2, 2, 1]]) {
      assert.deepEqual(B.doorGroup(grid, terrain, [w], B.wallDoorKey(w)).cells, []);
      const normalized = B.doorTerrain(grid, { cells: terrain, walls: [w] });
      assert.equal(normalized.walls[0][4], 1, 'an adjacent locked cell does not lock this door');
      assert.equal(B.setDoorState(grid, terrain, [w], B.wallDoorKey(w), 'O').cells, terrain);
    }
    const solid = perpendicular.map(w => [...w.slice(0, 4), 0]);
    assert.deepEqual(B.doorTerrain(grid, { cells: terrain, walls: solid }).walls, solid);
  }
});

test('doors: grouped movement and sight match the terrain doorway when closed, locked and opened from either alias', () => {
  const grid = { cols: 5, rows: 5 };
  for (const vertical of [false, true]) {
    const terrain = vertical ? 'ff#ffff#ffffDffff#ffff#ff' : 'ffffffffff##D##ffffffffff';
    const segments = vertical
      ? [
          [2, 2, 2, 3, 1],
          [2.5, 2, 2.5, 3, 1],
        ]
      : [
          [2, 2, 3, 2, 1],
          [2, 2.5, 3, 2.5, 1],
        ];
    const path = vertical
      ? [
          { x: 1, y: 2 },
          { x: 2, y: 2 },
          { x: 3, y: 2 },
        ]
      : [
          { x: 2, y: 1 },
          { x: 2, y: 2 },
          { x: 2, y: 3 },
        ];
    const viewers = [{ x: path[0].x + 0.5, y: path[0].y + 0.5, range: Infinity }];
    for (const w of segments)
      for (const ref of ['2,2', B.wallDoorKey(w)])
        for (const state of ['D', 'L', 'O']) {
          const grouped = B.setDoorState(grid, terrain, [w], ref, state);
          const plain = B.setDoorState(grid, terrain, [], '2,2', state);
          const passable = map =>
            path.every(p => B.roomFor(grid, map.cells, { ...p, size: 1 }, [])) && !B.wallOnPath(map.walls, path);
          assert.equal(passable(grouped), state === 'O');
          assert.equal(passable(grouped), passable(plain));
          assert.deepEqual(
            B.visibleCells(grid, grouped.cells, grouped.walls, viewers),
            B.visibleCells(grid, plain.cells, [], viewers),
          );
          const target = path[2];
          assert.equal(
            B.visibleCells(grid, grouped.cells, grouped.walls, viewers)[target.y * grid.cols + target.x],
            state === 'O' ? 1 : 0,
          );
        }
  }
});

test('doors: opening, closing and locking either representation changes both', () => {
  for (const state of ['O', 'D', 'L'])
    for (const key of [ref, B.wallDoorKey(wall)]) {
      const next = B.setDoorState(g, cells, [wall], key, state);
      assert.equal(next.cells[7], state);
      assert.equal(next.walls[0][4], { D: 1, O: 2, L: 3 }[state]);
    }
});
test('doors: normalization merges state and lock aliases exactly once, including several segments', () => {
  const walls = [wall, [2, 2, 3, 2, 2]],
    key = B.wallDoorKey(wall);
  const normalized = B.doorTerrain(g, { cells, walls, locks: { [key]: { pickDC: 12, key: 'Hierro' } } });
  assert.equal(normalized.cells[7], 'L');
  assert.deepEqual(
    normalized.walls.map(w => w[4]),
    [3, 3],
  );
  assert.deepEqual(Object.keys(normalized.locks), [ref]);
  assert.equal(normalized.locks[ref].pickDC, 12);
  assert.deepEqual(B.doorTerrain(g, normalized), normalized);
});
test('doors: a solid wall crossing a painted door is cut to the opening', () => {
  const out = B.doorTerrain(g, { cells, walls: [[0, 1, 5, 1, 0]] });
  assert.equal(out.walls.filter(B.isWallDoor).length, 1);
  assert.deepEqual(out.walls.find(B.isWallDoor), [2, 1, 3, 1, 3]);
  assert.equal(out.walls.filter(w => w[4] === 0).length, 2);
});
test('locks: JSON persistence preserves settings and broken state', () => {
  const map = B.doorTerrain(g, {
    cells,
    walls: [wall],
    locks: { [ref]: { pickDC: 12, breakDC: null, key: 'Llave', notify: false, broken: true } },
  });
  assert.deepEqual(B.doorTerrain(g, JSON.parse(JSON.stringify(map))), map);
});
test('tools: inventory requires a carried, nonzero tool; id and accent insensitive name work', () => {
  assert.equal(B.hasThievesTools(tools), true);
  assert.equal(B.hasThievesTools({ inventory: [] }), false);
  assert.equal(B.hasThievesTools({ inventory: [{ name: 'Herramientas de ladron', qty: 0 }] }), false);
  assert.equal(B.hasThievesTools({ inventory: [{ name: 'Renombrada', equipmentId: 'thieves-tools', qty: 1 }] }), true);
  assert.equal(
    B.hasThievesTools({ inventory: [{ name: 'Herramientas de ladrón', qty: 1, location: 'Guardado' }] }),
    false,
  );
});
for (const [name, tool, expert, want] of [
  ['none', false, false, 3],
  ['proficient', true, false, 5],
  ['expertise', true, true, 7],
])
  test('tools: Dexterity bonus ' + name, () => {
    const env = load(),
      s = env.Rules.validate(fixture('wizard-3.json'));
    s.abilities.dex = 16;
    s.extraProfs = { tool: tool ? ["thieves' tools"] : [], expertise: expert ? ["thieves' tools"] : [] };
    assert.equal(B.thievesBonus(s, env.Rules, env.Grants), want);
  });
test('locks: picking compares total to hidden DC without automatic natural successes', () => {
  assert.equal(B.resolveLock({ pickDC: 15 }, 'pick', 14, tools).success, false);
  assert.equal(B.resolveLock({ pickDC: 15 }, 'pick', 15, tools).success, true);
  assert.equal(B.resolveLock({ pickDC: 30 }, 'pick', 20, tools).success, false);
  assert.equal(B.resolveLock({}, 'pick', 99, { inventory: [] }).success, false);
  assert.equal(B.resolveLock({}, 'pick', NaN, tools).success, false);
});
test('locks: breaking makes noise on failure and leaves a broken, open door on success', () => {
  const fail = B.resolveLock({}, 'break', 19, {}),
    pass = B.resolveLock({}, 'break', 20, {});
  assert.equal(fail.success, false);
  assert.equal(fail.loud, true);
  assert.equal(fail.state, 'L');
  assert.equal(pass.state, 'O');
  assert.equal(pass.lock.broken, true);
  assert.equal(pass.loud, true);
  assert.equal(B.resolveLock({ breakDC: null }, 'break', 99, {}).success, false);
});
test('locks: key must match a carried item and needs no roll', () => {
  const lock = { key: 'Llave de hierro' },
    s = { inventory: [{ name: ' LLAVE de hierro ', qty: 1 }] };
  assert.equal(B.resolveLock(lock, 'key', undefined, s).state, 'O');
  assert.equal(B.resolveLock(lock, 'key', undefined, { inventory: [] }).success, false);
  assert.equal(B.resolveLock({}, 'key', undefined, s).success, false);
});
test('locks: creature checks resolve against the same DC', () => {
  assert.equal(B.resolveLock({ pickDC: 12 }, 'pick', 12, null, true).success, true);
  assert.equal(B.resolveLock({ breakDC: 15 }, 'break', 14, null, true).success, false);
});
test('locks: campaign archive and restore retain map lock settings', async () => {
  const env = load(['campaign-archive.js']);
  const terrain = B.doorTerrain(g, {
    cells,
    walls: [wall],
    locks: { [ref]: { pickDC: 12, breakDC: null, key: 'Llave', notify: false } },
  });
  let saved;
  env.Cloud = {
    party: async () => ({
      viewerIsDM: true,
      campaign: { name: 'Cripta', dm_id: 'dm', settings: {} },
      characters: [],
      enemyNpcs: [],
      homebrew: [],
    }),
    board: async () => ({
      board: { map_id: 'a' },
      maps: [{ id: 'a', name: 'Cripta', sort: 0, grid: g, terrain, fog: {} }],
      tokens: [],
    }),
    preparedEncounters: async () => [],
    createCampaign: async () => ({ id: 'new' }),
    cleanSettings: s => s,
    restoreCampaignArchive: async (_, a) => {
      saved = a;
    },
    savePreparedEncounter: async () => {},
    importPreparedEncounters: async () => {},
  };
  const archive = await env.CampaignArchive.build('table');
  assert.deepEqual(JSON.parse(JSON.stringify(archive.maps[0].terrain.locks)), terrain.locks);
  await env.CampaignArchive.restore(archive, 'Copia');
  assert.deepEqual(JSON.parse(JSON.stringify(saved.maps[0].terrain.locks)), terrain.locks);
});

test('pixel doors: shared palette, no stroke graphics, length and direction follow the segment', () => {
  const A = require('../board-art'),
    ops = [];
  const ctx = {
    save() {},
    restore() {},
    translate(...a) {
      ops.push(['translate', ...a]);
    },
    rotate(a) {
      ops.push(['rotate', a]);
    },
    scale(...a) {
      ops.push(['scale', ...a]);
    },
    fillRect(...a) {
      ops.push(['rect', this.fillStyle, ...a]);
    },
  };
  A.drawPixelDoor(ctx, [2, 1, 2, 3, 1], 32, 'D');
  assert.deepEqual(ops[0], ['translate', 64, 32]);
  assert.deepEqual(ops[1], ['rotate', Math.PI / 2]);
  assert.deepEqual(ops[2], ['scale', 2, 1]);
  assert.ok(ops.some(o => o[0] === 'rect' && o[1] === '#8e653e'));
  assert.ok(ops.some(o => o[0] === 'rect' && o[1] === '#d5bc7a'));
  const closed = ops.filter(o => o[0] === 'rect');
  ops.length = 0;
  A.drawPixelDoor(ctx, [0, 0, 1, 0, 2], 32, 'O');
  assert.notDeepEqual(
    ops.filter(o => o[0] === 'rect'),
    closed,
  );
});

test('standalone door roll uses the existing dialog with conditions, inspiration, bonus dice and physical d20', () => {
  const env = load(),
    vm = require('node:vm');
  vm.runInContext(fs.readFileSync(require('node:path').join(__dirname, '../rolls-ui.js'), 'utf8'), env);
  const ui = vm.runInContext('RollUI', env),
    s = env.Rules.validate(fixture('wizard-3.json'));
  s.exhaustion = 1;
  s.heroicInspiration = true;
  s.bonusDice = [{ id: 'bonus', die: 4, kind: 'check' }];
  let html, submit, result;
  ui.d20({
    title: 'Forzar la cerradura',
    label: 'Forzar la cerradura',
    bonus: 5,
    ability: 'dex',
    share: false,
    onDone: r => {
      result = r;
    },
    environment: {
      state: s,
      modal: (_, h, fn) => {
        html = h;
        submit = fn;
      },
      d20: n => n,
      die: () => 4,
      commit: (_, change) => change(s),
      show: () => {},
    },
  });
  assert.match(html, /Agotamiento 1/);
  assert.match(html, /name="heroic"/);
  assert.match(html, /name="myD20"/);
  assert.match(html, /name="adv" value="dis" checked/);
  const values = { myD20: '10', heroic: 'on', adv: 'dis', bonusOwn: '4' };
  submit({
    get: k => (k === 'bonusOwn-bonus' ? '4' : (values[k] ?? null)),
    getAll: k => (k === 'bonusDie' ? ['bonus'] : []),
    has: k => k === 'heroic',
  });
  assert.equal(result.total, 19);
  assert.equal(result.physical, true);
  assert.equal(s.heroicInspiration, false);
  assert.equal(s.bonusDice.length, 0);
});

test('locks: removing one representation keeps the shared lock until both doors are gone', () => {
  const lock = { pickDC: 12, key: 'Hierro' };
  const wallOnly = B.doorTerrain(g, {
    cells: 'f'.repeat(20),
    walls: [[...wall.slice(0, 4), 3]],
    locks: { [ref]: lock },
  });
  assert.equal(wallOnly.locks[B.wallDoorKey(wall)].pickDC, 12);
  const cellOnly = B.doorTerrain(g, { cells, walls: [], locks: { [ref]: lock } });
  assert.equal(cellOnly.locks[ref].key, 'Hierro');
  assert.deepEqual(B.doorTerrain(g, { cells: 'f'.repeat(20), walls: [], locks: wallOnly.locks }).locks, {});
});
