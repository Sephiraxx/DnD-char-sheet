const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { screenContext, dmUrl } = require('./browser-dm-screen');
const { openSheet } = require('./browser-sheet');
const fixture = require('../test/fixtures/wizard-3.json');

const ROOT = path.join(__dirname, '..');

const desktop = { width: 1440, height: 900 };
const name = 'Chamán de la Mano Roja';
const spellName = 'Ascua del chamán';

async function server(context, filled, writes) {
  const books = [];
  const entries = [];
  const encounters = [];
  const messages = [];
  const tokens = [
    { id: 'lyra-token', kind: 'pc', character_id: 'pc-1', name: 'Lyra', map_id: 'cueva', size: 1, x: 13, y: 6 },
  ];
  const board = {
    board: { map_id: 'cueva' },
    maps: [{ id: 'cueva', name: 'Cueva', grid: { cols: 24, rows: 16 }, fog: { on: false } }],
    tokens,
  };
  let serial = 0;
  let rejectRace = false;
  const projected = (row, init, hidden) => {
    const { id, name, data } = row;
    filled.combatants.push({ id, name, character_id: id, kind: 'monster', init, hidden, status: 'ileso' });
    filled.secrets.push({ combatant_id: id, hp: data.hp, max_hp: data.block.hp, ac: data.block.ac });
  };
  await context.exposeFunction('enemyServer', (method, ...args) =>
    ({
      books: () => books,
      entries: kind => entries.filter(e => e.kind === kind),
      createBook: row => {
        const book = { ...row, owner_id: 'dm', id: 'private-' + books.length };
        books.push(book);
        return book;
      },
      updateBook: (id, patch) =>
        Object.assign(
          books.find(b => b.id === id),
          patch,
        ),
      saveEntry: (book, rows) => {
        for (const row of rows) {
          const index = entries.findIndex(e => e.book_id === book && e.data.id === row.data.id);
          if (index >= 0) entries.splice(index, 1);
          entries.push({ ...row, book_id: book });
        }
      },
      createSheet: (table, data) => {
        const id = 'homebrew-enemy-' + ++serial;
        filled.enemyNpcs.push({ id, owner_id: table.dm_id, name: data.name, data, updated_at: String(serial) });
        return id;
      },
      tracker: (id, init, hidden) =>
        projected(
          filled.enemyNpcs.find(x => x.id === id),
          init,
          hidden,
        ),
      plainMonster: (_, combatant, profile) => {
        const row = { ...combatant, id: 'plain-' + ++serial, monster_id: profile.monster_id, status: 'ileso' };
        filled.combatants.push(row);
        filled.secrets.push({ ...profile, combatant_id: row.id });
        return row;
      },
      board: () => board,
      rejectRaceOnce: () => {
        rejectRace = true;
      },
      addTokens: rows => {
        if (rejectRace && rows.some(r => String(r.creature_model || '').startsWith('race-'))) {
          rejectRace = false;
          throw Error(
            'new row for relation "map_tokens" violates check constraint "map_tokens_creature_model_allowed"',
          );
        }
        return rows.map(row => {
          const token = { ...row, id: 'token-' + ++serial };
          tokens.push(token);
          return token;
        });
      },
      updateToken: (id, patch) => {
        if (rejectRace && String(patch?.creature_model || '').startsWith('race-')) {
          rejectRace = false;
          throw Error(
            'new row for relation "map_tokens" violates check constraint "map_tokens_creature_model_allowed"',
          );
        }
        const token = tokens.find(t => t.id === id);
        if (!token) return [];
        Object.assign(token, patch);
        return [token];
      },
      saveEncounter: (_, id, data) => {
        const i = encounters.findIndex(row => row.id === id);
        const row = { id, data, revision: (encounters[i]?.revision || 0) + 1 };
        if (i >= 0) encounters[i] = row;
        else encounters.push(row);
        return row;
      },
      encounters: () => encounters,
      staged: (_, id) => tokens.filter(t => t.stage?.startsWith('enc:' + id + ':')),
      link: (_, links) => {
        if (rejectRace && links.some(l => String(l.appearance?.creature_model || '').startsWith('race-'))) {
          rejectRace = false;
          throw Error(
            'new row for relation "map_tokens" violates check constraint "map_tokens_creature_model_allowed"',
          );
        }
        for (const link of links) {
          const row = link.npcId ? filled.enemyNpcs.find(r => r.id === link.npcId) : null;
          Object.assign(
            tokens.find(t => t.stage === link.stage),
            {
              ...link.appearance,
              combatant_id: link.combatantId,
              ...(row ? { character_id: row.id, name: row.name } : { name: link.name, label: link.label }),
              hidden: !!(row ? false : link.hidden),
            },
          );
        }
      },
      broadcast: message => messages.push(message),
      pending: id => writes.filter(ev => ev.kind === 'damage' && ev.target_character === id && !ev.applied_at),
      applied: ids =>
        writes
          .filter(ev => ids.includes(ev.id))
          .forEach(ev => {
            ev.applied_at = new Date().toISOString();
          }),
    })[method](...args),
  );
  return { books, entries, encounters, messages, tokens };
}

async function wireDM(dm) {
  await dm.evaluate(() => {
    const service =
      method =>
      (...args) =>
        enemyServer(method, ...args);
    Object.assign(Cloud, {
      hasSession: () => true,
      libraryBooks: service('books'),
      libraryEntries: service('entries'),
      saveLibraryBook: service('createBook'),
      updateLibraryBook: service('updateBook'),
      addLibraryEntries: service('saveEntry'),
      createEnemyNpc: service('createSheet'),
      addEnemyNpcToInitiative: service('tracker'),
      addCombatant: service('plainMonster'),
      board: service('board'),
      addTokens: service('addTokens'),
      updateToken: service('updateToken'),
      // La ficha de un encuentro está en la iniciativa: guardar su diálogo también sincroniza «oculta».
      hiddenTurnsReady: async () => true,
      updateCombatant: async () => {},
      // El tablero del DM enlaza fichas de monstruo colocadas con su bloque (Supabase real).
      linkBoardMonster: async () => null,
      removeToken: async () => {},
      spellZones: async () => [],
      preparedEncounters: service('encounters'),
      savePreparedEncounter: service('saveEncounter'),
      stagedTokens: service('staged'),
      linkStaged: service('link'),
    });
    return Homebrew.load();
  });
}

