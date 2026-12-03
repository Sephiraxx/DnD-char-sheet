// node tools/browser-dungeon.js actualiza .tmp-test/dungeon/dungeon.png.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const { Module } = require('node:module');
const path = require('node:path');
const B = require('../board-core');
const G = require('../board-gen');
const P = require('../board-props');
const { dmUrl, screenContext } = require('./browser-dm-screen');

const root = path.join(__dirname, '..');
const out = path.join(root, '.tmp-test', 'dungeon');
const seed = 87217;
const viewports = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
];
const styles = { clean: 'Limpio', pixel: 'Pixelado' };
const action = (page, name) => page.locator(`[data-action="bd-${name}"]`);
const panel = page => page.locator('#board-panel');
const submit = page => panel(page).locator('button[type=submit]').click();
const snapshot = page => page.locator('#gen-canvas').evaluate(canvas => canvas.toDataURL());
const source = G.generate('dungeon', { size: 'small', seed: 42 });
const initial = {
  id: 'crypt',
  name: 'Cripta',
  sort: 0,
  grid: { cols: source.cols, rows: source.rows, show: true },
  terrain: { cells: source.terrain, props: source.props },
  fog: { on: false },
};
const encounters = {
  id: 'guard',
  name: 'Guardia de la cripta',
  monsters: [
    { uid: 'w1', name: 'Dragón rojo' },
    { uid: 'w2', name: 'Trasgo' },
  ],
};

async function open(browser, base, viewport, style, errors) {
  const boardFixture = { board: { map_id: initial.id }, maps: [initial], tokens: [] };
  const session = await screenContext(browser, { viewport, style, errors, boardFixture });
  const { page, context, filled } = session;
  context.setDefaultTimeout(8000);
  filled.encounter = null;
  await context.addInitScript(pixelTerrain => {
    localStorage.setItem('dnd-board-spell-effects', JSON.stringify({ pixelTerrain, reduced: true }));
  }, style === 'pixel');
  await page.goto(base + dmUrl().replace('dm.html', 'board.html'));
  await page.waitForFunction(
    map => globalThis.Board?._state().mapId === map && document.querySelector('[data-action=bd-maps]'),
    initial.id,
  );
  await page.evaluate(
    ({ boardFixture, encounters }) => {
      const store = (window.dungeonStore = structuredClone(boardFixture));
      let serial = 0;
      Object.assign(Cloud, {
        board: async () => structuredClone(store),
        preparedEncounters: async () => [{ data: encounters }],
        saveMap: async (_, patch, id) => {
          const row = id ? store.maps.find(m => m.id === id) : { id: 'map-' + ++serial };
          Object.assign(row, structuredClone(patch));
          if (!id) store.maps.push(row);
          return structuredClone(row);
        },
        addTokens: async rows =>
          rows.map(row => {
            const t = { ...row, id: 'token-' + ++serial };
            store.tokens.push(t);
            return structuredClone(t);
          }),
        spellZones: async () => [],
      });
      const generate = BoardGen.generate;
      BoardGen.generate = (...args) => (store.preview = generate(...args));
      for (const name of ['paint', 'paintPixel']) {
        const paint = BoardArt[name];
        BoardArt[name] = (ctx, grid, terrain, ...args) => {
          if (ctx.canvas.id === 'gen-canvas') store.paint = { name, terrain, numbers: [] };
          return paint(ctx, grid, terrain, ...args);
        };
      }
      const fillText = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (value, ...args) {
        if (this.canvas.id === 'gen-canvas' && /^\d+$/.test(value)) store.paint.numbers.push(+value);
        return fillText.call(this, value, ...args);
      };
    },
    { boardFixture, encounters },
  );
  return session;
}

async function openGenerator(page) {
  await action(page, 'maps').click();
  await action(page, 'map-gen').click();
  await page.locator('#gen-canvas').waitFor();
}

async function setSeed(page, value) {
  const input = panel(page).getByLabel('Semilla', { exact: true });
  await input.fill(String(value));
  await input.press('Tab');
}

