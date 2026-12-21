// Recorridos en un navegador real para fallas que las pruebas de lógica no ven (auditoría del 8/11/2026).
// Uso: npm run browser   (necesita Playwright con Chromium: npm i --no-save playwright && npx playwright install chromium)
// Corre también en GitHub Actions, en el trabajo «browser» de .github/workflows/check.yml.
// Sirve la carpeta en un puerto libre, abre la app en un origen limpio y falla con código 1 si algo no anda.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

function serve(root = ROOT) {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(root, pathname === '/' ? '/index.html' : pathname);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      return res.end();
    }
    const type = TYPES[path.extname(file)] || 'application/octet-stream';
    const headers = { 'content-type': type };
    if (type.startsWith('video/')) {
      const size = fs.statSync(file).size;
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
      headers['accept-ranges'] = 'bytes';
      if (range) {
        const start = Number(range[1]);
        const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
        if (start > end) {
          res.writeHead(416, { 'content-range': `bytes */${size}` });
          return res.end();
        }
        headers['content-range'] = `bytes ${start}-${end}/${size}`;
        headers['content-length'] = end - start + 1;
        res.writeHead(206, headers);
        return fs.createReadStream(file, { start, end }).pipe(res);
      }
      headers['content-length'] = size;
    }
    res.writeHead(200, headers);
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(ok => server.listen(0, '127.0.0.1', () => ok(server)));
}

const fixture = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/fixtures/wizard-3.json'), 'utf8'));
const checks = [];
const check = (name, ok, detail = '') => {
  checks.push({ name, ok, detail });
  console.log(`${ok ? 'ok  ' : 'FALLA'} ${name}${detail && !ok ? ' — ' + detail : ''}`);
};

// Comprueba que la pantalla para jugadores sigue sincronizando con la pestaña oculta,
// mientras el tablero de jugadores y la pantalla del DM siguen sin sondear ocultos.
async function hiddenTabSync(browser, base, errors) {
  const createContext = async userId => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
    await context.route('**/config.js', route =>
      route.fulfill({
        contentType: 'application/javascript',
        body: "window.CLOUD_CONFIG = { url: 'https://example.supabase.co', key: 'public' };",
      }),
    );
    await context.addInitScript(
      ({ userId, characterFixture }) => {
        let isHidden = false;
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => isHidden });
        Object.defineProperty(document, 'visibilityState', {
          configurable: true,
          get: () => (isHidden ? 'hidden' : 'visible'),
        });
        window.__setHidden = next => {
          isHidden = Boolean(next);
          document.dispatchEvent(new Event('visibilitychange'));
        };

        const origSetTimeout = window.setTimeout.bind(window);
        const origClearTimeout = window.clearTimeout.bind(window);
        const longTimers = new Map();
        window.__longTimers = longTimers;
        window.setTimeout = (fn, delay, ...args) => {
          const id = origSetTimeout(fn, delay, ...args);
          if (delay >= 5000 && typeof fn === 'function') longTimers.set(id, { fn: () => fn(...args), delay });
          return id;
        };
        window.clearTimeout = id => {
          longTimers.delete(id);
          return origClearTimeout(id);
        };
        window.__fireLongTimers = async delay => {
          const list = [...longTimers.entries()].filter(([, t]) => t.delay === delay);
          for (const [id, t] of list) {
            longTimers.delete(id);
            origClearTimeout(id);
            await t.fn();
          }
        };

        window.__db = {
          campaign: { id: 'mesa-oculta', name: 'Mesa oculta', code: 'OCULTA', dm_id: 'dm', settings: {} },
          character: {
            id: 'c1',
            campaign_id: 'mesa-oculta',
            owner_id: 'p1',
            name: 'Lyra',
            data: structuredClone(characterFixture),
            updated_at: '2026-01-01T00:00:00.000Z',
          },
          board: { campaign_id: 'mesa-oculta', map_id: 'm1' },
          map: {
            id: 'm1',
            campaign_id: 'mesa-oculta',
            name: 'Mapa oculto',
            sort: 0,
            grid: { cols: 12, rows: 8 },
            terrain: { cells: 'f'.repeat(96) },
            fog: { on: false },
          },
          token: {
            id: 't1',
            campaign_id: 'mesa-oculta',
            map_id: 'm1',
            kind: 'pc',
            character_id: 'c1',
            name: 'Lyra',
            x: 2,
            y: 2,
            size: 1,
            hidden: false,
            updated_at: '2026-01-01T00:00:00.000Z',
          },
        };
        window.__reads = { characters: 0, boards: 0, events: 0 };
        window.supabase = {
          createClient: (_url, _key, options) => {
            window.__clientOptions = options;
            const query = table => {
              const filters = [];
              const run = () => {
                const db = window.__db;
                if (table === 'characters') window.__reads.characters++;
                if (table === 'boards') window.__reads.boards++;
                if (table === 'events') window.__reads.events++;
                let rows = [];
                if (table === 'campaigns') rows = [structuredClone(db.campaign)];
                else if (table === 'characters') rows = [structuredClone(db.character)];
                else if (table === 'boards') rows = [structuredClone(db.board)];
                else if (table === 'maps') rows = [structuredClone(db.map)];
                else if (table === 'map_tokens') rows = [structuredClone(db.token)];
                rows = rows.filter(r =>
                  filters.every(([k, v]) => (Object.prototype.hasOwnProperty.call(r, k) ? r[k] === v : true)),
                );
                return rows;
              };
              const api = {
                select: () => api,
                eq: (k, v) => (filters.push([k, v]), api),
                in: () => api,
                not: () => api,
                is: () => api,
                gte: () => api,
                order: () => api,
                limit: () => api,
                range: () => api,
                update: () => api,
                insert: () => api,
                upsert: () => api,
                delete: () => api,
                maybeSingle: async () => ({ data: run()[0] ?? null, error: null }),
                single: async () => ({ data: run()[0] ?? null, error: null }),
                then: (resolve, reject) => Promise.resolve({ data: run(), error: null }).then(resolve, reject),
              };
              return api;
            };
            const mkChannel = () => {
              const ch = {
                on: () => ch,
                subscribe: cb => {
                  queueMicrotask(() => cb?.('SUBSCRIBED'));
                  return ch;
                },
                track: () => {},
                presenceState: () => ({}),
                send: async () => ({ status: 'ok' }),
              };
              return ch;
            };
            return {
              auth: { getSession: async () => ({ data: { session: { user: { id: userId } } } }) },
              from: query,
              channel: () => mkChannel(),
              removeChannel: async () => {},
            };
          },
        };
      },
      { userId, characterFixture: fixture },
    );
    return context;
  };

  // 1. Pantalla para jugadores
  {
    const ctx = await createContext('dm');
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`Oculta (pantalla): ${e.message}`));
    await page.goto(base + 'board.html?players=1#mesa-oculta');
    await page.locator('#player-screen-party .screen-roster li').waitFor();
    await page.waitForFunction(
      () =>
        window.Board?._state().tokens.length === 1 && [...window.__longTimers.values()].some(t => t.delay === 30000),
    );
    await page.waitForTimeout(350);
    const visibleState = await page.evaluate(() => ({
      worker: window.__clientOptions?.realtime?.worker === true,
      hasResyncTimer: [...window.__longTimers.values()].some(t => t.delay === 20000),
    }));
    await page.evaluate(() => window.__setHidden(true));
    const hasTimerWhenHidden = await page.evaluate(() =>
      [...window.__longTimers.values()].some(t => t.delay === 20000),
    );
    const beforeReads = await page.evaluate(() => ({ ...window.__reads }));
    await page.evaluate(() => {
      window.__db.character.data.hp = 9;
      window.__db.character.updated_at = '2026-01-02T00:00:00.000Z';
      window.__db.token.x = 7;
      window.__db.token.y = 5;
      window.__db.token.updated_at = '2026-01-02T00:00:00.000Z';
    });
    await page.evaluate(() => window.__fireLongTimers(30000));
    await page.waitForTimeout(350);
    await page.locator('#player-screen-party meter[value="9"]').waitFor();
    const afterSubscribeReads = await page.evaluate(() => ({ ...window.__reads }));
    await page.evaluate(() => window.__setHidden(false));
    const hasTimerAfterVisible = await page.evaluate(() =>
      [...window.__longTimers.values()].some(t => t.delay === 20000),
    );
    // Sin recarga periódica: cada recarga baja la mesa entera y gasta el egreso de Supabase.
    check(
      'Pantalla para jugadores: habilita worker en tiempo real, se pone al día oculta y nunca recarga la mesa periódicamente',
      visibleState.worker &&
        !visibleState.hasResyncTimer &&
        !hasTimerWhenHidden &&
        afterSubscribeReads.characters > beforeReads.characters &&
        !hasTimerAfterVisible,
      JSON.stringify({ visibleState, hasTimerWhenHidden, beforeReads, afterSubscribeReads, hasTimerAfterVisible }),
    );
    await ctx.close();
  }

  // 2. Tablero de jugador (sin ?players=1)
  {
    const ctx = await createContext('p1');
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`Oculta (tablero): ${e.message}`));
    await page.goto(base + 'board.html#mesa-oculta');
    await page.waitForFunction(
      () =>
        window.Board?._state().tokens.length === 1 && [...window.__longTimers.values()].some(t => t.delay === 30000),
    );
    await page.waitForTimeout(350);
    await page.evaluate(() => window.__setHidden(true));
    const before = await page.evaluate(() => ({
      reads: { ...window.__reads },
      worker: !!window.__clientOptions?.realtime?.worker,
      hasResyncTimer: [...window.__longTimers.values()].some(t => t.delay === 20000),
    }));
    await page.evaluate(() => window.__fireLongTimers(30000));
    await page.waitForTimeout(350);
    const after = await page.evaluate(() => ({ ...window.__reads }));
    check(
      'Tablero de jugador: no usa worker ni sondea mientras la pestaña está oculta',
      !before.worker &&
        !before.hasResyncTimer &&
        after.characters === before.reads.characters &&
        after.boards === before.reads.boards,
    );
    await ctx.close();
  }

  // 3. Pantalla del DM
  {
    const ctx = await createContext('dm');
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`Oculta (DM): ${e.message}`));
    await page.goto(base + 'dm.html#mesa-oculta');
    await page.waitForFunction(
      () =>
        (
          (document.querySelector('#main')?.textContent || '') +
          (document.querySelector('#breadcrumb')?.textContent || '')
        ).includes('Mesa oculta') && [...window.__longTimers.values()].some(t => t.delay === 30000),
    );
    await page.waitForTimeout(350);
    await page.evaluate(() => window.__setHidden(true));
    const before = await page.evaluate(() => ({
      reads: { ...window.__reads },
      worker: !!window.__clientOptions?.realtime?.worker,
      hasResyncTimer: [...window.__longTimers.values()].some(t => t.delay === 20000),
    }));
    await page.evaluate(() => window.__fireLongTimers(30000));
    await page.waitForTimeout(350);
    const after = await page.evaluate(() => ({ ...window.__reads }));
    check(
      'Pantalla del DM: no usa worker ni sondea mientras la pestaña está oculta',
      !before.worker &&
        !before.hasResyncTimer &&
        after.characters === before.reads.characters &&
        after.events === before.reads.events,
    );
    await ctx.close();
  }
}

// Paredes dibujadas: el DM traza una pared con una puerta en el tablero suelto y un jugador, en otra pestaña,
// no la atraviesa ni ve detrás hasta abrir la puerta desde al lado. Las dos pestañas comparten un tablero en memoria.
async function wallsAndDoors(browser, base, errors) {
  const store = {
    board: { campaign_id: 'cripta', map_id: 'map' },
    maps: [
      {
        id: 'map',
        name: 'Cripta',
        sort: 0,
        grid: { cols: 12, rows: 8, vision: { los: true } },
        terrain: { cells: 'f'.repeat(96), walls: [] },
        fog: { on: false },
      },
    ],
    tokens: [{ id: 't1', map_id: 'map', kind: 'pc', character_id: 'c1', name: 'Lyra', x: 2, y: 3, size: 1 }],
  };
  const party = {
    campaign: { id: 'cripta', name: 'Cripta', dm_id: 'dm', settings: {} },
    characters: [{ id: 'c1', owner_id: 'p1', name: 'Lyra', data: fixture }],
    combatants: [],
    members: [],
    secrets: [],
    encounter: null,
  };
  const pages = {};
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  await context.exposeFunction('wallsBoard', () => structuredClone(store));
  await context.exposeFunction('wallsParty', () => structuredClone(party));
  await context.exposeFunction('wallsSaveMap', (row, id) => {
    const map = store.maps.find(m => m.id === id);
    Object.assign(map, structuredClone(row));
    for (const page of Object.values(pages))
      page
        .evaluate(m => window.boardChanged('maps', { eventType: 'UPDATE', new: m }), structuredClone(map))
        .catch(() => {});
    return structuredClone(map);
  });
  await context.exposeFunction('wallsPose', changes =>
    changes.map(c =>
      structuredClone(
        Object.assign(
          store.tokens.find(t => t.id === c.id),
          c.patch,
        ),
      ),
    ),
  );
  await context.exposeFunction('wallsSend', (from, msg) => {
    for (const [who, page] of Object.entries(pages))
      if (who !== from) page.evaluate(m => window.boardMessage(m), msg).catch(() => {});
  });
  const open = async who => {
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(`Paredes (${who}): ${e.message}`));
    await page.route('**/config.js', route =>
      route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
    );
    await page.route('**/cloud.js', route =>
      route.fulfill({
        contentType: 'application/javascript',
        body:
          fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8') +
          `
        Object.assign(Cloud, {
          enabled: true,
          user: async () => ({ id: '${who}' }),
          party: async () => wallsParty(),
          board: async () => wallsBoard(),
          subscribe: async () => () => {},
          subscribeBoard: async (_, handler, receive) => {
            window.boardChanged = handler;
            window.boardMessage = receive;
            return { send: m => wallsSend('${who}', m), close() {} };
          },
          saveMap: async (_, row, id) => wallsSaveMap(row, id),
          poseTokens: async (_, map, changes) => wallsPose(changes),
          updateToken: async (id, patch) => wallsPose([{ id, patch }]),
          addTokens: async () => [],
          preparedEncounters: async () => [],
          spellZones: async () => [],
          hiddenTurnsReady: async () => true,
        });`,
      }),
    );
    await page.goto(base + 'board.html#cripta');
    await page.waitForFunction(() => window.Board?._state().mapId === 'map' && !!window.boardMessage);
    return (pages[who] = page);
  };
  const dm = await open('dm'),
    player = await open('p1');
  await dm.evaluate(() => {
    window.terrainPaints = { pixel: 0, illustrated: 0 };
    for (const [method, style] of [
      ['paintPixel', 'pixel'],
      ['paint', 'illustrated'],
    ]) {
      const paint = BoardArt[method];
      BoardArt[method] = (...args) => {
        window.terrainPaints[style]++;
        return paint(...args);
      };
    }
  });
  await dm.getByRole('button', { name: 'Editar mapa', exact: true }).click();
  await dm.getByRole('button', { name: 'Ajustes del tablero', exact: true }).click();
  const pixelGround = dm.getByLabel('Terreno y muebles pixelados');
  check('Terreno pixelado: ajuste activado por defecto en el tablero completo', await pixelGround.isChecked());
  await pixelGround.uncheck();
  await dm.waitForFunction(() => window.terrainPaints.illustrated > 0);
  await pixelGround.check();
  await dm.waitForFunction(() => window.terrainPaints.pixel > 0);
  check(
    'Terreno pixelado: cambiar la preferencia reconstruye la caché con el pintor elegido',
    await dm.evaluate(() => {
      const prefs = JSON.parse(localStorage.getItem('dnd-board-spell-effects'));
      return prefs.pixelTerrain && prefs.pixelMinis && terrainPaints.illustrated === 1 && terrainPaints.pixel === 1;
    }),
  );
  await dm.keyboard.press('Escape');
  // Punto de la pantalla en (x, y) casillas.
  const at = (page, x, y) =>
    page.evaluate(
      ([x, y]) => {
        const S = Board._state(),
          r = document.querySelector('#board').getBoundingClientRect(),
          c = Miniatures.boardCell * S.view.s;
        return { x: r.left + S.view.x + x * c, y: r.top + S.view.y + y * c };
      },
      [x, y],
    );
  const tap = async (page, x, y) => {
    const p = await at(page, x, y);
    await page.mouse.click(p.x, p.y);
  };
  const drag = async (page, [x0, y0], [x1, y1]) => {
    const a = await at(page, x0, y0),
      b = await at(page, x1, y1);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 10 });
    await page.mouse.up();
  };
  const sees = (x, y) =>
    player.evaluate(
      ([x, y]) => {
        const S = Board._state(),
          me = S.tokens[0];
        return BoardCore.sight(S.grid, S.terrain, S.walls, [{ x: me.x + 0.5, y: me.y + 0.5, range: Infinity }], [])[
          y * S.grid.cols + x
        ];
      },
      [x, y],
    );
  await dm.locator('[data-action=bd-tool][data-tool=walls]').click();
  // Dejá las puntas del muro a la vista entre el encabezado y las herramientas flotantes.
  await dm.keyboard.press('-');
  await dm.keyboard.press('-');
  await tap(dm, 6, 0);
  await tap(dm, 6, 8);
  await tap(dm, 6, 8);
  await dm.locator('[data-action=bd-wall-mode][data-v=door]').click();
  await drag(dm, [6, 3], [6, 4]);
  await player.waitForFunction(() => Board._state().walls.length === 3);
  check(
    'Paredes: el DM traza una pared y la puerta dibujada encima la corta',
    JSON.stringify(store.maps[0].terrain.walls) === '[[6,0,6,3,0],[6,4,6,8,0],[6,3,6,4,1]]',
    JSON.stringify(store.maps[0].terrain.walls),
  );
  check('Paredes: el jugador no ve detrás de la puerta cerrada', (await sees(9, 3)) === 0);
  await drag(player, [2.5, 3.5], [8.5, 1.5]);
  await player.locator('#toast').filter({ hasText: 'pared' }).waitFor();
  check('Paredes: el jugador no atraviesa la pared arrastrando', store.tokens[0].x === 2);
  await drag(player, [2.5, 3.5], [5.5, 3.5]);
  await player.waitForFunction(() => Board._state().tokens[0].x === 5);
  await tap(player, 6, 3.5);
  await player.waitForFunction(() => Board._state().walls.some(w => w[4] === 2));
  check(
    'Paredes: desde al lado, el jugador abre la puerta (la guarda la pantalla del DM) y ve a través',
    store.maps[0].terrain.walls.some(w => w.join() === '6,3,6,4,2') && (await sees(9, 3)) === 1,
  );
  await drag(player, [5.5, 3.5], [7.5, 3.5]);
  await player.waitForFunction(() => Board._state().tokens[0].x === 7);
  check('Paredes: por la puerta abierta se pasa', store.tokens[0].x === 7);
  // A oscuras, con 20 pies de luz propia y la visión en la oscuridad del elfo (60 pies): cerca, luz brillante;
  // más lejos, penumbra; detrás de la pared, nada. Se lee la capa de oscuridad que va encima del mapa.
  const darkness = await player.evaluate(() => {
    Board._state().grid.vision = { los: true, dark: true, light: 20 };
    const { mask } = Board._vision(),
      { win } = mask,
      cx = mask.dark.getContext('2d');
    return [
      [7.5, 3.5],
      [11.5, 7.5],
      [1.5, 7.5],
    ].map(
      ([x, y]) => cx.getImageData(Math.floor((x - win.x0) * win.res), Math.floor((y - win.y0) * win.res), 1, 1).data[3],
    );
  });
  check(
    'Luz: brillante al lado, penumbra lejos (visión en la oscuridad) y oscuridad total detrás de la pared',
    darkness[0] < 20 && darkness[1] > 60 && darkness[1] < 160 && darkness[2] > 240,
    darkness.join(),
  );
  // Luz del mapa: el DM pinta una zona oscura y pone una luz fija; queda guardado en el mapa.
  await dm.locator('[data-action=bd-tool][data-tool=light]').click();
  await dm.locator('[data-action=bd-light-mode][data-v=n]').click();
  await dm.getByRole('button', { name: 'Plegar opciones' }).click();
  await tap(dm, 10.5, 6.5);
  await dm.getByRole('button', { name: 'Mostrar opciones' }).click();
  await dm.locator('[data-action=bd-light-mode][data-v=place]').click();
  await tap(dm, 3, 6);
  await dm.waitForFunction(() => !Object.keys(Board._state().pending).length);
  const terrain = store.maps[0].terrain;
  check(
    'Luz: el DM pinta una zona oscura y pone una luz fija, y el mapa las guarda',
    terrain.ambient[6 * 12 + 10] === 'n' && JSON.stringify(terrain.lights) === '[[3,6,40]]',
    JSON.stringify({ ambient: terrain.ambient, lights: terrain.lights }),
  );
  // Lo explorado: con la opción, la pantalla del jugador recuerda lo que vio.
  await player.evaluate(() => {
    Board._state().grid.vision = { los: true, memory: true };
    Board._vision();
  });
  await player.waitForFunction(() =>
    Object.keys(localStorage).some(k => k.startsWith('dnd-board-explored-cripta-map')),
  );
  check('Lo explorado: la pantalla del jugador lo guarda en el dispositivo', true);
  await context.close();
}

