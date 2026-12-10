/* Pantalla del DM: crea la mesa, sigue a la party en vivo y envía órdenes que cada ficha aplica. */
'use strict';
const PV = PartyView,
  esc = PV.esc;
const $ = s => document.querySelector(s);
const CONDITIONS = [
  'Derribado',
  'Asustado',
  'Hechizado',
  'Envenenado',
  'Incapacitado',
  'Inconsciente',
  'Agarrado',
  'Restringido',
  'Cegado',
  'Ensordecido',
  'Paralizado',
  'Aturdido',
  'Invisible',
  'Petrificado',
];
let current = null, // id de la mesa abierta
  party = null,
  feed = [],
  error = '',
  unsubscribe = null,
  online = [],
  toastTimer;
const dmTabId = 'dm-' + (globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2));
const claimedSaves = new Set();
const saveChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('dnd-dm-autosave') : null;
saveChannel?.addEventListener('message', e => {
  if (e.data?.type === 'claim' && e.data.key) claimedSaves.add(e.data.key);
});

// ---------- Utilidades de interfaz ----------
function toast(msg) {
  const el = $('#toast');
  clearTimeout(toastTimer);
  UIDialog.notify(el, msg);
  el.hidden = false;
  el.classList.add('visible');
  toastTimer = setTimeout(() => {
    el.classList.remove('visible');
    el.hidden = true;
  }, 4200);
}
const field = (label, name, value = '', type = 'text', extra = '', styled = false) =>
  `<label class="${styled ? 'ui-field' : 'field'}">${label}<input ${styled ? 'class="ui-control"' : ''}name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const restField = (label, name, value, type, extra) => field(label, name, value, type, extra, true);
const select = (label, name, options, value = '') =>
  `<label class="field">${label}<select name="${name}">${options.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const button = (label, action, classes = 'secondary', data = '') =>
  `<button type="button" class="button ${classes}" data-action="${action}" ${data}>${label}</button>`;
function modal(title, html, submit, saveLabel = 'Enviar', options) {
  return UIDialog.show(title, html, submit, saveLabel, options);
}
function int(fd, key, min, max, def) {
  const raw = fd.get(key);
  if ((raw === null || raw === '') && def !== undefined) return def;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) throw Error(`Revisá «${key}»: usá un entero entre ${min} y ${max}.`);
  return n;
}
const d20 = () => {
  const a = new Uint32Array(1);
  let x;
  do x = crypto.getRandomValues(a)[0];
  while (x >= 4294967280);
  return (x % 20) + 1;
};
const sign = n => (n >= 0 ? '+' : '') + n;

// ---------- Ajustes de la mesa ----------
function settingsFields(st = Cloud.cleanSettings({})) {
  return `<fieldset class="campaign-sources"><legend>Libros habilitados para crear y subir personajes</legend><div class="source-grid">${Campaign.availableSources()
    .map(
      ([id, n]) =>
        `<label class="check rest-check"><input class="ui-check" type="checkbox" name="source" value="${id}" ${st.sources.includes(id) ? 'checked' : ''} ${id === 'PHB' ? 'disabled' : ''}>${esc(n)}</label>`,
    )
    .join(
      '',
    )}</div><p class="small">El Manual del Jugador siempre queda habilitado. Los jugadores ven razas, trasfondos y opciones de estos libros.</p></fieldset><fieldset class="campaign-sources"><legend>Características al crear personajes</legend><div class="source-grid">${[
    ['manual', 'Escribir las puntuaciones'],
    ['array', 'Repartir valores fijos'],
    ['pointbuy', 'Compra de puntos'],
    ['roll', 'Tirar 4d6 (descartando el menor)'],
  ]
    .map(
      ([id, n]) =>
        `<label class="check rest-check"><input class="ui-check" type="checkbox" name="abilityMethod" value="${id}" ${st.abilities.methods.includes(id) ? 'checked' : ''}>${n}</label>`,
    )
    .join(
      '',
    )}</div><div class="form-grid">${restField('Valores fijos para repartir', 'abilityArray', st.abilities.array.join(', '), 'text', 'maxlength="40" placeholder="15, 14, 13, 12, 10, 8"')}${restField('Puntos para comprar', 'abilityPoints', st.abilities.points, 'number', 'min="1" max="60" required')}${restField('Mínimo por puntuación al tirar (0 = sin mínimo)', 'abilityRollMin', st.abilities.rollMin, 'number', 'min="0" max="18" required')}</div><p class="small">Si una tirada queda por debajo del mínimo, cuenta como el mínimo. Sin ningún método marcado se permiten todos.</p></fieldset><div class="form-grid">${restField('Nivel inicial de los personajes', 'startLevel', st.startLevel, 'number', 'min="1" max="20" required')}</div><label class="ui-field">Reglas de la casa (opcional)<textarea class="ui-control" name="rules" maxlength="2000" placeholder="Puntos de golpe máximos en nivel 1, sin dotes, compra de puntos…">${esc(st.rules)}</textarea></label><label class="check rest-check"><input class="ui-check" type="checkbox" name="showEnemyAC" ${st.showEnemyAC ? 'checked' : ''}>Mostrar la CA enemiga en los resultados de ataque</label>`;
}
const readSettings = fd => ({
  sources: ['PHB', ...fd.getAll('source')],
  startLevel: Number(fd.get('startLevel')),
  rules: String(fd.get('rules') || '').trim(),
  abilities: readAbilityRules(fd),
  showEnemyAC: fd.has('showEnemyAC'),
});
function readAbilityRules(fd) {
  const array = String(fd.get('abilityArray') || '')
    .split(/[^0-9]+/)
    .filter(Boolean)
    .map(Number);
  if (array.length !== 6 || array.some(v => v < 3 || v > 20))
    throw Error('Los valores fijos son seis números entre 3 y 20, por ejemplo 15, 14, 13, 12, 10, 8.');
  return {
    methods: fd.getAll('abilityMethod'),
    array,
    points: Number(fd.get('abilityPoints')),
    rollMin: Number(fd.get('abilityRollMin')),
  };
}
function settingsSummary(st) {
  const books =
    st.sources.length === Object.keys(CampaignData.sources).length ? 'todos los libros' : st.sources.join(', ');
  return `Libros: ${esc(books)} · Nivel inicial ${st.startLevel}${st.rules ? ' · Reglas de la casa' : ''}`;
}

// ---------- Iniciativa: encuentro compartido en la base (migración 004) ----------
// Vista del encuentro con los datos secretos de cada criatura (solo el DM los recibe).
function tracker() {
  const sec = new Map((party?.secrets || []).map(x => [x.combatant_id, x]));
  const enc = party?.encounter;
  const entries = Cloud.order(party?.combatants || [], enc?.active).map(c => {
    const x = sec.get(c.id) || {};
    const enemyRow = c.character_id ? party?.enemyNpcs?.find(r => r.id === c.character_id) : null;
    return {
      id: c.id,
      kind: c.kind,
      characterId: c.character_id,
      monsterId: x.monster_id || enemyRow?.data?.combatSheet?.monsterId || null,
      name: c.name,
      init: c.init,
      dex: c.tiebreak,
      hp: c.kind === 'monster' ? (x.hp ?? null) : null,
      max: x.max_hp ?? null,
      ac: x.ac ?? null,
      saves: x.saves || {},
      damageTraits: x.damage_traits,
      state: x.state || null,
      boardOnly: c.board_only === true,
      hidden: c.hidden,
      status: c.status,
      conditions: c.conditions || [],
    };
  });
  return {
    entries,
    turn: enc?.active ? entries.findIndex(e => e.id === enc.current_id) : -1,
    round: enc?.active ? enc.round : 0,
    mode: enc?.initiative_mode || 'individual',
  };
}
// Cambios del encuentro: se guardan en la base y se recarga la mesa.
async function encounterChange(fn, { sync = true } = {}) {
  await fn();
  // Los jugadores no reciben cambios de filas que dejan de ver (criaturas ocultas): este aviso los hace recargar.
  if (sync) Cloud.post(current, 'encounter-sync', {}).catch(() => {});
  await refresh({ events: false });
  globalThis.Board?.onParty('combatants');
}
const notesKey = () => 'dnd-dm-notes-' + current;

// ---------- Datos ----------
const characterById = id => party?.characters.find(c => c.id === id) || party?.enemyNpcs?.find(c => c.id === id);
const summaries = options => (party?.characters || []).map(c => ({ row: c, x: PV.summarize(c.data, options) }));
async function send(kind, payload, target = null, visibility = 'all') {
  const boardOnly = kind === 'roll' && payload.boardOnly === true;
  const ev = await Cloud.post(current, kind, payload, { target, visibility });
  if (!boardOnly) feed = [ev, ...feed.filter(x => x.id !== ev.id)];
  globalThis.Board?.onRoll(
    ev,
    feed.find(r => r.id === ev.payload?.requestId),
  );
  if (!boardOnly) draw();
  return ev;
}

async function open(id) {
  if (current !== id && $('#modal').open) $('#modal').close();
  partyRefresher.cancel();
  current = id;
  party = null;
  feed = [];
  error = '';
  localStorage.setItem('dnd-dm-last', id);
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  draw();
  unsubscribe?.();
  try {
    const me = await Cloud.user();
    const [data, events] = await Promise.all([Cloud.party(id), Cloud.events(id, 100)]);
    if (id !== current) return;
    if (data.campaign.dm_id !== me.id) throw Error('Esta mesa la dirige otra cuenta.');
    [party, feed] = [data, events];
    if (!Homebrew.state.loaded) Homebrew.load();
    Cloud.rememberDmTable(party.campaign);
    const stop = await Cloud.subscribe(
      id,
      (table, payload) => {
        if (id === current) return onChange(table, payload);
      },
      { role: 'dm' },
      { stamp: () => ({ party, feed }) },
    );
    if (id !== current) return stop();
    unsubscribe = stop;
    syncPrepared();
    refreshEnemyDamage();
    cleanupOrphanTempSheets(id);
  } catch (e) {
    if (id !== current) return;
    error = e.message;
  }
  draw();
}
function syncPrepared() {
  if (party && typeof Encounters !== 'undefined') return Encounters.sync(current);
}
const partyRefresher = PV.coalesceRefresh
  ? PV.coalesceRefresh(runRefresh, 1500)
  : { now: runRefresh, schedule: runRefresh, cancel() {} };
