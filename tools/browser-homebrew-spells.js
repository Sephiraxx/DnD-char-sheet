const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { screenContext, dmUrl } = require('./browser-dm-screen');
const { openSheet } = require('./browser-sheet');
const fixture = require('../test/fixtures/wizard-3.json');

const lineName = 'Lanza de sangre';
const boltName = 'Ascua índigo';
const desktop = { width: 1440, height: 900 };

async function builder(page, name, line) {
  const modal = page.locator('#modal');
  const tab = label => modal.getByRole('tab', { name: label, exact: true }).click();
  await modal.getByLabel('Nombre', { exact: true }).fill(name);
  await modal.locator('[name=level]').selectOption(line ? '3' : '0');
  if (line) {
    await modal.getByLabel('Duración', { exact: true }).fill('Hasta 1 minuto');
    await modal.getByLabel('Concentración', { exact: true }).check();
  }
  await tab('Objetivo');
  if (line) {
    await modal.getByLabel('Área', { exact: true }).check();
    await modal.getByLabel('↗ Línea', { exact: true }).check();
    await modal.getByLabel('Largo (pies)', { exact: true }).fill('60');
    await modal.getByLabel('Ancho (pies)', { exact: true }).fill('5');
    await modal.getByLabel('Sale desde el lanzador', { exact: true }).check();
    assert.ok(await modal.locator('.hb-spell-area-preview polygon').getAttribute('points'));
  } else {
    await modal.getByLabel('Distancia (pies)').fill('120');
  }
  await tab('Efecto');
  await modal.getByLabel(line ? 'Salvación' : 'Ataque de conjuro', { exact: true }).check();
  if (line) {
    await modal.locator('[name=save]').selectOption('con');
    await modal.locator('[name=onSave]').selectOption('half');
  }
  await modal.getByLabel('Daño', { exact: true }).fill(line ? '6d8' : '1d10');
  await modal.locator('[name=damageType]').selectOption(line ? 'necrótico' : 'fuego');
  await modal
    .getByLabel('Descripción', { exact: true })
    .fill(line ? 'Una lanza de sangre atraviesa el área.' : 'Una ascua sale disparada.');
  await tab('Animación');
  const id = line ? 'lightning-bolt' : 'fire-bolt';
  await modal.locator(`[data-hb-fx="${id}"]`).click();
  await modal.locator(`[data-hb-play="${id}"]`).click();
  await page.waitForFunction(() => {
    const canvas = document.querySelector('.hb-spell-fx-preview');
    return canvas && !canvas.hidden && canvas.getContext('2d').getImageData(2, 2, 1, 1).data[3] > 0;
  });
  assert.equal(await page.evaluate(id => BoardPixelFX.failed.has(id), id), false);
  await tab('Quién lo usa');
  await modal.getByLabel('Mago', { exact: true }).check();
  await modal.getByLabel('Compartir con los jugadores de esta mesa').setChecked(line);
  await modal.getByRole('button', { name: 'Guardar conjuro', exact: true }).click();
  await modal.waitFor({ state: 'hidden' });
  return page.evaluate(name => Homebrew.state.entries.find(e => e.data.name === name).data, name);
}

