/* Encuentros preparados del DM: se arman antes y solo los ve el DM y se lanzan con un botón.
   Al lanzar: entra la party, entran todas las criaturas, se pide iniciativa y cada pantalla muestra la animación. */
const Encounters = (() => {
  'use strict';
  const STYLES = {
    battle: ['¡Combate!', 'Pelea'],
    ambush: ['¡Emboscada!', 'Emboscada'],
    boss: ['¡Peligro!', 'Enemigo poderoso'],
    reinforce: ['¡Refuerzos!', 'Refuerzos'],
  };
  // Animaciones de entrada por tipo de criatura (valor «tema/variante»).
  const THEMES = [
    ['undead', 'Muertos vivientes'],
    ['necro', 'Nigromante'],
    ['arcane', 'Mago o hechicero'],
    ['cult', 'Culto oscuro'],
    ['dragon/fire', 'Dragón de fuego'],
    ['dragon/ice', 'Dragón de hielo'],
    ['dragon/lightning', 'Dragón del rayo'],
    ['dragon/poison', 'Dragón venenoso'],
    ['dragon/acid', 'Dragón de ácido'],
    ['giant', 'Gigante, trol u ogro'],
    ['fiend', 'Demonio o diablo'],
    ['aberration', 'Aberración'],
    ['beast', 'Bestia'],
    ['monstrosity', 'Monstruosidad'],
    ['swarm', 'Enjambre'],
    ['warband', 'Banda de guerra (goblins, orcos, kobolds)'],
    ['humanoid', 'Humanoides (bandidos, soldados)'],
    ['web', 'Arañas'],
    ['elemental', 'Elemental'],
    ['construct', 'Constructo'],
    ['plant', 'Plantas'],
    ['ooze', 'Cieno'],
    ['fey', 'Feérico'],
    ['celestial', 'Celestial'],
  ];
  // El tablero usa estos ids para encontrar las fichas ocultas.
  const uid = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const launches = new Map();
  let snapshot = { id: null, rows: [], error: '' };
  let queue = Promise.resolve();
  function enqueue(fn) {
    const job = queue.then(fn);
    queue = job.catch(() => {});
    return job;
  }
  function sync(id = current) {
    return enqueue(async () => {
      if (!id || id !== current) return;
      try {
        const rows = await Cloud.preparedEncounters(id);
        if (id === current) {
          const changed =
            snapshot.id !== id || snapshot.error || JSON.stringify(snapshot.rows) !== JSON.stringify(rows);
          if (changed) {
            snapshot = { id, rows, error: '' };
            draw();
          }
        }
      } catch (err) {
        if (id === current && (snapshot.id !== id || snapshot.error !== err.message)) {
          snapshot = { id, rows: snapshot.id === id ? snapshot.rows : [], error: err.message };
          draw();
        }
      }
    });
  }
  const list = (id = current) => (snapshot.id === id ? snapshot.rows.map(row => row.data) : []);
  const get = id => list().find(x => x.id === id);
  function save(campaignId, id, make, previous) {
    return enqueue(async () => {
      if (campaignId !== current || snapshot.id !== campaignId || snapshot.error)
        throw Error('Volvé a sincronizar los encuentros de esta mesa.');
      const row = snapshot.rows.find(item => item.data.id === id);
      if (previous && JSON.stringify(row?.data) !== JSON.stringify(previous))
        throw Error('El encuentro cambió en otro dispositivo. Volvé a abrirlo para editarlo.');
      const data = make(row?.data);
      const saved = await Cloud.savePreparedEncounter(campaignId, id, data, row?.revision ?? null);
      if (campaignId !== current) return;
      if (!saved) {
        sync(campaignId);
        throw Error('El encuentro cambió en otro dispositivo. Volvé a abrirlo para editarlo.');
      }
      const index = row ? snapshot.rows.indexOf(row) : snapshot.rows.length;
      snapshot.rows.splice(index, row ? 1 : 0, ...(saved.data ? [saved] : []));
      draw();
      return id;
    });
  }
  function create(value) {
    return save(current, value.id, () => value);
  }
  function update(id, fn, previous) {
    return save(
      current,
      id,
      value => {
        if (!value) throw Error('Ese encuentro ya no está.');
        const changed = structuredClone(value);
        fn(changed);
        return changed;
      },
      previous,
    );
  }
  function addMonsters(id, rows) {
    const members = rows.map(m => {
      const data = m.monsterId && MonsterUI.byId(m.monsterId)?.homebrew?.data;
      const appearance = Homebrew.hasCreatureBlock(data)
        ? { homebrewId: data.id, size: data.size, mini: data.mini, ...(data.race ? { race: data.race } : {}) }
        : {};
      return { ...m, ...appearance, uid: m.uid || uid() };
    });
    return update(id, enc => enc.monsters.push(...members));
  }
  async function addGenerated(campaignId, target, draft) {
    if (!current || !party || campaignId !== current) throw Error('Abrí la mesa donde querés guardar el encuentro.');
    const notes = String(draft.notes || '').trim(),
      name = String(draft.name || '').trim();
    if (
      !name ||
      name.length > 80 ||
      notes.length > 16000 ||
      !Array.isArray(draft.monsters) ||
      draft.monsters.length > 100
    )
      throw Error('Revisá el nombre, las notas y la cantidad de criaturas.');
    const monsters = draft.monsters.map(m => ({ ...m, uid: uid() }));
    if (target) {
      await update(target, enc => {
        if ([enc.notes, notes].filter(Boolean).join('\n\n').length > 16000)
          throw Error('Las notas del encuentro admiten hasta 16000 caracteres.');
        enc.monsters.push(...monsters);
        enc.notes = [enc.notes, notes].filter(Boolean).join('\n\n');
      });
      return target;
    }
    const id = 'enc-' + uid();
    setOpen(id, true);
    await create({ id, name, notes, style: 'battle', cry: '', theme: '', monsters, launched: false });
    return id;
  }

  // Encuentros plegados: se abren tocando el nombre. Cuáles quedaron abiertos se recuerda en este dispositivo.
  const OPEN_KEY = 'dnd-dm-prepared-open';
  let opened = new Set();
  try {
    opened = new Set(JSON.parse(localStorage.getItem(OPEN_KEY) || '[]'));
  } catch {
    /* sin almacenamiento: todos plegados */
  }
  function setOpen(id, on) {
    if (on) opened.add(id);
    else opened.delete(id);
    try {
      localStorage.setItem(OPEN_KEY, JSON.stringify([...opened]));
    } catch {
      /* queda en memoria */
    }
  }
  if (typeof document !== 'undefined')
    document.addEventListener(
      'toggle',
      e => e.target?.matches?.('details.prepared') && setOpen(e.target.dataset.id, e.target.open),
      true,
    );
  function card() {
    const items = list();
    const ready = snapshot.id === current && !snapshot.error;
    const status =
      snapshot.id !== current
        ? '<p class="small muted">Cargando encuentros…</p>'
        : snapshot.error
          ? `<p class="form-error">${esc(snapshot.error)}</p>${button('Reintentar', 'prep-sync')}`
          : '';
    const body =
      status +
      (items.length
        ? items
            .map(enc => {
              const groups = new Map();
              for (const m of enc.monsters) {
                const key = m.npcId ? 'npc:' + m.npcId : 'creature:' + m.name;
                groups.set(key, [...(groups.get(key) || []), m]);
              }
              const rows = [...groups.entries()]
                .map(
                  ([, ms]) =>
                    `<div class="list-row"><span>${ms.length > 1 ? ms.length + ' × ' : ''}<b>${esc(ms[0].name)}</b> <span class="small muted">· PG ${esc(ms.map(m => m.hp).join(', '))} · CA ${esc(ms[0].ac)}</span></span>${button('×', 'prep-remove', 'text-btn', `data-id="${esc(enc.id)}" data-name="${esc(ms[0].name)}" data-npc="${esc(ms[0].npcId || '')}" aria-label="Quitar ${esc(ms[0].name)}"`)}</div>`,
                )
                .join('');
              const diff =
                typeof MonsterUI !== 'undefined'
                  ? MonsterUI.difficultyLine({ entries: enc.monsters.map(m => ({ monsterId: m.monsterId })) })
                  : '';
              // Resumen visible con el encuentro plegado: cuántas criaturas y qué tan difícil.
              const d =
                typeof MonsterUI !== 'undefined' && window.MonsterData && enc.monsters.length
                  ? MonsterUI.difficulty({ entries: enc.monsters.map(m => ({ monsterId: m.monsterId })) })
                  : null;
              const n = enc.monsters.length;
              const sum = [n ? `${n} ${n === 1 ? 'criatura' : 'criaturas'}` : 'sin criaturas', d?.label]
                .filter(Boolean)
                .join(' · ');
              return `<details class="prepared" data-id="${esc(enc.id)}"${opened.has(enc.id) ? ' open' : ''}><summary class="prepared-head"><span class="prepared-title"><b>${esc(enc.name)}</b> <span class="tag">${esc(STYLES[enc.style]?.[1] || '')}</span>${enc.launched ? ' <span class="tag">Ya lanzado</span>' : ''}<span class="small muted prepared-sum${d ? ' difficulty ' + esc(d.label.toLowerCase()) : ''}">${esc(sum)}</span></span></summary><div class="prepared-body">${rows || '<p class="small muted">Sin criaturas todavía.</p>'}${enc.notes ? `<details class="section-space"><summary>Notas privadas del encuentro</summary><p class="encounter-notes">${esc(enc.notes)}</p></details>` : ''}${diff}<div class="actions">${button('Criatura del catálogo', 'prep-srd', 'secondary', `data-id="${esc(enc.id)}"`)}${typeof EncounterGeneratorUI !== 'undefined' ? button('Generar desde tablas', 'encgen-open', 'secondary', `data-id="${esc(enc.id)}"`) : ''}${button('PNJ guardados', 'prep-npc', 'secondary', `data-id="${esc(enc.id)}"`)}${button('Criatura propia', 'prep-custom', 'secondary', `data-id="${esc(enc.id)}"`)}${button('Ver animación', 'prep-preview', 'secondary', `data-id="${esc(enc.id)}"`)}${button('Editar', 'prep-edit', 'secondary', `data-id="${esc(enc.id)}"`)}${button('Eliminar', 'prep-delete', 'secondary', `data-id="${esc(enc.id)}"`)}${button(enc.launched ? 'Lanzar otra vez' : '¡Lanzar!', 'prep-launch', '', `data-id="${esc(enc.id)}" ${enc.monsters.length ? '' : 'disabled'}`)}${button('Lanzar y elegir iniciativa', 'prep-launch-mode', 'secondary', `data-id="${esc(enc.id)}" ${enc.monsters.length ? '' : 'disabled'}`)}</div></div></details>`;
            })
            .join('')
        : '');
    return dmSection('Encuentros preparados', body, {
      classes: 'prepared-card',
      meta: ready && !items.length ? dmMeta('Sin encuentros preparados.') : '',
      actions:
        dmHelp(
          'encounters',
          'Dónde se guardan los encuentros',
          'Se guardan en la mesa y aparecen cuando entrás con tu acceso de DM en otro dispositivo.',
        ) + dmButton('+ Preparar encuentro', 'prep-new', 'quiet', ready ? '' : 'disabled'),
    });
  }

  function form(enc = {}) {
    return `${field('Nombre (solo lo ves vos)', 'name', enc.name || '', 'text', 'required maxlength="80" placeholder="Emboscada en el camino"')}${select(
      'Tipo',
      'style',
      Object.entries(STYLES)
        .filter(([k]) => k !== 'reinforce')
        .map(([k, v]) => [k, v[1] + ' · «' + v[0] + '»']),
      enc.style || 'battle',
    )}${field('Texto que ven los jugadores (opcional)', 'cry', enc.cry || '', 'text', 'maxlength="40" placeholder="Usa el del tipo: ¡Emboscada!"')}${select('Animación', 'theme', [['', 'Automática (según la criatura más peligrosa)'], ...THEMES], enc.theme || '')}<label class="field">Notas privadas del encuentro<textarea name="notes" maxlength="16000">${esc(enc.notes || '')}</textarea></label>`;
  }
  const read = fd => ({
    name: String(fd.get('name')).trim(),
    style: STYLES[fd.get('style')] ? String(fd.get('style')) : 'battle',
    cry: String(fd.get('cry') || '').trim(),
    theme: THEMES.some(([k]) => k === fd.get('theme')) ? String(fd.get('theme')) : '',
    notes: String(fd.get('notes') || '').trim(),
  });
  // Tema de la animación: el elegido por el DM o el de la criatura más peligrosa.
  async function themeFor(enc) {
    if (enc.theme) {
      const [theme, variant = ''] = enc.theme.split('/');
      return { theme, variant };
    }
    await MonsterUI.load();
    return MonsterUI.encounterTheme(enc.monsters);
  }

  const initials = n =>
    typeof BoardCore !== 'undefined' ? BoardCore.initials(n) : String(n).slice(0, 2).toUpperCase();
  async function readStaged(encId) {
    try {
      return await Cloud.stagedTokens(current, encId);
    } catch {
      return []; // Sin tablero (migraciones 008/010): el encuentro se lanza igual.
    }
  }
  async function linkStagedOne(link) {
    try {
      await Cloud.linkStaged(current, [link]);
      return false;
    } catch (err) {
      if (
        typeof BoardCore !== 'undefined' &&
        BoardCore.isRaceModel(link.appearance?.creature_model) &&
        BoardCore.isRaceModelCheckError(err)
      ) {
        await Cloud.linkStaged(current, [{ ...link, appearance: { ...link.appearance, creature_model: null } }]);
        return BoardCore.warnRaceMigration(toast);
      }
      throw err;
    }
  }
  // Si el DM dejó el encuentro colocado en otro mapa, se ofrece mostrarlo en la mesa.
  async function showStagedMap(enc, staged) {
    if (!staged.length) return;
    const maps = [...new Set(staged.map(s => s.map_id))];
    try {
      const b = await Cloud.board(current);
      const name = b.maps.find(m => m.id === maps[0])?.name || 'su mapa';
      if (
        maps.length === 1 &&
        b.board?.map_id !== maps[0] &&
        confirm(`«${enc.name}» está colocado en «${name}». ¿Mostrar ese mapa en la mesa?`)
      )
        await Cloud.setBoardMap(current, maps[0]);
    } catch (e) {
      toast(e.message);
    }
  }
  async function launch(id, askInitiative = true) {
    const enc = get(id);
    if (!enc?.monsters.length) throw Error('Agregá criaturas al encuentro primero.');
    const key = current + ':' + id;
    const revision = JSON.stringify(enc);
    let progress = launches.get(key);
    if (progress?.pending) return;
    if (progress?.revision !== revision) {
      progress = { revision, links: new Map(), linked: new Set(), sheets: new Map(), names: new Map() };
      launches.set(key, progress);
    }
    progress.pending = true;
    try {
      await launchPrepared(party.campaign, enc, askInitiative, progress);
      launches.delete(key);
    } finally {
      progress.pending = false;
    }
  }
  async function launchPrepared(campaign, enc, askInitiative, progress) {
    const members = enc.monsters.map((m, i) => (m.uid ? m : { ...m, uid: 'member-' + i }));
    if (members.some(m => m.monsterId)) await MonsterUI.load();
    const templates = new Map();
    for (const member of members) {
      const hbData = member.homebrewId
        ? Homebrew.entry(member.homebrewId)?.data
        : MonsterUI.byId(member.monsterId)?.homebrew?.data;
      if (Homebrew.hasCreatureBlock(hbData)) templates.set(member.uid, { data: hbData, combatSheet: null });
      else if (member.homebrewId) throw Error(`No encontré «${member.name}» en tus criaturas homebrew.`);
      else if (member.monsterId) {
        const m = MonsterUI.byId(member.monsterId);
        if (m && typeof BestiaryBlocks !== 'undefined' && BestiaryBlocks.qualifies(m)) {
          templates.set(member.uid, {
            data: BestiaryBlocks.toCreature(m),
            combatSheet: { temp: true, monsterId: m.id },
          });
        }
      }
    }
    if (templates.size) await OfficialContent.ready();
    if (campaign.id !== current) throw Error('Volvé a abrir la mesa de este encuentro.');
    const npcs = new Map(members.filter(m => m.npcId).map(m => [m.npcId, DmFriendlyUI.rowFor(m.npcId)]));
    const active = party.encounter?.active;
    const custom = party.encounter?.initiative_mode && party.encounter.initiative_mode !== 'individual';
    if (active && !askInitiative) throw Error('Terminá el combate antes de cambiar la iniciativa.');
    const requestIndividual = askInitiative && !(active && custom);
    if (requestIndividual && custom) await encounterChange(() => Cloud.setInitiativeOrder(current, 'individual', []));
    await actions['init-party']();
    if (campaign.id !== current) throw Error('Volvé a abrir la mesa de este encuentro.');
    const staged = await readStaged(enc.id);
    const linkMember = async (uid, link) => {
      if (progress.linked.has(uid) || !staged.some(s => s.stage === link.stage)) return;
      if (campaign.id !== current) throw Error('Volvé a abrir la mesa de este encuentro.');
      if (await linkStagedOne(link)) progress.raceWarned = true;
      progress.linked.add(uid);
    };
    await encounterChange(async () => {
      const groups = new Map();
      for (const m of members) {
        if (progress.links.has(m.uid)) {
          await linkMember(m.uid, progress.links.get(m.uid));
          continue;
        }
        if (!m.npcId) {
          groups.set(m.name, [...(groups.get(m.name) || []), m]);
          continue;
        }
        if (campaign.id !== current) throw Error('Volvé a abrir la mesa de este encuentro.');
        const row = npcs.get(m.npcId);
        const link = {
          stage: 'enc:' + enc.id + ':' + m.uid,
          combatantId: await DmFriendlyUI.addToTracker(row.id),
          npcId: row.id,
          name: row.name,
          label: initials(row.name),
        };
        progress.links.set(m.uid, link);
        await linkMember(m.uid, link);
      }
      for (const [name, ms] of groups) {
        const pending = ms.filter(m => !progress.names.has(m.uid));
        const names = pending.length
          ? await MonsterUI.claimNames(
              name,
              pending.length,
              ms.some(m => templates.has(m.uid)),
            )
          : [];
        pending.forEach((m, i) => progress.names.set(m.uid, names[i]));
        for (const m of ms) {
          if (progress.links.has(m.uid)) {
            await linkMember(m.uid, progress.links.get(m.uid));
            continue;
          }
          if (campaign.id !== current) throw Error('Volvé a abrir la mesa de este encuentro.');
          const name = progress.names.get(m.uid);
          const template = templates.get(m.uid);
          if (template) {
            let row = progress.sheets.get(m.uid);
            if (!row) {
              const sheet = HomebrewEnemyUI.sheetFor(template.data, campaign, {
                name: name.slice(0, 100),
                hp: m.hp,
                ...(template.combatSheet ? { combatSheet: template.combatSheet } : {}),
              });
              row = await HomebrewEnemyUI.createSheet(campaign, sheet);
              progress.sheets.set(m.uid, row);
            }
            const link = {
              stage: 'enc:' + enc.id + ':' + m.uid,
              combatantId: await DmFriendlyUI.addToTracker(row.id, false, row),
              npcId: row.id,
              label: initials(row.name),
              appearance: BoardCore.blockTokenAppearance(row.data.block, { raceModel: true }),
            };
            progress.links.set(m.uid, link);
            await linkMember(m.uid, link);
            continue;
          }
          const block = m.monsterId && MonsterUI.byId(m.monsterId);
          const added = await Cloud.addCombatant(
            current,
            { kind: 'monster', name, init: d20() + (m.initMod || 0), tiebreak: m.initMod || 0 },
            block
              ? MonsterUI.profile(block, m.hp)
              : { hp: m.hp, max_hp: m.hp, ac: m.ac, saves: m.saves || {}, monster_id: m.monsterId || null },
          );
          const link = {
            stage: 'enc:' + enc.id + ':' + m.uid,
            combatantId: added.id,
            name,
            label: initials(name),
          };
          progress.links.set(m.uid, link);
          await linkMember(m.uid, link);
        }
      }
    });
    if (campaign.id !== current) throw Error('Volvé a abrir la mesa de este encuentro.');
    if (!progress.placed) {
      await showStagedMap(enc, staged);
      progress.placed = true;
    }
    if (!progress.announced) {
      await announce(enc.style, enc.cry, enc.monsters.length, await themeFor(enc));
      progress.announced = true;
    }
    if (requestIndividual && !progress.requested) {
      await send('roll-request', { type: 'initiative', id: '', label: 'Iniciativa' });
      progress.requested = true;
    }
    await update(enc.id, e => (e.launched = true), enc);
    if (!progress.raceWarned)
      toast(
        `«${enc.name}» en juego: ${enc.monsters.length} criatura(s).${requestIndividual ? ' Se pidió iniciativa.' : ''}`,
      );
    if (!askInitiative) DmInitiative.setup(party.encounter?.initiative_mode === 'boss' ? 'boss' : 'alternating');
  }
  // Aviso con animación en todas las pantallas (jugadores y DM).
  async function announce(style, cry, count, look = {}) {
    const payload = {
      style,
      cry: cry || STYLES[style]?.[0] || '¡Combate!',
      count,
      theme: look.theme || '',
      variant: look.variant || '',
    };
    await send('encounter-start', payload);
    EncounterFX.show(payload);
  }
  async function revealHidden() {
    const hidden = tracker().entries.filter(e => e.hidden);
    if (!hidden.length) throw Error('No hay criaturas ocultas.');
    await encounterChange(async () => {
      for (const e of hidden) await Cloud.updateCombatant(e.id, { hidden: false });
    });
    await MonsterUI.load();
    await announce(
      'reinforce',
      '',
      hidden.length,
      MonsterUI.encounterTheme(hidden.map(e => ({ monsterId: e.monsterId }))),
    );
  }

  function install() {
    Object.assign(actions, {
      'prep-sync': () => sync(),
      'prep-new': () =>
        modal(
          'Preparar encuentro',
          form() + '<p class="small">Después agregá las criaturas. Su iniciativa se tira al lanzarlo.</p>',
          async fd => {
            const v = read(fd);
            if (!v.name) throw Error('Ponele un nombre.');
            const id = 'enc-' + uid();
            setOpen(id, true);
            await create({ id, ...v, monsters: [], launched: false });
          },
          'Crear',
        ),
      'prep-edit': e => {
        const enc = get(e.dataset.id);
        modal('Editar encuentro', form(enc), fd => update(enc.id, x => Object.assign(x, read(fd)), enc), 'Guardar');
      },
      'prep-delete': e => {
        if (!confirm('¿Eliminar este encuentro preparado?')) return;
        return save(current, e.dataset.id, row => {
          if (!row) throw Error('Ese encuentro ya no está.');
          return null;
        });
      },
      'prep-srd': e => MonsterUI.picker(e.dataset.id),
      'prep-npc': e => {
        const id = e.dataset.id;
        const existing = new Set(get(id).monsters.map(m => m.npcId));
        const roster = [
          ...party.characters.filter(row => FriendlyNPC.ownedByDM(row, party.campaign)),
          ...(party.enemyNpcs || []).filter(row => !FriendlyNPC.isTempCombatSheet(row)),
        ].filter(row => !existing.has(row.id));
        if (!roster.length) return toast('No hay más PNJ guardados para agregar.');
        modal(
          'PNJ guardados',
          roster
            .map(
              row =>
                `<label class="check"><input type="checkbox" name="npc" value="${esc(row.id)}">${esc(row.name)} · ${row.data.enemyNpc ? 'enemigo' : 'aliado'}</label>`,
            )
            .join(''),
          fd => {
            const rows = roster.filter(row => fd.getAll('npc').includes(row.id));
            if (!rows.length) throw Error('Elegí al menos un PNJ.');
            return addMonsters(
              id,
              rows.map(row => {
                const x = PV.summarize(row.data);
                return { npcId: row.id, name: row.name, hp: x.hp, ac: x.ac, initMod: x.initiative };
              }),
            );
          },
          'Agregar',
        );
      },
      'prep-custom': e =>
        modal(
          'Criatura propia',
          `${field('Nombre', 'name', '', 'text', 'required maxlength="80" placeholder="Bandido"')}<div class="form-grid">${field('Cantidad', 'count', 1, 'number', 'min="1" max="20" required')}${field('Mod. de iniciativa', 'mod', 0, 'number', 'min="-10" max="20" required')}${field('PG', 'hp', 10, 'number', 'min="1" max="99999" required')}${field('CA', 'ac', 12, 'number', 'min="1" max="40" required')}</div>${select('Animación de esta criatura', 'theme', THEMES, 'humanoid')}`,
          fd => {
            const n = int(fd, 'count', 1, 20),
              name = String(fd.get('name')).trim();
            if (!name) throw Error('Ponele un nombre.');
            return addMonsters(
              e.dataset.id,
              Array.from({ length: n }, () => ({
                name,
                monsterId: null,
                hp: int(fd, 'hp', 1, 99999),
                ac: int(fd, 'ac', 1, 40),
                saves: {},
                initMod: int(fd, 'mod', -10, 20),
                theme: THEMES.some(([k]) => k === fd.get('theme')) ? String(fd.get('theme')) : 'humanoid',
              })),
            );
          },
          'Agregar',
        ),
      'prep-remove': e =>
        update(
          e.dataset.id,
          x =>
            (x.monsters = x.monsters.filter(m =>
              e.dataset.npc ? m.npcId !== e.dataset.npc : m.npcId || m.name !== e.dataset.name,
            )),
        ),
      'prep-launch': e => launch(e.dataset.id),
      'prep-launch-mode': e => launch(e.dataset.id, false),
      // Solo en esta pantalla: no avisa a los jugadores.
      'prep-preview': async e => {
        const enc = get(e.dataset.id);
        EncounterFX.show({
          style: enc.style,
          cry: enc.cry || STYLES[enc.style]?.[0],
          count: enc.monsters.length,
          ...(await themeFor(enc)),
        });
      },
      'init-reveal': () => revealHidden(),
    });
  }
  install();
  return { card, get, list, sync, launch, addMonsters, addGenerated, STYLES };
})();
