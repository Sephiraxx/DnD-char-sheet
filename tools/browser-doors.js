// Puertas: clientes reales con el guardado y el canal de la mesa en memoria.
const fs = require('node:fs');
const path = require('node:path');
const B = require('../board-core');
const ROOT = path.join(__dirname, '..');
module.exports = async function doors(browser, base, check, errors, before = false) {
  const fixture = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/fixtures/wizard-3.json'), 'utf8'));
  const generated = require('../board-gen').generate('dungeon', { cols: 16, rows: 12, seed: 42 });
  const cells = generated.terrain;
  // La planta puede dejar puertas en ambos ejes. Usar las más cercanas al centro para que el editor no tape los toques.
  const doors = [...cells]
    .flatMap((code, i) => (code === 'D' ? [{ i, x: i % generated.cols, y: Math.floor(i / generated.cols) }] : []))
    .sort((a, b) => Math.hypot(a.x - 8, a.y - 6) - Math.hypot(b.x - 8, b.y - 6));
  const [{ i: idx, x, y }, { i: idx2, x: cx, y: cy }] = doors;
  const approach = (x, y) =>
    [
      [x - 1, y],
      [x, y - 1],
      [x + 1, y],
      [x, y + 1],
    ].find(([px, py]) => B.seamWalkable(B.at(generated, cells, px, py)));
  const [tx, ty] = approach(x, y),
    horizontal = tx !== x;
  const store = {
    board: { campaign_id: 'doors', map_id: 'map' },
    maps: [
      {
        id: 'map',
        name: 'Mazmorra',
        sort: 0,
        grid: { cols: 16, rows: 12, vision: { los: false } },
        terrain: { cells, walls: [] },
        fog: { on: false },
      },
    ],
    tokens: [{ id: 't1', map_id: 'map', kind: 'pc', character_id: 'c1', name: 'Lyra', x: tx, y: ty, size: 1 }],
  };
  const party = {
    campaign: { id: 'doors', name: 'Cripta', dm_id: 'dm', settings: {} },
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
    await page.goto(base + 'board.html#doors');
    await page.waitForFunction(() => window.Board?._state().mapId === 'map' && !!window.boardMessage);
    return (pages[who] = page);
  };
  const dm = await open('dm'),
    player = await open('p1');

  const tap = async (page, x, y) => {
    const p = await page.evaluate(
      ([x, y]) => {
        const S = Board._state(),
          r = document.querySelector('#board').getBoundingClientRect(),
          c = Miniatures.boardCell * S.view.s;
        return { x: r.left + S.view.x + x * c, y: r.top + S.view.y + y * c };
      },
      [x, y],
    );
    await page.mouse.click(p.x, p.y);
  };
  const dir = path.join(ROOT, '.tmp-test/doors');
  fs.mkdirSync(dir, { recursive: true });
  await dm.getByRole('button', { name: 'Editar mapa', exact: true }).click();
  await dm.locator('[data-action=bd-tool][data-tool=walls]').click();
  await dm.locator('[data-action=bd-wall-mode][data-v=door]').click();
  await tap(dm, x, y);
  await tap(dm, x + Number(horizontal), y + Number(!horizontal));
  await dm.locator('[data-action=bd-tool][data-tool=move]').click();
  await player.waitForFunction(() => Board._state().walls.length === 1);
  await dm.waitForTimeout(600);
  const phase = before ? 'before' : 'after';
  const captureCase = async name => {
    for (const [who, page] of Object.entries(pages))
      await page.screenshot({ path: path.join(dir, `${phase}-${name}-${who === 'p1' ? 'player' : who}.png`) });
  };
  await captureCase('perpendicular');
  // Same corridor, with the wall segment directly on the terrain doorway.
  store.maps[0].terrain.walls = [horizontal ? [x + 0.5, y, x + 0.5, y + 1, 1] : [x, y + 0.5, x + 1, y + 0.5, 1]];
  for (const page of Object.values(pages))
    await page.evaluate(m => {
      Board._state().editedAt = -Infinity; // This fixture update is not an echo of the DM's previous edit.
      boardChanged('maps', { eventType: 'UPDATE', new: m });
    }, store.maps[0]);
  await dm.waitForTimeout(600);
  await captureCase('straight');
  check(
    'Puertas: mapa generado con puerta de Paredes sobre puerta de terreno',
    store.maps[0].terrain.walls.length === 1,
  );

  if (before) {
    await context.close();
    return;
  }
  // Instrument the real render pass: retain the base terrain art and suppress only the grouped wall sprite.
  for (const page of [dm, player]) {
    const result = await page.evaluate(async idx => {
      let painted = null,
        art = null,
        draws = 0,
        strokes = [];
      const paint = BoardArt.paintPixel,
        door = BoardArt.drawPixelDoor,
        stroke = CanvasRenderingContext2D.prototype.stroke,
        fill = CanvasRenderingContext2D.prototype.fillRect;
      BoardArt.paintPixel = (ctx, g, t, ...rest) => {
        painted = t;
        art = ctx;
        return paint(ctx, g, t, ...rest);
      };
      BoardArt.drawPixelDoor = (...args) => {
        draws++;
        return door(...args);
      };
      CanvasRenderingContext2D.prototype.fillRect = function (...args) {
        if (
          this.canvas.id === 'board' &&
          args[0] === 0 &&
          args[1] === 0 &&
          args[2] === this.canvas.width &&
          args[3] === this.canvas.height
        ) {
          draws = 0;
          strokes = [];
        }
        return fill.apply(this, args);
      };
      CanvasRenderingContext2D.prototype.stroke = function (...args) {
        if (this.canvas.id === 'board') strokes.push(this.strokeStyle);
        return stroke.apply(this, args);
      };
      const S = Board._state(),
        original = { terrain: S.terrain, walls: S.walls },
        results = [],
        frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      for (const state of ['D', 'L', 'O']) {
        const cells = original.terrain.split('');
        cells[0] = 'a'; // Invalidate the terrain cache even for the initial closed state.
        cells[idx] = state;
        S.terrain = cells.join('');
        S.walls = original.walls.map(w => [...w.slice(0, 4), { D: 1, L: 3, O: 2 }[state]]);
        S.dirty = true;
        await frame();
        const expected = document.createElement('canvas');
        expected.width = S.grid.cols * 32;
        expected.height = S.grid.rows * 32;
        const expectedCtx = expected.getContext('2d'),
          code = state === 'L' && !S.isDM ? 'D' : state;
        paint(expectedCtx, S.grid, S.terrain.replaceAll('L', code), 32);
        const px = (idx % S.grid.cols) * 32,
          py = Math.floor(idx / S.grid.cols) * 32,
          pixels = art?.getImageData(px, py, 32, 32).data,
          basePixels = expectedCtx.getImageData(px, py, 32, 32).data;
        results.push({
          state,
          draws,
          code: painted?.[idx],
          baseArt: !!pixels && pixels.every((v, i) => v === basePixels[i]),
          lines: strokes.some(c => ['#f0a040', '#e0524a', '#b57636', '#d9a35b'].includes(c)),
        });
      }
      S.walls = [...S.walls, [10, 5, 11, 5, 1]];
      S.dirty = true;
      await frame();
      const standaloneDraws = draws;
      Object.assign(S, original, { dirty: true });
      BoardArt.paintPixel = paint;
      BoardArt.drawPixelDoor = door;
      CanvasRenderingContext2D.prototype.stroke = stroke;
      CanvasRenderingContext2D.prototype.fillRect = fill;
      return { results, standaloneDraws };
    }, idx);
    check(
      'Puertas pixeladas: ' +
        (page === dm ? 'DM' : 'jugador') +
        ' conserva la puerta de terreno cerrada, trabada y abierta sin duplicarla',
      result.results.every(
        r => r.draws === 0 && r.code === (r.state === 'L' && page === player ? 'D' : r.state) && r.baseArt && !r.lines,
      ),
      JSON.stringify(result),
    );
    check(
      'Puertas pixeladas: ' +
        (page === dm ? 'DM' : 'jugador') +
        ' dibuja el sprite de una puerta de Paredes sin terreno',
      result.standaloneDraws === 1,
    );
  }
  context.setDefaultTimeout(12000);
  const shots = [];
  const capture = async (page, title) => shots.push({ title, data: (await page.screenshot()).toString('base64') });
  const lockDoor = async (px, py, pick, key = '') => {
    await tap(dm, px, py);
    await dm.locator('input[name=state][value=L]').check();
    await dm.getByLabel('CD para forzar la cerradura', { exact: true }).fill(String(pick));
    await dm.getByLabel('Se abre con', { exact: true }).fill(key);
    if (!shots.length) await capture(dm, 'DM · Configurar cerradura CD ' + pick);
    await dm.getByRole('button', { name: 'Guardar puerta', exact: true }).click();
    await dm.waitForTimeout(700);
  };
  const move = async (tx, ty) => {
    Object.assign(store.tokens[0], { x: tx, y: ty });
    for (const p of [dm, player])
      await p.evaluate(t => boardChanged('map_tokens', { eventType: 'UPDATE', new: t }), store.tokens[0]);
  };
  const character = async data => {
    party.characters[0].data = data;
    for (const p of [dm, player])
      await p.evaluate(data => {
        Board._state().party.characters[0].data = data;
      }, data);
  };
  await lockDoor(cx + 0.5, cy + 0.5, 15);
  await tap(dm, cx + 0.5, cy + 0.5);
  check(
    'Puertas: al volver a abrir la cerradura, el DM ve las CD guardadas',
    (await dm.locator('[name=pickDC]').inputValue()) === '15' &&
      (await dm.locator('[name=breakDC]').inputValue()) === '20',
  );
  await dm.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await move(...approach(cx, cy));
  await tap(player, cx + 0.5, cy + 0.5);
  check(
    'Puertas: sin herramientas solo se ofrece Derribarla',
    (await player.locator('#dialog-form [data-action=bd-door-attempt]').count()) === 1 &&
      (await player.getByRole('button', { name: 'Derribarla', exact: true }).count()) === 1,
  );
  check('Puertas: no se muestra la CD al jugador', !(await player.locator('#dialog-form').innerText()).includes('CD'));
  await capture(player, 'Jugador · Sin herramientas');
  await player.getByRole('button', { name: 'Cerrar', exact: true }).click();
  const rogue = structuredClone(fixture);
  rogue.abilities.dex = 16;
  rogue.extraProfs = { ...(rogue.extraProfs || {}), tool: ["thieves' tools"] };
  rogue.inventory.push({
    ...rogue.inventory[0],
    id: 'tools',
    equipmentId: 'thieves-tools',
    name: 'Herramientas de ladrón',
    qty: 1,
    location: 'Mochila',
  });
  await character(rogue);
  const pick = async die => {
    await tap(player, cx + 0.5, cy + 0.5);
    if (die === 1) await capture(player, 'Jugador · Herramientas de ladrón');
    await player.getByRole('button', { name: 'Forzar la cerradura', exact: true }).click();
    await player.locator('.physical-dice summary').click();
    await player.locator('[name=myD20]').fill(String(die));
    await player.getByRole('button', { name: 'Tirar', exact: true }).click();
  };
  await pick(1);
  await player.locator('#toast').filter({ hasText: 'No lo lográs' }).waitFor();
  await dm.locator('.board-door-notice').filter({ hasText: 'total 6' }).waitFor();
  check(
    'Puertas: fallo con dado físico conserva la cerradura y avisa al DM',
    store.maps[0].terrain.cells[idx2] === 'L',
  );
  await capture(dm, 'DM · Intento fallido');
  await pick(10);
  await player.waitForFunction(i => Board._state().terrain[i] === 'O', idx2);
  check(
    'Puertas: Destreza + competencia, dado físico 10, abre contra CD 15',
    store.maps[0].terrain.cells[idx2] === 'O',
  );
  await lockDoor(x + 0.5, y + 0.5, 12, 'Llave de hierro');
  await move(tx, ty);
  const keyed = structuredClone(fixture);
  keyed.inventory.push({ ...keyed.inventory[0], id: 'key', name: 'Llave de hierro', qty: 1, location: 'Mochila' });
  await character(keyed);
  await tap(player, x + 0.5, y + 0.5);
  await capture(player, 'Jugador · Usar «Llave de hierro»');
  await player.getByRole('button', { name: 'Usar «Llave de hierro»', exact: true }).click();
  await player.waitForFunction(() => Board._state().walls[0][4] === 2);
  check(
    'Puertas: llave abre a la vez la puerta de Paredes y la celda coincidente',
    store.maps[0].terrain.walls[0][4] === 2 && store.maps[0].terrain.cells[idx] === 'O',
  );
  check(
    'Puertas: terrainPatch conserva ambas configuraciones',
    store.maps[0].terrain.locks[cx + ',' + cy].pickDC === 15 &&
      store.maps[0].terrain.locks[x + ',' + y].pickDC === 12 &&
      store.maps[0].terrain.locks[x + ',' + y].key === 'Llave de hierro',
  );
  await lockDoor(cx + 0.5, cy + 0.5, 15);
  await move(...approach(cx, cy));
  await character(fixture);
  await tap(player, cx + 0.5, cy + 0.5);
  await player.getByRole('button', { name: 'Derribarla', exact: true }).click();
  await player.locator('.physical-dice summary').click();
  await player.locator('[name=myD20]').fill('1');
  await player.getByRole('button', { name: 'Tirar', exact: true }).click();
  await dm.locator('.board-door-notice').filter({ hasText: 'Se oyó un golpe fuerte' }).waitFor();
  check('Puertas: también un golpe fallido avisa del ruido', store.maps[0].terrain.cells[idx2] === 'L');
  // No hay pantalla del DM escuchando: la comprobación previa impide gastar una tirada.
  delete pages.dm;
  await tap(player, cx + 0.5, cy + 0.5);
  await player.getByRole('button', { name: 'Derribarla', exact: true }).click();
  await player.locator('#toast').filter({ hasText: 'El DM tiene que estar en la mesa' }).waitFor();
  check('Puertas: sin tablero del DM informa que tiene que estar en la mesa', true);
  const montage = async (name, items) => {
    if (!items.length) throw new Error('No panels for ' + name);
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
    await page.setContent(
      '<style>body{margin:0;background:#10252a;color:#f3e4c3;font:18px system-ui;display:grid;grid-template-columns:1fr 1fr;gap:8px}figure{margin:0}figcaption{padding:8px}img{width:100%;display:block}</style>' +
        items
          .map(
            it =>
              '<figure><figcaption>' +
              it.title +
              '</figcaption><img src="data:image/png;base64,' +
              it.data +
              '"></figure>',
          )
          .join(''),
    );
    await page.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
    await page.screenshot({ path: path.join(dir, name), fullPage: true });
    await page.close();
  };
  check(
    'Puertas: evidencia de cerraduras contiene cinco paneles distintos',
    shots.length === 5 && new Set(shots.map(s => s.title)).size === 5,
  );
  await montage('locks.png', shots);
  const comparison = [];
  for (const name of ['perpendicular', 'straight'])
    for (const phase of ['before', 'after']) {
      const file = path.join(dir, `${phase}-${name}-player.png`);
      if (fs.existsSync(file))
        comparison.push({
          title: `${phase === 'before' ? 'Antes' : 'Después'} · ${name === 'perpendicular' ? 'Borde perpendicular al corredor' : 'Tramo sobre la puerta del corredor'}`,
          data: fs.readFileSync(file).toString('base64'),
        });
    }
  await montage('before-after.png', comparison);
  await context.close();
};
