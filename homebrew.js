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
    const a = flat(Array.isArray(raw) ? { n: raw[0], d: raw[1] } : raw);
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
  const MOVE = { walk: '', fly: 'volar', swim: 'nadar', climb: 'trepar', burrow: 'excavar' };
  const SLOTS = ['action', 'bonus', 'reaction', 'legendary'];
  const SECTION = { action: 'actions', bonus: 'bonus', reaction: 'reactions', legendary: 'legendary' };
  const record = v => v && typeof v === 'object' && !Array.isArray(v);
  const object = (v, keys, label) => {
    if (!record(v) || Object.keys(v).some(k => !keys.includes(k))) bad('Revisá ' + label + '.');
    return v;
  };
  const array = (v, min, max, label) => {
    if (
      !Array.isArray(v) ||
      v.length < min ||
      v.length > max ||
      Array.from({ length: v.length }, (_, i) => i).some(i => !Object.hasOwn(v, i))
    )
      bad('Revisá ' + label + '.');
    return v;
  };
  const number = (v, min, max, label) => {
    if (typeof v !== 'number') bad('Revisá ' + label + '.');
    return int(v, min, max, label);
  };
  const boolean = (v, label) => {
    if (typeof v !== 'boolean') bad('Revisá ' + label + '.');
    return v;
  };
  const string = (v, max, label, empty = true) => {
    if (typeof v !== 'string') bad('Revisá ' + label + '.');
    return text(v, max, label, { empty });
  };
  const signed = n => (n < 0 ? String(n) : '+' + n);
  const movement = v => {
    object(v, [...Object.keys(MOVE), 'hover'], 'la velocidad');
    return {
      ...Object.fromEntries(Object.keys(MOVE).map(k => [k, number(v[k] ?? 0, 0, 500, 'Velocidad')])),
      hover: boolean(v.hover ?? false, 'el vuelo estacionario'),
    };
  };
  const bonuses = (v, keys) =>
    Object.fromEntries(
      Object.entries(object(v, keys, 'los bonificadores')).map(([k, n]) => [k, number(n, -30, 40, k)]),
    );
  const damageRows = v =>
    array(v, 1, 10, 'las filas de daño').map(row => {
      const [expr, type] = array(row, 2, 2, 'los dados y el tipo de daño');
      const formula = string(expr, 20, 'los dados', false);
      if (!/^[1-9]\d{0,2}$/.test(formula) && (!dice(formula, 'Daño') || /^0d/.test(formula)))
        bad('Revisá los dados de daño.');
      return [formula.replace(/\s+/g, ''), oneOf(type, DAMAGE, 'el tipo de daño')];
    });
  function cleanAttack(v) {
    object(v, ['name', 'kind', 'atk', 'reach', 'range', 'dmg', 'magical', 'slot'], 'el ataque');
    const kind = oneOf(v.kind, ['melee', 'ranged'], 'el tipo de ataque');
    const reach = number(v.reach ?? (kind === 'melee' ? 5 : 0), kind === 'melee' ? 5 : 0, 500, 'Alcance');
    const range =
      v.range == null ? null : array(v.range, 2, 2, 'las distancias').map(n => number(n, 5, 5280, 'Distancia'));
    if ((kind === 'ranged' && !range) || (range && range[0] > range[1])) bad('Revisá las distancias del ataque.');
    return {
      name: string(v.name, 120, 'el nombre del ataque', false),
      kind,
      atk: number(v.atk, -30, 40, 'Bonificador de ataque'),
      reach,
      range,
      dmg: damageRows(v.dmg),
      magical: boolean(v.magical ?? false, 'si el ataque es mágico'),
      slot: oneOf(v.slot ?? 'action', SLOTS, 'cuándo se usa el ataque'),
    };
  }
  function cleanSaveAction(v) {
    object(v, ['name', 'ability', 'dc', 'onSave', 'dmg', 'area', 'fx', 'recharge', 'slot'], 'la acción de salvación');
    const fx = string(v.fx ?? '', 80, 'la animación');
    if (fx && !Spells.reusableVisual(fx)) bad('Elegí una animación disponible.');
    const area =
      v.area == null ? null : cleanSpellArea(object(v.area, ['kind', 'feet', 'width', 'height', 'self'], 'el área'));
    if (area) {
      for (const k of ['feet', 'width', 'height']) if (v.area[k] !== undefined) number(v.area[k], 0, 300, 'Área');
      if (v.area.self !== undefined) boolean(v.area.self, 'el origen del área');
    }
    const dmg = damageRows(v.dmg);
    const counts = dmg.map(([formula]) => Number(/^(\d+)d/.exec(formula)?.[1] || 0));
    if (counts.includes(0) || counts.reduce((sum, n) => sum + n, 0) > 60) bad('Revisá los dados de la acción.');
    return {
      name: string(v.name, 120, 'el nombre de la acción', false),
      ability: oneOf(v.ability, ABILITIES, 'la característica de la salvación'),
      dc: number(v.dc, 1, 40, 'CD'),
      onSave: oneOf(v.onSave, ['half', 'none'], 'qué pasa si supera la salvación'),
      dmg,
      area,
      fx,
      recharge: oneOf(v.recharge ?? '', ['', '4-6', '5-6', '6', '1/day'], 'la recarga'),
      slot: oneOf(v.slot ?? 'action', SLOTS, 'cuándo se usa la acción'),
    };
  }
  function cleanSpellcasting(v) {
    if (v == null) return null;
    object(v, ['ability', 'dc', 'attack', 'casterLevel', 'slots', 'spells'], 'el lanzamiento de conjuros');
    const spells = array(v.spells, 0, 60, 'los conjuros').map(sp => {
      object(sp, ['id', 'use'], 'el conjuro');
      const id = string(sp.id, 100, 'el identificador del conjuro', false);
      return { id, use: oneOf(sp.use, ['slot', 'will', '1/day', '2/day', '3/day'], 'los usos del conjuro') };
    });
    if (new Set(spells.map(sp => sp.id)).size !== spells.length) bad('Cada conjuro se registra una sola vez.');
    return {
      ability: oneOf(v.ability, ABILITIES, 'la característica de lanzamiento'),
      dc: number(v.dc, 1, 40, 'CD de conjuros'),
      attack: number(v.attack, -30, 40, 'Ataque de conjuro'),
      casterLevel: number(v.casterLevel, 0, 30, 'Nivel de lanzador'),
      slots: array(v.slots, 9, 9, 'los espacios').map(n => number(n, 0, 99, 'Espacios')),
      spells,
    };
  }
  function cleanDefenses(v) {
    object(v, ['resist', 'immune', 'vulnerable', 'conditions', 'magicBypass', 'silverBypass'], 'las defensas');
    const types = key => [
      ...new Set(
        array(v[key] ?? [], 0, 13, key).map(t => {
          const normalized =
            root.Defenses?.normalize(t) || (RESIST.includes(t) ? t : DAMAGE.includes(t) ? RESIST_ES[t] : '');
          if (!normalized) bad('Elegí un tipo de daño válido.');
          return normalized;
        }),
      ),
    ];
    return {
      resist: types('resist'),
      immune: types('immune'),
      vulnerable: types('vulnerable'),
      conditions: [
        ...new Set(
          array(v.conditions ?? [], 0, 20, 'las inmunidades a estados').map(c => string(c, 80, 'el estado', false)),
        ),
      ],
      magicBypass: boolean(v.magicBypass ?? false, 'la resistencia al daño mágico'),
      ...(boolean(v.silverBypass ?? false, 'la resistencia al daño plateado') ? { silverBypass: true } : {}),
    };
  }
  const RESIST_ES = Object.fromEntries(
    DAMAGE.map((t, i) => [
      t,
      [
        'acid',
        'bludgeoning',
        'slashing',
        'cold',
        'fire',
        'force',
        'necrotic',
        'piercing',
        'psychic',
        'radiant',
        'lightning',
        'thunder',
        'poison',
      ][i],
    ]),
  );
  const creatureRace = id =>
    root.CampaignData?.races.find(r => r.id === id) ||
    root.CampaignData?.races.find(r => r.id.includes('-base-') && r.id.replace('-base-', '-') === id);
  const raceId = v => {
    const id = string(v, 100, 'la raza');
    if (id && !creatureRace(id)) bad('Elegí una raza disponible.');
    return id;
  };
  function cleanMini(v, race) {
    if (v == null) return null;
    object(v, ['model', 'race', 'form'], 'la miniatura');
    if (v.race === true && race && v.model === undefined && v.form === undefined) return { race: true };
    if (
      typeof v.model === 'string' &&
      v.race === undefined &&
      (root.CreatureMiniatures
        ? Object.hasOwn(root.CreatureMiniatures.options, v.model)
        : /^[a-z][a-z0-9-]{0,79}$/.test(v.model))
    ) {
      if (v.form === undefined) return { model: v.model };
      const form = string(v.form, 80, 'la forma de la miniatura');
      if (
        form &&
        (root.CreatureMiniatures
          ? !root.CreatureMiniatures.forms(v.model).some(f => (f.age || f.variant) === form)
          : !/^[a-z0-9][a-z0-9-]*$/.test(form))
      )
        bad('Elegí una forma de la miniatura disponible.');
      return { model: v.model, form };
    }
    bad('Elegí un modelo o una miniatura de su raza.');
  }
  const structured = (v, max, label, fn) => array(v, 0, max, label).map(fn);
  const moveText = speed =>
    Object.entries(MOVE)
      .filter(([k]) => k === 'walk' || speed[k])
      .map(
        ([k, label]) =>
          `${label ? label + ' ' : ''}${speed[k]} pies${k === 'fly' && speed.hover ? ' (estacionario)' : ''}`,
      )
      .join(', ');
  const bonusText = (v, labels) =>
    Object.entries(v)
      .map(([id, n]) => `${labels[id] || id} ${signed(n)}`)
      .join(', ');
  const skillLabels = () => Object.fromEntries((root.Rules?.skills || []).map(([id, name]) => [id, name]));
  const defenseText = types =>
    types.map(t => root.Defenses?.label(t) || Object.keys(RESIST_ES).find(k => RESIST_ES[k] === t)).join(', ');
  function actionText(a) {
    const dmg = a.dmg.map(row => row.join(' ')).join(' + ');
    if ('ability' in a)
      return {
        n: a.name,
        d: `Salvación de ${ABILITY_ES[a.ability]} CD ${a.dc}. Daño: ${dmg}.`,
        dc: a.dc,
        save: a.ability,
        dmg: a.dmg,
      };
    const range =
      a.kind === 'ranged' ? `a distancia, ${a.range.join('/')} pies` : `cuerpo a cuerpo, alcance ${a.reach} pies`;
    return { n: a.name, d: `Ataque ${range}, ${signed(a.atk)} al impacto. Daño: ${dmg}.`, atk: a.atk, dmg: a.dmg };
  }
  function cleanCreature(d) {
    const cr = Number(d.cr);
    if (!(cr in CR_XP)) bad('Elegí el valor de desafío.');
    const ab = ABILITIES.map((k, i) => int(d.ab?.[i] ?? 10, 1, 30, ABILITY_ES[k]));
    const action = named('la acción', 20);
    const speed = d.movement || (record(d.speed) ? d.speed : null);
    const saves = d.saveBonuses || (record(d.saves) ? d.saves : null);
    const skills = d.skillBonuses || (record(d.skills) ? d.skills : null);
    const race = d.race === undefined ? undefined : raceId(d.race);
    const attacks = d.attacks === undefined ? undefined : structured(d.attacks, 40, 'los ataques', cleanAttack);
    const saveActions =
      d.saveActions === undefined
        ? undefined
        : structured(d.saveActions, 40, 'las acciones de salvación', cleanSaveAction);
    const defenses = d.defenses === undefined ? undefined : cleanDefenses(d.defenses);
    const sections = Object.fromEntries(
      Object.entries(SECTION).map(([slot, key]) => {
        const generated = [...(attacks || []), ...(saveActions || [])].filter(a => a.slot === slot).map(actionText);
        const authored = Array.isArray(d[key])
          ? d[key].filter(row => !generated.some(a => row?.n === a.n && row.d === a.d))
          : d[key];
        return [key, [...rows(authored, key === 'actions' ? 20 : 10, key, action), ...generated]];
      }),
    );
    return {
      id: d.id,
      name: text(d.name, 120, 'el nombre de la criatura', { empty: false }),
      size: oneOf(d.size, SIZES, 'el tamaño'),
      type: text(d.type, 60, 'el tipo', { empty: false }).toLowerCase(),
      align: text(d.align, 60, 'el alineamiento') || 'sin alineamiento',
      ac: int(d.ac, 1, 40, 'CA'),
      hp: int(d.hp, 1, 2000, 'Puntos de golpe'),
      hd: dice(d.hd, 'Dados de golpe') || '',
      speed: speed ? moveText(movement(speed)) : text(d.speed, 120, 'la velocidad') || '30 pies',
      ab,
      saves: saves ? bonusText(bonuses(saves, ABILITIES), ABILITY_ES) : text(d.saves, 200, 'las salvaciones'),
      skills: skills ? bonusText(bonuses(skills, SKILL_IDS), skillLabels()) : text(d.skills, 300, 'las habilidades'),
      vuln: defenses ? defenseText(defenses.vulnerable) : text(d.vuln, 200, 'las vulnerabilidades'),
      res: defenses ? defenseText(defenses.resist) : text(d.res, 300, 'las resistencias'),
      imm: defenses ? defenseText(defenses.immune) : text(d.imm, 300, 'las inmunidades'),
      cimm: defenses ? defenses.conditions.join(', ') : text(d.cimm, 300, 'las inmunidades a estados'),
      senses: text(d.senses, 200, 'los sentidos'),
      lang: text(d.lang, 200, 'los idiomas') || '—',
      cr,
      xp: CR_XP[cr],
      traits: rows(d.traits, 20, 'Rasgos', (t, i) => {
        const pair = Array.isArray(t) ? { n: t[0], d: t[1] } : t;
        const x = named('el rasgo', 20)(pair, i);
        return x ? [x.n, x.d] : null;
      }),
      ...sections,
      ...(speed ? { movement: movement(speed) } : {}),
      ...(saves ? { saveBonuses: bonuses(saves, ABILITIES) } : {}),
      ...(skills ? { skillBonuses: bonuses(skills, SKILL_IDS) } : {}),
      ...(d.acNote === undefined ? {} : { acNote: string(d.acNote, 120, 'la nota de CA') }),
      ...(race === undefined ? {} : { race }),
      ...(d.mini === undefined ? {} : { mini: cleanMini(d.mini, race) }),
      ...(defenses === undefined ? {} : { defenses }),
      ...(attacks === undefined ? {} : { attacks }),
      ...(saveActions === undefined ? {} : { saveActions }),
      ...(d.multiattack === undefined ? {} : { multiattack: number(d.multiattack, 1, 20, 'Ataques por acción') }),
      ...(d.spellcasting === undefined ? {} : { spellcasting: cleanSpellcasting(d.spellcasting) }),
      ...(d.base == null ? {} : { base: cleanBase(d.base) }),
    };
  }
  // «Basado en»: una criatura homebrew guarda el id del monstruo del catálogo y solo lo que cambia.
  // El resto de los campos queda como copia por si el catálogo no está cargado.
  const SPELL_USES = ['slot', 'will', '1/day', '2/day', '3/day'];
  const BASE_OVERRIDES = [
    'name',
    'hp',
    'ac',
    'movement',
    'multiattack',
    'spellsAdd',
    'spellsRemove',
    'slots',
    'spellcasting',
    'attacks',
    'attacksAdd',
    'saveActions',
    'saveActionsAdd',
  ];
  function cleanBase(v) {
    object(v, ['id', 'overrides'], 'la criatura base');
    const id = string(v.id, 200, 'la criatura base', false);
    const o = object(v.overrides ?? {}, BASE_OVERRIDES, 'los cambios sobre la criatura base');
    const spell = sp => {
      object(sp, ['id', 'use'], 'el conjuro');
      return { id: string(sp.id, 100, 'el conjuro', false), use: oneOf(sp.use, SPELL_USES, 'los usos del conjuro') };
    };
    const out = {};
    if (o.name !== undefined) out.name = string(o.name, 120, 'el nombre', false);
    if (o.hp !== undefined) out.hp = number(o.hp, 1, 2000, 'PG');
    if (o.ac !== undefined) out.ac = number(o.ac, 1, 40, 'CA');
    if (o.movement !== undefined) out.movement = movement(o.movement);
    if (o.multiattack !== undefined) out.multiattack = number(o.multiattack, 1, 20, 'Ataques por acción');
    if (o.spellsAdd !== undefined) out.spellsAdd = array(o.spellsAdd, 0, 60, 'los conjuros agregados').map(spell);
    if (o.spellsRemove !== undefined)
      out.spellsRemove = array(o.spellsRemove, 0, 60, 'los conjuros quitados').map(x => string(x, 100, 'el conjuro'));
    if (o.slots !== undefined) out.slots = array(o.slots, 9, 9, 'los espacios').map(n => number(n, 0, 99, 'Espacios'));
    if (o.spellcasting !== undefined) out.spellcasting = cleanSpellcasting(o.spellcasting);
    for (const [key, fn] of [
      ['attacks', cleanAttack],
      ['attacksAdd', cleanAttack],
      ['saveActions', cleanSaveAction],
      ['saveActionsAdd', cleanSaveAction],
    ])
      if (o[key] !== undefined) out[key] = structured(o[key], 40, 'las acciones', fn);
    return { id, overrides: out };
  }
  const json = v => JSON.stringify(v ?? null);
  const startsWith = (list, prefix) => prefix.every((x, i) => json(x) === json(list[i]));
  // Lo que cambió una criatura editada respecto de su base (ambas con la forma de toCreature / clean).
  function baseOverrides(base, edited) {
    const o = {};
    for (const key of ['name', 'hp', 'ac', 'multiattack'])
      if (edited[key] !== undefined && json(edited[key]) !== json(base[key])) o[key] = edited[key];
    const move = edited.movement || (record(edited.speed) ? edited.speed : null);
    if (move && json(move) !== json(base.movement)) o.movement = move;
    for (const key of ['attacks', 'saveActions']) {
      const before = base[key] || [];
      const after = edited[key] || [];
      if (json(before) === json(after)) continue;
      if (after.length > before.length && startsWith(after, before)) o[key + 'Add'] = after.slice(before.length);
      else o[key] = after;
    }
    const was = base.spellcasting || null;
    const now = edited.spellcasting || null;
    if (json(was) !== json(now)) {
      if (!was || !now) o.spellcasting = now;
      else if (['ability', 'dc', 'attack', 'casterLevel'].some(k => was[k] !== now[k])) o.spellcasting = now;
      else {
        const old = new Map(was.spells.map(sp => [sp.id, sp.use]));
        const add = now.spells.filter(sp => old.get(sp.id) !== sp.use);
        const remove = was.spells.filter(sp => !now.spells.some(x => x.id === sp.id)).map(sp => sp.id);
        if (add.length) o.spellsAdd = add;
        if (remove.length) o.spellsRemove = remove;
        if (json(was.slots) !== json(now.slots)) o.slots = now.slots;
      }
    }
    return o;
  }
  // Arma la criatura final: la base del catálogo (ya convertida con BestiaryBlocks.toCreature) más los cambios.
  function resolveCreature(data, base) {
    if (!data?.base || !base) return data;
    const o = data.base.overrides || {};
    const out = {
      ...base,
      id: data.id,
      name: o.name ?? data.name ?? base.name,
      base: data.base,
      ...(data.mini !== undefined ? { mini: data.mini } : {}),
      ...(data.race !== undefined ? { race: data.race } : {}),
    };
    if (o.hp !== undefined) out.hp = o.hp;
    if (o.ac !== undefined) out.ac = o.ac;
    if (o.movement !== undefined) out.movement = o.movement;
    if (o.multiattack !== undefined) out.multiattack = o.multiattack;
    for (const key of ['attacks', 'saveActions']) {
      if (o[key]) out[key] = o[key].map(x => ({ ...x }));
      if (o[key + 'Add']) out[key] = [...(out[key] || []), ...o[key + 'Add']];
    }
    if (o.spellcasting !== undefined) out.spellcasting = o.spellcasting;
    else if (o.spellsAdd || o.spellsRemove || o.slots) {
      const sc = base.spellcasting || {
        ability: data.spellcasting?.ability || 'cha',
        dc: data.spellcasting?.dc || 10,
        attack: data.spellcasting?.attack ?? 2,
        casterLevel: data.spellcasting?.casterLevel || 0,
        slots: Array(9).fill(0),
        spells: [],
      };
      const removed = new Set(o.spellsRemove || []);
      const added = new Map((o.spellsAdd || []).map(sp => [sp.id, sp.use]));
      out.spellcasting = {
        ...sc,
        slots: o.slots || [...sc.slots],
        spells: [
          ...sc.spells.filter(sp => !removed.has(sp.id)).map(sp => ({ id: sp.id, use: added.get(sp.id) || sp.use })),
          ...[...added].filter(([id]) => !sc.spells.some(sp => sp.id === id)).map(([id, use]) => ({ id, use })),
        ].slice(0, 60),
      };
    }
    return out;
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
  const BLOCK_FIELDS = [
    'templateId',
    'name',
    'size',
    'type',
    'race',
    'align',
    'cr',
    'ac',
    'acNote',
    'hp',
    'hd',
    'speed',
    'ab',
    'saves',
    'skills',
    'senses',
    'lang',
    'attacks',
    'multiattack',
    'saveActions',
    'traits',
    'bonus',
    'reactions',
    'legendary',
    'spellcasting',
    'mini',
    'defenses',
  ];
  const conditionList = text =>
    text
      .split(/[,;]/)
      .map(part => part.trim())
      .filter(Boolean);
  const unaccent = s =>
    s
      .normalize('NFD')
      .replace(/\p{Mark}/gu, '')
      .toLowerCase();
  function legacyBonuses(value, labels, short = false) {
    const keys = Object.entries(labels).flatMap(([key, name]) => {
      const label = unaccent(name);
      return [[key, key], [label, key], ...(short ? [[label.slice(0, 3), key]] : [])];
    });
    return Object.fromEntries(
      conditionList(value).flatMap(part => {
        const match = /^(.+?)\s*([+−-]\s*\d+)$/.exec(unaccent(part));
        const key = match && new Map(keys).get(match[1].trim());
        return key ? [[key, Number(match[2].replace('−', '-').replace(/\s/g, ''))]] : [];
      }),
    );
  }
  function legacyMovement(value) {
    const result = { walk: 0, fly: 0, swim: 0, climb: 0, burrow: 0, hover: /estacion|hover/i.test(value) };
    for (const part of conditionList(unaccent(value))) {
      const n = /\d+/.exec(part);
      if (!n) continue;
      const kind = [/vol|vuel|fly/, /nad|swim/, /trep|escal|climb/, /excav|burrow/].findIndex(re => re.test(part));
      result[Object.keys(MOVE)[kind + 1]] = Number(n[0]);
    }
    return movement(result);
  }
  function legacyAttack(a, slot) {
    if (!a.dmg?.[0]?.[1] || a.atk === undefined) return [];
    const range = /(?:distancia|alcance)\s+(\d+)(?:\s*\/\s*(\d+))?/i.exec(a.d);
    const ranged = /a distancia/i.test(a.d) && !/cuerpo a cuerpo/i.test(a.d);
    if (ranged && !range) return [];
    return [
      cleanAttack({
        name: a.n,
        kind: ranged ? 'ranged' : 'melee',
        atk: a.atk,
        reach: ranged ? 0 : (/alcance\s+(\d+)/i.exec(a.d)?.[1] ?? 5) * 1,
        range: ranged || range?.[2] ? [Number(range[1]), Number(range[2] || range[1])] : null,
        dmg: a.dmg,
        slot,
      }),
    ];
  }
  function blockFor(creatureData) {
    const input = creatureData?.homebrew?.data || creatureData;
    const d = clean('creature', input);
    const old = root.Defenses?.monsterTraits(d) || {};
    const attacks =
      d.attacks ?? Object.entries(SECTION).flatMap(([slot, key]) => d[key].flatMap(a => legacyAttack(a, slot)));
    const prose = key =>
      d[key]
        .filter(
          row =>
            ![...(d.attacks || []), ...(d.saveActions || [])].some(
              a => SECTION[a.slot] === key && row.n === a.name && row.d === actionText(a).d,
            ),
        )
        .map(a => [a.n, a.d]);
    return {
      templateId: /^cr-[\w-]+$/.test(input?.id) ? input.id : d.id,
      name: d.name,
      size: d.size,
      type: d.type,
      race: d.race || '',
      align: d.align,
      cr: d.cr,
      ac: d.ac,
      acNote: d.acNote || '',
      hp: d.hp,
      hd: d.hd,
      speed: d.movement || legacyMovement(d.speed),
      ab: d.ab,
      saves: d.saveBonuses || legacyBonuses(d.saves, ABILITY_ES, true),
      skills: d.skillBonuses || legacyBonuses(d.skills, skillLabels()),
      senses: d.senses,
      lang: d.lang,
      attacks,
      multiattack: d.multiattack || 1,
      saveActions: d.saveActions || [],
      traits: [
        ...d.traits,
        ...prose('actions').filter(([name]) => !attacks.some(a => a.slot === 'action' && a.name === name)),
      ],
      bonus: prose('bonus'),
      reactions: prose('reactions'),
      legendary: prose('legendary'),
      spellcasting: d.spellcasting || null,
      mini: d.mini || null,
      defenses:
        d.defenses ||
        cleanDefenses({
          resist: [...(old.resist || []), ...(old.weapon || []).filter(a => a.kind === 'resist').map(a => a.type)],
          immune: old.immune,
          vulnerable: old.vulnerable,
          conditions: conditionList(d.cimm),
          magicBypass: (old.weapon || []).some(a => a.kind === 'resist' && a.nonmagical),
          silverBypass: (old.weapon || []).some(a => a.kind === 'resist' && a.silver),
        }),
    };
  }
  const same = (a, b) =>
    a === b ||
    (a &&
      b &&
      typeof a === 'object' &&
      typeof b === 'object' &&
      Array.isArray(a) === Array.isArray(b) &&
      Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every(k => Object.hasOwn(b, k) && same(a[k], b[k])));
  function validateBlock(v, spells) {
    object(v, BLOCK_FIELDS, 'el bloque de estadísticas');
    const pair = row => {
      array(row, 2, 2, 'el nombre y la descripción');
      return [string(row[0], 120, 'el nombre', false), string(row[1], 3000, 'la descripción')];
    };
    const expected = {
      templateId: string(v.templateId, 100, 'el identificador de la criatura', false),
      name: string(v.name, 120, 'el nombre', false),
      size: oneOf(v.size, SIZES, 'el tamaño'),
      type: string(v.type, 60, 'el tipo', false),
      race: raceId(v.race),
      align: string(v.align, 60, 'el alineamiento'),
      cr: v.cr,
      ac: number(v.ac, 1, 40, 'CA'),
      acNote: string(v.acNote, 120, 'la nota de CA'),
      hp: number(v.hp, 1, 2000, 'PG'),
      hd: dice(string(v.hd, 20, 'los dados de golpe'), 'Dados de golpe'),
      speed: movement(v.speed),
      ab: array(v.ab, 6, 6, 'las características').map(n => number(n, 1, 30, 'Característica')),
      saves: bonuses(v.saves, ABILITIES),
      skills: bonuses(v.skills, SKILL_IDS),
      senses: string(v.senses, 200, 'los sentidos'),
      lang: string(v.lang, 200, 'los idiomas'),
      attacks: structured(v.attacks, 80, 'los ataques', cleanAttack),
      multiattack: number(v.multiattack, 1, 20, 'Ataques por acción'),
      saveActions: structured(v.saveActions, 40, 'las acciones de salvación', cleanSaveAction),
      traits: structured(v.traits, 40, 'los rasgos', pair),
      bonus: structured(v.bonus, 10, 'las acciones adicionales', pair),
      reactions: structured(v.reactions, 10, 'las reacciones', pair),
      legendary: structured(v.legendary, 10, 'las acciones legendarias', pair),
      spellcasting: cleanSpellcasting(v.spellcasting),
      mini: cleanMini(v.mini, v.race),
      ...(v.defenses === undefined ? {} : { defenses: cleanDefenses(v.defenses) }),
    };
    if (
      !same(v, expected) ||
      typeof v.cr !== 'number' ||
      !Object.hasOwn(CR_XP, v.cr) ||
      !(isId(v.templateId, 'creature') || /^cr-[\w-]+$/.test(v.templateId))
    )
      bad('Revisá el bloque de estadísticas.');
    if (v.spellcasting?.spells.some(({ id }) => !spells.some(sp => sp.id === id)))
      bad('Revisá los conjuros del bloque.');
  }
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
    blockFor,
    cleanCreatureAction: (action, save) => (save ? cleanSaveAction(action) : cleanAttack(action)),
    baseOverrides,
    resolveCreature,
    creatureActionText: actionText,
    hasCreatureBlock: d =>
      Boolean(
        d &&
        [
          'race',
          'mini',
          'movement',
          'saveBonuses',
          'skillBonuses',
          'acNote',
          'attacks',
          'saveActions',
          'multiattack',
          'spellcasting',
          'defenses',
        ].some(key => Object.hasOwn(d, key)),
      ),
    creatureRace,
    validateBlock,
    moveText,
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
