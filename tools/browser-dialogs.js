const fs = require('node:fs');
const path = require('node:path');
const { serve } = require('./browser-regressions');
const { openSheet, baselineFiles } = require('./browser-sheet');
const { screenContext, dmUrl } = require('./browser-dm-screen');

const desktop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };
const out = path.join(__dirname, '..', '.tmp-test', 'dialogs');
const styles = ['clean', 'pixel'];
const viewports = [desktop, { width: 1024, height: 768 }, phone, { width: 390, height: 667 }];
const boardFixture = {
  board: { map_id: 'bridge' },
  maps: [{ id: 'bridge', name: 'El puente', grid: { cols: 12, rows: 8 }, terrain: { cells: 'f'.repeat(96) } }],
  tokens: [],
};
const modal = page => page.locator('#modal[open]');
const heading = page => modal(page).locator('#dialog-title');
const close = async page => {
  await page.keyboard.press('Escape');
  await modal(page).waitFor({ state: 'hidden' });
};
const submit = page => modal(page).locator('#dialog-form button[type=submit]').click();
const click = (page, selector) => page.locator(selector).click();
const physical = page => modal(page).getByText('Uso mis propios dados', { exact: true }).click();

async function sheet(browser, base, style, viewport, errors, baseline) {
  const page = await openSheet(browser, base, { style, viewport, baseline, table: true });
  page.on('pageerror', error => errors.push('Diálogos de ficha: ' + error.message));
  await page.evaluate(() => {
    state.heroicInspiration = true;
    state.bonusDice = [{ id: 'd4', die: 4, kind: 'check', reason: 'Ayuda del DM' }];
    state.defenses = { resist: ['fire'], immune: [], vulnerable: [] };
    Combat.data(state).checks = [11];
    Cloud.leave = async key => Cloud.setLink(key, null);
    Cloud.party = async () => ({
      campaign: { id: 'sheet-table', name: 'La fortaleza del río', settings: {} },
      characters: [],
      members: [],
      combatants: [],
    });
    Cloud.events = async () => [];
    Cloud.pendingCommands = async () => [];
    window.dialogRolls = [];
    TableUI.shareRoll = result => dialogRolls.push(result);
    render();
  });
  return page;
}

async function dm(browser, base, style, viewport, errors) {
  const actor = await screenContext(browser, { viewport, style, errors, evidence: true });
  actor.filled.secrets.find(row => row.combatant_id === 'guardia').monster_id = 'goblin';
  await actor.page.goto(base + dmUrl());
  await actor.page.getByRole('button', { name: 'Pedir tirada a todos' }).waitFor();
  await actor.page.evaluate(() => {
    window.dialogUpdates = [];
    Cloud.updateSecret = async (id, data) => dialogUpdates.push({ id, data });
    Cloud.updateCombatant = async (id, data) => dialogUpdates.push({ id, data });
    Cloud.deleteCampaign = async id => dialogUpdates.push({ id, deleted: true });
  });
  return actor;
}

async function board(browser, base, style, viewport, errors) {
  const { page, context } = await screenContext(browser, { viewport, style, errors, boardFixture });
  await page.goto(base + dmUrl().replace('dm.html', 'board.html'));
  await page.waitForFunction(() => globalThis.Board?._state().mapId === 'bridge');
  await page.evaluate(() => {
    Cloud.saveMap = async () => {
      throw Error('El mapa no se pudo guardar.');
    };
    Cloud.deleteMap = async () => {
      throw Error('El mapa no se pudo eliminar.');
    };
  });
  return { page, context };
}

const openRoll = page =>
  page.evaluate(() =>
    RollUI.d20({
      title: 'Tirada d20',
      label: 'Persuasión',
      bonus: 5,
      skill: 'persuasion',
      ability: 'cha',
      min: 10,
      parts: [
        { label: 'CAR', value: 3 },
        { label: 'competencia', value: 2 },
      ],
    }),
  );
