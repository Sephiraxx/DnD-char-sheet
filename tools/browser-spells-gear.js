// Ejecutá con --check para probar las dos secciones o sin argumentos para capturar la evidencia visual.
const fs = require('node:fs');
const path = require('node:path');
const { serve } = require('./browser-regressions');
const { openSheet, baselineFiles } = require('./browser-sheet');
const fixture = require('../test/fixtures/wizard-3.json');

const desktop = { width: 1440, height: 900 };
const tablet = { width: 1024, height: 768 };
const phone = { width: 390, height: 844 };
const wizard = {
  ...fixture,
  name: 'Lyra',
  known: [
    'fire-bolt',
    'magehand',
    'magic-missile',
    'shield',
    'mage-armor',
    'misty-step',
    'thunderwave',
    'detectmagic',
    'identify',
  ],
  prepared: ['magic-missile', 'shield', 'mage-armor', 'misty-step', 'thunderwave'],
  favorites: ['magic-missile'],
  slotsSpent: [1, 0, 0, 0, 0, 0, 0, 0, 0],
};
const caster = (name, classId, overrides) => ({
  ...fixture,
  name,
  classId,
  classSubclass: '',
  abilities: { ...fixture.abilities, cha: 16, wis: 16 },
  ...overrides,
});
const cleric = caster('Inés', 'cleric', {
  classSubclass: 'cleric-life-domain',
  known: ['guidance', 'sacred-flame', 'healingword', 'command', 'detectmagic'],
  prepared: ['healingword', 'command', 'detectmagic'],
});
const warlock = caster('Nerea', 'warlock', {
  classSubclass: 'warlock-the-fiend',
  known: ['eldritch-blast', 'armor-of-agathys', 'hex', 'misty-step'],
  slotsSpent: [0, 1, 0, 0, 0, 0, 0, 0, 0],
});
const item = (id, name, equipmentId, weight, extra = {}) => ({
  id,
  name,
  ...(equipmentId ? { equipmentId } : {}),
  weight,
  qty: 1,
  category: 'Equipo',
  location: 'Con el personaje',
  notes: '',
  ...extra,
});
const magic = (id, name, extra = {}) => item(id, name, '', 0, { magic: { attune: true, attuned: false, ...extra } });
const gear = {
  ...wizard,
  inventory: [
    ...fixture.inventory,
    item('leather', 'Armadura de cuero', 'leather-armor', 10, { category: 'Armaduras' }),
    item('shield', 'Escudo', 'shield', 6, { category: 'Armaduras' }),
    item('bow', 'Arco corto', 'shortbow', 2, { category: 'Armas' }),
    item('arrows', 'Flechas', 'arrow', 0.05, { qty: 16, location: 'Cinturón' }),
    item('backpack', 'Mochila', 'backpack', 5),
    item('rations', 'Raciones', 'rations-1-day', 2, { qty: 5, location: 'Mochila' }),
    item('rope', 'Cuerda de cáñamo', 'rope-hempen-50-feet', 10, { location: 'Mochila' }),
    item('camp', 'Barril de provisiones', '', 50, { location: 'Campamento' }),
    magic('wand', 'Varita del vigía', { attune: false, charges: { max: 7, spent: 2, regain: '1' } }),
    magic('ring', 'Anillo de calidez'),
    magic('cloak', 'Capa élfica'),
    magic('amulet', 'Amuleto de custodia'),
    magic('boots', 'Botas del caminante'),
  ],
  ammoUsed: { arrows: 4 },
};

const dialog = page => page.locator('#modal');
const action = (page, name, id) => page.locator(`[data-action="${name}"]${id ? `[data-id="${id}"]` : ''}`);
const spellRow = (page, id) => page.locator('#spell-' + id);
const spellDetail = (page, id) => action(spellRow(page, id), 'spell-detail');
const esc = page => page.keyboard.press('Escape');
const stateOf = (page, fn) => page.evaluate(fn);
async function go(page, section) {
  await page.locator(`#nav a[href="#${section}"]`).evaluate(link => link.click());
  await page.locator(`.sheet-${section}`).waitFor();
}
async function open(browser, base, data, section, options = {}) {
  const page = await openSheet(browser, base, { data, viewport: desktop, ...options });
  if (options.baseline) {
    await page.goto(base + 'app.html?abrir#' + section);
    await page.locator('#main .heading').waitFor();
  } else await go(page, section);
  return page;
}

