/* El tablero dentro de la pantalla del DM: tocá una criatura para ver sus acciones al costado,
   tocá a un personaje para elegirlo como objetivo y atacá sin salir del mapa.
   Cuando un personaje sale del alcance de una criatura, pregunta si hace el ataque de oportunidad. */
(function () {
  'use strict';
  const entryOf = t => (t?.combatant_id ? tracker().entries.find(e => e.id === t.combatant_id) : null);
  let loading = false;
  function monsterOf(entry) {
    if (!entry?.monsterId) return null;
    if (!window.MonsterData && !loading) {
      loading = true;
      MonsterUI.load()
        .then(() => Board.refresh())
        .catch(() => {})
        .finally(() => (loading = false));
    }
    return MonsterUI.byId(entry.monsterId) || null;
  }
  const melee = a => /cuerpo a cuerpo/i.test(a.d || '');
  function reach(t) {
    const m = monsterOf(entryOf(t));
    return m ? BoardCore.reachFromText(m.actions.filter(melee).map(a => a.d)) : null;
  }
  const actionButtons = (entry, a, kind) =>
    `${a.atk !== undefined ? button('Atacar', 'monster-attack', '', `data-entry="${entry.id}" data-kind="${kind}" data-name="${esc(a.n)}"`) : ''}${a.dc ? button('Pedir salvación', 'monster-save', 'secondary', `data-entry="${entry.id}" data-kind="${kind}" data-name="${esc(a.n)}"`) : ''}${a.atk === undefined && a.dmg ? button('Tirar daño', 'monster-attack', 'secondary', `data-entry="${entry.id}" data-kind="${kind}" data-name="${esc(a.n)}" data-noattack="1"`) : ''}`;
  const short = s => (s.length > 150 ? s.slice(0, 147) + '…' : s);
  // Salvaciones pendientes (conjuros de área de los jugadores): se resuelven también desde el tablero.
  let savesSeen = 0;
  function saves() {
    const html = typeof savesCard === 'function' ? savesCard() : '',
      n = pendingSaves().reduce((a, x) => a + x.targets.length, pendingZoneTriggers().length);
    if (n > savesSeen) setTimeout(() => Board.expand(), 0);
    savesSeen = n;
    return html;
  }
  function dock(c) {
    const pending = saves();
    return resultsCard() + pending + dockBody(c);
  }
  const dismissed = () => {
    try {
      return new Set(JSON.parse(localStorage.getItem('dnd-board-checks-' + current) || '[]'));
    } catch {
      return new Set();
    }
  };
  let requestsSeen = new Set();
  function resultsCard() {
    const closed = dismissed();
    const requests = feed.filter(
      e => e.kind === 'roll-request' && Date.parse(e.created_at) > Date.now() - 3 * 60 * 60 * 1000 && !closed.has(e.id),
    );
    if (requests.some(r => !requestsSeen.has(r.id))) setTimeout(() => Board.expand(), 0);
    requestsSeen = new Set(requests.map(r => r.id));
    return requests
      .map(r => {
        const summary = Checks.summary(r, feed, party.characters);
        return `<section class="banner board-check-results"><p><b>${esc(r.payload.label)}</b>${r.payload.dc != null ? ' · CD ' + esc(r.payload.dc) : ''}${r.payload.secret ? ' · solo DM' : ''}</p><div class="chips">${summary.rows.map(x => `<span class="chip ${x.success === true ? 'check-success' : x.success === false ? 'check-failure' : ''}">${esc(x.name)}: ${esc(x.text)}${x.success === null ? '' : ' ' + (x.success ? UIIcons.html('check', { label: 'Superada' }) : UIIcons.html('close', { label: 'Fallada' }))}</span>`).join('')}</div>${summary.group ? `<p class="small">Prueba grupal: ${summary.group}</p>` : ''}<div class="actions">${button('Cerrar', 'board-check-dismiss', 'text-btn', `data-id="${r.id}"`)}</div></section>`;
      })
      .join('');
  }
  function sheetDataOf(id) {
    const frame = document.querySelector?.('#dm-ally-control iframe');
    if (frame?.dataset.ally === id) {
      try {
        const live = frame.contentWindow?.SheetControl?.state?.() || frame.contentWindow?.state;
        if (live?.block) return live;
      } catch {
        /* marco en carga */
      }
    }
    return (typeof characterById === 'function' ? characterById(id) : null)?.data || null;
  }
  function blockDockModelOf(sheetData) {
    return sheetData?.block
      ? BoardCore.dmBlockDockModel(sheetData, {
          spellById: id => (typeof Rules !== 'undefined' ? Rules.allSpells(sheetData).find(sp => sp.id === id) : null),
          moveText: s => (typeof Homebrew !== 'undefined' ? Homebrew.moveText(s) : ''),
        })
      : null;
  }
  function dockStatsHtml({ name, entry = null, sheetSummary = null, speedText = '' }) {
    const ok = sheetSummary && !sheetSummary.broken ? sheetSummary : null;
    const hp = entry?.hp ?? ok?.hp ?? null;
    const max = entry?.max ?? ok?.maxHP ?? null;
    const ac = entry?.ac ?? ok?.ac ?? null;
    const conditions = entry?.conditions?.length ? entry.conditions : ok?.conditions || [];
    return `<div class="dm-dock-stats"><span><b>${esc(name)}</b></span><span>PG ${hp ?? '-'}/${max ?? '-'}</span>${ac ? `<span>CA ${ac}</span>` : ''}${speedText ? `<span>${esc(speedText)}</span>` : ''}${conditions.length ? `<span>${esc(conditions.join(', '))}</span>` : ''}</div>${entry?.boardOnly ? button('Añadir a iniciativa', 'init-set', 'secondary', `data-entry="${entry.id}"`) : ''}`;
  }
  function renderBlockDock({
    combatHtml,
    controls,
    characterId,
    name,
    entry = null,
    sheetData,
    blockModel,
    policy,
    speedText = '',
  }) {
    const stats = dockStatsHtml({
      name,
      entry,
      sheetSummary: sheetData ? PV.summarize(sheetData) : null,
      speedText: speedText || blockModel.speed || '',
    });
    const entryAttr = entry ? ` data-entry="${esc(entry.id)}"` : '';
    const attacksHtml = blockModel.attacks.length
      ? `<h3 class="small eyebrow section-space">Ataques${blockModel.multiattack > 1 ? ` · ${blockModel.multiattack} por acción` : ''}</h3>${blockModel.attacks
          .map(
            a =>
              `<div class="dm-dock-action"><p class="small"><b>${esc(a.name)}.</b> ${esc(a.summary)}</p><div class="actions">${button('Atacar', 'sheet-attack', '', `data-id="${esc(characterId)}"${entryAttr} data-attack="${esc(a.id)}" data-mode="${esc(a.mode)}"`)}</div></div>`,
          )
          .join('')}`
      : '';
    const savesHtml = blockModel.saveActions.length
      ? `<h3 class="small eyebrow section-space">Acciones con salvación</h3>${blockModel.saveActions
          .map(
            a =>
              `<div class="dm-dock-action"><p class="small"><b>${esc(a.name)}.</b> ${esc(a.summary)}</p><div class="actions">${button('Pedir salvación', 'sheet-cast', 'secondary', `data-id="${esc(characterId)}" data-spell="${esc(a.id)}" ${a.disabled ? 'disabled' : ''}`)}</div></div>`,
          )
          .join('')}`
      : '';
    const spellsHtml = blockModel.spells.length
      ? `<h3 class="small eyebrow section-space">Conjuros${blockModel.spellDc ? ` · CD ${blockModel.spellDc}` : ''}</h3>${blockModel.spells
          .map(
            sp =>
              `<div class="dm-dock-action"><p class="small"><b>${esc(sp.name)}.</b> ${esc(sp.meta)}</p><div class="actions">${button('Lanzar', 'sheet-cast', 'secondary', `data-id="${esc(characterId)}" data-spell="${esc(sp.id)}" ${sp.disabled ? 'disabled' : ''}`)}</div></div>`,
          )
          .join('')}`
      : '';
    const footerButtons = [
      policy.showControl ? button('Controlar', 'npc-control', 'secondary', `data-id="${esc(characterId)}"`) : '',
      policy.showAddInit ? button('Sumar a iniciativa', 'npc-init', 'secondary', `data-id="${esc(characterId)}"`) : '',
    ]
      .filter(Boolean)
      .join('');
    const footerHtml = footerButtons ? `<div class="actions section-space">${footerButtons}</div>` : '';
    return `${combatHtml}${stats}${controls}${attacksHtml}${savesHtml}${spellsHtml}${footerHtml}`;
  }
  function actorEntry(actor, entries = tracker().entries) {
    if (!actor) return null;
    if (actor.combatantId) return entries.find(e => e.id === actor.combatantId) || null;
    if (!actor.characterId) return null;
    const row = typeof characterById === 'function' ? characterById(actor.characterId) : null;
    const dmNpc =
      row &&
      typeof FriendlyNPC !== 'undefined' &&
      (FriendlyNPC.ownedByDM(row, party?.campaign) || FriendlyNPC.enemyOfDM(row, party?.campaign));
    return dmNpc ? entries.find(e => e.characterId === actor.characterId) || null : null;
  }
  function dockBody(c) {
    const t = tracker(),
      combat = BoardCore.dmCombatControls(t, party?.encounter?.active),
      combatMeta = combat.turnEntry
        ? `Ronda ${t.round} · turno de <b>${esc(combat.turnEntry.name)}</b>`
        : typeof DmInitiative !== 'undefined'
          ? esc(DmInitiative.labels[t.mode] || 'Individual')
          : '',
      combatHtml = `<section class="dm-dock-group dm-dock-combat" aria-label="Combate"><div class="dm-dock-group-head"><h3 class="small eyebrow">Combate</h3>${combatMeta ? `<span class="small muted">${combatMeta}</span>` : ''}</div><div class="actions">${combat.actions.map(a => button(a.label, a.action, a.primary ? '' : 'secondary')).join('')}</div></section>`;
    const entry = actorEntry(c.actor, t.entries);
    const characterId = entry?.characterId || c.actor?.characterId;
    const request = button(
      characterId ? 'Pedir tirada' : 'Pedir tirada a la party',
      'request',
      '',
      `data-targets="1" ${characterId ? `data-id="${characterId}"` : ''}`,
    );
    const checks =
      entry && !entry.characterId ? button('Tirar prueba', 'board-creature-check', '', `data-entry="${entry.id}"`) : '';
    const loot = button('Botín', 'board-loot', 'secondary');
    const controls = `<div class="actions section-space">${request}${checks}${loot}</div>`;
    if (!entry) {
      if (c.actor?.characterId) {
        const row =
            typeof characterById === 'function'
              ? characterById(c.actor.characterId)
              : party?.characters.find(x => x.id === c.actor.characterId),
          x = row && PV.summarize(row.data),
          dmNpc =
            row &&
            typeof FriendlyNPC !== 'undefined' &&
            (FriendlyNPC.ownedByDM(row, party.campaign) || FriendlyNPC.enemyOfDM(row, party.campaign));
        if (dmNpc) {
          const sheetData = sheetDataOf(c.actor.characterId) || row?.data || null;
          const policy = BoardCore.dmSheetDockPolicy(sheetData, { inInitiative: false });
          const blockModel = policy.showBlock ? blockDockModelOf(sheetData) : null;
          if (blockModel)
            return renderBlockDock({
              combatHtml,
              controls,
              characterId: c.actor.characterId,
              name: c.actor.name,
              sheetData,
              blockModel,
              policy,
            });
          return `${combatHtml}${controls}<p><b>${esc(c.actor.name)}</b>${x && !x.broken ? ` · ${x.hp ?? '—'}/${x.maxHP} PG · CA ${x.ac}` : ''}</p><div class="actions section-space">${button('Controlar', 'npc-control', '', `data-id="${esc(c.actor.characterId)}"`)}${button('Sumar a iniciativa', 'npc-init', 'secondary', `data-id="${esc(c.actor.characterId)}"`)}</div>`;
        }
        return `${combatHtml}${controls}<p><b>${esc(c.actor.name)}</b>${x && !x.broken ? ` · ${x.hp ?? '—'}/${x.maxHP} PG · CA ${x.ac}` : ''}</p><p class="small muted">Los jugadores atacan desde su ficha. Tocá una criatura para sus acciones.</p><div class="actions">${button('↻ Otra tirada', 'reroll', 'secondary', `data-id="${c.actor.characterId}" title="Le permite repetir una tirada de ataque o de conjuro"`)}</div>`;
      }
      return `${combatHtml}${controls}<p class="small muted">Tocá una criatura del mapa para ver sus acciones. Después tocá a un personaje para elegirlo como objetivo: la ventana de ataque ya lo trae elegido, con ventaja si lo flanquean.</p><p class="small muted">Al mover una ficha en combate, quien sale del alcance de un enemigo provoca un ataque de oportunidad (Mayúsculas al soltar: movimiento libre).</p>`;
    }
    const m = monsterOf(entry);
    const sheetData = entry.characterId ? sheetDataOf(entry.characterId) : null;
    const blockModel = blockDockModelOf(sheetData);
    const speedText = m?.speed || blockModel?.speed || '';
    const sheetSummary = sheetData ? PV.summarize(sheetData) : null;
    const stats = dockStatsHtml({ name: entry.name, entry, sheetSummary, speedText });
    if (entry.characterId) {
      const policy = BoardCore.dmSheetDockPolicy(sheetData, { inInitiative: true });
      if (!blockModel || !policy.showBlock)
        return `${combatHtml}${stats}${controls}<div class="actions section-space">${button('Controlar', 'npc-control', '', `data-id="${entry.characterId}"`)}</div>`;
      return renderBlockDock({
        combatHtml,
        controls,
        characterId: entry.characterId,
        name: entry.name,
        entry,
        sheetData,
        blockModel,
        policy,
        speedText,
      });
    }
    if (!m)
      return `${combatHtml}${stats}${controls}<p class="small muted">${entry.monsterId ? 'Cargando sus acciones…' : 'Criatura sin estadísticas del SRD: resolvé sus ataques a mano.'}</p>`;
    const list = (arr, kind, title) =>
      arr.length
        ? `<h3 class="small eyebrow section-space">${title}</h3>${arr.map(a => `<div class="dm-dock-action"><p class="small"><b>${esc(a.n)}.</b> ${esc(short(a.d || ''))}</p>${actionButtons(entry, a, kind) ? `<div class="actions">${actionButtons(entry, a, kind)}</div>` : ''}</div>`).join('')}`
        : '';
    const canMakeSheet = typeof BestiaryBlocks !== 'undefined' && BestiaryBlocks.qualifies(m);
    // Monstruo sin ficha: todo su bloque (ataques, áreas, conjuros, recargas, legendarias) desde acá.
    const rt = typeof MonsterRuntimeUI !== 'undefined' ? MonsterRuntimeUI.runtimeOf(entry) : null;
    if (rt)
      return `${combatHtml}${stats}${controls}${MonsterRuntimeUI.dockHtml(rt, { actionButtons, short })}<div class="actions section-space">${button('Bloque completo', 'monster-open', 'secondary', `data-entry="${entry.id}"`)}${canMakeSheet ? button('Crear ficha', 'monster-make-sheet', 'text-btn', `data-entry="${entry.id}"`) : ''}</div>`;
    return `${combatHtml}${stats}${controls}${list(m.actions, 'actions', 'Acciones')}${list(m.reactions, 'reactions', 'Reacciones')}${list(m.legendary, 'legendary', 'Legendarias')}<div class="actions section-space">${canMakeSheet ? button('Crear ficha', 'monster-make-sheet', '', `data-entry="${entry.id}"`) : ''}${button('Bloque completo', 'monster-open', 'secondary', `data-entry="${entry.id}"`)}</div>`;
  }
  function pick(c) {
    window.boardPick = BoardCore.dmBoardPickFor(c, actorEntry(c.actor));
  }
  function opportunity({ reactor, mover }) {
    const entry = entryOf(reactor);
    if (!entry || entry.status === 'derrotado') return;
    const m = monsterOf(entry),
      acts = (m?.actions || []).filter(a => melee(a) && a.atk !== undefined);
    if (document.getElementById('modal').open || !acts.length)
      return toast(`${mover.name} sale del alcance de ${entry.name}: ataque de oportunidad.`);
    window.boardPick = {
      entryId: entry.id,
      characterId: mover.character_id || null,
      name: mover.name,
      distance: 5,
      flank: false,
      flankWith: '',
      foeAdjacent: false,
    };
    modal(
      'Ataque de oportunidad',
      `<p><b>${esc(mover.name)}</b> sale del alcance de <b>${esc(entry.name)}</b>. Con su reacción puede hacer un ataque cuerpo a cuerpo (una reacción por ronda).</p>${acts.map(a => `<div class="dm-dock-action"><p class="small"><b>${esc(a.n)}.</b> ${esc(short(a.d || ''))}</p><div class="actions">${actionButtons(entry, a, 'actions')}</div></div>`).join('')}`,
      null,
    );
    document.getElementById('modal').addEventListener('close', () => pick(Board.context()), { once: true });
  }
  function doorRoll(token, method, onDone) {
    const entry = entryOf(token);
    if (!entry) throw Error('Esa criatura ya no está en el encuentro.');
    const monster = monsterOf(entry),
      options = Checks.creatureOptions(monster, entry, Rules);
    const option =
      options.find(x =>
        method === 'break' ? x.type === 'skill' && x.id === 'athletics' : x.type === 'ability' && x.id === 'dex',
      ) || options.find(x => x.type === 'ability' && x.id === 'str');
    RollUI.d20({
      ...option,
      title: entry.name + ' · ' + (method === 'break' ? 'Derribar la puerta' : 'Forzar la cerradura'),
      share: false,
      actor: { creature: true, conditions: entry.conditions || [], exhaustion: entry.exhaustion || 0 },
      editableBonus: !monster,
      onDone,
    });
  }
  let lastLootMarkup = '';
  function lootDialog() {
    let dialog = document.getElementById('board-loot-dialog');
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.id = 'board-loot-dialog';
    dialog.className = 'board-loot-dialog';
    dialog.setAttribute('aria-labelledby', 'board-loot-title');
    dialog.innerHTML = `<div class="ui-dialog-layout">
      <header class="modal-head ui-dialog-head">
        <h2 id="board-loot-title">Botín de la party</h2>
        <div class="board-loot-head-actions">
          ${UIDialog.help(
            'Cómo se comparte el botín',
            'Lo que agregues queda oculto hasta que lo muestres. Agrupalo por cofre o lugar para mostrar todo junto cuando la party lo encuentre.',
          )}
          <button type="button" class="ui-button ui-quiet ui-icon-button dialog-close" data-close aria-label="Cerrar">${UIIcons.html('close')}</button>
        </div>
      </header>
      <div class="modal-body ui-dialog-body" id="board-loot-body"></div>
      <footer class="modal-actions ui-dialog-actions">
        <button type="button" class="ui-button ui-quiet" data-close>Listo</button>
        <button type="button" class="ui-button ui-secondary" data-action="coins-split">Repartir monedas</button>
        <button type="button" class="ui-button ui-primary" data-action="loot-add">+ Agregar botín</button>
      </footer>
    </div>`;
    document.getElementById('modal').before(dialog);
    return dialog;
  }
  function renderLootDialog() {
    if (!party) return;
    const body = document.getElementById('board-loot-body');
    if (!body) return;
    const list = TableExtras.dmLootHtml(party, 'board-loot-chest');
    const markup = UIDialog.section(list || UIDialog.note('Sin botín para repartir.'));
    if (markup === lastLootMarkup) return;
    const scroll = body.scrollTop;
    body.innerHTML = markup;
    lastLootMarkup = markup;
    body.scrollTop = scroll;
  }
  function refreshLootDialog() {
    if (document.getElementById('board-loot-dialog')?.open) renderLootDialog();
  }
  async function launchEncounter(id, askInitiative = true) {
    await Encounters.launch(id, askInitiative);
    await Board.reload?.();
  }
  function closed() {
    const dialog = document.getElementById('board-loot-dialog');
    if (dialog?.open) dialog.close();
  }
  const canMakeSheet = t => {
    const e = entryOf(t);
    if (!e || e.characterId || e.kind !== 'monster') return false;
    const m = monsterOf(e);
    return Boolean(m && typeof BestiaryBlocks !== 'undefined' && BestiaryBlocks.qualifies(m));
  };
  const makeSheet = id => actions['monster-make-sheet']({ dataset: { entry: id } });
  const hooks = {
    pick,
    combatantAppearance: c =>
      typeof MonsterRuntimeUI !== 'undefined'
        ? MonsterRuntimeUI.appearanceOf(tracker().entries.find(e => e.id === c.id))
        : null,
    dock,
    reach,
    opportunity,
    doorRoll,
    canMakeSheet,
    makeSheet,
    launchEncounter,
    refresh: refreshLootDialog,
    closed,
    shareRoll: (payload, visibility) => send('roll', payload, null, visibility || 'all'),
  };
  if (typeof MonsterRuntimeUI !== 'undefined') MonsterRuntimeUI.bindHooks(hooks);
  // Empezar combate / Pedir iniciativa: si hay encuentros preparados sin lanzar, primero se elige uno.
  function combatPicker(kind) {
    const t = tracker();
    const placed = Board.preparedTokens?.() || { tokens: [], mapId: null };
    const model = BoardCore.combatPickerModel({
      encounters: typeof Encounters !== 'undefined' ? Encounters.list() : [],
      tokens: placed.tokens,
      mapId: placed.mapId,
      mode: t.mode,
      hasParticipants: t.entries.some(e => !e.boardOnly),
      kind,
    });
    if (!model.show) return actions[model.fallback]();
    modal(
      kind === 'request' ? 'Pedir iniciativa' : 'Empezar combate',
      `<p class="small">Hay encuentros preparados sin lanzar. Lanzalos para que sus criaturas tiren iniciativa con la party.</p>${model.choices
        .map(
          c =>
            `<div class="dm-dock-action"><p><b>${esc(c.name)}</b> <span class="small muted">· ${c.count} ${c.count === 1 ? 'criatura' : 'criaturas'}${c.here ? ' · en este mapa' : ''}</span></p><div class="actions">${button('¡Lanzar!', 'board-combat-launch', '', `data-id="${esc(c.id)}"`)}${button('Lanzar y elegir iniciativa', 'board-combat-launch', 'secondary', `data-id="${esc(c.id)}" data-mode="1"`)}</div></div>`,
        )
        .join(
          '',
        )}<div class="actions section-space">${model.extras.map(x => button(x.label, 'board-combat-plain', 'secondary', `data-next="${x.action}"`)).join('')}</div>`,
      null,
    );
  }
  const closeModal = () => document.getElementById('modal')?.close();
  Object.assign(actions, {
    'board-combat-start': () => combatPicker('start'),
    'board-combat-request': () => combatPicker('request'),
    'board-combat-launch': e => {
      closeModal();
      return launchEncounter(e.dataset.id, !e.dataset.mode);
    },
    'board-combat-plain': e => {
      closeModal();
      return actions[e.dataset.next === 'init-request' ? 'init-request' : 'init-next']();
    },
    'sheet-cast': e => DmFriendlyUI.cast(e.dataset.id, e.dataset.spell),
    'sheet-attack': e =>
      DmFriendlyUI.attack(
        e.dataset.id,
        e.dataset.attack,
        e.dataset.mode || 'action',
        BoardCore.dmMatchBoardPick(window.boardPick, { entryId: e.dataset.entry, characterId: e.dataset.id }),
      ),
    'board-loot': e => {
      if (!current || !party) throw Error('Abrí una mesa primero.');
      const dialog = lootDialog();
      lastLootMarkup = '';
      renderLootDialog();
      if (!dialog.open) UIDialog.open(dialog, e);
    },
    'board-check-dismiss': e => {
      const ids = dismissed();
      ids.add(Number(e.dataset.id));
      localStorage.setItem('dnd-board-checks-' + current, JSON.stringify([...ids].slice(-200)));
      Board.refresh();
    },
    'board-creature-check': e => {
      const entry = tracker().entries.find(x => x.id === e.dataset.entry);
      if (!entry) throw Error('Esa criatura ya no está en el encuentro.');
      RollUI.checkPicker(
        Checks.creatureOptions(monsterOf(entry), entry, Rules),
        'board-creature-roll',
        `data-entry="${entry.id}"`,
      );
    },
    'board-creature-roll': e => {
      const entry = tracker().entries.find(x => x.id === e.dataset.entry);
      if (!entry) throw Error('Esa criatura ya no está en el encuentro.');
      const monster = monsterOf(entry),
        option = Checks.creatureOptions(monster, entry, Rules).find(
          x => x.type === e.dataset.type && x.id === e.dataset.id,
        );
      if (!option) return;
      RollUI.d20({
        ...option,
        title: entry.name + ' · ' + option.label,
        share: false,
        actor: { creature: true, conditions: entry.conditions || [], exhaustion: entry.exhaustion || 0 },
        editableBonus: !monster,
        fields: '<label class="check"><input type="checkbox" name="public">Mostrar a la mesa</label>',
        onDone: r =>
          send(
            'roll',
            {
              character: entry.name,
              combatantId: entry.id,
              label: option.label,
              rolls: r.rolls,
              dice: r.dice,
              natural: r.natural,
              bonus: r.bonus,
              total: r.total,
              physical: r.physical,
            },
            null,
            r.public && !entry.hidden ? 'all' : 'dm',
          ),
      });
    },
    'board-open': () => {
      if (!current) throw Error('Abrí una mesa primero.');
      MonsterUI.load()
        .then(() => Board.refresh())
        .catch(() => {});
      Board.open(current, hooks);
      if (!RollDice.readDiceMode() && !document.getElementById('modal')?.open) void RollDice.askDiceMode(modal);
    },
  });
})();
