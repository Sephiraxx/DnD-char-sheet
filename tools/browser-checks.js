// Flujo real de los docks con tres clientes y eventos en memoria (sin Supabase).
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');

module.exports = async function boardChecks(browser, base, check, errors, evidence = false) {
  const fixture = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/fixtures/wizard-3.json'), 'utf8'));
  const characters = ['Lyra', 'Bram', 'Tizne'].map((name, i) => ({
    id: 'c' + (i + 1),
    owner_id: 'p' + (i + 1),
    name,
    data: { ...fixture, name },
  }));
  const party = {
    campaign: { id: 'checks', name: 'Pruebas en la cripta', dm_id: 'dm', settings: {} },
    characters,
    members: [],
    secrets: [{ combatant_id: 'goblin', monster_id: 'goblin', hp: 7, max_hp: 7, ac: 15 }],
    combatants: [{ id: 'goblin', kind: 'monster', name: 'Trasgo', init: 10, status: 'ileso', conditions: [] }],
    encounter: null,
    loot: [],
    homebrew: [],
  };
  const board = {
    board: { campaign_id: 'checks', map_id: 'map' },
    maps: [
      {
        id: 'map',
        name: 'Cripta',
        sort: 0,
        grid: { cols: 12, rows: 8, vision: { los: false } },
        terrain: { cells: 'f'.repeat(96), walls: [] },
        fog: { on: false },
      },
    ],
    tokens: [
      { id: 't1', map_id: 'map', kind: 'pc', character_id: 'c1', name: 'Lyra', x: 3, y: 4, size: 1 },
      { id: 't2', map_id: 'map', kind: 'pc', character_id: 'c2', name: 'Bram', x: 5, y: 4, size: 1 },
      { id: 'tg', map_id: 'map', kind: 'monster', combatant_id: 'goblin', name: 'Trasgo', x: 8, y: 3, size: 1 },
    ],
  };
  const feed = [],
    pages = {},
    contexts = [],
    shots = [];
  let serial = 8000;
  const snapshot = who => ({ ...party, secrets: who === 'dm' ? party.secrets : [] });
  const post = async (who, kind, payload, options = {}) => {
    const event = {
      id: ++serial,
      campaign_id: 'checks',
      author_id: who,
      created_at: new Date().toISOString(),
      kind,
      payload,
      target_character: options.target || null,
      visibility: options.visibility || 'all',
      applied_at: null,
    };
    feed.unshift(event);
    await Promise.all(
      Object.entries(pages)
        .filter(([id]) => event.visibility === 'all' || id === 'dm')
        .map(([, page]) =>
          page.evaluate(ev => window.checksChanged?.('events', { eventType: 'INSERT', new: ev }), event),
        ),
    );
    return event;
  };
  const capture = async (page, title) => {
    if (evidence) shots.push({ title, data: (await page.screenshot()).toString('base64') });
  };
  const open = async (who, options) => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      serviceWorkers: 'block',
      ...options,
    });
    contexts.push(context);
    context.setDefaultTimeout(15000);
    await context.addInitScript(() => {
      if (!localStorage.getItem('dnd-dice-mode')) localStorage.setItem('dnd-dice-mode', 'auto');
    });
    await context.exposeFunction('checksParty', () => snapshot(who));
    await context.exposeFunction('checksBoard', () => board);
    await context.exposeFunction('checksEvents', () =>
      feed.filter(e => !e.payload.boardOnly && (e.visibility === 'all' || who === 'dm' || e.author_id === who)),
    );
    await context.exposeFunction('checksPost', (kind, payload, opts) => post(who, kind, payload, opts));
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
        enabled: true, user: async () => ({id: '${who}'}), hasSession: () => false,
        party: checksParty, board: checksBoard, events: checksEvents,
        post: async (_, kind, payload, opts) => checksPost(kind, payload, opts),
        resolveAttack: async (id, total, natural, label, attacker) => {
          await checksPost('attack', { total, natural, label, attacker, hit: true, targetId: id });
          return { hit: true, name: 'Trasgo' };
        },
        subscribe: async (_, handler) => { window.checksChanged = handler; return () => {}; },
        subscribeBoard: async () => ({send() {}, close() {}}),
        preparedEncounters: async () => [], spellZones: async () => [],
        addTokens: async () => [], hiddenTurnsReady: async () => true,
        reconcile: async key => ({ action: 'none', link: Cloud.link(key) }),
        changed() {}, pendingCommands: async () => [], flush: async () => true,
      });`,
      }),
    );
    const page = await context.newPage();
    page.on('pageerror', e => {
      errors.push(`Pruebas (${who}): ${e.message}`);
    });
    if (who === 'dm') {
      await page.goto(base + 'dm.html#checks');
      await page.waitForFunction(() => !!party && !!window.checksChanged);
    } else {
      await page.goto(base + 'app.html');
      await page.evaluate(
        ({ data, characterId }) => {
          const id = CharacterStorage.add(Rules.validate(data));
          localStorage.setItem('dnd-party-active-v1', id);
          Cloud.setLink(CharacterStorage.activeKey(), {
            campaignId: 'checks',
            campaignName: 'Pruebas en la cripta',
            characterId,
          });
        },
        { data: characters[Number(who.slice(1)) - 1].data, characterId: 'c' + who.slice(1) },
      );
      await page.goto(base + 'app.html?checks#combat');
      await page.waitForFunction(() => !!window.checksChanged);
    }
    pages[who] = page;
    await page.evaluate(() => actions['board-open']());
    await page.waitForFunction(() => window.Board?._state().mapId === 'map');
    await page.evaluate(() => {
      window.checksBubbleTexts = [];
      const drawText = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
        if (this.canvas.id === 'board' && /^\d+(?: [✓✗])?$/.test(text))
          checksBubbleTexts.push({ text, at: performance.now() });
        return drawText.call(this, text, ...args);
      };
    });
    return page;
  };
  try {
    const dm = await open('dm'),
      player = await open('p1'),
      other = await open('p2');
    await dm.getByRole('button', { name: 'Mesa', exact: true }).click();
    await player.getByRole('button', { name: 'Acciones', exact: true }).click();
    await dm.evaluate(() => {
      Board._state().sel = 't1';
      Board.refresh();
    });
    await dm.locator('#board-dock [data-action=request]').click();
    check(
      'Pruebas: seleccionar un personaje lo preselecciona y ordena primero los que tienen ficha en el mapa',
      (await dm.locator('[name=target]:checked').count()) === 1 &&
        (await dm.locator('[name=target][value=c1]').isChecked()) &&
        (await dm.locator('[name=target]').last().getAttribute('value')) === 'c3',
    );
    await dm.locator('#modal [data-close]').first().click();
    await dm.evaluate(() => {
      Board._state().sel = null;
      Board.refresh();
    });
    await player.locator('#board-dock [data-action=board-check]').click();
    check(
      'Pruebas: el selector del tablero ofrece 18 habilidades, 6 pruebas, 6 salvaciones e iniciativa',
      (await player.locator('.check-picker button').count()) === 31,
    );
    await capture(player, 'Jugador · Tirar prueba');
    await player.locator('[data-action=board-check-roll][data-id=stealth]').click();
    await player.locator('#dialog-form .physical-dice summary').click();
    await player.locator('[name=myD20]').fill('12');
    await player.locator('#dialog-form button[type=submit]').click();
    if (await player.locator('#form-error').textContent())
      throw Error(await player.evaluate(() => document.getElementById('form-error').textContent));
    await player.waitForFunction(() => !document.getElementById('modal').open);
    check(
      'Pruebas: Sigilo desde el tablero comparte el d20 físico como la ficha',
      feed.some(e => e.kind === 'roll' && e.payload.label === 'Sigilo' && e.payload.physical),
    );
    // Plegado: un nuevo pedido debe expandir ambos docks.
    await player.getByRole('button', { name: 'Cerrar panel', exact: true }).click();
    check(
      'HUD: los cajones de ambos jugadores están cerrados antes del pedido',
      (await player.locator('#board-drawer-tab').getAttribute('aria-expanded')) === 'false' &&
        (await other.locator('#board-drawer-tab').getAttribute('aria-expanded')) === 'false',
    );
    await dm.locator('#board-dock [data-action=request]').click();
    await dm.locator('[name=target][value=c3]').uncheck();
    await dm.locator('[name=what]').selectOption('skill:perception');
    await dm.locator('[name=dc]').fill('15');
    await dm.locator('[name=showDc]').check();
    await dm.locator('#dialog-form button[type=submit]').click();
    await dm.waitForFunction(() => !document.getElementById('modal').open);
    const request = feed.find(e => e.kind === 'roll-request');
    check(
      'Pruebas: el DM pide Percepción CD 15 a dos personajes mediante payload.targets',
      request?.target_character === null && request.payload.targets.join() === 'c1,c2' && request.payload.dc === 15,
    );
    for (const page of [player, other])
      await page.locator('#board-dock .request').filter({ hasText: 'El DM pide: Percepción · CD 15' }).waitFor();
    check(
      'Pruebas: ambos jugadores reciben el banner en el tablero y se expande el dock',
      (await player.locator('#board-dock .request').isVisible()) &&
        (await other.locator('#board-dock .request').isVisible()),
    );
    check(
      'Pruebas: la tarjeta del DM muestra ambos personajes esperando',
      (await dm.locator('#board-dock .board-check-results').innerText()).match(/esperando…/g)?.length === 3,
    );
    await capture(player, 'Jugador · Pedido del DM');
    for (const [page, die] of [
      [player, '20'],
      [other, '1'],
    ]) {
      await page.locator('#board-dock .request [data-action=table-answer]').click();
      await page.locator('#dialog-form .physical-dice summary').click();
      await page.locator('[name=myD20]').fill(die);
      await page.locator('#dialog-form button[type=submit]').click();
      await page.waitForFunction(() => !document.getElementById('modal').open);
      await page.locator('#board-dock .request').waitFor({ state: 'detached' });
    }
    const card = dm.locator('#board-dock .board-check-results');
    await card.filter({ hasText: 'Prueba grupal: superada' }).waitFor();
    check(
      'Pruebas: el DM ve ambos resultados, naturales, físicos y la prueba grupal',
      (await card
        .getByText(/Lyra:.*nat 20.*físico/)
        .getByRole('img', { name: 'Superada' })
        .count()) === 1 &&
        (await card
          .getByText(/Bram:.*nat 1/)
          .getByRole('img', { name: 'Fallada' })
          .count()) === 1,
    );
    await capture(dm, 'DM · Resultados y prueba grupal');
    await player.waitForFunction(() => checksBubbleTexts.some(x => x.text.includes('✗')));
    check(
      'Pruebas: la respuesta dibuja una burbuja con total y resultado contra la CD',
      await player.evaluate(() => checksBubbleTexts.some(x => x.text.includes('✗'))),
    );
    await capture(player, 'Mapa · Burbuja de resultado');
    // Elegir la criatura mediante el mismo estado que actualiza el click en la ficha.
    await dm.evaluate(() => {
      Board._state().sel = 'tg';
      Board.refresh();
    });
    await dm.locator('#board-dock [data-action=board-creature-check]').click();
    await dm.locator('[data-action=board-creature-roll][data-id=stealth]').click();
    await dm.locator('#dialog-form .physical-dice summary').click();
    await dm.locator('[name=myD20]').fill('12');
    await dm.locator('#dialog-form button[type=submit]').click();
    await dm.waitForFunction(() => !document.getElementById('modal').open);
    const creatureRoll = feed.find(e => e.kind === 'roll' && e.payload.combatantId === 'goblin');
    check(
      'Pruebas: la criatura tira con el bono del bloque y publica solo para el DM',
      creatureRoll?.visibility === 'dm' && creatureRoll.payload.label === 'Sigilo' && creatureRoll.payload.bonus === 6,
    );
    // Defensa adicional: una respuesta secreta jamás dibuja una burbuja en el cliente jugador.
    await player.evaluate(() => {
      checksBubbleTexts.length = 0;
      Board.onRoll({
        id: 'secret',
        kind: 'roll-response',
        visibility: 'dm',
        payload: { characterId: 'c1', total: 99 },
      });
    });
    await player.waitForTimeout(120);
    check(
      'Pruebas: el tablero del jugador no dibuja respuestas secretas',
      !(await player.evaluate(() => checksBubbleTexts.some(x => x.text === '99'))),
    );
    await dm.locator('#board-dock [data-action=board-check-dismiss]').click();
    check(
      'Pruebas: Cerrar descarta el pedido localmente sin publicar eventos',
      (await dm.locator('#board-dock .board-check-results').count()) === 0 &&
        feed.filter(e => e.kind === 'roll-request').length === 1,
    );
    await dm.locator('#board-dock [data-action=request]').click();
    await dm.locator('[name=target][value=c2]').uncheck();
    await dm.locator('[name=target][value=c3]').uncheck();
    await dm.locator('[name=what]').selectOption('skill:perception');
    await dm.locator('#dialog-form button[type=submit]').click();
    await dm.waitForFunction(() => !document.getElementById('modal').open);
    await player.locator('#board-dock .request').filter({ hasText: 'El DM pide: Percepción' }).waitFor();
    await player.locator('#board-dock .request [data-action=table-answer]').click();
    await player.locator('#dialog-form button[type=submit]').click();
    await player.waitForFunction(() => !document.getElementById('modal').open);
    await player.locator('#roll-fx .roll-card').waitFor();
    const fxHostState = () =>
      player.evaluate(() => {
        const box = document.getElementById('roll-fx');
        const card = box?.querySelector('.roll-card');
        return Boolean(box?.isConnected && card && !box.closest('dialog:not([open])'));
      });
    const visibleAtClose = await fxHostState();
    await player.waitForTimeout(1500);
    const visibleAfterWait = await fxHostState();
    check(
      'Pruebas: al responder un pedido con dados automáticos, la tarjeta de tirada sigue visible al cerrarse el diálogo',
      visibleAtClose && visibleAfterWait,
    );
    await dm.locator('#board-dock [data-action=board-check-dismiss]').click();
    await dm.evaluate(() => {
      const S = Board._state();
      S.tokens.find(t => t.id === 'tg').x = 8;
      S.tokens.find(t => t.id === 'tg').y = 3;
      S.terrain = BoardCore.paint(S.grid, S.terrain, [[9, 3]], 'L');
      S.locks = { '9,3': BoardCore.normLock({ breakDC: 5 }) };
      S.sel = 'tg';
      Board.refresh();
    });
    await dm.locator('#board-dock [data-action=bd-door-creature]').click();
    await dm.getByRole('button', { name: 'Derribarla', exact: true }).click();
    await dm.locator('.physical-dice summary').click();
    await dm.locator('[name=myD20]').fill('10');
    await dm.getByRole('button', { name: 'Tirar', exact: true }).click();
    await dm.waitForFunction(() => Board._state().locks['9,3']?.broken);
    check(
      'Puertas: la criatura derriba desde su dock con el bono del bloque y la deja rota y abierta',
      await dm.evaluate(
        () =>
          Board._state().terrain[3 * Board._state().grid.cols + 9] === 'O' &&
          Board._state().doorNotices.some(n => n.text.includes('total 9') && n.text.includes('golpe fuerte')),
      ),
    );
    await require('./browser-dice')({ browser, check, dm, player, other, feed, post, open });
    if (evidence) {
      fs.mkdirSync(path.join(ROOT, '.tmp-test/checks'), { recursive: true });
      const montage = await browser.newPage({ viewport: { width: 1920, height: 1414 }, deviceScaleFactor: 1 });
      await montage.setContent(
        '<html><style>body{margin:0;background:#08171b;color:#f3e4c3;font:18px system-ui;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px;box-sizing:border-box}figure{margin:0}figcaption{height:32px;padding:4px 8px;box-sizing:border-box}img{display:block;width:100%}</style>' +
          shots
            .map(
              x =>
                '<figure><figcaption>' +
                x.title +
                '</figcaption><img src="data:image/png;base64,' +
                x.data +
                '"></figure>',
            )
            .join('') +
          '</html>',
      );
      await montage.screenshot({ path: path.join(ROOT, '.tmp-test/checks/board-checks.png'), fullPage: true });
      await montage.close();
    }
  } finally {
    await Promise.all(contexts.map(c => c.close()));
  }
};