async function identity(dm, modal, check) {
  await modal.getByLabel('Nombre', { exact: true }).fill(name);
  const race = await dm.evaluate(() => CampaignData.races.find(r => r.name === 'Orco' && r.source === 'VGM').id);
  await modal.locator('[name=race]').selectOption(race);
  check(
    'Enemigos homebrew: Orco muestra su figura primero y el modelo Orco en Sugeridas',
    (await modal.locator('[data-mini]').first().getAttribute('aria-pressed')) === 'true' &&
      (await modal
        .locator('[data-mini-options] section')
        .filter({ has: dm.getByRole('heading', { name: 'Sugeridas' }) })
        .locator('[data-mini=orc]')
        .count()) === 1,
  );
  await dm.evaluate(() => {
    CreatureMiniatures.groups['Infernales de prueba'] = ['goblin'];
  });
  await modal.locator('[name=type]').selectOption('infernal');
  check(
    'Enemigos homebrew: el tipo compatibiliza grupos nuevos por su etiqueta',
    (await modal
      .locator('[data-mini-options] > section')
      .filter({ has: dm.getByRole('heading', { name: 'Infernales de prueba' }) })
      .locator('[data-mini=goblin]')
      .count()) === 1,
  );
  await dm.evaluate(() => delete CreatureMiniatures.groups['Infernales de prueba']);
  await modal.getByLabel('Buscar miniatura').fill('adult red dragon');
  await modal.locator('[data-mini=dragon-red]').click();
  await modal.getByLabel('Grande', { exact: true }).check();
  assert.equal(await modal.locator('[name=miniForm]').inputValue(), 'young');
  await modal.locator('[name=miniForm]').selectOption('adult');
  await modal.getByLabel('Buscar miniatura').clear();
  const models = await modal.evaluate(d => {
    const C = CreatureMiniatures;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const buttons = new Set([...d.querySelectorAll('[data-mini]')].map(b => b.dataset.mini));
    return Object.keys(C.options).filter(id => {
      if (!buttons.has(id)) return true;
      if (id === 'sigil') return false;
      ctx.clearRect(0, 0, 128, 128);
      C.draw(ctx, id, 128, C.selection('', id, HomebrewEnemyUI.defaultForm(C, id, 'Grande')));
      return !ctx.getImageData(0, 0, 128, 128).data.some((v, i) => i % 4 === 3 && v);
    });
  });
  check('Enemigos homebrew: el selector incluye todos los modelos y todos dibujan', !models.length, models.join(', '));
}

async function author(dm, modal, tab) {
  const nested = dm.locator('dialog.ui-nested-dialog[open]');
  await tab('Estadísticas');
  await modal.locator('[name=str]').fill('16');
  await modal.getByLabel('Dados de golpe').fill('7d8+14');
  await modal.getByRole('button', { name: 'Promedio', exact: true }).click();
  assert.equal(await modal.getByLabel('PG', { exact: true }).inputValue(), '45');
  await tab('Ataques');
  await modal.getByRole('button', { name: '+ Ataque', exact: true }).click();
  await nested.getByLabel('Nombre', { exact: true }).fill('Garras de obsidiana');
  assert.equal(await nested.getByLabel('Bonificador de ataque').getAttribute('placeholder'), '+5');
  await nested.getByLabel('Daño', { exact: true }).fill('1d8+3');
  await nested.locator('[name=damageType]').selectOption('cortante');
  await nested.getByRole('button', { name: 'Guardar', exact: true }).click();
  await nested.waitFor({ state: 'hidden' });
  await modal.getByRole('button', { name: '+ Acción con salvación', exact: true }).click();
  await nested.getByLabel('Nombre', { exact: true }).fill('Aliento de ceniza');
  await nested.getByLabel('Área', { exact: true }).check();
  assert.ok(await nested.locator('.hb-spell-area-preview polygon').getAttribute('points'));
  await nested.getByLabel('Daño', { exact: true }).fill('3d6');
  await nested.locator('[name=damageType]').selectOption('fuego');
  await nested.locator('[name=recharge]').selectOption('5-6');
  await nested.getByText('Animación en el tablero', { exact: true }).click();
  await nested.locator('[data-hb-fx=burning-hands]').click();
  await nested.locator('[data-hb-play=burning-hands]').click();
  await nested.locator('.hb-spell-fx-preview:not([hidden])').waitFor();
  await nested.getByRole('button', { name: 'Guardar', exact: true }).click();
  await nested.waitFor({ state: 'hidden' });

  await tab('Conjuros');
  for (const [query, id] of [
    ['Descarga de fuego', 'fire-bolt'],
    ['Proyectil mágico', 'magic-missile'],
  ]) {
    await modal.getByLabel('Buscar conjuro').fill(query);
    await modal.locator(`[data-add-spell="${id}"]`).click();
  }
  await modal.getByLabel('Espacios de nivel 1', { exact: true }).fill('2');
  await modal.getByRole('button', { name: '+ Nuevo conjuro homebrew' }).click();
  await nested.getByLabel('Nombre', { exact: true }).fill(spellName);
  await nested.locator('[name=level]').selectOption('0');
  await nested.getByRole('tab', { name: 'Objetivo', exact: true }).click();
  await nested.getByLabel('Área', { exact: true }).check();
  await nested.getByLabel('Sale desde el lanzador', { exact: true }).check();
  await nested.getByRole('tab', { name: 'Efecto', exact: true }).click();
  await nested.getByLabel('Daño', { exact: true }).fill('1d10');
  await nested.locator('[name=damageType]').selectOption('fuego');
  await nested.getByLabel('Descripción', { exact: true }).fill('Una ascua vuela hacia el objetivo.');
  await nested.getByRole('tab', { name: 'Animación', exact: true }).click();
  await nested.getByRole('button', { name: 'Todas', exact: true }).click();
  await nested.locator('[data-hb-fx=shatter]').click();
  await nested.getByRole('tab', { name: 'Quién lo usa', exact: true }).click();
  await nested.getByLabel('Compartir con los jugadores de esta mesa').uncheck();
  await nested.getByRole('button', { name: 'Guardar conjuro' }).click();
  await nested.waitFor({ state: 'hidden' });
  await modal.locator('[data-chosen-spells]').getByText(spellName, { exact: false }).waitFor();
  assert.equal(await modal.locator('[name=spell-use-magic-missile]').inputValue(), 'slot');
  await tab('Defensas');
  await modal.locator('[data-defense=immune][data-type=fire]').click();
  await modal.locator('[data-defense=resist][data-type=fire]').click();
  assert.equal(await modal.locator('[data-defense=immune][data-type=fire]').getAttribute('aria-pressed'), 'false');
}

