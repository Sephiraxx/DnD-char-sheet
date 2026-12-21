// Spell visuals for the 2014 catalog. Rules and cast resolution remain in the character sheet.
(function (root) {
  'use strict';
  const archetypes = Object.create(null);
  const classify = (kind, ids) => {
    for (const id of ids.split(' ')) archetypes[id] = kind;
  };
  classify('aura-instant', 'arms-of-hadar earth-tremor sword-burst thunderclap word-of-radiance');
  classify(
    'aura-persistent',
    'antilife-shell antimagic-field ashardalons-stride aura-of-life aura-of-purity aura-of-vitality circle-of-power crusaders-mantle globe-of-invulnerability holy-aura spirit-guardians spirit-shroud warding-wind',
  );
  classify('beam', 'disintegrate enervation lightning-lure ray-of-enfeeblement scorching-ray witch-bolt');
  classify(
    'buff',
    'absorb-elements aid air-bubble alter-self animal-friendship animal-shapes armor-of-agathys awaken bane barkskin beacon-of-hope beast-bond beast-sense bestow-curse blade-ward bless blindness-deafness blur borrowed-knowledge catnap cause-fear charm-monster charm-person command compelled-duel compulsion contingency crown-of-madness darkvision death-ward disguise-self dispel-evil-and-good divine-favor divine-word dominate-beast dominate-monster dominate-person draconic-transformation dragons-breath dream earthbind elemental-bane elemental-weapon enemies-abound enhance-ability enlarge-reduce enthrall expeditious-retreat eyebite false-life fast-friends feather feign-death fire-shield fizbans-platinum-shield flame-arrows flame-blade flesh-to-stone fly foresight fortunes-favor freedom-of-movement friends gaseous-form geas gentle-repose gift-of-alacrity glibness greaterinvis guardian-of-nature guidance haste heat-metal heroes-feast heroism hex hold hold-monster holy-weapon hunters-mark imprisonment incite-greed intellect-fortress investiture-of-flame investiture-of-ice investiture-of-stone investiture-of-wind invisibility invulnerability jump kinetic-jaunt laughter levitate longstrider mage-armor magic-jar magic-weapon mass-polymorph mass-suggestion mental-prison mind-blank mirror-image mislead modify-memory motivational-speech nondetection nystuls-magic-aura ottos-irresistible-dance pass-without-trace planar-binding polymorph power-word-kill power-word-pain power-word-stun primordial-ward protection-from-energy protection-from-evil-and-good protection-from-poison rarys-telepathic-bond reality-break resistance sanctuary see-invisibility seeming sequester shadow-blade shadow-of-moil shapechange shield shield-of-faith shillelagh silvery skill-empowerment soul-cage spider-climb stoneskin suggestion swift-quiver tashas-otherworldly-guise telekinesis telepathy tensers-transformation tether-essence time-stop tongues true-polymorph true-seeing true-strike warding-bond water-breathing water-walk wind-walk',
  );
  classify(
    'column',
    'bones-of-the-earth call-lightning conjure-volley dawn flame-strike freedom-of-the-waves ice-storm maelstrom magic-circle moonbeam reverse-gravity sleet-storm storm-of-vengeance whirlwind',
  );
  classify(
    'cone',
    'burning-hands color-spray cone-of-cold conjure-barrage fear frost-fingers prismatic-spray pulse-wave rimes-binding-ice spray-of-cards',
  );
  classify(
    'cube',
    'abi-dalzims-horrid-wilting alarm antipathy-sympathy cloud-of-daggers control-flames control-water control-winds create-bonfire create-or-destroy-water creation druid-grove druidcraft dust-devil entangle erupting-earth evards-black-tentacles fabricate faeriefire fire-storm forbiddance forcecage gate-seal grease guards-and-wards hallucinatory-terrain hypnotic illusion major-image maximillians-earthen-grasp mold-earth mordenkainens-private-sanctum move-earth nathairs-mischief phantasmal-force programmed-illusion shape-water silent-image slow thunderwave transmute-rock web wrath-of-nature',
  );
  classify(
    'heal',
    'cure greater-restoration heal healing-spirit healingword lesser-restoration life-transference mass-cure-wounds mass-heal mass-healing-word power-word-heal prayer-of-healing raise-dead regenerate reincarnate remove-curse resurrection revivify spare-the-dying true-resurrection',
  );
  classify(
    'line',
    'aganazzars-scorcher gravity-fissure gust-of-wind lightning-bolt sunbeam tashas-caustic-brew tidal-wave',
  );
  classify(
    'multi',
    'chain-lightning crown-of-stars eldritch-blast jims-magic-missile magic-missile melfs-minute-meteors',
  );
  classify(
    'on-hit',
    'banishing-smite blinding-smite branding-smite ensnaring-strike hail-of-thorns lightning-arrow searing-smite staggering-smite thunderous-smite wrathful-smite zephyr-strike',
  );
  classify(
    'projectile',
    'acid-splash catapult chaos-bolt chill-touch chromatic-orb fire-bolt guiding-bolt magic-stone melfs-acid-arrow poison-spray produce-flame raulothims-psychic-lance ray-of-frost ray-of-sickness thorn-whip',
  );
  classify(
    'sphere',
    'calm-emotions circle-of-death cloudkill confusion control-weather dark-star darkness daylight delayed-blast-fireball destructive-wave earthquake fireball flaming-sphere fog-cloud glyph-of-warding gravity-sinkhole hallow hunger-of-hadar ice-knife incendiary-cloud insect-plague leomunds-tiny-hut maddening-darkness magnify-gravity meteor-swarm otilukes-freezing-sphere otilukes-resilient-sphere plant-growth pyrotechnics ravenous-void shatter sickening-radiance silence sleep snare snillocs-snowball-swarm spike-growth stinking-cloud storm-sphere sunburst symbol synaptic-static vitriolic-sphere watery-sphere weird wither-and-bloom zone-of-truth',
  );
  classify(
    'strike',
    'antagonize blight dissonant-whispers feeblemind finger-of-death frostbite harm hellish-rebuke immolation infestation mind-sliver mind-spike mockery negative-energy-flood phantasmal-killer psychic-scream sacred-flame sapping-sting tashas-mind-whip time-ravage toll-the-dead',
  );
  classify(
    'summon',
    'animate-dead animate-objects bigbys-hand blade-of-disaster clone conjure-animals conjure-celestial conjure-elemental conjure-fey conjure-minor-elementals conjure-woodland-beings create-homunculus create-magen create-undead danse-macabre find-familiar find-greater-steed find-steed flock-of-familiars galders-speedy-courier galders-tower giant-insect grasping-vine guardian-of-faith illusory-dragon infernal-calling mighty-fortress mordenkainens-faithful-hound mordenkainens-magnificent-mansion mordenkainens-sword phantom-steed planar-ally simulacrum spirit-of-death spiritual-weapon summon-aberration summon-beast summon-celestial summon-construct summon-draconic-spirit summon-elemental summon-fey summon-fiend summon-greater-demon summon-lesser-demons summon-shadowspawn summon-undead temple-of-the-gods tiny-servant unseen-servant',
  );
  classify(
    'teleport',
    'arcane-gate astral-projection banishment blink demiplane dimension dimension-door dream-of-the-blue-veil etherealness far-step freedom-of-the-winds gate leomunds-secret-chest maze misty-step plane-shift scatter steel-wind-strike teleport teleportation-circle temporal-shunt thunder-step transport-via-plants tree-stride vortex-warp word-of-recall',
  );
  classify(
    'touch',
    'booming-blade contagion green-flame-blade inflict-wounds primal-savagery shocking-grasp vampiric-touch',
  );
  classify(
    'utility',
    'animal-messenger arcane-eye arcane-lock augury ceremony clairvoyance commune commune-with-nature comprehend-languages contact-other-plane continual-flame cordon-of-arrows counter create-food-and-water create-spelljamming-helm dancing-lights detect-evil-and-good detect-poison-and-disease detect-thoughts detectmagic dispel distort-value divination drawmijs-instant-summons encode-thoughts find-the-path find-traps gift-of-gab goodberry gust identify illusory-script immovable-object jims-glowing-coin knock legend-lore light locate-animals-or-plants locate-creature locate-object magehand magic-mouth meld-into-stone mending message mirage-arcane passwall prestidigitation project-image purify-food-and-drink rope-trick scrying sending skywrite speak-with-animals speak-with-dead speak-with-plants stone-shape tensers-floating-disk thaumaturgy warp-sense wish wristpocket',
  );
  classify(
    'wall',
    'blade-barrier prismatic-wall tsunami wall-of-fire wall-of-force wall-of-ice wall-of-light wall-of-sand wall-of-stone wall-of-thorns wall-of-water wind-wall',
  );
  classify('buff', 'bardic-inspiration barbarian-rage symbiotic-entity');
  const featureAuras = Object.freeze({
    'aura-of-protection': 'Aura de protección',
    'aura-of-devotion': 'Aura de devoción',
    'aura-of-warding': 'Aura de custodia',
    'aura-of-courage': 'Aura de coraje',
    'halo-of-spores': 'Halo de esporas',
  });
  classify('aura-persistent', Object.keys(featureAuras).join(' '));
  classify('strike', 'halo-of-spores');
  classify('utility', 'counterspell');

  /* Rasgos de clase con animación propia en el tablero (no son conjuros). Cada fila:
     id, arquetipo, a quién apunta, clase ('feat' para una dote), nombre, nombre en inglés, rasgos de la ficha que la disparan.
     · a quién: 'self' (el lanzador), 'around' (desde el lanzador hacia su alrededor), 'ally' o 'foe'
       (la criatura elegida en el tablero; sin una, se dibuja sobre el lanzador).
     · rasgos: 'feat:<id>' (Rasgo de la ficha), 'res:<id>' (recurso de clase) o la clave de SubclassFX
       '<subclase>:<rasgo en inglés>' (con '@<opción>' para opciones elegidas). Separados por ' | '. */
  const classAbilities = Object.freeze(
    Object.fromEntries(
      [
        // Rasgos de clase básicos
        ['cf-second-wind', 'heal', 'self', 'fighter', 'Segundo aliento', 'Second Wind', 'res:second-wind'],
        ['cf-action-surge', 'buff', 'self', 'fighter', 'Acción súbita', 'Action Surge', 'res:action-surge'],
        ['cf-indomitable', 'buff', 'self', 'fighter', 'Indomable', 'Indomitable', 'res:indomitable'],
        ['cf-lay-on-hands', 'heal', 'ally', 'paladin', 'Imposición de manos', 'Lay on Hands', 'res:lay-on-hands'],
        ['cf-divine-sense', 'aura-instant', 'around', 'paladin', 'Sentido divino', 'Divine Sense', 'res:divine-sense'],
        ['cf-cleansing-touch', 'heal', 'ally', 'paladin', 'Toque purificador', 'Cleansing Touch', 'res:cleansing'],
        ['cf-divine-smite', 'strike', 'foe', 'paladin', 'Castigo divino', 'Divine Smite', 'feat:smite'],
        ['cf-wild-shape', 'buff', 'self', 'druid', 'Forma salvaje', 'Wild Shape', 'res:wild-shape'],
        [
          'cf-fungal-infestation',
          'strike',
          'foe',
          'druid',
          'Infestación fúngica',
          'Fungal Infestation',
          'res:fungal-infestation | druid-circle-of-spores:Fungal Infestation',
        ],
        [
          'cf-arcane-recovery',
          'buff',
          'self',
          'wizard',
          'Recuperación arcana',
          'Arcane Recovery',
          'res:arcane-recovery',
        ],
        ['cf-flash-of-genius', 'buff', 'ally', 'artificer', 'Destello de genialidad', 'Flash of Genius', 'res:flash'],
        ['cf-eldritch-cannon', 'buff', 'self', 'artificer', 'Cañón sobrenatural', 'Eldritch Cannon', 'res:cannon'],
        ['cf-flurry-of-blows', 'strike', 'foe', 'monk', 'Ráfaga de golpes', 'Flurry of Blows', 'feat:flurry'],
        ['cf-martial-arts', 'strike', 'foe', 'monk', 'Artes marciales', 'Martial Arts', 'feat:martial-arts'],
        ['cf-patient-defense', 'buff', 'self', 'monk', 'Defensa paciente', 'Patient Defense', 'feat:patient'],
        ['cf-step-of-the-wind', 'buff', 'self', 'monk', 'Paso del viento', 'Step of the Wind', 'feat:step-wind'],
        ['cf-deflect-missiles', 'buff', 'self', 'monk', 'Desviar proyectiles', 'Deflect Missiles', 'feat:deflect'],
        [
          'cf-cunning-dash',
          'buff',
          'self',
          'rogue',
          'Acción astuta: Correr',
          'Cunning Action: Dash',
          'feat:cunning-dash',
        ],
        [
          'cf-cunning-disengage',
          'buff',
          'self',
          'rogue',
          'Acción astuta: Destrabarse',
          'Cunning Action: Disengage',
          'feat:cunning-disengage',
        ],
        [
          'cf-cunning-hide',
          'buff',
          'self',
          'rogue',
          'Acción astuta: Esconderse',
          'Cunning Action: Hide',
          'feat:cunning-hide',
        ],
        ['cf-uncanny-dodge', 'buff', 'self', 'rogue', 'Esquiva asombrosa', 'Uncanny Dodge', 'feat:uncanny-dodge'],
        // Bárbaro
        ['cf-frenzy', 'buff', 'self', 'barbarian', 'Frenesí', 'Frenzy', 'barbarian-path-of-the-berserker:Frenzy'],
        [
          'cf-zealous-presence',
          'aura-instant',
          'around',
          'barbarian',
          'Presencia fervorosa',
          'Zealous Presence',
          'barbarian-path-of-the-zealot:Zealous Presence',
        ],
        [
          'cf-fanatical-focus',
          'buff',
          'self',
          'barbarian',
          'Concentración fanática',
          'Fanatical Focus',
          'barbarian-path-of-the-zealot:Fanatical Focus',
        ],
        [
          'cf-infectious-fury',
          'strike',
          'foe',
          'barbarian',
          'Furia contagiosa',
          'Infectious Fury',
          'barbarian-path-of-the-beast:Infectious Fury',
        ],
        [
          'cf-call-the-hunt',
          'aura-instant',
          'around',
          'barbarian',
          'Llamar a la cacería',
          'Call the Hunt',
          'barbarian-path-of-the-beast:Call the Hunt',
        ],
        [
          'cf-magic-awareness',
          'aura-instant',
          'around',
          'barbarian',
          'Consciencia mágica',
          'Magic Awareness',
          'barbarian-path-of-wild-magic:Magic Awareness',
        ],
        [
          'cf-bolstering-magic',
          'buff',
          'ally',
          'barbarian',
          'Magia reconfortante',
          'Bolstering Magic',
          'barbarian-path-of-wild-magic:Bolstering Magic',
        ],
        // Bardo
        [
          'cf-spirit-session',
          'buff',
          'self',
          'bard',
          'Sesión espiritista',
          'Spirit Session',
          'bard-college-of-spirits:Spirit Session',
        ],
        [
          'cf-tales-from-beyond',
          'buff',
          'self',
          'bard',
          'Relatos del más allá',
          'Tales from Beyond',
          'bard-college-of-spirits:Tales from Beyond',
        ],
        [
          'cf-mantle-of-inspiration',
          'heal',
          'around',
          'bard',
          'Manto de inspiración',
          'Mantle of Inspiration',
          'bard-college-of-glamour:Mantle of Inspiration',
        ],
        [
          'cf-enthralling-performance',
          'aura-instant',
          'around',
          'bard',
          'Actuación cautivadora',
          'Enthralling Performance',
          'bard-college-of-glamour:Enthralling Performance',
        ],
        [
          'cf-mantle-of-majesty',
          'buff',
          'self',
          'bard',
          'Manto de majestad',
          'Mantle of Majesty',
          'bard-college-of-glamour:Mantle of Majesty',
        ],
        [
          'cf-unbreakable-majesty',
          'buff',
          'self',
          'bard',
          'Majestad inquebrantable',
          'Unbreakable Majesty',
          'bard-college-of-glamour:Unbreakable Majesty',
        ],
        [
          'cf-psychic-blades',
          'strike',
          'foe',
          'bard',
          'Hojas psíquicas',
          'Psychic Blades',
          'bard-college-of-whispers:Psychic Blades',
        ],
        [
          'cf-words-of-terror',
          'strike',
          'foe',
          'bard',
          'Palabras de terror',
          'Words of Terror',
          'bard-college-of-whispers:Words of Terror',
        ],
        [
          'cf-mantle-of-whispers',
          'buff',
          'self',
          'bard',
          'Manto de susurros',
          'Mantle of Whispers',
          'bard-college-of-whispers:Mantle of Whispers',
        ],
        [
          'cf-shadow-lore',
          'strike',
          'foe',
          'bard',
          'Saber de las sombras',
          'Shadow Lore',
          'bard-college-of-whispers:Shadow Lore',
        ],
        [
          'cf-performance-of-creation',
          'buff',
          'self',
          'bard',
          'Interpretación de la creación',
          'Performance of Creation',
          'bard-college-of-creation:Performance of Creation',
        ],
        [
          'cf-animating-performance',
          'buff',
          'self',
          'bard',
          'Actuación animadora',
          'Animating Performance',
          'bard-college-of-creation:Animating Performance',
        ],
        [
          'cf-universal-speech',
          'aura-instant',
          'around',
          'bard',
          'Habla universal',
          'Universal Speech',
          'bard-college-of-eloquence:Universal Speech',
        ],
        [
          'cf-infectious-inspiration',
          'buff',
          'ally',
          'bard',
          'Inspiración contagiosa',
          'Infectious Inspiration',
          'bard-college-of-eloquence:Infectious Inspiration',
        ],
        [
          'cf-cutting-words',
          'strike',
          'foe',
          'bard',
          'Palabras cortantes',
          'Cutting Words',
          'bard-college-of-lore:Cutting Words',
        ],
        [
          'cf-peerless-skill',
          'buff',
          'self',
          'bard',
          'Habilidad sin igual',
          'Peerless Skill',
          'bard-college-of-lore:Peerless Skill',
        ],
        // Druida
        [
          'cf-natural-recovery',
          'buff',
          'self',
          'druid',
          'Recuperación natural',
          'Natural Recovery',
          'druid-circle-of-the-land:Natural Recovery',
        ],
        [
          'cf-elemental-wild-shape',
          'buff',
          'self',
          'druid',
          'Forma salvaje elemental',
          'Elemental Wild Shape',
          'druid-circle-of-the-moon:Elemental Wild Shape',
        ],
        [
          'cf-balm-of-the-summer-court',
          'heal',
          'ally',
          'druid',
          'Bálsamo de la Corte de Verano',
          'Balm of the Summer Court',
          'druid-circle-of-dreams:Balm of the Summer Court',
        ],
        [
          'cf-hidden-paths',
          'buff',
          'self',
          'druid',
          'Senderos ocultos',
          'Hidden Paths',
          'druid-circle-of-dreams:Hidden Paths',
        ],
        [
          'cf-spirit-totem',
          'heal',
          'around',
          'druid',
          'Tótem espiritual',
          'Spirit Totem',
          'druid-circle-of-the-shepherd:Spirit Totem',
        ],
        [
          'cf-faithful-summons',
          'aura-instant',
          'around',
          'druid',
          'Invocación leal',
          'Faithful Summons',
          'druid-circle-of-the-shepherd:Faithful Summons',
        ],
        [
          'cf-cosmic-omen',
          'buff',
          'ally',
          'druid',
          'Presagio cósmico',
          'Cosmic Omen',
          'druid-circle-of-stars:Cosmic Omen',
        ],
        [
          'cf-starry-archer',
          'strike',
          'foe',
          'druid',
          'Forma estelar: Arquero',
          'Starry Form: Archer',
          'sfx:druid-circle-of-stars-archer',
        ],
        [
          'cf-starry-chalice',
          'heal',
          'ally',
          'druid',
          'Forma estelar: Cáliz',
          'Starry Form: Chalice',
          'sfx:druid-circle-of-stars-chalice',
        ],
        [
          'cf-starry-dragon',
          'buff',
          'self',
          'druid',
          'Forma estelar: Dragón',
          'Starry Form: Dragon',
          'sfx:druid-circle-of-stars-dragon',
        ],
        [
          'cf-cauterizing-flames',
          'strike',
          'foe',
          'druid',
          'Llamas cauterizantes',
          'Cauterizing Flames',
          'druid-circle-of-wildfire:Cauterizing Flames',
        ],
        [
          'cf-blazing-revival',
          'heal',
          'self',
          'druid',
          'Renacer llameante',
          'Blazing Revival',
          'druid-circle-of-wildfire:Blazing Revival',
        ],
        [
          'cf-summon-wildfire-spirit',
          'aura-instant',
          'around',
          'druid',
          'Invocar espíritu del fuego salvaje',
          'Summon Wildfire Spirit',
          'druid-circle-of-wildfire:Summon Wildfire Spirit',
        ],
        // Clérigo, paladín y guerrero: lote 73
        [
          'cf-visions-of-the-past',
          'buff',
          'self',
          'cleric',
          'Visiones del pasado',
          'Visions of the Past',
          'cleric-knowledge-domain:Visions of the Past',
        ],
        [
          'cf-warding-flare',
          'strike',
          'foe',
          'cleric',
          'Destello protector',
          'Warding Flare',
          'cleric-light-domain:Warding Flare',
        ],
        [
          'cf-wrath-of-the-storm',
          'strike',
          'foe',
          'cleric',
          'Ira de la tormenta',
          'Wrath of the Storm',
          'cleric-tempest-domain:Wrath of the Storm',
        ],
        [
          'cf-war-priest',
          'buff',
          'self',
          'cleric',
          'Sacerdote de guerra',
          'War Priest',
          'cleric-war-domain:War Priest',
        ],
        [
          'cf-eyes-of-the-grave',
          'aura-instant',
          'around',
          'cleric',
          'Ojos de la tumba',
          'Eyes of the Grave',
          'cleric-grave-domain:Eyes of the Grave',
        ],
        [
          'cf-sentinel-at-deaths-door',
          'buff',
          'ally',
          'cleric',
          'Centinela a las puertas de la muerte',
          "Sentinel at Death's Door",
          "cleric-grave-domain:Sentinel at Death's Door",
        ],
        [
          'cf-embodiment-of-the-law',
          'buff',
          'self',
          'cleric',
          'Encarnación de la ley',
          'Embodiment of the Law',
          'cleric-order-domain:Embodiment of the Law',
        ],
        [
          'cf-emboldening-bond',
          'buff',
          'around',
          'cleric',
          'Vínculo alentador',
          'Emboldening Bond',
          'cleric-peace-domain:Emboldening Bond',
        ],
        [
          'cf-steps-of-night',
          'buff',
          'self',
          'cleric',
          'Pasos de la noche',
          'Steps of Night',
          'cleric-twilight-domain:Steps of Night',
        ],
        [
          'cf-holy-nimbus',
          'aura-instant',
          'around',
          'paladin',
          'Nimbo sagrado',
          'Holy Nimbus',
          'paladin-oath-of-devotion:Holy Nimbus',
        ],
        [
          'cf-undying-sentinel',
          'heal',
          'self',
          'paladin',
          'Centinela imperecedero',
          'Undying Sentinel',
          'paladin-oath-of-the-ancients:Undying Sentinel',
        ],
        [
          'cf-elder-champion',
          'buff',
          'self',
          'paladin',
          'Campeón anciano',
          'Elder Champion',
          'paladin-oath-of-the-ancients:Elder Champion',
        ],
        [
          'cf-dread-lord',
          'aura-instant',
          'around',
          'paladin',
          'Señor del terror',
          'Dread Lord',
          'paladin-oathbreaker:Dread Lord',
        ],
        [
          'cf-exalted-champion',
          'aura-instant',
          'around',
          'paladin',
          'Campeón exaltado',
          'Exalted Champion',
          'paladin-oath-of-the-crown:Exalted Champion',
        ],
        [
          'cf-glorious-defense',
          'buff',
          'ally',
          'paladin',
          'Defensa gloriosa',
          'Glorious Defense',
          'paladin-oath-of-glory:Glorious Defense',
        ],
        [
          'cf-living-legend',
          'buff',
          'self',
          'paladin',
          'Leyenda viviente',
          'Living Legend',
          'paladin-oath-of-glory:Living Legend',
        ],
        [
          'cf-mortal-bulwark',
          'buff',
          'self',
          'paladin',
          'Baluarte mortal',
          'Mortal Bulwark',
          'paladin-oath-of-the-watchers:Mortal Bulwark',
        ],
        [
          'cf-avenging-angel',
          'buff',
          'self',
          'paladin',
          'Ángel vengador',
          'Avenging Angel',
          'paladin-oath-of-vengeance:Avenging Angel',
        ],
        [
          'cf-invincible-conqueror',
          'buff',
          'self',
          'paladin',
          'Conquistador invencible',
          'Invincible Conqueror',
          'paladin-oath-of-conquest:Invincible Conqueror',
        ],
        [
          'cf-commanders-strike',
          'buff',
          'ally',
          'fighter',
          'Maniobra: Golpe del comandante',
          "Maneuver: Commander's Strike",
          'fighter-battle-master:Combat Superiority@commanders',
        ],
        [
          'cf-evasive-footwork',
          'buff',
          'self',
          'fighter',
          'Maniobra: Juego de pies evasivo',
          'Maneuver: Evasive Footwork',
          'fighter-battle-master:Combat Superiority@evasive',
        ],
        [
          'cf-parry',
          'buff',
          'self',
          'fighter',
          'Maniobra: Parada',
          'Maneuver: Parry',
          'fighter-battle-master:Combat Superiority@parry',
        ],
        [
          'cf-precision-attack',
          'buff',
          'self',
          'fighter',
          'Maniobra: Ataque preciso',
          'Maneuver: Precision Attack',
          'fighter-battle-master:Combat Superiority@precision',
        ],
        [
          'cf-rally',
          'heal',
          'ally',
          'fighter',
          'Maniobra: Reagrupar',
          'Maneuver: Rally',
          'fighter-battle-master:Combat Superiority@rally',
        ],
        [
          'cf-ambush',
          'buff',
          'self',
          'fighter',
          'Maniobra: Emboscada',
          'Maneuver: Ambush',
          'fighter-battle-master:Combat Superiority@ambush',
        ],
        [
          'cf-bait-and-switch',
          'buff',
          'self',
          'fighter',
          'Maniobra: Cebo y cambio',
          'Maneuver: Bait and Switch',
          'fighter-battle-master:Combat Superiority@bait',
        ],
        [
          'cf-commanding-presence',
          'buff',
          'self',
          'fighter',
          'Maniobra: Presencia imponente',
          'Maneuver: Commanding Presence',
          'fighter-battle-master:Combat Superiority@presence',
        ],
        [
          'cf-grappling-strike',
          'strike',
          'foe',
          'fighter',
          'Maniobra: Golpe de presa',
          'Maneuver: Grappling Strike',
          'fighter-battle-master:Combat Superiority@grappling',
        ],
        [
          'cf-tactical-assessment',
          'buff',
          'self',
          'fighter',
          'Maniobra: Evaluación táctica',
          'Maneuver: Tactical Assessment',
          'fighter-battle-master:Combat Superiority@tactical',
        ],
        [
          'cf-fighting-spirit',
          'buff',
          'self',
          'fighter',
          'Espíritu de lucha',
          'Fighting Spirit',
          'fighter-samurai:Fighting Spirit',
        ],
        [
          'cf-strength-before-death',
          'buff',
          'self',
          'fighter',
          'Fuerza ante la muerte',
          'Strength before Death',
          'fighter-samurai:Strength before Death',
        ],
        [
          'cf-guarded-mind',
          'buff',
          'self',
          'fighter',
          'Mente protegida',
          'Guarded Mind',
          'fighter-psi-warrior:Guarded Mind',
        ],
        [
          'cf-psionic-energy',
          'buff',
          'self',
          'fighter',
          'Dados de energía psiónica',
          'Psionic Energy',
          'sfx:fighter-psi-warrior-psi',
        ],
        [
          'cf-psionic-recovery',
          'buff',
          'self',
          'fighter',
          'Recuperar un dado psiónico',
          'Psionic Recovery',
          'sfx:fighter-psi-warrior-psi-recover',
        ],
        [
          'cf-telekinetic-adept',
          'buff',
          'self',
          'fighter',
          'Adepto telequinético',
          'Telekinetic Adept',
          'fighter-psi-warrior:Telekinetic Adept',
        ],
        [
          'cf-bulwark-of-force',
          'buff',
          'around',
          'fighter',
          'Baluarte de fuerza',
          'Bulwark of Force',
          'fighter-psi-warrior:Bulwark of Force',
        ],
        [
          'cf-arcane-shot',
          'strike',
          'foe',
          'fighter',
          'Disparo arcano',
          'Arcane Shot',
          'fighter-arcane-archer:Arcane Shot',
        ],
        [
          'cf-warding-maneuver',
          'buff',
          'ally',
          'fighter',
          'Maniobra protectora',
          'Warding Maneuver',
          'fighter-cavalier:Warding Maneuver',
        ],
        [
          'cf-unwavering-mark',
          'strike',
          'foe',
          'fighter',
          'Marca inquebrantable',
          'Unwavering Mark',
          'fighter-cavalier:Unwavering Mark',
        ],
        [
          'cf-unleash-incarnation',
          'strike',
          'foe',
          'fighter',
          'Desatar encarnación',
          'Unleash Incarnation',
          'fighter-echo-knight:Unleash Incarnation',
        ],
        [
          'cf-shadow-martyr',
          'buff',
          'ally',
          'fighter',
          'Mártir de sombra',
          'Shadow Martyr',
          'fighter-echo-knight:Shadow Martyr',
        ],
        [
          'cf-reclaim-potential',
          'heal',
          'self',
          'fighter',
          'Recuperar potencial',
          'Reclaim Potential',
          'fighter-echo-knight:Reclaim Potential',
        ],
        [
          'cf-giants-might',
          'buff',
          'self',
          'fighter',
          'Poder del gigante',
          "Giant's Might",
          "fighter-rune-knight:Giant's Might",
        ],
        [
          'cf-runic-shield',
          'buff',
          'ally',
          'fighter',
          'Escudo rúnico',
          'Runic Shield',
          'fighter-rune-knight:Runic Shield',
        ],
        [
          'cf-rune-cloud',
          'buff',
          'self',
          'fighter',
          'Invocar Runa de las nubes',
          'Cloud Rune',
          'fighter-rune-knight:Rune Carver@cloud',
        ],
        [
          'cf-rune-fire',
          'strike',
          'foe',
          'fighter',
          'Invocar Runa del fuego',
          'Fire Rune',
          'fighter-rune-knight:Rune Carver@fire',
        ],
        [
          'cf-rune-frost',
          'buff',
          'self',
          'fighter',
          'Invocar Runa de la escarcha',
          'Frost Rune',
          'fighter-rune-knight:Rune Carver@frost',
        ],
        [
          'cf-rune-stone',
          'strike',
          'foe',
          'fighter',
          'Invocar Runa de la piedra',
          'Stone Rune',
          'fighter-rune-knight:Rune Carver@stone',
        ],
        [
          'cf-rune-hill',
          'buff',
          'self',
          'fighter',
          'Invocar Runa de la colina',
          'Hill Rune',
          'fighter-rune-knight:Rune Carver@hill',
        ],
        [
          'cf-rune-storm',
          'buff',
          'self',
          'fighter',
          'Invocar Runa de la tormenta',
          'Storm Rune',
          'fighter-rune-knight:Rune Carver@storm',
        ],
        // Artífice, pícaro, monje y explorador: lote 74
        [
          'cf-experimental-elixir',
          'buff',
          'self',
          'artificer',
          'Elixir experimental',
          'Experimental Elixir',
          'artificer-alchemist:Experimental Elixir',
        ],
        [
          'cf-armor-model',
          'buff',
          'self',
          'artificer',
          'Modelo de armadura',
          'Armor Model',
          'artificer-armorer:Armor Model',
        ],
        [
          'cf-perfected-armor',
          'strike',
          'foe',
          'artificer',
          'Armadura perfeccionada',
          'Perfected Armor',
          'artificer-armorer:Perfected Armor',
        ],
        [
          'cf-arcane-jolt',
          'strike',
          'foe',
          'artificer',
          'Sacudida arcana',
          'Arcane Jolt',
          'artificer-battle-smith:Arcane Jolt',
        ],
        [
          'cf-master-duelist',
          'buff',
          'self',
          'rogue',
          'Maestro duelista',
          'Master Duelist',
          'rogue-swashbuckler:Master Duelist',
        ],
        [
          'cf-unerring-eye',
          'aura-instant',
          'around',
          'rogue',
          'Ojo infalible',
          'Unerring Eye',
          'rogue-inquisitive:Unerring Eye',
        ],
        [
          'cf-wails-from-the-grave',
          'strike',
          'foe',
          'rogue',
          'Lamentos de la tumba',
          'Wails from the Grave',
          'rogue-phantom:Wails from the Grave',
        ],
        ['cf-ghost-walk', 'buff', 'self', 'rogue', 'Paso fantasmal', 'Ghost Walk', 'rogue-phantom:Ghost Walk'],
        [
          'cf-tokens-of-the-departed',
          'buff',
          'self',
          'rogue',
          'Recuerdos de los difuntos',
          'Tokens of the Departed',
          'rogue-phantom:Tokens of the Departed',
        ],
        [
          'cf-soulknife-energy',
          'buff',
          'self',
          'rogue',
          'Dados de energía psiónica (Filo del alma)',
          'Psionic Energy (Soulknife)',
          'sfx:rogue-soulknife-psi',
        ],
        [
          'cf-soulknife-recovery',
          'buff',
          'self',
          'rogue',
          'Recuperar un dado psiónico (Filo del alma)',
          'Psionic Recovery (Soulknife)',
          'sfx:rogue-soulknife-psi-recover',
        ],
        ['cf-psychic-veil', 'buff', 'self', 'rogue', 'Velo psíquico', 'Psychic Veil', 'rogue-soulknife:Psychic Veil'],
        ['cf-rend-mind', 'strike', 'foe', 'rogue', 'Desgarrar la mente', 'Rend Mind', 'rogue-soulknife:Rend Mind'],
        ['cf-soul-blades', 'buff', 'self', 'rogue', 'Golpes buscadores', 'Soul Blades', 'rogue-soulknife:Soul Blades'],
        [
          'cf-spell-thief',
          'strike',
          'foe',
          'rogue',
          'Ladrón de conjuros',
          'Spell Thief',
          'rogue-arcane-trickster:Spell Thief',
        ],
        [
          'cf-wholeness-of-body',
          'heal',
          'self',
          'monk',
          'Integridad corporal',
          'Wholeness of Body',
          'monk-way-of-the-open-hand:Wholeness of Body',
        ],
        [
          'cf-quivering-palm',
          'strike',
          'foe',
          'monk',
          'Palma temblorosa',
          'Quivering Palm',
          'monk-way-of-the-open-hand:Quivering Palm',
        ],
        [
          'cf-mastery-of-death',
          'buff',
          'self',
          'monk',
          'Dominio de la muerte',
          'Mastery of Death',
          'monk-way-of-the-long-death:Mastery of Death',
        ],
        [
          'cf-touch-of-the-long-death',
          'strike',
          'foe',
          'monk',
          'Toque de la larga muerte',
          'Touch of the Long Death',
          'monk-way-of-the-long-death:Touch of the Long Death',
        ],
        [
          'cf-searing-sunburst',
          'strike',
          'foe',
          'monk',
          'Explosión solar abrasadora',
          'Searing Sunburst',
          'monk-way-of-the-sun-soul:Searing Sunburst',
        ],
        ['cf-sun-shield', 'buff', 'self', 'monk', 'Escudo solar', 'Sun Shield', 'monk-way-of-the-sun-soul:Sun Shield'],
        [
          'cf-hand-of-healing',
          'heal',
          'ally',
          'monk',
          'Mano curadora',
          'Hand of Healing',
          'monk-way-of-mercy:Hand of Healing',
        ],
        ['cf-hand-of-harm', 'strike', 'foe', 'monk', 'Mano dañina', 'Hand of Harm', 'monk-way-of-mercy:Hand of Harm'],
        [
          'cf-hand-of-ultimate-mercy',
          'heal',
          'ally',
          'monk',
          'Mano de la misericordia suprema',
          'Hand of Ultimate Mercy',
          'monk-way-of-mercy:Hand of Ultimate Mercy',
        ],
        [
          'cf-breath-of-the-dragon',
          'strike',
          'foe',
          'monk',
          'Aliento del dragón',
          'Breath of the Dragon',
          'monk-way-of-the-ascendant-dragon:Breath of the Dragon',
        ],
        [
          'cf-wings-unfurled',
          'buff',
          'self',
          'monk',
          'Alas desplegadas',
          'Wings Unfurled',
          'monk-way-of-the-ascendant-dragon:Wings Unfurled',
        ],
        [
          'cf-aspect-of-the-wyrm',
          'aura-instant',
          'around',
          'monk',
          'Aspecto del wyrm',
          'Aspect of the Wyrm',
          'monk-way-of-the-ascendant-dragon:Aspect of the Wyrm',
        ],
        [
          'cf-arms-of-the-astral-self',
          'buff',
          'self',
          'monk',
          'Brazos del yo astral',
          'Arms of the Astral Self',
          'monk-way-of-the-astral-self:Arms of the Astral Self',
        ],
        [
          'cf-awakened-astral-self',
          'buff',
          'self',
          'monk',
          'Yo astral despierto',
          'Awakened Astral Self',
          'monk-way-of-the-astral-self:Awakened Astral Self',
        ],
        [
          'cf-sharpen-the-blade',
          'buff',
          'self',
          'monk',
          'Afilar la hoja',
          'Sharpen the Blade',
          'monk-way-of-the-kensei:Sharpen the Blade',
        ],
        [
          'cf-monk-cloak-of-shadows',
          'buff',
          'self',
          'monk',
          'Manto de sombras (monje)',
          'Cloak of Shadows (Monk)',
          'monk-way-of-shadow:Cloak of Shadows',
        ],
        [
          'cf-drunkards-luck',
          'buff',
          'self',
          'monk',
          'Suerte del borracho',
          "Drunkard's Luck",
          "monk-way-of-the-drunken-master:Drunkard's Luck",
        ],
        [
          'cf-hunters-sense',
          'strike',
          'foe',
          'ranger',
          'Sentido del cazador',
          "Hunter's Sense",
          "ranger-monster-slayer:Hunter's Sense",
        ],
        [
          'cf-magic-users-nemesis',
          'strike',
          'foe',
          'ranger',
          'Némesis de los magos',
          "Magic-User's Nemesis",
          "ranger-monster-slayer:Magic-User's Nemesis",
        ],
        [
          'cf-detect-portal',
          'aura-instant',
          'around',
          'ranger',
          'Detectar portal',
          'Detect Portal',
          'ranger-horizon-walker:Detect Portal',
        ],
        [
          'cf-writhing-tide',
          'buff',
          'self',
          'ranger',
          'Marea retorcida',
          'Writhing Tide',
          'ranger-swarmkeeper:Writhing Tide',
        ],
        [
          'cf-swarming-dispersal',
          'buff',
          'self',
          'ranger',
          'Dispersión en enjambre',
          'Swarming Dispersal',
          'ranger-swarmkeeper:Swarming Dispersal',
        ],
        [
          'cf-drakes-breath',
          'strike',
          'foe',
          'ranger',
          'Aliento del draco',
          "Drake's Breath",
          "ranger-drakewarden:Drake's Breath",
        ],
        [
          'cf-perfected-bond',
          'buff',
          'self',
          'ranger',
          'Vínculo perfeccionado',
          'Perfected Bond',
          'ranger-drakewarden:Perfected Bond',
        ],
        [
          'cf-drake-companion',
          'buff',
          'self',
          'ranger',
          'Invocar dragón',
          'Drake Companion',
          'ranger-drakewarden:Drake Companion',
        ],
        // Hechicero, brujo y mago: lote 75
        [
          'cf-dragon-wings',
          'buff',
          'self',
          'sorcerer',
          'Alas de dragón',
          'Dragon Wings',
          'sorcerer-draconic-bloodline:Dragon Wings',
        ],
        [
          'cf-draconic-presence',
          'aura-instant',
          'around',
          'sorcerer',
          'Presencia dracónica',
          'Draconic Presence',
          'sorcerer-draconic-bloodline:Draconic Presence',
        ],
        [
          'cf-strength-of-the-grave',
          'buff',
          'self',
          'sorcerer',
          'Fuerza de la tumba',
          'Strength of the Grave',
          'sorcerer-shadow-magic:Strength of the Grave',
        ],
        [
          'cf-hound-of-ill-omen',
          'strike',
          'foe',
          'sorcerer',
          'Sabueso de mal agüero',
          'Hound of Ill Omen',
          'sorcerer-shadow-magic:Hound of Ill Omen',
        ],
        [
          'cf-umbral-form',
          'buff',
          'self',
          'sorcerer',
          'Forma umbría',
          'Umbral Form',
          'sorcerer-shadow-magic:Umbral Form',
        ],
        [
          'cf-wind-soul',
          'aura-instant',
          'around',
          'sorcerer',
          'Alma del viento',
          'Wind Soul',
          'sorcerer-storm-sorcery:Wind Soul',
        ],
        [
          'cf-warping-implosion',
          'aura-instant',
          'around',
          'sorcerer',
          'Implosión distorsionante',
          'Warping Implosion',
          'sorcerer-aberrant-mind:Warping Implosion',
        ],
        [
          'cf-revelation-in-flesh',
          'buff',
          'self',
          'sorcerer',
          'Revelación en la carne',
          'Revelation in Flesh',
          'sorcerer-aberrant-mind:Revelation in Flesh',
        ],
        [
          'cf-tides-of-chaos',
          'buff',
          'self',
          'sorcerer',
          'Mareas del caos',
          'Tides of Chaos',
          'sorcerer-wild-magic:Tides of Chaos',
        ],
        ['cf-bend-luck', 'strike', 'foe', 'sorcerer', 'Torcer la suerte', 'Bend Luck', 'sorcerer-wild-magic:Bend Luck'],
        [
          'cf-favored-by-the-gods',
          'buff',
          'self',
          'sorcerer',
          'Favorecido por los dioses',
          'Favored by the Gods',
          'sorcerer-divine-soul:Favored by the Gods',
        ],
        [
          'cf-unearthly-recovery',
          'heal',
          'self',
          'sorcerer',
          'Recuperación sobrenatural',
          'Unearthly Recovery',
          'sorcerer-divine-soul:Unearthly Recovery',
        ],
        [
          'cf-empowered-healing',
          'heal',
          'ally',
          'sorcerer',
          'Curación potenciada',
          'Empowered Healing',
          'sorcerer-divine-soul:Empowered Healing',
        ],
        [
          'cf-otherworldly-wings',
          'buff',
          'self',
          'sorcerer',
          'Alas de otro mundo',
          'Otherworldly Wings',
          'sorcerer-divine-soul:Otherworldly Wings',
        ],
        [
          'cf-restore-balance',
          'buff',
          'ally',
          'sorcerer',
          'Restablecer el equilibrio',
          'Restore Balance',
          'sorcerer-clockwork-soul:Restore Balance',
        ],
        [
          'cf-trance-of-order',
          'buff',
          'self',
          'sorcerer',
          'Trance del orden',
          'Trance of Order',
          'sorcerer-clockwork-soul:Trance of Order',
        ],
        [
          'cf-clockwork-cavalcade',
          'aura-instant',
          'around',
          'sorcerer',
          'Cabalgata mecánica',
          'Clockwork Cavalcade',
          'sorcerer-clockwork-soul:Clockwork Cavalcade',
        ],
        [
          'cf-bastion-of-law',
          'buff',
          'ally',
          'sorcerer',
          'Bastión de la ley',
          'Bastion of Law',
          'sorcerer-clockwork-soul:Bastion of Law',
        ],
        [
          'cf-lunar-boons',
          'buff',
          'self',
          'sorcerer',
          'Dones lunares',
          'Lunar Boons',
          'sorcerer-lunar-sorcery:Lunar Boons',
        ],
        [
          'cf-lunar-embodiment',
          'buff',
          'self',
          'sorcerer',
          'Encarnación lunar',
          'Lunar Embodiment',
          'sorcerer-lunar-sorcery:Lunar Embodiment',
        ],
        [
          'cf-fey-presence',
          'aura-instant',
          'around',
          'warlock',
          'Presencia feérica',
          'Fey Presence',
          'warlock-the-archfey:Fey Presence',
        ],
        [
          'cf-misty-escape',
          'buff',
          'self',
          'warlock',
          'Huida brumosa',
          'Misty Escape',
          'warlock-the-archfey:Misty Escape',
        ],
        [
          'cf-dark-delirium',
          'strike',
          'foe',
          'warlock',
          'Delirio oscuro',
          'Dark Delirium',
          'warlock-the-archfey:Dark Delirium',
        ],
        [
          'cf-entropic-ward',
          'buff',
          'self',
          'warlock',
          'Protección entrópica',
          'Entropic Ward',
          'warlock-the-great-old-one:Entropic Ward',
        ],
        [
          'cf-healing-light',
          'heal',
          'ally',
          'warlock',
          'Luz sanadora',
          'Healing Light',
          'warlock-the-celestial:Healing Light',
        ],
        [
          'cf-searing-vengeance',
          'aura-instant',
          'around',
          'warlock',
          'Venganza abrasadora',
          'Searing Vengeance',
          'warlock-the-celestial:Searing Vengeance',
        ],
        [
          'cf-tentacle-of-the-deeps',
          'strike',
          'foe',
          'warlock',
          'Tentáculo de las profundidades',
          'Tentacle of the Deeps',
          'warlock-the-fathomless:Tentacle of the Deeps',
        ],
        [
          'cf-fathomless-plunge',
          'buff',
          'self',
          'warlock',
          'Zambullida insondable',
          'Fathomless Plunge',
          'warlock-the-fathomless:Fathomless Plunge',
        ],
        [
          'cf-form-of-dread',
          'buff',
          'self',
          'warlock',
          'Forma del terror',
          'Form of Dread',
          'warlock-the-undead:Form of Dread',
        ],
        [
          'cf-spirit-projection',
          'buff',
          'self',
          'warlock',
          'Proyección espiritual',
          'Spirit Projection',
          'warlock-the-undead:Spirit Projection',
        ],
        [
          'cf-defy-death',
          'heal',
          'self',
          'warlock',
          'Desafiar a la muerte',
          'Defy Death',
          'warlock-the-undying:Defy Death',
        ],
        [
          'cf-indestructible-life',
          'heal',
          'self',
          'warlock',
          'Vida indestructible',
          'Indestructible Life',
          'warlock-the-undying:Indestructible Life',
        ],
        [
          'cf-dark-ones-own-luck',
          'buff',
          'self',
          'warlock',
          'Suerte del Oscuro',
          "Dark One's Own Luck",
          "warlock-the-fiend:Dark One's Own Luck",
        ],
        [
          'cf-hurl-through-hell',
          'strike',
          'foe',
          'warlock',
          'Arrojar a través del infierno',
          'Hurl Through Hell',
          'warlock-the-fiend:Hurl Through Hell',
        ],
        [
          'cf-accursed-specter',
          'buff',
          'self',
          'warlock',
          'Espectro maldito',
          'Accursed Specter',
          'warlock-the-hexblade:Accursed Specter',
        ],
        [
          'cf-hexblades-curse',
          'strike',
          'foe',
          'warlock',
          'Maldición del filo maldito',
          "Hexblade's Curse",
          "warlock-the-hexblade:Hexblade's Curse",
        ],
        [
          'cf-bottled-respite',
          'buff',
          'self',
          'warlock',
          'Respiro embotellado',
          'Bottled Respite',
          'warlock-the-genie:Bottled Respite',
        ],
        [
          'cf-elemental-gift',
          'buff',
          'self',
          'warlock',
          'Don elemental',
          'Elemental Gift',
          'warlock-the-genie:Elemental Gift',
        ],
        [
          'cf-limited-wish',
          'buff',
          'self',
          'warlock',
          'Deseo limitado',
          'Limited Wish',
          'warlock-the-genie:Limited Wish',
        ],
        [
          'cf-arcane-ward',
          'buff',
          'self',
          'wizard',
          'Protección arcana',
          'Arcane Ward',
          'wizard-school-of-abjuration:Arcane Ward',
        ],
        [
          'cf-overchannel',
          'buff',
          'self',
          'wizard',
          'Sobrecanalizar',
          'Overchannel',
          'wizard-school-of-evocation:Overchannel',
        ],
        ['cf-power-surge', 'strike', 'foe', 'wizard', 'Oleada de poder', 'Power Surge', 'wizard-war-magic:Power Surge'],
        [
          'cf-chronal-shift',
          'buff',
          'self',
          'wizard',
          'Cambio cronal',
          'Chronal Shift',
          'wizard-chronurgy-magic:Chronal Shift',
        ],
        [
          'cf-momentary-stasis',
          'strike',
          'foe',
          'wizard',
          'Estasis momentánea',
          'Momentary Stasis',
          'wizard-chronurgy-magic:Momentary Stasis',
        ],
        [
          'cf-arcane-abeyance',
          'buff',
          'self',
          'wizard',
          'Suspensión arcana',
          'Arcane Abeyance',
          'wizard-chronurgy-magic:Arcane Abeyance',
        ],
        ['cf-bladesong', 'buff', 'self', 'wizard', 'Canción de la hoja', 'Bladesong', 'wizard-bladesinging:Bladesong'],
        [
          'cf-benign-transposition',
          'buff',
          'self',
          'wizard',
          'Transposición benigna',
          'Benign Transposition',
          'wizard-school-of-conjuration:Benign Transposition',
        ],
        [
          'cf-the-third-eye',
          'buff',
          'self',
          'wizard',
          'El tercer ojo',
          'The Third Eye',
          'wizard-school-of-divination:The Third Eye',
        ],
        ['cf-portent', 'buff', 'self', 'wizard', 'Presagio', 'Portent', 'wizard-school-of-divination:Portent'],
        [
          'cf-illusory-self',
          'buff',
          'self',
          'wizard',
          'Yo ilusorio',
          'Illusory Self',
          'wizard-school-of-illusion:Illusory Self',
        ],
        [
          'cf-master-transmuter',
          'buff',
          'self',
          'wizard',
          'Maestro transmutador',
          'Master Transmuter',
          'wizard-school-of-transmutation:Master Transmuter',
        ],
        [
          'cf-violent-attraction',
          'strike',
          'foe',
          'wizard',
          'Atracción violenta',
          'Violent Attraction',
          'wizard-graviturgy-magic:Violent Attraction',
        ],
        [
          'cf-event-horizon',
          'aura-instant',
          'around',
          'wizard',
          'Horizonte de sucesos',
          'Event Horizon',
          'wizard-graviturgy-magic:Event Horizon',
        ],
        [
          'cf-awakened-spellbook',
          'buff',
          'self',
          'wizard',
          'Libro de conjuros despierto',
          'Awakened Spellbook',
          'wizard-order-of-scribes:Awakened Spellbook',
        ],
        [
          'cf-one-with-the-word',
          'buff',
          'self',
          'wizard',
          'Uno con la palabra',
          'One with the Word',
          'wizard-order-of-scribes:One with the Word',
        ],
        [
          'cf-manifest-mind',
          'buff',
          'self',
          'wizard',
          'Mente manifiesta',
          'Manifest Mind',
          'wizard-order-of-scribes:Manifest Mind',
        ],
        // Dotes que se usan desde la ficha
        [
          'cf-inspiring-leader',
          'heal',
          'around',
          'feat',
          'Líder inspirador',
          'Inspiring Leader',
          'res:feat-inspiring-leader',
        ],
        // Canalizar divinidad: clérigo
        [
          'cf-turn-undead',
          'aura-instant',
          'around',
          'cleric',
          'Expulsar muertos vivientes',
          'Turn Undead',
          'feat:turn-undead',
        ],
        [
          'cf-knowledge-of-the-ages',
          'buff',
          'self',
          'cleric',
          'Canalizar divinidad: conocimiento de las eras',
          'Channel Divinity: Knowledge of the Ages',
          'cleric-knowledge-domain:Channel Divinity: Knowledge of the Ages',
        ],
        [
          'cf-read-thoughts',
          'strike',
          'foe',
          'cleric',
          'Canalizar divinidad: leer pensamientos',
          'Channel Divinity: Read Thoughts',
          'cleric-knowledge-domain:Channel Divinity: Read Thoughts',
        ],
        [
          'cf-preserve-life',
          'heal',
          'around',
          'cleric',
          'Canalizar divinidad: preservar la vida',
          'Channel Divinity: Preserve Life',
          'cleric-life-domain:Channel Divinity: Preserve Life',
        ],
        [
          'cf-radiance-of-the-dawn',
          'aura-instant',
          'around',
          'cleric',
          'Canalizar divinidad: resplandor del alba',
          'Channel Divinity: Radiance of the Dawn',
          'cleric-light-domain:Channel Divinity: Radiance of the Dawn',
        ],
        [
          'cf-charm-animals-and-plants',
          'aura-instant',
          'around',
          'cleric',
          'Canalizar divinidad: hechizar animales y plantas',
          'Channel Divinity: Charm Animals and Plants',
          'cleric-nature-domain:Channel Divinity: Charm Animals and Plants',
        ],
        [
          'cf-destructive-wrath',
          'buff',
          'self',
          'cleric',
          'Canalizar divinidad: ira destructora',
          'Channel Divinity: Destructive Wrath',
          'cleric-tempest-domain:Channel Divinity: Destructive Wrath',
        ],
        [
          'cf-invoke-duplicity',
          'buff',
          'self',
          'cleric',
          'Canalizar divinidad: invocar duplicidad',
          'Channel Divinity: Invoke Duplicity',
          'cleric-trickery-domain:Channel Divinity: Invoke Duplicity',
        ],
        [
          'cf-cloak-of-shadows',
          'buff',
          'self',
          'cleric',
          'Canalizar divinidad: manto de sombras',
          'Channel Divinity: Cloak of Shadows',
          'cleric-trickery-domain:Channel Divinity: Cloak of Shadows',
        ],
        [
          'cf-guided-strike',
          'buff',
          'self',
          'cleric',
          'Canalizar divinidad: golpe guiado',
          'Channel Divinity: Guided Strike',
          'cleric-war-domain:Channel Divinity: Guided Strike | paladin-oath-of-conquest:Guided Strike',
        ],
        [
          'cf-war-gods-blessing',
          'buff',
          'ally',
          'cleric',
          'Canalizar divinidad: bendición del dios de la guerra',
          "Channel Divinity: War God's Blessing",
          "cleric-war-domain:Channel Divinity: War God's Blessing",
        ],
        [
          'cf-touch-of-death',
          'strike',
          'foe',
          'cleric',
          'Canalizar divinidad: toque de la muerte',
          'Channel Divinity: Touch of Death',
          'cleric-death-domain:Channel Divinity: Touch of Death',
        ],
        [
          'cf-arcane-abjuration',
          'strike',
          'foe',
          'cleric',
          'Canalizar divinidad: abjuración arcana',
          'Channel Divinity: Arcane Abjuration',
          'cleric-arcana-domain:Channel Divinity: Arcane Abjuration',
        ],
        [
          'cf-path-to-the-grave',
          'strike',
          'foe',
          'cleric',
          'Canalizar divinidad: camino a la tumba',
          'Channel Divinity: Path to the Grave',
          'cleric-grave-domain:Channel Divinity: Path to the Grave',
        ],
        [
          'cf-orders-demand',
          'aura-instant',
          'around',
          'cleric',
          'Canalizar divinidad: exigencia del orden',
          "Channel Divinity: Order's Demand",
          "cleric-order-domain:Channel Divinity: Order's Demand",
        ],
        [
          'cf-balm-of-peace',
          'heal',
          'around',
          'cleric',
          'Canalizar divinidad: bálsamo de paz',
          'Channel Divinity: Balm of Peace',
          'cleric-peace-domain:Channel Divinity: Balm of Peace',
        ],
        [
          'cf-twilight-sanctuary',
          'buff',
          'around',
          'cleric',
          'Canalizar divinidad: santuario del ocaso',
          'Channel Divinity: Twilight Sanctuary',
          'cleric-twilight-domain:Channel Divinity: Twilight Sanctuary',
        ],
        // Canalizar divinidad: paladín
        [
          'cf-sacred-weapon',
          'buff',
          'self',
          'paladin',
          'Arma sagrada',
          'Sacred Weapon',
          'paladin-oath-of-devotion:Sacred Weapon',
        ],
        [
          'cf-turn-the-unholy',
          'aura-instant',
          'around',
          'paladin',
          'Expulsar lo profano',
          'Turn the Unholy',
          'paladin-oath-of-devotion:Turn the Unholy',
        ],
        [
          'cf-natures-wrath',
          'strike',
          'foe',
          'paladin',
          'Ira de la naturaleza',
          "Nature's Wrath",
          "paladin-oath-of-the-ancients:Nature's Wrath",
        ],
        [
          'cf-turn-the-faithless',
          'aura-instant',
          'around',
          'paladin',
          'Expulsar a los infieles',
          'Turn the Faithless',
          'paladin-oath-of-the-ancients:Turn the Faithless',
        ],
        [
          'cf-control-undead',
          'strike',
          'foe',
          'paladin',
          'Controlar muertos vivientes',
          'Control Undead',
          'paladin-oathbreaker:Control Undead',
        ],
        [
          'cf-dreadful-aspect',
          'aura-instant',
          'around',
          'paladin',
          'Aspecto aterrador',
          'Dreadful Aspect',
          'paladin-oathbreaker:Dreadful Aspect',
        ],
        [
          'cf-champion-challenge',
          'aura-instant',
          'around',
          'paladin',
          'Desafío del campeón',
          'Champion Challenge',
          'paladin-oath-of-the-crown:Champion Challenge',
        ],
        [
          'cf-turn-the-tide',
          'heal',
          'around',
          'paladin',
          'Cambiar las tornas',
          'Turn the Tide',
          'paladin-oath-of-the-crown:Turn the Tide',
        ],
        [
          'cf-peerless-athlete',
          'buff',
          'self',
          'paladin',
          'Atleta sin par',
          'Peerless Athlete',
          'paladin-oath-of-glory:Peerless Athlete',
        ],
        [
          'cf-inspiring-smite',
          'heal',
          'around',
          'paladin',
          'Castigo inspirador',
          'Inspiring Smite',
          'paladin-oath-of-glory:Inspiring Smite',
        ],
        [
          'cf-watchers-will',
          'buff',
          'around',
          'paladin',
          'Voluntad del vigilante',
          "Watcher's Will",
          "paladin-oath-of-the-watchers:Watcher's Will",
        ],
        [
          'cf-abjure-the-extraplanar',
          'aura-instant',
          'around',
          'paladin',
          'Abjurar lo extraplanar',
          'Abjure the Extraplanar',
          'paladin-oath-of-the-watchers:Abjure the Extraplanar',
        ],
        [
          'cf-emissary-of-peace',
          'buff',
          'self',
          'paladin',
          'Emisario de la paz',
          'Emissary of Peace',
          'paladin-oath-of-redemption:Emissary of Peace',
        ],
        [
          'cf-rebuke-the-violent',
          'strike',
          'foe',
          'paladin',
          'Reprender al violento',
          'Rebuke the Violent',
          'paladin-oath-of-redemption:Rebuke the Violent',
        ],
        [
          'cf-abjure-enemy',
          'strike',
          'foe',
          'paladin',
          'Abjurar enemigo',
          'Abjure Enemy',
          'paladin-oath-of-vengeance:Abjure Enemy',
        ],
        [
          'cf-vow-of-enmity',
          'strike',
          'foe',
          'paladin',
          'Voto de enemistad',
          'Vow of Enmity',
          'paladin-oath-of-vengeance:Vow of Enmity',
        ],
        [
          'cf-conquering-presence',
          'aura-instant',
          'around',
          'paladin',
          'Presencia conquistadora',
          'Conquering Presence',
          'paladin-oath-of-conquest:Conquering Presence',
        ],
      ].map(([id, kind, target, cls, name, english, from]) => [
        id,
        Object.freeze({ id, kind, target, cls, name, english, from: Object.freeze(from.split(' | ')) }),
      ]),
    ),
  );
  for (const a of Object.values(classAbilities)) archetypes[a.id] = a.kind;
  const abilitySources = new Map(Object.values(classAbilities).flatMap(a => a.from.map(f => [f, a])));
  // La animación de un rasgo de la ficha ('feat:smite', 'res:rage', el id de un uso 'sfx:…' o la clave de
  // SubclassFX), o null. Con varias claves gana la primera que tenga animación (el uso antes que el rasgo).
  const abilityFor = from => {
    for (const f of [].concat(from))
      if (f) {
        const hit = abilitySources.get(f) || abilitySources.get(String(f).split('/')[0]);
        if (hit) return hit;
      }
    return null;
  };

  const shapes = Object.create(null);
  function area(kind, feet, width, self, ids) {
    for (const id of ids.split(' ')) shapes[id] = { kind, feet, width, self };
  }
  area('circle', 5, 0, false, 'ice-knife snillocs-snowball-swarm watery-sphere');
  area('circle', 5, 0, true, 'ashardalons-stride sword-burst thunderclap word-of-radiance');
  area('circle', 10, 0, false, 'confusion magnify-gravity shatter');
  area(
    'circle',
    10,
    0,
    true,
    'antilife-shell antimagic-field arms-of-hadar earth-tremor globe-of-invulnerability spirit-shroud warding-wind',
  );
  area('circle', 15, 0, false, 'zone-of-truth');
  area('circle', 15, 0, true, 'spirit-guardians');
  area(
    'circle',
    20,
    0,
    false,
    'calm-emotions delayed-blast-fireball fireball gravity-sinkhole incendiary-cloud insect-plague silence sleep spike-growth storm-sphere synaptic-static vitriolic-sphere',
  );
  area('circle', 30, 0, false, 'incite-greed sickening-radiance weird');
  area('circle', 30, 0, false, 'maelstrom');
  area('cube', 10, 0, false, 'bigbys-hand');
  area(
    'circle',
    30,
    0,
    true,
    'aura-of-life aura-of-purity aura-of-vitality circle-of-power crusaders-mantle destructive-wave holy-aura',
  );
  area('circle', 60, 0, false, 'circle-of-death daylight maddening-darkness sunburst');
  area('circle', 40, 0, false, 'dark-star');
  area('circle', 2.5, 0, false, 'flaming-sphere');
  area('cone', 15, 0, true, 'burning-hands color-spray frost-fingers spray-of-cards');
  area('cone', 30, 0, true, 'fear pulse-wave rimes-binding-ice');
  area('cone', 60, 0, true, 'cone-of-cold conjure-barrage prismatic-spray');
  area('cube', 20, 0, false, 'evards-black-tentacles');
  area('line', 30, 5, true, 'aganazzars-scorcher');
  area('line', 30, 5, true, 'tashas-caustic-brew');
  area('line', 30, 10, false, 'tidal-wave');
  area('line', 60, 5, true, 'sunbeam');
  area('line', 60, 10, true, 'gust-of-wind');
  area('line', 100, 5, true, 'gravity-fissure lightning-bolt');

  for (const [id, feet, height] of [
    ['call-lightning', 5, 10],
    ['dawn', 30, 40],
    ['flame-strike', 10, 40],
    ['ice-storm', 20, 40],
    ['freedom-of-the-waves', 15, 10],
    ['magic-circle', 10, 20],
    ['moonbeam', 5, 40],
    ['reverse-gravity', 50, 100],
    ['sleet-storm', 40, 20],
    ['whirlwind', 10, 30],
  ])
    shapes[id] = { kind: 'cylinder', feet, height, self: false };
  area('cube', 15, 0, true, 'thunderwave');
  area('cube', 5, 0, false, 'cloud-of-daggers create-bonfire dust-devil');
  area('cube', 20, 0, false, 'entangle faeriefire web');
  area('cube', 10, 0, false, 'grease');
  for (const [id, feet, width, height] of [
    ['tsunami', 300, 50, 300],
    ['blade-barrier', 100, 5, 20],
    ['wall-of-fire', 60, 1, 20],
    ['wall-of-light', 60, 5, 10],
    ['wall-of-sand', 30, 10, 10],
    ['wall-of-water', 30, 1, 10],
    ['wind-wall', 50, 1, 15],
    ['wall-of-force', 100, 1, 10],
    ['wall-of-ice', 100, 1, 10],
    ['wall-of-stone', 100, 0.5, 10],
    ['wall-of-thorns', 60, 5, 10],
    ['prismatic-wall', 90, 1, 30],
  ])
    shapes[id] = { kind: 'wall', feet, width, height, self: false };

  const EPS = 1e-8;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const kindFor = id => archetypes[id] || 'utility';
  const effectArchetypes = new Set([
    'projectile',
    'sphere',
    'cone',
    'strike',
    'aura-instant',
    'aura-persistent',
    'beam',
    'column',
    'cube',
    'wall',
    'touch',
    'buff',
    'heal',
    'summon',
    'teleport',
    'on-hit',
    'line',
    'multi',
    'utility',
  ]);
  const implemented = id => Object.hasOwn(archetypes, id) && effectArchetypes.has(kindFor(id));
  const markedCast = kind => ['buff', 'summon', 'multi', 'on-hit', 'teleport'].includes(kind);
  // These spheres all use the same opaque sight geometry, independent of light/darkvision.
  const obscuringSpells = Object.freeze({
    'fog-cloud': { kind: 'circle', feet: 20, perSlot: 20 },
    darkness: { kind: 'circle', feet: 15 },
    'hunger-of-hadar': { kind: 'circle', feet: 20 },
    'stinking-cloud': { kind: 'circle', feet: 20 },
    cloudkill: { kind: 'circle', feet: 20 },
  });
  const obscuringSpell = id => Object.hasOwn(obscuringSpells, id);
  const missileCount = slot => 2 + clamp(Math.trunc(Number(slot)) || 1, 1, 9);
  const beamCount = level => 1 + Number(level >= 5) + Number(level >= 11) + Number(level >= 17);
  const chainCount = slot => 4 + clamp(Math.trunc(Number(slot)) || 6, 6, 9) - 6;
  const repeatable = Object.freeze({
    sunbeam: { kind: 'action', range: 0 },
    'melfs-minute-meteors': { kind: 'bonus', range: 120, amount: slot => 6 + 2 * Math.max(0, slot - 3) },
    'crown-of-stars': { kind: 'bonus', range: 120, amount: slot => 7 + 2 * Math.max(0, slot - 7) },
    'freedom-of-the-winds': { kind: 'reaction', range: 60 },
  });
  const weaponForm = value => (['mace', 'axe'].includes(value) ? value : 'hammer');
  const destinationRange = id =>
    ({
      'misty-step': 30,
      'far-step': 60,
      dimension: 500,
      'dimension-door': 500,
      'thunder-step': 90,
      'tree-stride': 500,
      'freedom-of-the-winds': 60,
    })[id] || 0;
  const passengerSpell = id => ['dimension', 'dimension-door', 'thunder-step'].includes(id);
  const targetTeleport = id => ['vortex-warp', 'scatter'].includes(id);
  // Away tokens keep their identity and departure square; DM concealment remains independent.
  const awayRule = (id, slot = 0, mode = '') => {
    const up = base => Math.max(0, slot - base);
    return (
      {
        teleport: { group: true, range: 10, max: 8, permanent: true },
        'plane-shift':
          mode === 'unwilling'
            ? { range: 5, max: 1, attack: true, save: 'cha', permanent: true }
            : { group: true, range: 5, max: 8, permanent: true },
        'word-of-recall': { group: true, range: 5, max: 5, permanent: true },
        'transport-via-plants': { group: true, range: 5, max: Infinity, permanent: true },
        banishment: { range: 60, max: 1 + up(4), save: 'cha' },
        maze: { range: 60, max: 1 },
        'temporal-shunt': { range: 120, max: 1 + up(5), save: 'wis', nextTurn: true },
        blink: { self: true, range: 0, max: 0, blink: true },
        etherealness: { group: true, range: 10, max: slot > 7 ? 3 * up(7) - 1 : 0, mobile: true },
      }[id] || null
    );
  };
  function returnDestination(grid, target, departure, fits, feet = Infinity) {
    const start = { ...target, ...departure },
      candidates = [];
    if (fits(start)) return start;
    const step = Math.min(1, Number(target.size) || 1);
    for (let y = 0; y <= grid.rows - (target.size || 1); y += step)
      for (let x = 0; x <= grid.cols - (target.size || 1); x += step) {
        const next = { ...target, x, y };
        if (distance(start, next, null, grid.feet) <= feet && fits(next)) candidates.push(next);
      }
    return (
      candidates.sort(
        (a, b) =>
          Math.hypot(a.x - start.x, a.y - start.y) - Math.hypot(b.x - start.x, b.y - start.y) || a.y - b.y || a.x - b.x,
      )[0] || null
    );
  }
  const teleportRange = (id, slot = 2) =>
    id === 'scatter' ? 120 : id === 'vortex-warp' ? 90 + 30 * Math.max(0, slot - 2) : destinationRange(id);
  const teleportSight = id => !['dimension', 'dimension-door', 'tree-stride'].includes(id);
  // Terrain has one tree kind ('t'); props only have bushes, logs and stumps.
  function treeDestination(grid, terrain, source, destination) {
    const nearby = token => {
      const trees = [],
        span = Number(token.size) || 1;
      for (let y = Math.max(0, Math.floor(token.y) - 1); y < Math.min(grid.rows, Math.ceil(token.y + span) + 1); y++)
        for (let x = Math.max(0, Math.floor(token.x) - 1); x < Math.min(grid.cols, Math.ceil(token.x + span) + 1); x++)
          if (terrain[y * grid.cols + x] === 't') trees.push({ x, y, size: 1 });
      return trees.filter(tree => distance(token, tree, null, grid.feet) <= 5);
    };
    if (footprintCells(destination).some(([x, y]) => terrain[y * grid.cols + x] === 't')) return false;
    return nearby(source).some(a =>
      nearby(destination).some(b => (a.x !== b.x || a.y !== b.y) && distance(a, b, null, grid.feet) <= 500),
    );
  }

  function adjacentDestination(grid, source, target, fits) {
    const span = Number(target.size) || 1,
      candidates = [];
    for (
      let y = Math.max(0, Math.floor(source.y - span));
      y <= Math.min(grid.rows - span, source.y + (source.size || 1));
      y += Math.min(1, span)
    )
      for (
        let x = Math.max(0, Math.floor(source.x - span));
        x <= Math.min(grid.cols - span, source.x + (source.size || 1));
        x += Math.min(1, span)
      ) {
        const next = { ...target, x, y };
        if (distance(source, next, null, grid.feet) <= 5 && fits(next)) candidates.push(next);
      }
    return (
      candidates.sort(
        (a, b) =>
          Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y) ||
          a.y - b.y ||
          a.x - b.x,
      )[0] || null
    );
  }
  const targetRange = (spell, slot = spell.level) =>
    spell.rangeFeet ??
    (spell.id === 'lightning-lure'
      ? 15
      : spell.id === 'vortex-warp'
        ? teleportRange(spell.id, slot)
        : rangeFor(spell.range));
  const placedSquare = id => ['grasping-vine', 'dust-devil', 'bigbys-hand'].includes(id);
  const forcedMoves = Object.freeze({
    'bigbys-hand': { move: 'push', feet: 5, on: 'save', from: 'point' },
    thunderwave: { move: 'push', feet: 10, on: 'save', from: 'caster' },
    'thorn-whip': { move: 'pull', feet: 10, on: 'hit', from: 'caster' },
    'eldritch-blast': { move: 'push', feet: 10, on: 'hit', from: 'caster' },
    'lightning-lure': { move: 'pull', feet: 10, on: 'save', from: 'caster' },
    'grasping-vine': { move: 'pull', feet: 20, on: 'save', from: 'point' },
    'thunderous-smite': { move: 'push', feet: 10, on: 'save', from: 'caster' },
    gust: { move: 'push', feet: 5, on: 'save', from: 'caster' },
    'gust-of-wind': { move: 'push', feet: 15, on: 'save', from: 'line' },
    'dust-devil': { move: 'push', feet: 10, on: 'save', from: 'point' },
    'pulse-wave': { move: 'push', feet: 15, on: 'save', from: 'caster' },
    'gravity-sinkhole': { move: 'pull', feet: 5, on: 'save', from: 'point' },
    maelstrom: { move: 'pull', feet: 10, on: 'save', from: 'point' },
    'gravity-fissure': { move: 'pull', feet: 10, on: 'save', from: 'line' },
  });
  const forcedMove = id => (Object.hasOwn(forcedMoves, id) ? forcedMoves[id] : null);
  const movingEffect = id =>
    ({
      'bigbys-hand': { label: 'Mano', feet: 60, size: 2, bonus: true },
      telekinesis: { label: 'Telequinesis', feet: 30, range: 60 },
      'watery-sphere': { label: 'Esfera', feet: 30, carries: true },
      whirlwind: { label: 'Torbellino', feet: 30, carries: true },
      tsunami: { feet: 50, carries: true, automatic: true },
      cloudkill: { feet: 10, automatic: true },
    })[id] || null;
  // Check the complete straight path, including every intermediate footprint.
  function translatedDestination(grid, target, offset, fits) {
    const unit = Math.min(1, target.size || 1);
    const steps = Math.ceil(Math.max(Math.abs(offset.x), Math.abs(offset.y)) / unit);
    let last = target;
    for (let i = 1; i <= steps; i++) {
      const snap = n => Math.round(n / unit) * unit;
      const next = {
        ...target,
        x: target.x + snap((offset.x * i) / steps),
        y: target.y + snap((offset.y * i) / steps),
      };
      if (!fits(next, last)) break;
      last = next;
    }
    return last;
  }
  const zoneRules = Object.freeze({
    'bigbys-hand': {},
    telekinesis: {},
    'watery-sphere': { initial: true, enter: true },
    whirlwind: { initial: true, enter: true },
    tsunami: { initial: true },
    'spirit-guardians': { enter: true, start: true, hostile: true },
    moonbeam: { enter: true, start: true },
    'cloud-of-daggers': { enter: true, start: true, noSave: true },
    'spike-growth': { travel: true, noSave: true },
    'wall-of-fire': { initial: true, enter: true, end: true, hot: true, noSave: true },
    'blade-barrier': { enter: true, start: true },
    cloudkill: { enter: true, start: true, spreads: true },
    'evards-black-tentacles': { enter: true, start: true },
    'create-bonfire': { initial: true, enter: true, end: true },
    'sickening-radiance': { enter: true, start: true },
    'incendiary-cloud': { initial: true, enter: true, end: true, spreads: true },
    'flaming-sphere': { end: true, adjacent: 5 },
    'dust-devil': { end: true, adjacent: 5 },
    'gust-of-wind': { start: true },
    maelstrom: { start: true },
    'insect-plague': { initial: true, enter: true, end: true, spreads: true },
    'maddening-darkness': { start: true, spreads: true },
    'dark-star': { enter: true, start: true },
    'hunger-of-hadar': {
      start: true,
      end: true,
      rolls: {
        start: { formula: '2d6', types: 'frío', ability: '', half: false },
        end: { formula: '2d6', types: 'ácido', ability: 'dex', half: false },
      },
    },
  });
  const zoneRule = id => zoneRules[id] || null;
  const homebrewKinds = new Set([
    'projectile',
    'beam',
    'line',
    'sphere',
    'cone',
    'cube',
    'column',
    'wall',
    'aura-instant',
    'strike',
    'touch',
    'heal',
    'buff',
  ]);
  // These use a bespoke cast or a follow-up action even though their archetype is reusable.
  const specialCasts = new Set([
    'scorching-ray',
    'booming-blade',
    'green-flame-blade',
    'produce-flame',
    'disintegrate',
    'bane',
    'light',
    'shillelagh',
    'heat-metal',
    'vampiric-touch',
    'spiritual-weapon',
    'bardic-inspiration',
    'barbarian-rage',
    'symbiotic-entity',
    'halo-of-spores',
  ]);
  const reusableVisuals = Object.entries(archetypes)
    .filter(
      ([id, kind]) =>
        homebrewKinds.has(kind) &&
        !specialCasts.has(id) &&
        !movingEffect(id) &&
        !awayRule(id) &&
        !destinationRange(id) &&
        !placedSquare(id) &&
        !forcedMove(id) &&
        !zoneRule(id) &&
        !obscuringSpell(id) &&
        !passengerSpell(id) &&
        !targetTeleport(id) &&
        !Object.hasOwn(repeatable, id) &&
        !Object.hasOwn(classAbilities, id),
    )
    .map(([id, kind]) => ({ id, kind }));
  function homebrewVisuals() {
    const pixel = root.BoardPixelFX;
    if (!pixel) return reusableVisuals.slice();
    const ids = new Set(pixel.ids);
    return reusableVisuals.filter(({ id, kind }) => ids.has(id) || ids.has('kind:' + kind));
  }
  // Validated against the static list, not the loaded pixel files: a page without a pixel definition still
  // broadcasts the borrowed id, and every client draws it with whatever renderer it has.
  const reusableVisual = id => reusableVisuals.some(v => v.id === id);
  const visualId = sp => ((sp.homebrew || sp.blockAction) && sp.fx && reusableVisual(sp.fx) ? sp.fx : sp.id);
  // Keep in step with fx/spells (test/board-spells.test.js checks the folder).
  const pixelSpellFiles = Array.from(
    { length: 77 },
    (_, i) => './fx/spells/board-pixel-spells-' + String(i).padStart(2, '0') + '.js',
  );
  let pixelScripts;
  function loadPixelFX() {
    const files = ['./board-pixel-fx.js', ...pixelSpellFiles];
    pixelScripts ||= Promise.all(
      files.map(src => {
        if (document.querySelector('script[src="' + src + '"]')) return;
        return new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = src;
          script.async = false;
          script.onload = resolve;
          script.onerror = () => {
            script.remove();
            reject(Error('No se pudieron cargar las animaciones. Revisá tu conexión y reintentá.'));
          };
          document.head.append(script);
        });
      }),
    ).catch(error => {
      pixelScripts = null;
      throw error;
    });
    return pixelScripts;
  }
  const wardCount = (id, level) => {
    if (id === 'bless' || id === 'bane') return Math.max(3, Math.min(11, 2 + Number(level)));
    if (id === 'hold' || id === 'hold-monster') return Math.max(1, Number(level) - (id === 'hold' ? 1 : 4));
    return 0;
  };
  // Visual geometry: return the first boundary intersection if the beam exits the map.
  function clipRay(grid, from, to) {
    const dx = to.x - from.x,
      dy = to.y - from.y;
    const tx = dx > 0 ? (grid.cols - from.x) / dx : dx < 0 ? -from.x / dx : Infinity;
    const ty = dy > 0 ? (grid.rows - from.y) / dy : dy < 0 ? -from.y / dy : Infinity;
    const t = clamp(Math.min(1, tx, ty), 0, 1);
    return { x: from.x + dx * t, y: from.y + dy * t };
  }
  const debuff = id =>
    [
      'bane',
      'hold',
      'hold-monster',
      'hunters-mark',
      'hex',
      'slow',
      'bestow-curse',
      'blindness-deafness',
      'laughter',
      'ensnaring-strike',
      'ray-of-enfeeblement',
      'cause-fear',
      'charm-person',
      'banishment',
      'command',
      'earthbind',
      'power-word-stun',
      'power-word-pain',
      'tether-essence',
    ].includes(id);

  function areaFor(spell, slot = spell.level, legacyArea = null) {
    const obscuring = obscuringSpells[spell.id];
    if (obscuring)
      return {
        kind: obscuring.kind,
        feet: obscuring.feet + (obscuring.perSlot || 0) * Math.max(0, slot - spell.level),
        width: 0,
        self: false,
      };
    const entry = shapes[spell.id];
    if (!entry) return spell.area || legacyArea;
    const growth = spell.id === 'confusion' ? 5 : 0;
    return { ...entry, feet: entry.feet + growth * Math.max(0, slot - spell.level) };
  }

  function rangeFor(value) {
    const text = String(value || '');
    if (/^(self|personal)\b/i.test(text)) return 0;
    if (/^(touch|toque)\b/i.test(text)) return 5;
    const number = /([\d,.]+)\s*(pies|feet|foot|ft|millas?|miles?)\b/i.exec(text);
    if (!number) return Infinity;
    return Number(number[1].replace(/[,.]/g, '')) * (/^(milla|mile)/i.test(number[2]) ? 5280 : 1);
  }

  function footprint(token) {
    if (!token) return null;
    const span = Number(token.size) || 1;
    return { x: token.x, y: token.y, right: token.x + span, bottom: token.y + span };
  }

  function footprintCells(token) {
    const f = footprint(token);
    const result = [];
    for (let y = Math.floor(f.y); y < f.bottom; y++)
      for (let x = Math.floor(f.x); x < f.right; x++) result.push([x, y]);
    return result;
  }

  function distance(source, target, point, feetPerSquare) {
    const a = footprint(source);
    const b = footprint(target);
    if (!a || source === target) return 0;
    const dx = b ? Math.max(b.x - a.right + 1, a.x - b.right + 1, 0) : Math.max(a.x - point.x, point.x - a.right, 0);
    const dy = b ? Math.max(b.y - a.bottom + 1, a.y - b.bottom + 1, 0) : Math.max(a.y - point.y, point.y - a.bottom, 0);
    const height = Math.abs((source.elev || 0) - (target?.elev || 0));
    return Math.max(Math.ceil(Math.max(dx, dy) - EPS) * feetPerSquare, height);
  }

  function snapIntersection(point, grid) {
    return { x: clamp(Math.round(point.x), 0, grid.cols), y: clamp(Math.round(point.y), 0, grid.rows) };
  }

  function makeTemplate(grid, shape, caster, aim) {
    if (!shape) return null;
    const f = footprint(caster);
    const span = f ? f.right - f.x : 0;
    const center = f ? { x: f.x + span / 2, y: f.y + span / 2 } : null;
    if (shape.self && !center) return null;
    const directional =
      shape.kind === 'cone' || shape.kind === 'line' || shape.kind === 'wall' || (shape.kind === 'cube' && shape.self);
    let point = snapIntersection(aim, grid);
    let dir = center ? Math.atan2(aim.y - center.y, aim.x - center.x) : 0;
    if (shape.kind === 'wall' || (shape.kind === 'cube' && shape.self)) {
      dir = Math.round(dir / (Math.PI / 2)) * (Math.PI / 2) || 0;
      if (shape.kind === 'cube') {
        const x = Math.round(Math.cos(dir));
        const y = Math.round(Math.sin(dir));
        point = { x: center.x + (x * span) / 2, y: center.y + (y * span) / 2 };
      }
      return { ...shape, ...point, dir, origin: point };
    }
    if (shape.self && directional) {
      const vx = Math.cos(dir),
        vy = Math.sin(dir);
      const edges = (lo, hi) =>
        Array.from({ length: Math.max(1, Math.round(hi) - Math.round(lo) + 1) }, (_, i) => Math.round(lo) + i);
      const xs = edges(f.x, f.right),
        ys = edges(f.y, f.bottom);
      const candidates = xs.flatMap(x =>
        ys
          .filter((y, i) => x === xs[0] || x === xs[xs.length - 1] || i === 0 || i === ys.length - 1)
          .map(y => snapIntersection({ x, y }, grid)),
      );
      const score = p =>
        (p.x - center.x) * vx + (p.y - center.y) * vy - Math.abs((p.x - center.x) * vy - (p.y - center.y) * vx);
      point = candidates.reduce((a, b) => (score(b) > score(a) ? b : a));
      if (aim.x !== point.x || aim.y !== point.y) dir = Math.atan2(aim.y - point.y, aim.x - point.x);
    } else if (shape.self) point = center;
    if (!directional) dir = 0;
    if (shape.kind === 'cube' && !shape.self) {
      const half = shape.feet / grid.feet / 2;
      if (shape.feet === grid.feet) {
        const x = clamp(Math.floor(aim.x), 0, grid.cols - 1),
          y = clamp(Math.floor(aim.y), 0, grid.rows - 1);
        return { ...shape, x, y: y + half, dir, origin: { x: x + half, y: y + half } };
      }
      return { ...shape, x: point.x - half, y: point.y, dir, origin: point };
    }
    return { ...shape, ...point, dir, origin: point };
  }

  function outline(grid, area) {
    const r = area.feet / grid.feet;
    if (area.kind === 'circle' || area.kind === 'cylinder' || area.ring) {
      return Array.from({ length: 48 }, (_, i) => {
        const angle = (i * Math.PI) / 24;
        return [area.x + r * Math.cos(angle), area.y + r * Math.sin(angle)];
      });
    }
    const dx = Math.cos(area.dir),
      dy = Math.sin(area.dir);
    const at = (along, side) => [area.x + along * dx - side * dy, area.y + along * dy + side * dx];
    if (area.kind === 'cone') return [at(0, 0), at(r, -r / 2), at(r, r / 2)];
    const half = area.kind === 'cube' ? r / 2 : (area.width || 5) / grid.feet / 2;
    return [at(0, -half), at(r, -half), at(r, half), at(0, half)];
  }

  function clipPolygon(points, axis, value, sign) {
    if (!points.length) return points;
    const clipped = [];
    let a = points[points.length - 1];
    for (const b of points) {
      const insideA = (a[axis] - value) * sign >= -EPS;
      const insideB = (b[axis] - value) * sign >= -EPS;
      if (insideA !== insideB) {
        const t = (value - a[axis]) / (b[axis] - a[axis]);
        clipped.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
      if (insideB) clipped.push(b);
      a = b;
    }
    return clipped;
  }

  function coversCell(poly, x, y) {
    let cell = clipPolygon(poly, 0, x, 1);
    cell = clipPolygon(cell, 0, x + 1, -1);
    cell = clipPolygon(cell, 1, y, 1);
    cell = clipPolygon(cell, 1, y + 1, -1);
    let twice = 0;
    for (let i = 0; i < cell.length; i++) {
      const a = cell[i],
        b = cell[(i + 1) % cell.length];
      twice += a[0] * b[1] - a[1] * b[0];
    }
    return Math.abs(twice) > EPS;
  }

  function coversHalfCircle(area, radius, x, y) {
    const nearest = Math.hypot(clamp(area.x, x, x + 1) - area.x, clamp(area.y, y, y + 1) - area.y);
    if (nearest >= radius) return false;
    const furthest = Math.hypot(
      Math.max(Math.abs(x - area.x), Math.abs(x + 1 - area.x)),
      Math.max(Math.abs(y - area.y), Math.abs(y + 1 - area.y)),
    );
    if (furthest <= radius) return true;
    const steps = 64;
    let coverage = 0;
    for (let i = 0; i < steps; i++) {
      const px = x + (i + 0.5) / steps - area.x;
      const half = Math.sqrt(Math.max(0, radius * radius - px * px));
      coverage += Math.max(0, Math.min(y + 1, area.y + half) - Math.max(y, area.y - half));
    }
    return coverage >= steps / 2;
  }

  function unobstructed(from, to, walls) {
    const rx = to.x - from.x,
      ry = to.y - from.y;
    return !walls.some(([ax, ay, bx, by]) => {
      const sx = bx - ax,
        sy = by - ay;
      const cross = rx * sy - ry * sx;
      if (Math.abs(cross) < EPS) return false;
      const qx = ax - from.x,
        qy = ay - from.y;
      const ray = (qx * sy - qy * sx) / cross;
      const wall = (qx * ry - qy * rx) / cross;
      return ray > EPS && ray < 1 - EPS && wall >= -EPS && wall <= 1 + EPS;
    });
  }

  function affectedCells(grid, area, walls = [], spreadsAroundCorners = false) {
    const polygon = outline(grid, area);
    const radius = area.feet / grid.feet;
    const circular = area.kind === 'circle' || area.kind === 'cylinder';
    const x0 = Math.max(0, Math.floor(Math.min(...polygon.map(p => p[0]))));
    const x1 = Math.min(grid.cols, Math.ceil(Math.max(...polygon.map(p => p[0]))));
    const y0 = Math.max(0, Math.floor(Math.min(...polygon.map(p => p[1]))));
    const y1 = Math.min(grid.rows, Math.ceil(Math.max(...polygon.map(p => p[1]))));
    const cells = [];
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const distance = Math.hypot(x + 0.5 - area.x, y + 0.5 - area.y);
        const covered = area.ring
          ? Math.abs(distance - radius) <= 0.71 + area.width / grid.feet / 2
          : circular
            ? coversHalfCircle(area, radius, x, y)
            : coversCell(polygon, x, y);
        if (covered && (spreadsAroundCorners || unobstructed(area.origin || area, { x: x + 0.5, y: y + 0.5 }, walls)))
          cells.push([x, y]);
      }
    return cells;
  }

  function affectedTokens(cells, tokens) {
    const keys = new Set(cells.map(p => p.join(',')));
    return tokens.filter(token => footprintCells(token).some(cell => keys.has(cell.join(','))));
  }

  // Grid distance from a creature's footprint to the finite line's occupied squares.
  function lineDistance(grid, area, token, cells = affectedCells(grid, area)) {
    let nearest = Infinity;
    for (const [x, y] of footprintCells(token))
      for (const [lx, ly] of cells) nearest = Math.min(nearest, Math.max(Math.abs(x - lx), Math.abs(y - ly)));
    return nearest * grid.feet;
  }

  function zoneContains(
    grid,
    area,
    token,
    { hot = false, wallSide = 1, adjacent = 0, ground = false, walls = [], spreads = false } = {},
  ) {
    const f = footprint(token);
    const elevation = (Number(token.elev) || 0) - (Number(area.elev) || 0);
    if (
      !f ||
      (ground && elevation !== 0) ||
      (area.self ? Math.abs(elevation) : elevation) >= (area.height || area.feet || grid.feet)
    )
      return false;
    if (area.kind === 'wall') {
      const r = area.feet / grid.feet,
        thickness = (area.width || 1) / grid.feet / 2,
        reach = 10 / grid.feet;
      if (area.ring) {
        const min = Math.hypot(
          Math.max(f.x - area.x, 0, area.x - f.right),
          Math.max(f.y - area.y, 0, area.y - f.bottom),
        );
        const max = Math.max(
          ...[f.x, f.right].flatMap(x => [f.y, f.bottom].map(y => Math.hypot(x - area.x, y - area.y))),
        );
        return (
          max > r - (hot && wallSide < 0 ? reach : thickness) && min < r + (hot && wallSide > 0 ? reach : thickness)
        );
      }
      const dx = Math.cos(area.dir),
        dy = Math.sin(area.dir);
      const along = [],
        across = [];
      for (const x of [f.x, f.right])
        for (const y of [f.y, f.bottom]) {
          along.push((x - area.x) * dx + (y - area.y) * dy);
          across.push(((y - area.y) * dx - (x - area.x) * dy) * wallSide);
        }
      return (
        Math.max(...along) > 0 &&
        Math.min(...along) < r &&
        Math.max(...across) > -thickness &&
        Math.min(...across) < (hot ? reach : thickness)
      );
    }
    const expanded =
      adjacent && area.kind === 'cube'
        ? { ...area, x: area.x - adjacent / grid.feet, feet: area.feet + 2 * adjacent }
        : adjacent
          ? { ...area, feet: area.feet + adjacent }
          : area;
    return affectedTokens(affectedCells(grid, expanded, walls, spreads), [token]).length > 0;
  }
  function zoneMovement(grid, area, token, path, rule) {
    let enters = false,
      feet = 0;
    let inside = zoneContains(grid, area, { ...token, ...path[0] }, { ...rule, hot: false, ground: rule.travel });
    for (let i = 1; i < path.length; i++) {
      const next = zoneContains(grid, area, { ...token, ...path[i] }, { ...rule, hot: false, ground: rule.travel });
      if (next && !inside) enters = true;
      if (rule.travel && next)
        feet += Math.max(Math.abs(path[i].x - path[i - 1].x), Math.abs(path[i].y - path[i - 1].y)) * grid.feet;
      inside = next;
    }
    return { enters, feet };
  }

  // An explicit direction is the travel angle in radians; otherwise push radially away from `from`.
  function pushDestination(grid, from, target, fits, feet = 10, dir) {
    const f = footprint(target);
    const dx = target.x + (f.right - f.x) / 2 - from.x;
    const dy = target.y + (f.bottom - f.y) / 2 - from.y;
    if (!Number.isFinite(dir) && Math.hypot(dx, dy) < EPS) return null;
    const angle = Math.round((Number.isFinite(dir) ? dir : Math.atan2(dy, dx)) / (Math.PI / 4)) * (Math.PI / 4);
    const vx = Math.round(Math.cos(angle));
    const vy = Math.round(Math.sin(angle));
    let last = null;
    for (let step = 1; step <= feet / grid.feet; step++) {
      const next = { ...target, x: target.x + vx * step, y: target.y + vy * step };
      if (!fits(next, last || target)) break;
      last = next;
    }
    return last;
  }

  // Straight toward a point, stopping where the next step no longer fits (a creature or a wall).
  function pullDestination(grid, toward, target, fits, feet = 10, dir) {
    const f = footprint(target);
    const dx = toward.x - (target.x + (f.right - f.x) / 2);
    const dy = toward.y - (target.y + (f.bottom - f.y) / 2);
    if (!Number.isFinite(dir) && Math.hypot(dx, dy) < EPS) return null;
    return pushDestination(
      grid,
      { x: target.x + (f.right - f.x) / 2 - dx, y: target.y + (f.bottom - f.y) / 2 - dy },
      target,
      fits,
      feet,
      dir,
    );
  }

  function nearestPointOnSegment(point, start, end) {
    const dx = end.x - start.x,
      dy = end.y - start.y;
    const length2 = dx * dx + dy * dy;
    const t = length2 ? clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / length2, 0, 1) : 0;
    return { x: start.x + dx * t, y: start.y + dy * t };
  }

  function forcedDestination(grid, id, meta, target, fits) {
    const base = forcedMove(id);
    const rule =
      id === 'bigbys-hand'
        ? { ...base, feet: Math.max(0, 5 + 5 * (Number(meta?.castingMod) || 0)) }
        : id === 'pulse-wave' && meta?.pulseMove === 'pull'
          ? { ...base, move: 'pull' }
          : base;
    const point = p => Number.isFinite(p?.x) && Number.isFinite(p?.y);
    if (!rule || !point(meta?.origin)) return null;
    if (id === 'eldritch-blast' && !meta.repellingBlast) return null;
    if (id === 'gravity-fissure' && meta.fissureOutside === false) return null;
    let from = meta.origin,
      dir,
      line,
      lineCells;
    if (rule.from === 'point' && point(meta.point)) from = meta.point;
    if (rule.from === 'line' && Number.isFinite(meta.dir)) {
      if (rule.move === 'push') dir = meta.dir;
      else {
        const f = footprint(target);
        const length = (Number.isFinite(meta.length) && meta.length > 0 ? meta.length : shapes[id].feet) / grid.feet;
        const origin = point(meta.point) ? meta.point : meta.origin;
        line = { ...shapes[id], ...origin, origin, dir: meta.dir, feet: length * grid.feet };
        lineCells = affectedCells(grid, line);
        from = nearestPointOnSegment({ x: (f.x + f.right) / 2, y: (f.y + f.bottom) / 2 }, origin, {
          x: origin.x + Math.cos(meta.dir) * length,
          y: origin.y + Math.sin(meta.dir) * length,
        });
      }
    }
    const move = rule.move === 'pull' ? pullDestination : pushDestination;
    // Point/line pulls must stop at their destination, even when no creature occupies it.
    // Caster pulls retain the original Thorn Whip path and collision checks.
    const offset = t => {
      const f = footprint(t);
      return { x: (f.x + f.right) / 2 - from.x, y: (f.y + f.bottom) / 2 - from.y };
    };
    const start = offset(target);
    const approaches = (next, prior) => {
      const a = offset(next),
        b = offset(prior);
      return a.x * start.x + a.y * start.y >= -EPS && a.x ** 2 + a.y ** 2 < b.x ** 2 + b.y ** 2 - EPS;
    };
    return move(
      grid,
      from,
      target,
      (next, prior) =>
        (id !== 'gravity-fissure' ||
          !line ||
          (lineDistance(grid, line, prior, lineCells) > grid.feet && lineDistance(grid, line, next, lineCells) > 0)) &&
        (rule.move !== 'pull' || rule.from === 'caster' || approaches(next, prior)) &&
        fits(next, prior),
      rule.feet,
      dir,
    );
  }

  const api = {
    movingEffect,
    translatedDestination,
    kindFor,
    pullDestination,
    implemented,
    visualId,
    homebrewVisuals,
    reusableVisual,
    loadPixelFX,
    pixelSpellFiles,
    markedCast,
    featureAuras,
    classAbilities,
    abilityFor,
    obscuringSpells,
    obscuringSpell,
    missileCount,
    beamCount,
    chainCount,
    repeatable,
    weaponForm,
    destinationRange,
    passengerSpell,
    targetTeleport,
    awayRule,
    returnDestination,
    teleportRange,
    teleportSight,
    treeDestination,
    adjacentDestination,
    targetRange,
    placedSquare,
    forcedMove,
    lineDistance,
    forcedDestination,
    nearestPointOnSegment,
    wardCount,
    pushDestination,
    clipRay,
    debuff,
    areaFor,
    rangeFor,
    footprintCells,
    distance,
    makeTemplate,
    snapIntersection,
    outline,
    affectedCells,
    affectedTokens,
    zoneRule,
    zoneContains,
    zoneMovement,
    unobstructed,
  };
  root.BoardSpells = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
