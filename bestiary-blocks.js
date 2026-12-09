/* Convierte entradas del bestiario (SRD / oficiales) al bloque de criatura homebrew.
   Módulo puro compatible con Node y navegador. */
(function (root) {
  'use strict';

  const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  const SIZES = ['Diminuto', 'Pequeño', 'Mediano', 'Grande', 'Enorme', 'Gargantuesco'];
  const FOOTPRINTS = { Diminuto: 0.5, Pequeño: 1, Mediano: 1, Grande: 2, Enorme: 3, Gargantuesco: 4 };
  const DAMAGE_TYPES = [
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
  const DAMAGE_MAP = {
    acid: 'ácido',
    acido: 'ácido',
    bludgeoning: 'contundente',
    contundente: 'contundente',
    slashing: 'cortante',
    cortante: 'cortante',
    cold: 'frío',
    frio: 'frío',
    fire: 'fuego',
    fuego: 'fuego',
    force: 'fuerza',
    fuerza: 'fuerza',
    necrotic: 'necrótico',
    necrotico: 'necrótico',
    piercing: 'perforante',
    perforante: 'perforante',
    psychic: 'psíquico',
    psiquico: 'psíquico',
    radiant: 'radiante',
    radiante: 'radiante',
    lightning: 'relámpago',
    relampago: 'relámpago',
    rayo: 'relámpago',
    thunder: 'trueno',
    trueno: 'trueno',
    poison: 'veneno',
    veneno: 'veneno',
    venenoso: 'veneno',
  };
  const ABILITY_WORDS = [
    [/\b(?:inteligencia|intelligence)\b/i, 'int'],
    [/\b(?:sabiduria|wisdom)\b/i, 'wis'],
    [/\b(?:carisma|charisma)\b/i, 'cha'],
    [/\b(?:fuerza|strength)\b/i, 'str'],
    [/\b(?:destreza|dexterity)\b/i, 'dex'],
    [/\b(?:constitucion|constitution)\b/i, 'con'],
  ];
  const SAVE_ABBREV = {
    str: 'str',
    fue: 'str',
    fuerza: 'str',
    strength: 'str',
    dex: 'dex',
    des: 'dex',
    destreza: 'dex',
    dexterity: 'dex',
    con: 'con',
    constitucion: 'con',
    constitution: 'con',
    int: 'int',
    inteligencia: 'int',
    intelligence: 'int',
    wis: 'wis',
    sab: 'wis',
    sabiduria: 'wis',
    wisdom: 'wis',
    cha: 'cha',
    car: 'cha',
    carisma: 'cha',
    charisma: 'cha',
  };
  const SKILL_ALIASES = {
    acrobatics: 'acrobatics',
    acrobacias: 'acrobatics',
    athletics: 'athletics',
    atletismo: 'athletics',
    arcana: 'arcana',
    arcanos: 'arcana',
    deception: 'deception',
    engano: 'deception',
    history: 'history',
    historia: 'history',
    performance: 'performance',
    interpretacion: 'performance',
    intimidation: 'intimidation',
    intimidacion: 'intimidation',
    investigation: 'investigation',
    investigacion: 'investigation',
    'sleight of hand': 'sleight',
    'juego de manos': 'sleight',
    sleight: 'sleight',
    medicine: 'medicine',
    medicina: 'medicine',
    nature: 'nature',
    naturaleza: 'nature',
    perception: 'perception',
    percepcion: 'perception',
    insight: 'insight',
    perspicacia: 'insight',
    persuasion: 'persuasion',
    religion: 'religion',
    stealth: 'stealth',
    sigilo: 'stealth',
    survival: 'survival',
    supervivencia: 'survival',
    'animal handling': 'animal',
    'trato con animales': 'animal',
    animal: 'animal',
  };
  const MULTIATTACK_WORDS = {
    two: 2,
    dos: 2,
    three: 3,
    tres: 3,
    four: 4,
    cuatro: 4,
    five: 5,
    cinco: 5,
    six: 6,
    seis: 6,
  };

  // Tabla de animaciones reutilizables (BoardSpells.reusableVisual) por forma y tipo de daño.
  const FX_TABLE = Object.freeze({
    cone: {
      fuego: 'burning-hands',
      frío: 'cone-of-cold',
      necrótico: 'fear',
      psíquico: 'fear',
      fuerza: 'spray-of-cards',
      contundente: 'conjure-barrage',
      cortante: 'conjure-barrage',
      perforante: 'conjure-barrage',
      trueno: 'conjure-barrage',
      ácido: 'prismatic-spray',
      veneno: 'prismatic-spray',
      relámpago: 'prismatic-spray',
      radiante: 'prismatic-spray',
      _default: 'burning-hands',
    },
    line: {
      relámpago: 'lightning-bolt',
      fuego: 'aganazzars-scorcher',
      ácido: 'tashas-caustic-brew',
      veneno: 'tashas-caustic-brew',
      contundente: 'tidal-wave',
      frío: 'tidal-wave',
      fuerza: 'tidal-wave',
      trueno: 'tidal-wave',
      _default: 'lightning-bolt',
    },
    circleSelf: {
      necrótico: 'arms-of-hadar',
      trueno: 'thunderclap',
      radiante: 'word-of-radiance',
      contundente: 'earth-tremor',
      cortante: 'earth-tremor',
      perforante: 'earth-tremor',
      fuerza: 'sword-burst',
      fuego: 'fireball',
      frío: 'otilukes-freezing-sphere',
      ácido: 'vitriolic-sphere',
      veneno: 'vitriolic-sphere',
      relámpago: 'storm-sphere',
      psíquico: 'synaptic-static',
      _default: 'fireball',
    },
    circle: {
      fuego: 'fireball',
      frío: 'otilukes-freezing-sphere',
      ácido: 'vitriolic-sphere',
      veneno: 'vitriolic-sphere',
      necrótico: 'circle-of-death',
      psíquico: 'synaptic-static',
      radiante: 'sunburst',
      relámpago: 'storm-sphere',
      trueno: 'shatter',
      contundente: 'earthquake',
      cortante: 'earthquake',
      perforante: 'earthquake',
      fuerza: 'magnify-gravity',
      _default: 'fireball',
    },
    cube: {
      fuego: 'fire-storm',
      necrótico: 'abi-dalzims-horrid-wilting',
      psíquico: 'phantasmal-force',
      radiante: 'forbiddance',
      contundente: 'erupting-earth',
      cortante: 'erupting-earth',
      perforante: 'erupting-earth',
      _default: 'erupting-earth',
    },
    cylinder: {
      fuego: 'flame-strike',
      frío: 'ice-storm',
      relámpago: 'call-lightning',
      radiante: 'dawn',
      contundente: 'bones-of-the-earth',
      ácido: 'storm-of-vengeance',
      veneno: 'storm-of-vengeance',
      trueno: 'storm-of-vengeance',
      _default: 'flame-strike',
    },
    wall: {
      frío: 'wall-of-ice',
      radiante: 'wall-of-light',
      perforante: 'wall-of-thorns',
      cortante: 'wall-of-thorns',
      contundente: 'wind-wall',
      fuerza: 'wall-of-force',
      fuego: 'prismatic-wall',
      ácido: 'prismatic-wall',
      relámpago: 'prismatic-wall',
      veneno: 'prismatic-wall',
      _default: 'wall-of-ice',
    },
  });

  const stripSoftHyphens = s => String(s || '').replace(/\u00ad/g, '');
  const unaccent = s =>
    stripSoftHyphens(s)
      .normalize('NFD')
      .replace(/\p{Mark}/gu, '')
      .toLowerCase();
  const normSpell = s =>
    unaccent(s)
      .replace(/[\u2018\u2019\u02bc`]/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  const clampInt = (n, min, max, fallback = min) => {
    const v = Math.round(Number(n));
    return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  };
  const clip = (s, max) =>
    String(s ?? '')
      .trim()
      .slice(0, max);
  const mod = score => Math.floor((score - 10) / 2);
  const profOfCr = cr => Math.max(2, 2 + Math.floor(((Number(cr) || 0) - 1) / 4));

  function normalizeDamageType(raw) {
    const key = unaccent(raw).trim();
    return DAMAGE_MAP[key] || (DAMAGE_TYPES.includes(raw) ? raw : '');
  }

  const SAVE_DICE_RE = /^([1-9]\d?)d(4|6|8|10|12|20)(?:[+-]\d{1,3})?$/;
  const ATK_DICE_RE = /^(?:[1-9]\d{0,2}|[1-9]\d?d(4|6|8|10|12|20)(?:[+-]\d{1,3})?)$/;

  function normalizeDamageRows(rawRows, { allowFlat = false, maxTotalDice = 60 } = {}) {
    if (!Array.isArray(rawRows)) return [];
    const out = [];
    let diceSum = 0;
    for (const row of rawRows) {
      if (!Array.isArray(row) || row.length < 2) continue;
      const formula = String(row[0] ?? '')
        .replace(/\s+/g, '')
        .slice(0, 20);
      const type = normalizeDamageType(row[1]);
      if (!type) continue;
      const valid = allowFlat ? ATK_DICE_RE.test(formula) : SAVE_DICE_RE.test(formula);
      if (!valid) continue;
      const count = Number(/^(\d+)d/.exec(formula)?.[1] || 0);
      if (maxTotalDice && diceSum + count > maxTotalDice) continue;
      diceSum += count;
      out.push([formula, type]);
      if (out.length >= 10) break;
    }
    return out;
  }

  function pickFx(areaKind, damageType, isSelf = false, boardSpells = root.BoardSpells) {
    const type = normalizeDamageType(damageType);
    const key = areaKind === 'circle' && isSelf ? 'circleSelf' : areaKind;
    const table = FX_TABLE[key] || FX_TABLE.circle;
    const id = table[type] || table._default || '';
    if (!id) return '';
    if (boardSpells?.reusableVisual && !boardSpells.reusableVisual(id)) {
      const fallback = table._default || '';
      return fallback && boardSpells.reusableVisual(fallback) ? fallback : '';
    }
    return id;
  }

  function parseArea(text) {
    const s = stripSoftHyphens(text);
    const snapFeet = (n, min = 5) => clampInt(n, min, 300, min);

    // 1. Cone / Cono
    let m =
      /(?:cono|cone)\s+(?:de\s+)?(\d+)\s*(?:pies|ft\.?|feet|foot)/i.exec(s) ||
      /(\d+)[-\s]*(?:foot|ft\.?|pies?)[-\s]*(?:cone|cono)/i.exec(s);
    if (m) return { kind: 'cone', feet: snapFeet(m[1]), width: 0, height: 0, self: true };

    // 2. Line / Línea (width-first, length-first, and length-only excluding movement)
    m =
      /(\d+)[-\s]*(?:foot|ft\.?|pies?)[-\s]*wide(?:,\s*|\s+and\s+|\s+line\s+(?:that\s+is\s+)?)(\d+)[-\s]*(?:foot|ft\.?|pies?)[-\s]*(?:long)?(?:\s+line)?/i.exec(
        s,
      ) ||
      /(?:l[ií]nea|line)\s+(?:de\s+)?(\d+)\s*(?:pies|ft\.?|feet)\s*(?:de\s+ancho|wide)\s*(?:y|and)\s*(\d+)\s*(?:pies|ft\.?|feet)\s*(?:de\s+largo|long)/i.exec(
        s,
      );
    if (m) {
      return {
        kind: 'line',
        feet: snapFeet(m[2]),
        width: clampInt(m[1], 1, 60, 5),
        height: 0,
        self: true,
      };
    }
    m =
      /(?:l[ií]nea|line)(?:\s+de\s+[\wáéíóúñ]+)?\s+(?:de\s+|that\s+is\s+)?(\d+)\s*(?:pies|ft\.?|feet)(?:\s+de\s+largo|\s+long)?\s*(?:,|y|and|that\s+is)?\s*(\d+)\s*(?:pies|ft\.?|feet)\s*(?:de\s+ancho|wide)/i.exec(
        s,
      ) ||
      /(\d+)[-\s]*(?:foot|ft\.?|pies?)[-\s]*(?:long)?(?:,\s*|\s+by\s+|\s+and\s+)?(\d+)[-\s]*(?:foot|ft\.?|pies?)[-\s]*wide\s+line/i.exec(
        s,
      );
    if (m) {
      return {
        kind: 'line',
        feet: snapFeet(m[1]),
        width: clampInt(m[2], 1, 60, 5),
        height: 0,
        self: true,
      };
    }
    if (!/\b(?:moves?|mueve|charges?|embiste|dash)\b[^.]{0,35}\b(?:line|l[ií]nea)\b/i.test(s)) {
      m = /(?:l[ií]nea|line)(?:\s+de\s+[\wáéíóúñ]+)?\s+(?:de\s+)?(\d+)\s*(?:pies|ft\.?|feet)/i.exec(s);
      if (m) return { kind: 'line', feet: snapFeet(m[1]), width: 5, height: 0, self: true };
    }

    // 3. Cylinder / Cilindro
    m =
      /(?:cilindro|cylinder)\s+[^.]{0,40}?(\d+)[-\s]*(?:pies|ft\.?|feet|foot)/i.exec(s) ||
      /(\d+)[-\s]*(?:foot|ft\.?|pies?)[-\s]*(?:radius|de\s+radio)?[^.]{0,30}?(?:cylinder|cilindro)/i.exec(s);
    if (m) {
      const h = /(\d+)[-\s]*(?:pies|ft\.?|feet|foot)[-\s]+(?:de\s+alto|high|tall)/i.exec(s);
      return {
        kind: 'cylinder',
        feet: snapFeet(m[1]),
        width: 0,
        height: clampInt(h?.[1] ?? 40, 1, 300, 40),
        self: /\b(?:centered on|centrado en|from the|del )\b/i.test(s),
      };
    }

    // 4. Cube / Cubo
    m =
      /(?:cubo|cube)\s+(?:de\s+)?(\d+)\s*(?:pies|ft\.?|feet)/i.exec(s) ||
      /(\d+)[-\s]*(?:foot|ft\.?|pies?)[-\s]*cube/i.exec(s);
    if (m) {
      return {
        kind: 'cube',
        feet: snapFeet(m[1]),
        width: 0,
        height: 0,
        self: /\b(?:emanat|originat|centered on (?:it|the)|centrado en|from (?:it|the))\b/i.test(s),
      };
    }

    // 5. Wall / Muro
    m = /(?:muro|wall)\s+[^.]{0,60}?(\d+)\s*(?:pies|ft\.?|feet)\s*(?:de\s+largo|long)/i.exec(s);
    if (m) {
      const thick = /(\d+)[-\s]*(?:foot|ft\.?|pies?)\s*(?:thick|de\s+grosor|wide|de\s+ancho)/i.exec(s);
      return {
        kind: 'wall',
        feet: snapFeet(m[1]),
        width: clampInt(thick?.[1] ?? 5, 1, 60, 5),
        height: 0,
        self: false,
      };
    }

    // 6. Sphere / Radius / Self-centered burst
    m = /(\d+)[-\s]*(?:foot|ft\.?|pies?)[-\s]*diameter\s+(?:sphere|esfera|cloud|nube|circle|c[ií]rculo)/i.exec(s);
    if (m) {
      return {
        kind: 'circle',
        feet: snapFeet(Math.round(Number(m[1]) / 2)),
        width: 0,
        height: 0,
        self: false,
      };
    }
    m =
      /(?:esfera|sphere|nube|cloud|explosi[oó]n|burst|onda|wave|c[ií]rculo|circle|aura)[^.]{0,30}?\bde\s+(\d+)\s*(?:pies|ft\.?|feet)\s+de\s+radio/i.exec(
        s,
      ) ||
      /(?:radio|radius)\s+(?:de\s+)?(\d+)\s*(?:pies|ft\.?|feet)/i.exec(s) ||
      /(\d+)[-\s]*(?:foot|ft\.?|pies?)[-\s]*(?:radius)?\s*(?:sphere|esfera|radius|radio|cloud|nube|burst|circle|c[ií]rculo)/i.exec(
        s,
      ) ||
      /(?:esfera|sphere)\s+de\s+(\d+)\s*(?:pies|ft\.?|feet)/i.exec(s);
    if (m) {
      const rangedPoint =
        /\b(?:within|a)\s+\d+\s*(?:pies|ft\.?|feet)\s+(?:of|de)\s+(?:it|the)\b[^.]{0,40}\b(?:point|punto|spot|sphere|esfera|burst|explosi[oó]n)/i.test(
          s,
        ) || /\b(?:point|punto|spot)\b[^.]{0,30}\b(?:see|ver)\b/i.test(s);
      return {
        kind: 'circle',
        feet: snapFeet(m[1]),
        width: 0,
        height: 0,
        self: !rangedPoint && /\b(?:emanat|centered on|centrad[oa] en|from (?:it|the)|de\s+\w+\s+emana)\b/i.test(s),
      };
    }
    m =
      /(?:cada|each|every|all|cualquier|any)\s+(?:otra\s+|other\s+)?(?:criaturas?|creatures?)\s+(?:[^.]{0,45}?)(?:a|within|en\s+un\s+radio\s+de)\s+(\d+)\s*(?:pies|ft\.?|feet)(?:\s+o\s+menos)?\s*(?:de|del|of\s+(?:it|the))/i.exec(
        s,
      );
    if (m && Number(m[1]) <= 60) {
      return { kind: 'circle', feet: snapFeet(m[1]), width: 0, height: 0, self: true };
    }

    return null;
  }

  function parseRecharge(name) {
    const s = String(name || '');
    if (/recarg[ae]?\s*4\s*[-–]\s*6|recharg\w*\s*4\s*[-–]\s*6/i.test(s)) return '4-6';
    if (/recarg[ae]?\s*5\s*[-–]\s*6|recharg\w*\s*5\s*[-–]\s*6/i.test(s)) return '5-6';
    if (/recarg[ae]?\s*6\b|recharg\w*\s*6\b/i.test(s)) return '6';
    if (/\b1\s*\/\s*(?:d[ií]a|day)\b|descanso\s+(?:corto\s+o\s+)?largo|short\s+or\s+long\s+rest|long\s+rest/i.test(s))
      return '1/day';
    return '';
  }

  const BREATH_RE = /\b(?:aliento|breath)\b/i;
  const AREA_WORD_RE =
    /\b(cono|cone|l[ií]nea|line|esfera|sphere|radio|radius|cubo|cube|cilindro|cylinder|muro|wall)\b/i;

  const SAVE_ABILITY_MAP = {
    fuerza: 'str',
    strength: 'str',
    str: 'str',
    fue: 'str',
    destreza: 'dex',
    dexterity: 'dex',
    dex: 'dex',
    des: 'dex',
    constitucion: 'con',
    constitution: 'con',
    con: 'con',
    inteligencia: 'int',
    intelligence: 'int',
    int: 'int',
    sabiduria: 'wis',
    wisdom: 'wis',
    wis: 'wis',
    sab: 'wis',
    carisma: 'cha',
    charisma: 'cha',
    cha: 'cha',
    car: 'cha',
  };
  const SAVE_ABIL_FULL =
    '(?:fuerza|destreza|constitucion|inteligencia|sabiduria|carisma|strength|dexterity|constitution|intelligence|wisdom|charisma)';
  const SAVE_ABIL_ANY =
    '(?:fuerza|destreza|constitucion|inteligencia|sabiduria|carisma|strength|dexterity|constitution|intelligence|wisdom|charisma|str|dex|con|int|wis|cha)';
  const SAVE_ES_RE = new RegExp(
    '(?:tirada\\s+de\\s+)?salvacion\\s+de\\s+(' +
      SAVE_ABIL_FULL +
      ')(?:\\s+o\\s+(?:de\\s+)?' +
      SAVE_ABIL_FULL +
      ')?\\s+(?:con\\s+)?(?:cd|dc)\\s*(\\d{1,2})\\b',
    'i',
  );
  const SAVE_EN_RE = new RegExp(
    '\\b(?:dc|cd)\\s*(\\d{1,2})\\s+(' +
      SAVE_ABIL_ANY +
      ')(?:\\s+or\\s+' +
      SAVE_ABIL_ANY +
      ')?\\s+(?:saving\\s+throw|save)\\b',
    'i',
  );
  const SAVE_PAREN_RE = new RegExp(
    '\\b(' + SAVE_ABIL_ANY + ')\\s+(?:saving\\s+throw|save)\\s*\\(\\s*(?:dc|cd)\\s*(\\d{1,2})\\s*\\)',
    'i',
  );
  const SAVE_ONGOING_RE =
    /^\s*(?:al\s+(?:comienzo|inicio|final)\s+de\s+cada|at\s+the\s+(?:start|end)\s+of\s+each|after\s+each\s+attack|cada\s+\d+|every\s+\d+|por\s+cada\s+\d+)/i;
  const SAVE_HALF_RE =
    /\b(?:(?:la\s+)?mitad(?:\s+del?\s+dano)?\s+si\s+(?:la\s+|lo\s+)?superan?|si\s+(?:(?:la|lo)\s+)?superan?(?:\s+la\s+salvacion)?,?\s+(?:(?:reciben?|recibiran?|sufren?|sufriran?)\s+)?(?:solo\s+)?(?:la\s+)?mitad|half\s+as\s+much(?:\s+damage)?\s+on\s+a\s+success(?:ful\s+(?:one|save))?|half\s+damage\s+on\s+a\s+success(?:ful\s+(?:one|save))?|on\s+a\s+success(?:ful\s+(?:one|save))?,?\s+(?:the\s+(?:target|creature)|a\s+creature|it)\s+takes?\s+half)\b/i;
  const SAVE_FAIL_SENT_RE =
    /^\s*(?:si\s+(?:la\s+)?fallan?\b|on\s+a\s+fail(?:ed\s+save|ure)\b|if\s+(?:it|the\s+(?:target|creature)|a\s+creature)\s+fails\s+the\s+saving\s+throw\b)/i;
  const SAVE_DMG_RE =
    /(?:\d+\s*\(\s*(\d+d\d+(?:\s*[+-]\s*\d+)?)\s*\)|(\d+d\d+(?:\s*[+-]\s*\d+)?))\s*(?:(?:puntos\s+)?de\s+dano(?:\s+de)?\s+([a-z]+)|([a-z]+)\s+damage)\b/gi;

  function extractSaveDamage(clause) {
    const cut = String(clause || '').split(
      /\b(?:(?:y|o)\s+la\s+mitad|(?:or|and)\s+half|si\s+(?:la\s+|lo\s+)?supera|on\s+a\s+success)/i,
    )[0];
    const out = [];
    SAVE_DMG_RE.lastIndex = 0;
    let m;
    while ((m = SAVE_DMG_RE.exec(cut))) {
      const dice = (m[1] || m[2]).replace(/\s+/g, '');
      const type = DAMAGE_MAP[m[3] || m[4]];
      if (!type || !SAVE_DICE_RE.test(dice)) continue;
      if (SAVE_ONGOING_RE.test(cut.slice(m.index + m[0].length))) continue;
      out.push([dice, type]);
    }
    return out;
  }

  function parseActionSave(text) {
    const clean = unaccent(text);
    const candidates = [
      [SAVE_ES_RE.exec(clean), 1, 2],
      [SAVE_EN_RE.exec(clean), 2, 1],
      [SAVE_PAREN_RE.exec(clean), 1, 2],
    ]
      .filter(([m]) => m)
      .sort((a, b) => a[0].index - b[0].index);
    if (!candidates.length) return null;
    const [match, abIdx, dcIdx] = candidates[0];
    const ability = SAVE_ABILITY_MAP[match[abIdx]];
    const dc = Number(match[dcIdx]);
    if (!ability || !Number.isInteger(dc) || dc < 1 || dc > 40) return null;

    const after = clean.slice(match.index + match[0].length);
    const para = after.split(/\n\s*\n|\n(?=[a-z][^.\n]{1,40}[.:]\s)/)[0];
    const sents = para
      .split(/(?<=[.!?])\s+|\n+/)
      .map(x => x.trim())
      .filter(Boolean);
    const s0 = sents[0] || '';
    const s1 = sents[1] || '';

    let dmg = extractSaveDamage(s0);
    if (!dmg.length && SAVE_FAIL_SENT_RE.test(s1) && !/\b(?:o\s+|or\s+|si\s+falla|on\s+a\s+fail)/i.test(s0)) {
      dmg = extractSaveDamage(s1);
    }
    const onSave = SAVE_HALF_RE.test(para) ? 'half' : 'none';
    return { dc: [ability, dc, onSave], dmg };
  }

  function sameDamageList(a, b) {
    const norm = list =>
      (Array.isArray(list) ? list : []).map(([d, t]) => [
        String(d ?? '').replace(/\s+/g, ''),
        normalizeDamageType(t) || unaccent(t).trim(),
      ]);
    const na = norm(a);
    const nb = norm(b);
    return na.length === nb.length && na.every((x, i) => x[0] === nb[i][0] && x[1] === nb[i][1]);
  }

  function resolveActionSave(action) {
    if (!action || typeof action !== 'object') return { dc: null, saveDmg: undefined };
    const hasExistingDc = Array.isArray(action.dc) && action.dc.length >= 2;
    const parsed = parseActionSave(action.d);
    const dc = hasExistingDc ? action.dc : parsed?.dc || null;
    let saveDmg;
    if (Object.hasOwn(action, 'saveDmg')) {
      saveDmg = action.saveDmg;
    } else if (dc) {
      if (action.atk !== undefined) {
        const rider = parsed?.dmg || [];
        saveDmg = sameDamageList(rider, action.dmg) ? undefined : rider;
      } else if (!(Array.isArray(action.dmg) && action.dmg.length > 0) && parsed?.dmg?.length) {
        saveDmg = parsed.dmg;
      }
    }
    return { dc, saveDmg };
  }

  function normalizeAction(action) {
    if (!action || typeof action !== 'object') return action;
    const { dc, saveDmg } = resolveActionSave(action);
    if (!(Array.isArray(action.dc) && action.dc.length >= 2) && dc) action.dc = dc;
    if (!Object.hasOwn(action, 'saveDmg') && saveDmg !== undefined) action.saveDmg = saveDmg;
    return action;
  }

  function normalizeMonster(monster) {
    if (!monster || typeof monster !== 'object') return monster;
    for (const sec of ['actions', 'bonus', 'mythic', 'reactions', 'legendary']) {
      for (const a of monster[sec] || []) normalizeAction(a);
    }
    return monster;
  }

  function normalizeBestiary(list) {
    for (const m of list || []) normalizeMonster(m);
    return list;
  }

  function parseSaveActions(monster, opts = {}) {
    const boardSpells = opts.boardSpells || root.BoardSpells;
    const actions = [];
    const unmatched = [];
    const slots = [
      ['action', 'actions'],
      ['bonus', 'bonus'],
      ['reaction', 'reactions'],
      ['legendary', 'legendary'],
    ];
    for (const [slot, sec] of slots) {
      for (const a of monster?.[sec] || []) {
        if (!a || a.atk !== undefined) continue;
        const { dc: rawDc, saveDmg } = resolveActionSave(a);
        if (!Array.isArray(rawDc) || rawDc.length < 2) continue;
        const ability = ABILITIES.includes(rawDc[0]) ? rawDc[0] : '';
        const dc = clampInt(rawDc[1], 1, 40, 0);
        if (!ability || !dc) continue;
        const dmg = normalizeDamageRows(saveDmg !== undefined ? saveDmg : a.dmg, {
          allowFlat: false,
          maxTotalDice: 60,
        });
        if (!dmg.length) continue;
        const area = parseArea(a.d);
        if (!area) {
          if (AREA_WORD_RE.test(a.d || '')) unmatched.push({ monsterId: monster.id, name: a.n, text: clip(a.d, 160) });
          continue;
        }
        const onSave = rawDc[2] === 'half' || (!rawDc[2] && /\b(?:mitad|half)\b/i.test(a.d || '')) ? 'half' : 'none';
        let recharge = parseRecharge(a.n) || parseRecharge(a.english);
        if (!recharge && slot !== 'legendary' && BREATH_RE.test(`${a.n || ''} ${a.english || ''}`)) {
          recharge = '5-6';
        }
        actions.push({
          name: clip(a.n, 120) || 'Acción de área',
          ability,
          dc,
          onSave,
          dmg,
          area,
          fx: pickFx(area.kind, dmg[0][1], area.self, boardSpells),
          recharge,
          slot,
        });
        if (actions.length >= 40) return { actions, unmatched };
      }
    }
    return { actions, unmatched };
  }

  // Índice cacheado de conjuros del catálogo (nombre en español, inglés e id).
  let cachedIndex = null;
  let cachedSize = -1;
  function spellIndex(spells) {
    const list = spells || root.Rules?.allSpells({ customSpells: [] }) || root.Catalog?.spells || [];
    if (spells == null && cachedIndex && cachedSize === list.length) return cachedIndex;
    const map = new Map();
    const add = (key, id) => {
      if (!key) return;
      const n = normSpell(key);
      if (n && !map.has(n)) map.set(n, id);
      const noApos = n.replace(/'/g, '');
      if (noApos && !map.has(noApos)) map.set(noApos, id);
    };
    for (const sp of list) {
      add(sp.name, sp.id);
      add(sp.english, sp.id);
      add(sp.id, sp.id);
    }
    if (list.some(sp => sp.id === 'blur')) add('desenfocar', 'blur');
    if (list.some(sp => sp.id === 'bestow-curse')) add('imponer maldicion', 'bestow-curse');
    if (spells == null) {
      cachedIndex = map;
      cachedSize = list.length;
    }
    return map;
  }

  function splitOutsideParens(s) {
    const out = [];
    let cur = '';
    let depth = 0;
    for (const ch of s) {
      if (ch === '(') depth++;
      else if (ch === ')') depth = Math.max(0, depth - 1);
      else if ((ch === ',' || ch === ';') && depth === 0) {
        out.push(cur);
        cur = '';
        continue;
      }
      cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  }

  function cleanSpellItem(raw) {
    let s = stripSoftHyphens(raw)
      .replace(/\([^)]*\)/g, '')
      .replace(/\*+/g, '')
      .replace(/\.$/, '')
      .trim();
    s = s.replace(/^(?:and|or|y|e|o)\s+/i, '').trim();
    return normSpell(s);
  }

  function lookupSpell(index, raw) {
    const key = cleanSpellItem(raw);
    if (!key) return null;
    const id = index.get(key) || index.get(key.replace(/'/g, ''));
    return { id: id || null, key };
  }

  function splitSpellPhrase(phrase, index) {
    const cleaned = stripSoftHyphens(phrase)
      .replace(/\([^)]*\)/g, '')
      .replace(/\*+/g, '')
      .replace(/^(?:the|el\s+conjuro|los\s+conjuros)\s+/i, '')
      .replace(/\s+(?:spells?|conjuros?)$/i, '')
      .trim();
    if (!cleaned) return [];
    const whole = lookupSpell(index, cleaned);
    if (whole?.id) return [whole];

    const out = [];
    for (const part of splitOutsideParens(cleaned)) {
      const direct = lookupSpell(index, part);
      if (direct?.id) {
        out.push(direct);
        continue;
      }
      const pieces = part.split(/(\s+(?:and|y|e)\s+)/i);
      for (let i = 0; i < pieces.length; i += 2) {
        if (i + 2 < pieces.length) {
          const joined = lookupSpell(index, pieces[i] + pieces[i + 1] + pieces[i + 2]);
          if (joined?.id) {
            out.push(joined);
            i += 2;
            continue;
          }
        }
        const hit = lookupSpell(index, pieces[i]);
        if (hit?.id) out.push(hit);
      }
    }
    return out;
  }

  const AT_WILL_PROSE_RE =
    /(?:can(?:\s+innately)?\s+cast|puede\s+lanzar(?:\s+de\s+forma\s+innata)?)\s+([^.;:\n]+?)\s+(?:at\s+will|a\s+voluntad)\b/gi;
  const PER_DAY_PROSE_RE =
    /(?:can(?:\s+innately)?\s+cast|puede\s+lanzar(?:\s+de\s+forma\s+innata)?)\s+([^.;:\n]+?)\s+(once|twice|thrice|\d+\s+times|una\s+vez|dos\s+veces|tres\s+veces)(?:\s+(?:each|cada\s+uno))?(?:\s+(?:per\s+day|a\s+day|al\s+d[ií]a|por\s+d[ií]a|without\s+expending\s+a\s+spell\s+slot|sin\s+gastar\s+un\s+espacio))/gi;

  function parseProseSpells(proseText, index) {
    const body = stripSoftHyphens(proseText);
    const out = [];
    let m;
    AT_WILL_PROSE_RE.lastIndex = 0;
    while ((m = AT_WILL_PROSE_RE.exec(body))) {
      for (const hit of splitSpellPhrase(m[1], index)) out.push({ ...hit, use: 'will' });
    }
    PER_DAY_PROSE_RE.lastIndex = 0;
    while ((m = PER_DAY_PROSE_RE.exec(body))) {
      const freq = m[2].toLowerCase();
      let n = 1;
      if (/^(?:twice|dos\s+veces)$/.test(freq)) n = 2;
      else if (/^(?:thrice|tres\s+veces)$/.test(freq)) n = 3;
      else if (/^\d+/.test(freq)) n = clampInt(parseInt(freq, 10), 1, 3, 1);
      const use = `${n}/day`;
      for (const hit of splitSpellPhrase(m[1], index)) out.push({ ...hit, use });
    }
    return out;
  }

  function parseSpellAbility(text, monster) {
    const clean = unaccent(text);
    for (const [re, ab] of ABILITY_WORDS) {
      if (re.test(clean)) return ab;
    }
    const ab = monster?.ab || [10, 10, 10, 10, 10, 10];
    return ['int', 'wis', 'cha'].reduce((best, k) =>
      ab[ABILITIES.indexOf(k)] > ab[ABILITIES.indexOf(best)] ? k : best,
    );
  }

  function parseSingleSpellTrait(name, text, index) {
    const body = stripSoftHyphens(text);
    const m =
      /(?:puede lanzar|can innately cast|casts)\s+([^.,(\n]+?)(?:\s+de forma innata|\s*\(|,|\.|\s+(?:using|requiring|con)\b)/i.exec(
        body,
      );
    if (!m) return [];
    const hit = lookupSpell(index, m[1]);
    if (!hit) return [];
    const perDay = /(\d+)\s*\/\s*(?:d[ií]a|day)/i.exec(name || body);
    const use = perDay ? clampInt(perDay[1], 1, 3, 1) + '/day' : '1/day';
    return [{ ...hit, use }];
  }

  function parseSpellLine(head, listText, slots, index) {
    const h = unaccent(head)
      .replace(/^[-•*]+\s*/, '')
      .trim();
    let use = null;
    let m;
    if (/^(?:trucos?|cantrips?)(?:\s*\([^)]*\))?$/i.test(h)) {
      use = 'will';
    } else if (/^(?:a\s+voluntad|at\s+will)(?:\s*\([^)]*\))?$/i.test(h)) {
      use = 'will';
    } else if (
      (m = /^(\d+)\s*(?:each\s*\/\s*day|\/\s*(?:dia|day)(?:\s+(?:each|cada\s+uno|c\/u))?)(?:\s*\([^)]*\))?$/i.exec(h))
    ) {
      use = clampInt(m[1], 1, 3, 1) + '/day';
    } else if (
      (m =
        /^(?:(?:nivel|level)\s*(\d+)|(\d+)(?:st|nd|rd|th)(?:\s*[-–]\s*(\d+)(?:st|nd|rd|th))?\s+level)(?:\s*\(([^)]*)\))?$/i.exec(
          h,
        ))
    ) {
      const lvl = Number(m[3] || m[1] || m[2]);
      const note = m[4] || '';
      if (/a\s+voluntad|at\s+will/i.test(note)) {
        use = 'will';
      } else {
        const slotMatch = /(\d+)\s+(?:[\w-]+\s+)?(?:espacios?|slots?)/i.exec(note);
        if (lvl >= 1 && lvl <= 9 && slotMatch) {
          slots[lvl - 1] = Math.max(slots[lvl - 1], clampInt(slotMatch[1], 0, 99, 0));
        }
        use = 'slot';
      }
    }
    if (!use) return null;
    const cleanList = listText.split(/\s+\*\s*[A-ZÁÉÍÓÚÑ]/)[0];
    const items = [];
    for (const part of splitOutsideParens(cleanList)) {
      const hit = lookupSpell(index, part);
      if (hit) items.push({ ...hit, use });
    }
    return items;
  }

  function looksLikeSpellListLine(line) {
    const t = String(line || '').trim();
    if (!t || /^\*/.test(t)) return false;
    const colon = t.indexOf(':');
    if (colon >= 0 && !t.slice(colon + 1).trim()) return false;
    if (colon > 0 && colon <= 50 && t.slice(colon + 1).trim().length > 0) return true;
    return /^[-•]\s*\S|^(?:at\s+will|a\s+voluntad|cantrips?|trucos?|level\s*\d|nivel\s*\d|\d+(?:st|nd|rd|th)\s+level|\d+\s*(?:each\s*)?\/\s*(?:day|d[ií]a))/i.test(
      t,
    );
  }

  const USE_RANK = { will: 0, slot: 1, '3/day': 2, '2/day': 3, '1/day': 4 };
  const SEG_RE =
    /(?=(?:At\s+will|A\s+voluntad|Trucos?(?:\s*\([^)]*\))?|Cantrips?(?:\s*\([^)]*\))?|(?:Nivel|Level)\s*\d+(?:\s*\([^)]*\))?|\d+(?:st|nd|rd|th)(?:\s*[-–]\s*\d+(?:st|nd|rd|th))?\s+level(?:\s*\([^)]*\))?|\d+\s*(?:each\s*\/\s*day|\/\s*(?:day|d[ií]a)(?:\s+(?:each|cada\s+uno|c\/u))?))\s*:)/i;

  function parseSpellcasting(monster, spellsArg) {
    const index = spellIndex(spellsArg);
    const sources = [
      ...(monster?.traits || []).map(t => (Array.isArray(t) ? t : [t.n, t.d])),
      ...(monster?.actions || []).map(a => [a.n, a.d]),
    ].filter(([n, d]) => /lanzamiento de conjuros|spellcasting/i.test(n || '') && d);

    const matched = [];
    const unmatched = [];
    const unparsedLines = [];
    const spellMap = new Map();
    const slots = Array(9).fill(0);
    let chosenMeta = null;

    for (const [name, rawText] of sources) {
      const text = stripSoftHyphens(rawText);
      const isInnate = /innat/i.test(name) || /innat|de forma innata/i.test(text);
      const ability = parseSpellAbility(text, monster);
      const prof = profOfCr(monster?.cr ?? 0);
      const abMod = mod((monster?.ab || [])[ABILITIES.indexOf(ability)] ?? 10);
      const dcMatch =
        /(?:cd(?:\s+de\s+salvaci[oó]n(?:\s+de\s+conjuros?)?)?|salvaci[oó]n\s+de\s+conjuro\s+cd|spell\s+save\s+dc|save\s+dc)\s*[:=]?\s*(\d+)/i.exec(
          text,
        );
      const dc = clampInt(dcMatch ? dcMatch[1] : 8 + prof + abMod, 1, 40, 10);
      const atkMatch = /([+-]\s*\d+)\s*(?:al\s+ataque|a\s+impactar|to\s+hit)/i.exec(text);
      const attack = clampInt(atkMatch ? atkMatch[1].replace(/\s+/g, '') : dc - 8, -30, 40, 2);
      const lvlMatch = /(?:nivel|level)\s+(\d+)|(\d+)(?:st|nd|rd|th)[-\s]*level\s+spellcaster/i.exec(text);
      const casterLevel = clampInt(lvlMatch ? lvlMatch[1] || lvlMatch[2] : 0, 0, 30, 0);

      const lineEntries = [];
      let proseParts = [];
      let sourceUnparsed = [];
      const lines = text.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const trimmed = lines[i].trim();
        if (!trimmed) continue;
        const colon = trimmed.indexOf(':');
        const parsed =
          colon >= 0 ? parseSpellLine(trimmed.slice(0, colon), trimmed.slice(colon + 1), slots, index) : null;
        if (parsed !== null) {
          lineEntries.push(...parsed);
        } else {
          proseParts.push(trimmed);
          if (i > 0 && looksLikeSpellListLine(trimmed)) {
            sourceUnparsed.push({ monsterId: monster.id, trait: name, line: clip(trimmed, 160) });
          }
        }
      }
      // Acciones como las de MPMM o Bone Naga ponen varias listas en una sola línea.
      if (!lineEntries.length) {
        const segments = text.split(SEG_RE);
        for (const seg of segments) {
          const colon = seg.indexOf(':');
          if (colon < 0) continue;
          const head = seg.slice(0, colon);
          const listText = seg
            .slice(colon + 1)
            .split(/\n|\.\s+|\s+\*\s*[A-ZÁÉÍÓÚÑ]|\s+(?:Si\s+era|If\s+|The\s+following)\b/)[0];
          const parsed = parseSpellLine(head, listText, slots, index);
          if (parsed !== null) lineEntries.push(...parsed);
        }
        if (lineEntries.length) {
          proseParts = [segments[0]];
          sourceUnparsed = [];
        }
      }

      const proseEntries = parseProseSpells(proseParts.join('\n'), index);
      const lineBest = new Map();
      for (const e of lineEntries) {
        if (!e.id) continue;
        const prev = lineBest.get(e.id);
        if (!prev || USE_RANK[e.use] < USE_RANK[prev]) lineBest.set(e.id, e.use);
      }
      let parsedEntries = [...lineEntries];
      for (const pe of proseEntries) {
        if (!pe.id) continue;
        const prev = lineBest.get(pe.id);
        if (!prev || USE_RANK[pe.use] < USE_RANK[prev]) {
          lineBest.set(pe.id, pe.use);
          parsedEntries.push(pe);
        }
      }

      if (!parsedEntries.length && isInnate) {
        parsedEntries = parseSingleSpellTrait(name, text, index);
      }
      unparsedLines.push(...sourceUnparsed);

      if (!parsedEntries.length) continue;

      let blockHasMatched = false;
      for (const entry of parsedEntries) {
        if (entry.id) {
          blockHasMatched = true;
          matched.push(entry.id);
          const prev = spellMap.get(entry.id);
          if (!prev || USE_RANK[entry.use] < USE_RANK[prev]) spellMap.set(entry.id, entry.use);
        } else {
          unmatched.push(entry.key);
        }
      }
      if (blockHasMatched && (!chosenMeta || (chosenMeta.isInnate && !isInnate))) {
        chosenMeta = { ability, dc, attack, casterLevel, isInnate };
      }
    }

    if (!spellMap.size || !chosenMeta) return { spellcasting: null, matched, unmatched, unparsedLines };

    // Si un conjuro pide 'slot' pero no se encontraron espacios en el bloque (ej. formato resumido), pasarlo a '1/day'.
    const hasSlots = slots.some(n => n > 0);
    const spells = [...spellMap.entries()]
      .slice(0, 60)
      .map(([id, use]) => ({ id, use: use === 'slot' && !hasSlots ? '1/day' : use }));

    return {
      spellcasting: {
        ability: chosenMeta.ability,
        dc: chosenMeta.dc,
        attack: chosenMeta.attack,
        casterLevel: chosenMeta.casterLevel,
        slots,
        spells,
      },
      matched,
      unmatched,
      unparsedLines,
    };
  }

  function normalizeSize(raw) {
    if (SIZES.includes(raw)) return raw;
    const parts = String(raw || '')
      .split('/')
      .map(p => p.trim())
      .filter(p => SIZES.includes(p));
    return parts.at(-1) || 'Mediano';
  }

  function resolveMini(monster, creatures = root.CreatureMiniatures) {
    if (!creatures?.options) return null;
    const names = [monster?.name, monster?.english].filter(Boolean);
    let resolved = null;
    for (const name of names) {
      const hit = creatures.resolve?.(name);
      if (hit?.id && hit.id !== 'sigil' && Object.hasOwn(creatures.options, hit.id)) {
        resolved = hit;
        break;
      }
    }
    if (!resolved) return null;
    const forms = creatures.forms?.(resolved.id) || [];
    if (!forms.length) return { model: resolved.id };
    let form = resolved.age || resolved.variant;
    if (form === undefined) {
      const size = normalizeSize(monster.size);
      const sel = creatures.selection?.(monster.name || monster.english, resolved.id, null, FOOTPRINTS[size]);
      form = sel?.age || sel?.variant || '';
    }
    if (form && !forms.some(f => (f.age || f.variant) === form)) form = '';
    return { model: resolved.id, form };
  }

  function parseMovement(raw) {
    const result = { walk: 0, fly: 0, swim: 0, climb: 0, burrow: 0, hover: /estacion|hover/i.test(raw || '') };
    const keys = ['walk', 'fly', 'swim', 'climb', 'burrow'];
    for (const part of unaccent(raw).split(/[,;]/)) {
      const n = /\d+/.exec(part);
      if (!n) continue;
      const idx = [/vol|vuel|fly/, /nad|swim/, /trep|escal|climb/, /excav|burrow/].findIndex(re => re.test(part));
      result[keys[idx + 1]] = clampInt(n[0], 0, 500, 0);
    }
    return result;
  }

  function parseSaveBonuses(raw) {
    const out = {};
    for (const part of String(raw || '').split(/[,;]/)) {
      const m = /^(.+?)\s*([+−-]\s*\d+)$/.exec(unaccent(part.trim()));
      const key = m && SAVE_ABBREV[m[1].trim()];
      if (key) out[key] = clampInt(m[2].replace('−', '-').replace(/\s+/g, ''), -30, 40, 0);
    }
    return out;
  }

  function parseSkillBonuses(raw) {
    const out = {};
    for (const part of String(raw || '').split(/[,;]/)) {
      const m = /^(.+?)\s*([+−-]\s*\d+)$/.exec(unaccent(part.trim()));
      const key = m && SKILL_ALIASES[m[1].trim()];
      if (key) out[key] = clampInt(m[2].replace('−', '-').replace(/\s+/g, ''), -30, 40, 0);
    }
    return out;
  }

  function parseAttacks(monster) {
    const attacks = [];
    let multiattack = 1;
    const slots = [
      ['action', 'actions'],
      ['bonus', 'bonus'],
      ['reaction', 'reactions'],
      ['legendary', 'legendary'],
    ];
    for (const [slot, sec] of slots) {
      for (const a of monster?.[sec] || []) {
        if (slot === 'action' && /^(?:ataque m[uú]ltiple|multiattack)\b/i.test(a.n || '')) {
          const m = /\b(two|dos|three|tres|four|cuatro|five|cinco|six|seis)\b/i.exec(a.d || '');
          if (m) multiattack = Math.max(multiattack, MULTIATTACK_WORDS[m[1].toLowerCase()] || 1);
          continue;
        }
        if (a?.atk === undefined || !a.dmg?.length) continue;
        const dmg = normalizeDamageRows(a.dmg, { allowFlat: true, maxTotalDice: 0 });
        if (!dmg.length) continue;
        const text = String(a.d || '');
        const ranged = /\b(?:a distancia|ranged)\b/i.test(text) && !/\b(?:cuerpo a cuerpo|melee)\b/i.test(text);
        const pair = /(?:distancia|alcance|range)\s+(\d+)\s*\/\s*(\d+)/i.exec(text);
        const singleRange = /(?:distancia|range)\s+(\d+)/i.exec(text);
        let range = null;
        if (pair) {
          const r1 = clampInt(pair[1], 5, 5280, 30);
          const r2 = clampInt(pair[2], r1, 5280, r1);
          range = [r1, r2];
        } else if (ranged && singleRange) {
          const r1 = clampInt(singleRange[1], 5, 5280, 30);
          range = [r1, r1];
        }
        if (ranged && !range) continue;
        const reachMatch = /(?:alcance|reach)\s+(\d+)/i.exec(text);
        const reach = ranged ? 0 : clampInt(reachMatch ? reachMatch[1] : 5, 5, 500, 5);
        attacks.push({
          name: clip(a.n, 120) || 'Ataque',
          kind: ranged ? 'ranged' : 'melee',
          atk: clampInt(a.atk, -30, 40, 0),
          reach,
          range,
          dmg,
          magical: /m[aá]gic[ao]|magical|ataque de conjuro|spell attack/i.test(text),
          slot,
        });
        if (attacks.length >= 40) return { attacks, multiattack };
      }
    }
    return { attacks, multiattack };
  }

  function parseDefenses(monster, defensesApi = root.Defenses) {
    const old = defensesApi?.monsterTraits?.(monster) || {};
    const valid = new Set(Object.keys(DAMAGE_MAP));
    const pick = list => [...new Set((list || []).filter(t => valid.has(t)))].slice(0, 13);
    const conditions = [
      ...new Set(
        String(monster?.cimm || '')
          .split(/[,;]/)
          .map(s => clip(s, 80))
          .filter(Boolean),
      ),
    ].slice(0, 20);
    return {
      resist: pick([...(old.resist || []), ...(old.weapon || []).filter(w => w.kind === 'resist').map(w => w.type)]),
      immune: pick(old.immune),
      vulnerable: pick(old.vulnerable),
      conditions,
      magicBypass: (old.weapon || []).some(w => w.kind === 'resist' && w.nonmagical),
      ...((old.weapon || []).some(w => w.kind === 'resist' && w.silver) ? { silverBypass: true } : {}),
    };
  }

  function toCreature(monster, opts = {}) {
    if (!monster || typeof monster !== 'object') throw Error('Monstruo inválido.');
    const cr = monster.cr in (root.Homebrew?.CR_XP || { 0: 10 }) ? Number(monster.cr) : 0;
    const rawHd = String(monster.hd || '').replace(/\s+/g, '');
    const hd = /^\d{1,2}d(4|6|8|10|12|20)([+-]\d{1,3})?$/.test(rawHd) ? rawHd : '';
    const { actions: saveActions } = parseSaveActions(monster, opts);
    const { spellcasting } = parseSpellcasting(monster, opts.spells);
    const { attacks, multiattack } = parseAttacks(monster);
    const mini = resolveMini(monster, opts.creatures);
    const prose = (list, max) =>
      (list || [])
        .map(row => {
          const n = Array.isArray(row) ? row[0] : row?.n;
          const d = Array.isArray(row) ? row[1] : row?.d;
          return n || d ? [clip(n || 'Rasgo', 120), clip(d || '', 3000)] : null;
        })
        .filter(Boolean)
        .slice(0, max);

    return {
      id: monster.id,
      name: clip(monster.name, 120) || 'Criatura',
      size: normalizeSize(monster.size),
      type: clip(monster.type || 'monstruosidad', 60).toLowerCase() || 'monstruosidad',
      align: clip(monster.align || 'sin alineamiento', 60) || 'sin alineamiento',
      cr,
      ac: clampInt(monster.ac, 1, 40, 10),
      acNote: clip(monster.acNote || monster.acDetails || '', 120),
      hp: clampInt(monster.hp, 1, 2000, 10),
      hd,
      movement: parseMovement(monster.speed),
      ab: Array.from({ length: 6 }, (_, i) => clampInt(monster.ab?.[i], 1, 30, 10)),
      saveBonuses: parseSaveBonuses(monster.saves),
      skillBonuses: parseSkillBonuses(monster.skills),
      senses: clip(monster.senses || '', 200),
      lang: clip(monster.lang || '—', 200) || '—',
      attacks,
      multiattack,
      saveActions,
      spellcasting,
      mini,
      defenses: parseDefenses(monster, opts.defenses),
      traits: prose(monster.traits, 20),
      actions: prose(monster.actions, 20),
      bonus: prose(monster.bonus, 10),
      reactions: prose(monster.reactions, 10),
      legendary: prose(monster.legendary, 10),
    };
  }

  function qualifies(monster, opts = {}) {
    if (!monster || typeof monster !== 'object') return false;
    if (parseSaveActions(monster, opts).actions.length > 0) return true;
    return Boolean(parseSpellcasting(monster, opts.spells).spellcasting);
  }

  root.BestiaryBlocks = {
    FX_TABLE,
    qualifies,
    toCreature,
    parseSaveActions,
    parseSpellcasting,
    parseArea,
    parseActionSave,
    resolveActionSave,
    normalizeAction,
    normalizeMonster,
    normalizeBestiary,
    resolveMini,
    pickFx,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.BestiaryBlocks;
})(typeof window === 'undefined' ? globalThis : window);
