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

// ---------- Utilidades de interfaz ----------
function toast(msg) {
  const el = $('#toast');
  clearTimeout(toastTimer);
  el.textContent = msg;
  el.hidden = false;
  el.classList.add('visible');
  toastTimer = setTimeout(() => {
    el.classList.remove('visible');
    el.hidden = true;
  }, 4200);
}
const field = (label, name, value = '', type = 'text', extra = '') =>
  `<label class="field">${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const select = (label, name, options, value = '') =>
  `<label class="field">${label}<select name="${name}">${options.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const button = (label, action, classes = 'secondary', data = '') =>
  `<button type="button" class="button ${classes}" data-action="${action}" ${data}>${label}</button>`;
function modal(title, html, submit, saveLabel = 'Enviar') {
  const d = $('#modal');
  if (d.open) d.close();
  $('#modal-content').innerHTML =
    `<div class="modal-head"><h2 id="dialog-title">${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="Cerrar">×</button></div><form id="dialog-form"><div class="modal-body">${html}<p class="form-error" id="form-error" role="alert"></p>${submit ? `<div class="modal-actions"><button type="button" class="button secondary" data-close>Cancelar</button><button class="button" type="submit">${esc(saveLabel)}</button></div>` : ''}</div></form>`;
  $('#dialog-form').addEventListener('submit', async e => {
    e.preventDefault();
    if (!submit) return;
    const btn = e.currentTarget.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      if ((await submit(new FormData(e.currentTarget))) !== false) d.close();
    } catch (err) {
      $('#form-error').textContent = err.message;
    }
    btn.disabled = false;
  });
  d.showModal();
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
        `<label class="check"><input type="checkbox" name="source" value="${id}" ${st.sources.includes(id) ? 'checked' : ''} ${id === 'PHB' ? 'disabled' : ''}>${esc(n)}</label>`,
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
        `<label class="check"><input type="checkbox" name="abilityMethod" value="${id}" ${st.abilities.methods.includes(id) ? 'checked' : ''}>${n}</label>`,
    )
    .join(
      '',
    )}</div><div class="form-grid">${field('Valores fijos para repartir', 'abilityArray', st.abilities.array.join(', '), 'text', 'maxlength="40" placeholder="15, 14, 13, 12, 10, 8"')}${field('Puntos para comprar', 'abilityPoints', st.abilities.points, 'number', 'min="1" max="60" required')}${field('Mínimo por puntuación al tirar (0 = sin mínimo)', 'abilityRollMin', st.abilities.rollMin, 'number', 'min="0" max="18" required')}</div><p class="small">Si una tirada queda por debajo del mínimo, cuenta como el mínimo. Sin ningún método marcado se permiten todos.</p></fieldset><div class="form-grid">${field('Nivel inicial de los personajes', 'startLevel', st.startLevel, 'number', 'min="1" max="20" required')}</div><label class="field">Reglas de la casa (opcional)<textarea name="rules" maxlength="2000" placeholder="Puntos de golpe máximos en nivel 1, sin dotes, compra de puntos…">${esc(st.rules)}</textarea></label><label class="check"><input type="checkbox" name="showEnemyAC" ${st.showEnemyAC ? 'checked' : ''}>Mostrar la CA enemiga en los resultados de ataque</label>`;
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
    return {
      id: c.id,
      kind: c.kind,
      characterId: c.character_id,
      monsterId: x.monster_id || null,
      name: c.name,
      init: c.init,
      dex: c.tiebreak,
      hp: c.kind === 'monster' ? (x.hp ?? null) : null,
      max: x.max_hp ?? null,
      ac: x.ac ?? null,
      saves: x.saves || {},
      damageTraits: x.damage_traits,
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
async function encounterChange(fn) {
  await fn();
  // Los jugadores no reciben cambios de filas que dejan de ver (criaturas ocultas): este aviso los hace recargar.
  Cloud.post(current, 'encounter-sync', {}).catch(() => {});
  await refresh();
}
const notesKey = () => 'dnd-dm-notes-' + current;

// ---------- Datos ----------
const characterById = id => party?.characters.find(c => c.id === id) || party?.enemyNpcs?.find(c => c.id === id);
const summaries = () => (party?.characters || []).map(c => ({ row: c, x: PV.summarize(c.data) }));
async function send(kind, payload, target = null, visibility = 'all') {
  const ev = await Cloud.post(current, kind, payload, { target, visibility });
  feed = [ev, ...feed.filter(x => x.id !== ev.id)];
  globalThis.Board?.onRoll(
    ev,
    feed.find(r => r.id === ev.payload?.requestId),
  );
  draw();
  return ev;
}

async function open(id) {
  if (current !== id && $('#modal').open) $('#modal').close();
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
    Cloud.rememberDmTable(party.campaign);
    const stop = await Cloud.subscribe(
      id,
      (table, payload) => {
        if (id === current) return onChange(table, payload);
      },
      { role: 'dm' },
    );
    if (id !== current) return stop();
    unsubscribe = stop;
    syncPrepared();
    refreshEnemyDamage();
  } catch (e) {
    if (id !== current) return;
    error = e.message;
  }
  draw();
}
function syncPrepared() {
  if (party && typeof Encounters !== 'undefined') return Encounters.sync(current);
}
async function refresh() {
  const id = current;
  try {
    const data = await Promise.all([Cloud.party(id), Cloud.events(id, 100)]);
    if (id !== current) return;
    [party, feed] = data;
    DmInitiative.onFeed(feed);
    error = '';
  } catch (e) {
    if (id !== current) return;
    error = e.message;
  }
  draw();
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
    globalThis.Board?.onParty(table);
    return current ? Promise.all([refresh().then(refreshEnemyDamage), syncPrepared()]) : Promise.resolve();
  }
  globalThis.Board?.onParty(table);
  if (table === 'presence') {
    online = payload;
    draw();
    return;
  }
  if (table === 'characters' && party) {
    const row = payload.eventType === 'DELETE' ? payload.old : payload.new;
    party.characters = party.characters.filter(c => c.id !== row.id);
    party.enemyNpcs = (party.enemyNpcs || []).filter(c => c.id !== row.id);
    if (payload.eventType !== 'DELETE') {
      const roster = FriendlyNPC.enemyOfDM(row, party.campaign) ? party.enemyNpcs : party.characters;
      roster.push(row);
      roster.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    }
    draw();
  } else if (table === 'events' && payload.eventType === 'INSERT') {
    const ev = payload.new;
    feed = [ev, ...feed.filter(x => x.id !== ev.id)].slice(0, 200);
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
            .then(refresh)
            .catch(err => toast(err.message));
      }
      DmInitiative.onFeed(feed);
      toast(`${ev.payload.character}: ${ev.payload.label} ${ev.payload.total}`);
    }
    draw();
  } else refresh();
}

// ---------- Vistas ----------
function draw() {
  $('#breadcrumb').textContent = party?.campaign.name || 'Tus mesas';
  document.title = (party ? party.campaign.name + ' · ' : '') + 'Pantalla del DM';
  if (!Cloud.enabled) {
    $('#main').innerHTML =
      `<section class="card"><h1>Mesa compartida no configurada</h1><p>Para usar la pantalla del DM, quien publica la aplicación tiene que completar <code>config.js</code> con un proyecto de Supabase. Los pasos están en el README, sección «Mesa compartida».</p></section>${typeof EncounterGeneratorUI !== 'undefined' ? EncounterGeneratorUI.card() : ''}`;
    return;
  }
  if (!current) return drawHome();
  if (!party)
    return ($('#main').innerHTML =
      `<section class="card"><p>${error ? esc(error) : 'Cargando la mesa…'}</p>${error ? button('Volver a mis mesas', 'home') : ''}</section>`);
  const roster = summaries();
  const allies = roster.filter(({ row }) => FriendlyNPC.ownedByDM(row, party.campaign));
  const list = roster.filter(({ row }) => !FriendlyNPC.ownedByDM(row, party.campaign));
  const t = tracker();
  const mobile =
    navigator.userAgentData?.mobile ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const playerScreen = mobile
    ? ''
    : `<a class="button secondary player-screen-link" href="./board.html?players=1#${encodeURIComponent(current)}" target="_blank" rel="noopener">Pantalla para jugadores</a>`;
  $('#main').innerHTML =
    `<div class="dm-head"><div><p class="eyebrow">MESA EN VIVO · ${list.length} ficha${list.length === 1 ? '' : 's'}</p><h1>${esc(party.campaign.name)}</h1><p class="small muted">${settingsSummary(Cloud.cleanSettings(party.campaign.settings))}</p></div><div class="dm-code"><span>CÓDIGO</span><b>${esc(party.campaign.code)}</b>${button('Copiar', 'copy-code', 'secondary', `data-code="${esc(party.campaign.code)}"`)}</div><div class="dm-toolbar">${button('Pedir tirada a todos', 'request', '')}${button('Tablero', 'board-open', '')}${playerScreen}${button('Mensaje a todos', 'message')}${button('Descanso corto', 'rest-short')}${button('Descanso largo', 'rest-long')}<details class="dm-menu"><summary class="button secondary">Mesa ▾</summary><div class="dm-menu-list">${button('Ajustes de la mesa', 'settings')}${UIStyle.field()}${button('Exportar campaña', 'export-campaign')}${button('Mis mesas', 'home')}${button('Eliminar mesa', 'delete-table', 'danger', `data-id="${esc(party.campaign.id)}" data-name="${esc(party.campaign.name)}"`)}</div></details></div></div>
  ${error ? `<div class="banner"><p>${esc(error)}</p>${button('Reintentar', 'refresh')}</div>` : ''}
  <div class="dm-layout"><div class="stack dm-main">
    <div class="party-grid">${
      list.length
        ? list
            .map(({ row, x }) =>
              PV.card(x, {
                owner: party.members.find(m => m.user_id === row.owner_id)?.display_name,
                showGold: true,
                online: online.some(p => p.characterId === row.id),
                actions: `<div class="party-actions">${button('PG', 'hp', 'secondary', `data-id="${row.id}"`)}${button('Estados', 'conditions', 'secondary', `data-id="${row.id}"`)}${button(`${UIIcons.html('favorite')} ${x.heroic ? 'Quitar' : 'Insp.'}`, 'inspire', 'secondary', `data-id="${row.id}" data-on="${x.heroic ? '' : '1'}"`)}${button('Tirada', 'request', 'secondary', `data-id="${row.id}"`)}${button('Más ▾', 'more', 'secondary', `data-id="${row.id}"`)}</div>`,
              }),
            )
            .join('')
        : `<section class="card"><h2>Esperando a la party</h2><p>Cada jugador abre su ficha, entra en <b>Mesa</b> y escribe el código <b class="table-code">${esc(party.campaign.code)}</b>.</p></section>`
    }</div>
    ${feedCard()}
  </div><div class="stack dm-combat">
    ${savesCard()}
    ${DmFriendlyUI.card(allies, t.entries)}
    ${DmFriendlyUI.card(
      (party.enemyNpcs || []).map(row => ({ row, x: PV.summarize(row.data) })),
      t.entries,
      true,
    )}
    ${initiativeCard(t)}
    ${typeof Encounters !== 'undefined' ? Encounters.card() : ''}
    ${typeof DmTools !== 'undefined' ? DmTools.tools() : ''}
  </div><div class="stack dm-side">
    ${typeof Sessions !== 'undefined' ? Sessions.card() : ''}
    ${typeof LibraryUI !== 'undefined' ? LibraryUI.card() : ''}
    <section class="card"><div class="card-header"><h2>Notas del DM</h2></div><label class="field"><span class="visually-hidden">Notas privadas</span><textarea id="dm-notes" style="min-height:160px" placeholder="Solo se guardan en este dispositivo.">${esc(localStorage.getItem(notesKey()) || '')}</textarea></label></section>
  </div><div class="stack dm-wide">
    ${typeof DmTools !== 'undefined' ? DmTools.chronicle() : ''}
    <div class="dm-pair">${TableExtras.dmHtml(party)}</div>
  </div></div>`;
  globalThis.Board?.refresh();
}

function drawHome() {
  const tables = Cloud.dmTables();
  // Primero las mesas existentes (lo más común); después crear una nueva con ajustes plegados.
  const list = tables.length
    ? `<div class="dm-table-grid">${tables
        .map(
          x =>
            `<section class="card dm-table-card"><p class="eyebrow">MESA</p><h2>${esc(x.name)}</h2><p class="small muted">Código <b class="table-code">${esc(x.code)}</b></p><div class="actions">${button('Abrir', 'open', '', `data-id="${x.id}"`)}${button('Olvidar', 'forget', 'text-btn', `data-id="${x.id}"`)}${button('Eliminar', 'delete-table', 'text-btn danger-text', `data-id="${x.id}" data-name="${esc(x.name)}"`)}</div></section>`,
        )
        .join('')}</div>`
    : '<p class="muted">Tus mesas aparecen acá al entrar con tu acceso de DM.</p>';
  $('#main').innerHTML =
    `<div class="heading"><div><p class="eyebrow">PANTALLA DEL DM</p><h1>Tus mesas.</h1><p>Creá una mesa, compartí el código con la party y seguí sus fichas en vivo.</p></div></div>
  ${list}
  ${typeof EncounterGeneratorUI !== 'undefined' ? EncounterGeneratorUI.card() : ''}
  <section class="card section-space dm-new"><h2>Nueva mesa</h2><form id="create-form" class="stack"><div class="form-grid">${field('Nombre de la campaña', 'name', '', 'text', 'required maxlength="100" placeholder="La maldición de Strahd"')}${field('Tu nombre', 'display', 'DM', 'text', 'maxlength="100"')}</div><details class="battle-rule"><summary>Libros, nivel inicial y reglas de la casa (opcional)</summary><div class="section-space">${settingsFields()}</div></details><div class="actions"><button class="button" type="submit">Crear mesa</button>${button('Restaurar copia de campaña', 'import-campaign')}</div><p class="form-error" id="create-error" role="alert">${esc(error)}</p></form></section>
  <p class="small muted section-space">Tu acceso de DM queda guardado en este navegador. Guardalo con tu email para usarlo desde otro dispositivo.</p>${AccountUI.card('account')}`;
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
function pendingSaves() {
  const done = new Set(
    feed.filter(e => e.kind === 'creature-save-result').map(e => e.payload.requestId + ':' + e.payload.targetId),
  );
  return feed
    .filter(e => e.kind === 'creature-save')
    .map(e => ({ ev: e, targets: (e.payload.targets || []).filter(t => !done.has(e.id + ':' + t.id)) }))
    .filter(x => x.targets.length && tracker().entries.some(c => x.targets.some(t => t.id === c.id)));
}
function pendingZoneTriggers() {
  const done = new Set(feed.filter(e => e.kind === 'spell-zone-resolved').map(e => e.payload.key));
  return feed.filter(e => e.kind === 'spell-zone-trigger' && !done.has(e.payload.key));
}
function savesCard() {
  const list = pendingSaves(),
    zones = pendingZoneTriggers();
  if (!list.length && !zones.length) return '';
  const ABIL = { str: 'FUE', dex: 'DES', con: 'CON', int: 'INT', wis: 'SAB', cha: 'CAR' };
  const timing = {
    start: 'inicio del turno',
    end: 'fin del turno',
    enter: 'entró en la zona',
    travel: 'se movió por la zona',
  };
  return `<section class="card saves-card"><div class="card-header"><h2>${zones.length ? 'Salvaciones y zonas pendientes' : 'Salvaciones pendientes'}</h2></div>${zones
    .map(ev => {
      const p = ev.payload,
        target = p.targets?.[0];
      if (!target) return '';
      const save = p.ability ? ` · ${ABIL[p.ability] || esc(p.ability)} CD ${esc(p.dc)}` : '';
      return `<div class="feature"><div class="list-row"><span><b>${esc(p.spell)} · ${esc(target.name)}</b><br><small>${timing[p.phase] || 'zona'}${p.formula ? ' · ' + esc(p.formula + ' ' + p.types) : ''}${save}</small></span>${button('Resolver', 'zone-resolve', 'secondary', `data-req="${ev.id}"`)}</div></div>`;
    })
    .join('')}${list
    .map(
      ({ ev, targets }) =>
        `<div class="feature"><p><b>${esc(ev.payload.caster)}</b> lanzó <b>${esc(ev.payload.spell)}</b>: ${ABIL[ev.payload.ability] || esc(ev.payload.ability)} CD ${esc(ev.payload.dc)} · ${esc(ev.payload.damage)} de daño${ev.payload.half ? ' (mitad si salva)' : ''}</p><div class="party-list">${targets
          .map(t => {
            const c = tracker().entries.find(x => x.id === t.id);
            return `<div class="list-row"><span>${esc(t.name)} <small class="muted">${c ? sign(c.saves?.[ev.payload.ability] ?? 0) : ''}</small></span>${button('Resolver', 'save-resolve', 'secondary', `data-req="${ev.id}" data-target="${t.id}"`)}</div>`;
          })
          .join(
            '',
          )}</div>${targets.length > 1 ? `<div class="actions">${button('Tirar todas', 'save-all', '', `data-req="${ev.id}"`)}</div>` : ''}</div>`,
    )
    .join('')}</section>`;
}
const resolvingZones = new Set();
async function resolveZoneTrigger(ev, ownDamage, ownSave) {
  const p = ev.payload,
    target = p.targets?.[0];
  if (!target || resolvingZones.has(ev.id) || !pendingZoneTriggers().some(z => z.id === ev.id)) return;
  resolvingZones.add(ev.id);
  try {
    let damage = ownDamage;
    if (damage == null) {
      const expression = String(p.formula || '');
      const dice = expression.match(/\d+d\d+/g) || [];
      if (expression && !/^(?:\d{1,3}|\d+d\d+(?:\+\d+d\d+)*(?:\+\d{1,3})?)$/.test(expression))
        throw Error('La fórmula requiere un resultado manual.');
      const counts = dice.map(term => term.split('d').map(Number));
      if (counts.reduce((n, [count]) => n + count, 0) > 500 || counts.some(([, sides]) => sides < 2 || sides > 1000))
        throw Error('La fórmula requiere un resultado manual.');
      const bonus = Number(expression.split('+').at(-1)) || 0;
      damage = dice.reduce((sum, term) => sum + MonsterUI.rollDice(term).total, bonus);
    }
    let result;
    const request = { ...p, damage, source: p.spell, characterId: target.character, zoneTrigger: p.key };
    if (p.ability && target.id && !target.character) {
      result = await resolveSave({ ...ev, payload: request }, target.id, ownSave);
      damage = result.damage;
    } else if (p.ability && target.character) {
      await send('area-save', request, target.character);
    } else if (target.character && damage) {
      await send('damage', { ...request, amount: damage, type: Defenses.normalize(p.types) }, target.character);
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
    await refresh();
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
  if (!c || !t) throw Error('Esa criatura ya no está en el encuentro.');
  const bonus = Number(c.saves?.[p.ability] ?? 0),
    natural = own ?? d20(),
    total = natural + bonus,
    // Paralizada, aturdida, inconsciente o petrificada: falla sola las salvaciones de FUE y DES.
    out =
      ['str', 'dex'].includes(p.ability) &&
      ['Paralizado', 'Aturdido', 'Inconsciente', 'Petrificado'].some(x => (c.conditions || []).includes(x)),
    success = !out && natural !== 1 && (natural === 20 || total >= Number(p.dc));
  const lure = p.spellId === 'lightning-lure' && p.board;
  let movement;
  if (lure) {
    try {
      movement = await globalThis.Board?.resolveSpellSave(current, p, { combatant: targetId }, { saved: success });
    } catch (err) {
      toast(err.message);
    }
  }
  const damage = Defenses.monsterDamage(
      c.damageTraits,
      Defenses.partsAfterSave(
        Defenses.partsOf({ ...p, amount: lure && movement?.damageAllowed === false ? 0 : p.damage }).map(part => ({
          ...part,
          magical: p.magical === true || !!p.spellId,
        })),
        success,
        p.half,
      ),
    ),
    hp = Math.max(0, (c.hp ?? 0) - damage);
  if (damage) await Cloud.updateSecret(c.id, { hp });
  if (!success && p.spellId === 'thunderous-smite')
    await Cloud.updateCombatant(c.id, { conditions: [...new Set([...(c.conditions || []), 'Derribado'])] });
  const max = c.max || 1,
    status =
      hp <= 0
        ? 'derrotado'
        : hp * 4 < max
          ? 'a punto de caer'
          : hp * 2 < max
            ? 'malherido'
            : hp < max
              ? 'herido'
              : 'ileso';
  await send('creature-save-result', {
    requestId: req.id,
    targetId,
    name: t.name,
    spell: p.spell,
    roll: natural,
    total,
    success,
    damage,
    status,
  });
  if (p.board && !lure)
    globalThis.Board?.resolveSpellSave(
      current,
      p,
      { combatant: targetId },
      {
        saved: success,
        destroyed: damage > 0 && Number(c.hp) > 0 && hp === 0,
      },
    ).catch(err => toast(err.message));
  return { name: t.name, natural, total, success, damage };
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
      const sub = x
        ? `${x.hp ?? '—'}/${x.maxHP} PG · CA ${x.ac}${x.conditions.length ? ' · ' + esc(x.conditions.join(', ')) : ''}`
        : `CA ${e.ac ?? '—'} · ${STATUS_LABEL[e.status] || e.status}${e.hidden ? ' · oculta' : ''}${e.conditions.length ? ' · ' + esc(e.conditions.join(', ')) : ''}${e.max ? `<span class="monster-hpbar" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, Math.round(((e.hp ?? e.max) / e.max) * 100)))}%"></i></span>` : ''}`;
      const down = x ? x.hp === 0 : e.hp === 0;
      return `<li class="${e.id === t.entries[t.turn]?.id ? 'current' : ''} ${down ? 'down' : ''} ${e.kind === 'pc' ? 'pc' : ''} ${e.hidden ? 'hidden-combatant' : ''}"><span class="init">${t.mode === 'individual' ? (e.init ?? '-') : i + 1}</span><span class="who"><b>${e.monsterId ? `<button type="button" class="text-btn monster-name" data-action="monster-open" data-entry="${e.id}">${esc(e.name)}</button>` : esc(e.name)}</b><small>${sub}</small></span><span class="monster-hp">${
        e.kind === 'pc'
          ? `<span class="init-actions">${FriendlyNPC.ownedByDM(pc || {}, party.campaign) ? button('Controlar', 'npc-control', 'text-btn', `data-id="${e.characterId}"`) : ''}${button('Init', 'init-set', 'text-btn', `data-entry="${e.id}"`)}`
          : e.characterId
            ? `<span class="init-actions">${button('Controlar', 'npc-control', 'text-btn', `data-id="${e.characterId}"`)}${button('Init', 'init-set', 'text-btn', `data-entry="${e.id}"`)}${button(e.hidden ? 'Mostrar' : 'Ocultar', 'init-hide', 'text-btn', `data-entry="${e.id}"`)}`
            : `<label class="hp-edit"><span>PG</span><input type="number" aria-label="PG de ${esc(e.name)}" data-monster-hp="${e.id}" value="${e.hp ?? ''}" min="0" max="99999"><span>/ ${e.max ?? '—'}</span></label><span class="init-actions">${button('Init', 'init-set', 'text-btn', `data-entry="${e.id}"`)}${button('Estados', 'init-conditions', 'text-btn', `data-entry="${e.id}"`)}${button(e.hidden ? 'Mostrar' : 'Ocultar', 'init-hide', 'text-btn', `data-entry="${e.id}"`)}`
      }${button('×', 'init-remove', 'text-btn', `data-entry="${e.id}" aria-label="Quitar ${esc(e.name)}"`)}</span></span></li>`;
    })
    .join('');
  return `<section class="card"><div class="card-header"><h2>Iniciativa${t.round ? ' · ronda ' + t.round : ''}</h2><span class="small muted">${DmInitiative.labels[t.mode]}</span></div>
  <div class="initiative-tools">${button('Agregar party', 'init-party')}${t.mode === 'individual' ? button('Pedir iniciativa', 'init-request') : ''}${party.encounter?.active ? '' : button('Modo de iniciativa', 'init-mode')}${button('Monstruo del SRD', 'init-monster-srd')}${button('Criatura propia', 'init-monster')}${participants.some(e => e.hidden) ? button('Revelar ocultas', 'init-reveal') : ''}</div>
  ${typeof MonsterUI !== 'undefined' ? MonsterUI.difficultyLine({ ...t, entries: participants }) : ''}${items ? `<ol class="initiative-list section-space">${items}</ol>` : '<p class="muted section-space">Agregá a la party y a las criaturas. Las tiradas de iniciativa de los jugadores se completan solas.</p>'}
  ${participants.length ? `<div class="actions section-space">${button(t.turn < 0 ? 'Empezar combate' : 'Siguiente turno', 'init-next', '')}${t.turn >= 0 ? button('Terminar combate', 'init-end') : ''}${button('Vaciar', 'init-clear')}</div><p class="small muted">Cuando un jugador toca «Terminar turno», la iniciativa avanza sola. Los turnos de criaturas los pasás vos.</p>` : ''}</section>`;
}

function feedCard() {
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
            `<span class="chip ${dc ? (r.payload.total >= dc ? 'selected' : 'warn') : ''}">${esc(r.payload.character)}: ${esc(r.payload.total)}${r.payload.physical ? ' · físico' : ''}</span>`,
        );
        extra = rs.length
          ? `<div class="chips">${rs.join('')}</div>`
          : '<p class="small muted">Esperando respuestas…</p>';
      }
      if (e.kind === 'area-save') {
        const r = (responses.get(e.id) || [])[0];
        extra = r
          ? `<div class="chips"><span class="chip ${r.payload.saved ? 'selected' : 'warn'}">${esc(r.payload.character)}: ${esc(r.payload.total)}${r.payload.physical ? ' · físico' : ''} · ${r.payload.saved ? 'salva' : 'falla'} · ${esc(r.payload.damage ?? 0)} de daño</span></div>`
          : '<p class="small muted">Esperando la salvación…</p>';
      }
      const time = new Date(e.created_at).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
      return `<div class="log-item"><time>${esc(time)}</time><div><p>${PV.eventText(e, party)}${e.visibility !== 'all' ? ' <span class="muted small">(privado)</span>' : ''}${e.kind !== 'roll' && e.kind !== 'roll-response' && e.target_character && e.applied_at === null && Cloud.COMMANDS.includes(e.kind) ? ' <span class="muted small">· pendiente</span>' : ''}</p>${extra}</div></div>`;
    })
    .join('');
  return `<section class="card"><div class="card-header"><h2>En la mesa</h2>${button('Tirar dados', 'dice')}</div><div class="log table-feed">${items || '<p class="muted">Las tiradas de la party y tus órdenes aparecerán acá.</p>'}</div></section>`;
}

// ---------- Acciones ----------
function targetName(id) {
  return id ? characterById(id)?.name || 'Personaje' : 'toda la party';
}
const actions = {
  home: () => {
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
      '<p>Creá una mesa nueva con los mapas, el diario de campaña, el homebrew de la mesa y los encuentros preparados de la copia.</p>' +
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
      'Eliminar «' + name + '»',
      `<p>Se borran para siempre la mesa, su código, las fichas compartidas en ella y todo el historial de tiradas y órdenes. <b>Las fichas siguen en los dispositivos de cada jugador</b> y pueden unirse a otra mesa.</p>${field('Escribí el nombre de la mesa para confirmar', 'confirm', '', 'text', 'required autocomplete="off"')}`,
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
    );
  },
  forget: e => {
    Cloud.forgetDmTable(e.dataset.id);
    draw();
  },
  refresh,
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
    const choose = e.dataset.targets === '1';
    const board = globalThis.Board?._state();
    const onMap = new Set(board?.tokens.filter(t => t.map_id === board.mapId).map(t => t.character_id));
    const roster = [...party.characters].sort((a, b) => Number(onMap.has(b.id)) - Number(onMap.has(a.id)));
    const targetFields = choose
      ? '<fieldset><legend>Personajes</legend>' +
        roster
          .map(
            c =>
              '<label class="check"><input type="checkbox" name="target" value="' +
              esc(c.id) +
              '" ' +
              (!id || id === c.id ? 'checked' : '') +
              '>' +
              esc(c.name) +
              '</label>',
          )
          .join('') +
        '</fieldset>'
      : '';
    const opts = [
      ['initiative:', 'Iniciativa'],
      ...Rules.skills.map(([k, n]) => ['skill:' + k, n]),
      ...Object.entries(Rules.attrs).map(([k, n]) => ['save:' + k, 'Salvación de ' + n]),
      ...Object.entries(Rules.attrs).map(([k, n]) => ['ability:' + k, 'Prueba de ' + n]),
    ];
    modal(
      'Pedir tirada a ' + targetName(id),
      `${targetFields}${select('Tirada', 'what', opts, 'skill:perception')}<div class="form-grid">${field('CD (opcional)', 'dc', '', 'number', 'min="1" max="40"')}</div><label class="check"><input type="checkbox" name="showDc">Mostrar la CD a los jugadores</label><label class="check"><input type="checkbox" name="secret">Respuestas solo para el DM</label>`,
      fd => {
        const [type, key] = String(fd.get('what')).split(':'),
          label = opts.find(o => o[0] === fd.get('what'))[1];
        const chosen = choose ? roster.filter(c => fd.getAll('target').includes(c.id)).map(c => c.id) : null;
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
          chosen ? (chosen.length === 1 ? chosen[0] : null) : id,
        );
      },
    );
  },
  give: e => {
    const id = e.dataset.id,
      x = PV.summarize(characterById(id).data),
      names = { pp: 'Platino', gp: 'Oro', ep: 'Electro', sp: 'Plata', cp: 'Cobre' };
    modal(
      'Monedas y objetos · ' + targetName(id),
      `<p class="small">Bolsa actual: <b>${esc(PV.goldText(x.gold))}</b></p><h3>Monedas</h3><div class="actions"><label class="check"><input type="radio" name="mode" value="give" checked>Dar</label><label class="check"><input type="radio" name="mode" value="take">Cobrar</label></div><div class="form-grid">${['pp', 'gp', 'ep', 'sp', 'cp'].map(k => field(names[k], k, '', 'number', 'min="0" max="999999"')).join('')}</div><p class="small">Al cobrar, la ficha paga con las monedas que tenga y recibe el cambio.</p><h3>Objeto para entregar</h3>${ItemRef.picker('item').replace(' required', '')}<div class="form-grid">${field('Cantidad', 'qty', 1, 'number', 'min="1" max="999"')}</div><label class="field">Notas<textarea name="notes" maxlength="2000"></textarea></label>`,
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
      `<label class="field">Texto<textarea name="text" maxlength="2000" required></textarea></label><p class="small">${id ? 'Solo lo ven ese jugador y vos.' : 'Lo ve toda la party.'}</p>`,
      fd => send('note', { text: String(fd.get('text')).trim() }, id, id ? 'target' : 'all'),
    );
  },
  more: e => {
    const id = e.dataset.id,
      row = characterById(id);
    modal(
      targetName(id),
      `<div class="actions">${button('↻ Otra tirada', 'reroll', 'secondary', `data-id="${id}" title="En combate, cada ataque o conjuro se tira una vez: esto le permite repetir una"`)}${button('Dado del DM', 'bonus-die', 'secondary', `data-id="${id}"`)}${button('Oro y objetos', 'give', 'secondary', `data-id="${id}"`)}${button('Mensaje privado', 'message', 'secondary', `data-id="${id}"`)}</div><div class="actions section-space">${button('Descanso corto', 'rest-short', 'secondary', `data-id="${id}"`)}${button('Descanso largo', 'rest-long', 'secondary', `data-id="${id}"`)}${button('Habilitar subida de nivel', 'level', 'secondary', `data-id="${id}"`)}</div><div class="divider"></div><p class="small">Quitar la ficha de la mesa no la borra del dispositivo del jugador.</p>${button('Quitar de la mesa', 'kick', 'secondary', `data-id="${id}"`)}<p class="small muted section-space">Última actualización: ${esc(new Date(row.updated_at).toLocaleString('es-AR'))}</p>`,
      () => true,
      'Cerrar',
    );
  },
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
          { character: 'DM', label: String(fd.get('label')).trim() || n + 'd' + die, rolls, bonus: mod, total },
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
      `${t.name}: salvación (${req.payload.spell})`,
      `<p>CD <b>${esc(req.payload.dc)}</b> · bono de la criatura <b>${sign(c.saves?.[req.payload.ability] ?? 0)}</b> · ${esc(req.payload.damage)} de daño${req.payload.half ? ' (mitad si salva)' : ''}.</p>${field('Mi d20 (opcional: si lo tiré en la mesa)', 'own', '', 'number', 'min="1" max="20" inputmode="numeric"')}<p class="small">Sin dado propio, la pantalla tira por la criatura.</p>`,
      async fd => {
        const own = fd.get('own') ? int(fd, 'own', 1, 20) : null;
        const r = await resolveSave(req, t.id, own);
        await refresh();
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
      const r = await resolveSave(req, t.id);
      lines.push(`${r.name} ${r.success ? 'supera' : 'falla'} (${r.total}) · ${r.damage} de daño`);
    }
    await refresh();
    toast(lines.join(' · '));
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
      'Iniciativa de ' + entry.name,
      field('Resultado', 'init', entry.init ?? '', 'number', 'min="-10" max="50" required autofocus'),
      fd =>
        encounterChange(() =>
          Cloud.updateCombatant(entry.id, {
            init: int(fd, 'init', -10, 50),
            ...(entry.boardOnly ? { board_only: false } : {}),
          }),
        ),
      'Guardar',
    );
  },
  'init-remove': e => encounterChange(() => Cloud.removeCombatant(e.dataset.entry)),
  'init-conditions': e => {
    const entry = tracker().entries.find(x => x.id === e.dataset.entry);
    modal(
      'Estados de ' + entry.name,
      `<div class="chips">${CONDITIONS.map(c => `<label class="check"><input type="checkbox" name="c" value="${c}" ${entry.conditions.includes(c) ? 'checked' : ''}>${c}</label>`).join('')}</div><p class="small">Los jugadores ven los estados de la criatura en la iniciativa.</p>`,
      fd => encounterChange(() => Cloud.updateCombatant(entry.id, { conditions: fd.getAll('c') })),
      'Aplicar',
    );
  },
  'init-hide': e => {
    const entry = tracker().entries.find(x => x.id === e.dataset.entry);
    return encounterChange(() => Cloud.updateCombatant(entry.id, { hidden: !entry.hidden }));
  },
  'init-next': async () => {
    await refreshEnemyDamage();
    await encounterChange(() => Cloud.advanceTurn(current));
  },
  'init-end': () => encounterChange(() => Cloud.endCombat(current)),
  'init-clear': () => {
    if (!confirm('¿Vaciar la iniciativa? Se quitan todas las criaturas y personajes del encuentro.')) return;
    return encounterChange(async () => {
      if (party?.encounter?.active) await Cloud.endCombat(current);
      for (const e of tracker().entries) if (!e.boardOnly) await Cloud.removeCombatant(e.id);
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

// El menú de la mesa se abre hacia el lado con espacio (en celulares quedaba fuera de la pantalla).
document.addEventListener(
  'toggle',
  e => {
    const menu = e.target;
    if (!menu.classList?.contains('dm-menu') || !menu.open) return;
    const list = menu.querySelector('.dm-menu-list');
    list.style.left = '0';
    list.style.right = 'auto';
    if (list.getBoundingClientRect().right > innerWidth - 8) {
      list.style.left = 'auto';
      list.style.right = '0';
    }
  },
  true,
);
document.addEventListener('click', async e => {
  document.querySelectorAll('.dm-menu[open]').forEach(m => {
    if (!m.contains(e.target) || (e.target.closest('.dm-menu-list') && !e.target.closest('.ui-field'))) m.open = false;
  });
  if (e.target.closest('[data-close]')) return $('#modal').close();
  const el = e.target.closest('[data-action]');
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
  encounterChange(() => Cloud.updateSecret(id, { hp: v })).catch(err => toast(err.message));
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
window.addEventListener('hashchange', () => {
  const id = location.hash.includes('=') ? '' : location.hash.slice(1);
  if (id === 'nueva') newTable();
  else if (id && id !== current) open(id);
});
Cloud.onStatus(() => {});
TableExtras.install({ refresh: () => refresh(), campaignId: () => current, characterId: () => null });
// Al volver a la pestaña (o desbloquear el celular), se pone al día con la mesa.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && current) {
    refresh();
    syncPrepared();
  }
});
window.addEventListener('online', syncPrepared);
const hashId = location.hash.includes('=') ? '' : location.hash.slice(1);
const start = hashId === 'nueva' ? '' : hashId || localStorage.getItem('dnd-dm-last');
if (hashId === 'nueva') newTable();
else if (Cloud.enabled && start) open(start);
else draw();
// Si la mesa cargó antes que encuentros y sesiones (scripts posteriores), se redibuja con sus tarjetas.
document.addEventListener('DOMContentLoaded', () => {
  draw();
  syncPrepared();
});
