// Flujo real de criaturas con ficha de combate desde el tablero del DM (dock + animaciones de conjuros en vivo).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { load, LOGIC } = require('../test/load');

const ROOT = path.join(__dirname, '..');
const pcFixture = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/fixtures/wizard-3.json'), 'utf8'));
const breathFixture = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/fixtures/stat-block-creature.json'), 'utf8'));

module.exports = async function dmBlockBoard(browser, base, check, errors) {
  const { Rules, Homebrew, FriendlyNPC, PartyView, BestiaryBlocks, OfficialContentData } = load([
    ...LOGIC,
    'monsters-data.js',
    'bestiary-blocks.js',
    'friendly-npcs.js',
    'party-view.js',
  ]);

  const cambionRaw = OfficialContentData.monsters.find(m => /cambion/i.test(m.name));
  assert.ok(cambionRaw, 'Cambion debe existir en OfficialContentData');
  const cambionData = JSON.parse(
    JSON.stringify(
      Rules.validate(
        FriendlyNPC.fromBlock(Homebrew.blockFor(BestiaryBlocks.toCreature(cambionRaw)), {
          name: 'Cambion',
          combatSheet: { temp: true, monsterId: cambionRaw.id },
        }),
      ),
    ),
  );
  const breathData = JSON.parse(
    JSON.stringify(
      Rules.validate(
        FriendlyNPC.fromBlock(Homebrew.blockFor(breathFixture), {
          name: breathFixture.name,
          combatSheet: { temp: true, monsterId: 'wyrmling' },
        }),
      ),
    ),
  );
  const allyData = JSON.parse(
    JSON.stringify(
      Rules.validate(
        FriendlyNPC.fromBlock(Homebrew.blockFor(breathFixture), {
          name: 'Capitán aliado',
          friendly: true,
        }),
      ),
    ),
  );

  const campaignId = 'dm-block-board';
  const mapId = 'cripta';
  const now = new Date().toISOString();
  const pcRow = {
    id: 'pc-1',
    owner_id: 'p1',
    name: 'Lyra',
    updated_at: now,
    data: { ...structuredClone(pcFixture), name: 'Lyra' },
  };
  const allyRow = { id: 'ally-1', owner_id: 'dm', name: allyData.name, updated_at: now, data: allyData };
  const cambionRow = { id: 'cambion-1', owner_id: 'dm', name: 'Cambion', updated_at: now, data: cambionData };
  const breathRow = { id: 'breath-1', owner_id: 'dm', name: breathData.name, updated_at: now, data: breathData };

  const cambionSummary = PartyView.summarize(cambionData);
  const breathSummary = PartyView.summarize(breathData);

  const partyStore = {
    campaign: { id: campaignId, name: 'Cripta del Cambion', code: 'CAMBIO', dm_id: 'dm', settings: {} },
    characters: [pcRow, allyRow],
    enemyNpcs: [cambionRow, breathRow],
    members: [{ user_id: 'p1', display_name: 'Sofía' }],
    combatants: [
      { id: 'pc-1', character_id: 'pc-1', kind: 'pc', name: 'Lyra', init: 18, status: 'ileso', conditions: [] },
      {
        id: 'ally-1',
        character_id: 'ally-1',
        kind: 'pc',
        name: allyData.name,
        init: 15,
        status: 'ileso',
        conditions: [],
      },
      {
        id: 'cambion-1',
        character_id: 'cambion-1',
        kind: 'monster',
        name: 'Cambion',
        init: 14,
        hidden: false,
        status: 'ileso',
        conditions: [],
      },
      {
        id: 'breath-1',
        character_id: 'breath-1',
        kind: 'monster',
        name: breathData.name,
        init: 10,
        hidden: false,
        status: 'ileso',
        conditions: [],
      },
      // Monstruo sin ficha (038): el secreto dice qué bloque usa y guarda su estado.
      {
        id: 'cambion-rt',
        kind: 'monster',
        name: 'Cambion sin ficha',
        init: 12,
        hidden: false,
        status: 'ileso',
        conditions: [],
      },
    ],
    secrets: [
      { combatant_id: 'cambion-rt', hp: 82, max_hp: 82, ac: 19, saves: {}, monster_id: cambionRaw.id, state: {} },
      {
        combatant_id: 'cambion-1',
        hp: cambionSummary.hp,
        max_hp: cambionSummary.maxHP,
        ac: cambionSummary.ac,
        saves: Object.fromEntries(cambionSummary.saves),
      },
      {
        combatant_id: 'breath-1',
        hp: breathSummary.hp,
        max_hp: breathSummary.maxHP,
        ac: breathSummary.ac,
        saves: Object.fromEntries(breathSummary.saves),
      },
    ],
    loot: [],
    homebrew: [],
    encounter: { active: true, round: 1, current_id: 'cambion-1', initiative_mode: 'individual', updated_at: now },
  };

  const boardStore = {
    board: { campaign_id: campaignId, map_id: mapId },
    maps: [
      {
        id: mapId,
        name: 'Cripta',
        sort: 0,
        grid: { cols: 14, rows: 10, vision: { los: false } },
        terrain: { cells: 'f'.repeat(140), props: [], walls: [] },
        fog: { on: false },
      },
    ],
    tokens: [
      {
        id: 'tok-pc',
        map_id: mapId,
        kind: 'pc',
        character_id: 'pc-1',
        combatant_id: 'pc-1',
        name: 'Lyra',
        x: 7,
        y: 4,
        size: 1,
      },
      {
        id: 'tok-cambion',
        map_id: mapId,
        kind: 'monster',
        character_id: 'cambion-1',
        combatant_id: 'cambion-1',
        name: 'Cambion',
        x: 5,
        y: 4,
        size: 1,
      },
      {
        id: 'tok-cambion-rt',
        map_id: mapId,
        kind: 'monster',
        combatant_id: 'cambion-rt',
        name: 'Cambion sin ficha',
        x: 2,
        y: 7,
        size: 1,
      },
      {
        id: 'tok-breath',
        map_id: mapId,
        kind: 'monster',
        character_id: 'breath-1',
        combatant_id: 'breath-1',
        name: breathData.name,
        x: 9,
        y: 4,
        size: 1,
      },
      {
        id: 'tok-ally',
        map_id: mapId,
        kind: 'pc',
        character_id: 'ally-1',
        combatant_id: null,
        name: allyData.name,
        x: 4,
        y: 7,
        size: 1,
      },
    ],
  };

  const feed = [];
  const monsterStates = [];
  const boardMessages = [];
  let seq = 5000;
  let dmPage = null;
  let playerPage = null;

  const partyFor = who => ({
    ...structuredClone(partyStore),
    viewerIsDM: who === 'dm',
    secrets: who === 'dm' ? structuredClone(partyStore.secrets) : [],
    enemyNpcs: who === 'dm' ? structuredClone(partyStore.enemyNpcs) : [],
  });

  const emitChange = (table, payload, visibility = 'all', author = 'dm') => {
    const targets = [];
    if (dmPage) for (const frame of dmPage.frames()) targets.push(frame);
    if (playerPage && (visibility === 'all' || author === 'p1')) targets.push(playerPage);
    return Promise.all(
      targets.map(target =>
        target.evaluate(([t, p]) => window.__partyDispatch?.(t, p), [table, payload]).catch(() => {}),
      ),
    );
  };

  const postEvent = async (who, _camp, kind, payload = {}, opts = {}) => {
    const ev = {
      id: ++seq,
      campaign_id: campaignId,
      author_id: who,
      created_at: new Date().toISOString(),
      kind,
      payload,
      target_character: opts.target || null,
      visibility: opts.visibility || 'all',
      applied_at: null,
    };
    if (!payload?.boardOnly) feed.unshift(ev);
    await emitChange('events', { eventType: 'INSERT', new: ev }, ev.visibility, who);
    return ev;
  };

  const broadcastBoard = async (senderSubId, msg) => {
    boardMessages.push({ senderSubId, msg: structuredClone(msg) });
    const targets = [];
    if (dmPage) for (const frame of dmPage.frames()) targets.push(frame);
    if (playerPage) targets.push(playerPage);
    await Promise.all(
      targets.map(target =>
        target.evaluate(([sId, m]) => window.__boardDispatch?.(sId, m), [senderSubId, msg]).catch(() => {}),
      ),
    );
  };

  const saveChar = (characterId, data) => {
    const row = [...partyStore.characters, ...partyStore.enemyNpcs].find(r => r.id === characterId);
    if (!row) return;
    row.data = structuredClone(data);
    row.updated_at = new Date().toISOString();
    // Como Supabase: la pantalla del DM recibe el cambio de la ficha guardada (no el iframe que la guardó).
    dmPage
      ?.evaluate(p => window.__partyDispatch?.('characters', p), { eventType: 'UPDATE', new: structuredClone(row) })
      .catch(() => {});
  };

  const cloudBody = who =>
    fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8') +
    `
    (() => {
      const partyHandlers = [];
      const boardReceivers = new Map();
      window.__partyDispatch = (table, payload) => {
        for (const fn of [...partyHandlers]) fn(table, payload);
      };
      window.__boardDispatch = (senderId, msg) => {
        for (const [id, rec] of [...boardReceivers]) {
          if (id !== senderId) rec.onMessage?.(structuredClone(msg));
        }
      };
      Object.assign(Cloud, {
        enabled: true,
        hasSession: () => false,
        user: async () => ({ id: '${who}' }),
        party: () => busParty(),
        board: () => busBoard(),
        events: () => busEvents(),
        post: (c, k, p, o) => busPost(c, k, p, o),
        subscribe: async (_, handler) => {
          partyHandlers.push(handler);
          return () => {
            const idx = partyHandlers.indexOf(handler);
            if (idx >= 0) partyHandlers.splice(idx, 1);
          };
        },
        subscribeBoard: async (_, handler, onMessage, onConnection) => {
          const subId = '${who}-' + Math.random().toString(36).slice(2);
          boardReceivers.set(subId, { handler, onMessage });
          onConnection?.(true);
          return {
            connected: true,
            send: m => busBoardSend(subId, m),
            close: () => boardReceivers.delete(subId),
          };
        },
        broadcastBoardSpell: async (_, payload) => busBoardSend('http-${who}', payload),
        broadcastSpellTargets: async () => {},
        updateMonsterState: (id, st) => busMonsterState(id, st),
        preparedEncounters: async () => [],
        spellZones: async () => [],
        addTokens: async () => [],
        hiddenTurnsReady: async () => true,
        applyUnloadedEnemyDamage: async () => false,
        libraryBooks: async () => [],
        myDmTables: async () => [],
        pendingCommands: async () => [],
        markApplied: async () => {},
        flush: async () => true,
        reconcile: async key => ({ action: 'none', link: Cloud.link(key) }),
        changed: (key, data) => {
          const l = Cloud.link(key);
          if (l?.characterId) busSaveChar(l.characterId, data);
        },
      });
    })();`;

  const wireContext = async (context, who) => {
    context.setDefaultTimeout(12000);
    await context.addInitScript(() => {
      localStorage.setItem('dnd-dice-mode', 'auto');
      localStorage.setItem('dnd-ui-style', 'clean');
    });
    await context.exposeFunction('busParty', () => partyFor(who));
    await context.exposeFunction('busBoard', () => structuredClone(boardStore));
    await context.exposeFunction('busEvents', () =>
      structuredClone(feed.filter(e => e.visibility === 'all' || who === 'dm' || e.author_id === who)),
    );
    await context.exposeFunction('busPost', (c, k, p, o) => postEvent(who, c, k, p, o));
    await context.exposeFunction('busBoardSend', (subId, m) => broadcastBoard(subId, m));
    await context.exposeFunction('busSaveChar', (id, data) => saveChar(id, data));
    await context.exposeFunction('busMonsterState', (id, st) => {
      monsterStates.push({ id, state: structuredClone(st) });
      const secret = partyStore.secrets.find(x => x.combatant_id === id);
      if (secret) secret.state = structuredClone(st);
    });
    await context.route('**/config.js', route =>
      route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
    );
    await context.route('**/cloud.js', route =>
      route.fulfill({ contentType: 'application/javascript', body: cloudBody(who) }),
    );
  };

  const dmContext = await browser.newContext({
    viewport: { width: 1600, height: 1000 },
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });
  const playerContext = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });

  const watch = (page, label) => {
    page.on('pageerror', err => errors.push(`Tablero bloque (${label}): ${err.message}`));
    page.on('console', msg => {
      if (msg.type() === 'error' && !msg.location().url.endsWith('/favicon.ico'))
        errors.push(`Tablero bloque (${label}): ${msg.text()}`);
    });
  };

  try {
    await wireContext(dmContext, 'dm');
    await wireContext(playerContext, 'p1');

    dmPage = await dmContext.newPage();
    watch(dmPage, 'DM');
    await dmPage.goto(`${base}dm.html#${campaignId}`);
    await dmPage.getByRole('button', { name: 'Tablero', exact: true }).click();
    await dmPage.waitForFunction(m => window.Board?._state().mapId === m && Boolean(Board._state().channel), mapId);

    playerPage = await playerContext.newPage();
    watch(playerPage, 'Jugador');
    await playerPage.goto(`${base}app.html`);
    await playerPage.evaluate(
      ({ row, camp }) => {
        const id = CharacterStorage.add(Rules.validate(row.data));
        localStorage.setItem('dnd-party-active-v1', id);
        Cloud.setLink(CharacterStorage.activeKey(), {
          campaignId: camp.id,
          campaignName: camp.name,
          code: camp.code,
          characterId: row.id,
        });
      },
      { row: pcRow, camp: partyStore.campaign },
    );
    await playerPage.goto(`${base}app.html?${campaignId}#combat`);
    await playerPage.getByRole('button', { name: 'Tablero', exact: true }).click();
    await playerPage.waitForFunction(
      m => Boolean(window.BoardSpellFX && window.Board?._state().mapId === m && Board._state().channel),
      mapId,
    );

    const instrumentFX = page =>
      page.evaluate(() => {
        window.__drawnSpells = [];
        for (const fn of ['drawAir', 'drawGround']) {
          const orig = BoardSpellFX[fn];
          BoardSpellFX[fn] = function (ctx, event, ...rest) {
            if (event?.id) window.__drawnSpells.push(event.id);
            return orig.call(this, ctx, event, ...rest);
          };
        }
      });
    await instrumentFX(dmPage);
    await instrumentFX(playerPage);

    const tapCell = async (page, loc, gx, gy) => {
      const at = await loc.locator('#board').evaluate(
        (_canvas, [x, y]) => {
          const { view } = Board._state();
          const cell = view.s * Miniatures.boardCell;
          return { x: view.x + (x + 0.5) * cell, y: view.y + (y + 0.5) * cell };
        },
        [gx, gy],
      );
      const box = await loc.locator('#board').boundingBox();
      await page.mouse.click(box.x + at.x, box.y + at.y);
    };

    // Acciones del dock: la ficha del PNJ carga con el aviso «solo el diálogo» y su contenido no se ve.
    const dialogOnlyState = async (frame, sheet) => ({
      flag: await frame.evaluate(
        () =>
          document.body.classList.contains('sheet-dialog-only') &&
          new URLSearchParams(location.search).get('solo') === 'dialogo',
      ),
      sheetVisible: await sheet.locator('.workspace').isVisible(),
      panelOnly: await dmPage
        .locator('#dm-ally-control')
        .evaluate(
          panel =>
            panel.classList.contains('dm-ally-dialog-only') &&
            getComputedStyle(panel.querySelector('.ui-dialog-head')).display === 'none',
        ),
    });
    const dialogOnlyShown = st => st.flag && !st.sheetVisible && st.panelOnly;

    // 1. Reproducción: desde Controlar (iframe), lanzar Orden imperiosa sobre Lyra emite spell-fx y ambos tableros la dibujan.
    await tapCell(dmPage, dmPage, 5, 4);
    // El panel de la mesa empieza plegado: el DM lo abre con su pestaña.
    if ((await dmPage.locator('#board-drawer-tab').getAttribute('aria-expanded')) !== 'true')
      await dmPage.locator('#board-drawer-tab').click();
    await dmPage.locator('#board-dock [data-action=npc-control]').click();
    const frameEl = dmPage.locator('#dm-ally-control iframe');
    const sheet = frameEl.contentFrame();
    const frame = await (await frameEl.elementHandle()).contentFrame();
    await sheet.locator('.stat-block').waitFor();
    await frame.waitForFunction(() => Boolean(window.BoardPlayer && TableUI.ready?.()));

    await sheet.locator('[data-action=cast][data-id=command]').click();
    await sheet.locator('#board-casting .bc-aim').waitFor();
    await frame.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await tapCell(dmPage, sheet, 7, 4);
    await sheet.locator('#board-casting [data-bc=confirm]').click();
    await sheet.locator('#board-casting .bc-result').waitFor();

    await dmPage.waitForFunction(
      () => Board._state().spellCasts.some(c => c.id === 'command') && window.__drawnSpells.includes('command'),
    );
    await playerPage.waitForFunction(
      () => Board._state().spellCasts.some(c => c.id === 'command') && window.__drawnSpells.includes('command'),
    );
    check(
      'Ficha controlada: lanzar Orden imperiosa transmite spell-fx y se dibuja en el tablero del DM y del jugador',
      boardMessages.some(m => m.msg.t === 'spell-fx' && m.msg.cast?.id === 'command') &&
        (await dmPage.evaluate(() => window.__drawnSpells.includes('command'))) &&
        (await playerPage.evaluate(() => window.__drawnSpells.includes('command'))),
    );

    // 2. Dock del DM para criatura con ficha de combate: estadísticas, ataques, conjuros y Controlar secundario.
    await dmPage.locator('#dm-ally-control [data-close]').first().click();
    await dmPage.locator('#dm-ally-control').waitFor({ state: 'hidden' });
    await dmPage.waitForFunction(() => document.querySelector('#board-dock')?.innerText.includes('Fire Ray'));
    const dock = dmPage.locator('#board-dock');
    const dockText = await dock.innerText();
    const controlIsSecondary = await dock
      .locator('[data-action=npc-control]')
      .evaluate(el => el.classList.contains('secondary'));
    check(
      'Dock del DM: ficha de combate muestra estadísticas, ataques, conjuros con usos actualizados y Controlar secundario',
      dockText.includes('PG 82/82') &&
        dockText.includes('CA 19') &&
        dockText.includes('30 pies, vuelo 60 pies') &&
        dockText.includes('Lanza') &&
        dockText.includes('Fire Ray') &&
        dockText.includes('Orden imperiosa') &&
        dockText.includes('3/día · quedan 2') &&
        dockText.includes('Desplazamiento entre planos') &&
        dockText.includes('Alterar el propio aspecto') &&
        dockText.includes('Detectar magia') &&
        (await dock.locator('[data-action=sheet-attack]').count()) === 2 &&
        (await dock.locator('[data-action=sheet-cast][data-spell=command]').count()) === 1 &&
        controlIsSecondary,
      dockText,
    );

    // 3. Lanzar Orden imperiosa desde el dock gasta otro uso de 3/día en la ficha y anima en ambos tableros.
    partyStore.encounter.round = 2;
    await emitChange('events', {
      eventType: 'INSERT',
      new: {
        id: ++seq,
        campaign_id: campaignId,
        author_id: 'dm',
        created_at: new Date().toISOString(),
        kind: 'turn',
        payload: { combatantId: 'cambion-1', characterId: 'cambion-1', name: 'Cambion', round: 2 },
        visibility: 'all',
      },
    });
    await frame.waitForFunction(() => Combat.data(state).turn === 2);
    boardMessages.length = 0;
    await dmPage.evaluate(() => (window.__drawnSpells.length = 0));
    await playerPage.evaluate(() => (window.__drawnSpells.length = 0));

    await dock.locator('[data-action=sheet-cast][data-spell=command]').click();
    await sheet.locator('#board-casting .bc-aim').waitFor();
    await frame.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await tapCell(dmPage, sheet, 7, 4);
    await sheet.locator('#board-casting [data-bc=confirm]').click();
    await sheet.locator('#board-casting .bc-result').waitFor();
    await dmPage.waitForFunction(() => window.__drawnSpells.includes('command'));
    await playerPage.waitForFunction(() => window.__drawnSpells.includes('command'));
    const cambionAfterCast = await frame.evaluate(() => ({
      spent: state.extraResources.find(r => r.id === 'block-spell-2')?.spent,
      log: state.log.slice(0, 4).map(x => x.text),
    }));
    const castSolo = await dialogOnlyState(frame, sheet);
    // Al cerrar el resultado del conjuro, se cierra el panel.
    await sheet.getByRole('button', { name: 'Cerrar resultado' }).click();
    await dmPage.locator('#dm-ally-control').waitFor({ state: 'hidden' });
    await dmPage.waitForFunction(() => document.querySelector('#board-dock')?.innerText.includes('3/día · quedan 1'));
    check(
      'Dock del DM: lanzar Orden imperiosa gasta un uso de 3/día en la ficha y anima en ambos tableros',
      cambionAfterCast.spent === 2 &&
        dialogOnlyShown(castSolo) &&
        cambionAfterCast.log.some(t => /Orden imperiosa/.test(t)) &&
        boardMessages.some(m => m.msg.t === 'spell-fx' && m.msg.cast?.id === 'command') &&
        (await dmPage.evaluate(() => window.__drawnSpells.includes('command'))) &&
        (await playerPage.evaluate(() => window.__drawnSpells.includes('command'))),
      JSON.stringify({ cambionAfterCast, castSolo }),
    );

    // 4. Atacar desde el dock abre el diálogo de ataque de la ficha con el objetivo elegido en el mapa.
    partyStore.encounter.round = 3;
    await emitChange('events', {
      eventType: 'INSERT',
      new: {
        id: ++seq,
        campaign_id: campaignId,
        author_id: 'dm',
        created_at: new Date().toISOString(),
        kind: 'turn',
        payload: { combatantId: 'cambion-1', characterId: 'cambion-1', name: 'Cambion', round: 3 },
        visibility: 'all',
      },
    });
    await frame.waitForFunction(() => Combat.data(state).turn === 3);
    await tapCell(dmPage, dmPage, 7, 4);
    await dmPage.waitForFunction(() => Board._state().target === 'tok-pc');
    await dock.locator('[data-action=sheet-attack][data-attack=block-attack-1]').click();
    const atkModal = sheet.locator('#modal');
    await atkModal.waitFor({ state: 'visible' });
    const atkTitle = await atkModal.locator('#dialog-title').innerText();
    const atkTarget = await atkModal.locator('select[name=target]').inputValue();
    check(
      'Dock del DM: Atacar abre el diálogo de la ficha con Fire Ray y Lyra preseleccionada',
      atkTitle.includes('Atacar con Fire Ray') && atkTarget === 'pc-1',
      JSON.stringify({ atkTitle, atkTarget }),
    );
    const atkSolo = await dialogOnlyState(frame, sheet);
    check(
      'Dock del DM: Atacar con un enemigo muestra solo el diálogo de ataque, no la ficha del PNJ',
      dialogOnlyShown(atkSolo) && (await atkModal.isVisible()),
      JSON.stringify(atkSolo),
    );
    // Al cerrar el diálogo de la acción, se cierra el panel.
    await frame.evaluate(() => document.getElementById('modal').close());
    await dmPage.locator('#dm-ally-control').waitFor({ state: 'hidden' });

    // 5. Acción con salvación desde el dock (Soplo de brasa) muestra "Pedir salvación" y abre el apuntado.
    await tapCell(dmPage, dmPage, 9, 4);
    await dmPage.waitForFunction(() => document.querySelector('#board-dock')?.innerText.includes('Soplo de brasa'));
    const saveBtn = dock.locator('[data-action=sheet-cast][data-spell=block-save-0]');
    const saveLabel = await saveBtn.innerText();
    // Fuera de su turno, el panel de conjuros dice por qué no puede (antes quedaba en blanco).
    await saveBtn.click();
    const breathSheet = dmPage.locator('#dm-ally-control iframe').contentFrame();
    const offTurn = breathSheet.locator('#board-casting .bc-picker [role=alert]');
    await offTurn.waitFor();
    check(
      'Dock del DM: fuera de su turno, la acción con salvación muestra el motivo en vez de un panel vacío',
      (await offTurn.innerText()).trim().length > 0,
      await offTurn.innerText(),
    );
    await breathSheet.getByRole('button', { name: 'Cerrar conjuros' }).click();
    await dmPage.locator('#dm-ally-control').waitFor({ state: 'hidden' });
    // En su turno, el mismo botón abre el apuntado.
    partyStore.encounter.round = 4;
    await emitChange('events', {
      eventType: 'INSERT',
      new: {
        id: ++seq,
        campaign_id: campaignId,
        author_id: 'dm',
        created_at: new Date().toISOString(),
        kind: 'turn',
        payload: { combatantId: 'breath-1', characterId: 'breath-1', name: 'Orco de la brasa', round: 4 },
        visibility: 'all',
      },
    });
    await saveBtn.click();
    await breathSheet.locator('#board-casting .bc-aim').waitFor();
    check(
      'Dock del DM: acción con salvación muestra Pedir salvación y abre su apuntado en el tablero',
      saveLabel === 'Pedir salvación' && (await breathSheet.locator('#board-casting .bc-aim').isVisible()),
    );
    await breathSheet.locator('#board-casting .bc-actions [data-bc=close]').click();
    await dmPage.locator('#dm-ally-control').waitFor({ state: 'hidden' });

    // 6. Monstruo sin ficha: el dock arma su bloque del catálogo, sin «Controlar», y lanza apuntando en el mapa.
    await tapCell(dmPage, dmPage, 2, 7);
    await dmPage.waitForFunction(() => document.querySelector('#board-dock [data-action=rt-cast][data-spell=command]'));
    const rtText = await dock.innerText();
    check(
      'Dock del DM sin ficha: ataques, conjuros con usos y CD del bloque, sin Controlar',
      rtText.includes('Cambion sin ficha') &&
        rtText.includes('Fire Ray') &&
        rtText.includes('Orden imperiosa') &&
        rtText.includes('3/día · quedan 3') &&
        rtText.includes('CD 14') &&
        (await dock.locator('[data-action=monster-attack]').count()) >= 2 &&
        (await dock.locator('[data-action=npc-control]').count()) === 0,
      rtText,
    );
    boardMessages.length = 0;
    await dmPage.evaluate(() => (window.__drawnSpells.length = 0));
    await dock.locator('[data-action=rt-cast][data-spell=command]').click();
    await dmPage.waitForFunction(() => MonsterRuntimeUI.aiming()?.spellId === 'command');
    await dmPage.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await tapCell(dmPage, dmPage, 7, 4);
    await dmPage.locator('#modal[open]', { hasText: 'Orden imperiosa' }).waitFor();
    for (
      let i = 0;
      i < 100 && !feed.some(e => e.kind === 'area-save' && e.payload?.caster === 'Cambion sin ficha');
      i++
    )
      await new Promise(r => setTimeout(r, 50));
    const rtSave = feed.find(e => e.kind === 'area-save' && e.payload?.caster === 'Cambion sin ficha');
    const rtState = monsterStates.filter(x => x.id === 'cambion-rt').at(-1)?.state;
    await dmPage.waitForFunction(() => window.__drawnSpells.includes('command'));
    check(
      'Monstruo sin ficha: Orden imperiosa apuntada en el mapa pide la salvación a Lyra con su CD, gasta el uso y se anima',
      rtSave?.target_character === 'pc-1' &&
        rtSave.payload.dc === 14 &&
        rtSave.payload.ability === 'wis' &&
        rtState?.uses?.['block-spell-2'] === 1 &&
        boardMessages.some(m => m.msg.t === 'spell-fx' && m.msg.cast?.id === 'command'),
      JSON.stringify({ rtSave, rtState }),
    );
    await dmPage.evaluate(() => document.getElementById('modal').close());
    await dmPage.waitForFunction(() => document.querySelector('#board-dock')?.innerText.includes('3/día · quedan 2'));
    check('Monstruo sin ficha: el dock muestra el uso gastado', true);

    // 7. PNJ aliado con bloque de estadísticas en iniciativa: muestra sus ataques en el dock y ataca a un enemigo del encuentro.
    partyStore.encounter.current_id = 'ally-1';
    partyStore.encounter.round = 5;
    partyStore.encounter.updated_at = new Date().toISOString();
    await emitChange('encounters', { eventType: 'UPDATE', new: structuredClone(partyStore.encounter) });
    await tapCell(dmPage, dmPage, 0, 0);
    await tapCell(dmPage, dmPage, 4, 7);
    await dmPage.waitForFunction(() => document.querySelector('#board-dock')?.innerText.includes('Capitán aliado'));
    const allyDockText = await dock.innerText();
    const allyAttackCount = await dock.locator('[data-action=sheet-attack]').count();
    const allyControlCount = await dock.locator('[data-action=npc-control]').count();
    check(
      'Dock del DM: PNJ aliado con bloque en iniciativa muestra sus PG, CA, ataques y acciones sin Controlar',
      allyDockText.includes('Capitán aliado') &&
        allyDockText.includes('PG 45/45') &&
        allyDockText.includes('CA 14') &&
        allyDockText.includes('Garra') &&
        allyDockText.includes('Púa') &&
        allyDockText.includes('Soplo de brasa') &&
        allyAttackCount >= 2 &&
        allyControlCount === 0,
      JSON.stringify({ allyAttackCount, allyControlCount, allyDockText }),
    );
    await tapCell(dmPage, dmPage, 2, 7);
    await dmPage.waitForFunction(() => Board._state().target === 'tok-cambion-rt');
    await dock.locator('[data-action=sheet-attack][data-attack=block-attack-0]').click();
    const allyFrame = await (await dmPage.locator('#dm-ally-control iframe').elementHandle()).contentFrame();
    const allySheet = dmPage.locator('#dm-ally-control iframe').contentFrame();
    const allyAtkModal = allySheet.locator('#modal');
    await allyAtkModal.waitFor({ state: 'visible' });
    const allyAtkTitle = await allyAtkModal.locator('#dialog-title').innerText();
    const allyAtkTarget = await allyAtkModal.locator('select[name=target]').inputValue();
    const allyTargetOptions = await allyAtkModal
      .locator('select[name=target] option')
      .evaluateAll(opts => opts.map(o => o.value).filter(Boolean));
    check(
      'Dock del DM: Atacar desde un aliado con bloque abre el diálogo con un enemigo del encuentro como objetivo',
      allyAtkTitle.includes('Atacar con Garra') &&
        allyAtkTarget === 'cambion-rt' &&
        allyTargetOptions.includes('cambion-rt') &&
        allyTargetOptions.includes('cambion-1') &&
        !allyTargetOptions.includes('pc-1'),
      JSON.stringify({ allyAtkTitle, allyAtkTarget, allyTargetOptions }),
    );
    const allySolo = await dialogOnlyState(allyFrame, allySheet);
    check(
      'Dock del DM: Atacar con un PNJ aliado muestra solo el diálogo de ataque, no su ficha',
      dialogOnlyShown(allySolo) && (await allyAtkModal.isVisible()),
      JSON.stringify(allySolo),
    );
    await allyFrame.evaluate(() => document.getElementById('modal').close());
    await dmPage.locator('#dm-ally-control').waitFor({ state: 'hidden' });

    // 8. Mismo PNJ aliado con bloque FUERA de iniciativa: muestra ataques, Sumar a iniciativa y sin Controlar, y ataca al enemigo elegido.
    partyStore.combatants = partyStore.combatants.filter(c => c.id !== 'ally-1');
    partyStore.encounter.current_id = 'cambion-1';
    partyStore.encounter.round = 6;
    partyStore.encounter.updated_at = new Date().toISOString();
    await emitChange('combatants', { eventType: 'DELETE', old: { id: 'ally-1' } });
    await emitChange('encounters', { eventType: 'UPDATE', new: structuredClone(partyStore.encounter) });
    await tapCell(dmPage, dmPage, 0, 0);
    await tapCell(dmPage, dmPage, 4, 7);
    await dmPage.waitForFunction(
      () =>
        document.querySelector('#board-dock [data-action=npc-init]') &&
        document.querySelector('#board-dock')?.innerText.includes('Capitán aliado'),
    );
    const freeAllyDockText = await dock.innerText();
    const freeAllyAttackCount = await dock.locator('[data-action=sheet-attack]').count();
    const freeAllyInitCount = await dock.locator('[data-action=npc-init]').count();
    const freeAllyControlCount = await dock.locator('[data-action=npc-control]').count();
    check(
      'Dock del DM: PNJ aliado con bloque fuera de iniciativa muestra ataques, Sumar a iniciativa y sin Controlar',
      freeAllyDockText.includes('Capitán aliado') &&
        freeAllyDockText.includes('PG 45/45') &&
        freeAllyDockText.includes('CA 14') &&
        freeAllyDockText.includes('Garra') &&
        freeAllyDockText.includes('Púa') &&
        freeAllyDockText.includes('Soplo de brasa') &&
        freeAllyAttackCount >= 2 &&
        freeAllyInitCount === 1 &&
        freeAllyControlCount === 0,
      JSON.stringify({ freeAllyAttackCount, freeAllyInitCount, freeAllyControlCount, freeAllyDockText }),
    );
    await tapCell(dmPage, dmPage, 5, 4);
    await dmPage.waitForFunction(() => Board._state().target === 'tok-cambion');
    await dock.locator('[data-action=sheet-attack][data-attack=block-attack-1]').click();
    await allyAtkModal.waitFor({ state: 'visible' });
    const freeAllyAtkTitle = await allyAtkModal.locator('#dialog-title').innerText();
    const freeAllyAtkTarget = await allyAtkModal.locator('select[name=target]').inputValue();
    const freeAllyTargetOptions = await allyAtkModal
      .locator('select[name=target] option')
      .evaluateAll(opts => opts.map(o => o.value).filter(Boolean));
    check(
      'Dock del DM: Atacar desde un aliado con bloque fuera de iniciativa abre el diálogo con el enemigo elegido como objetivo',
      freeAllyAtkTitle.includes('Atacar con Púa') &&
        freeAllyAtkTarget === 'cambion-1' &&
        freeAllyTargetOptions.includes('cambion-1') &&
        freeAllyTargetOptions.includes('cambion-rt') &&
        !freeAllyTargetOptions.includes('pc-1'),
      JSON.stringify({ freeAllyAtkTitle, freeAllyAtkTarget, freeAllyTargetOptions }),
    );
    await allyFrame.evaluate(() => document.getElementById('modal').close());
    await dmPage.locator('#dm-ally-control').waitFor({ state: 'hidden' });

    // 9. Las copias de los PNJ quedan en el dispositivo del DM para el dock, pero no son personajes suyos.
    const dmSheets = await dmContext.newPage();
    watch(dmSheets, 'DM fichas');
    try {
      await dmSheets.goto(`${base}app.html`);
      await dmSheets.waitForFunction(() => typeof PartyUI !== 'undefined' && Boolean(document.querySelector('#main')));
      const stored = await dmSheets.evaluate(() => ({
        all: CharacterStorage.list().map(x => x.name),
        own: CharacterStorage.ownList().map(x => x.name),
        active: CharacterStorage.activeKey(),
      }));
      await dmSheets.evaluate(() => PartyUI.list());
      const listModal = dmSheets.locator('#modal');
      await listModal.waitFor({ state: 'visible' });
      const listText = await listModal.innerText();
      // «Mis personajes» del inicio (la mesa del DM, «Cripta del Cambion», puede figurar en otra sección).
      const homeText = (await dmSheets.locator('#home-characters').count())
        ? await dmSheets.locator('#home-characters').innerText()
        : '';
      const pnjNames = ['Cambion', allyData.name, breathData.name];
      check(
        'Dock del DM: los PNJ no aparecen en «Personajes de este dispositivo» aunque su copia siga guardada',
        listText.includes('Personajes de este dispositivo') &&
          pnjNames.every(name => stored.all.includes(name)) &&
          pnjNames.every(name => !stored.own.includes(name) && !listText.includes(name) && !homeText.includes(name)) &&
          stored.active === null,
        JSON.stringify({ stored, listText, homeText }),
      );
    } finally {
      await dmSheets.close();
    }
  } finally {
    await Promise.all([dmContext.close(), playerContext.close()]);
  }
};
