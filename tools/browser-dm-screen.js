// Pantalla del DM con servidor local simulado, compartido con el script de capturas.
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const sheet = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/fixtures/wizard-3.json'), 'utf8'));
const ID = 'dm-screen';
const EMPTY = 'dm-screen-empty';
const dmUrl = id => 'dm.html#' + (id || ID);
const tabs = ['En sesión', 'Preparar', 'Campaña'];
const level = (name, i, data = {}) => ({
  id: 'pc-' + i,
  owner_id: 'jugador-' + i,
  name,
  updated_at: '2026-12-02T20:00:00Z',
  data: { ...structuredClone(sheet), name, ...data },
});
const event = (id, kind, payload, target_character = null, minutesAgo = 0) => ({
  id,
  kind,
  payload,
  target_character,
  author_id: 'dm',
  created_at: new Date(Date.now() - minutesAgo * 60000).toISOString(),
  visibility: 'all',
  applied_at: null,
});
const save = event(
  81,
  'creature-save',
  {
    caster: 'Lyra',
    spell: 'Bola de fuego',
    ability: 'dex',
    dc: 13,
    damage: 24,
    half: true,
    targets: [{ id: 'guardia', name: 'Goblin vigía' }],
  },
  null,
  1,
);
const request = event(
  80,
  'roll-request',
  { label: 'Percepción', type: 'skill', id: 'perception', dc: 15, showDc: true, targets: ['pc-1', 'pc-2'] },
  null,
  3,
);
const response = (id, req, characterId, character, total) =>
  event(id, 'roll-response', { requestId: req, characterId, character, total, label: 'Percepción' });

function fixtures() {
  const characters = [
    level('Lyra', 1, { hp: 11, temp: 3, heroicInspiration: true, slotsSpent: [1, 1, 0, 0, 0, 0, 0, 0, 0] }),
    level('Brann', 2, {
      hp: 21,
      hpBase: 25,
      multiclass: [
        { classId: 'warlock', level: 2 },
        { classId: 'monk', level: 2 },
      ],
      pactSpent: 1,
      classSpent: { ki: 1 },
    }),
    level('Mira', 3, { hp: 0, death: { success: 1, failure: 1 }, conditions: ['Inconsciente'] }),
  ];
  const ally = level('Elna, guardapuente', 4, { friendlyNpc: true });
  ally.owner_id = 'dm';
  const enemy = level('Goblin arquero', 5, { enemyNpc: true });
  enemy.owner_id = 'dm';
  const pcs = characters.map((c, i) => ({
    id: c.id,
    character_id: c.id,
    name: c.name,
    kind: 'pc',
    init: [18, 14, 9][i],
  }));
  const guard = { id: 'guardia', name: 'Goblin vigía', kind: 'monster', init: 16, status: 'ileso' };
  const archer = { id: 'arquero', name: 'Goblin arquero', kind: 'monster', init: 11, status: 'ileso' };
  const empty = {
    campaign: { id: EMPTY, name: 'La fortaleza del río', code: 'CRIPTA', dm_id: 'dm', settings: {} },
    characters: [],
    members: [],
    combatants: [],
    secrets: [],
    enemyNpcs: [],
    loot: [],
    homebrew: [],
    encounter: null,
    viewerIsDM: true,
  };
  const filled = {
    ...structuredClone(empty),
    campaign: {
      ...empty.campaign,
      id: ID,
      settings: { calendar: { year: 930, day: 11, time: '20:17' }, session: { n: 4, start: new Date().toISOString() } },
    },
    characters: [...characters, ally],
    members: ['Sofía', 'Tomás', 'Valentina'].map((display_name, i) => ({
      user_id: 'jugador-' + (i + 1),
      display_name,
    })),
    combatants: [...pcs, guard, archer],
    secrets: [guard, archer].map(c => ({ combatant_id: c.id, hp: 7, max_hp: 7, ac: 15, saves: { dex: 2 } })),
    enemyNpcs: [enemy],
    loot: [
      { id: 'broche', name: 'Broche de plata', qty: 1, data: {} },
      { id: 'oro', name: '24 po', qty: 1, data: {} },
    ],
    encounter: { active: true, round: 2, current_id: 'pc-1', initiative_mode: 'individual' },
  };
  return { empty, filled, characters };
}

