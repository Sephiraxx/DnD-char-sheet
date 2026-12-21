/* Sección Mesa del jugador: unirse con un código, ver la party en vivo, tiradas compartidas y órdenes del DM. */
const TableUI = (() => {
  'use strict';
  const PV = PartyView;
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
  let party = null,
    feed = [],
    loading = false,
    refreshSequence = 0,
    error = '',
    unsubscribe = null,
    online = [],
    booted = false,
    observedTurn = null;
  const castRequestIds = new Map();
  const saveWatchers = new Set();
  const autoSaving = new Set();
  const link = () => Cloud.link(KEY);
  const isDmEnemy = () => Boolean(state?.enemyNpc === true && party?.viewerIsDM);
  function rememberRequest(ev) {
    if (!ev || typeof ev !== 'object' || ev.id == null) return ev;
    feed = [ev, ...feed.filter(x => x.id !== ev.id)].slice(0, 100);
    globalThis.Board?.onRoll(ev);
    if (ev.payload?.board?.castId) {
      castRequestIds.set(ev.id, ev.payload.board.castId);
      if (castRequestIds.size > 200) castRequestIds.delete(castRequestIds.keys().next().value);
    }
    return ev;
  }
  function watchSaves(requestIds, fn) {
    const watcher = { requestIds, fn };
    saveWatchers.add(watcher);
    const replay = requestId => {
      for (const ev of feed) {
        if (
          (ev.kind === 'creature-save-result' || ev.kind === 'roll-response') &&
          (requestId == null ? requestIds.has(ev.payload?.requestId) : ev.payload?.requestId === requestId)
        )
          fn(ev);
      }
    };
    replay();
    const unwatch = () => saveWatchers.delete(watcher);
    unwatch.replay = replay;
    return unwatch;
  }
  // Lo que se eligió en el tablero (objetivo, distancia, flanqueo): las ventanas de ataque lo usan.
  let boardCtx = null;
  const boardContext = () => boardCtx;
  const preferredTarget = list =>
    list.find(f => f.id === (f.player ? boardCtx?.characterId : boardCtx?.combatantId))?.id || list[0]?.id;

  // Ids de órdenes ya aplicadas en este dispositivo, para no aplicarlas dos veces.
  const appliedKey = () => KEY + '-cloud-applied';
  const appliedMemory = new Map();
  function appliedIds() {
    try {
      return new Set([
        ...(state.dmCommandsApplied || []),
        ...(appliedMemory.get(appliedKey()) || []),
        ...JSON.parse(localStorage.getItem(appliedKey()) || '[]'),
      ]);
    } catch {
      return new Set([...(state.dmCommandsApplied || []), ...(appliedMemory.get(appliedKey()) || [])]);
    }
  }
  function rememberApplied(ids) {
    const all = [...appliedIds(), ...ids].slice(-500);
    appliedMemory.set(appliedKey(), new Set(all));
    try {
      localStorage.setItem(appliedKey(), JSON.stringify(all));
    } catch {}
  }

  const STATUS = {
    idle: '',
    pending: 'Mesa: cambios por subir',
    syncing: 'Mesa: sincronizando…',
    synced: 'Mesa: sincronizada',
    offline: 'Mesa: sin conexión, se subirá luego',
    conflict: 'Mesa: hay dos versiones de la ficha. Tocá para revisarlas.',
    removed: 'Mesa: la ficha ya no está en la mesa',
  };
  function showStatus(s = Cloud.status()) {
    let el = document.getElementById('cloud-status');
    if (!link() && s !== 'removed') {
      el?.remove();
      return;
    }
    if (!el) {
      el = document.createElement('a');
      el.id = 'cloud-status';
      el.href = '#table';
      el.className = 'cloud-status';
      el.addEventListener('click', () => {
        if (Cloud.status() === 'conflict') connect();
      });
      document.getElementById('save-status').after(el);
    }
    el.textContent = STATUS[s] || STATUS.synced;
    el.title = el.textContent;
    el.setAttribute('aria-label', el.textContent);
    el.dataset.state = s;
  }

  function memberName(userId) {
    return party?.members.find(m => m.user_id === userId)?.display_name || '';
  }
  // Pedidos de tirada del DM que este personaje todavía no respondió.
  function openRequests() {
    const l = link();
    if (!l) return [];
    const answered = new Set(
      feed
        .filter(e => e.kind === 'roll-response' && e.payload?.characterId === l.characterId)
        .map(e => e.payload.requestId),
    );
    const recent = Date.now() - 3 * 60 * 60 * 1000;
    return feed.filter(
      e =>
        (e.kind === 'roll-request' || (e.kind === 'area-save' && e.target_character === l.characterId)) &&
        !answered.has(e.id) &&
        Checks.targets(e, l.characterId) &&
        new Date(e.created_at).getTime() > recent,
    );
  }
  function requestBanner(board = false) {
    return openRequests()
      .map(r =>
        r.kind === 'area-save'
          ? `<section class="banner request"><p><b>${PV.esc(r.payload.spell)}</b> de ${PV.esc(r.payload.caster)}: salvación de ${PV.esc(r.payload.abilityName || r.payload.ability)} CD ${PV.esc(r.payload.dc)} · ${PV.esc(r.payload.damage)} de daño${r.payload.half ? ' (mitad si salvás)' : ''}</p>${button(board ? 'Tirar' : 'Responder', 'table-answer', '', `data-id="${r.id}"`)}</section>`
          : `<section class="banner request"><p><b>El DM pide:</b> ${PV.esc(r.payload.label)}${r.payload.dc && r.payload.showDc ? ' · CD ' + PV.esc(r.payload.dc) : ''}</p>${button(board ? 'Tirar' : 'Responder', 'table-answer', '', `data-id="${r.id}"`)}</section>`,
      )
      .join('');
  }
  // ---------- Encuentro compartido (migración 004) ----------
  const CREATURE_STATUS = {
    ileso: 'Ileso',
    herido: 'Herido',
    malherido: 'Malherido',
    'a punto de caer': 'A punto de caer',
    derrotado: 'Derrotado',
  };
  function encounter(includeBoardOnly = false) {
    const enc = party?.encounter;
    const entries = Cloud.order(party?.combatants || [], enc?.active)
      .filter(c => !c.hidden && (includeBoardOnly || !c.board_only))
      .map(c => ({
        id: c.id,
        kind: c.kind,
        name: c.name,
        init: c.init,
        status: c.status,
        conditions: c.conditions || [],
        characterId: c.character_id,
        // Tipo de criatura (migración 039): marca solo el daño extra «contra» ese tipo.
        creatureType: c.creature_type || null,
        current: Boolean(enc?.active && enc.current_id === c.id),
      }));
    return {
      active: Boolean(enc?.active),
      round: enc?.round || 0,
      entries,
      mode: enc?.initiative_mode || 'individual',
    };
  }
  const isMyTurn = () => {
    const l = link();
    const enc = party?.encounter;
    return Boolean(
      l && enc?.active && party.combatants?.some(e => e.id === enc.current_id && e.character_id === l.characterId),
    );
  };
  // Objetivos posibles: criaturas visibles en pie, aliados de la mesa y vos.
  function targets() {
    const l = link();
    const enemy = state?.enemyNpc === true && party?.viewerIsDM && party.enemyNpcs?.some(c => c.id === l?.characterId);
    if (enemy)
      return {
        monsters: party.characters
          .map(row => ({ row, x: PV.rowSummary(row) }))
          .filter(({ x }) => !x.broken)
          .map(({ row, x }) => ({ id: row.id, name: row.name, player: true, ac: x.ac, status: 'Ficha' })),
        allies: party.enemyNpcs.filter(c => c.id !== l.characterId).map(c => ({ characterId: c.id, name: c.name })),
        selfId: l.characterId,
      };
    return {
      monsters: encounter(true).entries.filter(e => e.kind === 'monster' && e.status !== 'derrotado'),
      allies: (party?.characters || [])
        .filter(c => c.id !== l?.characterId)
        .map(c => ({ characterId: c.id, name: c.name })),
      selfId: l?.characterId || null,
    };
  }
  async function resolveTarget(id, total, natural, label, crit = false, roll, { publicRoll = false } = {}) {
    const player = targets().monsters.find(e => e.id === id && e.player);
    const privateRoll = isDmEnemy() && !publicRoll;
    const rollVisibility = privateRoll ? 'dm' : 'all';
    if (!player) {
      const result = await Cloud.resolveAttack(id, total, natural, label, state.name);
      const rollEvent = roll
        ? await shareRoll({ ...roll, label, total, natural, boardOnly: true }, rollVisibility)
        : null;
      if (!result || showEnemyAC()) return result ? { ...result, rollEvent } : result;
      const { ac, ...privateResult } = result;
      return { ...privateResult, rollEvent };
    }
    const hit = natural !== 1 && (crit || natural === 20 || total >= player.ac);
    const attackEvent = await Cloud.post(
      link().campaignId,
      'attack',
      {
        attacker: state.name,
        target: player.name,
        targetId: id,
        label,
        total,
        natural,
        hit,
        ...(roll && !privateRoll ? { ...roll, characterId: link().characterId } : {}),
      },
      { visibility: 'all' },
    );
    let rollEvent = null;
    if (roll && privateRoll) rollEvent = await shareRoll({ ...roll, label, total, natural, boardOnly: true }, 'dm');
    else if (roll && !privateRoll && attackEvent) {
      globalThis.Board?.onRoll(attackEvent);
      rollEvent = attackEvent;
    }
    return { hit, name: player.name, rollEvent };
  }
  const showEnemyAC = () => party?.campaign?.settings?.showEnemyAC === true;
  function checkMarkedTargetDead(combatants = party?.combatants) {
    if (!state || !combatants?.length) return;
    const mark = Effects.activeMark?.(state);
    const tid = mark?.mark?.targetId;
    if (!tid || mark.mark?.pendingMove) return;
    const foe = combatants.find(c => c.id === tid);
    if (foe && foe.status === 'derrotado') {
      let moved = false;
      commit('Objetivo marcado derrotado', s => {
        moved = Effects.onMarkTargetDown(s, tid);
      });
      if (moved) toast('Tu objetivo marcado cayó: podés usar «Mover la marca» como acción adicional.');
    }
  }
  async function damageTarget(id, amount, label, details = {}) {
    const target = targets().monsters.find(e => e.id === id);
    if (!target?.player) {
      const out = await Cloud.damageCombatant(id, amount, label, state.name, details);
      if (out?.status === 'derrotado') checkMarkedTargetDead([{ id, status: 'derrotado' }]);
      return out;
    }
    const player = target;
    if (amount > 0) await sendTo(id, 'damage', { ...details, amount, source: label });
    return { name: player.name, pending: amount > 0 };
  }
  // Curaciones, efectos y dados para otro jugador: su ficha los aplica al recibirlos.
  function sendTo(characterId, kind, payload) {
    const l = link();
    if (!l) throw Error('Unite a una mesa para afectar a otros personajes.');
    return Cloud.post(l.campaignId, kind, { ...payload, from: state.name }, { target: characterId, visibility: 'all' });
  }
  function encounterStrip(asRows = false) {
    const e = encounter();
    if (!e.entries.length) return '';
    const mine = link()?.characterId;
    const label = x =>
      `${PV.esc(x.name)}${x.characterId && x.characterId === mine ? ' (vos)' : ''}${x.kind === 'monster' ? ` <em class="status-${x.status.replace(/ /g, '-')}">${CREATURE_STATUS[x.status] || x.status}</em>` : ''}${x.conditions.length ? ` <em class="chip-conds">${PV.esc(x.conditions.join(', '))}</em>` : ''}`;
    if (asRows)
      return sheetSection(
        'Iniciativa',
        `<ol class="sheet-initiative">${e.entries.map(x => `<li class="sheet-line" ${x.current ? 'aria-current="step"' : ''}><span>${label(x)}</span>${e.mode === 'individual' ? `<b>${x.init ?? '—'}</b>` : ''}</li>`).join('')}</ol>`,
        e.active ? `<span class="sheet-meta">Ronda ${e.round}</span>` : '',
      );
    return `<div class="initiative-strip">${e.active ? `<b>Ronda ${e.round}</b>` : '<b>Iniciativa</b>'}${e.entries
      .map(
        x =>
          `<span class="chip ${x.current ? 'current' : ''} ${x.status === 'derrotado' ? 'defeated' : ''}">${e.mode === 'individual' ? (x.init ?? '—') + ' · ' : ''}${label(x)}</span>`,
      )
      .join('')}</div>`;
  }
  // Barra de iniciativa para la pantalla de combate.
  function initiativeBanner() {
    const strip = encounterStrip();
    if (!strip) return '';
    return `<section class="banner initiative-banner">${strip}${isMyTurn() ? '<p class="small"><b>Es tu turno.</b> Al tocar «Terminar turno» pasa al siguiente.</p>' : ''}</section>`;
  }

  // Pantalla inicial: unirse a una mesa antes de tener personaje.
  function welcomeCard() {
    const heading = `<h2>${UIIcons.html('table')}Unirme a una mesa</h2>`;
    if (!Cloud.enabled)
      return `<section class="ui-section home-stack">${heading}<p class="sheet-meta">La mesa compartida todavía no está configurada.</p></section>`;
    const t = Cloud.pendingTable();
    if (t)
      return `<section class="ui-section home-stack">${heading}<p><b>${PV.esc(t.name)}</b>${t.code ? ` · <code>${PV.esc(t.code)}</code>` : ''}</p><p class="sheet-meta">Tu ficha se comparte con la mesa cuando la crees.</p><details><summary>Libros y reglas de la mesa</summary><p class="sheet-meta">Nivel inicial ${t.settings.startLevel} · ${PV.esc(t.settings.sources.join(', '))}</p>${t.settings.rules ? `<p class="sheet-meta">${PV.esc(t.settings.rules)}</p>` : ''}</details><div class="sheet-cluster"><button type="button" class="ui-button ui-secondary" data-action="party-create">Crear personaje para esta mesa</button><button type="button" class="ui-button ui-quiet" data-action="table-pending-cancel">Cancelar</button></div></section>`;
    return `<section class="ui-section home-stack">${heading}<form id="table-prejoin-form" class="home-join"><label class="ui-field">Código de la mesa<input class="ui-control" name="code" required minlength="6" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="Ej. BRUMA7"></label><button class="ui-button ui-secondary" type="submit">Unirme</button><p class="form-error" id="table-prejoin-error" role="alert"></p></form></section>`;
  }
  // Libros y reglas de la mesa aplicados a una ficha que se une.
  function applySettings(settings) {
    if (!settings?.sources?.length) return;
    const before = Campaign.selected(state).slice();
    commit('Libros de la mesa aplicados', s => {
      s.campaignSources = settings.sources.slice();
      s.progression.sources = settings.sources.slice();
      Campaign.recordBooks(s, before, 'mesa');
    });
  }

  function page() {
    const intro = sheetHeading('Mesa');
    if (!Cloud.enabled)
      return `<div class="sheet-part sheet-table">${intro}${sheetSection('Mesa compartida sin configurar', '<p>Esta copia de la aplicación todavía no tiene un servidor para compartir la party. Quien la publica puede configurarlo siguiendo «Mesa compartida» en el README.</p><p class="sheet-meta">Tu ficha sigue funcionando en este dispositivo.</p>', '', 'ui-card')}</div>`;
    const l = link();
    if (!l) {
      const join = `<p>Pedile a tu DM el código de seis letras. Tu ficha se comparte con la mesa: la party y el DM ven tus PG, CA, estados y espacios. Solo vos podés editarla.</p>
        <form id="table-join-form" class="sheet-part-stack">
          <label class="ui-field">Código de la mesa<input class="ui-control table-code" name="code" type="text" required minlength="6" maxlength="6" autocomplete="off" autocapitalize="characters"></label>
          <label class="ui-field">Tu nombre (jugador)<input class="ui-control" name="display" type="text" maxlength="100" placeholder="Opcional"></label>
          <div><button class="ui-button ui-primary" type="submit">Unirme con ${PV.esc(state.name)}</button></div>
          <p class="form-error" id="table-join-error" role="alert">${PV.esc(error)}</p>
        </form><p class="sheet-meta">Tu ficha sigue guardándose en este dispositivo y funciona sin conexión. Los cambios se suben al volver.</p>`;
      return `<div class="sheet-part sheet-table">${intro}<div class="sheet-part-columns">
        ${sheetSection('Unite a una mesa', join, '', 'ui-card')}
        <div class="sheet-part-stack">${AccountUI.card('restore')}${sheetSection('¿Sos el DM?', '<p>Creá una mesa, compartí el código y seguí a la party desde tu pantalla.</p><div><a class="ui-button ui-secondary" href="./dm.html">Abrir pantalla del DM</a></div>')}</div>
      </div></div>`;
    }
    if (!party && !loading) refresh();
    const mine = l.characterId;
    const cards = party
      ? party.characters
          .map(c =>
            PV.card(PV.rowSummary(c), {
              owner: memberName(c.owner_id),
              mine: c.id === mine,
              online: online.some(p => p.characterId === c.id),
              compactId: c.id,
            }),
          )
          .join('')
      : `<p class="sheet-meta">${loading ? 'Cargando la mesa…' : PV.esc(error || 'Sin datos todavía.')}</p>`;
    const dm = party?.members.find(m => m.role === 'dm');
    const events = feed.filter(e => e.kind !== 'initiative' && e.kind !== 'encounter-sync').slice(0, 40);
    const activity = `<div class="log table-feed">${
      events
        .map(
          e =>
            `<div class="log-item"><p>${PV.eventText(e, party)}</p><time>${PV.esc(new Date(e.created_at).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }))}</time></div>`,
        )
        .join('') || '<p class="sheet-meta">Las tiradas y los avisos del DM aparecen acá.</p>'
    }</div>`;
    const rules = party ? Cloud.cleanSettings(party.campaign.settings) : null;
    const meta = `Código <b class="table-code">${PV.esc(l.code)}</b>${dm ? ' · DM: ' + PV.esc(dm.display_name || 'sin nombre') + (online.some(p => p.role === 'dm') ? ' <span class="online-dot" title="Conectado"></span>' : '') : ''}`;
    return `<div class="sheet-part sheet-table">
      ${sheetHeading(PV.esc(l.campaignName), sheetButton(UIIcons.html('table') + ' Tablero', 'board-open', 'secondary') + sheetButton('Actualizar', 'table-refresh') + sheetButton('Salir de la mesa', 'table-leave'), meta)}
      ${error && party ? `<div class="banner"><p>${PV.esc(error)}</p></div>` : ''}
      ${requestBanner()}
      <div class="sheet-part-columns"><div class="sheet-part-stack">
        ${sheetSection('La party', cards)}
        ${sheetSection('Actividad de la mesa', activity, sheetButton('Tirar dados', 'dice'))}
        ${AccountUI.card('account')}
      </div><div class="sheet-part-stack">
        ${encounterStrip(true)}
        ${party ? TableExtras.playerHtml(party, mine) : ''}
        ${rules ? sheetSection('Reglas de la mesa', `<p class="sheet-meta">Libros de la mesa: ${PV.esc(rules.sources.join(', '))}</p>${rules.rules ? `<p class="sheet-rule-copy">Reglas de la casa: ${PV.esc(rules.rules)}</p>` : ''}`) : ''}
      </div></div></div>`;
  }

  function diary(part) {
    if (!party || party.campaign.id !== link()?.campaignId) return '';
    if (part !== 'sessions') return TableExtras.chronicleHtml(party, part);
    return feed
      .filter(e => e.kind === 'session-end' || e.kind === 'session-start')
      .map(
        e =>
          `<article class="sheet-journal-entry" data-journal-entry><time class="sheet-meta">${PV.esc(new Date(e.created_at).toLocaleDateString('es-AR'))}</time><p>${PV.eventText(e, party)}</p>${e.kind === 'session-end' && e.payload?.notes ? `<p class="sheet-rule-copy">${PV.esc(e.payload.notes)}</p>` : ''}</article>`,
      )
      .join('');
  }

  function redraw() {
    globalThis.Board?.refresh(party);
    showStatus();
    if ((view === 'table' || view === 'journal') && !document.getElementById('modal').open) render();
    else if (view === 'combat') {
      const slot = document.getElementById('table-requests');
      if (slot) slot.innerHTML = initiativeBanner() + requestBanner();
    }
  }

  const partyRefresher = PV.coalesceRefresh
    ? PV.coalesceRefresh(runRefresh, 1500)
    : { now: runRefresh, schedule: runRefresh, cancel() {} };
  function applyEvent(list, payload, limit) {
    if (PV.applyEventChange) return PV.applyEventChange(list, payload, limit);
    if (payload?.eventType === 'INSERT' && payload.new?.id != null) {
      const ev = payload.new;
      return { ok: true, feed: [ev, ...list.filter(x => x.id !== ev.id)].slice(0, limit), inserted: true, ev };
    }
    return { ok: false, feed: list, inserted: false, ev: null };
  }
  async function runRefresh({ events = true } = {}) {
    const l = link();
    if (!l) return;
    loading = true;
    const sequence = ++refreshSequence;
    try {
      const [p, ev] = events
        ? await Promise.all([Cloud.party(l.campaignId), Cloud.events(l.campaignId)])
        : [await Cloud.party(l.campaignId), null];
      if (sequence !== refreshSequence || link()?.campaignId !== l.campaignId) return;
      party = p;
      if (events) feed = ev;
      checkMarkedTargetDead(p.combatants);
      recoverTurn(p, false);
      error = '';
      setTimeout(sessionSummary, 600);
    } catch (e) {
      if (sequence === refreshSequence) error = e.message;
    } finally {
      if (sequence === refreshSequence) {
        loading = false;
        redraw();
      }
    }
  }
  function refresh(opts) {
    return partyRefresher.now({ events: opts?.events !== false });
  }
  function scheduleRefresh(opts) {
    return partyRefresher.schedule({ events: Boolean(opts?.events) });
  }

  const saveCommandError = 'La ficha no pudo guardarse. Liberá espacio para recibir la orden pendiente.';
  let pendingShield = null;
  const shieldDecisions = new Map();
  function requestShield(event) {
    if (event.attackId && shieldDecisions.has(event.attackId)) return shieldDecisions.get(event.attackId);
    if (pendingShield) return pendingShield;
    const offered = globalThis.Board?.offerSpellReaction({ id: 'shield', ...event });
    if (offered) pendingShield = offered.finally(() => (pendingShield = null));
    if (event.attackId && pendingShield) {
      shieldDecisions.set(event.attackId, pendingShield);
      if (shieldDecisions.size > 40) shieldDecisions.delete(shieldDecisions.keys().next().value);
    }
    return pendingShield;
  }
  function applyCommand(ev) {
    const p = ev.payload || {};
    const apply = (label, fn) =>
      commit(
        label,
        s => {
          fn(s);
          if (ev.id) recordCommand(s, ev.id);
        },
        saveCommandError,
      );
    const n = v => Math.max(0, Math.min(9999, Math.floor(Number(v) || 0)));
    switch (ev.kind) {
      case 'damage': {
        if (
          Effects.active(state, 'shield') &&
          (p.magicMissile || (p.attack && p.attack.natural !== 20 && p.attack.total < R.stats(state).ac))
        )
          return 'Escudo evitó el daño.';
        const brooch = p.magicMissile && MagicItems.spellImmune(state, 'magic-missile');
        if (brooch) return `${brooch.name}: sos inmune a Proyectil mágico.`;
        if (state.hp === null) return 'Daño del DM pendiente: confirmá tus PG actuales.';
        const parts = Defenses.partsOf(p),
          raw = parts.reduce((t, x) => t + n(x.amount), 0),
          adj = Defenses.apply(state, parts),
          amount = n(adj.total),
          why = adj.notes.length ? ' (' + adj.notes.join('; ') + ')' : '';
        if (!raw) return '';
        if (!amount) return `No recibís daño${why}.`;
        const conc = state.concentration;
        let wild = null;
        const wb = Effects.wardingBondDamage?.(state, amount);
        apply((p.from || 'DM') + ': daño recibido ' + amount + (p.source ? ' (' + p.source + ')' : ''), s => {
          wild = Combat.takeDamage(s, amount, Boolean(p.crit));
        });
        if (wb && !p.wardingShare && link()) {
          sendTo(wb.casterId, 'damage', {
            amount: wb.amount,
            source: 'Vínculo protector (' + state.name + ')',
            wardingShare: true,
          }).catch(() => {});
        }
        if (wild?.beast)
          return `${p.from ? p.from + ' le hizo' : 'El DM le aplicó'} ${amount} de daño${why} a tu forma salvaje${wild.reverted ? `: volvés a tu forma${wild.toCharacter ? ' y recibís ' + wild.toCharacter : ''}` : ''}.`;
        return (
          `${p.from ? p.from + ' te hizo' : 'El DM te aplicó'} ${amount} de daño${why}.` +
          (conc && state.hp > 0 ? ' Tirá la salvación de concentración.' : '')
        );
      }
      case 'heal': {
        const amount = n(p.amount);
        if (!amount || state.hp === null) return 'Curación del DM pendiente: confirmá tus PG actuales.';
        if (Combat.dead(state)) return 'Curación del DM pendiente: primero debe resolverse la resurrección.';
        apply((p.from || 'DM') + ': curación ' + amount, s => {
          Companions.heal(s, amount);
        });
        return `${p.from || 'El DM'} te curó ${amount} PG${p.source ? ' (' + p.source + ')' : ''}.`;
      }
      case 'temp': {
        const amount = n(p.amount);
        apply((p.from || 'DM') + ': PG temporales ' + amount, s => (s.temp = Math.max(s.temp || 0, amount)));
        return `${p.from || 'El DM'} te dio ${amount} PG temporales${p.source ? ' (' + p.source + ')' : ''}.`;
      }
      case 'condition': {
        if (!CONDITIONS.includes(p.name)) return '';
        if (p.on && Defenses.conditionImmune(state, p.name)) return 'Sos inmune a ' + p.name + '.';
        apply(`DM: ${p.on ? 'estado' : 'fin de estado'} ${p.name}`, s => {
          Combat.condition(s, p.name, !!p.on);
        });
        return `El DM ${p.on ? 'te aplicó' : 'te quitó'}: ${p.name}.`;
      }
      case 'exhaustion': {
        const level = Math.max(0, Math.min(6, n(p.level)));
        if (level > R.exhaustion(state) && Defenses.conditionImmune(state, 'Agotamiento'))
          return 'Sos inmune al agotamiento.';
        apply('DM: agotamiento ' + level, s => {
          s.exhaustion = level;
          if (s.hp !== null) s.hp = Math.min(s.hp, R.stats(s).maxHP);
          if (level === 6) {
            s.hp = 0;
            s.death = { success: 0, failure: 3 };
            Combat.condition(s, 'Inconsciente', true);
          }
        });
        return `El DM ${level ? 'te dejó en agotamiento ' + level : 'te quitó el agotamiento'}.`;
      }
      case 'gold':
        apply('DM: monedas recibidas ' + PV.goldText(p), s => {
          for (const k of ['cp', 'sp', 'ep', 'gp', 'pp']) s.gold[k] = Math.min(9999999, s.gold[k] + n(p[k]));
        });
        return 'El DM te dio ' + PV.goldText(p) + '.';
      case 'gold-remove': {
        const cost = Object.fromEntries(['cp', 'sp', 'ep', 'gp', 'pp'].map(k => [k, n(p[k])]));
        const next = PV.pay(state.gold, cost);
        if (!next) return 'El DM te cobró ' + PV.goldText(cost) + ', pero no te alcanza. Arreglalo con el DM.';
        apply('DM: pagaste ' + PV.goldText(cost), s => (s.gold = next));
        return 'Pagaste ' + PV.goldText(cost) + '.';
      }
      case 'item': {
        const name = String(p.name || '')
          .trim()
          .slice(0, 150);
        if (!name) return '';
        // Del catálogo: llega con sus efectos, su arma o armadura base y sus cargas.
        const made =
          typeof ItemRef !== 'undefined'
            ? ItemRef.rows(p.ref, { qty: n(p.qty) || 1, notes: String(p.notes || ''), uid })
            : null;
        const from = p.from === 'Botín' ? 'Botín' : 'DM';
        if (made?.length) {
          apply(from + ': objeto recibido ' + made[0].name, s => {
            for (const r of made) s.inventory.push(r);
          });
          return `${from}: recibiste ${made[0].name}${made[0].magic?.attune ? '. Sintonizalo en Equipo para que funcione' : ''}.`;
        }
        apply(from + ': objeto recibido ' + name, s =>
          s.inventory.push({
            id: uid(),
            name,
            qty: Math.max(1, n(p.qty) || 1),
            category: 'Equipo',
            weight: null,
            location: 'Con el personaje',
            notes: String(p.notes || '').slice(0, 2000) || 'Entregado por el DM',
          }),
        );
        return `${from}: recibiste ${name}.`;
      }
      case 'rest':
        setTimeout(() => actions[p.type === 'long' ? 'long-rest' : 'short-rest']?.(), 50);
        return `El DM anunció un descanso ${p.type === 'long' ? 'largo' : 'corto'}. Confirmá cómo lo resolvés.`;
      case 'level':
        if (state.block) return '';
        return 'El DM te habilitó a subir de nivel. Usá «Subir de nivel» en Clase.';
      case 'xp': {
        const amount = n(p.amount);
        if (!amount) return '';
        const before = Number(state.xp) || 0;
        apply('DM: experiencia +' + amount + ' PX' + (p.session ? ' (sesión ' + p.session + ')' : ''), s => {
          s.xp = before + amount;
        });
        const next = R.xpNext?.(state);
        return (
          `Recibiste ${amount} PX (total ${state.xp}).` +
          (next && state.xp >= next ? ' ¡Te alcanza para subir de nivel!' : '')
        );
      }
      case 'bonus-die': {
        const die = [4, 6, 8, 10, 12].includes(Number(p.die)) ? Number(p.die) : 0;
        if (!die) return '';
        const kind = ['any', 'check', 'attack', 'save'].includes(p.kind) ? p.kind : 'any';
        const skills = kind === 'check' ? (p.skills || []).filter(k => R.skills.some(x => x[0] === k)) : [];
        apply('DM: dado de bonificación d' + die, s => {
          s.bonusDice = [
            ...(s.bonusDice || []),
            { id: uid(), die, reason: String(p.reason || '').slice(0, 200), kind, skills },
          ].slice(-20);
        });
        return `${p.from || 'El DM'} te dio un d${die}${p.reason ? ' (' + p.reason + ')' : ''} para ${RollUI.bonusScope({ kind, skills })}.`;
      }
      case 'effect': {
        const name = String(p.name || '')
          .trim()
          .slice(0, 100);
        if (!name) return '';
        // Fin de un efecto ajeno: el que lo lanzó perdió la concentración.
        if (p.end) {
          if (!p.link || !Effects.list(state).some(x => x.link === p.link)) return '';
          apply((p.from || 'DM') + ': termina ' + name, s => {
            Effects.remove(s, x => x.link === p.link);
          });
          return `Terminó ${name}: ${p.from || 'el DM'} perdió la concentración.`;
        }
        if (p.spell === 'greater-restoration' && p.data?.restore) {
          let note = '';
          apply((p.from || 'DM') + ': ' + name, s => {
            note = Effects.applyGreaterRestoration(s, p.data.restore);
          });
          return note ? `${p.from || 'El DM'} lanzó ${name}: ${note}.` : `${p.from || 'El DM'} lanzó ${name}.`;
        }
        const rounds = Number.isInteger(p.rounds) && p.rounds > 0 ? Math.min(100000, p.rounds) : null;
        apply((p.from || 'DM') + ': efecto ' + name, s =>
          Effects.applySpellEffect(
            s,
            { id: p.spell || null, name },
            {
              ...(p.data || {}),
              name,
              rounds,
              from: 'dm',
              link: typeof p.link === 'string' ? p.link : null,
              slot: p.slot,
            },
          ),
        );
        return `${p.from || 'El DM'} te aplicó: ${name}${rounds ? ' (' + Effects.remaining({ rounds }) + ')' : ''}.`;
      }
      case 'reroll':
        apply('DM: otra tirada habilitada', s => {
          const c = Combat.data(s);
          c.extraRolls = Math.min(99, (c.extraRolls || 0) + 1);
        });
        return 'El DM te habilitó otra tirada.';
      case 'inspiration':
        if (state.block) return '';
        apply(p.on === false ? 'DM: Inspiración retirada' : 'DM: Inspiración recibida', s => {
          s.heroicInspiration = p.on !== false;
        });
        return p.on === false ? 'El DM retiró tu Inspiración.' : 'El DM te dio Inspiración: ventaja en una tirada.';
    }
    return '';
  }
  async function applyCommands(list) {
    const done = appliedIds(),
      fresh = list.filter(e => !done.has(e.id) && Cloud.COMMANDS.includes(e.kind));
    const messages = [],
      ids = [];
    for (const ev of fresh) {
      if (appliedIds().has(ev.id)) continue;
      try {
        if (
          ev.kind === 'damage' &&
          (ev.payload?.magicMissile || ev.payload?.attack) &&
          !Effects.active(state, 'shield')
        ) {
          await requestShield(ev.payload.attack || { magicMissile: true });
          if (appliedIds().has(ev.id) || (ev.target_character && ev.target_character !== link()?.characterId)) continue;
        }
        const msg = applyCommand(ev);
        if (typeof msg === 'string' && !msg.includes('pendiente')) {
          if (!(state.dmCommandsApplied || []).includes(ev.id))
            commit('Orden del DM recibida', s => recordCommand(s, ev.id), saveCommandError);
          ids.push(ev.id);
        }
        if (msg) {
          const icon =
            ev.kind === 'reroll' ? 'rotate' : ev.kind === 'inspiration' && ev.payload?.on !== false ? 'favorite' : '';
          messages.push({ text: msg, icon });
        }
      } catch (e) {
        messages.push({ text: 'No se pudo aplicar una orden del DM: ' + e.message });
      }
    }
    rememberApplied(ids);
    if (messages.length)
      toast(
        messages.flatMap(({ text, icon }, i) => [
          ...(i ? [' '] : []),
          ...(icon ? [UIIcons.element(icon), ' '] : []),
          text,
        ]),
      );
    if (ids.length) {
      // Publish the changed HP before acknowledging delivery to the DM.
      try {
        if ((await Cloud.flush()) !== false) await Cloud.markApplied(ids);
      } catch {}
    }
  }
  function recordCommand(s, id) {
    s.dmCommandsApplied = [...new Set([...(s.dmCommandsApplied || []), id])].slice(-500);
  }

  const freeStatBlockAlly = () =>
    Boolean(
      state?.friendlyNpc === true &&
      state.block &&
      party &&
      !(party.combatants || []).some(c => c.character_id === link()?.characterId),
    );
  function recoverTurn(snapshot, announce = false) {
    const enc = snapshot.encounter;
    if (!enc) return;
    const current = snapshot.combatants?.find(c => c.id === enc.current_id);
    onTurn(
      {
        kind: enc.active ? 'turn' : 'combat-end',
        created_at: enc.updated_at,
        payload: {
          combatantId: enc.current_id,
          characterId: current?.character_id,
          name: current?.name,
          round: enc.round,
        },
      },
      announce,
    );
  }
  function onTurn(ev, announce = true) {
    const l = link(),
      p = ev.payload || {};
    if (!l) return;
    const c = Combat.data(state);
    if (freeStatBlockAlly()) {
      if (c.active)
        commit('Fuera de iniciativa', s => {
          Combat.finish(s);
          delete Combat.data(s).tableTurn;
        });
      return;
    }
    const at = ev.created_at || '';
    const key = [l.campaignId, ev.kind, p.round || 0, p.combatantId || p.characterId || '', at].join(':');
    const scope = l.campaignId + ':' + l.characterId;
    const latest = observedTurn?.scope === scope ? observedTurn.at : c.tableTurn?.at;
    if (at && latest && Date.parse(at) < Date.parse(latest)) return;
    if (at) observedTurn = { scope, at };
    if (c.tableTurn?.key === key) return;
    const remember = s => {
      Combat.data(s).tableTurn = { key, at };
    };
    if (ev.kind === 'combat-end') {
      if (c.tableTurn && c.active)
        commit('Fin del combate indicado por el DM', s => {
          Combat.finish(s);
          remember(s);
        });
      return;
    }
    if (p.characterId === l.characterId) {
      // Fichas anteriores ya pueden estar en el turno correcto. Conservá su acción al adoptar el identificador.
      const adopt = !announce && !c.tableTurn && c.active && c.onTurn;
      let ended = [],
        fx = [];
      commit('Turno indicado por el DM (ronda ' + (p.round || 1) + ')', s => {
        if (!adopt) {
          fx = Combat.start(s) || [];
          ended = Effects.tick(s);
        }
        remember(s);
      });
      if (!adopt) {
        combatTab = 'action';
        combatLevel = 'all';
        if (announce) {
          location.hash = 'combat';
          navigator.vibrate?.(200);
        }
        toast(
          '¡Es tu turno!' +
            (ended.length ? ' Terminó: ' + ended.join(', ') + '.' : '') +
            (fx.length ? ' ' + fx.join('. ') + '.' : ''),
        );
      }
    } else if (c.onTurn || !c.active || !c.tableTurn) {
      if (c.onTurn) combatTab = 'reaction';
      let fx = [];
      commit('Turno de ' + (p.name || 'otro integrante'), s => {
        fx = Combat.end(s) || [];
        Combat.data(s).active = true;
        remember(s);
      });
      if (fx.length) toast(fx.join('. ') + '.');
    } else if (p.round && Number(c.tableTurn.key.split(':')[2]) !== p.round) {
      commit('Ronda ' + p.round + ': reacción disponible', s => {
        s.reactionUsed = false;
        remember(s);
      });
    }
  }

  function onChange(table, payload) {
    const l = link();
    if (!l) return;
    if (table === 'resync') return refresh({ events: true }).then(() => catchUpCommands(l));
    if (table === 'presence') {
      online = payload;
      redraw();
      return;
    }
    if (table === 'events') {
      if (payload?.eventType === 'INSERT') {
        const ev = payload.new;
        if (ev?.kind === 'roll' && ev.payload?.boardOnly === true) {
          globalThis.Board?.onRoll(ev);
          return;
        }
        const applied = applyEvent(feed, payload, 100);
        if (!applied.ok) return scheduleRefresh({ events: true });
        feed = applied.feed;
        globalThis.Board?.onRoll(
          ev,
          feed.find(r => r.id === ev.payload?.requestId),
        );
        if (ev.kind === 'attack' && ev.payload?.hit && ev.payload.targetId === l.characterId) {
          requestShield({ total: ev.payload.total, natural: ev.payload.natural, attackId: ev.payload.attackId });
        }
        if (ev.kind === 'creature-save-result') {
          const request = feed.find(e => e.id === ev.payload.requestId);
          const castId = request?.payload?.board?.castId || castRequestIds.get(ev.payload.requestId);
          if (castId) globalThis.Board?.showSpellSave(castId, ev.payload);
          for (const w of saveWatchers) if (w.requestIds.has(ev.payload?.requestId)) w.fn(ev);
        }
        if (ev.kind === 'roll-response') {
          const request = feed.find(e => e.id === ev.payload?.requestId);
          const castId = request?.payload?.board?.castId || castRequestIds.get(ev.payload?.requestId);
          if (castId && (request?.kind === 'area-save' || typeof ev.payload?.saved === 'boolean')) {
            globalThis.Board?.showSpellSave(castId, {
              characterId: ev.payload.characterId,
              success: ev.payload.saved,
              damage: ev.payload.damage,
              roll: ev.payload.natural ?? ev.payload.rolls?.[0],
              total: ev.payload.total,
            });
          }
          for (const w of saveWatchers) if (w.requestIds.has(ev.payload?.requestId)) w.fn(ev);
        }
        if (ev.target_character === l.characterId && Cloud.COMMANDS.includes(ev.kind)) applyCommands([ev]);
        else if (ev.kind === 'encounter-sync') scheduleRefresh({ events: false });
        else if (ev.kind === 'session-start') toast('Empezó la sesión ' + ev.payload.n + '. ¡A jugar!');
        else if (ev.kind === 'session-end') setTimeout(sessionSummary, 1500);
        else if (ev.kind === 'encounter-start') EncounterFX.show(ev.payload);
        else if (ev.kind === 'turn' || ev.kind === 'combat-end') onTurn(ev);
        else if (ev.kind === 'roll-request' && Checks.targets(ev, l.characterId))
          toast('El DM pide: ' + ev.payload.label);
        else if (ev.kind === 'note' && ev.target_character === l.characterId)
          toast('Mensaje del DM: ' + ev.payload.text);
        else if (ev.kind === 'area-save' && ev.target_character === l.characterId) void handleIncomingAreaSave(ev);
        // Una orden del DM para esta ficha que esta versión no conoce: queda pendiente en la mesa hasta
        // actualizar la app, que la aplica sola al abrirse.
        else if (
          ev.target_character === l.characterId &&
          !['attack', 'roll', 'roll-response', 'creature-save', 'creature-save-result'].includes(ev.kind)
        ) {
          globalThis.AppUpdates?.check();
          toast('El DM te mandó algo que esta versión de la app no conoce. Actualizala para recibirlo.');
        }
        redraw();
        return;
      }
      const applied = applyEvent(feed, payload, 100);
      if (applied.ok) {
        feed = applied.feed;
        redraw();
        return;
      }
      return scheduleRefresh({ events: true });
    }
    if (PV.applyPartyChange?.(party, table, payload)) {
      if (table === 'characters' && payload.eventType === 'DELETE' && payload.old?.id === l.characterId) {
        Cloud.setLink(KEY, null);
        toast('El DM quitó tu ficha de la mesa. Tu copia local se conserva.');
        party = null;
      }
      if (table === 'combatants') {
        checkMarkedTargetDead(party?.combatants);
        if (freeStatBlockAlly() && Combat.data(state).active)
          commit('Fuera de iniciativa', s => {
            Combat.finish(s);
            delete Combat.data(s).tableTurn;
          });
      }
      if (table === 'encounters' && party?.encounter) recoverTurn(party, true);
      redraw();
      return;
    }
    return scheduleRefresh({ events: false });
  }
  let commandSync = null;
  function catchUpCommands(l = link()) {
    if (!l) return Promise.resolve();
    return (commandSync ||= (async () => {
      try {
        const pending = await Cloud.pendingCommands(l.characterId);
        if (link()?.characterId !== l.characterId) return;
        const done = pending.filter(ev => appliedIds().has(ev.id)).map(ev => ev.id);
        await applyCommands(pending);
        // Retry acknowledgements if a previous upload was interrupted.
        if (done.length && (await Cloud.flush()) !== false) await Cloud.markApplied(done);
      } finally {
        commandSync = null;
      }
    })());
  }

  async function connect() {
    const l = link();
    if (!l) return;
    partyRefresher.cancel();
    unsubscribe?.();
    unsubscribe = null;
    try {
      const r = await Cloud.reconcile(KEY);
      if (r.action === 'removed') {
        toast('Tu ficha ya no está en la mesa «' + r.link.campaignName + '». Podés volver a unirte.');
        showStatus('removed');
        return;
      }
      if (r.action === 'pull') {
        const next = R.validate(r.remote);
        const before = clone(state);
        history.push(before);
        state = next;
        persist(before);
        Cloud.acceptRemote(KEY, r.updatedAt);
        render();
        toast('Ficha actualizada con la versión de la mesa.');
      } else if (r.action === 'conflict') conflict(r);
      else if (r.action === 'push') Cloud.changed(KEY, state);
      else Cloud.acceptRemote(KEY, link().syncedAt);
      unsubscribe = await Cloud.subscribe(
        l.campaignId,
        onChange,
        { characterId: l.characterId },
        { stamp: () => ({ party, feed }) },
      );
      await refresh();
      await catchUpCommands(l);
    } catch (e) {
      error = e.message;
      showStatus('offline');
    }
  }
  function conflict(r) {
    modal(
      'Dos versiones de tu ficha',
      `<p>La ficha cambió en la mesa (por ejemplo, desde otro dispositivo) y también en este sin sincronizar.</p><label class="check"><input type="radio" name="keep" value="local" checked>Conservar la de este dispositivo y subirla</label><label class="check"><input type="radio" name="keep" value="remote">Usar la de la mesa (${PV.esc(new Date(r.updatedAt).toLocaleString('es-AR'))})</label><p class="small">La versión descartada queda como «copia anterior» en Mi ficha.</p>`,
      fd => {
        if (fd.get('keep') === 'remote') {
          const before = clone(state);
          history.push(before);
          state = R.validate(r.remote);
          persist(before);
          Cloud.acceptRemote(KEY, r.updatedAt);
          render();
        } else {
          Cloud.acceptRemote(KEY, r.updatedAt);
          Cloud.changed(KEY, state);
        }
      },
      'Continuar',
    );
  }

  // Fin de sesión: un resumen por sesión (también al abrir la ficha más tarde). A quien no guardó su
  // acceso con email se le pide que lo guarde para no perder la ficha si se borran los datos del navegador.
  async function sessionSummary() {
    const l = link();
    if (!l || document.getElementById('modal').open || document.getElementById('creator')?.hidden === false) return;
    const ev = feed.find(e => e.kind === 'session-end'),
      seenKey = 'dnd-session-seen-' + l.campaignId;
    if (!ev || ev.id <= Number(localStorage.getItem(seenKey) || 0)) return;
    if (Date.now() - Date.parse(ev.created_at) > 14 * 864e5) return;
    localStorage.setItem(seenKey, String(ev.id));
    const p = ev.payload || {},
      me = await Cloud.currentUser().catch(() => null),
      exposed = !me || me.is_anonymous,
      min = Number(p.minutes) || 0;
    modal(
      'Fin de la sesión ' + (p.n || ''),
      `<p>Jugaron ${min >= 60 ? Math.floor(min / 60) + ' h ' + (min % 60) + ' min' : min + ' min'}.${p.xp && (!Array.isArray(p.recipients) || p.recipients.includes(l.characterId)) ? ' Recibís <b>' + PV.esc(p.xp) + ' PX</b>.' : ''}${p.levelUp ? ' <b>El DM habilitó la subida de nivel:</b> usá «Subir de nivel» en Clase.' : ''}</p>${p.notes ? `<blockquote class="session-notes">${PV.esc(p.notes)}</blockquote>` : ''}${
        exposed
          ? `<div class="banner"><p><b>Creá tu cuenta.</b> Tu ficha en la mesa vive solo en este navegador: si se borran sus datos o cambiás de celular, la perdés. Con un email y una contraseña la recuperás en cualquier dispositivo.</p>${button('Crear mi cuenta ahora', 'session-save-access', '')}</div>`
          : '<p class="small">Tenés cuenta: tu ficha se copia en ella y la abrís en cualquier dispositivo.</p>'
      }<div class="actions">${button('Descargar copia de mi ficha', 'backup', 'secondary')}</div>`,
    );
  }

  // Ficha recién creada para una mesa a la que el jugador se unió antes.
  async function attachPending() {
    const t = Cloud.pendingTable(),
      id = localStorage.getItem('dnd-pending-attach-v1');
    if (!t || !id || KEY !== 'dnd-character-' + id || link()) return;
    localStorage.removeItem('dnd-pending-attach-v1');
    try {
      await Cloud.attach(KEY, state, t);
      Cloud.clearPending();
      toast('Tu ficha ya está en la mesa «' + t.name + '».');
      connect();
      render();
    } catch (e) {
      toast('No se pudo subir la ficha a la mesa: ' + e.message + ' Probá unirte desde Mesa.');
    }
  }
  function boot() {
    if (!state || !Cloud.enabled) return;
    attachPending();
    if (!booted) {
      Cloud.onStatus(showStatus);
      // Un celular con la pantalla bloqueada pierde la conexión en vivo: al volver, se pone al día.
      document.addEventListener('visibilitychange', () => {
        const l = link();
        if (document.hidden || !l) return;
        refresh();
        // Si la ficha cambió en otro dispositivo, se baja antes de aplicar órdenes pendientes.
        Cloud.reconcile(KEY)
          .then(r => {
            if (r.action === 'pull' && !document.getElementById('modal').open) {
              const before = clone(state);
              history.push(before);
              state = R.validate(r.remote);
              persist(before);
              Cloud.acceptRemote(KEY, r.updatedAt);
              render();
              toast('Ficha actualizada con los cambios de otro dispositivo.');
            } else if (r.action === 'conflict') conflict(r);
            else if (r.action === 'push') Cloud.changed(KEY, state);
          })
          .catch(() => {})
          .then(() => Cloud.pendingCommands(l.characterId))
          .then(cmds => cmds && applyCommands(cmds))
          .catch(() => {});
      });
    }
    booted = true;
    showStatus();
    if (link()) connect();
  }

  // Tiradas de la ficha que se comparten con la mesa cuando está vinculada.
  function shareRoll(payload, visibility = null) {
    const l = link();
    if (!l) return Promise.resolve(null);
    const resolvedVisibility = visibility ?? (isDmEnemy() ? 'dm' : 'all');
    return Cloud.post(
      l.campaignId,
      'roll',
      { character: state.name, characterId: l.characterId, dice: [], ...payload },
      { visibility: resolvedVisibility },
    )
      .then(ev => {
        if (ev && typeof ev === 'object' && ev.id != null) {
          if (!payload.boardOnly) feed = [ev, ...feed.filter(x => x.id !== ev.id)];
          globalThis.Board?.onRoll(ev);
        }
        return ev || null;
      })
      .catch(() => {
        toast('La tirada no se compartió con la mesa (sin conexión).');
        return null;
      });
  }

  // Responder un pedido del DM con el diálogo de tiradas (ventaja, Inspiración, dado físico).
  function answer(id) {
    const l = link(),
      req = feed.find(e => e.id === Number(id));
    if (!l || !req || !Checks.targets(req, l.characterId) || !openRequests().some(r => r.id === req.id))
      throw Error('Ese pedido ya no está disponible.');
    if (req.kind === 'area-save') return areaSave(req);
    const p = req.payload;
    RollUI.check(state, {
      type: p.type,
      id: p.id,
      title: 'El DM pide: ' + p.label,
      label: p.label + ' (pedido del DM)',
      share: false,
      onDone: r =>
        Cloud.post(
          l.campaignId,
          'roll-response',
          {
            character: state.name,
            characterId: l.characterId,
            requestId: req.id,
            label: p.label,
            rolls: r.rolls,
            dice: r.dice,
            natural: r.natural,
            bonus: r.bonus,
            total: r.total,
            physical: r.physical,
          },
          { visibility: p.secret ? 'dm' : 'all' },
        )
          .then(ev => {
            feed = [ev, ...feed];
            globalThis.Board?.onRoll(ev, req);
            redraw();
            // El diálogo de la tirada puede seguir abierto: al cerrarse, se va el aviso del pedido.
            const modal = document.getElementById('modal');
            if (modal?.open) modal.addEventListener('close', redraw, { once: true });
          })
          .catch(e => toast(e.message)),
    });
  }

  // Salvación de área (Bola de fuego de un aliado, aliento de un dragón…): tirás y la ficha aplica el daño.
  function resolveAreaSave(p, { roll: given, silent = false, heroic = false } = {}) {
    const l = link(),
      bonus = R.saveBonus(state, p.ability);
    const form = new FormData();
    form.set('adv', RollUI.conditionMods(state, 'save', p.ability).mode);
    if (heroic) form.set('heroic', 'on');
    const rolled = given || RollUI.readD20(form);
    const r = given || { ...rolled, total: rolled.kept + bonus };
    let done = Promise.resolve();
    if (p.spellId === 'lightning-lure' && p.board && l && globalThis.BoardPlayer) {
      const autoFail = RollUI.conditionMods(state, 'save', p.ability).autoFail;
      const success = !autoFail && r.kept !== 1 && (r.kept === 20 || r.total >= Number(p.dc));
      const result = {
        face: r.kept,
        total: r.total,
        bonus: r.total - r.kept,
        rolls: r.rolls,
        dice: r.dice,
        physical: Boolean(r.physical),
        heroic: Boolean(r.heroic),
        success,
        damage: 0,
      };
      result.done = BoardPlayer.resolveSpellSave(l.campaignId, p, { character: l.characterId }, { saved: success })
        .catch(err => {
          toast(err.message);
        })
        .then(movement => {
          const resolved = resolveAreaSave(
            { ...p, board: null, damage: movement?.damageAllowed === false ? 0 : p.damage },
            { roll: r, silent },
          );
          result.damage = resolved.damage;
        });
      return result;
    }
    // Paralizado, aturdido, inconsciente o petrificado: falla sola las salvaciones de FUE y DES.
    const out = RollUI.conditionMods(state, 'save', p.ability).autoFail;
    const success = !out && r.kept !== 1 && (r.kept === 20 || r.total >= Number(p.dc));
    if (!success && p.spellId === 'thunderous-smite')
      commit('Castigo atronador: derribado', s => Combat.condition(s, 'Derribado', true));
    const parts = Defenses.partsAfterSave(
      Defenses.partsOf({ ...p, amount: p.damage, magical: p.magical ?? Boolean(p.spellId) }),
      success,
      p.half,
    );
    const amount = parts.reduce((sum, part) => sum + part.amount, 0);
    const resolved = Defenses.apply(state, parts).total;
    const conc = state.concentration;
    const beforeHP = state.hp;
    if (amount) applyCommand({ kind: 'damage', payload: { amount, parts, source: p.spell, from: p.caster } });
    if (l && p.board && globalThis.BoardPlayer) {
      const destroyed = !success && p.spellId === 'disintegrate' && beforeHP > 0 && state.hp === 0;
      const finish = () => {
        if (destroyed && state.hp === 0)
          commit('Desintegración', s => Effects.add(s, { name: 'Cuerpo desintegrado', spell: 'disintegrated-body' }));
      };
      done = BoardPlayer.resolveSpellSave(l.campaignId, p, { character: l.characterId }, { saved: success, destroyed })
        .catch(err => toast(err.message))
        .finally(finish);
    }
    if (!silent)
      toast(
        `${success ? 'Salvaste' : 'Fallaste'}: ${resolved ? resolved + ' de daño' : 'sin daño'} (${p.spell}).` +
          (resolved && conc && state.hp > 0 ? ' Tirá la salvación de concentración.' : ''),
      );
    return {
      face: r.kept,
      total: r.total,
      bonus: r.total - r.kept,
      rolls: r.rolls,
      dice: r.dice,
      physical: Boolean(r.physical),
      heroic: Boolean(r.heroic),
      success,
      damage: resolved,
      done,
    };
  }

  const SAVE_ABIL = { str: 'FUE', dex: 'DES', con: 'CON', int: 'INT', wis: 'SAB', cha: 'CAR' };
  function askSaveInspiration(p) {
    if (!state?.heroicInspiration) return Promise.resolve(false);
    return new Promise(resolve => {
      let settled = false;
      const finish = use => {
        if (settled) return;
        settled = true;
        resolve(use);
      };
      const abil = SAVE_ABIL[p.ability] || p.abilityName || p.ability;
      const form = modal(
        'Inspiración',
        `<div class="dialog-section"><p><b>${PV.esc(p.spell)}</b>: salvación de ${PV.esc(abil)} CD ${PV.esc(p.dc)}. Tenés Inspiración.</p><div class="dialog-cluster"><button type="button" class="ui-button ui-primary" data-save-insp="use">Usar Inspiración (ventaja)</button><button type="button" class="ui-button ui-secondary" data-save-insp="skip">Tirar sin usarla</button></div></div>`,
        null,
        undefined,
        {
          done: 'Cerrar',
          onClose: () => finish(false),
        },
      );
      const dialog = form?.closest('dialog') || document.getElementById('modal');
      dialog?.querySelectorAll('[data-save-insp]').forEach(btn => {
        btn.addEventListener('click', () => {
          const use = btn.dataset.saveInsp === 'use';
          if (use && state.heroicInspiration)
            commit('Inspiración del DM usada: salvación contra ' + p.spell, s => {
              s.heroicInspiration = false;
            });
          finish(use);
          if (dialog.open) dialog.close();
        });
      });
    });
  }

  async function handleIncomingAreaSave(req) {
    const l = link();
    if (!l || !req || autoSaving.has(req.id) || !openRequests().some(r => r.id === req.id)) return;
    autoSaving.add(req.id);
    try {
      const p = req.payload;
      let mode = RollDice.readDiceMode();
      if (!mode) {
        if (document.getElementById('modal')?.open) {
          toast(`${p.spell} de ${p.caster}: tirá tu salvación.`);
          return;
        }
        mode = await RollDice.askDiceMode(modal);
        if (!mode) return;
      }
      if (!openRequests().some(r => r.id === req.id)) return;
      if (mode === 'physical') {
        toast(`${p.spell} de ${p.caster}: tirá tu salvación.`);
        if (!document.getElementById('modal')?.open) areaSave(req);
        return;
      }
      let heroic = false;
      if (state.heroicInspiration && !document.getElementById('modal')?.open) {
        heroic = await askSaveInspiration(p);
        if (!openRequests().some(r => r.id === req.id)) return;
      }
      const bonus = R.saveBonus(state, p.ability);
      const result = resolveAreaSave(p, { silent: false, heroic });
      await result.done;
      const ev = await Cloud.post(
        l.campaignId,
        'roll-response',
        {
          character: state.name,
          characterId: l.characterId,
          requestId: req.id,
          saved: result.success,
          damage: result.damage,
          label: `Salvación contra ${p.spell} (${result.success ? 'salva' : 'falla'} · ${result.damage} de daño)`,
          rolls: result.rolls,
          dice: result.dice,
          natural: result.face,
          bonus,
          total: result.total,
          physical: false,
          ...(heroic ? { inspiration: true } : {}),
        },
        { visibility: 'all' },
      );
      if (ev && typeof ev === 'object' && ev.id != null) {
        feed = [ev, ...feed.filter(x => x.id !== ev.id)];
        globalThis.Board?.onRoll(ev, req);
      }
      redraw();
    } catch (e) {
      toast(e.message);
    } finally {
      autoSaving.delete(req.id);
    }
  }

  function areaSave(req, local = false, { onResolved } = {}) {
    const l = link(),
      p = req.payload,
      bonus = R.saveBonus(state, p.ability);
    RollUI.d20({
      title: `${p.spell} · salvación de ${p.abilityName || p.ability} CD ${p.dc}`,
      label: 'Salvación contra ' + p.spell,
      bonus,
      kind: 'save',
      ability: p.ability,
      share: false,
      onDone: r =>
        setTimeout(async () => {
          const result = resolveAreaSave(p, { roll: r });
          await result.done;
          const { success, damage: amount } = result;
          if (!l) {
            onResolved?.(result);
            return;
          }
          if (local) {
            const ev = await shareRoll(
              {
                label: 'Salvación contra ' + p.spell,
                rolls: r.rolls,
                dice: r.dice,
                natural: r.kept,
                bonus,
                total: r.total,
                physical: r.physical,
                boardOnly: true,
              },
              'all',
            );
            onResolved?.(result, ev);
            return;
          }
          onResolved?.(result);
          Cloud.post(
            l.campaignId,
            'roll-response',
            {
              character: state.name,
              characterId: l.characterId,
              requestId: req.id,
              saved: success,
              damage: amount,
              label: `Salvación contra ${p.spell} (${success ? 'salva' : 'falla'} · ${amount} de daño)`,
              rolls: r.rolls,
              dice: r.dice,
              natural: r.kept,
              bonus,
              total: r.total,
              physical: r.physical,
            },
            { visibility: 'all' },
          )
            .then(ev => {
              if (ev && typeof ev === 'object' && ev.id != null) {
                feed = [ev, ...feed.filter(x => x.id !== ev.id)];
                globalThis.Board?.onRoll(ev, req);
              }
              redraw();
            })
            .catch(e => toast(e.message));
        }),
    });
  }

  // Después de cada cambio: si terminó la concentración de un conjuro compartido, los aliados lo pierden.
  function watch(before, after) {
    const l = link();
    if (before.concentration && after.concentration !== before.concentration) {
      globalThis.Board?.endConcentration?.(before.concentration);
    }
    const shared = before.sharedConcentration;
    if (l && shared && before.concentration === shared.spell && after.concentration !== shared.spell) {
      for (const id of shared.targets || [])
        sendTo(id, 'effect', {
          name: shared.name,
          end: true,
          link: l.characterId + ':' + shared.spell,
          from: after.name,
        }).catch(e => toast(e.message));
    }
    const prevBond = before.sharedBond;
    if (
      l &&
      prevBond &&
      globalThis.SubclassFX?.isOn?.(before, 'cleric-peace-domain:Emboldening Bond') &&
      !globalThis.SubclassFX?.isOn?.(after, 'cleric-peace-domain:Emboldening Bond')
    ) {
      for (const id of prevBond.targets || [])
        sendTo(id, 'effect', {
          name: 'Vínculo alentador (de ' + after.name + ')',
          end: true,
          link: prevBond.link,
          from: after.name,
        }).catch(() => {});
    }
    const prevWb = Effects.wardingBondCaster?.(before);
    if (l && prevWb?.data?.targetId && !Effects.wardingBondCaster?.(after)) {
      sendTo(prevWb.data.targetId, 'effect', {
        name: 'Vínculo protector (de ' + after.name + ')',
        end: true,
        link: l.characterId + ':warding-bond',
        from: after.name,
      }).catch(() => {});
    }
  }

  function install() {
    const endTurn = actions['combat-end'];
    actions['combat-end'] = e => {
      const mine = isMyTurn(),
        l = link();
      if (!mine || !l) return endTurn(e);
      Cloud.advanceTurn(l.campaignId).catch(err => toast(err.message));
    };
    TableExtras.install({
      refresh: () => refresh({ events: false }),
      campaignId: () => link()?.campaignId,
      characterId: () => link()?.characterId,
      receiveCommands: () => catchUpCommands(),
      party: () => party,
    });
    Object.assign(actions, {
      // Desde el resumen de fin de sesión: lleva a «Tu acceso» en Mesa.
      'session-save-access': () => {
        document.getElementById('modal').close();
        location.hash = 'table';
        setTimeout(
          () => document.getElementById('account-account')?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
          400,
        );
      },
      'table-refresh': () => refresh({ events: true }),
      'table-leave': () =>
        confirmAction(
          'Salir de la mesa',
          `¿Querés salir de ${link()?.campaignName ? '«' + link().campaignName + '»' : 'la mesa'}? Tu ficha se quita de la mesa y deja de compartirse. La copia de este dispositivo se conserva.`,
          () => {
            Cloud.leave(KEY)
              .then(() => {
                partyRefresher.cancel();
                unsubscribe?.();
                party = null;
                feed = [];
                showStatus();
                render();
                toast('Saliste de la mesa.');
              })
              .catch(e => toast(e.message));
          },
          'Salir de la mesa',
          { danger: true },
        ),
      'table-answer': e => answer(e.dataset.id),
      'table-pending-cancel': () => {
        Cloud.clearPending();
        render();
      },
    });
    document.addEventListener('submit', e => {
      if (e.target.id !== 'table-prejoin-form') return;
      e.preventDefault();
      const fd = new FormData(e.target),
        out = document.getElementById('table-prejoin-error'),
        code = String(fd.get('code')).trim().toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(code)) {
        out.textContent = 'El código tiene 6 letras o números.';
        return;
      }
      modal(
        'Unirme a una mesa',
        `<p>Código <code>${PV.esc(code)}</code></p><label class="ui-field">Tu nombre (jugador)<input class="ui-control" name="display" maxlength="100" placeholder="Opcional"></label>`,
        values => {
          const dialog = document.getElementById('modal');
          const submit = dialog.querySelector('button[type=submit]');
          const feedback = dialog.querySelector('#form-error');
          submit.disabled = true;
          feedback.textContent = 'Conectando…';
          Cloud.joinOnly(code, String(values.get('display')).trim())
            .then(() => {
              if (dialog.contains(feedback)) dialog.close();
              render();
            })
            .catch(err => (feedback.textContent = err.message))
            .finally(() => (submit.disabled = false));
          return false;
        },
        'Unirme',
      );
    });
    document.addEventListener('submit', e => {
      if (e.target.id !== 'table-join-form') return;
      e.preventDefault();
      const fd = new FormData(e.target),
        btn = e.target.querySelector('button[type=submit]'),
        out = document.getElementById('table-join-error');
      const code = String(fd.get('code')).trim().toUpperCase();
      if (!/^[A-Z0-9]{6}$/.test(code)) {
        out.textContent = 'El código tiene 6 letras o números.';
        return;
      }
      btn.disabled = true;
      out.textContent = 'Conectando…';
      Cloud.joinCampaign(code, String(fd.get('display')).trim(), KEY, state)
        .then(c => {
          error = '';
          applySettings(c.settings);
          toast('Te uniste a «' + c.name + '».');
          boot();
          render();
        })
        .catch(err => {
          btn.disabled = false;
          out.textContent = err.message;
        });
    });
  }

  return {
    page,
    boot,
    install,
    welcomeCard,
    initiativeBanner,
    encounter,
    targets,
    boardContext,
    setBoardContext: c => (boardCtx = c),
    preferredTarget,
    sendTo,
    isMyTurn,
    link,
    ready: () => Boolean(!link() || party),
    statusLabel: st => CREATURE_STATUS[st] || st,
    damageLabel: out => (out.pending ? 'Daño enviado' : CREATURE_STATUS[out.status] || out.status || 'Sin daño'),
    resolveTarget,
    showEnemyAC,
    damageTarget,
    areaSave,
    resolveAreaSave,
    watch,
    shareRoll,
    isDmEnemy,
    rememberRequest,
    watchSaves,
    askSaveInspiration,
    requestBanner,
    openRequests,
    diary,
    answer,
    showStatus,
    _state: () => ({ party, feed }),
  };
})();
