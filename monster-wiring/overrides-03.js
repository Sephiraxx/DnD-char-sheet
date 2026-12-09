/* Ajustes de cableado de monstruos, lote 03 (ver monster-wiring-overrides.js para el formato). */
(function (root) {
  'use strict';
  Object.assign(root.MonsterWiringOverrides, {
    'book-e21538c8ec892876-tecuziztecatl': {
      saveActions: [
        {
          name: 'Spit Acid (Recharge 4-6)',
          ability: 'dex',
          dc: 13,
          onSave: 'half',
          dmg: [['4d8', 'ácido']],
          area: { kind: 'line', feet: 30, width: 5, height: 0, self: true },
          recharge: '4-6',
          slot: 'action',
        },
      ],
      note: 'En el bloque original recarga 4-6 (el motor solo admite 5-6, 6 o 1/day).',
    },
    'book-0aff6c2b51aab6bf-kansaldi-fire-eyes': {
      saveActionsAdd: [
        {
          name: 'Flame Burst',
          ability: 'dex',
          dc: 16,
          onSave: 'half',
          dmg: [['2d10', 'fuego']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-17182bc795d5ced5-arana-gigante': {
      reviewed: true,
      note: 'Telaraña (Recarga 5-6) es un ataque a distancia sin daño que solo impone la condición restringido.',
    },
    'book-17182bc795d5ced5-banshee': {
      saveActionsAdd: [
        {
          name: 'Wail (1/Day)',
          ability: 'con',
          dc: 13,
          onSave: 'none',
          dmg: [['3d6', 'psíquico']],
          area: { kind: 'circle', feet: 30, width: 0, height: 0, self: true },
          recharge: '1/day',
          slot: 'action',
        },
      ],
      note: 'Wail (1/Day): si falla cae a 0 PG; el 3d6 psíquico es si supera la salvación.',
    },
    'book-17182bc795d5ced5-gorthok-eljabali-del-trueno': {
      saveActionsAdd: [
        {
          name: 'Lightning Bolt (Recharge 6)',
          ability: 'dex',
          dc: 15,
          onSave: 'half',
          dmg: [['4d8', 'relámpago']],
          area: null,
          recharge: '6',
          slot: 'action',
        },
      ],
    },
    'book-e9682e11f112ff2f-gelatinous-cube': {
      saveActionsAdd: [
        {
          name: 'Engullir',
          ability: 'dex',
          dc: 12,
          onSave: 'none',
          dmg: [['3d6', 'ácido']],
          area: { kind: 'circle', feet: 5, width: 0, height: 0, self: true },
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-e9682e11f112ff2f-sprite': {
      attacksAdd: [
        {
          name: 'Espada larga',
          kind: 'melee',
          atk: 2,
          reach: 5,
          range: null,
          dmg: [['1', 'cortante']],
          magical: false,
          slot: 'action',
        },
        {
          name: 'Arco corto',
          kind: 'ranged',
          atk: 6,
          reach: 0,
          range: [40, 160],
          dmg: [['1', 'perforante']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-cf1706a6ddfd9239-t-r-essym': {
      attacksAdd: [
        {
          name: 'Garras',
          kind: 'melee',
          atk: 0,
          reach: 5,
          range: null,
          dmg: [['1', 'cortante']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-4b9e741c5309eebe-bodak': {
      saveActionsAdd: [
        {
          name: 'Withering Gaze',
          ability: 'con',
          dc: 13,
          onSave: 'half',
          dmg: [['4d10', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-4b9e741c5309eebe-bullywug-croador': {
      saveActionsAdd: [
        {
          name: 'Glaaar-pat (3/Day)',
          ability: 'wis',
          dc: 12,
          onSave: 'half',
          dmg: [['2d8', 'psíquico']],
          area: { kind: 'circle', feet: 30, width: 0, height: 0, self: true },
          recharge: '',
          slot: 'action',
        },
      ],
      note: 'Glaaar-pat: 3/día en el bloque original.',
    },
    'book-4b9e741c5309eebe-estatua-de-hierro-viviente': {
      saveActionsAdd: [
        {
          name: 'Whirl (Recharge 5-6)',
          ability: 'dex',
          dc: 13,
          onSave: 'half',
          dmg: [['3d10+3', 'contundente']],
          area: { kind: 'circle', feet: 10, width: 0, height: 0, self: true },
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-4b9e741c5309eebe-subjefe-hombre-lagarto': {
      saveActionsAdd: [
        {
          name: 'Jaws of Semuanya (Recharge 5-6)',
          ability: 'dex',
          dc: 13,
          onSave: 'half',
          dmg: [['5d8', 'perforante']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-4b9e741c5309eebe-kraken-joven': {
      saveActionsAdd: [
        {
          name: 'Arrojar',
          ability: 'dex',
          dc: 13,
          onSave: 'none',
          dmg: [['1d6', 'contundente']],
          area: null,
          recharge: '',
          slot: 'action',
        },
        {
          name: 'Golpe de relámpago',
          ability: 'dex',
          dc: 18,
          onSave: 'half',
          dmg: [['4d10', 'relámpago']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-4b9e741c5309eebe-sr-dory': {
      attacks: [
        {
          name: 'Estoque',
          kind: 'melee',
          atk: 9,
          reach: 5,
          range: null,
          dmg: [
            ['1d8+5', 'perforante'],
            ['2d6', 'necrótico'],
          ],
          magical: false,
          slot: 'action',
        },
      ],
      saveActionsAdd: [
        {
          name: 'Eye of Corruption (Recharge 5-6)',
          ability: 'con',
          dc: 15,
          onSave: 'half',
          dmg: [
            ['5d10', 'necrótico'],
            ['5d10', 'veneno'],
          ],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-1afbf0a7c61664c7-mirmidon-elemental-de-aire': {
      reviewed: true,
      note: 'Freezing Strikes (Recharge 6) potencia el Ataque múltiple con +1d10 de frío al impactar (sin salvación ni ataque propio).',
    },
    'book-0626352b0c2f5e28-ezmerelda-n-avenir': {
      reviewed: true,
      note: 'Curse (1/día) solo impone maldición de vulnerabilidad sin dañar al objetivo (el 3d6 psíquico lo recibe Ezmerelda al terminar).',
    },
    'book-0626352b0c2f5e28-madam-eva': {
      reviewed: true,
      note: 'Curse (1/día) solo ciega y ensordece al objetivo sin dañarlo (el 5d6 psíquico lo recibe Madam Eva al terminar).',
    },
    'book-db4aae13ce263203-nothic': {
      saveActionsAdd: [
        {
          name: 'Rotting Gaze',
          ability: 'con',
          dc: 12,
          onSave: 'none',
          dmg: [['3d6', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-67feb3483ef571d8-cria-de-bestia-tremula': {
      attacksAdd: [
        {
          name: 'Tentáculos',
          kind: 'melee',
          atk: 3,
          reach: 5,
          range: null,
          dmg: [
            ['2', 'contundente'],
            ['2', 'perforante'],
          ],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-67feb3483ef571d8-kelek': {
      saveActions: [
        {
          name: 'Fiery Explosion (Recharge 4-6)',
          ability: 'dex',
          dc: 14,
          onSave: 'half',
          dmg: [['10d6', 'fuego']],
          area: { kind: 'circle', feet: 20, width: 0, height: 0, self: false },
          recharge: '4-6',
          slot: 'action',
        },
      ],
      note: 'En el bloque original recarga 4-6 (el motor solo admite 5-6, 6 o 1/day).',
    },
    'book-eb72ac69f14e9565-behir': {
      reviewed: true,
      note: 'Tragar no pide salvación al objetivo: usa un ataque de Mordisco contra alguien agarrado e inflige 6d6 de ácido por turno (la CD 14 CON es del propio behir para no regurgitar).',
    },
    'book-eb72ac69f14e9565-garra-reptante': {
      attacksAdd: [
        {
          name: 'Garra',
          kind: 'melee',
          atk: 3,
          reach: 5,
          range: null,
          dmg: [['1d4+1', 'contundente']],
          magical: false,
          slot: 'action',
        },
      ],
      note: 'Garra inflige 1d4+1 de daño contundente o cortante a elección.',
    },
    'book-eb72ac69f14e9565-lagarto': {
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 0,
          reach: 5,
          range: null,
          dmg: [['1', 'perforante']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-eb72ac69f14e9565-poltergeist': {
      attacksAdd: [
        {
          name: 'Telekinetic Thrust',
          kind: 'ranged',
          atk: 4,
          reach: 0,
          range: [30, 30],
          dmg: [['2d4', 'contundente']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-eb72ac69f14e9565-cuervo': {
      attacksAdd: [
        {
          name: 'Pico',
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
    'book-eb72ac69f14e9565-skalderang-de-sythian': {
      saveActionsAdd: [
        {
          name: 'Fiendish Rebuke (3/Day)',
          ability: 'con',
          dc: 14,
          onSave: 'half',
          dmg: [['4d6', 'fuego']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
      note: 'Fiendish Rebuke: 3/día en el bloque original.',
    },
    'book-eb72ac69f14e9565-broza-movediza': {
      saveActionsAdd: [
        {
          name: 'Engullir',
          ability: 'con',
          dc: 14,
          onSave: 'none',
          dmg: [['2d8+4', 'contundente']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-eb72ac69f14e9565-elemental-de-aire': {
      saveActionsAdd: [
        {
          name: 'Torbellino (Recarga 4-6)',
          ability: 'str',
          dc: 13,
          onSave: 'half',
          dmg: [['3d8+2', 'contundente']],
          area: { kind: 'circle', feet: 5, width: 0, height: 0, self: true },
          recharge: '4-6',
          slot: 'action',
        },
      ],
      note: 'En el bloque original Torbellino recarga 4-6 (el motor solo admite 5-6, 6 o 1/day).',
    },
    'book-eb72ac69f14e9565-batidor': {
      attacksAdd: [
        {
          name: 'Arco largo',
          kind: 'ranged',
          atk: 4,
          reach: 0,
          range: [150, 600],
          dmg: [['1d8+2', 'perforante']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-eb72ac69f14e9565-duende': {
      attacksAdd: [
        {
          name: 'Espada larga',
          kind: 'melee',
          atk: 2,
          reach: 5,
          range: null,
          dmg: [['1', 'cortante']],
          magical: false,
          slot: 'action',
        },
        {
          name: 'Arco corto',
          kind: 'ranged',
          atk: 6,
          reach: 0,
          range: [40, 160],
          dmg: [['1', 'perforante']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-eb72ac69f14e9565-espectador': {
      saveActionsAdd: [
        {
          name: 'Eye Rays',
          ability: 'con',
          dc: 13,
          onSave: 'half',
          dmg: [['3d10', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
      note: 'Eye Rays incluye 4 rayos (3 de estados SAB/CON CD 13 y Wounding Ray CON CD 13 por 3d10 necrótico, mitad).',
    },
    'book-eb72ac69f14e9565-incubo': {
      saveActionsAdd: [
        {
          name: 'Beso drenante',
          ability: 'con',
          dc: 15,
          onSave: 'half',
          dmg: [['5d10+5', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-d4275553fd38d09b-zencon-the-rprunnnn': {
      saveActionsAdd: [
        {
          name: 'Defiant Essence',
          ability: 'cha',
          dc: 19,
          onSave: 'none',
          dmg: [['1d12', 'fuerza']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
        {
          name: 'Slime Spray',
          ability: 'dex',
          dc: 19,
          onSave: 'half',
          dmg: [['2d6', 'veneno']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
    },
    'book-4d8e49dae407209a-ruxithidthechosen': {
      saveActionsAdd: [
        {
          name: 'Brain Tendrils (Recharge 5-6)',
          ability: 'dex',
          dc: 15,
          onSave: 'none',
          dmg: [['2d8', 'psíquico']],
          area: null,
          recharge: '5-6',
          slot: 'bonus',
        },
      ],
    },
    'book-4d8e49dae407209a-infectedelderbrain': {
      saveActionsAdd: [
        {
          name: 'Mind Blast (Recharge 5-6)',
          ability: 'int',
          dc: 17,
          onSave: 'none',
          dmg: [['5d10+5', 'psíquico']],
          area: { kind: 'circle', feet: 60, width: 0, height: 0, self: true },
          recharge: '5-6',
          slot: 'action',
        },
      ],
      reviewed: true,
      note: 'Psychic Link no pide salvación al usarse (el 3d6 psíquico solo ocurre si el objetivo rompe el vínculo con prueba de Carisma CD 17).',
    },
    'book-4d8e49dae407209a-refractionofilvaash': {
      saveActionsAdd: [
        {
          name: 'Mind Blast (Recharge 5-6)',
          ability: 'int',
          dc: 19,
          onSave: 'none',
          dmg: [['5d10+6', 'psíquico']],
          area: { kind: 'circle', feet: 60, width: 0, height: 0, self: true },
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-4d8e49dae407209a-ps-ionic-ashenwight': {
      reviewed: true,
      note: 'Psionic Crown (Recharge 5-6) solo impone hechizado en la salvación; el 2d8 psíquico es daño continuo al inicio de cada turno del objetivo.',
    },
    'book-4d8e49dae407209a-intellect-snare': {
      saveActionsAdd: [
        {
          name: 'Siphon Thoughts',
          ability: 'int',
          dc: 17,
          onSave: 'half',
          dmg: [['6d6', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'bonus',
        },
      ],
    },
    'book-4d8e49dae407209a-otyugh-mutate': {
      saveActionsAdd: [
        {
          name: 'Chitin Slam',
          ability: 'con',
          dc: 15,
          onSave: 'none',
          dmg: [['3d10', 'contundente']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-0538e5f70b8f2a88-hrxron-mo-non': {
      saveActionsAdd: [
        {
          name: 'Lightning Rebuke',
          ability: 'dex',
          dc: 17,
          onSave: 'half',
          dmg: [['2d10', 'relámpago']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
    },
    'book-0538e5f70b8f2a88-prenan-incenxarr': {
      saveActionsAdd: [
        {
          name: 'Searing Gaze',
          ability: 'wis',
          dc: 20,
          onSave: 'none',
          dmg: [['3d10', 'fuego']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
    },
    'book-0538e5f70b8f2a88-aunuuach-rtlmant': {
      reviewed: true,
      note: 'Invoke Weakness (Recharge 5-6) solo maldice al objetivo en la salvación (el +6d8 de fuerza se aplica al próximo ataque que impacte).',
    },
    'book-0538e5f70b8f2a88-ferro-ssernn': {
      saveActionsAdd: [
        {
          name: 'Commanding Words',
          ability: 'wis',
          dc: 14,
          onSave: 'none',
          dmg: [['4d6', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'bonus',
        },
      ],
      note: 'Commanding Words: efecto Grovel (4d6 psíquico y derribado) o Cower (3d6 psíquico y asustado) según d4.',
    },
    'book-c2960b82d1efe861-thurstwell-vanthampur': {
      saveActionsAdd: [
        {
          name: 'Sacred Flame (Cantrip)',
          ability: 'dex',
          dc: 13,
          onSave: 'none',
          dmg: [['1d8', 'radiante']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-c2960b82d1efe861-sibriex': {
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
    'book-070b4cff1b7b2fae-moghadam': {
      saveActionsAdd: [
        {
          name: 'Information Overload (Recharge 5-6)',
          ability: 'int',
          dc: 16,
          onSave: 'none',
          dmg: [['4d8+4', 'psíquico']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-070b4cff1b7b2fae-adult-oblex': {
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
    'book-070b4cff1b7b2fae-air-elemental': {
      saveActionsAdd: [
        {
          name: 'Torbellino (Recarga 4-6)',
          ability: 'str',
          dc: 13,
          onSave: 'half',
          dmg: [['3d8+2', 'contundente']],
          area: { kind: 'circle', feet: 5, width: 0, height: 0, self: true },
          recharge: '4-6',
          slot: 'action',
        },
      ],
      note: 'En el bloque original Torbellino recarga 4-6 (el motor solo admite 5-6, 6 o 1/day).',
    },
    'book-070b4cff1b7b2fae-cat': {
      attacksAdd: [
        {
          name: 'Garras',
          kind: 'melee',
          atk: 0,
          reach: 5,
          range: null,
          dmg: [['1', 'cortante']],
          magical: false,
          slot: 'action',
        },
      ],
    },
  });
})(typeof window === 'undefined' ? globalThis : window);