async function checkSheet(browser, base, dm, row, spell, store, check) {
  await dm.getByRole('tab', { name: 'Preparar', exact: true }).click();
  await dm.locator('.dm-ally-row').filter({ hasText: row.name }).getByRole('button', { name: 'Controlar' }).click();
  const npc = dm.frameLocator('#dm-ally-control iframe');
  await npc.locator('#active-character-name').filter({ hasText: row.name }).waitFor();
  await npc.getByRole('button', { name: 'Regla de Garras de obsidiana', exact: true }).waitFor();
  await npc.getByRole('button', { name: 'Regla de Aliento de ceniza', exact: true }).waitFor();
  await npc.locator('[data-action=cast][data-id=block-save-0]').click();
  await npc.locator('#modal').getByRole('button', { name: 'Usar acción', exact: true }).waitFor();
  await npc.locator('#modal').getByRole('button', { name: 'Cancelar', exact: true }).click();
  check(
    'Enemigos homebrew: Controlar abre la ficha con ataques, aliento y conjuro incrustado',
    await npc
      .locator('body')
      .evaluate(
        (_, id) => !window.Board && state.homebrew.spell.some(s => s.id === id) && Classes.usable(state).includes(id),
        spell.id,
      ),
  );
  await npc.locator('body').evaluate(() => {
    const service =
      method =>
      (...args) =>
        enemyServer(method, ...args);
    Object.assign(Cloud, {
      board: service('board'),
      spellZones: async () => [],
      subscribeBoard: async () => ({ send: service('broadcast'), close() {} }),
      pendingCommands: service('pending'),
      markApplied: service('applied'),
      damageCombatant: async () => ({ name: 'Enemigo', status: 'herido' }),
    });
  });
  await npc.locator(`[data-action=cast][data-id="${spell.id}"]`).click();
  await npc.getByRole('button', { name: 'Apuntar en el tablero', exact: true }).click();
  await npc.locator('#board-casting .bc-aim').waitFor();
  await npc.locator('#board-casting [data-bc=confirm]').click();
  await npc
    .locator('#board-casting .bc-result')
    .waitFor()
    .catch(async error => {
      throw Error(await npc.locator('#board-casting').innerText(), { cause: error });
    });
  check(
    'Enemigos homebrew: al lanzar desde el tablero se transmite la animación elegida',
    store.messages.some(m => m.t === 'spell-fx' && m.cast.spellId === spell.id && m.cast.id === 'shatter'),
  );
  const before = await npc.locator('body').evaluate(() => {
    Board.close();
    return state.hp;
  });
  const frame = await (await dm.locator('#dm-ally-control iframe').elementHandle()).contentFrame();
  await frame.waitForFunction(() => typeof window.screenChange === 'function');

  const pc = await openSheet(browser, base, { data: fixture, viewport: desktop });
  try {
    await pc.exposeFunction('pcFireDamage', payload =>
      frame.evaluate(
        payload =>
          screenChange('events', {
            eventType: 'INSERT',
            new: {
              id: 9901,
              kind: 'damage',
              target_character: payload.id,
              visibility: 'all',
              created_at: new Date().toISOString(),
              payload,
            },
          }),
        payload,
      ),
    );
    await pc.evaluate(id => {
      Cloud.damageCombatant = (id, amount, label, from, details) =>
        pcFireDamage({ id, amount, from, source: label, ...details });
      return TableUI.damageTarget(id, 13, 'Descarga de fuego', { type: 'fire' });
    }, row.id);
    await frame.waitForFunction(hp => state.hp === hp, before - 6, { timeout: 5000 });
    check('Enemigos homebrew: 13 de fuego de un PJ se reducen a 6 en la ficha', true);
  } finally {
    await pc.context().close();
  }
}