async function runRefresh({ events = true } = {}) {
  const id = current;
  if (!id) return;
  try {
    const [nextParty, nextFeed] = events
      ? await Promise.all([Cloud.party(id), Cloud.events(id, 100)])
      : [await Cloud.party(id), null];
    if (id !== current) return;
    party = nextParty;
    if (events) {
      feed = nextFeed;
      DmInitiative.onFeed(feed);
    }
    error = '';
  } catch (e) {
    if (id !== current) return;
    error = e.message;
  }
  draw();
}
function refresh(opts) {
  return partyRefresher.now({ events: opts?.events !== false });
}
function scheduleRefresh(opts) {
  return partyRefresher.schedule({ events: Boolean(opts?.events) });
}
let orphanCleanupJob = Promise.resolve();
function cleanupOrphanTempSheets(tableId) {
  orphanCleanupJob = orphanCleanupJob
    .catch(() => {})
    .then(async () => {
      if (tableId !== current || !party?.viewerIsDM) return;
      const inUse = new Set((party.combatants || []).map(c => c.character_id).filter(Boolean));
      const orphans = (party.enemyNpcs || []).filter(row => FriendlyNPC.isTempCombatSheet(row) && !inUse.has(row.id));
      if (!orphans.length) return;
      for (const row of orphans) {
        if (tableId !== current) return;
        await Cloud.removeCharacter(row.id);
        party.enemyNpcs = (party.enemyNpcs || []).filter(c => c.id !== row.id);
      }
      if (tableId === current) {
        draw();
        globalThis.Board?.onParty('characters');
      }
    })
    .catch(() => {});
  return orphanCleanupJob;
}
async function removeCombatantEntry(entryId) {
  const entry = tracker().entries.find(x => x.id === entryId);
  const row = entry?.characterId ? characterById(entry.characterId) : null;
  const tempSheetId = row && FriendlyNPC.isTempCombatSheet(row) ? row.id : null;
  if (tempSheetId) {
    const panel = $('#dm-ally-control');
    const frame = panel?.querySelector('iframe');
    if (frame?.dataset.ally === tempSheetId) {
      frame.dataset.ally = '';
      frame.src = 'about:blank';
      if (panel.open) panel.close();
    }
  }
  await Cloud.removeCombatant(entryId);
  if (tempSheetId) await Cloud.removeCharacter(tempSheetId);
}
const promoting = new Set();
async function promoteMonsterToSheet(entryId) {
  if (!current || !party || promoting.has(entryId)) return;
  promoting.add(entryId);
  try {
    const tableId = current;
    const oldCombatant = (party.combatants || []).find(c => c.id === entryId);
    if (!oldCombatant || oldCombatant.kind !== 'monster' || oldCombatant.character_id)
      throw Error('Esa criatura ya tiene ficha o no se puede convertir.');
    const oldSecret = (party.secrets || []).find(s => s.combatant_id === entryId);
    await MonsterUI.load();
    await OfficialContent.ready();
    if (tableId !== current) throw Error('Volvé a abrir la mesa de esta criatura.');
    const m = (oldSecret?.monster_id && MonsterUI.byId(oldSecret.monster_id)) || MonsterUI.byName(oldCombatant.name);
    if (!m || typeof BestiaryBlocks === 'undefined' || !BestiaryBlocks.qualifies(m))
      throw Error('Esta criatura no tiene conjuros ni acciones de área.');
    const creature = BestiaryBlocks.toCreature(m);
    const maxHp = Math.min(2000, Math.max(1, oldSecret?.max_hp ?? m.hp));
    const curHp = Math.min(maxHp, Math.max(0, oldSecret?.hp ?? maxHp));
    const sheet = HomebrewEnemyUI.sheetFor(creature, party.campaign, {
      name: oldCombatant.name.slice(0, 100),
      hp: maxHp,
      combatSheet: { temp: true, monsterId: m.id },
    });
    sheet.hp = curHp;
    sheet.conditions = [...(oldCombatant.conditions || [])];
    Rules.validate(sheet);
    await encounterChange(async () => {
      const row = await HomebrewEnemyUI.createSheet(party.campaign, sheet);
      let movedTokens = false;
      try {
        await Cloud.addEnemyNpcToInitiative(row.id, oldCombatant.init ?? null, Boolean(oldCombatant.hidden));
        await Cloud.updateCombatant(row.id, {
          tiebreak: oldCombatant.tiebreak ?? 0,
          conditions: oldCombatant.conditions || [],
          ...(oldCombatant.turn_priority != null ? { turn_priority: oldCombatant.turn_priority } : {}),
          ...(oldCombatant.round_priority != null ? { round_priority: oldCombatant.round_priority } : {}),
          ...(oldCombatant.board_only ? { board_only: true } : {}),
          ...(oldCombatant.created_at ? { created_at: oldCombatant.created_at } : {}),
        });
        let board = null;
        try {
          board = await Cloud.board(tableId);
        } catch {}
        const appearance = typeof BoardCore !== 'undefined' ? BoardCore.blockTokenAppearance(sheet.block) : {};
        for (const t of board?.tokens || []) {
          if (t.combatant_id !== oldCombatant.id) continue;
          await Cloud.updateToken(t.id, {
            combatant_id: row.id,
            character_id: row.id,
            ...(!t.creature_model && appearance.creature_model
              ? { creature_model: appearance.creature_model, model_form: appearance.model_form }
              : {}),
          });
          movedTokens = true;
        }
        if (party.encounter?.current_id === oldCombatant.id) {
          await Cloud.updateEncounter(tableId, { current_id: row.id });
        }
        await Cloud.removeCombatant(oldCombatant.id);
      } catch (err) {
        if (!movedTokens) await Cloud.removeCharacter(row.id).catch(() => {});
        throw err;
      }
    });
    toast('Ficha creada para ' + oldCombatant.name + '.');
  } finally {
    promoting.delete(entryId);
  }
}
let enemyDamageJob = Promise.resolve();
function refreshEnemyDamage() {
  const id = current;
  enemyDamageJob = enemyDamageJob
    .catch(() => {})
    .then(async () => {
      if (id !== current || !party?.viewerIsDM) return;
      const loaded = $('#dm-ally-control iframe')?.dataset.ally;
      const ids = (party.enemyNpcs || []).map(row => row.id).filter(npc => npc !== loaded);
      if ((await Cloud.applyUnloadedEnemyDamage(id, ids)) && id === current) await refresh();
    })
    .catch(err => toast(err.message));
  return enemyDamageJob;
}
function onChange(table, payload) {
  if (table === 'resync') {
    return current
      ? Promise.all([
          refresh({ events: true }).then(() => {
            globalThis.Board?.onParty('resync');
            return refreshEnemyDamage();
          }),
          syncPrepared(),
        ])
      : Promise.resolve();
  }
  if (table === 'presence') {
    online = payload;
    draw();
    return;
  }
  if (table === 'events') {
    if (payload?.eventType === 'INSERT') {
      const ev = payload.new;
      if (ev?.kind === 'roll' && ev.payload?.boardOnly === true) {
        globalThis.Board?.onRoll(ev);
        return;
      }
      const applied = PV.applyEventChange(feed, payload, 200);
      if (!applied.ok) return scheduleRefresh({ events: true });
      feed = applied.feed;
      globalThis.Board?.onRoll(
        ev,
        feed.find(r => r.id === ev.payload?.requestId),
      );
      if (ev.kind === 'damage' && party?.enemyNpcs?.some(row => row.id === ev.target_character)) refreshEnemyDamage();
      // Las respuestas de iniciativa completan el orden automáticamente.
      if (ev.kind === 'roll-response') {
        const req = feed.find(x => x.id === ev.payload.requestId);
        if (req?.payload.type === 'initiative' && !req.payload.groupInitiative) {
          const e = tracker().entries.find(x => x.characterId === ev.payload.characterId);
          if (e)
            Cloud.updateCombatant(e.id, { init: ev.payload.total })
              .then(() => {
                const row = party?.combatants?.find(c => c.id === e.id);
                if (row) {
                  row.init = ev.payload.total;
                  draw();
                  globalThis.Board?.onParty('combatants');
                }
              })
              .catch(err => toast(err.message));
        }
        DmInitiative.onFeed(feed);
        toast(`${ev.payload.character}: ${ev.payload.label} ${ev.payload.total}`);
      } else if (applied.inserted) {
        if (ev.kind === 'creature-save' && pendingSaves().some(x => x.ev.id === ev.id))
          void handleCreatureSave(ev).catch(err => toast(err.message));
        if (ev.kind === 'spell-zone-trigger' && pendingZoneTriggers().includes(ev))
          toast('Zona pendiente: ' + ev.payload.spell);
        if (ev.kind === 'roll-request' && waitingForRoll(ev).length) toast('Tirada pendiente: ' + ev.payload.label);
      }
      draw();
      return;
    }
    const applied = PV.applyEventChange(feed, payload, 200);
    if (applied.ok) {
      feed = applied.feed;
      draw();
      return;
    }
    return scheduleRefresh({ events: true });
  }
  if (table === 'loot' && TableExtras.deferLootRefresh(current)) return;
  if (PV.applyPartyChange?.(party, table, payload)) {
    draw();
    globalThis.Board?.onParty(table, payload);
    return;
  }
  return scheduleRefresh({ events: false }).then(() => {
    if (current) globalThis.Board?.onParty(table);
  });
}

// ---------- Vistas ----------
const dmTopbar = $('.dm-workspace > .topbar');
const dmSaveStatus = $('#save-status');
function draw() {
  const main = $('#main');
  const libraryView = new URLSearchParams(location.search).get('vista') === 'biblioteca';
  const inTable = Boolean(Cloud.enabled && current && party && !libraryView);
  main.classList.toggle('dm-table', inTable);
  dmTopbar.hidden = inTable;
  if (!inTable && !dmTopbar.contains(dmSaveStatus)) {
    dmSaveStatus.textContent = '';
    dmTopbar.querySelector('.top-actions').append(dmSaveStatus);
  }
  $('#breadcrumb').textContent = party?.campaign.name || (libraryView ? 'Biblioteca' : 'Mis mesas');
  document.title = (party ? party.campaign.name + ' · ' : '') + 'Pantalla del DM';
  if (!Cloud.enabled) {
    $('#main').innerHTML =
      `<section class="card"><h1>Mesa compartida no configurada</h1><p>Para usar la pantalla del DM, quien publica la aplicación tiene que completar <code>config.js</code> con un proyecto de Supabase. Los pasos están en el README, sección «Mesa compartida».</p></section>${typeof EncounterGeneratorUI !== 'undefined' ? EncounterGeneratorUI.card() : ''}`;
    return;
  }
  if (libraryView && (!current || party) && typeof LibraryUI !== 'undefined') {
    if (!main.querySelector('.rest-library-view'))
      main.innerHTML = '<div class="dm-wrap rest-library-view" data-dm-slot="library"></div>';
    return dmSlot('library', LibraryUI.card({ workspace: true }));
  }
  if (!current) return drawHome();
  if (!party)
    return ($('#main').innerHTML =
      `<section class="card"><p>${error ? esc(error) : 'Cargando la mesa…'}</p>${error ? button('Volver a mis mesas', 'home') : ''}</section>`);

  const settings = Cloud.cleanSettings(party.campaign.settings);
  Cloud.rememberDmTableSummary(current, {
    players: (party.members || []).filter(row => row.role === 'player').length,
    lastSession: settings.session?.start || settings.log.at(-1)?.start || null,
    sources: settings.sources,
  });
  if (main.firstElementChild?.dataset.dmTable !== current) {
    main.innerHTML = `<div class="dm-wrap" data-dm-table="${esc(current)}" data-dm-slot="header"></div>
      <div class="dm-tabs"><div class="dm-wrap ui-tabs" role="tablist" aria-label="Pantalla del DM">${dmTabs
        .map(
          ([id, label]) =>
            `<button type="button" class="ui-tab" role="tab" id="dm-tab-${id}" aria-controls="dm-panel-${id}">${label}${id === 'session' ? '<span class="dm-count" role="img" hidden></span>' : ''}</button>`,
        )
        .join('')}</div></div>
      <div class="dm-wrap" data-dm-slot="error"></div>
      <section class="dm-wrap dm-panel" id="dm-panel-session" role="tabpanel" aria-labelledby="dm-tab-session" tabindex="0"><div class="dm-session-grid">
        <div class="dm-party" data-dm-slot="party"></div><div class="dm-combat"><div data-dm-slot="saves"></div><div data-dm-slot="initiative"></div></div><div class="dm-feed" data-dm-slot="feed"></div>
      </div></section>
      <section class="dm-wrap dm-panel" id="dm-panel-prepare" role="tabpanel" aria-labelledby="dm-tab-prepare" tabindex="0"><div class="dm-work-grid">
        <div><div data-dm-slot="encounters"></div><div data-dm-slot="generator"></div></div>
        <div><div data-dm-slot="allies"></div><div data-dm-slot="enemies"></div><div data-dm-slot="shops"></div><div data-dm-slot="tools"></div></div>
      </div></section>
      <section class="dm-wrap dm-panel" id="dm-panel-campaign" role="tabpanel" aria-labelledby="dm-tab-campaign" tabindex="0"><div class="dm-work-grid">
        <div><div data-dm-slot="session"></div><div data-dm-slot="notes"></div><div data-dm-slot="chronicle"></div></div>
        <div><div data-dm-slot="library"></div><div data-dm-slot="extras"></div></div>
      </div></section>`;
    notesOpen = false;
    selectDmTab(localStorage.getItem(dmTabKey()));
  }
  const roster = summaries({ includeResources: true });
  const allies = roster.filter(({ row }) => FriendlyNPC.ownedByDM(row, party.campaign));
  const list = roster.filter(({ row }) => !FriendlyNPC.ownedByDM(row, party.campaign));
  const t = tracker();
  const saves = pendingSaves(t.entries);
  const zones = pendingZoneTriggers();
  const requests = new Map(feed.filter(e => e.kind === 'roll-request').map(e => [e.id, waitingForRoll(e)]));
  const count =
    saves.reduce((sum, item) => sum + item.targets.length, zones.length) +
    [...requests.values()].filter(rows => rows.length).length;
  const badge = $('#dm-tab-session .dm-count');
  if (badge.textContent !== String(count)) badge.textContent = count;
  badge.setAttribute('aria-label', `${count} pendiente${count === 1 ? '' : 's'}`);
  badge.hidden = !count;
  dmSlot('header', dmHeader(list.length));
  const statusLine = $('.dm-save-status');
  if (!statusLine.contains(dmSaveStatus)) statusLine.append(dmSaveStatus);
  const status = error ? 'Sin sincronizar' : 'Mesa sincronizada';
  if (dmSaveStatus.textContent !== status) dmSaveStatus.textContent = status;
  dmSlot('error', error ? `<div class="banner"><p>${esc(error)}</p>${button('Reintentar', 'refresh')}</div>` : '');
  dmSlot('party', partyRows(list));
  dmSlot('saves', savesCard({ list: saves, zones, entries: t.entries }));
  dmSlot('initiative', initiativeCard(t));
  dmSlot('feed', feedCard(requests));
  dmSlot('encounters', typeof Encounters !== 'undefined' ? Encounters.card() : '');
  dmSlot(
    'generator',
    typeof EncounterGeneratorUI !== 'undefined' ? EncounterGeneratorUI.card({ workspace: true }) : '',
  );
  dmSlot('allies', DmFriendlyUI.card(allies, t.entries));
  dmSlot(
    'enemies',
    DmFriendlyUI.card(
      (party.enemyNpcs || [])
        .filter(row => !FriendlyNPC.isTempCombatSheet(row))
        .map(row => ({ row, x: PV.summarize(row.data) })),
      t.entries,
      true,
    ),
  );
  dmSlot('shops', typeof ShopsUI !== 'undefined' ? ShopsUI.card() : '');
  dmSlot('tools', typeof DmTools !== 'undefined' ? DmTools.tools() : '');
  dmSlot('session', typeof Sessions !== 'undefined' ? Sessions.card() : '');
  dmSlot('notes', dmNotes());
  dmSlot('chronicle', typeof DmTools !== 'undefined' ? DmTools.chronicle() : '');
  dmSlot('library', typeof LibraryUI !== 'undefined' ? LibraryUI.card() : '');
  dmSlot('extras', TableExtras.dmHtml(party));
  if (typeof EncounterGeneratorUI !== 'undefined' && !$('#dm-panel-prepare').hidden) EncounterGeneratorUI.mount();
  globalThis.Board?.refresh(party);
}

