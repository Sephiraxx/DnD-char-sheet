const fs = require('node:fs');
const path = require('node:path');
const fixture = require('../test/fixtures/wizard-3.json');

const tables = [
  { id: 'salmuera', name: 'Las campanas de Salmuera', code: 'SAL7MA' },
  { id: 'niebla', name: 'La ruta de la niebla', code: 'NIE4LA' },
  { id: 'puente', name: 'Guardia del Puente Viejo', code: 'PVE2JO' },
];
const summaries = [
  { players: 5, lastSession: '2026-11-28T19:00:00Z', sources: ['PHB', 'XGE', 'TCE'] },
  { players: 4, lastSession: '2026-11-14T19:00:00Z', sources: ['PHB', 'XGE'] },
  { players: 3, lastSession: null, sources: ['PHB'] },
];
const books = [
  { id: 'puerto', title: 'Puerto Viejo · Mapas y notas del DM', owner_id: 'dm', counts: { spell: 1 } },
  {
    id: 'salmuera-libro',
    title: 'Las campanas de Salmuera · Guía de la mesa',
    owner_id: 'dm',
    shared_with: 'salmuera',
    counts: { item: 4, feature: 2 },
  },
  {
    id: 'tiradas',
    title: 'Referencia de tiradas · D&D 5e',
    owner_id: 'friend',
    shared_with: 'salmuera',
    counts: { feat: 2 },
  },
];
const recoveryHash = '#type=recovery&access_token=fixture-token';
const recoveryRequests = {
  email: 'martina@ejemplo.com',
  password: 'contraseña de prueba',
  error: 'No se pudo cambiar la contraseña de prueba.',
};

async function makePage(browser, { style, viewport, profile = 'data', root, errors = [] }) {
  const hasData = profile === 'data';
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12_000);
  page.on('pageerror', e => errors.push(`App restante (${style}, ${viewport.width}, ${profile}): ${e.message}`));
  await page.addInitScript(
    ({ style, tables, summaries, hasData }) => {
      localStorage.setItem('dnd-ui-style', style);
      if (hasData) {
        localStorage.setItem('dnd-cloud-dm-v1', JSON.stringify(tables));
        tables.forEach((table, i) =>
          localStorage.setItem('dnd-cloud-dm-v1-summary-' + table.id, JSON.stringify(summaries[i])),
        );
        localStorage.setItem('dnd-library-pdf-size-puerto', String(8.1 * 1024 ** 2));
        localStorage.setItem('dnd-library-pdf-size-salmuera-libro', String(2.4 * 1024 ** 2));
      }
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async text => {
            window.copied = text;
          },
        },
      });
    },
    { style, tables, summaries, hasData },
  );
  await page.route('**/config.js', route =>
    route.fulfill({
      contentType: 'application/javascript',
      body: route.request().frame().url().includes('/recover.html')
        ? 'window.CLOUD_CONFIG = { url: "https://fixture.invalid", key: "fixture-key" };'
        : 'window.CLOUD_CONFIG = {};',
    }),
  );
  const cloud = fs.readFileSync(path.join(root, 'cloud.js'), 'utf8');
  await page.route('**/cloud.js', route =>
    route.fulfill({
      contentType: 'application/javascript',
      body:
        cloud +
        `
    (() => {
      const tables = ${JSON.stringify(tables)};
      const user = { id: 'dm', email: ${hasData ? JSON.stringify(recoveryRequests.email) : 'null'}, is_anonymous: ${!hasData} };
      const party = {
        viewerIsDM: true,
        members: Array.from({length: 5}, (_, i) => ({user_id: 'p' + i, role: 'player', display_name: 'Jugador ' + (i + 1)})),
        characters: [], enemyNpcs: [], combatants: [], secrets: [], encounter: null,
      };
      const settings = {
        sources: ['PHB', 'XGE', 'TCE'],
        log: [{n: 1, start: '2026-11-28T19:00:00Z', end: '2026-11-28T21:00:00Z', minutes: 120}],
      };
      Object.assign(Cloud, {
        enabled: true,
        hasSession: () => false,
        currentUser: async () => user,
        user: async () => user,
        myDmTables: async () => [],
        myCharacters: async () => [],
        backups: async () => ${hasData ? '[{ local_id: "bruma", name: "Bruma del Sur", updated_at: "2026-11-28T19:00:00Z" }]' : '[]'},
        requestPasswordReset: async email => { window.resetEmail = email; },
        party: async id => ({
          ...party, campaign: { ...(window.createdTable || tables.find(table => table.id === id)), dm_id: 'dm', settings },
        }),
        events: async () => [],
        subscribe: async () => () => {},
        board: async () => ({ board: null, maps: [], tokens: [] }),
        applyUnloadedEnemyDamage: async () => false,
        preparedEncounters: async () => [],
        libraryBooks: async () => ${JSON.stringify(hasData ? books : [])},
        libraryEntries: async kind => kind === 'spell' ? [{
          book_id: 'puerto', name: 'Luz', data: {name:'Luz', level: 0, school: 'Evocación', page: 12, text: 'Un objeto emite luz.'}
        }] : [],
        createCampaign: async (name, display) => {
          window.createdTable = { id: 'new-table', name, code: 'NUE123', display };
          return window.createdTable;
        },
        updateSettings: async (id, data) => {
          window.savedSettings = { id, ...data };
          return data;
        },
      });
    })();`,
    }),
  );
  await page.route('**/vendor/supabase.js', route =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `window.supabase = { createClient(url, key, options) {
      window.recoveryOptions = options;
      return { auth: {
        getSession: async () => ({data:{session:{}}}),
        updateUser: async ({password}) => {
          window.updatedPassword = password;
          return password === 'rechazar' ? {error: new Error(${JSON.stringify(recoveryRequests.error)})} : {error: null};
        },
      } };
    } };`,
    }),
  );
  return { page, context };
}

