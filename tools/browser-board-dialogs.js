// node tools/browser-board-dialogs.js guarda la lámina y la comparación con main.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { generate } = require('../board-gen');
const { cells, normGrid } = require('../board-core');
const { screenContext, dmUrl } = require('./browser-dm-screen');

const root = path.join(__dirname, '..');
const out = path.join(root, '.tmp-test', 'board-dialogs');
const viewports = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
];
const place = generate('castle', { seed: 12841, cols: 30, rows: 20, floors: 1 });
const terrain = [...place.terrain];
terrain[8 * 30 + 14] = 'D';
terrain[9 * 30 + 16] = 'S';
const maps = [
  {
    id: 'castle',
    name: 'Fortaleza del río',
    sort: 0,
    grid: { cols: 30, rows: 20, show: true },
    terrain: { cells: terrain.join(''), props: place.props },
    fog: { on: false },
  },
  {
    id: 'yard',
    name: 'Patio de armas',
    sort: 1,
    grid: { cols: 24, rows: 20 },
    terrain: { cells: 'g'.repeat(480) },
    fog: { on: false },
  },
];
const enc = {
  id: 'watch',
  name: 'Guardia del portón',
  style: 'battle',
  monsters: [
    { uid: 'w1', name: 'Dragón rojo', hp: 20, ac: 16 },
    { uid: 'w2', name: 'Trasgo', hp: 7, ac: 15 },
  ],
};
const action = (page, name, attrs = '') => page.locator(`[data-action="bd-${name}"]${attrs}`);
const panel = page => page.locator('#board-panel');
const dialog = page => page.locator('#modal:modal');
const mapsButton = page => action(page, 'maps');
const submit = locator => locator.locator('button[type=submit]').click();
const tap = (page, x, y) =>
  page.locator('#board').click({
    position: { x, y },
  });

async function open(browser, base, viewport, style, errors, source) {
  const boardFixture = {
    board: { map_id: 'castle' },
    maps,
    tokens: [{ id: 'lyra', kind: 'pc', name: 'Lyra', character_id: 'pc-1', x: 13, y: 8, map_id: 'castle' }],
  };
  const session = await screenContext(browser, { viewport, style, errors, source, boardFixture });
  const { page, context, filled } = session;
  context.setDefaultTimeout(8000);
  filled.characters = filled.characters.slice(0, 1);
  filled.combatants = filled.combatants.slice(0, 1);
  filled.encounter = null;
  await context.exposeFunction('boardDialogAddCombatant', row => {
    const actor = { ...row, id: 'launched-' + filled.combatants.length };
    filled.combatants.push(actor);
    return actor;
  });
  await page.goto(base + dmUrl().replace('dm.html', 'board.html'));
  await page.waitForFunction(
    () => globalThis.Board?._state().mapId === 'castle' && document.querySelector('[data-action=bd-maps]'),
  );
  await page.evaluate(
    ({ boardFixture, enc }) => {
      let serial = 0;
      const store = (window.boardDialogStore = structuredClone(boardFixture));
      store.prepared = [{ id: enc.id, revision: 1, data: enc }];
      store.changes = [];
      const patchToken = (id, row) =>
        Object.assign(
          store.tokens.find(token => token.id === id),
          row,
        );
      const addTokens = rows =>
        rows.map(row => {
          const token = { ...row, id: 'token-' + ++serial };
          store.tokens.push(token);
          return token;
        });
      Object.assign(Cloud, {
        board: async () => structuredClone(store),
        preparedEncounters: async () => structuredClone(store.prepared),
        saveMap: async (_, patch, id) => {
          const row = id ? store.maps.find(m => m.id === id) : { id: 'map-' + ++serial };
          Object.assign(row, structuredClone(patch));
          if (!id) store.maps.push(row);
          store.maps.sort((a, b) => a.sort - b.sort);
          return structuredClone(row);
        },
        deleteMap: async id => {
          store.maps = store.maps.filter(m => m.id !== id);
        },
        setBoardMap: async (_, id) => {
          store.board.map_id = id;
        },
        addTokens: async rows => structuredClone(addTokens(rows)),
        poseTokens: async (_, __, rows) => structuredClone(rows.map(({ id, patch }) => patchToken(id, patch))),
        updateToken: async (id, row) => [structuredClone(patchToken(id, row))],
        removeToken: async id => {
          store.tokens = store.tokens.filter(t => t.id !== id);
        },
        linkBoardMonster: async (id, profile) => {
          patchToken(id, { combatant_id: 'placed-' + id });
          store.monsterProfile = profile;
          return 'placed-' + id;
        },
        hiddenTurnsReady: async () => true,
        updateCombatant: async (id, row) => {
          store.changes.push({ id, row });
        },
        spellZones: async () => [],
        // Catálogo de la aplicación, con un bloque disponible en la biblioteca de la mesa.
        libraryBooks: async () => [],
        libraryMonsters: async () => [],
      });
    },
    { boardFixture, enc },
  );
  return session;
}