async function offTurnDrag(browser, base, errors) {
  const store = {
    board: { campaign_id: 'turno', map_id: 'map' },
    maps: [
      {
        id: 'map',
        name: 'Arena',
        sort: 0,
        grid: { cols: 12, rows: 8, vision: { los: false } },
        terrain: { cells: 'f'.repeat(96), walls: [] },
        fog: { on: false },
      },
    ],
    tokens: [
      {
        id: 't1',
        map_id: 'map',
        kind: 'pc',
        character_id: 'c1',
        combatant_id: 'cb1',
        name: 'Lyra',
        x: 3,
        y: 4,
        size: 1,
      },
      { id: 't2', map_id: 'map', kind: 'monster', combatant_id: 'cb2', name: 'Trasgo', x: 7, y: 4, size: 1 },
    ],
  };
  const party = {
    campaign: { id: 'turno', name: 'Arena', dm_id: 'dm', settings: {} },
    characters: [{ id: 'c1', owner_id: 'p1', name: 'Lyra', data: fixture }],
    combatants: [
      { id: 'cb1', kind: 'pc', character_id: 'c1', name: 'Lyra', init: 12 },
      { id: 'cb2', kind: 'monster', name: 'Trasgo', init: 18 },
    ],
    members: [],
    secrets: [],
    encounter: { active: true, round: 1, current_id: 'cb2' },
  };
  const sent = [];
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  try {
    await context.exposeFunction('turnBoard', () => structuredClone(store));
    await context.exposeFunction('turnParty', () => structuredClone(party));
    await context.exposeFunction('turnPose', changes =>
      changes.map(c =>
        structuredClone(
          Object.assign(
            store.tokens.find(t => t.id === c.id),
            c.patch,
          ),
        ),
      ),
    );
    await context.exposeFunction('turnSend', msg => sent.push(msg));
    await context.route('**/config.js', route =>
      route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
    );
    await context.route('**/cloud.js', route =>
      route.fulfill({
        contentType: 'application/javascript',
        body:
          fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8') +
          `
        Object.assign(Cloud, {
          enabled: true,
          user: async () => ({ id: 'p1' }),
          party: async () => turnParty(),
          board: async () => turnBoard(),
          subscribe: async () => () => {},
          subscribeBoard: async () => ({ send: m => turnSend(m), close() {} }),
          saveMap: async (_, row) => row,
          poseTokens: async (_, map, changes) => turnPose(changes),
          updateToken: async (id, patch) => turnPose([{ id, patch }]),
          addTokens: async () => [],
          preparedEncounters: async () => [],
          spellZones: async () => [],
          hiddenTurnsReady: async () => true,
        });`,
      }),
    );
    const player = await context.newPage();
    player.on('pageerror', e => errors.push(`Turno (${e.message})`));
    await player.goto(base + 'board.html#turno');
    await player.waitForFunction(() => window.Board?._state().mapId === 'map');
    const at = (x, y) =>
      player.evaluate(
        ([x, y]) => {
          const S = Board._state(),
            r = document.querySelector('#board').getBoundingClientRect(),
            c = Miniatures.boardCell * S.view.s;
          return { x: r.left + S.view.x + x * c, y: r.top + S.view.y + y * c };
        },
        [x, y],
      );
    const a = await at(3.5, 4.5),
      b = await at(5.5, 4.5);
    await player.mouse.move(a.x, a.y);
    await player.mouse.down();
    await player.mouse.move(b.x, b.y, { steps: 10 });
    const midOffTurn = await player.evaluate(() => ({
      drag: Board._state().drag,
      token: Board._state().tokens.find(t => t.id === 't1'),
    }));
    await player.mouse.up();
    await player.locator('#toast').filter({ hasText: 'Todavía no es tu turno' }).waitFor();
    check(
      'Combate: fuera de turno el jugador no inicia arrastre ni emite movimiento',
      midOffTurn.drag === null &&
        midOffTurn.token.x === 3 &&
        midOffTurn.token.y === 4 &&
        store.tokens[0].x === 3 &&
        !sent.some(m => m.t === 'drag'),
    );

    await player.mouse.click(a.x, a.y);
    await player.locator('#board-card').waitFor({ state: 'visible' });
    check(
      'Combate: fuera de turno tocar la ficha igual la selecciona y abre su tarjeta',
      (await player.evaluate(() => Board._state().sel)) === 't1',
    );

    party.encounter.current_id = 'cb1';
    await player.evaluate(() => {
      Board._state().party.encounter.current_id = 'cb1';
    });
    await player.mouse.move(a.x, a.y);
    await player.mouse.down();
    await player.mouse.move(b.x, b.y, { steps: 10 });
    const midOnTurn = await player.evaluate(() => Board._state().drag?.token?.id || null);
    await player.mouse.up();
    await player.waitForFunction(() => Board._state().tokens.find(t => t.id === 't1')?.x === 5);
    check(
      'Combate: en su turno el jugador arrastra y suelta su ficha con normalidad',
      midOnTurn === 't1' && store.tokens[0].x === 5 && store.tokens[0].y === 4,
    );
  } finally {
    await context.close();
  }
}

async function manualFogSight(browser, base, errors) {
  const B = require('../board-core');
  const cols = 12,
    rows = 6;
  const grid = B.normGrid({ cols, rows, vision: { los: false } });
  let cells = B.paint(grid, '', B.rect(0, 0, cols - 1, rows - 1), 'f');
  for (let y = 0; y < rows; y++)
    cells = B.paint(
      grid,
      cells,
      [
        [3, y],
        [7, y],
      ],
      '#',
    );
  cells = B.paint(grid, cells, [[3, 2]], 'O');
  cells = B.paint(grid, cells, [[7, 2]], 'D');
  const store = {
    board: { campaign_id: 'niebla', map_id: 'map' },
    maps: [
      {
        id: 'map',
        name: 'Salas con niebla',
        sort: 0,
        grid: { cols, rows, vision: { los: false } },
        terrain: { cells, walls: [] },
        fog: { on: true, revealed: '' },
      },
    ],
    tokens: [{ id: 't1', map_id: 'map', kind: 'pc', character_id: 'c1', name: 'Lyra', x: 1, y: 4, size: 1 }],
  };
  const party = {
    campaign: { id: 'niebla', name: 'Salas con niebla', dm_id: 'dm', settings: {} },
    characters: [{ id: 'c1', owner_id: 'p1', name: 'Lyra', data: fixture }],
    combatants: [],
    members: [],
    secrets: [],
    encounter: null,
  };
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  try {
    await context.exposeFunction('fogBoard', () => structuredClone(store));
    await context.exposeFunction('fogParty', () => structuredClone(party));
    await context.exposeFunction('fogSaveMap', (row, id) => {
      const map = store.maps.find(m => m.id === id);
      Object.assign(map, structuredClone(row));
      return structuredClone(map);
    });
    await context.exposeFunction('fogPose', changes =>
      changes.map(c =>
        structuredClone(
          Object.assign(
            store.tokens.find(t => t.id === c.id),
            c.patch,
          ),
        ),
      ),
    );
    await context.route('**/config.js', route =>
      route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
    );
    await context.route('**/cloud.js', route =>
      route.fulfill({
        contentType: 'application/javascript',
        body:
          fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8') +
          `
        Object.assign(Cloud, {
          enabled: true,
          user: async () => ({ id: 'dm' }),
          party: async () => fogParty(),
          board: async () => fogBoard(),
          subscribe: async () => () => {},
          subscribeBoard: async () => ({ send() {}, close() {} }),
          saveMap: async (_, row, id) => fogSaveMap(row, id),
          poseTokens: async (_, map, changes) => fogPose(changes),
          updateToken: async (id, patch) => fogPose([{ id, patch }]),
          addTokens: async () => [],
          preparedEncounters: async () => [],
          spellZones: async () => [],
          hiddenTurnsReady: async () => true,
        });`,
      }),
    );
    const dm = await context.newPage();
    dm.on('pageerror', e => errors.push(`Niebla (${e.message})`));
    await dm.goto(base + 'board.html#niebla');
    await dm.waitForFunction(
      () =>
        window.Board?._state().mapId === 'map' &&
        !Object.keys(Board._state().pending).length &&
        BoardCore.isRevealed(Board._state().grid, Board._state().fog, 1, 4),
    );
    const initialBits = B.fogBits(grid, store.maps[0].fog.revealed);
    check(
      'Niebla manual: al abrir el mapa despeja la vista inicial sin atravesar paredes ni puertas cerradas',
      B.isRevealed(grid, initialBits, 1, 4) &&
        !B.isRevealed(grid, initialBits, 5, 4) &&
        !B.isRevealed(grid, initialBits, 9, 2),
    );

    const drag = async ([x0, y0], [x1, y1]) => {
      const [a, b] = await dm.evaluate(
        ([[x0, y0], [x1, y1]]) => {
          const S = Board._state(),
            r = document.querySelector('#board').getBoundingClientRect(),
            c = Miniatures.boardCell * S.view.s;
          return [
            { x: r.left + S.view.x + x0 * c, y: r.top + S.view.y + y0 * c },
            { x: r.left + S.view.x + x1 * c, y: r.top + S.view.y + y1 * c },
          ];
        },
        [
          [x0, y0],
          [x1, y1],
        ],
      );
      await dm.mouse.move(a.x, a.y);
      await dm.mouse.down();
      await dm.mouse.move(b.x, b.y, { steps: 10 });
      await dm.mouse.up();
    };
    await drag([1.5, 4.5], [2.5, 2.5]);
    await dm.waitForFunction(() => Board._state().tokens[0].x === 2 && Board._state().tokens[0].y === 2);
    await drag([2.5, 2.5], [5.5, 2.5]);
    await dm.waitForFunction(
      () =>
        Board._state().tokens[0].x === 5 &&
        BoardCore.isRevealed(Board._state().grid, Board._state().fog, 5, 4) &&
        !Object.keys(Board._state().pending).length,
    );
    const savedBits = B.fogBits(grid, store.maps[0].fog.revealed);
    check(
      'Niebla manual: al cruzar la puerta abierta despeja lo visible de la sala y deja cubierta la sala detrás de la puerta cerrada',
      B.isRevealed(grid, savedBits, 5, 2) &&
        B.isRevealed(grid, savedBits, 5, 4) &&
        B.isRevealed(grid, savedBits, 6, 4) &&
        !B.isRevealed(grid, savedBits, 9, 2) &&
        !B.isRevealed(grid, savedBits, 10, 2),
    );
  } finally {
    await context.close();
  }
}

async function hiddenLoot(browser, base, errors) {
  const campaign = { id: 'botin-cripta', name: 'La cripta', code: 'CRIPTA', dm_id: 'dm', settings: {} };
  const character = { id: 'lyra', owner_id: 'player', name: fixture.name, data: fixture };
  const snapshot = {
    campaign,
    characters: [character],
    members: [],
    combatants: [],
    secrets: [],
    loot: [],
    homebrew: [],
  };
  const updates = [];
  let lootReads = 0;
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  try {
    // Las dos pantallas reciben todas las filas para probar también el filtro de la ficha del propio DM.
    await context.exposeFunction('readLootParty', () => {
      lootReads++;
      return snapshot;
    });
    await context.exposeFunction('insertTestLoot', (campaignId, item) => {
      const row = { ...item, campaign_id: campaignId, id: String(snapshot.loot.length + 1) };
      snapshot.loot.push(row);
      return row;
    });
    await context.exposeFunction('updateTestLoot', (ids, hidden) => {
      updates.push({ ids, hidden });
      for (const row of snapshot.loot) if (ids.includes(row.id)) row.hidden = hidden;
    });
    await context.route('**/config.js', route =>
      route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
    );
    await context.route('**/cloud.js', route =>
      route.fulfill({
        contentType: 'application/javascript',
        body:
          fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8') +
          `
        Object.assign(Cloud, {
          enabled: true, user: async () => ({ id: 'dm' }), party: readLootParty, events: async () => [],
          addLoot: async (...args) => {
            const row = await insertTestLoot(...args);
            await window.lootChanged?.('loot', { eventType: 'INSERT', new: row });
            return row;
          },
          setLootHidden: updateTestLoot, preparedEncounters: async () => [],
          reconcile: async () => ({ action: 'none' }), pendingCommands: async () => [],
          subscribe: async (_, handler) => { window.lootChanged = handler; return () => {}; },
        });`,
      }),
    );
    const dm = await context.newPage();
    dm.on('pageerror', e => errors.push('Botín (DM): ' + e.message));
    await dm.goto(base + 'dm.html#' + campaign.id);
    await dm.getByRole('tab', { name: 'Campaña' }).click();
    const loot = dm
      .locator('[data-dm-slot="extras"] .dm-section')
      .filter({ has: dm.getByRole('heading', { name: 'Botín de la party' }) });
    const chest = 'Cofre de la cripta';
    const items = ['Llave de hueso', 'Poción de curación', 'Carta sellada'];
    const loose = 'Cuerda de cáñamo';
    const dialog = dm.getByRole('dialog');
    const object = dialog.getByLabel('Objeto', { exact: true });
    const qty = dialog.getByLabel('Cantidad');
    const notes = dialog.getByLabel('Notas');
    const recipient = dialog.locator('select[name=for]');
    const place = dialog.getByLabel('Cofre o lugar');
    const visible = dialog.getByLabel('Mostrar ya a la mesa');
    const again = dialog.getByRole('button', { name: 'Agregar otro', exact: true });
    const save = dialog.getByRole('button', { name: 'Agregar', exact: true });
    const cancel = dialog.getByRole('button', { name: 'Cancelar', exact: true });
    const progress = dialog.locator('[aria-live="polite"][data-loot-added]');
    const addLoot = loot.getByRole('button', { name: '+ Agregar botín', exact: true });
    const toggle = dm.getByRole('button', { name: chest, exact: true });
    await dm.waitForFunction(() => !!window.lootChanged);
    const readsBeforeBatch = lootReads;
    await addLoot.click();
    const chestInput = '  ' + chest + '  ';
    await place.fill(chestInput);
    await recipient.selectOption(character.id);
    await object.fill(items[0]);
    await notes.fill('Encontrada bajo una piedra.');
    check('Botín nuevo: se prepara oculto', !(await visible.isChecked()));
    await again.click();
    await progress.getByText('Agregados: ' + items[0], { exact: true }).waitFor();
    check(
      'Botín: Agregar otro limpia el objeto y las notas, conserva el destino y devuelve el foco',
      (await object.inputValue()) === '' &&
        (await notes.inputValue()) === '' &&
        (await object.evaluate(el => el === document.activeElement)) &&
        (await recipient.inputValue()) === character.id &&
        (await place.inputValue()) === chestInput &&
        !(await visible.isChecked()),
    );
    await object.fill(items[1]);
    const potion = dialog.getByRole('option').filter({ has: dm.getByText(items[1], { exact: true }) });
    await potion.waitFor();
    await object.press('Enter');
    check(
      'Botín: Enter en Objeto conserva los resultados abiertos y no guarda',
      (await potion.isVisible()) && snapshot.loot.length === 1,
    );
    await potion.focus();
    await potion.press('Enter');
    check(
      'Botín: se puede elegir un resultado con el teclado',
      (await dialog.locator('[name=ref]').inputValue()).startsWith('magic:') &&
        (await dialog.locator('.item-ref-extra').textContent()) !== '',
    );
    await qty.fill('2');
    await notes.fill('Dos frascos.');
    await again.click();
    await progress.getByText(`Agregados: ${items[0]}, 2 × ${items[1]}`, { exact: true }).waitFor();
    check(
      'Botín: Agregar otro reinicia la cantidad y limpia la referencia, los detalles y los resultados',
      (await object.inputValue()) === '' &&
        (await qty.inputValue()) === '1' &&
        (await notes.inputValue()) === '' &&
        (await dialog.locator('[name=ref]').inputValue()) === '' &&
        (await dialog.locator('.item-ref-extra, .item-ref-results').allTextContents()).join('') === '',
    );
    check('Botín: durante la tanda no se vuelve a consultar la mesa', lootReads === readsBeforeBatch);
    await object.fill(items[2]);
    await save.click();
    await dialog.waitFor({ state: 'hidden' });
    await loot.getByText('3 objetos · 3 ocultos').waitFor();
    check(
      'Botín: una sola actualización al cerrar muestra el cofre abierto con los tres objetos',
      lootReads === readsBeforeBatch + 1 &&
        (await toggle.getAttribute('aria-expanded')) === 'true' &&
        (await loot.getByText(items[2], { exact: true }).isVisible()) &&
        snapshot.loot.map(row => row.name).join() === items.join() &&
        snapshot.loot.every(row => row.hidden && row.data.chest === chest && row.data.for === character.id) &&
        snapshot.loot[1].qty === 2 &&
        snapshot.loot[1].data.ref?.kind === 'magic' &&
        snapshot.loot[2].notes === '',
    );

    await dm.evaluate(() => localStorage.removeItem('dnd-loot-open-v1'));
    await dm.reload();
    await toggle.waitFor();
    const rows = dm.locator('#' + (await toggle.getAttribute('aria-controls')));
    const chestHeader = loot.locator('.dm-loot-chest-head').filter({ has: toggle });
    const showChest = chestHeader.getByRole('button', { name: 'Mostrar a la mesa', exact: true });
    const addToChest = chestHeader.getByRole('button', { name: '+ Agregar', exact: true });
    check(
      'Botín: sin estado guardado el cofre carga cerrado con el resumen y las acciones visibles',
      (await toggle.getAttribute('aria-expanded')) === 'false' &&
        (await rows.getAttribute('hidden')) !== null &&
        (await chestHeader.getByText('3 objetos · 3 ocultos').isVisible()) &&
        (await showChest.isVisible()) &&
        (await addToChest.isVisible()),
    );
    const readsBeforeToggle = lootReads;
    await toggle.click();
    check(
      'Botín: el cofre abre y muestra sus filas',
      (await toggle.getAttribute('aria-expanded')) === 'true' && (await rows.isVisible()),
    );
    await toggle.click();
    check(
      'Botín: el cofre cierra y el control no vuelve a consultar la mesa',
      (await toggle.getAttribute('aria-expanded')) === 'false' &&
        !(await rows.isVisible()) &&
        lootReads === readsBeforeToggle,
    );
    await toggle.click();
    await dm.waitForFunction(() => !!window.lootChanged);
    await dm.evaluate(() => window.lootChanged('loot'));
    await dm.reload();
    await rows.waitFor();
    check(
      'Botín: el cofre conserva su estado abierto después de refrescar',
      (await toggle.getAttribute('aria-expanded')) === 'true',
    );
    await toggle.click();

    for (const style of ['clean', 'pixel']) {
      await dm.evaluate(style => UIStyle.set(style), style);
      check(
        `Botín: la lista del DM entra en 390 px (${style})`,
        (await loot.evaluate(el => document.documentElement.scrollWidth <= 390 && el.scrollWidth <= el.clientWidth)) &&
          (await chestHeader.evaluate(el => el.scrollWidth <= el.clientWidth)),
      );
      await addToChest.click();
      check(
        `Botín: + Agregar completa el cofre y el diálogo entra en 390 px (${style})`,
        (await place.inputValue()) === chest &&
          (await dialog.locator('#loot-chests option').getAttribute('value')) === chest &&
          (await dialog.evaluate(el =>
            [el, ...el.querySelectorAll('.ui-dialog-body, .ui-dialog-actions')].every(
              part => part.scrollWidth <= part.clientWidth,
            ),
          )),
      );
      await object.fill('Objeto sin guardar');
      await cancel.click();
      await dialog.waitFor({ state: 'hidden' });
    }
    check('Botín: Cancelar descarta el objeto pendiente', snapshot.loot.length === 3);

    await addLoot.click();
    await object.fill(loose);
    await visible.check();
    await again.click();
    await progress.getByText('Agregados: ' + loose, { exact: true }).waitFor();
    check('Botín: Agregar otro conserva la opción de mostrar activada', await visible.isChecked());
    await save.click();
    await dialog.waitFor({ state: 'hidden' });
    await loot.getByText(loose, { exact: true }).waitFor();
    check('Botín: Agregar con el objeto vacío cierra sin otra alta', snapshot.loot.length === 4);

    const player = await context.newPage();
    player.on('pageerror', e => errors.push('Botín (jugador): ' + e.message));
    await player.goto(base + 'app.html');
    await player.evaluate(
      ({ character, campaign }) => {
        const id = CharacterStorage.add(Rules.validate(character.data));
        localStorage.setItem('dnd-party-active-v1', id);
        Cloud.setLink(CharacterStorage.activeKey(), {
          campaignId: campaign.id,
          characterId: character.id,
          campaignName: campaign.name,
          code: campaign.code,
        });
      },
      { character, campaign },
    );
    await player.goto(base + 'app.html?botin#table');
    const shared = player
      .locator('.sheet-table section')
      .filter({ has: player.getByRole('heading', { name: 'Botín compartido' }) });
    await shared.getByText(loose, { exact: true }).waitFor();
    await player.waitForFunction(() => !!window.lootChanged);
    check(
      'Botín: Mesa solo muestra el objeto suelto antes de revelar el cofre',
      (await shared.locator('.sheet-line b').allTextContents()).join() === loose,
    );

    await showChest.click();
    await loot.getByText('3 objetos · 0 ocultos').waitFor();
    await player.evaluate(() => window.lootChanged('loot'));
    await shared.getByText(items[0], { exact: true }).waitFor();
    check(
      'Botín: mostrar el cofre cerrado actualiza los tres objetos juntos y aparecen en Mesa con su cofre',
      updates.length === 1 &&
        updates[0].ids.join() === '1,2,3' &&
        updates[0].hidden === false &&
        (await shared.locator('.sheet-line b').allTextContents()).join() ===
          [items[0], '2 × ' + items[1], items[2], loose].join() &&
        (await shared.getByText(chest, { exact: true }).count()) === 3 &&
        (await toggle.getAttribute('aria-expanded')) === 'false',
    );

    await dm.getByRole('tab', { name: 'Preparar' }).click();
    await dm.getByRole('button', { name: 'Generar tesoro' }).click();
    await dialog.getByRole('button', { name: 'Tirar', exact: true }).click();
    await dialog.getByLabel('Cofre o lugar').fill('  Bajo el altar  ');
    await dialog.getByRole('button', { name: 'Pasar al botín de la mesa' }).click();
    await dialog.waitFor({ state: 'hidden' });
    check(
      'Botín: el tesoro generado queda oculto con su lugar',
      snapshot.loot.length === 5 && snapshot.loot[4].hidden && snapshot.loot[4].data.chest === 'Bajo el altar',
    );
    await dm.getByRole('tab', { name: 'Campaña' }).click();
    const altar = loot.getByRole('button', { name: 'Bajo el altar', exact: true });
    await altar.waitFor();
    check('Botín: el cofre del tesoro generado queda abierto', (await altar.getAttribute('aria-expanded')) === 'true');

    await loot.getByRole('button', { name: '+ Agregar botín' }).click();
    const itemSearch = dialog.getByLabel('Objeto', { exact: true });
    const resistance = dialog.locator('select[name="refResist"]');
    await itemSearch.fill('potion of cold resistance');
    await dialog.getByRole('option', { name: /Poción de resistencia \(frío\)/ }).click();
    check('Botín: la búsqueda en inglés preselecciona frío', (await resistance.inputValue()) === 'cold');

    await itemSearch.fill('resistencia al fuego');
    await dialog.getByRole('option', { name: /Poción de resistencia \(fuego\)/ }).click();
    check('Botín: la búsqueda en castellano preselecciona fuego', (await resistance.inputValue()) === 'fire');
    await dialog.getByRole('button', { name: 'Agregar', exact: true }).click();
    await loot.getByText('Poción de resistencia (fuego)', { exact: true }).waitFor();
    check('Botín: se guarda el tipo de resistencia', snapshot.loot.at(-1).data.ref?.resist === 'fire');
  } finally {
    await context.close();
  }
}