const dmTabs = [
  ['session', 'En sesión'],
  ['prepare', 'Preparar'],
  ['campaign', 'Campaña'],
];
const dmTabKey = () => 'dnd-dm-tab-' + current;
let notesOpen = false;
const dmMarkup = new WeakMap();
function dmSlot(name, markup) {
  const el = $(`[data-dm-slot="${name}"]`);
  if (dmMarkup.get(el) === markup) return;
  if (name === 'notes' && $('#dm-notes')) return;
  const active = document.activeElement;
  const wasFocused = el.contains(active);
  const data = Object.entries(active?.dataset || {}).filter(([key]) => key !== 'on');
  const selector = active?.id
    ? '#' + CSS.escape(active.id)
    : data
        .map(([key, value]) => `[data-${key.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${CSS.escape(value)}"]`)
        .join('');
  const popover = el.querySelector(':popover-open');
  const triggerId = popover && dmPopoverTrigger(popover)?.id;
  el.innerHTML = markup;
  dmMarkup.set(el, markup);
  if (wasFocused)
    (
      (triggerId && document.getElementById(triggerId)) ||
      (selector && el.querySelector(selector)) ||
      $('.dm-tabs [aria-selected="true"]')
    )?.focus({ preventScroll: true });
}

function selectDmTab(id, focus = false) {
  const selected = dmTabs.some(([key]) => key === id) ? id : 'session';
  const strip = $('.dm-tabs');
  const scrolled = focus && strip.getBoundingClientRect().top <= 0;
  for (const [key] of dmTabs) {
    const tab = document.getElementById('dm-tab-' + key);
    const on = key === selected;
    tab.setAttribute('aria-selected', on);
    tab.tabIndex = on ? 0 : -1;
    document.getElementById('dm-panel-' + key).hidden = !on;
    if (on && focus) tab.focus({ preventScroll: true });
  }
  if (focus) localStorage.setItem(dmTabKey(), selected);
  if (scrolled) scrollTo(0, scrollY + strip.previousElementSibling.getBoundingClientRect().bottom);
  if (selected === 'prepare' && typeof EncounterGeneratorUI !== 'undefined') EncounterGeneratorUI.mount?.();
}

const dmButton = (label, action, kind = 'secondary', data = '', icon = '') =>
  `<button type="button" class="ui-button ui-${kind}" data-action="${action}" ${data}>${icon ? UIIcons.html(icon) : ''}${label}</button>`;
const dmActions = content => `<div class="dm-actions">${content}</div>`;
const dmMeta = label => `<small class="dm-meta">${esc(label)}</small>`;
function dmSection(title, body = '', { actions = '', meta = '', classes = '' } = {}) {
  return `<section class="ui-section dm-section ${classes}${body ? '' : ' dm-slim'}"><div class="dm-section-head"><div class="dm-heading-meta"><h2 class="ui-heading">${esc(title)}</h2>${meta}</div>${actions ? dmActions(actions) : ''}</div>${body}</section>`;
}
function dmPopover(id, label, icon, body, { text = '', data = '' } = {}) {
  return `<button type="button" id="${id}-trigger" class="ui-button ui-quiet${text ? '' : ' ui-icon-button'}" data-dm-popover aria-controls="${id}" aria-expanded="false" aria-label="${esc(label)}" ${data}>${text}${UIIcons.html(icon)}</button><div class="ui-card dm-popover" id="${id}" tabindex="-1" popover>${body}</div>`;
}
const dmHelp = (id, label, copy) =>
  dmPopover('dm-help-' + id, label, 'help', `<p class="dm-help-copy">${esc(copy)}</p>`);
const dmMenu = content => `<div class="dm-menu-grid">${content}</div>`;
const dmDot = (on, label) =>
  `<span class="dm-dot${on ? ' dm-dot-on' : ''}" aria-hidden="true"></span>${label ? `<span class="visually-hidden">${on ? 'En línea' : 'Sin conexión'}: </span>` : ''}`;

function dmHeader(size) {
  const { code, name, id } = party.campaign;
  const mobile =
    navigator.userAgentData?.mobile ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const playerScreen = mobile
    ? ''
    : `<a class="ui-button ui-quiet player-screen-link" href="./board.html?players=1#${encodeURIComponent(current)}" target="_blank" rel="noopener">${UIIcons.html('tv')}Pantalla para jugadores</a>`;
  const menu = dmMenu(
    dmButton('Mensaje a todos', 'message', 'quiet', '', 'mail') +
      dmButton('Descanso corto', 'rest-short', 'quiet', '', 'moon') +
      dmButton('Descanso largo', 'rest-long', 'quiet', '', 'moon') +
      playerScreen +
      '<hr class="ui-divider">' +
      dmButton('Ajustes de la mesa', 'settings', 'quiet', '', 'gear') +
      UIStyle.field() +
      RollDice.diceModeField() +
      dmButton('Exportar campaña', 'export-campaign', 'quiet', '', 'props') +
      dmButton('Mis mesas', 'home', 'quiet', '', 'back') +
      `<a class="ui-button ui-quiet" href="./app.html">${UIIcons.html('journal')}Fichas</a>` +
      `<a class="ui-button ui-quiet" href="./compendium.html">${UIIcons.html('library')}Catálogo</a>` +
      '<hr class="ui-divider">' +
      dmButton('Eliminar mesa', 'delete-table', 'danger', `data-id="${esc(id)}" data-name="${esc(name)}"`),
  );
  return `<header class="dm-masthead"><div><p class="eyebrow">${UIIcons.html('table')} Pantalla del DM</p><h1>${esc(name)}</h1><p class="dm-meta">${dmDot(true)}Mesa en vivo · ${size} ficha${size === 1 ? '' : 's'}</p><div class="dm-save-status"></div></div>
    <div class="dm-actions dm-mast-actions"><div class="ui-surface dm-code-chip"><small>Código</small><b>${esc(code)}</b>${dmButton('Copiar', 'copy-code', 'quiet', `data-code="${esc(code)}" aria-label="Copiar código de la mesa"`)}</div>
    ${dmButton('Tablero', 'board-open', 'secondary', '', 'walls')}${dmButton('Pedir tirada', 'request', 'primary', 'aria-label="Pedir tirada a todos"', 'dice')}
    <div class="dm-mast-menu">${Sound.toggleHTML('ui-button ui-quiet ui-icon-button')}${dmPopover('dm-table-menu', 'Más', 'chevron', menu, { text: 'Más' })}</div></div></header>`;
}

function partyRows(list) {
  if (!list.length) {
    const code = esc(party.campaign.code);
    return dmSection(
      'Esperando a la party',
      `<div class="dm-empty-party"><p>Cada jugador abre su ficha, entra en <b>Mesa</b> y escribe el código <b class="dm-invite-code">${code}</b>.</p>${dmButton('Copiar código', 'copy-code', 'secondary', `data-code="${code}"`)}</div>`,
    );
  }
  const connected = new Set(online.map(p => p.characterId));
  const rows = list.map(({ row, x }) => {
    const owner = party.members.find(m => m.user_id === row.owner_id)?.display_name;
    return partyRow(row, x, owner, connected.has(row.id));
  });
  return dmSection(
    'La party',
    `<div class="ui-action-head dm-roster" aria-hidden="true"><span>Personaje</span><span>PG</span><span>CA</span><span>Estados</span><span>Acciones</span></div><ul class="ui-action-list dm-roster">${rows.join('')}</ul>`,
    {
      meta: dmMeta(list.filter(({ row }) => connected.has(row.id)).length + ' en línea'),
    },
  );
}

function partyRow(row, x, owner, connected) {
  const id = esc(row.id);
  const data = `data-id="${id}"`;
  const name = esc(x.name);
  const chips = x.broken
    ? []
    : [
        x.friendlyNpc ? 'PNJ aliado' : '',
        x.onTurn ? 'En turno' : '',
        x.exhaustion ? 'Agotamiento ' + x.exhaustion : '',
        ...x.conditions,
        x.concentration ? 'Concentración: ' + x.concentration : '',
        ...(x.effects || []),
        ...(x.bonusDice || []).map(b => '+' + b),
      ].filter(Boolean);
  const hp = x.broken
    ? '—'
    : `<div class="ui-hp dm-pg"><span><b${x.hp === 0 ? ' class="dm-bad"' : ''}>${x.hp ?? '—'}</b><small> / ${x.maxHP} PG</small></span>${x.hp == null ? '' : `<meter class="ui-hp-bar" min="0" max="${x.maxHP}" value="${x.hp}" aria-label="PG de ${name}"></meter>`}${x.temp ? dmMeta('+' + x.temp + ' temporales') : ''}</div>`;
  const states = chips.length
    ? chips.map(c => `<span class="ui-chip${c === 'Inconsciente' ? ' dm-bad' : ''}">${esc(c)}</span>`).join('')
    : dmMeta('Sin estados');
  const passives = x.broken
    ? ''
    : `<small class="dm-meta dm-passives">Pasivas: ${[
        ['Percepción', 'Perc.', x.passive.perception],
        ['Perspicacia', 'Persp.', x.passive.insight],
        ['Investigación', 'Inv.', x.passive.investigation],
      ]
        .map(
          ([label, short, value]) =>
            `<span class="dm-passive-long">${label}</span><abbr class="dm-passive-short" title="${label}">${short}</abbr> ${value}`,
        )
        .join(' · ')}</small>`;
  const star = dmButton(
    '',
    'inspire',
    'quiet ui-icon-button dm-inspiration',
    `${data} data-on="${x.heroic ? '' : '1'}" aria-pressed="${Boolean(x.heroic)}" aria-label="Inspiración de ${name}"`,
    x.heroic ? 'favorite' : 'unfavorite',
  );
  return `<li class="ui-action-row dm-roster-row" data-character="${id}">
    <div class="ui-action-name"><strong>${name}</strong><small>${x.broken ? 'No se pudo leer esta ficha.' : esc(x.line)}</small>${owner ? `<small>${dmDot(connected, true)}${esc(owner)}</small>` : ''}</div>
    ${hp}<span class="dm-armor"><small>CA</small> <b>${x.ac ?? '—'}</b></span>${passives}
    <div class="dm-states">${states}${x.hp === 0 && x.death ? `<small class="dm-meta dm-death" title="Salvaciones de muerte"><span class="visually-hidden">Salvaciones de muerte: </span>${x.death.success} éxito${x.death.success === 1 ? '' : 's'} · ${x.death.failure} fallo${x.death.failure === 1 ? '' : 's'}</small>` : ''}</div>
    <div class="ui-action-tools">${dmButton('PG', 'hp', 'quiet', data)}${dmButton('Estados', 'conditions', 'quiet', data)}${dmButton('Tirada', 'request', 'quiet', data)}${star}
      ${dmPopover('dm-actor-' + id, 'Más acciones de ' + x.name, 'more', partyRowMenu(row, x), { data: `data-action="more" ${data}` })}</div></li>`;
}

