// node tools/browser-ui-foundation.js guarda las comparaciones en .tmp-test/ui-foundation.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { KEY } = require('../ui-style');
const UIIcons = require('../icons');
const { generate } = require('../board-gen');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '.tmp-test', 'ui-foundation');
const ID = 'ui-foundation';
const SHEET = 'app.html?abrir#combat';
const DM = 'dm.html#' + ID;
const BOARD = 'board.html#' + ID;
const STYLE = 'Estilo de la interfaz';
const styles = [
  ['clean', 'Limpio'],
  ['pixel', 'Pixelado'],
];
const fixture = {
  ...require('../test/fixtures/wizard-3.json'),
  name: 'Lyra',
  heroicInspiration: true,
};
const note = {
  id: 'n1',
  kind: 'note',
  author_id: 'dm',
  created_at: '2026-11-28T21:30:00-03:00',
  visibility: 'all',
  payload: { text: 'La guardia se reúne junto al portón.' },
};
const party = {
  campaign: { id: ID, code: 'CRIPTA', name: 'La fortaleza del río', dm_id: 'dm', settings: {} },
  characters: [{ id: 'c1', owner_id: 'player', name: fixture.name, data: fixture }],
  members: [{ user_id: 'player', display_name: 'Sofía' }],
  combatants: [],
  secrets: [],
  loot: [],
  homebrew: [],
};
const generated = generate('castle', { seed: 42, cols: 32, rows: 20 });
const board = {
  board: { campaign_id: ID, map_id: 'map' },
  maps: [
    {
      id: 'map',
      name: 'Patio de la fortaleza',
      sort: 0,
      grid: { cols: generated.cols, rows: generated.rows },
      terrain: { cells: generated.terrain, props: generated.props, walls: [] },
      fog: { on: false },
    },
  ],
  tokens: [
    { id: 'hero', map_id: 'map', kind: 'pc', character_id: 'c1', name: fixture.name, x: 14, y: 9 },
    { id: 'foe', map_id: 'map', kind: 'monster', name: 'Trasgo', label: 'T', x: 17, y: 10, stage: 'placed' },
  ],
};