async function testSpells(browser, base, check, watch) {
  const page = await open(browser, base, wizard, 'spells');
  watch(page);
  const search = page.getByRole('searchbox', { name: 'Buscar conjuros' });
  const filters = page.getByRole('group', { name: 'Filtrar conjuros' });
  const levels = page.getByRole('group', { name: 'Nivel de conjuro' });
  const filter = name => filters.getByRole('button', { name, exact: true }).click();
  const level = name => levels.getByRole('button', { name, exact: true }).click();
  await filter('Rituales');
  check(
    'Conjuros: filtro Rituales muestra conjuros del libro aunque estén sin preparar',
    (await spellRow(page, 'detectmagic').isVisible()) && !(await spellRow(page, 'magic-missile').count()),
  );
  await filter('Preparados');
  await level('Nivel 2');
  check(
    'Conjuros: Preparados y los niveles se combinan',
    (await spellRow(page, 'misty-step').isVisible()) && !(await spellRow(page, 'magic-missile').count()),
  );
  await level('Todos los niveles');
  await filter('Todos');
  await search.pressSequentially('proyectil magico');
  check(
    'Conjuros: búsqueda en castellano sin tildes conserva foco y combina los filtros',
    (await spellRow(page, 'magic-missile').isVisible()) && (await page.locator('#spell-rows li').count()) === 1,
  );
  await search.fill('detect magic');
  check('Conjuros: búsqueda encuentra el nombre en inglés', await spellRow(page, 'detectmagic').isVisible());
  await search.fill('');
  await action(page, 'spell-prepare', 'detectmagic').click();
  await action(page, 'spell-prepare', 'identify').click();
  check(
    'Conjuros: un mago prepara hasta su límite y recibe el mensaje de repertorio',
    (await page.getByText('Superás tus conjuros preparados.', { exact: true }).isVisible()) &&
      (await stateOf(
        page,
        () =>
          state.prepared.length === 6 && state.prepared.includes('detectmagic') && !state.prepared.includes('identify'),
      )),
  );
  await action(page, 'spell-prepare', 'detectmagic').click();
  check(
    'Conjuros: dejar de preparar conserva el libro y el lanzamiento ritual',
    (await stateOf(page, () => state.known.includes('detectmagic') && !state.prepared.includes('detectmagic'))) &&
      (await action(page, 'ritual', 'detectmagic').isVisible()),
  );

  await spellDetail(page, 'magic-missile').click();
  const panel = page.locator('#spell-detail');
  check(
    'Conjuros: el panel lateral abre con foco, ficha de reglas y números',
    (await panel.isVisible()) &&
      (await panel.locator('.spell-numbers').count()) > 0 &&
      (await page.evaluate(() => document.activeElement.id)) === 'spell-detail-title',
  );
  await action(page, 'spell-detail-close').click();
  check(
    'Conjuros: cerrar el panel devuelve el foco',
    await spellDetail(page, 'magic-missile').evaluate(el => el === document.activeElement),
  );
  await action(page, 'spell-fav', 'shield').click();
  await filter('Favoritos');
  check(
    'Conjuros: Favoritos muestra el mismo conjunto que Combate',
    (await spellRow(page, 'shield').isVisible()) && !(await spellRow(page, 'thunderwave').count()),
  );
  const castForm = async () => {
    await dialog(page).waitFor();
    return dialog(page).evaluate(el => ({
      title: el.querySelector('h2').textContent,
      slots: [...el.querySelectorAll('[name=espacio] option')].map(option => [option.value, option.textContent]),
      submit: el.querySelector('[type=submit]').textContent,
    }));
  };
  await action(page, 'cast', 'magic-missile').click();
  const fromSpells = await castForm();
  await esc(page);
  await go(page, 'combat');
  const combatFavorite = action(page, 'spell-fav', 'shield');
  check(
    'Combate: el favorito marcado en Conjuros tiene la estrella activa',
    (await combatFavorite.getAttribute('aria-pressed')) === 'true',
  );
  await action(page, 'cast', 'magic-missile').click();
  const fromCombat = await castForm();
  check(
    'Conjuros: Lanzar abre el mismo diálogo y espacios que Combate',
    JSON.stringify(fromSpells) === JSON.stringify(fromCombat) && fromSpells.slots.length > 0,
  );
  await esc(page);
  await go(page, 'spells');
  await action(page, 'cast', 'magic-missile').click();
  await dialog(page).locator('[name=espacio]').selectOption('1');
  await dialog(page).locator('[type=submit]').click();
  check(
    'Conjuros: confirmar el lanzamiento descuenta un espacio de la misma reserva',
    await stateOf(page, () => state.slotsSpent[0] === 2),
  );
  await dialog(page).getByRole('heading', { name: 'Daño · fuerza' }).waitFor();
  await esc(page);
  await dialog(page).waitFor({ state: 'hidden' });
  await page.setViewportSize(phone);
  await spellDetail(page, 'magic-missile').click();
  check(
    'Conjuros: en el celular el detalle es una hoja inferior modal',
    (await dialog(page).evaluate(
      el => el.matches(':modal[data-bottom-sheet]') && Math.round(el.getBoundingClientRect().bottom) === innerHeight,
    )) && !(await panel.isVisible()),
  );
  await esc(page);
  check(
    'Conjuros: el cierre de la hoja inferior devuelve el foco',
    await spellDetail(page, 'magic-missile').evaluate(el => el === document.activeElement),
  );
  await page.context().close();

  const priest = await open(browser, base, cleric, 'spells');
  watch(priest);
  const domain = spellRow(priest, 'bless');
  await priest
    .getByRole('group', { name: 'Filtrar conjuros' })
    .getByRole('button', { name: 'Preparados', exact: true })
    .click();
  check(
    'Conjuros: el dominio aparece siempre preparado y sin interruptor',
    (await domain.getByText('Siempre preparado', { exact: false }).isVisible()) &&
      !(await action(domain, 'spell-prepare').count()),
  );
  await priest
    .getByRole('group', { name: 'Filtrar conjuros' })
    .getByRole('button', { name: 'Todos', exact: true })
    .click();
  for (const id of ['sanctuary', 'shield-of-faith', 'guiding-bolt', 'inflict-wounds'])
    await action(priest, 'spell-prepare', id).click();
  check(
    'Conjuros: el límite clerical excluye los conjuros de dominio',
    (await priest.getByText('Superás tus conjuros preparados.', { exact: true }).isVisible()) &&
      (await stateOf(
        priest,
        () =>
          state.prepared.length === 6 &&
          !state.known.includes('inflict-wounds') &&
          Classes.usable(state).includes('bless'),
      )),
  );
  await action(priest, 'spell-prepare', 'sanctuary').click();
  check(
    'Conjuros: al dejar de preparar un conjuro clerical queda en la lista completa y libera el cupo',
    (await spellRow(priest, 'sanctuary').isVisible()) &&
      (await stateOf(
        priest,
        () =>
          state.prepared.length === 5 && !state.known.includes('sanctuary') && Classes.usable(state).includes('bless'),
      )),
  );
  await priest.context().close();

  const pact = await open(browser, base, warlock, 'spells');
  watch(pact);
  const pips = pact.getByRole('group', { name: 'Pacto mágico · nivel 2' }).locator('.ui-pip');
  await pips.nth(1).click();
  check(
    'Conjuros: un brujo tiene dos espacios de pacto de nivel 2 y gasta su reserva vigente',
    (await pips.count()) === 2 &&
      (await pips.nth(1).getAttribute('aria-pressed')) === 'false' &&
      (await stateOf(pact, () => state.slotsSpent[1] === 2)),
  );
  await pact.context().close();

  const multi = await open(
    browser,
    base,
    {
      ...wizard,
      abilities: { ...wizard.abilities, cha: 16, wis: 16 },
      multiclass: [
        { classId: 'warlock', level: 3, spells: ['eldritch-blast', 'hex'] },
        { classId: 'cleric', level: 1, subclass: 'cleric-life-domain', spells: ['command'], prepared: ['command'] },
      ],
    },
    'spells',
  );
  watch(multi);
  const group = name => multi.getByRole('group', { name }).locator('.ui-pip');
  check(
    'Conjuros: multiclase separa los espacios de pacto y muestra los espacios combinados',
    (await group('Espacios · nivel 1').count()) === 4 &&
      (await group('Espacios · nivel 2').count()) === 3 &&
      (await group('Pacto mágico · nivel 2').count()) === 2 &&
      (await multi.locator('.spell-class').count()) === 3,
  );
  await action(multi, 'spell-prepare', 'sanctuary').click();
  check(
    'Conjuros: preparar en una clase secundaria usa su propio repertorio y reserva',
    await stateOf(
      multi,
      () =>
        !state.prepared.includes('sanctuary') &&
        state.multiclass.find(c => c.classId === 'cleric').prepared.includes('sanctuary'),
    ),
  );
  await multi.context().close();

  for (const [data, groupName, id] of [
    [caster('Ada', 'paladin', { prepared: ['bless'], known: ['bless'] }), 'Espacios · nivel 1', 'bless'],
    [
      caster('Vera', 'fighter', { classSubclass: 'fighter-eldritch-knight', known: ['fire-bolt', 'shield'] }),
      'Espacios · nivel 1',
      'shield',
    ],
    [
      caster('Sol', 'rogue', { classSubclass: 'rogue-arcane-trickster', known: ['magehand', 'disguise-self'] }),
      'Espacios · nivel 1',
      'disguise-self',
    ],
  ]) {
    const profile = await open(browser, base, data, 'spells');
    watch(profile);
    check(
      `Conjuros: ${data.classSubclass || data.classId} conserva la reserva y lista el conjuro de clase`,
      (await profile.getByRole('group', { name: groupName }).locator('.ui-pip').count()) > 0 &&
        (await spellRow(profile, id).isVisible()),
    );
    await profile.context().close();
  }
}

