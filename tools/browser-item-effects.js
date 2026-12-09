// Efectos de objetos en un navegador real: los ajustes de un arma (daño extra con su tipo, plateada,
// resistencias ignoradas) y el creador de objetos homebrew del DM, que el botín encuentra y entrega.
// Uso: node tools/browser-item-effects.js (también corre dentro de tools/browser-regressions.js).
const fs = require('node:fs');
const path = require('node:path');
const { openSheet } = require('./browser-sheet');
const fixture = require('../test/fixtures/wizard-3.json');

const ROOT = path.join(__dirname, '..');
const sword = {
  id: 'sword',
  name: 'Espada larga',
  equipmentId: 'longsword',
  qty: 1,
  weight: 3,
  category: 'Armas',
  location: 'Con el personaje',
  notes: '',
};

async function weaponSettings(browser, base, check, errors) {
  const page = await openSheet(browser, base, {
    data: { ...fixture, name: 'Lyra', inventory: [...fixture.inventory, sword] },
    viewport: { width: 390, height: 844 },
  });
  page.on('pageerror', e => errors.push('Ajustes del arma: ' + e.message));
  try {
    const dialog = page.locator('#modal');
    await page.evaluate(() => actions['attack-settings']({ dataset: { id: 'sword' } }));
    await dialog.getByLabel('Plateada', { exact: true }).waitFor();
    check(
      'Ajustes del arma: pregunta daño extra (dado o fijo y tipo), mágica, plateada e ignora resistencia',
      (await dialog.locator('select[name=fxKind0] option').allTextContents()).join() === 'No agrega,Dado,Fijo' &&
        (await dialog.getByLabel('Mágica', { exact: false }).isVisible()) &&
        (await dialog.getByText('Ignora la resistencia a…').isVisible()) &&
        (await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)),
    );
    await dialog.locator('[name=fxHit]').fill('1');
    await dialog.locator('[name=fxKind0]').selectOption('dice');
    await dialog.locator('[name=fxAmount0]').fill('1d6');
    await dialog.locator('[name=fxType0]').selectOption('fire');
    await dialog.locator('[name=fxKind1]').selectOption('flat');
    await dialog.locator('[name=fxAmount1]').fill('2');
    // «Solo contra» es una lista: los tipos de criatura y «Otra condición…», que abre el texto.
    const vsOther = dialog.locator('[name=fxVs1]');
    const vsHiddenFirst = await vsOther.isHidden();
    await dialog.locator('[name=fxVsType1]').selectOption('other');
    const vsShownForOther = await vsOther.isVisible();
    await dialog.locator('[name=fxVsType1]').selectOption('undead');
    check(
      'Ajustes del arma: «Solo contra» ofrece los tipos de criatura y otra condición escrita',
      vsHiddenFirst &&
        vsShownForOther &&
        (await vsOther.isHidden()) &&
        (await dialog.locator('select[name=fxVsType1] option').count()) === 16,
    );
    await dialog.getByLabel('Plateada', { exact: true }).check();
    await dialog.locator('[name=fxIgnore][value=fire]').check();
    await dialog.getByRole('button', { name: 'Guardar', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    const saved = await page.evaluate(() => {
      const item = state.inventory.find(x => x.id === 'sword');
      const p = Attacks.profile(state, item);
      return { attack: item.attack, extra: p.extra, silvered: p.silvered, magical: p.magical, notes: p.notes };
    });
    check(
      'Ajustes del arma: se guarda el esquema y el ataque lo usa',
      saved.attack.hitBonus === 1 &&
        JSON.stringify(saved.attack.extraDamage) ===
          JSON.stringify([
            { dice: '1d6', type: 'fire' },
            { flat: 2, type: '', vs: 'muertos vivientes', vsType: 'undead' },
          ]) &&
        saved.attack.silvered === true &&
        saved.attack.magical === undefined &&
        saved.magical === false &&
        saved.attack.ignoreResistance.join() === 'fire' &&
        saved.extra === '1d6 fuego + 2 (muertos vivientes)' &&
        saved.notes.includes('Plateada'),
      JSON.stringify(saved),
    );
    await page.evaluate(() => actions['attack-settings']({ dataset: { id: 'sword' } }));
    await dialog.getByLabel('Plateada', { exact: true }).waitFor();
    check(
      'Ajustes del arma: al volver a abrir muestra lo guardado',
      (await dialog.locator('[name=fxAmount0]').inputValue()) === '1d6' &&
        (await dialog.locator('[name=fxType0]').inputValue()) === 'fire' &&
        (await dialog.locator('[name=fxVsType1]').inputValue()) === 'undead' &&
        (await dialog.getByLabel('Plateada', { exact: true }).isChecked()) &&
        (await dialog.locator('[name=fxIgnore][value=fire]').isChecked()),
    );
    await dialog.getByLabel('Mágica', { exact: false }).check();
    await dialog.getByRole('button', { name: 'Guardar', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    check(
      'Ajustes del arma: «Mágica» marca un arma común como mágica',
      await page.evaluate(
        () =>
          Attacks.profile(
            state,
            state.inventory.find(x => x.id === 'sword'),
          ).magical,
      ),
    );
  } finally {
    await page.context().close();
  }
}

async function homebrewItems(browser, base, check, errors) {
  const campaign = { id: 'mesa-objetos', name: 'La forja', code: 'FORJA1', dm_id: 'dm', settings: {} };
  const snapshot = { campaign, characters: [], members: [], combatants: [], secrets: [], loot: [], homebrew: [] };
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  try {
    await context.exposeFunction('itemParty', () => snapshot);
    await context.exposeFunction('itemSaveHomebrew', (campaignId, entry, id) => {
      const row = { ...entry, id: id || 'hb-' + (snapshot.homebrew.length + 1), campaign_id: campaignId };
      snapshot.homebrew = [...snapshot.homebrew.filter(x => x.id !== row.id), row];
      return row;
    });
    await context.exposeFunction('itemAddLoot', (campaignId, item) => {
      const row = { ...item, campaign_id: campaignId, id: 'loot-' + (snapshot.loot.length + 1) };
      snapshot.loot.push(row);
      return row;
    });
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
          enabled: true, user: async () => ({ id: 'dm' }), party: itemParty, events: async () => [],
          saveHomebrew: itemSaveHomebrew, addLoot: itemAddLoot, preparedEncounters: async () => [],
          reconcile: async () => ({ action: 'none' }), pendingCommands: async () => [],
          subscribe: async () => () => {},
        });`,
      }),
    );
    const dm = await context.newPage();
    dm.on('pageerror', e => errors.push('Objetos homebrew (DM): ' + e.message));
    await dm.goto(base + 'dm.html#' + campaign.id);
    await dm.getByRole('tab', { name: 'Campaña' }).click();
    const dialog = dm.getByRole('dialog');
    await dm.locator('[data-action=homebrew-new]').click();
    await dialog.getByLabel('Nombre', { exact: true }).fill('Hoja de brasas');
    await dialog.getByLabel('Descripción', { exact: true }).fill('Agrega 1d6 de daño de fuego.');
    const type = dialog.locator('[name=itemType]');
    const weaponPart = dialog.locator('[data-hb-show="weapon ammo"]');
    const armorPart = dialog.locator('[data-hb-show="armor"]').first();
    check(
      'Objetos homebrew: un objeto común no muestra la sección de arma',
      !(await weaponPart.isVisible()) && !(await armorPart.isVisible()),
    );
    await type.selectOption('weapon');
    check(
      'Objetos homebrew: al elegir Arma aparecen el arma base y los efectos de arma',
      (await weaponPart.isVisible()) &&
        (await dialog.locator('[name=baseWeapon]').isVisible()) &&
        !(await armorPart.isVisible()),
    );
    await dialog.locator('[name=baseWeapon]').selectOption('longsword');
    await dialog.locator('[name=rarity]').selectOption('raro');
    await dialog.getByLabel('Requiere sintonía', { exact: true }).check();
    await dialog.locator('[name=weaponBonus]').fill('1');
    await dialog.locator('[name=fxKind0]').selectOption('dice');
    await dialog.locator('[name=fxAmount0]').fill('1d6');
    await dialog.locator('[name=fxType0]').selectOption('fire');
    await dialog.getByLabel('Plateada', { exact: true }).check();
    await dialog.locator('[name=fxIgnore][value=fire]').check();
    await dialog.getByRole('button', { name: 'Guardar', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    const saved = snapshot.homebrew[0];
    check(
      'Objetos homebrew: se guardan el tipo, la base y las mecánicas con el esquema del catálogo',
      saved?.kind === 'item' &&
        saved.data.itemType === 'weapon' &&
        saved.data.base === 'longsword' &&
        saved.data.magic.rarity === 'raro' &&
        saved.data.magic.attune === true &&
        saved.data.magic.weapon === 1 &&
        JSON.stringify(saved.data.magic.extraDamage) === JSON.stringify([{ dice: '1d6', type: 'fire' }]) &&
        saved.data.magic.silvered === true &&
        saved.data.magic.magical === true &&
        saved.data.magic.ignoreResistance.join() === 'fire',
      JSON.stringify(saved),
    );

    await dm.getByRole('button', { name: '+ Agregar botín', exact: true }).click();
    await dialog.getByLabel('Objeto', { exact: true }).fill('brasas');
    const option = dialog.getByRole('option', { name: /Hoja de brasas/ });
    await option.waitFor();
    check(
      'Botín: el buscador encuentra el objeto homebrew de la mesa',
      await option.innerText().then(t => /Homebrew de la mesa/.test(t)),
    );
    await option.click();
    check(
      'Botín: al elegirlo describe sus efectos',
      /Homebrew de la mesa · raro · requiere sintonía · Espada larga/.test(
        await dialog.locator('.item-ref-extra').innerText(),
      ),
    );
    await dialog.getByRole('button', { name: 'Agregar', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    const loot = snapshot.loot[0];
    check(
      'Botín: guarda la referencia homebrew con sus mecánicas y entra en el límite del botín',
      loot?.name === 'Hoja de brasas' &&
        loot.hidden === true &&
        loot.data.ref.kind === 'homebrew' &&
        loot.data.ref.id === saved.id &&
        loot.data.ref.magic.weapon === 1 &&
        Buffer.byteLength(JSON.stringify(loot.data)) <= 2000,
      JSON.stringify(loot),
    );
    const row = await dm.evaluate(ref => ItemRef.rows(ref, { uid: () => 'given' })[0], loot.data.ref);
    check(
      'Botín: lo que recibe la ficha trae sus efectos de arma',
      row.homebrewId === saved.id &&
        row.equipmentId === 'longsword' &&
        row.magic.attune === true &&
        row.attack.magic === 1 &&
        row.attack.silvered === true &&
        row.notes === 'Agrega 1d6 de daño de fuego.',
      JSON.stringify(row),
    );
  } finally {
    await context.close();
  }
}

async function itemEffects(browser, base, check, errors) {
  await weaponSettings(browser, base, check, errors);
  await homebrewItems(browser, base, check, errors);
}
module.exports = itemEffects;

if (require.main === module)
  (async () => {
    const { chromium } = require('playwright');
    const { serve } = require('./browser-regressions');
    const server = await serve();
    const base = `http://127.0.0.1:${server.address().port}/`;
    const browser = await chromium.launch();
    const results = [],
      errors = [];
    const check = (name, ok, detail = '') => {
      results.push(ok);
      console.log(`${ok ? 'ok  ' : 'FALLA'} ${name}${detail && !ok ? ' — ' + detail : ''}`);
    };
    try {
      await itemEffects(browser, base, check, errors);
      check('Sin errores de JavaScript', !errors.length, errors.join(' | '));
    } finally {
      await browser.close();
      server.close();
    }
    const failed = results.filter(ok => !ok).length;
    console.log(`\n${results.length - failed} de ${results.length} recorridos bien.`);
    process.exit(failed ? 1 : 0);
  })();
