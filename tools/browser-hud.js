// node tools/browser-hud.js: prueba el HUD y guarda una lámina con las capturas.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { generate } = require('../board-gen');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '.tmp-test/hud');
const PREFS = 'dnd-board-spell-effects';
const fixture = require('../test/fixtures/wizard-3.json');
const mapId = 'map';
const mapName = 'Patio de la fortaleza';
const generated = generate('castle', { seed: 42, cols: 32, rows: 20 });
const party = {
  campaign: { id: 'hud', name: 'La fortaleza del río', dm_id: 'dm', settings: {} },
  characters: [{ id: 'c1', owner_id: 'player', name: fixture.name, data: fixture }],
  members: [],
  secrets: [{ combatant_id: 'foe', monster_id: 'goblin', hp: 7, max_hp: 7, ac: 15, damage_traits: {} }],
  combatants: [
    { id: 'pc', kind: 'pc', character_id: 'c1', name: fixture.name, initiative: 17, conditions: [] },
    { id: 'foe', kind: 'monster', name: 'Trasgo', initiative: 10, conditions: [] },
  ],
  encounter: { active: true, round: 2, current_id: 'pc' },
  loot: [],
  homebrew: [],
};
const board = {
  board: { campaign_id: 'hud', map_id: mapId },
  maps: [
    {
      id: mapId,
      name: mapName,
      sort: 0,
      grid: { cols: generated.cols, rows: generated.rows },
      terrain: { cells: generated.terrain, props: generated.props, walls: [] },
      fog: { on: false },
    },
  ],
  tokens: [
    { id: 'hero', map_id: mapId, kind: 'pc', character_id: 'c1', combatant_id: 'pc', name: fixture.name, x: 14, y: 9 },
    { id: 'foe', map_id: mapId, kind: 'monster', combatant_id: 'foe', name: 'Trasgo', x: 17, y: 10 },
  ],
};

async function openBoard(browser, base, who, viewport, errors, style) {
  const data = structuredClone(board);
  const context = await browser.newContext({
    viewport,
    hasTouch: viewport.width < 721,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });
  context.setDefaultTimeout(12000);
  await context.addInitScript(
    ([key, hudStyle]) => {
      if (hudStyle && !localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ hudStyle }));
      if (!localStorage.getItem('dnd-dice-mode')) localStorage.setItem('dnd-dice-mode', 'auto');
    },
    [PREFS, style],
  );
  await context.exposeFunction('hudBoard', () => data);
  await context.exposeFunction('hudParty', () => ({ ...party, secrets: who === 'dm' ? party.secrets : [] }));
  await context.exposeFunction('hudSaveMap', (patch, id) =>
    Object.assign(
      data.maps.find(map => map.id === id),
      patch,
    ),
  );
  await context.exposeFunction('hudPose', changes =>
    changes.map(({ id, patch }) =>
      Object.assign(
        data.tokens.find(token => token.id === id),
        patch,
      ),
    ),
  );
  await context.route('**/config.js', route =>
    route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
  );
  const cloud = fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8');
  await context.route('**/cloud.js', route =>
    route.fulfill({
      contentType: 'application/javascript',
      body:
        cloud +
        `
        Object.assign(Cloud, {
          enabled: true, user: async () => ({ id: '${who}' }), hasSession: () => false,
          board: hudBoard, party: hudParty, saveMap: (_, patch, id) => hudSaveMap(patch, id),
          poseTokens: (_, __, changes) => hudPose(changes),
          events: async () => [], subscribe: async () => { window.hudSubscribed = true; return () => {}; },
          subscribeBoard: async () => ({ send() {}, close() {} }),
          preparedEncounters: async () => [], spellZones: async () => [],
          addTokens: async () => [], hiddenTurnsReady: async () => true,
          reconcile: async key => ({ action: 'none', link: Cloud.link(key) }),
          changed() {}, pendingCommands: async () => [], flush: async () => true,
        });`,
    }),
  );
  const newPage = async () => {
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(`HUD (${who}): ${error.message}`));
    return page;
  };
  const page = await newPage();
  async function load(reload = false) {
    if (reload) await page.reload();
    else await page.goto(base + (who === 'dm' ? 'dm.html#hud' : 'app.html?hud#combat'));
    await page.waitForFunction(() => window.hudSubscribed);
    if (who === 'player') await page.getByRole('button', { name: 'Tablero', exact: true }).click();
    else await page.evaluate(() => actions['board-open']());
    await page.getByText(mapName, { exact: true }).first().waitFor();
    await page.waitForFunction(id => window.Board?._state().mapId === id, mapId);
  }
  if (who === 'player') {
    await page.goto(base + 'app.html');
    await page.evaluate(data => {
      const id = CharacterStorage.add(Rules.validate(data));
      localStorage.setItem('dnd-party-active-v1', id);
      Cloud.setLink(CharacterStorage.activeKey(), {
        campaignId: 'hud',
        campaignName: 'La fortaleza del río',
        characterId: 'c1',
      });
    }, fixture);
  }
  await load();
  return { context, page, newPage, load, data };
}

const edit = page => page.getByRole('button', { name: 'Editar mapa', exact: true });
const edge = page => page.locator('#board-drawer-tab');
const drawer = page => page.locator('#board-dock');
const tool = (page, id) => page.locator(`#board-tools [data-tool="${id}"]`);
const root = page => page.locator('.board-shell');