async function campaignContext(browser, viewport, baseline) {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block', reducedMotion: 'reduce' });
  if (baseline) {
    await context.route(/\.(?:html|js|css)$/, route => {
      const file = new URL(route.request().url()).pathname.slice(1);
      const body = baseline.get(file);
      if (!body) return route.fallback();
      const contentType = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css' };
      return route.fulfill({ body, contentType: contentType[path.extname(file)] + ';charset=utf-8' });
    });
  }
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
          enabled: true, user: async () => ({ id: 'dm' }), hasSession: () => false,
          party: async () => structuredClone(${JSON.stringify(party)}),
          board: async () => structuredClone(${JSON.stringify(board)}),
          events: async () => structuredClone(${JSON.stringify([note])}),
          subscribe: async () => () => {}, subscribeBoard: async () => ({ send() {}, close() {} }),
          preparedEncounters: async () => [], spellZones: async () => [], hiddenTurnsReady: async () => true,
          addTokens: async () => [],
        });`,
    }),
  );
  return context;
}

async function openPage(context, base, file, errors = []) {
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(file + ' · Estilo de la interfaz · ' + e.message));
  if (file === SHEET) {
    await page.goto(base + 'app.html');
    await page.evaluate(data => {
      const id = CharacterStorage.add(Rules.validate(data));
      localStorage.setItem('dnd-party-active-v1', id);
    }, fixture);
  }
  await page.goto(base + file);
  await ready(page, file);
  return page;
}

async function ready(page, file) {
  if (file === SHEET) await page.locator('#nav a[href="#combat"][aria-current="page"]').waitFor();
  if (file === DM) await page.locator('#dm-table-menu-trigger, .dm-menu summary').waitFor();
  if (file === BOARD) await page.waitForFunction(() => window.Board?._state().mapId === 'map');
}

function waitStyle(page, style) {
  return page.waitForFunction(value => document.documentElement.dataset.uiStyle === value, style);
}

async function regression(browser, base, check, errors) {
  const context = await campaignContext(browser, { width: 1440, height: 900 });
  try {
    const sheet = await openPage(context, base, SHEET, errors);
    const dm = await openPage(context, base, DM, errors);
    const board = await openPage(context, base, BOARD, errors);
    const pages = [sheet, dm, board];
    const switchAll = async style => {
      await Promise.all(pages.map(page => waitStyle(page, style)));
      return (await board.locator('.board-shell').getAttribute('data-hud-style')) === style;
    };
    const sheetMenu = sheet.getByRole('button', { name: 'Más opciones de la ficha' });
    const move = board.getByRole('button', { name: 'Mover', exact: true });
    const inspiration = dm.locator('[data-action=inspire]').first();
    const glyphs = /[★☆✓✗✦⚔⚠❚🔊🔇⚑🔒📌✚⛨❖✧🪽🌊♛🏹✉☾✸✺📚]|\p{Extended_Pictographic}|\uFE0F/u;
    const noEmoji = async () =>
      (await Promise.all(pages.map(page => page.locator('body').innerText()))).every(value => !glyphs.test(value));
    const variant = async style => {
      for (const icon of [sheetMenu, move, inspiration]) {
        if (await icon.locator(style === 'clean' ? '.ui-icon-pixel' : '.ui-icon-line').isVisible()) return false;
        if (!(await icon.locator(style === 'clean' ? '.ui-icon-line' : '.ui-icon-pixel').isVisible())) return false;
      }
      return true;
    };
    check('Interfaz: Pixelado por defecto en la ficha, el DM y el tablero', await switchAll('pixel'));
    check(
      'Interfaz: los tres muestran SVG pixelados y ningún emoji visible',
      (await variant('pixel')) && (await noEmoji()),
    );
    await sheetMenu.click();
    const sheetStyle = sheet.locator('#sheet-menu').getByLabel(STYLE);
    await sheetStyle.selectOption('clean');
    check('Interfaz: la ficha cambia a Limpio en las tres pestañas', await switchAll('clean'));
    await sheet.keyboard.press('Escape');
    check(
      'Interfaz: los tres cambian a SVG de línea y ningún emoji visible',
      (await variant('clean')) && (await noEmoji()),
    );

    await dm.getByRole('button', { name: 'Más', exact: true }).click();
    const dmStyle = dm.getByLabel(STYLE);
    await dmStyle.click();
    check('Interfaz: tocar el selector del DM conserva abierto el menú', await dmStyle.isVisible());
    await dmStyle.selectOption('pixel');
    check('Interfaz: el DM cambia a Pixelado en las tres pestañas', await switchAll('pixel'));
    await board.getByRole('button', { name: 'Editar mapa', exact: true }).click();
    await board.getByRole('button', { name: 'Ajustes del tablero', exact: true }).click();
    await board.getByLabel(STYLE).selectOption('clean');
    check(
      'Interfaz: Ajustes del tablero actualiza la preferencia del dispositivo y el menú del DM',
      (await switchAll('clean')) &&
        (await dmStyle.inputValue()) === 'clean' &&
        (await board.evaluate(key => localStorage.getItem(key), KEY)) === 'clean',
    );
    await Promise.all(pages.map(page => page.reload()));
    await Promise.all(pages.map((page, i) => ready(page, [SHEET, DM, BOARD][i])));
    check(
      'Interfaz: las tres pestañas conservan la preferencia al recargar',
      (await switchAll('clean')) && (await variant('clean')),
    );

    await sheetMenu.click();
    for (const style of ['clean', 'pixel']) {
      const sound = sheet.locator('[data-sound-toggle]');
      await sheet.evaluate(value => UIStyle.set(value), style);
      const enabled = (await sound.getAttribute('aria-pressed')) === 'true';
      await sound.click();
      check(
        'Interfaz: sonido accesible en ' + style,
        (await sound.getAttribute('aria-pressed')) === String(!enabled) &&
          (await sound
            .locator(
              '[data-icon=' + (enabled ? 'mute' : 'sound') + '] .ui-icon-' + (style === 'clean' ? 'line' : 'pixel'),
            )
            .isVisible()),
      );
      await sound.click();
    }
    await sheet.keyboard.press('Escape');

    await sheet.evaluate(() => {
      const sample = document.createElement('section');
      sample.className = 'ui-card';
      sample.innerHTML = `<div class="ui-pips" role="group" aria-label="Usos"><button type="button" class="ui-pip" aria-pressed="true" aria-label="Espacio 1"></button></div><button type="button" class="ui-button" aria-pressed="true">Fijar</button>`;
      document.querySelector('#main').prepend(sample);
      sample.addEventListener('change', () => (sample.dataset.changed = 'true'));
    });
    const pip = sheet.getByRole('button', { name: 'Espacio 1' });
    await pip.focus();
    await sheet.keyboard.press('Space');
    const spent = (await pip.getAttribute('aria-pressed')) === 'false';
    await sheet.keyboard.press('Enter');
    check(
      'Interfaz: un rombo se gasta y recupera con el teclado y emite change',
      spent &&
        (await pip.getAttribute('aria-pressed')) === 'true' &&
        (await sheet.locator('.ui-card[data-changed=true]').count()) === 1,
    );
    check(
      'Interfaz: un botón seleccionado en Pixelado usa texto oscuro sobre oro',
      await sheet.getByRole('button', { name: 'Fijar', exact: true }).evaluate(button => {
        const css = getComputedStyle(button);
        return css.color === 'rgb(18, 28, 29)' && css.backgroundColor === 'rgb(224, 190, 128)';
      }),
    );

    await sheet.evaluate(() => {
      window.print = () => {};
      state.inventory[0].magic = { attuned: true };
      PrintSheet.open();
    });
    await sheet.emulateMedia({ media: 'print' });
    for (const style of ['clean', 'pixel']) {
      await sheet.evaluate(value => UIStyle.set(value), style);
      const icon = sheet.locator('#print-sheet [data-icon=favorite]').first();
      const svg = icon.locator(style === 'clean' ? '.ui-icon-line' : '.ui-icon-pixel');
      check(
        'Interfaz: la ficha impresa conserva el icono negro en ' + style,
        (await svg.isVisible()) && (await svg.evaluate(el => getComputedStyle(el).color)) === 'rgb(0, 0, 0)',
      );
    }

    for (const file of ['compendium.html', 'recover.html']) {
      const page = await openPage(context, base, file, errors);
      check(
        'Interfaz: ' + file + ' aplica la preferencia compartida',
        (await page.locator('html').getAttribute('data-ui-style')) === 'pixel',
      );
    }
  } finally {
    await context.close();
  }
}

async function capture(page, locator) {
  await page.evaluate(() => document.fonts.ready.then(() => {}));
  if (!locator) await page.evaluate(() => scrollTo({ top: 0, left: 0, behavior: 'instant' }));
  return (await (locator || page).screenshot({ animations: 'disabled' })).toString('base64');
}

async function montage(browser, file, groups) {
  const page = await browser.newPage({ viewport: { width: 2920, height: 900 } });
  try {
    await page.setContent(
      `<!doctype html><html lang="es-AR"><style>body{margin:0;padding:12px;background:#0a1317;color:#efeadb;font:16px system-ui}h2,figcaption{margin:0 0 8px;color:#e0be80}section{display:flex;width:max-content;gap:12px;margin-bottom:20px}figure{margin:0}img{display:block}</style></html>`,
    );
    await page.evaluate(rows => {
      for (const { title, frames } of rows) {
        const h = document.createElement('h2');
        h.textContent = title;
        const section = document.createElement('section');
        for (const [label, data] of frames) {
          const figure = document.createElement('figure');
          const caption = document.createElement('figcaption');
          caption.textContent = label;
          const img = new Image();
          img.src = 'data:image/png;base64,' + data;
          figure.append(caption, img);
          section.append(figure);
        }
        document.body.append(h, section);
      }
    }, groups);
    await page.evaluate(() => Promise.all([...document.images].map(img => img.decode())));
    const size = await page.evaluate(() => ({
      width: Math.max(...[...document.querySelectorAll('section')].map(row => row.scrollWidth)) + 24,
      height: Math.ceil(document.body.getBoundingClientRect().height),
    }));
    await page.setViewportSize(size);
    await page.screenshot({ path: path.join(OUT, file) });
  } finally {
    await page.close();
  }
}