async function screenContext(
  browser,
  { viewport, style = 'clean', evidence = false, errors = [], player = false, source, boardFixture } = {},
) {
  const { empty, filled, characters } = fixtures();
  const partyFor = id => (id === EMPTY ? empty : filled);
  const feed = evidence
    ? [
        save,
        response(79, 80, 'pc-1', 'Lyra', 17),
        request,
        event(78, 'damage', { amount: 8, type: 'piercing' }, 'pc-3', 5),
        event(77, 'note', { text: 'El puente de madera cruje bajo sus pies.' }, null, 7),
        event(76, 'roll', { character: 'Brann', label: 'Atletismo', total: 16 }, null, 9),
      ]
    : [];
  const writes = [];
  const context = await browser.newContext({
    viewport,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    acceptDownloads: true,
  });
  await context.addInitScript(
    ({ style, evidence, id }) => {
      if (!localStorage.getItem('dnd-ui-style')) localStorage.setItem('dnd-ui-style', style);
      if (!localStorage.getItem('dnd-dice-mode')) localStorage.setItem('dnd-dice-mode', 'physical');
      if (evidence)
        localStorage.setItem(
          'dnd-dm-notes-' + id,
          'Elna reconoce el sello del barquero. Guardá esa pista para cuando revisen el carro.',
        );
    },
    { style, evidence, id: ID },
  );
  await context.exposeFunction('screenParty', partyFor);
  await context.exposeFunction('screenEvents', id => (id === EMPTY ? [] : feed));
  await context.exposeFunction('screenPost', (id, kind, payload, options) => {
    const entry = event(100 + writes.length, kind, payload, options?.target);
    writes.push(entry);
    feed.unshift(entry);
    const actor = filled.characters.find(c => c.id === entry.target_character);
    if (actor && kind === 'inspiration') actor.data.heroicInspiration = payload.on;
    return entry;
  });
  await context.exposeFunction('screenPrepared', id =>
    evidence && id === ID
      ? [
          {
            id: 'bridge',
            revision: 1,
            name: 'Emboscada en el puente',
            style: 'ambush',
            monsters: [],
            data: { id: 'bridge', name: 'Emboscada en el puente', style: 'ambush', monsters: [] },
          },
          {
            id: 'tower',
            revision: 1,
            name: 'Guardia de la torre',
            style: 'battle',
            monsters: [],
            data: { id: 'tower', name: 'Guardia de la torre', style: 'battle', monsters: [] },
          },
        ]
      : [],
  );
  await context.route('**/config.js', route =>
    route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
  );
  if (source)
    await context.route('**/*', async route => {
      const name = new URL(route.request().url()).pathname.slice(1);
      if (name === 'config.js' || name === 'cloud.js') return route.fallback();
      const body = source(name);
      if (!body) return route.fallback();
      return route.fulfill({
        contentType: { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html' }[path.extname(name)],
        body,
      });
    });
  await context.route('**/cloud.js', route =>
    route.fulfill({
      contentType: 'application/javascript',
      body:
        fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8') +
        `
        Object.assign(Cloud, {
          enabled: true, hasSession: () => false, user: async () => ({id: '${player ? 'jugador-1' : 'dm'}'}),
          party: screenParty, events: screenEvents, post: screenPost,
          subscribe: async (_, handler) => {
            window.screenChange = handler;
            handler('presence', [{characterId:'pc-1'}, {characterId:'pc-2'}]);
            return () => {};
          },
          board: async () => (${JSON.stringify(boardFixture || { board: null, maps: [], tokens: [] })}),
          addTokens: async () => [], subscribeBoard: async () => ({send() {}, close() {}}),
          preparedEncounters: screenPrepared, applyUnloadedEnemyDamage: async () => false,
          libraryBooks: async () => ${JSON.stringify(evidence ? [{ id: 'book', title: 'Manual del jugador.pdf', lang: 'es', counts: { monster: 3 } }] : [])},
          myDmTables: async () => [], pendingCommands: async () => [], changed() {}, flush: async () => true,
          reconcile: async key => ({action: 'none', link: Cloud.link(key)}),
        });`,
    }),
  );
  const page = await context.newPage();
  page.on('pageerror', e => errors.push('Pantalla del DM: ' + e.message));
  return { context, page, filled, characters, writes };
}

async function regression(browser, base, check, errors) {
  const { context, page, writes } = await screenContext(browser, { viewport: { width: 1440, height: 900 }, errors });
  const tab = i => page.getByRole('tab', { name: new RegExp('^' + tabs[i]) });
  const selected = () => page.locator('[role=tab][aria-selected=true]').getAttribute('id');
  const badge = page.locator('#dm-tab-session .dm-count');
  const more = page.getByRole('button', { name: 'Más', exact: true });
  const menu = page.locator('#dm-table-menu');
  const masthead = page.locator('.dm-masthead');
  const sound = masthead.locator('[data-sound-toggle]');
  const status = masthead.locator('#save-status[role=status]');
  const topbar = page.locator('.dm-workspace > .topbar');
  const passives = page.locator('.dm-roster-row .dm-passives');
  const dialog = page.locator('#modal');
  const closeDialog = () => dialog.locator('[data-close]').first().click();
  const emit = ev => page.evaluate(ev => window.screenChange('events', { eventType: 'INSERT', new: ev }), ev);
  try {
    await page.goto(base + dmUrl());
    await tab(0).waitFor();
    const soundBefore = await sound.getAttribute('aria-pressed');
    await sound.click();
    check(
      'Pantalla del DM: el sonido funciona junto a Más y el estado de guardado está arriba',
      (await sound.getAttribute('aria-pressed')) !== soundBefore &&
        (await sound.evaluate(el => el.nextElementSibling?.id === 'dm-table-menu-trigger')) &&
        (await status.innerText()) === 'Mesa sincronizada' &&
        (await status.evaluate(
          el => el.getBoundingClientRect().top >= 0 && el.getBoundingClientRect().bottom < innerHeight,
        )) &&
        !(await topbar.isVisible()) &&
        !(await page.locator('#main ~ .topbar').count()),
    );
    await sound.click();
    check(
      'Pantalla del DM: abre en En sesión y vincula tres pestañas a sus paneles',
      await page.evaluate(() => {
        const tabs = [...document.querySelectorAll('[role=tab]')];
        return (
          tabs.length === 3 &&
          tabs.every((t, i) => {
            const panel = document.getElementById(t.getAttribute('aria-controls'));
            return (
              panel.getAttribute('role') === 'tabpanel' &&
              panel.getAttribute('aria-labelledby') === t.id &&
              panel.hidden === (i !== 0) &&
              t.tabIndex === (i === 0 ? 0 : -1)
            );
          })
        );
      }),
    );
    await tab(0).focus();
    await page.keyboard.press('ArrowRight');
    const right = await selected();
    await page.keyboard.press('End');
    const end = await selected();
    await page.keyboard.press('ArrowRight');
    const wrap = await selected();
    await page.keyboard.press('ArrowLeft');
    const left = await selected();
    await page.keyboard.press('Home');
    check(
      'Pantalla del DM: flechas, Inicio y Fin activan la pestaña y mueven el foco',
      right === 'dm-tab-prepare' &&
        end === 'dm-tab-campaign' &&
        wrap === 'dm-tab-session' &&
        left === 'dm-tab-campaign' &&
        (await page.locator('#dm-tab-session:focus[aria-selected=true]').count()) === 1,
    );
    await tab(2).click();
    await page.reload();
    await tab(2).waitFor();
    check('Pantalla del DM: conserva Campaña al recargar', (await selected()) === 'dm-tab-campaign');
    await emit(save);
    const saveToast = await page.locator('#toast').innerText();
    await emit(request);
    check(
      'Pantalla del DM: suma una salvación y un pedido sin cambiar de pestaña',
      (await badge.innerText()) === '2' &&
        (await badge.getAttribute('aria-label')) === '2 pendientes' &&
        (await selected()) === 'dm-tab-campaign' &&
        saveToast.includes('Bola de fuego') &&
        (await page.locator('#toast').innerText()).includes('Percepción'),
    );
    check(
      'Pantalla del DM: Preparar y Campaña carecen de contadores',
      (await page.locator('#dm-tab-prepare .dm-count, #dm-tab-campaign .dm-count').count()) === 0,
    );
    await emit(response(82, 80, 'pc-1', 'Lyra', 17));
    const partial = await badge.innerText();
    await emit(event(83, 'creature-save-result', { requestId: 81, targetId: 'guardia' }));
    const resolvedSave = await badge.innerText();
    await emit(
      event(84, 'spell-zone-trigger', {
        key: 'zona-1',
        spell: 'Nube',
        targets: [{ id: 'guardia', name: 'Goblin vigía' }],
      }),
    );
    const zone = await badge.innerText();
    await emit(event(85, 'spell-zone-resolved', { key: 'zona-1' }));
    await emit(response(86, 80, 'pc-2', 'Brann', 10));
    check(
      'Pantalla del DM: cuenta por pedido abierto, suma zonas y se limpia al resolver todo',
      partial === '2' &&
        resolvedSave === '1' &&
        zone === '2' &&
        !(await badge.isVisible()) &&
        (await selected()) === 'dm-tab-campaign' &&
        (await page.locator('#toast').innerText()).includes('Brann'),
    );

    await tab(0).click();
    const row = page.locator('.dm-roster-row[data-character=pc-1]');
    check(
      'Pantalla del DM: cada fila muestra Percepción, Perspicacia e Investigación pasivas',
      (await passives.count()) === 3 &&
        (await passives.locator('span:visible').count()) === 9 &&
        (await passives.allInnerTexts()).join('|') ===
          'Pasivas: Percepción 13 · Perspicacia 13 · Investigación 15|Pasivas: Percepción 14 · Perspicacia 14 · Investigación 16|Pasivas: Percepción 13 · Perspicacia 13 · Investigación 15',
    );
    await row.getByRole('button', { name: 'PG', exact: true }).click();
    await dialog.getByLabel('Cantidad').fill('4');
    await dialog.getByRole('button', { name: 'Enviar' }).click();
    await dialog.waitFor({ state: 'hidden' });
    await row.getByRole('button', { name: 'Estados', exact: true }).click();
    await dialog.getByLabel('Envenenado').check();
    await dialog.getByRole('button', { name: 'Aplicar' }).click();
    await dialog.waitFor({ state: 'hidden' });
    await row.getByRole('button', { name: 'Inspiración de Lyra' }).click();
    await page.evaluate(() =>
      Cloud.party(current).then(data => onChange('characters', { eventType: 'UPDATE', new: data.characters[0] })),
    );
    const toggled = await row.getByRole('button', { name: 'Inspiración de Lyra' }).getAttribute('aria-pressed');
    await row.getByRole('button', { name: 'Tirada', exact: true }).click();
    await dialog.getByRole('button', { name: 'Enviar' }).click();
    await dialog.waitFor({ state: 'hidden' });
    check(
      'Pantalla del DM: PG, Estados, inspiración y Tirada envían órdenes para esa ficha',
      toggled === 'false' &&
        writes
          .filter(e => e.target_character === 'pc-1')
          .map(e => e.kind)
          .join() === 'damage,condition,inspiration,roll-request',
    );
    const gold = row.getByText('Bolsa: 10 po');
    const goldOutsideMenu = await gold.isVisible();
    await row.getByRole('button', { name: 'Más acciones de Lyra' }).click();
    const lyraMenu = page.locator('#dm-actor-pc-1:popover-open');
    const levelOne = lyraMenu.locator('.dm-resource').filter({ hasText: 'Espacios · nivel 1' });
    const levelTwo = lyraMenu.locator('.dm-resource').filter({ hasText: 'Espacios · nivel 2' });
    check(
      'Pantalla del DM: bolsa, espacios disponibles y acciones de ficha en ⋯',
      !goldOutsideMenu &&
        (await gold.isVisible()) &&
        (await levelOne.innerText()).includes('3/4') &&
        (await levelOne.locator('.ui-pips .ui-pip').count()) === 4 &&
        (await levelOne.locator('.ui-pip[data-available]').count()) === 3 &&
        (await levelTwo.innerText()).includes('1/2') &&
        (await lyraMenu.locator('[data-action]').count()) === 8,
    );
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Más acciones de Brann' }).click();
    const brannMenu = page.locator('#dm-actor-pc-2:popover-open');
    const pact = brannMenu.locator('.dm-resource').filter({ hasText: 'Pacto · nivel 1' });
    const ki = brannMenu.locator('.dm-resource').filter({ hasText: 'Puntos de ki' });
    check(
      'Pantalla del DM: ⋯ incluye los espacios de pacto y los puntos de ki de multiclase',
      (await pact.innerText()).includes('1/2') &&
        (await ki.innerText()).includes('1/2') &&
        (await brannMenu.locator('.dm-resource .ui-pips button').count()) === 0,
    );
    await page.keyboard.press('Escape');

    const board = page.getByRole('button', { name: 'Tablero', exact: true });
    const ask = page.getByRole('button', { name: 'Pedir tirada a todos', exact: true });
    await ask.click();
    const asked = (await dialog.getByRole('heading', { level: 2 }).innerText()).includes('toda la party');
    await closeDialog();
    await board.click();
    await page.getByRole('button', { name: 'Cerrar el tablero' }).waitFor();
    check('Pantalla del DM: Tablero y Pedir tirada se abren desde el encabezado', asked);
    await page.getByRole('button', { name: 'Cerrar el tablero' }).click();
    await more.focus();
    await page.keyboard.press('Enter');
    const headerItems = [
      'Mensaje a todos',
      'Descanso corto',
      'Descanso largo',
      'Ajustes de la mesa',
      'Exportar campaña',
      'Mis mesas',
      'Eliminar mesa',
    ];
    const allItems = await Promise.all(
      headerItems.map(name => menu.getByRole('button', { name, exact: true }).isVisible()),
    );
    check(
      'Pantalla del DM: Más ofrece todas las acciones, estilo, ajustes y pantalla para jugadores',
      allItems.every(Boolean) &&
        (await menu.getByLabel('Estilo de la interfaz').isVisible()) &&
        (await menu.getByRole('link', { name: 'Pantalla para jugadores' }).isVisible()) &&
        (await menu.locator('.ui-danger').innerText()) === 'Eliminar mesa',
    );
    const players = menu.getByRole('link', { name: 'Pantalla para jugadores' });
    const sheets = menu.getByRole('link', { name: 'Fichas', exact: true });
    const catalog = menu.getByRole('link', { name: 'Catálogo', exact: true });
    check(
      'Pantalla del DM: Más abre Fichas y Catálogo y presenta la salida para jugadores como las demás acciones',
      (await sheets.isVisible()) &&
        (await sheets.getAttribute('href')) === './app.html' &&
        (await catalog.isVisible()) &&
        (await catalog.getAttribute('href')) === './compendium.html' &&
        (await players.getAttribute('target')) === '_blank' &&
        (await players.evaluate(el => getComputedStyle(el).textDecorationLine)) === 'none',
    );
    await page.keyboard.press('Escape');
    check(
      'Pantalla del DM: Escape cierra Más y devuelve el foco',
      (await more.getAttribute('aria-expanded')) === 'false' &&
        (await page.locator('#dm-table-menu-trigger:focus').count()) === 1 &&
        !(await menu.isVisible()),
    );
    for (const [action, title] of [
      ['Mensaje a todos', /Mensaje/],
      ['Ajustes de la mesa', /Ajustes/],
      ['Eliminar mesa', /Eliminar/],
    ]) {
      await more.click();
      await menu.getByRole('button', { name: action, exact: true }).click();
      const heading = await dialog.getByRole('heading', { level: 2 }).first().innerText();
      check(
        'Pantalla del DM: abre ' + action + ' desde Más',
        title.test(heading) &&
          (action !== 'Ajustes de la mesa' || (await dialog.innerText()).includes('Nivel inicial')),
      );
      await closeDialog();
    }
    for (const kind of ['corto', 'largo']) {
      await more.click();
      await menu.getByRole('button', { name: 'Descanso ' + kind }).click();
      await page
        .locator('#toast')
        .filter({ hasText: 'Descanso ' + kind + ' anunciado.' })
        .waitFor();
    }
    check('Pantalla del DM: ambos descansos se anuncian desde Más', writes.filter(e => e.kind === 'rest').length === 8);
    await page.evaluate(() => {
      CampaignArchive.build = async () => ({ format: 'dnd-campaign-archive' });
    });
    await more.click();
    const download = page.waitForEvent('download');
    await menu.getByRole('button', { name: 'Exportar campaña' }).click();
    check(
      'Pantalla del DM: Exportar campaña descarga el JSON desde Más',
      (await download).suggestedFilename() === 'campaña-dnd.json',
    );

    for (const style of ['pixel', 'clean']) {
      await more.click();
      await menu.getByLabel('Estilo de la interfaz').selectOption(style);
      await page.keyboard.press('Escape');
      const fits = [];
      for (const [width, height] of [
        [1440, 900],
        [1024, 768],
        [390, 844],
      ]) {
        await page.setViewportSize({ width, height });
        for (let i = 0; i < tabs.length; i++) {
          await tab(i).click();
          fits.push(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        }
      }
      await tab(0).click();
      const targets = await page
        .locator('.dm-masthead button:visible, .dm-tabs button, .dm-roster-row button:visible')
        .evaluateAll(buttons =>
          buttons.every(el => {
            const r = el.getBoundingClientRect();
            return r.height >= 40 && r.width >= 40;
          }),
        );
      const icon = row
        .getByRole('button', { name: 'Inspiración de Lyra' })
        .locator(style === 'pixel' ? '.ui-icon-pixel' : '.ui-icon-line');
      check(
        'Pantalla del DM: ' + style + ' entra en los tres tamaños y mantiene los objetivos táctiles',
        fits.every(Boolean) && targets && (await icon.isVisible()),
        JSON.stringify({ fits, targets }),
      );
    }
    await more.click();
    check(
      'Pantalla del DM: el teléfono mantiene los controles arriba, abre Más y abrevia las pasivas',
      !(await menu.getByRole('link', { name: 'Pantalla para jugadores' }).isVisible()) &&
        (await menu.getByRole('link', { name: 'Fichas', exact: true }).isVisible()) &&
        (await menu.getByRole('link', { name: 'Catálogo', exact: true }).isVisible()) &&
        (await sound.isVisible()) &&
        (await status.isVisible()) &&
        (await passives.locator('abbr:visible').count()) === 9 &&
        (await row.locator('.dm-passives').innerText()) === 'Pasivas: Perc. 13 · Persp. 13 · Inv. 15' &&
        (await menu.evaluate(el => {
          const r = el.getBoundingClientRect();
          return r.left >= 0 && r.right <= innerWidth;
        })),
    );
    await menu.getByRole('button', { name: 'Mis mesas' }).click();
    check(
      'Pantalla del DM: Mis mesas vuelve al inicio de DM con su barra superior',
      (await page.getByRole('heading', { name: 'Mis mesas', exact: true }).isVisible()) &&
        (await topbar.getByRole('link', { name: 'Fichas', exact: true }).isVisible()) &&
        (await topbar.getByRole('link', { name: 'Catálogo', exact: true }).isVisible()) &&
        (await topbar.locator('[data-sound-toggle]').isVisible()) &&
        (await topbar.locator('#save-status').count()) === 1,
    );
    await page.goto(base + dmUrl(EMPTY));
    await tab(0).waitFor();
    check(
      'Pantalla del DM: otra mesa abre en En sesión, con su código y sin salvaciones',
      (await selected()) === 'dm-tab-session' &&
        (await page.locator('.dm-empty-party').innerText()).includes('CRIPTA') &&
        !(await page.locator('#dm-panel-session .saves-card').count()),
    );
    await tab(1).click();
    const prep = await page.locator('#dm-panel-prepare .dm-slim').allTextContents();
    await page.getByLabel('Tirada manual (opcional)').fill('45');
    await page.getByRole('button', { name: 'Generar encuentro' }).click();
    check(
      'Pantalla del DM: el formulario de Preparar abre el generador real con la tirada elegida',
      (await dialog.locator('.encgen-result-head').innerText()).includes('Resultado: 45'),
    );
    await closeDialog();
    await tab(2).click();
    await page.getByText('Sin PDFs importados.').waitFor();
    const campaign = await page.locator('#dm-panel-campaign .dm-slim').allTextContents();
    check(
      'Pantalla del DM: las colecciones vacías quedan en una línea con sus acciones',
      prep.length === 3 &&
        campaign.length === 6 &&
        prep.every(s => s.includes('Sin ')) &&
        campaign.every(s => s.includes('Sin ')),
    );
    await page.getByRole('button', { name: 'Escribir' }).click();
    await page.getByLabel('Notas privadas del DM').fill('Nota privada de prueba.');
    await page.reload();
    check(
      'Pantalla del DM: las notas privadas y Campaña persisten en la mesa vacía',
      (await page.getByLabel('Notas privadas del DM').inputValue()) === 'Nota privada de prueba.',
    );
  } finally {
    await context.close();
  }

  const player = await screenContext(browser, { viewport: { width: 1024, height: 768 }, player: true, errors });
  try {
    const page = player.page;
    await page.goto(base + 'app.html');
    await page.evaluate(
      ({ character, id }) => {
        const key = CharacterStorage.add(Rules.validate(character.data));
        localStorage.setItem('dnd-party-active-v1', key);
        Cloud.setLink(CharacterStorage.activeKey(), {
          campaignId: id,
          campaignName: 'La fortaleza del río',
          characterId: character.id,
          code: 'CRIPTA',
        });
      },
      { character: player.characters[0], id: ID },
    );
    await page.goto(base + 'app.html?dm-screen-player#table');
    const card = page.locator('.sheet-table .sheet-party-row.mine');
    await card.waitFor();
    check(
      'Pantalla del DM: la Mesa del jugador conserva los datos de PartyView en filas compactas',
      await card.evaluate((card, row) => {
        const expected = document.createElement('template');
        expected.innerHTML = PartyView.card(PartyView.rowSummary(row), {
          owner: 'Sofía',
          mine: true,
          online: true,
          compactId: row.id,
        });
        return (
          card.isEqualNode(expected.content.firstElementChild) &&
          !!card.querySelector('.party-stats') &&
          !document.querySelector('.dm-roster')
        );
      }, player.characters[0]),
    );
  } finally {
    await player.context.close();
  }
}

module.exports = regression;
module.exports.screenContext = screenContext;
module.exports.dmUrl = dmUrl;
module.exports.EMPTY = EMPTY;
module.exports.tabs = tabs;