const openDamage = page => page.evaluate(() => RollUI.spell(spellById('magic-missile')));
const openHp = page => click(page, '.sheet-hp');
const openStates = page => click(page, '[data-action=combat-conditions]');
const openFocus = page => click(page, '[data-action=combat-focus]');
const openShort = page => click(page, '[data-action=short-rest]');
const openLong = page => click(page, '[data-action=long-rest]');
const request = page => click(page, '.dm-masthead [data-action=request]');
const more = page => page.getByRole('button', { name: 'Más', exact: true }).click();
const message = async page => {
  await more(page);
  await click(page, '#dm-table-menu [data-action=message]');
};
const give = async page => {
  await page.getByRole('button', { name: 'Más acciones de Lyra' }).click();
  await click(page, '#dm-actor-pc-1 [data-action=give]');
};
const initiative = async page => {
  await page.getByRole('button', { name: 'Iniciativa de Goblin vigía', exact: true }).click();
  await click(page, '#dm-init-guardia [data-action=init-set]');
};
const attack = async page => {
  await page.getByRole('button', { name: 'Goblin vigía', exact: true }).click();
  await modal(page).locator('[data-action=monster-attack]').first().click();
};
const save = page => click(page, '[data-action=save-resolve][data-target=guardia]');
const deleteTable = async page => {
  await more(page);
  await click(page, '#dm-table-menu [data-action=delete-table]');
};
const leave = async page => {
  await page.evaluate(() => {
    Cloud.enabled = true;
    if (location.hash === '#table') render();
    else location.hash = 'table';
  });
  await click(page, '[data-action=table-leave]');
};
const settings = async page => {
  const edit = page.getByRole('button', { name: 'Editar mapa', exact: true });
  if ((await edit.getAttribute('aria-expanded')) !== 'true') await edit.click();
  await click(page, '[data-action=bd-cast-settings]');
};
const maps = page => click(page, '[data-action=bd-maps]');
const generator = async page => {
  await maps(page);
  await click(page, '[data-action=bd-map-gen]');
  await page.locator('#board-panel #gen-canvas').waitFor();
};
const creator = async page => {
  await page.evaluate(() => Creator.start());
  await click(page, '#creator [data-cr=class][data-id=wizard]');
  await page.locator('.creator-class-panel:modal').waitFor();
};

async function keyCycle(page, opener, check, name) {
  const panel = modal(page);
  const initial = await panel.evaluate(dialog => dialog.contains(document.activeElement));
  await panel.locator('header button[data-close]').focus();
  await page.keyboard.press('Shift+Tab');
  const reverse = await panel.evaluate(
    dialog => document.activeElement === dialog.querySelector('footer button:last-child'),
  );
  await page.keyboard.press('Tab');
  const forward = await panel.evaluate(dialog => document.activeElement === dialog.querySelector('header button'));
  await close(page);
  check(name, initial && reverse && forward && (await opener.evaluate(el => el === document.activeElement)));
}

