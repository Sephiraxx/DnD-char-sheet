// Video de la portada (assets/showcase.*): ayudas para grabarlo desde la app real con Playwright.
// Servidor local, mesa simulada en memoria (sin Supabase), sin agregar elementos a la UI.
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const ROOT = path.join(__dirname, '../..');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
};
function serve() {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(ROOT, p === '/' ? '/index.html' : p);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      return res.end();
    }
    const size = fs.statSync(file).size;
    const headers = {
      'content-type': TYPES[path.extname(file)] || 'application/octet-stream',
      'accept-ranges': 'bytes',
    };
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    const start = range ? Number(range[1]) : 0;
    const end = range && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size) {
      res.writeHead(416, { 'content-range': `bytes */${size}` });
      return res.end();
    }
    headers['content-length'] = end - start + 1;
    if (range) headers['content-range'] = `bytes ${start}-${end}/${size}`;
    res.writeHead(range ? 206 : 200, headers);
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file, { start, end }).pipe(res);
  });
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server)));
}
const fixture = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/fixtures/wizard-3.json'), 'utf8'));
// Miniaturas de la party. Lyra y Bram usan las del paquete ya renderizado (assets/minis); Sera y Nim, las que el
// tablero esculpe a partir de la apariencia.
const packed = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/minis/index.json'), 'utf8'))
  .filter(e => typeof e.appearance === 'string')
  .map(e => JSON.parse(e.appearance));