async function workflow(page, check) {
  const controls = page.locator('#gen-dungeon');
  const boss = controls.getByLabel('Sala del jefe');
  const branches = name => controls.getByRole('radio', { name, exact: true });
  const preview = () => page.evaluate(() => dungeonStore.preview);

  await page.locator('[data-gen-type=castle]').click();
  check('Mazmorra: las ramas y el jefe no aparecen en Castillo', !(await controls.isVisible()));
  await page.locator('[data-gen-type=dungeon]').click();
  await setSeed(page, seed);
  const initialPicture = await snapshot(page);
  await branches('Muchas').click();
  const withBranches = await snapshot(page);
  const many = await preview();
  await branches('Ninguna').click();
  const noBranches = await snapshot(page);
  const none = await preview();
  await boss.uncheck();
  check(
    'Mazmorra: las ramas y el jefe repintan con la misma semilla',
    initialPicture !== withBranches &&
      withBranches !== noBranches &&
      noBranches !== (await snapshot(page)) &&
      many.seed === seed &&
      many.rooms.some(r => !r.main) &&
      none.rooms.every(r => r.main) &&
      (await preview()).rooms.every(r => !r.boss),
  );
  await action(page, 'workspace-close').click();
  await openGenerator(page);
  check(
    'Mazmorra: recuerda las opciones al reabrir el generador',
    (await branches('Ninguna').getAttribute('aria-checked')) === 'true' && !(await boss.isChecked()),
  );
  await branches('Muchas').click();
  await boss.check();
  await setSeed(page, seed);
  const expected = await preview();
  const bounds = expected.rooms.find(r => r.boss).bounds;
  const beforeSave = await page.evaluate(() => dungeonStore.paint);
  await panel(page).getByLabel('Colocar un encuentro preparado').selectOption(encounters.id);
  await submit(page);
  await panel(page).waitFor({ state: 'hidden' });
  const placement = page.getByRole('dialog', { name: 'Colocar encuentro' });
  await placement.locator('[name=w1]').selectOption('young');
  await placement.locator('button[type=submit]').click();
  await page.waitForFunction(() => dungeonStore.tokens.length === 2);
  const { maps, tokens, state } = await page.evaluate(() => ({
    ...dungeonStore,
    state: { terrain: Board._state().terrain, id: Board._state().mapId },
  }));
  const made = maps.find(m => m.id === state.id);
  check(
    'Mazmorra: el mapa guardado conserva el terreno y los muebles de la vista previa',
    made.terrain.cells === expected.terrain &&
      made.terrain.cells === beforeSave.terrain &&
      state.terrain === expected.terrain &&
      JSON.stringify(made.terrain.props) === JSON.stringify(expected.props) &&
      !('rooms' in made.terrain),
  );
  const furniture = made.terrain.props.filter(([, , id]) => !P.get(id).flat);
  check(
    'Mazmorra: el encuentro preparado queda oculto dentro de la sala del jefe, sin pisar muebles',
    tokens.every(t => {
      const span = B.tokenSpan(t);
      if (
        !t.hidden ||
        t.map_id !== made.id ||
        t.x < bounds.x ||
        t.y < bounds.y ||
        t.x + span > bounds.x + bounds.w ||
        t.y + span > bounds.y + bounds.h
      )
        return false;
      for (let y = Math.floor(t.y); y < t.y + span; y++)
        for (let x = Math.floor(t.x); x < t.x + span; x++) if (P.at(furniture, x, y) >= 0) return false;
      return true;
    }) && !B.overlaps(...tokens),
  );

  await openGenerator(page);
  await panel(page).getByLabel('Mapa vecino').check();
  const side = await page.locator('#gen-side').inputValue();
  const shared = B.OPPOSITE[side];
  const expectedNeighbour = await preview();
  await submit(page);
  await panel(page).waitFor({ state: 'hidden' });
  const [original, neighbour] = await page.evaluate(
    id => dungeonStore.maps.slice(1).sort(m => (m.id === id ? -1 : 1)),
    made.id,
  );
  const openings = [...B.edgeBand(original.grid, original.terrain.cells, side, 1)[0]].flatMap((c, i) =>
    B.seamWalkable(c) ? [i] : [],
  );
  check(
    'Mazmorra: Mapa vecino une ambos mapas y conserva el paso compartido',
    original.terrain.cells === expected.terrain &&
      neighbour.terrain.cells === expectedNeighbour.terrain &&
      original.terrain.edges[side]?.map === neighbour.id &&
      neighbour.terrain.edges[shared]?.map === original.id &&
      openings.length > 0 &&
      openings.every(i =>
        B.seamWalkable(B.at(neighbour.grid, neighbour.terrain.cells, ...B.edgeCell(neighbour.grid, shared, i))),
      ),
  );
}