async function geometry(page, locator, viewport, tall = false) {
  const small = viewport.width < 600;
  return locator.evaluate(
    (dialog, { small, tall }) => {
      const panel = dialog.hasAttribute('data-workspace');
      const head = dialog.querySelector('.ui-dialog-head, .board-panel-head');
      const body = dialog.querySelector('.ui-dialog-body, .board-panel-body');
      const footer = dialog.querySelector('.ui-dialog-actions, .board-panel-foot');
      const r = dialog.getBoundingClientRect();
      const controls = [...footer.querySelectorAll('button'), head.querySelector('button')];
      const targets = [...body.querySelectorAll('button, summary, .dialog-segment label')].every(el => {
        const r = el.getBoundingClientRect();
        return !r.width || !r.height || (r.width >= 40 && r.height >= 40);
      });
      const segmentTargets = !small || targets;
      const inside = controls.every(control => {
        const b = control.getBoundingClientRect();
        return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight && b.height >= 40;
      });
      const fits =
        document.documentElement.scrollWidth <= innerWidth &&
        dialog.scrollWidth <= dialog.clientWidth + 1 &&
        body.scrollWidth <= body.clientWidth + 1;
      const position = panel
        ? small
          ? Math.abs(document.querySelector('.board-bottom').getBoundingClientRect().top - r.bottom - 8) < 1
          : Math.abs(r.top - document.querySelector('#board-top').getBoundingClientRect().bottom - 8) < 1
        : small
          ? r.left === 0 && Math.abs(r.bottom - innerHeight) < 1 && r.width === innerWidth && r.top >= 0
          : Math.abs(r.left + r.width / 2 - innerWidth / 2) < 2 && Math.abs(r.top + r.height / 2 - innerHeight / 2) < 2;
      const footerBefore = footer.getBoundingClientRect().bottom;
      body.scrollTop = body.scrollHeight;
      const scrolls = !tall || !small || body.scrollTop > 0;
      const stable = footer.getBoundingClientRect().bottom === footerBefore;
      body.scrollTop = 0;
      return {
        ok: inside && fits && position && scrolls && stable && segmentTargets,
        inside,
        fits,
        position,
        scrolls,
        stable,
        segmentTargets,
      };
    },
    { small, tall },
  );
}

