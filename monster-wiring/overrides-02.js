/* Ajustes de cableado de monstruos, lote 02 (ver monster-wiring-overrides.js para el formato). */
(function (root) {
  'use strict';
  Object.assign(root.MonsterWiringOverrides, {
    'book-19ae44ca570d040b-ettercap': {
      reviewed: true,
      note: 'Telaraña (Recarga 5-6) es un ataque a distancia sin daño que solo restringe; no se modela como ataque con daño.',
    },
    'book-19ae44ca570d040b-garra-reptante': {
      attacksAdd: [
        {
          name: 'Garra',
          kind: 'melee',
          atk: 3,
          reach: 5,
          range: null,
          dmg: [['1d4+1', 'contundente']],
          magical: false,
        },
      ],
      note: 'Garra hace 1d4+1 contundente o cortante a elección; se registra contundente.',
    },
    'book-19ae44ca570d040b-espora-de-gas': {
      attacksAdd: [
        {
          name: 'Toque',
          kind: 'melee',
          atk: 0,
          reach: 5,
          range: null,
          dmg: [['1', 'veneno']],
          magical: false,
        },
      ],
    },
    'book-19ae44ca570d040b-kobold-alado': {
      attacksAdd: [
        {
          name: 'Dropped Rock',
          kind: 'ranged',
          atk: 5,
          reach: 0,
          range: [30, 30],
          dmg: [['1d6+3', 'contundente']],
          magical: false,
        },
      ],
      note: 'Dropped Rock cae directo debajo del kobold y no indica distancia en el bloque; se usa alcance 30/30 pies.',
    },
    'book-19ae44ca570d040b-kraken': {
      saveActionsAdd: [
        {
          name: 'Arrojar',
          ability: 'dex',
          dc: 18,
          onSave: 'none',
          dmg: [['1d6', 'contundente']],
          area: null,
          recharge: '',
          slot: 'action',
        },
        {
          name: 'Tormenta de relámpagos',
          ability: 'dex',
          dc: 23,
          onSave: 'half',
          dmg: [['4d10', 'relámpago']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-19ae44ca570d040b-lacero': {
      reviewed: true,
      note: 'Zarcillo es un ataque sin daño que solo agarra y restringe; no se modela como ataque con daño.',
    },
    'book-19ae44ca570d040b-lamia': {
      reviewed: true,
      note: 'Toque embriagador es un ataque de conjuro sin daño que solo aplica maldición; no se modela como ataque con daño.',
    },
    'book-19ae44ca570d040b-notic-o': {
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
    'book-19ae44ca570d040b-otyugh': {
      saveActionsAdd: [
        {
          name: 'Golpe de tentáculo',
          ability: 'con',
          dc: 14,
          onSave: 'half',
          dmg: [['2d6+3', 'contundente']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-19ae44ca570d040b-sucuboancubo': {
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
    'book-19ae44ca570d040b-tarasca': {
      reviewed: true,
      note: 'Tragar usa el ataque de Mordisco (ya modelado) y hace 16d6 de ácido por turno al estar tragado; la salvación de CON CD 20 es de la propia tarrasca para no regurgitar.',
    },
    'book-19ae44ca570d040b-yeti': {
      saveActionsAdd: [
        {
          name: 'Chilling Gaze',
          ability: 'con',
          dc: 13,
          onSave: 'none',
          dmg: [['3d6', 'frío']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-19ae44ca570d040b-yeti-abominable': {
      saveActionsAdd: [
        {
          name: 'Chilling Gaze',
          ability: 'con',
          dc: 18,
          onSave: 'none',
          dmg: [['6d6', 'frío']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-19ae44ca570d040b-arana-gigante': {
      reviewed: true,
      note: 'Telaraña (Recarga 5-6) es un ataque a distancia sin daño que solo restringe; no se modela como ataque con daño.',
    },
    'book-19ae44ca570d040b-buho': {
      attacksAdd: [
        {
          name: 'Garras',
          kind: 'melee',
          atk: 3,
          reach: 5,
          range: null,
          dmg: [['1', 'cortante']],
          magical: false,
        },
      ],
    },
    'book-19ae44ca570d040b-cangrejo': {
      attacksAdd: [
        {
          name: 'Garra',
          kind: 'melee',
          atk: 0,
          reach: 5,
          range: null,
          dmg: [['1', 'contundente']],
          magical: false,
        },
      ],
    },
    'book-19ae44ca570d040b-comadreja': {
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 5,
          reach: 5,
          range: null,
          dmg: [['1', 'perforante']],
          magical: false,
        },
      ],
    },
    'book-19ae44ca570d040b-gato': {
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
    'book-19ae44ca570d040b-lagarto': {
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 0,
          reach: 5,
          range: null,
          dmg: [['1', 'perforante']],
          magical: false,
        },
      ],
    },
    'book-19ae44ca570d040b-mordedores': {
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 5,
          reach: 5,
          range: null,
          dmg: [['1', 'perforante']],
          magical: false,
        },
      ],
    },
    'book-19ae44ca570d040b-pulpo': {
      attacksAdd: [
        {
          name: 'Tentáculos',
          kind: 'melee',
          atk: 4,
          reach: 5,
          range: null,
          dmg: [['1', 'contundente']],
          magical: false,
        },
      ],
    },
    'book-19ae44ca570d040b-tejon': {
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 2,
          reach: 5,
          range: null,
          dmg: [['1', 'perforante']],
          magical: false,
        },
      ],
    },
    'book-94dc34045c87d2d0-cerebro-anciano': {
      saveActionsAdd: [
        {
          name: 'Mind Blast (Recharge 5-6)',
          ability: 'int',
          dc: 18,
          onSave: 'none',
          dmg: [['5d10+5', 'psíquico']],
          area: { kind: 'circle', feet: 60, width: 0, height: 0, self: true },
          recharge: '5-6',
          slot: 'action',
        },
      ],
      reviewed: true,
      note: 'Psychic Link no pide salvación al lanzarse (el objetivo intenta CAR CD 18 luego para romper el vínculo y solo recibe daño si la supera).',
    },
    'book-94dc34045c87d2d0-bodak': {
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
    'book-94dc34045c87d2d0-catoblepas': {
      saveActionsAdd: [
        {
          name: 'Death Ray (Recharge 5-6)',
          ability: 'con',
          dc: 16,
          onSave: 'half',
          dmg: [['8d8', 'necrótico']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-94dc34045c87d2d0-beso-mortifero': {
      saveActionsAdd: [
        {
          name: 'Drenar sangre',
          ability: 'con',
          dc: 16,
          onSave: 'none',
          dmg: [['4d10', 'relámpago']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-94dc34045c87d2d0-gauth': {
      reviewed: true,
      note: 'Eye Rays dispara 3 rayos aleatorios de 6 opciones distintas (solo Enervation Ray CON CD 14 4d8 necrótico mitad y Fire Ray DES CD 14 4d10 fuego hacen daño); no se resume en una sola salvación.',
    },
    'book-94dc34045c87d2d0-observador': {
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 5,
          reach: 5,
          range: null,
          dmg: [['1', 'perforante']],
          magical: false,
        },
      ],
      reviewed: true,
      note: 'Eye Rays dispara 2 rayos aleatorios de 4 opciones distintas (solo Frost Ray DES CD 12 3d6 frío hace daño); no se resume en una sola salvación.',
    },
    'book-94dc34045c87d2d0-engendro-de-kyuss': {
      saveActionsAdd: [
        {
          name: 'Burrowing Worm',
          ability: 'dex',
          dc: 11,
          onSave: 'none',
          dmg: [['2d6', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-94dc34045c87d2d0-gigante-de-fuego-acorazado': {
      saveActionsAdd: [
        {
          name: 'Shield Charge',
          ability: 'str',
          dc: 21,
          onSave: 'none',
          dmg: [['3d6+8', 'contundente']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
      note: 'Shield Charge exige primero impacto con Fireshield; el daño (3d6+8, o 6d6+8 si ya estaba derribado) aplica solo si falla la salvación por 5 o más.',
    },
    'book-94dc34045c87d2d0-tormentas-quintaesencia': {
      saveActionsAdd: [
        {
          name: 'Thunderbolt (2 Actions)',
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
    'book-94dc34045c87d2d0-gorro-rojo': {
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
    'book-94dc34045c87d2d0-choldrith': {
      reviewed: true,
      note: 'Telaraña (Recarga 5-6) es un ataque sin daño que solo restringe; Spectral Dagger ya está como ataque adicional (su recarga por descanso corto/largo no se modela en ataques).',
    },
    'book-94dc34045c87d2d0-rastreador-reptante': {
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
    'book-94dc34045c87d2d0-rata-craneal': {
      attacksAdd: [
        {
          name: 'Mordisco',
          kind: 'melee',
          atk: 4,
          reach: 5,
          range: null,
          dmg: [['1', 'perforante']],
          magical: false,
        },
      ],
    },
    'book-94dc34045c87d2d0-salamandra-flamigera-guerrera': {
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
    'book-94dc34045c87d2d0-testigo-mental': {
      reviewed: true,
      note: 'Eye Rays dispara 3 rayos aleatorios de 6 opciones distintas (solo Psychic Ray INT CD 13 6d8 psíquico hace daño); no se resume en una sola salvación.',
    },
    'book-94dc34045c87d2d0-trampero': {
      saveActionsAdd: [
        {
          name: 'Asfixiar',
          ability: 'dex',
          dc: 14,
          onSave: 'none',
          dmg: [
            ['4d6+3', 'contundente'],
            ['1d6', 'ácido'],
          ],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-94dc34045c87d2d0-cuentapesadillas-yuan-ti': {
      saveActionsAdd: [
        {
          name: 'Invoke Nightmare (Recharges after a Short or Long Rest)',
          ability: 'int',
          dc: 13,
          onSave: 'none',
          dmg: [['2d10', 'psíquico']],
          area: null,
          recharge: '1/day',
          slot: 'action',
        },
      ],
    },
    'book-2a479a659f9e606a-alyxian-the-tormented': {
      saveActionsAdd: [
        {
          name: 'Void Eyes (Recharge 5-6)',
          ability: 'con',
          dc: 17,
          onSave: 'half',
          dmg: [['8d6', 'necrótico']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-2a479a659f9e606a-galsariad-ardyth-tier-1': {
      reviewed: true,
      note: 'Distort Gravity (1/Day) es una acción adicional sin ataque ni salvación (1d6 de fuerza automático a 5 pies y efecto de flotar).',
    },
    'book-2a479a659f9e606a-galsariad-ardyth-tier-2': {
      reviewed: true,
      note: 'Distort Gravity (1/Day) es una acción adicional sin ataque ni salvación (2d6 de fuerza automático a 5 pies y efecto de flotar).',
    },
    'book-2a479a659f9e606a-galsariad-ardyth-tier-3': {
      reviewed: true,
      note: 'Distort Gravity (1/Day) es una acción adicional sin ataque ni salvación (4d6 de fuerza automático a 5 pies y efecto de flotar).',
    },
    'book-2a479a659f9e606a-monastic-high-curator': {
      saveActionsAdd: [
        {
          name: 'Brain Burn (Recharge 4-6)',
          ability: 'con',
          dc: 18,
          onSave: 'half',
          dmg: [['8d6', 'psíquico']],
          area: null,
          recharge: '4-6',
          slot: 'action',
        },
      ],
      note: 'En el bloque original Brain Burn recarga con 4-6; el esquema del motor solo admite 5-6.',
    },
    'book-2a479a659f9e606a-swarm-of-sorrowfish': {
      saveActionsAdd: [
        {
          name: 'Desolate Drain (Recharge 5-6)',
          ability: 'wis',
          dc: 13,
          onSave: 'half',
          dmg: [['7d6', 'psíquico']],
          area: { kind: 'circle', feet: 5, width: 0, height: 0, self: true },
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-e21538c8ec892876-bruma-vampirica': {
      saveActionsAdd: [
        {
          name: 'Drenar vida',
          ability: 'con',
          dc: 13,
          onSave: 'none',
          dmg: [['2d6+3', 'necrótico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-e21538c8ec892876-kraken-deforme': {
      saveActionsAdd: [
        {
          name: 'Arrojar',
          ability: 'dex',
          dc: 16,
          onSave: 'none',
          dmg: [['1d6', 'contundente']],
          area: null,
          recharge: '',
          slot: 'action',
        },
        {
          name: 'Tormenta de relámpagos',
          ability: 'dex',
          dc: 16,
          onSave: 'half',
          dmg: [['3d10', 'relámpago']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
    'book-e21538c8ec892876-nereida': {
      saveActionsAdd: [
        {
          name: 'Drowning Kiss (Recharge 5-6)',
          ability: 'con',
          dc: 13,
          onSave: 'none',
          dmg: [['3d12+3', 'ácido']],
          area: null,
          recharge: '5-6',
          slot: 'action',
        },
      ],
    },
    'book-e21538c8ec892876-sirena': {
      saveActionsAdd: [
        {
          name: 'Stupefying Touch',
          ability: 'int',
          dc: 13,
          onSave: 'none',
          dmg: [['3d6+3', 'psíquico']],
          area: null,
          recharge: '',
          slot: 'action',
        },
      ],
    },
  });
})(typeof window === 'undefined' ? globalThis : window);