async function testGear(browser, base, check, watch) {
  const page = await open(browser, base, gear, 'gear');
  watch(page);
  const ac = page.locator('.gear-defense-score b');
  const initial = Number(await ac.innerText());
  await page.getByRole('button', { name: 'Equipar armadura' }).click();
  await dialog(page).locator('[name=equipArmor]').selectOption('leather');
  await dialog(page).getByRole('button', { name: 'Guardar' }).click();
  check(
    'Equipo: equipar armadura actualiza la CA y la fuente',
    Number(await ac.innerText()) === initial + 1 &&
      (await page.locator('.gear-defense-score').innerText()).includes('Armadura de cuero'),
  );
  await page.getByRole('button', { name: 'Quitar armadura' }).click();
  await page.getByRole('button', { name: 'Equipar escudo' }).click();
  await dialog(page).locator('[name=equipShield]').selectOption('shield');
  await dialog(page).getByRole('button', { name: 'Guardar' }).click();
  check(
    'Equipo: quitar armadura y equipar escudo usa el cálculo de defensa registrado',
    Number(await ac.innerText()) === initial + 2,
  );
  await page.getByRole('button', { name: 'Quitar escudo' }).click();
  await page.getByRole('button', { name: 'Regla de Arco corto' }).click();
  check(
    'Equipo: la ayuda del arma conserva las propiedades',
    await page
      .locator('#sheet-combat-popover')
      .getByText(/Munición/)
      .isVisible(),
  );
  await esc(page);
  await action(page, 'attack-open', 'bow').click();
  await dialog(page).getByRole('button', { name: 'Tirar ataque' }).click();
  check(
    'Equipo: Atacar abre el flujo de Combate y gasta una pieza',
    await stateOf(page, () => state.inventory.find(x => x.id === 'arrows').qty === 15 && state.ammoUsed.arrows === 5),
  );
  await esc(page);
  await action(page, 'ammo-recover').filter({ hasText: 'Recuperar 2' }).click();
  check(
    'Equipo: la recuperación devuelve la mitad redondeada hacia abajo y limpia el gasto',
    await stateOf(page, () => state.inventory.find(x => x.id === 'arrows').qty === 17 && !state.ammoUsed?.arrows),
  );

  const pay = async (verb, amount) => {
    await page.getByRole('button', { name: verb, exact: true }).click();
    await dialog(page).locator('[name=cantidad]').fill(amount);
    await dialog(page).locator('[name=motivo]').fill('Reparto de la aventura');
    await dialog(page).getByRole('button', { name: verb, exact: true }).click();
  };
  await pay('Dar', '2');
  check(
    'Equipo: Dar registra la entrega y actualiza el total',
    (await page.locator('[data-coin-total]').innerText()) === '8 po' &&
      (await stateOf(page, () => state.log[0].text.startsWith('Entrega:'))),
  );
  await pay('Gastar', '0.5');
  check(
    'Equipo: Gastar aplica el cambio y recalcula el total en po',
    (await page.locator('[data-coin-total]').innerText()) === '7,5 po' &&
      (await stateOf(page, () => state.gold.gp === 7 && state.gold.sp === 5)),
  );

  const pack = page.locator('[data-gear-container="Mochila"]');
  await pack.locator('summary').click();
  const oldLoad = await stateOf(page, () => Rules.carrying(state).weight);
  await page.getByRole('button', { name: 'Sumar Raciones' }).click();
  check(
    'Equipo: el stepper conserva el contenedor abierto y actualiza peso y cantidad',
    (await pack.getByText('12 lb', { exact: true }).isVisible()) &&
      (await stateOf(
        page,
        () => state.inventory.find(x => x.id === 'rations').qty === 6 && Rules.carrying(state).capacity === 120,
      )) &&
      Math.abs((await stateOf(page, () => Rules.carrying(state).weight)) - oldLoad - 2) < 0.001,
  );
  await page.getByRole('button', { name: 'Regla variante de carga' }).click();
  await dialog(page).getByRole('checkbox').check();
  await esc(page);
  check(
    'Equipo: capacidad y variante usan las reglas de carga vigentes',
    (await page.getByRole('meter', { name: 'Carga transportada' }).getAttribute('max')) === '120' &&
      (await stateOf(page, () => state.encumbranceVariant && Rules.carrying(state).level === 'light')),
  );

  for (const id of ['ring', 'cloak', 'amulet', 'boots']) await action(page, 'magic-attune', id).click();
  check(
    'Equipo: la cuarta sintonía se rechaza y la tira muestra tres activas',
    (await page.locator('.gear-pip-filled').count()) === 3 &&
      (await stateOf(
        page,
        () => MagicItems.attunedCount(state) === 3 && !state.inventory.find(x => x.id === 'boots').magic.attuned,
      )),
  );
  const charge = action(page, 'magic-pip', 'wand').nth(2);
  await charge.click();
  const spent = await charge.getAttribute('aria-pressed');
  await charge.click();
  check(
    'Equipo: los pips de cargas gastan y recuperan la misma reserva',
    spent === 'false' &&
      (await charge.getAttribute('aria-pressed')) === 'true' &&
      (await stateOf(page, () => state.inventory.find(x => x.id === 'wand').magic.charges.spent === 2)),
  );
  await page.getByRole('button', { name: 'Tienda', exact: true }).click();
  await dialog(page).getByRole('searchbox', { name: 'Buscar en la tienda' }).fill('Posada modesta');
  check(
    'Equipo: Tienda busca en la referencia compartida y conserva el catálogo y los gastos al alcance',
    (await dialog(page).getByText('0,5 po', { exact: true }).isVisible()) &&
      (await dialog(page).getByRole('button', { name: 'Añadir del catálogo' }).isVisible()) &&
      (await dialog(page).getByRole('button', { name: 'Registrar un gasto' }).isVisible()),
  );
  await page.context().close();
}

