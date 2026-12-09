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
      addCombatant(row, secret) {
        const id = 'added-' + ++serial;
        callOrder.push(['addCombatant', id]);
        filled.combatants.push({ id, status: 'ileso', conditions: [], ...structuredClone(row) });
        if (secret) filled.secrets.push({ combatant_id: id, ...structuredClone(secret) });
        return { id, ...row };
      },
      updateMonsterState(id, st) {
        callOrder.push(['updateMonsterState', id]);
        const secret = filled.secrets.find(x => x.combatant_id === id);
        if (secret) secret.state = structuredClone(st);
      },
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
        addCombatant: (_, row, secret) => bestiaryServer('addCombatant', row, secret),
        updateMonsterState: (id, st) => bestiaryServer('updateMonsterState', id, st),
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

    // 2. El DM agrega un Mago desde el bestiario: entra a la iniciativa sin ficha, con su bloque y su estado.
    const addFromBestiary = async (query, name) => {
      await dm.getByRole('button', { name: 'Opciones de iniciativa' }).click();
      await dm.getByRole('button', { name: 'Monstruo del SRD', exact: true }).click();
      await dm.locator('#monster-q').fill(query);
      await dm
        .locator('.bestiary-card')
        .filter({ has: dm.locator('.bestiary-name', { hasText: name }) })
        .first()
        .locator('.bestiary-main')
        .click();
      await dm.getByRole('button', { name: /Agregar 1 a la iniciativa/ }).click();
      await dm.locator('#modal').waitFor({ state: 'hidden' });
    };
    const added = () => filled.combatants.filter(c => c.id.startsWith('added-'));
    // El bestiario muestra la versión del Manual de Monstruos («Mago (versión MM)»), no el nombre del SRD.
    await addFromBestiary('Mago', /^Mago \(versión MM\)$/);
    await until(() => added().length === 1);
    const mageComb = added()[0];
    const mageSecret = filled.secrets.find(x => x.combatant_id === mageComb.id);
    check(
      'Bestiario → Mago: entra a la iniciativa sin ficha, con su bloque y su estado (038)',
      !mageComb.character_id &&
        !callOrder.some(([op]) => op === 'createEnemyNpc') &&
        /^(?:mage|book-.*-mago)$/.test(mageSecret?.monster_id || '') &&
        mageSecret.state?.ref === mageSecret.monster_id &&
        mageSecret.max_hp > 0,
      JSON.stringify({ mageComb, mageSecret }),
    );
    await dm.waitForFunction(id => tracker().entries.some(e => e.id === id), mageComb.id);
    const dockText = id =>
      dm.evaluate(entryId => {
        const rt = MonsterRuntimeUI.runtimeOf(tracker().entries.find(e => e.id === entryId));
        const div = document.createElement('div');
        div.innerHTML = rt ? MonsterRuntimeUI.dockHtml(rt) : '';
        document.body.append(div);
        const text = div.innerText;
        div.remove();
        return text;
      }, id);

    // 3. Sin ficha ni ficha en el mapa: Bola de fuego elige espacio, se eligen los objetivos y se guarda el gasto.
    const mageDock = await dockText(mageComb.id);
    check(
      'Mago sin ficha: el panel lista Bola de fuego y Proyectil mágico con espacios y su CD',
      mageDock.includes('Bola de fuego') &&
        mageDock.includes('Proyectil mágico') &&
        mageDock.includes('Nv. 3 · 3/3 esp.') &&
        mageDock.includes('CD 14'),
      mageDock,
    );
    await dm.evaluate(() => localStorage.setItem('dnd-dice-mode', 'auto'));
    void dm.evaluate(id => MonsterRuntimeUI.begin(id, 'fireball').catch(e => toast(e.message)), mageComb.id);
    await dm.locator('#modal[open] select[name=slot]').waitFor();
    const slotOptions = await dm.locator('#modal[open] select[name=slot] option').allInnerTexts();
    await dm.locator('#modal[open] button[type=submit]').click();
    await dm.locator('#modal[open] input[name=who][value="pc-1"]').check();
    await dm.locator('#modal[open] button[type=submit]').click();
    await until(() => filled.secrets.find(x => x.combatant_id === mageComb.id)?.state?.slots?.[2] === 1);
    await until(() => writes.some(w => w.kind === 'area-save' && w.payload?.spell === 'Bola de fuego'));
    const fireballSave = writes.find(w => w.kind === 'area-save' && w.payload?.spell === 'Bola de fuego');
    check(
      'Mago sin ficha: Bola de fuego gasta un espacio de nivel 3 y pide salvación de Destreza CD 14 con el daño tirado',
      slotOptions.length === 3 &&
        slotOptions[0].includes('Nivel 3') &&
        fireballSave.target_character === 'pc-1' &&
        fireballSave.payload.ability === 'dex' &&
        fireballSave.payload.dc === 14 &&
        fireballSave.payload.half === true &&
        fireballSave.payload.damage >= 8,
      JSON.stringify({ slotOptions, payload: fireballSave.payload }),
    );
    await dm.evaluate(() => document.getElementById('modal').close());

    // 4. Dragón rojo adulto sin ficha: aliento de 60 pies con recarga, legendarias, y su uso queda descargado.
    await addFromBestiary('Dragón rojo adulto', /^Dragón rojo adulto$/);
    await until(() => added().length === 2);
    const dragonComb = added()[1];
    await dm.waitForFunction(id => tracker().entries.some(e => e.id === id), dragonComb.id);
    const dragonDock = await dockText(dragonComb.id);
    check(
      'Dragón rojo adulto sin ficha: aliento en cono de 60 pies con recarga, ataque múltiple y legendarias',
      /Salvación DES CD 21 · 18d6 fuego · cono 60 pies · mitad · Recarga 5-6/.test(dragonDock) &&
        dragonDock.includes('ataque múltiple: 3 por acción') &&
        dragonDock.includes('Acciones legendarias · quedan 3/3'),
      dragonDock,
    );
    void dm.evaluate(id => MonsterRuntimeUI.begin(id, 'block-save-0').catch(e => toast(e.message)), dragonComb.id);
    await dm.locator('#modal[open] input[name=who][value="pc-1"]').check();
    await dm.locator('#modal[open] button[type=submit]').click();
    await until(() => filled.secrets.find(x => x.combatant_id === dragonComb.id)?.state?.uses?.['block-save-0'] === 1);
    await dm.evaluate(() => document.getElementById('modal').close());
    const spentDock = await dockText(dragonComb.id);
    check(
      'Dragón sin ficha: tras el aliento queda descargado y ofrece tirar la recarga',
      spentDock.includes('(descargado)') && spentDock.includes('Tirar recarga'),
      spentDock,
    );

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

    // 6. Quitar al Mago sin ficha de la iniciativa borra solo su combatiente (no hay ficha que borrar).
    await dm.getByRole('button', { name: `Iniciativa de ${mageComb.name}`, exact: true }).click();
    await dm.getByRole('button', { name: `Quitar ${mageComb.name}`, exact: true }).click();
    await until(() => !filled.combatants.some(c => c.id === mageComb.id));
    check(
      'Quitar de iniciativa: un monstruo sin ficha no borra ninguna ficha',
      !callOrder.some(([op, id]) => op === 'removeCharacter' && id === mageComb.id),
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

    // Cambion (del Manual de Monstruos): sin ficha, su panel trae Rayo de fuego y sus conjuros innatos.
    await addFromBestiary('Cambion', /^Cambion/);
    await until(() => added().some(c => /cambion/i.test(c.name)));
    const cambion = added().find(c => /cambion/i.test(c.name));
    await dm.waitForFunction(id => tracker().entries.some(e => e.id === id), cambion.id);
    const cambionDock = await dockText(cambion.id);
    check(
      'Cambion sin ficha: Rayo de fuego, Orden imperiosa y Desplazamiento entre planos en el panel',
      !filled.enemyNpcs.some(r => /cambion/i.test(r.name)) &&
        cambionDock.includes('Orden imperiosa') &&
        cambionDock.includes('Desplazamiento entre planos') &&
        /fire ray|rayo de fuego/i.test(cambionDock),
      cambionDock,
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
