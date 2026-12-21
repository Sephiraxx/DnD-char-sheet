// Recorre las secciones en la ficha real. Sin argumentos, genera la hoja de evidencia.
const fs = require('node:fs');
const path = require('node:path');
const { serve } = require('./browser-regressions');
const { baselineFiles, openSheet } = require('./browser-sheet');
const SAMPLE_PHOTO =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const wizard = require('../test/fixtures/wizard-3.json');

const OUT = path.join(__dirname, '..', '.tmp-test', 'sheet-part3');
const screens = [
  ['character', 'Personaje'],
  ['traits', 'Rasgos'],
  ['class', 'Clase'],
  ['journal', 'Diario'],
  ['table', 'Mesa sin vínculo'],
];
const sizes = [
  ['Escritorio', { width: 1440, height: 900 }],
  ['Tablet', { width: 1024, height: 768 }],
  ['Celular', { width: 390, height: 844 }],
];
const styles = [
  ['Limpio', 'clean'],
  ['Pixelado', 'pixel'],
];
const book = [
  'magic-missile',
  'shield',
  'mage-armor',
  'burning-hands',
  'misty-step',
  'mirror-image',
  'detectmagic',
  'thunderwave',
  'sleep',
  'scorching-ray',
];
const lyra = {
  ...wizard,
  name: 'Lyra',
  hp: 17,
  abilities: { str: 8, dex: 14, con: 12, int: 16, wis: 12, cha: 10 },
  languages: 'Común, Élfico, Dracónico, Enano',
  persona: {
    alignment: 'Neutral bueno',
    appearance: 'Pelo plateado y un abrigo azul bordado con constelaciones.',
    traits: 'Anoto todo lo que encuentro en los archivos.',
    ideals: 'El conocimiento se comparte.',
    bonds: 'Le prometí a mi maestra que encontraría el atlas.',
    flaws: 'Me cuesta dejar un misterio sin resolver.',
  },
  notes: 'El sello de bronce está en el Archivo Hundido. Iria guarda la llave del puente.',
  known: ['fire-bolt', 'ray-of-frost', 'light', ...book],
  prepared: book.slice(0, 6),
  expertise: ['arcana'],
  classSpent: { 'arcane-recovery': 0 },
  extraResources: [{ id: 'seal', name: 'Sello de la guardiana', max: 2, spent: 1, reset: 'manual' }],
  features: [{ name: 'Promesa de la guardiana', text: 'Custodiá el atlas hasta descifrar las marcas.' }],
};
const fighter = {
  ...lyra,
  name: 'Bruna',
  classId: 'fighter',
  classSubclass: '',
  level: 2,
  hpBase: 20,
  known: [],
  prepared: [],
};
const bard = { ...lyra, name: 'Iria', classId: 'bard', classSubclass: '', known: [], prepared: [] };
const action = (page, name) => page.locator('button[data-action="' + name + '"]');
const level = page => page.locator('#levelup');
const next = page => level(page).locator('[data-lv="next"]').click();
const text = locator => locator.innerText().then(value => value.trim());

async function visit(page, id, legacy = false) {
  await page.locator('#nav a[href="#' + id + '"]').click();
  await page.waitForURL(new RegExp('#' + id + '$'));
  if (!legacy) await page.locator('.sheet-part').waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
}
async function startLevel(page, target = '') {
  await visit(page, 'class');
  await page.locator('.sheet-class > .ui-card [data-action="levelup"]').click();
  const dialog = page.locator('#modal');
  if (target) {
    await dialog.locator('[name=target][value=new]').check();
    await dialog.locator('[name=newClass]').selectOption(target);
  }
  await dialog.getByRole('button', { name: 'Continuar' }).click();
  await page.locator('#levelup:not([hidden])').waitFor();
}
async function physicalD20(page, value = '10') {
  const modal = page.locator('#modal');
  await modal.getByText('Uso mis propios dados').click();
  await modal.locator('[name=myD20]').fill(value);
  await modal.getByRole('button', { name: 'Tirar', exact: true }).click();
  await page.locator('#modal:not([open])').waitFor({ state: 'attached' });
}
async function wizardSpells(page, prepare) {
  const host = level(page);
  const choose = (kind, id) => host.locator('[data-lv=spell][data-kind="' + kind + '"][data-id="' + id + '"]').click();
  await choose('cantrips', 'acid-splash');
  for (const id of ['web', 'invisibility']) await choose('known', id);
  if (prepare) for (const id of ['web', 'invisibility']) await choose('prepared', id);
}