async function checkOtherEntryPoints(context, base, dm, enemy, filled, store, check) {
  const modal = dm.locator('#modal');
  await dm.getByRole('tab', { name: 'Campaña', exact: true }).click();
  await dm.locator(`[data-action=homebrew-enemy-add][data-id="${enemy.id}"]`).click();
  await modal.getByLabel('Nombre', { exact: true }).fill('Chamán de reserva');
  await modal.getByLabel('Sumar a la iniciativa').uncheck();
  await modal.getByRole('button', { name: 'Sumar', exact: true }).click();
  await modal.waitFor({ state: 'hidden' });
  const reserve = filled.enemyNpcs.find(r => r.name === 'Chamán de reserva');
  assert.ok(reserve && !filled.combatants.some(c => c.character_id === reserve.id));
  await dm.getByRole('button', { name: 'Tablero', exact: true }).click();
  if (!(await dm.locator('[data-action=bd-tool][data-tool=tokens]').isVisible()))
    await dm.getByRole('button', { name: 'Editar mapa', exact: true }).click();
  await dm.locator('[data-action=bd-tool][data-tool=tokens]').click();
  await dm.locator('[data-action=bd-token-tab]').filter({ hasText: 'Party' }).click();
  await dm.locator(`[data-action=bd-place-character][data-id="${reserve.id}"]`).click();
  await dm.waitForFunction(id => Board._state().tokens.some(t => t.character_id === id), reserve.id);
  const manual = store.tokens.find(t => t.character_id === reserve.id);
  check(
    'Enemigos homebrew: la colocación manual conserva el tamaño y la forma sin sumar a iniciativa',
    manual.size === 2 && manual.creature_model === 'dragon-red' && manual.model_form === 'adult' && manual.hidden,
  );
  await dm.evaluate(() => Board.close());

  const legacy = await dm.evaluate(() =>
    Homebrew.save(Homebrew.state.books[0].id, 'creature', {
      name: 'Vigía de tinta',
      size: 'Mediano',
      type: 'humanoide',
      cr: 1,
      hp: 12,
      ac: 13,
      speed: '30 pies, nadar 20 pies',
      skills: 'Percepción +4',
      traits: [['Siempre alerta', 'No duerme.']],
    }),
  );
  const picker = async (query, id) => {
    await modal.locator('#monster-q').fill(query);
    await modal.locator(`[data-action=bes-add][data-id="${id}"]`).click();
  };
  await dm.evaluate(() => MonsterUI.picker());
  await picker(name, enemy.id);
  await picker(legacy.name, legacy.id);
  await modal.locator('[data-action=bes-commit]').click();
  await modal.waitFor({ state: 'hidden' });
  check(
    'Enemigos homebrew: el bestiario suma el bloque y el legado como criaturas sin ficha',
    !filled.enemyNpcs.some(r => r.data.block?.templateId === enemy.id && r.data.combatSheet?.temp) &&
      filled.combatants.some(c => c.monster_id === enemy.id && !c.character_id) &&
      filled.combatants.some(c => c.name === legacy.name && !c.character_id),
  );

  const compendium = await context.newPage();
  try {
    await compendium.goto(base + 'compendium.html');
    await wireDM(compendium);
    await compendium.locator('#compendium-q').fill(legacy.name);
    await compendium.locator('#compendium-results [data-detail]').filter({ hasText: legacy.name }).click();
    await compendium.locator(`[data-hb=edit][data-id="${legacy.id}"]`).click();
    const edit = compendium.locator('#modal');
    await edit.getByRole('tab', { name: 'Estadísticas', exact: true }).click();
    const preserved =
      (await edit.locator('[name=swim]').inputValue()) === '20' &&
      (await edit.locator('[name=skill-perception]').inputValue()) === '4';
    await edit.getByRole('tab', { name: 'Rasgos', exact: true }).click();
    check(
      'Enemigos homebrew: el compendio abre el constructor con los datos de una criatura anterior',
      preserved && (await edit.locator('[name=traits-name]').inputValue()) === 'Siempre alerta',
    );
  } finally {
    await compendium.close();
  }
}

