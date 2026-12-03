// Ejercita la ficha real y genera .tmp-test/sheet/sheet.png con `node tools/browser-sheet.js`.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { serve } = require('./browser-regressions');
const wizard = require('../test/fixtures/wizard-3.json');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '.tmp-test', 'sheet');
const desktop = { width: 1440, height: 900 };
const tablet = { width: 1024, height: 768 };
const phone = { width: 390, height: 844 };
const lyra = {
  ...wizard,
  name: 'Lyra',
  hp: 11,
  temp: 3,
  concentration: 'detectmagic',
  heroicInspiration: true,
  known: ['fire-bolt', 'magic-missile', 'thunderwave', 'shield', 'misty-step', 'detectmagic'],
  prepared: ['magic-missile', 'thunderwave', 'shield', 'misty-step', 'detectmagic'],
  slotsSpent: [1, 0, 0, 0, 0, 0, 0, 0, 0],
  hdSpent: 1,
};
const character = (name, classId, data = {}) => ({
  ...wizard,
  name,
  classId,
  classSubclass: '',
  abilities: { ...wizard.abilities, cha: 16, wis: 16 },
  ...data,
});
const warlock = character('Nerea', 'warlock', {
  classSubclass: 'warlock-the-fiend',
  known: ['eldritch-blast', 'armor-of-agathys'],
  slotsSpent: [0, 1, 0, 0, 0, 0, 0, 0, 0],
});
const monk = character('Kai', 'monk');
const druid = character('Iara', 'druid', { classSubclass: 'druid-circle-of-the-moon' });
const bard = character('Bram', 'bard', { known: ['mockery'] });
const wolf = {
  id: 'wolf',
  name: 'Lobo',
  type: 'bestia',
  ac: 13,
  hp: 11,
  cr: 0.25,
  speed: '40 ft.',
  ab: [12, 15, 12, 3, 12, 6],
  actions: [{ n: 'Mordisco', atk: 4, dmg: [['2d4+2', 'perforante']] }],
};

