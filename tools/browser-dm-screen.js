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

  await boardDmFlow(browser, base, check, errors);
}

async function boardDmFlow(browser, base, check, errors) {
  const boardFixture = {
    board: { campaign_id: ID, map_id: 'castle' },
    maps: [
      {
        id: 'castle',
        name: 'Fortaleza del río',
        sort: 0,
        grid: { cols: 24, rows: 16, show: true },
        terrain: { cells: 'f'.repeat(24 * 16), props: [], walls: [] },
        fog: { on: false },
      },
    ],
    tokens: [
      { id: 't-pc-1', map_id: 'castle', kind: 'pc', character_id: 'pc-1', name: 'Lyra', x: 2, y: 7, size: 1 },
      { id: 't-pc-2', map_id: 'castle', kind: 'pc', character_id: 'pc-2', name: 'Brann', x: 2, y: 8, size: 1 },
      { id: 't-pc-3', map_id: 'castle', kind: 'pc', character_id: 'pc-3', name: 'Mira', x: 2, y: 9, size: 1 },
      {
        id: 'g1',
        map_id: 'castle',
        kind: 'monster',
        name: 'Trasgo 1',
        stage: 'enc:watch:w1',
        hidden: true,
        combatant_id: null,
        x: 10,
        y: 6,
        size: 1,
      },
      {
        id: 'g2',
        map_id: 'castle',
        kind: 'monster',
        name: 'Trasgo 2',
        stage: 'enc:watch:w2',
        hidden: true,
        combatant_id: null,
        x: 12,
        y: 6,
        size: 1,
      },
    ],
  };
  const session = await screenContext(browser, { viewport: { width: 1440, height: 900 }, errors, boardFixture });
  const { context, page, filled, writes } = session;
  filled.combatants = [];
  filled.secrets = [];
  filled.encounter = null;
  filled.loot = [];

  const prepared = [
    {
      id: 'watch',
      revision: 1,
      data: {
        id: 'watch',
        name: 'Emboscada del portón',
        style: 'battle',
        cry: '',
        theme: '',
        launched: false,
        monsters: [
          { uid: 'w1', name: 'Trasgo', hp: 7, ac: 15, initMod: 2 },
          { uid: 'w2', name: 'Trasgo', hp: 7, ac: 15, initMod: 2 },
        ],
      },
    },
  ];
  const boardStore = structuredClone(boardFixture);
  let combSerial = 0;
  let tokSerial = 0;
  let lootSerial = 0;
  const orderCombatants = (list, active = false) =>
    [...list].sort(
      (a, b) =>
        (active ? (a.round_priority ?? Infinity) - (b.round_priority ?? Infinity) : 0) ||
        (a.turn_priority ?? Infinity) - (b.turn_priority ?? Infinity) ||
        (b.init ?? -999) - (a.init ?? -999) ||
        (b.tiebreak ?? 0) - (a.tiebreak ?? 0) ||
        String(a.created_at || '').localeCompare(String(b.created_at || '')) ||
        String(a.id).localeCompare(String(b.id)),
    );

  await context.exposeFunction('dmFlowBoard', () => structuredClone(boardStore));
  await context.exposeFunction('dmFlowPrepared', () => structuredClone(prepared));
  await context.exposeFunction('dmFlowSavePrepared', (id, data, revision) => {
    const entry = { id, data: structuredClone(data), revision: (revision || 0) + 1 };
    const idx = prepared.findIndex(p => p.id === id);
    if (idx >= 0) prepared[idx] = entry;
    else prepared.push(entry);
    return structuredClone(entry);
  });
  await context.exposeFunction('dmFlowStaged', encId =>
    structuredClone(boardStore.tokens.filter(t => t.stage?.startsWith('enc:' + encId + ':'))),
  );
  await context.exposeFunction('dmFlowLinkStaged', links => {
    for (const l of links) {
      const tok = boardStore.tokens.find(t => t.stage === l.stage);
      if (tok) Object.assign(tok, { combatant_id: l.combatantId, hidden: false, name: l.name || tok.name });
    }
  });
  await context.exposeFunction('dmFlowAddTokens', rows =>
    rows.map(r => {
      const tok = { ...r, id: 'tok-' + ++tokSerial };
      boardStore.tokens.push(tok);
      return structuredClone(tok);
    }),
  );
  await context.exposeFunction('dmFlowUpdateToken', (id, patch) => {
    const tok = boardStore.tokens.find(t => t.id === id);
    if (tok) Object.assign(tok, structuredClone(patch));
    return tok ? [structuredClone(tok)] : [];
  });
  await context.exposeFunction('dmFlowAddCombatant', (row, secret) => {
    const actor = {
      id: 'comb-' + ++combSerial,
      kind: row.kind,
      character_id: row.character_id || null,
      name: row.name,
      init: row.init ?? null,
      tiebreak: row.tiebreak ?? 0,
      hidden: !!row.hidden,
      status: row.status || 'ileso',
      conditions: [],
      board_only: false,
      created_at: new Date().toISOString(),
    };
    filled.combatants.push(actor);
    if (secret) filled.secrets.push({ combatant_id: actor.id, ...structuredClone(secret) });
    return structuredClone(actor);
  });
  await context.exposeFunction('dmFlowAdvanceTurn', () => {
    const list = orderCombatants(
      filled.combatants.filter(c => !c.board_only),
      Boolean(filled.encounter?.active),
    );
    if (!list.length) return null;
    if (!filled.encounter?.active) {
      filled.encounter = { active: true, round: 1, current_id: list[0].id, initiative_mode: 'individual' };
      return structuredClone(filled.encounter);
    }
    const idx = list.findIndex(c => c.id === filled.encounter.current_id);
    const nextIdx = idx + 1;
    const round = nextIdx >= list.length ? filled.encounter.round + 1 : filled.encounter.round;
    filled.encounter = {
      ...filled.encounter,
      active: true,
      round,
      current_id: list[nextIdx % list.length].id,
    };
    return structuredClone(filled.encounter);
  });
  await context.exposeFunction('dmFlowEndCombat', () => {
    filled.encounter = { ...(filled.encounter || {}), active: false, current_id: null };
  });
  await context.exposeFunction('dmFlowAddLoot', item => {
    const row = {
      id: 'loot-' + ++lootSerial,
      name: item.name,
      qty: item.qty ?? 1,
      notes: item.notes || '',
      hidden: Boolean(item.hidden),
      data: structuredClone(item.data || {}),
      claimed_character: null,
    };
    filled.loot.push(row);
    return structuredClone(row);
  });
  await context.exposeFunction('dmFlowSetLootHidden', (ids, hidden) => {
    for (const row of filled.loot) {
      if (ids.includes(row.id) && !row.claimed_character) row.hidden = Boolean(hidden);
    }
  });
  await context.exposeFunction('dmFlowRemoveLoot', id => {
    filled.loot = filled.loot.filter(row => row.id !== id);
  });

  try {
    await page.goto(base + dmUrl());
    await page.getByRole('tab', { name: /^En sesión/ }).waitFor();
    await page.evaluate(async () => {
      Object.assign(Cloud, {
        board: () => dmFlowBoard(),
        preparedEncounters: () => dmFlowPrepared(),
        savePreparedEncounter: (_, id, data, revision) => dmFlowSavePrepared(id, data, revision),
        stagedTokens: (_, encId) => dmFlowStaged(encId),
        linkStaged: (_, links) => dmFlowLinkStaged(links),
        addTokens: rows => dmFlowAddTokens(rows),
        updateToken: (id, patch) => dmFlowUpdateToken(id, patch),
        addCombatant: (_, row, secret) => dmFlowAddCombatant(row, secret),
        advanceTurn: () => dmFlowAdvanceTurn(),
        endCombat: () => dmFlowEndCombat(),
        addLoot: (_, item) => dmFlowAddLoot(item),
        setLootHidden: (ids, hidden) => dmFlowSetLootHidden(ids, hidden),
        removeLoot: id => dmFlowRemoveLoot(id),
      });
      await Encounters.sync();
    });

    await page.getByRole('button', { name: 'Tablero', exact: true }).click();
    await page.waitForFunction(() => globalThis.Board?._state().mapId === 'castle');

    const dock = page.locator('#board-dock');
    const drawerTab = page.locator('#board-drawer-tab');
    // El panel puede abrirse solo (por ejemplo al lanzar): se toca la pestaña únicamente si está cerrado.
    const openDock = async () => {
      if ((await drawerTab.getAttribute('aria-expanded')) !== 'true') await drawerTab.click();
      await dock.waitFor({ state: 'visible' });
    };
    await openDock();

    await dock.getByRole('button', { name: 'Modo de iniciativa', exact: true }).click();
    const modal = page.locator('#modal:modal');
    await modal.getByRole('heading', { name: 'Modo de iniciativa' }).waitFor();
    await modal.locator('[data-close]').first().click();
    await modal.waitFor({ state: 'hidden' });

    await dock.getByRole('button', { name: 'Pedir iniciativa', exact: true }).click();
    // Con encuentros preparados sin lanzar, primero aparece la lista para lanzarlos.
    const plainRequest = modal.getByRole('button', { name: 'Solo pedir iniciativa', exact: true });
    const picker = await plainRequest
      .waitFor({ timeout: 3000 })
      .then(() => true)
      .catch(() => false);
    if (picker) {
      await plainRequest.click();
      await modal.waitFor({ state: 'hidden' });
    }
    await dock.getByRole('button', { name: 'Empezar combate', exact: true }).waitFor();
    check(
      'Tablero DM: Pedir iniciativa envía roll-request de iniciativa y suma la party desde el tablero',
      writes.some(e => e.kind === 'roll-request' && e.payload?.type === 'initiative') &&
        filled.combatants.filter(c => c.kind === 'pc').length === 3,
    );

    await page.getByRole('button', { name: 'Editar mapa', exact: true }).click();
    await page.locator('#board-tools [data-tool="enc"]').click();
    const encPanel = page.locator('#board-panel');
    await encPanel.waitFor({ state: 'visible' });
    const panelHasLaunch =
      (await encPanel.getByRole('button', { name: '¡Lanzar!', exact: true }).isVisible()) &&
      (await encPanel.getByRole('button', { name: 'Lanzar y elegir iniciativa', exact: true }).isVisible());
    check('Tablero DM: el panel de Encuentros muestra los botones de lanzamiento', panelHasLaunch);
    await encPanel.locator('[data-action="bd-panel-close"]').click();
    await page.locator('[data-action="bd-edit-toggle"]').click();
    await dock.getByRole('button', { name: 'Cerrar panel', exact: true }).click();
    await dock.waitFor({ state: 'hidden' });

    const g1Pos = await page.evaluate(() => {
      const S = Board._state();
      const t = S.tokens.find(x => x.id === 'g1');
      const r = document.querySelector('#board').getBoundingClientRect();
      const c = Miniatures.boardCell * S.view.s;
      return { x: r.left + S.view.x + (t.x + 0.5) * c, y: r.top + S.view.y + (t.y + 0.5) * c };
    });
    await page.mouse.click(g1Pos.x, g1Pos.y);
    const card = page.locator('#board-card');
    await card.waitFor({ state: 'visible' });
    const cardText = await card.innerText();
    const hasPreparedCard =
      cardText.includes('Preparada · Emboscada del portón') &&
      (await card.getByRole('button', { name: '¡Lanzar!', exact: true }).isVisible()) &&
      (await card.getByRole('button', { name: 'Lanzar y elegir iniciativa', exact: true }).isVisible());
    await card.getByRole('button', { name: '¡Lanzar!', exact: true }).click();
    await page.waitForFunction(() => {
      const staged = Board._state().tokens.filter(t => t.stage?.startsWith('enc:watch:'));
      return staged.length === 2 && staged.every(t => !t.hidden && t.combatant_id);
    });
    if (await page.locator('#encounter-fx').isVisible()) await page.locator('#encounter-fx').click();
    const launchedTokens = boardStore.tokens.filter(t => t.stage?.startsWith('enc:watch:'));
    check(
      'Tablero DM: la ficha preparada muestra botones de lanzamiento y ¡Lanzar! vincula sus fichas',
      hasPreparedCard &&
        launchedTokens.length === 2 &&
        launchedTokens.every(t => !t.hidden && t.combatant_id) &&
        launchedTokens[0].x === 10 &&
        launchedTokens[0].y === 6 &&
        launchedTokens[1].x === 12 &&
        launchedTokens[1].y === 6,
    );

    await openDock();
    await dock.getByRole('button', { name: 'Empezar combate', exact: true }).click();
    await dock.getByRole('button', { name: 'Siguiente turno', exact: true }).waitFor();
    const turnOne = await page.locator('#board-turn').innerText();
    const firstId = filled.encounter?.current_id;
    await dock.getByRole('button', { name: 'Siguiente turno', exact: true }).click();
    await page.waitForFunction(prev => Board._state().party?.encounter?.current_id !== prev, firstId);
    const secondId = filled.encounter?.current_id;
    await dock.getByRole('button', { name: 'Terminar combate', exact: true }).click();
    await dock.getByRole('button', { name: 'Empezar combate', exact: true }).waitFor();
    check(
      'Tablero DM: inicia, avanza y termina el combate desde el tablero',
      turnOne.includes('Ronda 1') &&
        Boolean(firstId) &&
        Boolean(secondId) &&
        firstId !== secondId &&
        filled.encounter?.active === false &&
        !(await page.locator('#board-turn').isVisible()),
    );

    await dock.getByRole('button', { name: 'Botín', exact: true }).click();
    const lootDialog = page.locator('#board-loot-dialog:modal');
    await lootDialog.waitFor({ state: 'visible' });
    await lootDialog.getByRole('button', { name: '+ Agregar botín' }).click();
    await modal.waitFor({ state: 'visible' });
    await modal.getByLabel('Objeto', { exact: true }).fill('Anillo de protección');
    await modal.getByLabel('Cofre o lugar').fill('Cofre del portón');
    await modal.getByRole('button', { name: 'Agregar', exact: true }).click();
    await modal.waitFor({ state: 'hidden' });
    await lootDialog.getByText('Anillo de protección').waitFor();
    await lootDialog
      .locator('.list-row')
      .filter({ hasText: 'Anillo de protección' })
      .getByRole('button', { name: 'Mostrar', exact: true })
      .click();
    await page.waitForFunction(() => !document.querySelector('#board-loot-dialog .tag'));
    await lootDialog.getByRole('button', { name: 'Repartir monedas', exact: true }).click();
    await modal.waitFor({ state: 'visible' });
    await modal.getByLabel('Oro').fill('30');
    await modal.getByRole('button', { name: 'Repartir', exact: true }).click();
    await modal.waitFor({ state: 'hidden' });
    await lootDialog.getByRole('button', { name: 'Listo', exact: true }).click();
    await lootDialog.waitFor({ state: 'hidden' });
    check(
      'Tablero DM: Botín agrega, muestra y reparte monedas sin salir del tablero',
      filled.loot.length === 1 &&
        filled.loot[0].name === 'Anillo de protección' &&
        filled.loot[0].hidden === false &&
        // 30 po entre los cuatro personajes de la mesa de prueba: 7 po cada uno.
        writes.filter(e => e.kind === 'gold').length === 4 &&
        writes.filter(e => e.kind === 'gold').every(e => e.payload.gp === 7),
      JSON.stringify({ loot: filled.loot, gold: writes.filter(e => e.kind === 'gold') }),
    );

    await page.getByRole('button', { name: 'Cerrar el tablero', exact: true }).click();
    await page.getByRole('tab', { name: /^Campaña/ }).click();
    const lootPanelText = await page.locator('[data-dm-slot="extras"]').innerText();
    check(
      'Tablero DM: el botín editado en el tablero se refleja en la pantalla del DM',
      lootPanelText.includes('Cofre del portón') &&
        lootPanelText.includes('Anillo de protección') &&
        !lootPanelText.includes('Oculto'),
    );

    await page.getByRole('button', { name: 'Tablero', exact: true }).click();
    await page.waitForFunction(() => globalThis.Board?._state().mapId === 'castle');
    await page.getByRole('button', { name: 'Ver como jugador', exact: true }).click();
    await openDock();
    const playerHiddenControls =
      (await dock.getByRole('button', { name: 'Pedir iniciativa', exact: true }).count()) === 0 &&
      (await dock.getByRole('button', { name: 'Empezar combate', exact: true }).count()) === 0 &&
      (await dock.getByRole('button', { name: 'Botín', exact: true }).count()) === 0;
    check('Tablero DM: Ver como jugador oculta controles de combate y botín del DM', playerHiddenControls);
    await dock.getByRole('button', { name: 'Cerrar panel', exact: true }).click();
    await page.getByRole('button', { name: 'Vista DM', exact: true }).click();

    await page.setViewportSize({ width: 390, height: 844 });
    for (const style of ['clean', 'pixel']) {
      await page.getByRole('button', { name: 'Editar mapa', exact: true }).click();
      await page.getByRole('button', { name: 'Ajustes del tablero', exact: true }).click();
      await modal.getByLabel('Estilo de la interfaz').selectOption(style);
      await modal.locator('[data-close]').first().click();
      await modal.waitFor({ state: 'hidden' });
      await page.locator('[data-action="bd-edit-toggle"]').click();

      const mapClear = !(await dock.isVisible());
      await openDock();
      const dockMetrics = await dock.evaluate(el => {
        const rect = el.getBoundingClientRect();
        const body = el.querySelector('.board-dock-body');
        const buttons = [...el.querySelectorAll('button')].filter(b => b.checkVisibility({ visibilityProperty: true }));
        return {
          fits: rect.left >= 0 && rect.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth,
          bodyScroll: body.scrollWidth <= body.clientWidth + 1,
          targets: buttons.every(b => {
            const r = b.getBoundingClientRect();
            return r.width >= 40 && r.height >= 40;
          }),
        };
      });
      await dock.getByRole('button', { name: 'Botín', exact: true }).click();
      await lootDialog.waitFor({ state: 'visible' });
      const lootMetrics = await lootDialog.evaluate(el => {
        const rect = el.getBoundingClientRect();
        const body = el.querySelector('.ui-dialog-body');
        const buttons = [...el.querySelectorAll('button')].filter(b => b.checkVisibility({ visibilityProperty: true }));
        return {
          fits:
            rect.left >= 0 &&
            rect.right <= innerWidth &&
            rect.top >= 0 &&
            rect.bottom <= innerHeight &&
            document.documentElement.scrollWidth <= innerWidth,
          bodyScroll: body.scrollWidth <= body.clientWidth + 1,
          targets: buttons.every(b => {
            const r = b.getBoundingClientRect();
            return r.width >= 40 && r.height >= 40;
          }),
        };
      });
      await lootDialog.getByRole('button', { name: 'Listo', exact: true }).click();
      await lootDialog.waitFor({ state: 'hidden' });
      await dock.getByRole('button', { name: 'Cerrar panel', exact: true }).click();
      await dock.waitFor({ state: 'hidden' });

      check(
        `Tablero DM: en teléfono (390px, ${style}) el combate y el botín entran sin desborde y con botones de 40px`,
        mapClear &&
          dockMetrics.fits &&
          dockMetrics.bodyScroll &&
          dockMetrics.targets &&
          lootMetrics.fits &&
          lootMetrics.bodyScroll &&
          lootMetrics.targets,
        JSON.stringify({ mapClear, dockMetrics, lootMetrics }),
      );
    }
  } finally {
    await context.close();
  }
}

module.exports = regression;
module.exports.screenContext = screenContext;
module.exports.dmUrl = dmUrl;
module.exports.EMPTY = EMPTY;
module.exports.tabs = tabs;