async function setStyle(page, style, inspect = () => {}) {
  await page.getByRole('button', { name: 'Ajustes del tablero', exact: true }).click();
  await page.locator('#modal').getByLabel('Estilo de la interfaz').selectOption(style);
  await inspect();
  await page.locator('#modal [data-close]').first().click();
}

async function canvasPoint(page, x, y) {
  return page.evaluate(
    ([x, y]) => {
      const canvas = document.querySelector('#board');
      const { x: left, y: top } = canvas.getBoundingClientRect();
      const { x: offsetX, y: offsetY, s } = Board._state().view;
      return { x: left + offsetX + x * Miniatures.boardCell * s, y: top + offsetY + y * Miniatures.boardCell * s };
    },
    [x, y],
  );
}

async function layout(page) {
  return page.evaluate(() => {
    const rect = sel => document.querySelector(sel).getBoundingClientRect();
    const canvas = rect('#board');
    const shell = rect('.board-shell');
    const stage = rect('#stage');
    const top = rect('#board-top');
    const play = rect('.board-play-dock');
    const phone = innerWidth < 721;
    const targets = [
      ...document.querySelectorAll(
        '#board-top :is(button, a), #board-tools button, #board-drawer-tab, #board-dock button',
      ),
    ].filter(el => el.checkVisibility({ visibilityProperty: true }));
    return (
      canvas.width === shell.width &&
      canvas.height === shell.height &&
      canvas.top === 0 &&
      canvas.left === 0 &&
      canvas.top === stage.top &&
      canvas.left === stage.left &&
      document.documentElement.scrollWidth === innerWidth &&
      document.body.scrollWidth === innerWidth &&
      top.left >= 0 &&
      top.right <= innerWidth &&
      (phone ? top.height > 65 : top.height < 60) &&
      play.left >= 0 &&
      play.right <= innerWidth &&
      canvas.top < top.top &&
      canvas.bottom > play.bottom &&
      (!phone ||
        targets.every(el => {
          const r = el.getBoundingClientRect();
          return r.width >= 40 && r.height >= 40;
        }))
    );
  });
}

async function topControlsClear(page) {
  const panel = await drawer(page).boundingBox();
  const controls = await page.locator('#board-top :is(button, a):visible').all();
  if (!panel || !controls.length) return false;
  for (const control of controls) {
    const box = await control.boundingBox();
    if (
      !box ||
      (box.x < panel.x + panel.width &&
        box.x + box.width > panel.x &&
        box.y < panel.y + panel.height &&
        box.y + box.height > panel.y)
    )
      return false;
    await control.click({ trial: true });
  }
  return true;
}

async function tapEditTools(page) {
  const row = page.locator('#board-edit-row');
  const tools = ['fog', 'paint', 'walls', 'light', 'props', 'tokens', 'enc'];
  const settings = row.getByRole('button', { name: 'Ajustes del tablero' });
  const buttons = [...tools.map(id => tool(page, id)), settings];
  const bounds = await row.boundingBox();
  const { width, height } = page.viewportSize();
  const boxes = await Promise.all(buttons.map(button => button.boundingBox()));
  if (
    !bounds ||
    !boxes.every(
      box =>
        box &&
        box.x >= Math.max(0, bounds.x) &&
        box.x + box.width <= Math.min(width, bounds.x + bounds.width) &&
        box.y >= Math.max(0, bounds.y) &&
        box.y + box.height <= Math.min(height, bounds.y + bounds.height),
    )
  )
    return false;

  for (const id of tools) {
    const button = tool(page, id);
    await button.scrollIntoViewIfNeeded();
    await button.tap();
    await row.locator(`[data-tool="${id}"][aria-pressed="true"]`).waitFor();
  }
  await settings.scrollIntoViewIfNeeded();
  await settings.tap();
  await page.locator('#modal').getByLabel('Estilo de la interfaz').waitFor();
  await page.locator('#modal [data-close]').first().tap();
  await tool(page, 'move').tap();
  return true;
}

async function noEmoji(page) {
  return page.evaluate(() =>
    [
      ...document.querySelectorAll(
        '#board-top, #board-tools, #board-drawer-tab, #board-dock, #board-panel, #board-hint',
      ),
    ].every(el => !/\p{Extended_Pictographic}|\uFE0F/u.test(el.textContent)),
  );
}