async function openAccount(page, base, hasData) {
  await page.goto(base + 'app.html');
  if (hasData) {
    await page.evaluate(data => {
      CharacterStorage.add(data);
      CharacterStorage.add({ ...data, name: 'Inés Valdavia' });
    }, fixture);
    await page.reload();
  }
  await page.locator('.home-account > summary').click();
  await page.locator('#account-restore .account-body').waitFor();
}

async function noOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
}

async function screenFits(page, scope) {
  const viewport = page.viewportSize();
  try {
    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      if (!(await noOverflow(page))) return false;
    }
    return await phoneTargets(page, scope);
  } finally {
    await page.setViewportSize(viewport);
  }
}

async function phoneTargets(page, scope) {
  return page.locator(scope).evaluateAll(elements =>
    elements
      .filter(el => el.getClientRects().length)
      .every(el => {
        const { width, height } = el.getBoundingClientRect();
        return width >= 40 && height >= 40;
      }),
  );
}

async function catalog(page, base, check, style) {
  await page.goto(base + 'compendium.html');
  const row = text => page.locator('[data-detail]').filter({ hasText: text }).first();
  const chip = name => page.getByRole('button', { name, exact: true });
  const search = page.locator('#compendium-q');
  await row('Bola de fuego').waitFor();
  await row('Bola de fuego').click();
  check(
    `Catálogo ${style}: detalle de conjuro en el panel`,
    await page.locator('#compendium-side').getByText('Lanzamiento', { exact: true }).isVisible(),
  );
  await search.fill('luz');
  const kinds = await page.locator('[data-detail] small').allTextContents();
  check(
    `Catálogo ${style}: la búsqueda incluye varios tipos`,
    new Set(kinds.map(text => text.split(' · ')[0])).size > 1,
  );
  await chip('Conjuros').click();
  check(
    `Catálogo ${style}: las fichas de tipo filtran la misma búsqueda`,
    (await page.locator('[data-detail] small').allTextContents()).every(text => text.startsWith('Conjuro')),
  );
  await search.fill('');
  await page.locator('#compendium-source').selectOption('XGE');
  const sources = await page.locator('[data-detail] .rest-editions').allTextContents();
  check(
    `Catálogo ${style}: la fuente filtra los conjuros`,
    sources.length > 0 &&
      sources.every(text => text.includes('XGE')) &&
      new URL(page.url()).searchParams.get('book') === 'XGE',
  );
  await page.getByText('Más filtros', { exact: true }).click();
  await page.locator('[data-filter="level"]').selectOption('1');
  check(
    `Catálogo ${style}: conserva los filtros avanzados en la dirección`,
    new URL(page.url()).searchParams.get('nivel') === '1',
  );
  await page.locator('[data-filter="level"]').selectOption('');
  await page.locator('#compendium-source').selectOption('');
  await chip('Monstruos').click();
  await search.fill('goblin');
  await row(/goblin/i).click();
  check(
    `Catálogo ${style}: bloque de monstruo con seis medallas`,
    (await page.locator('#compendium-side .ui-medal').count()) === 6,
  );
  await chip('Objetos').click();
  await search.fill('bag of holding');
  await row('Bolsa de contención').click();
  check(
    `Catálogo ${style}: detalle de objeto en el panel`,
    await page.locator('#compendium-side').getByText('Rareza', { exact: true }).isVisible(),
  );
  for (const [kind, query, name] of [
    ['Clases', 'artifice', 'Artífice'],
    ['Razas', 'enano', 'Enano · de las colinas'],
    ['Trasfondos', 'acolito', 'Acólito'],
    ['Dotes', 'alerta', 'Alerta'],
  ]) {
    await chip(kind).click();
    await search.fill(query);
    await row(name).click();
    check(
      `Catálogo ${style}: detalle de ${kind.toLowerCase()}`,
      (await page.locator('#compendium-detail-title').innerText()) === name,
    );
  }
  for (const width of [1440, 1024, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : width === 1024 ? 768 : 900 });
    check(`Catálogo ${style}: sin desborde a ${width}px`, await noOverflow(page));
  }
  for (const [kind, query, title, bodyText] of [
    ['Conjuros', 'fireball', 'Bola de fuego', 'Alcance'],
    ['Monstruos', 'goblin', /goblin/i, 'Desafío'],
    ['Objetos', 'bag of holding', 'Bolsa de contención', 'Sintonización'],
  ]) {
    await chip(kind).click();
    await search.fill(query);
    await row(title).click();
    const sheet = page.locator('#compendium-detail:modal');
    const box = await sheet.boundingBox();
    check(
      `Catálogo ${style}: ${kind} se abre en una hoja inferior`,
      Boolean(box) &&
        Math.abs(box.y + box.height - 844) < 2 &&
        (await sheet.getByText(bodyText, { exact: true }).first().isVisible()) &&
        (await noOverflow(page)) &&
        (await phoneTargets(page, '#compendium-close')),
    );
    await page.keyboard.press('Escape');
    await sheet.waitFor({ state: 'hidden' });
  }
  await search.fill('sin-coincidencias-z9q');
  check(
    `Catálogo ${style}: estado vacío y controles táctiles`,
    (await page.locator('#compendium-empty').isVisible()) &&
      (await phoneTargets(page, '.library-page :is(.ui-button,.ui-chip,.ui-control,summary)')),
  );
  await chip('Limpiar filtros').click();
  await search.focus();
  await chip('Libros y catálogo').click();
  await page.locator('#compendium-table').selectOption('salmuera');
  const coverage = page.locator('#compendium-coverage-view');
  check(
    `Catálogo ${style}: cobertura y libros habilitados de la mesa`,
    (await coverage.getByText('3 libros habilitados para personajes').isVisible()) &&
      (await coverage.getByText('Base de la mesa').isVisible()) &&
      (await coverage.getByText('Solo consulta').first().isVisible()) &&
      (await noOverflow(page)),
  );
  await coverage
    .getByRole('button', { name: /ver entradas.*xanathar/i })
    .first()
    .click();
  check(
    `Catálogo ${style}: desde cobertura se pueden abrir las entradas de una fuente`,
    (await page.locator('#compendium-source').inputValue()) === 'XGE',
  );
}