async function checkRaceFigure(browser, base, dm, filled, store, check) {
  // checkSheet deja abierta la ficha del enemigo; el DM la cierra antes de volver al tablero.
  const control = dm.locator('#dm-ally-control');
  if (await control.isVisible()) {
    await control.getByRole('button', { name: 'Cerrar ficha de aliado' }).click();
    await control.waitFor({ state: 'hidden' });
  }
  const createRaceOrc = name =>
    dm
      .evaluate(async name => {
        const orcId = CampaignData.races.find(r => r.name === 'Orco' && r.source === 'VGM').id;
        const data = Homebrew.clean('creature', {
          name,
          race: orcId,
          type: 'humanoide',
          size: 'Grande',
          cr: 2,
          ac: 14,
          hp: 30,
          ab: [16, 12, 14, 10, 11, 10],
          mini: { race: true },
        });
        const sheet = HomebrewEnemyUI.sheetFor(data, party.campaign, { name });
        const row = await HomebrewEnemyUI.createSheet(party.campaign, sheet);
        await encounterChange(() => {});
        // Como el aviso en vivo de Supabase: el tablero abierto recarga la party (lo mismo que hace «Sumar»).
        Board.onParty('characters');
        return row;
      }, name)
      .then(async row => {
        await dm.waitForFunction(id => Board._state().party?.enemyNpcs?.some(r => r.id === id), row.id);
        return row;
      });

  const openTokensParty = async () => {
    await dm.getByRole('button', { name: 'Tablero', exact: true }).click();
    if (!(await dm.locator('[data-action=bd-tool][data-tool=tokens]').isVisible()))
      await dm.getByRole('button', { name: 'Editar mapa', exact: true }).click();
    await dm.locator('[data-action=bd-tool][data-tool=tokens]').click();
    await dm.locator('[data-action=bd-token-tab]').filter({ hasText: 'Party' }).click();
  };

  // Colocada a mano: la figura de la raza viaja en el stage (fig1:…, de #171), no en creature_model.
  const chief = await createRaceOrc('Jefe de colmillo');
  await openTokensParty();
  await dm.locator(`[data-action=bd-place-character][data-id="${chief.id}"]`).click();
  await dm.waitForFunction(id => Board._state().tokens.some(t => t.character_id === id), chief.id);
  const chiefToken = store.tokens.find(t => t.character_id === chief.id);
  check(
    'Enemigos homebrew: colocada a mano, la figura de la raza viaja en el stage con el tamaño del bloque',
    chiefToken?.creature_model == null && chiefToken.stage?.startsWith('placed:fig1:') && chiefToken.size === 2,
    JSON.stringify(chiefToken),
  );
  chiefToken.hidden = false;
  await dm.evaluate(() => Board.close());

  // En un encuentro preparado el stage guarda el encuentro: la figura va como creature_model race-<clave> (034).
  const prepareRaceEncounter = async (title, creature) => {
    const modal = dm.locator('#modal');
    await dm.getByRole('tab', { name: 'Preparar', exact: true }).click();
    await dm.getByRole('button', { name: '+ Preparar encuentro', exact: true }).click();
    await modal.locator('[name=name]').fill(title);
    await modal.getByRole('button', { name: 'Crear', exact: true }).click();
    await dm.waitForFunction(title => Encounters.list().some(e => e.name === title), title);
    const encId = await dm.evaluate(title => Encounters.list().find(e => e.name === title).id, title);
    const card = dm.locator(`details.prepared[data-id="${encId}"]`);
    if (!(await card.evaluate(d => d.open))) await card.locator('summary').click();
    await card.locator('[data-action=prep-srd]').click();
    await modal.locator('#monster-q').fill(creature.name);
    await modal.locator(`[data-action=bes-add][data-id="${creature.id}"]`).click();
    await modal.locator('[data-action=bes-commit]').click();
    await dm.waitForFunction(id => Encounters.get(id)?.monsters.length === 1, encId);
    const member = await dm.evaluate(id => Encounters.get(id).monsters[0], encId);
    const stage = 'enc:' + encId + ':' + member.uid;
    store.tokens.push({
      id: 'staged-' + encId,
      name: creature.name,
      map_id: 'cueva',
      kind: 'monster',
      size: 2,
      x: 4,
      y: 10,
      hidden: true,
      stage,
    });
    return { encId, card, stage };
  };
  const warrior = await dm.evaluate(async () => {
    const book = (await Cloud.libraryBooks()).find(b => b.title === 'Homebrew del DM').id;
    const data = await Homebrew.save(book, 'creature', {
      name: 'Guerrero de colmillo',
      race: CampaignData.races.find(r => r.name === 'Orco' && r.source === 'VGM').id,
      type: 'humanoide',
      size: 'Grande',
      cr: 2,
      ac: 14,
      hp: 30,
      ab: [16, 12, 14, 10, 11, 10],
      mini: { race: true },
    });
    await Homebrew.load();
    await MonsterUI.load(true);
    return { id: data.id, name: data.name };
  });
  const ambush = await prepareRaceEncounter('Emboscada de colmillos', warrior);
  await ambush.card.locator('[data-action=prep-launch]').click();
  await dm.waitForFunction(id => Encounters.get(id)?.launched, ambush.encId);
  const warriorToken = store.tokens.find(t => t.stage === ambush.stage);
  check(
    'Enemigos homebrew: lanzada desde un encuentro preparado, la criatura guarda creature_model race-orc',
    warriorToken?.creature_model === 'race-orc' && warriorToken.combatant_id && warriorToken.size === 2,
    JSON.stringify(warriorToken),
  );

  await openTokensParty();
  await dm.locator('[data-action=bd-token-tab]').filter({ hasText: 'En el mapa' }).click();
  await dm.locator(`[data-action=bd-select][data-id="${warriorToken.id}"]`).click();
  await dm.locator('#board-card [data-action=bd-token-edit]').click();
  const modal = dm.locator('#modal');
  const select = modal.locator('select[name=creature_model]');
  await select.waitFor();
  const dialogRaceLabel = await select.evaluate(el => ({
    value: el.value,
    label: el.selectedOptions[0]?.textContent || '',
  }));
  await modal.getByRole('button', { name: 'Guardar', exact: true }).click();
  await modal.waitFor({ state: 'hidden' });
  check(
    'Enemigos homebrew: editar la ficha conserva race-orc y muestra Figura de la raza (Orco)',
    dialogRaceLabel.value === 'race-orc' &&
      dialogRaceLabel.label === 'Figura de la raza (Orco)' &&
      warriorToken.creature_model === 'race-orc' &&
      warriorToken.size === 2,
    JSON.stringify({ dialogRaceLabel, warriorToken }),
  );
  await dm.evaluate(() => Board.close());

  const viewerContext = await browser.newContext({
    viewport: desktop,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  try {
    const partyPayload = {
      ...structuredClone(filled),
      enemyNpcs: [],
      secrets: [],
      viewerIsDM: false,
    };
    const boardPayload = {
      board: { map_id: 'cueva' },
      maps: [{ id: 'cueva', name: 'Cueva', grid: { cols: 24, rows: 16 }, fog: { on: false } }],
      tokens: structuredClone(store.tokens.filter(t => !t.hidden)),
    };
    await viewerContext.route('**/config.js', route =>
      route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
    );
    await viewerContext.route('**/cloud.js', route =>
      route.fulfill({
        contentType: 'application/javascript',
        body:
          fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8') +
          `
          Object.assign(Cloud, {
            enabled: true,
            user: async () => ({ id: 'jugador-1' }),
            party: async () => (${JSON.stringify(partyPayload)}),
            board: async () => (${JSON.stringify(boardPayload)}),
            subscribe: async () => () => {},
            subscribeBoard: async () => ({ send() {}, close() {} }),
            preparedEncounters: async () => [],
            spellZones: async () => [],
            hiddenTurnsReady: async () => true,
          });`,
      }),
    );

    for (const [label, url] of [
      ['jugador', 'board.html#dm-screen'],
      ['TV', 'board.html?tv=1#dm-screen'],
    ]) {
      const page = await viewerContext.newPage();
      page.on('pageerror', e => errors.push(`Enemigos homebrew (${label}): ${e.message}`));
      await page.goto(base + url);
      await page.waitForFunction(
        ids => Board._state().mapId === 'cueva' && ids.every(id => !!Board._tokenArt(id)?.hasSprite),
        [chiefToken.id, warriorToken.id],
      );
      const result = await page.evaluate(
        ids =>
          new Promise(resolve =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                const expected = Miniatures.appearanceKey(Miniatures.raceFigure('orc'));
                const canvas = document.getElementById('board');
                const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
                let painted = false;
                for (let i = 3; i < pixels.length; i += 4) {
                  if (pixels[i]) {
                    painted = true;
                    break;
                  }
                }
                resolve({
                  enemies: Board._state().party.enemyNpcs.length,
                  art: ids.map(id => Board._tokenArt(id)),
                  expected,
                  painted,
                });
              }),
            ),
          ),
        [chiefToken.id, warriorToken.id],
      );
      check(
        `Enemigos homebrew (${label}): sin fichas enemigas dibuja la figura de la raza (a mano y de encuentro), no el emblema`,
        result.enemies === 0 &&
          result.art.every(
            art => art.creature === null && art.figure === result.expected && art.hasSprite && art.size === 2,
          ) &&
          result.painted,
        JSON.stringify(result),
      );
      await page.close();
    }
  } finally {
    await viewerContext.close();
  }

  // Sin 034 la base rechaza race-*: el encuentro se lanza igual, sin la figura, y avisa.
  const raid = await prepareRaceEncounter('Incursión de colmillos', warrior);
  await dm.evaluate(() => enemyServer('rejectRaceOnce'));
  await raid.card.locator('[data-action=prep-launch]').click();
  await dm.waitForFunction(id => Encounters.get(id)?.launched, raid.encId);
  const raidToken = store.tokens.find(t => t.stage === raid.stage);
  const toastText = await dm.locator('#toast').innerText();
  check(
    'Enemigos homebrew: sin migración 034 el encuentro enlaza la criatura sin race-* y avisa',
    raidToken?.combatant_id &&
      raidToken.creature_model == null &&
      toastText.includes(
        'Aplicá la migración 034_race_miniatures.sql en Supabase para que los jugadores vean la figura de la raza.',
      ),
    JSON.stringify({ raidToken, toastText }),
  );
}