async function responsive(browser, base, check, watch) {
  const page = await open(browser, base, gear, 'spells');
  watch(page);
  for (const style of ['clean', 'pixel']) {
    await page.evaluate(style => UIStyle.set(style), style);
    for (const viewport of [desktop, tablet, phone]) {
      await page.setViewportSize(viewport);
      for (const section of ['spells', 'gear']) {
        await go(page, section);
        if (section === 'spells' && viewport !== phone) await spellDetail(page, 'magic-missile').click();
        const dims = await page.locator(`.sheet-${section}`).evaluate(root => ({
          width: document.documentElement.scrollWidth,
          targets: [...root.querySelectorAll('button, a.ui-button, summary, input[type=search]')]
            .filter(el => el.getClientRects().length)
            .map(el => ({ text: el.getAttribute('aria-label') || el.innerText, w: el.offsetWidth, h: el.offsetHeight }))
            .filter(el => el.w < 40 || el.h < 40),
        }));
        check(
          `${section === 'spells' ? 'Conjuros' : 'Equipo'}: ${style} entra a ${viewport.width} × ${viewport.height}`,
          dims.width === viewport.width && (viewport !== phone || dims.targets.length === 0),
          JSON.stringify(dims),
        );
        if (section === 'spells' && viewport === phone) {
          await spellDetail(page, 'magic-missile').click();
          check(
            `Conjuros: la hoja inferior en ${style} ocupa el ancho del teléfono y conserva blancos táctiles de 40 px`,
            await dialog(page).evaluate(el => {
              const rect = el.getBoundingClientRect();
              return (
                Math.round(rect.bottom) === innerHeight &&
                Math.round(rect.width) === innerWidth &&
                [...el.querySelectorAll('button, summary, a')]
                  .filter(target => target.getClientRects().length)
                  .every(target => target.offsetHeight >= 40 && target.offsetWidth >= 40)
              );
            }),
          );
          await esc(page);
        }
      }
    }
  }
  await page.context().close();
}