async function regressions(browser, base, check, errors, evidence = false) {
  const frames = [];
  for (const [style, label] of Object.entries(styles))
    for (const viewport of viewports) {
      const { page, context } = await open(browser, base, viewport, style, errors);
      try {
        await openGenerator(page);
        const controls = page.locator('#gen-dungeon');
        const hiddenForTrail = !(await controls.isVisible());
        await page.locator('[data-gen-type=dungeon]').click();
        await setSeed(page, seed);
        const measure = await page.evaluate(() => {
          const el = document.querySelector('#board-panel');
          const cv = document.querySelector('#gen-canvas');
          const radios = Array.from(el.querySelectorAll('[data-gen-branches]'));
          const target = node => {
            const { height, width } = node.getBoundingClientRect();
            return height >= 40 && width >= 40;
          };
          const main = dungeonStore.preview.rooms.filter(r => r.main);
          return {
            default: radios[1].getAttribute('aria-checked') === 'true' && el.querySelector('#gen-boss').checked,
            visible: target(radios[0]),
            targets: [...radios, el.querySelector('#gen-boss').closest('label')].every(target),
            noOverflow:
              [document.documentElement, el, el.querySelector('.board-panel-body')].every(
                n => n.scrollWidth <= n.clientWidth + 1,
              ) && cv.getBoundingClientRect().right <= innerWidth,
            numbered: JSON.stringify(dungeonStore.paint.numbers) === JSON.stringify(main.map(r => r.index + 1)),
            painter: dungeonStore.paint.name,
            style: document.documentElement.dataset.uiStyle,
          };
        });
        const resolution = `${viewport.width}×${viewport.height}`;
        check(
          `Mazmorra: opciones exclusivas, numeración, controles de 40 px y ancho en ${label} ${resolution}`,
          hiddenForTrail &&
            measure.default &&
            measure.visible &&
            measure.targets &&
            measure.noOverflow &&
            measure.numbered &&
            measure.style === style &&
            measure.painter === (style === 'pixel' ? 'paintPixel' : 'paint'),
          JSON.stringify(measure),
        );
        if (evidence && viewport.width !== 1024) {
          await panel(page)
            .locator('.board-panel-body')
            .evaluate(body => (body.scrollTop = 0));
          frames.push({
            label: `${label} · ${resolution}`,
            desktop: viewport.width === 1440,
            data: (await page.screenshot({ animations: 'disabled' })).toString('base64'),
          });
        }
        if (style === 'clean' && viewport.width === 1440) await workflow(page, check);
      } finally {
        await context.close();
      }
    }
  if (evidence) await capture(browser, base, frames);
}

async function capture(browser, base, frames) {
  const filename = require.resolve('../board-gen');
  const original = new Module(filename, module);
  original.filename = filename;
  original._compile(execFileSync('git', ['show', 'main:board-gen.js'], { cwd: root, encoding: 'utf8' }), filename);
  const main = execFileSync('git', ['rev-parse', '--short', 'main'], { cwd: root, encoding: 'utf8' }).trim();
  const maps = Object.entries(G.SIZES).flatMap(([size, [label]]) =>
    [
      ['none', 'Ninguna'],
      ['few', 'Pocas'],
      ['many', 'Muchas'],
    ].map(([branches, name]) => ({
      label: `${label} · ${name}`,
      map: G.generate('dungeon', { size, seed, branches }),
    })),
  );
  const compare = [
    { label: `Antes · main (${main})`, map: original.exports.generate('dungeon', { seed }) },
    { label: 'Después · Pocas ramas, sala del jefe', map: G.generate('dungeon', { seed }) },
  ];
  const { page, context } = await open(browser, base, viewports[0], 'pixel', []);
  try {
    const render = entries =>
      page.evaluate(
        list =>
          list.map(({ label, map }) => {
            const canvas = document.createElement('canvas');
            const tile = BoardArt.pixelTile;
            canvas.width = map.cols * tile;
            canvas.height = map.rows * tile;
            const ctx = canvas.getContext('2d');
            BoardArt.paintPixel(ctx, BoardCore.normGrid(map), map.terrain, tile);
            BoardProps.paint(ctx, map.props, tile, true);
            return { label, data: canvas.toDataURL() };
          }),
        entries,
      );
    const figures = entries =>
      entries
        .map(({ label, data }) => `<figure><figcaption>${label}</figcaption><img src="${data}"></figure>`)
        .join('');
    const terrain = await render(maps);
    const changes = await render(compare);
    const screenshots = frames.map(f => ({ ...f, data: 'data:image/png;base64,' + f.data }));
    await page.setViewportSize({ width: 1560, height: 900 });
    await page.setContent(`<!doctype html><html lang="es-AR"><meta charset="utf-8"><title>Mazmorra</title>
      <style>
        * { box-sizing: border-box; }
        body { margin: 0; padding: 36px; background: #151716; color: #f5ead8; font: 18px system-ui; }
        h1 { font-size: 38px; margin: 0; }
        h2 { font-size: 23px; color: #e7c785; margin: 32px 0 10px; }
        p { margin: 6px 0 22px; color: #cfc3b2; }
        section { display: grid; gap: 16px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .maps { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .phones { width: 816px; margin: 16px auto 0; }
        figure { margin: 0; background: #201f1c; border: 1px solid #453c30; border-radius: 8px; overflow: hidden; }
        figcaption { padding: 10px 14px; font-weight: 650; }
        img { display: block; width: 100%; }
        .terrain img { image-rendering: pixelated; }
      </style>
      <h1>Mazmorra</h1><p>Semilla ${seed} · Sala del jefe activa</p>
      <section class="maps terrain">${figures(terrain)}</section>
      <h2>Generar mapa</h2>
      <section>${figures(screenshots.filter(f => f.desktop))}</section>
      <section class="phones">${figures(screenshots.filter(f => !f.desktop))}</section>
      <h2>Antes y después · Mediano</h2>
      <section class="terrain">${figures(changes)}</section></html>`);
    await page.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
    await page.screenshot({ path: path.join(out, 'dungeon.png'), fullPage: true });
  } finally {
    await context.close();
  }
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
      console.log(`${count} comprobaciones · .tmp-test/dungeon/dungeon.png`);
    } finally {
      await browser.close();
      server.close();
    }
  })().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