async function receiver(browser, base, store, campaignId, mode, errors) {
  const context = await browser.newContext({ viewport: desktop, serviceWorkers: 'block' });
  await context.route('**/config.js', route =>
    route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
  );
  await context.route('**/cloud.js', route =>
    route.fulfill({
      contentType: 'application/javascript',
      body:
        fs.readFileSync(path.join(__dirname, '../cloud.js'), 'utf8') +
        `
        Object.assign(Cloud, {
          enabled: true, user: async () => ({ id: ${JSON.stringify(mode === 'DM' ? store.party.campaign.dm_id : 'spectator')} }),
          party: async () => (${JSON.stringify(store.party)}), board: async () => (${JSON.stringify(store.board)}),
          subscribe: async () => () => {}, spellZones: async () => [], preparedEncounters: async () => [], addTokens: async () => [],
          subscribeBoard: async (_, changed, receive) => {
            window.receiveHomebrew = receive;
            window.homebrewPartyChanged = changed;
            return { send() {}, close() {} };
          },
        });`,
    }),
  );
  const page = await context.newPage();
  page.on('pageerror', error => errors.push('Homebrew (' + mode + '): ' + error.message));
  page.on('console', message => {
    if (
      message.text().startsWith('BoardPixelFX') ||
      (message.type() === 'error' && !message.location().url.endsWith('/favicon.ico'))
    )
      errors.push('Homebrew (' + mode + '): ' + message.text());
  });
  await page.goto(base + 'board.html' + (mode === 'TV' ? '?tv' : '') + '#' + campaignId);
  await page.waitForFunction(() => window.receiveHomebrew && Board._state().mapId === 'homebrew-map');
  await page.evaluate(() => {
    window.homebrewPainted = [];
    const drawAir = BoardPixelFX.drawAir;
    BoardPixelFX.drawAir = (...args) => {
      drawAir(...args);
      const event = args[1];
      if (event.spellId && !homebrewPainted.includes(event.spellId)) homebrewPainted.push(event.spellId);
    };
  });
  return page;
}

async function compendium(context, base, dm, line, check, errors) {
  const collection = await dm.evaluate(() => ({
    books: Homebrew.state.books.map(b => ({
      id: b.id,
      title: b.title,
      homebrew: true,
      owner_id: 'dm',
      shared_with: b.shared,
    })),
    entries: Homebrew.state.entries.map(e => ({ ...e, book_id: e.bookId })),
  }));
  const page = await context.newPage();
  page.on('pageerror', error => errors.push('Conjuros homebrew (compendio): ' + error.message));
  try {
    await page.goto(base + 'compendium.html');
    await page.evaluate(async ({ books, entries }) => {
      Object.assign(Cloud, {
        hasSession: () => true,
        libraryBooks: async () => books,
        libraryEntries: async kind => entries.filter(e => e.kind === kind),
      });
      await Homebrew.load();
      document.querySelector('[data-hb=new][data-kind=spell]').click();
    }, collection);
    const modal = page.locator('#modal');
    await modal.getByRole('heading', { name: 'Nuevo conjuro', exact: true }).waitFor();
    const lazy = await page.evaluate(() => !window.BoardPixelFX);
    await modal.getByRole('tab', { name: 'Animación', exact: true }).click();
    await modal.getByRole('button', { name: 'Proyectil', exact: true }).click();
    await modal.locator('[data-hb-play=fire-bolt]').click();
    await modal.locator('.hb-spell-fx-preview:not([hidden])').waitFor();
    await modal.getByRole('button', { name: 'Cancelar', exact: true }).click();
    await page.locator('#compendium-q').fill(lineName);
    await page.locator('#compendium-results [data-detail]').filter({ hasText: lineName }).click();
    await page.locator(`[data-hb=edit][data-id="${line.id}"]`).click();
    await modal.getByRole('tab', { name: 'Quién lo usa', exact: true }).click();
    check(
      'Conjuros homebrew: el compendio abre el editor, carga la vista previa a pedido y conserva la colección al editar',
      lazy &&
        (await modal.locator('[name=bookId]').inputValue()) ===
          collection.entries.find(e => e.data.id === line.id).bookId,
    );
  } finally {
    await page.close();
  }
}