function partyRowMenu(row, x) {
  const data = `data-id="${esc(row.id)}"`;
  const updated = new Date(row.updated_at);
  return dmMenu(`${x.gold ? `<p class="dm-meta">${UIIcons.html('coin')} Bolsa: ${esc(PV.goldText(x.gold))}</p>` : ''}
    ${(x.resources || []).map(partyResource).join('')}
    ${dmButton('Otra tirada', 'reroll', 'quiet', data + ' title="Le permite repetir un ataque o conjuro en combate"', 'rotate')}
    ${dmButton('Dado del DM', 'bonus-die', 'quiet', data, 'dice')}
    ${dmButton('Oro y objetos', 'give', 'quiet', data, 'props')}
    ${dmButton('Mensaje privado', 'message', 'quiet', data, 'mail')}
    ${dmButton('Descanso corto', 'rest-short', 'quiet', data)}
    ${dmButton('Descanso largo', 'rest-long', 'quiet', data)}
    ${dmButton('Habilitar subida de nivel', 'level', 'quiet', data)}
    <hr class="ui-divider">
    ${dmButton('Quitar de la mesa', 'kick', 'danger', data)}
    <p class="dm-meta">Quitar la ficha de la mesa no la borra del dispositivo del jugador.</p>
    ${Number.isNaN(updated.getTime()) ? '' : dmMeta('Última actualización: ' + updated.toLocaleString('es-AR'))}`);
}

function partyResource({ name, left, max }) {
  const count = left === null ? '—' : max === 999 ? '∞' : `${left}/${max}`;
  const pips =
    left !== null && max <= 20
      ? `<span class="ui-pips" aria-hidden="true">${Array.from({ length: max }, (_, i) => `<span class="ui-pip"${i < left ? ' data-available' : ''}></span>`).join('')}</span>`
      : '';
  return `<p class="dm-meta dm-resource"><span>${esc(name)}</span><span>${count}</span>${pips}</p>`;
}

function dmNotes() {
  const notes = localStorage.getItem(notesKey()) || '';
  if (!notes && !notesOpen)
    return dmSection('Notas del DM', '', {
      meta: dmMeta('Sin notas privadas.'),
      actions: dmButton('Escribir', 'dm-notes-open', 'quiet'),
    });
  return dmSection(
    'Notas del DM',
    `<textarea class="ui-control" id="dm-notes" rows="4" aria-label="Notas privadas del DM" placeholder="Solo se guardan en este dispositivo.">${esc(notes)}</textarea>`,
    {
      meta: `<small class="dm-meta">${UIIcons.html('lock')} Privadas</small>`,
    },
  );
}

function drawHome() {
  const tables = Cloud.dmTables();
  const list = tables.length
    ? `<div class="ui-action-list rest-tables"><div class="ui-action-head" aria-hidden="true"><span>Mesa</span><span>Código</span><span>Jugadores</span><span>Última sesión</span><span></span></div>
      <ul>${tables
        .map(x => {
          const summary = Cloud.dmTableSummary(x.id);
          const players = summary?.players;
          const last = summary?.lastSession;
          const hasDate = last && Number.isFinite(Date.parse(last));
          return `<li class="ui-action-row">
          <div class="ui-action-name">${esc(x.name)}</div>
          <div class="rest-cluster rest-table-code"><b class="table-code">${esc(x.code)}</b>${dmButton('Copiar', 'copy-code', 'quiet', `data-code="${esc(x.code)}" aria-label="Copiar código de ${esc(x.name)}"`)}</div>
          <span class="rest-meta">${players == null ? 'Sin datos de jugadores' : players + (players === 1 ? ' jugador' : ' jugadores')}</span>
          <span class="rest-meta">${hasDate ? `<time datetime="${esc(last)}">${new Date(last).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })}</time>` : summary ? 'Sin sesiones' : 'Sin datos de sesión'}</span>
          ${dmButton('Abrir', 'open', 'secondary', `data-id="${esc(x.id)}" aria-label="Abrir ${esc(x.name)}"`)}
          <details class="rest-table-options rest-fold"><summary>Opciones de la mesa</summary><div class="rest-cluster">
            <a class="ui-button ui-quiet" href="./compendium.html?vista=libros&amp;mesa=${encodeURIComponent(x.id)}">Libros de la mesa</a>
            ${dmButton('Olvidar', 'forget', 'quiet', `data-id="${esc(x.id)}"`)}
            ${dmButton('Eliminar', 'delete-table', 'danger', `data-id="${esc(x.id)}" data-name="${esc(x.name)}"`)}
          </div></details>
        </li>`;
        })
        .join('')}</ul></div>`
    : `<div class="rest-empty rest-compact">${UIIcons.html('table')}<h3>Todavía no dirigís ninguna mesa</h3><p class="rest-meta">Creá tu primera mesa y pasales el código a tus jugadores. Si ya dirigís una, entrá con tu acceso de DM.</p></div>`;
  $('#main').innerHTML = `<div class="dm-wrap rest-dm-home">
      <header class="rest-page-head rest-spread"><div><h1 class="ui-heading">Mis mesas</h1><p class="rest-meta">Entrá a tus campañas o armá una mesa para tu próxima partida.</p></div><a class="ui-button ui-quiet" href="./dm.html?vista=biblioteca">${UIIcons.html('library')} Biblioteca</a></header>
      <div class="rest-columns rest-dm-columns">
        <section class="ui-section rest-compact" aria-labelledby="campaign-list-title"><div class="rest-spread"><h2 id="campaign-list-title">Campañas</h2><span class="rest-meta">${tables.length} ${tables.length === 1 ? 'mesa' : 'mesas'}</span></div>${list}</section>
        <section class="ui-card rest-card rest-stack dm-new" aria-labelledby="create-title"><h2 id="create-title">Crear mesa</h2>
          <form id="create-form" class="rest-stack">
            ${restField('Nombre de la campaña', 'name', '', 'text', 'required maxlength="100" placeholder="Ej. La ciudad bajo el lago"')}
            ${restField('Tu nombre en la mesa', 'display', 'DM', 'text', 'maxlength="100"')}
            <details class="rest-fold ui-section" id="create-settings"><summary>Ajustes de la mesa</summary><div class="rest-stack">${settingsFields()}</div></details>
            <div class="rest-cluster"><button class="ui-button ui-primary" type="submit">Crear mesa</button>${dmButton('Restaurar copia de campaña', 'import-campaign', 'quiet')}</div>
            <p class="form-error" id="create-error" role="alert">${esc(error)}</p>
          </form>
        </section>
      </div>
      ${typeof EncounterGeneratorUI !== 'undefined' ? EncounterGeneratorUI.card() : ''}
      ${AccountUI.card('account')}
    </div>`;
  focusNewTable();
  if (!merged) {
    merged = true;
    Cloud.myDmTables()
      .then(r => r.length && !current && drawHome())
      .catch(() => {});
  }
}
let merged = false;
addEventListener('cloud-login', () => {
  merged = false;
  if (current) open(current);
  else drawHome();
});

// Salvaciones que pidieron los jugadores y todavía no se resolvieron.
function pendingSaves(entries = tracker().entries) {
  const done = new Set(
    feed.filter(e => e.kind === 'creature-save-result').map(e => e.payload.requestId + ':' + e.payload.targetId),
  );
  return feed
    .filter(e => e.kind === 'creature-save')
    .map(e => ({ ev: e, targets: (e.payload.targets || []).filter(t => !done.has(e.id + ':' + t.id)) }))
    .filter(x => x.targets.length && entries.some(c => x.targets.some(t => t.id === c.id)));
}
function pendingZoneTriggers() {
  const done = new Set(feed.filter(e => e.kind === 'spell-zone-resolved').map(e => e.payload.key));
  return feed.filter(e => e.kind === 'spell-zone-trigger' && !done.has(e.payload.key));
}
function savesCard(workspace) {
  const entries = workspace?.entries ?? tracker().entries;
  const list = workspace?.list ?? pendingSaves(entries),
    zones = workspace?.zones ?? pendingZoneTriggers();
  if (!list.length && !zones.length) return '';
  const ABIL = { str: 'FUE', dex: 'DES', con: 'CON', int: 'INT', wis: 'SAB', cha: 'CAR' };
  const timing = {
    start: 'inicio del turno',
    end: 'fin del turno',
    enter: 'entró en la zona',
    travel: 'se movió por la zona',
  };
  const title = zones.length ? 'Salvaciones y zonas pendientes' : 'Salvaciones pendientes';
  const resolve = workspace ? dmButton : button;
  const body =
    zones
      .map(ev => {
        const p = ev.payload,
          target = p.targets?.[0];
        if (!target) return '';
        const save = p.ability ? ` · ${ABIL[p.ability] || esc(p.ability)} CD ${esc(p.dc)}` : '';
        return `<div class="feature"><div class="list-row"><span><b>${esc(p.spell)} · ${esc(target.name)}</b><br><small>${timing[p.phase] || 'zona'}${p.formula ? ' · ' + esc(p.formula + ' ' + p.types) : ''}${save}</small></span>${resolve('Resolver', 'zone-resolve', 'secondary', `data-req="${ev.id}"`)}</div></div>`;
      })
      .join('') +
    list
      .map(
        ({ ev, targets }) =>
          `<div class="feature"><p><b>${esc(ev.payload.caster)}</b> lanzó <b>${esc(ev.payload.spell)}</b>: ${ABIL[ev.payload.ability] || esc(ev.payload.ability)} CD ${esc(ev.payload.dc)} · ${esc(ev.payload.damage)} de daño${ev.payload.half ? ' (mitad si salva)' : ''}</p><div class="party-list">${targets
            .map(t => {
              const c = entries.find(x => x.id === t.id);
              return `<div class="list-row"><span><b>${esc(t.name)}</b> <small class="muted">${c ? sign(c.saves?.[ev.payload.ability] ?? 0) : ''}</small></span>${resolve('Resolver', 'save-resolve', 'secondary', `data-req="${ev.id}" data-target="${esc(t.id)}"`)}</div>`;
            })
            .join(
              '',
            )}</div>${targets.length > 1 ? `<div class="actions">${resolve('Tirar todas', 'save-all', workspace ? 'quiet' : '', `data-req="${ev.id}"`, 'dice')}</div>` : ''}</div>`,
      )
      .join('');
  if (!workspace)
    return `<section class="card saves-card"><div class="card-header"><h2>${title}</h2></div>${body}</section>`;
  const count = list.reduce((sum, item) => sum + item.targets.length, zones.length);
  return dmSection(title, body, {
    classes: 'saves-card',
    meta: `<span class="dm-count" aria-label="${count} pendientes">${count}</span>`,
    actions: dmHelp(
      'saves',
      'Cómo resolver salvaciones',
      'Resolvé cada salvación o tiralas todas juntas. Las zonas se resuelven de a una.',
    ),
  });
}
const resolvingZones = new Set();
async function resolveZoneTrigger(ev, ownDamage, ownSave) {
  const p = ev.payload,
    target = p.targets?.[0];
  if (!target || resolvingZones.has(ev.id) || !pendingZoneTriggers().some(z => z.id === ev.id)) return;
  resolvingZones.add(ev.id);
  try {
    let damage = ownDamage;
    let damageRoll;
    if (damage == null) {
      const expression = String(p.formula || '');
      const dice = expression.match(/\d+d\d+/g) || [];
      if (expression && !/^(?:\d{1,3}|\d+d\d+(?:\+\d+d\d+)*(?:\+\d{1,3})?)$/.test(expression))
        throw Error('La fórmula requiere un resultado manual.');
      const counts = dice.map(term => term.split('d').map(Number));
      if (counts.reduce((n, [count]) => n + count, 0) > 500 || counts.some(([, sides]) => sides < 2 || sides > 1000))
        throw Error('La fórmula requiere un resultado manual.');
      const bonus = Number(expression.split('+').at(-1)) || 0;
      const parts = dice.map(term => MonsterUI.rollDice(term));
      damage = parts.reduce((sum, part) => sum + part.total, bonus);
      if (parts.length)
        damageRoll = {
          boardOnly: true,
          character: p.caster,
          tokenId: p.board?.caster,
          boardMap: p.board?.map,
          label: p.spell,
          rolls: parts.flatMap(part => part.rolls),
          dice: RollDice.parts(parts),
          damageType: p.types || '',
          bonus,
          total: damage,
        };
    }
    let result;
    const request = { ...p, damage, source: p.spell, characterId: target.character, zoneTrigger: p.key };
    if (p.ability && target.id && !target.character) {
      result = await resolveSave({ ...ev, payload: request }, target.id, ownSave);
      damage = result.damage;
    } else if (p.ability && target.character) {
      await send('area-save', request, target.character);
    } else if (target.character && damage) {
      await send(
        'damage',
        { ...request, amount: damage, type: Defenses.normalize(p.types), magical: true },
        target.character,
      );
    } else if (target.id && damage) {
      const applied = await Cloud.damageCombatant(target.id, damage, p.spell, p.caster, {
        type: Defenses.normalize(p.types),
        magical: true,
      });
      damage = applied.amount ?? damage;
    } else if (!target.id && !target.character) {
      throw Error('La ficha necesita un bloque de estadísticas.');
    }
    await send('spell-zone-resolved', { key: p.key }, null, 'dm');
    if (damageRoll) send('roll', damageRoll, null, 'dm').catch(err => toast(err.message));
    scheduleRefresh({ events: false });
    RollFX.show({
      label: target.name + ' · ' + p.spell,
      total: result?.total ?? damage,
      face: result?.natural,
      detail: result
        ? (result.success ? 'supera' : 'falla') + ' · ' + damage + ' de daño'
        : p.ability && target.character
          ? 'Salvación enviada · ' + damage + ' de daño antes de salvar'
          : damage + ' de daño',
    });
  } finally {
    resolvingZones.delete(ev.id);
  }
}
async function resolveSave(req, targetId, own = null) {
  const p = req.payload,
    c = tracker().entries.find(x => x.id === targetId),
    t = (p.targets || []).find(x => x.id === targetId);
  const enemy =
    c?.characterId && typeof party !== 'undefined'
      ? party.enemyNpcs?.find(row => row.id === c.characterId)?.data
      : null;
  return RollDice.resolveCreatureSave(req, c, {
    own,
    target: t,
    enemy,
    campaignId: typeof current !== 'undefined' ? current : undefined,
    rollD20: typeof d20 === 'function' ? d20 : undefined,
    defenses: Defenses,
    cloud: Cloud,
    postResult: (payload, visibility) => send('creature-save-result', payload, null, visibility),
    resolveBoardSave: (camp, payload, subject, outcome) =>
      globalThis.Board?.resolveSpellSave(camp, payload, subject, outcome),
    onBoardError: err => toast(err.message),
  });
}