const MINIS = {
  Lyra: packed.find(m => m.race === 'elf'),
  Bram: packed.find(m => m.race === 'dwarf'),
  Sera: {
    race: 'human',
    gender: 'woman',
    build: 'athletic',
    hair: 'braid',
    hairColor: '#7a4a2a',
    outfit: 'vestments',
    neck: 'holy',
    gear: 'hammer',
    offhand: 'shield',
    pose: 'ready',
    cloth: '#d8d2c0',
    accent: '#d9b46a',
  },
  Nim: {
    race: 'halfling',
    gender: 'man',
    build: 'small',
    hair: 'curls',
    hairColor: '#3b2a20',
    outfit: 'leathers',
    headwear: 'hood',
    headColor: '#2a3a34',
    belt: 'pouch',
    gear: 'dagger',
    offhand: 'dagger',
    pose: 'ready',
    cloth: '#33443d',
    accent: '#a8a8a8',
  },
};
const sheet = (name, classId, race, hp) => ({
  ...fixture,
  miniature: MINIS[name],
  name,
  classId,
  classSubclass: classId === 'wizard' ? fixture.classSubclass : '',
  race,
  hp,
});
const PARTY = [
  ['c1', 'p1', 'Lyra', 'wizard', 'Elfo · alto', 11],
  ['c2', 'p2', 'Bram', 'fighter', 'Enano · de las colinas', 17],
  ['c3', 'p3', 'Sera', 'cleric', 'Humano', 6],
  ['c4', 'p4', 'Nim', 'rogue', 'Mediano · piesligeros', 14],
];
function party() {
  const t = '2026-11-20T21:00:00Z';
  const characters = PARTY.map(([id, owner, name, cls, race, hp]) => ({
    id,
    owner_id: owner,
    name,
    data: sheet(name, cls, race, hp),
    updated_at: t,
  }));
  const combatants = [
    {
      id: 'k1',
      campaign_id: 'camp',
      kind: 'pc',
      character_id: 'c2',
      name: 'Bram',
      init: 19,
      tiebreak: 0,
      status: 'ileso',
      conditions: [],
      hidden: false,
      created_at: t,
    },
    {
      id: 'k2',
      campaign_id: 'camp',
      kind: 'monster',
      character_id: null,
      name: 'Ogro',
      init: 16,
      tiebreak: 0,
      status: 'herido',
      conditions: [],
      hidden: false,
      created_at: t,
    },
    {
      id: 'k3',
      campaign_id: 'camp',
      kind: 'pc',
      character_id: 'c1',
      name: 'Lyra',
      init: 14,
      tiebreak: 0,
      status: 'ileso',
      conditions: [],
      hidden: false,
      created_at: t,
    },
    {
      id: 'k4',
      campaign_id: 'camp',
      kind: 'monster',
      character_id: null,
      name: 'Goblin 1',
      init: 12,
      tiebreak: 0,
      status: 'ileso',
      conditions: [],
      hidden: false,
      created_at: t,
    },
    {
      id: 'k5',
      campaign_id: 'camp',
      kind: 'pc',
      character_id: 'c3',
      name: 'Sera',
      init: 9,
      tiebreak: 0,
      status: 'malherido',
      conditions: ['Asustado'],
      hidden: false,
      created_at: t,
    },
    {
      id: 'k6',
      campaign_id: 'camp',
      kind: 'pc',
      character_id: 'c4',
      name: 'Nim',
      init: 7,
      tiebreak: 0,
      status: 'ileso',
      conditions: [],
      hidden: false,
      created_at: t,
    },
  ];
  return {
    campaign: { id: 'camp', name: 'La Cripta del Rey Gris', code: 'GRIS42', dm_id: 'dm', settings: {} },
    members: [
      { user_id: 'dm', role: 'dm', display_name: 'DM', joined_at: t },
      ...PARTY.map(([, owner, name]) => ({ user_id: owner, role: 'player', display_name: name, joined_at: t })),
    ],
    characters,
    enemyNpcs: [],
    loot: [],
    homebrew: [],
    combatants,
    secrets: [
      { combatant_id: 'k2', campaign_id: 'camp', hp: 38, max_hp: 59, ac: 11, saves: {} },
      { combatant_id: 'k4', campaign_id: 'camp', hp: 7, max_hp: 7, ac: 15, saves: {} },
    ],
    encounter: { campaign_id: 'camp', active: true, round: 2, current_id: 'k3', updated_at: t },
    viewerIsDM: true,
  };
}
let eventId = 100;
const event = (author, kind, payload) => ({
  id: ++eventId,
  campaign_id: 'camp',
  author_id: author,
  kind,
  payload,
  target_character: null,
  visibility: 'all',
  created_at: new Date().toISOString(),
});
// Reemplaza cloud.js por una mesa en memoria; `extra` agrega funciones (código JS, como texto).
async function stubCloud(page, who, extra = '') {
  await page.route('**/config.js', r =>
    r.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
  );
  await page.route('**/cloud.js', r =>
    r.fulfill({
      contentType: 'application/javascript',
      body:
        fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8') +
        `
      // Lo que no se simula no llega a ningún servidor (y no muestra avisos de «mesa no configurada»).
      for (const k of Object.keys(Cloud)) if (Cloud[k]?.constructor?.name === 'AsyncFunction') Cloud[k] = async () => null;
      Object.assign(Cloud, {
        enabled: true,
        user: async () => ({ id: '${who}' }),
        currentUser: async () => ({ id: '${who}', is_anonymous: true }),
        party: async () => window.recParty(),
        events: async () => window.recEvents ? window.recEvents() : [],
        subscribe: async (_, handler) => { window.recChanged = handler; return () => {}; },
        subscribeBoard: async (_, handler, receive) => { window.boardChanged = handler; window.boardMessage = receive; return { send() {}, close() {} }; },
        board: async () => window.recBoard(),
        saveMap: async (c, row) => row,
        addTokens: async () => [],
        poseTokens: async (c, m, changes) => window.recPose(changes),
        updateToken: async (id, patch) => window.recPose([{ id, patch }]),
        preparedEncounters: async () => [],
        spellZones: async () => [],
        hiddenTurnsReady: async () => true,
        myDmTables: async () => [],
        backups: async () => [],
        libraryBooks: async () => [],
        libraryEntries: async () => [],
        applyUnloadedEnemyDamage: async () => false,
        post: async () => ({}),
      });
      ${extra}`,
    }),
  );
}
// Mueve el mouse de a poco hasta un elemento o punto, y hace clic.
async function glide(page, target, { steps = 18, click = true, pause = 250 } = {}) {
  let x, y;
  if (typeof target === 'string' || target?.boundingBox) {
    const loc = typeof target === 'string' ? page.locator(target).first() : target;
    await loc.scrollIntoViewIfNeeded().catch(() => {});
    const b = await loc.boundingBox();
    x = b.x + b.width / 2;
    y = b.y + b.height / 2;
  } else ({ x, y } = target);
  await page.mouse.move(x, y, { steps });
  await page.waitForTimeout(pause);
  if (click) await page.mouse.click(x, y);
}
module.exports = { serve, party, event, stubCloud, glide, fixture, sheet, PARTY, ROOT };
// Mapas generados con la misma herramienta del tablero.
globalThis.BoardProps = require(ROOT + '/board-props.js');
const Gen = require(ROOT + '/board-gen.js');
function boardData(type, seed, size, tokens, extra = {}) {
  const m = Gen.generate(type, { size, seed });
  return {
    board: { campaign_id: 'camp', map_id: 'map' },
    maps: [
      {
        id: 'map',
        name: m.name,
        sort: 0,
        grid: { cols: m.cols, rows: m.rows, ...(extra.grid || {}) },
        terrain: { cells: m.terrain, walls: [], props: m.props, ...(extra.terrain || {}) },
        fog: { on: false },
      },
    ],
    tokens: tokens.map(t => ({ map_id: 'map', size: 1, hidden: false, ...t })),
  };
}
module.exports.boardData = boardData;
module.exports.Gen = Gen;
// Encuadra la zona del mapa (en casillas) dentro de un rectángulo de la pantalla del tablero.
async function camera(page, [x0, y0, x1, y1], box) {
  await page.evaluate(
    ([x0, y0, x1, y1, box]) => {
      const S = Board._state(),
        c = Miniatures.boardCell,
        s = Math.min(box.width / ((x1 - x0) * c), box.height / ((y1 - y0) * c));
      S.view.s = s;
      S.view.x = box.left - x0 * c * s + (box.width - (x1 - x0) * c * s) / 2;
      S.view.y = box.top - y0 * c * s + (box.height - (y1 - y0) * c * s) / 2;
      S.touched = true;
      S.fitted = true;
      S.dirty = true;
    },
    [x0, y0, x1, y1, box],
  );
}
module.exports.camera = camera;