async function library(page, base, check, style, hasData) {
  await page.goto(base + 'dm.html?vista=biblioteca');
  await page.locator('#library-files-title').waitFor();
  const owner = page.locator('[data-action="lib-browse"]');
  const empty = page.getByRole('heading', { name: 'Todavía no hay PDFs importados' });
  if (hasData) {
    await owner.first().waitFor();
    check(
      `Biblioteca ${style}: filas con tamaño y visibilidad`,
      (await owner.count()) === 3 &&
        (await page.getByText(/8,1 MB · Solo vos/).isVisible()) &&
        (await page.getByText(/Compartido con vos ·/).isVisible()),
    );
    await owner.first().click();
    const dialog = page.locator('#modal:modal');
    await dialog.getByText('Luz', { exact: true }).waitFor();
    check(
      `Biblioteca ${style}: abre el lector del contenido extraído`,
      await dialog.getByRole('searchbox').isVisible(),
    );
    await page.keyboard.press('Escape');
  } else {
    await empty.waitFor();
    check(`Biblioteca ${style}: estado vacío`, await empty.isVisible());
  }
  await page.getByRole('button', { name: 'Importar PDF' }).click();
  check(
    `Biblioteca ${style}: entrada para importar PDF${hasData ? '' : ' desde el estado vacío'}`,
    (await page.locator('#lib-files').isVisible()) &&
      (await page.locator('#lib-files').getAttribute('accept')) === 'application/pdf,.pdf' &&
      (await noOverflow(page)),
  );
  await page.keyboard.press('Escape');
  check(
    `Biblioteca ${style}: lista sin desborde${hasData ? '' : ' en vacío'}`,
    await screenFits(page, '.rest-library :is(.ui-button,summary)'),
  );
}

