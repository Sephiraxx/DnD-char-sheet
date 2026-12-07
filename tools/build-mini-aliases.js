// Genera los alias del bestiario 2014 con los modelos que ya usa el tablero.
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('../test/load');

const sizes = {
  diminuto: 'tiny',
  pequeno: 'small',
  mediano: 'medium',
  grande: 'large',
  enorme: 'huge',
  gargantuesco: 'gargantuan',
  'pequeno / mediano': 'medium',
};

// Primero se busca la familia y recién después el rol. El tipo limita los términos
// ambiguos, por ejemplo «sombra», «gigante» o «araña» en el apodo de un humanoide.
const families = [
  [
    ['muerto viviente'],
    [
      ['vampire', /\b(vampir\w*|jiangshi|nosferatu|drelnza)\b/],
      ['skull-lord', /\b(flameskull|death's head|morte|eye of fear and flame|calavera llameante)\b/],
      ['elder-brain', /\b(brain in a jar|cerebro en un frasco|cerebro conservado)\b/],
      ['beholder', /\b(beholder zombie|zombi contemplador)\b/],
      ['greater-death-dragon', /\b(lesser death dragon|ghost dragon|dragon fantasma)\b/],
      ['skeleton', /\b(skelet\w*|esquelet\w*|witherling|boneclaw|avatar of death|soul shaker)\b/],
      ['mummy', /\b(mumm\w*|momia\w*)\b/],
      ['lich', /\b(\w*lich|liche|alhoon)\b/],
      ['wight', /\b(\w*wight|death knight|caballero de la muerte|tumulari\w*|deathlock|undying soldier)\b/],
      ['ghoul', /\b(\w*ghoul|\w*ghast|necrofag\w*|bodak|devourer)\b/],
      [
        'ghost',
        /\b(ghost|fantasma|banshee|specter|espectro|poltergeist|phantom|allip|haint|eidolon|gallows speaker)\b/,
      ],
      ['wraith', /\b(wraith|shadow|sombra|shade|nightwalker|spectral|tempest spirit|indentured spirit)\b/],
      ['zombie', /\b(zombi\w*|revenant|draugr|drowned|boneless|spawn of kyuss|coldlight walker|topi|husk)\b/],
      ['ooze', /\b(ooze master|necrichor|cieno)\b/],
    ],
  ],
  [
    ['feerico', 'infernal'],
    [['hag', /\b(hag|saga|crone|bavlorna blightstraw|endelyn moongrave|skabatha nightshade)\b/]],
  ],
  [
    ['gigante', 'elemental'],
    [
      ['giant-frost', /\b(frost giant|gigante de (?:la )?escarcha|frost scion|blagothkus)\b/],
      ['giant-fire', /\b(fire giant|gigante de fuego|fire scion|surtur)\b/],
      ['giant-stone', /\b(stone giant|gigante de piedra|stone scion|skoraeus)\b/],
      ['giant-cloud', /\b(cloud giant|gigante de las nubes|fog giant|cloud scion|memnor)\b/],
      ['giant-storm', /\b(storm giant|gigante de las tormentas|storm scion)\b/],
      ['hill-giant', /\b(hill giant|gigante de las colinas|hill scion|grolantor|fomorian|verbeeg|b'rohg)\b/],
    ],
  ],
  [
    ['gigante'],
    [
      ['troll', /\b(troll|trol)\b/],
      ['cyclops', /\b(cyclops|ciclope)\b/],
      ['ettin', /\bettin\b/],
      ['crab', /\b(crab folk|pueblo cangrejo)\b/],
      ['ogre', /\b(ogre|ogro|oni|irda|maggie keeneyes|the demogorgon)\b/],
    ],
  ],
  [
    ['elemental'],
    [
      ['mephit', /\b(mephit|mefit|mefito)\b/],
      ['genie', /\b(genie|genio|dao|efreeti?|ifrit|djinn?i?|marid|nafas)\b/],
      ['elemental-water', /\b(water elemental|elemental de agua|water weird|frost salamander|rime hulk|mud hulk)\b/],
      ['elemental-fire', /\b(fire|fuego|wildfire|phoenix|fenix|salamander|salamandra|azer|magmin|tlexolotl)\b/],
      ['elemental-air', /\b(air|aire|invisible stalker|acechador invisible|lightning|fluxcharger|dust hulk)\b/],
      ['elemental-earth', /\b(earth|tierra|xorn|galeb duhr|gargoyle|gargola|pech|geonid)\b/],
    ],
  ],
  [
    ['constructo'],
    [
      ['modron', /\b(modron|[a-z]+drone)\b/],
      ['warforged', /\b(warforged|forjado|marut|nimblewright)\b/],
      [
        'golem',
        /\b(golem|shield guardian|guardian escudo|stone cursed|cadaver collector|magen|juggernaut|tomb tapper)\b/,
      ],
      ['flying-sword', /\b(flying sword|animated (?:blade|sword)|(?:espada|hoja) animada|living blade of disaster)\b/],
      ['armor', /\b(helmed horror|animated armor|armadura animada|blade lieutenant|blade scout)\b/],
      ['dragon-red', /\b(chardalyn dragon|dragon de chardalyn)\b/],
      ['horse', /\b(rocking horse|caballo mecedor)\b/],
      ['elephant', /\b(ruidium elephant|elefante de ruidio)\b/],
      ['elemental-fire', /\b(living burning hands|manos ardientes vivientes)\b/],
      ['elemental-air', /\b(living (?:lightning bolt|cloudkill)|nube aniquiladora viviente)\b/],
      [
        'clockwork',
        /\b(clockwork|cogwork|autognome|homunc\w*|robot|android|mecanic\w*|automaton|automata|loading rig|hellfire engine|defensor de acero|steel (?:defender|predator))\b/,
      ],
      ['treant', /\b(scarecrow|espantapajaros|creeping hut)\b/],
      ['mimic', /\b(animated table|dancing item|objeto danzante|rug of smothering|alfombra asfixiante)\b/],
    ],
  ],
  [
    ['infernal'],
    [
      ['rakshasa', /\brakshasa\b/],
      ['yugoloth', /\b(yugoloth|\w+noloth|\w+goloth|\w+naloth|mezzoloth|nycaloth|ultroloth|hydroloth|shemeshka)\b/],
      ['gnoll', /\b(flind|shoosuva|maw of yeenoghu)\b/],
      ['nightmare', /\b(nightmare|pesadilla)\b/],
      ['hell-hound', /\b(hell hound|perro infernal)\b/],
      ['wolf', /\b(barghest|howler)\b/],
      ['ghoul', /\bdevourer\b/],
      ['succubus', /\b(incubus|succubus|incubo|sucubo)\b/],
      ['orthon', /\b(orthon|urthon|orton)\b/],
      ['barbed-devil', /\b(barbed devil|diablo espinoso|hamatula)\b/],
      [
        'devil',
        /\b(devil|diabl[oa]|abishai|kyton|lemure?|osyluth|barbazu|amnizu|erinye?s|erinia|pit fiend|narzugon|nupperibo)\b/,
      ],
      [
        'demon',
        /\b(demon|demonio|abyssal|abisal|balor|vrock|hezrou|glabrezu|nalfeshnee|marilith|chasme|dretch|quasit|manes|barlgura|goristro|bebilith|babau|alkilith|armanite|bulezau|draegloth|dybbuk|maurezhi|nabassu|rutterkin|tanarukk|vargouille|wastrilith|yochlol|spyder-fiend)\b/,
      ],
    ],
  ],
  [
    ['celestial'],
    [
      ['couatl', /\bcouatl\b/],
      ['unicorn', /\b(unicorn|unicornio)\b/],
      ['hippogriff', /\b(pegasus|pegaso)\b/],
      ['angel', /\b(angel|deva|planetar|archon|arconte)\b/],
    ],
  ],
  [
    ['aberracion', 'dragon', 'feerico', 'humanoide', 'monstruosidad', 'elemental'],
    [
      ['mind-flayer', /\b(mind flayer|azotamentes|ulitharid|ceremorph|ceremorf\w*|squidling|neothelid)\b/],
      ['kobold', /\bkobold\b/],
      ['hobgoblin', /\b(hobgoblin|koalinth)\b/],
      ['bugbear', /\b(bugbear|osgo)\b/],
      ['goblin', /\b(goblin|trasgo|nilbog|norker|xvart)\b/],
      ['orc', /\b(orc|orco|orog)\b/],
      ['gnoll', /\b(gnoll|flind)\b/],
      ['duergar', /\bduergar\b/],
      ['drider', /\bdrider\b/],
      ['drow', /\b(drow|dark elf|elfo oscuro|nezznar)\b/],
      ['githyanki', /\bgithyanki\b/],
      ['githzerai', /\bgithzerai\b/],
      ['yuan-ti', /\b(yuan[- ]ti|ras nsi)\b/],
      ['kuo-toa', /\bkuo[- ]toa\b/],
      ['sahuagin', /\b(sahuagin|sahuaguin)\b/],
      ['merfolk', /\b(merfolk|merrow|triton|sirenido|locathah|nereid|siren|sea spawn|deep scion)\b/],
      ['birdfolk', /\b(birdfolk|kenku|aarakocra|tengu|dire corby|pterafolk|dohwar)\b/],
      ['lizardfolk', /\b(lizardfolk|lizard (?:king|queen)|hombre lagarto|troglodyte|ssurran|firenewt)\b/],
      ['gnome', /\b(gnome|gnomo|svirfneblin)\b/],
      ['dwarf', /\b(dwarf|enan[oa]|derro)\b/],
      ['elf', /\b(elf|elf[oa]|eladrin|shadar[- ]kai)\b/],
      [
        'dragonborn',
        /\b(dragonborn|draconian\w*|draconid\w*|half[- ](?:[a-z]+ )?dragon|semidragon|dragonbait|arkhan|cyanwrath)\b/,
      ],
      ['warforged', /\b(warforged|forjad[oa])\b/],
      ['minotaur', /\b(minotaur\w*|yakfolk|torogar)\b/],
      ['toad', /\b(bullywug|grung|blindheim)\b/],
      ['ape', /\b(hadozee|quaggoth)\b/],
      ['scout', /\btabaxi\b/],
      ['priest', /\b(kraken priest|sacerdote del kraken)\b/],
    ],
  ],
  [
    ['feerico'],
    [
      ['dryad', /\b(dryad|driada)\b/],
      ['pixie', /\b(pixie|sprite|duendecillo|quickling|wynling)\b/],
      ['satyr', /\b(satyr|satiro|forlarren)\b/],
      ['gnome', /\b(leprechaun|redcap|korred|killmoulis)\b/],
    ],
  ],
  [
    ['aberracion'],
    [
      ['slaad', /\bslaad\b/],
      ['beholder', /\b(beholder|contemplador|gauth|gazer|mindwitness|oculorb|eyedrake|death kiss|eye monger)\b/],
      ['aboleth', /\b(aboleth|skum)\b/],
      ['grell', /\b(grell|flumph)\b/],
      ['grick', /\b(grick|choker|darkweaver|slithering bloodfin|scuttling serpentmaw)\b/],
      ['otyugh', /\b(otyugh|gibbering mouther|neogi|cloaker|morkoth|flesh meld|neh-thalggu|feyr|encephalon)\b/],
      ['crab', /\bchuul\b/],
      ['purple-worm', /\b(core spawn worm|psurlon)\b/],
      ['star-spawn-emissary-lesser', /\b(star spawn|core spawn|quori)\b/],
      ['elder-brain', /\b(brain in a jar|intellect devourer|intellect snare)\b/],
    ],
  ],
  [
    ['dragon', 'monstruosidad', 'bestia', 'elemental'],
    [
      ['hydra', /\b(\w*hydra|hidra)\b/],
      ['chimera', /\b(chimera|quimera)\b/],
      ['basilisk', /\b(basilisk\w*|basilisco|cockatrice)\b/],
      ['medusa', /\bmedusa\b/],
      ['boar', /\b(gorgon|gorgona)\b/],
      ['harpy', /\b(harpy|arpia)\b/],
      ['naga', /\b(naga|amphisbaena)\b/],
      ['purple-worm', /\b(purple worm\w*|worm|wurm|gusano|remorhaz|megapede)\b/],
      ['roc', /\b(roc|peryton|axe beak|picohacha)\b/],
      ['centaur', /\b(centaur|centauro)\b/],
      ['yeti', /\byeti\b/],
      [
        'umber-hulk',
        /\b(umber hulk|hook horror|kruthik|ankheg|bulette|carrion crawler|carrion stalker|tarrasque hatchling)\b/,
      ],
      ['rust-monster', /\b(rust monster|corroedor|corrosion monster)\b/],
      ['owlbear', /\b(owlbear|osolechuza|gray render)\b/],
      ['griffon', /\b(griffon|griffin|grifo)\b/],
      ['hippogriff', /\b(hippogriff|hipogrifo)\b/],
      ['manticore', /\b(manticore|manticora)\b/],
      ['mimic', /\b(mimic|mimico|trapper)\b/],
      ['kraken', /\b(kraken|skyswimmer)\b/],
      [
        'wyvern',
        /\b(wyvern|guiverno|drake|dragonnel|pseudodragon|seudodragon|faerie dragon|time dragon|dragon del tiempo|gloomstalker|liondrake)\b/,
      ],
      ['lizard', /\b(behir|gem stalker)\b/],
      ['spider', /\b(ettercap|steeder|chitine|choldrith|spiderdragon)\b/],
      ['toad', /\b(froghemoth|banderhobb)\b/],
      ['scorpion', /\b(tlincalli|cave fisher)\b/],
      ['crab', /\b(aldani|lobsterfolk|tecuziztecatl|kalka-kylla|bone whelk)\b/],
      ['ape', /\b(girallon|su-monster)\b/],
      ['big-cat', /\b(displacer beast|kamadan|sea lion|crag cat|bestia desplazadora)\b/],
      ['shark', /\b(scavver)\b/],
      ['octopus', /\b(decapus|darkmantle)\b/],
      ['otyugh', /\b(roper|piercer|catoblepas|zorbo|aeorian|krasis)\b/],
      ['dinosaur', /\b(regisaur|altisaur|ceratops|clawfoot|fastieth|strider)\b/],
    ],
  ],
  [
    ['aberracion', 'bestia', 'enjambre', 'feerico', 'infernal', 'monstruosidad', 'planta'],
    [
      ['rat-swarm', /\b(?:swarm|enjambre)\b.*\b(rats?|ratas?)\b|\b(cranium rat \w+ swarm)\b/],
      ['bat-swarm', /\b(?:swarm|enjambre)\b.*\b(bats?|murcielagos?)\b/],
      ['raven-swarm', /\b(?:swarm|enjambre)\b.*\b(ravens?|cuervos?|ravens? and crows)\b/],
      ['shark', /\b(?:swarm|enjambre)\b.*\b(quippers?|piranas?|sorrowfish)\b|\bsahuagin hatchling swarm\b/],
      ['snake', /\b(?:swarm|enjambre)\b.*\b(snakes?|serpientes?)\b/],
      ['myconid', /\b(?:swarm|enjambre)\b.*\bcampestris?\b/],
      ['insect-swarm', /\b(swarm|enjambre)\b/],
      ['phase-spider', /\b(phase spider|arana de fase)\b/],
      ['spider', /\b(spider|arana|tarantula|yarnspinner)\b/],
      ['snake', /\b(snake|serpiente|viper|python|cobra|eel|anguila|jaculi|caballito de mar|sea horse)\b/],
      [
        'shark',
        /\b(shark|tiburon|whale|ballena|orca|dolphin|delfin|quipper|pirana|trout|trucha|seal|foca|walrus|morsa)\b/,
      ],
      ['crab', /\b(crab|cangrejo|crayfish|lobster|snail|caracol)\b/],
      ['octopus', /\b(octopus|pulpo|squid|calamar)\b/],
      ['big-cat', /\b(lion|leon|tiger|tigre|panther|pantera|leopard|leopardo|lynx|lince|smilodon|moorbounder)\b/],
      ['cat', /\b(cat|gato|tressym)\b/],
      ['ape', /\b(ape|simio|gorilla|baboon|babuino|monkey|mono|sloth|perezoso)\b/],
      ['elephant', /\b(elephant|elefante|mammoth|mamut|mastodon|rhinoceros|rinoceronte|titanothere)\b/],
      [
        'dinosaur',
        /\b(\w+saur(?:us|io)|tyrannosaurus|tiranosaurio|dinosaur\w*|triceratops|\w*raptor|pteranodon|plesiosaur\w*|quetzalcoatlus|dimetrodon|deinonychus)\b/,
      ],
      ['horse', /\b(horse|caballo|pony|poni|mule|mula|warhorse|steed|camel|camello)\b/],
      ['wolf', /\b(wolf|lobo|dog|perro|jackal|chacal|hound|sabueso|worg|fox|zorro|mastiff)\b/],
      ['bear', /\b(bear|oso)\b/],
      ['boar', /\b(boar|jabali|swine|cerdo)\b/],
      ['hyena', /\b(hyena|hiena|leucrotta)\b/],
      ['elk', /\b(elk|moose|alce|deer|ciervo|ox|buey|cow|vaca|aurochs|rothe|kow)\b/],
      ['goat', /\b(goat|cabra|ram|carnero)\b/],
      ['rat', /\b(rat|rata|mouse|raton|badger|tejon|weasel|comadreja|hare|liebre|rabbit|conejo|hamster|almiraj)\b/],
      ['crocodile', /\b(crocodile|cocodrilo|alligator|turtle|tortoise|tortuga)\b/],
      ['lizard', /\b(lizard|lagarto|lagartija)\b/],
      ['toad', /\b(toad|sapo|frog|rana)\b/],
      ['bat', /\b(bat|murcielago)\b/],
      ['owl', /\b(owl|buho|lechuza)\b/],
      [
        'hawk',
        /\b(hawk|halcon|falcon|eagle|aguila|vulture|buitre|raven|cuervo|bird|pajaro|goose|ganso|canary|canario|mollymawk)\b/,
      ],
      ['wasp', /\b(wasp|avispa|bee|abeja|fly|mosca|dragonfly|libelula|beetle|escarabajo|hellwasp)\b/],
      ['scorpion', /\b(scorpion|escorpion)\b/],
      ['centipede', /\b(centipede|ciempies|millipede|milpies)\b/],
    ],
  ],
  [
    ['planta', 'monstruosidad'],
    [
      [
        'myconid',
        /\b(myconid|miconido|fungus|hongo|mushroom|shrieker|chillon|vegepygmy|campestri|gas spore|spore servant|thorny)\b/,
      ],
      [
        'shambling-mound',
        /\b(shambling|monticulo|vine|enredadera|corpse flower|bodytaker|yellow musk creeper|brackish trudge|mantrap)\b/,
      ],
      ['treant', /\b(treant|tree|arbol|shrub|arbusto|blight|wood woad|yggdrasti|needle lord|needle spawn)\b/],
    ],
  ],
  [
    ['cieno'],
    [
      ['cube', /\b(gelatinous cube|cubo gelatinoso)\b/],
      ['ooze', /\b(ooze|cieno|jelly|jalea|pudding|pudin|slime|slithering tracker|oblex)\b/],
    ],
  ],
  [
    ['humanoide'],
    [
      ['guard', /\b(?:were[a-z]+).*\bhuman form\b/],
      ['bear', /\b(werebear|hombre oso)\b/],
      ['boar', /\b(wereboar|hombre jabali)\b/],
      ['rat', /\b(wererat|hombre rata)\b/],
      ['bat', /\b(werebat|hombre murcielago)\b/],
      ['hawk', /\b(wereraven|hombre cuervo)\b/],
      ['big-cat', /\b(weretiger|hombre tigre)\b/],
      ['wolf', /\b(werewolf|hombre lobo|jackalwere)\b/],
      ['druid', /\b(\w*druid\w*|warden of nature|druid[asoa]*)\b/],
      [
        'mage',
        /\b(\w*mage|mag[oa]s?|wizard|sorcer\w*|hechicer\w*|warlock|bruj[oa]|witch|apprentice|aprendiz|professor|profesor\w*|student|estudiante|conjurer|evoker|illusionist|necromancer|necromante|transmuter|abjurer|diviner|enchanter|scholar\w*|spellcaster|sage)\b/,
      ],
      [
        'priest',
        /\b(priest\w*|sacerdot\w*|cleric|clerig\w*|acolyte|acolit\w*|monk|monje|monastic|oracle|oraculo|inquisitor|shaman|chaman|healer|medic|martial arts adept|anchorite)\b/,
      ],
      ['cultist', /\b(cult\w*|sectari\w*|fanatic\w*|initiate|necromite|zealot)\b/],
      ['berserker', /\b(berserk\w*|barbarian|barbar[oa]|tribal)\b/],
      [
        'scout',
        /\b(scout|explorador\w*|archer|arquer\w*|hunter|cazador\w*|ranger|explorer|tracker|sniper|skirmisher)\b/,
      ],
      [
        'bandit',
        /\b(bandit|bandid\w*|thug|maton|assassin|asesin\w*|spy|espia|pirate|pirata|thief|ladron|rogue|cutthroat|smuggler|brigand|ruffian|noble|commoner|plebey\w*|merchant|mercader|aristocrat|swashbuckler|bard|bardo|performer)\b/,
      ],
      [
        'guard',
        /\b(guard|guardia|soldier|soldado|knight|caballero|warrior|guerrer\w*|captain|capitan|veteran\w*|champion|campeon|gladiator|warlord|commander|comandante|sergeant|sargento|legionnaire|cavalier|paladin|officer|peacekeeper|trooper)\b/,
      ],
    ],
  ],
];

const typeFallback = {
  humanoide: 'guard',
  monstruosidad: 'owlbear',
  aberracion: 'otyugh',
  'muerto viviente': 'zombie',
  constructo: 'golem',
  elemental: 'elemental-earth',
  feerico: 'dryad',
  dragon: 'wyvern',
  planta: 'treant',
  gigante: 'hill-giant',
  celestial: 'angel',
  cieno: 'ooze',
  enjambre: 'insect-swarm',
};

// Distintos libros reutilizan estos nombres para bloques de distinto tamaño.
// El nombre solo usa el tamaño indicado acá; «nombre (tamaño)» distingue los demás.
const sharedNames = { 'ki-rin': 'huge', morkoth: 'large', 'brain in a jar': 'small' };

function classify(monster, names, type, { normalize, resolve }) {
  if (type === 'dragon') {
    for (const name of names) {
      const plain = name.replace(/\b(?:shadow|sombrio)\b\s*/g, '').trim();
      const dragon = resolve(plain);
      if (dragon?.id.startsWith('dragon-')) return { id: dragon.id, method: 'rule' };
    }
  }
  for (const [types, rules] of families) {
    if (!types.includes(type)) continue;
    const match = rules.find(([, pattern]) => names.some(name => pattern.test(name)));
    if (match) return { id: match[0], method: 'rule' };
  }
  if (type === 'infernal') {
    const devil = /\bdevil\b/.test(normalize(monster.type)) || /\b(legal|lawful)\b/.test(normalize(monster.align));
    return { id: devil ? 'devil' : 'demon', method: 'type' };
  }
  if (type === 'bestia') {
    const speed = normalize(monster.speed);
    const id = /\b(vuelo|fly)\b/.test(speed) ? 'hawk' : /\b(nado|swim|natacion)\b/.test(speed) ? 'shark' : 'wolf';
    return { id, method: 'type' };
  }
  return { id: typeFallback[type], method: 'type' };
}

function build() {
  // Se omite deliberadamente la tabla generada para comparar contra los alias originales.
  const {
    CreatureMiniatures: minis,
    MonsterData,
    OfficialMonsterData,
  } = load([
    'campaign-mini-models.js',
    'monster-mini-models.js',
    'creature-miniatures.js',
    'monsters-data.js',
    'official-monsters-data.js',
  ]);
  const aliases = new Map();
  const conflicts = new Set();
  const counts = { existing: 0, rule: 0, type: 0 };
  const modelCounts = new Map();
  const nameSizes = new Map();

  const rows = [...MonsterData, ...OfficialMonsterData.monsters].map(monster => {
    const names = [...new Set([monster.name, monster.english].map(minis.normalize))];
    const sizeKey = minis.normalize(monster.size);
    const size = sizes[sizeKey];
    if (!size || names.includes('')) throw Error('Nombre o tamaño inválido: ' + monster.id);
    for (const name of names) {
      if (!nameSizes.has(name)) nameSizes.set(name, new Set());
      nameSizes.get(name).add(size);
    }
    return { monster, names, size, sizeKey };
  });

  function add(name, id, size) {
    const choice = { id, ...(minis.metadata(id).size !== size && { size }) };
    const prior = aliases.get(name);
    if (prior && (prior.id !== choice.id || prior.size !== choice.size))
      conflicts.add('«' + name + '»: ' + JSON.stringify([prior, choice]));
    aliases.set(name, choice);
  }

  for (const { monster, names, size, sizeKey } of rows) {
    const type = minis.normalize(monster.type).split(' (')[0];
    const existing = names.map(minis.identify).find(Boolean);
    const { id, method } = existing ? { id: existing, method: 'existing' } : classify(monster, names, type, minis);
    if (!Object.hasOwn(minis.options, id)) throw Error('Falta un modelo para ' + monster.id + ': ' + id);
    counts[method]++;
    modelCounts.set(id, (modelCounts.get(id) || 0) + 1);

    for (const name of names) {
      const current = minis.selection(name);
      if (nameSizes.get(name).size > 1) {
        if (!nameSizes.get(name).has(sharedNames[name])) throw Error('Tamaños en conflicto para «' + name + '»');
        add(name + ' (' + sizeKey + ')', current?.id || id, size);
        if (sharedNames[name] !== size) continue;
      }
      if (current?.size !== size) add(name, current?.id || id, size);
    }
  }

  if (conflicts.size) throw Error('Modelos distintos para el mismo nombre:\n' + [...conflicts].join('\n'));
  const lines = [...aliases.keys()]
    .sort()
    .map(name => '  ' + JSON.stringify(name) + ': ' + JSON.stringify(aliases.get(name)) + ',');
  const source = [
    '// Archivo generado. Regeneralo con node tools/build-mini-aliases.js.',
    'globalThis.MonsterMiniAliases = {',
    ...lines,
    '};',
    '',
  ].join('\n');
  return { source, counts, modelCounts, aliasCount: aliases.size };
}

if (require.main === module) {
  const { source, counts, modelCounts, aliasCount } = build();
  if (process.argv.includes('--stdout')) {
    process.stdout.write(source);
  } else {
    fs.writeFileSync(path.join(__dirname, '..', 'monster-mini-aliases.js'), source);
    console.log({ ...counts, aliases: aliasCount });
    if (process.argv.includes('--report')) {
      for (const id of [...modelCounts.keys()].sort()) console.log('| ' + id + ' | ' + modelCounts.get(id) + ' |');
    }
  }
}
