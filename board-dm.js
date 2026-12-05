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
  function dockBody(c) {
    const t = tracker(),
      turn = t.turn >= 0 ? t.entries[t.turn] : null,
      next = t.entries.some(e => !e.boardOnly)
        ? `<div class="actions">${button(t.turn < 0 ? 'Empezar combate' : 'Siguiente turno', 'init-next', '')}</div>`
        : '';
    const head = turn ? `<p class="small muted">Ronda ${t.round} · turno de <b>${esc(turn.name)}</b></p>` : '';
    const entry = c.actor?.combatantId ? t.entries.find(e => e.id === c.actor.combatantId) : null;
    const characterId = entry?.characterId || c.actor?.characterId;
    const request = button(
      characterId ? 'Pedir tirada' : 'Pedir tirada a la party',
      'request',
      '',
      `data-targets="1" ${characterId ? `data-id="${characterId}"` : ''}`,
    );
    const checks =
      entry && !entry.characterId ? button('Tirar prueba', 'board-creature-check', '', `data-entry="${entry.id}"`) : '';
    const controls = `<div class="actions section-space">${request}${checks}</div>`;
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
        if (dmNpc)
          return `${head}${controls}<p><b>${esc(c.actor.name)}</b>${x && !x.broken ? ` · ${x.hp ?? '—'}/${x.maxHP} PG · CA ${x.ac}` : ''}</p><div class="actions section-space">${button('Controlar', 'npc-control', '', `data-id="${esc(c.actor.characterId)}"`)}${button('Sumar a iniciativa', 'npc-init', 'secondary', `data-id="${esc(c.actor.characterId)}"`)}</div>${next}`;
        return `${head}${controls}<p><b>${esc(c.actor.name)}</b>${x && !x.broken ? ` · ${x.hp ?? '—'}/${x.maxHP} PG · CA ${x.ac}` : ''}</p><p class="small muted">Los jugadores atacan desde su ficha. Tocá una criatura para sus acciones.</p><div class="actions">${button('↻ Otra tirada', 'reroll', 'secondary', `data-id="${c.actor.characterId}" title="Le permite repetir una tirada de ataque o de conjuro"`)}</div>${next}`;
      }
      return `${head}${controls}<p class="small muted">Tocá una criatura del mapa para ver sus acciones. Después tocá a un personaje para elegirlo como objetivo: la ventana de ataque ya lo trae elegido, con ventaja si lo flanquean.</p><p class="small muted">Al mover una ficha en combate, quien sale del alcance de un enemigo provoca un ataque de oportunidad (Mayúsculas al soltar: movimiento libre).</p>${next}`;
    }
    const m = monsterOf(entry);
    const stats = `<div class="dm-dock-stats"><span><b>${esc(entry.name)}</b></span><span>PG ${entry.hp ?? '-'}/${entry.max ?? '-'}</span>${entry.ac ? `<span>CA ${entry.ac}</span>` : ''}${m ? `<span>${esc(m.speed)}</span>` : ''}${entry.conditions.length ? `<span>${esc(entry.conditions.join(', '))}</span>` : ''}</div>${entry.boardOnly ? button('Añadir a iniciativa', 'init-set', 'secondary', `data-entry="${entry.id}"`) : ''}`;
    if (entry.characterId)
      return `${head}${stats}${controls}<div class="actions section-space">${button('Controlar', 'npc-control', '', `data-id="${entry.characterId}"`)}</div>${next}`;
    if (!m)
      return `${head}${stats}${controls}<p class="small muted">${entry.monsterId ? 'Cargando sus acciones…' : 'Criatura sin estadísticas del SRD: resolvé sus ataques a mano.'}</p>${next}`;
    const list = (arr, kind, title) =>
      arr.length
        ? `<h3 class="small eyebrow section-space">${title}</h3>${arr.map(a => `<div class="dm-dock-action"><p class="small"><b>${esc(a.n)}.</b> ${esc(short(a.d || ''))}</p>${actionButtons(entry, a, kind) ? `<div class="actions">${actionButtons(entry, a, kind)}</div>` : ''}</div>`).join('')}`
        : '';
    const canMakeSheet = typeof BestiaryBlocks !== 'undefined' && BestiaryBlocks.qualifies(m);
    return `${head}${stats}${controls}${list(m.actions, 'actions', 'Acciones')}${list(m.reactions, 'reactions', 'Reacciones')}${list(m.legendary, 'legendary', 'Legendarias')}<div class="actions section-space">${canMakeSheet ? button('Crear ficha', 'monster-make-sheet', '', `data-entry="${entry.id}"`) : ''}${button('Bloque completo', 'monster-open', 'secondary', `data-entry="${entry.id}"`)}</div>${next}`;
  }
  function pick(c) {
    window.boardPick = c.actor?.combatantId
      ? {
          entryId: c.actor.combatantId,
          characterId: c.characterId || null,
          name: c.name || '',
          distance: c.distance ?? 0,
          flank: !!c.flank,
          flankWith: c.flankWith || '',
          foeAdjacent: !!c.foeAdjacent,
        }
      : null;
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
  const canMakeSheet = t => {
    const e = entryOf(t);
    if (!e || e.characterId || e.kind !== 'monster') return false;
    const m = monsterOf(e);
    return Boolean(m && typeof BestiaryBlocks !== 'undefined' && BestiaryBlocks.qualifies(m));
  };
  const makeSheet = id => actions['monster-make-sheet']({ dataset: { entry: id } });
  const hooks = { pick, dock, reach, opportunity, doorRoll, canMakeSheet, makeSheet };
  Object.assign(actions, {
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