async function openSheet(
  browser,
  base,
  { data = lyra, style = 'clean', viewport = desktop, wild = false, table = false, baseline, active = false } = {},
) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce', serviceWorkers: 'block' });
  context.setDefaultTimeout(10000);
  if (baseline) {
    await context.route('**/*', route => {
      const name = new URL(route.request().url()).pathname.slice(1);
      const body = baseline.get(name);
      const contentType = {
        '.html': 'text/html; charset=utf-8',
        '.js': 'text/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
      }[path.extname(name)];
      return body && contentType ? route.fulfill({ contentType, body }) : route.fallback();
    });
  }
  await context.route('**/config.js', route =>
    route.fulfill({ contentType: 'text/javascript', body: 'window.CLOUD_CONFIG = {};' }),
  );
  const page = await context.newPage();
  await page.goto(base + 'app.html');
  await page.evaluate(
    ({ data, style, beast, table, active }) => {
      UIStyle.set(style);
      const character = Rules.validate(structuredClone(data));
      if (beast) Companions.transform(character, beast);
      if (active) Combat.start(character);
      const id = CharacterStorage.add(character);
      localStorage.setItem('dnd-party-active-v1', id);
      if (table) Cloud.setLink(CharacterStorage.activeKey(), { campaignId: 'sheet-table', characterId: id });
    },
    { data, style, beast: wild ? wolf : null, table, active },
  );
  await page.goto(base + 'app.html?abrir#combat');
  await page.locator(baseline ? '.battle-metrics, .cc-stats, .sheet-hp' : '.sheet-hp').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function regressions(browser, base, check, errors) {
  const focus = {
    id: 'test-wand',
    name: 'Vara de prueba',
    qty: 1,
    weight: 1,
    category: 'Equipo',
    location: 'Con el personaje',
    notes: '',
    magic: { attune: false, attuned: false, charges: { max: 4, spent: 0, regain: '1' } },
  };
  const page = await openSheet(browser, base, { data: { ...lyra, inventory: [...lyra.inventory, focus] } });
  const watch = page => page.on('pageerror', e => errors.push(`Ficha: ${e.message}`));
  watch(page);
  const nav = page.getByRole('navigation', { name: 'Secciones de la ficha' });
  const groups = await nav
    .getByRole('group')
    .evaluateAll(els =>
      els.map(el => [el.querySelector('small').textContent, ...[...el.querySelectorAll('a')].map(a => a.hash)]),
    );
  check(
    'Ficha: las ocho secciones están agrupadas como En la mesa y Tu personaje',
    JSON.stringify(groups) ===
      JSON.stringify([
        ['En la mesa', '#combat', '#spells', '#gear', '#table'],
        ['Tu personaje', '#character', '#traits', '#class', '#journal'],
      ]),
  );
  const journal = nav.getByRole('link', { name: 'Diario' });
  await journal.press('Enter');
  await page.waitForURL(/#journal$/);
  await nav.locator('[href="#journal"][aria-current="page"]').waitFor();
  check(
    'Ficha: el teclado abre #journal, conserva el foco y marca la sección',
    (await journal.getAttribute('aria-current')) === 'page' &&
      (await journal.evaluate(el => el === document.activeElement)) &&
      (await page.locator('#journal-notes').isVisible()),
  );
  await page.goBack();
  await page.locator('.sheet-hp').waitFor();
  check(
    'Ficha: volver en el navegador restaura #combat',
    (await nav.getByRole('link', { name: 'Combate' }).getAttribute('aria-current')) === 'page',
  );
  const turn = page.locator('.sheet-turn');
  const phase = page.locator('.sheet-phase');
  const filters = page.getByRole('group', { name: 'Filtrar acciones' });
  const list = page.getByRole('list', { name: 'Acciones de combate', exact: true });
  const common = page.getByRole('list', { name: 'Acciones comunes', exact: true });
  const popup = page.locator('#sheet-combat-popover:popover-open');
  const dialog = page.locator('#modal[open]');
  const snapshot = () =>
    page.evaluate(() => ({
      hp: state.hp,
      temp: state.temp,
      slots: state.slotsSpent,
      charges: state.inventory.find(item => item.id === 'test-wand').magic.charges.spent,
      arcane: Classes.spent(
        state,
        Classes.resources(state).find(r => r.id === 'arcane-recovery'),
      ),
      c: Combat.data(state),
      death: state.death,
    }));
  check(
    'Combate: una sola barra registra Acción, Adicional y Reacción',
    (await turn.count()) === 1 &&
      (await turn.locator('[data-tab]').allTextContents()).map(x => x.trim()).join('|') ===
        'AcciónLibre|AdicionalLibre|ReacciónLibre',
  );
  await list.locator('[data-action="attack-open"][data-id="initial-d75f99"][data-mode="action"]').click();
  await dialog.getByText('Uso mis propios dados', { exact: true }).click();
  await dialog.getByLabel('Mi d20').fill('12');
  await dialog.getByRole('button', { name: 'Tirar ataque', exact: true }).click();
  await dialog.getByLabel('Suma de mis dados de daño').fill('4');
  await dialog.getByRole('button', { name: 'Tirar daño', exact: true }).click();
  await dialog.locator('#attack-log').getByText(/Daño/).waitFor();
  check(
    'Combate: Atacar permite tirar e ingresar daño con el arma',
    (await dialog.locator('#attack-log').innerText()).includes('4 -1 = 3'),
  );
  await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await turn.getByRole('button', { name: 'Iniciar turno' }).click();
  check(
    'Combate: iniciar turno actualiza Combat y el indicador del turno',
    (await snapshot()).c.onTurn && (await phase.innerText()).includes('Tu turno · 1'),
  );
  const counts = [];
  for (const kind of ['action', 'bonus', 'reaction']) {
    const chip = filters.locator(`[data-tab="${kind}"]`);
    await chip.click();
    const n = Number((await chip.locator('.ui-count').textContent()).match(/\d+/)[0]);
    counts.push(
      (await chip.getAttribute('aria-pressed')) === 'true' &&
        (await turn.locator(`[data-tab="${kind}"]`).getAttribute('aria-pressed')) === 'true' &&
        n ===
          (await list.locator('.ui-action-row').count()) +
            (kind === 'action' ? await page.locator('.sheet-common .ui-action-row').count() : 0),
    );
  }
  check(
    'Combate: los filtros y la barra seleccionan la misma lista y muestran el recuento real',
    counts.every(Boolean),
  );
  await list.getByRole('button', { name: 'Regla de Ataque de oportunidad' }).click();
  check('Combate: el botón ? abre la regla de la fila', /Destrabarse lo evita/.test(await popup.innerText()));
  await page.keyboard.press('Escape');
  await turn.getByRole('button', { name: 'Acción Libre', exact: true }).click();
  await list.getByRole('button', { name: 'Regla de Descarga de fuego' }).click();
  check(
    'Combate: la regla de un conjuro conserva el ataque, los datos y Solo tirar',
    /1d10/.test(await popup.innerText()) && (await popup.getByRole('button', { name: 'Solo tirar' }).isVisible()),
  );
  await page.keyboard.press('Escape');
  await list.getByRole('button', { name: 'Favorito: Descarga de fuego', exact: true }).click();
  await page.getByText('Opciones de combate', { exact: true }).click();
  await page.getByRole('button', { name: 'Vista compacta', exact: true }).click();
  const compactFilters = page.locator('.sheet-spell-filters');
  await compactFilters.locator('summary').click();
  const visibleSpells = () => list.locator('[data-action="spell-fav"]').count();
  const onlyFavorites = await visibleSpells();
  await compactFilters.getByRole('button', { name: 'Todos los conjuros', exact: true }).click();
  check(
    'Combate: la vista compacta guarda la preferencia y alterna favoritos y todos los conjuros',
    onlyFavorites === 1 &&
      (await visibleSpells()) > 1 &&
      (await page.evaluate(() => localStorage.getItem('dnd-combat-compact'))) === '1',
  );
  await compactFilters.locator('summary').click();
  await page.locator('.sheet-common > summary').click();
  await common.getByRole('button', { name: 'Regla de Esquivar' }).click();
  check('Combate: las acciones comunes conservan sus reglas', /desventaja/.test(await popup.innerText()));
  await page.keyboard.press('Escape');
  await common.locator('[data-id="dodge"][data-action="combat-option"]').click();
  await dialog.getByRole('button', { name: 'Registrar uso' }).click();
  check(
    'Combate: registrar Esquivar marca la acción usada y conserva el motivo',
    (await snapshot()).c.action === 'Esquivar' &&
      (await turn.locator('[data-tab="action"]').innerText()).includes('Usada') &&
      (await common.innerText()).includes('Ya usaste tu acción'),
  );
  await turn.getByRole('button', { name: 'Terminar turno' }).click();
  check(
    'Combate: terminar el turno deja accesibles las reacciones',
    !(await snapshot()).c.onTurn &&
      (await turn.locator('[data-tab="reaction"]').getAttribute('aria-pressed')) === 'true',
  );

  for (const [selector, read, label] of [
    ['.ui-pip[data-type="slot"][data-index="0"]', s => s.slots[0], 'espacio de conjuro'],
    ['.ui-pip[data-id="arcane-recovery"]', s => s.arcane, 'recurso de clase'],
  ]) {
    const pips = page.locator(selector);
    const initial = read(await snapshot());
    await pips.and(page.locator('[aria-pressed="true"]')).first().click();
    const spent = read(await snapshot());
    await pips.and(page.locator('[aria-pressed="false"]')).first().click();
    check(
      `Combate: los pips gastan y recuperan un ${label}`,
      spent === initial + 1 && read(await snapshot()) === initial,
    );
  }
  const charges = page.locator('.ui-pip[data-id="test-wand"]');
  await charges.last().click();
  const spentCharge = (await snapshot()).charges;
  await charges.first().click();
  check(
    'Combate: los pips de un objeto ajustan una carga por toque',
    spentCharge === 1 && (await snapshot()).charges === 0,
  );
  const hp = page.locator('.sheet-hp');
  await hp.click();
  await dialog.getByLabel('Cantidad').fill('5');
  await dialog.getByRole('button', { name: 'Aplicar PG' }).click();
  let saved = await snapshot();
  check(
    'Combate: el diálogo descuenta primero los PG temporales',
    saved.temp === 0 && saved.hp === 9 && (await dialog.count()) === 0,
  );
  await page.locator('[data-action="combat-focus"]').click();
  await dialog.getByRole('button', { name: 'Tirar salvación' }).click();
  check(
    'Combate: el daño abre la tirada de concentración pendiente con CD 10',
    saved.c.checks[0] === 10 && /Salvación de concentración · CD 10/.test(await dialog.innerText()),
  );
  await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await hp.click();
  await dialog.getByRole('radio', { name: 'Curación' }).check();
  await dialog.getByLabel('Cantidad').fill('2');
  await dialog.getByRole('button', { name: 'Aplicar PG' }).click();
  check('Combate: el diálogo registra curación', (await snapshot()).hp === 11);
  await hp.click();
  await dialog.getByLabel('Cantidad').fill('11');
  await dialog.getByRole('button', { name: 'Aplicar PG' }).click();
  await page.getByRole('button', { name: 'Tirar salvación de muerte' }).click();
  check(
    'Combate: a 0 PG se puede tirar salvación de muerte',
    (await snapshot()).hp === 0 && /Salvación de muerte/i.test(await dialog.innerText()),
  );
  await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.locator('[data-action="death"][data-kind="success"]').click();
  check('Combate: a 0 PG se puede registrar una salvación manual', (await snapshot()).death.success === 1);
  await page.getByRole('button', { name: 'Deshacer último cambio' }).click();
  check('Ficha: Deshacer en la barra revierte el último cambio', (await snapshot()).death.success === 0);

  await page.getByRole('button', { name: 'Pruebas y salvaciones' }).click();
  check(
    'Combate: Tiradas abre el selector de pruebas y salvaciones',
    (await dialog.getByText('Salvaciones', { exact: true }).isVisible()) &&
      (await dialog.locator('[data-action="board-check-roll"]').count()) > 10,
  );
  await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByRole('button', { name: 'Condiciones', exact: true }).click();
  await dialog.getByRole('button', { name: 'Envenenado', exact: true }).click();
  await dialog.getByRole('button', { name: 'Agotamiento 1', exact: true }).click();
  check(
    'Combate: Condiciones y Agotamiento se actualizan como chips',
    (await page.getByRole('button', { name: 'Quitar Envenenado' }).isVisible()) &&
      (await page.locator('.sheet-context').getByRole('button', { name: 'Agotamiento 1' }).isVisible()),
  );
  await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();

  const openMenu = page.getByRole('button', { name: 'Más opciones de la ficha' });
  const menu = page.locator('#sheet-menu:popover-open');
  await openMenu.click();
  const library = await menu.getByRole('link', { name: 'Biblioteca' }).getAttribute('href');
  const sound = menu.locator('[data-sound-toggle]');
  const previousSound = await sound.getAttribute('aria-pressed');
  await sound.click();
  const changedSound = (await sound.getAttribute('aria-pressed')) !== previousSound;
  await sound.click();
  await menu.getByLabel('Estilo de la interfaz').selectOption('pixel');
  const styleChanged = (await page.locator('html').getAttribute('data-ui-style')) === 'pixel';
  const downloaded = page.waitForEvent('download');
  await menu.getByRole('button', { name: 'Exportar copia' }).click();
  const exportFile = await downloaded;
  await openMenu.click();
  await menu.getByRole('button', { name: 'Personajes' }).click();
  const charactersOpened = await dialog.getByText('Personajes de este dispositivo', { exact: true }).isVisible();
  await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await openMenu.click();
  await Promise.all([page.waitForURL(/compendium\.html$/), menu.getByRole('link', { name: 'Biblioteca' }).click()]);
  check(
    'Ficha: el menú abre Personajes y Biblioteca, conmuta Sonido y Estilo y exporta una copia',
    charactersOpened &&
      library === './compendium.html' &&
      changedSound &&
      styleChanged &&
      /^lyra-.*\.json$/.test(exportFile.suggestedFilename()),
  );
  await page.context().close();

  for (const [data, options, label, resource] of [
    [warlock, {}, 'brujo', 'Pacto mágico'],
    [monk, {}, 'monje', 'Puntos de ki'],
    [druid, { wild: true }, 'druida en forma salvaje', 'Forma salvaje'],
    [bard, {}, 'bardo', 'Inspiración bárdica'],
  ]) {
    const profile = await openSheet(browser, base, { data, ...options });
    watch(profile);
    const row = profile.locator('.sheet-resource').filter({ hasText: resource });
    check(
      `Combate: ${label} muestra su reserva e indicadores`,
      (await row.locator('.ui-pip').count()) > 0 &&
        (data !== druid ||
          ((await profile
            .locator('.sheet-hp')
            .getByText(/PG bestia/)
            .isVisible()) &&
            (await profile.locator('.wild-shape').getByText('Lobo', { exact: true }).isVisible()))) &&
        (data !== monk || (await profile.locator('.sheet-medals .ui-medal').count()) === 4),
    );
    await profile.context().close();
  }

  const responsive = await openSheet(browser, base, { table: true });
  watch(responsive);
  check(
    'Ficha: Tablero se muestra cuando la ficha está vinculada a una mesa',
    await responsive.getByRole('button', { name: 'Tablero', exact: true }).isVisible(),
  );
  for (const style of ['clean', 'pixel']) {
    await responsive.evaluate(style => UIStyle.set(style), style);
    for (const viewport of [desktop, tablet, phone]) {
      await responsive.setViewportSize(viewport);
      await responsive.reload();
      await responsive.locator('.sheet-turn').waitFor();
      const dimensions = await responsive.evaluate(() => {
        const a = document.querySelector('#nav a[aria-current="page"]');
        const b = document.querySelector('.sheet-filters button[aria-pressed="true"]');
        const turn = document.querySelector('.sheet-turn');
        const nav = document.querySelector('#nav');
        const targets = [
          ...document.querySelectorAll('.sheet-masthead button, #nav a, .sheet-combat button, .sheet-combat summary'),
        ].filter(el => el.getClientRects().length);
        return {
          width: document.documentElement.scrollWidth,
          nav: getComputedStyle(nav).position,
          turnBottom: turn.getBoundingClientRect().bottom,
          navTop: nav.getBoundingClientRect().top,
          minTarget: Math.min(...targets.map(el => Math.min(el.offsetWidth, el.offsetHeight))),
          selected: getComputedStyle(a).color,
          selectedChip: getComputedStyle(b).color,
        };
      });
      check(
        `Ficha: ${style === 'clean' ? 'Limpio' : 'Pixelado'} sin desborde a ${viewport.width} × ${viewport.height}`,
        dimensions.width === viewport.width &&
          (viewport !== phone ||
            (dimensions.nav === 'fixed' && dimensions.turnBottom === dimensions.navTop && dimensions.minTarget >= 40)),
        JSON.stringify(dimensions),
      );
      if (style === 'pixel')
        check(
          `Ficha: Pixelado usa texto oscuro al seleccionar a ${viewport.width}px`,
          dimensions.selected === 'rgb(18, 28, 29)' && dimensions.selectedChip === dimensions.selected,
        );
      // The "?" rule popover of a row at the right edge must stay wide and on screen (it was squeezed on phones).
      await responsive
        .locator('.sheet-combat')
        .getByRole('button', { name: /^Regla de / })
        .last()
        .click();
      const pop = await responsive.evaluate(() => {
        const r = document.querySelector('#sheet-combat-popover:popover-open')?.getBoundingClientRect();
        return r && { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width };
      });
      check(
        `Ficha: la regla «?» queda ancha y dentro de la pantalla a ${viewport.width} × ${viewport.height} (${style})`,
        pop &&
          pop.left >= -1 &&
          pop.right <= viewport.width + 1 &&
          pop.top >= -1 &&
          pop.bottom <= viewport.height + 1 &&
          pop.width >= Math.min(300, viewport.width - 24) &&
          (viewport !== phone || (pop.width >= viewport.width - 1 && Math.abs(pop.bottom - viewport.height) <= 1)),
        JSON.stringify(pop),
      );
      await responsive.keyboard.press('Escape');
    }
  }
  await responsive.context().close();
}

function baselineFiles() {
  const git = (...args) => execFileSync('git', args, { cwd: ROOT });
  const revision = git('rev-parse', 'main').toString().trim();
  const paths = git('diff', '--name-only', revision).toString().trim().split(/\r?\n/);
  const names = new Set(['app.html', 'app.js', 'combat-ui.js', ...paths]);
  const files = new Map();
  for (const name of names) {
    if (!/\.(html|js|css)$/.test(name) || name.startsWith('tools/') || name.startsWith('test/')) continue;
    if (git('ls-tree', '--name-only', revision, '--', name).length) files.set(name, git('show', `${revision}:${name}`));
  }
  return { revision, files };
}

async function evidence(browser, base) {
  fs.mkdirSync(OUT, { recursive: true });
  const frames = new Map();
  const capture = async (key, options, menu = false) => {
    const page = await openSheet(browser, base, options);
    if (menu) await page.getByRole('button', { name: 'Más opciones de la ficha' }).click();
    frames.set(key, await page.screenshot({ path: path.join(OUT, key + '.png'), animations: 'disabled' }));
    await page.context().close();
  };
  const baseline = baselineFiles();
  const session = { table: true, active: true };
  for (const [size, viewport] of [
    ['escritorio', desktop],
    ['celular', phone],
  ]) {
    await capture('main-' + size, { ...session, viewport, baseline: baseline.files });
    for (const style of ['clean', 'pixel']) await capture(`lyra-${style}-${size}`, { ...session, viewport, style });
  }
  await capture('brujo', { ...session, data: warlock });
  await capture('druida-forma-salvaje', { ...session, data: druid, wild: true, style: 'pixel' });
  await capture('menu', { ...session, viewport: phone, style: 'pixel' }, true);
  const shot = (key, title) =>
    `<figure><figcaption>${title}</figcaption><img src="data:image/png;base64,${frames.get(key).toString('base64')}" /></figure>`;
  const page = await browser.newPage({ viewport: { width: 1660, height: 900 } });
  await page.setContent(`<!doctype html><html lang="es-AR"><style>
    body{margin:28px;background:#0a1317;color:#efeadb;font:18px system-ui} h1{font:650 40px Georgia;margin:0} h2{font:650 26px Georgia;margin:24px 0 10px}
    p,figcaption{color:#c2d2d5} .row{display:flex;gap:12px;align-items:start} figure{flex:1;min-width:0;margin:0} figcaption{margin:0 0 6px} img{display:block;width:100%;border:1px solid #34474e;box-sizing:border-box} .phones figure{flex:0 1 390px}
  </style><h1>Ficha de personaje · Combate</h1><p>Antes y después · main ${baseline.revision.slice(0, 12)} · Lyra, maga de nivel 3</p>
  <h2>Escritorio · 1440 × 900</h2><div class="row">${shot('main-escritorio', 'Antes · main')}${shot('lyra-clean-escritorio', 'Después · Limpio')}${shot('lyra-pixel-escritorio', 'Después · Pixelado')}</div>
  <h2>Celular · 390 × 844</h2><div class="row phones">${shot('main-celular', 'Antes · main')}${shot('lyra-clean-celular', 'Después · Limpio')}${shot('lyra-pixel-celular', 'Después · Pixelado')}${shot('menu', 'Más opciones · Pixelado')}</div>
  <h2>Pacto mágico y forma salvaje</h2><div class="row">${shot('brujo', 'Brujo · Limpio')}${shot('druida-forma-salvaje', 'Druida · Pixelado')}</div></html>`);
  await page.screenshot({ path: path.join(OUT, 'sheet.png'), fullPage: true });
  await page.close();
  console.log(path.join(OUT, 'sheet.png'));
}

async function main() {
  const { chromium } = require('playwright');
  const server = await serve();
  const browser = await chromium.launch();
  const base = `http://127.0.0.1:${server.address().port}/`;
  try {
    if (process.argv.includes('--check')) {
      const errors = [];
      let passed = 0;
      let failed = 0;
      await regressions(
        browser,
        base,
        (name, ok, detail) => {
          console.log(`${ok ? 'ok' : 'FALLA'} ${name}${!ok && detail ? ' — ' + detail : ''}`);
          if (ok) passed++;
          else failed++;
        },
        errors,
      );
      console.log(`${passed} de ${passed + failed} recorridos bien.`);
      if (errors.length) console.error(errors.join('\n'));
      if (failed || errors.length) process.exitCode = 1;
    } else await evidence(browser, base);
  } finally {
    await browser.close();
    server.close();
  }
}

module.exports = { regressions, openSheet, baselineFiles };
if (require.main === module) main();
