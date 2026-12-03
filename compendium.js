'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const esc = value =>
    String(value ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const canon = value =>
    String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const labels = {
    class: 'Clase',
    subclass: 'Subclase',
    spell: 'Conjuro',
    creature: 'Monstruo',
    race: 'Raza / variante',
    background: 'Trasfondo',
    feat: 'Dote',
    option: 'Opción de clase',
    item: 'Objeto mágico',
  };
  const icons = {
    class: 'class',
    subclass: 'class',
    option: 'class',
    spell: 'cast',
    creature: 'enc',
    race: 'wing',
    background: 'flag',
    feat: 'traits',
    item: 'props',
  };
  const kinds = [
    ['', 'Todo'],
    ['classes', 'Clases'],
    ['spell', 'Conjuros'],
    ['race', 'Razas'],
    ['background', 'Trasfondos'],
    ['feat', 'Dotes'],
    ['item', 'Objetos'],
    ['creature', 'Monstruos'],
  ];
  const classKinds = [
    ['classes', 'Todas las opciones de clase'],
    ['class', 'Solo clases'],
    ['subclass', 'Subclases'],
    ['option', 'Opciones de clase'],
  ];
  const bundled = BookContentData.monsters;
  const sources = {
    ...CampaignData.sources,
    SRD: 'SRD 5.1',
    DMG: 'Guía del Dungeon Master',
  };
  const bookSources = new Map(
    [...BookContentData.books, ...OfficialContentData.books].map(b => [b.id, b.sourceKey || 'WOTC-' + b.id]),
  );
  // Se vuelve a armar cuando cambia el homebrew (crear, editar, borrar o llegar de la cuenta).
  const buildRows = () => [
    ...Object.values(ClassData.classes).map(x => ({ ...x, kind: 'class' })),
    ...ClassData.subclasses.map(x => ({ ...x, kind: 'subclass' })),
    ...Catalog.spells.map(x => ({ ...x, kind: 'spell' })),
    ...[...MonsterData, ...bundled].map(x => ({
      ...x,
      sourceKey: x.sourceKey || bookSources.get(x.bookId) || 'SRD',
      kind: 'creature',
    })),
    ...CampaignData.races.map(x => ({ ...x, kind: 'race' })),
    ...CampaignData.backgrounds.map(x => ({ ...x, kind: 'background' })),
    ...Catalog.feats.map(x => ({ ...x, kind: 'feat' })),
    ...ClassData.options.map(x => ({ ...x, kind: 'option' })),
    ...MagicItems.ITEMS.map(x => ({ ...x, sourceKey: x.sourceKey || 'DMG', kind: 'item' })),
  ];
  let rows = buildRows();
  // El homebrew no se mezcla con las ediciones oficiales: su fuente es «Homebrew» y su colección.
  const rowSources = x => (x.homebrew ? ['homebrew', 'hb:' + x.homebrew.book?.id] : ContentIndex.sources(x));
  const dedupe = items =>
    [...new Set(items.filter(x => !x.homebrew).map(x => x.kind))]
      .flatMap(kind =>
        ContentIndex.list(
          kind,
          items.filter(x => x.kind === kind && !x.homebrew),
        ),
      )
      .concat(items.filter(x => x.homebrew));
  const sourceLabel = x =>
    x.homebrew
      ? 'Homebrew · ' + (x.homebrew.book?.title || '')
      : [...new Set(rowSources(x).map(ContentIndex.canonicalSource))].map(s => sources[s] || s).join(' / ');
  const params = new URLSearchParams(location.search);
  let kind = labels[params.get('kind')] || params.get('kind') === 'classes' ? params.get('kind') : '';
  const chips = options =>
    options
      .map(
        ([value, label]) =>
          `<button type="button" class="ui-chip" data-kind="${value}" aria-pressed="false">${label}</button>`,
      )
      .join('');
  $('compendium-kinds').innerHTML = chips(kinds);
  $('compendium-class-kinds').innerHTML = chips(classKinds);
  $('compendium-q').value = (params.get('q') || '').slice(0, 200);
  $('compendium-source').innerHTML += Object.entries(sources)
    .filter(([key]) => OfficialContent.selectableSource(key))
    .map(([key, label]) => `<option value="${esc(key)}">${esc(key)} · ${esc(label)}</option>`)
    .join('');
  const requestedSource = ContentIndex.canonicalSource(bookSources.get(params.get('book')) || params.get('book'));
  if (sources[requestedSource]) $('compendium-source').value = requestedSource;
  // Colecciones de homebrew como fuentes: «Homebrew» (todo) y cada colección.
  function homebrewSources() {
    const select = $('compendium-source');
    const keep = select.value || params.get('book') || '';
    select.querySelector('optgroup[data-homebrew]')?.remove();
    const books = Homebrew.state.books;
    if (books.length)
      select
        .querySelector('option[value="homebrew"]')
        .insertAdjacentHTML(
          'afterend',
          `<optgroup label="Colecciones de homebrew" data-homebrew>${books.map(b => `<option value="hb:${esc(b.id)}">${esc(b.title)}</option>`).join('')}</optgroup>`,
        );
    if (keep === 'homebrew' || select.querySelector(`option[value="${CSS.escape(keep)}"]`)) select.value = keep;
  }
  homebrewSources();
  // ---------- Filtros por tipo ----------
  // Conjuros: nivel y clase. Criaturas: VD y tipo. Objetos: rareza. Todo queda en la dirección.
  const classNames = () => Object.fromEntries(Object.values(ClassData.classes).map(c => [c.id, c.name]));
  const spellToken = t =>
    String(t)
      .split(/[|#]/)[0]
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  const spellLists = new Map(Object.entries(ClassData.spellClasses || {}).map(([k, v]) => [spellToken(k), v]));
  const classesOf = sp => [
    ...(sp.classes || ClassData.spellClasses?.[sp.id] || spellLists.get(spellToken(sp.id)) || []),
    ...(sp.bard ? ['bard'] : []),
  ];
  // «humanoide (elfo)» y «humanoide» son el mismo tipo; el paréntesis es la etiqueta.
  const typeOf = x =>
    String(x.type || '')
      .split('(')[0]
      .trim()
      .toLowerCase() || 'otro';
  const rarityOf = x => ({ infrecuente: 'poco común' })[x.rarity] || x.rarity;
  const CRS = [0, 0.125, 0.25, 0.5, ...Array.from({ length: 30 }, (_, i) => i + 1)];
  const filters = {
    level: params.get('nivel') || '',
    cls: params.get('clase') || '',
    crMin: params.get('vdmin') || '',
    crMax: params.get('vdmax') || '',
    type: params.get('tipo') || '',
    rarity: params.get('rareza') || '',
  };
  const pick = (label, key, options) =>
    `<label class="ui-field">${label}<select class="ui-control" data-filter="${key}"><option value="">Todos</option>${options
      .map(
        ([v, t]) =>
          `<option value="${esc(v)}" ${String(filters[key]) === String(v) ? 'selected' : ''}>${esc(t)}</option>`,
      )
      .join('')}</select></label>`;
  function extraFilters(kind) {
    if (kind === 'spell')
      return (
        pick('Nivel', 'level', [['0', 'Trucos'], ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => [String(n), 'Nivel ' + n])]) +
        pick(
          'Clase',
          'cls',
          Object.entries(classNames())
            .filter(([id]) => rows.some(x => x.kind === 'spell' && classesOf(x).includes(id)))
            .sort((a, b) => a[1].localeCompare(b[1], 'es')),
        )
      );
    if (kind === 'creature') {
      const types = [...new Set(rows.filter(x => x.kind === 'creature').map(typeOf))].sort();
      const crs = CRS.map(c => [String(c), crText(c)]);
      return (
        pick('VD desde', 'crMin', crs) +
        pick('VD hasta', 'crMax', crs) +
        pick(
          'Tipo de criatura',
          'type',
          types.sort((a, b) => a.localeCompare(b, 'es')).map(t => [t, t[0].toUpperCase() + t.slice(1)]),
        )
      );
    }
    if (kind === 'item') {
      const order = ['común', 'poco común', 'raro', 'muy raro', 'legendario', 'artefacto'];
      const rar = [
        ...new Set(
          rows
            .filter(x => x.kind === 'item')
            .map(rarityOf)
            .filter(Boolean),
        ),
      ].sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
      return pick(
        'Rareza',
        'rarity',
        rar.map(r => [r, r[0].toUpperCase() + r.slice(1)]),
      );
    }
    return '';
  }
  const passes = x => {
    if (x.kind === 'spell') {
      if (filters.level !== '' && String(x.level) !== filters.level) return false;
      if (filters.cls && !classesOf(x).includes(filters.cls)) return false;
    }
    if (x.kind === 'creature') {
      if (filters.crMin !== '' && (x.unrated || x.cr < Number(filters.crMin))) return false;
      if (filters.crMax !== '' && (x.unrated || x.cr > Number(filters.crMax))) return false;
      if (filters.type && typeOf(x) !== filters.type) return false;
    }
    if (x.kind === 'item' && filters.rarity && rarityOf(x) !== filters.rarity) return false;
    return true;
  };
  // La búsqueda y los filtros quedan en la dirección: se puede volver o compartir el mismo resultado.
  function remember() {
    const q = new URLSearchParams();
    const set = (k, v) => v !== '' && v !== undefined && v !== null && q.set(k, v);
    set('q', $('compendium-q').value.trim());
    set('kind', kind);
    set('book', $('compendium-source').value);
    if (!$('compendium-coverage-view').hidden) {
      set('vista', 'libros');
      set('mesa', $('compendium-table').value);
    }
    if (kind === 'spell') (set('nivel', filters.level), set('clase', filters.cls));
    if (kind === 'creature') (set('vdmin', filters.crMin), set('vdmax', filters.crMax), set('tipo', filters.type));
    if (kind === 'item') set('rareza', filters.rarity);
    const url = location.pathname + (q.toString() ? '?' + q : '');
    if (url !== location.pathname + location.search) history.replaceState(null, '', url);
  }
  const counts = dedupe(rows.filter(x => !x.homebrew)).reduce((a, x) => ((a[x.kind] = (a[x.kind] || 0) + 1), a), {});
  $('compendium-counts').textContent =
    `${counts.class} clases · ${counts.subclass} subclases · ${counts.spell} conjuros · ${counts.item} objetos mágicos · ${counts.creature} criaturas · D&D 5e (2014)`;
  $('compendium-coverage').textContent =
    `Esta ampliación revisó ${OfficialContentData.books.length} libros oficiales de las reglas de 2014, incluidos los PDFs escaneados. Añade ${BookContentData.official.rules} textos de rasgos, dotes y opciones de clase, ${BookContentData.official.spellDescriptions} descripciones de conjuros, ${BookContentData.official.itemDescriptions} descripciones de objetos y ${OfficialContentData.monsters.length} bloques de criaturas. El homebrew de cada cuenta aparece aparte, con la fuente «Homebrew». Se excluyen las demás ediciones. Los bloques que no superaron la validación no se publican como criaturas nuevas.`;
  const primaryBooks = ['PHB', 'XGE', 'TCE', 'MM', 'DMG', 'VGM', 'MTF'];
  const sourceOptions = [...$('compendium-source').options].filter(option => sources[option.value]);
  const reports = new Map();
  for (const book of OfficialContentData.books) {
    const source = ContentIndex.canonicalSource(bookSources.get(book.id));
    if (!reports.has(source)) reports.set(source, []);
    reports.get(source).push(book);
  }
  const tableOptions = Cloud.dmTables();
  $('compendium-table-field').hidden = !tableOptions.length;
  $('compendium-table').innerHTML =
    '<option value="">Elegí una mesa</option>' +
    tableOptions.map(table => `<option value="${esc(table.id)}">${esc(table.name)}</option>`).join('');
  $('compendium-table').value = tableOptions.find(table => table.id === params.get('mesa'))?.id || '';

  function drawCoverage() {
    const table = $('compendium-table').value;
    const enabled = table ? Cloud.dmTableSummary(table)?.sources : null;
    $('compendium-table-status').textContent = enabled
      ? `${enabled.length} libros habilitados para personajes`
      : table
        ? 'Abrí esta mesa desde la pantalla del DM para consultar sus libros habilitados.'
        : tableOptions.length
          ? 'Elegí una mesa para consultar sus libros habilitados.'
          : 'Todavía no hay mesas en este dispositivo.';
    const bookRow = (source, b) => {
      const c = b?.counts;
      const counts = c
        ? `${c.monsters} criaturas · ${c.spells} conjuros · ${c.items} objetos · ${c.rules} textos de personaje${c.rejected ? ` · ${c.rejected} bloques pendientes de revisión` : ''}${b.ocrPages ? ` · ${b.ocrPages} páginas con reconocimiento de texto` : ''}`
        : '';
      const title = b?.title || sources[source];
      const canFilter = sourceOptions.some(option => option.value === source);
      return `<li class="ui-action-row"><div class="ui-action-name">${esc(title)}<small>${esc([source, counts, b?.coverageNote].filter(Boolean).join(' · '))}</small></div><div class="rest-cluster">${enabled ? `<span class="rest-meta ${enabled.includes(source) ? 'rest-good' : ''}">${enabled.includes(source) ? (source === 'PHB' ? 'Base de la mesa' : 'Habilitado') : 'Solo consulta'}</span>` : ''}${canFilter ? `<button type="button" class="ui-button ui-quiet" data-book-entries="${esc(source)}" aria-label="Ver entradas de ${esc(title)}">Ver entradas</button>` : ''}</div></li>`;
    };
    const rowsFor = source => (reports.get(source) || [null]).map(b => bookRow(source, b)).join('');
    $('compendium-books').innerHTML = primaryBooks.map(rowsFor).join('');
    const other = new Set([...sourceOptions.map(option => option.value), ...reports.keys()]);
    $('compendium-other-books').innerHTML = [...other]
      .filter(source => !primaryBooks.includes(source))
      .map(rowsFor)
      .join('');
  }

  function toggleCoverage(open, focus = true) {
    $('compendium-browse').hidden = open;
    $('compendium-coverage-view').hidden = !open;
    const button = $('compendium-toggle-coverage');
    button.setAttribute('aria-expanded', String(open));
    button.innerHTML = open
      ? UIIcons.html('back') + ' Volver a las entradas'
      : UIIcons.html('library') + ' Libros y catálogo';
    const title = $('compendium-title');
    title.textContent = open ? 'Libros y catálogo' : 'Catálogo';
    if (open) drawCoverage();
    remember();
    if (focus) title.focus();
  }
  let shown = [];
  const crText = cr => (cr === 0.125 ? '1/8' : cr === 0.25 ? '1/4' : cr === 0.5 ? '1/2' : String(cr));
  const summary = x =>
    x.kind === 'creature'
      ? `${x.unrated ? 'Sin VD' : 'VD ' + crText(x.cr)} · CA ${x.acNote ? 'variable' : x.ac} · ${x.hpNote ? 'PG variables' : x.hp + ' PG'}`
      : x.kind === 'spell'
        ? `${x.level ? 'Nivel ' + x.level : 'Truco'} · ${x.time} · ${x.range}`
        : x.kind === 'subclass'
          ? ClassData.classes[x.classId]?.name || 'Clase no disponible'
          : x.kind === 'class'
            ? `Dado de golpe d${x.die}`
            : x.kind === 'item'
              ? `${x.rarity}${x.attune ? ' · Requiere sintonización' : ''}`
              : TraitsEs.prereqText(x.prerequisite)
                ? 'Requisito: ' + TraitsEs.prereqText(x.prerequisite)
                : '';
  // Lo propio de una clase, subclase o conjuro homebrew (lo oficial lo muestra el texto del libro).
  const ABIL = {
    str: 'Fuerza',
    dex: 'Destreza',
    con: 'Constitución',
    int: 'Inteligencia',
    wis: 'Sabiduría',
    cha: 'Carisma',
  };
  function homebrewDetail(x) {
    const d = x.homebrew.data;
    const p = (label, value) => (value ? `<p><b>${label}:</b> ${esc(value)}</p>` : '');
    if (x.kind === 'class') {
      const list = d.spellList && d.spellList !== 'own' ? ClassData.classes[d.spellList]?.name : '';
      return `${d.summary ? '<p>' + esc(d.summary) + '</p>' : ''}${p('Dado de golpe', 'd' + d.die)}${p('Salvaciones', d.saves.map(k => ABIL[k]).join(' y '))}${p(
        'Habilidades',
        `elige ${d.skills.count}${d.skills.from.length < 18 ? ' entre ' + d.skills.from.length + ' opciones' : ' (cualquiera)'}`,
      )}${p('Armadura', d.armor.map(a => ({ light: 'ligera', medium: 'intermedia', heavy: 'pesada', shield: 'escudos' })[a]).join(', '))}${p(
        'Armas',
        [...d.weapons.map(w => (w === 'simple' ? 'sencillas' : 'marciales')), d.weaponsOther]
          .filter(Boolean)
          .join(', '),
      )}${p('Herramientas', d.tools)}${p(
        'Conjuros',
        d.caster
          ? `${Homebrew.CASTERS[d.caster]?.label}; usa ${ABIL[d.ability]}; ${d.progression === 'known' ? 'conoce una cantidad fija' : 'prepara cada día'}; ${list ? 'aprende de la lista de ' + list : 'aprende los conjuros homebrew que la marquen'}`
          : '',
      )}${p('Subclase', `al nivel ${d.subclassLevel}${d.subclassTitle ? ' (' + d.subclassTitle + ')' : ''}`)}<p class="small">Disponible en Crear personaje, al subir de nivel y al multiclasear (requisito: 13 en ${ABIL[d.ability || d.saves[0]]}).</p>`;
    }
    if (x.kind === 'subclass')
      return `${d.summary ? '<p>' + esc(d.summary) + '</p>' : ''}<p class="small">Se elige al subir de nivel con ${esc(ClassData.classes[d.classId]?.name || 'su clase')}.</p>${
        d.prepared.length
          ? `<p><b>Conjuros siempre preparados:</b> ${d.prepared
              .map(r => `nivel ${r.level}: ${esc(Catalog.spells.find(s => s.id === r.spell)?.name || r.spell)}`)
              .join(' · ')}</p>`
          : ''
      }`;
    if (x.kind === 'feat') {
      const ab = k => ABIL[k];
      const auto = [
        d.abilityFixed && '+1 ' + ab(d.abilityFixed),
        d.abilityChoice.length && '+1 a ' + d.abilityChoice.map(ab).join(' o '),
        d.saveProf && 'competencia en esa salvación',
        d.hp && `+${d.hp} PG por nivel`,
        d.init && `+${d.init} iniciativa`,
        d.speed && `+${d.speed} pies de velocidad`,
        d.passive && `+${d.passive} a las pasivas`,
        d.armor.length && 'armadura: ' + d.armor.length + ' tipo(s)',
        d.resist.length && 'resistencia a ' + d.resist.length + ' tipo(s) de daño',
        d.concentration && 'ventaja en concentración',
        d.skillsFixed.length && d.skillsFixed.length + ' habilidad(es) fija(s)',
        d.skillsChoose && `elige ${d.skillsChoose} habilidad(es)`,
        d.expertise && `${d.expertise} pericia(s)`,
        d.resource &&
          `${d.resource.name}: ${d.resource.uses === 'prof' ? 'bono de competencia' : d.resource.uses} uso(s)`,
        d.spells.length &&
          'conjuros: ' + d.spells.map(r => Catalog.spells.find(sp => sp.id === r.spell)?.name || r.spell).join(', '),
      ].filter(Boolean);
      return `<p class="library-text">${esc(d.text)}</p>${d.prerequisite ? '<p><b>Requisito:</b> ' + esc(d.prerequisite) + '</p>' : ''}${auto.length ? '<p><b>Se aplica solo:</b> ' + esc(auto.join(' · ')) + '.</p>' : ''}<p class="small">Disponible al subir de nivel («Mejora o dote») y en Rasgos → Agregar dote.</p>`;
    }
    if (x.kind === 'spell')
      return `<p class="small">${esc(x.level ? 'Nivel ' + x.level : 'Truco')} · ${esc(x.school)}${x.ritual ? ' · ritual' : ''}${x.concentration ? ' · concentración' : ''}${
        d.classes.length
          ? ' · ' +
            esc(
              d.classes
                .map(c => ClassData.classes[c]?.name)
                .filter(Boolean)
                .join(', '),
            )
          : ''
      }</p>`;
    return '';
  }
  const PAGE = 60;
  const phone = matchMedia('(max-width: 760px)');
  const detail = $('compendium-detail');
  const entry = $('compendium-entry');
  const side = $('compendium-side');
  const selectSide = x => {
    const button = $('compendium-results').querySelector('[aria-current="true"]');
    button?.removeAttribute('aria-current');
    $('compendium-prompt').hidden = Boolean(x);
    entry.hidden = !x;
    if (!x) return;
    const index = shown.indexOf(x);
    $('compendium-results').querySelector(`[data-detail="${index}"]`)?.setAttribute('aria-current', 'true');
    renderEntry(x);
  };
  const spotlight = x =>
    [
      'fireball',
      'MM:Goblin',
      'bag-of-holding',
      'artificer',
      'artificer-alchemist',
      'dwarf-hill-PHB',
      'acolyte-PHB',
      'alert',
    ].indexOf(x.reference === 'MM:Goblin' && x.sourceKey === 'MM' ? x.reference : x.id) + 1 || Infinity;
  let limit = PAGE;
  function draw(more = false) {
    limit = more ? limit + PAGE : PAGE;
    const query = canon($('compendium-q').value.trim());
    const source = $('compendium-source').value;
    const classFilter = classKinds.some(([value]) => value === kind);
    for (const button of $('compendium-kinds').children)
      button.setAttribute('aria-pressed', String(button.dataset.kind === (classFilter ? 'classes' : kind)));
    $('compendium-class-kinds').hidden = !classFilter;
    for (const button of $('compendium-class-kinds').children)
      button.setAttribute('aria-pressed', String(button.dataset.kind === kind));
    const extra = $('compendium-extra');
    if (extra.dataset.kind !== kind) {
      extra.dataset.kind = kind;
      extra.innerHTML = extraFilters(kind);
      $('compendium-filters').hidden = !extra.innerHTML;
      $('compendium-filters').open = [...extra.querySelectorAll('select')].some(select => select.value);
    }
    remember();
    const filtered = dedupe(
      rows.filter(
        x =>
          (!kind || x.kind === kind || (kind === 'classes' && classKinds.some(([value]) => value === x.kind))) &&
          passes(x) &&
          (!source || rowSources(x).includes(source)) &&
          (!query ||
            canon(
              x.name +
                ' ' +
                (x.english || '') +
                ' ' +
                (x.searchNames || []).join(' ') +
                ' ' +
                (x.features || []).map(f => f.name).join(' '),
            ).includes(query)),
      ),
    );
    const previous = more
      ? shown[Number($('compendium-results').querySelector('[aria-current="true"]')?.dataset.detail)]
      : null;
    shown = filtered
      .sort(
        (a, b) =>
          (!query && !source && !kind ? spotlight(a) - spotlight(b) : 0) || a.name.localeCompare(b.name, 'es-AR'),
      )
      .slice(0, limit);
    $('compendium-status').textContent =
      `${filtered.length.toLocaleString('es-AR')} ${filtered.length === 1 ? 'resultado' : 'resultados'}${filtered.length > shown.length ? ` · se muestran ${shown.length}` : ''}`;
    const rest = filtered.length - shown.length;
    $('compendium-more').hidden = rest <= 0;
    $('compendium-more').textContent = `Ver ${Math.min(PAGE, rest)} más (quedan ${rest})`;
    $('compendium-empty').hidden = Boolean(shown.length);
    $('compendium-results').innerHTML = shown
      .map((x, i) => {
        const editions = x.homebrew
          ? 'Homebrew'
          : [...new Set(rowSources(x).map(ContentIndex.canonicalSource))].join(' / ');
        return `<li class="ui-action-row"><button class="ui-button ui-quiet rest-catalog-row" type="button" data-detail="${i}" ${phone.matches ? 'aria-haspopup="dialog"' : 'aria-controls="compendium-side"'}>${UIIcons.html(icons[x.kind])}<span class="ui-action-name">${esc(x.name)}<small>${esc([labels[x.kind], summary(x)].filter(Boolean).join(' · '))}</small></span><span class="rest-meta rest-editions">${esc(editions)}</span>${UIIcons.html('chevron')}</button></li>`;
      })
      .join('');
    if (!phone.matches)
      selectSide(previous ? shown.find(x => x.kind === previous.kind && x.id === previous.id) : shown[0]);
  }
  $('compendium-form').addEventListener('submit', e => {
    e.preventDefault();
    draw();
  });
  $('compendium-q').addEventListener('input', () => draw());
  $('compendium-source').addEventListener('change', () => draw());
  for (const id of ['compendium-kinds', 'compendium-class-kinds'])
    $(id).addEventListener('click', e => {
      const button = e.target.closest('[data-kind]');
      if (!button) return;
      kind = button.dataset.kind;
      draw();
    });
  function clearFilters() {
    $('compendium-q').value = '';
    $('compendium-source').value = '';
    kind = '';
    for (const key of Object.keys(filters)) filters[key] = '';
  }
  $('compendium-clear').addEventListener('click', () => {
    clearFilters();
    draw();
    $('compendium-q').focus();
  });
  $('compendium-toggle-coverage').addEventListener('click', () => toggleCoverage($('compendium-coverage-view').hidden));
  $('compendium-table').addEventListener('change', () => {
    drawCoverage();
    remember();
  });
  $('compendium-coverage-view').addEventListener('click', e => {
    const button = e.target.closest('[data-book-entries]');
    if (!button) return;
    clearFilters();
    $('compendium-source').value = button.dataset.bookEntries;
    toggleCoverage(false, false);
    draw();
    $('compendium-source').focus();
  });
  $('compendium-extra').addEventListener('change', e => {
    const key = e.target.dataset.filter;
    if (!key) return;
    filters[key] = e.target.value;
    draw();
  });
  // «Ver más» suma la página siguiente y deja el foco en la primera tarjeta nueva.
  $('compendium-more').addEventListener('click', () => {
    const before = shown.length;
    draw(true);
    $('compendium-results').querySelector(`[data-detail="${before}"]`)?.focus();
  });
  $('compendium-results').addEventListener('click', e => {
    const button = e.target.closest('[data-detail]');
    if (!button) return;
    const x = shown[Number(button.dataset.detail)];
    if (phone.matches) {
      renderEntry(x);
      entry.hidden = false;
      UIDialog.open(detail);
    } else {
      selectSide(x);
      $('compendium-detail-title').focus();
    }
  });
  const pairs = items =>
    `<dl class="rest-detail-pairs">${items
      .filter(([, value]) => value != null && value !== '')
      .map(([label, value]) => `<div><dt class="rest-meta">${esc(label)}</dt><dd>${esc(value)}</dd></div>`)
      .join('')}</dl>`;
  function medals(scores) {
    return `<dl class="ui-medals" aria-label="Características">${['FUE', 'DES', 'CON', 'INT', 'SAB', 'CAR']
      .map((ability, i) => {
        const mod = Math.floor((scores[i] - 10) / 2);
        return `<div class="ui-medal"><dt>${ability}</dt><dd class="ui-medal-face"><b>${esc(scores[i])}</b></dd><dd class="rest-meta">${mod >= 0 ? '+' : ''}${mod}</dd></div>`;
      })
      .join('')}</dl>`;
  }
  function renderEntry(x) {
    $('compendium-detail-title').textContent = x.name;
    $('compendium-detail-kind').textContent = labels[x.kind];
    const fullEntry = ['race', 'background', 'class', 'subclass'].includes(x.kind)
      ? OfficialContent.entryHtml(x.kind, x.id)
      : '';
    // Rasgos agrupados por nivel en bloques plegables (con las mecánicas homebrew de ese nivel).
    const featureHtml = f =>
      `<div class="feature"><h3>${esc(f.name)}</h3><p>${esc(f.es || f.text || '')}</p>${OfficialContent.html(OfficialContent.ruleTexts.get(`${x.kind === 'class' ? 'class' : 'sub'}:${x.id}:${f.english || f.name}`))}</div>`;
    const hb = x.homebrew?.data;
    const mech = l =>
      hb
        ? [
            ...(hb.unarmed || []).filter(r => r.level === l).map(r => `Golpe sin armas: ${r.dice}`),
            ...(hb.prepared || [])
              .filter(r => r.level === l)
              .map(r => `Siempre preparado: ${Catalog.spells.find(sp => sp.id === r.spell)?.name || r.spell}`),
            ...(hb.slots || []).filter(r => r.level === l).map(r => `+${r.count} espacio(s) de nivel ${r.slot}`),
          ]
        : [];
    const levelsWith = [
      ...new Set([
        ...(fullEntry ? [] : x.features || []).map(f => f.level),
        ...(hb ? [...(hb.unarmed || []), ...(hb.prepared || []), ...(hb.slots || [])].map(r => r.level) : []),
      ]),
    ].sort((a, b) => a - b);
    const features = levelsWith
      .map((l, i) => {
        const fs = (fullEntry ? [] : x.features || []).filter(f => f.level === l);
        const m = mech(l);
        return `<details class="feature-level" ${i === 0 ? 'open' : ''}><summary>Nivel ${l}<span class="small muted"> · ${[fs.length && fs.map(f => f.name).join(', '), m.length && m.join(' · ')].filter(Boolean).map(esc).join(' · ')}</span></summary>${m.length ? `<p class="small"><b>${esc(m.join(' · '))}</b></p>` : ''}${fs.map(featureHtml).join('')}</details>`;
      })
      .join('');
    const creature =
      x.kind === 'creature'
        ? `<p class="rest-meta">${esc(x.size)} · ${esc(x.type)} · ${esc(x.align)}</p>${pairs([
            ['CA', x.acNote || x.ac],
            ['PG', x.hpNote || x.hp + ' (' + x.hd + ')'],
            ['Velocidad', x.speed],
            ['Desafío', x.unrated ? 'Sin VD' : 'VD ' + crText(x.cr)],
          ])}${x.variantNote ? '<p>' + esc(x.variantNote) + '</p>' : ''}${medals(x.ab)}${[
            ['Salvaciones', x.saves],
            ['Armadura', x.acDetails],
            ['Habilidades', x.skills],
            ['Resistencias', x.res],
            ['Inmunidades', x.imm],
            ['Inmunidades a estados', x.cimm],
            ['Sentidos', x.senses],
            ['Idiomas', x.lang],
            ['Acciones legendarias', x.legendaryNote],
          ]
            .filter(([, v]) => v)
            .map(([k, v]) => `<p><b>${k}:</b> ${esc(v)}</p>`)
            .join(
              '',
            )}${(x.traits || []).map(([n, d]) => `<div class="feature"><h3>${esc(n)}</h3><p class="library-text">${esc(d)}</p></div>`).join('')}${[
            ['Acciones', x.actions],
            ['Acciones adicionales', x.bonus],
            ['Reacciones', x.reactions],
            ['Acciones legendarias', x.legendary],
            ['Acciones míticas', x.mythic],
          ]
            .filter(([, v]) => v?.length)
            .map(
              ([k, v]) =>
                `<h3>${k}</h3>${v.map(a => `<div class="feature"><h3>${esc(a.n)}</h3><p class="library-text">${esc(a.d)}</p></div>`).join('')}`,
            )
            .join(
              '',
            )}${x.rulesLanguage === 'en' ? '<p class="small">Las reglas especiales conservan su texto de referencia en inglés.</p>' : ''}${x.homebrew ? '' : `<p class="small">Disponible en Agregar criaturas del DM. ${x.referenceOnlyActions ? 'Esta entrada anterior incluye estadísticas básicas; los efectos adicionales requieren consultar el libro.' : 'Los dados y ataques compatibles se resuelven en combate; los demás efectos se consultan en el bloque.'}</p>`}`
        : '';
    const spell =
      x.kind === 'spell'
        ? `<p class="rest-meta">${esc([x.level ? 'Nivel ' + x.level : 'Truco', x.school, x.ritual ? 'Ritual' : ''].filter(Boolean).join(' · '))}</p>${pairs(
            [
              ['Lanzamiento', x.time],
              ['Alcance', x.range],
              ['Componentes', x.components],
              ['Duración', (x.concentration ? 'Concentración · ' : '') + x.duration],
            ],
          )}${x.materialEs ? `<p class="rest-meta">${esc(x.materialEs)}</p>` : ''}<section class="ui-section rest-compact"><h3>Efecto</h3><p>${esc(x.text || x.brief || '')}</p>${x.higher ? '<p><b>A niveles superiores.</b> ' + esc(x.higher) + '</p>' : ''}${x.homebrew ? '' : OfficialContent.spellHtml(x.id) + '<p class="small">Disponible en el selector de conjuros de las clases y libros correspondientes, o como Extra del DM.</p>'}</section>`
        : '';
    const rule =
      (x.kind === 'feat' && !x.homebrew) || x.kind === 'option'
        ? (x.kind === 'feat' ? TraitsEs.brief('feat:' + x.id) : TraitsEs.option(x)).replace(
            /^(.+)$/,
            s => `<p>${esc(s)}</p>`,
          ) + OfficialContent.html(OfficialContent.ruleTexts.get(`${x.kind === 'feat' ? 'feat' : 'opt'}:${x.id}`))
        : '';
    const item =
      x.kind === 'item'
        ? `${pairs([
            ['Rareza', x.rarity],
            ['Sintonización', x.attune ? 'Requerida' : 'No requiere'],
          ])}<p>${esc(x.note || '')}</p>${OfficialContent.itemHtml(x.id)}<p class="small">Disponible en Equipo → Objetos mágicos. Los efectos especiales se aplican en la mesa.</p>`
        : '';
    const homebrew = x.homebrew ? homebrewDetail(x) : '';
    $('compendium-detail-body').innerHTML =
      `${homebrew}${spell}${creature}${features}${fullEntry}${rule}${item}${x.homebrew ? HomebrewUI.detailActions(x) : ''}${!homebrew && !spell && !creature && !features && !fullEntry && !rule && !item ? '<p>Esta opción está incluida en el creador al habilitar su fuente.</p>' : ''}<p class="ui-section rest-meta">${esc(sourceLabel(x))}${x.page || x.pdfPage ? (x.pdfPage || ['creature', 'item'].includes(x.kind) ? ' · PDF p. ' : ' · ed. inglesa p. ') + (x.pdfPage || x.page) : ''}</p>`;
  }
  $('compendium-close').addEventListener('click', () => {
    if (detail.open) detail.close();
    else {
      const selected = $('compendium-results').querySelector('[aria-current="true"]');
      selectSide(null);
      selected?.focus();
    }
  });
  function placeEntry() {
    if (detail.open) detail.close();
    (phone.matches ? detail : side).append(entry);
  }
  phone.addEventListener('change', () => {
    placeEntry();
    draw();
  });
  addEventListener('homebrew-change', () => {
    rows = buildRows();
    homebrewSources();
    $('compendium-extra').dataset.kind = '';
    draw();
  });
  // Al guardar algo nuevo, el catálogo muestra el homebrew de ese tipo para encontrarlo enseguida.
  document.addEventListener('homebrew-saved', e => {
    kind = e.detail.kind;
    $('compendium-source').value = 'homebrew';
    $('compendium-q').value = '';
    draw();
  });
  HomebrewUI.init();
  placeEntry();
  if (params.get('vista') === 'libros') toggleCoverage(true, false);
  draw();
})();
