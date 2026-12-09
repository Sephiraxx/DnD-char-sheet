/* Ajustes de cableado de monstruos, lote 05 (ver monster-wiring-overrides.js para el formato). */
(function (root) {
  'use strict';
  Object.assign(root.MonsterWiringOverrides, {
    'book-19ae44ca570d040b-fomore': {
      saveActionsAdd: [
        {
          name: 'Evil Eye',
          ability: 'cha',
          dc: 14,
          onSave: 'half',
          dmg: [['6d8', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-19ae44ca570d040b-homunculo': {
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
    'book-19ae44ca570d040b-kuo-toa': {
      reviewed: true,
      note: 'Net es un ataque a distancia (+3, 5/15 pies) sin daño que solo aplica el estado restringido.',
    },
    'book-19ae44ca570d040b-liche': {
      saveActionsAdd: [
        {
          name: 'Perturbar la vida (cuesta 3 acciones)',
          ability: 'con',
          dc: 18,
          onSave: 'half',
          dmg: [['6d6', 'necrótico']],
          area: { kind: 'circle', feet: 20, width: 0, height: 0, self: true },
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-19ae44ca570d040b-remorhaz': {
      reviewed: true,
      note: 'Tragar requiere un ataque de mordisco contra una criatura agarrada; la salvación de Constitución CD 15 la hace el propio remorhaz para no regurgitar.',
    },
    'book-19ae44ca570d040b-semiliche': {
      saveActionsAdd: [
        {
          name: 'Drenar vida',
          ability: 'con',
          dc: 19,
          onSave: 'none',
          dmg: [['6d6', 'necrótico']],
          area: { kind: 'circle', feet: 10, width: 0, height: 0, self: true },
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-19ae44ca570d040b-cuervo': {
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
    'book-19ae44ca570d040b-halcon': {
      attacksAdd: [
        {
          name: 'Garras',
          kind: 'melee',
          atk: 5,
          reach: 5,
          range: null,
          dmg: [['1', 'cortante']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-19ae44ca570d040b-murcielago': {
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
    'book-19ae44ca570d040b-rata': {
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
    'book-19ae44ca570d040b-batidor': {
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
    'book-c0c7b906cb4dbb43-arana-gigante': {
      reviewed: true,
      note: 'Telaraña (Recarga 5-6) es un ataque a distancia (+5, 30/60 pies) sin daño que solo aplica el estado restringido y tiene recarga.',
    },
    'book-c0c7b906cb4dbb43-buho': {
      attacksAdd: [
        {
          name: 'Garras',
          kind: 'melee',
          atk: 3,
          reach: 5,
          range: null,
          dmg: [['1', 'cortante']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-c0c7b906cb4dbb43-cuervo': {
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
    'book-c0c7b906cb4dbb43-duende': {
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
    'book-c0c7b906cb4dbb43-gato': {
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
    'book-c0c7b906cb4dbb43-halcon': {
      attacksAdd: [
        {
          name: 'Garras',
          kind: 'melee',
          atk: 5,
          reach: 5,
          range: null,
          dmg: [['1', 'cortante']],
          magical: false,
          slot: 'action',
        },
      ],
    },
    'book-c0c7b906cb4dbb43-murcielago': {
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
    'book-c0c7b906cb4dbb43-rata': {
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
    'book-8c28a59c1db731cb-core-spawn-seer': {
      saveActionsAdd: [
        {
          name: 'Psychedelic Orb',
          ability: 'wis',
          dc: 19,
          onSave: 'none',
          dmg: [['5d10', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-8c28a59c1db731cb-frost-giant-zombie': {
      saveActionsAdd: [
        {
          name: 'Freezing Stare',
          ability: 'con',
          dc: 17,
          onSave: 'none',
          dmg: [['10d6', 'frío']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-8c28a59c1db731cb-nergaliid-devil-toad': {
      saveActionsAdd: [
        {
          name: 'Siphon Life (Recharge 4-6)',
          ability: 'wis',
          dc: 15,
          onSave: 'half',
          dmg: [['3d6', 'psíquico']],
          area: null,
          recharge: '4-6',
          slot: 'action',
        },
      ],
      reviewed: true,
      note: 'Siphon Life tiene Recarga 4-6; el motor solo soporta recargas 5-6, 6 o 1/día.',
    },
    'book-8c28a59c1db731cb-udaak': {
      reviewed: true,
      note: 'Tragar requiere un ataque de mordisco contra una criatura agarrada; la salvación de Constitución CD 21 la hace el propio udaak para no regurgitar.',
    },
    'book-17ed9c5777e883b3-nube-aniquiladora-viviente': {
      attacksAdd: [
        {
          name: 'Magical Strike',
          kind: 'melee',
          atk: 8,
          reach: 10,
          range: null,
          dmg: [['5d6+5', 'veneno']],
          magical: true,
          slot: 'action',
        },
      ],
    },
    'book-17ed9c5777e883b3-belashyrra': {
      saveActionsAdd: [
        {
          name: 'Implant Fear (Costs 2 Actions)',
          ability: 'wis',
          dc: 22,
          onSave: 'none',
          dmg: [['4d10', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
        {
          name: 'Rend Reality (Costs 3 Actions)',
          ability: 'con',
          dc: 22,
          onSave: 'none',
          dmg: [['3d12', 'fuerza']],
          area: { kind: 'circle', feet: 10, width: 0, height: 0, self: true },
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-17ed9c5777e883b3-dyrrn': {
      saveActionsAdd: [
        {
          name: 'Corruption',
          ability: 'con',
          dc: 23,
          onSave: 'none',
          dmg: [['4d6+8', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-17ed9c5777e883b3-dolgaunt': {
      saveActionsAdd: [
        {
          name: 'Vitality Drain',
          ability: 'con',
          dc: 11,
          onSave: 'none',
          dmg: [['2d8', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-17ed9c5777e883b3-inspirado': {
      saveActionsAdd: [
        {
          name: 'Vicious Mockery (Cantrip)',
          ability: 'wis',
          dc: 13,
          onSave: 'none',
          dmg: [['1d4', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-17ed9c5777e883b3-mordakesh': {
      attacksAdd: [
        {
          name: 'Chromatic Orb',
          kind: 'ranged',
          atk: 10,
          reach: 0,
          range: [120, 120],
          dmg: [['3d8', 'ácido']],
          magical: true,
          slot: 'action',
        },
      ],
      note: 'Chromatic Orb permite elegir entre ácido, frío, fuego, relámpago, veneno o trueno; se cargó ácido por defecto.',
    },
    'book-17ed9c5777e883b3-quori-hashalaq': {
      saveActionsAdd: [
        {
          name: 'Mind Thrust',
          ability: 'wis',
          dc: 16,
          onSave: 'half',
          dmg: [['4d8', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
        {
          name: 'Empathic Feedback',
          ability: 'int',
          dc: 16,
          onSave: 'none',
          dmg: [['2d10', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
    },
    'book-17ed9c5777e883b3-saga-del-ocaso': {
      saveActionsAdd: [
        {
          name: 'Dream Eater',
          ability: 'wis',
          dc: 15,
          onSave: 'none',
          dmg: [['2d10', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'reaction',
        },
      ],
    },
    'book-17ed9c5777e883b3-kalashtar': {
      saveActionsAdd: [
        {
          name: 'Mind Thrust',
          ability: 'wis',
          dc: 12,
          onSave: 'none',
          dmg: [['2d10', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-7c68f9475cbd778d-mind-drinker-vampire': {
      saveActionsAdd: [
        {
          name: 'Mind Siphon (Recharge 5-6)',
          ability: 'int',
          dc: 14,
          onSave: 'half',
          dmg: [['8d6', 'psíquico']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-7c68f9475cbd778d-lawmage': {
      saveActionsAdd: [
        {
          name: 'Glimpse the Temporal Flood (Recharge 5-6)',
          ability: 'int',
          dc: 14,
          onSave: 'none',
          dmg: [['4d8', 'psíquico']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-7c68f9475cbd778d-aurelia': {
      reviewed: true,
      note: "Warleader's Helix (Recharge 5-6) es un ataque con recarga; el motor solo soporta recarga en acciones con salvación.",
    },
    'book-7c68f9475cbd778d-zegana': {
      saveActionsAdd: [
        {
          name: 'Deluge (Recharge 4-6)',
          ability: 'dex',
          dc: 18,
          onSave: 'half',
          dmg: [['4d8', 'contundente']],
          area: { kind: 'line', feet: 30, width: 10, height: 0, self: false },
          recharge: '4-6',
          slot: 'action',
        },
      ],
      reviewed: true,
      note: 'Deluge tiene Recarga 4-6; el motor solo soporta recargas 5-6, 6 o 1/día.',
    },
    'book-00ba2764b562f4da-taza-de-te-mecataz': {
      attacksAdd: [
        {
          name: 'Golpe',
          kind: 'melee',
          atk: 4,
          reach: 5,
          range: null,
          dmg: [['3', 'contundente']],
          magical: false,
          slot: 'action',
        },
      ],
      note: 'Golpe tira 1d3+2 de daño contundente; se cargó el promedio fijo 3 porque el motor solo admite dados d4-d20.',
    },
    'book-00ba2764b562f4da-arcaico': {
      saveActionsAdd: [
        {
          name: 'Unravel Magic (Costs 2 Actions)',
          ability: 'con',
          dc: 22,
          onSave: 'none',
          dmg: [['10d6', 'fuerza']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
      reviewed: true,
      note: 'Spell Mimicry (1/Day) replica el conjuro lanzado por el objetivo y no tiene daño fijo modelable.',
    },
    'book-00ba2764b562f4da-beledros-flosmarcitus': {
      reviewed: true,
      note: 'Miasmal Flow es un desplazamiento que envenena con salvación de Constitución CD 23 sin daño a enemigos (el 1d10 de fuerza es daño propio si termina dentro de un objeto).',
    },
    'book-00ba2764b562f4da-demogodo': {
      saveActionsAdd: [
        {
          name: 'Terrify (Recharge 4-6)',
          ability: 'wis',
          dc: 17,
          onSave: 'half',
          dmg: [['6d10', 'psíquico']],
          area: null,
          recharge: '4-6',
          slot: 'action',
        },
      ],
      reviewed: true,
      note: 'Terrify tiene Recarga 4-6; el motor solo soporta recargas 5-6, 6 o 1/día.',
    },
    'book-00ba2764b562f4da-galazeth-prismari': {
      saveActionsAdd: [
        {
          name: 'Lightning Flash (Costs 2 Actions)',
          ability: 'dex',
          dc: 22,
          onSave: 'none',
          dmg: [['2d10', 'relámpago']],
          area: { kind: 'circle', feet: 15, width: 0, height: 0, self: true },
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-00ba2764b562f4da-magosangre-de-los-oriq': {
      reviewed: true,
      note: 'Blood Boil ya se leyó como acción de salvación; tiene Recarga 4-6 y el motor solo soporta recargas 5-6, 6 o 1/día.',
    },
    'book-00ba2764b562f4da-oraculo-de-strixhaven': {
      reviewed: true,
      note: 'Paradoxy ya se leyó como acción de salvación; tiene Recarga 4-6 y el motor solo soporta recargas 5-6, 6 o 1/día.',
    },
    'book-00ba2764b562f4da-shadrix-plumargentum': {
      reviewed: true,
      note: 'Shadow Slip (Costs 2 Actions) es un desplazamiento que ciega con salvación de Constitución CD 21 sin daño a enemigos (el 1d10 de fuerza es daño propio si termina dentro de un objeto).',
    },
    'book-00ba2764b562f4da-titan-demogodo': {
      saveActionsAdd: [
        {
          name: 'Stalking Nightmare (Costs 2 Actions)',
          ability: 'con',
          dc: 20,
          onSave: 'half',
          dmg: [['4d10', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
        {
          name: 'Terrorize (Costs 3 Actions)',
          ability: 'wis',
          dc: 20,
          onSave: 'half',
          dmg: [['7d10', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'legendary',
        },
      ],
    },
    'book-00ba2764b562f4da-aprendiz-de-sapientium': {
      saveActionsAdd: [
        {
          name: 'Reduce to Memory (Recharge 6)',
          ability: 'con',
          dc: 12,
          onSave: 'half',
          dmg: [['6d10', 'trueno']],
          area: null,
          recharge: '6',
          slot: 'action',
        },
      ],
    },
    'book-00ba2764b562f4da-mago-emerito-de-sapientium': {
      saveActionsAdd: [
        {
          name: 'Reduce to Memory (Recharge 5-6)',
          ability: 'con',
          dc: 13,
          onSave: 'half',
          dmg: [['8d10', 'trueno']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-00ba2764b562f4da-aprendiz-de-prismari': {
      attacksAdd: [
        {
          name: 'Elemental Strike',
          kind: 'melee',
          atk: 4,
          reach: 5,
          range: [60, 60],
          dmg: [['3d6', 'fuego']],
          magical: false,
          slot: 'action',
        },
      ],
      reviewed: true,
      note: 'Elemental Strike permite elegir fuego o frío (se cargó fuego). Surge of Artistry (Recarga 4-6) es un desplazamiento que derriba sin daño a enemigos (el 1d10 de fuerza es daño propio).',
    },
    'book-00ba2764b562f4da-mago-emerito-de-prismari': {
      attacksAdd: [
        {
          name: 'Elemental Strike',
          kind: 'melee',
          atk: 5,
          reach: 5,
          range: [60, 60],
          dmg: [['3d6+2', 'fuego']],
          magical: false,
          slot: 'action',
        },
      ],
      reviewed: true,
      note: 'Elemental Strike permite elegir fuego o frío (se cargó fuego). Surge of Artistry (Recarga 4-6) es un desplazamiento que derriba sin daño a enemigos (el 1d10 de fuerza es daño propio).',
    },
  });
})(typeof window === 'undefined' ? globalThis : window);
