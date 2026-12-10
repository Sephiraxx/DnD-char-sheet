/* Constructor de criaturas y entrada en juego de sus fichas de enemigo. */
(function (root) {
  'use strict';
  const typeGroups = {
    aberracion: ['aberrac'],
    bestia: ['bestia', 'enjambre'],
    celestial: ['celest'],
    constructo: ['constru'],
    dragon: ['dragon'],
    elemental: ['element'],
    feerico: ['feeric'],
    infernal: ['infernal'],
    gigante: ['gigant'],
    humanoide: ['persona', 'humanoide', 'goblin'],
    monstruosidad: ['monstruo'],
    'muerto viviente': ['muerto', 'esqueleto'],
    cieno: ['mazmorra', 'cieno'],
    planta: ['mazmorra', 'planta'],
  };
  const types = [
    'Aberración',
    'Bestia',
    'Celestial',
    'Constructo',
    'Dragón',
    'Elemental',
    'Feérico',
    'Infernal',
    'Gigante',
    'Humanoide',
    'Monstruosidad',
    'Muerto viviente',
    'Cieno',
    'Planta',
  ];
  const sizes = {
    Diminuto: 'tiny',
    Pequeño: 'small',
    Mediano: 'medium',
    Grande: 'large',
    Enorme: 'huge',
    Gargantuesco: 'gargantuan',
  };
  const speeds = { walk: 'Caminar', fly: 'Volar', swim: 'Nadar', climb: 'Trepar', burrow: 'Excavar' };
  const slots = { action: 'Acción', bonus: 'Acción adicional', reaction: 'Reacción', legendary: 'Acción legendaria' };
  const recharges = { '': '—', '4-6': '4–6', '5-6': '5–6', 6: '6', '1/day': '1/día' };
  const areaNames = { circle: 'esfera', cone: 'cono', cube: 'cubo', line: 'línea', cylinder: 'cilindro', wall: 'muro' };
  const traitSections = {
    traits: 'Rasgos pasivos',
    bonus: 'Acciones adicionales',
    reactions: 'Reacciones',
    legendary: 'Acciones legendarias',
  };
  const useOptions = { slot: 'Con espacio', will: 'A voluntad', '1/day': '1/día', '2/day': '2/día', '3/day': '3/día' };
  const defenses = { resist: 'Resistencias', immune: 'Inmunidades', vulnerable: 'Vulnerabilidades' };
  const conditions = [
    'agotamiento',
    'agarrado',
    'asustado',
    'aturdido',
    'cegado',
    'derribado',
    'ensordecido',
    'envenenado',
    'hechizado',
    'incapacitado',
    'inconsciente',
    'invisible',
    'paralizado',
    'petrificado',
    'restringido',
  ];
  const tabs = ['Identidad', 'Estadísticas', 'Ataques', 'Conjuros', 'Rasgos', 'Defensas'];
  const norm = value =>
    String(value || '')
      .normalize('NFD')
      .replace(/\p{Mark}/gu, '')
      .toLowerCase()
      .trim();
  const mod = n => Math.floor((n - 10) / 2);
  const proficiency = cr => Math.max(2, 2 + Math.floor((cr - 1) / 4));
  const toHit = (cr, score) => proficiency(cr) + mod(score);
  const dc = (cr, score) => 8 + toHit(cr, score);
  const attackAbility = kind => (kind === 'melee' ? 'str' : 'dex');
  const signed = n => (n < 0 ? String(n) : '+' + n);
  const crLabel = n => ({ 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' })[n] || n;
  const toggle = (items, value) => (items.includes(value) ? items.filter(v => v !== value) : [...items, value]);
  function toggleDefense(data, key, type) {
    return {
      ...data,
      ...Object.fromEntries(
        Object.keys(defenses).map(k => [k, k === key ? toggle(data[k], type) : data[k].filter(t => t !== type)]),
      ),
    };
  }

  function miniGroups(creatures, { name, race, type }, query = '') {
    const options = creatures.options;
    const filter = norm(query);
    const alias = filter && creatures.resolve(query)?.id;
    const used = new Set(['sigil']);
    const matches = (id, label) => !filter || id === alias || norm(label).includes(filter);
    const tiles = ids =>
      [...new Set(ids)]
        .filter(id => {
          if (!Object.hasOwn(options, id) || used.has(id)) return false;
          used.add(id);
          return matches(id, options[id]);
        })
        .map(id => ({ id, label: options[id] }));
    const figure = race && matches('', 'Figura de la raza ' + race.name + ' ' + (race.english || ''));
    const suggested = tiles(
      [name, race?.name, race?.english, race?.id.split('-')[0]].filter(Boolean).map(creatures.identify),
    );
    const keywords = typeGroups[norm(type)] || [];
    const groups = Object.entries(creatures.groups);
    const relevant = label => keywords.some(keyword => norm(label).includes(keyword));
    const group = ([label, ids]) => ({ label, tiles: tiles(ids) });
    const byType = groups.filter(([label]) => relevant(label)).map(group);
    const all = groups.filter(([label]) => !relevant(label)).map(group);
    all.push({
      label: 'Otras miniaturas',
      tiles: [
        ...tiles(Object.keys(options)),
        ...(matches('sigil', options.sigil) ? [{ id: 'sigil', label: options.sigil }] : []),
      ],
    });
    return {
      first: [
        ...(figure ? [{ label: '', tiles: [{ id: '', label: 'Figura de la raza', race }] }] : []),
        { label: 'Sugeridas', tiles: suggested },
        ...byType,
      ].filter(g => g.tiles.length),
      all: all.filter(g => g.tiles.length),
    };
  }

  function defaultForm(creatures, id, size) {
    const forms = creatures.forms(id);
    if (!forms.length) return '';
    const natural = creatures.metadata(id, { base: true });
    const target = sizes[size];
    const choices = natural.age ? forms : [natural, ...forms];
    const span = creatures.footprints[target] || 1;
    const distance = form => Math.abs(creatures.footprints[form.size] - span);
    const match =
      choices.find(f => f.size === target) || choices.reduce((best, f) => (distance(f) < distance(best) ? f : best));
    return match.age || match.variant || '';
  }

  const escape = value =>
    String(value ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const field = (label, control) => `<label class="ui-field">${label}${control}</label>`;
  const input = (name, value, attrs = '') =>
    `<input class="ui-control" name="${name}" value="${escape(value)}" ${attrs}>`;
  const number = (name, value, min, max, attrs = '') =>
    input(name, value, `type="number" min="${min}" max="${max}" ${attrs}`);
  const select = (name, pairs, value) =>
    `<select class="ui-control" name="${name}">${pairs
      .map(
        ([id, label]) =>
          `<option value="${escape(id)}" ${String(id) === String(value) ? 'selected' : ''}>${escape(label)}</option>`,
      )
      .join('')}</select>`;
  const check = (name, label, checked = false) =>
    `<label class="check"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''}>${label}</label>`;
  const button = (text, attrs, style = 'ui-quiet') =>
    `<button class="ui-button ${style}" type="button" ${attrs}>${text}</button>`;
  const remove = (attrs, label) => button('✕', `${attrs} aria-label="${escape('Quitar ' + label)}"`);
  const grid = (n, ...fields) => `<div class="hb-enemy-grid hb-enemy-grid-${n}">${fields.join('')}</div>`;
  const chips = content => `<div class="hb-spell-chips">${content.join('')}</div>`;
  const chip = (label, attrs, pressed) =>
    `<button type="button" class="ui-chip" ${attrs} aria-pressed="${pressed}">${escape(label)}</button>`;
  const pairs = values => values.map(v => [v, v]);
  const inputNumber = (fd, key, fallback = NaN) =>
    fd.get(key) === '' || !fd.has(key) ? fallback : Number(fd.get(key));
  const damage = fd => {
    const types = fd.getAll('damageType');
    return fd
      .getAll('damage')
      .map((dice, i) => [dice, types[i]])
      .filter(([dice, type]) => dice.trim() || type);
  };
  const abilities = () => Object.entries(Homebrew.ABILITY_ES);
  const plainBlock = () => ({
    size: 'Mediano',
    type: 'humanoide',
    cr: 1,
    ac: 12,
    hp: 10,
    ab: [10, 10, 10, 10, 10, 10],
    speed: { walk: 30 },
    saves: {},
    skills: {},
    attacks: [],
    saveActions: [],
    multiattack: 1,
    traits: [],
    bonus: [],
    reactions: [],
    legendary: [],
    defenses: { resist: [], immune: [], vulnerable: [], conditions: [], magicBypass: false },
  });
  const campaignSources = campaign => Cloud.cleanSettings(campaign.settings).sources;
  const spellPool = () => Rules.allSpells({ customSpells: [] });

  function editAction({ action, save, automatic, bonus, saveDC, apply, opener }) {
    const H = Homebrew;
    const S = HomebrewSpellUI;
    const form = UIDialog.show(
      action
        ? save
          ? 'Editar acción con salvación'
          : 'Editar ataque'
        : save
          ? 'Nueva acción con salvación'
          : 'Nuevo ataque',
      `<div class="hb-enemy-panel">
      ${field('Nombre', input('name', action?.name, 'required maxlength="120"'))}
      ${
        save
          ? grid(
              2,
              field('Salvación de', select('ability', abilities(), action?.ability || 'dex')),
              field('CD', number('dc', automatic ? '' : action?.dc, 1, 40)),
            ) +
            UIDialog.segment(
              'target',
              'Objetivo',
              [
                ['single', 'Un objetivo'],
                ['area', 'Área'],
              ],
              action?.area ? 'area' : 'single',
            ) +
            S.areaMarkup(action?.area || { kind: 'cone', feet: 15, self: true })
          : UIDialog.segment(
              'kind',
              'Tipo de ataque',
              [
                ['melee', 'Cuerpo a cuerpo'],
                ['ranged', 'A distancia'],
              ],
              action?.kind || 'melee',
            ) +
            `<div data-melee>${field('Alcance (pies)', number('reach', action?.reach || 5, 5, 500))}</div>
        <div data-ranged>${grid(
          2,
          field('Distancia normal (pies)', number('rangeNormal', action?.range?.[0] || 30, 5, 5280)),
          field('Distancia larga (pies)', number('rangeLong', action?.range?.[1] || 120, 5, 5280)),
        )}</div>
        ${field('Bonificador de ataque', number('atk', automatic ? '' : action?.atk, -30, 40))}
        ${check('magical', 'Ataque mágico', action?.magical)}`
      }
      <div data-action-damage>${(action?.dmg || [[]]).map(S.damageRow).join('')}</div>
      <div>${button('+ Otro tipo de daño', 'data-add-damage')}</div>
      ${field('Se usa como', select('slot', Object.entries(slots), action?.slot || 'action'))}
      ${
        save
          ? grid(
              2,
              field(
                'Si supera la salvación',
                select(
                  'onSave',
                  [
                    ['half', 'Mitad del daño'],
                    ['none', 'Sin daño'],
                  ],
                  action?.onSave || 'half',
                ),
              ),
              field(
                'Recarga',
                select(
                  'recharge',
                  ['', '4-6', '5-6', '6', '1/day'].map(key => [key, recharges[key]]),
                  action?.recharge || '',
                ),
              ),
            ) + `<details data-action-fx><summary>Animación en el tablero</summary>${S.animationMarkup()}</details>`
          : ''
      }
      </div>`,
      fd => {
        const data = read(fd);
        const common = { name: fd.get('name'), slot: fd.get('slot'), dmg: data.damage };
        if (save) {
          const { ability, area } = data;
          apply(
            H.cleanCreatureAction(
              {
                ...common,
                ability,
                area,
                dc: inputNumber(fd, 'dc', saveDC(ability)),
                onSave: fd.get('onSave'),
                recharge: fd.get('recharge'),
                fx: animation.value(),
              },
              true,
            ),
            fd.get('dc') === '',
          );
        } else {
          const kind = fd.get('kind');
          apply(
            H.cleanCreatureAction({
              ...common,
              kind,
              atk: inputNumber(fd, 'atk', bonus(attackAbility(kind))),
              reach: kind === 'melee' ? inputNumber(fd, 'reach') : 0,
              range:
                kind === 'ranged' || (action?.kind === 'melee' && action.range)
                  ? [inputNumber(fd, 'rangeNormal'), inputNumber(fd, 'rangeLong')]
                  : null,
              magical: fd.has('magical'),
            }),
            fd.get('atk') === '',
          );
        }
      },
      'Guardar',
      { nested: true, opener, onClose: () => animation?.stop() },
    );
    const $ = selector => form.querySelector(selector);
    const rows = $('[data-action-damage]');
    const animation = save
      ? S.mountAnimation(form, read, { initial: action?.fx, optional: true, active: () => $('[data-action-fx]').open })
      : null;
    function read(fd = new FormData(form)) {
      const target = fd.get('target');
      return {
        target,
        area: target === 'area' ? S.readArea(fd) : null,
        damage: damage(fd),
        roll: 'save',
        ability: fd.get('ability'),
        level: 0,
      };
    }
    function sync() {
      if (save) {
        const data = read();
        form.elements.dc.placeholder = saveDC(data.ability);
        $('[data-hb-area]').hidden = !data.area;
        if (data.area) S.syncArea(form, data);
      } else {
        const melee = form.elements.kind.value === 'melee';
        $('[data-melee]').hidden = !melee;
        $('[data-ranged]').hidden = melee;
        form.elements.atk.placeholder = signed(bonus(attackAbility(form.elements.kind.value)));
      }
      $('[data-add-damage]').hidden = rows.children.length >= 3;
      for (const remove of rows.querySelectorAll('[data-hb-remove-damage]')) remove.hidden = rows.children.length === 1;
    }
    form.addEventListener('input', sync);
    form.addEventListener('change', event => {
      if (save && $('[data-action-fx]').open && ['target', 'shape', 'damageType'].includes(event.target.name)) {
        animation.reset();
        animation.refresh();
      }
    });
    $('[data-action-fx]')?.addEventListener('toggle', event => {
      if (event.target.open) animation.refresh();
      else animation.stop();
    });
    form.addEventListener('click', event => {
      const btn = event.target.closest('button');
      if (btn?.hasAttribute('data-add-damage')) {
        rows.insertAdjacentHTML('beforeend', S.damageRow());
        rows.lastElementChild.querySelector('input').focus();
        sync();
      }
      if (btn?.hasAttribute('data-hb-remove-damage') && rows.children.length > 1) {
        btn.closest('.hb-spell-damage').remove();
        rows.lastElementChild.querySelector('input').focus();
        sync();
      }
    });
    sync();
  }

  function open({ data = {}, bookId, books = [], campaign, opener, saved } = {}) {
    const H = Homebrew;
    const hasData = Boolean(data.name);
    const block = hasData ? H.blockFor(data) : plainBlock();
    const C = root.CreatureMiniatures;
    const spellcasting = block.spellcasting;
    const chosen = new Map((spellcasting?.spells || []).map(({ id, use }) => [id, use]));
    const races = CampaignData.races.filter(
      r => !campaign || Campaign.enabled({ campaignSources: campaignSources(campaign) }, r),
    );
    const oldRace = H.creatureRace(block.race);
    if (oldRace && !races.some(r => r.id === oldRace.id)) races.push(oldRace);
    races.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    let mini = block.mini || null;
    let autoForm = mini?.form == null;
    const { resist, immune, vulnerable } = block.defenses;
    let protection = {
      ...block.defenses,
      resist: resist.filter(type => !immune.includes(type)),
      vulnerable: vulnerable.filter(type => !immune.includes(type) && !resist.includes(type)),
    };
    let saveKeys = Object.keys(block.saves);
    let active = 0;
    const attacks = block.attacks;
    const saveActions = block.saveActions;
    const score = (fd, ability) => inputNumber(fd, ability, 10);
    const bonus = (fd, ability) => toHit(inputNumber(fd, 'cr'), score(fd, ability));
    const saveDC = (fd, ability) => dc(inputNumber(fd, 'cr'), score(fd, ability));
    const baseScore = ability => block.ab[H.ABILITIES.indexOf(ability)];
    const automaticActions = new WeakSet([
      ...attacks.filter(a => a.atk === toHit(block.cr, baseScore(attackAbility(a.kind)))),
      ...saveActions.filter(a => a.dc === dc(block.cr, baseScore(a.ability))),
    ]);
    const previousSaves = Object.fromEntries(
      Object.entries(block.saves).filter(([key, n]) => n !== toHit(block.cr, baseScore(key))),
    );
    const generated = [...(data.attacks || []), ...(data.saveActions || [])]
      .filter(action => action.slot === 'action')
      .map(H.creatureActionText);
    const authoredActions = (data.actions || []).filter(a => !generated.some(row => a.n === row.n && a.d === row.d));
    const traitGroups = {
      ...traitSections,
      ...(authoredActions.length && { actions: 'Otras acciones' }),
    };
    const traitRow = (key, [name, desc] = []) =>
      `<div class="hb-enemy-trait">
        ${field('Nombre', input(key + '-name', name, 'maxlength="120"'))}
        ${field('Texto', `<textarea class="ui-control" name="${key}-text" rows="2" maxlength="3000">${escape(desc)}</textarea>`)}
        ${remove('data-trait-remove', 'fila')}
      </div>`;
    const section = (i, heading, content) =>
      `<section class="ui-section dialog-section hb-enemy-panel" id="hb-enemy-panel-${i}" role="tabpanel" aria-labelledby="hb-enemy-tab-${i}" ${i ? 'hidden' : ''}><h3>${heading}</h3>${content}</section>`;
    const spellAbility = spellcasting?.ability || 'wis';
    const initialBonus = toHit(block.cr, baseScore(spellAbility));
    const creatureTypes = types.map(type => [type.toLowerCase(), type]);
    if (!creatureTypes.some(([id]) => id === block.type)) creatureTypes.push([block.type, block.type]);
    // «Basado en»: un monstruo del catálogo como punto de partida; se guarda su id y solo lo que cambia.
    let baseId = data.base?.id || '';
    const catalog = Boolean(root.MonsterUI?.load && root.MonsterRuntime);
    const baseMarkup = catalog
      ? `<fieldset class="hb-enemy-base"><legend>Basado en un monstruo del catálogo</legend>
          <p class="dialog-note" data-base-current></p>
          ${field('Buscar en el catálogo', input('baseSearch', '', 'type="search" placeholder="Mago, dragón rojo adulto…"'))}
          <div data-base-results></div>
        </fieldset>`
      : '';
    const sections = [
      section(
        0,
        'Identidad',
        `
        ${baseMarkup}
        ${field('Nombre', input('name', block.name, 'maxlength="120" required'))}
        ${grid(
          2,
          field(
            'Raza',
            select('race', [['', 'Ninguna (criatura)'], ...races.map(r => [r.id, r.name])], oldRace?.id || ''),
          ),
          field('Tipo', select('type', creatureTypes, block.type)),
        )}
        <fieldset><legend>Tamaño</legend>${UIDialog.segment('size', 'Tamaño', pairs(H.SIZES), block.size)}</fieldset>
        ${grid(
          2,
          field(
            'Valor de desafío',
            select(
              'cr',
              Object.keys(H.CR_XP)
                .map(Number)
                .sort((a, b) => a - b)
                .map(n => [n, crLabel(n)]),
              block.cr,
            ),
          ),
          field('Alineamiento', input('align', block.align, 'maxlength="60"')),
        )}
        <p class="dialog-note" data-cr-summary></p>
        <fieldset class="hb-enemy-picker"><legend>Miniatura en el tablero</legend>
          <p class="dialog-note">Tocá una miniatura para usarla.</p>
          ${field('Buscar miniatura', input('miniSearch', '', 'type="search"'))}
          <div data-mini-options></div>
          <div data-mini-form></div>
        </fieldset>
        ${
          !campaign && books.length > 1
            ? field(
                'Colección',
                select(
                  'bookId',
                  books.map(b => [b.id, b.title]),
                  bookId,
                ),
              )
            : ''
        }
      `,
      ),
      section(
        1,
        'Estadísticas',
        `
        ${grid(
          3,
          field('CA', number('ac', block.ac, 1, 40)),
          field('PG', number('hp', block.hp, 1, 2000)),
          field('Dados de golpe', input('hd', block.hd, 'maxlength="20" placeholder="7d8+14"')),
        )}
        ${grid(2, field('Nota de CA', input('acNote', block.acNote, 'maxlength="120"')), `<div>${button('Promedio', 'data-hp-average')}</div>`)}
        <fieldset><legend>Velocidad (pies)</legend>
          ${grid(5, ...Object.entries(speeds).map(([key, label]) => field(label, number(key, block.speed[key] || 0, 0, 500))))}
          ${check('hover', 'Vuelo estacionario', block.speed.hover)}
        </fieldset>
        <fieldset><legend>Características</legend>${grid(
          6,
          ...abilities().map(([key, label], i) =>
            field(
              label.slice(0, 3).toUpperCase(),
              `${number(key, block.ab[i], 1, 30, `aria-label="${label}"`)}<small data-mod="${key}"></small>`,
            ),
          ),
        )}</fieldset>
        <fieldset><legend>Salvaciones con competencia</legend>
          <div data-save-chips></div>
          ${grid(3, ...abilities().map(([key, label]) => `<div data-save-field="${key}">${field(label, number('save-' + key, previousSaves[key], -30, 40))}</div>`))}
        </fieldset>
        <details ${Object.keys(block.skills).length ? 'open' : ''}><summary>Habilidades</summary>
          ${grid(
            3,
            ...Rules.skills.map(([key, label]) => field(label, number('skill-' + key, block.skills[key], -30, 40))),
          )}
        </details>
        ${grid(
          2,
          field('Sentidos', input('senses', block.senses, 'maxlength="200"')),
          field('Idiomas', input('lang', block.lang, 'maxlength="200"')),
        )}
      `,
      ),
      section(
        2,
        'Ataques y acciones',
        `
        <div data-actions></div>
        <div class="hb-spell-chips">${button('+ Ataque', 'data-add-action="attack"')}${button('+ Acción con salvación', 'data-add-action="save"')}</div>
        ${field('Ataques por acción (ataque múltiple)', number('multiattack', block.multiattack, 1, 20))}
      `,
      ),
      section(
        3,
        'Conjuros',
        `
        ${grid(
          3,
          field('Característica', select('spellAbility', abilities(), spellAbility)),
          field(
            'CD de conjuros',
            number('spellDC', spellcasting?.dc === 8 + initialBonus ? '' : spellcasting?.dc, 1, 40),
          ),
          field(
            'Ataque de conjuro',
            number('spellAttack', spellcasting?.attack === initialBonus ? '' : spellcasting?.attack, -30, 40),
          ),
        )}
        ${field('Nivel de lanzador', number('casterLevel', spellcasting?.casterLevel || 0, 0, 30))}
        <fieldset><legend>Espacios de conjuro</legend>
          ${grid(
            9,
            ...Array.from({ length: 9 }, (_, i) =>
              field(
                String(i + 1),
                number('slot-' + i, spellcasting?.slots[i] || 0, 0, 99, `aria-label="Espacios de nivel ${i + 1}"`),
              ),
            ),
          )}
        </fieldset>
        ${field('Buscar conjuro', input('spellSearch', '', 'type="search" placeholder="Nombre del conjuro"'))}
        <div data-spell-results></div>
        <div>${button('+ Nuevo conjuro homebrew', 'data-new-spell')}</div>
        <div data-chosen-spells></div>
      `,
      ),
      section(
        4,
        'Rasgos y otras acciones',
        Object.entries(traitGroups)
          .map(
            ([key, label]) =>
              `<fieldset><legend>${label}</legend><div data-traits="${key}">${(key === 'actions'
                ? authoredActions.map(a => [a.n ?? a[0], a.d ?? a[1]])
                : key === 'traits'
                  ? (data.traits || []).map(t => [t.n ?? t[0], t.d ?? t[1]])
                  : block[key]
              )
                .map(row => traitRow(key, row))
                .join(
                  '',
                )}</div>${button('+ Agregar', `data-trait-add="${key}" aria-label="Agregar a ${label.toLowerCase()}"`)}</fieldset>`,
          )
          .join(''),
      ),
      section(
        5,
        'Defensas',
        `
        <div data-defense-chips></div>
        ${check('magicBypass', 'Los ataques mágicos ignoran las resistencias al daño físico', protection.magicBypass)}
        <fieldset><legend>Inmunidades a estados</legend><div data-condition-chips></div></fieldset>
      `,
      ),
    ].join('');

    const form = UIDialog.show(
      data.id ? 'Editar enemigo' : 'Nuevo enemigo',
      `<nav class="ui-tabs hb-enemy-tabs" role="tablist" aria-label="Partes del enemigo">${tabs
        .map((label, i) =>
          button(
            label,
            `role="tab" id="hb-enemy-tab-${i}" aria-controls="hb-enemy-panel-${i}" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}" data-enemy-tab="${i}"`,
            'ui-tab',
          ),
        )
        .join('')}</nav>
      ${sections}<section class="ui-section dialog-section hb-enemy-summary" aria-label="Así queda"><h3>Así queda</h3><div data-enemy-summary></div></section>`,
      async fd => {
        if (!String(fd.get('name')).trim() || !String(fd.get('type')).trim()) showTab(0);
        const clean = H.clean('creature', withBase(read(fd)));
        const book = campaign ? await HomebrewSpellUI.dmBook(campaign, false) : fd.get('bookId') || bookId;
        const enemy = await H.save(book, 'creature', clean);
        saved?.(enemy);
        if (campaign && form.isConnected && form.closest('dialog').open && fd.get('dialog-submit') === 'continue') {
          observer?.disconnect();
          addDialog(enemy, campaign, opener);
        }
      },
      'Guardar',
      { opener, repeatLabel: campaign ? 'Guardar y sumar…' : '', onClose: () => observer?.disconnect() },
    );
    form.noValidate = true;
    if (campaign) {
      form.querySelector('button[type=submit]').classList.replace('ui-primary', 'ui-secondary');
      form.querySelector('button[name=dialog-submit]').classList.replace('ui-secondary', 'ui-primary');
    }
    const $ = selector => form.querySelector(selector);
    const canvasData = new WeakMap();
    const draw = canvas => {
      const { id, race, form: variant } = canvasData.get(canvas);
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (race) Miniatures.draw(ctx, Miniatures.initial({ raceId: race.id, race: race.name }), canvas.width);
      else C.draw(ctx, id, canvas.width, C.selection('', id, variant));
    };
    const observer =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(
            entries => {
              for (const { target, isIntersecting } of entries)
                if (isIntersecting) {
                  draw(target);
                  observer.unobserve(target);
                }
            },
            { root: $('.ui-dialog-body'), rootMargin: '80px' },
          )
        : null;
    const raceFor = fd => races.find(r => r.id === fd.get('race'));
    const currentMini = fd =>
      mini?.model && autoForm ? { ...mini, form: defaultForm(C, mini.model, fd.get('size')) } : mini;
    let miniSignature = '';

    function read(fd) {
      const ability = fd.get('spellAbility');
      const casterLevel = inputNumber(fd, 'casterLevel', 0);
      const slots = Array.from({ length: 9 }, (_, i) => inputNumber(fd, 'slot-' + i, 0));
      const spellDC = inputNumber(fd, 'spellDC', saveDC(fd, ability));
      const spellAttack = inputNumber(fd, 'spellAttack', bonus(fd, ability));
      const spells = [...chosen].map(([id, use]) => ({ id, use }));
      const traitRows = Object.fromEntries(
        Object.keys(traitGroups).map(key => [
          key,
          fd.getAll(key + '-name').map((n, i) => [n, fd.getAll(key + '-text')[i]]),
        ]),
      );
      return {
        id: data.id,
        name: fd.get('name'),
        race: fd.get('race'),
        type: fd.get('type'),
        size: fd.get('size'),
        align: fd.get('align'),
        cr: inputNumber(fd, 'cr'),
        ac: inputNumber(fd, 'ac'),
        acNote: fd.get('acNote'),
        hp: inputNumber(fd, 'hp'),
        hd: fd.get('hd'),
        movement: {
          ...Object.fromEntries(Object.keys(speeds).map(key => [key, inputNumber(fd, key, 0)])),
          hover: fd.has('hover'),
        },
        ab: H.ABILITIES.map(key => inputNumber(fd, key)),
        saveBonuses: Object.fromEntries(saveKeys.map(key => [key, inputNumber(fd, 'save-' + key, bonus(fd, key))])),
        skillBonuses: Object.fromEntries(
          [...fd]
            .filter(([key, n]) => key.startsWith('skill-') && n !== '')
            .map(([key, n]) => [key.slice(6), Number(n)]),
        ),
        senses: fd.get('senses'),
        lang: fd.get('lang'),
        mini: currentMini(fd),
        attacks,
        saveActions,
        multiattack: inputNumber(fd, 'multiattack'),
        ...traitRows,
        defenses: { ...protection, magicBypass: fd.has('magicBypass') },
        spellcasting:
          spellcasting ||
          spells.length ||
          casterLevel ||
          slots.some(Boolean) ||
          fd.get('spellDC') ||
          fd.get('spellAttack')
            ? { ability, dc: spellDC, attack: spellAttack, casterLevel, slots, spells }
            : null,
      };
    }

    function baseCreature(id = baseId) {
      const monster = id && root.MonsterUI?.byId(id);
      return monster && !monster.homebrew ? MonsterRuntime.creatureFor(monster) : null;
    }
    function withBase(edited) {
      if (!baseId) return { ...edited, base: null };
      const base = baseCreature();
      if (!base) return { ...edited, base: data.base?.id === baseId ? data.base : { id: baseId, overrides: {} } };
      // Se compara contra la base ya limpia (misma forma que lo que devuelve el formulario).
      const b = H.blockFor(base);
      const overrides = H.baseOverrides(
        {
          ...base,
          movement: b.speed,
          attacks: b.attacks,
          saveActions: b.saveActions,
          spellcasting: b.spellcasting,
          multiattack: b.multiattack,
        },
        edited,
      );
      return { ...edited, base: { id: baseId, overrides } };
    }
    function renderBase() {
      if (!catalog) return;
      const monster = baseId && root.MonsterUI.byId(baseId);
      $('[data-base-current]').innerHTML = baseId
        ? `Basado en <b>${escape(monster?.name || baseId)}</b>: se guardan solo los cambios. ${button('Quitar base', 'data-base-clear')}`
        : 'Elegí un monstruo para empezar con sus estadísticas, ataques y conjuros, y cambiá lo que quieras.';
      const query = norm(form.elements.baseSearch.value);
      const list = query
        ? (root.MonsterData || [])
            .filter(m => !m.homebrew && norm([m.name, m.english, m.id].filter(Boolean).join(' ')).includes(query))
            .slice(0, 12)
        : [];
      $('[data-base-results]').innerHTML = query
        ? list.length
          ? `<div class="hb-enemy-spell-results">${list
              .map(m =>
                button(
                  `${escape(m.name)} <small>· VD ${crLabel(m.cr)}</small>`,
                  `data-base-pick="${escape(m.id)}"`,
                  'ui-secondary',
                ),
              )
              .join('')}</div>`
          : `<p class="dialog-note">${root.MonsterData ? 'No hay monstruos que coincidan.' : 'Cargando el catálogo…'}</p>`
        : '';
    }
    function pickBase(id) {
      const monster = root.MonsterUI.byId(id);
      const base = baseCreature(id);
      if (!monster || !base) return toast('No se pudo leer ese monstruo del catálogo.');
      const name = form.elements.name.value.trim();
      form.closest('dialog').close();
      open({
        data: { ...base, id: data.id, name: name || base.name, mini: base.mini, base: { id, overrides: {} } },
        bookId,
        books,
        campaign,
        opener,
        saved,
      });
    }
    function renderMinis(fd, force = false) {
      const race = raceFor(fd);
      const choice = currentMini(fd);
      const query = fd.get('miniSearch');
      const groups = miniGroups(C, { name: fd.get('name'), race, type: fd.get('type') }, query);
      const signature = JSON.stringify([groups, choice, fd.get('size'), query]);
      if (!force && signature === miniSignature) return;
      miniSignature = signature;
      const host = $('[data-mini-options]');
      const expanded = new Set([...host.querySelectorAll('details[open]')].map(d => d.dataset.miniGroup));
      observer?.disconnect();
      const tiles = ({ tiles }) =>
        `<div class="hb-enemy-mini-grid">${tiles
          .map(({ id, label, race }) =>
            button(
              `${id === 'sigil' ? '<span class="hb-enemy-sigil" aria-hidden="true">◆</span>' : '<canvas width="128" height="128" aria-hidden="true"></canvas>'}
          <span>${escape(label)}</span>${race ? `<small>${escape(race.name)}</small>` : ''}`,
              `data-mini="${escape(id)}" aria-pressed="${Boolean(id ? choice?.model === id : choice?.race)}"`,
              'hb-enemy-mini',
            ),
          )
          .join('')}</div>`;
      host.innerHTML =
        groups.first
          .map(g => `<section>${g.label ? `<h4>${escape(g.label)}</h4>` : ''}${tiles(g)}</section>`)
          .join('') +
          (groups.all.length
            ? `<section><h4>Todas las miniaturas</h4>${groups.all
                .map(
                  g =>
                    `<details data-mini-group="${escape(g.label)}" ${query || expanded.has(g.label) || g.tiles.some(t => t.id === choice?.model) ? 'open' : ''}>
            <summary>${escape(g.label)} (${g.tiles.length})</summary>${tiles(g)}</details>`,
                )
                .join('')}</section>`
            : '') || '<p class="dialog-note">No hay miniaturas que coincidan.</p>';
      for (const canvas of host.querySelectorAll('canvas')) {
        const id = canvas.closest('button').dataset.mini;
        canvasData.set(canvas, {
          id,
          race: id ? null : race,
          form: id === choice?.model ? choice.form : defaultForm(C, id, fd.get('size')),
        });
        if (observer) observer.observe(canvas);
        else draw(canvas);
      }
      const forms = choice?.model ? C.forms(choice.model) : [];
      const base = forms.some(f => f.variant) ? [['', C.options[choice.model]]] : [];
      $('[data-mini-form]').innerHTML = forms.length
        ? field(
            'Forma de la miniatura',
            select('miniForm', [...base, ...forms.map(f => [f.age || f.variant, f.label])], choice.form),
          )
        : '';
    }

    function renderActions() {
      const list = (actions, kind) =>
        actions.map((a, i) => {
          const desc =
            kind === 'save'
              ? `Salvación de ${H.ABILITY_ES[a.ability]} CD ${a.dc}${a.area ? ` · ${areaNames[a.area.kind]} de ${a.area.feet} pies` : ''}${a.recharge ? ` · Recarga ${recharges[a.recharge]}` : ''}`
              : `${a.kind === 'melee' ? 'Cuerpo a cuerpo' : 'A distancia'} · ${signed(a.atk)} al ataque · ${a.range ? a.range.join('/') : a.reach} pies`;
          return `<div class="hb-enemy-action"><strong>${escape(a.name)}</strong><span class="hb-enemy-meta">${escape(desc)} · ${escape(a.dmg.map(row => row.join(' ')).join(' + '))}</span>
          <div>${button('Editar', `data-edit-action="${kind}" data-index="${i}" aria-label="Editar ${escape(a.name)}"`)}
          ${remove(`data-remove-action="${kind}" data-index="${i}"`, a.name)}</div></div>`;
        });
      $('[data-actions]').innerHTML = [...list(attacks, 'attack'), ...list(saveActions, 'save')].join('');
    }

    const spellLabel = s => escape(s.name) + (s.homebrew ? ' <span class="tag">Homebrew</span>' : '');
    const spellLevel = level => (level === 0 ? 'Trucos' : `Nivel ${level}`);
    function renderSpells() {
      const spells = new Map(spellPool().map(s => [s.id, s]));
      const query = norm(form.elements.spellSearch.value);
      const matches = query
        ? [...spells.values()]
            .filter(s => !chosen.has(s.id) && norm([s.name, s.english, s.id].filter(Boolean).join(' ')).includes(query))
            .sort((a, b) => a.name.localeCompare(b.name, 'es'))
        : [];
      $('[data-spell-results]').innerHTML = query
        ? matches.length
          ? `<div class="hb-enemy-spell-results">${matches
              .map(s =>
                button(
                  `${spellLabel(s)} <small>· ${spellLevel(s.level)}</small>`,
                  `data-add-spell="${escape(s.id)}"`,
                  'ui-secondary',
                ),
              )
              .join('')}</div>`
          : '<p class="dialog-note">No hay conjuros disponibles que coincidan.</p>'
        : '';
      const groups = new Map();
      for (const [id, use] of chosen) {
        const s = spells.get(id) || { id, name: id, level: 10, homebrew: H.isId(id, 'spell') };
        const controls =
          s.level === 0
            ? '<span>A voluntad</span>'
            : select('spell-use-' + escape(id), Object.entries(useOptions), use);
        const row = `<div class="hb-enemy-spell"><span>${spellLabel(s)}</span>${controls}${remove(`data-remove-spell="${escape(id)}"`, s.name)}</div>`;
        groups.set(s.level, (groups.get(s.level) || '') + row);
      }
      $('[data-chosen-spells]').innerHTML = [...groups]
        .sort(([a], [b]) => a - b)
        .map(
          ([level, rows]) =>
            `<section><h4>${level === 10 ? 'Conjuros sin ficha en el catálogo' : spellLevel(level)}</h4>${rows}</section>`,
        )
        .join('');
    }

    function renderDefenses() {
      const conditionName = name => Defenses.conditionLabel(name);
      $('[data-defense-chips]').innerHTML = Object.entries(defenses)
        .map(
          ([key, label]) =>
            `<fieldset class="hb-enemy-defense"><legend>${label}</legend>${chips(
              H.DAMAGE.map(t => {
                const type = Defenses.normalize(t);
                return chip(t, `data-defense="${key}" data-type="${type}"`, protection[key].includes(type));
              }),
            )}</fieldset>`,
        )
        .join('');
      const values = [...new Set([...conditions, ...protection.conditions.map(conditionName)])];
      $('[data-condition-chips]').innerHTML = chips(
        values.map(c =>
          chip(
            c,
            `data-condition="${escape(c)}"`,
            protection.conditions.some(v => conditionName(v) === c),
          ),
        ),
      );
    }

    function sync() {
      const fd = new FormData(form);
      const cr = inputNumber(fd, 'cr');
      const prof = proficiency(cr);
      $('[data-cr-summary]').textContent =
        `VD ${crLabel(cr)} → competencia ${signed(prof)} · ${H.CR_XP[cr].toLocaleString('es-AR')} PX.`;
      const saveChips = $('[data-save-chips]');
      if (!saveChips.children.length)
        saveChips.innerHTML = chips(abilities().map(([key, label]) => chip(label, `data-save="${key}"`, false)));
      for (const [key, label] of abilities()) {
        const field = form.elements.namedItem('save-' + key);
        const on = saveKeys.includes(key);
        const n = bonus(fd, key);
        $('[data-mod="' + key + '"]').textContent = signed(mod(score(fd, key)));
        const chip = $('[data-save="' + key + '"]');
        chip.textContent =
          label.slice(0, 3).toUpperCase() + (on ? ' ' + signed(inputNumber(fd, 'save-' + key, n)) : '');
        chip.setAttribute('aria-pressed', String(on));
        field.placeholder = signed(n);
        field.parentElement.parentElement.hidden = !on;
      }
      form.elements.spellDC.placeholder = saveDC(fd, fd.get('spellAbility'));
      form.elements.spellAttack.placeholder = signed(bonus(fd, fd.get('spellAbility')));
      let actionsChanged = false;
      for (const action of [...attacks, ...saveActions]) {
        if (!automaticActions.has(action)) continue;
        const field = action.ability ? 'dc' : 'atk';
        const value = action.ability ? saveDC(fd, action.ability) : bonus(fd, attackAbility(action.kind));
        if (action[field] === value) continue;
        action[field] = value;
        actionsChanged = true;
      }
      if (actionsChanged) renderActions();
      const average = /^\s*(\d+)d(\d+)\s*(?:([+-])\s*(\d+))?\s*$/i.exec(fd.get('hd'));
      $('[data-hp-average]').disabled = !average;
      const selected = currentMini(fd);
      const miniName = selected?.race ? raceFor(fd)?.name : C.options[selected?.model];
      const lines = [
        [fd.get('size'), fd.get('type'), fd.get('align'), 'VD ' + crLabel(cr)].filter(Boolean).join(' · '),
        `CA ${fd.get('ac') || '—'} · PG ${fd.get('hp') || '—'} · ${fd.get('walk') || 0} pies${miniName ? ' · ' + miniName : ''}`,
        [...attacks, ...saveActions].map(a => a.name).join(' · '),
        [
          chosen.size ? `${chosen.size} ${chosen.size === 1 ? 'conjuro' : 'conjuros'}` : '',
          ...Object.entries(defenses)
            .filter(([k]) => protection[k].length)
            .map(([k, label]) => label + ' · ' + protection[k].map(Defenses.label).join(', ')),
        ]
          .filter(Boolean)
          .join(' · '),
      ].filter(Boolean);
      $('[data-enemy-summary]').innerHTML =
        `<strong>${escape(fd.get('name') || 'Enemigo sin nombre')}</strong>${lines.map(line => `<span>${escape(line)}</span>`).join('')}`;
    }

    function showTab(next) {
      active = next;
      for (let i = 0; i < tabs.length; i++) {
        const btn = $('#hb-enemy-tab-' + i);
        btn.tabIndex = i === active ? 0 : -1;
        btn.setAttribute('aria-selected', String(i === active));
        $('#hb-enemy-panel-' + i).hidden = i !== active;
      }
      $('.ui-dialog-body').scrollTop = 0;
      if (next === 3) renderSpells();
    }

    form.addEventListener('input', event => {
      const { name } = event.target;
      const fd = new FormData(form);
      if (name === 'race') {
        if (raceFor(fd) && (!mini || mini.race)) mini = { race: true };
        else if (!raceFor(fd) && mini?.race) mini = null;
      }
      if (name === 'miniForm') {
        autoForm = false;
        mini = { model: mini.model, form: fd.get(name) };
      }
      if (['name', 'race', 'type', 'size', 'miniSearch', 'miniForm'].includes(name)) {
        renderMinis(fd);
        if (name === 'miniForm') form.elements.miniForm?.focus();
      }
      if (name === 'spellSearch') renderSpells();
      if (name === 'baseSearch') {
        if (!root.MonsterData) root.MonsterUI.load().then(renderBase, () => {});
        renderBase();
        return;
      }
      if (name.startsWith('spell-use-')) chosen.set(name.slice(10), fd.get(name));
      sync();
    });
    $('.hb-enemy-tabs').addEventListener('keydown', event => {
      const next = {
        ArrowLeft: (active + tabs.length - 1) % tabs.length,
        ArrowRight: (active + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      showTab(next);
      $('#hb-enemy-tab-' + next).focus();
    });
    form.addEventListener('click', event => {
      const btn = event.target.closest('button');
      if (!btn) return;
      const {
        enemyTab,
        addAction,
        editAction: actionKind,
        removeAction,
        index,
        save,
        defense,
        type,
        condition,
        mini: model,
        addSpell,
        removeSpell,
        traitAdd,
      } = btn.dataset;
      if (enemyTab !== undefined) showTab(Number(enemyTab));
      if (model !== undefined) {
        autoForm = true;
        mini = model ? { model } : { race: true };
        renderMinis(new FormData(form));
        $('[data-mini="' + CSS.escape(model) + '"]')?.focus({ preventScroll: true });
      }
      if (save) saveKeys = toggle(saveKeys, save);
      if (defense || condition) {
        if (defense) protection = toggleDefense(protection, defense, type);
        else
          protection = {
            ...protection,
            conditions: toggle(protection.conditions.map(Defenses.conditionLabel), condition),
          };
        renderDefenses();
        $(
          defense ? `[data-defense="${defense}"][data-type="${type}"]` : `[data-condition="${CSS.escape(condition)}"]`,
        )?.focus();
      }
      if (addAction || actionKind) {
        const save = (addAction || actionKind) === 'save';
        const list = save ? saveActions : attacks;
        const old = list[index];
        const fd = new FormData(form);
        editAction({
          action: old,
          save,
          automatic: automaticActions.has(old),
          opener: btn,
          bonus: key => bonus(fd, key),
          saveDC: key => saveDC(fd, key),
          apply: (action, automatic) => {
            if (automatic) automaticActions.add(action);
            if (old) list[index] = action;
            else list.push(action);
            renderActions();
            sync();
          },
        });
      }
      if (removeAction) {
        (removeAction === 'save' ? saveActions : attacks).splice(Number(index), 1);
        renderActions();
      }
      if (traitAdd) {
        const list = $('[data-traits="' + traitAdd + '"]');
        list.insertAdjacentHTML('beforeend', traitRow(traitAdd));
        list.lastElementChild.querySelector('input').focus();
      }
      if (btn.hasAttribute('data-trait-remove')) btn.closest('.hb-enemy-trait').remove();
      if (btn.dataset.basePick) return pickBase(btn.dataset.basePick);
      if (btn.hasAttribute('data-base-clear')) {
        baseId = '';
        renderBase();
      }
      if (btn.hasAttribute('data-hp-average')) {
        const [, count, sides, sign, extra] = /^\s*(\d+)d(\d+)\s*(?:([+-])\s*(\d+))?\s*$/i.exec(form.elements.hd.value);
        form.elements.hp.value = Math.max(
          1,
          Math.floor((Number(count) * (Number(sides) + 1)) / 2 + (sign === '-' ? -1 : 1) * Number(extra || 0)),
        );
      }
      if (addSpell) {
        const spell = spellPool().find(s => s.id === addSpell);
        if (spell) chosen.set(spell.id, spell.level === 0 ? 'will' : 'slot');
        form.elements.spellSearch.value = '';
        renderSpells();
        form.elements.spellSearch.focus();
      }
      if (removeSpell) {
        chosen.delete(removeSpell);
        renderSpells();
      }
      if (btn.hasAttribute('data-new-spell')) {
        HomebrewSpellUI.open({
          books,
          bookId,
          campaign,
          nested: true,
          opener: btn,
          saved: spell => {
            chosen.set(spell.id, spell.level ? 'slot' : 'will');
            renderSpells();
            sync();
          },
        });
      }
      sync();
    });
    renderMinis(new FormData(form));
    renderActions();
    renderDefenses();
    renderBase();
    sync();
    return form;
  }

  function sheetFor(data, campaign, { name, hp, combatSheet, friendly = false } = {}) {
    const block = Homebrew.blockFor(data);
    if (hp != null) block.hp = Math.min(2000, Math.max(1, hp));
    const known = (block.spellcasting?.spells || []).map(s => s.id);
    return FriendlyNPC.fromBlock(block, {
      name,
      campaignSources: campaignSources(campaign),
      homebrew: Homebrew.snapshot({ known }),
      friendly,
      ...(combatSheet ? { combatSheet } : {}),
    });
  }

  async function createSheet(campaign, sheet) {
    if (current !== campaign.id) throw Error('Volvé a abrir la mesa de esta criatura.');
    const created = sheet.friendlyNpc
      ? await Cloud.createFriendlyNpc(campaign, sheet)
      : await Cloud.createEnemyNpc(campaign, sheet);
    const id = typeof created === 'string' ? created : created.id;
    return { id, name: sheet.name, data: sheet };
  }

  // Criatura homebrew en la iniciativa: combatiente con su bloque y estado (migración 038), sin fila de characters.
  async function addCombatant(data, name, hidden) {
    const monster = root.MonsterUI?.byId?.(data.id) || { ...data, homebrew: { data } };
    const block = MonsterRuntime.blockFor(monster) || Homebrew.blockFor(data);
    const dex = Math.floor((block.ab[1] - 10) / 2);
    const added = await Cloud.addCombatant(
      current,
      {
        kind: 'monster',
        name,
        init: d20() + dex,
        tiebreak: dex,
        hidden,
        creature_type:
          (typeof MagicItems !== 'undefined' && MagicItems.creatureTypeOf(block?.type || data.type)) || undefined,
      },
      MonsterRuntime.profile(monster, block),
    );
    return added.id;
  }

  const copyNames = (base, count) =>
    Array.from({ length: count }, (_, i) => {
      const suffix = count === 1 ? '' : ' ' + (i + 1);
      return base.slice(0, 100 - suffix.length).trimEnd() + suffix;
    });

  function addDialog(data, campaign, opener) {
    let batch;
    const form = UIDialog.show(
      'Sumar a ' + data.name,
      `<div class="hb-enemy-panel">
        <fieldset><legend>Bando</legend>${UIDialog.segment(
          'side',
          'Bando',
          [
            ['enemy', 'Enemigo'],
            ['ally', 'Aliado'],
          ],
          'enemy',
        )}</fieldset>
        ${field('Cantidad', number('count', 1, 1, 20, 'required'))}
        <div data-enemy-names></div>
        ${check('hidden', 'Ocultar para los jugadores')}
        ${check('initiative', 'Sumar a la iniciativa', true)}
      </div>`,
      async fd => {
        if (current !== campaign.id) throw Error('Volvé a abrir la mesa de esta criatura.');
        if (!batch) {
          await OfficialContent.ready();
          if (!Homebrew.state.loaded) await Homebrew.load();
          const names = fd.getAll('enemyName').map(n => n.trim());
          const count = inputNumber(fd, 'count');
          if (
            !Number.isInteger(count) ||
            count < 1 ||
            count > 20 ||
            count !== names.length ||
            names.some(n => !n || n.length > 100)
          )
            throw Error('Revisá la cantidad y los nombres.');
          const friendly = fd.get('side') === 'ally';
          const initiative = !friendly && fd.has('initiative');
          const hidden = !friendly && fd.has('hidden');
          batch = {
            friendly,
            initiative,
            hidden,
            rows: names.map(name => ({
              name,
              sheet: initiative ? null : sheetFor(data, campaign, { name, friendly }),
            })),
          };
          for (const control of form.querySelectorAll('input')) control.disabled = true;
        }
        try {
          for (const item of batch.rows) {
            if (current !== campaign.id) throw Error('Volvé a abrir la mesa de esta criatura.');
            // A la iniciativa entra como combatiente con su bloque (sin ficha); si no, queda como PNJ guardado.
            if (batch.initiative) item.added ||= await addCombatant(data, item.name, batch.hidden);
            else item.row ||= await createSheet(campaign, item.sheet);
          }
        } finally {
          if (current === campaign.id) {
            await encounterChange(() => {});
            root.Board?.onParty('characters');
          }
        }
        toast(
          batch.friendly
            ? batch.rows.length === 1
              ? 'Aliado sumado a la mesa.'
              : `${batch.rows.length} aliados sumados a la mesa.`
            : batch.rows.length === 1
              ? 'Enemigo sumado a la mesa.'
              : `${batch.rows.length} enemigos sumados a la mesa.`,
        );
      },
      'Sumar',
      { opener },
    );
    const names = form.querySelector('[data-enemy-names]');
    const custom = new Map();
    function render() {
      const count = form.elements.count.valueAsNumber;
      const valid = Number.isInteger(count) && count >= 1 && count <= 20;
      names.innerHTML = valid
        ? copyNames(data.name, count)
            .map((name, i) =>
              field(
                count === 1 ? 'Nombre' : 'Nombre ' + (i + 1),
                input('enemyName', custom.get(i) ?? name, 'maxlength="100" required'),
              ),
            )
            .join('')
        : '';
    }
    function syncOptions() {
      const ally = form.elements.side.value === 'ally';
      form.elements.initiative.disabled = ally;
      form.elements.hidden.disabled = ally || !form.elements.initiative.checked;
    }
    form.elements.count.addEventListener('input', render);
    form.addEventListener('change', event => {
      if (event.target.name === 'side' || event.target.name === 'initiative') syncOptions();
    });
    names.addEventListener('input', event =>
      custom.set([...names.querySelectorAll('input')].indexOf(event.target), event.target.value),
    );
    render();
    syncOptions();
    return form;
  }

  root.HomebrewEnemyUI = {
    open,
    addDialog,
    sheetFor,
    createSheet,
    copyNames,
    miniGroups,
    defaultForm,
    proficiency,
    toHit,
    dc,
    toggleDefense,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.HomebrewEnemyUI;
})(typeof window === 'undefined' ? globalThis : window);