module.exports = async function homebrewEnemies(browser, base, check, errors) {
  const { context, page: dm, filled, writes } = await screenContext(browser, { viewport: desktop, errors });
  context.setDefaultTimeout(10000);
  dm.on('console', message => {
    if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico'))
      errors.push('Enemigos homebrew: ' + message.text());
  });
  filled.campaign.settings.sources = ['PHB', 'VGM'];
  filled.encounter = null;
  const store = await server(context, filled, writes);
  const modal = dm.locator('#modal');
  const tab = label => modal.getByRole('tab', { name: label, exact: true }).click();
  try {
    await dm.goto(base + dmUrl());
    await dm.getByRole('tab', { name: 'Campaña', exact: true }).click();
    await wireDM(dm);
    const open = () => dm.locator('[data-action=homebrew-enemy-new]').click();
    for (const width of [1440, 375]) {
      await dm.setViewportSize({ width, height: 900 });
      for (const style of ['clean', 'pixel']) {
        await dm.evaluate(style => UIStyle.set(style), style);
        await open();
        let fits = true;
        for (const label of ['Identidad', 'Estadísticas', 'Ataques', 'Conjuros', 'Rasgos', 'Defensas']) {
          await tab(label);
          fits &&= await modal.evaluate(d => {
            const body = d.querySelector('.ui-dialog-body');
            const r = d.getBoundingClientRect();
            return r.left >= 0 && r.right <= innerWidth + 1 && body.scrollWidth <= body.clientWidth + 1;
          });
        }
        check(`Enemigos homebrew: editor en ${style} a ${width} px sin desborde horizontal`, fits);
        await modal.getByRole('button', { name: 'Cancelar', exact: true }).click();
      }
    }
    await dm.setViewportSize(desktop);
    await open();
    await identity(dm, modal, check);
    await author(dm, modal, tab);
    await modal.getByRole('button', { name: 'Guardar y sumar…', exact: true }).click();
    await modal.getByLabel('Cantidad').fill('2');
    assert.equal(await modal.getByLabel('Nombre 1', { exact: true }).inputValue(), name + ' 1');
    assert.equal(await modal.getByLabel('Nombre 2', { exact: true }).inputValue(), name + ' 2');
    assert.equal(await modal.getByLabel('Sumar a la iniciativa').isChecked(), true);
    await modal.getByRole('button', { name: 'Sumar', exact: true }).click();
    await modal.waitFor({ state: 'hidden' });
    const enemy = store.entries.find(e => e.kind === 'monster').data;
    const spell = store.entries.find(e => e.kind === 'spell').data;
    // Con «Sumar a la iniciativa», las criaturas entran como combatientes con su bloque, sin ficha.
    const enemies = filled.combatants.filter(c => c.kind === 'monster' && c.monster_id === enemy.id);
    assert.equal(enemies.length, 2);
    const block = await dm.evaluate(id => {
      const data = Homebrew.entry(id)?.data;
      const b = MonsterRuntime.blockFor(MonsterUI.byId(id) || { ...data, homebrew: { data } });
      return {
        area: b?.saveActions?.[0]?.area?.kind,
        fx: b?.saveActions?.[0]?.fx,
        bolt: Boolean(b?.spellcasting?.spells?.some(s => s.id === 'fire-bolt' && s.use === 'will')),
        spell: Boolean(b?.spellcasting?.spells?.length),
      };
    }, enemy.id);
    check(
      'Enemigos homebrew: Guardar y sumar suma dos criaturas sin ficha a la iniciativa y guarda en Homebrew del DM',
      store.books.length === 1 &&
        store.books[0].title === 'Homebrew del DM' &&
        !store.books[0].shared_with &&
        Boolean(spell?.id) &&
        !filled.enemyNpcs.some(r => r.data.block?.templateId === enemy.id) &&
        enemies.map(e => e.name).join('|') === `${name} 1|${name} 2` &&
        block.area === 'cone' &&
        block.fx === 'burning-hands' &&
        block.bolt,
    );

    await dm.getByRole('button', { name: 'Tablero', exact: true }).click();
    await dm.waitForFunction(
      ids => ids.every(id => Board._state().tokens.some(t => t.combatant_id === id)),
      enemies.map(e => e.id),
    );
    check(
      'Enemigos homebrew: los tokens automáticos conservan modelo, forma y tamaño del bloque',
      await dm.evaluate(
        ids =>
          Board._state()
            .tokens.filter(t => ids.includes(t.combatant_id))
            .every(t => t.creature_model === 'dragon-red' && t.model_form === 'adult' && t.size === 2),
        enemies.map(e => e.id),
      ),
    );
    await dm.evaluate(() => Board.close());

    await dm.getByRole('tab', { name: 'Preparar', exact: true }).click();
    await dm.getByRole('button', { name: '+ Preparar encuentro', exact: true }).click();
    await modal.locator('[name=name]').fill('Cueva de brasas');
    await modal.getByRole('button', { name: 'Crear', exact: true }).click();
    await dm.getByRole('button', { name: 'Criatura del catálogo', exact: true }).click();
    await modal.locator('#monster-q').fill(name);
    await modal.locator(`[data-action=bes-add][data-id="${enemy.id}"]`).click();
    await modal.locator('[data-action=bes-commit]').click();
    await dm.waitForFunction(() => Encounters.list()[0]?.monsters.length === 1);
    const { data: prepared } = store.encounters[0];
    assert.equal(prepared.monsters[0].homebrewId, enemy.id);
    store.tokens.push({
      id: 'ready-token',
      name,
      map_id: 'cueva',
      kind: 'monster',
      size: 2,
      x: 14,
      y: 5,
      hidden: true,
      stage: 'enc:' + prepared.id + ':' + prepared.monsters[0].uid,
    });
    await dm.evaluate(() => {
      const add = Cloud.addCombatant;
      Cloud.addCombatant = () => {
        Cloud.addCombatant = add;
        throw Error('Falló la iniciativa de prueba.');
      };
    });
    await dm.evaluate(() => {
      const launch = Encounters.launch;
      Encounters.launch = async (...args) => {
        try {
          return await launch(...args);
        } catch (err) {
          window.__launchErrors = [...(window.__launchErrors || []), err.stack];
          throw err;
        }
      };
    });
    const sheetsBeforeLaunch = filled.enemyNpcs.length;
    const fightersBefore = filled.combatants.filter(c => c.monster_id === enemy.id).length;
    await dm.getByRole('button', { name: '¡Lanzar!', exact: true }).click();
    await dm.getByText('Falló la iniciativa de prueba.', { exact: true }).waitFor();
    await dm.getByRole('button', { name: '¡Lanzar!', exact: true }).click();
    await dm.waitForFunction(() => Encounters.list()[0]?.launched);
    const linked = store.tokens.find(t => t.id === 'ready-token');
    const launched = filled.combatants.filter(c => c.monster_id === enemy.id);
    check(
      'Enemigos homebrew: el encuentro preparado lanza la criatura sin ficha y la enlaza al token con modelo y forma',
      linked.creature_model === 'dragon-red' &&
        linked.model_form === 'adult' &&
        filled.enemyNpcs.length === sheetsBeforeLaunch &&
        launched.length === fightersBefore + 1 &&
        launched.some(c => c.id === linked.combatant_id),
    );
    await checkOtherEntryPoints(context, base, dm, enemy, filled, store, check);
    // «Controlar» sigue disponible para un enemigo guardado como PNJ (sin sumarlo a la iniciativa).
    const saved = filled.enemyNpcs.find(r => r.data.block?.templateId === enemy.id);
    assert.ok(saved, 'falta el PNJ guardado sin iniciativa');
    await checkSheet(browser, base, dm, saved, spell, store, check);
    await checkRaceFigure(browser, base, dm, filled, store, check);
  } finally {
    await context.close();
  }
  await checkSlowStagedLaunch(browser, base, check, errors);
};