// Portada, inicio de la app y enlaces directos (index.html → app.html).
async function entryPages(browser, base, errors) {
  const fresh = async (opts = {}) => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      serviceWorkers: 'block',
      reducedMotion: opts.reducedMotion,
    });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push('Portada: ' + e.message));
    if (opts.noCloud)
      await page.route('**/config.js', r =>
        r.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
      );
    if (opts.cloud)
      await page.route('**/cloud.js', r =>
        r.fulfill({
          contentType: 'application/javascript',
          body:
            fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8') +
            `
          for (const k of Object.keys(Cloud)) if (Cloud[k]?.constructor?.name === 'AsyncFunction') Cloud[k] = async () => null;
          Object.assign(Cloud, { enabled: true, currentUser: async () => null, backups: async () => [], myDmTables: async () => [] });`,
        }),
      );
    return { context, page };
  };
  // Primera visita: la portada, liviana (sin los scripts de la ficha), con su video y sus botones.
  let { context, page } = await fresh();
  await page.goto(base);
  await page.locator('#hero-title').waitFor();
  check(
    'Portada: quien llega por primera vez ve la portada con el video y los botones, sin cargar la app',
    new URL(page.url()).pathname === '/' &&
      (await page.locator('#showcase source').count()) === 2 &&
      (await page.getByRole('link', { name: 'Probar gratis' }).count()) >= 1 &&
      (await page.getByRole('link', { name: 'Crear cuenta' }).count()) >= 1 &&
      (await page.getByRole('link', { name: 'Entrar' }).count()) >= 1 &&
      (await page.evaluate(
        () => typeof window.Rules === 'undefined' && typeof window.CharacterStorage === 'undefined',
      )),
  );
  // Un enlace a una sección de la ficha no pasa por la portada ni por el inicio.
  await page.goto(base + 'index.html#journal');
  await page.waitForURL(/app\.html#journal$/);
  await page.goto(base + 'index.html?abrir#combat');
  await page.waitForURL(/app\.html\?abrir#combat$/);
  check('Portada: los enlaces directos a la ficha siguen de largo hasta la app', true);
  // «Probar gratis»: el inicio de la app, sin personajes, con crear, mesas de DM y unirse con código.
  await page.goto(base + '?portada');
  await page.getByRole('link', { name: 'Probar gratis' }).first().click();
  await page.locator('#home-create').waitFor();
  check(
    'Inicio: «Probar gratis» muestra crear personaje, unirse con código y dirigir sin lista vacía',
    new URL(page.url()).pathname === '/app.html' &&
      (await page.locator('#home-create [data-action=party-create]').count()) === 1 &&
      (await page.locator('#home-dm a[href="./dm.html#nueva"]').count()) === 1 &&
      (await page.locator('#table-prejoin-form [name=code]').count()) === 1 &&
      (await page.locator('#home-characters, .home-continue').count()) === 0,
  );
  // Quien ya usa la app vuelve al inicio desde la portada; «?portada» la muestra igual.
  await page.goto(base);
  await page.waitForURL(/app\.html$/);
  await page.locator('#home-create').waitFor();
  await page.goto(base + '?portada');
  await page.locator('#hero-title').waitFor();
  check('Portada: quien ya usa la app va directo al inicio (y «?portada» muestra la portada)', true);
  // Con personajes: seguir con el último, abrir otro y volver al inicio desde el encabezado.
  await page.goto(base + 'app.html');
  await page.evaluate(s => {
    const a = CharacterStorage.add(Rules.validate(s));
    CharacterStorage.add(Rules.validate({ ...s, name: 'Bram Piedrafría' }));
    localStorage.setItem('dnd-party-active-v1', a);
  }, fixture);
  await page.reload();
  await page.locator('.home-continue').waitFor();
  const continueName = await page.locator('.home-continue h2').innerText();
  await page.locator('[data-home-continue]').click();
  await page.waitForFunction(() => location.hash === '#combat' && !document.body.classList.contains('no-character'));
  check(
    'Inicio: «Seguir con» abre la ficha del último personaje',
    continueName === fixture.name && (await page.locator('#active-character-name').innerText()) === fixture.name,
  );
  await page.locator('#active-character-name').click();
  await page.locator('#home-characters').waitFor();
  await page.getByRole('button', { name: 'Abrir ficha de Bram Piedrafría' }).click();
  await page.waitForFunction(() => location.hash === '#combat' && document.title.startsWith('Bram'));
  check('Inicio: abrir otro personaje lo deja abierto en su ficha', true);
  await context.close();
  // Sin servidor configurado no se ofrecen cuentas en la portada.
  ({ context, page } = await fresh({ noCloud: true }));
  await page.goto(base);
  await page.locator('#hero-title').waitFor();
  await page.waitForFunction(() => !document.querySelector('[data-account]'));
  check('Portada: sin servidor configurado, no ofrece crear cuenta ni entrar', true);
  await context.close();
  // «Crear cuenta» desde la portada abre el formulario de la cuenta en el inicio.
  ({ context, page } = await fresh({ cloud: true }));
  await page.goto(base);
  await page.getByRole('link', { name: 'Crear cuenta', exact: true }).first().click();
  await page.waitForURL(/app\.html/);
  await page.waitForFunction(() => document.activeElement?.closest('form[data-account="create"]'));
  check(
    'Inicio: «Crear cuenta» de la portada abre el formulario y limpia la dirección',
    (await page.locator('form[data-account="create"]').isVisible()) && !new URL(page.url()).search,
  );
  // «Crear mesa» del inicio abre la pantalla del DM en el formulario, aunque haya una mesa abierta antes.
  await page.evaluate(() => localStorage.setItem('dnd-dm-last', 'mesa-vieja'));
  await page.goto(base + 'dm.html#nueva');
  await page.waitForFunction(() => document.activeElement?.closest('#create-form'));
  check(
    'Pantalla del DM: «#nueva» muestra el formulario para crear una mesa',
    await page.evaluate(() => !location.hash && !!document.getElementById('create-form')),
  );
  await context.close();

  ({ context, page } = await fresh({ reducedMotion: 'reduce' }));
  await page.goto(base);
  await page.evaluate(() => localStorage.setItem('dnd-ui-style', 'pixel'));
  await page.goto(base + '?portada');
  const video = page.locator('#showcase');
  await page.waitForFunction(() => document.getElementById('showcase').readyState >= 1);
  check(
    'Portada: siempre usa Limpio y conserva el estilo Pixelado guardado para la app',
    await page.evaluate(() => {
      const root = document.documentElement;
      const cta = getComputedStyle(document.querySelector('.ui-primary'));
      return (
        root.dataset.uiStyle === 'clean' &&
        cta.borderRadius === '999px' &&
        !document.querySelector('[data-ui-style-select]') &&
        localStorage.getItem('dnd-ui-style') === 'pixel'
      );
    }),
  );
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    check(
      `Portada: ${width}×${height} sin desborde${width === 390 ? ' y con áreas táctiles de 40 px' : ''}`,
      await page.evaluate(phone => {
        const controls = [...document.querySelectorAll('a, button')].filter(el => el.getClientRects().length);
        return (
          document.documentElement.scrollWidth === innerWidth &&
          (!phone ||
            controls.every(el => {
              const { width, height } = el.getBoundingClientRect();
              return width >= 40 && height >= 40;
            }))
        );
      }, width === 390),
    );
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  check(
    'Portada: movimiento reducido mantiene el video pausado y el desplazamiento instantáneo',
    await video.evaluate(
      el => el.paused && el.currentTime === 0 && getComputedStyle(document.documentElement).scrollBehavior === 'auto',
    ),
  );
  const chapters = page.locator('[data-chapter]');
  const starts = [0, 4.1, 15, 21.5, 29.3];
  const chapterNames = ['Creador de personajes', 'Miniaturas', 'Mesa en vivo', 'Conjuros', 'Luz dinámica'];
  check(
    'Portada: el video mantiene sus cinco capítulos y la duración del recorrido',
    JSON.stringify(await chapters.allTextContents()) === JSON.stringify(chapterNames) &&
      (await video.getAttribute('data-chapters')) === starts.join(',') &&
      (await video.evaluate(el => Math.abs(el.duration - 37.733) < 0.05)),
  );
  for (const [index, start] of starts.entries()) {
    await chapters.nth(index).click();
    await page.waitForFunction(
      ([index, start]) => {
        const video = document.getElementById('showcase');
        const chip = document.querySelector(`[data-chapter="${index}"]`);
        return (
          !video.paused &&
          !video.seeking &&
          Math.abs(video.currentTime - start) < 1 &&
          chip.matches('.ui-selected[aria-current="true"]')
        );
      },
      [index, start],
      { timeout: 5000 },
    );
  }
  await page.getByRole('button', { name: 'Pausar el video' }).click();
  await page.locator('.site-footer').scrollIntoViewIfNeeded();
  await video.scrollIntoViewIfNeeded();
  check(
    'Portada: los capítulos se pueden reproducir y la pausa manual se conserva al volver al video',
    (await video.evaluate(el => el.paused)) &&
      (await page.getByRole('button', { name: 'Reproducir el video' }).isVisible()),
  );
  await page.getByRole('link', { name: 'Funciones', exact: true }).click();
  check(
    'Portada: el menú lleva a Funciones y el pie conserva los destinos de la app',
    new URL(page.url()).hash === '#funciones' &&
      (await page.locator('.site-footer a').evaluateAll(links => links.map(a => a.getAttribute('href')).join(','))) ===
        './compendium.html,./spells.html,./app.html,./dm.html',
  );
  await context.close();
}

async function asiSwaps(browser, base, errors) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push('Cambio de mejora: ' + e.message));
  try {
    await page.goto(base + 'app.html');
    const dex = await page.evaluate(fixture => {
      const s = Classes.levelUp(Rules.validate(fixture), {
        hpMethod: 'fixed',
        asi: 'feat',
        feat: 'alert',
        reviewed: true,
      });
      FeatFX.onGain(s, 'alert');
      const id = CharacterStorage.add(s);
      localStorage.setItem('dnd-party-active-v1', id);
      return s.abilities.dex;
    }, fixture);
    await page.goto(base + 'app.html?asi#traits');
    const chooseSlot = async () => {
      await page.getByRole('button', { name: 'Cambiar mejora o dote', exact: true }).click();
      await page.locator('#dialog-form').getByRole('button', { name: 'Elegir reemplazo' }).click();
      await page.locator('#levelup:not([hidden])').waitFor();
    };
    await chooseSlot();
    await page.locator('#levelup [name=a1]').selectOption('dex');
    await page.locator('#levelup [name=a2]').selectOption('dex');
    await page.getByRole('button', { name: 'Revisar cambio', exact: true }).click();
    check(
      'Mejora: confirma antes → después sin tocar la ficha',
      await page.evaluate(
        () =>
          state.progression.learnedFeats.includes('alert') &&
          document.getElementById('dialog-form').textContent.includes('→'),
      ),
    );
    await page.locator('#dialog-form').getByRole('button', { name: 'Confirmar cambio', exact: true }).click();
    check(
      'Mejora: cambia la dote de nivel 4 por +2 Destreza en una operación',
      await page.evaluate(
        dex =>
          state.abilities.dex === dex + 2 &&
          !state.progression.learnedFeats.includes('alert') &&
          state.progression.asiPicks[0].kind === 'scores' &&
          state.log.filter(x => /Cambio de mejora/.test(x.text)).length === 1,
        dex,
      ),
    );
    await page.reload();
    await chooseSlot();
    await page.locator('#levelup [data-lv=asimode][data-v=feat]').click();
    await page.locator('#levelup [name=q]').fill('Alerta');
    await page.locator('#levelup [data-lv=feat][data-id=alert]').click();
    await page.getByRole('button', { name: 'Revisar cambio', exact: true }).click();
    await page.locator('#dialog-form [name=reviewed]').check();
    await page.locator('#dialog-form').getByRole('button', { name: 'Confirmar cambio', exact: true }).click();
    await page.reload();
    await page.getByRole('button', { name: 'Cambiar mejora o dote', exact: true }).waitFor();
    check(
      'Mejora: vuelve a Alerta y conserva el cambio al recargar',
      await page.evaluate(
        dex =>
          state.abilities.dex === dex &&
          state.progression.learnedFeats.includes('alert') &&
          state.progression.asiPicks[0].feat === 'alert' &&
          state.features.filter(f => f.name === Catalog.feats.find(f => f.id === 'alert').name).length === 1 &&
          state.log.filter(x => /Cambio de mejora/.test(x.text)).length === 2,
        dex,
      ),
    );
    check(
      'Mejora: el selector cabe en un teléfono',
      await page.evaluate(() => document.documentElement.scrollWidth <= 391),
    );
    check(
      'Mejora: después del cambio se puede abrir la subida normal',
      await page.evaluate(() => {
        LevelUp.start();
        const normal =
          document.getElementById('levelup').getAttribute('aria-label') === 'Subir de nivel' &&
          document.querySelector('#levelup h1').textContent === 'Qué ganás';
        LevelUp.close();
        return normal;
      }),
    );
  } finally {
    await context.close();
  }
}