async function regressions(browser, base, check, errors) {
  const watch = page => page.on('pageerror', error => errors.push('Conjuros / Equipo: ' + error.message));
  await testSpells(browser, base, check, watch);
  await testGear(browser, base, check, watch);
  await responsive(browser, base, check, watch);
}

async function evidence(browser, base) {
  const out = path.join(__dirname, '..', '.tmp-test', 'spells-gear');
  fs.mkdirSync(out, { recursive: true });
  const baseline = baselineFiles();
  const frames = [];
  async function capture(page, title, key) {
    const image = await page.screenshot({ path: path.join(out, key + '.png'), animations: 'disabled' });
    return `<figure><figcaption>${title}</figcaption><img src="data:image/png;base64,${image.toString('base64')}"></figure>`;
  }
  for (const [size, viewport] of [
    ['Escritorio', desktop],
    ['Celular', phone],
  ]) {
    frames.push(`<h2>${size} · ${viewport.width} × ${viewport.height}</h2>`);
    for (const [profile, data, section] of [
      ['Maga', wizard, 'spells'],
      ['Clériga', cleric, 'spells'],
      ['Bruja', warlock, 'spells'],
      ['Equipo', gear, 'gear'],
    ]) {
      const key = profile.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '') + '-' + size.toLowerCase();
      const cards = [];
      if (data === wizard || data === gear) {
        const page = await open(browser, base, data, section, { viewport, baseline: baseline.files });
        cards.push(await capture(page, 'Antes · main', key + '-main'));
        await page.context().close();
      }
      for (const [style, label] of [
        ['clean', 'Limpio'],
        ['pixel', 'Pixelado'],
      ]) {
        const page = await open(browser, base, data, section, { viewport, style });
        cards.push(await capture(page, label, key + '-' + style));
        if (data === wizard) {
          await spellDetail(page, 'magic-missile').click();
          cards.push(await capture(page, label + ' · detalle', key + '-' + style + '-detalle'));
        }
        if (data === gear) {
          await page.locator('[data-gear-container="Mochila"] summary').evaluate(el => el.click());
          await page.getByRole('heading', { name: 'Inventario', exact: true }).evaluate(el => el.scrollIntoView());
          cards.push(await capture(page, label + ' · inventario', key + '-' + style + '-inventario'));
          if (viewport === phone) {
            await page
              .getByRole('heading', { name: 'Objetos mágicos', exact: true })
              .evaluate(el => el.scrollIntoView());
            cards.push(await capture(page, label + ' · objetos mágicos y munición', key + '-' + style + '-magia'));
          }
        }
        await page.context().close();
      }
      frames.push(`<h3>${profile}</h3><div class="frames ${size.toLowerCase()}">${cards.join('')}</div>`);
    }
  }
  const page = await browser.newPage({ viewport: { width: 2060, height: 900 } });
  await page.setContent(`<!doctype html><html lang="es-AR"><meta charset="utf-8"><style>
    body{margin:28px;background:#0a1317;color:#efeadb;font:18px system-ui}
    h1,h2,h3{font-family:Georgia} h1{margin:0;font-size:38px} h2{margin:30px 0 10px} h3{margin:18px 0 8px}
    p,figcaption{color:#c2d2d5}.frames{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:start;margin-bottom:16px}
    figure{min-width:0;margin:0} .celular{grid-template-columns:repeat(5,minmax(0,390px))}
    figcaption{margin-bottom:6px}img{display:block;width:100%;box-sizing:border-box;border:1px solid #34474e}
  </style><h1>Ficha de personaje · Conjuros y Equipo</h1><p>Antes y después · main ${baseline.revision.slice(0, 12)}</p>${frames.join('')}</html>`);
  await page.screenshot({ path: path.join(out, 'spells-gear.png'), fullPage: true });
  await page.close();
  console.log(path.join(out, 'spells-gear.png'));
}

async function main() {
  const { chromium } = require('playwright');
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    if (!process.argv.includes('--check')) return await evidence(browser, base);
    const errors = [];
    const results = [];
    await regressions(
      browser,
      base,
      (name, ok, detail) => {
        results.push(ok);
        console.log(`${ok ? 'ok' : 'FALLA'} ${name}${!ok && detail ? ' — ' + detail : ''}`);
      },
      errors,
    );
    console.log(`${results.filter(Boolean).length} de ${results.length} recorridos bien.`);
    if (errors.length) console.error(errors.join('\n'));
    if (results.includes(false) || errors.length) process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
}

module.exports = { regressions };
if (require.main === module) main();
