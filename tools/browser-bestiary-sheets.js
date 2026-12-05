const assert = require('node:assert/strict');
const { screenContext, dmUrl } = require('./browser-dm-screen');
const { load, LOGIC } = require('../test/load');

module.exports = async function bestiarySheets(browser, base, check, errors) {
  const { BestiaryBlocks, Homebrew, FriendlyNPC, Rules, PartyView } = load([
    ...LOGIC,
    'monsters-data.js',
    'bestiary-blocks.js',
    'friendly-npcs.js',
    'party-view.js',
  ]);
  const mageRaw = load([...LOGIC, 'monsters-data.js']).MonsterData.find(m => m.id === 'mage');
  const orphanData = FriendlyNPC.fromBlock(Homebrew.blockFor(BestiaryBlocks.toCreature(mageRaw)), {
    name: 'Mago huérfano',
    combatSheet: { temp: true, monsterId: 'mage' },
  });

  const map = 'bestiary-map';
  const boardFixture = {
    board: { map_id: map },
    maps: [
      {
        id: map,
        name: 'Torre',
        sort: 0,
        grid: { cols: 16, rows: 12 },
        terrain: { cells: 'f'.repeat(192), props: [], walls: [] },
        fog: { on: false },
      },
    ],
    tokens: [
      { id: 'pc-token', kind: 'pc', character_id: 'pc-1', name: 'Lyra', x: 7, y: 4, size: 1, map_id: map },
      {
        id: 'plain-mage-token',
        kind: 'monster',
        combatant_id: 'plain-mage',
        name: 'Mago antiguo',
        x: 4,
        y: 6,
        size: 1,
        map_id: map,
      },
    ],
  };

  const {
    context,
    page: dm,
    filled,
    writes,
  } = await screenContext(browser, {
    viewport: { width: 1600, height: 1000 },
    errors,
    boardFixture,
  });
  context.setDefaultTimeout(10000);

  // Sembramos un monstruo plano en combate (sin ficha) y una ficha temporal huérfana para probar limpieza al cargar.
  const plainCombatant = {
    id: 'plain-mage',
    name: 'Mago antiguo',
    kind: 'monster',
    init: 15,
    tiebreak: 2,
    hidden: true,
    status: 'herido',
    conditions: ['Envenenado'],
    turn_priority: 0.42,
    created_at: '2026-12-01T10:00:00Z',
  };
  filled.combatants.push(plainCombatant);
  filled.secrets.push({
    combatant_id: 'plain-mage',
    hp: 22,
    max_hp: 40,
    ac: 12,
    saves: { int: 6, wis: 4 },
    monster_id: 'mage',
  });
  // Un Diablillo sin ficha (no tiene conjuros ni áreas): su aguijón trae una salvación solo en el texto.
  filled.combatants.push({
    id: 'plain-imp',
    name: 'Diablillo',
    kind: 'monster',
    init: 9,
    tiebreak: 0,
    hidden: false,
    status: 'ileso',
    conditions: [],
  });
  filled.secrets.push({ combatant_id: 'plain-imp', hp: 10, max_hp: 10, ac: 13, saves: {}, monster_id: 'imp' });
  filled.encounter = { active: true, round: 1, current_id: 'plain-mage', initiative_mode: 'alternating' };
  filled.enemyNpcs.push({
    id: 'orphan-temp',
    owner_id: 'dm',
    name: 'Mago huérfano',
    updated_at: '2026-12-01T09:00:00Z',
    data: orphanData,
  });

  const callOrder = [];
  const messages = [];
  let serial = 0;
  // Espera en el servidor falso (vive en este proceso). Un predicado async en waitForFunction devuelve una promesa,
  // que Playwright toma como verdadera al instante.
  const until = async (pred, ms = 10000) => {
    const end = Date.now() + ms;
    while (!pred()) {
      if (Date.now() > end) throw Error('Tiempo agotado esperando al servidor falso');
      await new Promise(r => setTimeout(r, 50));
    }
  };

  await context.exposeFunction('bestiaryServer', (method, ...args) =>
    ({
      createEnemyNpc(camp, state) {
        const id = 'temp-sheet-' + ++serial;
        callOrder.push(['createEnemyNpc', id]);
        filled.enemyNpcs.push({
          id,
          owner_id: camp.dm_id,
          name: state.name,
          updated_at: new Date().toISOString(),
          data: structuredClone(state),
        });
        return id;
      },
      addEnemyNpcToInitiative(id, init, hidden) {
        callOrder.push(['addEnemyNpcToInitiative', id]);
        const row = filled.enemyNpcs.find(r => r.id === id);
        const s = PartyView.summarize(Rules.validate(row.data));
        filled.combatants.push({
          id,
          character_id: id,
          kind: 'monster',
          name: row.name,
          init,
          tiebreak: s.initiative,
          hidden: !!hidden,
          status: s.hp <= 0 ? 'derrotado' : s.hp < s.maxHP ? 'herido' : 'ileso',
          conditions: row.data.conditions || [],
        });
        filled.secrets.push({
          combatant_id: id,
          hp: s.hp,
          max_hp: s.maxHP,
          ac: s.ac,
          saves: Object.fromEntries(s.saves),
        });
      },
      updateCombatant(id, patch) {
        callOrder.push(['updateCombatant', id]);
        const row = filled.combatants.find(c => c.id === id);
        if (row) Object.assign(row, patch);
      },
      updateEncounter(campId, patch) {
        callOrder.push(['updateEncounter', patch]);
        if (filled.encounter) Object.assign(filled.encounter, patch);
      },
      removeCombatant(id) {
        callOrder.push(['removeCombatant', id]);
        filled.combatants = filled.combatants.filter(c => c.id !== id);
        filled.secrets = filled.secrets.filter(s => s.combatant_id !== id);
        for (const t of boardFixture.tokens) if (t.combatant_id === id) t.combatant_id = null;
      },
      removeCharacter(id) {
        callOrder.push(['removeCharacter', id]);
        filled.enemyNpcs = filled.enemyNpcs.filter(r => r.id !== id);
        filled.combatants = filled.combatants.filter(c => c.character_id !== id);
        boardFixture.tokens = boardFixture.tokens.filter(t => t.character_id !== id);
      },
      board: () => structuredClone(boardFixture),
      addTokens: rows => {
        const created = rows.map(r => ({ ...r, id: 'tok-' + ++serial }));
        boardFixture.tokens.push(...created);
        return created;
      },
      updateToken: (id, patch) => {
        callOrder.push(['updateToken', id, patch]);
        const tok = boardFixture.tokens.find(t => t.id === id);
        if (!tok) return [];
        Object.assign(tok, patch);
        return [structuredClone(tok)];
      },
      removeToken: id => {
        boardFixture.tokens = boardFixture.tokens.filter(t => t.id !== id);
      },
      state: () => ({
        filled: structuredClone(filled),
        board: structuredClone(boardFixture),
        callOrder: [...callOrder],
      }),
      onMessage: m => messages.push(m),
    })[method](...args),
  );

  dm.on('pageerror', e => errors.push('Fichas de bestiario (DM): ' + e.message));

  try {
    await dm.goto(base + dmUrl());
    await dm.waitForFunction(() => typeof party !== 'undefined' && typeof BestiaryBlocks !== 'undefined');
    await dm.evaluate(() => {
      Object.assign(Cloud, {
        createEnemyNpc: (camp, st) => bestiaryServer('createEnemyNpc', camp, st),
        addEnemyNpcToInitiative: (id, init, hidden) => bestiaryServer('addEnemyNpcToInitiative', id, init, hidden),
        updateCombatant: (id, patch) => bestiaryServer('updateCombatant', id, patch),
        updateEncounter: (id, patch) => bestiaryServer('updateEncounter', id, patch),
        removeCombatant: id => bestiaryServer('removeCombatant', id),
        removeCharacter: id => bestiaryServer('removeCharacter', id),
        board: () => bestiaryServer('board'),
        addTokens: rows => bestiaryServer('addTokens', rows),
        updateToken: (id, patch) => bestiaryServer('updateToken', id, patch),
        removeToken: id => bestiaryServer('removeToken', id),
        subscribeBoard: async () => ({ send: m => bestiaryServer('onMessage', m), close() {} }),
        broadcastSpellTargets: async () => {},
        spellZones: async () => [],
      });
      return open(current);
    });

    // 1. La limpieza inicial debe borrar la ficha huérfana, sin tocar la ficha en juego ni las permanentes.
    await until(() => !filled.enemyNpcs.some(r => r.id === 'orphan-temp'));
    const afterOrphan = await dm.evaluate(() => bestiaryServer('state'));
    check(
      'Fichas temporales: limpia huérfanas al abrir la mesa sin borrar enemigos permanentes',
      !afterOrphan.filled.enemyNpcs.some(r => r.id === 'orphan-temp') &&
        afterOrphan.filled.enemyNpcs.some(r => r.id === 'pc-5' || r.name === 'Goblin arquero'),
    );

    // 2. El DM agrega un Mago desde el bestiario: se crea una ficha temporal oculta de listas y exportaciones.
    await dm.getByRole('button', { name: 'Opciones de iniciativa' }).click();
    await dm.getByRole('button', { name: 'Monstruo del SRD', exact: true }).click();
    await dm.locator('#monster-q').fill('Mago');
    await dm
      .locator('.bestiary-card')
      // El bestiario muestra la versión del Manual de Monstruos («Mago (versión MM)»), no el nombre del SRD.
      .filter({ has: dm.locator('.bestiary-name', { hasText: /^Mago \(versión MM\)$/ }) })
      .first()
      .locator('.bestiary-main')
      .click();
    await dm.getByRole('button', { name: /Agregar 1 a la iniciativa/ }).click();
    await dm.locator('#modal').waitFor({ state: 'hidden' });

    const afterMage = await dm.evaluate(() => bestiaryServer('state'));
    const mageRow = afterMage.filled.enemyNpcs.find(r =>
      /^(?:mage|book-.*-mago)$/.test(r.data?.combatSheet?.monsterId || ''),
    );
    check(
      'Bestiario → Mago: crea ficha temporal en enemyNpcs',
      Boolean(mageRow && mageRow.data?.combatSheet?.temp === true),
    );
    await dm.evaluate(
      row =>
        bestiaryServer('addTokens', [
          {
            kind: 'monster',
            character_id: row.id,
            combatant_id: row.id,
            name: row.name,
            x: 5,
            y: 4,
            size: 1,
            map_id: 'bestiary-map',
          },
        ]),
      mageRow,
    );

    await dm.getByRole('tab', { name: 'Preparar' }).click();
    const enemiesText = await dm.locator('[data-dm-slot="enemies"]').innerText();
    const rosterCount = await dm.evaluate(
      () => BoardCore.boardRoster(party).enemies.filter(r => r.data?.combatSheet?.temp).length,
    );
    const exportHasTemp = await dm.evaluate(async () => {
      const arch = await CampaignArchive.build(current);
      return arch.npcs.some(n => n.data?.combatSheet?.temp);
    });
    check(
      'Fichas temporales: ocultas de PNJ enemigos, boardRoster y exportación de campaña',
      // Nombre entero por renglón: «Mago 3 (Escuela de Evocación)» es la clase del Goblin arquero, no la ficha.
      !enemiesText.split('\n').some(line => line.trim() === mageRow.name) && rosterCount === 0 && !exportHasTemp,
      JSON.stringify({ name: mageRow.name, rosterCount, exportHasTemp, enemiesText }),
    );

    // 3. Controlar -> Lanzar en el Mago muestra Bola de fuego y Proyectil mágico con espacios.
    await dm.getByRole('tab', { name: 'En sesión' }).click();
    await dm.evaluate(id => DmFriendlyUI.control(id), mageRow.id);
    const frameEl = dm.locator('#dm-ally-control iframe');
    const sheet = frameEl.contentFrame();
    const frame = await (await frameEl.elementHandle()).contentFrame();
    await sheet.locator('.stat-block').waitFor();
    await frame.evaluate(() => {
      localStorage.setItem('dnd-dice-mode', 'auto');
      Cloud.board = () => bestiaryServer('board');
      Cloud.subscribeBoard = async () => ({ send: m => bestiaryServer('onMessage', m), close() {} });
      Cloud.broadcastSpellTargets = async () => {};
      Cloud.spellZones = async () => [];
    });
    await frame.evaluate(() => BoardPlayer.openCast());
    await sheet.locator('#board-casting .bc-picker').waitFor();
    const pickerText = await sheet.locator('#board-casting .bc-list').innerText();
    check(
      'Mago en Lanzar: lista Bola de fuego y Proyectil mágico',
      pickerText.includes('Bola de fuego') && pickerText.includes('Proyectil mágico'),
    );
    // En combate, un conjuro de acción espera el turno del Mago: el DM lo inicia desde la ficha.
    await frame.evaluate(() => commit('Inicio de turno', s => Combat.start(s)));
    await frame.waitForFunction(
      () => document.querySelector('#board-casting [data-bc=choose][data-value=fireball]')?.disabled === false,
    );
    await sheet.locator('#board-casting [data-bc=choose][data-value=fireball]').click();
    await sheet.locator('#board-casting .bc-aim').waitFor();
    const slotsText = await sheet.locator('#board-casting .bc-slots').innerText();
    check('Mago en Lanzar: Bola de fuego ofrece espacio de nivel 3', slotsText.includes('3'));
    await dm.locator('#dm-ally-control [data-close]').first().click();

    // 4. Dragón rojo adulto: agrega y apunta Aliento de fuego como cono de 60 pies.
    await dm.getByRole('button', { name: 'Opciones de iniciativa' }).click();
    await dm.getByRole('button', { name: 'Monstruo del SRD', exact: true }).click();
    await dm.locator('#monster-q').fill('Dragón rojo adulto');
    await dm
      .locator('.bestiary-card')
      .filter({ has: dm.locator('.bestiary-name', { hasText: /^Dragón rojo adulto$/ }) })
      .first()
      .locator('.bestiary-main')
      .click();
    await dm.getByRole('button', { name: /Agregar 1 a la iniciativa/ }).click();
    await dm.locator('#modal').waitFor({ state: 'hidden' });

    const afterDragon = await dm.evaluate(() => bestiaryServer('state'));
    const dragonRow = afterDragon.filled.enemyNpcs.find(r =>
      /dragon-rojo-adulto|adult-red-dragon/.test(r.data?.combatSheet?.monsterId || ''),
    );
    await dm.evaluate(
      row =>
        bestiaryServer('addTokens', [
          {
            kind: 'monster',
            character_id: row.id,
            combatant_id: row.id,
            name: row.name,
            x: 8,
            y: 4,
            size: 3,
            map_id: 'bestiary-map',
          },
        ]),
      dragonRow,
    );
    await dm.evaluate(id => DmFriendlyUI.control(id), dragonRow.id);
    // El nombre va en el encabezado de la ficha; el bloque muestra tamaño, tipo y VD.
    await sheet.locator('.stat-block', { hasText: 'VD 17' }).waitFor();
    await frame.evaluate(() => {
      localStorage.setItem('dnd-dice-mode', 'auto');
      Cloud.board = () => bestiaryServer('board');
      Cloud.subscribeBoard = async () => ({ send: m => bestiaryServer('onMessage', m), close() {} });
      Cloud.broadcastSpellTargets = async () => {};
      Cloud.spellZones = async () => [];
    });
    // La ficha del dragón abre su tablero recién al pedir el aliento: se espera el tablero y se vuelve a pedir.
    await frame.evaluate(() => commit('Inicio de turno', s => Combat.start(s)));
    await frame.evaluate(() => BoardPlayer.openCast('block-save-0'));
    await frame.waitForFunction(() => window.Board?._state().mapId && Board._state().channel);
    if (!(await sheet.locator('#board-casting .bc-aim').isVisible()))
      await frame.evaluate(() => BoardPlayer.openCast('block-save-0'));
    await sheet.locator('#board-casting .bc-aim').waitFor();
    const dragonShape = await frame.evaluate(() => {
      const sp = Combat.blockActions(state)[0];
      return { area: BoardSpells.areaFor(sp), fx: BoardSpells.visualId(sp) };
    });
    check(
      'Dragón rojo adulto en Lanzar: Aliento de fuego apunta cono de 60 pies con burning-hands',
      dragonShape.area?.kind === 'cone' && dragonShape.area?.feet === 60 && dragonShape.fx === 'burning-hands',
      JSON.stringify(dragonShape),
    );
    // El aliento es un área «personal» de 60 pies: la cámara se aleja para mostrar el cono, no se acerca a 6 casillas.
    await frame.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const dragonView = await frame.evaluate(() => {
      const { view, grid } = Board._state();
      const across = document.querySelector('#board').clientWidth / (Miniatures.boardCell * view.s);
      return { across: Math.round(across * 10) / 10, cols: grid.cols };
    });
    check(
      'Lanzar: elegir el aliento muestra al menos 12 casillas (o el mapa entero), no un acercamiento de 6',
      dragonView.across >= Math.min(12, dragonView.cols),
      JSON.stringify(dragonView),
    );
    await dm.locator('#dm-ally-control [data-close]').first().click();

    // 5. "Crear ficha" sobre un monstruo plano en juego conserva PG, init, turno, oculto y token en orden seguro.
    await dm.evaluate(() => MonsterUI.load());
    await dm.waitForFunction(() => Boolean(window.MonsterData));
    await dm.getByRole('button', { name: 'Iniciativa de Mago antiguo' }).click();
    await dm.getByRole('button', { name: 'Crear ficha', exact: true }).click();
    await until(() => !filled.combatants.some(c => c.id === 'plain-mage'));

    const afterPromote = await dm.evaluate(() => bestiaryServer('state'));
    const promotedRow = afterPromote.filled.enemyNpcs.find(r => r.name === 'Mago antiguo');
    const promotedComb = afterPromote.filled.combatants.find(c => c.id === promotedRow?.id);
    const promotedTok = afterPromote.board.tokens.find(t => t.id === 'plain-mage-token');
    const idxToken = afterPromote.callOrder.findIndex(([op, id]) => op === 'updateToken' && id === 'plain-mage-token');
    const idxTurn = afterPromote.callOrder.findIndex(([op]) => op === 'updateEncounter');
    const idxRemove = afterPromote.callOrder.findIndex(([op, id]) => op === 'removeCombatant' && id === 'plain-mage');
    check(
      'Crear ficha: conserva PG, estados, iniciativa, turno, visibilidad, token y borra el viejo al final',
      Boolean(promotedRow) &&
        promotedRow.data.hp === 22 &&
        promotedRow.data.hpBase === 40 &&
        promotedRow.data.conditions.includes('Envenenado') &&
        promotedComb?.init === 15 &&
        promotedComb?.hidden === true &&
        promotedComb?.turn_priority === 0.42 &&
        afterPromote.filled.encounter?.current_id === promotedRow.id &&
        promotedTok?.x === 4 &&
        promotedTok?.y === 6 &&
        promotedTok?.combatant_id === promotedRow.id &&
        promotedTok?.character_id === promotedRow.id &&
        idxToken >= 0 &&
        idxTurn > idxToken &&
        idxRemove > idxTurn,
      JSON.stringify({ promotedComb, promotedTok, idxToken, idxTurn, idxRemove }),
    );

    // 6. Quitar al Mago de la iniciativa borra primero el combatiente y luego su ficha temporal.
    await dm.getByRole('button', { name: `Iniciativa de ${mageRow.name}`, exact: true }).click();
    await dm.getByRole('button', { name: `Quitar ${mageRow.name}`, exact: true }).click();
    await until(() => !filled.enemyNpcs.some(r => r.id === mageRow.id));
    const afterRemove = await dm.evaluate(() => bestiaryServer('state'));
    const rmComb = afterRemove.callOrder.findIndex(([op, id]) => op === 'removeCombatant' && id === mageRow.id);
    const rmChar = afterRemove.callOrder.findIndex(([op, id]) => op === 'removeCharacter' && id === mageRow.id);
    check(
      'Quitar de iniciativa: borra combatiente y luego ficha temporal',
      !afterRemove.filled.enemyNpcs.some(r => r.id === mageRow.id) && rmComb >= 0 && rmChar > rmComb,
    );

    // 8. Monstruos del domingo. Diablillo (sin ficha): su aguijón pide salvación de CON CD 11 con 3d6 de veneno.
    await dm.getByRole('button', { name: 'Diablillo', exact: true }).click();
    await dm
      .locator('#modal[open] .monster-action', { hasText: 'Aguijón' })
      .getByRole('button', { name: 'Pedir salvación' })
      .click();
    await dm.locator('#modal[open]', { hasText: 'CD' }).waitFor();
    const impSave = await dm.locator('#modal[open]').innerText();
    const impChecked = await dm.locator('#modal[open] [name=who]:checked').count();
    check(
      'Diablillo: el aguijón pide salvación de Constitución CD 11 con 3d6 de veneno, sin objetivos marcados de antemano',
      /Constituci[oó]n/.test(impSave) &&
        /CD\s*11/.test(impSave) &&
        /veneno/.test(impSave) &&
        impSave.includes('¿A quién impactó?') &&
        impChecked === 0,
      JSON.stringify({ impChecked, text: impSave.slice(0, 500) }),
    );
    await dm.keyboard.press('Escape');
    await dm.locator('#modal').waitFor({ state: 'hidden' });

    // Cambion (del Manual de Monstruos): al sumarlo recibe ficha temporal con Rayo de fuego y sus conjuros innatos.
    await dm.getByRole('button', { name: 'Opciones de iniciativa' }).click();
    await dm.getByRole('button', { name: 'Monstruo del SRD', exact: true }).click();
    await dm.locator('#monster-q').fill('Cambion');
    await dm
      .locator('.bestiary-card')
      .filter({ has: dm.locator('.bestiary-name', { hasText: /^Cambion/ }) })
      .first()
      .locator('.bestiary-main')
      .click();
    await dm.getByRole('button', { name: /Agregar 1 a la iniciativa/ }).click();
    await dm.locator('#modal').waitFor({ state: 'hidden' });
    await until(() => filled.enemyNpcs.some(r => /cambion/i.test(r.data?.combatSheet?.monsterId || '')));
    const cambion = filled.enemyNpcs.find(r => /cambion/i.test(r.data?.combatSheet?.monsterId || ''));
    const cambionSpells = (cambion.data.block?.spellcasting?.spells || []).map(s => s.id);
    const cambionAttacks = (cambion.data.block?.attacks || []).map(a => a.name);
    check(
      'Cambion: ficha temporal con Rayo de fuego, Orden imperiosa y Desplazamiento entre planos',
      cambion.data.combatSheet.temp === true &&
        cambionSpells.includes('command') &&
        cambionSpells.includes('plane-shift') &&
        cambionAttacks.some(n => /fire ray|rayo de fuego/i.test(n)),
      JSON.stringify({ cambionSpells, cambionAttacks }),
    );

    // 7. Responsividad 390 px en Limpio y Pixelado con botones de iniciativa.
    await dm.setViewportSize({ width: 390, height: 844 });
    for (const style of ['clean', 'pixel']) {
      await dm.evaluate(s => UIStyle.set(s), style);
      const overflow = await dm.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      check(`Bestiario en DM (${style}, 390 px): sin desborde horizontal`, !overflow);
    }
  } finally {
    await context.close();
  }
};