async function dmHome(page, base, check, style, hasData) {
  await page.goto(base + 'dm.html#nueva');
  const form = page.locator('#create-form');
  await form.waitFor();
  if (hasData) {
    const rows = page.locator('.rest-tables .ui-action-row');
    check(
      `Mis mesas ${style}: mesa, código, jugadores y última sesión`,
      (await rows.count()) === 3 &&
        (await rows.first().innerText()).includes('5 jugadores') &&
        (await rows.first().locator('time').count()) === 1,
    );
    await rows
      .first()
      .getByRole('button', { name: /copiar código/i })
      .click();
    check(`Mis mesas ${style}: copia el código de la fila`, await page.evaluate(() => window.copied === 'SAL7MA'));
    await rows.first().getByRole('button', { name: /abrir/i }).click();
    await page.locator('[data-dm-table="salmuera"]').waitFor();
    check(`Mis mesas ${style}: abre la mesa activa`, new URL(page.url()).hash === '#salmuera');
    await page.goto(base + 'dm.html#nueva');
    await form.waitFor();
  } else {
    check(
      `Mis mesas ${style}: estado vacío`,
      await page.getByRole('heading', { name: 'Todavía no dirigís ninguna mesa' }).isVisible(),
    );
  }
  const fold = page.locator('#create-settings');
  check(
    `Mis mesas ${style}: ajustes plegados al entrar${hasData ? '' : ' sin mesas'}`,
    !(await fold.evaluate(el => el.open)) &&
      (await form.getByRole('button', { name: 'Crear mesa', exact: true }).isVisible()),
  );
  await fold.locator('summary').click();
  check(
    `Mis mesas ${style}: ajustes completos y sin desborde${hasData ? '' : ' sin mesas'}`,
    (
      await Promise.all(
        ['source', 'abilityMethod', 'startLevel', 'rules', 'showEnemyAC'].map(name =>
          form.locator(`[name="${name}"]`).first().isVisible(),
        ),
      )
    ).every(Boolean) && (await screenFits(page, '.rest-dm-home :is(.ui-button,.ui-control,summary)')),
  );
  if (hasData) {
    await form.locator('[name="name"]').fill('La ciudad bajo el lago');
    await form.locator('[name="startLevel"]').fill('3');
    await form.locator('[name="rules"]').fill('Pociones como acción adicional.');
    await form.getByRole('button', { name: 'Crear mesa', exact: true }).click();
    await page.waitForFunction(() => window.savedSettings?.id === 'new-table');
    check(
      `Mis mesas ${style}: crear mantiene el envío de ajustes`,
      await page.evaluate(
        () =>
          window.savedSettings.startLevel === 3 &&
          window.savedSettings.rules === 'Pociones como acción adicional.' &&
          window.savedSettings.sources.includes('PHB') &&
          window.savedSettings.abilities.methods.length > 0,
      ),
    );
  }
}

