// Recorrido de mapas vecinos con el tablero real y almacenamiento de campaña en memoria.
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');

module.exports = async function neighbours(browser, base, check, errors) {
  const fixture = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/fixtures/wizard-3.json'), 'utf8'));
  const party = {
    campaign: { id: 'neighbours', name: 'Camino al castillo', dm_id: 'dm', settings: {} },
    characters: ['Lyra', 'Bram'].map((name, i) => ({
      id: 'c' + i,
      owner_id: 'p' + i,
      name,
      data: { ...fixture, name },
    })),
    combatants: [],
    members: [],
    secrets: [],
    encounter: null,
    loot: [],
    homebrew: [],
  };
  const store = {
    board: { campaign_id: 'neighbours', map_id: 'hand-a' },
    maps: [
      {
        id: 'hand-a',
        name: 'Explanada',
        sort: 0,
        grid: { cols: 20, rows: 14 },
        terrain: { cells: 'g'.repeat(280), walls: [] },
        fog: { on: false },
      },
      {
        id: 'hand-b',
        name: 'Camino dibujado',
        sort: 1,
        image_path: 'hand-drawn.png',
        grid: { cols: 30, rows: 20 },
        terrain: { cells: '', walls: [] },
        fog: { on: false },
      },
    ],
    tokens: [],
  };
  let serial = 0;
  // Como la base real: cada escritura de una ficha lleva un updated_at creciente, así el tablero descarta los avisos
  // viejos que llegan tarde (sin esto, un INSERT demorado devolvía una ficha recién movida a su casilla de origen).
  let clock = Date.parse('2026-01-01T00:00:00Z');
  const stamp = () => new Date(++clock).toISOString();
  const pages = {};
  const context = await browser.newContext({ viewport: { width: 1500, height: 1000 }, serviceWorkers: 'block' });
  const emit = (table, payload) => {
    for (const page of Object.values(pages))
      page.evaluate(([t, p]) => window.neighbourChanged?.(t, p), [table, structuredClone(payload)]).catch(() => {});
  };
  await context.exposeFunction('neighbourBoard', () => structuredClone(store));
  await context.exposeFunction('neighbourParty', () => structuredClone(party));
  await context.exposeFunction('neighbourSave', (row, id) => {
    let map = store.maps.find(m => m.id === id);
    if (map) Object.assign(map, structuredClone(row));
    else {
      map = { ...structuredClone(row), id: 'generated-' + ++serial };
      store.maps.push(map);
    }
    emit('maps', { eventType: id ? 'UPDATE' : 'INSERT', new: map });
    return structuredClone(map);
  });
  await context.exposeFunction('neighbourLive', id => {
    store.board.map_id = id;
    emit('boards', { eventType: 'UPDATE', new: store.board });
  });
  await context.exposeFunction('neighbourAdd', rows =>
    rows.map(row => {
      const t = { ...row, id: 'token-' + ++serial, updated_at: stamp() };
      store.tokens.push(t);
      emit('map_tokens', { eventType: 'INSERT', new: t });
      return structuredClone(t);
    }),
  );
  await context.exposeFunction('neighbourPose', changes =>
    changes.map(({ id, patch }) => {
      const t = store.tokens.find(t => t.id === id);
      Object.assign(t, patch, { updated_at: stamp() });
      emit('map_tokens', { eventType: 'UPDATE', new: t });
      return structuredClone(t);
    }),
  );
  await context.exposeFunction('neighbourDelete', id => {
    store.maps = store.maps.filter(m => m.id !== id);
    emit('maps', { eventType: 'DELETE', old: { id } });
  });
  await context.exposeFunction('neighbourSend', (who, msg) => {
    for (const [id, page] of Object.entries(pages))
      if (id !== who) page.evaluate(m => window.neighbourMessage?.(m), msg).catch(() => {});
  });
  const open = async who => {
    const page = await context.newPage();
    pages[who] = page;
    page.on('pageerror', err => errors.push(`Vecinos (${who}): ${err.message}`));
    page.on('dialog', dialog => dialog.accept());
    await page.route('**/config.js', r =>
      r.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
    );
    await page.route('**/cloud.js', r =>
      r.fulfill({
        contentType: 'application/javascript',
        body:
          fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8') +
          `
      Cloud.mapImageUrl=async()=> 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1280"><rect width="100%" height="100%" fill="#7d704b"/></svg>');
      Object.assign(Cloud,{enabled:true,user:async()=>({id:${JSON.stringify(who)}}),party:async()=>neighbourParty(),board:async()=>neighbourBoard(),subscribe:async()=>()=>{},subscribeBoard:async(_,handler,receive)=>{window.neighbourChanged=handler;window.neighbourMessage=receive;return{send:m=>neighbourSend(${JSON.stringify(who)},m),close(){}};},saveMap:async(_,row,id)=>neighbourSave(row,id),setBoardMap:async(_,id)=>neighbourLive(id),addTokens:async rows=>neighbourAdd(rows),poseTokens:async(_,map,changes)=>neighbourPose(changes),updateToken:async(id,patch)=>neighbourPose([{id,patch}]),deleteMap:async id=>neighbourDelete(id),preparedEncounters:async()=>[],spellZones:async()=>[],hiddenTurnsReady:async()=>true});`,
      }),
    );
    const want = store.board.map_id;
    await page.goto(base + 'board.html#neighbours');
    await page.waitForFunction(id => window.Board?._state().mapId === id && !!window.neighbourChanged, want);
    return page;
  };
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
  const drag = async (page, a, b) => {
    const p = await at(page, ...a),
      q = await at(page, ...b);
    await page.mouse.move(p.x, p.y);
    await page.mouse.down();
    await page.mouse.move(q.x, q.y, { steps: 12 });
    await page.mouse.up();
  };
  const maps = page => page.locator('[data-action=bd-maps]').click();
  const submit = page => page.locator('#dialog-form button[type=submit]').click();
  const selected = (page, id) => page.locator(`[data-action=bd-map-select][data-id="${id}"]`).click();
  const generate = page => page.locator('#board-panel-form button[type=submit]').click();
  try {
    const dm = await open('dm');
    await dm.waitForFunction(() => Board._state().tokens.filter(t => t.kind === 'pc').length === 2);
    await maps(dm);
    await dm.locator('[data-action=bd-map-gen]').click();
    await dm.locator('[data-gen-type=castle]').click();
    await dm.locator('[data-gen-floors="2"]').click();
    await dm.locator('[name=name]').fill('Castillo');
    await generate(dm);
    await dm.locator('#gen-canvas').waitFor({ state: 'hidden' });
    const castle = store.maps.find(m => m.name.startsWith('Castillo'));
    await dm.locator('[data-action=bd-go-live]').click();
    await dm.waitForFunction(
      id =>
        Board._state().mapId === id &&
        Board._state().tokens.filter(t => t.map_id === id && t.kind === 'pc').length === 2,
      castle.id,
    );
    const upper =
      store.maps.find(m => m.name === 'Castillo · Piso 1') ||
      store.maps.find(m => m.name.startsWith('Castillo') && m.id !== castle.id);
    await maps(dm);
    await selected(dm, upper.id);
    await dm.locator(`[data-action=bd-map-open][data-id="${upper.id}"]`).click();
    await maps(dm);
    await dm.locator('[data-action=bd-map-gen]').click();
    check(
      'Vecinos: desde un piso alto propone la planta baja',
      (await dm.locator('#gen-source').inputValue()) === castle.id,
    );
    check(
      'Vecinos: el castillo elige por defecto el borde del puente',
      (await dm.locator('#gen-side').inputValue()) === 's',
    );
    await dm.locator('#gen-neighbour').check();
    await dm.locator('[data-gen-type=trail]').click();
    await dm.locator('[data-gen-size=large]').click();
    check(
      'Vecinos: nombre de afueras y ancho compartido en la vista previa',
      (await dm.locator('[name=name]').inputValue()) === 'Afueras de «Castillo»' &&
        (await dm.locator('#gen-canvas').evaluate(c => c.width)) > 0,
    );
    await dm.locator('[name=name]').fill('Camino al castillo');
    await generate(dm);
    await dm.locator('#gen-canvas').waitFor({ state: 'hidden' });
    const neighbour = store.maps.find(m => m.name === 'Camino al castillo');
    check(
      'Vecinos: generación une sur/norte en ambos mapas y conserva ancho',
      castle.terrain.edges.s.map === neighbour.id &&
        neighbour.terrain.edges.n.map === castle.id &&
        castle.grid.cols === neighbour.grid.cols &&
        neighbour.grid.rows === 28,
    );
    await maps(dm);
    await selected(dm, castle.id);
    await dm.locator(`[data-action=bd-map-open][data-id="${castle.id}"]`).click();
    await dm.locator('[data-action=bd-edge][data-side=s]').waitFor();
    check(
      'Vecinos: marcador sur con el nombre del vecino',
      (await dm.locator('[data-action=bd-edge][data-side=s]').getAttribute('title')).includes(neighbour.name),
    );
    // Colocar los PG una casilla antes del borde por un evento real, y terminar el movimiento arrastrando.
    const B = require('../board-core');
    const band = B.edgeBand(castle.grid, castle.terrain.cells, 's', 1)[0];
    const x = [...band].findIndex(c => c === 'a');
    const pcs = store.tokens.filter(t => t.map_id === castle.id && t.kind === 'pc');
    for (const [i, t] of pcs.entries()) {
      t.x = x + i;
      t.y = castle.grid.rows - 2;
      emit('map_tokens', { eventType: 'UPDATE', new: t });
    }
    await dm.waitForFunction(
      ([id, x, y]) =>
        Board._state().tokens.find(t => t.id === id)?.x === x && Board._state().tokens.find(t => t.id === id)?.y === y,
      [pcs[0].id, x, castle.grid.rows - 2],
    );
    await dm.locator('[data-action=bd-fit]').click();
    await drag(dm, [x + 0.5, castle.grid.rows - 1.5], [x + 0.5, castle.grid.rows - 0.5]);
    await dm.locator('[data-action=bd-edge-travel][data-side=s]').waitFor();
    check(
      'Vecinos: detener un PG en el borde ofrece Pasar a sin viajar solo',
      store.board.map_id === castle.id &&
        (await dm.locator('#board-dock').innerText()).includes('Pasar a «Camino al castillo»'),
    );
    const evidence = path.join(ROOT, '.tmp-test/neighbours');
    fs.mkdirSync(evidence, { recursive: true });
    await dm.locator('[data-action=bd-deselect]').click();
    await dm.locator('#toast').waitFor({ state: 'hidden' });
    await dm.screenshot({ path: path.join(evidence, 'board-edge.png') });
    check(
      'Vecinos: chevrones a lo largo del borde y nombre legible fuera del mapa',
      await dm.evaluate(() => {
        const b = document.querySelector('.board-edge-s'),
          label = b.querySelector('.board-edge-label'),
          arrows = [...b.querySelectorAll('.board-edge-chevron')],
          r = b.getBoundingClientRect();
        return (
          arrows.length >= Math.floor(Board._state().grid.cols / 4) &&
          arrows.every(a => a.getBoundingClientRect().top >= r.top) &&
          label.textContent.includes('Camino al castillo') &&
          label.getBoundingClientRect().top >= r.top &&
          parseFloat(getComputedStyle(label).fontSize) >= 13
        );
      }),
    );
    await dm.setViewportSize({ width: 390, height: 844 });
    await dm.getByRole('button', { name: 'Cerrar panel', exact: true }).click();
    await dm.locator('[data-action=bd-fit]').click();
    await dm.waitForFunction(() => {
      const label = document.querySelector('.board-edge-s .board-edge-label').getBoundingClientRect(),
        stage = document.querySelector('.board-stage').getBoundingClientRect();
      return label.left >= stage.left && label.right <= stage.right && label.bottom <= stage.bottom;
    });
    await dm.screenshot({ path: path.join(evidence, 'board-edge-phone.png') });
    check(
      'Vecinos: nombre y chevrones legibles en teléfono de 390 px',
      await dm.locator('.board-edge-label').isVisible(),
    );
    await dm.setViewportSize({ width: 1500, height: 1000 });
    await dm.locator('[data-action=bd-fit]').click();
    const before = pcs.map(t => ({ character_id: t.character_id, x: t.x, y: t.y }));
    await dm.getByRole('button', { name: 'Mesa', exact: true }).click();
    await dm.locator('[data-action=bd-edge-travel][data-side=s]').click();
    await dm.waitForFunction(id => Board._state().mapId === id, neighbour.id);
    await dm.waitForFunction(
      ([id, x]) => Board._state().tokens.some(t => t.map_id === id && t.kind === 'pc' && t.x === x && t.y === 0),
      [neighbour.id, before.find(t => t.y === Math.min(...before.map(k => k.y))).x],
    );
    check(
      'Vecinos: al cruzar los PG llegan a las columnas correspondientes y conservan la formación',
      before.every(t =>
        store.tokens.some(
          k =>
            k.map_id === neighbour.id &&
            k.character_id === t.character_id &&
            k.x === t.x &&
            k.y === t.y - Math.min(...before.map(k => k.y)),
        ),
      ),
    );
    await dm.locator('[data-action=bd-edge][data-side=n]').click();
    await dm.getByRole('button', { name: 'Llevar la mesa ahora', exact: true }).click();
    await dm.waitForFunction(id => Board._state().mapId === id, castle.id);
    // El mapa cambia antes de que se acomoden las fichas: esperar a que lleguen.
    // Wait on the simulated server's records (what the check reads), not the page's copy, which updates first.
    const backHome = () =>
      before.every(t =>
        store.tokens.some(
          k => k.map_id === castle.id && k.character_id === t.character_id && k.x === t.x && k.y === t.y,
        ),
      );
    for (let waited = 0; !backHome() && waited < 5000; waited += 50) await new Promise(r => setTimeout(r, 50));
    check(
      'Vecinos: viajar de vuelta conserva las casillas',
      before.every(t =>
        store.tokens.some(
          k => k.map_id === castle.id && k.character_id === t.character_id && k.x === t.x && k.y === t.y,
        ),
      ),
    );
    const player = await open('p0');
    // open espera el mapa inicial; el jugador sigue el mapa público actual.
    await player.locator('[data-action=bd-edge][data-side=s]').click();
    await player.locator('#toast').filter({ hasText: 'El DM lleva la mesa.' }).waitFor();
    check('Vecinos: el jugador ve la salida y recibe la indicación del DM', store.board.map_id === castle.id);
    const savedEdges = structuredClone(castle.terrain.edges);
    castle.terrain.edges = Object.fromEntries(
      ['n', 's', 'e', 'w'].map(side => [side, { map: neighbour.id, offset: 0 }]),
    );
    castle.fog = { on: true, revealed: '' };
    emit('maps', { eventType: 'UPDATE', new: castle });
    await dm.waitForFunction(() => document.querySelectorAll('.board-edge:not([hidden])').length === 4);
    await player.waitForFunction(
      () =>
        document.querySelectorAll('.board-edge').length === 4 && !document.querySelector('.board-edge:not([hidden])'),
    );
    check(
      'Vecinos: la niebla oculta los cuatro lados al jugador y el DM los sigue viendo',
      (await dm.locator('.board-edge:visible').count()) === 4,
    );
    await player.setViewportSize({ width: 390, height: 844 });
    for (const side of ['n', 's', 'e', 'w']) {
      const selector = `.board-edge-${side}`,
        markerCell = Number(
          await dm
            .locator(selector + ' .board-edge-chevron')
            .first()
            .getAttribute('data-cell'),
        );
      castle.fog.revealed = B.fogEncode(
        B.setFog(castle.grid, B.fogAll(castle.grid, false), [B.edgeCell(castle.grid, side, markerCell)], true),
      );
      emit('maps', { eventType: 'UPDATE', new: castle });
      await player
        .locator(selector + ' .board-edge-chevron')
        .first()
        .waitFor({ state: 'visible' });
      check(
        `Vecinos ${side}: sólo el chevrón revelado, sin nombre ni otros lados`,
        (await player.locator('.board-edge-chevron:visible').count()) === 1 &&
          (await player.locator('.board-edge-label:visible').count()) === 0,
      );
      castle.fog.revealed = B.fogEncode(
        B.setFog(
          castle.grid,
          B.fogAll(castle.grid, false),
          Array.from({ length: B.edgeLength(castle.grid, side) }, (_, i) => B.edgeCell(castle.grid, side, i)),
          true,
        ),
      );
      emit('maps', { eventType: 'UPDATE', new: castle });
      await player.locator(selector + ' .board-edge-label').waitFor({ state: 'visible' });
      check(
        `Vecinos ${side}: nombre visible al revelar el lado`,
        (await player.locator('.board-edge-label:visible').count()) === 1,
      );
      await player.locator('[data-action=bd-fit]').click();
      await player.waitForFunction(side => {
        const label = document.querySelector(`.board-edge-${side} .board-edge-label`).getBoundingClientRect(),
          stage = document.querySelector('.board-stage').getBoundingClientRect();
        return (
          label.left >= stage.left &&
          label.right <= stage.right &&
          label.top >= stage.top &&
          label.bottom <= stage.bottom
        );
      }, side);
      check(`Vecinos ${side}: el encuadre del jugador en teléfono deja el nombre completo dentro de la pantalla`, true);
    }
    await player.setViewportSize({ width: 1500, height: 1000 });
    await dm.locator('[data-action=bd-fit]').click();
    await dm.waitForFunction(() => {
      const b = document.querySelector('.board-edge-n'),
        S = Board._state();
      return (
        Math.abs(parseFloat(b.style.left) - S.view.x) < 0.01 && Math.abs(parseFloat(b.style.top) - S.view.y) < 0.01
      );
    });
    check(
      'Vecinos: los cuatro lados quedan fuera del mapa y dentro de la pantalla',
      await dm.evaluate(() => {
        const S = Board._state(),
          stage = document.querySelector('.board-stage').getBoundingClientRect(),
          x = stage.left + S.view.x,
          y = stage.top + S.view.y,
          w = S.grid.cols * Miniatures.boardCell * S.view.s,
          h = S.grid.rows * Miniatures.boardCell * S.view.s;
        return [...document.querySelectorAll('.board-edge')].every(b =>
          [...b.children].every(m => {
            const r = m.getBoundingClientRect(),
              side = b.dataset.side;
            return (
              r.left >= stage.left &&
              r.right <= stage.right &&
              r.top >= stage.top &&
              r.bottom <= stage.bottom &&
              (side === 'n'
                ? r.bottom <= y + 0.1
                : side === 's'
                  ? r.top >= y + h - 0.1
                  : side === 'w'
                    ? r.right <= x + 0.1
                    : r.left >= x + w - 0.1)
            );
          }),
        );
      }),
    );
    castle.terrain.edges = savedEdges;
    castle.fog = { on: false };
    emit('maps', { eventType: 'UPDATE', new: castle });
    await dm.waitForFunction(() => Object.keys(Board._state().edges).length === 1);
    await dm.locator('[data-action=bd-fit]').click();
    await dm.getByRole('button', { name: 'Editar mapa', exact: true }).click();
    await dm.locator('[data-action=bd-tool][data-tool=paint]').click();
    const p = await at(dm, 2.5, castle.grid.rows - 1.5);
    await dm.mouse.click(p.x, p.y);
    await dm.waitForFunction(() => !Object.keys(Board._state().pending).length);
    check(
      'Vecinos: pintar después de unir conserva los dos extremos',
      castle.terrain.edges.s.map === neighbour.id && neighbour.terrain.edges.n.map === castle.id,
    );
    await maps(dm);
    await selected(dm, 'hand-a');
    await dm.locator('#board-panel summary').click();
    await dm.locator('[data-action=bd-map-join][data-id=hand-a]').click();
    await dm.locator('[name=side][value=s]').check();
    await dm.locator('[name=to]').selectOption('hand-b');
    check(
      'Vecinos: unión manual propone el desfase centrado',
      (await dm.locator('[name=offset]').inputValue()) === '5',
    );
    await submit(dm);
    await dm.locator('#modal').waitFor({ state: 'hidden' });
    check(
      'Vecinos: unir dos mapas hechos a mano guarda el desfase inverso',
      store.maps[0].terrain.edges.s.map === 'hand-b' &&
        store.maps[0].terrain.edges.s.offset === 5 &&
        store.maps[1].terrain.edges.n.offset === -5,
    );
    await maps(dm);
    await selected(dm, 'hand-a');
    await dm.locator('[data-action=bd-map-open][data-id=hand-a]').click();
    await dm.locator('[data-action=bd-tool][data-tool=move]').click();
    const handPC = store.tokens.find(t => t.map_id === 'hand-a' && t.kind === 'pc');
    handPC.x = 4;
    handPC.y = 13;
    emit('map_tokens', { eventType: 'UPDATE', new: handPC });
    const rear = Math.min(...store.tokens.filter(t => t.map_id === 'hand-a' && t.kind === 'pc').map(t => t.y));
    await dm.locator('[data-action=bd-edge-travel][data-side=s]').click();
    await dm.waitForFunction(() => Board._state().mapId === 'hand-b' && !!Board._state().img);
    await dm.waitForFunction(
      y => Board._state().tokens.some(t => t.map_id === 'hand-b' && t.character_id === 'c0' && t.x === 9 && t.y === y),
      13 - rear,
    );
    check(
      'Vecinos: se cruza a una imagen con el desfase de columnas',
      store.tokens.some(
        t => t.map_id === 'hand-b' && t.character_id === handPC.character_id && t.x === 9 && t.y === 13 - rear,
      ),
    );
    await dm.locator('[data-action=bd-edge][data-side=n]').click();
    await dm.getByRole('button', { name: 'Llevar la mesa ahora', exact: true }).click();
    await dm.waitForFunction(() => Board._state().mapId === 'hand-a');
    await dm.locator('[data-action=bd-edge][data-side=s]').click();
    await dm.getByRole('button', { name: 'Quitar unión', exact: true }).click();
    await dm.locator('[data-action=bd-edge][data-side=s]').waitFor({ state: 'hidden' });
    check(
      'Vecinos: quitar unión borra ambos extremos y el marcador',
      !store.maps[0].terrain.edges.s && !store.maps[1].terrain.edges.n,
    );
    await maps(dm);
    await selected(dm, neighbour.id);
    await dm.locator('#board-panel summary').click();
    await dm.locator('[data-action=bd-map-delete][data-id="' + neighbour.id + '"]').click();
    await dm.locator('#modal[data-danger] button[type=submit]').click();
    await dm.waitForFunction(id => !Board._state().maps.some(m => m.id === id), neighbour.id);
    check('Vecinos: eliminar un mapa limpia el extremo del mapa que queda', !castle.terrain.edges.s);
    await require('./neighbour-evidence')(browser, base);
  } catch (err) {
    const out = path.join(ROOT, '.tmp-test/neighbours');
    fs.mkdirSync(out, { recursive: true });
    if (pages.dm) {
      await pages.dm.screenshot({ path: path.join(out, 'failure.png') });
      fs.writeFileSync(
        path.join(out, 'failure.json'),
        JSON.stringify(
          await pages.dm.evaluate(() => {
            const S = Board._state();
            return {
              mapId: S.mapId,
              edges: S.edges,
              tokens: S.tokens,
              tool: S.tool,
              view: S.view,
              toast: document.querySelector('#toast').textContent,
              dock: document.querySelector('#board-dock')?.outerHTML,
            };
          }),
          null,
          2,
        ),
      );
    }
    throw err;
  } finally {
    await context.close();
  }
};