// Tablero en memoria: las fichas guardan cada movimiento, como la base de datos.
async function exposeBoard(ctx, board) {
  await ctx.exposeFunction('recBoard', () => board);
  await ctx.exposeFunction('recPose', changes =>
    changes.map(c =>
      Object.assign(
        board.tokens.find(t => t.id === c.id),
        c.patch,
      ),
    ),
  );
}
module.exports.exposeBoard = exposeBoard;

// Wait for the real renderers and every requested asset before the first retained frame.
async function ready(page, board = false) {
  await page.waitForFunction(() => document.documentElement.dataset.uiStyle === 'clean');
  await page.evaluate(() => document.fonts.ready);
  if (board) {
    await page.waitForFunction(() => window.Board?._state().mapId === 'map');
    await page.waitForFunction(() => window.BoardPixelFX && window.BoardPixelProps);
    await page.evaluate(() => {
      if (!BoardArt.pixelStyle()) throw new Error('Pixel terrain must be enabled');
      for (const prop of Board._state().props) {
        if (!BoardPixelProps.has(prop[2])) throw new Error('Missing pixel prop: ' + prop[2]);
      }
      for (const c of Board._state().party.characters) {
        const f = Miniatures.pixelFigure(c.data.miniature);
        if (
          !f ||
          !f
            .getContext('2d')
            .getImageData(0, 0, f.width, f.height)
            .data.some((n, i) => i % 4 === 3 && n)
        )
          throw new Error('Missing pixel miniature: ' + c.name);
      }
    });
  }
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    await Promise.all([...document.images].filter(i => i.getClientRects().length && i.currentSrc).map(i => i.decode()));
  });
  await page.waitForTimeout(350);
}
function recordingContext(browser, base, options) {
  return browser.newContext({
    ...options,
    serviceWorkers: 'block',
    storageState: {
      cookies: [],
      origins: [{ origin: new URL(base).origin, localStorage: [{ name: 'dnd-ui-style', value: 'clean' }] }],
    },
  });
}
async function at(page, x, y) {
  return page.evaluate(
    ([x, y]) => {
      const S = Board._state(),
        r = document.querySelector('#board').getBoundingClientRect();
      const c = Miniatures.boardCell * S.view.s;
      return { x: r.left + S.view.x + x * c, y: r.top + S.view.y + y * c };
    },
    [x, y],
  );
}
async function drag(page, from, to) {
  const a = await at(page, ...from),
    b = await at(page, ...to);
  await page.mouse.move(a.x, a.y, { steps: 12 });
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 28 });
  await page.mouse.up();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
}
module.exports.ready = ready;
module.exports.recordingContext = recordingContext;
module.exports.at = at;
module.exports.drag = drag;
