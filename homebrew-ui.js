/* Homebrew en el catálogo: colecciones de la cuenta, editor de clases, subclases, conjuros y criaturas,
   compartir con una mesa y exportar o importar archivos. Los datos los valida y guarda homebrew.js. */
const HomebrewUI = (() => {
  'use strict';
  const H = Homebrew;
  const $ = id => document.getElementById(id);
  const esc = value =>
    String(value ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const SKILL_ES = {
    acrobatics: 'Acrobacias',
    'animal handling': 'Trato con animales',
    arcana: 'Conocimiento arcano',
    athletics: 'Atletismo',
    deception: 'Engaño',
    history: 'Historia',
    insight: 'Perspicacia',
    intimidation: 'Intimidación',
    investigation: 'Investigación',
    medicine: 'Medicina',
    nature: 'Naturaleza',
    perception: 'Percepción',
    performance: 'Interpretación',
    persuasion: 'Persuasión',
    religion: 'Religión',
    'sleight of hand': 'Juego de manos',
    stealth: 'Sigilo',
    survival: 'Supervivencia',
  };
  const ARMOR_ES = { light: 'Ligera', medium: 'Intermedia', heavy: 'Pesada', shield: 'Escudos' };
  const WEAPON_ES = { simple: 'Sencillas', martial: 'Marciales' };
  const crText = cr => (cr === 0.125 ? '1/8' : cr === 0.25 ? '1/4' : cr === 0.5 ? '1/2' : String(cr));
  let busy = false,
    editing = null; // { kind, id, bookId }

  // ---------- Estado de la cuenta ----------
  const session = () => (typeof Cloud !== 'undefined' && Cloud.enabled ? Cloud.copyState?.('') : null);
  const signedIn = () => typeof Cloud !== 'undefined' && Cloud.enabled && Cloud.hasSession();
  const mine = () => H.state.books.filter(b => b.mine);
  const tableName = id => H.state.tables.find(t => t.id === id)?.name || 'una mesa';
  function say(msg, kind = '') {
    const el = $('homebrew-status');
    if (!el) return;
    el.textContent = msg;
    el.dataset.kind = kind;
  }

  // ---------- Panel ----------
  function panel() {
    const box = $('homebrew-panel');
    if (!box) return;
    if (typeof Cloud === 'undefined' || !Cloud.enabled) {
      box.innerHTML = `<h2>Homebrew</h2><p class="small muted">Esta copia de la aplicación no tiene cuentas configuradas, así que no se puede guardar homebrew.</p>`;
      return;
    }
    if (!signedIn()) {
      box.innerHTML = `<h2>Homebrew</h2><p>Creá clases, subclases, conjuros y criaturas propias. Se guardan en tu cuenta y las podés compartir con una mesa.</p><p class="small">Para empezar, entrá o creá tu cuenta en <a href="./app.html">Crear / abrir ficha</a> → «¿Ya tenés una cuenta?» y volvé a esta página.</p>`;
      return;
    }
    const anon = session()?.account === 'browser';
    const books = mine();
    const shared = H.state.books.filter(b => !b.mine);
    const count = b =>
      [
        ['class', 'clase', 'clases'],
        ['subclass', 'subclase', 'subclases'],
        ['spell', 'conjuro', 'conjuros'],
        ['feat', 'dote', 'dotes'],
        ['creature', 'criatura', 'criaturas'],
      ]
        .map(([k, one, many]) => (b.counts?.[k] ? `${b.counts[k]} ${b.counts[k] === 1 ? one : many}` : ''))
        .filter(Boolean)
        .join(' · ') || 'vacía';
    const tables = H.state.tables;
    box.innerHTML = `<div class="card-header"><h2>Homebrew</h2><div class="actions">${['class', 'subclass', 'spell', 'feat', 'creature'].map(k => `<button type="button" class="button${k === 'class' ? '' : ' secondary'}" data-hb="new" data-kind="${k}" ${books.length ? '' : 'disabled'}>${k === 'spell' ? 'Nuevo' : 'Nueva'} ${H.LABEL[k].toLowerCase()}</button>`).join('')}</div></div>
      <p class="small muted">Lo que crees se guarda en tu cuenta. Compartí una colección con una mesa para que sus jugadores vean las clases, subclases y conjuros; las criaturas quedan solo para vos. En el catálogo, elegí «Homebrew» en Libro / fuente para ver solo lo tuyo.</p>
      ${anon ? '<p class="small"><b>Tu acceso es solo de este navegador.</b> Creá una cuenta con email en <a href="./app.html">Personajes → Tu cuenta</a> para no perder tu homebrew si se borran los datos del navegador.</p>' : ''}
      ${H.state.error ? `<p class="small hb-error">${esc(H.state.error)}</p>` : ''}
      ${
        !H.state.loaded
          ? '<p class="small muted">Cargando tu homebrew…</p>'
          : books.length
            ? `<div class="library-books">${books
                .map(
                  b =>
                    `<div class="library-book"><div><b>${esc(b.title)}</b><p class="small muted">${esc(count(b))}${b.shared ? ' · compartida con ' + esc(tableName(b.shared)) : ''}</p></div><div class="actions"><label class="field hb-share">Compartir con<select data-hb="share" data-id="${b.id}"><option value="">Nadie</option>${tables.map(t => `<option value="${t.id}" ${t.id === b.shared ? 'selected' : ''}>${esc(t.name)}${t.role === 'dm' ? ' (DM)' : ''}</option>`).join('')}${b.shared && !tables.some(t => t.id === b.shared) ? `<option value="${b.shared}" selected>Otra mesa</option>` : ''}</select></label><button type="button" class="text-btn" data-hb="export" data-id="${b.id}">Exportar</button><button type="button" class="text-btn" data-hb="rename" data-id="${b.id}">Renombrar</button><button type="button" class="text-btn danger-text" data-hb="delete-book" data-id="${b.id}">Eliminar</button></div></div>`,
                )
                .join('')}</div>`
            : '<p class="small">Todavía no tenés colecciones: creá la primera para empezar.</p>'
      }
      ${shared.length ? `<p class="small muted section-space">Compartido con vos: ${shared.map(b => esc(b.title)).join(', ')}</p>` : ''}
      <div class="actions section-space"><button type="button" class="button secondary" data-hb="new-book">Nueva colección</button><label class="button secondary hb-file">Importar archivo<input type="file" accept="application/json,.json" data-hb="import" hidden /></label></div>
      <p class="small" id="homebrew-status" role="status" aria-live="polite"></p>`;
  }

  // ---------- Editor ----------
  const input = (name, value, attrs = '') => `<input name="${name}" value="${esc(value ?? '')}" ${attrs} />`;
  const field = (label, html, cls = '') => `<label class="field ${cls}">${label}${html}</label>`;
  const area = (name, value, rows = 4, max = 6000) =>
    `<textarea name="${name}" rows="${rows}" maxlength="${max}">${esc(value ?? '')}</textarea>`;
  const select = (name, options, value) =>
    `<select name="${name}">${options.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(value ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const checks = (name, options, values = []) =>
    `<div class="hb-checks">${options.map(([v, t]) => `<label class="check"><input type="checkbox" name="${name}" value="${esc(v)}" ${values.includes(v) ? 'checked' : ''} /> ${esc(t)}</label>`).join('')}</div>`;
  const levels = Array.from({ length: 20 }, (_, i) => [String(i + 1), 'Nivel ' + (i + 1)]);
  // Filas que se repiten (rasgos, acciones…): cada una con sus campos y un botón para quitarla.
  const ROWS = {
    traits: {
      add: 'Agregar rasgo',
      fields: r =>
        `${field('Nombre', input('n', r.n, 'maxlength="120"'))}${field('Descripción', area('d', r.d, 2, 3000))}`,
    },
    actions: { add: 'Agregar acción', fields: r => actionFields(r) },
    bonus: { add: 'Agregar acción adicional', fields: r => actionFields(r) },
    reactions: { add: 'Agregar reacción', fields: r => actionFields(r) },
    legendary: { add: 'Agregar acción legendaria', fields: r => actionFields(r) },
  };
  function actionFields(r) {
    const dmg = r.dmg?.[0] || [];
    return `${field('Nombre', input('n', r.n, 'maxlength="120"'))}${field('Descripción', area('d', r.d, 2, 3000))}<div class="form-grid">${field('Bonificador de ataque <span class="muted">(opcional)</span>', input('atk', r.atk ?? '', 'type="number" min="-5" max="30"'))}${field('Daño <span class="muted">(opcional)</span>', input('dmg', dmg[0] || '', 'placeholder="2d6+3" maxlength="20"'))}${field('Tipo de daño', select('type', [['', '—'], ...H.DAMAGE.map(d => [d, d])], dmg[1] || ''))}</div>`;
  }
  // Filas dentro de un nivel (el nivel lo da el bloque plegable que las contiene).
  const LEVEL_ROWS = {
    features: {
      add: 'Rasgo',
      fields: r =>
        `${field('Nombre del rasgo', input('name', r.name, 'maxlength="120"'))}${field('Descripción', area('text', r.text, 3))}`,
    },
    unarmed: {
      add: 'Daño sin armas',
      fields: r =>
        `${field('Golpe sin armas: dados de daño desde este nivel', input('dice', r.dice, 'maxlength="8" placeholder="1d6"'))}<p class="small muted">Reemplaza el daño de 1 del golpe sin armas (si tiene Artes marciales, se usa el mayor).</p>`,
    },
    prepared: {
      add: 'Conjuro siempre preparado',
      fields: r =>
        field(
          'Conjuro siempre preparado desde este nivel',
          `<input name="spell" list="hb-spells" value="${esc(spellName(r.spell))}" maxlength="120" />`,
        ),
    },
    slots: {
      add: 'Espacios de conjuro',
      fields: r =>
        `<div class="form-grid">${field(
          'Espacios adicionales',
          select(
            'count',
            [1, 2, 3, 4].map(n => [n, '+' + n]),
            r.count || 1,
          ),
        )}${field(
          'De nivel',
          select(
            'slot',
            [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => [n, 'Nivel ' + n]),
            r.slot || 1,
          ),
        )}</div>`,
    },
  };
  const levelRow = (list, r = {}) =>
    `<div class="hb-row" data-list="${list}">${LEVEL_ROWS[list].fields(r)}<button type="button" class="text-btn danger-text" data-hb="row-remove">Quitar</button></div>`;
  // Un bloque plegable por nivel con sus rasgos y mecánicas; abiertos solo los que tienen algo.
  function levelBlocks(d, from = 1) {
    const lists = Object.keys(LEVEL_ROWS);
    const at = (list, l) => (d[list] || []).filter(r => Number(r.level) === l);
    return `<fieldset class="hb-levels"><legend>Por nivel</legend><p class="small muted">Lo que la ficha aplica sola al llegar a cada nivel: daño sin armas, conjuros siempre preparados y espacios de conjuro extra. Los rasgos se muestran como texto.</p><div class="actions"><button type="button" class="text-btn" data-hb="levels-open">Abrir todos</button><button type="button" class="text-btn" data-hb="levels-close">Cerrar todos</button></div>${Array.from(
      { length: 21 - from },
      (_, i) => i + from,
    )
      .map(l => {
        const rows = lists.flatMap(list => at(list, l).map(r => levelRow(list, r))).join('');
        return `<details class="hb-level" data-level="${l}" ${rows ? 'open' : ''}><summary>Nivel ${l}<span class="hb-level-count small muted">${levelSummary(d, l)}</span></summary><div class="hb-row-list">${rows}</div><div class="actions hb-level-add">${lists.map(list => `<button type="button" class="button secondary" data-hb="level-add" data-list="${list}">+ ${LEVEL_ROWS[list].add}</button>`).join('')}</div></details>`;
      })
      .join('')}</fieldset>`;
  }
  function levelSummary(d, l) {
    const n = list => (d[list] || []).filter(r => Number(r.level) === l).length;
    return [
      n('features') && n('features') + (n('features') === 1 ? ' rasgo' : ' rasgos'),
      n('unarmed') && 'sin armas ' + (d.unarmed || []).find(r => Number(r.level) === l).dice,
      n('prepared') && n('prepared') + ' conjuro(s)',
      n('slots') && 'espacios extra',
    ]
      .filter(Boolean)
      .map(x => ' · ' + x)
      .join('');
  }
  // Resumen del bloque leído del formulario (al agregar o quitar filas).
  function refreshSummary(details) {
    const l = Number(details.dataset.level);
    const pick = list =>
      [...details.querySelectorAll(`.hb-row[data-list="${list}"]`)].map(r => ({
        level: l,
        ...Object.fromEntries([...r.querySelectorAll('[name]')].map(i => [i.name, i.value])),
      }));
    const d = Object.fromEntries(Object.keys(LEVEL_ROWS).map(k => [k, pick(k)]));
    details.querySelector('.hb-level-count').textContent = levelSummary(d, l);
  }
  const row = (list, r = {}) =>
    `<div class="hb-row" data-list="${list}">${ROWS[list].fields(r)}<button type="button" class="text-btn danger-text" data-hb="row-remove">Quitar</button></div>`;
  const rowsBlock = (list, title, values = [], hint = '') =>
    `<fieldset class="hb-rows" data-rows="${list}"><legend>${title}</legend>${hint ? `<p class="small muted">${hint}</p>` : ''}<div class="hb-row-list">${values.map(v => row(list, v)).join('')}</div><button type="button" class="button secondary" data-hb="row-add" data-list="${list}">${ROWS[list].add}</button></fieldset>`;
  const spellName = id => Catalog.spells.find(s => s.id === id)?.name || id || '';
  const classOptions = () =>
    Object.values(ClassData.classes)
      .map(c => [c.id, c.name + (c.homebrew ? ' (homebrew)' : '')])
      .sort((a, b) => a[1].localeCompare(b[1], 'es'));

  function classForm(d) {
    const officialCasters = Object.values(ClassData.classes)
      .filter(c => c.caster && !c.homebrew)
      .map(c => [c.id, 'Lista de ' + c.name]);
    return `${field('Nombre', input('name', d.name, 'maxlength="80" required'))}
      ${field('Descripción breve', area('summary', d.summary, 2, 2000))}
      <div class="form-grid">${field(
        'Dado de golpe',
        select(
          'die',
          [6, 8, 10, 12].map(n => [n, 'd' + n]),
          d.die || 8,
        ),
      )}${field('Nivel en que elige subclase', select('subclassLevel', levels, d.subclassLevel || 3))}${field('Nombre de las subclases <span class="muted">(opcional)</span>', input('subclassTitle', d.subclassTitle, 'maxlength="60" placeholder="Juramento, Círculo, Tradición…"'))}</div>
      <fieldset><legend>Tiradas de salvación (elegí dos)</legend>${checks(
        'saves',
        H.ABILITIES.map(k => [k, H.ABILITY_ES[k]]),
        d.saves || [],
      )}</fieldset>
      <fieldset><legend>Habilidades</legend>${field('Cuántas elige', input('skillCount', d.skills?.count ?? 2, 'type="number" min="0" max="6"'))}<p class="small muted">De cuáles (sin marcar ninguna: cualquiera).</p>${checks(
        'skills',
        H.SKILLS.map(k => [k, SKILL_ES[k]]),
        d.skills?.from?.length === H.SKILLS.length ? [] : d.skills?.from || [],
      )}</fieldset>
      <fieldset><legend>Competencias</legend><p class="small">Armadura</p>${checks(
        'armor',
        H.ARMOR.map(k => [k, ARMOR_ES[k]]),
        d.armor || [],
      )}<p class="small">Armas</p>${checks(
        'weapons',
        H.WEAPONS.map(k => [k, WEAPON_ES[k]]),
        d.weapons || [],
      )}${field('Otras armas', input('weaponsOther', d.weaponsOther, 'maxlength="300" placeholder="Látigos, cimitarras…"'))}${field('Herramientas', input('tools', d.tools, 'maxlength="300"'))}</fieldset>
      <fieldset><legend>Conjuros</legend><div class="form-grid">${field(
        'Lanzamiento',
        select(
          'caster',
          Object.entries(H.CASTERS).map(([k, v]) => [k, v.label]),
          d.caster || '',
        ),
      )}${field('Característica', select('ability', [['', '—'], ...H.ABILITIES.map(k => [k, H.ABILITY_ES[k]])], d.ability || ''))}${field('Qué conjuros puede aprender', select('spellList', [['own', 'Solo los homebrew que marquen esta clase'], ...officialCasters], d.spellList || 'own'))}${field(
        'Cómo los elige',
        select(
          'progression',
          [
            ['prepared', 'Prepara cada día (como el clérigo o el paladín)'],
            ['known', 'Conoce una cantidad fija (como el hechicero o el explorador)'],
          ],
          d.progression || 'prepared',
        ),
      )}</div><p class="small muted">Los trucos y conjuros por nivel siguen la tabla de la clase oficial equivalente. La magia de pacto y el tercio de lanzador siempre conocen una cantidad fija.</p></fieldset>
      <fieldset><legend>Golpe sin armas</legend>${checks('unarmedFinesse', [['1', 'Puede usar Destreza en vez de Fuerza (como el monje)']], d.unarmedFinesse ? ['1'] : [])}</fieldset>
      ${levelBlocks(d)}`;
  }
  function subclassForm(d) {
    return `<div class="form-grid">${field('Clase', select('classId', classOptions(), d.classId || 'fighter'))}${field('Nombre', input('name', d.name, 'maxlength="80" required'))}</div>
      ${field('Descripción breve', area('summary', d.summary, 2, 2000))}
      <fieldset><legend>Golpe sin armas</legend>${checks('unarmedFinesse', [['1', 'Puede usar Destreza en vez de Fuerza (como el monje)']], d.unarmedFinesse ? ['1'] : [])}</fieldset>
      ${levelBlocks(d)}`;
  }
  function spellForm(d) {
    const roll = d.roll || '';
    return `${field('Nombre', input('name', d.name, 'maxlength="120" required'))}
      <div class="form-grid">${field('Nivel', select('level', [['0', 'Truco'], ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => [n, 'Nivel ' + n])], d.level ?? 1))}${field(
        'Escuela',
        select(
          'school',
          H.SCHOOLS.map(s => [s, s]),
          d.school || 'Evocación',
        ),
      )}${field(
        'Tiempo de lanzamiento',
        select(
          'time',
          [
            ['Acción', '1 acción'],
            ['Adicional', '1 acción adicional'],
            ['Reacción', '1 reacción'],
            ['Especial', 'Otro (escribilo abajo)'],
          ],
          d.time || 'Acción',
        ),
      )}</div>
      <div class="form-grid">${field('Tiempo, como se lee <span class="muted">(opcional)</span>', input('castingTimeEs', d.castingTimeEs, 'maxlength="80" placeholder="1 minuto, 1 reacción cuando…"'))}${field('Alcance', input('range', d.range || '60 pies', 'maxlength="80" required'))}${field('Duración', input('duration', d.duration || 'Instantáneo', 'maxlength="80" required'))}</div>
      <fieldset><legend>Componentes</legend>${checks(
        'components',
        [
          ['V', 'Verbal'],
          ['S', 'Somático'],
          ['M', 'Material'],
        ],
        d.components || ['V', 'S'],
      )}${field('Materiales', input('material', d.material, 'maxlength="300"'))}${checks(
        'flags',
        [
          ['concentration', 'Concentración'],
          ['ritual', 'Ritual'],
        ],
        [d.concentration && 'concentration', d.ritual && 'ritual'].filter(Boolean),
      )}</fieldset>
      <fieldset><legend>Clases que lo pueden aprender</legend>${checks('classes', classOptions(), d.classes || [])}</fieldset>
      ${field('Descripción', area('text', d.text, 6, 8000))}
      ${field('A niveles superiores <span class="muted">(opcional)</span>', area('higher', d.higher, 2, 2000))}
      <fieldset><legend>Tirada en combate <span class="muted">(opcional)</span></legend><p class="small muted">Si la completás, la ficha ofrece la tirada al lanzarlo.</p><div class="form-grid">${field(
        'Resolución',
        select(
          'roll',
          [
            ['', 'Sin tirada'],
            ['melee', 'Ataque de conjuro cuerpo a cuerpo'],
            ['ranged', 'Ataque de conjuro a distancia'],
            ['save', 'Tirada de salvación'],
            ['heal', 'Curación'],
          ],
          roll,
        ),
      )}${field('Salvación de', select('save', [['', '—'], ...H.ABILITIES.map(k => [k, H.ABILITY_ES[k]])], d.save || ''))}${field('Dados', input('damage', d.damage, 'maxlength="20" placeholder="3d6"'))}${field('Tipo de daño', select('damageType', [['', '—'], ...H.DAMAGE.map(x => [x, x])], d.damageType || ''))}${field('Aumento <span class="muted">(por nivel de espacio; en trucos, a los niveles 5, 11 y 17)</span>', input('scale', d.scale, 'maxlength="20" placeholder="1d6"'))}</div></fieldset>`;
  }
  function creatureForm(d) {
    const ab = d.ab || [10, 10, 10, 10, 10, 10];
    const crs = Object.keys(H.CR_XP)
      .map(Number)
      .sort((a, b) => a - b)
      .map(c => [c, `VD ${crText(c)} (${H.CR_XP[c]} PX)`]);
    return `${field('Nombre', input('name', d.name, 'maxlength="120" required'))}
      <div class="form-grid">${field(
        'Tamaño',
        select(
          'size',
          H.SIZES.map(s => [s, s]),
          d.size || 'Mediano',
        ),
      )}${field('Tipo', input('type', d.type || 'humanoide', 'maxlength="60" list="hb-types" required'))}${field('Alineamiento', input('align', d.align, 'maxlength="60" placeholder="neutral"'))}</div>
      <div class="form-grid">${field('CA', input('ac', d.ac ?? 12, 'type="number" min="1" max="40" required'))}${field('Puntos de golpe', input('hp', d.hp ?? 10, 'type="number" min="1" max="2000" required'))}${field('Dados de golpe', input('hd', d.hd, 'maxlength="20" placeholder="3d8+3"'))}${field('Valor de desafío', select('cr', crs, d.cr ?? 1))}</div>
      ${field('Velocidad', input('speed', d.speed || '30 pies', 'maxlength="120"'))}
      <fieldset><legend>Características</legend><div class="hb-abilities">${H.ABILITIES.map((k, i) => field(H.ABILITY_ES[k].slice(0, 3).toUpperCase(), input('ab' + i, ab[i], 'type="number" min="1" max="30" required'))).join('')}</div></fieldset>
      <div class="form-grid">${field('Salvaciones', input('saves', d.saves, 'maxlength="200" placeholder="Des +4, Sab +2"'))}${field('Habilidades', input('skills', d.skills, 'maxlength="300" placeholder="Percepción +4, Sigilo +5"'))}</div>
      <div class="form-grid">${field('Vulnerabilidades', input('vuln', d.vuln, 'maxlength="200"'))}${field('Resistencias', input('res', d.res, 'maxlength="300"'))}${field('Inmunidades', input('imm', d.imm, 'maxlength="300"'))}${field('Inmunidades a estados', input('cimm', d.cimm, 'maxlength="300"'))}</div>
      <div class="form-grid">${field('Sentidos', input('senses', d.senses, 'maxlength="200" placeholder="Visión en la oscuridad 60 pies, Percepción pasiva 12"'))}${field('Idiomas', input('lang', d.lang, 'maxlength="200"'))}</div>
      ${rowsBlock(
        'traits',
        'Rasgos',
        (d.traits || []).map(t => (Array.isArray(t) ? { n: t[0], d: t[1] } : t)),
      )}
      ${rowsBlock('actions', 'Acciones', d.actions || [], 'Con bonificador y daño, la pantalla del DM tira el ataque en combate.')}
      ${rowsBlock('bonus', 'Acciones adicionales', d.bonus || [])}
      ${rowsBlock('reactions', 'Reacciones', d.reactions || [])}
      ${rowsBlock('legendary', 'Acciones legendarias', d.legendary || [])}`;
  }
  // Habilidades con los ids de la ficha (las dotes usan los mismos que Rules.skills).
  const FEAT_SKILLS = [
    ['acrobatics', 'Acrobacias'],
    ['athletics', 'Atletismo'],
    ['arcana', 'Conocimiento arcano'],
    ['deception', 'Engaño'],
    ['history', 'Historia'],
    ['performance', 'Interpretación'],
    ['intimidation', 'Intimidación'],
    ['investigation', 'Investigación'],
    ['sleight', 'Juego de manos'],
    ['medicine', 'Medicina'],
    ['nature', 'Naturaleza'],
    ['perception', 'Percepción'],
    ['insight', 'Perspicacia'],
    ['persuasion', 'Persuasión'],
    ['religion', 'Religión'],
    ['stealth', 'Sigilo'],
    ['survival', 'Supervivencia'],
    ['animal', 'Trato con animales'],
  ];
  const RESIST_ES = [
    ['acid', 'ácido'],
    ['bludgeoning', 'contundente'],
    ['cold', 'frío'],
    ['fire', 'fuego'],
    ['force', 'fuerza'],
    ['lightning', 'relámpago'],
    ['necrotic', 'necrótico'],
    ['piercing', 'perforante'],
    ['poison', 'veneno'],
    ['psychic', 'psíquico'],
    ['radiant', 'radiante'],
    ['slashing', 'cortante'],
    ['thunder', 'trueno'],
  ];
  ROWS.featSpells = {
    add: 'Agregar conjuro',
    fields: r =>
      `<div class="form-grid hb-row-head">${field('Conjuro', `<input name="spell" list="hb-spells" value="${esc(spellName(r.spell))}" maxlength="120" />`)}${field(
        'Cómo lo tiene',
        select(
          'mode',
          [
            ['known', 'Lo conoce (truco o siempre disponible)'],
            ['daily', 'Una vez por descanso largo sin espacio'],
          ],
          r.mode || 'known',
        ),
      )}</div>`,
  };
  function featForm(d) {
    const abil = H.ABILITIES.map(k => [k, H.ABILITY_ES[k]]);
    return `${field('Nombre', input('name', d.name, 'maxlength="100" required'))}
      <div class="form-grid">${field('Requisito <span class="muted">(opcional, como se lee)</span>', input('prerequisite', d.prerequisite, 'maxlength="200" placeholder="Fuerza 13 o más, nivel 4…"'))}${checks('repeatable', [['1', 'Se puede elegir más de una vez']], d.repeatable ? ['1'] : [])}</div>
      ${field('Descripción', area('text', d.text, 5, 6000))}
      <fieldset><legend>Lo que la ficha aplica sola</legend>
        <div class="form-grid">${field('+1 fijo a', select('abilityFixed', [['', '—'], ...abil], d.abilityFixed || ''))}${field('PG máximos extra por nivel', input('hp', d.hp || 0, 'type="number" min="0" max="5"'))}${field('Iniciativa', input('init', d.init || 0, 'type="number" min="0" max="10"'))}${field('Velocidad (pies)', input('speed', d.speed || 0, 'type="number" min="0" max="30" step="5"'))}${field('Percepción e Investigación pasivas', input('passive', d.passive || 0, 'type="number" min="0" max="10"'))}</div>
        <p class="small">O +1 a elección entre <span class="muted">(si marcás alguna, reemplaza al +1 fijo)</span></p>${checks('abilityChoice', abil, d.abilityChoice || [])}
        ${checks('saveProf', [['1', 'Competencia en la salvación de la característica elegida (como Resiliente)']], d.saveProf ? ['1'] : [])}
        ${checks('concentration', [['1', 'Ventaja en salvaciones de concentración']], d.concentration ? ['1'] : [])}
        <p class="small">Competencia con armadura</p>${checks(
          'armor',
          H.ARMOR.map(k => [k, ARMOR_ES[k]]),
          d.armor || [],
        )}
        <p class="small">Resistencia a daño</p>${checks('resist', RESIST_ES, d.resist || [])}
      </fieldset>
      <fieldset><legend>Habilidades</legend><p class="small">Competencias fijas</p>${checks('skillsFixed', FEAT_SKILLS, d.skillsFixed || [])}<div class="form-grid">${field('O elegir cuántas', input('skillsChoose', d.skillsChoose || 0, 'type="number" min="0" max="6"'))}${field('Pericias a elegir', input('expertise', d.expertise || 0, 'type="number" min="0" max="2"'))}</div><p class="small muted">Para «elegir», marcá abajo de cuáles (sin marcar: cualquiera).</p>${checks('skillsFrom', FEAT_SKILLS, d.skillsFrom || [])}</fieldset>
      <fieldset><legend>Recurso con usos <span class="muted">(opcional)</span></legend><div class="form-grid">${field('Nombre', input('resName', d.resource?.name, 'maxlength="80" placeholder="Suerte"'))}${field('Usos', select('resUses', [['prof', 'Bono de competencia'], ...[1, 2, 3, 4, 5].map(n => [n, String(n)])], d.resource?.uses ?? 1))}${field(
        'Se recupera con',
        select(
          'resReset',
          [
            ['long', 'Descanso largo'],
            ['short', 'Descanso corto'],
          ],
          d.resource?.reset || 'long',
        ),
      )}</div>${field('Qué hace', input('resText', d.resource?.text, 'maxlength="600"'))}</fieldset>
      ${rowsBlock('featSpells', 'Conjuros que da <span class="muted">(opcional)</span>', d.spells || [])}
      ${field(
        'Característica para esos conjuros',
        select(
          'spellAbility',
          [
            ['int', 'Inteligencia'],
            ['wis', 'Sabiduría'],
            ['cha', 'Carisma'],
          ],
          d.spellAbility || 'int',
        ),
      )}`;
  }
  const FORMS = { class: classForm, subclass: subclassForm, spell: spellForm, feat: featForm, creature: creatureForm };

  function open(kind, data = {}, { bookId, copy = false } = {}) {
    const books = mine();
    if (!books.length) return say('Creá una colección primero.', 'error');
    const entry = data.id ? H.entry(data.id) : null;
    editing = { kind, id: copy ? '' : data.id || '', bookId: bookId || entry?.bookId || books[0].id };
    const d = copy ? { ...data, id: '', name: data.name + ' (copia)' } : data;
    $('homebrew-editor-title').textContent =
      `${editing.id ? 'Editar' : 'Nueva'} ${H.LABEL[kind].toLowerCase()}`.replace(/^Nueva (conjuro)/, 'Nuevo $1');
    $('homebrew-editor-body').innerHTML = `${
      books.length > 1
        ? field(
            'Colección',
            select(
              'bookId',
              books.map(b => [b.id, b.title]),
              editing.bookId,
            ),
          )
        : ''
    }${FORMS[kind](d)}
      <datalist id="hb-spells">${Catalog.spells
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name, 'es'))
        .map(s => `<option value="${esc(s.name)}"></option>`)
        .join('')}</datalist>
      <datalist id="hb-types">${['aberración', 'bestia', 'celestial', 'constructo', 'dragón', 'elemental', 'feérico', 'infernal', 'gigante', 'humanoide', 'monstruosidad', 'cieno', 'planta', 'muerto viviente'].map(t => `<option value="${t}"></option>`).join('')}</datalist>
      <p class="small hb-error" id="homebrew-editor-error" role="alert"></p>`;
    UIDialog.open($('homebrew-editor'));
    $('homebrew-editor-body').querySelector('input[name="name"]')?.focus();
  }

  // Lee el formulario y arma el objeto que valida homebrew.js.
  function read(kind) {
    const form = $('homebrew-editor-form');
    const all = name => [...form.querySelectorAll(`[name="${name}"]:checked`)].map(x => x.value);
    const val = name => {
      // Solo los campos que no están dentro de una fila repetida.
      const el = [...form.querySelectorAll(`[name="${name}"]`)].find(x => !x.closest('.hb-row'));
      return el ? el.value : '';
    };
    // Las filas dentro de un nivel toman el nivel del bloque que las contiene.
    const list = name =>
      [...form.querySelectorAll(`.hb-row[data-list="${name}"]`)].map(r => ({
        ...(r.closest('.hb-level') ? { level: Number(r.closest('.hb-level').dataset.level) } : {}),
        ...Object.fromEntries([...r.querySelectorAll('[name]')].map(i => [i.name, i.value])),
      }));
    const byName = new Map(Catalog.spells.map(s => [s.name.toLowerCase(), s.id]));
    const levelMechanics = () => ({
      features: list('features'),
      unarmed: list('unarmed'),
      unarmedFinesse: all('unarmedFinesse').includes('1'),
      slots: list('slots').map(r => ({ ...r, slot: Number(r.slot), count: Number(r.count) })),
      prepared: list('prepared')
        .filter(p => String(p.spell).trim())
        .map(p => {
          const id = byName.get(String(p.spell).trim().toLowerCase());
          if (!id) throw Error(`Nivel ${p.level}: no encontré el conjuro «${p.spell}». Elegilo de la lista.`);
          return { level: p.level, spell: id };
        }),
    });
    const d = { id: editing.id };
    if (kind === 'class')
      Object.assign(d, {
        name: val('name'),
        summary: val('summary'),
        die: Number(val('die')),
        subclassLevel: Number(val('subclassLevel')),
        subclassTitle: val('subclassTitle'),
        saves: all('saves'),
        skills: { count: Number(val('skillCount')), from: all('skills') },
        armor: all('armor'),
        weapons: all('weapons'),
        weaponsOther: val('weaponsOther'),
        tools: val('tools'),
        caster: val('caster'),
        ability: val('ability'),
        spellList: val('spellList'),
        progression: val('progression'),
        ...levelMechanics(),
      });
    if (kind === 'subclass')
      Object.assign(d, {
        classId: val('classId'),
        name: val('name'),
        summary: val('summary'),
        ...levelMechanics(),
      });
    if (kind === 'spell') {
      const flags = all('flags');
      Object.assign(d, {
        name: val('name'),
        level: Number(val('level')),
        school: val('school'),
        time: val('time'),
        castingTimeEs: val('castingTimeEs'),
        range: val('range'),
        duration: val('duration'),
        components: all('components'),
        material: val('material'),
        concentration: flags.includes('concentration'),
        ritual: flags.includes('ritual'),
        classes: all('classes'),
        text: val('text'),
        higher: val('higher'),
        roll: val('roll'),
        save: val('save'),
        damage: val('damage'),
        damageType: val('damageType'),
        scale: val('scale'),
      });
    }
    if (kind === 'feat')
      Object.assign(d, {
        name: val('name'),
        prerequisite: val('prerequisite'),
        repeatable: all('repeatable').includes('1'),
        text: val('text'),
        abilityFixed: val('abilityFixed'),
        abilityChoice: all('abilityChoice'),
        saveProf: all('saveProf').includes('1'),
        concentration: all('concentration').includes('1'),
        hp: Number(val('hp')),
        init: Number(val('init')),
        speed: Number(val('speed')),
        passive: Number(val('passive')),
        armor: all('armor'),
        resist: all('resist'),
        skillsFixed: all('skillsFixed'),
        skillsChoose: Number(val('skillsChoose')),
        skillsFrom: all('skillsFrom'),
        expertise: Number(val('expertise')),
        resource: val('resName')
          ? {
              name: val('resName'),
              uses: val('resUses') === 'prof' ? 'prof' : Number(val('resUses')),
              reset: val('resReset'),
              text: val('resText'),
            }
          : null,
        spells: list('featSpells')
          .filter(r => String(r.spell).trim())
          .map(r => {
            const id = byName.get(String(r.spell).trim().toLowerCase());
            if (!id) throw Error(`No encontré el conjuro «${r.spell}». Elegilo de la lista.`);
            return { spell: id, mode: r.mode };
          }),
        spellAbility: val('spellAbility'),
      });
    if (kind === 'creature') {
      const acts = name =>
        list(name).map(a => ({
          n: a.n,
          d: a.d,
          atk: a.atk === '' ? undefined : Number(a.atk),
          dmg: a.dmg,
          type: a.type,
        }));
      Object.assign(d, {
        name: val('name'),
        size: val('size'),
        type: val('type'),
        align: val('align'),
        ac: Number(val('ac')),
        hp: Number(val('hp')),
        hd: val('hd'),
        cr: Number(val('cr')),
        speed: val('speed'),
        ab: [0, 1, 2, 3, 4, 5].map(i => Number(val('ab' + i))),
        saves: val('saves'),
        skills: val('skills'),
        vuln: val('vuln'),
        res: val('res'),
        imm: val('imm'),
        cimm: val('cimm'),
        senses: val('senses'),
        lang: val('lang'),
        traits: list('traits').map(t => ({ n: t.n, d: t.d })),
        actions: acts('actions'),
        bonus: acts('bonus'),
        reactions: acts('reactions'),
        legendary: acts('legendary'),
      });
    }
    return { data: d, bookId: val('bookId') || editing.bookId };
  }

  async function submit(e) {
    e.preventDefault();
    if (busy || !editing) return;
    const err = $('homebrew-editor-error');
    err.textContent = '';
    let out;
    try {
      out = read(editing.kind);
      H.clean(editing.kind, out.data); // valida antes de enviar: el mensaje queda en el formulario
    } catch (x) {
      err.textContent = x.message;
      return;
    }
    busy = true;
    const btn = $('homebrew-editor-save');
    btn.disabled = true;
    btn.textContent = 'Guardando…';
    try {
      const saved = await H.save(out.bookId, editing.kind, out.data);
      $('homebrew-editor').close();
      say(`«${saved.name}» quedó guardado en tu homebrew.`);
      document.dispatchEvent(new CustomEvent('homebrew-saved', { detail: { kind: editing.kind, id: saved.id } }));
    } catch (x) {
      err.textContent = x.message;
    } finally {
      busy = false;
      btn.disabled = false;
      btn.textContent = 'Guardar';
    }
  }

  // ---------- Acciones del panel y del detalle ----------
  function download(name, content) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    a.download = name;
    document.body.append(a);
    a.click();
    setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1000);
  }
  const slug = s =>
    String(s)
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'homebrew';
  async function run(fn, done) {
    if (busy) return;
    busy = true;
    try {
      await fn();
      if (done) say(done);
    } catch (x) {
      say(x.message, 'error');
    } finally {
      busy = false;
      panel();
      if (done) {
        const el = $('homebrew-status');
        if (el) el.textContent = done;
      }
    }
  }
  async function act(el) {
    const what = el.dataset.hb,
      id = el.dataset.id;
    if (what === 'new') return open(el.dataset.kind);
    if (what === 'new-book') {
      const title = prompt('Nombre de la colección', mine().length ? 'Homebrew ' + (mine().length + 1) : 'Mi homebrew');
      if (title === null) return;
      return run(() => H.createBook(title), 'Colección creada.');
    }
    if (what === 'rename') {
      const b = H.book(id);
      const title = prompt('Nuevo nombre de la colección', b?.title || '');
      if (title === null) return;
      return run(() => H.updateBook(id, { title }), 'Nombre cambiado.');
    }
    if (what === 'delete-book') {
      const b = H.book(id);
      const n = H.state.entries.filter(e => e.bookId === id).length;
      if (
        !confirm(
          `¿Eliminar «${b?.title}» y sus ${n} entradas? No se puede deshacer. Exportala antes si querés una copia.`,
        )
      )
        return;
      return run(() => H.deleteBook(id), 'Colección eliminada.');
    }
    if (what === 'export') {
      const b = H.book(id);
      download(slug(b.title) + '.json', H.exportBook(id));
      return say('Archivo descargado.');
    }
    if (what === 'row-add') {
      const box = el.closest('.hb-rows').querySelector('.hb-row-list');
      box.insertAdjacentHTML('beforeend', row(el.dataset.list));
      box.lastElementChild.querySelector('input, textarea')?.focus();
      return;
    }
    if (what === 'level-add') {
      const det = el.closest('.hb-level');
      const box = det.querySelector('.hb-row-list');
      box.insertAdjacentHTML('beforeend', levelRow(el.dataset.list));
      box.lastElementChild.querySelector('input, textarea, select')?.focus();
      return refreshSummary(det);
    }
    if (what === 'levels-open' || what === 'levels-close')
      return el
        .closest('.hb-levels')
        .querySelectorAll('.hb-level')
        .forEach(x => (x.open = what === 'levels-open'));
    if (what === 'row-remove') {
      const det = el.closest('.hb-level');
      el.closest('.hb-row').remove();
      if (det) refreshSummary(det);
      return;
    }
    const entry = H.entry(id);
    if (!entry) return;
    if (what === 'edit') return ($('compendium-detail')?.close(), open(entry.kind, entry.data));
    if (what === 'copy') return ($('compendium-detail')?.close(), open(entry.kind, entry.data, { copy: true }));
    if (what === 'delete') {
      const deps = entry.kind === 'class' ? H.dependents(id) : [];
      const warn = deps.length
        ? `\n\nTambién la usan: ${deps.map(d => d.data.name).join(', ')}. Esas entradas quedan guardadas pero no se muestran sin la clase.`
        : '';
      if (!confirm(`¿Eliminar «${entry.data.name}»? No se puede deshacer.${warn}`)) return;
      $('compendium-detail')?.close();
      return run(() => H.remove(entry.bookId, entry.kind, id), `«${entry.data.name}» eliminado.`);
    }
  }
  async function importFile(input) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 3e6) return say('El archivo pesa más de 3 MB.', 'error');
    let parsed;
    try {
      parsed = H.parseFile(await file.text());
    } catch (x) {
      return say(x.message, 'error');
    }
    if (!parsed.entries.length) return say('El archivo no tiene entradas válidas.', 'error');
    run(
      async () => {
        const book = mine().find(b => b.title === parsed.title) || (await H.createBook(parsed.title));
        await H.importInto(book.id, parsed.entries, (n, total) => say(`Importando ${n} de ${total}…`));
      },
      `Importadas ${parsed.entries.length} entradas en «${parsed.title}».${parsed.skipped.length ? ` ${parsed.skipped.length} no se pudieron leer: ${parsed.skipped.slice(0, 3).join('; ')}` : ''}`,
    );
  }
  // Botones del detalle de una entrada homebrew (solo si es tuya).
  function detailActions(x) {
    if (!x.homebrew) return '';
    const { book } = x.homebrew;
    const owner = book?.mine;
    const note = owner
      ? book?.shared
        ? 'Colección compartida con ' + tableName(book.shared) + '.'
        : ''
      : 'Compartido por otra persona de tu mesa.';
    return `${note ? `<p class="small muted">${esc(note)}</p>` : ''}${
      owner
        ? `<div class="actions section-space"><button type="button" class="button" data-hb="edit" data-id="${x.id}">Editar</button><button type="button" class="button secondary" data-hb="copy" data-id="${x.id}">Duplicar</button><button type="button" class="button secondary danger-text" data-hb="delete" data-id="${x.id}">Eliminar</button></div>`
        : ''
    }`;
  }

  function init() {
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-hb]');
      if (!el || el.tagName === 'SELECT' || el.type === 'file') return;
      act(el);
    });
    document.addEventListener('change', e => {
      const el = e.target;
      if (el.dataset?.hb === 'share') {
        const to = el.value || null;
        run(
          () => H.updateBook(el.dataset.id, { shared: to }),
          to ? `Compartida con ${tableName(to)}.` : 'Ya no se comparte.',
        );
      }
      if (el.dataset?.hb === 'import') importFile(el);
    });
    $('homebrew-editor-form').addEventListener('submit', submit);
    $('homebrew-editor-form').addEventListener('input', e => {
      const det = e.target.closest('.hb-level');
      if (det) refreshSummary(det);
    });
    $('homebrew-editor-cancel').addEventListener('click', () => $('homebrew-editor').close());
    addEventListener('homebrew-change', panel);
    panel();
    if (signedIn()) Promise.all([H.load(), H.tables()]).then(panel, () => panel());
    else H.state.loaded = true;
  }
  return { init, panel, open, detailActions };
})();
