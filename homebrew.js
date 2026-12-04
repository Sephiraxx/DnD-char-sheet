/* Homebrew: clases, subclases, conjuros y criaturas propias.
   Se guardan en la cuenta, en colecciones (libros de la biblioteca marcados como homebrew, migración 015),
   y una colección se puede compartir con una mesa: sus jugadores ven las clases, subclases y conjuros
   (las criaturas quedan solo para quien las creó, como en la biblioteca).
   Este archivo valida los datos, los suma al catálogo de la página (ClassData, Catalog, MonsterData) y
   guarda una copia local para que estén disponibles al abrir, antes de que conteste el servidor. */
(function (root) {
  'use strict';
  const Spells = root.BoardSpells || (typeof module !== 'undefined' ? require('./board-spells.js') : null);
  const CACHE = 'dnd-homebrew-cache-v1';
  // Tipo de la interfaz → tipo en library_entries.
  const DB_KIND = { class: 'class', subclass: 'subclass', spell: 'spell', feat: 'feat', creature: 'monster' };
  const UI_KIND = { class: 'class', subclass: 'subclass', spell: 'spell', feat: 'feat', monster: 'creature' };
  const KINDS = Object.keys(DB_KIND);
  const LABEL = { class: 'Clase', subclass: 'Subclase', spell: 'Conjuro', feat: 'Dote', creature: 'Criatura' };
  const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const ABILITY_ES = {
    str: 'Fuerza',
    dex: 'Destreza',
    con: 'Constitución',
    int: 'Inteligencia',
    wis: 'Sabiduría',
    cha: 'Carisma',
  };
  const SKILLS = [
    'acrobatics',
    'animal handling',
    'arcana',
    'athletics',
    'deception',
    'history',
    'insight',
    'intimidation',
    'investigation',
    'medicine',
    'nature',
    'perception',
    'performance',
    'persuasion',
    'religion',
    'sleight of hand',
    'stealth',
    'survival',
  ];
  const ARMOR = ['light', 'medium', 'heavy', 'shield'];
  const WEAPONS = ['simple', 'martial'];
  // Cómo lanza conjuros una clase homebrew: copia la progresión de una clase oficial.
  const CASTERS = {
    '': { label: 'No lanza conjuros' },
    full: { label: 'Completo (como el mago o el clérigo)' },
    '1/2': { label: 'Medio (como el paladín o el explorador)' },
    '1/3': { label: 'Un tercio (como el caballero arcano)' },
    pact: { label: 'Magia de pacto (como el brujo)' },
  };
  const SCHOOLS = [
    'Abjuración',
    'Adivinación',
    'Conjuración',
    'Encantamiento',
    'Evocación',
    'Ilusión',
    'Nigromancia',
    'Transmutación',
  ];
  const TIMES = ['Acción', 'Adicional', 'Reacción', 'Especial'];
  const SIZES = ['Diminuto', 'Pequeño', 'Mediano', 'Grande', 'Enorme', 'Gargantuesco'];
  const CR_XP = {
    0: 10,
    0.125: 25,
    0.25: 50,
    0.5: 100,
    1: 200,
    2: 450,
    3: 700,
    4: 1100,
    5: 1800,
    6: 2300,
    7: 2900,
    8: 3900,
    9: 5000,
    10: 5900,
    11: 7200,
    12: 8400,
    13: 10000,
    14: 11500,
    15: 13000,
    16: 15000,
    17: 18000,
    18: 20000,
    19: 22000,
    20: 25000,
    21: 33000,
    22: 41000,
    23: 50000,
    24: 62000,
    25: 75000,
    26: 90000,
    27: 105000,
    28: 120000,
    29: 135000,
    30: 155000,
  };
  const DAMAGE = [
    'ácido',
    'contundente',
    'cortante',
    'frío',
    'fuego',
    'fuerza',
    'necrótico',
    'perforante',
    'psíquico',
    'radiante',
    'relámpago',
    'trueno',
    'veneno',
  ];

  // ---------- Validación ----------
  // Todo lo que entra (del formulario, de un archivo o de la mesa) pasa por acá: tipos, largos y listas
  // conocidas. Lo que no cumple se rechaza con un mensaje que dice qué revisar.
  const bad = msg => {
    throw Error(msg);
  };
  const text = (v, max, label, { empty = true } = {}) => {
    const s = String(v ?? '').trim();
    if (!empty && !s) bad(`Completá ${label}.`);
    if (s.length > max) bad(`${label[0].toUpperCase() + label.slice(1)}: hasta ${max} caracteres.`);
    return s;
  };
  const int = (v, min, max, label) => {
    const n = Number(v);
    if (!Number.isInteger(n) || n < min || n > max) bad(`${label}: un número entero de ${min} a ${max}.`);
    return n;
  };
  const oneOf = (v, list, label) => (list.includes(v) ? v : bad(`Elegí ${label}.`));
  const subset = (v, list) => [...new Set((Array.isArray(v) ? v : []).filter(x => list.includes(x)))];
  const rows = (v, max, label, each) => {
    const a = Array.isArray(v) ? v : [];
    if (a.length > max) bad(`${label}: hasta ${max}.`);
    return a.map(each).filter(Boolean);
  };
  const DICE = /^\d{1,2}d(4|6|8|10|12|20)( ?[+-] ?\d{1,3})?$/;
  const dice = (v, label) => {
    const s = text(v, 20, label).replace(/\s+/g, '');
    if (s && !DICE.test(s)) bad(`${label}: escribí dados como 2d6 o 1d8+3.`);
    return s;
  };
  // Prefijo por tipo: un id de clase nunca se confunde con uno de criatura.
  const PREFIX = { class: 'cl', subclass: 'sc', spell: 'sp', feat: 'ft', creature: 'cr' };
  const isId = (id, kind) =>
    /^hb-(cl|sc|sp|ft|cr)-[a-z0-9]{6,20}$/.test(String(id || '')) && (!kind || id.slice(3, 5) === PREFIX[kind]);
  const newId = kind =>
    'hb-' +
    PREFIX[kind] +
    '-' +
    (root.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 12) ||
      Math.random().toString(36).slice(2, 14).padEnd(12, '0'));
  const feature = (f, i) => {
    if (!f || (!String(f.name || '').trim() && !String(f.text || '').trim())) return null;
    return {
      level: int(f.level, 1, 20, `Nivel del rasgo ${i + 1}`),
      name: text(f.name, 120, `el nombre del rasgo ${i + 1}`, { empty: false }),
      text: text(f.text, 6000, `la descripción del rasgo ${i + 1}`),
    };
  };
  const byLevel = list => list.sort((a, b) => a.level - b.level);
  // Mecánicas por nivel (clase y subclase): la ficha las aplica sola al llegar a ese nivel.
  const BARE = /^\d{1,2}d(4|6|8|10|12)$/;
  const mechanics = d => ({
    // Daño del golpe sin armas a partir de ese nivel (se usa el mayor alcanzado).
    unarmed: byLevel(
      rows(d.unarmed, 20, 'Daño sin armas', (r, i) => {
        if (!r || !String(r.dice || '').trim()) return null;
        const v = String(r.dice).replace(/\s+/g, '').toLowerCase();
        if (!BARE.test(v)) bad(`Daño sin armas ${i + 1}: escribí dados como 1d6 o 2d8.`);
        return { level: int(r.level, 1, 20, `Nivel del daño sin armas ${i + 1}`), dice: v };
      }),
    ),
    unarmedFinesse: Boolean(d.unarmedFinesse),
    // Conjuros siempre preparados por nivel de clase.
    prepared: byLevel(
      rows(d.prepared, 40, 'Conjuros siempre preparados', (p, i) =>
        p?.spell
          ? { level: int(p.level, 1, 20, `Nivel del conjuro ${i + 1}`), spell: text(p.spell, 80, 'el conjuro') }
          : null,
      ),
    ),
    // Espacios de conjuro adicionales: se suman a los de la tabla desde ese nivel de clase.
    slots: byLevel(
      rows(d.slots, 40, 'Espacios adicionales', (r, i) =>
        r && r.slot !== undefined && r.slot !== ''
          ? {
              level: int(r.level, 1, 20, `Nivel de los espacios ${i + 1}`),
              slot: int(r.slot, 1, 9, `Nivel de espacio ${i + 1}`),
              count: int(r.count ?? 1, 1, 4, `Cantidad de espacios ${i + 1}`),
            }
          : null,
      ),
    ),
  });

  function cleanClass(d) {
    const caster = d.caster && CASTERS[d.caster] ? d.caster : '';
    const ability = caster ? oneOf(d.ability, ABILITIES, 'la característica para lanzar conjuros') : null;
    const saves = subset(d.saves, ABILITIES);
    if (saves.length !== 2) bad('Elegí dos tiradas de salvación.');
    const skills = subset(d.skills?.from, SKILLS);
    return {
      id: d.id,
      name: text(d.name, 80, 'el nombre de la clase', { empty: false }),
      summary: text(d.summary, 2000, 'la descripción'),
      die: oneOf(Number(d.die), [6, 8, 10, 12], 'el dado de golpe'),
      saves,
      armor: subset(d.armor, ARMOR),
      weapons: subset(d.weapons, WEAPONS),
      weaponsOther: text(d.weaponsOther, 300, 'las otras armas'),
      tools: text(d.tools, 300, 'las herramientas'),
      skills: { count: int(d.skills?.count ?? 2, 0, 6, 'Habilidades a elegir'), from: skills.length ? skills : SKILLS },
      caster,
      ability,
      // Conjuros que puede aprender: la lista de una clase oficial o solo los homebrew que la marquen.
      spellList: caster ? text(d.spellList, 40, 'la lista de conjuros') || 'own' : '',
      // Prepara cada día (como el clérigo) o conoce una cantidad fija (como el hechicero).
      // El pacto y el tercio de lanzador siempre conocen.
      progression:
        caster && !['pact', '1/3'].includes(caster) && d.progression !== 'known' ? 'prepared' : caster ? 'known' : '',
      subclassLevel: int(d.subclassLevel ?? 3, 1, 20, 'Nivel de la subclase'),
      subclassTitle: text(d.subclassTitle, 60, 'el nombre de las subclases'),
      features: byLevel(rows(d.features, 80, 'Rasgos', feature)),
      ...mechanics(d),
    };
  }
  function cleanSubclass(d) {
    return {
      id: d.id,
      classId: text(d.classId, 60, 'la clase', { empty: false }),
      name: text(d.name, 80, 'el nombre de la subclase', { empty: false }),
      summary: text(d.summary, 2000, 'la descripción'),
      features: byLevel(rows(d.features, 60, 'Rasgos', feature)),
      ...mechanics(d),
    };
  }
  const TARGETS = ['single', 'multi', 'area', 'self'];
  const AREAS = ['circle', 'cone', 'cube', 'line', 'cylinder', 'wall'];
  const rangeText = feet => (feet === 0 ? 'Personal' : feet === 5 ? 'Toque' : `${feet} pies`);
  const spellTarget = d =>
    d.target || (d.area ? 'area' : (d.rangeFeet ?? Spells.rangeFor(d.range)) === 0 ? 'self' : 'single');
  const spellDamage = d => (Array.isArray(d.damage) ? d.damage : d.damage ? [[d.damage, d.damageType]] : []);
  function cleanSpellArea(area) {
    const kind = oneOf(area?.kind, AREAS, 'la forma del área');
    return {
      kind,
      feet: int(area.feet, 5, 300, 'Tamaño del área'),
      width: int(area.width ?? 0, ['line', 'wall'].includes(kind) ? 1 : 0, 60, 'Ancho del área'),
      height: int(area.height ?? 0, kind === 'cylinder' ? 1 : 0, 300, 'Altura del área'),
      self: Boolean(area.self),
    };
  }
  function cleanSpell(d) {
    const level = int(d.level, 0, 9, 'Nivel del conjuro');
    const components = subset(d.components, ['V', 'S', 'M']);
    const roll = oneOf(d.roll ?? '', ['', 'melee', 'ranged', 'save', 'heal'], 'cómo se resuelve el conjuro');
    const save = roll === 'save' ? oneOf(d.save, ABILITIES, 'la característica de la salvación') : '';
    const rangeFeet = d.rangeFeet == null ? undefined : int(d.rangeFeet, 0, 5280, 'Alcance en pies');
    const target = d.target == null ? spellTarget(d) : oneOf(d.target, TARGETS, 'el objetivo del conjuro');
    if (d.area != null && target !== 'area') bad('Elegí un objetivo de área para usar una forma.');
    const area = target === 'area' ? cleanSpellArea(d.area) : undefined;
    const onSave = d.onSave == null ? undefined : oneOf(d.onSave, ['half', 'none'], 'qué pasa si supera la salvación');
    if (onSave && roll !== 'save') bad('Elegí una salvación para definir qué pasa si la supera.');
    const fx = text(d.fx, 80, 'la animación');
    if (fx && !Spells.reusableVisual(fx)) bad('Elegí una animación disponible.');
    const damage = rows(spellDamage(d), roll === 'heal' ? 1 : 3, 'Filas de dados', row => {
      if (!Array.isArray(row)) bad('Revisá los dados y el tipo de daño.');
      const [value, type] = row;
      const formula = dice(value, roll === 'heal' ? 'Curación' : 'Daño');
      if (!formula) return null;
      return [formula, roll === 'heal' || !type ? '' : oneOf(type, DAMAGE, 'el tipo de daño')];
    });
    return {
      id: d.id,
      name: text(d.name, 120, 'el nombre del conjuro', { empty: false }),
      level,
      school: oneOf(d.school, SCHOOLS, 'la escuela'),
      time: oneOf(d.time, TIMES, 'el tiempo de lanzamiento'),
      castingTimeEs: text(d.castingTimeEs, 80, 'el tiempo de lanzamiento'),
      range: rangeFeet === undefined ? text(d.range, 80, 'el alcance', { empty: false }) : rangeText(rangeFeet),
      ...(rangeFeet === undefined ? {} : { rangeFeet }),
      ...(d.target == null ? {} : { target }),
      ...(target === 'multi'
        ? {
            targets: int(d.targets ?? 2, 1, 20, 'Objetivos'),
            targetsPerSlot: int(d.targetsPerSlot ?? 0, 0, 5, 'Objetivos por nivel de espacio'),
          }
        : {}),
      ...(area ? { area } : {}),
      ...(onSave ? { onSave } : {}),
      ...(d.fx == null ? {} : { fx }),
      components,
      material: components.includes('M') ? text(d.material, 300, 'los materiales') : '',
      duration: text(d.duration, 80, 'la duración', { empty: false }),
      concentration: Boolean(d.concentration),
      ritual: Boolean(d.ritual),
      classes: [...new Set((Array.isArray(d.classes) ? d.classes : []).map(String).filter(x => x.length <= 60))].slice(
        0,
        30,
      ),
      text: text(d.text, 8000, 'la descripción', { empty: false }),
      higher: text(d.higher, 2000, 'el texto a niveles superiores'),
      roll,
      save,
      damage,
      // Dados extra por cada nivel de espacio por encima del mínimo (conjuros) o por nivel del lanzador (trucos).
      scale: dice(d.scale, 'Aumento'),
    };
  }
  // Acepta tanto lo que llega del formulario (dmg: «2d6», type) como lo ya guardado (dmg: [[«2d6», tipo]]).
  const flat = a =>
    a && Array.isArray(a.dmg) ? { ...a, dmg: a.dmg[0]?.[0] || '', type: a.type || a.dmg[0]?.[1] || '' } : a;
  const named = (label, max) => (raw, i) => {
    const a = flat(raw);
    return a && (String(a.n || '').trim() || String(a.d || '').trim())
      ? {
          n: text(a.n, 120, `el nombre de ${label} ${i + 1}`, { empty: false }),
          d: text(a.d, 3000, `la descripción de ${label} ${i + 1}`),
          ...(a.atk !== undefined && a.atk !== '' && a.atk !== null
            ? { atk: int(a.atk, -5, 30, `Bonificador de ${label} ${i + 1}`) }
            : {}),
          ...(a.dmg
            ? (() => {
                const v = dice(a.dmg, `Daño de ${label} ${i + 1}`);
                return v ? { dmg: [[v, DAMAGE.includes(a.type) ? a.type : '']] } : {};
              })()
            : {}),
        }
      : null;
  };
  function cleanCreature(d) {
    const cr = Number(d.cr);
    if (!(cr in CR_XP)) bad('Elegí el valor de desafío.');
    const ab = ABILITIES.map((k, i) => int(d.ab?.[i] ?? 10, 1, 30, ABILITY_ES[k]));
    const action = named('la acción', 20);
    return {
      id: d.id,
      name: text(d.name, 120, 'el nombre de la criatura', { empty: false }),
      size: oneOf(d.size, SIZES, 'el tamaño'),
      type: text(d.type, 60, 'el tipo', { empty: false }).toLowerCase(),
      align: text(d.align, 60, 'el alineamiento') || 'sin alineamiento',
      ac: int(d.ac, 1, 40, 'CA'),
      hp: int(d.hp, 1, 2000, 'Puntos de golpe'),
      hd: dice(d.hd, 'Dados de golpe') || '',
      speed: text(d.speed, 120, 'la velocidad') || '30 pies',
      ab,
      saves: text(d.saves, 200, 'las salvaciones'),
      skills: text(d.skills, 300, 'las habilidades'),
      vuln: text(d.vuln, 200, 'las vulnerabilidades'),
      res: text(d.res, 300, 'las resistencias'),
      imm: text(d.imm, 300, 'las inmunidades'),
      cimm: text(d.cimm, 300, 'las inmunidades a estados'),
      senses: text(d.senses, 200, 'los sentidos'),
      lang: text(d.lang, 200, 'los idiomas') || '—',
      cr,
      xp: CR_XP[cr],
      traits: rows(d.traits, 20, 'Rasgos', (t, i) => {
        const pair = Array.isArray(t) ? { n: t[0], d: t[1] } : t;
        const x = named('el rasgo', 20)(pair, i);
        return x ? [x.n, x.d] : null;
      }),
      actions: rows(d.actions, 20, 'Acciones', action),
      bonus: rows(d.bonus, 10, 'Acciones adicionales', named('la acción adicional', 10)),
      reactions: rows(d.reactions, 10, 'Reacciones', named('la reacción', 10)),
      legendary: rows(d.legendary, 10, 'Acciones legendarias', named('la acción legendaria', 10)),
    };
  }
  // Ids de habilidades como los usa la ficha (Rules.skills).
  const SKILL_IDS = [
    'acrobatics',
    'athletics',
    'arcana',
    'deception',
    'history',
    'performance',
    'intimidation',
    'investigation',
    'sleight',
    'medicine',
    'nature',
    'perception',
    'insight',
    'persuasion',
    'religion',
    'stealth',
    'survival',
    'animal',
  ];
  const RESIST = [
    'acid',
    'bludgeoning',
    'cold',
    'fire',
    'force',
    'lightning',
    'necrotic',
    'piercing',
    'poison',
    'psychic',
    'radiant',
    'slashing',
    'thunder',
  ];
  function cleanFeat(d) {
    const abilityChoice = subset(d.abilityChoice, ABILITIES);
    const abilityFixed = ABILITIES.includes(d.abilityFixed) && !abilityChoice.length ? d.abilityFixed : '';
    const resource =
      d.resource && String(d.resource.name || '').trim()
        ? {
            name: text(d.resource.name, 80, 'el nombre del recurso', { empty: false }),
            uses: d.resource.uses === 'prof' ? 'prof' : int(d.resource.uses ?? 1, 1, 10, 'Usos del recurso'),
            reset: d.resource.reset === 'short' ? 'short' : 'long',
            text: text(d.resource.text, 600, 'la descripción del recurso'),
          }
        : null;
    return {
      id: d.id,
      name: text(d.name, 100, 'el nombre de la dote', { empty: false }),
      prerequisite: text(d.prerequisite, 200, 'el requisito'),
      repeatable: Boolean(d.repeatable),
      text: text(d.text, 6000, 'la descripción', { empty: false }),
      // +1 fijo a una característica, o +1 a una a elección entre varias.
      abilityFixed,
      abilityChoice,
      saveProf: Boolean(d.saveProf) && abilityChoice.length > 0,
      hp: int(d.hp ?? 0, 0, 5, 'PG por nivel'),
      init: int(d.init ?? 0, 0, 10, 'Iniciativa'),
      speed: int(d.speed ?? 0, 0, 30, 'Velocidad'),
      passive: int(d.passive ?? 0, 0, 10, 'Pasivas'),
      armor: subset(d.armor, ARMOR),
      resist: subset(d.resist, RESIST),
      concentration: Boolean(d.concentration),
      skillsFixed: subset(d.skillsFixed, SKILL_IDS),
      skillsChoose: int(d.skillsChoose ?? 0, 0, 6, 'Habilidades a elegir'),
      skillsFrom: subset(d.skillsFrom, SKILL_IDS),
      expertise: int(d.expertise ?? 0, 0, 2, 'Pericias'),
      resource,
      // Conjuros que da: conocidos (siempre disponibles) o una vez por descanso largo sin espacio.
      spells: rows(d.spells, 10, 'Conjuros de la dote', (r, i) =>
        r?.spell
          ? { spell: text(r.spell, 80, `el conjuro ${i + 1}`), mode: r.mode === 'daily' ? 'daily' : 'known' }
          : null,
      ),
      spellAbility: ['int', 'wis', 'cha'].includes(d.spellAbility) ? d.spellAbility : 'int',
    };
  }
  const CLEAN = {
    class: cleanClass,
    subclass: cleanSubclass,
    spell: cleanSpell,
    feat: cleanFeat,
    creature: cleanCreature,
  };
  function clean(kind, data) {
    if (!CLEAN[kind]) bad('Tipo de homebrew desconocido.');
    const d = data && typeof data === 'object' ? data : {};
    const out = CLEAN[kind]({ ...d, id: isId(d.id, kind) ? d.id : newId(kind) });
    out.homebrew = true;
    if (JSON.stringify(out).length > 100000) bad('Es demasiado largo para guardarlo: acortá las descripciones.');
    return out;
  }

  // ---------- Al catálogo de la página ----------
  // Forma que usan el resto de los módulos (ClassData, Catalog, MonsterData), sin perder los datos originales.
  const lines = list => list.join('\n');
  // Tablas de trucos y conjuros conocidos copiadas de una clase oficial con el mismo tipo de lanzamiento.
  const TEMPLATE = {
    'full:prepared': 'cleric',
    'full:known': 'sorcerer',
    '1/2:prepared': 'paladin',
    '1/2:known': 'ranger',
    'pact:known': 'warlock',
  };
  function progressionOf(x, target) {
    if (!x.caster) return { prepared: null, cantrips: null, known: null };
    const D = target.ClassData;
    const t =
      x.caster === '1/3'
        ? D?.subclasses.find(s => s.id === 'fighter-eldritch-knight')
        : D?.classes[TEMPLATE[x.caster + ':' + x.progression]];
    return {
      // Fórmula como la de 5etools: la mitad del nivel para los medio lanzadores.
      prepared:
        x.progression === 'prepared' ? `<$level$>${x.caster === '1/2' ? ' / 2' : ''} + <$${x.ability}_mod$>` : null,
      cantrips: t?.cantrips ? [...t.cantrips] : null,
      known: x.progression === 'known' && t?.known ? [...t.known] : null,
    };
  }
  function asClass(x, book, target = root) {
    return {
      id: x.id,
      name: x.name,
      english: '',
      source: 'HB',
      die: x.die,
      saves: x.saves,
      ability: x.ability,
      caster: x.caster || null,
      ...progressionOf(x, target),
      features: x.features.map(f => ({ ...f, source: 'HB', optional: false, children: [], english: '' })),
      choices: [],
      skills: { count: x.skills.count, from: x.skills.from },
      armor: lines(x.armor),
      weapons: lines([...x.weapons, ...(x.weaponsOther ? [x.weaponsOther] : [])]),
      tools: x.tools,
      subclassLevel: x.subclassLevel,
      spells: spellBlocks(x),
      homebrew: { book, data: x },
    };
  }
  // Conjuros siempre preparados con el formato de las subclases oficiales: { prepared: { "3": [ids] } }.
  const spellBlocks = x =>
    x.prepared.length
      ? [{ prepared: x.prepared.reduce((a, p) => ((a[p.level] = [...(a[p.level] || []), p.spell]), a), {}) }]
      : [];
  function asSubclass(x, book) {
    return {
      id: x.id,
      classId: x.classId,
      name: x.name,
      source: 'HB',
      english: '',
      features: x.features.map(f => ({ ...f, source: 'HB', children: [], english: '' })),
      caster: null,
      ability: null,
      cantrips: null,
      known: null,
      choices: [],
      spells: spellBlocks(x),
      homebrew: { book, data: x },
    };
  }
  const SAVE_ES = Object.fromEntries(ABILITIES.map(k => [k, ABILITY_ES[k]]));
  function spellVisual(d) {
    const shape = {
      circle: ['fireball', 'sphere'],
      cone: ['burning-hands', 'cone'],
      cube: ['erupting-earth', 'cube'],
      line: ['lightning-bolt', 'line'],
      cylinder: ['flame-strike', 'column'],
      wall: ['wall-of-ice', 'wall'],
    }[d.area?.kind];
    const resolution = {
      ranged: ['fire-bolt', 'projectile'],
      melee: ['shocking-grasp', 'touch'],
      save: ['sacred-flame', 'strike'],
      heal: ['cure', 'heal'],
    }[d.roll];
    const buff = ['mage-armor', 'buff'];
    const [id, kind] = shape || (spellTarget(d) === 'self' && d.roll !== 'heal' ? buff : resolution) || buff;
    const visuals = Spells.homebrewVisuals();
    return visuals.find(v => v.id === id)?.id || visuals.find(v => v.kind === kind)?.id || visuals[0]?.id;
  }
  function asSpell(x, book) {
    const damage = spellDamage(x);
    const dmg = damage.length && x.roll !== 'heal' ? damage : null;
    const healing = x.roll === 'heal' && damage[0]?.[0];
    const diceInfo = dmg
      ? { dmg, ...(dmg.length > 1 ? { sum: true } : {}), ...(x.scale && x.level ? { up: [x.scale] } : {}) }
      : healing
        ? { heal: [healing, 1], ...(x.scale && x.level ? { up: [x.scale] } : {}) }
        : null;
    if (diceInfo && !x.level && x.scale && dmg) {
      // Truco: el daño sube a los niveles 5, 11 y 17.
      const [n, die] = dmg[0][0].split('d');
      diceInfo.tiers = [1, 2, 3, 4].map(k => `${Number(n) * k}d${die.split(/[+-]/)[0]}`);
    }
    return {
      id: x.id,
      name: x.name,
      english: '',
      level: x.level,
      time: x.time,
      castingTimeEs: x.castingTimeEs || x.time,
      range: x.range,
      rangeFeet: x.rangeFeet,
      area: x.area,
      target: spellTarget(x),
      targets: x.targets,
      targetsPerSlot: x.targetsPerSlot,
      onSave: x.onSave,
      fx: x.fx || spellVisual(x),
      components: x.components.join(', ') || '—',
      materialEs: x.material,
      duration: x.duration,
      concentration: x.concentration,
      ritual: x.ritual,
      school: x.school,
      brief: x.text.slice(0, 300),
      text: x.text,
      higher: x.higher,
      higherLevels: Boolean(x.higher),
      source: 'Homebrew',
      sourceKey: 'HB',
      sources: ['HB'],
      bard: x.classes.includes('bard'),
      optionalBard: false,
      referenceOnly: false,
      classes: x.classes,
      saveAbility: x.save ? [SAVE_ES[x.save]] : [],
      attackKind: x.roll === 'melee' ? ['M'] : x.roll === 'ranged' ? ['R'] : [],
      damageTypes: [...new Set((dmg || []).map(row => row[1]).filter(Boolean))],
      ...(diceInfo ? { dice: diceInfo } : {}),
      homebrew: { book, data: x },
    };
  }
  function asCreature(x, book) {
    return {
      ...x,
      book: book.title,
      sourceKey: 'HB',
      homebrew: { book, data: x },
    };
  }
  // Dote: entra al catálogo de dotes y sus efectos en FeatData (lo que la ficha calcula) y GrantData (conjuros).
  function asFeat(x, book) {
    return {
      id: x.id,
      name: x.name,
      source: 'Homebrew',
      sourceKey: 'HB',
      prerequisite: x.prerequisite,
      repeatable: x.repeatable,
      english: '',
      homebrew: { book, data: x },
    };
  }
  function featEffects(x) {
    const e = { manual: x.text };
    if (x.abilityFixed) e.ability = { fixed: { [x.abilityFixed]: 1 } };
    else if (x.abilityChoice.length) e.ability = { from: [...x.abilityChoice], n: 1 };
    if (x.saveProf) e.save = 'ability';
    for (const k of ['hp', 'init', 'speed', 'passive']) if (x[k]) e[k] = x[k];
    if (x.armor.length) e.armor = [...x.armor];
    if (x.resist.length) e.resist = [...x.resist];
    if (x.concentration) e.concentration = true;
    if (x.skillsFixed.length) e.skills = { fixed: [...x.skillsFixed] };
    else if (x.skillsChoose)
      e.skills = { n: x.skillsChoose, ...(x.skillsFrom.length ? { from: [...x.skillsFrom] } : { any: true }) };
    if (x.expertise) e.expertise = x.expertise;
    if (x.resource) e.res = [x.resource.name, x.resource.uses, x.resource.reset, x.resource.text, 'manual'];
    return e;
  }
  function featGrants(x) {
    if (!x.spells.length) return null;
    const known = x.spells.filter(r => r.mode === 'known').map(r => r.spell),
      daily = x.spells.filter(r => r.mode === 'daily').map(r => r.spell);
    return {
      additionalSpells: [
        {
          name: x.name,
          ability: x.spellAbility,
          ...(known.length ? { known: { _: known } } : {}),
          ...(daily.length ? { innate: { _: { daily: { 1: daily } } } } : {}),
        },
      ],
    };
  }
  const AS = { feat: asFeat, class: asClass, subclass: asSubclass, spell: asSpell, creature: asCreature };

  // Lo registrado la última vez, para poder sacarlo antes de volver a sumar (al editar o borrar).
  let registered = [];
  const defs = new Map(); // id → { kind, data, book }: lo que está disponible ahora
  function unregister(target) {
    const ids = new Set(registered);
    const D = target.ClassData,
      C = target.Catalog;
    if (D) {
      for (const id of ids) {
        if (D.classes[id]?.homebrew) delete D.classes[id];
        if (target.EquipmentData?.classes?.[id]?.homebrew) delete target.EquipmentData.classes[id];
        if (D.spellClasses?.[id]) delete D.spellClasses[id];
      }
      D.subclasses = D.subclasses.filter(s => !ids.has(s.id));
    }
    if (C) C.spells = C.spells.filter(s => !ids.has(s.id));
    if (C?.feats) C.feats = C.feats.filter(f => !ids.has(f.id));
    for (const id of ids) {
      if (target.FeatData?.[id]) delete target.FeatData[id];
      if (target.GrantData?.feats?.[id]) delete target.GrantData.feats[id];
    }
    // En el mismo arreglo: la pantalla del DM y los compañeros guardan referencias a MonsterData.
    if (target.MonsterData)
      for (let i = target.MonsterData.length - 1; i >= 0; i--)
        if (ids.has(target.MonsterData[i].id)) target.MonsterData.splice(i, 1);
    registered = [];
    defs.clear();
  }
  // entries: [{ kind, data, book: {id, title, mine, shared} }]
  function register(entries, target = root) {
    unregister(target);
    const D = target.ClassData,
      C = target.Catalog;
    const out = { class: [], subclass: [], spell: [], feat: [], creature: [] };
    for (const e of entries) {
      let x;
      try {
        x = AS[e.kind](clean(e.kind, e.data), e.book, target);
      } catch {
        continue; // un dato roto (de otra versión o editado a mano) no rompe la página
      }
      if (e.kind === 'class' && D && !D.classes[x.id]) {
        D.classes[x.id] = x;
        // Equipo inicial: sin paquetes (se anota a mano) y con sus competencias de armadura.
        if (target.EquipmentData?.classes && !target.EquipmentData.classes[x.id])
          target.EquipmentData.classes[x.id] = {
            groups: [],
            armor: [...x.homebrew.data.armor],
            goldAlternative: '',
            homebrew: true,
          };
      } else if (e.kind === 'subclass' && D) {
        if (!D.classes[x.classId]) continue; // su clase no está disponible acá
        D.subclasses.push(x);
      } else if (e.kind === 'spell' && C) {
        if (C.spells.some(s => s.id === x.id)) continue;
        C.spells.push(x);
        if (D?.spellClasses) D.spellClasses[x.id] = [...x.classes];
      } else if (e.kind === 'feat' && C?.feats) {
        if (C.feats.some(f => f.id === x.id)) continue;
        C.feats.push(x);
        if (target.FeatData) target.FeatData[x.id] = featEffects(x.homebrew.data);
        const g = featGrants(x.homebrew.data);
        if (g && target.GrantData?.feats) target.GrantData.feats[x.id] = g;
      } else if (e.kind === 'creature' && target.MonsterData && !target.MonsterData.some(m => m.id === x.id))
        target.MonsterData.push(x);
      registered.push(x.id);
      defs.set(x.id, { kind: e.kind, data: x.homebrew.data, book: e.book });
      out[e.kind].push(x);
    }
    state.registered = out;
    return out;
  }

  // ---------- Copia local ----------
  const store = () => {
    try {
      return root.localStorage;
    } catch {
      return null;
    }
  };
  function readCache() {
    try {
      const v = JSON.parse(store()?.getItem(CACHE) || 'null');
      return v && Array.isArray(v.entries) && Array.isArray(v.books) ? v : null;
    } catch {
      return null;
    }
  }
  function writeCache(v) {
    try {
      store()?.setItem(CACHE, JSON.stringify(v));
    } catch {
      // sin lugar en el navegador: queda lo del servidor
    }
  }

  // ---------- Cuenta ----------
  const state = { books: [], entries: [], me: null, tables: [], loaded: false, error: '', registered: null };
  const HINT = 'Falta ejecutar supabase/migrations/015_homebrew.sql en Supabase (SQL Editor).';
  const friendly = e =>
    /homebrew|kind_check|check constraint|column|PGRST20[04]/i.test(e?.message || '') ? Error(HINT) : e;
  const bookOf = (b, me) => ({
    id: b.id,
    title: b.title,
    mine: !me || b.owner_id === me,
    shared: b.shared_with || null,
    counts: b.counts || {},
  });
  function emit() {
    if (typeof root.dispatchEvent === 'function' && typeof Event === 'function')
      root.dispatchEvent(new Event('homebrew-change'));
  }
  function apply(v, target = root) {
    state.books = v.books;
    state.entries = v.entries;
    reapply(target);
  }
  // Lo de la cuenta tiene prioridad; lo que solo viene dentro de una ficha completa lo demás.
  const SHEET_BOOK = { id: 'sheet', title: 'Incluido en la ficha', mine: false, sheet: true };
  function reapply(target = root) {
    const books = new Map(state.books.map(b => [b.id, b]));
    const own = state.entries.filter(e => books.has(e.bookId)).map(e => ({ ...e, book: books.get(e.bookId) }));
    const ids = new Set(own.map(e => e.data.id));
    const extra = [...embedded.values()].filter(e => !ids.has(e.data.id)).map(e => ({ ...e, book: SHEET_BOOK }));
    // Las clases primero: las subclases y los conjuros las buscan.
    const order = { class: 0, subclass: 1, spell: 2, feat: 3, creature: 4 };
    register(
      [...own, ...extra].sort((a, b) => order[a.kind] - order[b.kind]),
      target,
    );
  }

  // ---------- Dentro de cada ficha ----------
  // Una ficha guarda una copia de lo homebrew que usa (s.homebrew), para abrirse igual en otro dispositivo,
  // en la pantalla del DM o si la colección deja de estar compartida.
  const embedded = new Map(); // id → { kind, data }
  const SHEET_KINDS = ['class', 'subclass', 'spell', 'feat'];
  function checkSheet(h) {
    if (h === undefined) return true;
    if (!h || typeof h !== 'object' || Array.isArray(h)) return false;
    if (Object.keys(h).some(k => !SHEET_KINDS.includes(k))) return false;
    if (SHEET_KINDS.some(k => h[k] !== undefined && (!Array.isArray(h[k]) || h[k].length > 60))) return false;
    return JSON.stringify(h).length <= 400000;
  }
  function adopt(o, target = root) {
    const h = o?.homebrew;
    if (!h || !checkSheet(h)) return false;
    let changed = false;
    for (const kind of SHEET_KINDS)
      for (const raw of h[kind] || []) {
        let data;
        try {
          data = clean(kind, raw);
        } catch {
          continue;
        }
        if (!isId(raw?.id, kind)) continue;
        const prev = embedded.get(data.id);
        if (prev && JSON.stringify(prev.data) === JSON.stringify(data)) continue;
        embedded.set(data.id, { kind, data });
        changed = true;
      }
    if (changed) reapply(target);
    return changed;
  }
  const HB = /^hb-(cl|sc|sp|ft)-/;
  function referenced(o) {
    const ids = new Set();
    const add = v => typeof v === 'string' && HB.test(v) && ids.add(v);
    add(o.classId);
    add(o.classSubclass);
    for (const k of ['known', 'prepared', 'extras', 'secretKnown']) (o[k] || []).forEach(add);
    (o.progression?.learnedFeats || []).forEach(add);
    for (const mc of Array.isArray(o.multiclass) ? o.multiclass : []) {
      add(mc?.classId);
      add(mc?.subclass);
      (mc?.spells || []).forEach(add);
      (mc?.prepared || []).forEach(add);
    }
    // Lo que trae una subclase homebrew (conjuros siempre preparados) también viaja con la ficha.
    for (const id of [...ids]) {
      const d = defs.get(id);
      if (d?.kind === 'subclass' || d?.kind === 'class') (d.data.prepared || []).forEach(p => add(p.spell));
      if (d?.kind === 'subclass') add(d.data.classId);
      if (d?.kind === 'feat') (d.data.spells || []).forEach(r => add(r.spell));
    }
    return ids;
  }
  function snapshot(o) {
    const out = {};
    for (const id of referenced(o)) {
      const d = defs.get(id) || embedded.get(id);
      if (!d) continue;
      (out[d.kind] ||= []).push(d.data);
    }
    // Lo que no está disponible en esta página se conserva tal como vino.
    for (const kind of SHEET_KINDS)
      for (const raw of o.homebrew?.[kind] || [])
        if (raw?.id && referenced(o).has(raw.id) && !defs.has(raw.id) && !(out[kind] || []).some(x => x.id === raw.id))
          (out[kind] ||= []).push(raw);
    return Object.keys(out).length ? out : undefined;
  }
  // Lo que hay en la cuenta: colecciones propias y compartidas, con sus entradas.
  let loading;
  function load() {
    loading ||= loadAccount().finally(() => (loading = null));
    return loading;
  }
  async function loadAccount() {
    const Cloud = root.Cloud;
    if (!Cloud?.enabled || !Cloud.hasSession()) {
      state.loaded = true;
      return state;
    }
    try {
      const me = (await Cloud.user()).id;
      const all = await Cloud.libraryBooks();
      const books = all.filter(b => b.homebrew).map(b => bookOf(b, me));
      const ids = new Set(books.map(b => b.id));
      const entries = [];
      for (const kind of KINDS) {
        // Las criaturas de otros no llegan (permisos de la biblioteca): solo las propias.
        const got = await Cloud.libraryEntries(DB_KIND[kind]);
        for (const r of got) if (ids.has(r.book_id)) entries.push({ kind, bookId: r.book_id, data: r.data });
      }
      state.me = me;
      state.error = '';
      apply({ books, entries });
      writeCache({ me, books, entries });
    } catch (e) {
      state.error = friendly(e).message;
    }
    state.loaded = true;
    emit();
    return state;
  }
  async function tables() {
    try {
      state.tables = await root.Cloud.myTables();
    } catch {
      state.tables = [];
    }
    return state.tables;
  }
  const countsOf = bookId =>
    Object.fromEntries(KINDS.map(k => [k, state.entries.filter(e => e.bookId === bookId && e.kind === k).length]));
  async function touchCounts(bookId) {
    const counts = countsOf(bookId);
    await root.Cloud.updateLibraryBook(bookId, { counts });
    const b = state.books.find(x => x.id === bookId);
    if (b) b.counts = counts;
  }
  function commit() {
    apply({ books: state.books, entries: state.entries });
    writeCache({ me: state.me, books: state.books, entries: state.entries });
    emit();
  }
  async function createBook(title, { shared = null } = {}) {
    const t = text(title, 120, 'el nombre de la colección', { empty: false });
    try {
      const row = await root.Cloud.saveLibraryBook({
        title: t,
        lang: 'es',
        counts: {},
        homebrew: true,
        ...(shared ? { shared_with: shared } : {}),
      });
      state.books.push(bookOf(row, state.me || row.owner_id));
      commit();
      return state.books.at(-1);
    } catch (e) {
      throw friendly(e);
    }
  }
  async function updateBook(id, patch) {
    const p = {};
    if ('title' in patch) p.title = text(patch.title, 120, 'el nombre de la colección', { empty: false });
    if ('shared' in patch) p.shared_with = patch.shared || null;
    const row = await root.Cloud.updateLibraryBook(id, p);
    const b = state.books.find(x => x.id === id);
    if (b) Object.assign(b, { title: row.title, shared: row.shared_with || null });
    commit();
  }
  async function deleteBook(id) {
    await root.Cloud.deleteLibraryBook(id);
    state.books = state.books.filter(b => b.id !== id);
    state.entries = state.entries.filter(e => e.bookId !== id);
    commit();
  }
  async function save(bookId, kind, data) {
    const book = state.books.find(b => b.id === bookId && b.mine);
    if (!book) bad('Elegí una colección tuya.');
    const x = clean(kind, data);
    try {
      await root.Cloud.addLibraryEntries(bookId, [{ kind: DB_KIND[kind], data: x }]);
    } catch (e) {
      throw friendly(e);
    }
    // Si se cambió de colección, la copia anterior se borra.
    const moved = state.entries.filter(e => e.kind === kind && e.data.id === x.id && e.bookId !== bookId);
    state.entries = state.entries.filter(e => !(e.kind === kind && e.data.id === x.id && e.bookId === bookId));
    state.entries.push({ kind, bookId, data: x });
    for (const e of moved) {
      await root.Cloud.deleteLibraryEntry(e.bookId, DB_KIND[kind], x.id);
      state.entries = state.entries.filter(entry => entry !== e);
    }
    for (const e of moved) await touchCounts(e.bookId);
    await touchCounts(bookId);
    commit();
    return x;
  }
  async function remove(bookId, kind, id, { quiet = false } = {}) {
    await root.Cloud.deleteLibraryEntry(bookId, DB_KIND[kind], id);
    state.entries = state.entries.filter(e => !(e.bookId === bookId && e.kind === kind && e.data.id === id));
    if (!quiet) {
      await touchCounts(bookId);
      commit();
    }
  }
  // Una subclase o un conjuro que usa una clase homebrew: avisar antes de borrarla.
  const dependents = classId =>
    state.entries.filter(
      e =>
        (e.kind === 'subclass' && e.data.classId === classId) ||
        (e.kind === 'spell' && (e.data.classes || []).includes(classId)),
    );

  // ---------- Archivos ----------
  const FORMAT = 'dnd-homebrew';
  function exportBook(bookId) {
    const book = state.books.find(b => b.id === bookId);
    if (!book) bad('No se encontró la colección.');
    return JSON.stringify(
      {
        format: FORMAT,
        version: 1,
        title: book.title,
        exported: new Date().toISOString(),
        entries: state.entries.filter(e => e.bookId === bookId).map(e => ({ kind: e.kind, data: e.data })),
      },
      null,
      2,
    );
  }
  // Lee un archivo exportado. Cada entrada se valida; los ids se conservan para que una reimportación
  // actualice en vez de duplicar. Devuelve { title, entries, skipped }.
  function parseFile(raw) {
    let v;
    try {
      v = JSON.parse(raw);
    } catch {
      bad('El archivo no es un JSON válido.');
    }
    if (!v || v.format !== FORMAT || !Array.isArray(v.entries)) bad('Ese archivo no es una colección de homebrew.');
    if (v.entries.length > 500) bad('El archivo tiene más de 500 entradas.');
    const entries = [],
      skipped = [];
    for (const e of v.entries) {
      try {
        entries.push({ kind: e.kind, data: clean(e.kind, e.data) });
      } catch (err) {
        skipped.push(`${e?.data?.name || 'Sin nombre'}: ${err.message}`);
      }
    }
    return { title: text(v.title, 120, 'el título') || 'Homebrew importado', entries, skipped };
  }
  async function importInto(bookId, entries, onProgress) {
    if (!state.books.some(b => b.id === bookId && b.mine)) bad('Elegí una colección tuya.');
    try {
      await root.Cloud.addLibraryEntries(
        bookId,
        entries.map(e => ({ kind: DB_KIND[e.kind], data: e.data })),
        onProgress,
      );
    } catch (e) {
      throw friendly(e);
    }
    const ids = new Set(entries.map(e => e.data.id));
    state.entries = [
      ...state.entries.filter(e => !(e.bookId === bookId && ids.has(e.data.id))),
      ...entries.map(e => ({ ...e, bookId })),
    ];
    await touchCounts(bookId);
    commit();
  }

  const cached = readCache();
  if (cached && root.ClassData) apply(cached);
  if (cached) state.me = cached.me || null;

  root.Homebrew = {
    KINDS,
    DB_KIND,
    UI_KIND,
    LABEL,
    ABILITIES,
    ABILITY_ES,
    SKILLS,
    ARMOR,
    WEAPONS,
    CASTERS,
    SCHOOLS,
    TIMES,
    SIZES,
    CR_XP,
    DAMAGE,
    HINT,
    state,
    clean,
    spellTarget,
    spellDamage,
    spellVisual,
    newId,
    isId,
    register,
    adopt,
    snapshot,
    // Vuelve a sumar todo (por ejemplo, cuando el bestiario termina de cargar y ya hay MonsterData).
    refresh: () => reapply(),
    checkSheet,
    def: id => defs.get(id) || null,
    // Mecánicas activas de una clase o subclase homebrew a un nivel de clase dado.
    at(data, level) {
      if (!data) return null;
      const unarmed = (data.unarmed || []).filter(r => r.level <= level).at(-1)?.dice || '';
      return {
        unarmed,
        unarmedFinesse: Boolean(data.unarmedFinesse),
        slots: (data.slots || []).filter(r => r.level <= level),
      };
    },
    load,
    tables,
    createBook,
    updateBook,
    deleteBook,
    save,
    remove,
    dependents,
    exportBook,
    parseFile,
    importInto,
    entry: id => state.entries.find(e => e.data.id === id) || null,
    book: id => state.books.find(b => b.id === id) || null,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Homebrew;
})(typeof window !== 'undefined' ? window : globalThis);
