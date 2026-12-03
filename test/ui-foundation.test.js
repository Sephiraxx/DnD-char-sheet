const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { KEY, read } = require('../ui-style');
const icons = require('../icons');

const LEGACY = 'dnd-board-spell-effects';
const source = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const pages = ['app.html', 'dm.html', 'board.html', 'compendium.html', 'recover.html'];
const ui = [
  'combat-ui.js',
  'dm.js',
  'party-view.js',
  'print-sheet.js',
  'table-ui.js',
  'checks.js',
  'creator.js',
  'dm-tools-ui.js',
  'item-ref.js',
  'levelup.js',
  'magic-ui.js',
  'app.js',
  'monsters-ui.js',
  'rolls-ui.js',
  'attack-ui.js',
  'library-ui.js',
  'sound.js',
  'party-ui.js',
  'table-extras.js',
  'app.html',
  'dm.html',
];
const storage = (entries = {}) => {
  const data = new Map(Object.entries(entries));
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
};

function boot(localStorage) {
  const listeners = {};
  const document = {
    documentElement: { dataset: {} },
    querySelectorAll: () => [],
    addEventListener: (type, cb) => (listeners[type] = cb),
  };
  const window = { localStorage, addEventListener: (type, cb) => (listeners[type] = cb) };
  vm.runInNewContext(source('ui-style.js'), { document, window, localStorage });
  return { root: document.documentElement, listeners };
}

test('la interfaz arranca en Pixelado antes de que se cargue el resto de la página', () => {
  const device = storage();
  assert.equal(boot(device).root.dataset.uiStyle, 'pixel');
  assert.equal(device.getItem(KEY), 'pixel');
  for (const page of pages) {
    const html = source(page);
    assert.match(html, /<script src="\.\/ui-style\.js"><\/script>/, page);
    assert.ok(html.indexOf('./ui-style.js') < html.indexOf('rel="stylesheet"'), page);
    assert.match(html, /<script src="\.\/icons\.js" defer><\/script>/, page);
  }
});

test('la portada usa el kit Limpio sin cargar la preferencia de la app', () => {
  const html = source('index.html');
  assert.match(html, /<html\b[^>]*\bdata-ui-style="clean"/);
  assert.match(html, /<link rel="stylesheet" href="\.\/theme\.css"/);
  assert.match(html, /<script src="\.\/icons\.js" defer><\/script>/);
  assert.doesNotMatch(html, /\/ui-style\.js|\bdata-ui-style-select\b/);
});

test('cambiar el selector escribe una sola preferencia y la aplica al html y a las otras pestañas', () => {
  const device = storage();
  const first = boot(device);
  const second = boot(device);
  first.listeners.change({ target: { matches: selector => selector === '[data-ui-style-select]', value: 'clean' } });
  assert.equal(first.root.dataset.uiStyle, 'clean');
  assert.equal(device.getItem(KEY), 'clean');
  assert.equal(boot(device).root.dataset.uiStyle, 'clean');
  second.listeners.storage({ key: KEY, storageArea: device });
  assert.equal(second.root.dataset.uiStyle, 'clean');
  assert.equal(device.getItem(LEGACY), null);
});

test('la migración toma hudStyle una vez y conserva las demás preferencias del tablero', () => {
  const device = storage({ [LEGACY]: JSON.stringify({ hudStyle: 'clean', shake: false, pixelTerrain: true }) });
  assert.equal(read(device), 'clean');
  assert.deepEqual(JSON.parse(device.getItem(LEGACY)), { shake: false, pixelTerrain: true });
  device.setItem(KEY, 'pixel');
  device.setItem(LEGACY, JSON.stringify({ hudStyle: 'clean' }));
  assert.equal(read(device), 'pixel');
  assert.equal(read(storage({ [LEGACY]: '{"hudStyle":"pixel"}' })), 'pixel');
});

test('el arranque tolera almacenamiento bloqueado y preferencias inválidas', () => {
  const denied = () => {
    throw new Error('denied');
  };
  assert.equal(boot({ getItem: denied }).root.dataset.uiStyle, 'pixel');
  assert.equal(read({ getItem: key => (key === LEGACY ? '{"hudStyle":"clean"}' : null), setItem: denied }), 'clean');
  assert.equal(read(storage({ [KEY]: 'stale', [LEGACY]: '{' })), 'pixel');
});

test('cada icono compartido tiene una variante de línea y una máscara de píxeles', () => {
  assert.equal(new Set(icons.names).size, icons.names.length);
  for (const name of icons.names) {
    const clean = icons.variant(name, 'clean');
    const pixel = icons.variant(name, 'pixel');
    assert.match(clean, /class="ui-icon-line".+<(?:path|circle|rect)\b/, name);
    assert.match(pixel, /class="ui-icon-pixel".+<path d="M[^"]+"/, name);
    assert.doesNotMatch(clean + pixel, /undefined|null/, name);
    assert.equal(icons.html(name).includes(clean + pixel), true, name);
  }
  assert.match(
    icons.html('lock', { label: 'Trabado "por turno"' }),
    /role="img" aria-label="Trabado &quot;por turno&quot;"/,
  );
  assert.match(icons.html('lock'), /aria-hidden="true"/);
  assert.equal(icons.html('inexistente'), '');
  const literalName =
    /(?:\b(?:UIIcons\.(?:html|element)|hud(?:Icon|Button))\('([\w-]+)'|data-ui-icon="([\w-]+)"|faceIcon: '([\w-]+)')/g;
  for (const file of [...ui, 'board.js', 'board-dm.js']) {
    for (const [, call, hook, face] of source(file).matchAll(literalName)) {
      assert.ok(icons.names.includes(call || hook || face), file + ' · ' + (call || hook || face));
    }
  }
});

test('las vistas usan iconos compartidos para los glifos del inventario de UI', () => {
  // Estas fuentes son plantillas y controladores. Los textos libres y los catálogos se cargan como datos.
  const glyphs = /[★☆✓✗✦⚔⚠❚🔊🔇⚑🔒📌✚⛨❖✧🪽🌊♛🏹✉☾✸✺📚]|\p{Extended_Pictographic}|\uFE0F/u;
  for (const file of ui) {
    const lines = source(file).split(/\r?\n/);
    for (const [index, line] of lines.entries()) {
      assert.doesNotMatch(line, glyphs, file + ':' + (index + 1));
    }
  }
});