async function account(page, base, check, style, hasData) {
  await openAccount(page, base, hasData);
  const card = page.locator('#account-restore');
  await card.getByRole('heading', { name: 'Dispositivos' }).waitFor();
  const accountStatus = hasData ? 'Acceso guardado con email' : 'Acceso anónimo';
  check(
    `Tu cuenta ${style}: ${accountStatus} y este dispositivo`,
    (await card.getByText(accountStatus, { exact: true }).isVisible()) &&
      (await card.getByText('Este dispositivo', { exact: false }).first().isVisible()),
  );
  const exportButton = card.getByRole('button', { name: 'Exportar todas las fichas' });
  const importButton = card.getByRole('button', { name: 'Importar copia' });
  if (hasData) {
    const pending = page.waitForEvent('download');
    await exportButton.click();
    const download = await pending;
    const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    check(
      `Tu cuenta ${style}: exporta todas las fichas con su formato habitual`,
      exported.format === 'dnd-char-sheet' && exported.version === 1 && exported.characters.length === 2,
    );
  } else {
    check(
      `Tu cuenta ${style}: exportación vacía e importación disponible`,
      (await exportButton.isDisabled()) && (await importButton.isEnabled()),
    );
  }
  const pendingFile = page.waitForEvent('filechooser');
  await importButton.click();
  const chooser = await pendingFile;
  check(
    `Tu cuenta ${style}: entrada para importar JSON${hasData ? '' : ' sin fichas'}`,
    (await chooser.element().getAttribute('accept')) === '.json,application/json' &&
      (await screenFits(page, '.rest-account :is(.ui-button,.ui-control,summary)')),
  );
  if (!hasData) {
    await chooser.setFiles({
      name: 'copia.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ format: 'dnd-char-sheet', version: 1, characters: [fixture] })),
    });
    await page.waitForFunction(
      name => typeof CharacterStorage !== 'undefined' && CharacterStorage.list().some(sheet => sheet.name === name),
      fixture.name,
    );
    check(`Tu cuenta ${style}: importa una copia con el formato existente`, true);
  }
}