async function pixelTerrain(browser, base, errors) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/pixel-terrain-check.html', route =>
    route.fulfill({
      contentType: 'text/html',
      body: '<meta charset="utf-8"><script src="board-core.js"></script><script src="board-art.js"></script><script src="board-props.js"></script>',
    }),
  );
  try {
    await page.goto(base + 'pixel-terrain-check.html');
    const results = await page.evaluate(() => {
      const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }),
        pixels = c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data,
        equal = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
      const codes = BoardCore.TERRAIN.map(t => t.code).join(''),
        grid = { cols: codes.length, rows: 3 },
        full = canvas(grid.cols * 32, 96),
        partial = canvas(grid.cols * 32, 96),
        terrain = codes.repeat(3);
      BoardArt.paintPixel(full.getContext('2d'), grid, terrain, 32);
      for (let x = 0; x < grid.cols; x++)
        BoardArt.paintPixel(partial.getContext('2d'), grid, terrain, 32, { x0: x, y0: 0, x1: x, y1: 2 });
      const region = equal(pixels(full), pixels(partial));
      const softGrid = { cols: 14, rows: 12 },
        softFull = canvas(448, 384),
        softPartial = canvas(448, 384),
        softRepeat = canvas(448, 384);
      let softTerrain = Array.from({ length: 168 }, (_, i) => {
        const x = i % 14,
          y = Math.floor(i / 14);
        return x > 2 && x < 12 && y > 1 && y < 10 ? ((x + y) % 2 ? 'w' : 'W') : x < 5 ? 'g' : 's';
      }).join('');
      BoardArt.paintPixel(softFull.getContext('2d'), softGrid, softTerrain, 32);
      BoardArt.paintPixel(softRepeat.getContext('2d'), softGrid, softTerrain, 32);
      const deterministic = equal(pixels(softFull), pixels(softRepeat));
      for (let y = 11; y >= 0; y--)
        for (let x = 13; x >= 0; x--)
          BoardArt.paintPixel(softPartial.getContext('2d'), softGrid, softTerrain, 32, { x0: x, y0: y, x1: x, y1: y });
      let softRegion = equal(pixels(softFull), pixels(softPartial));
      for (const [x, y, code] of [
        [6, 5, 'a'],
        [7, 5, 'r'],
        [6, 5, 'h'],
        [6, 5, 'w'],
        [0, 0, 'g'],
        [13, 11, 'w'],
      ]) {
        const i = y * 14 + x,
          next = softTerrain.slice(0, i) + code + softTerrain.slice(i + 1);
        BoardArt.paintPixel(
          softPartial.getContext('2d'),
          softGrid,
          next,
          32,
          BoardArt.changed(softGrid, softTerrain, next),
        );
        BoardArt.paintPixel(softFull.getContext('2d'), softGrid, next, 32);
        softRegion &&= equal(pixels(softFull), pixels(softPartial));
        softTerrain = next;
      }
      const small = canvas(32, 32),
        scaled = canvas(96, 96);
      BoardArt.paintPixel(small.getContext('2d'), { cols: 1, rows: 1 }, 't', 32);
      BoardArt.paintPixel(scaled.getContext('2d'), { cols: 1, rows: 1 }, 't', 96);
      const a = pixels(small),
        b = pixels(scaled);
      let nearest = true;
      for (let y = 0; y < 96; y++)
        for (let x = 0; x < 96; x++)
          for (let k = 0; k < 4; k++)
            if (a[(Math.floor(y / 3) * 32 + Math.floor(x / 3)) * 4 + k] !== b[(y * 96 + x) * 4 + k]) nearest = false;
      const propsGrid = { cols: 12, rows: 10 },
        cached = canvas(384, 320),
        fresh = canvas(384, 320);
      let before = [
        [2, 2, 'rug', 0],
        [2, 2, 'table', 0],
        [5, 5, 'bed', 0],
      ];
      BoardProps.paint(cached.getContext('2d'), before, 32, true);
      let propsRegion = true;
      for (const after of [
        [
          [2, 2, 'rug', 0],
          [3, 2, 'table', 0],
          [5, 5, 'bed', 1],
        ],
        [
          [3, 2, 'table', 0],
          [2, 2, 'rug', 0],
        ],
        [],
      ]) {
        const r = BoardProps.changed(propsGrid, before, after),
          c = cached.getContext('2d');
        c.clearRect(r.x0 * 32, r.y0 * 32, (r.x1 - r.x0 + 1) * 32, (r.y1 - r.y0 + 1) * 32);
        BoardProps.paint(c, after, 32, true, r);
        fresh.getContext('2d').clearRect(0, 0, 384, 320);
        BoardProps.paint(fresh.getContext('2d'), after, 32, true);
        propsRegion &&= equal(pixels(cached), pixels(fresh));
        before = after;
      }
      let catalogue = true;
      for (const prop of BoardProps.CATALOG) {
        const thumb = canvas(96, 96);
        BoardProps.thumb(thumb, prop.id, 96, true);
        for (let rot = 0; rot < 4; rot++) {
          const c = canvas(160, 160);
          BoardProps.drawOne(c.getContext('2d'), 32, [1, 1, prop.id, rot], true);
          const data = pixels(c);
          catalogue &&= data.some((v, i) => i % 4 === 3 && v === 255);
          catalogue &&= data.every((v, i) => i % 4 !== 3 || v === 0 || v === 255);
        }
      }
      const defaultStyle = BoardArt.pixelStyle();
      localStorage.setItem('dnd-board-spell-effects', JSON.stringify({ pixelTerrain: false }));
      const alternative = !BoardArt.pixelStyle();
      BoardArt.paint(full.getContext('2d'), grid, terrain, 32);
      return {
        region,
        softRegion,
        deterministic,
        nearest,
        propsRegion,
        catalogue,
        preference: defaultStyle && alternative,
      };
    });
    check('Terreno pixelado: repintado parcial idéntico al completo en Canvas real', results.region);
    check('Terreno pixelado: contornos, profundidad e islas coinciden en cada borde del repintado', results.softRegion);
    check('Terreno pixelado: campos naturales deterministas en Canvas real', results.deterministic);
    check('Terreno pixelado: ampliación exacta sin suavizado', results.nearest);
    check('Muebles pixelados: mover, girar, superponer y borrar coincide con repintar todo', results.propsRegion);
    check('Muebles pixelados: catálogo y cuatro giros sin transparencias suaves', results.catalogue);
    check('Terreno pixelado: predeterminado y alternativa ilustrada disponibles', results.preference);
  } finally {
    await context.close();
  }
}

async function pnjBoard(browser, base, errors, snapshot) {
  const ally = snapshot.characters.find(c => c.name === 'Tizne');
  const enemy = snapshot.enemyNpcs.find(c => c.name === 'Varka');
  const legacy = { ...structuredClone(enemy), id: 'old-npc', name: 'Cultista' };
  Object.assign(legacy.data, { name: legacy.name, classId: 'wizard' });
  delete legacy.data.creatureModel;
  delete legacy.data.miniature;
  const campaign = snapshot.campaign;
  const party = { campaign, characters: [ally], enemyNpcs: [enemy, legacy], combatants: [], members: [], secrets: [] };
  const store = {
    board: { campaign_id: campaign.id, map_id: 'map' },
    maps: [{ id: 'map', name: 'Patio', grid: { cols: 14, rows: 10 }, terrain: { cells: 'f'.repeat(140) } }],
    tokens: [],
  };
  const context = await browser.newContext({ viewport: { width: 1000, height: 800 }, serviceWorkers: 'block' });
  try {
    await context.exposeFunction('pnjParty', viewer => (viewer === 'dm' ? party : { ...party, enemyNpcs: [] }));
    await context.exposeFunction('pnjBoard', viewer =>
      viewer === 'dm' ? store : { ...store, tokens: store.tokens.filter(t => !t.hidden) },
    );
    await context.exposeFunction('pnjAdd', rows => {
      const tokens = rows.map(row => ({ ...row, id: row.character_id }));
      store.tokens.push(...tokens);
      return tokens;
    });
    await context.exposeFunction('pnjPatch', (id, patch) => [
      Object.assign(
        store.tokens.find(t => t.id === id),
        patch,
      ),
    ]);
    await context.exposeFunction('pnjRemove', id => {
      store.tokens = store.tokens.filter(t => t.id !== id);
    });
    const open = async viewer => {
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(`Miniaturas de PNJ (${viewer}): ${e.message}`));
      await page.route('**/config.js', route =>
        route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
      );
      await page.route(/\/minis(?:-pixel)?\/index\.json$/, route => route.fulfill({ json: [] }));
      await page.route('**/cloud.js', route =>
        route.fulfill({
          contentType: 'application/javascript',
          body:
            fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8') +
            `
            Object.assign(Cloud, {
              enabled: true,
              user: async () => ({ id: '${viewer}' }),
              party: () => pnjParty('${viewer}'),
              board: () => pnjBoard('${viewer}'),
              addTokens: pnjAdd,
              updateToken: pnjPatch,
              removeToken: pnjRemove,
              subscribe: async (_, callback) => { window.pnjPartyChanged = callback; return () => {}; },
              subscribeBoard: async () => ({ send() {}, close() {} }),
              preparedEncounters: async () => [],
              spellZones: async () => [],
            });
            window.npcDraws = { figures: new Set(), creatures: new Set() };
            const drawCharacter = Miniatures.boardPack;
            Miniatures.boardPack = model => {
              npcDraws.figures.add(model.race + ':' + model.gear);
              return drawCharacter(model);
            };
            const drawCreature = Miniatures.creatureSprite;
            Miniatures.creatureSprite = (id, size, form) => {
              npcDraws.creatures.add([id, size, form.age].join(':'));
              return drawCreature(id, size, form);
            }; `,
        }),
      );
      await page.goto(base + 'board.html#' + campaign.id);
      await page.waitForFunction(() => Board._state().mapId === 'map' && window.pnjPartyChanged);
      return page;
    };
    const dm = await open('dm');
    await dm.getByRole('button', { name: 'Editar mapa', exact: true }).click();
    await dm.getByRole('button', { name: 'Fichas', exact: true }).click();
    await dm.locator('.ui-tab[data-action=bd-token-tab][data-v=party]').click();
    for (const [name, section] of [
      ['Tizne', 'PNJ aliados'],
      ['Varka', 'PNJ enemigos'],
      ['Cultista', 'PNJ enemigos'],
    ]) {
      await dm.getByRole('heading', { name: section, exact: true }).waitFor();
      await dm.locator('[data-action=bd-place-character]').filter({ hasText: name }).click();
      await dm.waitForFunction(name => Board._state().tokens.some(t => t.name === name), name);
    }
    const placed = { ...store.tokens.find(t => t.character_id === enemy.id) };
    await dm.waitForFunction(
      () => npcDraws.figures.has('kobold:staff') && npcDraws.creatures.has('dragon-red:3:adult'),
    );
    check(
      'Fichas de PNJ: el tablero dibuja al aliado y coloca a la criatura oculta en tres casillas de lado',
      placed.size === 3 &&
        placed.model_form === 'adult' &&
        placed.creature_model === 'dragon-red' &&
        placed.hidden &&
        (await dm.evaluate(id => {
          const { grid, terrain, tokens } = Board._state();
          return BoardCore.roomFor(
            grid,
            terrain,
            tokens.find(t => t.id === id),
            tokens.filter(t => t.id !== id),
          );
        }, placed.id)),
    );
    const player = await open('p1');
    await player.waitForFunction(() => npcDraws.figures.has('kobold:staff'));
    check(
      'Fichas de PNJ: un jugador ve la miniatura aliada y no recibe los tokens ocultos',
      !(await player.evaluate(() => Board._state().tokens.some(t => t.kind === 'monster'))),
    );
    for (const name of ['Varka', 'Cultista']) {
      await dm.locator('[data-action=bd-select]').filter({ hasText: name }).click();
      await dm.locator('#board-card').getByRole('button', { name: 'Mostrar', exact: true }).click();
      await dm.waitForFunction(name => Board._state().tokens.some(t => t.name === name && !t.hidden), name);
    }
    await player.reload();
    await player.waitForFunction(() => npcDraws.creatures.has('dragon-red:3:adult'));
    check(
      'Fichas de PNJ: el jugador recibe la miniatura de criatura y la figura enemiga sin recibir sus fichas',
      await player.evaluate(() => {
        const { tokens, party } = Board._state();
        const figure = tokens.find(t => t.name === 'Cultista')?.tokenFigure;
        return !party.enemyNpcs.length && figure?.gear === 'staff' && !npcDraws.creatures.has('cultist:1:');
      }),
    );
    legacy.data.miniature = { ...ally.data.miniature, gear: 'axe' };
    legacy.updated_at = '2026-02-02';
    await dm.evaluate(() => pnjPartyChanged('characters', { eventType: 'UPDATE' }));
    await dm.waitForFunction(() => npcDraws.figures.has('kobold:axe'));
    await player.reload();
    await player.waitForFunction(() => npcDraws.figures.has('kobold:axe'));
    check('Fichas de PNJ: una edición de la figura enemiga se ve desde la mesa', true);
    await dm.locator('[data-action=bd-select]').filter({ hasText: 'Varka' }).click();
    await dm.locator('#board-card').getByRole('button', { name: 'Editar', exact: true }).click();
    await dm.locator('#dialog-form [name=creature_model]').selectOption('cultist');
    await dm.locator('#dialog-form').getByRole('button', { name: 'Guardar', exact: true }).click();
    await dm.waitForFunction(() => npcDraws.creatures.has('cultist:1:'));
    check(
      'Fichas de PNJ: Editar ficha puede cambiar la miniatura sin modificar el PNJ',
      enemy.data.creatureModel.model === 'dragon-red',
    );
    dm.once('dialog', dialog => dialog.accept());
    await dm.locator('#board-card').getByRole('button', { name: 'Quitar', exact: true }).click();
    await dm.waitForFunction(() => !Board._state().tokens.some(t => t.name === 'Varka'));
    party.combatants.push({
      id: 'init-enemy',
      kind: 'monster',
      character_id: enemy.id,
      name: enemy.name,
      hidden: true,
    });
    await dm.evaluate(() => pnjPartyChanged('combatants', { eventType: 'INSERT' }));
    await dm.waitForFunction(() => Board._state().tokens.some(t => t.combatant_id === 'init-enemy'));
    const automatic = store.tokens.find(t => t.combatant_id === 'init-enemy');
    check(
      'Fichas de PNJ: la iniciativa usa el mismo modelo, variante y huella',
      automatic.creature_model === placed.creature_model &&
        automatic.model_form === placed.model_form &&
        automatic.size === placed.size,
    );
  } finally {
    await context.close();
  }
}

async function objectPropsBoard(browser, base, errors) {
  const campaign = { id: 'obj-prop-camp', name: 'Mesa de objetos', dm_id: 'dm', settings: {} };
  const party = { campaign, characters: [], enemyNpcs: [], combatants: [], members: [], secrets: [] };
  const store = {
    board: { campaign_id: campaign.id, map_id: 'map' },
    maps: [
      {
        id: 'map',
        name: 'Cámara',
        grid: { cols: 12, rows: 10 },
        terrain: { cells: 'f'.repeat(120) },
        fog: { on: false },
      },
    ],
    tokens: [
      {
        id: 'edict-1',
        campaign_id: campaign.id,
        map_id: 'map',
        kind: 'object',
        name: 'Edicto oculto',
        label: 'E',
        color: '#9e9e9e',
        x: 4,
        y: 4,
        size: 1,
        hidden: true,
        elev: 0,
        creature_model: null,
      },
    ],
  };
  const context = await browser.newContext({ viewport: { width: 1000, height: 800 }, serviceWorkers: 'block' });
  try {
    await context.exposeFunction('objPropParty', () => party);
    await context.exposeFunction('objPropBoard', viewer =>
      viewer === 'dm' ? store : { ...store, tokens: store.tokens.filter(t => !t.hidden) },
    );
    await context.exposeFunction('objPropAdd', rows => {
      const tokens = rows.map((row, i) => ({ ...row, id: row.id || 'obj-' + (store.tokens.length + i + 1) }));
      store.tokens.push(...tokens);
      return tokens;
    });
    await context.exposeFunction('objPropPatch', (id, patch) => [
      Object.assign(
        store.tokens.find(t => t.id === id),
        patch,
      ),
    ]);
    await context.exposeFunction('objPropRemove', id => {
      store.tokens = store.tokens.filter(t => t.id !== id);
    });
    const open = async viewer => {
      const page = await context.newPage();
      page.on('pageerror', e => errors.push(`Objetos con mueble (${viewer}): ${e.message}`));
      await page.route('**/config.js', route =>
        route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
      );
      await page.route(/\/minis(?:-pixel)?\/index\.json$/, route => route.fulfill({ json: [] }));
      await page.route('**/cloud.js', route =>
        route.fulfill({
          contentType: 'application/javascript',
          body:
            fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8') +
            `
            Object.assign(Cloud, {
              enabled: true,
              user: async () => ({ id: '${viewer}' }),
              party: () => objPropParty(),
              board: () => objPropBoard('${viewer}'),
              addTokens: objPropAdd,
              updateToken: objPropPatch,
              removeToken: objPropRemove,
              subscribe: async () => () => {},
              subscribeBoard: async () => ({ send() {}, close() {} }),
              preparedEncounters: async () => [],
              spellZones: async () => [],
            });`,
        }),
      );
      await page.goto(base + 'board.html#' + campaign.id);
      await page.waitForFunction(() => Board._state().mapId === 'map');
      return page;
    };

    const dm = await open('dm');
    await dm.getByRole('button', { name: 'Editar mapa', exact: true }).click();
    await dm.getByRole('button', { name: 'Fichas', exact: true }).click();
    await dm.locator('[data-action=bd-select]').filter({ hasText: 'Edicto oculto' }).click();
    await dm.locator('#board-card').getByRole('button', { name: 'Editar', exact: true }).click();
    await dm.locator('#dialog-form [name=creature_model]').selectOption({ label: 'Edicto infernal' });
    await dm.locator('#dialog-form').getByRole('button', { name: 'Guardar', exact: true }).click();
    await dm.waitForFunction(() =>
      Board._state().tokens.some(t => t.id === 'edict-1' && t.creature_model === 'prop:infernal-writ'),
    );

    await dm.locator('#board-card').getByRole('button', { name: 'Editar', exact: true }).click();
    const chosen = await dm.locator('#dialog-form [name=creature_model]').evaluate(sel => ({
      value: sel.value,
      label: sel.selectedOptions[0]?.textContent || '',
    }));
    check(
      'Objetos con mueble: el diálogo del DM conserva la apariencia elegida',
      chosen.value === 'prop:infernal-writ' && chosen.label === 'Edicto infernal',
    );
    await dm.locator('#modal').getByRole('button', { name: 'Cancelar', exact: true }).click();

    const player = await open('p1');
    const hiddenOk = await player.evaluate(() => !Board._state().tokens.some(t => t.id === 'edict-1'));
    check('Objetos con mueble: mientras está oculto, el jugador no ve el objeto', hiddenOk);

    const floorSnap = await player.evaluate(
      () =>
        new Promise(resolve => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              const canvas = document.getElementById('board');
              const { view } = Board._state();
              const dpr = window.devicePixelRatio || 1;
              const cell = Miniatures.boardCell;
              const x0 = Math.floor((view.x + 4 * cell * view.s) * dpr);
              const y0 = Math.floor((view.y + 4 * cell * view.s) * dpr);
              const w = Math.max(1, Math.ceil(cell * view.s * dpr));
              const h = Math.max(1, Math.ceil(cell * view.s * dpr));
              resolve(Array.from(canvas.getContext('2d').getImageData(x0, y0, w, h).data));
            });
          });
        }),
    );

    await dm.locator('#board-card').getByRole('button', { name: 'Mostrar', exact: true }).click();
    await dm.waitForFunction(() => Board._state().tokens.some(t => t.id === 'edict-1' && !t.hidden));

    await player.reload();
    await player.waitForFunction(() =>
      Board._state().tokens.some(t => t.id === 'edict-1' && t.creature_model === 'prop:infernal-writ'),
    );

    const drawn = await player.evaluate(
      before =>
        new Promise(resolve => {
          const origSprite = BoardPixelProps.sprite;
          const origDrawImage = CanvasRenderingContext2D.prototype.drawImage;
          const origFillText = CanvasRenderingContext2D.prototype.fillText;
          const spriteCalls = [];
          const drawnImages = [];
          const texts = [];
          BoardPixelProps.sprite = (id, rot) => {
            const res = origSprite(id, rot);
            spriteCalls.push({ id, rot: rot ?? 0, res });
            return res;
          };
          CanvasRenderingContext2D.prototype.drawImage = function (img, ...rest) {
            drawnImages.push(img);
            return origDrawImage.call(this, img, ...rest);
          };
          CanvasRenderingContext2D.prototype.fillText = function (txt, ...rest) {
            texts.push(String(txt));
            return origFillText.call(this, txt, ...rest);
          };
          Board._state().dirty = true;
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              BoardPixelProps.sprite = origSprite;
              CanvasRenderingContext2D.prototype.drawImage = origDrawImage;
              CanvasRenderingContext2D.prototype.fillText = origFillText;
              const art = Board._tokenArt('edict-1');
              const expectedSprite = origSprite('infernal-writ', 0);
              const canvas = document.getElementById('board');
              const { view } = Board._state();
              const dpr = window.devicePixelRatio || 1;
              const cell = Miniatures.boardCell;
              const x0 = Math.floor((view.x + 4 * cell * view.s) * dpr);
              const y0 = Math.floor((view.y + 4 * cell * view.s) * dpr);
              const w = Math.max(1, Math.ceil(cell * view.s * dpr));
              const h = Math.max(1, Math.ceil(cell * view.s * dpr));
              const after = canvas.getContext('2d').getImageData(x0, y0, w, h).data;
              let changed = false;
              let hasWritTone = false;
              for (let i = 0; i < after.length; i += 4) {
                if (after[i] !== before[i] || after[i + 1] !== before[i + 1] || after[i + 2] !== before[i + 2])
                  changed = true;
                if (
                  (after[i] === 201 && after[i + 1] === 174 && after[i + 2] === 126) ||
                  (after[i] === 164 && after[i + 1] === 36 && after[i + 2] === 40)
                )
                  hasWritTone = true;
              }
              resolve({
                art,
                calledSprite: spriteCalls.some(c => c.id === 'infernal-writ'),
                drewSprite: drawnImages.includes(expectedSprite),
                drewSymbol: texts.includes('E'),
                changed,
                hasWritTone,
              });
            });
          });
        }),
      floorSnap,
    );

    check(
      'Objetos con mueble: al mostrarlo, el tablero del jugador dibuja el sprite del mueble en lugar del símbolo',
      drawn.art?.prop === 'infernal-writ' &&
        drawn.art?.hasSprite === true &&
        drawn.calledSprite &&
        drawn.drewSprite &&
        !drawn.drewSymbol &&
        drawn.changed &&
        drawn.hasWritTone,
    );
  } finally {
    await context.close();
  }
}