async function tool(page, id) {
  const edit = action(page, 'edit-toggle');
  if ((await edit.getAttribute('aria-expanded')) !== 'true') await edit.click();
  await page.locator(`#board-tools [data-tool="${id}"]`).click();
}

async function point(page, x, y) {
  const coords = await page.evaluate(
    ([x, y]) => {
      const { view } = Board._state();
      return { x: view.x + x * Miniatures.boardCell * view.s, y: view.y + y * Miniatures.boardCell * view.s };
    },
    [x, y],
  );
  await tap(page, coords.x, coords.y);
}

async function openMapAction(page, name, before) {
  await mapsButton(page).click();
  if (!before && ['map-join', 'map-delete', 'map-rename'].includes(name)) await panel(page).locator('summary').click();
  await action(page, name, ['map-edit', 'map-join', 'map-delete'].includes(name) ? '[data-id="castle"]' : '').click();
}

const views = [
  ['Mapas', 'panel', (p, before) => mapsButton(p).click(), 'modal'],
  [
    'Generar mapa',
    'panel',
    async (p, before) => {
      if (before)
        await p.evaluate(() => {
          const original = globalThis.BoardGen;
          globalThis.BoardGen = {
            ...original,
            generate: (type, options) => original.generate(type, { ...options, seed: 12841 }),
          };
        });
      await openMapAction(p, 'map-gen', before);
      await p.locator('[data-gen-type=castle]').click();
      if (!before) {
        const seed = panel(p).getByLabel('Semilla', { exact: true });
        await seed.fill('12841');
        await seed.press('Tab');
      }
    },
    'modal',
  ],
  ['Ajustes del mapa', 'panel', (p, before) => openMapAction(p, 'map-edit', before), 'modal'],
  ['Fichas', 'panel', p => tool(p, 'tokens')],
  [
    'Criatura del bestiario',
    'modal',
    async (p, before) => {
      await tool(p, 'tokens');
      if (!before) await panel(p).getByRole('button', { name: 'Bestiario', exact: true }).click();
      await action(p, 'token-new', '[data-kind=monster]').click();
      await dialog(p).locator('[name=monster_block]').waitFor();
    },
  ],
  ['Encuentros', 'panel', p => tool(p, 'enc')],
  [
    'Colocar encuentro',
    'modal',
    async p => {
      await tool(p, 'enc');
      await action(p, 'enc-place').click();
    },
  ],
  [
    'Iluminación',
    'panel',
    async p => {
      await tool(p, 'light');
      await action(p, 'light-mode', '[data-v=place]').click();
    },
  ],
  ['Terreno', 'panel', p => tool(p, 'paint')],
  ['Muebles', 'panel', p => tool(p, 'props')],
  [
    'Puerta',
    'modal',
    async (p, before) => {
      await point(p, 14.5, 8.5);
      if (before) await dialog(p).locator('[name=state]').selectOption('L');
      else await dialog(p).locator('[name=state][value=L]').check();
    },
  ],
  ['Unir borde', 'modal', (p, before) => openMapAction(p, 'map-join', before)],
  ['Escalera', 'modal', p => point(p, 16.5, 9.5)],
  [
    'Ajustes del tablero',
    'modal',
    async p => {
      const edit = action(p, 'edit-toggle');
      if ((await edit.getAttribute('aria-expanded')) !== 'true') await edit.click();
      await action(p, 'cast-settings').click();
    },
  ],
  ['Nuevo mapa', 'modal', (p, before) => openMapAction(p, 'map-new', before)],
  ['Renombrar mapa', 'modal', p => openMapAction(p, 'map-rename')],
  ['Eliminar mapa', 'modal', (p, before) => openMapAction(p, 'map-delete', before)],
];