async function checkSlowStagedLaunch(browser, base, check, errors) {
  const { context, page: dm, filled } = await screenContext(browser, { viewport: desktop, errors });
  context.setDefaultTimeout(15000);
  dm.on('console', message => {
    if (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico'))
      errors.push('Lanzamiento lento (DM): ' + message.text());
  });
  filled.characters = filled.characters.slice(0, 1);
  filled.combatants = filled.combatants.slice(0, 1);
  filled.secrets = [];
  filled.enemyNpcs = [];
  filled.encounter = null;

  const encId = 'enc-slow';
  const encounter = {
    id: encId,
    name: 'Guardia infernal',
    style: 'battle',
    cry: '',
    theme: '',
    launched: false,
    monsters: [
      { uid: 'u-cult', monsterId: 'cultist', name: 'Sectario', hp: 9, ac: 12, initMod: 1 },
      { uid: 'u-imp', monsterId: 'imp', name: 'Diablillo', hp: 10, ac: 13, initMod: 3 },
      { uid: 'u-mage', monsterId: 'mage', name: 'Mago', hp: 40, ac: 12, initMod: 2 },
    ],
  };
  const encounters = [{ id: encId, revision: 1, data: encounter }];
  const stagedCoords = {
    'staged-cult': { x: 4, y: 4 },
    'staged-imp': { x: 8, y: 6 },
    'staged-mage': { x: 12, y: 5 },
  };
  const tokens = [
    { id: 'lyra-token', kind: 'pc', character_id: 'pc-1', name: 'Lyra', map_id: 'cueva', size: 1, x: 2, y: 6 },
    {
      id: 'staged-cult',
      kind: 'monster',
      name: 'Sectario',
      map_id: 'cueva',
      size: 1,
      x: 4,
      y: 4,
      hidden: true,
      stage: `enc:${encId}:u-cult`,
      combatant_id: null,
    },
    {
      id: 'staged-imp',
      kind: 'monster',
      name: 'Diablillo',
      map_id: 'cueva',
      size: 1,
      x: 8,
      y: 6,
      hidden: true,
      stage: `enc:${encId}:u-imp`,
      combatant_id: null,
    },
    {
      id: 'staged-mage',
      kind: 'monster',
      name: 'Mago',
      map_id: 'cueva',
      size: 1,
      x: 12,
      y: 5,
      hidden: true,
      stage: `enc:${encId}:u-mage`,
      combatant_id: null,
    },
  ];
  const board = {
    board: { map_id: 'cueva' },
    maps: [{ id: 'cueva', name: 'Cueva', grid: { cols: 24, rows: 16 }, fog: { on: false } }],
    tokens,
  };
  const boardAddedTokens = [];
  let serial = 0;
  let boardPage;

  const notifyParty = () =>
    boardPage?.evaluate(() => window.boardOnParty?.('combatants', { eventType: 'INSERT' })).catch(() => {});
  const notifyToken = token =>
    boardPage
      ?.evaluate(row => window.boardOnBoard?.('map_tokens', { eventType: 'UPDATE', new: row }), structuredClone(token))
      .catch(() => {});

  await context.exposeFunction('slowLaunchServer', async (method, ...args) => {
    switch (method) {
      case 'party':
        return structuredClone(filled);
      case 'board':
        return structuredClone(board);
      case 'encounters':
        return structuredClone(encounters);
      case 'saveEncounter': {
        const [, id, data] = args;
        const row = { id, data, revision: encounters[0].revision + 1 };
        encounters[0] = row;
        return row;
      }
      case 'staged':
        return structuredClone(tokens.filter(t => t.stage?.startsWith('enc:' + args[1] + ':')));
      case 'plainMonster': {
        const [, combatant, profile] = args;
        const row = { ...combatant, id: 'plain-' + ++serial, monster_id: profile.monster_id, status: 'ileso' };
        filled.combatants.push(row);
        filled.secrets?.push({ ...profile, combatant_id: row.id });
        notifyParty();
        return row;
      }
      case 'createSheet': {
        await new Promise(r => setTimeout(r, 3700));
        const [table, data] = args;
        const id = 'temp-sheet-' + ++serial;
        filled.enemyNpcs.push({ id, owner_id: table.dm_id, name: data.name, data, updated_at: String(serial) });
        return id;
      }
      case 'tracker': {
        const [id, init, hidden] = args;
        const row = filled.enemyNpcs.find(x => x.id === id);
        filled.combatants.push({
          id,
          name: row.name,
          character_id: id,
          kind: 'monster',
          init,
          hidden: !!hidden,
          status: 'ileso',
        });
        filled.secrets.push({
          combatant_id: id,
          hp: row.data.hp,
          max_hp: row.data.block.hp,
          ac: row.data.block.ac,
        });
        notifyParty();
        return id;
      }
      case 'link': {
        const [, links] = args;
        for (const l of links) {
          const token = tokens.find(t => t.stage === l.stage);
          if (!token) continue;
          if (l.npcId) {
            const row = filled.enemyNpcs.find(r => r.id === l.npcId);
            Object.assign(token, {
              ...l.appearance,
              combatant_id: l.combatantId,
              character_id: row.id,
              name: row.name,
              label: l.label ?? token.label,
              hidden: false,
              updated_at: new Date().toISOString(),
            });
          } else {
            Object.assign(token, {
              ...l.appearance,
              combatant_id: l.combatantId,
              name: l.name,
              label: l.label,
              hidden: !!l.hidden,
              updated_at: new Date().toISOString(),
            });
            for (let i = tokens.length - 1; i >= 0; i--) {
              if (tokens[i].id !== token.id && tokens[i].combatant_id === l.combatantId) tokens.splice(i, 1);
            }
          }
          notifyToken(token);
        }
        return null;
      }
      case 'boardAddTokens': {
        const [rows] = args;
        boardAddedTokens.push(...structuredClone(rows));
        const created = rows.map(r => ({ ...r, id: 'auto-' + ++serial }));
        tokens.push(...created);
        return structuredClone(created);
      }
      case 'updateToken': {
        const [id, patch] = args;
        const token = tokens.find(t => t.id === id);
        if (!token) return [];
        Object.assign(token, patch, { updated_at: new Date().toISOString() });
        return [structuredClone(token)];
      }
      case 'removeToken': {
        const [id] = args;
        const i = tokens.findIndex(t => t.id === id);
        if (i >= 0) tokens.splice(i, 1);
        return null;
      }
      default:
        return null;
    }
  });

  try {
    boardPage = await context.newPage();
    boardPage.on('pageerror', e => errors.push('Lanzamiento lento (Tablero): ' + e.message));
    await boardPage.route('**/cloud.js', route =>
      route.fulfill({
        contentType: 'application/javascript',
        body:
          fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8') +
          `
          const slowService = method => (...args) => slowLaunchServer(method, ...args);
          Object.assign(Cloud, {
            enabled: true,
            user: async () => ({ id: 'dm' }),
            party: slowService('party'),
            board: slowService('board'),
            preparedEncounters: slowService('encounters'),
            subscribe: async (_, handler) => {
              window.boardOnParty = handler;
              return () => {};
            },
            subscribeBoard: async (_, handler) => {
              window.boardOnBoard = handler;
              return { send() {}, close() {} };
            },
            addTokens: slowService('boardAddTokens'),
            updateToken: slowService('updateToken'),
            removeToken: slowService('removeToken'),
            hiddenTurnsReady: async () => true,
            spellZones: async () => [],
            libraryBooks: async () => [],
            libraryEntries: async () => [],
          });`,
      }),
    );
    await boardPage.goto(base + dmUrl().replace('dm.html', 'board.html'));
    await boardPage.waitForFunction(
      () =>
        window.Board?._state().mapId === 'cueva' &&
        typeof window.boardOnParty === 'function' &&
        typeof window.boardOnBoard === 'function',
    );

    await dm.goto(base + dmUrl());
    await dm.evaluate(() => {
      const slowService =
        method =>
        (...args) =>
          slowLaunchServer(method, ...args);
      Object.assign(Cloud, {
        hasSession: () => true,
        libraryBooks: async () => [],
        libraryEntries: async () => [],
        createEnemyNpc: slowService('createSheet'),
        addEnemyNpcToInitiative: slowService('tracker'),
        addCombatant: slowService('plainMonster'),
        board: slowService('board'),
        preparedEncounters: slowService('encounters'),
        savePreparedEncounter: slowService('saveEncounter'),
        stagedTokens: slowService('staged'),
        linkStaged: slowService('link'),
      });
      return Promise.all([Homebrew.load(), Encounters.sync()]);
    });

    await dm.getByRole('tab', { name: 'Preparar', exact: true }).click();
    const card = dm.locator(`details.prepared[data-id="${encId}"]`);
    if (!(await card.evaluate(d => d.open))) await card.locator('summary').click();
    await card.locator('[data-action=prep-launch]').click();
    await dm.waitForFunction(id => Encounters.get(id)?.launched, encId, { timeout: 15000 });
    await boardPage.waitForFunction(
      () => Board._state().party?.combatants?.filter(c => c.kind === 'monster').length === 3,
      null,
      { timeout: 15000 },
    );
    await boardPage.waitForTimeout(400);

    const boardMonsters = await boardPage.evaluate(() => Board._state().tokens.filter(t => t.kind === 'monster'));
    const serverMonsters = tokens.filter(t => t.kind === 'monster');
    const allMatchStaged =
      boardMonsters.length === 3 &&
      serverMonsters.length === 3 &&
      boardAddedTokens.length === 0 &&
      filled.enemyNpcs.length === 0 &&
      Object.entries(stagedCoords).every(([id, pos]) => {
        const b = boardMonsters.find(t => t.id === id);
        const s = serverMonsters.find(t => t.id === id);
        return (
          b &&
          s &&
          b.x === pos.x &&
          b.y === pos.y &&
          s.x === pos.x &&
          s.y === pos.y &&
          !b.hidden &&
          !s.hidden &&
          Boolean(b.combatant_id) &&
          b.combatant_id === s.combatant_id
        );
      });
    check(
      'Encuentros preparados: lanzar con un servidor lento no duplica las fichas en el tablero',
      allMatchStaged,
      JSON.stringify({ boardAddedTokens, boardMonsters, serverMonsters }),
    );
  } finally {
    await context.close();
  }
}