async function toolPanels(page, phone, check, capture) {
  const panel = page.locator('#board-panel');
  const editRow = page.locator('#board-edit-row');
  if (!(await editRow.isVisible())) await edit(page).click();
  const boxes = [];
  for (const [id, label] of [
    ['paint', 'Terreno'],
    ['walls', 'Paredes'],
    ['light', 'Luz'],
    ['props', ''],
    ['tokens', ''],
    ['enc', ''],
    ['fog', ''],
    ['area', ''],
    ['ruler', ''],
  ]) {
    await tool(page, id)[phone ? 'tap' : 'click']();
    await panel.locator('.board-panel-body').waitFor();
    const measure = () =>
      panel.evaluate(el => {
        const { x, y, width, height, right, bottom } = el.getBoundingClientRect();
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        const overlaps = selector => {
          const r = rect(selector);
          return x < r.right && right > r.left && y < r.bottom && bottom > r.top;
        };
        return {
          box: [x, y, width, height],
          clear: !['#board-drawer-tab', '#board-edit-row', '.board-play-dock', '#board-hint'].some(overlaps),
          anchored:
            innerWidth < 721
              ? x === 8 && rect('.board-bottom').top - bottom === 8
              : x === 14 && y - rect('#board-top').bottom === 8,
        };
      });
    // Esperar al ResizeObserver después de cambiar el contenido del HUD.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    boxes.push(await measure());
    if (label) await capture(page, label);
    if (id === 'props') {
      check(
        `HUD: Muebles tiene desplazamiento propio a ${page.viewportSize().width}px`,
        await panel.locator('.board-panel-body').evaluate(el => {
          el.scrollTop = el.scrollHeight;
          return el.scrollTop > 0;
        }),
      );
    }
  }
  check(
    `HUD: todos los paneles comparten la misma posición y medidas sin tapar controles a ${page.viewportSize().width}px`,
    boxes.every(({ box, clear, anchored }) => clear && anchored && box.every((v, i) => v === boxes[0].box[i])),
    JSON.stringify(boxes),
  );
  await panel.getByRole('button', { name: 'Plegar opciones' }).click();
  const collapsed = await panel.boundingBox();
  await panel.getByRole('button', { name: 'Mostrar opciones' }).click();
  const expanded = await panel.boundingBox();
  check(
    `HUD: el botón pliega y vuelve a abrir el panel a ${page.viewportSize().width}px`,
    collapsed.height < expanded.height,
  );
  await tool(page, 'move').click();
  await edit(page).click();
}

async function areaGestures(page, check, capture) {
  await page.evaluate(() => {
    const ctx = document.querySelector('#board').getContext('2d');
    const watched = [];
    let path, rects, outline;
    const watch = (method, observe) => {
      const draw = ctx[method];
      watched.push(method);
      ctx[method] = function (...args) {
        observe(...args);
        return draw.apply(this, args);
      };
    };
    watch('beginPath', () => {
      path = { rects: [], points: [] };
    });
    watch('rect', (...args) => path?.rects.push(args));
    for (const method of ['moveTo', 'lineTo']) watch(method, (...args) => path?.points.push(args));
    watch('fill', () => {
      if (ctx.fillStyle === 'rgba(224, 190, 128, 0.3)' && path?.rects.length) rects = path.rects;
    });
    watch('stroke', () => {
      if (ctx.strokeStyle === '#e0be80' && path?.points.length) outline = path.points;
    });
    watch('fillText', (label, x, y) => {
      if (/^(Esfera|Cubo) \d+ pies/.test(label)) window.areaFrame = { label, x, y, rects, outline };
    });
    window.stopAreaRecording = () => watched.forEach(method => delete ctx[method]);
  });
  const select = (action, val) => page.locator(`[data-action="bd-area-${action}"][data-v="${val}"]`).click();
  await tool(page, 'area').click();
  for (const [kind, feet, label] of [
    ['circle', 15, 'Esfera 15 pies'],
    ['circle', 20, 'Esfera 20 pies'],
    ['cube', 15, 'Cubo 15 pies'],
  ]) {
    await select('kind', kind);
    await select('feet', feet);
    const p = await canvasPoint(page, 15.82, 9.83);
    await page.mouse.click(p.x, p.y);
    await page.waitForFunction(label => window.areaFrame?.label === label + ' · DM', label);
    if (feet === 15) {
      const circle = kind === 'circle';
      check(
        circle
          ? 'Área: Esfera de 15 pies dibuja 32 casillas simétricas, el contorno y la etiqueta en la intersección'
          : 'Área: un toque coloca un Cubo de 15 pies de 3 × 3 centrado en la casilla',
        await page.evaluate(circle => {
          const S = Board._state(),
            t = S.templates.at(-1),
            c = Miniatures.boardCell;
          const { x, y, rects, outline } = window.areaFrame;
          const centre = circle ? [16, 10] : [15.5, 9.5];
          const rows = circle ? [4, 6, 6, 6, 6, 4] : [3, 3, 3];
          const expected = rows.flatMap((n, row) =>
            Array.from({ length: n }, (_, col) => [
              (centre[0] - n / 2 + col) * c,
              (centre[1] - rows.length / 2 + row) * c,
              c,
              c,
            ]),
          );
          const close = (a, b) => Math.abs(a - b) < 1e-6;
          return (
            t.x === centre[0] &&
            t.y === centre[1] &&
            (circle || t.centered) &&
            JSON.stringify(rects) === JSON.stringify(expected) &&
            close(x, t.x * c) &&
            close(y + 9 / S.view.s, t.y * c) &&
            (circle
              ? outline.length === 48 &&
                outline.every(([px, py]) => close(Math.hypot(px - t.x * c, py - t.y * c), 3 * c))
              : JSON.stringify(outline) ===
                JSON.stringify(
                  [
                    [14, 8],
                    [17, 8],
                    [17, 11],
                    [14, 11],
                  ].map(p => p.map(v => v * c)),
                ))
          );
        }, circle),
      );
    }
    await capture(page, label);
    await page.getByRole('button', { name: 'Borrar todas' }).click();
  }
  const origin = await canvasPoint(page, 15, 9.5),
    end = await canvasPoint(page, 17.5, 9.5);
  await page.mouse.move(origin.x, origin.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y);
  await page.mouse.up();
  check(
    'Área: arrastrar el cubo sigue apuntando desde la cara',
    await page.evaluate(() => {
      const S = Board._state(),
        t = S.templates.at(-1);
      return t.x === 15 && t.y === 9.5 && !t.centered && BoardCore.templateCells(S.grid, t).length === 9;
    }),
  );
  await page.getByRole('button', { name: 'Borrar todas' }).click();
  await tool(page, 'move').click();
  await page.evaluate(() => window.stopAreaRecording());
}

