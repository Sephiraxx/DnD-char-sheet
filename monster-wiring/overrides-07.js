/* Ajustes de cableado de monstruos, lote 07 (ver monster-wiring-overrides.js para el formato). */
(function (root) {
  'use strict';
  Object.assign(root.MonsterWiringOverrides, {
    'book-5abc59bf448b79b2-eladrin-de-invierno': {
      attacks: [
        {
          name: 'Espada larga',
          kind: 'melee',
          atk: 4,
          reach: 5,
          range: null,
          dmg: [
            ['1d8', 'cortante'],
            ['3d8', 'frío'],
          ],
          magical: false,
          slot: 'action',
        },
        {
          name: 'Arco largo',
          kind: 'ranged',
          atk: 7,
          reach: 0,
          range: [150, 600],
          dmg: [
            ['1d8+3', 'perforante'],
            ['3d8', 'frío'],
          ],
          magical: false,
          slot: 'action',
        },
      ],
      saveActionsAdd: [
        {
          name: 'Frigid Rebuke',
          ability: 'con',
          dc: 16,
          onSave: 'none',
          dmg: [['2d10', 'frío']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
    },

    'book-5abc59bf448b79b2-fraz-urb1luu': {
      saveActionsAdd: [
        {
          name: 'Phantasmal Terror',
          ability: 'wis',
          dc: 23,
          onSave: 'none',
          dmg: [['3d10', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-gauth': {
      saveActionsAdd: [
        {
          name: 'Eye Rays',
          ability: 'con',
          dc: 14,
          onSave: 'half',
          dmg: [['4d8', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
        {
          name: 'Eye Rays (Fire Ray)',
          ability: 'dex',
          dc: 14,
          onSave: 'none',
          dmg: [['4d10', 'fuego']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
      note: 'Eye Rays incluye los dos rayos con daño (Enervation Ray y Fire Ray); los otros cuatro rayos solo aplican estados o movimiento.',
    },

    'book-5abc59bf448b79b2-gigante-de-fuego-acorazado': {
      saveActionsAdd: [
        {
          name: 'Shield Charge (Recharge 5-6)',
          ability: 'str',
          dc: 21,
          onSave: 'none',
          dmg: [
            ['8d6+8', 'contundente'],
            ['4d6', 'fuego'],
          ],
          area: { kind: 'line', feet: 30, width: 5, height: 0, self: true },
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-gigante-de-las-tormentas-quintaesencia': {
      saveActionsAdd: [
        {
          name: 'Thunderbolt (Costs 2 Actions)',
          ability: 'dex',
          dc: 18,
          onSave: 'half',
          dmg: [['4d10', 'trueno']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },

    'book-5abc59bf448b79b2-iluminado-githzerai': {
      reviewed: true,
      note: 'Temporal Strike (Recharge 6) ya está cableada en attacks; su salvación de SAB CD 16 solo aplica efecto temporal sin daño de salvación y attacks no admite recarga.',
    },

    'book-5abc59bf448b79b2-gorro-rojo': {
      saveActionsAdd: [
        {
          name: 'Ironbound Pursuit',
          ability: 'dex',
          dc: 14,
          onSave: 'none',
          dmg: [['3d10+4', 'contundente']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-hidroloth': {
      saveActionsAdd: [
        {
          name: 'Steal Memory (1/Day)',
          ability: 'int',
          dc: 16,
          onSave: 'none',
          dmg: [['4d6', 'psíquico']],
          area: null,
          recharge: '1/day',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-juiblex': {
      saveActionsAdd: [
        {
          name: 'Eject Slime (Recharge 5-6)',
          ability: 'dex',
          dc: 21,
          onSave: 'none',
          dmg: [['10d10', 'ácido']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-hechicero-escamoso-kobold': {
      attacksAdd: [
        {
          name: 'Chromatic Bolt',
          kind: 'ranged',
          atk: 4,
          reach: 0,
          range: [60, 60],
          dmg: [['2d6+2', 'ácido']],
          magical: true,
          slot: 'action',
        },
      ],
      note: 'Chromatic Bolt permite elegir tipo de daño entre ácido, frío, fuego, relámpago, veneno o trueno (registrado como ácido).',
    },

    'book-5abc59bf448b79b2-leviatan': {
      saveActionsAdd: [
        {
          name: 'Tidal Wave (Recharge 6)',
          ability: 'str',
          dc: 24,
          onSave: 'half',
          dmg: [['7d12', 'contundente']],
          area: { kind: 'line', feet: 250, width: 50, height: 0, self: false },
          recharge: '6',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-maquina-de-fuego-infernal': {
      attacks: [
        {
          name: 'Hellfire Weapons',
          kind: 'melee',
          atk: 10,
          reach: 15,
          range: null,
          dmg: [
            ['3d8+5', 'contundente'],
            ['5d8', 'relámpago'],
          ],
          magical: false,
          slot: 'action',
        },
      ],
      saveActionsAdd: [
        {
          name: 'Flesh-Crushing Stride',
          ability: 'dex',
          dc: 18,
          onSave: 'none',
          dmg: [['8d6', 'contundente']],
          area: { kind: 'line', feet: 40, width: 5, height: 0, self: true },
          recharge: '',
          slot: 'action',
        },
        {
          name: 'Bonemelt Sprayer (Hellfire Weapons)',
          ability: 'dex',
          dc: 20,
          onSave: 'half',
          dmg: [
            ['2d10', 'fuego'],
            ['4d8', 'ácido'],
          ],
          area: { kind: 'cone', feet: 60, width: 0, height: 0, self: true },
          recharge: '',
          slot: 'action',
        },
        {
          name: 'Thunder Cannon (Hellfire Weapons)',
          ability: 'dex',
          dc: 20,
          onSave: 'half',
          dmg: [
            ['5d10', 'contundente'],
            ['3d12', 'trueno'],
          ],
          area: { kind: 'circle', feet: 30, width: 0, height: 0, self: false },
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-mirmidon-elemental-de-agua': {
      reviewed: true,
      note: 'Freezing Strikes (Recharge 6) añade 1d10 de frío y reducción de velocidad a los impactos de Ataque múltiple, sin tirada de salvación ni ataque propio.',
    },

    'book-5abc59bf448b79b2-mirmidon-elemental-de-aire': {
      saveActionsAdd: [
        {
          name: 'Golpe de relámpago (Recarga 6)',
          ability: 'con',
          dc: 13,
          onSave: 'none',
          dmg: [['4d8', 'relámpago']],
          area: null,
          recharge: '6',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-mirmidon-elemental-de-fuego': {
      reviewed: true,
      note: 'Fiery Strikes (Recharge 6) añade 2d6 de fuego a los impactos de Ataque múltiple, sin tirada de salvación ni ataque propio.',
    },

    'book-5abc59bf448b79b2-mirmidon-elemental-de-tierra': {
      saveActionsAdd: [
        {
          name: 'Thunderous Strike (Recharge 6)',
          ability: 'str',
          dc: 14,
          onSave: 'none',
          dmg: [['4d10', 'trueno']],
          area: null,
          recharge: '6',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-monturana-hembra': {
      reviewed: true,
      note: 'Sticky Leg (+4 al ataque) solo agarra al objetivo (CD 12) y no inflige daño.',
    },

    'book-5abc59bf448b79b2-nabas-su': {
      saveActionsAdd: [
        {
          name: 'Soul-Stealing Gaze',
          ability: 'cha',
          dc: 16,
          onSave: 'none',
          dmg: [['2d12', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-nilbog': {
      saveActionsAdd: [
        {
          name: 'Mocking Word',
          ability: 'wis',
          dc: 12,
          onSave: 'none',
          dmg: [['2d4', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-noctambulo': {
      saveActionsAdd: [
        {
          name: 'Finger of Doom (Recharge 6)',
          ability: 'wis',
          dc: 21,
          onSave: 'none',
          dmg: [['6d12', 'necrótico']],
          area: null,
          recharge: '6',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-ublex-adulto': {
      saveActionsAdd: [
        {
          name: 'Eat Memories',
          ability: 'wis',
          dc: 15,
          onSave: 'none',
          dmg: [['4d8', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-ublex-anciano': {
      saveActionsAdd: [
        {
          name: 'Eat Memories',
          ability: 'wis',
          dc: 18,
          onSave: 'none',
          dmg: [['8d10', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-observador': {
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 5,
          reach: 5,
          range: null,
          dmg: [['1', 'perforante']],
          magical: false,
          slot: 'action',
        },
      ],
      saveActionsAdd: [
        {
          name: 'Eye Rays',
          ability: 'dex',
          dc: 12,
          onSave: 'none',
          dmg: [['3d6', 'frío']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
      note: 'Eye Rays corresponde al Frost Ray (DES CD 12, 3d6 frío); los otros tres rayos solo aplican estados o movimiento.',
    },

    'book-5abc59bf448b79b2-ogro-bruto-de-las-cadenas': {
      reviewed: true,
      note: 'Chain Smash (Recharge 6) ya está cableada en attacks; su salvación de CON CD 14 solo aturde (sin daño de salvación) y attacks no admite recarga.',
    },

    'book-5abc59bf448b79b2-rastreador-reptante': {
      saveActionsAdd: [
        {
          name: 'Life Leech',
          ability: 'dex',
          dc: 13,
          onSave: 'none',
          dmg: [['3d10', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-rata-craneal': {
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 4,
          reach: 5,
          range: null,
          dmg: [['1', 'perforante']],
          magical: false,
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-salamandra-flamigera-guerrera': {
      saveActionsAdd: [
        {
          name: 'Spit Fire (Recharges after a Short or Long Rest)',
          ability: 'dex',
          dc: 11,
          onSave: 'half',
          dmg: [['2d8', 'fuego']],
          area: null,
          recharge: '1/day',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-estelar': {
      saveActionsAdd: [
        {
          name: 'Ataque múltiple',
          ability: 'con',
          dc: 17,
          onSave: 'none',
          dmg: [['2d8', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-reclamante-de-almas-shadar-k-ai': {
      reviewed: true,
      note: 'Wave of Weariness (Recharge 4-6) ya está cableada en saveActions, pero el esquema solo admite recarga 5-6, 6 o 1/day.',
    },

    'book-5abc59bf448b79b2-sibriex': {
      saveActionsAdd: [
        {
          name: 'Squirt Bile',
          ability: 'dex',
          dc: 20,
          onSave: 'none',
          dmg: [['9d6', 'ácido']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-tempestad-anciana': {
      saveActionsAdd: [
        {
          name: 'Tormenta de relámpagos (Recarga 6)',
          ability: 'dex',
          dc: 21,
          onSave: 'half',
          dmg: [['6d8', 'relámpago']],
          area: { kind: 'circle', feet: 120, width: 0, height: 0, self: true },
          recharge: '6',
          slot: 'action',
        },
        {
          name: 'Golpe de relámpago (cuesta 2 acciones)',
          ability: 'dex',
          dc: 21,
          onSave: 'half',
          dmg: [['3d10', 'relámpago']],
          area: { kind: 'circle', feet: 5, width: 0, height: 0, self: false },
          recharge: '',
          slot: 'legendary',
        },
      ],
    },

    'book-5abc59bf448b79b2-testigo-mental': {
      saveActionsAdd: [
        {
          name: 'Eye Ray',
          ability: 'int',
          dc: 13,
          onSave: 'none',
          dmg: [['6d8', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
      note: 'Eye Ray corresponde al Psychic Ray (INT CD 13, 6d8 psíquico); los otros cinco rayos solo aplican estados o movimiento.',
    },

    'book-5abc59bf448b79b2-druida-tortoga': {
      attacksAdd: [
        {
          name: "Nature's Wrath",
          kind: 'ranged',
          atk: 4,
          reach: 0,
          range: [90, 90],
          dmg: [['2d6+2', 'frío']],
          magical: true,
          slot: 'action',
        },
      ],
      note: "Nature's Wrath permite elegir tipo de daño entre frío, fuego, relámpago o trueno (registrado como frío).",
    },

    'book-5abc59bf448b79b2-trampero': {
      saveActionsAdd: [
        {
          name: 'Asfixiar',
          ability: 'dex',
          dc: 13,
          onSave: 'none',
          dmg: [
            ['3d6+3', 'contundente'],
            ['1d6', 'ácido'],
          ],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-wastrilith': {
      saveActionsAdd: [
        {
          name: 'Grasping Spout',
          ability: 'str',
          dc: 17,
          onSave: 'half',
          dmg: [['4d8+4', 'ácido']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-yeenoghu': {
      reviewed: true,
      note: 'Ataque múltiple combina un efecto de daño adicional sin salvación (2d12 contundente) y dos salvaciones solo de estado (CON CD 17 paralizado; SAB CD 17 confusión).',
    },

    'book-5abc59bf448b79b2-uuentapesadillas-yuan-ti': {
      saveActionsAdd: [
        {
          name: 'Invoke Nightmare (Recharges after a Short or Long Rest)',
          ability: 'int',
          dc: 13,
          onSave: 'none',
          dmg: [['4d10', 'psíquico']],
          area: null,
          recharge: '1/day',
          slot: 'action',
        },
      ],
    },

    'book-5abc59bf448b79b2-zariel': {
      attacks: [
        {
          name: 'Mangual',
          kind: 'melee',
          atk: 16,
          reach: 10,
          range: null,
          dmg: [
            ['2d8+8', 'fuerza'],
            ['8d8', 'fuego'],
          ],
          magical: false,
          slot: 'action',
        },
        {
          name: 'Espada larga',
          kind: 'melee',
          atk: 16,
          reach: 10,
          range: null,
          dmg: [
            ['2d8+8', 'radiante'],
            ['8d8', 'fuego'],
          ],
          magical: false,
          slot: 'action',
        },
      ],
      saveActionsAdd: [
        {
          name: 'Horrid Touch (Recharge 5-6)',
          ability: 'con',
          dc: 26,
          onSave: 'none',
          dmg: [['8d10', 'necrótico']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
        {
          name: 'Immolating Gaze (Costs 2 Actions)',
          ability: 'wis',
          dc: 26,
          onSave: 'none',
          dmg: [['4d10', 'fuego']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },

    'book-f4a36a6e25e208fc-poderoso-siervo-de-leuk-0': {
      saveActionsAdd: [
        {
          name: 'Crushing Leap',
          ability: 'dex',
          dc: 25,
          onSave: 'half',
          dmg: [['4d12', 'contundente']],
          area: { kind: 'circle', feet: 5, width: 0, height: 0, self: true },
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-ff0d40f6d9d6ee87-tortle-druid': {
      attacksAdd: [
        {
          name: "Nature's Wrath",
          kind: 'ranged',
          atk: 4,
          reach: 0,
          range: [90, 90],
          dmg: [['2d6+2', 'frío']],
          magical: true,
          slot: 'action',
        },
      ],
      note: "Nature's Wrath permite elegir tipo de daño entre frío, fuego, relámpago o trueno (registrado como frío).",
    },

    'book-644d5e63cd8fd7de-discipulo': {
      saveActionsAdd: [
        {
          name: 'Llama sagrada (truco)',
          ability: 'dex',
          dc: 11,
          onSave: 'none',
          dmg: [['1d8', 'radiante']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-644d5e63cd8fd7de-pillo': {
      attacksAdd: [
        {
          name: 'Daga',
          kind: 'melee',
          atk: 3,
          reach: 5,
          range: [20, 60],
          dmg: [['1d4+1', 'perforante']],
          magical: false,
          slot: 'action',
        },
      ],
    },

    'book-644d5e63cd8fd7de-coloso-incansable': {
      saveActionsAdd: [
        {
          name: 'Deadly Shaping (Recharge 5-6)',
          ability: 'dex',
          dc: 18,
          onSave: 'none',
          dmg: [['5d8', 'contundente']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
        {
          name: 'Scything Shrapnel',
          ability: 'dex',
          dc: 18,
          onSave: 'none',
          dmg: [['4d6', 'cortante']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
      note: 'Deadly Shaping (Recharge 5-6) cubre Flying Stone (5d8 contundente) y Scything Shrapnel (4d6 cortante + 3d6 necrótico continuo, CD 15 Medicina para cerrar la herida).',
    },

    'book-644d5e63cd8fd7de-azotamentes-vampirico': {
      saveActionsAdd: [
        {
          name: 'Drink Sapience',
          ability: 'wis',
          dc: 15,
          onSave: 'none',
          dmg: [['4d6', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-644d5e63cd8fd7de-deshuesado': {
      saveActionsAdd: [
        {
          name: 'Crushing Embrace',
          ability: 'str',
          dc: 13,
          onSave: 'none',
          dmg: [['1d4+3', 'contundente']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-644d5e63cd8fd7de-emisario-semilla-estelar-inferior': {
      saveActionsAdd: [
        {
          name: 'Psychic Lash (Costs 3 Actions)',
          ability: 'wis',
          dc: 21,
          onSave: 'none',
          dmg: [['8d8', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },

    'book-644d5e63cd8fd7de-inquisidor-del-fuego-mental': {
      attacks: [
        {
          name: 'Silver Longsword',
          kind: 'melee',
          atk: 7,
          reach: 5,
          range: null,
          dmg: [
            ['1d8+4', 'cortante'],
            ['4d8', 'fuerza'],
          ],
          magical: false,
          slot: 'action',
        },
      ],
      saveActionsAdd: [
        {
          name: 'Mind Fire',
          ability: 'int',
          dc: 15,
          onSave: 'none',
          dmg: [['3d8+4', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },

    'book-644d5e63cd8fd7de-inquisidor-del-grimorio': {
      attacks: [
        {
          name: 'Force Bolt',
          kind: 'ranged',
          atk: 7,
          reach: 0,
          range: [120, 120],
          dmg: [['4d8+4', 'fuerza']],
          magical: true,
          slot: 'action',
        },
        {
          name: 'Silver Longsword',
          kind: 'melee',
          atk: 7,
          reach: 5,
          range: null,
          dmg: [
            ['1d8+4', 'cortante'],
            ['4d8', 'fuerza'],
          ],
          magical: false,
          slot: 'action',
        },
      ],
      reviewed: true,
      note: 'Implode (Recharge 4-6) ya está cableada en saveActions, pero el esquema solo admite recarga 5-6, 6 o 1/day.',
    },

    'book-644d5e63cd8fd7de-jiangshi': {
      saveActionsAdd: [
        {
          name: 'Consume Energy',
          ability: 'con',
          dc: 16,
          onSave: 'half',
          dmg: [['4d8', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
  });
})(typeof window === 'undefined' ? globalThis : window);