async function close(page, kind, before) {
  if (kind === 'modal') {
    await page.keyboard.press('Escape');
    await dialog(page).waitFor({ state: 'hidden' });
    if (before && (await dialog(page).count())) await dialog(page).locator('[data-close]').first().click();
    if (!before && (await panel(page).getAttribute('data-workspace'))) await action(page, 'workspace-close').click();
    else if (await panel(page).isVisible()) {
      if (before) await page.locator('#board-tools [data-tool=move]').click();
      else await action(page, 'panel-close').click();
    }
  } else if (before) await page.locator('#board-tools [data-tool=move]').click();
  else if (await panel(page).getAttribute('data-workspace')) await action(page, 'workspace-close').click();
  else await action(page, 'panel-close').click();
  await panel(page).waitFor({ state: 'hidden' });
}

async function layout(locator, mobile) {
  return locator.evaluate((surface, mobile) => {
    const rect = surface.getBoundingClientRect();
    const body = surface.querySelector('.board-panel-body, .ui-dialog-body');
    const controls = [...surface.querySelectorAll('button, summary, select, .dialog-segment label, .board-check')];
    return {
      inside: rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight,
      scroll: document.documentElement.scrollWidth <= innerWidth && body.scrollWidth <= body.clientWidth + 1,
      // Chips stay one row tall: a shrunken chip wraps its label letter by letter.
      chips: [...surface.querySelectorAll('.ui-chip:not(.prop-pick)')].every(el => {
        const r = el.getBoundingClientRect();
        return !r.width || r.height <= 64;
      }),
      target:
        !mobile ||
        controls.every(el => {
          const r = el.getBoundingClientRect();
          return !r.width || !r.height || (r.width >= 40 && r.height >= 40);
        }),
    };
  }, mobile);
}

async function launchEncounter(page, check) {
  const dm = await page.context().newPage();
  const staged = await page.evaluate(() => boardDialogStore.tokens.filter(t => t.stage?.startsWith('enc:watch:')));
  await dm.exposeFunction('dialogBoard', () => page.evaluate(() => boardDialogStore));
  await dm.exposeFunction('dialogReveal', links =>
    page.evaluate(links => {
      for (const link of links) {
        const token = boardDialogStore.tokens.find(t => t.stage === link.stage);
        Object.assign(token, { combatant_id: link.combatantId, hidden: false });
      }
    }, links),
  );
  try {
    await dm.goto(new URL('dm.html', page.url()).href);
    await dm.evaluate(async id => {
      Object.assign(Cloud, {
        preparedEncounters: async () => (await dialogBoard()).prepared,
        board: dialogBoard,
        addCombatant: (_, row) => boardDialogAddCombatant(row),
        stagedTokens: async (_, id) => (await dialogBoard()).tokens.filter(t => t.stage?.startsWith('enc:' + id + ':')),
        linkStaged: (_, links) => dialogReveal(links),
        savePreparedEncounter: async (_, id, data, revision) => ({ id, data, revision: revision + 1 }),
      });
      await open(id);
    }, new URL(page.url()).hash.slice(1));
    await dm.getByRole('tab', { name: 'Preparar' }).click();
    await dm.locator('.prepared-head').filter({ hasText: enc.name }).click();
    await dm.locator('[data-action=prep-launch][data-id=watch]').click();
    await dm.getByText('Ya lanzado', { exact: true }).waitFor();
    const tokens = await page.evaluate(() => boardDialogStore.tokens.filter(t => t.stage?.startsWith('enc:watch:')));
    await mapsButton(page).click();
    await action(page, 'workspace-close').click();
    check(
      'Paneles del tablero: lanzar desde el DM revela las fichas preparadas en sus casillas',
      tokens.length === 2 &&
        tokens.every(
          t => !t.hidden && t.combatant_id && staged.some(old => old.id === t.id && old.x === t.x && old.y === t.y),
        ) &&
        (await panel(page).getByText('En combate', { exact: true }).isVisible()),
    );
  } finally {
    await dm.close();
  }
}