async function sceneAiming(page, check) {
  check(
    'HUD: el DM no tiene el botón Efectos',
    (await tool(page, 'scene').count()) === 0 &&
      (await page.getByRole('button', { name: 'Efectos', exact: true }).count()) === 0,
  );
  await page.evaluate(() => {
    Board.open('hud', {
      actorId: () => 'c1',
      spells: () => [{ id: 'fireball', name: 'Bola de fuego', level: 3, range: '150 pies' }],
      cast: (id, _, placement) => {
        window.aimedCast = { id, placement };
      },
    });
    Board.aimSpell('fireball');
  });
  const p = await canvasPoint(page, 15.82, 9.83);
  await page.mouse.click(p.x, p.y);
  check(
    'HUD: Bola de fuego apunta desde la intersección y alcanza las criaturas en sus 52 casillas',
    await page.evaluate(() => {
      const cast = window.aimedCast;
      if (!cast) return false;
      const { point, area, cells, tokens } = cast.placement;
      return (
        cast.id === 'fireball' &&
        point.x === 16 &&
        point.y === 10 &&
        area.x === point.x &&
        area.y === point.y &&
        cells.length === 52 &&
        tokens.includes('foe') &&
        tokens.includes('hero')
      );
    }),
  );
  await page.keyboard.press('Escape');
  const escaped = await tool(page, 'move').getAttribute('aria-pressed');
  await page.evaluate(() => Board.aimSpell('fireball'));
  await tool(page, 'move').click();
  check(
    'HUD: Esc y Mover permiten salir al apuntar un conjuro',
    escaped === 'true' &&
      (await tool(page, 'move').getAttribute('aria-pressed')) === 'true' &&
      (await page.evaluate(() => !Board._state().spellAim)),
  );
}