module.exports = async function homebrewSpells(browser, base, check, errors) {
  const { context, page: dm, filled, writes } = await screenContext(browser, { viewport: desktop, errors });
  context.setDefaultTimeout(10000);
  const others = [];
  try {
    await dm.goto(base + dmUrl());
    await dm.getByRole('tab', { name: 'Campaña', exact: true }).click();
    await dm.evaluate(() => {
      const books = [];
      const entries = [];
      Object.assign(Cloud, {
        hasSession: () => true,
        libraryBooks: async () => books,
        libraryEntries: async kind => entries.filter(entry => entry.kind === kind),
        saveLibraryBook: async row => {
          const book = { ...row, owner_id: 'dm', id: 'book-' + books.length };
          books.push(book);
          return book;
        },
        updateLibraryBook: async (id, patch) =>
          Object.assign(
            books.find(b => b.id === id),
            patch,
          ),
        addLibraryEntries: async (bookId, rows) => {
          for (const row of rows) {
            const previous = entries.findIndex(e => e.book_id === bookId && e.data.id === row.data.id);
            if (previous >= 0) entries.splice(previous, 1);
            entries.push({ ...row, book_id: bookId });
          }
        },
        deleteLibraryEntry: async (bookId, kind, id) => {
          const previous = entries.findIndex(e => e.book_id === bookId && e.kind === kind && e.data.id === id);
          if (previous >= 0) entries.splice(previous, 1);
        },
        updateSecret: async (id, patch) => {
          window.homebrewSecret = { id, ...patch };
        },
      });
      return Homebrew.load();
    });
    const open = () => dm.getByRole('button', { name: '+ Nuevo conjuro', exact: true }).click();
    await open();
    const line = await builder(dm, lineName, true);
    await dm.getByRole('button', { name: '+ Agregar', exact: true }).filter({ visible: true }).last().click();
    await dm.locator('#modal [name=kind]').selectOption('spell');
    const bolt = await builder(dm, boltName, false);
    check(
      'Conjuros homebrew: el DM guarda en la colección compartida o privada, según el conjuro',
      await dm.evaluate(
        ({ line, bolt }) => {
          const shared = Homebrew.book(Homebrew.entry(line.id).bookId);
          const privateBook = Homebrew.book(Homebrew.entry(bolt.id).bookId);
          return (
            shared.shared === 'dm-screen' &&
            shared.title.startsWith('Homebrew de ') &&
            privateBook.shared === null &&
            privateBook.title === 'Homebrew del DM'
          );
        },
        { line, bolt },
      ),
    );

    const modal = dm.locator('#modal');
    const edit = () =>
      dm
        .locator('.list-row')
        .filter({ hasText: lineName })
        .getByRole('button', { name: 'Editar', exact: true })
        .click();
    for (const width of [1440, 375]) {
      await dm.setViewportSize({ width, height: 900 });
      for (const style of ['clean', 'pixel']) {
        await dm.evaluate(style => UIStyle.set(style), style);
        await edit();
        let fits = true;
        for (const name of ['Básico', 'Objetivo', 'Efecto', 'Animación', 'Quién lo usa']) {
          await modal.getByRole('tab', { name, exact: true }).click();
          if (name === 'Animación') await modal.getByRole('button', { name: 'Todas', exact: true }).click();
          fits &&= await modal.evaluate(d => {
            const body = d.querySelector('.ui-dialog-body');
            const b = d.getBoundingClientRect();
            return b.left >= 0 && b.right <= innerWidth + 1 && body.scrollWidth <= body.clientWidth + 1;
          });
        }
        check(`Conjuros homebrew: editor en ${style} a ${width} px sin desborde horizontal`, fits);
        await modal.getByRole('button', { name: 'Cancelar', exact: true }).click();
      }
    }
    await dm.setViewportSize(desktop);
    await compendium(context, base, dm, line, check, errors);

    const casterId = 'pc-1';
    const campaignId = filled.campaign.id;
    const target = { id: 'guardia', name: 'Goblin vigía', status: 'ileso' };
    const data = {
      ...fixture,
      level: 5,
      known: [...fixture.known, bolt.id, line.id],
      prepared: [...fixture.prepared, line.id],
      slotsSpent: Array(9).fill(0),
      homebrew: { spell: [line, bolt] },
    };
    const store = {
      party: { ...filled, encounter: null, characters: [{ ...filled.characters[0], data }] },
      board: {
        board: { map_id: 'homebrew-map' },
        maps: [{ id: 'homebrew-map', name: 'Galería', grid: { cols: 16, rows: 12 }, fog: { on: false } }],
        tokens: [
          {
            id: 'caster-token',
            character_id: casterId,
            map_id: 'homebrew-map',
            kind: 'pc',
            name: 'Lyra',
            x: 1,
            y: 5,
            size: 1,
          },
          {
            id: 'goblin-token',
            combatant_id: target.id,
            map_id: 'homebrew-map',
            kind: 'monster',
            name: target.name,
            x: 7,
            y: 5,
            size: 1,
          },
        ],
      },
    };
    // Los receptores ven las fichas públicas, sin el contenido de las colecciones del lanzador.
    const receiverStore = structuredClone(store);
    delete receiverStore.party.characters[0].data.homebrew;
    const player = await receiver(browser, base, receiverStore, campaignId, 'jugador', errors);
    others.push(player);
    const tv = await receiver(browser, base, receiverStore, campaignId, 'TV', errors);
    others.push(tv);
    const dmBoard = await receiver(browser, base, receiverStore, campaignId, 'DM', errors);
    others.push(dmBoard);
    const caster = await openSheet(browser, base, { data, viewport: desktop });
    others.push(caster);
    caster.on('pageerror', error => errors.push('Conjuros homebrew (ficha): ' + error.message));
    const messages = [];
    const posts = [];
    const hits = [];
    await caster.exposeFunction('recordHomebrewCast', async message => {
      messages.push(message);
      await Promise.all([player, tv, dmBoard].map(page => page.evaluate(m => window.receiveHomebrew(m), message)));
    });
    await caster.exposeFunction('recordHomebrewPost', (kind, payload) => posts.push({ kind, payload }));
    await caster.exposeFunction('recordHomebrewDamage', (id, amount, details) => hits.push({ id, amount, details }));
    await caster.evaluate(
      ({ store, casterId, target, campaignId }) => {
        localStorage.setItem('dnd-dice-mode', 'auto');
        TableUI.link = () => ({ campaignId, characterId: casterId });
        TableUI.targets = () => ({ monsters: [target], allies: [], selfId: casterId });
        TableUI.shareRoll = () => {};
        TableUI.resolveTarget = async () => ({ hit: true, name: target.name });
        TableUI.damageTarget = async (id, amount, _, details) => {
          await recordHomebrewDamage(id, amount, details);
          return { name: target.name, status: 'herido' };
        };
        Object.assign(Cloud, {
          enabled: true,
          user: async () => ({ id: 'jugador-1' }),
          party: async () => store.party,
          board: async () => store.board,
          subscribeBoard: async () => ({ send: recordHomebrewCast, close() {} }),
          spellZones: async () => [],
          preparedEncounters: async () => [],
          post: async (_, kind, payload) => {
            await recordHomebrewPost(kind, payload);
            return { id: 'hb-' + Date.now() + Math.random(), kind, payload };
          },
          broadcastSpellTargets: async (_, kinds, targets, spell) =>
            recordHomebrewCast({ t: 'spell-targets', map: 'homebrew-map', kinds, targets, spell }),
        });
      },
      { store, casterId, target, campaignId },
    );
    const ready = id => caster.evaluate(id => BoardPlayer.openCast(id), id);
    const confirm = caster.locator('#board-casting [data-bc=confirm]');
    await ready(line.id);
    await caster.waitForFunction(() => Board._state().mapId === 'homebrew-map' && Board._state().channel);
    await caster.locator('#board-casting .bc-aim').waitFor();
    await confirm.click();
    await caster.locator('#board-casting [data-bc=skip-wait]').click();
    await caster.locator('#board-casting .bc-result').waitFor();
    const lineCast = messages.find(m => m.t === 'spell-fx')?.cast;
    const request = posts.find(m => m.kind === 'creature-save')?.payload;
    assert.ok(lineCast && request, JSON.stringify({ messages, posts }));
    check(
      'Conjuros homebrew: la línea transmite Relámpago, 60 × 5 pies, CON y el ID real',
      lineCast.id === 'lightning-bolt' &&
        lineCast.spellId === line.id &&
        lineCast.name === lineName &&
        lineCast.element === 'necrótico' &&
        lineCast.area.kind === 'line' &&
        lineCast.area.feet === 60 &&
        lineCast.area.width === 5 &&
        lineCast.area.self &&
        lineCast.targets.includes('goblin-token') &&
        request.spellId === line.id &&
        request.half === true &&
        request.ability === 'con' &&
        request.damage >= 6,
      JSON.stringify({ lineCast, request }),
    );

    await dm.evaluate(async request => {
      await screenPost('dm-screen', 'creature-save', request);
      await refresh();
    }, request);
    await dm.getByRole('tab', { name: /^En sesión/ }).click();
    await dm.locator('[data-action=save-resolve][data-target=guardia]').click();
    await modal.locator('[name=own]').fill('20');
    await modal.getByRole('button', { name: 'Resolver', exact: true }).click();
    await modal.waitFor({ state: 'hidden' });
    const outcome = writes.find(e => e.kind === 'creature-save-result')?.payload;
    check(
      'Conjuros homebrew: una salvación exitosa aplica la mitad redondeada hacia abajo',
      outcome?.success && outcome?.damage === Math.floor(request.damage / 2),
      JSON.stringify({ outcome, request }),
    );
    await caster.evaluate(() => {
      if (document.getElementById('modal')?.open) document.getElementById('modal').close();
      commit('Terminar concentración', s => Combat.endConcentration(s));
    });
    await caster.waitForFunction(id => Board._state().spellCasts.find(e => e.spellId === id)?.endedAt != null, line.id);
    check('Conjuros homebrew: terminar la concentración apaga la animación por el ID real', true);

    await ready(bolt.id);
    await caster.locator('#board-casting .bc-aim').waitFor();
    const point = await caster.evaluate(() => {
      const rect = document.querySelector('#board').getBoundingClientRect();
      const { x, y, s } = Board._state().view;
      return { x: rect.left + x + 7.5 * Miniatures.boardCell * s, y: rect.top + y + 5.5 * Miniatures.boardCell * s };
    });
    await caster.mouse.click(point.x, point.y);
    await caster.getByRole('button', { name: 'Uso mis propios dados', exact: true }).click();
    await caster.locator('#board-casting [name=physicalD20]').fill('20');
    await caster.locator('#board-casting [name=physical]').fill('12');
    await confirm.click();
    await caster.locator('#board-casting .bc-result').waitFor();
    const boltCast = messages.find(m => m.cast?.spellId === bolt.id)?.cast;
    check(
      'Conjuros homebrew: el ataque a distancia usa Descarga de fuego y el objetivo elegido',
      boltCast?.id === 'fire-bolt' &&
        boltCast?.element === 'fire' &&
        boltCast?.targets.join(',') === 'goblin-token' &&
        hits.length === 1 &&
        hits[0].id === target.id &&
        hits[0].amount === 12 &&
        /Ataque/.test(await caster.locator('#board-casting .bc-result').innerText()),
      JSON.stringify({ boltCast, hits }),
    );

    for (const [page, label] of [
      [player, 'el jugador'],
      [tv, 'la TV'],
      [dmBoard, 'el DM'],
    ]) {
      await page.waitForFunction(ids => ids.every(id => homebrewPainted.includes(id)), [line.id, bolt.id]);
      check(
        'Conjuros homebrew: ' + label + ' dibuja ambas animaciones con el catálogo oficial',
        await page.evaluate(
          ids => ids.every(id => !Catalog.spells.some(s => s.id === id)) && !BoardPixelFX.failed.size,
          [line.id, bolt.id],
        ),
      );
    }
    await caster.evaluate(id => {
      Board.close();
      cast(id);
    }, bolt.id);
    const sheetDialog = caster.locator('#modal');
    await sheetDialog.getByRole('button', { name: 'Registrar lanzamiento', exact: true }).click();
    await sheetDialog.getByRole('button', { name: 'Tirar ataque', exact: true }).click();
    await sheetDialog.getByRole('button', { name: 'Tirar daño', exact: true }).click();
    await player.waitForFunction(id => Board._state().spellCasts.filter(e => e.spellId === id).length >= 2, bolt.id);
    check(
      'Conjuros homebrew: la ficha lanza y transmite la animación también fuera del tablero',
      messages.some(m => m.t === 'spell-targets' && m.spell?.id === 'fire-bolt' && m.spell?.spellId === bolt.id),
    );
  } finally {
    await Promise.all(others.map(page => page.context().close()));
    await context.close();
  }
};