async function workflows(page, check) {
  await openMapAction(page, 'map-gen');
  const preview = page.locator('#gen-canvas');
  const picture = () => preview.evaluate(canvas => canvas.toDataURL());
  const original = await picture();
  await page.locator('[data-gen-type=dungeon]').click();
  const typed = await picture();
  await page.locator('[data-gen-size=large]').click();
  const sized = await picture();
  await action(page, 'gen-roll').click();
  check(
    'Paneles del tablero: el generador repinta con tipo, tamaño y Otra versión',
    original !== typed && typed !== sized && sized !== (await picture()),
  );
  await page.locator('[data-gen-type=castle]').click();
  await page.locator('[data-gen-floors="1"]').click();
  const seed = panel(page).getByLabel('Semilla', { exact: true });
  await seed.fill('12841');
  await seed.press('Tab');
  await panel(page).getByLabel('Nombre', { exact: true }).fill('Castillo de control');
  await submit(panel(page));
  await panel(page).waitFor({ state: 'hidden' });
  const expected = generate('castle', { size: 'large', seed: 12841, floors: 1, cellar: false });
  const generated = await page.evaluate(() => boardDialogStore.maps.find(m => m.name === 'Castillo de control'));
  check(
    'Paneles del tablero: semilla fija guarda terreno y muebles del generador original',
    generated?.terrain.cells === cells(normGrid(generated.grid), expected.terrain) &&
      JSON.stringify(generated.terrain.props) === JSON.stringify(expected.props),
  );

  await mapsButton(page).click();
  await action(page, 'map-select', '[data-id=castle]').click();
  await action(page, 'map-open', '[data-id=castle]').click();
  await openMapAction(page, 'map-edit');
  const grid = page.locator('#grid-preview');
  const gridBefore = await grid.evaluate(cv => cv.toDataURL());
  await panel(page).getByLabel('Mostrar cuadrícula', { exact: true }).uncheck();
  const gridAfter = await grid.evaluate(cv => cv.toDataURL());
  await panel(page).getByLabel('Pies por casilla', { exact: true }).fill('10');
  await panel(page).getByRole('button', { name: 'Ambiente', exact: true }).click();
  await panel(page).getByLabel('Clima', { exact: true }).selectOption('rain');
  await panel(page).getByRole('button', { name: 'Visión', exact: true }).click();
  await panel(page).getByLabel('Activar niebla manual', { exact: true }).check();
  await panel(page).getByLabel('Activar línea de visión', { exact: true }).check();
  await submit(panel(page));
  await panel(page).waitFor({ state: 'hidden' });
  const adjusted = await page.evaluate(() => boardDialogStore.maps.find(m => m.id === 'castle'));
  check(
    'Paneles del tablero: vista previa y guardado de cuadrícula, clima, niebla y visión',
    gridBefore !== gridAfter &&
      !adjusted.grid.show &&
      adjusted.grid.feet === 10 &&
      adjusted.grid.weather === 'rain' &&
      adjusted.fog.on &&
      adjusted.grid.vision.los,
  );

  await tool(page, 'tokens');
  await page.evaluate(async () => {
    await Cloud.removeToken('lyra');
  });
  await mapsButton(page).click();
  await action(page, 'workspace-close').click();
  await panel(page).getByRole('button', { name: 'Party', exact: true }).click();
  await action(page, 'ensure').click();
  await page.waitForFunction(() => boardDialogStore.tokens.some(t => t.character_id === 'pc-1' && t.id !== 'lyra'));
  check(
    'Paneles del tablero: Fichas trae a un personaje de la party',
    await page.evaluate(() => boardDialogStore.tokens.filter(t => t.character_id === 'pc-1').length === 1),
  );
  await panel(page).getByRole('button', { name: 'Bestiario', exact: true }).click();
  await action(page, 'token-new', '[data-kind=monster]').click();
  await dialog(page).getByLabel('Nombre', { exact: true }).fill('Goblin');
  await dialog(page).locator('[name=monster_block]').selectOption('goblin');
  await dialog(page).getByLabel('Oculta para los jugadores', { exact: true }).check();
  await submit(dialog(page));
  await dialog(page).waitFor({ state: 'hidden' });
  const monster = await page.evaluate(() => boardDialogStore.tokens.find(t => t.kind === 'monster'));
  check(
    'Paneles del tablero: Fichas agrega una criatura del bestiario oculta',
    monster?.hidden &&
      monster.stage === 'placed' &&
      !!monster.combatant_id &&
      (await page.evaluate(() => boardDialogStore.monsterProfile.monster_id === 'goblin')),
  );
  await action(page, 'token-hide', `[data-id="${monster.id}"]`).click();
  check(
    'Paneles del tablero: Mostrar quita el estado oculto de la ficha y de la iniciativa',
    await page.evaluate(
      id =>
        !boardDialogStore.tokens.find(t => t.id === id).hidden &&
        boardDialogStore.changes.some(change => change.id === 'placed-' + id && change.row.hidden === false),
      monster.id,
    ),
  );

  await tool(page, 'enc');
  await action(page, 'enc-place').click();
  await submit(dialog(page));
  await page.waitForFunction(() => boardDialogStore.tokens.filter(t => t.stage?.startsWith('enc:watch:')).length === 2);
  check(
    'Paneles del tablero: Encuentros coloca las criaturas ocultas',
    await page.evaluate(() =>
      boardDialogStore.tokens.filter(t => t.stage?.startsWith('enc:watch:')).every(t => t.hidden && !t.combatant_id),
    ),
  );
  await launchEncounter(page, check);
  await action(page, 'panel-close').click();

  await tool(page, 'light');
  await action(page, 'light-mode', '[data-v=place]').click();
  const light = page.locator('#light-preview');
  const lit = await light.evaluate(cv => cv.toDataURL());
  await action(page, 'light-feet', '[data-preset=lantern]').click();
  check(
    'Paneles del tablero: el farol cambia los radios y la vista previa',
    lit !== (await light.evaluate(cv => cv.toDataURL())) &&
      (await panel(page).locator('[name=bright]').inputValue()) === '30' &&
      (await panel(page).locator('[name=dim]').inputValue()) === '30',
  );
  await action(page, 'panel-close').click();

  await openMapAction(page, 'map-rename');
  await dialog(page).getByLabel('Nombre', { exact: true }).fill('Fortaleza renombrada');
  await submit(dialog(page));
  await dialog(page).waitFor({ state: 'hidden' });
  await panel(page)
    .getByRole('button', { name: /Fortaleza renombrada/ })
    .waitFor();
  await panel(page).locator('summary').click();
  await action(page, 'map-sort', '[data-v="1"]').click();
  await page.waitForFunction(() => boardDialogStore.maps[1].id === 'castle');
  await action(page, 'map-select', '[data-id=yard]').click();
  await panel(page).locator('summary').click();
  await action(page, 'map-delete', '[data-id=yard]').click();
  await close(page, 'modal');
  const kept = await page.evaluate(() => boardDialogStore.maps.some(m => m.id === 'yard'));
  await mapsButton(page).click();
  await action(page, 'map-select', '[data-id=yard]').click();
  await panel(page).locator('summary').click();
  await action(page, 'map-delete', '[data-id=yard]').click();
  await submit(dialog(page));
  await dialog(page).waitFor({ state: 'hidden' });
  check(
    'Paneles del tablero: renombra, reordena y elimina un mapa con confirmación',
    kept &&
      (await page.evaluate(
        () =>
          !boardDialogStore.maps.some(m => m.id === 'yard') &&
          boardDialogStore.maps.some(m => m.name === 'Fortaleza renombrada'),
      )),
  );
  await action(page, 'workspace-close').click();
}