async function takeEvidence(browser, shots, { file, title, columns = 5, width = 2280, height = 900 }) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<!doctype html><html lang="es-AR"><meta charset="utf-8"><title>HUD del tablero</title>
    <style>
      *{box-sizing:border-box}body{margin:0;padding:24px;background:#0a1418;color:#efeadb;font:20px system-ui}
      h1{margin:0 0 18px;font-size:30px}h2{font-size:22px;margin:20px 0 8px}
      section{display:grid;grid-template-columns:repeat(${columns},minmax(0,1fr));gap:12px}
      figure{margin:0;text-align:center}figcaption{padding:6px 0;color:#c2d2d5}
      img{width:100%;border:1px solid #39555e;display:block;margin:auto}
      .phone img{width:260px}
    </style><h1>Cuaderno de aventura · ${title}</h1>`);
  for (const group of shots) {
    await page.evaluate(({ title, phone, frames }) => {
      const heading = document.createElement('h2');
      heading.textContent = title;
      const section = document.createElement('section');
      if (phone) section.className = 'phone';
      for (const { label, data } of frames) {
        const figure = document.createElement('figure');
        const caption = document.createElement('figcaption');
        const img = new Image();
        caption.textContent = label;
        img.src = 'data:image/png;base64,' + data;
        figure.append(caption, img);
        section.append(figure);
      }
      document.body.append(heading, section);
    }, group);
  }
  await page.evaluate(() => Promise.all([...document.images].map(img => img.decode())));
  await page.screenshot({ path: path.join(OUT, file), fullPage: true });
  await page.close();
}

async function compactAreaAim(browser, base, check, errors) {
  const wizard = { ...fixture, level: 5, known: ['fireball'], prepared: ['fireball'] };
  const aimParty = {
    campaign: { id: 'hud-aim', name: 'La fortaleza del río', dm_id: 'dm', settings: {} },
    characters: [
      { id: 'c1', owner_id: 'player', name: wizard.name, data: wizard },
      { id: 'c2', owner_id: 'other', name: 'Bram', data: { ...fixture, name: 'Bram' } },
    ],
    members: [],
    secrets: [],
    combatants: [
      { id: 'pc', kind: 'pc', character_id: 'c1', name: wizard.name, initiative: 17, conditions: [] },
      { id: 'pc2', kind: 'pc', character_id: 'c2', name: 'Bram', initiative: 14, conditions: [] },
      { id: 'foe1', kind: 'monster', name: 'Trasgo', initiative: 10, status: 'ileso', conditions: [] },
    ],
    encounter: { active: false },
    loot: [],
    homebrew: [],
  };
  const aimBoard = {
    board: { campaign_id: 'hud-aim', map_id: 'map' },
    maps: [
      {
        id: 'map',
        name: 'Sala',
        sort: 0,
        grid: { cols: 12, rows: 12 },
        terrain: { cells: 'f'.repeat(144), props: [], walls: [] },
        fog: { on: false },
      },
    ],
    tokens: [
      {
        id: 'hero',
        map_id: 'map',
        kind: 'pc',
        character_id: 'c1',
        combatant_id: 'pc',
        name: wizard.name,
        x: 1,
        y: 6,
        size: 1,
      },
      {
        id: 'ally',
        map_id: 'map',
        kind: 'pc',
        character_id: 'c2',
        combatant_id: 'pc2',
        name: 'Bram',
        x: 5,
        y: 6,
        size: 1,
      },
      { id: 'foe', map_id: 'map', kind: 'monster', combatant_id: 'foe1', name: 'Trasgo', x: 6, y: 6, size: 1 },
    ],
  };
  const cloud = fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8');
  for (const style of ['clean', 'pixel']) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
    });
    context.setDefaultTimeout(12000);
    await context.addInitScript(
      ([key, hudStyle]) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ hudStyle }));
        localStorage.setItem('dnd-ui-style', hudStyle);
        localStorage.setItem('dnd-dice-mode', 'auto');
      },
      [PREFS, style],
    );
    await context.route('**/config.js', route =>
      route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
    );
    await context.route('**/cloud.js', route =>
      route.fulfill({
        contentType: 'application/javascript',
        body:
          cloud +
          `
          Object.assign(Cloud, {
            enabled: true, user: async () => ({ id: 'player' }), hasSession: () => false,
            board: async () => (${JSON.stringify(aimBoard)}),
            party: async () => (${JSON.stringify(aimParty)}),
            saveMap: async () => (${JSON.stringify(aimBoard.maps[0])}),
            poseTokens: async () => [],
            events: async () => [],
            subscribe: async () => { window.hudSubscribed = true; return () => {}; },
            subscribeBoard: async () => ({
              send: m => { (window.aimCastMessages ||= []).push(m); },
              close() {},
            }),
            post: async (c, kind, payload) => { const ev = { id: 'ev-' + ((window.aimCastEvents ||= []).length + 1), campaign_id: c, author_id: 'player', kind, payload, target_character: null, visibility: 'all', created_at: new Date().toISOString() }; window.aimCastEvents.push(ev); return ev; },
            broadcastSpellTargets: async (...args) => { (window.aimBroadcasts ||= []).push(args); },
            preparedEncounters: async () => [], spellZones: async () => [],
            addTokens: async () => [], hiddenTurnsReady: async () => true,
            reconcile: async key => ({ action: 'none', link: Cloud.link(key) }),
            changed() {}, pendingCommands: async () => [], flush: async () => true,
          });`,
      }),
    );
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(`Apuntar área (${style}): ${error.message}`));
    try {
      await page.goto(base + 'app.html');
      await page.evaluate(data => {
        const id = CharacterStorage.add(Rules.validate(data));
        localStorage.setItem('dnd-party-active-v1', id);
        Cloud.setLink(CharacterStorage.activeKey(), {
          campaignId: 'hud-aim',
          campaignName: 'La fortaleza del río',
          characterId: 'c1',
        });
      }, wizard);
      await page.goto(base + 'app.html?hud#combat');
      await page.waitForFunction(() => window.hudSubscribed);
      await page.getByRole('button', { name: 'Tablero', exact: true }).click();
      await page.waitForFunction(() => window.Board?._state().mapId === 'map' && window.Board?._state().channel);

      const mapConfirm = page.locator('#bc-map-confirm');
      const openFireball = async () => {
        await tool(page, 'cast').click();
        await page.locator('#board-casting .bc-picker').waitFor();
        await page.locator('#board-casting .bc-pick[data-bc="choose"][data-value="fireball"]').click();
        await page.locator('#board-casting .bc-aim').waitFor();
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      };
      const dragFireball = async () => {
        const start = await canvasPoint(page, 4.5, 6);
        const end = await canvasPoint(page, 6, 6);
        await page.mouse.move(start.x, start.y);
        await page.mouse.down();
        await page.mouse.move(end.x, end.y, { steps: 4 });
        const hiddenWhileDragging = !(await mapConfirm.isVisible());
        await page.mouse.up();
        await mapConfirm.waitFor();
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        return hiddenWhileDragging;
      };

      await openFireball();
      const hiddenBeforeAim = !(await mapConfirm.isVisible());
      const hiddenDuringDrag = await dragFireball();
      const stateAfterDrag = await page.evaluate(() => {
        const el = document.querySelector('#bc-map-confirm');
        const canvas = document.querySelector('#board').getBoundingClientRect();
        const box = el.getBoundingClientRect();
        const launch = el.querySelector('.bc-map-launch').getBoundingClientRect();
        const cancel = el.querySelector('.bc-map-cancel').getBoundingClientRect();
        const badge = el.querySelector('.bc-map-ally-badge');
        const { x, y, s } = Board._state().view;
        const cx = canvas.left + 6 * Miniatures.boardCell * s + x;
        const cy = canvas.top + 6 * Miniatures.boardCell * s + y;
        const coversCenter = cx >= box.left && cx <= box.right && cy >= box.top && cy <= box.bottom;
        return {
          countText: el.querySelector('.bc-map-count-text').textContent,
          danger: el.dataset.danger,
          allyWarn: el.dataset.allyWarn,
          allyBadgeVisible: !badge.hidden && badge.textContent === '!',
          panelWarn: document.querySelector('#board-casting .bc-notes')?.innerText || '',
          fits390: box.left >= 0 && box.right <= 390 && box.top >= canvas.top && box.bottom <= canvas.bottom,
          coversCenter,
          touchReady: launch.width >= 44 && launch.height >= 44 && cancel.width >= 44 && cancel.height >= 44,
          borderRadius: getComputedStyle(el).borderRadius,
        };
      });
      check(
        `HUD: control flotante de Bola de fuego en ${style} (390px) muestra conteo, aviso aliado y evita tapar el centro`,
        hiddenBeforeAim &&
          hiddenDuringDrag &&
          stateAfterDrag.countText === '2 criaturas · 1 aliado' &&
          stateAfterDrag.danger === 'true' &&
          stateAfterDrag.allyWarn === 'true' &&
          stateAfterDrag.allyBadgeVisible &&
          stateAfterDrag.panelWarn.includes('Bram') &&
          stateAfterDrag.fits390 &&
          !stateAfterDrag.coversCenter &&
          stateAfterDrag.touchReady &&
          (style === 'pixel' ? stateAfterDrag.borderRadius === '0px' : stateAfterDrag.borderRadius !== '0px'),
        JSON.stringify(stateAfterDrag),
      );

      await mapConfirm.locator('.bc-map-cancel').click();
      await page.waitForFunction(
        () => document.querySelector('#bc-map-confirm').hidden && document.querySelector('#board-casting').hidden,
      );
      check(
        `HUD: cancelar desde el control flotante en ${style} cierra sin lanzar`,
        await page.evaluate(() => !(window.aimCastMessages || []).length && state.slotsSpent[2] === 0),
      );

      if (style === 'clean') {
        await openFireball();
        await dragFireball();
        await mapConfirm.locator('.bc-map-launch').click();
        await page.locator('#board-casting [data-bc="skip-wait"]').click();
        await page.locator('#board-casting .bc-result').waitFor();
        const afterMapCast = await page.evaluate(() => ({
          hidden: document.querySelector('#bc-map-confirm').hidden,
          count: (window.aimCastMessages || []).length,
          spent: state.slotsSpent[2],
          cast: window.aimCastMessages[0]?.cast,
        }));
        await page.locator('#board-casting .bc-result [data-bc="close"]').first().click();

        await openFireball();
        await dragFireball();
        await page.locator('#board-casting [data-bc="confirm"]').click();
        await page.locator('#board-casting [data-bc="skip-wait"]').click();
        await page.locator('#board-casting .bc-result').waitFor();
        await page
          .waitForFunction(() => (window.aimCastMessages || []).length >= 2, null, { timeout: 8000 })
          .catch(() => {});
        const afterPanelCast = await page.evaluate(() => ({
          count: (window.aimCastMessages || []).length,
          spent: state.slotsSpent[2],
          cast: window.aimCastMessages[1]?.cast,
        }));
        const samePayload =
          afterMapCast.cast?.id === afterPanelCast.cast?.id &&
          afterMapCast.cast?.element === afterPanelCast.cast?.element &&
          afterMapCast.cast?.x === afterPanelCast.cast?.x &&
          afterMapCast.cast?.y === afterPanelCast.cast?.y &&
          JSON.stringify(afterMapCast.cast?.area) === JSON.stringify(afterPanelCast.cast?.area) &&
          JSON.stringify([...(afterMapCast.cast?.targets || [])].sort()) ===
            JSON.stringify([...(afterPanelCast.cast?.targets || [])].sort());
        check(
          'HUD: confirmar en el mapa lanza una sola vez con el mismo resultado que el botón del panel',
          afterMapCast.hidden &&
            afterMapCast.count === 1 &&
            afterMapCast.spent === 1 &&
            afterPanelCast.count === 2 &&
            afterPanelCast.spent === 2 &&
            samePayload,
          JSON.stringify({ afterMapCast, afterPanelCast }),
        );
      }
    } finally {
      await context.close();
    }
  }
}

async function hud(browser, base, check, errors, evidence = false) {
  const groups = [];
  const panels = [];
  const areas = { title: 'Área de efecto · 1440 × 900', frames: [] };
  const saveFrame = (group, clip) => async (page, label) => {
    if (evidence) group.frames.push({ label, data: (await page.screenshot({ clip })).toString('base64') });
  };
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
  ]) {
    const phone = width === 390;
    const viewport = { width, height };
    const { context, page: dm, newPage, load, data } = await openBoard(browser, base, 'dm', viewport, errors);
    try {
      check(`HUD: mapa de borde a borde, sin desborde de página a ${width} × ${height}`, await layout(dm));
      if (width === 1440) {
        const sound = dm.locator('#board-top [data-sound-toggle]');
        const soundWasOn = await sound.getAttribute('aria-pressed');
        await sound.click();
        check(
          'HUD: al alternar el sonido cambia su estado y el icono sigue siendo SVG',
          (await sound.getAttribute('aria-pressed')) !== soundWasOn && (await noEmoji(dm)),
        );
        await sound.click();
        check(
          'HUD: Pixelado por defecto y fila de edición cerrada',
          (await root(dm).getAttribute('data-hud-style')) === 'pixel' && !(await tool(dm, 'paint').isVisible()),
        );
        await edit(dm).click();
        const before = await dm.locator('.board-play-dock').boundingBox();
        check(
          'HUD: abrir Edición del mapa conserva Mover',
          (await tool(dm, 'move').getAttribute('aria-pressed')) === 'true',
        );
        await setStyle(dm, 'clean', async () => {
          const icon = tool(dm, 'move').locator('.ui-icon-line');
          check(
            'HUD: Limpio se aplica en el momento con sus SVG y mantiene las medidas',
            (await icon.isVisible()) &&
              (await root(dm).getAttribute('data-hud-style')) === 'clean' &&
              JSON.stringify(before) === JSON.stringify(await dm.locator('.board-play-dock').boundingBox()),
          );
        });
        await load(true);
        check(
          'HUD: la preferencia Limpio se restaura al recargar',
          (await root(dm).getAttribute('data-hud-style')) === 'clean',
        );
        await edit(dm).click();
        await setStyle(dm, 'pixel', async () => {
          const selected = tool(dm, 'move');
          check(
            'HUD: Pixelado se aplica en vivo con SVG pixelado y texto oscuro sobre oro',
            (await selected.locator('.ui-icon-pixel').isVisible()) &&
              (await selected.evaluate(el => {
                const css = getComputedStyle(el);
                return css.color === 'rgb(18, 28, 29)' && css.backgroundColor === 'rgb(224, 190, 128)';
              })),
          );
        });
        await load(true);
        check(
          'HUD: la preferencia Pixelado se restaura al recargar',
          (await root(dm).getAttribute('data-hud-style')) === 'pixel' &&
            (await dm.evaluate(key => localStorage.getItem(key) === 'pixel', 'dnd-ui-style')),
        );
        await edit(dm).click();
        await tool(dm, 'paint').click();
        await dm.locator('[data-action=bd-paint-code][data-v=s]').click();
        await dm.getByRole('button', { name: 'Plegar opciones' }).click();
        const cell = await canvasPoint(dm, 3.5, 5.5);
        await dm.mouse.click(cell.x, cell.y);
        await dm.waitForFunction(() => Board._state().terrain[5 * 32 + 3] === 's');
        await tool(dm, 'walls').click();
        for (const [x, y] of [
          [6, 5],
          [9, 5],
          [9, 5],
        ]) {
          const p = await canvasPoint(dm, x, y);
          await dm.mouse.click(p.x, p.y);
        }
        await dm.waitForFunction(
          () => Board._state().walls.length === 1 && !Object.keys(Board._state().pending).length,
        );
        check(
          'HUD: desde Editar mapa el DM pinta una casilla y traza una pared que se guardan',
          (await edit(dm).getAttribute('aria-expanded')) === 'true' &&
            data.maps[0].terrain.cells[5 * 32 + 3] === 's' &&
            JSON.stringify(data.maps[0].terrain.walls) === '[[6,5,9,5,0]]',
        );
        await edit(dm).click();
        check(
          'HUD: al cerrar la fila el DM conserva la herramienta y las opciones',
          !(await tool(dm, 'walls').isVisible()) && (await dm.locator('#board-panel').isVisible()),
        );
        await dm.getByRole('button', { name: 'Mostrar opciones' }).click();
        await edit(dm).click();
        await dm.getByRole('button', { name: 'Ver como jugador', exact: true }).click();
        check(
          'HUD: Ver como jugador oculta la fila y sus opciones de edición',
          (await edit(dm).count()) === 0 &&
            (await tool(dm, 'walls').count()) === 0 &&
            !(await dm.locator('#board-panel').isVisible()),
        );
        await dm.getByRole('button', { name: 'Vista DM', exact: true }).click();
      }
      await edge(dm).click();
      check(
        `HUD: Mesa abre el cajón sin redimensionar el mapa a ${width}px`,
        (await drawer(dm).isVisible()) && (await layout(dm)) && (await noEmoji(dm)),
      );
      const close = phone ? drawer(dm).getByRole('button', { name: 'Cerrar panel' }) : edge(dm);
      await close.click();
      check(`HUD: el cajón se puede cerrar a ${width}px`, !(await drawer(dm).isVisible()));

      if (width === 1440 || phone) {
        const group = { title: `${width} × ${height}`, phone, frames: [] };
        if (evidence && phone) for (let step = 0; step < 6; step++) await dm.keyboard.press('=');
        await toolPanels(dm, phone, check, saveFrame(group));
        panels.push(group);
      }
      if (width === 1440) {
        const point = await canvasPoint(dm, 16, 10);
        const clip = { x: Math.round(point.x) - 265, y: Math.round(point.y) - 210, width: 530, height: 420 };
        await areaGestures(dm, check, saveFrame(areas, clip));
      }

      for (const style of ['clean', 'pixel']) {
        const group = {
          title: `${style === 'pixel' ? 'Pixelado' : 'Limpio'} · ${width} × ${height}`,
          phone,
          frames: [],
        };
        const capture = async (page, file, label) => {
          if (!evidence) return;
          await page.evaluate(() => document.fonts.ready);
          const buffer = await page.screenshot({ path: path.join(OUT, `${style}-${width}-${file}.png`) });
          group.frames.push({ label, data: buffer.toString('base64') });
        };
        const zoom = async page => {
          if (!evidence) return;
          if (phone) {
            for (let step = 0; step < 8; step++) await page.keyboard.press('=');
          } else {
            await page.mouse.move(width / 2, height / 2);
            await page.mouse.wheel(0, -60);
          }
          await page.evaluate(
            () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))),
          );
        };
        if ((await root(dm).getAttribute('data-hud-style')) !== style) {
          await edit(dm).click();
          await setStyle(dm, style);
          await edit(dm).click();
        }
        await dm.locator('[data-action=bd-fit]').click();
        const deselect = dm.locator('#board-card [data-action=bd-deselect]');
        if (evidence && (await deselect.isVisible())) await deselect.click();
        await zoom(dm);
        await capture(dm, 'dm', 'DM');
        await edit(dm).click();
        await dm.locator('#board-edit-row').evaluate(el => {
          el.scrollLeft = 0;
        });
        check(
          `HUD: los controles de edición de ${style} son accesibles a ${width}px`,
          (await layout(dm)) && (await noEmoji(dm)),
        );
        await capture(dm, 'dm-edit', 'DM · Editar mapa');
        if (phone)
          check(
            `HUD: todas las herramientas de edición de ${style} están a la vista y responden al toque a ${width}px`,
            await tapEditTools(dm),
          );
        await edit(dm).click();
        await edge(dm).click();
        if (!phone)
          check(
            `HUD: todos los controles superiores de ${style} quedan accesibles con Mesa abierta a ${width} × ${height}`,
            await topControlsClear(dm),
          );
        await capture(dm, 'dm-drawer', 'DM · Mesa');
        await drawer(dm).getByRole('button', { name: 'Cerrar panel' }).click();

        const player = await openBoard(browser, base, 'player', viewport, errors, style);
        try {
          check(
            `HUD: el jugador no tiene edición y el mapa ocupa todo el tablero a ${width}px`,
            (await edit(player.page).count()) === 0 &&
              (await tool(player.page, 'paint').count()) === 0 &&
              (await tool(player.page, 'cast').isVisible()) &&
              (await layout(player.page)) &&
              (await noEmoji(player.page)),
          );
          await capture(player.page, 'player', 'Jugador');
          await edge(player.page).click();
          if (!phone)
            check(
              `HUD: todos los controles superiores de ${style} quedan accesibles con Acciones abiertas a ${width} × ${height}`,
              await topControlsClear(player.page),
            );
          check(
            `HUD: Acciones conserva Tirar prueba a ${width}px`,
            await drawer(player.page).getByRole('button', { name: 'Tirar prueba' }).isVisible(),
          );
          if (style === 'clean' && width === 390) {
            const actions = drawer(player.page);
            await actions.locator('.sheet-filters [data-tab="reaction"]').click();
            await actions.getByRole('button', { name: 'Regla de Ataque de oportunidad' }).click();
            check(
              'HUD: Acciones conserva un turno, los filtros y las reglas de la ficha',
              (await actions.locator('.sheet-turn').count()) === 1 &&
                (await player.page.locator('#sheet-combat-popover:popover-open').innerText()).includes(
                  'Destrabarse lo evita',
                ),
            );
            await player.page.keyboard.press('Escape');
          }
        } finally {
          await player.context.close();
        }

        const tv = await newPage();
        await tv.goto(base + 'board.html?tv=1#hud');
        await tv.getByRole('button', { name: 'Pantalla completa' }).waitFor();
        check(
          `HUD: TV conserva mapa, turno y pantalla completa a ${width}px`,
          (await tv.locator('#board-turn').isVisible()) &&
            (await tv.locator('#board-tools button').count()) === 0 &&
            !(await edge(tv).isVisible()) &&
            (await noEmoji(tv)),
        );
        await zoom(tv);
        await capture(tv, 'tv', 'Tele');
        await tv.close();
        groups.push(group);
      }
      if (width === 1440) await sceneAiming(dm, check);
    } finally {
      await context.close();
    }
  }
  await compactAreaAim(browser, base, check, errors);
  if (evidence) {
    await takeEvidence(browser, groups, { file: 'hud.png', title: 'HUD del tablero' });
    await takeEvidence(browser, [areas], { file: 'areas.png', title: 'Áreas', columns: 3, width: 1662, height: 600 });
    await takeEvidence(browser, panels, {
      file: 'panels.png',
      title: 'Paneles de herramientas',
      columns: 3,
      width: 2520,
    });
  }
}

module.exports = hud;

if (require.main === module) {
  (async () => {
    fs.mkdirSync(OUT, { recursive: true });
    const server = await require('./browser-regressions').serve();
    const browser = await require('playwright').chromium.launch();
    try {
      const errors = [];
      await hud(
        browser,
        `http://127.0.0.1:${server.address().port}/`,
        (name, ok) => {
          assert.ok(ok, name);
          console.log('ok  ', name);
        },
        errors,
        true,
      );
      assert.deepEqual(errors, []);
      console.log('.tmp-test/hud/{hud,areas,panels}.png');
    } finally {
      await browser.close();
      server.close();
    }
  })().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