async function autoResolveCreatureSave(ev) {
  if (!current || !party || !ev?.id) return;
  const tableId = current;
  const lockKey = tableId + ':' + ev.id;
  if (claimedSaves.has(lockKey)) return;
  const item = pendingSaves().find(x => x.ev.id === ev.id);
  if (!item) return;
  if (!RollDice.claimSaveLock(lockKey, { ownerId: dmTabId })) return;
  claimedSaves.add(lockKey);
  saveChannel?.postMessage({ type: 'claim', key: lockKey, owner: dmTabId });
  const lines = [];
  for (const t of item.targets) {
    if (
      feed.some(
        e => e.kind === 'creature-save-result' && e.payload?.requestId === ev.id && e.payload?.targetId === t.id,
      )
    )
      continue;
    try {
      const r = await resolveSave(ev, t.id);
      lines.push(`${r.name} ${r.success ? 'supera' : 'falla'} (${r.total}) · ${r.damage} de daño`);
    } catch (err) {
      toast(err.message);
    }
  }
  if (current === tableId) {
    scheduleRefresh({ events: false });
    if (lines.length) toast(lines.join(' · '));
  }
}

async function handleCreatureSave(ev) {
  let mode = RollDice.readDiceMode();
  if (!mode) {
    if ($('#modal')?.open) {
      toast('Salvaciones pendientes: ' + ev.payload.spell);
      return;
    }
    mode = await RollDice.askDiceMode(modal);
  }
  if (mode === 'auto') await autoResolveCreatureSave(ev);
  else toast('Salvaciones pendientes: ' + ev.payload.spell);
}

const STATUS_LABEL = {
  ileso: 'Ileso',
  herido: 'Herido',
  malherido: 'Malherido',
  'a punto de caer': 'A punto de caer',
  derrotado: 'Derrotado',
};
function initiativeCard(t) {
  const participants = t.entries.filter(e => !e.boardOnly);
  const items = participants
    .map((e, i) => {
      const pc = e.characterId ? characterById(e.characterId) : null,
        s = pc ? PV.summarize(pc.data) : null,
        x = s && !s.broken ? s : null; // Una ficha ilegible no rompe la iniciativa.
      const current = e.id === t.entries[t.turn]?.id;
      const sub = x
        ? `${x.hp ?? '—'}/${x.maxHP} PG · CA ${x.ac}${x.conditions.length ? ' · ' + esc(x.conditions.join(', ')) : ''}`
        : `${e.max != null ? `${e.hp ?? '—'}/${e.max} PG · ` : ''}CA ${e.ac ?? '—'}${e.status ? ' · ' + esc(STATUS_LABEL[e.status] || e.status) : ''}${e.hidden ? ' · oculta' : ''}${e.conditions.length ? ' · ' + esc(e.conditions.join(', ')) : ''}`;
      const data = `data-entry="${esc(e.id)}"`;
      const name = esc(e.name);
      const monsterData =
        e.kind === 'monster' && !e.characterId && e.monsterId && window.MonsterData
          ? MonsterUI.byId(e.monsterId)
          : null;
      const canMakeSheet = Boolean(
        monsterData && typeof BestiaryBlocks !== 'undefined' && BestiaryBlocks.qualifies(monsterData),
      );
      const controls =
        (e.characterId && (e.kind !== 'pc' || FriendlyNPC.ownedByDM(pc || {}, party.campaign))
          ? dmButton('Controlar', 'npc-control', 'quiet', `data-id="${esc(e.characterId)}"`)
          : '') +
        (canMakeSheet ? dmButton('Crear ficha', 'monster-make-sheet', 'quiet', data) : '') +
        dmButton('Cambiar iniciativa', 'init-set', 'quiet', data, 'edit') +
        (e.kind !== 'pc' && !e.characterId
          ? `<label class="ui-field">PG de ${name}<input class="ui-control" type="number" data-monster-hp="${esc(e.id)}" value="${e.hp ?? ''}" min="0" max="99999"></label>${dmButton('Estados', 'init-conditions', 'quiet', data)}`
          : '') +
        (e.kind !== 'pc' ? dmButton(e.hidden ? 'Mostrar' : 'Ocultar', 'init-hide', 'quiet', data) : '') +
        '<hr class="ui-divider">' +
        dmButton('Quitar de iniciativa', 'init-remove', 'danger', `${data} aria-label="Quitar ${name}"`);
      return `<li class="ui-action-row${current ? ' dm-current-turn' : ''}"${current ? ' aria-current="step"' : ''}>
        <span class="dm-init-score">${t.mode === 'individual' ? (e.init ?? '—') : i + 1}</span>
        <span class="ui-action-name">${e.monsterId ? dmButton(name, 'monster-open', 'quiet monster-name', data) : name}<small>${sub}</small></span>
        <div class="ui-action-tools">${current ? '<span class="ui-chip dm-turn-chip">En turno</span>' : ''}
        ${dmPopover('dm-init-' + esc(e.id), 'Iniciativa de ' + e.name, 'more', dmMenu(controls))}</div></li>`;
    })
    .join('');
  const controls = dmMenu(
    dmButton('Agregar party', 'init-party', 'quiet') +
      (t.mode === 'individual' ? dmButton('Pedir iniciativa', 'init-request', 'quiet') : '') +
      (party.encounter?.active ? '' : dmButton('Modo de iniciativa', 'init-mode', 'quiet')) +
      dmButton('Monstruo del SRD', 'init-monster-srd', 'quiet') +
      dmButton('Criatura propia', 'init-monster', 'quiet') +
      (participants.some(e => e.hidden) ? dmButton('Revelar ocultas', 'init-reveal', 'quiet') : '') +
      (t.turn >= 0 ? dmButton('Terminar combate', 'init-end', 'quiet') : '') +
      (items ? dmButton('Vaciar', 'init-clear', 'danger') : ''),
  );
  const stage = (t.round ? `Ronda ${t.round} · ` : '') + DmInitiative.labels[t.mode];
  const difficulty =
    typeof MonsterUI !== 'undefined' && items ? MonsterUI.difficultyLine({ ...t, entries: participants }) : '';
  return dmSection(
    'Iniciativa',
    items
      ? `<div class="dm-line">${dmMeta(stage)}${dmButton(t.turn < 0 ? 'Empezar combate' : 'Siguiente turno', 'init-next', 'primary')}</div>${difficulty}<ol class="ui-action-list dm-init-list">${items}</ol>`
      : '',
    {
      meta: items ? '' : dmMeta('Sin combatientes.'),
      actions:
        dmHelp(
          'initiative',
          'Cómo funciona la iniciativa',
          'Agregá a la party y a las criaturas. Las tiradas de iniciativa se completan solas. Cuando un jugador toca «Terminar turno», la iniciativa avanza. Los turnos de criaturas los pasás vos.',
        ) + dmPopover('dm-init-menu', 'Opciones de iniciativa', 'more', controls),
    },
  );
}

function waitingForRoll(event) {
  if (Date.parse(event.created_at) <= Date.now() - 3 * 60 * 60 * 1000) return [];
  return Checks.summary(event, feed, party.characters).rows.filter(row => !row.response);
}

function feedCard(requests) {
  const responses = new Map();
  for (const e of feed)
    if (e.kind === 'roll-response') {
      const list = responses.get(e.payload.requestId) || [];
      list.push(e);
      responses.set(e.payload.requestId, list);
    }
  const items = feed
    .filter(e => e.kind !== 'initiative' && e.kind !== 'encounter-sync')
    .filter(e => e.kind !== 'roll-response' || !feed.some(r => r.id === e.payload.requestId))
    .slice(0, 60)
    .map(e => {
      let extra = '';
      if (e.kind === 'roll-request') {
        const dc = Number(e.payload.dc) || null;
        const rs = (responses.get(e.id) || []).map(
          r =>
            `<span class="ui-chip ${dc ? (r.payload.total >= dc ? 'dm-good' : 'dm-bad') : ''}">${esc(r.payload.character)}: ${esc(r.payload.total)}${r.payload.physical ? ' · físico' : ''}${dc ? UIIcons.html(r.payload.total >= dc ? 'check' : 'close', { label: r.payload.total >= dc ? 'Éxito' : 'Fallo' }) : ''}</span>`,
        );
        const waiting = requests.get(e.id) || [];
        const pending = waiting.length
          ? rs.length
            ? waiting.map(row => `<span class="ui-chip">${esc(row.name)} · pendiente</span>`).join('')
            : '<span class="ui-chip">Esperando respuestas…</span>'
          : '';
        if (rs.length || pending)
          extra = `<div class="ui-filters" aria-label="Respuestas">${rs.join('')}${pending}</div>`;
      }
      if (e.kind === 'area-save') {
        const r = (responses.get(e.id) || [])[0];
        extra = r
          ? `<div class="ui-filters"><span class="ui-chip ${r.payload.saved ? 'dm-good' : 'dm-bad'}">${esc(r.payload.character)}: ${esc(r.payload.total)}${r.payload.physical ? ' · físico' : ''} · ${r.payload.saved ? 'salva' : 'falla'} · ${esc(r.payload.damage ?? 0)} de daño</span></div>`
          : '<div class="ui-filters"><span class="ui-chip">Esperando la salvación…</span></div>';
      }
      const time = new Date(e.created_at).toLocaleTimeString('es-AR', {
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      });
      return `<li><time class="dm-meta">${esc(time)}</time><div class="dm-feed-event"><p>${PV.eventText(e, party)}${e.visibility !== 'all' ? ' <span class="muted small">(privado)</span>' : ''}${e.kind !== 'roll' && e.kind !== 'roll-response' && e.target_character && e.applied_at === null && Cloud.COMMANDS.includes(e.kind) ? ' <span class="muted small">· pendiente</span>' : ''}</p>${extra}</div></li>`;
    })
    .join('');
  return dmSection(
    'En la mesa',
    items
      ? `<ol class="dm-feed-list">${items}</ol>`
      : '<p class="dm-meta">Las tiradas de la party y tus órdenes aparecerán acá.</p>',
    {
      actions: dmButton('Tirar dados', 'dice', 'quiet', '', 'dice'),
    },
  );
}