async function sheet(browser, file, title, columns, rows) {
  const page = await browser.newPage({ viewport: { width: 1980, height: 900 } });
  await page.setContent(`<!doctype html><meta charset="utf-8"><title>${title}</title><style>
    *{box-sizing:border-box}body{margin:0;padding:24px;background:#0a1418;color:#efeadb;font:18px system-ui}
    h1{margin:0 0 16px;font-size:30px}main{display:grid;grid-template-columns:${columns};gap:12px;align-items:center}
    figure{margin:0;min-width:0}figcaption{margin:6px 0;color:#c2d2d5}img{width:100%;display:block;border:1px solid #39555e}
    </style><h1>${title}</h1><main></main>`);
  await page.evaluate(async rows => {
    for (const { label, data } of rows) {
      const figure = document.createElement('figure');
      const caption = document.createElement('figcaption');
      caption.textContent = label;
      const img = new Image();
      if (data) img.src = 'data:image/png;base64,' + data;
      figure.append(caption, img);
      document.querySelector('main').append(figure);
    }
    await Promise.all([...document.images].filter(img => img.src).map(img => img.decode()));
  }, rows);
  await page.screenshot({ path: path.join(out, file), fullPage: true });
  await page.close();
}

async function regressions(browser, base, check, errors, evidence = false) {
  const frames = new Map();
  for (const style of ['clean', 'pixel']) {
    for (const viewport of viewports) {
      const { page, context } = await open(browser, base, viewport, style, errors);
      try {
        for (const [label, kind, show] of views) {
          const surface = kind === 'panel' ? panel(page) : dialog(page);
          await show(page);
          await surface.waitFor();
          const measured = await layout(surface, viewport.width === 390);
          if (evidence && viewport.width !== 1024) {
            await page.evaluate(() => document.fonts.ready);
            await surface.locator('.board-panel-body, .ui-dialog-body').evaluate(body => {
              body.scrollTop = 0;
            });
            frames.set(
              `${label}-${style}-${viewport.width}`,
              (await page.screenshot({ animations: 'disabled' })).toString('base64'),
            );
          }
          await close(page, kind, false);
          check(
            `Paneles del tablero: ${label} abre y cierra en ${style} a ${viewport.width} × ${viewport.height}`,
            Object.values(measured).every(Boolean),
            JSON.stringify(measured),
          );
        }
        if (style === 'clean' && viewport.width === 1440) await workflows(page, check);
      } catch (error) {
        if (evidence) await page.screenshot({ path: path.join(out, 'failure.png') });
        throw error;
      } finally {
        await context.close();
      }
    }
  }
  if (!evidence) return;
  const comparison = [];
  const main = execFileSync('git', ['rev-parse', '--short', 'main'], { cwd: root, encoding: 'utf8' }).trim();
  const files = new Map(
    ['board.js', 'board.css'].map(name => [
      name,
      execFileSync('git', ['show', 'main:' + name], { cwd: root, encoding: 'utf8' }),
    ]),
  );
  const { page, context } = await open(browser, base, viewports[0], 'clean', errors, name => files.get(name));
  try {
    for (const [label, kind, show, legacy = kind] of views) {
      if (label === 'Renombrar mapa') continue;
      await show(page, true);
      comparison.push({
        label: `${label} · main (${main})`,
        data: (await page.screenshot({ animations: 'disabled' })).toString('base64'),
      });
      comparison.push({ label: `${label} · rediseño`, data: frames.get(`${label}-clean-1440`) });
      if (legacy === 'modal') {
        await page.keyboard.press('Escape');
        if (await dialog(page).count()) {
          await dialog(page).locator('[data-close]').first().click();
          await dialog(page).waitFor({ state: 'hidden' });
        }
        if (await panel(page).isVisible()) await page.locator('#board-tools [data-tool=move]').click();
      } else await close(page, legacy, true);
    }
  } finally {
    await context.close();
  }
  const rows = views.flatMap(([label]) =>
    [
      ['clean', 1440, 'Limpio · escritorio'],
      ['pixel', 1440, 'Pixelado · escritorio'],
      ['clean', 390, 'Limpio · celular'],
      ['pixel', 390, 'Pixelado · celular'],
    ].map(([style, width, caption]) => ({
      label: label + ' · ' + caption,
      data: frames.get(`${label}-${style}-${width}`),
    })),
  );
  await sheet(browser, 'board-dialogs.png', 'Tablero · paneles y diálogos', '1fr 1fr 0.52fr 0.52fr', rows);
  await sheet(browser, 'before-after.png', 'Tablero · main y rediseño', '1fr 1fr', comparison);
}

module.exports = regressions;
if (require.main === module) {
  (async () => {
    fs.mkdirSync(out, { recursive: true });
    const server = await require('./browser-regressions').serve();
    const browser = await require('playwright').chromium.launch();
    const errors = [];
    let count = 0;
    try {
      await regressions(
        browser,
        `http://127.0.0.1:${server.address().port}/`,
        (name, ok, detail) => {
          assert.ok(ok, [name, detail].filter(Boolean).join(' · '));
          console.log('ok  ', name);
          count++;
        },
        errors,
        true,
      );
      assert.deepEqual(errors, []);
      console.log(`${count} comprobaciones · .tmp-test/board-dialogs/{board-dialogs,before-after}.png`);
    } finally {
      await browser.close();
      server.close();
    }
  })().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