function baselineFiles() {
  const git = args => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  return new Map(
    git(['diff', '--name-only', '--diff-filter=M', 'main', '--'])
      .trim()
      .split(/\r?\n/)
      .filter(file => /\.(?:html|js|css)$/.test(file))
      .map(file => [file, git(['show', 'main:' + file])]),
  );
}

async function evidence(browser, base) {
  fs.mkdirSync(OUT, { recursive: true });
  const groups = { sheet: [], dm: [], board: [] };
  const comparison = [
    { title: 'Ficha · Biblioteca y sonido', frames: [] },
    { title: 'DM · Inspiración', frames: [] },
    { title: 'DM · Mensaje en el registro', frames: [] },
  ];
  const errors = [];
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const context = await campaignContext(browser, { width, height });
    try {
      const sheet = await openPage(context, base, SHEET, errors);
      const dm = await openPage(context, base, DM, errors);
      const board = await openPage(context, base, BOARD, errors);
      for (const frames of Object.values(groups)) frames.push({ title: width + ' × ' + height, frames: [] });
      for (const [style, label] of styles) {
        await sheet.evaluate(value => UIStyle.set(value), style);
        for (const [name, page] of Object.entries({ sheet, dm, board })) {
          await waitStyle(page, style);
          groups[name].at(-1).frames.push([label, await capture(page)]);
        }
        if (width === 1440) {
          comparison[0].frames.push([label, await capture(sheet, sheet.locator('.top-actions'))]);
          comparison[1].frames.push([label, await capture(dm, dm.locator('.dm-roster-row .ui-action-tools').first())]);
          comparison[2].frames.push([label, await capture(dm, dm.locator('.dm-feed-list li').first())]);
        }
      }
    } finally {
      await context.close();
    }
  }
  for (const [name, frames] of Object.entries(groups)) await montage(browser, name + '.png', frames);
  const main = await campaignContext(browser, { width: 1440, height: 900 }, baselineFiles());
  try {
    const sheet = await openPage(main, base, SHEET, errors);
    const dm = await openPage(main, base, DM, errors);
    comparison[0].frames.unshift(['Antes · main', await capture(sheet, sheet.locator('.top-actions'))]);
    comparison[1].frames.unshift(['Antes · main', await capture(dm, dm.locator('.party-actions').first())]);
    comparison[2].frames.unshift(['Antes · main', await capture(dm, dm.locator('.log-item').first())]);
  } finally {
    await main.close();
  }
  await montage(browser, 'emoji-before-after.png', comparison);
  const icons = await browser.newPage({ viewport: { width: 980, height: 1080 } });
  try {
    const gallery = styles
      .map(
        ([variant, label]) =>
          `<section data-ui-style="${variant}"><h2>${label}</h2><ul>${UIIcons.names.map(name => `<li>${UIIcons.html(name)} ${name}</li>`).join('')}</ul></section>`,
      )
      .join('');
    await icons.setContent(`<!doctype html><html lang="es-AR"><head><link rel="stylesheet" href="${base}theme.css"><style>
      body{margin:0;padding:20px;background:#0a1317;color:#efeadb;font:15px system-ui}
      h1{margin:0 0 14px}h2{color:#e0be80}main{display:grid;grid-template-columns:1fr 1fr;gap:20px}
      ul{margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:0 10px;list-style:none}
      li{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #9ac6c829}
      .ui-icon{--ui-icon-size:24px;color:#e0be80}
    </style></head><body><h1>Iconos compartidos</h1><main>${gallery}</main></body></html>`);
    await icons.screenshot({ path: path.join(OUT, 'icons.png'), fullPage: true });
  } finally {
    await icons.close();
  }
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Capturas guardadas en ' + OUT);
}

module.exports = regression;
if (require.main === module) {
  const { serve } = require('./browser-regressions');
  const { chromium } = require('playwright');
  (async () => {
    const server = await serve();
    let browser;
    try {
      browser = await chromium.launch();
      await evidence(browser, `http://127.0.0.1:${server.address().port}/`);
    } finally {
      await browser?.close();
      server.close();
    }
  })().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