async function mockTable(page) {
  await page.evaluate(() => {
    const now = new Date().toISOString(),
      campaignId = 'sheet-3-table',
      characterId = 'lyra-table',
      campaign = {
        id: campaignId,
        name: 'La Cripta del Alba',
        dm_id: 'mara',
        settings: {
          sources: ['PHB'],
          rules: 'Progresión por hitos.',
          calendar: {
            year: 842,
            day: 26,
            notes: [{ year: 842, day: 26, text: 'La guardiana juró custodiar el atlas.' }],
          },
          quests: [
            { id: 'sello', title: 'El sello del Archivo Hundido', text: 'Buscá el sello de bronce.', status: 'active' },
            { id: 'llave', title: 'La llave de Iria', text: 'Entregaron la llave del puente.', status: 'done' },
            { id: 'secret', title: 'Una misión privada', shared: false },
          ],
        },
      };
    const characters = [
      ['Lyra', characterId, 'jugador-lyra', 'wizard', 17],
      ['Bruna', 'bruna-table', 'jugador-bruna', 'fighter', 23],
      ['Iria', 'iria-table', 'jugador-iria', 'rogue', 15],
    ].map(([name, id, owner_id, classId, hp]) => ({
      name,
      id,
      owner_id,
      data: Rules.validate({
        ...state,
        name,
        classId,
        hp,
        hpBase: classId === state.classId ? state.hpBase : 26,
        classSubclass: classId === state.classId ? state.classSubclass : '',
      }),
    }));
    const snapshot = {
      campaign,
      characters,
      members: [
        { user_id: 'mara', role: 'dm', display_name: 'Mara' },
        { user_id: 'jugador-bruna', role: 'player', display_name: 'Bruna' },
        { user_id: 'jugador-iria', role: 'player', display_name: 'Iria' },
      ],
      encounter: { active: true, round: 2, current_id: 'turn-bruna', updated_at: now },
      combatants: [
        { id: 'turn-bruna', character_id: 'bruna-table', name: 'Bruna', kind: 'pc', init: 18, sort: 1 },
        { id: 'turn-lyra', character_id: characterId, name: 'Lyra', kind: 'pc', init: 15, sort: 2 },
        { id: 'turn-guardian', name: 'Guardián de piedra', kind: 'monster', init: 12, sort: 3, status: 'herido' },
        { id: 'hidden', name: 'Sombra oculta', kind: 'monster', init: 11, sort: 4, hidden: true, status: 'ileso' },
      ],
      loot: [{ id: 'potion', name: 'Poción de curación', qty: 2, data: {} }],
      homebrew: [],
    };
    const events = [
      {
        id: 15,
        kind: 'roll-request',
        target_character: characterId,
        created_at: now,
        payload: {
          label: 'Salvación de Destreza',
          type: 'save',
          id: 'dex',
          dc: 13,
          showDc: true,
        },
      },
      {
        id: 12,
        kind: 'session-end',
        created_at: now,
        payload: {
          n: 8,
          minutes: 95,
          notes: 'Iria descifró el símbolo del puente.',
        },
      },
      { id: 11, kind: 'session-start', created_at: now, payload: { n: 8 } },
    ];
    window.part3Sync = { joins: [], posts: [] };
    localStorage.setItem('dnd-session-seen-' + campaignId, '12');
    Object.assign(Cloud, {
      enabled: true,
      hasSession: () => false,
      joinCampaign: async (code, display, key) => {
        window.part3Sync.joins.push({ code, display });
        Cloud.setLink(key, { campaignId, characterId, campaignName: campaign.name, code });
        return campaign;
      },
      reconcile: async () => ({ action: 'same' }),
      acceptRemote: () => {},
      changed: (_key, next) => {
        const mine = snapshot.characters.find(c => c.id === characterId);
        if (mine && next) mine.data = Rules.validate(structuredClone(next));
      },
      subscribe: async () => () => {},
      pendingCommands: async () => [],
      party: async () => snapshot,
      events: async () => events,
      post: async (_campaign, kind, payload, options) => {
        window.part3Sync.posts.push({ kind, payload, options });
        const event = { id: 18, created_at: now, kind, payload };
        events.unshift(event);
        return event;
      },
    });
    render();
  });
}
async function joinTable(page, legacy = false) {
  await page.locator('#table-join-form [name=code]').fill('cripta');
  await page.locator('#table-join-form [name=display]').fill('Sol');
  await page.locator('#table-join-form button[type=submit]').click();
  await page
    .locator(legacy ? '.party-grid .party-card' : '.sheet-party-row')
    .first()
    .waitFor();
}
async function layout(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const flow = document.querySelector('#levelup:not([hidden])');
    const rail = flow?.querySelector('.creator-rail');
    const body = flow?.querySelector('.creator-body');
    const fit = box => !box || box.scrollWidth <= box.clientWidth + 1;
    return root.scrollWidth <= innerWidth + 1 && fit(rail) && fit(body);
  });
}

