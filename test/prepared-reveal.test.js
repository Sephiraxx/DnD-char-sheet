const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm'),
  path = require('node:path');
const { load } = require('./load');

// El DM muestra una criatura de un encuentro preparado antes de lanzarlo: tiene que quedar visible
// aunque lleguen cambios de la mesa. Solo vuelve a ocultarse cuando sale de un combate.
test('a prepared monster the DM reveals stays visible until it leaves combat', async () => {
  const g = load();
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../party-view.js'), 'utf8'), g);
  g.window = g;
  g.BoardCore = require('../board-core');
  g.matchMedia = () => ({ matches: false });
  g.performance = performance;
  g.URLSearchParams = URLSearchParams;
  g.location.search = '';
  g.location.hash = '';
  // Los avisos (toast) se guardan para que un error dentro de ensureTokens no pase en silencio.
  g.toasts = [];
  const toastEl = {
    classList: { add() {}, remove() {} },
    replaceChildren: (...nodes) => g.toasts.push(nodes.map(n => n.text || '').join('')),
  };
  g.document = {
    body: { classList: { contains: () => false } },
    querySelector: sel => (sel === '#toast' ? toastEl : null),
    createElement: () => ({
      content: { firstElementChild: {} },
      setAttribute() {},
      classList: { add() {} },
      append(...parts) {
        this.text = parts.map(String).join('');
      },
    }),
    addEventListener() {},
  };
  g.addEventListener = () => {};
  const source = fs
    .readFileSync(path.join(__dirname, '../board.js'), 'utf8')
    .replace('    _state: () => S,', '    testEnsure:ensureTokens, _state: () => S,');
  vm.runInContext(source, g);
  const s = g.Board._state(),
    patches = [];
  g.Cloud = {
    hiddenTurnsReady: async () => true,
    updateToken: async (id, patch) => {
      patches.push({ id, ...patch });
      return [{ ...s.tokens.find(t => t.id === id), ...patch }];
    },
    updateCombatant: async () => {},
    addTokens: async () => [],
    removeToken: async () => {},
  };
  const boss = {
    id: 'boss',
    map_id: 'map',
    kind: 'monster',
    name: 'Ogro',
    stage: 'enc:e1:u1',
    hidden: false,
    x: 3,
    y: 3,
  };
  Object.assign(s, {
    isDM: true,
    id: 'mesa',
    mapId: 'map',
    board: { campaign_id: 'mesa', map_id: 'map' },
    maps: [{ id: 'map', name: 'Cripta', grid: { cols: 10, rows: 10 } }],
    party: { characters: [], combatants: [] },
    tokens: [boss],
  });

  await g.Board.testEnsure();
  await g.Board.testEnsure();
  assert.deepEqual(g.toasts, []);
  assert.deepEqual(patches, [], 'a revealed prepared monster is not hidden again by table updates');
  assert.equal(s.tokens[0].hidden, false);

  // Entra al combate y después sale: vuelve a esperar oculta.
  s.tokens = [{ ...s.tokens[0], combatant_id: 'c1' }];
  s.party = { characters: [], combatants: [{ id: 'c1', kind: 'monster', name: 'Ogro', hidden: false }] };
  await g.Board.testEnsure();
  s.tokens = [{ ...s.tokens[0], combatant_id: null }];
  s.party = { characters: [], combatants: [] };
  await g.Board.testEnsure();
  assert.deepEqual(
    patches.map(p => p.hidden),
    [true],
  );
  assert.equal(s.tokens[0].hidden, true);

  // Ya oculta: el DM la vuelve a mostrar y queda visible.
  s.tokens = [{ ...s.tokens[0], hidden: false }];
  await g.Board.testEnsure();
  assert.equal(patches.length, 1);
});
