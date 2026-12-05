const assert = require('node:assert/strict');
const { screenContext, dmUrl } = require('./browser-dm-screen');
const { load, LOGIC } = require('../test/load');
const creature = require('../test/fixtures/stat-block-creature.json');

module.exports = async function statBlock(browser, base, check, errors) {
  const { Rules, Homebrew, FriendlyNPC, PartyView } = load([...LOGIC, 'friendly-npcs.js', 'party-view.js']);
  const data = FriendlyNPC.fromBlock(
    Homebrew.blockFor({
      ...creature,
      spellcasting: {
        ...creature.spellcasting,
        spells: [
          { id: 'sacred-flame', use: 'will' },
          { id: 'magic-missile', use: 'slot' },
        ],
      },
    }),
  );
  const id = 'block-enemy';
  const pcId = 'pc-1';
  const map = 'stat-block-map';
  const boardFixture = {
    board: { map_id: map },
    maps: [{ id: map, name: 'Patio', grid: { cols: 14, rows: 10 }, fog: { on: false } }],
    tokens: [
      { id: 'enemy-token', kind: 'monster', character_id: id, combatant_id: id, name: data.name, x: 5, y: 4 },
      { id: 'pc-token', kind: 'pc', character_id: pcId, name: 'Lyra', x: 7, y: 4 },
    ].map(t => ({ ...t, size: 1, map_id: map })),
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
  const row = { id, name: data.name, owner_id: 'dm', updated_at: new Date().toISOString(), data };
  filled.enemyNpcs.push(row);
  filled.encounter = null;
  const pcRow = filled.characters.find(row => row.id === pcId);
  pcRow.data.known = [...new Set([...pcRow.data.known, 'fire-bolt'])];
  let projected;
  await context.exposeFunction('statBlockAddEnemy', (character, init, hidden) => {
    assert.equal(character, id);
    const s = PartyView.summarize(Rules.validate(data));
    projected = { combatant_id: id, hp: s.hp, max_hp: s.maxHP, ac: s.ac, saves: Object.fromEntries(s.saves) };
    filled.combatants.push({ id, character_id: id, kind: 'monster', name: data.name, init, hidden, status: 'ileso' });
    filled.secrets.push(projected);
  });
  const messages = [];
  await context.exposeFunction('statBlockMessage', message => messages.push(message));
  const watch = (page, label) => {
    page.on('pageerror', error => errors.push(`Bloque de estadísticas (${label}): ${error.message}`));
    page.on('console', message => {
      const url = message.location().url;
      if (message.type() === 'error' && !url.endsWith('/favicon.ico'))
        errors.push(`Bloque de estadísticas (${label}): ${message.text()}`);
    });
  };
  watch(dm, 'DM');
  try {
    await dm.goto(base + dmUrl());
    await dm.waitForFunction(id => typeof party !== 'undefined' && party?.enemyNpcs?.some(row => row.id === id), id);
    await dm.evaluate(async id => {
      Cloud.addEnemyNpcToInitiative = statBlockAddEnemy;
      await DmFriendlyUI.addToTracker(id);
      await DmFriendlyUI.control(id);
    }, id);
    assert.deepEqual([projected.ac, projected.hp, projected.saves.wis], [14, 45, 5]);
    const frameEl = dm.locator('#dm-ally-control iframe');
    const sheet = frameEl.contentFrame();
    const frame = await (await frameEl.elementHandle()).contentFrame();
    await sheet.locator('.stat-block').waitFor();
    assert.match(frame.url(), /app\.html\?aliado=/);
    for (const style of ['clean', 'pixel']) {
      await frame.evaluate(style => UIStyle.set(style), style);
      const header = await sheet.locator('.stat-block').innerText();
      check(
        'PNJ de bloque: ficha privada en el iframe · ' + style,
        header.includes('Bloque de estadísticas') &&
          header.includes('VD 5') &&
          header.includes('de 45') &&
          header.includes('Sabiduría +5') &&
          header.includes('fuego') &&
          !(await sheet.locator('#nav [href="#class"]').isVisible()) &&
          !(await sheet.locator('#nav [href="#gear"]').isVisible()) &&
          !(await sheet.getByRole('button', { name: 'Completar ficha' }).count()) &&
          !(await sheet.locator('[data-action=heroic-toggle]').count()),
        header,
      );
    }
    await frame.waitForFunction(() => TableUI.targets().monsters.some(t => t.player));
    await frame.evaluate(() => {
      localStorage.setItem('dnd-dice-mode', 'auto');
      Cloud.subscribeBoard = async () => ({ send: statBlockMessage, close() {} });
      Cloud.broadcastSpellTargets = async () => {};
      Cloud.spellZones = async () => [];
      Cloud.markApplied = async () => {};
    });
    const tap = async (page, loc, x, y) => {
      const at = await loc.locator('#board').evaluate(
        (canvas, [x, y]) => {
          const { view } = Board._state();
          const cell = view.s * Miniatures.boardCell;
          return { x: view.x + (x + 0.5) * cell, y: view.y + (y + 0.5) * cell };
        },
        [x, y],
      );
      const box = await loc.locator('#board').boundingBox();
      await page.mouse.click(box.x + at.x, box.y + at.y);
    };
    const aim = async (target, loc, spell) => {
      await target.evaluate(id => BoardPlayer.openCast(id), spell);
      await target.waitForFunction(map => window.Board?._state().mapId === map && Board._state().channel, map);
      await loc.locator('#board-casting .bc-aim').waitFor();
      // El tablero encuadra el conjuro en el cuadro siguiente: se espera ese cuadro antes de tocar el mapa.
      await target.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    };
    const confirm = async loc => {
      await loc.locator('#board-casting [data-bc=confirm]').click();
      await Promise.race([
        loc.locator('#board-casting [data-bc=skip-wait]').waitFor(),
        loc.locator('#board-casting .bc-result').waitFor(),
      ]);
      if (await loc.locator('#board-casting [data-bc=skip-wait]').isVisible())
        await loc.locator('#board-casting [data-bc=skip-wait]').click();
      await loc.locator('#board-casting .bc-result').waitFor();
    };
    await aim(frame, sheet, 'sacred-flame');
    assert.match(await sheet.locator('.bc-slots').innerText(), /A voluntad/);
    await tap(dm, sheet, 7, 4);
    await confirm(sheet);
    assert.equal(await frame.evaluate(() => state.slotsSpent[0]), 0);
    const will = writes.find(e => e.kind === 'area-save' && e.target_character === pcId);
    assert.equal(will.payload.dc, 13);

    await aim(frame, sheet, 'magic-missile');
    for (let i = 0; i < 3; i++) await tap(dm, sheet, 7, 4);
    await confirm(sheet);
    assert.equal(await frame.evaluate(() => state.slotsSpent[0]), 1);
    check(
      'PNJ de bloque: conjuros a voluntad y con espacio emiten los ID oficiales',
      ['sacred-flame', 'magic-missile'].every(id => messages.some(m => m.t === 'spell-fx' && m.cast.id === id)),
    );

    await aim(frame, sheet, 'block-save-0');
    await tap(dm, sheet, 7, 4);
    await confirm(sheet);
    const breath = messages.find(m => m.cast?.spellId === 'block-save-0')?.cast;
    const request = writes.find(e => e.kind === 'area-save' && e.payload.spellId === 'block-save-0');
    check(
      'PNJ de bloque: soplo en cono transmite FX y pide salvación con su propia CD',
      breath?.id === 'burning-hands' &&
        breath.area?.kind === 'cone' &&
        breath.targets.includes('pc-token') &&
        request?.target_character === pcId &&
        request.payload.dc === 12 &&
        request.payload.half &&
        !request.payload.magical,
    );
    check(
      'PNJ de bloque: para un enemigo que lanza, los PJ en el área no cuentan como aliados',
      Array.isArray(breath?.allies) && !breath.allies.includes('pc-token'),
      JSON.stringify(breath?.allies),
    );

    await frame.evaluate(() => Board.startCasting());
    await sheet.locator('#board-casting [data-bc=close]').first().click();
    await tap(dm, sheet, 7, 4);
    await sheet.locator('#board-dock [data-action=attack-open][data-id=block-attack-0]').click();
    const attack = sheet.locator('#modal');
    await attack.locator('details.physical-dice summary').click();
    await attack.locator('[name=myD20]').fill('19');
    await attack.getByRole('button', { name: 'Tirar ataque', exact: true }).click();
    await attack.getByText('impacta a Lyra').waitFor();
    await attack.getByRole('button', { name: 'Tirar daño', exact: true }).click();
    await attack.getByText(/Daño enviado/).waitFor();
    const claw = writes.find(e => e.kind === 'damage' && e.payload.source === 'Daño con Garra');
    check(
      'PNJ de bloque: la garra usa CA del PJ y envía las filas de daño a la ficha',
      claw?.target_character === pcId &&
        claw.payload.attack.total === 23 &&
        claw.payload.parts.map(p => p.type).join(',') === 'cortante,fuego' &&
        claw.payload.magical,
    );
    await frame.evaluate(() => document.getElementById('modal').close());
    await frame.evaluate(() => {
      commit('Inicio de turno', s => Combat.start(s));
      Board.close();
    });
    await sheet.getByRole('button', { name: 'Tirar recarga', exact: true }).waitFor();

    const pc = await context.newPage();
    watch(pc, 'PJ');
    await pc.goto(base + 'app.html');
    await pc.evaluate(
      ({ row, campaign }) => {
        const local = Cloud.restore({ ...row, campaign_id: campaign.id, campaigns: campaign });
        localStorage.setItem('dnd-party-active-v1', local);
      },
      { row: pcRow, campaign: filled.campaign },
    );
    await pc.goto(base + 'app.html?abrir#combat');
    await pc.waitForFunction(id => TableUI.targets().monsters.some(t => t.id === id), id);
    const incoming = [];
    await pc.exposeFunction('statBlockIncomingDamage', async (target, amount, source, from, details) => {
      assert.equal(target, id);
      incoming.push({ amount, details });
      await frame.evaluate(event => window.screenChange('events', { eventType: 'INSERT', new: event }), {
        id: 9900,
        kind: 'damage',
        target_character: id,
        visibility: 'all',
        created_at: new Date().toISOString(),
        payload: { ...details, amount, source, from },
      });
      return { name: data.name, pending: true };
    });
    await pc.evaluate(() => {
      localStorage.setItem('dnd-dice-mode', 'auto');
      Cloud.subscribeBoard = async () => ({ send: statBlockMessage, close() {} });
      Cloud.broadcastSpellTargets = async () => {};
      Cloud.spellZones = async () => [];
      Cloud.resolveAttack = async (target, total) => ({ name: 'Orco de la brasa', hit: total >= 14 });
      Cloud.damageCombatant = statBlockIncomingDamage;
    });
    await aim(pc, pc, 'fire-bolt');
    await tap(pc, pc, 5, 4);
    await pc.getByRole('button', { name: 'Uso mis propios dados' }).click();
    await pc.locator('[name=physicalD20]').fill('19');
    await pc.locator('#board-casting [name=physical]').fill('10');
    await confirm(pc);
    assert.equal(incoming[0]?.amount, 10, await pc.locator('#board-casting .bc-result').innerText());
    await frame
      .waitForFunction(() => state.hp === 40)
      .catch(async error => {
        throw Error(
          JSON.stringify({
            incoming,
            sheet: await frame.evaluate(() => ({ hp: state.hp, log: state.log.slice(0, 4) })),
          }),
          { cause: error },
        );
      });
    check('PNJ de bloque: Descarga de fuego de un PJ aplica 5 de 10 PG en la ficha enemiga', true);
  } finally {
    await context.close();
  }
};
