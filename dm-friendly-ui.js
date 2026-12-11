/* El DM crea y juega los PNJ aliados desde la mesa. */
const DmFriendlyUI = (() => {
  'use strict';

  function card(list, entries, enemy = false) {
    const rows = list
      .map(({ row, x }) => {
        const data = `data-id="${esc(row.id)}"`;
        const pending =
          enemy && feed.some(e => e.kind === 'damage' && e.target_character === row.id && e.applied_at === null);
        return `<div class="dm-ally-row dm-line"><div><strong>${esc(row.name)}</strong><p class="small muted">${esc(x.line)} · ${esc(x.race)} · ${x.hp ?? '—'}/${x.maxHP ?? '—'} PG${pending ? ' · Daño pendiente' : ''}</p></div>${dmActions(
          dmButton('Controlar', 'npc-control', 'secondary', data) +
            (entries.some(e => e.characterId === row.id)
              ? '<span class="small muted">En iniciativa</span>'
              : dmButton('Sumar a iniciativa', 'npc-init', 'quiet', data)) +
            dmButton('Quitar', 'kick', 'quiet', data),
        )}</div>`;
      })
      .join('');
    const kind = enemy ? 'enemigos' : 'aliados';
    return dmSection('PNJ ' + kind, rows, {
      meta: rows ? '' : dmMeta('Sin ' + kind + '.'),
      actions: dmButton(enemy ? '+ Nuevo enemigo' : '+ Nuevo aliado', enemy ? 'enemy-npc-new' : 'npc-new', 'quiet'),
    });
  }

  async function create(enemy = false) {
    const campaign = party.campaign;
    await OfficialContent.ready();
    const { classes, races } = FriendlyNPC.choices();
    let selected = [];
    const read = fd => ({
      name: String(fd.get('name') || ''),
      classId: fd.get('class'),
      level: Number(fd.get('level')),
      raceId: fd.get('race'),
      campaignSources: Cloud.cleanSettings(campaign.settings).sources,
      creatureModel: UIDialog.npcMiniChoice(fd),
      enemy,
    });
    modal(
      enemy ? 'Nuevo PNJ enemigo' : 'Nuevo PNJ aliado',
      `${field('Nombre', 'name', '', 'text', 'maxlength="100" required')}
      <div class="form-grid">${select(
        'Clase',
        'class',
        classes.map(c => [c.id, c.name]),
        'fighter',
      )}
      ${field('Nivel', 'level', 1, 'number', 'min="1" max="20" required')}
      ${select('Raza', 'race', [['', 'Elegí una raza'], ...races.map(r => [r.id, r.name + ' · ' + r.source])])}</div>
      ${UIDialog.npcMiniFields()}
      <div id="dm-ally-spells"></div>`,
      async fd => {
        const s = FriendlyNPC.create(read(fd), selected);
        await (enemy ? Cloud.createEnemyNpc(campaign, s) : Cloud.createFriendlyNpc(campaign, s));
        if (current === campaign.id) await refresh();
        toast('PNJ guardado en la mesa.');
      },
      enemy ? 'Crear enemigo' : 'Crear aliado',
    );
    const form = $('#dialog-form');
    UIDialog.bindNpcMini(form, () => Miniatures.initial(read(new FormData(form))));
    const pane = $('#dm-ally-spells');
    function renderSpells(adding = '') {
      const input = read(new FormData(form));
      if (!input.raceId || !Number.isInteger(input.level) || input.level < 1 || input.level > 20) {
        pane.innerHTML = '';
        return;
      }
      const { limit, pool } = FriendlyNPC.spellOptions(FriendlyNPC.baseSheet(input));
      const counts = { cantrip: 0, spell: 0 };
      const group = sp => (sp.level ? 'spell' : 'cantrip');
      const byId = new Map(pool.map(sp => [sp.id, sp]));
      selected = [...new Set([...selected, ...(adding ? [adding] : [])])].filter(id => {
        const sp = byId.get(id);
        return sp && counts[group(sp)]++ < limit[group(sp)];
      });
      counts.cantrip = selected.filter(id => byId.get(id).level === 0).length;
      counts.spell = selected.length - counts.cantrip;
      const remaining = pool.filter(sp => !selected.includes(sp.id) && counts[group(sp)] < limit[group(sp)]);
      pane.innerHTML = pool.length
        ? `<fieldset><legend>Conjuros</legend><p class="small muted">${counts.cantrip}/${limit.cantrip} trucos · ${counts.spell}/${limit.spell} conjuros</p>${
            remaining.length
              ? select('Añadir conjuro', 'spell-add', [
                  ['', 'Elegí un conjuro'],
                  ...remaining.map(sp => [sp.id, `${sp.level ? 'Nivel ' + sp.level : 'Truco'} · ${sp.name}`]),
                ])
              : ''
          }<div class="actions">${selected.map(id => `<button type="button" class="button secondary" data-ally-spell="${esc(id)}" aria-label="Quitar ${esc(byId.get(id).name)}">${esc(byId.get(id).name)} ×</button>`).join('')}</div></fieldset>`
        : '';
    }
    form.addEventListener('change', e => {
      if (['class', 'level', 'race', 'spell-add'].includes(e.target.name))
        renderSpells(e.target.name === 'spell-add' ? e.target.value : '');
    });
    pane.addEventListener('click', e => {
      const item = e.target.closest('[data-ally-spell]');
      if (!item) return;
      selected = selected.filter(id => id !== item.dataset.allySpell);
      renderSpells();
      pane.querySelector('select')?.focus();
    });
    renderSpells();
  }

  function rowFor(id) {
    const row = characterById(id);
    if (!row || !(FriendlyNPC.ownedByDM(row, party.campaign) || FriendlyNPC.enemyOfDM(row, party.campaign)))
      throw Error('Ese PNJ ya no está en la mesa.');
    return row;
  }

  let closeBound = false;

  function bindControlClose(panel) {
    if (closeBound || !panel) return;
    closeBound = true;
    panel.addEventListener('close', () => globalThis.Board?.refresh?.());
  }

  // Cada apertura del panel; un seguimiento de «solo el diálogo» viejo se detiene al abrir otro.
  let controlRun = 0;

  // Cambia la ficha ya cargada entre ficha completa y solo el diálogo, sin recargarla.
  function setDialogOnly(frame, on) {
    try {
      const win = frame.contentWindow;
      if (!win?.SheetControl) return false;
      win.document.body.classList.toggle('sheet-dialog-only', on);
      const url = new URL(win.location.href);
      if (on) url.searchParams.set('solo', 'dialogo');
      else url.searchParams.delete('solo');
      win.history.replaceState(win.history.state, '', url);
      return true;
    } catch {
      return false;
    }
  }

  // Mantener la ficha montada al cerrar permite que termine el guardado y reciba curaciones.
  // dialogOnly: las acciones del dock muestran solo su diálogo, nunca la ficha del PNJ. board: el conjuro se
  // apunta en el tablero de la ficha, así que el panel abre grande desde el principio.
  async function control(id, { dialogOnly = false, board = false } = {}) {
    await enemyDamageJob;
    const row = rowFor(id);
    const camp = party.campaign;
    const localId = Cloud.restore({ ...row, campaign_id: camp.id, campaigns: camp });
    const panel = $('#dm-ally-control');
    bindControlClose(panel);
    const run = ++controlRun;
    const frame = panel.querySelector('iframe');
    const solo = dialogOnly ? '1' : '';
    const otherAlly = frame.dataset.ally !== id;
    if (otherAlly || (frame.dataset.solo !== solo && !setDialogOnly(frame, dialogOnly))) {
      if (frame.contentWindow?.Cloud) await frame.contentWindow.Cloud.flush();
      frame.dataset.ally = id;
      frame.src = './app.html?aliado=' + encodeURIComponent(localId) + (dialogOnly ? '&solo=dialogo' : '') + '#combat';
      if (otherAlly) refreshEnemyDamage();
    }
    frame.dataset.solo = solo;
    panel.classList.toggle('dm-ally-dialog-only', dialogOnly);
    panel.classList.toggle('dm-ally-board', dialogOnly && board);
    frame.style.height = '';
    panel.querySelector('h2').textContent = row.name;
    frame.title = (dialogOnly ? 'Acción de ' : 'Ficha de ') + row.name;
    UIDialog.open(panel);
    return run;
  }

  // ¿La ficha muestra todavía la acción? Un diálogo abierto o el apuntado de un conjuro en su tablero.
  function actionOpen(win) {
    const doc = win.document;
    if (doc.querySelector('dialog[open]')) return true;
    const casting = doc.getElementById('board-casting');
    return Boolean(win.Board?.isOpen?.() && casting && !casting.hidden);
  }

  // El marco toma el alto del diálogo, como cualquier otro diálogo de la pantalla del DM; el tablero usa el panel grande.
  function fitDialog(panel, frame, win) {
    const board = Boolean(win.Board?.isOpen?.());
    panel.classList.toggle('dm-ally-board', board);
    const dialog = board ? null : [...win.document.querySelectorAll('dialog[open]')].at(-1);
    if (!dialog) {
      if (board) frame.style.height = '';
      return;
    }
    const body = dialog.querySelector('.ui-dialog-body');
    const height = Math.ceil(dialog.offsetHeight + (body ? body.scrollHeight - body.clientHeight : 0));
    if (height > 0 && frame.style.height !== height + 'px') frame.style.height = height + 'px';
  }

  // Cuando la acción termina (hecha o cancelada), se cierra el panel; la ficha queda montada.
  function closeWithAction(run, panel, frame) {
    let idle = 0;
    const tick = () => {
      if (run !== controlRun || !panel.open) return;
      let win = null,
        open = false;
      try {
        win = frame.contentWindow;
        open = actionOpen(win);
        fitDialog(panel, frame, win);
      } catch {
        /* marco recargándose */
      }
      idle = open ? 0 : idle + 1;
      if (idle < 3) {
        setTimeout(tick, 120);
        return;
      }
      // El aviso que dejó la ficha (daño aplicado, por qué no se pudo) se muestra en la pantalla del DM.
      try {
        const note = win?.document.getElementById('toast');
        if (note && !note.hidden && note.textContent.trim()) toast(note.textContent.trim());
      } catch {
        /* sin aviso */
      }
      panel.close();
    };
    tick();
  }

  async function sheetForAction(id, board = false) {
    const run = await control(id, { dialogOnly: true, board });
    const panel = $('#dm-ally-control'),
      frame = panel.querySelector('iframe');
    const win = await waitForSheet(frame, id);
    if (!win && run === controlRun && panel.open) {
      panel.close();
      toast('No se pudo abrir la ficha del PNJ. Probá de nuevo.');
    }
    return win && { win, run, panel, frame };
  }

  async function waitForSheet(frame, id, timeoutMs = 10000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (!frame || frame.dataset.ally !== id) return null;
      try {
        const win = frame.contentWindow,
          sheet = win?.SheetControl,
          table = sheet?.tableUI();
        if (
          sheet?.state() &&
          win.BoardPlayer &&
          table?.link?.()?.characterId === id &&
          table.ready?.() === true &&
          sheet.actions['attack-open']
        )
          return win;
      } catch {
        /* espera a que termine de cargar el marco */
      }
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    return null;
  }

  function prepareUnlinkedAlly(win, id) {
    if (tracker().entries.some(e => e.characterId === id)) return;
    const sheetState = win.SheetControl.state();
    if (sheetState?.friendlyNpc === true && sheetState.block && win.Combat?.data(sheetState).active) {
      win.Combat.finish(sheetState);
      delete win.Combat.data(sheetState).tableTurn;
    }
  }

  async function cast(id, spellId) {
    const sheet = await sheetForAction(id, true);
    if (!sheet) return;
    const { win, run, panel, frame } = sheet;
    try {
      prepareUnlinkedAlly(win, id);
      await win.BoardPlayer.openCast(spellId);
    } finally {
      frame.focus();
      closeWithAction(run, panel, frame);
    }
  }

  async function attack(id, attackId, mode = 'action', targetContext = null) {
    const sheet = await sheetForAction(id);
    if (!sheet) return;
    const { win, run, panel, frame } = sheet;
    try {
      prepareUnlinkedAlly(win, id);
      if (win.Board?.isOpen?.()) win.Board.close();
      win.SheetControl.tableUI().setBoardContext(
        targetContext?.characterId || targetContext?.combatantId
          ? {
              ...targetContext,
              target: {
                id: targetContext.characterId || targetContext.combatantId,
                name: targetContext.name || '',
                combatantId: targetContext.combatantId || null,
                characterId: targetContext.characterId || null,
              },
            }
          : null,
      );
      try {
        win.SheetControl.actions['attack-open']({ dataset: { id: attackId, mode } });
      } catch (err) {
        (win.toast || toast)(err.message);
      }
    } finally {
      frame.focus();
      closeWithAction(run, panel, frame);
    }
  }

  async function addToTracker(id, hidden = false, row = rowFor(id)) {
    const existing = tracker().entries.find(e => e.characterId === id);
    if (existing) return existing.id;
    const modifier = PV.summarize(row.data).initiative;
    const init = d20() + modifier;
    if (row.data.enemyNpc === true) {
      await Cloud.addEnemyNpcToInitiative(id, init, hidden);
      // Tipo de criatura del bloque (migración 039): sin esa migración, se sigue sin él.
      const type = typeof MagicItems !== 'undefined' ? MagicItems.creatureTypeOf(row.data.block?.type) : null;
      if (type) await Cloud.updateCombatant(id, { creature_type: type }).catch(() => {});
      return id;
    }
    const added = await Cloud.addCombatant(current, {
      id,
      kind: 'pc',
      character_id: id,
      name: row.name,
      tiebreak: modifier,
      init,
    });
    return added.id;
  }

  function initiative(id) {
    const row = rowFor(id);
    if (row.data.enemyNpc)
      return modal(
        'Sumar a ' + row.name + ' a iniciativa',
        '<label class="check"><input type="checkbox" name="hidden">Ocultar al enemigo hasta revelarlo</label>',
        fd => encounterChange(() => addToTracker(id, fd.has('hidden'))),
        'Sumar',
      );
    return encounterChange(() => addToTracker(id));
  }

  return { card, create, control, cast, attack, initiative, addToTracker, rowFor };
})();
