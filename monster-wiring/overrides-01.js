/* Ajustes de cableado de monstruos, lote 01 (ver monster-wiring-overrides.js para el formato). */
(function (root) {
  'use strict';
  Object.assign(root.MonsterWiringOverrides, {
    'air-elemental': {
      saveActionsAdd: [
        {
          name: 'Torbellino',
          ability: 'str',
          dc: 13,
          onSave: 'half',
          dmg: [['3d8+2', 'contundente']],
          area: { kind: 'circle', feet: 5, width: 0, height: 0, self: true },
          recharge: '',
        },
      ],
    },
    behir: {
      reviewed: true,
      note: 'Tragar no es una salvación contra objetivos: la CD 14 es del behir para no regurgitar y los 6d6 de ácido son daño continuo al inicio de su turno.',
    },
    bulette: {
      saveActionsAdd: [
        {
          name: 'Salto mortal',
          ability: 'str',
          dc: 16,
          onSave: 'half',
          dmg: [
            ['3d6+4', 'contundente'],
            ['3d6+4', 'cortante'],
          ],
          area: { kind: 'circle', feet: 5, width: 0, height: 0, self: true },
          recharge: '',
        },
      ],
    },
    ettercap: {
      reviewed: true,
      note: 'Telaraña es un ataque a distancia que solo restringe al objetivo, sin daño.',
    },
    'gelatinous-cube': {
      saveActionsAdd: [
        {
          name: 'Engullir',
          ability: 'dex',
          dc: 12,
          onSave: 'none',
          dmg: [['3d6', 'ácido']],
          area: { kind: 'circle', feet: 5, width: 0, height: 0, self: true },
          recharge: '',
        },
      ],
    },
    'giant-spider': {
      reviewed: true,
      note: 'Telaraña es un ataque a distancia que solo restringe al objetivo, sin daño.',
    },
    'guardian-naga': {
      attacksAdd: [
        {
          name: 'Escupir veneno',
          kind: 'ranged',
          atk: 8,
          reach: 0,
          range: [15, 30],
          dmg: [['10d8', 'veneno']],
          magical: false,
        },
      ],
      note: 'Al impactar con Escupir veneno, el objetivo tira salvación de CON CD 15 para recibir la mitad del daño.',
    },
    kraken: {
      saveActionsAdd: [
        {
          name: 'Tormenta de relámpagos',
          ability: 'dex',
          dc: 23,
          onSave: 'half',
          dmg: [['4d10', 'relámpago']],
          area: null,
          recharge: '',
        },
      ],
      reviewed: true,
      note: 'Las acciones legendarias «Ataque de tentáculo o Arrojar» y «Tormenta de relámpagos (cuesta 2 acciones)» remiten a las acciones principales y no tienen tirada de ataque ni daño propio.',
    },
    lamia: {
      reviewed: true,
      note: 'Toque embriagador aplica una maldición sin daño (desventaja en salvaciones de SAB y pruebas de característica).',
    },
    octopus: {
      reviewed: true,
      note: 'Nube de tinta solo oscurece el área bajo el agua y permite Correr como acción adicional, sin ataque ni daño.',
    },
    otyugh: {
      saveActionsAdd: [
        {
          name: 'Golpe de tentáculo',
          ability: 'con',
          dc: 14,
          onSave: 'half',
          dmg: [['2d6+3', 'contundente']],
          area: null,
          recharge: '',
        },
      ],
    },
    roper: {
      reviewed: true,
      note: 'Zarcillo es un ataque cuerpo a cuerpo a 50 pies que solo agarra y restringe al objetivo, sin daño.',
    },
    'rug-of-smothering': {
      reviewed: true,
      note: 'Asfixiar solo agarra, restringe y ciega al impactar; el daño (2d6+3 contundente) es continuo al comienzo de cada turno del objetivo.',
    },
    'shambling-mound': {
      saveActionsAdd: [
        {
          name: 'Engullir',
          ability: 'con',
          dc: 14,
          onSave: 'none',
          dmg: [['2d8+4', 'contundente']],
          area: null,
          recharge: '',
        },
      ],
      note: 'Engullir se resuelve al inicio de cada turno del montículo sobre la criatura engullida.',
    },
    'succubus-incubus': {
      saveActionsAdd: [
        {
          name: 'Beso drenante',
          ability: 'con',
          dc: 15,
          onSave: 'half',
          dmg: [['5d10+5', 'psíquico']],
          area: null,
          recharge: '',
        },
      ],
    },
    'vampire-vampire': {
      reviewed: true,
      note: 'Las acciones legendarias Moverse y Mordisco (cuesta 2 acciones) son movimiento o remiten al ataque base de Mordisco sin daño propio.',
    },
    'vampire-bat': {
      reviewed: true,
      note: 'Las acciones legendarias son movimiento (Moverse) o remiten a ataques base sin estadísticas propias en esa sección.',
    },
    'vampire-mist': {
      reviewed: true,
      note: 'En forma de niebla el vampiro no puede realizar acciones ni ataques; las entradas legendarias no llevan daño propio.',
    },
    'water-elemental': {
      saveActionsAdd: [
        {
          name: 'Arrollar',
          ability: 'str',
          dc: 15,
          onSave: 'none',
          dmg: [['2d8+4', 'contundente']],
          area: { kind: 'circle', feet: 5, width: 0, height: 0, self: true },
          recharge: '',
        },
      ],
    },
    'book-68087507bf448aff-alma-de-dragon': {
      attacksAdd: [
        {
          name: "Orb of Dragon's Breath (3/Day)",
          kind: 'ranged',
          atk: 7,
          reach: 0,
          range: [90, 90],
          dmg: [['6d8', 'fuego']],
          magical: true,
        },
      ],
      note: "Orb of Dragon's Breath (3/Day) hace 6d8 del tipo de resistencia del alma de dragón (ácido, frío, fuego, relámpago o veneno; configurado como fuego por defecto).",
    },
    'book-68087507bf448aff-colmillo-de-dragon': {
      attacksAdd: [
        {
          name: "Orb of Dragon's Breath (2/Day)",
          kind: 'ranged',
          atk: 5,
          reach: 0,
          range: [50, 50],
          dmg: [['5d8', 'fuego']],
          magical: true,
        },
      ],
      note: "Orb of Dragon's Breath (2/Day) hace 5d8 del tipo de resistencia del colmillo de dragón (ácido, frío, fuego, relámpago o veneno; configurado como fuego por defecto).",
    },
    'book-1afbf0a7c61664c7-alip': {
      saveActionsAdd: [
        {
          name: 'Whispers of Compulsion',
          ability: 'wis',
          dc: 14,
          onSave: 'none',
          dmg: [['2d8+3', 'psíquico']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-1afbf0a7c61664c7-subjefe-hombre-lagarto': {
      saveActionsAdd: [
        {
          name: 'Jaws of Semuanya (Recharge 5-6)',
          ability: 'dex',
          dc: 13,
          onSave: 'half',
          dmg: [['5d8', 'perforante']],
          area: null,
          recharge: '5-6',
        },
      ],
    },
    'book-1afbf0a7c61664c7-aire': {
      attacksAdd: [
        {
          name: 'Golpe de relámpago (Recarga 6)',
          kind: 'melee',
          atk: 7,
          reach: 5,
          range: null,
          dmg: [
            ['1d8+4', 'fuerza'],
            ['4d8', 'relámpago'],
          ],
          magical: false,
          recharge: '6',
        },
      ],
      reviewed: true,
      note: 'Es un ataque de mangual (Recarga 6) con 4d8 de relámpago extra al impactar; la salvación de CON CD 13 solo evita el aturdimiento.',
    },
    'book-415b8e2bcdff9cbc-acererak': {
      saveActionsAdd: [
        {
          name: 'Perturbar la vida (cuesta 3 acciones)',
          ability: 'con',
          dc: 20,
          onSave: 'half',
          dmg: [['12d6', 'necrótico']],
          area: { kind: 'circle', feet: 20, width: 0, height: 0, self: true },
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-415b8e2bcdff9cbc-atropal': {
      saveActionsAdd: [
        {
          name: 'Drenar vida',
          ability: 'con',
          dc: 19,
          onSave: 'half',
          dmg: [['8d8', 'necrótico']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-415b8e2bcdff9cbc-bodak': {
      saveActionsAdd: [
        {
          name: 'Withering Gaze',
          ability: 'con',
          dc: 13,
          onSave: 'half',
          dmg: [['4d10', 'necrótico']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-415b8e2bcdff9cbc-hechicero-escamoso-kobold': {
      attacksAdd: [
        {
          name: 'Chromatic Bolt',
          kind: 'ranged',
          atk: 4,
          reach: 0,
          range: [60, 60],
          dmg: [['2d6+2', 'fuego']],
          magical: true,
        },
      ],
      note: 'Chromatic Bolt permite elegir el tipo de daño entre ácido, frío, fuego, relámpago, veneno o trueno (configurado como fuego por defecto).',
    },
    'book-415b8e2bcdff9cbc-salamandra-flamigera-guerrera': {
      saveActionsAdd: [
        {
          name: 'Spit Fire (Recharges after a Short or Long Rest)',
          ability: 'dex',
          dc: 11,
          onSave: 'half',
          dmg: [['2d8', 'fuego']],
          area: null,
          recharge: '1/day',
        },
      ],
    },
    'book-415b8e2bcdff9cbc-sucarate': {
      saveActionsAdd: [
        {
          name: 'Psychic Crush (Recharge 5-6)',
          ability: 'wis',
          dc: 11,
          onSave: 'none',
          dmg: [['5d6', 'psíquico']],
          area: null,
          recharge: '5-6',
        },
      ],
    },
    'book-415b8e2bcdff9cbc-cuentapesadillas-yuan-ti': {
      saveActionsAdd: [
        {
          name: 'Invoke Nightmare (Recharges after a Short or Long Rest)',
          ability: 'int',
          dc: 13,
          onSave: 'none',
          dmg: [['2d10', 'psíquico']],
          area: null,
          recharge: '1/day',
        },
      ],
    },
    'book-c2960b82d1efe861-duquesa-thalamra-vanthampur': {
      attacksAdd: [
        {
          name: 'Golpe sin armas',
          kind: 'melee',
          atk: 5,
          reach: 5,
          range: null,
          dmg: [['4', 'contundente']],
          magical: false,
        },
      ],
      saveActionsAdd: [
        {
          name: 'Hellish Rebuke (1st-Level Spell; 2/Day)',
          ability: 'dex',
          dc: 14,
          onSave: 'half',
          dmg: [['3d10', 'fuego']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
      note: 'Hellish Rebuke tiene 2 usos por día.',
    },
    'book-c2960b82d1efe861-gideon-lightward': {
      saveActionsAdd: [
        {
          name: 'Withering Gaze',
          ability: 'con',
          dc: 15,
          onSave: 'half',
          dmg: [['4d10', 'necrótico']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-c2960b82d1efe861-almofante': {
      saveActionsAdd: [
        {
          name: 'Trumpet of Blasting',
          ability: 'con',
          dc: 14,
          onSave: 'half',
          dmg: [['5d6', 'trueno']],
          area: { kind: 'cone', feet: 30, width: 0, height: 0, self: true },
          recharge: '',
        },
        {
          name: 'Trumpet of Sparkles',
          ability: 'con',
          dc: 14,
          onSave: 'half',
          dmg: [['4d8+4', 'radiante']],
          area: { kind: 'cone', feet: 30, width: 0, height: 0, self: true },
          recharge: '',
        },
      ],
      note: 'Trumpet of Blasting y Trumpet of Sparkles comparten 3 usos diarios (Trumpet 3/Day).',
    },
    'book-c2960b82d1efe861-amnizu': {
      saveActionsAdd: [
        {
          name: 'Blinding Rot',
          ability: 'wis',
          dc: 19,
          onSave: 'none',
          dmg: [['4d12', 'necrótico']],
          area: null,
          recharge: '',
        },
        {
          name: 'Forgetfulness (Recharge 6)',
          ability: 'int',
          dc: 18,
          onSave: 'none',
          dmg: [['4d12', 'psíquico']],
          area: null,
          recharge: '6',
        },
      ],
    },
    'book-c2960b82d1efe861-gorro-rojo': {
      saveActionsAdd: [
        {
          name: 'Ironbound Pursuit',
          ability: 'dex',
          dc: 14,
          onSave: 'none',
          dmg: [['3d10+4', 'contundente']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-c2960b82d1efe861-tressym': {
      attacksAdd: [
        {
          name: 'Garras',
          kind: 'melee',
          atk: 0,
          reach: 5,
          range: null,
          dmg: [['1', 'cortante']],
          magical: false,
        },
      ],
    },
    'book-11f68997e5eb49fc-avaricia': {
      saveActionsAdd: [
        {
          name: 'Banishing Rebuke (Recharges after a Long Rest)',
          ability: 'cha',
          dc: 14,
          onSave: 'none',
          dmg: [['1d10', 'frío']],
          area: null,
          recharge: '1/day',
          slot: 'reaction',
        },
      ],
      note: 'Banishing Rebuke destierra automáticamente al usar la reacción; el objetivo sufre 1d10 de frío al inicio de cada turno y tira CAR CD 14 al final de cada turno para salir.',
    },
    'book-11f68997e5eb49fc-auril-segunda-forma': {
      saveActionsAdd: [
        {
          name: 'Ice Stasis (Recharge 5-6)',
          ability: 'cha',
          dc: 21,
          onSave: 'none',
          dmg: [['6d6', 'frío']],
          area: null,
          recharge: '5-6',
        },
      ],
      note: 'En Ice Stasis, los 6d6 de frío ocurren al inicio de cada turno mientras el objetivo siga atrapado tras fallar la salvación de CAR CD 21.',
    },
    'book-11f68997e5eb49fc-xardorok-solmarchito': {
      saveActionsAdd: [
        {
          name: 'Hellish Rebuke (2/Day)',
          ability: 'dex',
          dc: 15,
          onSave: 'half',
          dmg: [['3d10', 'fuego']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
      note: 'Hellish Rebuke tiene 2 usos por día.',
    },
    'book-19ae44ca570d040b-banshee': {
      saveActionsAdd: [
        {
          name: 'Wail (1/Day)',
          ability: 'con',
          dc: 13,
          onSave: 'none',
          dmg: [['3d6', 'psíquico']],
          area: { kind: 'circle', feet: 30, width: 0, height: 0, self: true },
          recharge: '1/day',
        },
      ],
      note: 'En Wail (1/Day), quien falla la salvación de CON CD 13 cae a 0 PG y quien la supera recibe 3d6 de daño psíquico.',
    },
    'book-19ae44ca570d040b-behir': {
      reviewed: true,
      note: 'Tragar no es una salvación contra objetivos: la CD 14 es del behir para no regurgitar y los 6d6 de ácido son daño continuo al inicio de su turno.',
    },
    'book-19ae44ca570d040b-bulette': {
      saveActionsAdd: [
        {
          name: 'Salto mortal',
          ability: 'str',
          dc: 16,
          onSave: 'half',
          dmg: [
            ['3d6+4', 'contundente'],
            ['3d6+4', 'cortante'],
          ],
          area: { kind: 'circle', feet: 5, width: 0, height: 0, self: true },
          recharge: '',
        },
      ],
    },
    'book-19ae44ca570d040b-cubo-gelatinoso': {
      saveActionsAdd: [
        {
          name: 'Engullir',
          ability: 'dex',
          dc: 12,
          onSave: 'none',
          dmg: [['3d6', 'ácido']],
          area: { kind: 'circle', feet: 5, width: 0, height: 0, self: true },
          recharge: '',
        },
      ],
    },
    'book-19ae44ca570d040b-devorador-de-intelectos': {
      saveActionsAdd: [
        {
          name: 'Devour Intellect',
          ability: 'int',
          dc: 12,
          onSave: 'none',
          dmg: [['2d10', 'psíquico']],
          area: null,
          recharge: '',
        },
      ],
    },
    'book-19ae44ca570d040b-elemental-de-agua': {
      saveActionsAdd: [
        {
          name: 'Arrollar (Recarga 4-6)',
          ability: 'str',
          dc: 15,
          onSave: 'none',
          dmg: [['2d8+4', 'contundente']],
          area: { kind: 'circle', feet: 5, width: 0, height: 0, self: true },
          recharge: '4-6',
        },
      ],
      reviewed: true,
      note: 'Arrollar tiene Recarga 4-6, que el esquema actual de recarga (5-6, 6, 1/day) no soporta; queda cargada sin recarga automática.',
    },
    'book-19ae44ca570d040b-sacerdotisa-de-lolth-drow': {
      reviewed: true,
      note: 'Summon Demon (1/Day) es una invocación con 30% de éxito y 1d10 psíquico autoinfligido si falla, sin ataque ni salvación.',
    },
    'book-19ae44ca570d040b-empireo': {
      attacksAdd: [
        {
          name: 'Bolt',
          kind: 'ranged',
          atk: 15,
          reach: 0,
          range: [600, 600],
          dmg: [['7d6', 'radiante']],
          magical: true,
        },
      ],
      note: 'Bolt permite elegir el tipo de daño entre ácido, frío, fuego, fuerza, relámpago, radiante o trueno (configurado como radiante por defecto).',
    },
    'book-19ae44ca570d040b-androesfinge': {
      saveActionsAdd: [
        {
          name: 'Rugido (3/día)',
          ability: 'con',
          dc: 18,
          onSave: 'half',
          dmg: [['8d10', 'trueno']],
          area: { kind: 'circle', feet: 300, width: 0, height: 0, self: true },
          recharge: '',
        },
      ],
      note: 'El 1.º y 2.º rugido son salvaciones de SAB CD 18 sin daño (miedo/parálisis) y el 3.º es CON CD 18 con 8d10 de trueno; el radio real es de 500 pies (tope de 300 pies en el tablero).',
    },
  });
})(typeof window === 'undefined' ? globalThis : window);
