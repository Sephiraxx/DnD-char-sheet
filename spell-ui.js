/* Repertorio de la ficha. Los lanzamientos y las reservas usan las acciones de Combate. */
const SpellUI = (() => {
  const C = Classes;
  const phone = matchMedia('(max-width: 840px)');
  const levelName = n => (n ? 'Nivel ' + n : 'Trucos');
  const fold = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  let query = '',
    filter = 'all',
    level = 'all',
    selected = '';

  function repertoire(s) {
    const grants = C.granted(s);
    const views = s.block ? [s] : C.views(s);
    const classes = views
      .map((owner, index) => {
        const own = index ? owner : { ...s, multiclass: [] };
        return {
          owner,
          index,
          cast: C.casting(owner),
          stats: C.stats(owner),
          counts: C.spellCounts(own),
          grants: C.granted(own),
          maxLevel: C.slots(own).length,
        };
      })
      .filter(c => c.cast.type !== 'none');
    const ids = new Set([
      ...views.flatMap(v => [...v.known, ...(v.prepared || [])]),
      ...s.extras,
      ...grants.prepared,
      ...grants.known,
      ...Object.values(s.arcanum || {}),
    ]);
    const prepare = new Map();
    const spells = R.allSpells(s)
      .filter(sp => {
        const owners = sp.level
          ? classes.filter(c => {
              if (c.grants.details[sp.id] || s.extras.includes(sp.id)) return false;
              if (c.cast.type === 'book') return c.owner.known.includes(sp.id);
              return (
                c.cast.type === 'prepared' &&
                (c.owner.known.includes(sp.id) ||
                  (sp.level <= c.maxLevel &&
                    Campaign.enabled(s, sp) &&
                    (C.member(sp, c.owner) || c.grants.expanded.includes(sp.id))))
              );
            })
          : [];
        if (owners.length) prepare.set(sp.id, owners);
        return ids.has(sp.id) || owners.length;
      })
      .map(sp => (sp.id === 'counter' ? spellById(sp.id) : sp))
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'es-AR'));
    const racial = new Set(s.block ? [] : Campaign.raceSpells(s).spells.map(sp => sp.id));
    return { classes, grants, spells, prepare, racial, usable: new Set(C.usable(s)) };
  }

  function headerStrip(data) {
    const d = R.stats(state);
    const pool = (name, max, used, type, index = '') =>
      combatPoolRow(name, max, used, 'pip', 'pool-edit', `data-type="${type}" data-index="${index}"`);
    const slotPools = d.slots
      .map((max, i) => {
        const name = (C.id(state) === 'warlock' && !d.pact ? 'Pacto mágico · nivel ' : 'Espacios · nivel ') + (i + 1);
        const font = state.fontSlots?.[i];
        return max || font
          ? pool(name, max, state.slotsSpent[i], 'slot', i) +
              (font ? `<small class="sheet-meta">Nivel ${i + 1} · +${font} por Fuente de magia</small>` : '')
          : '';
      })
      .join('');
    const resources = new Set([
      'arcane-recovery',
      'sorcery',
      ...Object.values(data.grants.details).flatMap(g => [g.freeResource, g.costResource]),
    ]);
    const castingResources = C.resources(state)
      .filter(r => resources.has(r.id) || /^arcanum\d$/.test(r.id))
      .map(r => {
        const attrs = `data-id="${esc(r.id)}"`;
        return combatPoolRow(
          r.name,
          r.max,
          C.spent(state, r),
          'combat-class-pip',
          'class-resource-edit',
          attrs,
          '',
          sheetButton('Usar', 'class-resource', 'quiet', attrs + ` aria-label="Usar ${esc(r.name)}"`),
        );
      })
      .join('');
    const classStats = data.classes.map(({ owner, cast, stats, counts }) => {
      const ability = R.attrs[cast.ability];
      const count =
        cast.type === 'known'
          ? `Conocidos <b>${counts.known} / ${stats.known}</b>`
          : `Preparados <b>${counts.prepared} / ${stats.prepared}</b>` +
            (cast.type === 'book' ? ` · ${counts.known} en el libro` : '');
      return `<div class="spell-class"><strong>${esc(C.info(owner).name)}</strong><dl class="spell-stats">
        <div><dt class="sheet-meta">Característica</dt><dd><abbr title="${esc(ability)}">${esc(ability.slice(0, 3).toUpperCase())}</abbr> ${R.scores(state)[cast.ability]}</dd></div>
        <div><dt class="sheet-meta">CD</dt><dd>${stats.dc}</dd></div>
        <div><dt class="sheet-meta">Ataque</dt><dd>${sign(stats.attack)}</dd></div>
      </dl><p class="sheet-meta">${count}${stats.cantrips ? ` · Trucos ${counts.cantrips} / ${stats.cantrips}` : ''}${counts.automaticPrepared ? ` · ${counts.automaticPrepared} siempre preparados` : ''}${counts.automaticKnown ? ` · ${counts.automaticKnown} concedidos` : ''}</p></div>`;
    });
    const pools =
      slotPools +
      (d.pact ? pool('Pacto mágico · nivel ' + d.pact.level, d.pact.max, state.pactSpent ?? 0, 'pact') : '') +
      castingResources;
    return `<section class="ui-card spell-strip" aria-label="Lanzamiento de conjuros">
      <div class="spell-classes">${classStats.join('') || '<p class="sheet-meta">Sin lanzamiento de clase a este nivel.</p>'}</div>
      ${pools ? `<div class="spell-pools">${pools}</div>` : ''}
      ${state.concentration ? `<div class="spell-concentration"><b>${UIIcons.html('pin')} Concentración: ${esc(spellName(state.concentration))}</b>${sheetButton('Terminar concentración', 'concentration-end')}</div>` : ''}
    </section>`;
  }

  const filters = [
    ['all', 'Todos'],
    ['prepared', 'Preparados'],
    ['favorite', 'Favoritos'],
    ['ritual', 'Rituales'],
    ['concentration', 'Concentración'],
    ['reaction', 'Reacciones'],
  ];
  function chips(options, action, current, label) {
    return `<div class="ui-filters" role="group" aria-label="${label}">${options
      .map(
        ([id, text]) =>
          `<button type="button" class="ui-chip" data-action="${action}" data-value="${id}" aria-pressed="${id === current}">${text}</button>`,
      )
      .join('')}</div>`;
  }

  function flags(sp) {
    return [
      sp.concentration && `<span>${UIIcons.html('pin')} Concentración</span>`,
      sp.ritual && `<span>${UIIcons.html('library')} Ritual</span>`,
    ]
      .filter(Boolean)
      .join('');
  }

  function castActions(sp, usable, detail = false) {
    const attrs = `data-id="${esc(sp.id)}"`;
    const ritual = C.ritualAllowed(state, sp);
    const verb = sp.level ? 'Lanzar' : 'Usar truco';
    const cast = sheetButton(
      verb,
      'cast',
      'secondary',
      `${attrs} aria-label="${verb}: ${esc(sp.name)}" ${usable ? '' : 'disabled'}`,
    );
    const rite = ritual
      ? sheetButton(
          detail ? 'Ritual · sin espacio' : 'Ritual',
          'ritual',
          'secondary',
          `${attrs} aria-label="Lanzar como ritual: ${esc(sp.name)}"`,
        )
      : '';
    return detail ? (usable || !ritual ? cast : '') + rite : !usable && ritual ? rite : cast;
  }

  function row(sp, data) {
    const id = esc(sp.id);
    const grant = data.grants.details[sp.id];
    const prepared = data.prepare.get(sp.id) || [];
    const ready = prepared.some(c => c.owner.prepared?.includes(sp.id));
    const status = [
      grant?.mode === 'prepared' && 'Siempre preparado',
      (grant?.grantType === 'race' || data.racial.has(sp.id)) && 'Linaje',
      grant && 'Concedido',
      state.extras.includes(sp.id) && 'Extra DM',
      Object.values(state.arcanum || {}).includes(sp.id) && 'Arcanum',
      prepared.length && (ready ? 'Preparado' : 'Sin preparar'),
    ].find(Boolean);
    const favorite = favoriteIds().includes(sp.id);
    return `<li class="ui-action-row" id="spell-${id}">
      ${sheetButton(`${esc(sp.name)}<small>${[sp.school, status].filter(Boolean).map(esc).join(' · ')}</small>`, 'spell-detail', 'quiet ui-action-name sheet-row-name', `data-id="${id}" ${phone.matches ? 'aria-haspopup="dialog"' : `aria-controls="spell-detail" ${selected === sp.id ? 'aria-current="true"' : ''}`}`)}
      <div class="spell-row-meta sheet-meta"><span>${[sp.castingTimeEs || sp.time, sp.range, sp.components].filter(Boolean).map(esc).join(' · ')}</span><div class="spell-flags">${flags(sp)}</div></div>
      <div class="ui-action-tools">
        ${sheetButton(UIIcons.html(favorite ? 'favorite' : 'unfavorite'), 'spell-fav', 'quiet ui-icon-button', `data-id="${id}" aria-pressed="${favorite}" aria-label="Favorito: ${esc(sp.name)}"`)}
        ${grant?.mode === 'prepared' ? `<span class="spell-locked" title="${esc(grant.origin || 'Siempre preparado')}" aria-label="Siempre preparado">${UIIcons.html('lock')}</span>` : ''}
        ${prepared
          .map(c => {
            const on = c.owner.prepared?.includes(sp.id) || false;
            const label =
              (on ? 'Dejar de preparar ' : 'Preparar ') +
              sp.name +
              (data.classes.length > 1 ? ' · ' + C.info(c.owner).name : '');
            return sheetButton(
              UIIcons.html('check'),
              'spell-prepare',
              'quiet ui-icon-button',
              `data-id="${id}" data-owner="${c.index}" aria-pressed="${on}" aria-label="${esc(label)}" title="${esc(label)}"`,
            );
          })
          .join('')}
        ${castActions(sp, data.usable.has(sp.id))}
      </div>
    </li>`;
  }

  function matches(sp, data, kind) {
    return (
      (kind === 'prepared' &&
        sp.level > 0 &&
        (data.grants.prepared.includes(sp.id) ||
          (data.prepare.get(sp.id) || []).some(c => c.owner.prepared?.includes(sp.id)))) ||
      (kind === 'favorite' && favoriteIds().includes(sp.id)) ||
      (kind === 'ritual' && sp.ritual) ||
      (kind === 'concentration' && sp.concentration) ||
      (kind === 'reaction' && sp.time === 'Reacción') ||
      kind === 'all'
    );
  }

  function rows(data) {
    const list = data.spells.filter(
      sp =>
        (level === 'all' || sp.level === Number(level)) &&
        matches(sp, data, filter) &&
        fold(sp.name + ' ' + (sp.english || '')).includes(fold(query)),
    );
    return (
      [...new Set(list.map(sp => sp.level))]
        .map(n => {
          const group = list.filter(sp => sp.level === n);
          return `<section class="ui-section"><h3>${levelName(n)} <small class="sheet-meta ui-count">${group.length}</small></h3><ul class="ui-action-list">${group.map(sp => row(sp, data)).join('')}</ul></section>`;
        })
        .join('') || '<p class="ui-section sheet-meta">No hay conjuros para estos filtros.</p>'
    );
  }

  function detail(sp, data) {
    const facts = [
      ['Tiempo', sp.castingTimeEs || sp.time],
      ['Alcance', sp.range],
      ['Componentes', [sp.components, sp.materialEs].filter(Boolean).join(' · ')],
      ['Duración', sp.duration],
    ];
    const slots = sp.level ? Combat.availableSlots(state, sp) : [];
    const levels = [...new Set([sp.level, ...slots.map(slot => slot.level)])];
    return `<div class="spell-detail-body">
      <dl class="spell-detail-facts">${facts.map(([label, value]) => `<div><dt class="sheet-meta">${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
      <div class="spell-flags">${flags(sp)}</div>
      ${PartyUI.automaticSpellNote(state, sp.id, data.grants)}
      ${Object.values(state.arcanum || {}).includes(sp.id) ? '<p class="sheet-meta">Arcanum · 1 uso por descanso largo</p>' : ''}
      <p>${esc(sp.text)}</p>
      ${levels
        .map(n => {
          const numbers = spellNumbersHtml(sp, n);
          return (
            numbers &&
            `<div class="spell-detail-numbers">${levels.length > 1 ? `<b>${levelName(n)}</b>` : ''}${numbers}</div>`
          );
        })
        .join('')}
      ${globalThis.OfficialContent?.spellHtml(sp.id) || ''}
      <p class="sheet-meta">Fuente: ${esc(sp.source)}${sp.sourcePage ? ' · pág. ' + sp.sourcePage : ''}</p>
      <div class="sheet-cluster">${castActions(sp, data.usable.has(sp.id), true)}${sheetButton('Editar', 'spell-edit', 'quiet', `data-id="${esc(sp.id)}"`)}${sheetButton('Explicación y requisitos', 'spell-help', 'quiet', `data-id="${esc(sp.id)}"`)}${libraryLink(sp.name)}</div>
    </div>`;
  }

  function renderSpells() {
    const data = repertoire(state);
    const current = !phone.matches && data.spells.find(sp => sp.id === selected);
    const levels = [...new Set(data.spells.map(sp => sp.level))];
    return `<div class="sheet-spells">
      <header class="sheet-view-head"><h1 class="ui-heading">Conjuros</h1></header>
      ${headerStrip(data)}
      ${state.ritualCasting ? ritualControls() : ''}
      <div class="spell-layout">
        <div class="spell-list">
          <div class="spell-filters">
            <div class="spell-toolbar sheet-cluster">
              <input class="ui-control" id="spell-search" type="search" aria-label="Buscar conjuros" placeholder="Buscá un conjuro…" maxlength="150" value="${esc(query)}">
              ${state.block ? '' : sheetButton('+ Agregar conjuro', 'spell-add')}
              <a class="ui-button ui-quiet" href="./compendium.html?kind=spell">${UIIcons.html('library')} Biblioteca</a>
              ${sheetButton('Libros habilitados', 'campaign-sources')}
              ${sheetButton('Dados y siglas', 'rules-help')}
            </div>
            ${chips(filters, 'spell-filter', filter, 'Filtrar conjuros')}
            ${chips([['all', 'Todos los niveles'], ...levels.map(n => [String(n), levelName(n)])], 'spell-level', level, 'Nivel de conjuro')}
          </div>
          <div id="spell-rows">${rows(data)}</div>
        </div>
        ${current ? `<aside id="spell-detail" class="ui-drawer spell-detail" aria-labelledby="spell-detail-title"><header class="sheet-cluster"><div><small class="sheet-meta">${levelName(current.level)}${current.school ? ' · ' + esc(current.school) : ''}</small><h3 id="spell-detail-title" tabindex="-1">${esc(current.name)}</h3></div>${sheetButton(UIIcons.html('close'), 'spell-detail-close', 'quiet ui-icon-button', 'aria-label="Cerrar detalle"')}</header>${detail(current, data)}</aside>` : '<aside id="spell-detail" hidden></aside>'}
      </div>
      ${PartyUI.strixhavenCard(state)}
      ${GrantUI.card(state, true)}
    </div>`;
  }

  function prepareSpell(e) {
    const { id, owner } = e.dataset;
    const choice = (repertoire(state).prepare.get(id) || []).find(c => c.index === Number(owner));
    if (!choice) return;
    const on = choice.owner.prepared?.includes(id);
    if (!on && choice.counts.prepared >= choice.stats.prepared) throw Error('Superás tus conjuros preparados.');
    commit((on ? 'Dejaste de preparar: ' : 'Preparaste: ') + spellName(id), s => {
      const secondary = choice.index > 0;
      const target = secondary ? s.multiclass[choice.index - 1] : s;
      const key = secondary ? 'spells' : 'known';
      target.prepared = on ? target.prepared.filter(sp => sp !== id) : [...(target.prepared || []), id];
      if (choice.cast.type === 'prepared') {
        if (on) target[key] = (target[key] || []).filter(sp => sp !== id);
        else if (!target[key]?.includes(id)) target[key] = [...(target[key] || []), id];
      }
      if (s.concentration && !C.usable(s).includes(s.concentration)) s.concentration = null;
    });
  }

  function install() {
    Object.assign(actions, {
      'spell-add': () =>
        modal(
          'Agregar conjuro',
          UIDialog.section(`<div class="sheet-cluster">
          ${sheetButton('Agregar / preparar conjuros', 'spell-manage', 'secondary')}
          ${sheetButton('Crear conjuro propio', 'spell-new', 'secondary')}
        </div>`),
        ),
      'spell-filter': e => {
        filter = e.dataset.value;
        render();
      },
      'spell-level': e => {
        level = e.dataset.value;
        render();
      },
      'spell-detail': e => {
        const sp = spellById(e.dataset.id);
        if (!sp) return;
        if (phone.matches) {
          modal(sp.name, detail(sp, repertoire(state)), null, 'Guardar', { form: false, bottomSheet: true });
          return;
        }
        selected = sp.id;
        render();
        $('#spell-detail-title')?.focus();
      },
      'spell-detail-close': () => {
        const id = selected;
        selected = '';
        render();
        document
          .getElementById('spell-' + id)
          ?.querySelector('button')
          ?.focus({ preventScroll: true });
      },
      'spell-prepare': prepareSpell,
    });
    document.addEventListener('input', e => {
      if (e.target.id !== 'spell-search') return;
      query = e.target.value;
      $('#spell-rows').innerHTML = rows(repertoire(state));
    });
    phone.addEventListener('change', () => {
      if (view === 'spells') render();
    });
  }

  function reset() {
    query = '';
    filter = 'all';
    level = 'all';
    selected = '';
  }

  return { render: renderSpells, install, reset };
})();