async function sheetResults(page, check) {
  await openRoll(page);
  const dialog = modal(page);
  await physical(page);
  await dialog.locator('[name=myD20]').fill('3');
  await dialog.locator('[name=heroic]').check();
  await dialog.locator('[name=bonusDie]').check();
  await dialog.locator('[name=bonusOwn-d4]').fill('4');
  const preview = await dialog.locator('[data-d20-result]').innerText();
  await submit(page);
  await page.locator('#roll-fx').getByText('19', { exact: true }).waitFor();
  check(
    'Diálogos: d20 conserva físico, Lengua de plata, inspiración y d4 del DM',
    /3 → 10.*\+ 4/.test(preview) &&
      (await page.evaluate(
        () =>
          dialogRolls[0].total === 19 &&
          dialogRolls[0].natural === 3 &&
          dialogRolls[0].physical &&
          !state.heroicInspiration &&
          state.bonusDice.length === 0,
      )),
  );

  await openDamage(page);
  await physical(page);
  await dialog.locator('[name=myDamage]').fill('9');
  await click(page, '#modal [data-action=spell-roll-damage]');
  await dialog.locator('#attack-log').getByText('12', { exact: true }).waitFor();
  check(
    'Diálogos: daño de conjuro conserva los dados físicos y el total publicado',
    await page.evaluate(() => dialogRolls.at(-1).total === 12 && dialogRolls.at(-1).physical),
  );
  await close(page);

  await openHp(page);
  await dialog.locator('#hp-amount').fill('0');
  await submit(page);
  await dialog.locator('#form-error').getByText('Usá una cantidad de daño válida.').waitFor();
  check(
    'Diálogos: la ficha muestra el error de PG sin alterar la ficha',
    await page.evaluate(() => state.hp === 11 && state.temp === 3),
  );
  await dialog.locator('#hp-amount').fill('8');
  await dialog.locator('#hp-type').selectOption('fire');
  const hpPreview = await dialog.locator('[data-hp-result]').innerText();
  await submit(page);
  check(
    'Diálogos: PG aplica resistencia y temporales antes de los PG',
    /11 → 10 PG · 3 → 0/.test(hpPreview) && (await page.evaluate(() => state.hp === 10 && state.temp === 0)),
  );
  await openHp(page);
  await dialog.getByRole('radio', { name: 'Temporales' }).check();
  await dialog.locator('[name=temporales]').fill('4');
  await submit(page);
  check(
    'Diálogos: PG guarda el valor de temporales elegido',
    await page.evaluate(() => state.hp === 10 && state.temp === 4),
  );

  await openStates(page);
  await dialog.getByRole('button', { name: 'Regla de Envenenado', exact: true }).click();
  const rule = dialog.locator('.ui-dialog-rule:popover-open');
  const explains = /desventaja/.test(await rule.innerText());
  await page.keyboard.press('Escape');
  const ruleClosed = !(await rule.count()) && (await dialog.count()) === 1;
  await dialog.getByRole('button', { name: 'Envenenado', exact: true }).click();
  await dialog.getByRole('button', { name: 'Agotamiento 2', exact: true }).click();
  check(
    'Diálogos: Estados aplica condición y agotamiento con efectos y ayuda 2014',
    explains &&
      ruleClosed &&
      (await dialog.locator('.dialog-result').innerText()).startsWith('Nivel 2') &&
      (await page.evaluate(() => state.conditions.includes('Envenenado') && state.exhaustion === 2)),
  );
  await close(page);

  await openFocus(page);
  await click(page, '#modal [data-action=concentration-roll]');
  await physical(page);
  await dialog.locator('[name=myD20]').fill('20');
  await submit(page);
  await page.waitForFunction(() => document.getElementById('toast').textContent.includes('Mantenés la concentración'));
  check(
    'Diálogos: Concentración conserva la salvación física y consume una CD pendiente',
    await page.evaluate(() => !!state.concentration && Combat.data(state).checks.length === 1),
  );

  await openShort(page);
  await dialog.locator('[data-hit-die]:not(:disabled)').first().click();
  const rolled = await dialog.locator('[name=rolls-6]').inputValue();
  await dialog.getByText('Anotar o tirar varios d6').click();
  await dialog.locator('[name=rolls-6]').fill('3');
  await dialog.getByLabel('Completé al menos una hora de descanso.').check();
  await submit(page);
  check(
    'Diálogos: Descanso corto tira un pip y conserva edición de dados, CON y gasto',
    Number(rolled) >= 1 &&
      Number(rolled) <= 6 &&
      (await page.evaluate(
        () =>
          state.hdSpent === 2 &&
          state.hp === Math.min(R.stats(state).maxHP, 10 + Math.max(0, 3 + R.stats(state).mods.con)),
      )),
  );
  await openLong(page);
  await dialog.locator('[name=completo]').check();
  await dialog.locator('[name=ateAndDrank]').check();
  const rest = await dialog.locator('[data-long-result]').textContent();
  await submit(page);
  check(
    'Diálogos: Descanso largo conserva recuperación y comida para bajar agotamiento',
    rest.includes('2 → 1') &&
      (await page.evaluate(
        () =>
          state.hp === R.stats(state).maxHP &&
          state.exhaustion === 1 &&
          state.temp === 0 &&
          state.slotsSpent.every(n => n === 0),
      )),
  );

  await leave(page);
  check('Diálogos: Salir de la mesa usa confirmación de peligro', (await dialog.getAttribute('data-danger')) !== null);
  await close(page);
  check('Diálogos: Esc conserva la mesa', await page.evaluate(() => Boolean(Cloud.link(KEY))));
  await leave(page);
  await submit(page);
  await page.waitForFunction(() => !Cloud.link(KEY));
  check(
    'Diálogos: Salir de la mesa desvincula la ficha y conserva su copia',
    await page.evaluate(() => !!localStorage.getItem(KEY)),
  );
}