// ---------- Acciones ----------
function targetName(id) {
  return id ? characterById(id)?.name || 'Personaje' : 'toda la party';
}
const actions = {
  'dm-notes-open': () => {
    notesOpen = true;
    dmSlot('notes', dmNotes());
    $('#dm-notes').focus();
  },
  home: () => {
    partyRefresher.cancel();
    unsubscribe?.();
    current = null;
    party = null;
    localStorage.removeItem('dnd-dm-last');
    history.replaceState(null, '', location.pathname);
    draw();
  },
  open: e => open(e.dataset.id),
  'npc-new': () => DmFriendlyUI.create(),
  'enemy-npc-new': () => DmFriendlyUI.create(true),
  'npc-control': e => DmFriendlyUI.control(e.dataset.id),
  'npc-init': e => DmFriendlyUI.initiative(e.dataset.id),
  settings: () =>
    modal(
      'Ajustes de la mesa',
      `<p class="small muted">${settingsSummary(Cloud.cleanSettings(party.campaign.settings))}</p><p><a href="./compendium.html?vista=libros&amp;mesa=${encodeURIComponent(current)}">Ver cobertura de los libros</a></p>` +
        settingsFields(Cloud.cleanSettings(party.campaign.settings)) +
        '<p class="small">Los cambios valen para personajes nuevos y para las fichas que se unan desde ahora. Las fichas ya unidas conservan sus elecciones.</p>',
      async fd => {
        // Se combinan con lo que el formulario no muestra (sesión en curso y registro de sesiones).
        party.campaign.settings = await Cloud.updateSettings(current, {
          ...party.campaign.settings,
          ...readSettings(fd),
        });
        draw();
        toast('Ajustes guardados.');
      },
      'Guardar',
    ),
  'export-campaign': async trigger => {
    trigger.disabled = true;
    try {
      const archive = await CampaignArchive.build(current);
      const a = document.createElement('a');
      const blob = new Blob([JSON.stringify(archive)], { type: 'application/json' });
      if (blob.size > CampaignArchive.MAX_FILE) throw Error('La copia supera 128 MB.');
      a.href = URL.createObjectURL(blob);
      a.download = 'campaña-dnd.json';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast('Copia de campaña descargada.');
    } finally {
      trigger.disabled = false;
    }
  },
  'import-campaign': () =>
    modal(
      'Restaurar copia de campaña',
      '<p>Creá una mesa nueva con los mapas, el diario de campaña, el homebrew de la mesa, los encuentros preparados y las tiendas de la copia.</p>' +
        '<label class="field">Archivo de copia<input name="archive" type="file" accept=".json,application/json" required></label>' +
        field('Nombre de la mesa nueva (opcional)', 'name', '', 'text', 'maxlength="100"'),
      async fd => {
        const file = fd.get('archive');
        if (!file?.size || file.size > CampaignArchive.MAX_FILE) throw Error('Elegí una copia JSON de hasta 128 MB.');
        let data;
        try {
          data = JSON.parse(await file.text());
        } catch {
          throw Error('El archivo no contiene JSON válido.');
        }
        const name = String(fd.get('name') || '').trim() || (String(data?.name || '') + ' (copia)').slice(0, 100);
        const table = await CampaignArchive.restore(data, name);
        await open(table.id);
        toast('Campaña restaurada en una mesa nueva.');
      },
      'Restaurar en mesa nueva',
    ),
  'delete-table': e => {
    const { id, name } = e.dataset;
    modal(
      'Eliminar mesa',
      UIDialog.section(
        `<p>Vas a eliminar <strong>${esc(name)}</strong>. Se borran para siempre la mesa, su código, las fichas compartidas en ella y todo el historial de tiradas y órdenes. <b>Las fichas siguen en los dispositivos de cada jugador</b> y pueden unirse a otra mesa.</p>`,
      ) +
        UIDialog.section(
          field(
            'Escribí el nombre de la mesa para confirmar',
            'confirm',
            '',
            'text',
            'required autocomplete="off" spellcheck="false"',
          ),
        ),
      async fd => {
        if (String(fd.get('confirm')).trim() !== name) throw Error('El nombre no coincide.');
        await Cloud.deleteCampaign(id);
        localStorage.removeItem('dnd-dm-initiative-' + id);
        localStorage.removeItem('dnd-dm-notes-' + id);
        if (current === id) actions.home();
        else draw();
        toast('Mesa eliminada.');
      },
      'Eliminar para siempre',
      { danger: true, errorField: 'confirm' },
    );
  },
  forget: e => {
    Cloud.forgetDmTable(e.dataset.id);
    draw();
  },
  refresh: () => refresh({ events: true }),
  hp: e => {
    const id = e.dataset.id;
    modal(
      'PG de ' + targetName(id),
      `<div class="form-grid">${field('Cantidad', 'amount', '', 'number', 'min="1" max="9999" required autofocus')}${select(
        'Tipo',
        'kind',
        [
          ['damage', 'Daño'],
          ['heal', 'Curación'],
          ['temp', 'PG temporales'],
        ],
      )}</div>${select('Tipo de daño (aplica resistencias)', 'type', [['', 'Sin tipo'], ...Defenses.TYPES], '')}${field('Origen (opcional)', 'source', '', 'text', 'maxlength="80" placeholder="Aliento del dragón"')}<p class="small">La ficha del jugador aplica el daño a sus PG temporales primero y le recuerda la salvación de concentración.</p>`,
      fd =>
        send(
          fd.get('kind'),
          {
            amount: int(fd, 'amount', 1, 9999),
            source: String(fd.get('source')).trim(),
            type: String(fd.get('type') || ''),
          },
          id,
        ),
    );
  },
  conditions: e => {
    const id = e.dataset.id,
      x = PV.summarize(characterById(id).data);
    modal(
      'Estados de ' + targetName(id),
      `<div class="chips">${CONDITIONS.map(c => `<label class="check"><input type="checkbox" name="c" value="${c}" ${x.conditions?.includes(c) ? 'checked' : ''}>${c}</label>`).join('')}</div><div class="form-grid section-space">${select(
        'Agotamiento',
        'exhaustion',
        [0, 1, 2, 3, 4, 5, 6].map(n => [String(n), n ? n + ' · ' + Rules.EXHAUSTION[n] : 'Sin agotamiento']),
        String(x.exhaustion || 0),
      )}</div><h3 class="section-space">Efecto con duración (opcional)</h3><div class="form-grid">${field('Nombre', 'fxName', '', 'text', 'maxlength="100" placeholder="Hechizado por la dríada"')}${field('Rondas (10 = 1 minuto)', 'fxRounds', 10, 'number', 'min="1" max="9999"')}</div><p class="small">El efecto descuenta una ronda al empezar cada turno del jugador y termina solo.</p>`,
      async fd => {
        const next = fd.getAll('c'),
          now = x.conditions || [];
        for (const c of CONDITIONS)
          if (next.includes(c) !== now.includes(c)) await send('condition', { name: c, on: next.includes(c) }, id);
        const ex = Number(fd.get('exhaustion') || 0);
        if (ex !== (x.exhaustion || 0)) await send('exhaustion', { level: ex }, id);
        const fx = String(fd.get('fxName') || '').trim();
        if (fx) await send('effect', { name: fx, rounds: int(fd, 'fxRounds', 1, 9999, 10) }, id);
      },
      'Aplicar',
    );
  },
  request: e => {
    const id = e.dataset.id || null;
    const choose = !id || e.dataset.targets === '1';
    const board = globalThis.Board?._state();
    const onMap = new Set(board?.tokens.filter(t => t.map_id === board.mapId).map(t => t.character_id));
    const roster = [...party.characters].sort((a, b) => Number(onMap.has(b.id)) - Number(onMap.has(a.id)));
    const targetFields =
      choose && roster.length
        ? `<fieldset><legend>Personajes</legend><label class="check"><input type="checkbox" data-all-targets> Toda la party</label>
        <div class="dialog-fields">${roster.map(c => `<label class="check"><input type="checkbox" name="target" value="${esc(c.id)}" ${!id || id === c.id ? 'checked' : ''}>${esc(c.name)}</label>`).join('')}</div></fieldset>`
        : UIDialog.note(id ? 'Personaje: ' + esc(targetName(id)) : 'Toda la party');
    const groups = [
      ['Iniciativa', [['initiative:', 'Iniciativa']]],
      ['Habilidades', Rules.skills.map(([k, n]) => ['skill:' + k, n])],
      ['Salvaciones', Object.entries(Rules.attrs).map(([k, n]) => ['save:' + k, 'Salvación de ' + n])],
      ['Características', Object.entries(Rules.attrs).map(([k, n]) => ['ability:' + k, 'Prueba de ' + n])],
    ];
    const opts = groups.flatMap(([, options]) => options);
    const form = modal(
      'Pedir tirada a ' + targetName(id),
      UIDialog.section(`<h3>Qué tirar</h3><label class="field">Buscar una tirada<input type="search" data-roll-search autocomplete="off" placeholder="Ej. Percepción, Destreza…"></label>
        <label class="field">Tirada<select name="what" required></select></label>`) +
        UIDialog.section(`<div class="dialog-spread"><div class="dialog-narrow">${field('CD (opcional)', 'dc', '', 'number', 'min="1" max="40"')}</div>${UIDialog.help('Clase de dificultad', 'La tirada supera la prueba si iguala o supera la CD. Podés mostrarla a los jugadores.')}</div>
        <div class="dialog-cluster"><label class="check"><input type="checkbox" name="showDc">Mostrar la CD a los jugadores</label><label class="check"><input type="checkbox" name="secret">Respuestas solo para el DM</label></div>`) +
        UIDialog.section(targetFields),
      fd => {
        const [type, key] = String(fd.get('what')).split(':'),
          label = opts.find(o => o[0] === fd.get('what'))[1];
        const chosen =
          choose && (roster.length || e.dataset.targets === '1')
            ? roster.filter(c => fd.getAll('target').includes(c.id)).map(c => c.id)
            : null;
        if (chosen && !chosen.length) throw Error('Elegí al menos un personaje.');
        return send(
          'roll-request',
          {
            type,
            id: key,
            label,
            dc: int(fd, 'dc', 1, 40, null),
            showDc: fd.has('showDc'),
            secret: fd.has('secret'),
            ...(chosen && chosen.length > 1 && chosen.length < roster.length ? { targets: chosen } : {}),
          },
          chosen
            ? chosen.length === 1 && (id || e.dataset.targets === '1' || roster.length > 1)
              ? chosen[0]
              : null
            : id,
        );
      },
      'Enviar pedido',
    );
    const search = form.querySelector('[data-roll-search]');
    const selectRoll = form.elements.what;
    let selected = 'skill:perception';
    const fillRolls = () => {
      const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
      const query = normalize(search.value.trim());
      selectRoll.replaceChildren(
        ...groups.flatMap(([title, options]) => {
          const matches = options.filter(([, label]) => normalize(label).includes(query));
          if (!matches.length) return [];
          const group = document.createElement('optgroup');
          group.label = title;
          for (const [value, label] of matches) group.append(new Option(label, value));
          return [group];
        }),
      );
      if ([...selectRoll.options].some(o => o.value === selected)) selectRoll.value = selected;
    };
    search.addEventListener('input', fillRolls);
    selectRoll.addEventListener('change', () => (selected = selectRoll.value));
    fillRolls();
    const all = form.querySelector('[data-all-targets]');
    if (all) {
      const targets = [...form.querySelectorAll('[name=target]')];
      const update = () => {
        all.checked = targets.every(target => target.checked);
        all.indeterminate = !all.checked && targets.some(target => target.checked);
      };
      all.addEventListener('change', () => targets.forEach(target => (target.checked = all.checked)));
      targets.forEach(target => target.addEventListener('change', update));
      update();
    }
  },
  give: e => {
    const id = e.dataset.id,
      x = PV.summarize(characterById(id).data),
      names = { pp: 'Platino', gp: 'Oro', ep: 'Electro', sp: 'Plata', cp: 'Cobre' };
    modal(
      'Dar monedas u objetos',
      UIDialog.section(
        `<h3>${esc(targetName(id))}</h3>${UIDialog.note('Bolsa actual: <b>' + esc(PV.goldText(x.gold)) + '</b>')}` +
          UIDialog.segment(
            'mode',
            'Movimiento',
            [
              ['give', 'Dar'],
              ['take', 'Cobrar'],
            ],
            'give',
          ),
      ) +
        UIDialog.section(
          `<h3>Monedas</h3><div class="dialog-fields dialog-coins">${['pp', 'gp', 'ep', 'sp', 'cp'].map(k => field(names[k], k, '', 'number', 'min="0" max="999999"')).join('')}</div>${UIDialog.note('Al cobrar, la ficha paga con las monedas que tenga y recibe el cambio.')}`,
        ) +
        UIDialog.section(
          `<h3>Objeto para entregar</h3>${ItemRef.picker('item').replace(' required', '')}<div class="dialog-narrow">${field('Cantidad', 'qty', 1, 'number', 'min="1" max="999"')}</div><label class="field">Notas<textarea name="notes" maxlength="2000"></textarea></label>`,
        ),
      async fd => {
        const coins = Object.fromEntries(['pp', 'gp', 'ep', 'sp', 'cp'].map(k => [k, int(fd, k, 0, 999999, 0)]));
        const item = String(fd.get('item')).trim(),
          any = Object.values(coins).some(Boolean);
        if (!item && !any) throw Error('Indicá monedas o un objeto.');
        if (any && fd.get('mode') === 'take') {
          if (!PV.pay(x.gold, coins)) throw Error('No le alcanza: tiene ' + PV.goldText(x.gold) + '.');
          await send('gold-remove', coins, id);
        } else if (any) await send('gold', coins, id);
        const ref = ItemRef.fromForm(fd);
        if (item)
          await send(
            'item',
            {
              name: ref ? ItemRef.name(ref, item) : item,
              qty: int(fd, 'qty', 1, 999, 1),
              notes: String(fd.get('notes')).trim(),
              ...(ref ? { ref } : {}),
            },
            id,
          );
        toast('Listo.');
      },
      'Aplicar',
    );
  },
  message: e => {
    const id = e.dataset.id || null;
    modal(
      'Mensaje a ' + targetName(id),
      UIDialog.section(
        `<h3>Destinatario</h3><p>${esc(targetName(id))}</p>${UIDialog.note(id ? 'Solo lo ven ese jugador y vos.' : 'Lo ve toda la party.')}`,
      ) +
        UIDialog.section(
          '<label class="field">Texto<textarea name="text" rows="4" maxlength="2000" required></textarea></label>',
        ),
      fd => send('note', { text: String(fd.get('text')).trim() }, id, id ? 'target' : 'all'),
      'Enviar mensaje',
    );
  },
  more: e => toggleDmPopover(e),
  'copy-code': async e => {
    try {
      await navigator.clipboard.writeText(e.dataset.code);
      toast('Código copiado: ' + e.dataset.code);
    } catch {
      toast('Código: ' + e.dataset.code);
    }
  },
  'rest-short': e => rest('short', e.dataset.id),
  'rest-long': e => rest('long', e.dataset.id),
  level: async e => {
    const x = PV.summarize(characterById(e.dataset.id).data);
    await send('level', { level: Math.min(20, x.level + 1) }, e.dataset.id);
    $('#modal').close();
    toast('Subida de nivel habilitada.');
  },
  kick: async e => {
    if (!confirm('¿Quitar a ' + targetName(e.dataset.id) + ' de la mesa?')) return;
    await Cloud.removeCharacter(e.dataset.id);
    $('#modal').close();
  },
  dice: () =>
    modal(
      'Tirada del DM',
      `<div class="form-grid">${field('Cantidad', 'n', 1, 'number', 'min="1" max="30" required')}${select(
        'Dado',
        'die',
        [4, 6, 8, 10, 12, 20, 100].map(x => [x, 'd' + x]),
        20,
      )}${field('Modificador', 'mod', 0, 'number', 'min="-100" max="100" required')}</div>${field('Para qué', 'label', '', 'text', 'maxlength="80" placeholder="Ataque del ogro"')}<label class="check"><input type="checkbox" name="public">Mostrar a la party</label>`,
      fd => {
        const n = int(fd, 'n', 1, 30),
          die = int(fd, 'die', 4, 100),
          mod = int(fd, 'mod', -100, 100);
        const rolls = Array.from({ length: n }, () => {
          const a = new Uint32Array(1),
            lim = Math.floor(4294967296 / die) * die;
          let x;
          do x = crypto.getRandomValues(a)[0];
          while (x >= lim);
          return (x % die) + 1;
        });
        const total = rolls.reduce((a, b) => a + b, 0) + mod;
        setTimeout(() =>
          RollFX.show({
            label: String(fd.get('label')).trim() || n + 'd' + die,
            total,
            face: n === 1 ? rolls[0] : 'd' + die,
            detail: rolls.join(' + ') + (mod ? ' ' + sign(mod) : ''),
            crit: die === 20 && n === 1 && rolls[0] === 20,
            fumble: die === 20 && n === 1 && rolls[0] === 1,
            die,
            dice: rolls.map(v => ({ die, v })),
          }),
        );
        return send(
          'roll',
          {
            character: 'DM',
            label: String(fd.get('label')).trim() || n + 'd' + die,
            rolls,
            dice: RollDice.faces(die, rolls),
            bonus: mod,
            total,
          },
          null,
          fd.has('public') ? 'all' : 'dm',
        );
      },
      'Tirar',
    ),
  'zone-resolve': e => {
    const ev = pendingZoneTriggers().find(x => x.id === Number(e.dataset.req));
    if (!ev) return;
    const p = ev.payload,
      target = p.targets[0];
    modal(
      target.name + ' · ' + p.spell,
      `<p>${esc(p.formula)} ${esc(p.types)}${p.ability ? ' · CD ' + esc(p.dc) : ''}</p>${field('Daño de la mesa (opcional)', 'ownDamage', '', 'number', 'min="0" max="9999" inputmode="numeric"')}${p.ability && !target.character ? field('d20 de la criatura (opcional)', 'ownSave', '', 'number', 'min="1" max="20" inputmode="numeric"') : ''}`,
      fd =>
        resolveZoneTrigger(
          ev,
          fd.get('ownDamage') ? int(fd, 'ownDamage', 0, 9999) : null,
          fd.get('ownSave') ? int(fd, 'ownSave', 1, 20) : null,
        ),
      'Resolver',
    );
  },
  'save-resolve': e => {
    const req = feed.find(x => x.id === Number(e.dataset.req)),
      t = req?.payload.targets.find(x => x.id === e.dataset.target),
      c = tracker().entries.find(x => x.id === e.dataset.target);
    if (!req || !t || !c) throw Error('Ese pedido ya no está.');
    modal(
      'Salvación de criatura',
      UIDialog.section(`<div class="dialog-spread"><div><h3>${esc(t.name)} · ${esc(req.payload.spell)}</h3>
        ${UIDialog.note('Salvación de ' + esc(Rules.attrs[req.payload.ability] || req.payload.ability) + ' · CD ' + esc(req.payload.dc) + ' · ' + esc(req.payload.damage) + ' de daño' + (req.payload.half ? ' (mitad si salva).' : '.'))}</div><strong class="dialog-score">${sign(c.saves?.[req.payload.ability] ?? 0)}</strong></div>`) +
        UIDialog.section(
          field(
            'Mi d20 (opcional: si lo tiré en la mesa)',
            'own',
            '',
            'number',
            'min="1" max="20" inputmode="numeric"',
          ) + UIDialog.note('Sin dado propio, la pantalla tira por la criatura.'),
        ),
      async fd => {
        const own = fd.get('own') ? int(fd, 'own', 1, 20) : null;
        const r = await resolveSave(req, t.id, own);
        scheduleRefresh({ events: false });
        RollFX.show({
          label: r.name + ' · salvación',
          total: r.total,
          face: r.natural,
          detail: r.success
            ? 'supera' + (r.damage ? ' · ' + r.damage + ' de daño' : '')
            : 'falla · ' + r.damage + ' de daño',
          crit: r.natural === 20,
          fumble: r.natural === 1,
        });
      },
      'Resolver',
    );
  },
  'save-all': async e => {
    const req = feed.find(x => x.id === Number(e.dataset.req));
    const item = pendingSaves().find(x => x.ev.id === req?.id);
    if (!item) return;
    const lines = [];
    for (const t of item.targets) {
      try {
        const r = await resolveSave(req, t.id);
        lines.push(`${r.name} ${r.success ? 'supera' : 'falla'} (${r.total}) · ${r.damage} de daño`);
      } catch (err) {
        toast(err.message);
      }
    }
    scheduleRefresh({ events: false });
    if (lines.length) toast(lines.join(' · '));
  },
  'init-party': () =>
    encounterChange(async () => {
      const t = tracker();
      for (const { row, x } of summaries())
        if (!FriendlyNPC.ownedByDM(row, party.campaign) && !t.entries.some(e => e.characterId === row.id))
          await Cloud.addCombatant(current, {
            kind: 'pc',
            character_id: row.id,
            name: row.name,
            tiebreak: x.initiative,
          });
    }),
  'init-mode': () => DmInitiative.setup(),
  'init-request': async () => {
    await actions['init-party']();
    await send('roll-request', { type: 'initiative', id: '', label: 'Iniciativa' });
    toast('Pedido enviado: las respuestas completan la iniciativa.');
  },
  'init-monster': () =>
    modal(
      'Agregar criatura',
      `${field('Nombre', 'name', '', 'text', 'required maxlength="80" placeholder="Bandido"')}<div class="form-grid">${field('Cantidad', 'count', 1, 'number', 'min="1" max="20" required')}${field('Mod. de iniciativa', 'mod', 0, 'number', 'min="-10" max="20" required')}${field('PG', 'hp', 10, 'number', 'min="1" max="99999" required')}${field('CA', 'ac', 12, 'number', 'min="1" max="40" required')}</div><label class="check"><input type="checkbox" name="hidden">Agregarlas ocultas (los jugadores no las ven hasta que las reveles)</label><p class="small">Se tira la iniciativa de cada una (d20 + modificador). Sus salvaciones usan +0 salvo que las ajustes.</p>`,
      fd =>
        encounterChange(async () => {
          const n = int(fd, 'count', 1, 20),
            mod = int(fd, 'mod', -10, 20),
            hp = int(fd, 'hp', 1, 99999),
            ac = int(fd, 'ac', 1, 40),
            name = String(fd.get('name')).trim();
          for (let i = 1; i <= n; i++)
            await Cloud.addCombatant(
              current,
              {
                kind: 'monster',
                name: n > 1 ? `${name} ${i}` : name,
                init: d20() + mod,
                tiebreak: mod,
                hidden: fd.has('hidden'),
              },
              { hp, max_hp: hp, ac, saves: {} },
            );
        }),
      'Agregar',
    ),
  'init-set': e => {
    const entry = tracker().entries.find(x => x.id === e.dataset.entry);
    modal(
      'Entrada de iniciativa',
      UIDialog.section(
        `<h3>${esc(entry.name)}</h3><div class="dialog-narrow">${field('Resultado de iniciativa', 'init', entry.init ?? '', 'number', 'min="-10" max="50" required autofocus')}</div>`,
      ),
      fd => {
        const patch = {
          init: int(fd, 'init', -10, 50),
          ...(entry.boardOnly ? { board_only: false } : {}),
        };
        return Cloud.updateCombatant(entry.id, patch).then(() => {
          const row = party?.combatants?.find(c => c.id === entry.id);
          if (row) {
            Object.assign(row, patch);
            draw();
            globalThis.Board?.onParty('combatants');
          }
        });
      },
      'Guardar',
    );
  },
  'monster-make-sheet': e => promoteMonsterToSheet(e.dataset.entry),
  'init-remove': e => encounterChange(() => removeCombatantEntry(e.dataset.entry)),
  'init-conditions': e => {
    const entry = tracker().entries.find(x => x.id === e.dataset.entry);
    modal(
      'Estados de ' + entry.name,
      `<div class="chips">${CONDITIONS.map(c => `<label class="check"><input type="checkbox" name="c" value="${c}" ${entry.conditions.includes(c) ? 'checked' : ''}>${c}</label>`).join('')}</div><p class="small">Los jugadores ven los estados de la criatura en la iniciativa.</p>`,
      fd => {
        const conditions = fd.getAll('c');
        return Cloud.updateCombatant(entry.id, { conditions }).then(() => {
          const row = party?.combatants?.find(c => c.id === entry.id);
          if (row) {
            row.conditions = conditions;
            draw();
            globalThis.Board?.onParty('combatants');
          }
        });
      },
      'Aplicar',
    );
  },
  'init-hide': e => {
    const entry = tracker().entries.find(x => x.id === e.dataset.entry);
    return encounterChange(() => Cloud.updateCombatant(entry.id, { hidden: !entry.hidden }));
  },
  'init-next': async () => {
    await refreshEnemyDamage();
    const turn = await Cloud.advanceTurn(current);
    if (turn?.id && party) {
      party.encounter = {
        ...(party.encounter || { campaign_id: current }),
        active: true,
        round: turn.round,
        current_id: turn.id,
      };
      draw();
      globalThis.Board?.onParty('encounters');
      // Monstruo sin ficha: al empezar su turno tira sus recargas y recupera las acciones legendarias.
      if (typeof MonsterRuntimeUI !== 'undefined')
        MonsterRuntimeUI.turnStarted(turn.id).catch(err => toast(err.message));
    } else {
      // Sin el turno en la respuesta (otra versión de la función), se recarga como antes.
      await refresh({ events: false });
      globalThis.Board?.onParty('encounters');
    }
  },
  'init-end': () => encounterChange(() => Cloud.endCombat(current)),
  'init-clear': () => {
    if (!confirm('¿Vaciar la iniciativa? Se quitan todas las criaturas y personajes del encuentro.')) return;
    return encounterChange(async () => {
      if (party?.encounter?.active) await Cloud.endCombat(current);
      for (const e of tracker().entries) if (!e.boardOnly) await removeCombatantEntry(e.id);
      if (party?.encounter?.initiative_mode && party.encounter.initiative_mode !== 'individual')
        await Cloud.setInitiativeOrder(current, 'individual', []);
    });
  },
  'bonus-die': e => {
    const id = e.dataset.id;
    modal(
      'Dado de bonificación para ' + targetName(id),
      `<div class="form-grid">${select(
        'Dado',
        'die',
        [4, 6, 8, 10, 12].map(d => [d, 'd' + d]),
        4,
      )}${select(
        'Para',
        'kind',
        [
          ['check', 'Pruebas de característica'],
          ['attack', 'Ataques'],
          ['save', 'Salvaciones'],
          ['any', 'Cualquier tirada'],
        ],
        'check',
      )}</div>${field('Motivo', 'reason', '', 'text', 'maxlength="200" placeholder="Por distraer al guardia"')}<fieldset class="campaign-sources"><legend>Solo para estas habilidades (opcional, en pruebas)</legend><div class="source-grid">${Rules.skills.map(([k, n]) => `<label class="check"><input type="checkbox" name="skill" value="${k}">${esc(n)}</label>`).join('')}</div></fieldset><p class="small">El jugador lo ve en su ficha y lo suma cuando tira; se gasta al usarlo.</p>`,
      fd => {
        const kind = fd.get('kind');
        return send(
          'bonus-die',
          {
            die: int(fd, 'die', 4, 12),
            kind,
            skills: kind === 'check' ? fd.getAll('skill') : [],
            reason: String(fd.get('reason')).trim(),
          },
          id,
        );
      },
      'Dar dado',
    );
  },
  inspire: async e => {
    const on = Boolean(e.dataset.on);
    await send('inspiration', { on }, e.dataset.id);
    toast(on ? 'Inspiración entregada.' : 'Inspiración retirada.');
  },
  // En combate, cada tirada de la ficha vale una vez; esto le habilita una más.
  reroll: async e => {
    await send('reroll', {}, e.dataset.id);
    toast('Le habilitaste otra tirada.');
  },
};
async function rest(type, id) {
  const targets = id ? [id] : (party?.characters || []).map(c => c.id);
  for (const t of targets) await send('rest', { type }, t);
  $('#modal').open && $('#modal').close();
  toast(`Descanso ${type === 'long' ? 'largo' : 'corto'} anunciado.`);
}