async function recover(page, base, check, style) {
  await page.goto(base + 'recover.html');
  await page.locator('#recovery-status[data-state="error"]').waitFor();
  check(
    `Recuperar cuenta ${style}: enlace inválido y entrada a pedir otro por email`,
    (await page.locator('#recovery-form').isHidden()) &&
      (await page.getByRole('link', { name: 'Pedir un enlace por email' }).isVisible()) &&
      (await noOverflow(page)),
  );
  await page.getByRole('link', { name: 'Pedir un enlace por email' }).click();
  const reset = page.locator('form[data-account="reset"]');
  await reset.locator('[name="email"]').fill(recoveryRequests.email);
  await reset.getByRole('button').click();
  await reset.getByRole('status').filter({ hasText: 'Si ese email tiene una cuenta' }).waitFor();
  check(
    `Recuperar cuenta ${style}: mantiene la solicitud y la respuesta sin revelar la cuenta`,
    (await page.evaluate(() => window.resetEmail)) === recoveryRequests.email,
  );
  await page.goto(base + 'recover.html' + recoveryHash);
  const form = page.locator('#recovery-form');
  await form.waitFor();
  check(
    `Recuperar cuenta ${style}: valida el enlace con una sesión aislada y limpia el token`,
    !new URL(page.url()).hash &&
      (await page.evaluate(() => {
        const { auth } = window.recoveryOptions;
        return (
          auth.storageKey === 'dnd-password-recovery' &&
          !auth.persistSession &&
          !auth.autoRefreshToken &&
          auth.detectSessionInUrl &&
          auth.flowType === 'implicit'
        );
      })) &&
      (await phoneTargets(page, '.rest-recovery :is(.ui-button,.ui-control)')),
  );
  const pass = form.locator('[name="password"]');
  const again = form.locator('[name="again"]');
  await pass.fill(recoveryRequests.password);
  await again.fill('distinta');
  await form.getByRole('button').click();
  check(
    `Recuperar cuenta ${style}: rechaza contraseñas distintas antes de enviar`,
    (await page.locator('#recovery-status').innerText()).includes('no coinciden') &&
      (await page.evaluate(() => !window.updatedPassword)),
  );
  await pass.fill('rechazar');
  await again.fill('rechazar');
  await form.getByRole('button').click();
  await page.getByRole('status').filter({ hasText: recoveryRequests.error }).waitFor();
  check(
    `Recuperar cuenta ${style}: muestra el error del servidor y permite otro intento`,
    await form.getByRole('button').isEnabled(),
  );
  await pass.fill(recoveryRequests.password);
  await again.fill(recoveryRequests.password);
  await form.getByRole('button').click();
  await page.getByRole('heading', { name: 'Contraseña actualizada' }).waitFor();
  check(
    `Recuperar cuenta ${style}: confirma el cambio de contraseña`,
    (await form.isHidden()) && (await screenFits(page, '.rest-recovery :is(.ui-button,.ui-control)')),
  );
}

async function regressions(browser, base, check, errors) {
  const root = path.join(__dirname, '..');
  for (const style of ['clean', 'pixel']) {
    for (const profile of ['data', 'empty']) {
      const hasData = profile === 'data';
      const { page, context } = await makePage(browser, {
        style,
        viewport: { width: 1440, height: 900 },
        profile,
        root,
        errors,
      });
      try {
        if (hasData) await catalog(page, base, check, style);
        else await page.setViewportSize({ width: 390, height: 844 });
        await library(page, base, check, style, hasData);
        await dmHome(page, base, check, style, hasData);
        await account(page, base, check, style, hasData);
        if (!hasData) await recover(page, base, check, style);
      } finally {
        await context.close();
      }
    }
  }
}

module.exports = { makePage, openAccount, regressions, recoveryHash };

if (require.main === module) {
  (async () => {
    const { chromium } = require('playwright');
    const { serve } = require('./browser-regressions');
    const server = await serve();
    const browser = await chromium.launch();
    const errors = [];
    let passed = 0;
    let total = 0;
    try {
      await regressions(
        browser,
        'http://127.0.0.1:' + server.address().port + '/',
        (name, ok) => {
          console.log(`${ok ? 'ok' : 'FALLA'} ${name}`);
          total++;
          if (ok) passed++;
        },
        errors,
      );
    } finally {
      await browser.close();
      server.close();
      console.log(`${passed} de ${total} recorridos bien.`);
      if (errors.length) console.error(errors.join('\n'));
      if (passed !== total || errors.length) process.exitCode = 1;
    }
  })().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