async function dmResults({ page, writes }, check) {
  const dialog = modal(page);
  await request(page);
  await dialog.locator('[data-roll-search]').fill('percepcion');
  await dialog.locator('[data-all-targets]').uncheck();
  await dialog.locator('[name=target][value=pc-1]').check();
  await dialog.locator('[name=target][value=pc-2]').check();
  await dialog.locator('[name=dc]').fill('17');
  await dialog.locator('[name=showDc]').check();
  await dialog.locator('[name=secret]').check();
  await submit(page);
  await dialog.waitFor({ state: 'hidden' });
  const requested = writes.at(-1);
  check(
    'Diálogos: Pedir tirada busca por grupo y envía CD, secreto y destinatarios',
    requested.kind === 'roll-request' &&
      requested.payload.id === 'perception' &&
      requested.payload.dc === 17 &&
      requested.payload.showDc &&
      requested.payload.secret &&
      requested.payload.targets.join(',') === 'pc-1,pc-2',
  );

  await give(page);
  await submit(page);
  const error = dialog.locator('#form-error');
  await error.getByText('Indicá monedas o un objeto.').waitFor();
  await dialog.locator('[name=gp]').fill('4');
  await dialog.locator('[name=item]').fill('Antorcha de prueba');
  await dialog.locator('[name=qty]').fill('2');
  await submit(page);
  await dialog.waitFor({ state: 'hidden' });
  const [gold, item] = writes.slice(-2);
  check(
    'Diálogos: Dar monedas u objetos conserva validación y eventos',
    gold.kind === 'gold' &&
      gold.payload.gp === 4 &&
      gold.target_character === 'pc-1' &&
      item.kind === 'item' &&
      item.payload.name === 'Antorcha de prueba' &&
      item.payload.qty === 2,
  );

  await message(page);
  await dialog.locator('[name=text]').fill('  Vuelvan al puente.  ');
  await submit(page);
  await dialog.waitFor({ state: 'hidden' });
  check(
    'Diálogos: Mensaje publica el mismo texto y destinatario',
    writes.at(-1).kind === 'note' &&
      writes.at(-1).payload.text === 'Vuelvan al puente.' &&
      writes.at(-1).target_character === null,
  );

  await initiative(page);
  await dialog.locator('[name=init]').fill('19');
  await submit(page);
  await dialog.waitFor({ state: 'hidden' });
  check(
    'Diálogos: Entrada de iniciativa actualiza el resultado elegido',
    await page.evaluate(() => dialogUpdates.some(x => x.id === 'guardia' && x.data?.init === 19)),
  );

  await attack(page);
  await physical(page);
  await dialog.locator('[name=myD20]').fill('20');
  await click(page, '#modal [data-action=monster-roll-attack]');
  await dialog
    .locator('#attack-log')
    .getByText(/crítico/i)
    .first()
    .waitFor();
  await dialog.locator('[name=myDamage]').fill('6');
  await dialog.locator('[data-action=monster-roll-damage]').click();
  await dialog.locator('[name=applyAmount]').waitFor();
  await page.waitForFunction(() => document.getElementById('monster-amount').value !== '');
  const damage = Number(await dialog.locator('[name=applyAmount]').inputValue());
  await click(page, '#modal [data-action=monster-apply]');
  await dialog
    .locator('#attack-log')
    .getByText(/Enviado:/)
    .waitFor();
  const appliedPhysical = writes.at(-1);
  await dialog.locator('[data-action=monster-roll-damage]').click();
  const automaticAmount = Number(await dialog.locator('[name=applyAmount]').inputValue());
  await click(page, '#modal [data-action=monster-apply]');
  await dialog
    .locator('#attack-log')
    .getByText(/Enviado:/)
    .nth(1)
    .waitFor();
  const appliedCritical = writes.at(-1);
  check(
    'Diálogos: Ataque de criatura conserva crítico, daño físico y objetivo aplicado',
    appliedPhysical.kind === 'damage' &&
      appliedPhysical.target_character === 'pc-1' &&
      appliedPhysical.payload.amount === damage &&
      appliedPhysical.payload.attack.natural === 20 &&
      appliedCritical.kind === 'damage' &&
      appliedCritical.payload.amount === automaticAmount &&
      appliedCritical.payload.crit,
  );
  await close(page);
  await save(page);
  await dialog.locator('[name=own]').fill('16');
  await submit(page);
  await dialog.waitFor({ state: 'hidden' });
  const saved = writes.at(-1);
  check(
    'Diálogos: Salvación de criatura publica el total físico, éxito y mitad',
    saved.kind === 'creature-save-result' &&
      saved.payload.total === 18 &&
      saved.payload.success &&
      saved.payload.damage === 12,
  );

  await deleteTable(page);
  await dialog.locator('[name=confirm]').fill('La mesa equivocada');
  await submit(page);
  await error.getByText('El nombre no coincide.').waitFor();
  check(
    'Diálogos: Eliminar mesa usa peligro y marca el campo con el error en el mismo diálogo',
    (await dialog.getAttribute('data-danger')) !== null &&
      (await dialog.locator('[name=confirm]').getAttribute('aria-invalid')) === 'true',
  );
  await dialog.locator('[name=confirm]').fill('La fortaleza del río');
  await submit(page);
  await dialog.waitFor({ state: 'hidden' });
  check(
    'Diálogos: Eliminar mesa envía el ID solo después del nombre exacto',
    await page.evaluate(() => dialogUpdates.filter(x => x.deleted).length === 1),
  );
}