async function regressions(browser, base, check, errors) {
  const start = async (data, style, viewport = sizes[2][1]) => {
    const page = await openSheet(browser, base, { data, style, viewport });
    page.on('pageerror', err => errors.push('Ficha parte 3: ' + err.message));
    return page;
  };
  for (const [styleName, style] of styles) {
    const record = (name, ok, detail) => check('Ficha parte 3 · ' + styleName + ' · ' + name, ok, detail);
    const page = await start(lyra, style);
    try {
      await visit(page, 'character');
      const roll = async (selector, label, bonus) => {
        await page.locator(selector).click();
        const modal = page.locator('#modal');
        const valid =
          (await text(modal.locator('#dialog-title'))) === label &&
          (await text(modal.locator('[data-d20-bonus]'))) === bonus;
        await physicalD20(page);
        return (
          valid &&
          page.evaluate(
            ({ label, total }) =>
              state.log[0].text.startsWith(label + ':') && state.log[0].text.endsWith(' = ' + total),
            { label, total: 10 + Number(bonus) },
          )
        );
      };
      record(
        'la medalla de Inteligencia abre y registra la prueba',
        await roll('[data-action=ability-check][data-ability=int]', 'Prueba de Inteligencia', '+3'),
      );
      record(
        'Conocimiento arcano tira con Pericia +7',
        (await page
          .locator('.sheet-check-row')
          .filter({ hasText: 'Conocimiento arcano' })
          .getByRole('img', { name: 'Pericia' })
          .isVisible()) && (await roll('[data-action=skill-roll][data-id=arcana]', 'Conocimiento arcano', '+7')),
      );
      record(
        'la salvación de Destreza conserva su tirada',
        await roll('[data-action=roll-save][data-ability=dex]', 'Salvación de Destreza', '+2'),
      );
      const passives = await page.locator('.sheet-character .sheet-part-stats dd').allTextContents();
      record('las tres pasivas usan sus bonos y competencias', passives.join('/') === '13/15/13');

      await visit(page, 'traits');
      const rule = page.getByRole('button', { name: 'Regla de Recuperación arcana', exact: true }).last();
      await rule.click();
      const popover = page.locator('#sheet-combat-popover:popover-open');
      record(
        'el recurso abre el mismo popover de reglas que Combate',
        await popover.getByText(/recuperá espacios/).isVisible(),
      );
      await page.keyboard.press('Escape');
      const pip = page.locator('.sheet-traits .ui-pip[data-id="arcane-recovery"]');
      await pip.click();
      await page.locator('#modal input[type=checkbox][required]').check();
      await page.locator('#modal button[type=submit]').click();
      record('el uso y la recuperación se reflejan en los pips', (await pip.getAttribute('aria-pressed')) === 'false');
      await pip.click();
      record('el pip recupera el uso registrado', (await pip.getAttribute('aria-pressed')) === 'true');
      await action(page, 'feat-add').click();
      record('Dotes abre su selector', await page.locator('#featbook:not([hidden])').isVisible());
      await page.locator('#featbook [data-fb=close]').first().click();

      await visit(page, 'class');
      record(
        'la línea de tiempo marca el nivel 3',
        (await text(page.locator('.class-timeline [aria-current=step]'))).startsWith('Nivel 3'),
      );
      const multi = page.locator('#sheet-multiclass');
      const collapsed = (await multi.getAttribute('open')) === null;
      await multi.locator(':scope > summary').click();
      record(
        'Multiclase se abre desde su estado cerrado',
        collapsed && (await multi.getByText(/Una sola clase. Con/).isVisible()),
      );

      await visit(page, 'journal');
      const notes = page.locator('#journal-notes');
      await notes.fill(lyra.notes + ' Pista: la brújula dorada.');
      await page.waitForFunction(() => state.notes.includes('brújula'));
      await page.locator('#journal-search').fill('brujula');
      record(
        'Diario guarda las notas y las busca sin tildes',
        (await notes.isVisible()) && (await notes.inputValue()).includes('brújula'),
      );
      await page.locator('#journal-search').fill('cero coincidencias');
      record(
        'Diario informa cuando la búsqueda no encuentra resultados',
        await page.locator('#journal-no-match').isVisible(),
      );

      await visit(page, 'table');
      await mockTable(page);
      record('Mesa sin vínculo ofrece el ingreso por código', await page.locator('#table-join-form').isVisible());
      let joinFits = true;
      for (const [, viewport] of sizes) {
        await page.setViewportSize(viewport);
        joinFits = (await layout(page)) && joinFits;
      }
      record('el formulario de ingreso entra en los tres tamaños', joinFits);
      await joinTable(page);
      record(
        'Mesa enlaza por código normalizado y muestra la party',
        (await page.evaluate(() => window.part3Sync.joins[0].code)) === 'CRIPTA' &&
          (await page.locator('.sheet-party-row').count()) === 3 &&
          (await page.getByRole('heading', { name: 'La Cripta del Alba' }).isVisible()) &&
          (await page.locator('.sheet-part-head p').innerText()).includes('DM: Mara'),
      );
      record(
        'Mesa muestra la actividad, la iniciativa visible y el botín',
        (await page
          .locator('.table-feed')
          .getByText(/Salvación de Destreza/)
          .isVisible()) &&
          (await page.locator('.sheet-initiative [aria-current=step]').getByText('Bruna').isVisible()) &&
          (await page.locator('.sheet-initiative').getByText('Sombra oculta').count()) === 0 &&
          (await page.getByText('2 × Poción de curación', { exact: true }).isVisible()) &&
          (await action(page, 'loot-claim').isVisible()),
      );
      await action(page, 'table-answer').click();
      await physicalD20(page, '15');
      await page.waitForFunction(() => window.part3Sync.posts.some(p => p.kind === 'roll-response'));
      const answeredGone = await action(page, 'table-answer')
        .waitFor({ state: 'detached', timeout: 3000 })
        .then(() => true)
        .catch(() => false);
      record('Responder saca el aviso del pedido sin tener que tocar Actualizar', answeredGone);
      await action(page, 'table-refresh').click();
      await action(page, 'table-answer').waitFor({ state: 'detached' });
      record(
        'Responder conserva el mensaje y el pedido ya no aparece al actualizar',
        await page.evaluate(() => {
          const response = window.part3Sync.posts.find(p => p.kind === 'roll-response');
          return (
            response.payload.requestId === 15 &&
            response.payload.total === 17 &&
            response.payload.physical &&
            response.options.visibility === 'all'
          );
        }),
      );
      await visit(page, 'journal');
      await page.getByRole('button', { name: 'Sesiones', exact: true }).click();
      record(
        'Diario muestra las notas de la sesión compartida',
        await page.getByText('Iria descifró el símbolo del puente.').isVisible(),
      );
      await page.locator('#journal-search').fill('simbolo');
      record(
        'la búsqueda encuentra sesiones de la mesa',
        await page.getByText('Iria descifró el símbolo del puente.').isVisible(),
      );
      await page.getByRole('button', { name: 'Misiones', exact: true }).click();
      await page.locator('#journal-search').fill('llave de iria');
      record(
        'Diario busca misiones cerradas y mantiene ocultas las privadas',
        (await page.getByText('La llave de Iria', { exact: true }).isVisible()) &&
          (await page.getByText('Una misión privada').count()) === 0,
      );
      await page.getByRole('button', { name: 'Crónica', exact: true }).click();
      record(
        'Diario muestra la crónica de la mesa',
        await page.getByText('La guardiana juró custodiar el atlas.').isVisible(),
      );
      for (const [size, viewport] of sizes) {
        await page.setViewportSize(viewport);
        let fits = true;
        for (const [id] of screens) {
          await visit(page, id);
          fits = (await layout(page)) && fits;
        }
        record('las cinco secciones entran en ' + size.toLowerCase(), fits);
      }
      await page.setViewportSize(sizes[2][1]);
      const touch = [];
      for (const [id] of screens) {
        await visit(page, id);
        touch.push(
          ...(await page.locator('.sheet-part').evaluate(el =>
            [...el.querySelectorAll('button, summary, input:not([type=hidden]), select, a.button, a.ui-button')]
              .filter(control => control.getClientRects().length)
              .filter(control => {
                const rect = control.getBoundingClientRect();
                return rect.height < 39.9 || rect.width < 39.9;
              })
              .map(control => control.textContent.trim() || control.getAttribute('aria-label') || control.name),
          )),
        );
      }
      check('Ficha parte 3 · ' + styleName + ' · blancos táctiles de 40 px', !touch.length, touch.join(', '));
    } finally {
      await page.context().close();
    }

    const b = await start(bard, style);
    try {
      await visit(b, 'character');
      const stealth = b.locator('[data-action=skill-roll][data-id=stealth]');
      await stealth.click();
      record(
        'Polivalente suma la mitad de competencia en Sigilo',
        (await text(b.locator('#modal [data-d20-bonus]'))) === '+3' &&
          (await b
            .locator('#modal')
            .getByText(/Polivalente/)
            .isVisible()),
      );
    } finally {
      await b.context().close();
    }
    const champ = await start({ ...fighter, level: 7, classSubclass: 'fighter-champion' }, style);
    try {
      await visit(champ, 'character');
      record(
        'Atleta excepcional redondea la mitad hacia arriba',
        (await text(champ.locator('[data-action=skill-roll][data-id=stealth]'))) === '+4' &&
          (await champ
            .locator('.sheet-check-row')
            .filter({ hasText: 'Sigilo' })
            .getByRole('img', { name: 'Atleta excepcional' })
            .isVisible()),
      );
    } finally {
      await champ.context().close();
    }

    for (const feat of [false, true]) {
      const w = await start(lyra, style);
      try {
        const max = await w.evaluate(() => Rules.stats(state).maxHP);
        await startLevel(w);
        await next(w);
        const host = level(w);
        record('Subida de maga: promedio de d6 + CON', await host.getByText('Sumás 5 PG máximos.').isVisible());
        if (feat) {
          await w.evaluate(() => (window.roll = () => [6]));
          await host.locator('[data-lv=hpmethod][data-v=rolled]').click();
          await host.locator('[data-lv=hproll]').click();
          record(
            'Subida de maga: tirada de PG usa el resultado del d6',
            (await host.locator('[name=hpRoll]').inputValue()) === '6' &&
              (await host.getByText('Sumás 7 PG máximos.').isVisible()),
          );
        }
        await next(w);
        if (feat) {
          await host.locator('[data-lv=asimode][data-v=feat]').click();
          await host.locator('[name=q]').fill('Alerta');
          await host.locator('[data-lv=feat][data-id=alert]').click();
        } else {
          await host.locator('[name=a1]').selectOption('int');
          await host.locator('[name=a2]').selectOption('int');
        }
        await next(w);
        record(
          'Subida de maga: el límite de preparados es ' + (feat ? '7 con Alerta' : '8 con INT 18'),
          (await host.getByText('Límite de preparados').innerText()) ===
            'Límite de preparados 6 → ' + (feat ? '7' : '8'),
        );
        await wizardSpells(w, !feat);
        for (const [size, viewport] of sizes) {
          await w.setViewportSize(viewport);
          record(
            'Subida de maga: conjuros entran en ' + size.toLowerCase() + (feat ? ' con dote' : ' con mejora'),
            await layout(w),
          );
        }
        await next(w);
        record(
          'Subida de maga: revisión conserva HP y la elección',
          (await host.getByText(feat ? /Dote: Alerta/ : /Mejora: Inteligencia/).isVisible()) &&
            (await host.getByText(feat ? /tirada 6/ : /promedio/).isVisible()),
        );
        await next(w);
        await host.waitFor({ state: 'hidden' });
        record(
          'Subida de maga: aplica conjuros y ' + (feat ? 'la dote' : '+2 INT'),
          await w.evaluate(
            ({ feat, max }) =>
              state.level === 4 &&
              Rules.stats(state).maxHP === max + (feat ? 7 : 5) &&
              state.abilities.int === (feat ? 16 : 18) &&
              state.progression.learnedFeats.includes('alert') === feat &&
              state.prepared.length === (feat ? 6 : 8) &&
              ['acid-splash', 'web', 'invisibility'].every(id => state.known.includes(id)),
            { feat, max },
          ),
        );
        if (!feat) {
          await visit(w, 'traits');
          await action(w, 'asi-swap').click();
          record(
            'Cambiar mejora o dote sigue abriendo la mejora registrada',
            await w.locator('#modal').getByRole('button', { name: 'Elegir reemplazo' }).isVisible(),
          );
        }
      } finally {
        await w.context().close();
      }
    }

    const f = await start(fighter, style);
    try {
      await startLevel(f);
      await next(f);
      await next(f);
      const host = level(f);
      await host.locator('[data-lv=subclass][data-id=fighter-champion]').click();
      await next(f);
      if ((await host.getAttribute('data-step')) === 'choices') await next(f);
      record(
        'Subida de guerrera: la revisión muestra Campeón y sus rasgos',
        (await host.getByText(/Subclase: Campeón/).isVisible()) &&
          (await host.getByText(/Crítico mejorado/).isVisible()),
      );
      await next(f);
      await host.waitFor({ state: 'hidden' });
      record(
        'Subida de guerrera: confirma la subclase en nivel 3',
        await f.evaluate(() => state.level === 3 && state.classSubclass === 'fighter-champion'),
      );
    } finally {
      await f.context().close();
    }

    const mc = await start(lyra, style);
    try {
      await startLevel(mc, 'fighter');
      record(
        'Subida multiclase: el selector abre el nivel 1 de guerrero',
        await level(mc)
          .getByRole('heading', { name: /Guerrero 1/ })
          .isVisible(),
      );
      await next(mc);
      await next(mc);
      const option = level(mc).locator('[data-lv=choice]').first();
      await option.click();
      await next(mc);
      await next(mc);
      await level(mc).waitFor({ state: 'hidden' });
      record(
        'Subida multiclase: conserva el nivel principal y agrega guerrero 1',
        await mc.evaluate(
          () => state.level === 3 && state.multiclass[0].classId === 'fighter' && state.multiclass[0].level === 1,
        ),
      );
    } finally {
      await mc.context().close();
    }

    const portraitPage = await start({ ...lyra, portrait: { data: SAMPLE_PHOTO, position: 40 } }, style);
    try {
      const checkHomePhoto = async label => {
        await portraitPage.locator('#active-character-name').click();
        await portraitPage.locator('.home-continue').waitFor();
        const ok = await portraitPage.evaluate(expected => {
          const box = document.querySelector('.home-mini');
          const img = box?.querySelector('img');
          const canvas = box?.querySelector('canvas');
          const rect = box?.getBoundingClientRect();
          const style = img && getComputedStyle(img);
          const listPics = document.querySelectorAll('#home-characters img, #home-characters canvas').length;
          return (
            !!box &&
            !!img &&
            !canvas &&
            listPics === 0 &&
            Math.abs(rect.width - 78) <= 2 &&
            Math.abs(rect.height - 78) <= 2 &&
            img.getAttribute('src') === expected &&
            style.objectFit === 'cover' &&
            style.objectPosition.includes('40%')
          );
        }, SAMPLE_PHOTO);
        record(label, (await layout(portraitPage)) && ok);
      };

      await checkHomePhoto('en Inicio, Último personaje muestra la foto en el recuadro al volver de una ficha vieja');
      await portraitPage.locator('[data-home-continue]').click();
      await portraitPage.waitForFunction(
        () => location.hash === '#combat' && !document.body.classList.contains('no-character'),
      );

      await visit(portraitPage, 'table');
      await mockTable(portraitPage);
      await joinTable(portraitPage);
      record(
        'con foto y sin portraitMode, el avatar en Mesa muestra la foto',
        await portraitPage
          .locator('.sheet-party-row.mine .party-avatar img')
          .evaluate(
            (img, expected) => !img.classList.contains('mini-face') && img.getAttribute('src') === expected,
            SAMPLE_PHOTO,
          ),
      );

      await visit(portraitPage, 'character');
      const portraitBox = portraitPage.locator('details[data-sheet-detail="character-portrait"]');
      await portraitBox.locator(':scope > summary').click();
      const photoBtn = portraitBox.locator('button[data-action="portrait-mode"][data-mode="photo"]');
      const miniBtn = portraitBox.locator('button[data-action="portrait-mode"][data-mode="mini"]');
      const cardPhoto = portraitBox.locator('.character-photo');
      // The switch measures 0×0 whenever the card is closed. On CI it was once seen open by the wait and closed
      // a moment later by a separate measurement, so the wait now returns its own measurement (one step, no gap
      // between them). If it never sees both buttons laid out, the detail says why: the error, whether the card
      // is open and still in the page, and where the page was.
      // With force, it returns the state even when the buttons are not laid out.
      const portraitSnapshot = force => {
        const box = document.querySelector('details[data-sheet-detail="character-portrait"]');
        const buttons = [...(box?.querySelectorAll('.portrait-mode-switch .ui-button') || [])];
        const sizes = buttons.map(btn => btn.getBoundingClientRect()).map(r => [r.width, r.height]);
        const ready = sizes.length > 0 && sizes.every(([w, h]) => w > 0 && h > 0);
        const state = {
          sizes,
          open: box?.open ?? null,
          connected: box?.isConnected ?? false,
          hash: location.hash,
          body: document.body.className,
        };
        return ready || force ? state : false;
      };
      let portraitState;
      try {
        portraitState = await (
          await portraitPage.waitForFunction(portraitSnapshot, false, { timeout: 5000 })
        ).jsonValue();
      } catch (err) {
        portraitState = {
          ...(await portraitPage.evaluate(portraitSnapshot, true)),
          waitError: String(err.message).split('\n')[0],
        };
      }
      const { sizes } = portraitState;
      const touchFits = sizes.length > 0 && sizes.every(([w, h]) => h >= 39.9 && w >= 39.9);
      // Cada parte por separado: si falla en CI, el detalle dice cuál.
      const parts = {
        layout: await layout(portraitPage),
        touchFits,
        ...portraitState,
        photoPressed: await photoBtn.getAttribute('aria-pressed'),
        miniPressed: await miniBtn.getAttribute('aria-pressed'),
        changeVisible: await portraitBox.getByRole('button', { name: 'Cambiar foto' }).isVisible(),
        photoSrc: await cardPhoto.evaluate((img, expected) => img.getAttribute('src') === expected, SAMPLE_PHOTO),
      };
      record(
        'la tarjeta Retrato del personaje muestra Foto elegida, entra en celular y cumple 40 px',
        parts.layout &&
          parts.touchFits &&
          parts.photoPressed === 'true' &&
          parts.miniPressed === 'false' &&
          parts.changeVisible &&
          parts.photoSrc,
        JSON.stringify(parts),
      );

      await miniBtn.click();
      record(
        'al elegir Mini pixel, la tarjeta muestra la mini, conserva la foto y entra en celular',
        (await layout(portraitPage)) &&
          (await miniBtn.getAttribute('aria-pressed')) === 'true' &&
          (await photoBtn.getAttribute('aria-pressed')) === 'false' &&
          (await cardPhoto.evaluate(
            (img, expected) =>
              img.classList.contains('mini-face') &&
              (img.getAttribute('src') || '').startsWith('data:image/png;base64,') &&
              img.getAttribute('src') !== expected,
            SAMPLE_PHOTO,
          )) &&
          (await portraitPage.evaluate(
            expected =>
              state.portraitMode === 'mini' &&
              state.portrait?.data === expected &&
              state.log[0]?.text === 'Retrato cambiado a mini pixel',
            SAMPLE_PHOTO,
          )),
      );

      await visit(portraitPage, 'table');
      await action(portraitPage, 'table-refresh').click();
      await portraitPage.locator('.sheet-party-row.mine .party-avatar img.mini-face').waitFor();
      record(
        'en modo Mini pixel, el avatar en Mesa muestra la mini',
        await portraitPage.locator('.sheet-party-row.mine .party-avatar img.mini-face').isVisible(),
      );

      await visit(portraitPage, 'character');
      if ((await portraitBox.getAttribute('open')) === null) await portraitBox.locator(':scope > summary').click();
      await photoBtn.click();
      record(
        'al volver a Foto, la tarjeta recupera la foto guardada',
        (await photoBtn.getAttribute('aria-pressed')) === 'true' &&
          (await cardPhoto.evaluate(
            (img, expected) => !img.classList.contains('mini-face') && img.getAttribute('src') === expected,
            SAMPLE_PHOTO,
          )) &&
          (await portraitPage.evaluate(
            expected => state.portraitMode === 'photo' && state.portrait?.data === expected,
            SAMPLE_PHOTO,
          )),
      );

      await visit(portraitPage, 'table');
      await action(portraitPage, 'table-refresh').click();
      await portraitPage.locator('.sheet-party-row.mine .party-avatar img:not(.mini-face)').waitFor();
      record(
        'al volver a Foto, el avatar en Mesa recupera la foto',
        await portraitPage
          .locator('.sheet-party-row.mine .party-avatar img')
          .evaluate(
            (img, expected) => !img.classList.contains('mini-face') && img.getAttribute('src') === expected,
            SAMPLE_PHOTO,
          ),
      );

      await checkHomePhoto('en Inicio, modo Foto muestra la foto en Último personaje y sin fotos en la lista');
      await portraitPage.getByRole('button', { name: 'Gestionar fichas', exact: true }).click();
      await portraitPage.locator('#modal[open] .party-list .character-thumb').first().waitFor();
      record(
        'en Gestionar fichas, modo Foto muestra la foto',
        await portraitPage
          .locator('#modal[open] .party-list .character-thumb')
          .first()
          .evaluate(
            (img, expected) => !img.classList.contains('mini-face') && img.getAttribute('src') === expected,
            SAMPLE_PHOTO,
          ),
      );
      await portraitPage.keyboard.press('Escape');
      await portraitPage.locator('#modal:not([open])').waitFor({ state: 'attached' });

      await portraitPage.locator('[data-home-continue]').click();
      await portraitPage.waitForFunction(
        () => location.hash === '#combat' && !document.body.classList.contains('no-character'),
      );
      await visit(portraitPage, 'character');
      if ((await portraitBox.getAttribute('open')) === null) await portraitBox.locator(':scope > summary').click();
      await miniBtn.click();
      await portraitPage.locator('#active-character-name').click();
      await portraitPage.locator('.home-continue').waitFor();
      const homeMiniOk = await portraitPage.evaluate(() => {
        const box = document.querySelector('.home-mini');
        const img = box?.querySelector('img');
        const canvas = box?.querySelector('canvas');
        const rect = box?.getBoundingClientRect();
        const pixels = canvas?.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data || [];
        return (
          !!box &&
          !img &&
          !!canvas &&
          Math.abs(rect.width - 78) <= 2 &&
          Math.abs(rect.height - 78) <= 2 &&
          Array.prototype.some.call(pixels, (v, i) => i % 4 === 3 && v > 0)
        );
      });
      record(
        'en Inicio, modo Mini pixel muestra la mini en Último personaje y entra en celular',
        (await layout(portraitPage)) && homeMiniOk,
      );
      await portraitPage.getByRole('button', { name: 'Gestionar fichas', exact: true }).click();
      await portraitPage.locator('#modal[open] .party-list .character-thumb.mini-face').first().waitFor();
      record(
        'en Gestionar fichas, modo Mini pixel muestra la mini',
        await portraitPage.locator('#modal[open] .party-list .character-thumb.mini-face').first().isVisible(),
      );
      await portraitPage.keyboard.press('Escape');
      await portraitPage.locator('#modal:not([open])').waitFor({ state: 'attached' });
    } finally {
      await portraitPage.context().close();
    }
  }

  const boardContext = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  try {
    const withPhoto = { ...lyra, portrait: { data: SAMPLE_PHOTO, position: 40 } };
    const tokenIds = ['t-foto', 't-sin-modo', 't-mini'];
    const partyPayload = {
      campaign: { id: 'mesa-retrato', name: 'Mesa Retrato', dm_id: 'dm', settings: {} },
      characters: [
        {
          id: 'pc-foto',
          owner_id: 'p1',
          name: lyra.name,
          updated_at: '1',
          data: { ...withPhoto, portraitMode: 'photo' },
        },
        { id: 'pc-sin-modo', owner_id: 'p2', name: lyra.name, updated_at: '2', data: withPhoto },
        {
          id: 'pc-mini',
          owner_id: 'p3',
          name: lyra.name,
          updated_at: '3',
          data: { ...withPhoto, portraitMode: 'mini' },
        },
      ],
      enemyNpcs: [],
      combatants: [],
      members: [],
      secrets: [],
      encounter: null,
    };
    const boardPayload = {
      board: { campaign_id: 'mesa-retrato', map_id: 'mesa-retrato' },
      maps: [{ id: 'mesa-retrato', name: 'Sala', grid: { cols: 16, rows: 10 }, fog: { on: false } }],
      tokens: [
        {
          id: 't-foto',
          map_id: 'mesa-retrato',
          kind: 'pc',
          character_id: 'pc-foto',
          name: lyra.name,
          x: 2,
          y: 3,
          size: 1,
        },
        {
          id: 't-sin-modo',
          map_id: 'mesa-retrato',
          kind: 'pc',
          character_id: 'pc-sin-modo',
          name: lyra.name,
          x: 5,
          y: 3,
          size: 1,
        },
        {
          id: 't-mini',
          map_id: 'mesa-retrato',
          kind: 'pc',
          character_id: 'pc-mini',
          name: lyra.name,
          x: 8,
          y: 3,
          size: 1,
        },
      ],
    };
    await boardContext.route('**/config.js', route =>
      route.fulfill({ contentType: 'application/javascript', body: 'window.CLOUD_CONFIG = {};' }),
    );
    await boardContext.route('**/cloud.js', route =>
      route.fulfill({
        contentType: 'application/javascript',
        body:
          fs.readFileSync(path.join(__dirname, '..', 'cloud.js'), 'utf8') +
          `
          Object.assign(Cloud, {
            enabled: true,
            user: async () => ({ id: 'dm' }),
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
    const boardPage = await boardContext.newPage();
    boardPage.on('pageerror', err => errors.push('Tablero retrato: ' + err.message));
    await boardPage.goto(base + 'board.html#mesa-retrato');
    await boardPage.waitForFunction(
      ids => Board._state().mapId === 'mesa-retrato' && ids.every(id => !!Board._tokenArt(id)?.hasSprite),
      tokenIds,
    );
    const boardCheck = await boardPage.evaluate(
      ({ ids, baseSheet }) =>
        new Promise(resolve =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              const expected = Miniatures.appearanceKey(Miniatures.initial(Rules.validate(baseSheet)));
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
                expected,
                painted,
                art: ids.map(id => Board._tokenArt(id)),
              });
            }),
          ),
        ),
      { ids: tokenIds, baseSheet: lyra },
    );
    check(
      'Tablero: las fichas con foto y sin mini personalizada dibujan siempre la mini pixel (en Foto, sin modo y en Mini pixel)',
      boardCheck.painted &&
        boardCheck.art.every(
          art => art && art.creature === null && art.figure === boardCheck.expected && art.hasSprite,
        ),
      JSON.stringify(boardCheck),
    );
  } finally {
    await boardContext.close();
  }
}

async function evidence(browser, base) {
  fs.mkdirSync(OUT, { recursive: true });
  const baseline = baselineFiles();
  const frames = [];
  const dismissNotice = page => page.evaluate(() => document.querySelector('[data-toast-close]')?.click());
  const shot = async (page, group, label) => {
    const n = String(frames.length + 1).padStart(2, '0');
    const file = path.join(OUT, n + '.png');
    const png = await page.screenshot({ path: file, animations: 'disabled' });
    frames.push({ group, label, png });
  };
  for (const i of [0, 2]) {
    const [size, viewport] = sizes[i];
    const before = await openSheet(browser, base, { data: lyra, viewport, baseline: baseline.files });
    const compare = 'Antes y después · ' + size;
    const classCompare = 'Clase · Antes y después · ' + size;
    const tableCompare = 'Mesa enlazada · Antes y después · ' + size;
    const onMain = 'Antes · main ' + baseline.revision.slice(0, 7);
    await visit(before, 'character', true);
    await shot(before, compare, onMain);
    await visit(before, 'class', true);
    await shot(before, classCompare, onMain);
    await visit(before, 'table', true);
    await mockTable(before);
    await joinTable(before, true);
    await dismissNotice(before);
    await shot(before, tableCompare, onMain);
    if (i === 0) {
      await action(before, 'table-answer').click();
      await physicalD20(before, '15');
      console.log(
        'Aviso después de Responder en main: ' +
          ((await action(before, 'table-answer').isVisible()) ? 'visible hasta el próximo redibujado' : 'cerrado'),
      );
    }
    await before.context().close();
    for (const [name, style] of styles) {
      const page = await openSheet(browser, base, { data: lyra, style, viewport });
      await visit(page, 'character');
      await shot(page, compare, 'Después · ' + name);
      for (const [route, label] of screens) {
        await visit(page, route);
        if (route === 'table') await mockTable(page);
        await shot(page, size + ' · ' + name, label);
        if (route === 'class') await shot(page, classCompare, 'Después · ' + name);
        if (route === 'character' && i === 2) {
          await page.locator('#sheet-mini').evaluate(el => el.scrollIntoView({ block: 'center' }));
          await shot(page, size + ' · ' + name, 'Personaje · Apariencia y trasfondo');
        }
        if (route === 'table') {
          await joinTable(page);
          await dismissNotice(page);
          await page.evaluate(() => scrollTo(0, 0));
          await shot(page, size + ' · ' + name, 'Mesa enlazada · Pedido del DM');
          await shot(page, tableCompare, 'Después · ' + name);
          if (i === 2) {
            await page.locator('.sheet-initiative').evaluate(el => el.scrollIntoView({ block: 'center' }));
            await shot(page, size + ' · ' + name, 'Mesa enlazada · Iniciativa y botín');
          }
          await visit(page, 'journal');
          await page.getByRole('button', { name: 'Sesiones', exact: true }).click();
          await shot(page, size + ' · ' + name, 'Diario · Registro de sesiones');
        }
      }
      const wizardPage = await openSheet(browser, base, { data: lyra, style, viewport });
      const group = 'Subida de nivel · ' + size + ' · ' + name;
      await startLevel(wizardPage);
      await shot(wizardPage, group, 'Qué ganás');
      await next(wizardPage);
      await shot(wizardPage, group, 'PG · Promedio');
      if (i === 0) {
        await level(wizardPage).locator('[data-lv=hpmethod][data-v=rolled]').click();
        await shot(wizardPage, group, 'PG · Tirada');
        await level(wizardPage).locator('[data-lv=hpmethod][data-v=fixed]').click();
      }
      await next(wizardPage);
      const host = level(wizardPage);
      if (i === 0) {
        await host.locator('[data-lv=asimode][data-v=feat]').click();
        await host.locator('[name=q]').fill('Alerta');
        await host.locator('[data-lv=feat][data-id=alert]').click();
        await shot(wizardPage, group, 'Dote · Alerta');
        await host.locator('[data-lv=asimode][data-v=scores]').click();
      }
      await host.locator('[name=a1]').selectOption('int');
      await host.locator('[name=a2]').selectOption('int');
      await shot(wizardPage, group, 'Mejora · Inteligencia 18');
      await next(wizardPage);
      await wizardSpells(wizardPage, true);
      await host.locator('.creator-body').evaluate(el => el.scrollTo(0, 0));
      await shot(wizardPage, group, 'Conjuros · Límite de preparados 6 → 8');
      await next(wizardPage);
      await shot(wizardPage, group, 'Revisión y confirmación');
      await wizardPage.context().close();
      if (i === 0) {
        const f = await openSheet(browser, base, { data: fighter, style, viewport });
        await startLevel(f);
        await next(f);
        await next(f);
        await level(f).locator('[data-lv=subclass][data-id=fighter-champion]').click();
        await shot(f, group, 'Subclase · Campeón');
        await f.context().close();
      }
      await page.context().close();
    }
  }
  const groups = new Map();
  for (const frame of frames) {
    if (!groups.has(frame.group)) groups.set(frame.group, []);
    groups.get(frame.group).push(frame);
  }
  const sheet = await browser.newPage({ viewport: { width: 2200, height: 900 } });
  const figures = [...groups]
    .map(
      ([title, items]) =>
        '<section><h2>' +
        title +
        '</h2><div class="row ' +
        (title.includes('Celular') ? 'phones' : '') +
        '">' +
        items
          .map(
            item =>
              '<figure><figcaption>' +
              item.label +
              '</figcaption><img alt="" src="data:image/png;base64,' +
              item.png.toString('base64') +
              '"></figure>',
          )
          .join('') +
        '</div></section>',
    )
    .join('');
  await sheet.setContent(
    '<!doctype html><html lang="es-AR"><style>' +
      'body{margin:28px;background:#0a1317;color:#efeadb;font:19px system-ui}h1{font:650 42px Georgia;margin:0}h2{font:650 29px Georgia;margin:26px 0 12px}' +
      '.row{display:grid;gap:14px;grid-template-columns:repeat(3,minmax(0,1fr));align-items:start}.phones{grid-template-columns:repeat(5,minmax(0,1fr))}' +
      'figure{margin:0}figcaption{color:#c2d2d5;margin-bottom:5px}img{display:block;width:100%;border:1px solid #34474e;box-sizing:border-box}</style>' +
      '<h1>Ficha de personaje · Parte 3</h1>' +
      figures,
  );
  await sheet.screenshot({ path: path.join(OUT, 'sheet-part3.png'), fullPage: true });
  await sheet.close();
  console.log(frames.length + ' capturas · ' + path.join(OUT, 'sheet-part3.png'));
}

async function main() {
  const { chromium } = require('playwright');
  const server = await serve();
  const browser = await chromium.launch();
  try {
    const base = 'http://127.0.0.1:' + server.address().port + '/';
    if (process.argv.includes('--check')) {
      const errors = [];
      let passed = 0,
        failed = 0;
      await regressions(
        browser,
        base,
        (name, ok, detail) => {
          console.log((ok ? 'ok   ' : 'FALLA ') + name + (detail && !ok ? ' — ' + detail : ''));
          if (ok) passed++;
          else failed++;
        },
        errors,
      );
      console.log(passed + ' de ' + (passed + failed) + ' recorridos bien.');
      if (errors.length) console.error(errors.join('\n'));
      if (failed || errors.length) process.exitCode = 1;
    } else await evidence(browser, base);
  } finally {
    await browser.close();
    server.close();
  }
}

module.exports = { regressions };
if (require.main === module) main();
