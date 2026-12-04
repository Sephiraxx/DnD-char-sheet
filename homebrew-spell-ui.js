/* Editor de conjuros de las colecciones del DM y del compendio. */
const HomebrewSpellUI = (() => {
  'use strict';
  const H = Homebrew;
  const Spells = BoardSpells;
  const tabs = ['Básico', 'Objetivo', 'Efecto', 'Animación', 'Quién lo usa'];
  const families = {
    projectile: 'Proyectil',
    beam: 'Rayo',
    line: 'Línea',
    sphere: 'Explosión',
    cone: 'Cono',
    cube: 'Cubo',
    column: 'Columna',
    wall: 'Muro',
    'aura-instant': 'Aura',
    strike: 'Golpe',
    touch: 'Toque',
    heal: 'Curación',
    buff: 'Protección',
  };
  const shapes = [
    ['circle', '◯ Esfera'],
    ['cone', '◁ Cono'],
    ['cube', '□ Cubo'],
    ['line', '↗ Línea'],
    ['cylinder', '◉ Cilindro'],
    ['wall', '━ Muro'],
  ];
  const escape = value =>
    String(value ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const pairs = values => values.map(v => [v, v]);
  const field = (label, control) => `<label class="ui-field">${label}${control}</label>`;
  const input = (name, value, attrs = '') =>
    `<input class="ui-control" name="${name}" value="${escape(value)}" ${attrs}>`;
  const number = (name, value, min, max) => input(name, value, `type="number" min="${min}" max="${max}" step="1"`);
  const select = (name, choices, value) =>
    `<select class="ui-control" name="${name}">${choices.map(([id, label]) => `<option value="${escape(id)}" ${String(id) === String(value) ? 'selected' : ''}>${escape(label)}</option>`).join('')}</select>`;
  const check = (name, label, checked, value = '1', chip = false) =>
    `<label class="${chip ? 'ui-chip dialog-chip-check' : 'check'}"><input type="checkbox" name="${name}" value="${escape(value)}" ${checked ? 'checked' : ''}>${escape(label)}</label>`;
  const textarea = (name, value, maxlength, rows) =>
    `<textarea class="ui-control" name="${name}" maxlength="${maxlength}" rows="${rows}">${escape(value)}</textarea>`;
  const row = (...fields) => `<div class="hb-spell-row">${fields.join('')}</div>`;
  const segment = UIDialog.segment;
  const section = (i, html) =>
    `<section class="ui-section dialog-section hb-spell-panel" id="hb-spell-panel-${i}" role="tabpanel" aria-labelledby="hb-spell-tab-${i}" ${i ? 'hidden' : ''}>${html}</section>`;
  const bookTitle = campaign => ('Homebrew de ' + campaign.name).slice(0, 120);
  async function dmBook(campaign, shared, current) {
    if (!H.state.loaded) await H.load();
    if (current?.mine && (shared ? current.shared === campaign.id : !current.shared)) return current.id;
    const title = shared ? bookTitle(campaign) : 'Homebrew del DM';
    const scope = shared ? campaign.id : null;
    const existing = H.state.books.find(b => b.mine && b.shared === scope && b.title === title);
    return (existing || (await H.createBook(title, { shared: scope }))).id;
  }

  const damageRow = ([dice, type] = []) => `<div class="hb-spell-damage">
    ${field('<span data-hb-dice-label>Daño</span>', input('damage', dice, 'maxlength="20" placeholder="2d6"'))}
    <div data-hb-damage-type>${field('Tipo', select('damageType', [['', '—'], ...pairs(H.DAMAGE)], type || ''))}</div>
    <button type="button" class="ui-button ui-quiet ui-icon-button" data-hb-remove-damage aria-label="Quitar fila">${UIIcons.html('close')}</button>
  </div>`;

  function previewScene(data) {
    const grid = { cols: 16, rows: 10, feet: 5 };
    const spec = data.area;
    const directional = ['line', 'wall', 'cone', 'cube'].includes(spec?.kind);
    if (spec) grid.feet = Math.max(5, spec.feet / (directional ? 10 : 4), spec.width / 6);
    const base = { x: spec?.self && !directional ? 8.5 : 2.5, y: 5.5, span: 1 };
    const caster = { x: base.x - 0.5, y: base.y - 0.5, size: 1 };
    const point = { x: directional ? 4 : 10, y: 5 };
    const area = Spells.makeTemplate(grid, spec, caster, point);
    const hand = { x: base.x, y: base.y - 0.5 };
    const self = data.target === 'self' && !area;
    const target = {
      id: 'preview-target',
      x: self ? base.x : 11.5,
      y: 5,
      baseX: self ? base.x : 11.5,
      baseY: 5.5,
      span: 1,
    };
    return { grid, base, hand, target, targets: [target], area, linger: 0 };
  }
  function drawArea(svg, data) {
    const { area, grid, base } = previewScene(data);
    svg.querySelector('polygon').setAttribute(
      'points',
      area
        ? Spells.outline(grid, area)
            .map(p => p.join(','))
            .join(' ')
        : '',
    );
    const marker = svg.querySelector('circle');
    marker.setAttribute('cx', base.x);
    marker.setAttribute('cy', base.y);
  }
  const elementOf = data => {
    const type = data.damage[0]?.[1];
    return (
      { fuego: 'fire', frío: 'frost', relámpago: 'lightning' }[type] ||
      type ||
      (data.roll === 'heal' ? 'heal' : 'magic')
    );
  };
  const glyph = {
    projectile: 'M1 7h2v1h10v-2h3v1h2v2h-2v1h-3V9H3v1H1Z',
    beam: 'M1 6h4v1h14v2H5v1H1Z',
    line: 'M1 7h3V6h15v4H4V9H1Z',
    sphere: 'M8 2h4v2h3v2h2v4h-2v2h-3v2H8v-2H5v-2H3V6h2V4h3Z',
    cone: 'M2 7h3V6h3V5h3V4h3V3h3v10h-3v-1h-3v-1H8v-1H5V9H2Z',
    cube: 'M5 3h10v10H5Zm2 2v6h6V5Z',
    column: 'M8 1h4v2h2v10h-2v2H8v-2H6V3h2Z',
    wall: 'M1 5h4V3h4v2h4V3h4v2h2v7H1Z',
    'aura-instant': 'M6 3h8v2h3v6h-3v2H6v-2H3V5h3Zm0 3v4h8V6Z',
    strike: 'M11 1h4v3h-3v3H9v3H6v3H3v-3h3V7h3V4h2Z',
    touch: 'M8 3h2v4h2V4h2v4h2v4h-2v2H8v-2H6v-2H4V8h4Z',
    heal: 'M8 2h4v4h4v4h-4v4H8v-4H4V6h4Z',
    buff: 'M5 3h10v7h-2v2h-2v2H9v-2H7v-2H5Zm2 2v4h2v2h2V9h2V5Z',
  };

  let areaCount = 0;
  function areaMarkup(area = { kind: 'circle', feet: 20 }) {
    const gridId = 'hb-area-grid-' + ++areaCount;
    return `<div class="hb-spell-area" data-hb-area>
          <fieldset><legend>Forma del área</legend>${segment('shape', 'Forma del área', shapes, area.kind)}</fieldset>
          <div class="hb-spell-area-preview">
            <svg viewBox="0 0 16 10" role="img" aria-label="Vista previa del área sobre una grilla">
              <defs><pattern id="${gridId}" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width=".06"/></pattern></defs>
              <rect width="16" height="10" fill="url(#${gridId})"/>
              <polygon stroke-width=".08"/><circle r=".27" fill="var(--ui-gold)"/>
            </svg>
            <div class="hb-spell-area">
              ${field('<span data-hb-area-size>Tamaño (pies)</span>', number('feet', area.feet, 5, 300))}
              <div data-hb-area-width>${field('Ancho (pies)', number('width', area.width || 5, 1, 60))}</div>
              <div data-hb-area-height>${field('Altura (pies)', number('height', area.height || 20, 1, 300))}</div>
              ${check('areaSelf', 'Sale desde el lanzador', area.self)}
            </div>
          </div>
        </div>`;
  }
  function readArea(fd, personal = false) {
    const kind = fd.get('shape');
    return {
      kind,
      feet: Number(fd.get('feet') || NaN),
      width: ['line', 'wall'].includes(kind) ? Number(fd.get('width') || NaN) : 0,
      height: kind === 'cylinder' ? Number(fd.get('height') || NaN) : 0,
      self: personal || fd.has('areaSelf'),
    };
  }
  function syncArea(form, data, personal = false) {
    const $ = selector => form.querySelector(selector);
    const show = (selector, visible) => {
      $(selector).hidden = !visible;
    };
    const { kind } = data.area;
    show('[data-hb-area-width]', ['line', 'wall'].includes(kind));
    show('[data-hb-area-height]', kind === 'cylinder');
    $('[data-hb-area-size]').textContent =
      `${{ circle: 'Radio', cylinder: 'Radio', cube: 'Lado' }[kind] || 'Largo'} (pies)`;
    form.elements.areaSelf.disabled = personal;
    drawArea($('.hb-spell-area-preview svg'), {
      ...data,
      area: {
        ...data.area,
        feet: Math.max(5, Math.min(300, Number(data.area.feet) || 5)),
        width: Math.max(0, Math.min(60, Number(data.area.width) || 0)),
      },
    });
  }
  const animationMarkup =
    () => `<div class="hb-spell-chips" role="group" aria-label="Familias de animación" data-hb-families></div>
        <canvas class="hb-spell-fx-preview" width="320" height="200" aria-label="Vista previa de la animación" hidden></canvas>
        <p class="dialog-note" data-hb-fx-error role="status"></p>
        <div data-hb-animations></div>`;
  function mountAnimation(form, read, { initial = '', active = () => true, optional = false } = {}) {
    const $ = selector => form.querySelector(selector);
    const names = new Map(Catalog.spells.filter(s => !s.homebrew).map(s => [s.id, s.name]));
    const canvas = $('.hb-spell-fx-preview');
    const context = canvas.getContext('2d');
    let selected = initial;
    let family = '';
    let frame = 0;
    let playback = 0;
    const stop = () => {
      playback++;
      cancelAnimationFrame(frame);
    };
    function animationTiles() {
      const data = read();
      const visuals = Spells.homebrewVisuals().filter(v => names.has(v.id));
      const suggested = H.spellVisual(data);
      const suggestedKind = visuals.find(v => v.id === suggested)?.kind;
      const kinds = [
        ...new Set([suggestedKind, ...Object.keys(families)].filter(k => visuals.some(v => v.kind === k))),
      ];
      const filter = family || suggestedKind || 'all';
      $('[data-hb-families]').innerHTML = [...kinds, 'all']
        .map(
          k =>
            `<button type="button" class="ui-chip" data-hb-family="${k}" aria-pressed="${filter === k}">${families[k] || 'Todas'}</button>`,
        )
        .join('');
      const ramp = globalThis.BoardPixelFX?.kit.paletteFor({ element: elementOf(data) });
      $('[data-hb-animations]').innerHTML = kinds
        .filter(k => filter === 'all' || filter === k)
        .map(k => {
          const tiles = visuals
            .filter(v => v.kind === k)
            .sort(
              (a, b) =>
                Number(b.id === suggested) - Number(a.id === suggested) ||
                names.get(a.id).localeCompare(names.get(b.id), 'es'),
            );
          return `<h4>${families[k]}</h4><div class="hb-spell-tiles">${tiles
            .map(
              ({ id }) =>
                `<div class="hb-spell-tile">
            <button class="ui-button" type="button" aria-pressed="${(selected || (!optional && suggested)) === id}" data-hb-fx="${id}">
              <svg viewBox="0 0 20 16" aria-hidden="true"><path fill="${ramp?.[3] || 'currentColor'}" d="${glyph[k]}"/></svg>
              ${escape(names.get(id))}
            </button>
            <button class="ui-button ui-quiet" type="button" data-hb-play="${id}" aria-label="Probar ${escape(names.get(id))}">▶ Probar</button>
          </div>`,
            )
            .join('')}</div>`;
        })
        .join('');
    }

    async function play(id) {
      const request = ++playback;
      const status = $('[data-hb-fx-error]');
      status.textContent = '';
      try {
        await Spells.loadPixelFX();
        if (!form.isConnected || !form.closest('dialog').open || !active() || request !== playback) return;
        const data = read();
        if (data.area) {
          data.area.feet = Math.max(5, Math.min(300, Number(data.area.feet) || 5));
          data.area.width = Number(data.area.width) || 5;
        }
        const kind = Spells.kindFor(id);
        const scene = previewScene(data);
        const { grid, area } = scene;
        const start = performance.now();
        const event = {
          id,
          spellId: 'hb-sp-preview',
          kind,
          started: start,
          area,
          point: scene.target,
          caster: 'preview-caster',
          targets: [scene.target.id],
          level: data.level,
          slot: data.level,
          seed: 27,
          element: elementOf(data),
        };
        const fx = globalThis.BoardPixelFX;
        const timing = fx.timing(event);
        const end = 300 + timing.travel + timing.impact;
        cancelAnimationFrame(frame);
        canvas.hidden = false;
        function draw(now) {
          context.save();
          context.scale(canvas.width / grid.cols, canvas.height / grid.rows);
          context.fillStyle = '#232b33';
          context.fillRect(0, 0, grid.cols, grid.rows);
          context.fillStyle = '#35434e';
          for (let x = 0; x < grid.cols; x++) context.fillRect(x, 0, 0.05, grid.rows);
          for (let y = 0; y < grid.rows; y++) context.fillRect(0, y, grid.cols, 0.05);
          fx.drawGround(context, event, scene, now, grid);
          context.fillStyle = '#e0be80';
          context.fillRect(scene.base.x - 0.25, scene.base.y - 0.65, 0.5, 0.7);
          if (data.target !== 'self') {
            context.fillStyle = '#a7b7c4';
            context.fillRect(scene.target.x - 0.25, scene.target.baseY - 0.65, 0.5, 0.7);
          }
          fx.drawAir(context, event, scene, now, grid);
          context.restore();
          if (fx.failed.has(id)) status.textContent = 'No se pudo reproducir esta animación.';
          else if (now - start < end) frame = requestAnimationFrame(draw);
        }
        frame = requestAnimationFrame(draw);
      } catch (error) {
        status.textContent = error.message;
      }
    }

    function refresh() {
      animationTiles();
      if (!globalThis.BoardPixelFX)
        Spells.loadPixelFX().then(
          () => {
            if (form.isConnected && active()) animationTiles();
          },
          error => {
            $('[data-hb-fx-error]').textContent = error.message;
          },
        );
    }
    form.addEventListener('click', event => {
      const { hbFamily, hbFx, hbPlay } = event.target.closest('button')?.dataset || {};
      if (hbFamily !== undefined) {
        family = hbFamily;
        animationTiles();
        $(`[data-hb-family="${family}"]`)?.focus();
      }
      if (hbFx) {
        selected = hbFx === selected && optional ? '' : hbFx;
        $('[data-hb-animations]')
          .querySelectorAll('[data-hb-fx]')
          .forEach(tile => tile.setAttribute('aria-pressed', String(tile.dataset.hbFx === selected)));
      }
      if (hbPlay) play(hbPlay);
    });
    return {
      value: () => selected,
      refresh,
      stop,
      reset: () => {
        family = '';
      },
    };
  }

  function open({ data: d = {}, books = [], bookId, campaign, saved, opener, nested } = {}) {
    const oldBook = H.book(bookId);
    const range = d.rangeFeet ?? (d.range ? Spells.rangeFor(d.range) : 60);
    const mode = range === 0 ? 'personal' : range === 5 ? 'touch' : range <= 5280 ? 'feet' : 'legacy';
    const target = H.spellTarget(d);
    const area = d.area;
    const damage = H.spellDamage(d);
    const classes = Object.values(ClassData.classes).sort((a, b) => a.name.localeCompare(b.name, 'es'));
    let tab = 0;
    const sections = [
      section(
        0,
        `${field('Nombre', input('name', d.name, 'maxlength="120" required'))}
        ${row(
          field(
            'Nivel',
            select('level', [[0, 'Truco'], ...Array.from({ length: 9 }, (_, i) => [i + 1, i + 1])], d.level ?? 1),
          ),
          field('Escuela', select('school', pairs(H.SCHOOLS), d.school || 'Evocación')),
        )}
        ${row(
          field(
            'Tiempo',
            select(
              'time',
              [
                ['Acción', '1 acción'],
                ['Adicional', '1 acción adicional'],
                ['Reacción', '1 reacción'],
                ['Especial', 'Especial'],
              ],
              d.time || 'Acción',
            ),
          ),
          field('Duración', input('duration', d.duration || 'Instantáneo', 'maxlength="80" required')),
        )}
        ${field('Tiempo detallado (opcional)', input('castingTimeEs', d.castingTimeEs, 'maxlength="80" placeholder="1 minuto, o 1 reacción cuando…"'))}
        <fieldset><legend>Componentes</legend><div class="hb-spell-chips">${['V', 'S', 'M'].map(c => check('components', c, (d.components || ['V', 'S']).includes(c), c, true)).join('')}</div></fieldset>
        <div data-hb-material>${field('Materiales', input('material', d.material, 'maxlength="300"'))}</div>
        <div class="hb-spell-chips">${check('concentration', 'Concentración', d.concentration)}${check('ritual', 'Ritual', d.ritual)}</div>`,
      ),
      section(
        1,
        `${segment(
          'target',
          'Cantidad de objetivos',
          [
            ['single', 'Un objetivo'],
            ['multi', 'Varios'],
            ['area', 'Área'],
            ['self', 'Uno mismo'],
          ],
          target,
        )}
        <div data-hb-multi>${row(field('Objetivos', number('targets', d.targets ?? 2, 1, 20)), field('Objetivos extra por nivel de espacio', number('targetsPerSlot', d.targetsPerSlot ?? 0, 0, 5)))}</div>
        <fieldset><legend>Alcance</legend>${segment('rangeMode', 'Alcance', [['personal', 'Personal'], ['touch', 'Toque'], ['feet', 'Pies'], ...(mode === 'legacy' ? [['legacy', 'Especial']] : [])], mode)}</fieldset>
        <div data-hb-distance>${field('Distancia (pies)', number('rangeFeet', range > 5 && range <= 5280 ? range : 60, 0, 5280))}</div>
        <div data-hb-legacy-range>${field('Alcance especial', input('range', d.range, 'maxlength="80"'))}</div>
        ${areaMarkup(area)}`,
      ),
      section(
        2,
        `${segment(
          'resolution',
          'Cómo se resuelve',
          [
            ['attack', 'Ataque de conjuro'],
            ['save', 'Salvación'],
            ['', 'Impacta solo'],
            ['heal', 'Curación'],
          ],
          ['melee', 'ranged'].includes(d.roll) ? 'attack' : d.roll || '',
        )}
        <div data-hb-attack>${segment(
          'attack',
          'Tipo de ataque',
          [
            ['ranged', 'A distancia'],
            ['melee', 'Cuerpo a cuerpo'],
          ],
          d.roll === 'melee' ? 'melee' : 'ranged',
        )}</div>
        <div data-hb-save>${row(
          field(
            'Salvación de',
            select(
              'save',
              H.ABILITIES.map(a => [a, H.ABILITY_ES[a]]),
              d.save || 'dex',
            ),
          ),
          field(
            'Si la supera',
            select(
              'onSave',
              [
                ['half', 'Mitad del daño'],
                ['none', 'Sin daño'],
              ],
              d.onSave || (/mitad|half/i.test(d.text || '') ? 'half' : 'none'),
            ),
          ),
        )}</div>
        <div data-hb-damage-list>${(damage.length ? damage : [[]]).map(damageRow).join('')}</div>
        <div><button type="button" class="ui-button ui-quiet" data-hb-add-damage>+ Otro tipo de daño</button></div>
        ${field('Dados extra por nivel de espacio', input('scale', d.scale, 'maxlength="20" placeholder="1d8"'))}
        ${field('A niveles superiores (opcional)', textarea('higher', d.higher, 2000, 2))}
        ${field('Descripción', textarea('text', d.text, 8000, 4))}`,
      ),
      section(
        3,
        `<h3>Animación en el tablero</h3>
        <p class="dialog-note">Elegí una animación oficial. La vista previa usa el tipo de daño de tu conjuro.</p>
        ${animationMarkup()}`,
      ),
      section(
        4,
        `<fieldset><legend>Listas de clase</legend><div class="hb-spell-chips">
        ${classes.map(c => check('classes', c.name, d.classes?.includes(c.id), c.id, true)).join('')}
        </div></fieldset>
        ${
          campaign
            ? check('share', 'Compartir con los jugadores de esta mesa', oldBook?.shared === campaign.id || !d.id)
            : books.length > 1
              ? field(
                  'Colección',
                  select(
                    'bookId',
                    books.map(b => [b.id, b.title]),
                    bookId,
                  ),
                )
              : ''
        }`,
      ),
    ].join('');
    const form = UIDialog.show(
      d.id ? 'Editar conjuro' : 'Nuevo conjuro',
      `<div class="ui-tabs hb-spell-tabs" role="tablist" aria-label="Datos del conjuro">${tabs
        .map(
          (label, i) =>
            `<button class="ui-tab" type="button" id="hb-spell-tab-${i}" role="tab" aria-selected="${i === 0}" aria-controls="hb-spell-panel-${i}" tabindex="${i ? -1 : 0}" data-hb-tab="${i}">${label}</button>`,
        )
        .join('')}</div>${sections}`,
      async fd => {
        const raw = read(fd);
        if (!raw.name.trim() || !raw.duration.trim()) showTab(0);
        else if (!raw.text.trim()) showTab(2);
        const clean = H.clean('spell', raw);
        const collection = campaign ? await dmBook(campaign, fd.has('share'), oldBook) : fd.get('bookId') || bookId;
        const spell = await H.save(collection, 'spell', clean);
        saved?.(spell);
      },
      'Guardar conjuro',
      { opener, nested, onClose: () => animation.stop() },
    );
    form.noValidate = true;
    const $ = selector => form.querySelector(selector);
    const show = (selector, visible) => {
      $(selector).hidden = !visible;
    };
    const damageList = $('[data-hb-damage-list]');
    const animation = mountAnimation(form, read, { initial: d.fx, active: () => tab === 3 });

    function read(fd = new FormData(form)) {
      const value = name => fd.get(name) || '';
      const target = value('target');
      const mode = target === 'self' ? 'personal' : value('rangeMode');
      const resolution = value('resolution');
      const roll = resolution === 'attack' ? value('attack') : resolution;
      return {
        id: d.id,
        name: value('name'),
        level: Number(value('level')),
        school: value('school'),
        time: value('time'),
        castingTimeEs: value('castingTimeEs'),
        duration: value('duration'),
        components: fd.getAll('components'),
        material: value('material'),
        concentration: fd.has('concentration'),
        ritual: fd.has('ritual'),
        target,
        ...(mode === 'legacy'
          ? { range: value('range') }
          : { rangeFeet: { personal: 0, touch: 5, feet: value('rangeFeet') || NaN }[mode] }),
        ...(target === 'multi'
          ? { targets: value('targets') || NaN, targetsPerSlot: value('targetsPerSlot') || 0 }
          : {}),
        ...(target === 'area'
          ? {
              area: readArea(fd, mode === 'personal'),
            }
          : {}),
        roll,
        save: value('save'),
        ...(roll === 'save' ? { onSave: value('onSave') } : {}),
        damage: fd
          .getAll('damage')
          .slice(0, roll === 'heal' ? 1 : 3)
          .map((dice, i) => [dice, fd.getAll('damageType')[i]]),
        scale: value('scale'),
        higher: value('higher'),
        text: value('text'),
        classes: fd.getAll('classes'),
        fx: animation.value(),
      };
    }

    function sync() {
      const data = read();
      show('[data-hb-material]', data.components.includes('M'));
      show('[data-hb-multi]', data.target === 'multi');
      show('[data-hb-area]', Boolean(data.area));
      show('[data-hb-attack]', ['melee', 'ranged'].includes(data.roll));
      show('[data-hb-save]', data.roll === 'save');
      const mode = form.elements.rangeMode.value;
      const self = data.target === 'self';
      for (const radio of form.elements.rangeMode) radio.disabled = self;
      if (self) form.elements.rangeMode.value = 'personal';
      else if (['single', 'multi'].includes(data.target) && mode === 'personal') form.elements.rangeMode.value = 'feet';
      show('[data-hb-distance]', !self && form.elements.rangeMode.value === 'feet');
      show('[data-hb-legacy-range]', !self && mode === 'legacy');
      if (data.area) syncArea(form, data, mode === 'personal');
      const heal = data.roll === 'heal';
      [...damageList.children].forEach((item, i) => {
        item.hidden = heal && i > 0;
        item.querySelector('[data-hb-dice-label]').textContent = heal ? 'Curación' : 'Daño';
        item.querySelector('[data-hb-damage-type]').hidden = heal;
        item.querySelector('[data-hb-remove-damage]').hidden = i === 0 && damageList.children.length === 1;
      });
      show('[data-hb-add-damage]', !heal && damageList.children.length < 3);
    }

    function showTab(i) {
      tab = i;
      for (let j = 0; j < tabs.length; j++) {
        const button = $(`#hb-spell-tab-${j}`);
        button.tabIndex = j === i ? 0 : -1;
        button.setAttribute('aria-selected', String(j === i));
        show(`#hb-spell-panel-${j}`, j === i);
      }
      if (i === 3) animation.refresh();
      else animation.stop();
      $('.hb-spell-tabs').parentElement.scrollTop = 0;
    }

    form.addEventListener('input', sync);
    form.addEventListener('change', event => {
      if (['target', 'shape', 'resolution', 'attack'].includes(event.target.name)) animation.reset();
      sync();
    });
    $('.hb-spell-tabs').addEventListener('keydown', event => {
      const next = {
        ArrowLeft: (tab + tabs.length - 1) % tabs.length,
        ArrowRight: (tab + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      showTab(next);
      $(`#hb-spell-tab-${next}`).focus();
    });
    form.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      const { hbTab } = button.dataset;
      if (hbTab !== undefined) showTab(Number(hbTab));
      if (button.hasAttribute('data-hb-add-damage') && damageList.children.length < 3) {
        damageList.insertAdjacentHTML('beforeend', damageRow());
        sync();
        damageList.lastElementChild.querySelector('input').focus();
      }
      if (button.hasAttribute('data-hb-remove-damage') && damageList.children.length > 1) {
        button.closest('.hb-spell-damage').remove();
        sync();
        damageList.lastElementChild.querySelector('input').focus();
      }
    });
    sync();
  }

  return Object.freeze({ open, dmBook, areaMarkup, readArea, syncArea, animationMarkup, mountAnimation, damageRow });
})();
window.HomebrewSpellUI = HomebrewSpellUI;