async function boardResults(page, check) {
  await settings(page);
  const dialog = modal(page);
  await dialog.getByLabel('Estilo de la interfaz').selectOption('pixel');
  await dialog.getByLabel('Efectos reducidos').check();
  await dialog.getByLabel('Vibración leve').uncheck();
  await dialog.getByLabel('Segundos para reaccionar').fill('19');
  await dialog.getByLabel('Segundos para reaccionar').press('Tab');
  check(
    'Diálogos: Ajustes del tablero conserva los cambios inmediatos y los guarda',
    await page.evaluate(() => {
      const fx = JSON.parse(localStorage.getItem('dnd-board-spell-effects'));
      return UIStyle.current() === 'pixel' && fx.reduced && !fx.shake && fx.reactionSeconds === 19;
    }),
  );
  await close(page);
  await maps(page);
  await page.locator('#board-panel summary').click();
  await click(page, '#board-panel [data-action=bd-map-delete]');
  const danger = (await dialog.getAttribute('data-danger')) !== null;
  await submit(page);
  await dialog.locator('#form-error').getByText('El mapa no se pudo eliminar.').waitFor();
  check('Diálogos: el tablero muestra el error dentro de la confirmación de peligro', danger);
  await page.keyboard.press('Escape');
  await page.locator('#board-panel-title').getByText('Mapas', { exact: true }).waitFor();
  await click(page, '[data-action=bd-workspace-close]');
}

async function regressions(browser, base, check, errors) {
  const s = await sheet(browser, base, 'clean', desktop, errors);
  const d = await dm(browser, base, 'clean', desktop, errors);
  const b = await board(browser, base, 'clean', desktop, errors);
  try {
    await openHp(s);
    await keyCycle(s, s.locator('.sheet-hp'), check, 'Diálogos: ficha atrapa Tab, cierra con Esc y devuelve el foco');
    await request(d.page);
    await keyCycle(
      d.page,
      d.page.locator('.dm-masthead [data-action=request]'),
      check,
      'Diálogos: DM atrapa Tab, cierra con Esc y devuelve el foco',
    );
    await settings(b.page);
    await keyCycle(
      b.page,
      b.page.locator('[data-action=bd-cast-settings]'),
      check,
      'Diálogos: tablero atrapa Tab, cierra con Esc y devuelve el foco',
    );

    for (const style of styles) {
      for (const viewport of viewports) {
        for (const [name, page, open, tall] of [
          ['Ficha', s, openStates, false],
          ['DM', d.page, request, viewport.height < 700],
          ['Tablero', b.page, generator, true],
        ]) {
          await page.setViewportSize(viewport);
          await page.evaluate(style => UIStyle.set(style), style);
          await open(page);
          const result = await geometry(
            page,
            name === 'Tablero' ? page.locator('#board-panel') : modal(page),
            viewport,
            tall,
          );
          check(
            `Diálogos: ${name} ${style} a ${viewport.width} × ${viewport.height}`,
            result.ok,
            JSON.stringify(result),
          );
          if (name === 'Tablero') await click(page, '[data-action=bd-workspace-close]');
          else await close(page);
        }
        if (viewport.width < 600) {
          await s.evaluate(() => {
            const original = state.bonusDice;
            state.bonusDice = Array.from({ length: 14 }, (_, i) => ({ id: 'test-' + i, die: 4, kind: 'check' }));
            RollUI.check(state, { type: 'skill', id: 'stealth' });
            state.bonusDice = original;
          });
          const result = await geometry(s, modal(s), viewport, true);
          check(
            `Diálogos: la ficha desplaza un d20 largo a ${viewport.width} × ${viewport.height} en ${style}`,
            result.ok,
            JSON.stringify(result),
          );
          await close(s);
        }
      }
    }
    await s.setViewportSize(desktop);
    await d.page.setViewportSize(desktop);
    await b.page.setViewportSize(desktop);
    await sheetResults(s, check);
    await dmResults(d, check);
    await boardResults(b.page, check);
  } finally {
    await Promise.all([s.context().close(), d.context.close(), b.context.close()]);
  }
}