async function main() {
  let chromium;
  try {
    ({ chromium } = require('playwright'));
  } catch {
    console.error('Falta Playwright: npm i -D playwright && npx playwright install chromium');
    process.exit(2);
  }
  const server = await serve(),
    base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    const errors = [];
    await hiddenLoot(browser, base, errors);
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + 'app.html');
    check('Inicio: el tablero no se carga junto con la ficha', await page.evaluate(() => !window.Board));
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    const offline = () =>
      page.evaluate(async () => {
        const worker = await navigator.serviceWorker.ready;
        const scope = new URL(worker.scope);
        return Boolean(await caches.match(new URL('./official-monsters-data.js', scope)));
      });
    check('Sin conexión: el bestiario completo se descarga a pedido', !(await offline()));
    await page.click('#offline-download');
    await page.waitForFunction(() => document.getElementById('offline-status').textContent.includes('guardados'));
    check('Sin conexión: la descarga deja el bestiario guardado', await offline());
    // Una ficha guardada como lo haría la app.
    await page.evaluate(s => {
      const id = CharacterStorage.add(Rules.validate(s));
      localStorage.setItem('dnd-party-active-v1', id);
    }, fixture);
    // Otra dirección (con «?abrir») para que cargue de cero con la ficha activa.
    await page.goto(base + 'app.html?abrir#journal');
    await page.waitForSelector('#journal-notes');

    // 1. Notas: lo escrito sobrevive a cambiar de sección sin tocar nada.
    await page.fill('#journal-notes', 'El posadero se llama Bram y debe 30 po.');
    await page.goto(base + 'app.html?abrir#combat');
    await page.goto(base + 'app.html?abrir#journal');
    await page.waitForSelector('#journal-notes');
    check(
      'Diario: las notas siguen después de cambiar de sección',
      (await page.inputValue('#journal-notes')).includes('Bram'),
    );

    // 2. Notas: lo escrito sobrevive a recargar antes del guardado automático.
    await page.type('#journal-notes', ' Pista: la llave roja.');
    await page.reload();
    await page.waitForSelector('#journal-notes');
    check(
      'Diario: las notas siguen después de recargar',
      (await page.inputValue('#journal-notes')).includes('llave roja'),
    );
    await page.waitForTimeout(1800);
    await page.goto(base + 'app.html?abrir#combat');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem(CharacterStorage.activeKey())).notes);
    check('Diario: las notas quedan guardadas en la ficha', saved.includes('llave roja'), saved);

    // 3. Crear personaje: el teclado queda dentro del asistente y vuelve al botón al salir.
    await page.goto(base + 'app.html?abrir#combat');
    await page.evaluate(() => Creator.start());
    await page.waitForSelector('#creator:not([hidden])');
    const inside = () => page.evaluate(() => document.getElementById('creator').contains(document.activeElement));
    check('Crear personaje: el foco empieza dentro', await inside());
    let escaped = false;
    for (let i = 0; i < 40 && !escaped; i++) {
      await page.keyboard.press('Tab');
      escaped = !(await inside());
    }
    check('Crear personaje: Tab no sale del asistente', !escaped);
    check(
      'Crear personaje: lo de atrás queda inerte',
      await page.evaluate(() => document.getElementById('main').closest('[inert]') !== null),
    );
    await page.keyboard.press('Escape');
    check(
      'Crear personaje: al salir, nada queda inerte',
      await page.evaluate(() => !document.querySelector('[data-overlay-inert]')),
    );

    // 4. Subir de nivel: misma pantalla superpuesta, mismas reglas de foco.
    await page.evaluate(() => LevelUp.start());
    await page.waitForSelector('#levelup:not([hidden])');
    check(
      'Subir de nivel: el foco empieza dentro',
      await page.evaluate(() => document.getElementById('levelup').contains(document.activeElement)),
    );
    await page.keyboard.press('Escape');
    check(
      'Subir de nivel: al salir, nada queda inerte',
      await page.evaluate(() => !document.querySelector('[data-overlay-inert]')),
    );

    // 5. Notas de clase: mismo guardado automático.
    await page.goto(base + 'app.html?abrir#class');
    await page.waitForSelector('#class-notes');
    await page.fill('#class-notes', 'Enemigo predilecto: no muertos.');
    await page.goto(base + 'app.html?abrir#combat');
    await page.goto(base + 'app.html?abrir#class');
    await page.waitForSelector('#class-notes');
    check(
      'Notas de clase: siguen después de cambiar de sección',
      (await page.inputValue('#class-notes')).includes('no muertos'),
    );
    // 6. Ninguna sección de la ficha se desborda de costado en un teléfono.
    for (const route of ['combat', 'spells', 'gear', 'character', 'traits', 'class', 'journal', 'table']) {
      await page.goto(base + 'app.html?abrir#' + route);
      await page.waitForFunction(() => document.getElementById('main')?.children.length > 0);
      await page.waitForTimeout(150);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      check(`Teléfono: «${route}» entra en 390 px`, width <= 391, 'mide ' + width);
    }

    await page.goto(base + 'app.html?abrir#gear');
    await page.getByRole('button', { name: '+ Agregar objeto', exact: true }).click();
    await page.getByRole('button', { name: 'Añadir del catálogo' }).click();
    const sermon = page.locator('#dialog-form [name=equipmentId] option[value=sermon]');
    const itemSearch = page.getByRole('searchbox', { name: 'Buscar objeto' });
    const keptPrivate = (await sermon.count()) === 0;
    await itemSearch.fill('Sermo');
    check('Equipo: el objeto oculto requiere su nombre completo', keptPrivate && (await sermon.count()) === 0);
    await itemSearch.fill('Sermon');
    await page.locator('#dialog-form').getByRole('button', { name: 'Guardar' }).click();
    await page.getByRole('button', { name: 'Sermon', exact: true }).waitFor();
    await page.reload();
    await page.getByRole('button', { name: 'Sermon', exact: true }).waitFor();
    check(
      'Sermon: el efecto persiste con la ficha y solo cambia los d20 bajos',
      await page.evaluate(() => {
        const originalRandom = crypto.getRandomValues;
        const values = [0, 6, 1, 0, 19, 0, 0];
        crypto.getRandomValues = array => {
          array[0] = values.shift();
          return array;
        };
        try {
          const lower = characterD20(1);
          const upper = characterD20(13);
          const naturalHigh = characterD20(18);
          const form = new FormData();
          form.set('adv', 'dis');
          const result = RollUI.readD20(form);
          return (
            lower === 14 &&
            upper === 20 &&
            naturalHigh === 18 &&
            result.kept === 14 &&
            result.rolls.join() === '14,20' &&
            roll(8)[0] === 1 &&
            roll(20)[0] === 1
          );
        } finally {
          crypto.getRandomValues = originalRandom;
        }
      }),
    );
    await page.getByRole('button', { name: 'Restar Sermon' }).click();
    check('Sermon: al quitarlo se vuelve a tirar normalmente', (await page.evaluate(() => characterD20(1))) === 1);

    // 7. Identidad visual: la clase tiñe la ficha y el jugador puede elegir otro color.
    await page.goto(base + 'app.html?abrir#character');
    await page.waitForSelector('#persona-card');
    check(
      'Tema: la ficha lleva el color de su clase',
      await page.evaluate(() => document.documentElement.dataset.cls === 'wizard'),
    );
    check(
      'Tema: la tipografía de títulos está disponible',
      await page.evaluate(() => document.fonts.load('600 20px Alegreya').then(f => f.length > 0)),
    );
    await page.click('[data-action="persona-color"]');
    await page.check('input[name="color"][value="#8cc474"]', { force: true });
    await page.click('#dialog-form button[type="submit"]');
    await page.waitForFunction(() => !document.querySelector('#modal')?.open);
    check(
      'Color de la ficha: se guarda y se aplica',
      await page.evaluate(
        () =>
          state.sheetColor === '#8cc474' && document.documentElement.style.getPropertyValue('--accent') === '#8cc474',
      ),
    );

    await page.locator('.sheet-character [data-action="persona-mini"]').click();
    await page.getByLabel('Raza de la miniatura').selectOption('minotaur');
    await page.getByLabel('Género').selectOption('woman');
    const height = page.getByRole('slider', { name: 'Altura (cm)', exact: true });
    await height.fill('218');
    await page.getByLabel('Mano principal').selectOption('hammer');
    await page.getByLabel('Mano secundaria').selectOption('shield');
    const miniSnapshot = () =>
      page.locator('#mini-preview').evaluate(async c => {
        await new Promise(requestAnimationFrame);
        return c.toDataURL();
      });
    const plainMini = await miniSnapshot();
    await page.getByLabel(/^Peinado/).selectOption('braid');
    await page.getByLabel(/^Cicatriz/).selectOption('claw');
    await page.getByLabel('Anteojos y parches').selectOption('round');
    await page.getByLabel(/^Cuello/).selectOption('pendant');
    await page.getByRole('button', { name: 'Usar atuendo encapuchado' }).click();
    const firstMini = await miniSnapshot();
    check(
      'Miniaturas: el editor usa la vista frontal pixelada con el estilo global apagado',
      await page.evaluate(() => {
        const form = document.getElementById('dialog-form');
        const values = Object.fromEntries(new FormData(form));
        const mini = Miniatures.clean({
          ...values,
          height: Number(values.height),
          facing: Number(values.facing),
          heightMode: 'custom',
        });
        const expected = document.createElement('canvas');
        expected.width = expected.height = 360;
        Miniatures.drawPixel(expected.getContext('2d'), mini, 360, { view: 'front' });
        const preview = document.getElementById('mini-preview');
        return (
          Miniatures.pixelDensity === 0 &&
          expected.toDataURL() === preview.toDataURL() &&
          getComputedStyle(preview).imageRendering === 'pixelated'
        );
      }),
    );
    const originalFacing = await page.locator('[name=facing]').inputValue();
    const originalViewport = page.viewportSize();
    for (const width of [430, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      for (let facing = 0; facing < 360; facing += 45) {
        await page.locator('[name=facing]').fill(String(facing));
        await miniSnapshot();
        check(
          `Miniaturas: encuadre completo y centrado a ${width} px, giro ${facing}°`,
          await page.evaluate(() => {
            const values = Object.fromEntries(new FormData(document.getElementById('dialog-form')));
            const mini = Miniatures.clean({
              ...values,
              height: Number(values.height),
              facing: Number(values.facing),
              heightMode: 'custom',
            });
            const expected = document.createElement('canvas');
            expected.width = expected.height = 360;
            Miniatures.drawPixel(expected.getContext('2d'), mini, 360, { view: 'front' });
            const preview = document.getElementById('mini-preview');
            const { data } = preview.getContext('2d').getImageData(0, 0, 360, 360);
            let left = 360,
              right = 0,
              top = 360,
              bottom = 0;
            for (let y = 0; y < 360; y++)
              for (let x = 0; x < 360; x++) {
                if (!data[(y * 360 + x) * 4 + 3]) continue;
                left = Math.min(left, x);
                right = Math.max(right, x + 1);
                top = Math.min(top, y);
                bottom = Math.max(bottom, y + 1);
              }
            const box = preview.getBoundingClientRect();
            return (
              expected.toDataURL() === preview.toDataURL() &&
              bottom - top >= 360 * 0.6 &&
              bottom - top <= 360 * 0.8 &&
              bottom === Math.round(360 * 0.94) &&
              left > 0 &&
              right < 360 &&
              box.width > 0 &&
              box.height > 0 &&
              box.left >= 0 &&
              box.right <= innerWidth &&
              getComputedStyle(preview).imageRendering === 'pixelated'
            );
          }),
        );
      }
      const bodySnapshot = await miniSnapshot();
      await page.getByRole('button', { name: 'Acercar al rostro' }).click();
      const faceSnapshot = await miniSnapshot();
      check(
        `Miniaturas: acercamiento nítido al rostro a ${width} px`,
        bodySnapshot !== faceSnapshot &&
          (await page.evaluate(() => {
            const values = Object.fromEntries(new FormData(document.getElementById('dialog-form')));
            const mini = Miniatures.clean({
              ...values,
              height: Number(values.height),
              facing: Number(values.facing),
              heightMode: 'custom',
            });
            const expected = document.createElement('canvas');
            expected.width = expected.height = 360;
            Miniatures.drawPixel(expected.getContext('2d'), mini, 360, { closeUp: true, view: 'front' });
            return expected.toDataURL() === document.getElementById('mini-preview').toDataURL();
          })),
      );
      await page.getByRole('button', { name: 'Acercar al rostro' }).click();
    }
    await page.setViewportSize(originalViewport);
    await page.locator('[name=facing]').fill(originalFacing);
    await miniSnapshot();
    await page.getByRole('button', { name: 'Girar miniatura a la derecha', exact: true }).click();
    check(
      'Miniaturas: el botón gira 45 grados',
      Number(await page.locator('[name=facing]').inputValue()) === (Number(originalFacing) + 45) % 360,
    );
    for (let i = 1; i < 8; i++)
      await page.getByRole('button', { name: 'Girar miniatura a la derecha', exact: true }).click();
    check(
      'Miniaturas: ocho giros vuelven a la figura original',
      (await miniSnapshot()) === firstMini && (await page.locator('[name=facing]').inputValue()) === originalFacing,
    );
    await page.getByRole('button', { name: 'Vista de tablero', exact: true }).click();
    await page.locator('.mini-board-compare').waitFor({ state: 'visible' });
    const boardSnapshot = () =>
      page
        .locator('.mini-board-compare canvas')
        .first()
        .evaluate(async canvas => {
          await new Promise(requestAnimationFrame);
          return canvas.toDataURL();
        });
    const boardMini = await boardSnapshot();
    await page.evaluate(() => Miniatures.setPixelStyle(16));
    await page.getByRole('button', { name: 'Girar miniatura a la izquierda', exact: true }).click();
    await page.getByRole('button', { name: 'Girar miniatura a la derecha', exact: true }).click();
    check(
      'Miniaturas: la comparación permanece pixelada a 32 px con otro estilo global',
      (await boardSnapshot()) === boardMini,
    );
    await page.evaluate(() => Miniatures.setPixelStyle(0));
    await page.getByRole('button', { name: 'Vista de tablero', exact: true }).click();
    check(
      'Miniaturas: el atuendo cambia el dibujo y conserva cara y arma',
      firstMini !== plainMini &&
        (await page.getByLabel('Anteojos y parches').inputValue()) === 'round' &&
        (await page.getByLabel('Mano principal').inputValue()) === 'hammer' &&
        (await page.getByLabel('Mano secundaria').inputValue()) === 'shield',
    );
    const zoom = page.getByRole('button', { name: 'Acercar al rostro' });
    await zoom.click();
    check(
      'Miniaturas: acercamiento al rostro',
      firstMini !== (await miniSnapshot()) && (await zoom.getAttribute('aria-pressed')) === 'true',
    );
    await zoom.click();
    await page.locator('[name=facing]').focus();
    await page.locator('[name=facing]').press('End');
    check('Miniaturas: la vista previa gira en el editor', firstMini !== (await miniSnapshot()));
    await page.locator('[name=facing]').fill('0');
    await page.getByRole('button', { name: 'Pintar', exact: true }).click();
    await page.getByLabel('Color personalizado para pintar').fill('#ff00ff');
    await miniSnapshot();
    const paintTargets = await page.evaluate(() => {
      const values = Object.fromEntries(new FormData(document.getElementById('dialog-form')));
      const mini = Miniatures.clean({ ...values, height: Number(values.height), facing: 0, heightMode: 'custom' });
      const preview = document.getElementById('mini-preview');
      const output = document.createElement('canvas');
      output.width = output.height = 360;
      const projection = Miniatures.drawPixel(output.getContext('2d'), mini, 360, { view: 'front' });
      const figure = projection.figure;
      const candidates = [];
      for (let i = 0; i < figure.miniSurface.hits.length && candidates.length < 3; i++) {
        const hit = figure.miniSurface.hits[i];
        if (!hit?.[0].startsWith('torso.') || hit[1] >= 128) continue;
        const paint = Miniatures.encodePaint([[...hit, '#ff00ff']]);
        if (Miniatures.pixelFigure({ ...mini, paint }, { rotation: 180, view: 'front' }).miniSurface.painted.size)
          continue;
        if (candidates.length && i !== candidates.at(-1) + 1) candidates.length = 0;
        candidates.push(i);
      }
      const rect = preview.getBoundingClientRect();
      const fit = Math.min(rect.width / 360, rect.height / 360);
      return candidates.map(i => ({
        x:
          rect.left +
          (rect.width - 360 * fit) / 2 +
          (projection.x + ((i % figure.width) - projection.left + 0.5) * projection.scale) * fit,
        y:
          rect.top +
          (rect.height - 360 * fit) / 2 +
          (projection.y + (Math.floor(i / figure.width) - projection.top + 0.5) * projection.scale) * fit,
      }));
    });
    check('Pintura: se pueden elegir tres píxeles de superficie frontal', paintTargets.length === 3);
    for (const point of paintTargets) await page.mouse.click(point.x, point.y);
    const paintedMini = await miniSnapshot();
    const paintedPixels = () =>
      page.locator('#mini-preview').evaluate(canvas => {
        const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
        let count = 0;
        for (let i = 0; i < data.length; i += 4)
          if (data[i] === 255 && data[i + 1] === 0 && data[i + 2] === 255) count++;
        return count;
      });
    check(
      'Pintura: tres clics pintan tres píxeles y actualizan la paleta',
      (await paintedPixels()) > 0 &&
        (await page.locator('[data-mini-paint-count]').innerText()).startsWith('3 /') &&
        (await page
          .getByRole('group', { name: 'Colores de la figura', exact: true })
          .getByRole('button', { name: 'Pintar con #ff00ff', exact: true })
          .count()) === 1,
    );
    await page.getByRole('button', { name: 'Borrar pintura', exact: true }).click();
    await miniSnapshot();
    await page.mouse.move(paintTargets[0].x, paintTargets[0].y);
    await page.mouse.down();
    await page.mouse.move(paintTargets[2].x, paintTargets[2].y);
    await page.mouse.up();
    check('Pintura: arrastrar interpola los píxeles sin dejar huecos', (await miniSnapshot()) === paintedMini);
    await page.getByRole('button', { name: 'Borrar pintura', exact: true }).click();
    await miniSnapshot();
    const touch = await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [paintTargets[0]] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [paintTargets[2]] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await touch.detach();
    check('Pintura: un trazo táctil pinta los mismos píxeles', (await miniSnapshot()) === paintedMini);
    // The whole drag is one undo step. Restore the separate clicks for the tool checks.
    await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
    await miniSnapshot();
    check('Pintura: deshacer un trazo táctil retira el trazo entero', (await paintedPixels()) === 0);
    for (const point of paintTargets) await page.mouse.click(point.x, point.y);
    await miniSnapshot();
    await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
    await miniSnapshot();
    check(
      'Pintura: deshacer retira el último trazo',
      (await page.locator('[data-mini-paint-count]').innerText()).startsWith('2 /'),
    );
    await page.getByRole('button', { name: 'Rehacer', exact: true }).click();
    check('Pintura: rehacer recupera los píxeles exactos', (await miniSnapshot()) === paintedMini);
    await page.getByRole('button', { name: 'Goma', exact: true }).click();
    await page.mouse.click(paintTargets[0].x, paintTargets[0].y);
    await miniSnapshot();
    check(
      'Pintura: la goma restaura el color original',
      (await page.locator('[data-mini-paint-count]').innerText()).startsWith('2 /'),
    );
    await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
    await page.getByRole('button', { name: 'Borrar pintura', exact: true }).click();
    await miniSnapshot();
    check('Pintura: borrar pintura limpia todas las marcas', (await paintedPixels()) === 0);
    await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
    for (let i = 0; i < 4; i++)
      await page.getByRole('button', { name: 'Girar miniatura a la derecha', exact: true }).click();
    await miniSnapshot();
    check('Pintura: al girar 180° las marcas frontales quedan ocultas', (await paintedPixels()) === 0);
    for (let i = 0; i < 4; i++)
      await page.getByRole('button', { name: 'Girar miniatura a la derecha', exact: true }).click();
    check('Pintura: al volver al frente reaparecen en sus píxeles', (await miniSnapshot()) === paintedMini);
    await page.getByRole('button', { name: 'Guardar miniatura' }).click();
    await page.reload();
    await page.locator('.sheet-character [data-action="persona-mini"]').click();
    await miniSnapshot();
    check(
      'Pintura: la pintura queda guardada después de recargar y reabrir el editor',
      (await miniSnapshot()) === paintedMini && (await paintedPixels()) > 0,
    );
    check(
      'Miniaturas: raza, género, altura y arma siguen en la ficha tras recargar',
      (await page.getByLabel('Raza de la miniatura').inputValue()) === 'minotaur' &&
        (await page.getByLabel('Género').inputValue()) === 'woman' &&
        (await height.inputValue()) === '218' &&
        (await page.getByLabel('Mano principal').inputValue()) === 'hammer' &&
        (await page.getByLabel('Mano secundaria').inputValue()) === 'shield',
    );
    check(
      'Miniaturas: el vestuario, la cicatriz y el pelo se conservan tras recargar',
      await page
        .locator('#dialog-form')
        .evaluate(f =>
          ['cowl', 'vestments', 'pendant', 'round', 'claw', 'braid', '#242530'].every(
            (v, i) =>
              f.elements.namedItem(['headwear', 'outfit', 'neck', 'eyewear', 'scar', 'hair', 'headColor'][i]).value ===
              v,
          ),
        ),
    );
    check('Miniaturas: madera solo en forjados', !(await page.getByLabel('Madera', { exact: true }).isVisible()));
    await page.getByLabel('Raza de la miniatura').selectOption('warforged');
    for (const [label, color] of [
      ['Placas de hierro o acero', '#607880'],
      ['Madera', '#955331'],
    ])
      await page.getByLabel(label, { exact: true }).evaluate((input, value) => {
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }, color);
    await page.getByLabel('Mano principal').selectOption('sword');
    const woodAndIron = await miniSnapshot();
    await page.getByLabel('Material del cuerpo').selectOption('iron');
    await page.getByLabel('Cables metálicos').fill('#9aa6aa');
    await page.getByLabel('Color de ojos').fill('#77ddff');
    check(
      'Miniaturas: el forjado puede cambiar a todo hierro',
      !(await page.getByLabel('Madera', { exact: true }).isVisible()) && (await miniSnapshot()) !== woodAndIron,
    );
    await page.getByRole('button', { name: 'Guardar miniatura' }).click();
    await page.reload();
    await page.locator('.sheet-character [data-action="persona-mini"]').click();
    check(
      'Miniaturas: guarda el material, los cables y los ojos del forjado',
      (await page.getByLabel('Material del cuerpo').inputValue()) === 'iron' &&
        (await page.getByLabel('Placas de hierro o acero', { exact: true }).inputValue()) === '#607880' &&
        (await page.getByLabel('Cables metálicos').inputValue()) === '#9aa6aa' &&
        (await page.getByLabel('Color de ojos').inputValue()) === '#77ddff',
    );
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.getByRole('button', { name: 'Quitar miniatura' }).click();
    await page.waitForFunction(() => !state.miniature && !document.getElementById('modal').open);
    await page.locator('.sheet-character [data-action="persona-mini"]').waitFor();
    // 8. Tiradas: la tarjeta aparece y queda en el resultado.
    await page.evaluate(() => RollFX.show({ label: 'Prueba', total: 17, face: 14, detail: 'd20 (14) + 3' }));
    await page.waitForSelector('.roll-card.settled');
    check('Tiradas: la tarjeta muestra el total', (await page.textContent('.roll-card .roll-total')) === '17');
    const early = await page.evaluate(() => {
      void RollFX.show({ label: 'Ataque', total: 25, face: 20, detail: 'd20 (20) + 5', crit: true });
      const card = document.querySelector('.roll-card');
      const hidden = sel => getComputedStyle(card.querySelector(sel)).visibility === 'hidden';
      return (
        card.classList.contains('rolling') &&
        !card.classList.contains('crit') &&
        hidden('.roll-tag') &&
        hidden('.roll-detail')
      );
    });
    await page.waitForSelector('.roll-card.settled.crit');
    const late = await page.evaluate(
      () => getComputedStyle(document.querySelector('.roll-card .roll-tag')).visibility === 'visible',
    );
    check('Tiradas: el crítico y el detalle no se ven hasta que el dado cae', early && late);
    const shapes = await page.evaluate(() =>
      [4, 6, 8, 10, 12, 20, 100].map(die => {
        void RollFX.show({ label: 'd' + die, total: 2, face: 2, die });
        const icon = document.querySelector('.roll-card .roll-icon');
        return icon.dataset.die + ':' + icon.querySelector('svg').innerHTML.length;
      }),
    );
    const minis = await page.evaluate(() => {
      void RollFX.show({
        label: 'Daño',
        total: 21,
        face: '⚔',
        die: 8,
        dice: [
          { die: 8, v: 5 },
          { die: 8, v: 7 },
          { die: 6, v: 2 },
          { die: 6, v: 4 },
        ],
      });
      return [...document.querySelectorAll('.roll-card .roll-mini')].map(m => m.dataset.die).join(',');
    });
    await page.waitForSelector('.roll-card.settled');
    const miniValues = await page.evaluate(() =>
      [...document.querySelectorAll('.roll-card .roll-mini b')].map(b => b.textContent).join(','),
    );
    check('Tiradas: un daño con varios dados los muestra uno por uno', minis === '8,8,6,6' && miniValues === '5,7,2,4');
    await page.getByRole('button', { name: 'Más opciones de la ficha' }).click();
    await page.click('#sheet-menu [data-sound-toggle]');
    const mutedNow = await page.evaluate(() => Sound.muted() && localStorage.getItem('dnd-sound') === 'off');
    await page.click('#sheet-menu [data-sound-toggle]');
    await page.keyboard.press('Escape');
    await page.evaluate(() => Sound.ambient('tavern'));
    await page.waitForFunction(() => Sound.playing() === 'tavern', { timeout: 3000 }).catch(() => {});
    const ambientOn = await page.evaluate(() => Sound.playing());
    await page.evaluate(() => Sound.ambient(''));
    check(
      'Sonido: el interruptor se recuerda y el ambiente arranca y se apaga',
      mutedNow && ambientOn === 'tavern' && (await page.evaluate(() => !Sound.muted() && Sound.playing() === '')),
    );
    check(
      'Tiradas: cada dado tiene su forma (el d100 usa la del d10)',
      new Set(shapes.slice(0, 6)).size === 6 && shapes[6] === shapes[3],
    );

    // 9. Mapas: cada tipo del generador se dibuja completo, y las luces alumbran en la oscuridad.
    await page.evaluate(() => {
      localStorage.setItem('dnd-dice-mode', 'auto');
      Cloud.enabled = false;
      TableUI.link = () => ({ campaignId: 'test-board' });
      const trigger = document.createElement('button');
      trigger.textContent = 'Abrir tablero de prueba';
      trigger.dataset.action = 'board-open';
      document.body.prepend(trigger);
    });
    await page.getByRole('button', { name: 'Abrir tablero de prueba' }).click();
    await page.waitForSelector('#board-embed:not([hidden])');
    check('El tablero se carga al abrirlo desde la ficha', await page.evaluate(() => Board.isOpen()));
    await page.evaluate(() => Board.close());
    // Lanzamiento real en una mesa simulada: pantalla → mapa → un espacio → una tirada y salvaciones.
    await page.evaluate(() => {
      window.castMessages = [];
      window.castEvents = [];
      state.extras.push('shatter');
      TableUI.link = () => ({ campaignId: 'mesa-conjuros', characterId: 'caster' });
      const monsters = ['inside', 'edge', 'outside', 'hidden'].map(id => ({ id, name: id, status: 'sano' }));
      TableUI.targets = () => ({ monsters, allies: [], selfId: 'caster' });
      TableUI.shareRoll = () => {};
      Object.assign(Cloud, {
        enabled: true,
        user: async () => ({ id: 'user' }),
        party: async () => ({
          campaign: { id: 'mesa-conjuros', dm_id: 'dm', name: 'Mesa' },
          characters: [],
          combatants: [],
          encounter: null,
        }),
        board: async () => ({
          board: { map_id: 'mapa' },
          maps: [{ id: 'mapa', name: 'Sala', grid: { cols: 11, rows: 11 }, fog: { on: false } }],
          tokens: [
            {
              id: 'caster-token',
              character_id: 'caster',
              map_id: 'mapa',
              kind: 'pc',
              name: 'Lanzador',
              x: 1,
              y: 5,
              size: 1,
            },
            ...monsters.map((m, i) => ({
              id: 'f-' + m.id,
              combatant_id: m.id,
              map_id: 'mapa',
              kind: 'monster',
              name: m.name,
              x: [5, 7, 8, 5][i],
              y: 5,
              size: 1,
              hidden: m.id === 'hidden',
            })),
          ],
        }),
        subscribeBoard: async () => ({ send: m => castMessages.push(m), close() {} }),
        spellZones: async () => [],
        post: async (c, kind, payload) => {
          const ev = { id: 'ev-' + (castEvents.length + 1), kind, payload };
          castEvents.push(ev);
          return ev;
        },
      });
      return BoardPlayer.openCast('shatter');
    });
    await page.waitForFunction(() => Board._state().mapId === 'mapa' && Board._state().channel);
    await page.locator('#board-casting .bc-aim').waitFor();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const formula = await page.locator('#board-casting .bc-notes').innerText();
    const aim = await page.evaluate(() => {
      const rect = document.querySelector('#board').getBoundingClientRect();
      const { x, y, s } = Board._state().view;
      const point = { x: rect.left + x + 6 * Miniatures.boardCell * s, y: rect.top + y + 5 * Miniatures.boardCell * s };
      const hit = document.elementFromPoint(point.x, point.y);
      if (rect.width !== innerWidth || hit?.id !== 'board') {
        const details = { point, canvas: rect.toJSON(), view: { x, y, s }, hit: hit?.outerHTML.slice(0, 160) };
        throw Error('La casilla de Hacer añicos no está visible en el mapa. ' + JSON.stringify(details));
      }
      return point;
    });
    await page.mouse.click(aim.x, aim.y);
    await page.locator('#board-casting [data-bc=confirm]').click();
    await page.locator('#board-casting [data-bc=skip-wait]').click();
    await page.locator('#board-casting .bc-result').waitFor();
    await page.waitForFunction(() => castEvents.some(e => e.kind === 'creature-save'));
    const shatter = await page.evaluate(() => ({ spent: state.slotsSpent[1], messages: castMessages }));
    const cast = shatter.messages[0]?.cast;
    check(
      'Hacer añicos: un espacio, una onda de trueno y solo criaturas visibles dentro del radio',
      /3d8/.test(formula) &&
        shatter.spent === 1 &&
        shatter.messages.length === 1 &&
        shatter.messages[0].t === 'spell-fx' &&
        cast?.id === 'shatter' &&
        cast.element === 'trueno' &&
        cast.area.feet === 10 &&
        [...cast.targets].sort().join(',') === 'f-edge,f-inside',
      JSON.stringify({ formula, ...shatter }),
    );
    check(
      'Hacer añicos: la mesa recibe una misma tirada para ambas salvaciones de Constitución',
      await page.evaluate(() => {
        const q = castEvents.find(e => e.kind === 'creature-save').payload;
        return (
          q.types === 'trueno' &&
          q.ability === 'con' &&
          q.half &&
          q.targets.length === 2 &&
          q.damage >= 3 &&
          q.damage <= 24 &&
          castMessages.length === 1
        );
      }),
    );
    await page.evaluate(() => {
      document.getElementById('modal').close();
      Board.close();
      state.extras.push('cure');
      TableUI.targets = () => ({ monsters: [], allies: [{ characterId: 'ally', name: 'Aliada' }], selfId: 'caster' });
      TableUI.sendTo = async (id, kind, payload) => castEvents.push({ id, kind, payload });
      Cloud.broadcastSpellTargets = async (campaign, kinds, targets) => castMessages.push({ campaign, kinds, targets });
      cast('cure');
    });
    await page.getByRole('button', { name: 'Registrar lanzamiento' }).click();
    await page.locator('[name=who][value=self]').uncheck();
    await page.locator('[name=who][value="pc:ally"]').check();
    await page.getByRole('button', { name: 'Tirar curación', exact: true }).click();
    await page.waitForFunction(() => castEvents.some(e => e.kind === 'heal'));
    check(
      'Curar heridas: desde la ficha se cura y se ilumina al mismo aliado en el tablero',
      await page.evaluate(() => {
        const [msg] = castMessages.slice(1);
        return (
          castMessages.length === 2 &&
          msg.kinds.join(',') === 'heal' &&
          msg.targets.length === 1 &&
          msg.targets[0].character === 'ally' &&
          castEvents.find(e => e.kind === 'heal').id === 'ally' &&
          state.slotsSpent[0] === 1
        );
      }),
    );
    await page.evaluate(() => document.getElementById('modal').close());
    const maps = await page.evaluate(() => {
      const out = [];
      for (const [type] of BoardGen.TYPES) {
        const m = BoardGen.generate(type, { size: 'small', seed: 5 }),
          canvas = document.createElement('canvas'),
          tile = 16;
        canvas.width = m.cols * tile;
        canvas.height = m.rows * tile;
        const ctx = canvas.getContext('2d');
        BoardArt.paint(ctx, BoardCore.normGrid({ cols: m.cols, rows: m.rows }), m.terrain, tile);
        // Ningún píxel queda transparente: todo el mapa se pintó.
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let empty = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] === 0) empty++;
        if (empty) out.push(type + ': ' + empty + ' píxeles sin pintar');
      }
      return out;
    });
    check(`Mapas: los tipos del generador se dibujan`, !maps.length, maps.join(' | '));
    check(
      'Mapas: una antorcha a la vista se ve en la oscuridad',
      await page.evaluate(() => {
        const g = BoardCore.normGrid({ cols: 30, rows: 6 }),
          bits = BoardCore.sight(
            g,
            '.'.repeat(180),
            [],
            [{ x: 2.5, y: 3.5, range: 2 }],
            [{ x: 20.5, y: 3.5, range: 3 }],
          );
        return bits[3 * 30 + 20] === 1 && bits[3 * 30 + 10] === 0;
      }),
    );
    check(
      'Fichas del mapa: hay emblema para la clase y para las criaturas',
      await page.evaluate(() => Sigils.has('wizard') && Sigils.forName('Dragón rojo') === 'dragon'),
    );

    check(
      'Muebles: todas las piezas se dibujan y una taberna generada sale amueblada y con pisos',
      await page.evaluate(() => {
        const cv = document.createElement('canvas');
        cv.width = cv.height = 96;
        const c = cv.getContext('2d');
        const drawn = BoardProps.CATALOG.every(p => {
          c.clearRect(0, 0, 96, 96);
          BoardProps.drawOne(c, 32, [0, 0, p.id, 1]);
          return c.getImageData(0, 0, 96, 96).data.some(v => v);
        });
        const t = BoardGen.generate('tavern', { seed: 3, floors: 3, cellar: true });
        return drawn && t.floors.length === 4 && t.props.length > 25 && t.floors.every(f => f.props.length > 5);
      }),
    );

    // Círculo de las Esporas: la tarjeta aparece en combate y la Entidad simbiótica se activa.
    await page.goto(base + 'app.html?abrir#combat');
    await page.waitForFunction(() => typeof Spores !== 'undefined' && typeof commit === 'function');
    const spores = await page.evaluate(() => {
      const d = Rules.validate({
        ...Rules.initial(),
        classId: 'druid',
        level: 10,
        classSubclass: 'druid-circle-of-spores',
        name: 'Mirra',
      });
      d.hp = Rules.stats(d).maxHP;
      d.classSpent = { 'wild-shape': 0 };
      const before = JSON.stringify(state);
      commit('prueba', st => {
        for (const k of Object.keys(st)) delete st[k];
        Object.assign(st, Rules.validate(d));
      });
      const idle = document.querySelector('.spores h2')?.textContent;
      commit('prueba', st => Spores.start(st));
      const out = [idle, document.querySelector('.spores h2')?.textContent, state.temp, state.classSpent['wild-shape']];
      commit('prueba', st => {
        for (const k of Object.keys(st)) delete st[k];
        Object.assign(st, JSON.parse(before));
      });
      return out.join('|');
    });
    check(
      'Esporas: la Entidad simbiótica se activa desde la ficha',
      spores === 'Esporas|Entidad simbiótica activa|40|1',
    );

    // 10. Pantalla del DM y catálogo: abren sin errores (sin cuenta, muestran su portada).
    for (const file of ['dm.html', 'compendium.html', 'board.html']) {
      await page.goto(base + file);
      await page.waitForLoadState('load');
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      check(`«${file}» abre y entra en 390 px`, width <= 391, 'mide ' + width);
    }
    await page.goto(base + 'recover.html');
    await page.waitForFunction(() => document.getElementById('recovery-status').textContent.includes('no es válido'));
    check(
      'Recuperación: un enlace sin token no abre el formulario',
      !(await page.locator('#recovery-form').isVisible()),
    );
    // Flujo de aliado en la pantalla del DM, con las escrituras del servidor simuladas.
    const dm = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      serviceWorkers: 'block',
    });
    dm.on('pageerror', e => errors.push(e.message));
    await dm.route('**/config.js', route =>
      route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
    );
    await dm.goto(base + 'dm.html');
    const drafts = new Map();
    const boards = new Map();
    const readDrafts = id => Array.from(drafts.get(id)?.values() || []);
    const readBoard = id => boards.get(id) || { board: null, maps: [], tokens: [] };
    await dm.exposeFunction('readDrafts', readDrafts);
    await dm.exposeFunction('saveDraft', (id, key, data, revision) => {
      if (!drafts.has(id)) drafts.set(id, new Map());
      const list = drafts.get(id);
      if (revision !== null && list.get(key)?.revision !== revision) return null;
      const saved = { data, revision: (revision || 0) + 1 };
      if (data) list.set(key, saved);
      else list.delete(key);
      return saved;
    });
    await dm.exposeFunction('readBoard', readBoard);
    await dm.exposeFunction('saveMap', (id, row, key) => {
      if (!boards.has(id)) boards.set(id, readBoard(id));
      const board = boards.get(id);
      const prior = board.maps.find(m => m.id === key);
      const saved = { ...prior, ...row, id: key || 'map-' + (board.maps.length + 1) };
      board.maps = [...board.maps.filter(m => m.id !== saved.id), saved];
      return saved;
    });
    await dm.exposeFunction('setMap', (id, map_id) => (boards.get(id).board = { campaign_id: id, map_id }));
    const playerId = await dm.evaluate(async saved => {
      const id = CharacterStorage.add(Rules.validate(saved));
      localStorage.setItem('dnd-party-active-v1', id);
      const campaign = { id: crypto.randomUUID(), name: 'Prueba', code: 'ALLY', dm_id: 'dm', settings: {} };
      const snapshot = { campaign, members: [], characters: [], combatants: [], secrets: [], loot: [], homebrew: [] };
      Cloud.enabled = true;
      Cloud.party = async () => snapshot;
      Cloud.events = async () => [];
      Cloud.post = async () => ({});
      Cloud.preparedEncounters = window.readDrafts;
      Cloud.savePreparedEncounter = window.saveDraft;
      Cloud.createFriendlyNpc = async (table, data) => {
        const row = { id: crypto.randomUUID(), owner_id: table.dm_id, name: data.name, data, updated_at: '2026-01-01' };
        snapshot.characters.push(row);
        return row;
      };
      Cloud.addCombatant = async (campaignId, data) => snapshot.combatants.push({ ...data, campaign_id: campaignId });
      current = campaign.id;
      party = snapshot;
      await Encounters.sync();
      draw();
      return id;
    }, fixture);
    await dm.getByRole('tab', { name: 'Preparar' }).click();
    await dm.evaluate(() => UIStyle.set('clean'));
    await dm.getByRole('button', { name: 'Nuevo aliado' }).click();
    const previewMini = dm.getByRole('img', { name: 'Vista previa de la miniatura' });
    const pixels = () => previewMini.evaluate(canvas => canvas.toDataURL());
    const blank = await previewMini.evaluate(canvas => {
      const empty = document.createElement('canvas');
      empty.width = canvas.width;
      empty.height = canvas.height;
      return empty.toDataURL();
    });
    const initialFigure = await pixels();
    const fitsNpcDialog = style =>
      dm.locator('#modal').evaluate((dialog, style) => {
        const bounds = dialog.getBoundingClientRect();
        const body = dialog.querySelector('.ui-dialog-body');
        return (
          document.documentElement.dataset.uiStyle === style &&
          bounds.left >= 0 &&
          bounds.right <= 390 &&
          body.scrollWidth <= body.clientWidth + 1 &&
          dialog.scrollWidth <= dialog.clientWidth + 1
        );
      }, style);
    await dm.locator('#dialog-form [name=name]').fill('Tizne');
    await dm.locator('#dialog-form [name=class]').selectOption('wizard');
    const wizardFigure = await pixels();
    await dm.locator('#dialog-form [name=level]').fill('3');
    await dm.locator('#dialog-form [name=race]').selectOption('kobold-base-MPMM');
    check(
      'Miniatura del PNJ aliado: cambia con clase y raza, y entra en 390 px en Limpio',
      initialFigure !== blank &&
        initialFigure !== wizardFigure &&
        wizardFigure !== (await pixels()) &&
        (await previewMini.isVisible()) &&
        (await fitsNpcDialog('clean')),
    );
    await dm.locator('#dialog-form [name=spell-add]').selectOption('magic-missile');
    await dm.getByRole('button', { name: 'Crear aliado' }).click();
    await dm.getByRole('button', { name: 'Sumar a iniciativa' }).click();
    check(
      'PNJ aliado: la iniciativa lo incorpora como objetivo amigo',
      await dm.evaluate(() => {
        const npc = party.characters[0],
          entry = party.combatants[0];
        return entry?.kind === 'pc' && entry.character_id === npc.id && npc.data.prepared.includes('magic-missile');
      }),
    );
    await dm.locator('.dm-ally-row [data-action=npc-control]').click();
    const npc = dm.frameLocator('#dm-ally-control iframe');
    await npc.locator('#active-character-name').filter({ hasText: 'Tizne' }).waitFor();
    check(
      'PNJ aliado: el DM controla la ficha sin cambiar de personaje activo',
      await npc.locator('body').evaluate((body, player) => {
        const sheet = JSON.parse(localStorage.getItem(CharacterStorage.activeKey()));
        return (
          body.classList.contains('dm-ally-sheet') &&
          sheet.friendlyNpc &&
          localStorage.getItem('dnd-party-active-v1') === player
        );
      }, playerId),
    );
    await npc.locator('body').evaluate(() => (location.hash = 'character'));
    await npc.getByRole('button', { name: 'Editar figura', exact: true }).click();
    await npc.locator('#dialog-form [name=neck]').selectOption('pendant');
    await npc.getByRole('button', { name: 'Guardar miniatura', exact: true }).click();
    await npc.getByRole('button', { name: 'Elegir miniatura', exact: true }).click();
    await npc.getByRole('radio', { name: 'Miniatura de criatura' }).check();
    await npc.getByLabel('Criatura', { exact: true }).selectOption('cultist');
    await npc.getByRole('button', { name: 'Guardar', exact: true }).click();
    const editedNpc = await npc
      .locator('body')
      .evaluate(() => JSON.parse(localStorage.getItem(CharacterStorage.activeKey())));
    await npc.getByRole('button', { name: 'Elegir miniatura', exact: true }).click();
    await npc.getByRole('radio', { name: 'Figura del personaje' }).check();
    await npc.getByRole('button', { name: 'Guardar', exact: true }).click();
    check(
      'Controlar PNJ: guarda los cambios de figura y permite alternar entre figura y criatura',
      editedNpc.miniature.neck === 'pendant' &&
        editedNpc.creatureModel?.model === 'cultist' &&
        (await npc.locator('body').evaluate(() => {
          const s = JSON.parse(localStorage.getItem(CharacterStorage.activeKey()));
          return s.creatureModel === null && s.miniature.neck === 'pendant';
        })),
    );
    await dm.getByRole('button', { name: 'Cerrar ficha de aliado' }).click();
    const representative = await dm.evaluate(saved => {
      const player = { id: crypto.randomUUID(), owner_id: 'jugador', name: 'Lyra', data: { ...saved, name: 'Lyra' } };
      party.characters.push(player);
      party.combatants.push({
        id: player.id,
        character_id: player.id,
        kind: 'pc',
        name: player.name,
        init: null,
        tiebreak: 2,
      });
      for (const name of ['Guardia', 'Lobo'])
        party.combatants.push({ id: crypto.randomUUID(), kind: 'monster', name, init: 15, tiebreak: 1 });
      Cloud.post = async (campaignId, kind, payload, options) => ({
        id: 9001,
        kind,
        payload,
        target_character: options.target,
      });
      Cloud.setInitiativeOrder = async (campaignId, mode, ids) => {
        for (const row of party.combatants) row.turn_priority = ids.indexOf(row.id);
        party.encounter = { initiative_mode: mode };
      };
      draw();
      return player.id;
    }, fixture);
    await dm.getByRole('tab', { name: /^En sesión/ }).click();
    await dm.getByRole('button', { name: 'Opciones de iniciativa' }).click();
    await dm.getByRole('button', { name: 'Modo de iniciativa' }).click();
    await dm.locator('#dialog-form [name=mode]').selectOption('alternating');
    await dm.locator('#dialog-form [name=roller]').selectOption(representative);
    await dm.getByRole('button', { name: 'Pedir tirada al representante' }).click();
    check(
      'Iniciativa alternada: el pedido se envía al representante',
      await dm.evaluate(id => feed.find(e => e.id === 9001)?.target_character === id, representative),
    );
    await dm.evaluate(
      id =>
        onChange('events', {
          eventType: 'INSERT',
          new: {
            id: 9002,
            kind: 'roll-response',
            author_id: 'jugador',
            payload: {
              requestId: 9001,
              characterId: id,
              character: 'Lyra',
              label: 'Iniciativa de la party',
              total: 19,
            },
          },
        }),
      representative,
    );
    await dm.locator('#dialog-form [name=dm-total]').fill('10');
    await dm.getByRole('button', { name: 'Subir Lyra' }).click();
    const preview = await dm.locator('[data-init-preview]').textContent();
    await dm.getByRole('button', { name: 'Guardar iniciativa' }).click();
    await dm.waitForFunction(() => party.encounter?.initiative_mode === 'alternating');
    check(
      'Iniciativa alternada: guarda el orden que vio el DM',
      preview ===
        (await dm.evaluate(() =>
          tracker()
            .entries.map(e => e.name)
            .join(' → '),
        )) && preview.startsWith('Lyra →'),
      preview,
    );
    await dm.evaluate(() => {
      party.viewerIsDM = true;
      party.enemyNpcs = [];
      Cloud.createEnemyNpc = async (table, data) => {
        const row = { id: crypto.randomUUID(), owner_id: table.dm_id, name: data.name, data, updated_at: '2026-01-01' };
        party.enemyNpcs.push(row);
        return row.id;
      };
      Cloud.addEnemyNpcToInitiative = async (id, init, hidden) => {
        const row = party.enemyNpcs.find(e => e.id === id);
        party.combatants.push({ id, character_id: id, kind: 'monster', name: row.name, init, hidden, status: 'ileso' });
      };
    });
    await dm.getByRole('tab', { name: 'Preparar' }).click();
    await dm.evaluate(() => UIStyle.set('pixel'));
    await dm.getByRole('button', { name: 'Nuevo enemigo' }).click();
    await dm.locator('#dialog-form [name=name]').fill('Varka');
    await dm.locator('#dialog-form [name=class]').selectOption('wizard');
    await dm.locator('#dialog-form [name=level]').fill('3');
    await dm.locator('#dialog-form [name=race]').selectOption('kobold-base-MPMM');
    await dm.locator('#dialog-form [name=spell-add]').selectOption('magic-missile');
    await dm.getByRole('radio', { name: 'Miniatura de criatura' }).check();
    await dm.getByLabel('Criatura', { exact: true }).selectOption('dragon-red');
    await dm.getByLabel('Edad o variante').selectOption('adult');
    check(
      'Miniatura del PNJ enemigo: dibuja la variante adulta y entra en 390 px en Pixelado',
      (await previewMini.isVisible()) &&
        (await pixels()) !== blank &&
        (await fitsNpcDialog('pixel')) &&
        (await dm.locator('.npc-mini-preview figcaption').getByText('Enorme · 3 × 3', { exact: false }).isVisible()),
    );
    await dm.getByRole('button', { name: 'Crear enemigo' }).click();
    const enemyCard = dm.locator('.dm-ally-row').filter({ hasText: 'Varka' });
    await enemyCard.getByRole('button', { name: 'Sumar a iniciativa' }).click();
    await dm.getByLabel('Ocultar al enemigo hasta revelarlo').check();
    await dm.getByRole('button', { name: 'Sumar', exact: true }).click();
    await dm.waitForFunction(() => party.combatants.some(e => e.kind === 'monster'));
    check(
      'PNJ enemigo: se guarda separado de la party y entra oculto como criatura',
      await dm.evaluate(() => {
        const row = party.enemyNpcs[0];
        const entry = party.combatants.find(c => c.character_id === row.id);
        return (
          row.data.enemyNpc && entry.kind === 'monster' && entry.hidden && !party.characters.some(c => c.id === row.id)
        );
      }),
    );
    await enemyCard.getByRole('button', { name: 'Controlar' }).click();
    await npc.locator('#active-character-name').filter({ hasText: 'Varka' }).waitFor();
    const snapshot = await dm.evaluate(() => party);
    await pnjBoard(browser, base, errors, snapshot);
    await npc.locator('body').evaluate((body, data) => {
      Cloud.enabled = true;
      Cloud.reconcile = async () => ({ action: 'none' });
      Cloud.party = async () => data;
      Cloud.events = async () => [];
      Cloud.pendingCommands = async () => [];
      Cloud.subscribe = async () => () => {};
      window.npcTestEvents = [];
      Cloud.post = async (campaign, kind, payload, opts) => {
        window.npcTestEvents.push({ kind, payload, opts });
        return { id: window.npcTestEvents.length };
      };
      TableUI.boot();
    }, snapshot);
    await npc.locator('body').evaluate(async () => {
      for (let i = 0; i < 12 && !TableUI.targets().monsters.some(x => x.player); i++)
        await new Promise(resolve => setTimeout(resolve, 50));
    });
    check(
      'PNJ enemigo: puede atacar a un aliado de la party y enviarle daño',
      await npc.locator('body').evaluate(async () => {
        const target = TableUI.targets().monsters.find(x => x.name === 'Tizne' && x.player);
        if (!target || !Classes.usable(state).includes('magic-missile')) return false;
        const result = await TableUI.resolveTarget(target.id, 25, 20, 'Ataque de prueba');
        await TableUI.damageTarget(target.id, 6, 'Daño de prueba', { crit: true, type: 'fire' });
        return (
          result.hit &&
          window.npcTestEvents.some(
            e =>
              e.kind === 'damage' && e.opts.target === target.id && e.payload.amount === 6 && e.payload.crit === true,
          )
        );
      }),
    );
    await dm.getByRole('button', { name: 'Cerrar ficha de aliado' }).click();
    await dm.getByRole('button', { name: 'Preparar encuentro' }).click();
    await dm.locator('#dialog-form [name=name]').fill('La emboscada');
    await dm.getByRole('button', { name: 'Crear', exact: true }).click();
    await dm.getByRole('button', { name: 'PNJ guardados' }).click();
    await dm.getByLabel('Tizne · aliado').check();
    await dm.getByLabel('Varka · enemigo').check();
    await dm.locator('#dialog-form').getByRole('button', { name: 'Agregar', exact: true }).click();
    await dm.waitForFunction(() => Encounters.list()[0]?.monsters.length === 2);
    check(
      'Encuentros preparados: reutilizan las fichas aliada y enemiga',
      await dm.evaluate(() => {
        const [encounter] = Encounters.list();
        return (
          encounter.monsters.length === 2 &&
          encounter.monsters[0].npcId === party.characters.find(c => c.name === 'Tizne').id &&
          encounter.monsters[1].npcId === party.enemyNpcs[0].id
        );
      }),
    );
    await dm.evaluate(() => {
      const waiting = { ...party.characters.find(c => c.name === 'Tizne'), id: crypto.randomUUID(), name: 'Yara' };
      party.characters.push(waiting);
      party.campaign.settings.session = { n: 1, start: new Date().toISOString() };
      Cloud.updateSettings = async (id, value) => value;
      window.sessionPosts = [];
      Cloud.post = async (id, kind, payload, options) => {
        const event = { id: 9100 + window.sessionPosts.length, kind, payload, target_character: options?.target };
        window.sessionPosts.push(event);
        return event;
      };
      draw();
    });
    await dm.getByRole('tab', { name: 'Campaña' }).click();
    await dm.getByRole('button', { name: 'Terminar sesión' }).click();
    check(
      'Reparto de PX: marca a la party activa y deja fuera los aliados en reserva',
      (await dm.getByLabel('Lyra', { exact: true }).isChecked()) &&
        (await dm.getByLabel('Tizne', { exact: true }).isChecked()) &&
        !(await dm.getByLabel('Yara', { exact: true }).isChecked()),
    );
    await dm.getByLabel('Tizne', { exact: true }).uncheck();
    await dm.locator('#dialog-form [name=xp]').fill('30');
    await dm.locator('#dialog-form').getByRole('button', { name: 'Terminar sesión' }).click();
    await dm.waitForFunction(() => window.sessionPosts.some(e => e.kind === 'session-end'));
    check(
      'Reparto de PX: el DM puede quitar a un aliado y otorgar PX solo a la ficha elegida',
      await dm.evaluate(id => {
        const xp = window.sessionPosts.filter(e => e.kind === 'xp');
        const summary = window.sessionPosts.find(e => e.kind === 'session-end');
        return (
          xp.length === 1 &&
          xp[0].target_character === id &&
          xp[0].payload.amount === 30 &&
          summary.payload.recipients.join() === id
        );
      }, representative),
    );
    // Tiendas del DM: se arman en Preparar, toman el precio del catálogo y vender descuenta existencias.
    await dm.evaluate(async () => {
      window.shopStore = new Map();
      Cloud.shops = async () => Array.from(window.shopStore.values(), row => structuredClone(row));
      Cloud.saveShop = async (campaignId, id, data, revision) => {
        if ((window.shopStore.get(id)?.revision ?? null) !== revision) return null;
        const saved = { data: structuredClone(data), revision: (revision || 0) + 1 };
        window.shopStore.set(id, saved);
        return structuredClone(saved);
      };
      Cloud.deleteShop = async (campaignId, id) => window.shopStore.delete(id);
      window.sessionPosts.length = 0;
      await ShopsUI.sync();
    });
    await dm.getByRole('tab', { name: 'Preparar' }).click();
    await dm.getByRole('button', { name: '+ Nueva tienda', exact: true }).click();
    await dm.locator('#dialog-form [name=name]').fill('La Forja');
    await dm.locator('#dialog-form [name=kind]').fill('Herrería');
    await dm.getByRole('button', { name: 'Crear tienda', exact: true }).click();
    await dm.getByRole('button', { name: '+ Objeto', exact: true }).click();
    await dm.locator('#dialog-form [name=name]').fill('espada larga');
    await dm.locator('#dialog-form .item-ref-pick[data-ref="gear:longsword"]').click();
    const suggested = await dm.locator('#dialog-form [name=gp]').inputValue();
    await dm.locator('#dialog-form [name=stock]').fill('2');
    await dm.locator('#dialog-form').getByRole('button', { name: 'Agregar', exact: true }).click();
    await dm.waitForFunction(() => [...window.shopStore.values()][0]?.data.items.length === 1);
    check(
      'Tiendas: el objeto del catálogo entra con su precio del Manual y sus existencias',
      suggested === '15' &&
        (await dm.evaluate(() => {
          const [shop] = [...window.shopStore.values()];
          const [item] = shop.data.items;
          return (
            shop.data.name === 'La Forja' &&
            item.ref?.kind === 'gear' &&
            item.ref?.id === 'longsword' &&
            item.cp === 1500 &&
            item.stock === 2 &&
            document.querySelector('.shops-card')?.textContent.includes('Quedan 2') &&
            document.documentElement.scrollWidth <= 391
          );
        })),
    );
    await dm.getByRole('button', { name: 'Vender Espada larga', exact: true }).click();
    await dm.locator('#dialog-form [name=who]').selectOption(representative);
    await dm.locator('#dialog-form').getByRole('button', { name: 'Vender', exact: true }).click();
    const broke = await dm.locator('#form-error').textContent();
    await dm.locator('#dialog-form [name=gp]').fill('8');
    await dm.locator('#dialog-form').getByRole('button', { name: 'Vender', exact: true }).click();
    await dm.waitForFunction(() => window.sessionPosts.some(e => e.kind === 'item'));
    check(
      'Tiendas: si no le alcanza no vende; al vender cobra, entrega el objeto y descuenta existencias',
      broke.includes('No le alcanza') &&
        (await dm.evaluate(id => {
          const [shop] = [...window.shopStore.values()];
          const pay = window.sessionPosts.find(e => e.kind === 'gold-remove');
          const item = window.sessionPosts.find(e => e.kind === 'item');
          return (
            shop.data.items[0].stock === 1 &&
            pay?.target_character === id &&
            pay.payload.gp === 8 &&
            item?.target_character === id &&
            item.payload.ref?.id === 'longsword' &&
            window.sessionPosts.every(e => !JSON.stringify(e.payload).includes('"stock"'))
          );
        }, representative)),
    );
    await dm.evaluate(() => {
      Cloud.stagedTokens = async () => {
        const [encounter] = Encounters.list();
        return encounter.monsters.map(row => ({ map_id: 'map', stage: 'enc:' + encounter.id + ':' + row.uid }));
      };
      window.stagedNpcLinks = [];
      Cloud.linkStaged = async (id, links) => window.stagedNpcLinks.push(...links);
      Cloud.board = async () => ({ maps: [{ id: 'map', name: 'Bosque' }], board: { map_id: 'map' } });
    });
    await dm.getByRole('tab', { name: 'Preparar' }).click();
    await dm.getByRole('button', { name: '¡Lanzar!', exact: true }).click();
    await dm.waitForFunction(() => Encounters.list()[0]?.launched);
    check(
      'Encuentros preparados: lanzar reutiliza las entradas de iniciativa y enlaza las posiciones de ambos PNJ',
      await dm.evaluate(() => {
        const links = window.stagedNpcLinks;
        return (
          links.length === 2 &&
          links.every(link => {
            const entries = party.combatants.filter(c => c.character_id === link.npcId);
            return entries.length === 1 && entries[0].id === link.combatantId;
          })
        );
      }),
    );
    await dm.evaluate(() => {
      Cloud.user = async () => ({ id: 'dm' });
      Cloud.board = window.readBoard;
      Cloud.subscribeBoard = async () => ({ send() {}, close() {} });
      Cloud.addTokens = async () => [];
      Cloud.saveMap = window.saveMap;
      Cloud.setBoardMap = window.setMap;
      localStorage.setItem('dnd-dice-mode', 'auto');
    });
    await dm.getByRole('button', { name: 'Tablero', exact: true }).click();
    await dm.locator('[data-action=bd-maps]').click();
    await dm.getByRole('button', { name: 'Nuevo mapa', exact: true }).click();
    await dm.getByLabel('En blanco', { exact: true }).check();
    await dm.locator('#dialog-form [name=name]').fill('Mapa entre dispositivos');
    await dm.getByRole('button', { name: 'Crear mapa', exact: true }).click();
    await dm.waitForFunction(() => Board._state().board?.map_id);
    await dm.evaluate(() => {
      let failed = false;
      Cloud.saveMap = async (...args) => {
        if (!failed) {
          failed = true;
          throw Error('Corte de conexión de prueba');
        }
        return window.saveMap(...args);
      };
    });
    await dm.getByRole('button', { name: 'Editar mapa', exact: true }).click();
    await dm.locator('[data-action=bd-tool][data-tool=fog]').click();
    await dm.getByLabel('Niebla activa').check();
    await dm.getByText('Cambios del mapa pendientes:', { exact: false }).waitFor();
    await dm.evaluate(() => dispatchEvent(new Event('online')));
    await dm.waitForFunction(
      () => Board._state().maps[0]?.fog?.on === true && !Object.keys(Board._state().pending).length,
    );
    const sharedParty = await dm.evaluate(() => party);

    const device = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    device.on('pageerror', e => errors.push(e.message));
    await device.exposeFunction('readDrafts', readDrafts);
    await device.exposeFunction('readBoard', readBoard);
    await device.route('**/config.js', route =>
      route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
    );
    await device.goto(base + 'dm.html');
    await device.evaluate(async snapshot => {
      localStorage.setItem('dnd-dice-mode', 'auto');
      Cloud.enabled = true;
      Cloud.party = async () => snapshot;
      Cloud.user = async () => ({ id: 'dm' });
      Cloud.events = async () => [];
      Cloud.subscribe = async () => () => {};
      Cloud.subscribeBoard = async () => ({ send() {}, close() {} });
      Cloud.addTokens = async () => [];
      Cloud.applyUnloadedEnemyDamage = async () => false;
      Cloud.preparedEncounters = window.readDrafts;
      Cloud.board = window.readBoard;
      await open(snapshot.campaign.id);
    }, sharedParty);
    await device.getByRole('tab', { name: 'Preparar' }).click();
    await device.locator('.prepared-head').filter({ hasText: 'La emboscada' }).waitFor();
    check(
      'Otro dispositivo: carga el encuentro preparado y sus dos PNJ desde la mesa',
      await device.evaluate(() => Encounters.list()[0]?.monsters.length === 2),
    );
    await device.getByRole('button', { name: 'Tablero', exact: true }).click();
    await device.locator('.board-title b').filter({ hasText: 'Mapa entre dispositivos' }).waitFor();
    check(
      'Otro dispositivo: abre el mapa creado por el DM sin copiar datos del navegador',
      await device.evaluate(() => Board._state().maps.some(m => m.name === 'Mapa entre dispositivos')),
    );
    check(
      'Otro dispositivo: recibe la niebla guardada tras recuperar la conexión',
      await device.evaluate(() => Board._state().fogOn),
    );
    await device.getByRole('button', { name: 'Cerrar el tablero' }).click();
    await device.setViewportSize({ width: 1440, height: 900 });
    const screenLink = device.getByRole('link', { name: 'Pantalla para jugadores' });
    const displayParty = structuredClone(sharedParty);
    displayParty.campaign.settings.calendar = { year: 930, day: 3, time: '21:45' };
    displayParty.combatants = [
      { id: 'ally', name: 'Lyra', init: 12 },
      { id: 'hidden', name: 'Acechador secreto', hidden: true, init: 20 },
    ];
    displayParty.encounter = { active: true, current_id: 'ally', round: 2 };
    let displayBoard = structuredClone(readBoard(sharedParty.campaign.id));
    await device.context().exposeFunction('displayParty', () => displayParty);
    await device.context().exposeFunction('displayBoard', () => displayBoard);
    await device.context().route('**/cloud.js', route =>
      route.fulfill({
        contentType: 'application/javascript',
        body:
          fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8') +
          `
        Object.assign(Cloud, {
          enabled: true, user: async () => ({id: 'dm'}), party: displayParty, board: displayBoard,
          subscribe: async (_, handler) => { window.partyChanged = handler; },
          subscribeBoard: async (_, handler, receive) => { window.boardChanged = handler; window.boardMessage = receive; return {close() {}}; }
        });`,
      }),
    );
    const opened = device.waitForEvent('popup');
    await device.getByRole('button', { name: 'Más', exact: true }).click();
    await screenLink.click();
    const display = await opened;
    display.on('pageerror', e => errors.push(e.message));
    await display.locator('#player-screen-party time').filter({ hasText: '21:45' }).waitFor();
    await display.locator('.screen-clock [aria-label="Noche"]').waitFor();
    await display.waitForFunction(() => Board._state().fogOn && !!window.boardChanged);
    check(
      'Pantalla para jugadores: la pestaña independiente mantiene la niebla y oculta las herramientas',
      (await display.title()) === 'Pantalla para jugadores' &&
        (await device.title()) !== (await display.title()) &&
        (await display.locator('#board-tools button').count()) === 0 &&
        !(await display.evaluate(() => Board._state().isDM)),
    );
    // La pantalla del DM en el teléfono transmite al receptor real del tablero público.
    await dm.exposeFunction('sendSceneMessage', msg => display.evaluate(m => window.boardMessage(m), msg));
    await dm.evaluate(() => {
      Board._state().channel.send = window.sendSceneMessage;
    });
    await dm.evaluate(() => Board.aimSpell('lightning'));
    await dm.getByRole('button', { name: 'Tormenta', exact: true }).tap();
    await dm.waitForFunction(
      () =>
        Board._state().maps.find(m => m.id === Board._state().mapId)?.grid.weather === 'storm' &&
        !Object.keys(Board._state().pending).length,
    );
    displayBoard = structuredClone(readBoard(sharedParty.campaign.id));
    const liveMap = displayBoard.maps.find(m => m.id === displayBoard.board.map_id);
    await display.evaluate(row => window.boardChanged('maps', { eventType: 'UPDATE', new: row }), liveMap);
    await display.waitForFunction(() => Board._state().grid.weather === 'storm');
    check(
      'Efectos: la tormenta elegida en el teléfono se guarda por mapa y llega a la pantalla',
      liveMap.grid.weather === 'storm',
    );
    await dm.getByRole('button', { name: 'Relámpago', exact: true }).tap();
    await dm.getByRole('button', { name: 'Plegar opciones', exact: true }).tap();
    // La casilla central está cubierta. El mismo toque solo aparece al revelarla.
    const target = dm.locator('#board');
    await target.tap();
    await dm.waitForFunction(() => Board._state().casts.some(c => c.kind === 'lightning'));
    check(
      'Efectos: un impacto dentro de la niebla queda oculto',
      await display.evaluate(() => Board._state().casts.length === 0),
    );
    await display.evaluate(
      row => window.boardChanged('maps', { eventType: 'UPDATE', new: { ...row, fog: { on: false } } }),
      liveMap,
    );
    await target.tap();
    await display.waitForFunction(() => Board._state().casts.some(c => c.kind === 'lightning'));
    await display.evaluate(() => window.boardMessage({ t: 'spell', map: 'mapa-privado', kind: 'heal', x: 1, y: 1 }));
    check(
      'Efectos: un toque llega a la casilla del otro dispositivo y un mapa privado queda aislado',
      await display.evaluate(() => Board._state().casts.every(c => c.kind === 'lightning')),
    );
    await display.waitForFunction(() => Board._state().casts.length === 0);
    const overlays = display.locator('#player-screen-party');
    check(
      'Pantalla para jugadores: muestra fecha, PG e iniciativa con inicial y nombre, sin revelar criaturas ocultas',
      (await overlays.innerText()).includes('4 de Mes 1, año 930') &&
        (await overlays.locator('.screen-initiative li').allTextContents()).join(',') === 'LLyra' &&
        (await overlays.locator('meter').count()) > 0 &&
        (await overlays.locator('[aria-current]').innerText()).includes('Lyra') &&
        !(await overlays.innerText()).includes('Acechador secreto'),
    );
    check(
      'Pantalla para jugadores: el mapa ocupa todo el ancho con reloj, party e iniciativa superpuestos',
      await display.evaluate(() => {
        const rect = sel => document.querySelector(sel).getBoundingClientRect();
        const map = rect('#board'),
          clock = rect('.screen-clock'),
          party = rect('.screen-roster'),
          turns = rect('.screen-initiative');
        return (
          Math.abs(map.width - document.documentElement.clientWidth) <= 1 &&
          clock.left - map.left < 32 &&
          clock.top >= rect('#board-top').bottom &&
          getComputedStyle(document.querySelector('.screen-clock')).backgroundColor === 'rgba(0, 0, 0, 0)' &&
          map.bottom - party.bottom < 32 &&
          Math.abs((party.left + party.right - map.left - map.right) / 2) < 2 &&
          map.right - turns.right < 32 &&
          turns.bottom <= party.top &&
          turns.top >= clock.bottom
        );
      }),
    );
    await device.evaluate(cal => {
      party.campaign.settings.calendar = cal;
      Cloud.updateSettings = async (_, settings) => Cloud.cleanSettings(settings);
      draw();
    }, displayParty.campaign.settings.calendar);
    await device.getByRole('tab', { name: 'Campaña' }).click();
    await device.getByRole('button', { name: 'Opciones del calendario' }).click();
    await device.getByRole('button', { name: 'Cambiar hora' }).click();
    await device.getByLabel('Hora', { exact: true }).fill('06:00');
    // El servidor simulado devuelve la hora guardada cuando la otra pestaña recibe el aviso.
    displayParty.campaign.settings.calendar.time = '06:00';
    await device.getByRole('button', { name: 'Guardar', exact: true }).click();
    await overlays.locator('time').filter({ hasText: '06:00' }).waitFor();
    check(
      'Reloj del mundo: al pasar de noche a día aparece el sol',
      await overlays.locator('.clock-sky.day').isVisible(),
    );
    const hero = displayParty.characters.find(c => c.id === representative);
    hero.data.miniature = {
      race: 'owlin',
      offhand: 'book',
      gear: 'lute',
      height: 182,
      headwear: 'cowl',
      neck: 'skull',
      scar: 'claw',
    };
    await display.evaluate(
      ({ character, map }) => {
        const pack = Miniatures.boardPack;
        Miniatures.boardPack = model => {
          window.seenMini = model;
          return pack(model);
        };
        window.boardChanged('map_tokens', {
          eventType: 'INSERT',
          new: {
            id: 'token-musico',
            character_id: character,
            map_id: map,
            kind: 'pc',
            name: 'Lyra',
            x: 2,
            y: 2,
            size: 1,
          },
        });
      },
      { character: hero.id, map: liveMap.id },
    );
    hero.updated_at = 'updated';
    hero.data.hp = 0;
    displayParty.encounter.current_id = 'hidden';
    await display.evaluate(() => window.partyChanged('characters'));
    await overlays.locator('meter[value="0"]').first().waitFor();
    check(
      'Pantalla para jugadores: los PG en cero y el turno oculto se actualizan en vivo',
      (await overlays.locator('li').filter({ hasText: 'Lyra' }).locator('meter[value="0"]').count()) === 1 &&
        (await overlays.locator('[aria-current]').count()) === 0,
    );
    await display.waitForFunction(() => window.seenMini?.gear === 'lute');
    check(
      'Miniaturas: la pantalla de jugadores dibuja la figura de la ficha vinculada',
      await display.evaluate(
        () =>
          window.seenMini.race === 'owlin' &&
          window.seenMini.offhand === 'book' &&
          window.seenMini.height === 182 &&
          window.seenMini.headwear === 'cowl' &&
          window.seenMini.neck === 'skull' &&
          window.seenMini.scar === 'claw',
      ),
    );
    await display.evaluate(map => {
      const selection = CreatureMiniatures.selection;
      window.seenCreatures = new Set();
      CreatureMiniatures.selection = (...args) => {
        const model = selection(...args);
        if (model) window.seenCreatures.add(model.id);
        return model;
      };
      const tokens = [
        ['Lobo terrible 2', null, false],
        ['El cobrador', 'mimic', false],
        ['Trol', null, true],
        ['Esqueleto', null, false],
        ['Goblin 2', null, false],
        ['Aguja', 'dragon-silver', false],
        ['Dragón azul adulto', null, true],
        ['Dragón rojo adulto', 'sigil', false],
      ];
      tokens.forEach(([name, creature_model, hidden], i) =>
        window.boardChanged('map_tokens', {
          eventType: 'INSERT',
          new: {
            id: 'creature-preview-' + i,
            map_id: map,
            kind: 'monster',
            name,
            creature_model,
            hidden,
            x: 1 + i,
            y: 3,
            size: 1,
          },
        }),
      );
    }, liveMap.id);
    await display.waitForFunction(() => window.seenCreatures.has('dragon-silver'));
    check(
      'Pantalla para jugadores: figuras automáticas y elegidas por el DM respetan la visibilidad y el emblema',
      await display.evaluate(
        () => [...window.seenCreatures].sort().join(',') === 'dragon-silver,goblin,mimic,skeleton,wolf',
      ),
    );
    await display.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))));
    const beforeHiddenDataUrl = await display.evaluate(() => {
      const nativeRaf = window.requestAnimationFrame.bind(window);
      const nativeCancel = window.cancelAnimationFrame.bind(window);
      let hidden = false,
        fakeRafId = 1000000;
      const state = {
        rafWhileHidden: 0,
        rafAfterVisible: 0,
        setHidden(next) {
          hidden = Boolean(next);
          document.dispatchEvent(new Event('visibilitychange'));
        },
        restore() {
          window.requestAnimationFrame = nativeRaf;
          window.cancelAnimationFrame = nativeCancel;
          delete document.hidden;
          delete document.visibilityState;
          document.dispatchEvent(new Event('visibilitychange'));
          delete window._hiddenTest;
        },
      };
      window._hiddenTest = state;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => (hidden ? 'hidden' : 'visible'),
      });
      window.requestAnimationFrame = cb => {
        if (hidden) {
          state.rafWhileHidden++;
          return ++fakeRafId;
        }
        state.rafAfterVisible++;
        return nativeRaf(cb);
      };
      window.cancelAnimationFrame = id => {
        if (id > 1000000) return;
        return nativeCancel(id);
      };
      state.setHidden(true);
      return document.querySelector('#board').toDataURL();
    });
    hero.updated_at = 'updated-hidden';
    hero.data.hp = 12;
    await display.evaluate(
      ({ character, map }) => {
        window.boardChanged('map_tokens', {
          eventType: 'UPDATE',
          new: {
            id: 'token-musico',
            character_id: character,
            map_id: map,
            kind: 'pc',
            name: 'Lyra',
            x: 6,
            y: 4,
            size: 1,
            updated_at: '2026-12-06T23:00:00.000Z',
          },
        });
        window.partyChanged('characters');
      },
      { character: hero.id, map: liveMap.id },
    );
    await overlays.locator('li').filter({ hasText: 'Lyra' }).locator('meter[value="12"]').waitFor();
    await display.waitForFunction(
      prev =>
        Board._state().tokens.find(t => t.id === 'token-musico')?.x === 6 &&
        Board._state().dirty === false &&
        document.querySelector('#board').toDataURL() !== prev,
      beforeHiddenDataUrl,
    );
    const hiddenCheck = await display.evaluate(() => ({
      hidden: document.hidden === true,
      rafWhileHidden: window._hiddenTest.rafWhileHidden,
    }));
    await display.evaluate(() => {
      window._hiddenTest.rafAfterVisible = 0;
      window._hiddenTest.setHidden(false);
    });
    await display.waitForFunction(() => window._hiddenTest.rafAfterVisible > 0);
    await display.evaluate(() => window._hiddenTest.restore());
    check(
      'Pantalla para jugadores: con la pestaña oculta actualiza estado, party y lienzo sin rAF y retoma rAF al volver',
      hiddenCheck.hidden && hiddenCheck.rafWhileHidden === 0,
    );
    displayParty.encounter.active = false;
    await display.evaluate(() => window.partyChanged('encounter'));
    await overlays.locator('.screen-initiative').waitFor({ state: 'hidden' });
    check(
      'Pantalla para jugadores: al terminar la iniciativa se retira la lista aunque queden combatientes',
      (await overlays.locator('.screen-initiative li').count()) === 0 &&
        (await overlays.locator('.screen-roster').isVisible()),
    );
    displayBoard = { board: { map_id: null }, maps: [{ id: 'prep', name: 'Mapa secreto' }], tokens: [] };
    await display.evaluate(
      id => window.boardChanged('boards', { new: { campaign_id: id, map_id: null } }),
      sharedParty.campaign.id,
    );
    await display.locator('#screen-map-empty').waitFor();
    check(
      'Pantalla para jugadores: sin mapa público sigue mostrando la party y oculta los mapas preparados',
      (await overlays.isVisible()) && !(await display.locator('body').innerText()).includes('Mapa secreto'),
    );
    await device.evaluate(() => {
      Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (Linux; Android) Mobile' });
      draw();
    });
    check('Pantalla para jugadores: el acceso está oculto en Android', (await screenLink.count()) === 0);
    await display.close();
    await device.close();
    await dm.close();
    await wallsAndDoors(browser, base, errors);
    await hiddenTabSync(browser, base, errors);
    await offTurnDrag(browser, base, errors);
    await manualFogSight(browser, base, errors);
    await entryPages(browser, base, errors);
    await asiSwaps(browser, base, errors);
    await pixelTerrain(browser, base, errors);
    await objectPropsBoard(browser, base, errors);
    await require('./browser-checks')(browser, base, check, errors);
    await require('./browser-doors')(browser, base, check, errors);
    await require('./browser-neighbours')(browser, base, check, errors);
    await require('./browser-hud')(browser, base, check, errors);
    await require('./browser-board-dialogs')(browser, base, check, errors);
    await require('./browser-dungeon')(browser, base, check, errors);
    await require('./browser-ui-foundation')(browser, base, check, errors);
    await require('./browser-dm-screen')(browser, base, check, errors);
    await require('./browser-sheet').regressions(browser, base, check, errors);
    await require('./browser-spells-gear').regressions(browser, base, check, errors);
    await require('./browser-sheet-part3').regressions(browser, base, check, errors);
    await require('./browser-creator').regressions(browser, base, check, errors);
    await require('./browser-dialogs')(browser, base, check, errors);
    await require('./browser-app-rest').regressions(browser, base, check, errors);
    await require('./browser-homebrew-spells')(browser, base, check, errors);
    await require('./browser-homebrew-enemies')(browser, base, check, errors);
    await require('./browser-item-effects')(browser, base, check, errors);
    await require('./browser-stat-block')(browser, base, check, errors);
    await require('./browser-bestiary-sheets')(browser, base, check, errors);
    await require('./browser-dice-flow')(browser, base, check, errors);
    await require('./browser-dm-block-board')(browser, base, check, errors);
    const homebrewFX = await require('./check-homebrew-fx')(browser, base);
    check(`Animaciones homebrew: ${homebrewFX.casts} lanzamientos, ${homebrewFX.visuals} animaciones`, true);
    check('Sin errores de JavaScript', !errors.length, errors.join(' | '));
  } finally {
    await browser.close();
    server.close();
  }
  const failed = checks.filter(c => !c.ok).length;
  console.log(`\n${checks.length - failed} de ${checks.length} recorridos bien.`);
  process.exit(failed ? 1 : 0);
}
module.exports = { serve };
if (require.main === module) main();