const dmPopoverTrigger = popover => document.getElementById(popover.id + '-trigger');
function positionDmPopover(popover, trigger) {
  const anchor = trigger.getBoundingClientRect();
  const { width, height } = popover.getBoundingClientRect();
  const below = innerHeight - anchor.bottom;
  const top = height + 6 > below && anchor.top > below ? anchor.top - height - 6 : anchor.bottom + 6;
  popover.style.top = Math.max(8, Math.min(top, innerHeight - height - 8)) + 'px';
  popover.style.left = Math.max(8, Math.min(anchor.right - width, innerWidth - width - 8)) + 'px';
}
function closeDmPopover(popover, returnFocus = false) {
  popover.hidePopover();
  const trigger = dmPopoverTrigger(popover);
  trigger?.setAttribute('aria-expanded', 'false');
  if (returnFocus) trigger?.focus({ preventScroll: true });
}
function toggleDmPopover(trigger) {
  const popover = document.getElementById(trigger.getAttribute('aria-controls'));
  if (popover.matches(':popover-open')) return closeDmPopover(popover, true);
  popover.showPopover({ source: trigger });
  trigger.setAttribute('aria-expanded', 'true');
  positionDmPopover(popover, trigger);
  popover.querySelector('button:not(:disabled), select, a[href], input')?.focus({ preventScroll: true });
  if (!popover.contains(document.activeElement)) popover.focus({ preventScroll: true });
}
document.addEventListener(
  'toggle',
  e => {
    if (e.target.classList?.contains('dm-popover') && e.newState === 'closed')
      dmPopoverTrigger(e.target)?.setAttribute('aria-expanded', 'false');
  },
  true,
);
function repositionDmPopover(e) {
  const popover = $('.dm-popover:popover-open');
  if (popover && !popover.contains(e.target instanceof Node ? e.target : null))
    positionDmPopover(popover, dmPopoverTrigger(popover));
}
window.addEventListener('resize', repositionDmPopover);
document.addEventListener('scroll', repositionDmPopover, true);
document.addEventListener('keydown', e => {
  const popover = $('.dm-popover:popover-open');
  if (e.key === 'Escape' && popover && !e.defaultPrevented) {
    e.preventDefault();
    closeDmPopover(popover, true);
    return;
  }
  const tab = e.target.closest('.dm-tabs [role="tab"]');
  if (!tab || e.altKey || e.ctrlKey || e.metaKey) return;
  const index = dmTabs.findIndex(([key]) => tab.id === 'dm-tab-' + key);
  const last = dmTabs.length - 1;
  const next = { ArrowLeft: index ? index - 1 : last, ArrowRight: index === last ? 0 : index + 1, Home: 0, End: last };
  if (!Object.hasOwn(next, e.key)) return;
  e.preventDefault();
  selectDmTab(dmTabs[next[e.key]][0], true);
});
document.addEventListener('click', async e => {
  const tab = e.target.closest('.dm-tabs [role="tab"]');
  if (tab) return selectDmTab(tab.id.slice('dm-tab-'.length), true);
  const trigger = e.target.closest('[data-dm-popover]');
  if (trigger && !trigger.dataset.action) return toggleDmPopover(trigger);
  const el = e.target.closest('[data-action]');
  const popover = e.target.closest('.dm-popover:popover-open');
  if (popover && (el || e.target.closest('a[href]'))) closeDmPopover(popover, true);
  if (!el || !actions[el.dataset.action]) return;
  try {
    await actions[el.dataset.action](el);
  } catch (err) {
    toast(err.message);
  }
});
document.addEventListener('change', e => {
  const id = e.target.dataset.monsterHp;
  if (!id) return;
  const entry = tracker().entries.find(x => x.id === id);
  if (!entry || e.target.value === '') return;
  const v = Math.max(0, Math.min(entry.max ?? 99999, Math.floor(Number(e.target.value))));
  Cloud.updateSecret(id, { hp: v })
    .then(() => {
      const s = party?.secrets?.find(x => x.combatant_id === id);
      if (s) {
        s.hp = v;
        draw();
        globalThis.Board?.onParty('combatant_secrets');
      }
    })
    .catch(err => toast(err.message));
});
document.addEventListener('input', e => {
  if (e.target.id === 'dm-notes') localStorage.setItem(notesKey(), e.target.value);
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'create-form') return;
  e.preventDefault();
  const fd = new FormData(e.target),
    out = $('#create-error');
  out.textContent = 'Creando…';
  Cloud.createCampaign(String(fd.get('name')).trim(), String(fd.get('display')).trim())
    .then(async c => {
      await Cloud.updateSettings(c.id, readSettings(fd));
      open(c.id);
    })
    .catch(err => (out.textContent = err.message));
});
// «dm.html#nueva» (desde el inicio de la app): la lista de mesas con el formulario para crear una. Durante la carga
// la pantalla se vuelve a dibujar varias veces (llegan otros módulos): cada vez que se dibuja, el foco vuelve ahí.
let newTableUntil = 0;
function newTable() {
  newTableUntil = performance.now() + 3000;
  actions.home();
}
function focusNewTable() {
  if (performance.now() > newTableUntil) return;
  const form = document.getElementById('create-form'),
    name = form?.querySelector('input[name=name]');
  // Solo si nada tiene el foco: no se le quita a quien ya está escribiendo en otro lado.
  if (!name || (document.activeElement && document.activeElement !== document.body)) return;
  form.scrollIntoView({ block: 'center' });
  name.focus({ preventScroll: true });
}
document.addEventListener(
  'invalid',
  e => {
    const settings = e.target.closest('#create-settings');
    if (settings) settings.open = true;
  },
  true,
);
window.addEventListener('hashchange', () => {
  const id = location.hash.includes('=') ? '' : location.hash.slice(1);
  if (id === 'nueva') newTable();
  else if (id && id !== current) open(id);
});
Cloud.onStatus(() => {});
TableExtras.install({
  refresh: () => refresh({ events: false }),
  campaignId: () => current,
  characterId: () => null,
  party: () => party,
});
addEventListener('homebrew-change', () => {
  if (party && $('[data-dm-slot="extras"]')) dmSlot('extras', TableExtras.dmHtml(party));
});
// Al volver a la pestaña (o desbloquear el celular), se pone al día con la mesa.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && current) {
    refresh({ events: true });
    syncPrepared();
  }
});
window.addEventListener('online', syncPrepared);
const hashId = location.hash.includes('=') ? '' : location.hash.slice(1);
const libraryView = new URLSearchParams(location.search).get('vista') === 'biblioteca';
const start = hashId === 'nueva' ? '' : hashId || (!libraryView && localStorage.getItem('dnd-dm-last'));
if (hashId === 'nueva') newTable();
else if (Cloud.enabled && start) open(start);
else draw();
// Si la mesa cargó antes que encuentros y sesiones (scripts posteriores), se redibuja con sus tarjetas.
document.addEventListener('DOMContentLoaded', () => {
  draw();
  syncPrepared();
});