async function evidence(browser, base, errors) {
  fs.mkdirSync(out, { recursive: true });
  const cards = new Map();
  const saveFrame = async (key, page, selector) => {
    await page.evaluate(() => document.fonts.ready);
    const bounds = await page.locator(selector).boundingBox();
    if (!bounds) throw Error('No se abrió: ' + key);
    const { width, height } = page.viewportSize();
    await page.screenshot({ path: path.join(out, key + '.png'), animations: 'disabled' });
    const x = Math.max(0, Math.floor(bounds.x - 10)),
      y = Math.max(0, Math.floor(bounds.y - 10));
    const crop = await page.screenshot({
      animations: 'disabled',
      clip: {
        x,
        y,
        width: Math.min(width - x, Math.ceil(bounds.width + 20)),
        height: Math.min(height - y, Math.ceil(bounds.height + 20)),
      },
    });
    cards.set(key, crop.toString('base64'));
  };
  const sheetDialogs = [
    ['d20', 'Tirada d20', openRoll],
    ['damage', 'Daño', openDamage],
    ['hp', 'Puntos de golpe', openHp],
    ['states', 'Estados', openStates],
    ['short', 'Descanso corto', openShort],
    ['long', 'Descanso largo', openLong],
    ['focus', 'Concentración', openFocus],
    ['leave', 'Salir de la mesa', leave],
  ];
  const dmDialogs = [
    ['request', 'Pedir tirada', request],
    ['give', 'Dar monedas u objetos', give],
    ['message', 'Mensaje', message],
    ['initiative', 'Entrada de iniciativa', initiative],
    ['attack', 'Ataque de criatura', attack],
    ['save', 'Salvación de criatura', save],
    ['delete', 'Eliminar mesa', deleteTable],
  ];
  for (const viewport of [desktop, phone]) {
    for (const style of styles) {
      const suffix = `${style}-${viewport.width}`;
      const s = await sheet(browser, base, style, viewport, errors);
      const d = await dm(browser, base, style, viewport, errors);
      const b = await board(browser, base, style, viewport, errors);
      try {
        for (const [page, dialogs] of [
          [s, sheetDialogs],
          [d.page, dmDialogs],
          [
            b.page,
            [
              ['settings', 'Ajustes del tablero', settings],
              ['generator', 'Generar mapa', generator],
            ],
          ],
        ]) {
          for (const [key, , open] of dialogs) {
            await open(page);
            await saveFrame(`${key}-${suffix}`, page, key === 'generator' ? '#board-panel' : '#modal[open]');
            if (key === 'generator') await click(page, '[data-action=bd-workspace-close]');
            else await close(page);
          }
        }
        if (viewport === phone) {
          await s.goto(base + 'app.html?abrir#combat');
          await creator(s);
          await saveFrame(`creator-${suffix}`, s, '.creator-class-panel:modal');
        }
      } finally {
        await Promise.all([s.context().close(), d.context.close(), b.context.close()]);
      }
    }
  }
  const baseline = baselineFiles();
  const before = await sheet(browser, base, 'clean', desktop, errors, baseline.files);
  try {
    await openRoll(before);
    await saveFrame('d20-main', before, '#modal[open]');
    await close(before);
    await openHp(before);
    await saveFrame('hp-main', before, '#sheet-combat-popover:popover-open');
  } finally {
    await before.context().close();
  }
  const card = (key, title) =>
    `<figure><figcaption>${title}</figcaption><img src="data:image/png;base64,${cards.get(key)}"></figure>`;
  const row = (label, items) =>
    `<h2>${label}</h2><div class="row">${items.map(([key, title]) => card(key, title)).join('')}</div>`;
  const combinations = [
    ['clean-1440', 'Limpio · 1440 × 900'],
    ['pixel-1440', 'Pixelado · 1440 × 900'],
    ['clean-390', 'Limpio · 390 × 844'],
    ['pixel-390', 'Pixelado · 390 × 844'],
  ];
  const page = await browser.newPage({ viewport: { width: 2030, height: 900 } });
  await page.setContent(`<!doctype html><html lang="es-AR"><style>
    body{margin:28px;background:#0a1317;color:#efeadb;font:18px system-ui}
    h1{font:700 38px Georgia} h2{font:650 24px Georgia;border-top:1px solid #3a5056;padding-top:10px}
    .row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-items:start;gap:14px}
    figure{margin:0;min-width:0} figcaption{margin-bottom:6px;color:#c2d2d5}
    img{display:block;width:auto;max-width:100%;height:auto;border:1px solid #34474e;box-sizing:border-box}
  </style><h1>Diálogos · Cuaderno de aventura</h1>
  ${row('Antes y después · main ' + baseline.revision.slice(0, 12), [
    ['d20-main', 'd20 · Antes'],
    ['d20-clean-1440', 'd20 · Después'],
    ['hp-main', 'PG · Antes'],
    ['hp-clean-1440', 'PG · Después'],
  ])}
  ${[...sheetDialogs, ...dmDialogs, ['settings', 'Ajustes del tablero'], ['generator', 'Generador de mapas']]
    .map(([key, title]) =>
      row(
        title,
        combinations.map(([suffix, label]) => [`${key}-${suffix}`, label]),
      ),
    )
    .join('')}
  ${row(
    'Creador · Detalle de clase',
    combinations.slice(2).map(([suffix, label]) => [`creator-${suffix}`, label]),
  )}
  </html>`);
  await page.screenshot({ path: path.join(out, 'dialogs.png'), fullPage: true });
  await page.close();
  console.log(path.join(out, 'dialogs.png'));
}

if (require.main === module) {
  (async () => {
    const server = await serve();
    const base = `http://127.0.0.1:${server.address().port}/`;
    const browser = await require('playwright').chromium.launch();
    const errors = [];
    let failed = 0;
    let count = 0;
    try {
      if (process.argv.includes('--check'))
        await regressions(
          browser,
          base,
          (name, ok, detail = '') => {
            count++;
            if (!ok) failed++;
            console.log(`${ok ? 'ok' : 'FALLA'} ${name}${!ok && detail ? ' · ' + detail : ''}`);
          },
          errors,
        );
      else await evidence(browser, base, errors);
      if (count) console.log(`${count - failed} de ${count} recorridos bien.`);
      if (errors.length) console.error(errors.join('\n'));
      if (failed || errors.length) process.exitCode = 1;
    } finally {
      await browser.close();
      server.close();
    }
  })().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = regressions;
