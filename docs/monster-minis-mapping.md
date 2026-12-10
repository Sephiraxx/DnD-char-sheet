# Miniaturas del bestiario 2014

El tablero busca el nombre en castellano o en inglés. Los nombres y las formas que ya tenían miniatura conservan su escultura. Para los demás, el generador busca primero palabras de la familia o del rol y después usa el tipo de criatura. El tamaño sale de la ficha. Si el PNG tiene otro tamaño, el tablero dibuja la escultura en vivo con la base que corresponde.

Para regenerar `monster-mini-aliases.js`, corré `node tools/build-mini-aliases.js`. Agregá `--report` para ver el conteo por modelo y corré `node tools/stamp-sw.js` para actualizar la caché.

## Cobertura

Las 2525 fichas tienen miniatura. 1060 ya tenían escultura por nombre, 1058 se asignaron por regla y 407 por tipo. Los 1372 alias generados incluyen traducciones, ajustes de tamaño y nombres que llevan el tamaño entre paréntesis. Cada ficha cuenta una vez en la tabla.

## Esculturas del SRD

Las criaturas del SRD 5.1 que usaban un modelo de familia tienen escultura propia: 98 modelos en `monster-miniatures-srd-1.js` a `monster-miniatures-srd-12.js` (demonios, diablos, elementales, monstruosidades, constructos, bestias, criaturas marinas, plantas, feéricos, celestiales y las formas híbridas de los licántropos). Algunos modelos sirven a varias fichas con su propio tamaño, por ejemplo los caballos, los tiburones, el tejón y la comadreja gigantes. La migración `040_srd_miniatures.sql` los agrega a la lista de modelos permitidos del tablero; `042_cloaker_miniature.sql` suma el Mantoscuro (Cloaker).

## Piratas y aliados

Ocho figuras para campañas en barco, en `monster-miniatures-pirates-1.js` a `monster-miniatures-pirates-3.js`: Bucanero (`pirate-raider`), Espía pirata (`pirate-spy`), Oficial corsario (`pirate-officer`), Capitana Vex (`pirate-captain`), Navegante de tormenta (`storm-mage`), Trol de río (`river-troll`, Grande) y dos aliadas, Dama Isolde (`npc-elena`) y Capitana Mira (`npc-mira`). No son fichas del bestiario: se eligen en «Apariencia» de una ficha del tablero o se asignan solas cuando la ficha se llama como uno de sus alias (por ejemplo «Capitana Vex» o «Rompequillas»). Para las estadísticas, usá un bloque del SRD como Bandido, Espía, Veterano, Mago, Capitán bandido o Trol. También entran en `040_srd_miniatures.sql`. Los objetos del barco (cofre sellado, cadena del río y tablón de abordaje) están en `board-pixel-props-08.js`.

## Excepciones

Ninguna ficha queda sin miniatura. Tres nombres se repiten con distintos tamaños. El nombre solo usa **Ki-rin (Enorme)**, **Morkoth (Grande)** o **Brain in a Jar (Pequeño)**. Para el otro tamaño, escribí **Ki-rin (Grande)**, **Morkoth (Mediano)** o **Brain in a Jar (Mediano)**.

## Fichas por modelo

| Modelo | Fichas | Modelo | Fichas | Modelo | Fichas |
| --- | ---: | --- | ---: | --- | ---: |
| `aboleth` | 4 | `elf` | 12 | `obzedat-ghost` | 1 |
| `acererak` | 1 | `elk` | 15 | `octopus` | 4 |
| `adult-blue-dracolich` | 1 | `ember` | 1 | `ogre` | 14 |
| `alyxian-aboleth` | 1 | `empyrean` | 1 | `ogre-zombie` | 2 |
| `alyxian-absolved` | 1 | `erinyes` | 3 | `oni` | 2 |
| `alyxian-callous` | 1 | `ettercap` | 2 | `ooze` | 25 |
| `alyxian-dispossessed` | 1 | `ettin` | 2 | `oracle-of-strixhaven` | 1 |
| `alyxian-tormented` | 1 | `flesh-golem` | 2 | `orc` | 11 |
| `androsphinx` | 2 | `flying-snake` | 3 | `orcus` | 1 |
| `angel` | 26 | `flying-sword` | 3 | `orinix` | 1 |
| `ankheg` | 3 | `fraz-urb-luu` | 1 | `orthon` | 1 |
| `ape` | 12 | `galazeth-prismari` | 1 | `otyugh` | 54 |
| `archaic` | 1 | `gargoyle` | 2 | `owl` | 7 |
| `archon-of-the-triumvirate` | 1 | `gem-greatwyrm` | 1 | `owlbear` | 34 |
| `armor` | 8 | `genie` | 3 | `pegasus` | 2 |
| `aspect-of-bahamut` | 1 | `geryon` | 1 | `peryton-monstrous` | 1 |
| `aspect-of-tiamat` | 1 | `ghost` | 17 | `phase-spider` | 2 |
| `astral-dreadnought` | 2 | `ghoul` | 14 | `phoenix` | 1 |
| `atropal` | 1 | `giant-ape` | 2 | `pirate-captain` | 1 |
| `aurelia` | 1 | `giant-cloud` | 8 | `pit-fiend` | 2 |
| `auril` | 3 | `giant-crab` | 4 | `pixie` | 7 |
| `awakened-shrub` | 2 | `giant-fire` | 6 | `planetar` | 2 |
| `awakened-tree` | 2 | `giant-fire-beetle` | 2 | `plesiosaurus` | 2 |
| `axe-beak` | 2 | `giant-frost` | 7 | `poisonous-snake-swarm` | 2 |
| `azer` | 3 | `giant-octopus` | 2 | `priest` | 28 |
| `baboon` | 3 | `giant-stone` | 7 | `pseudodragon` | 4 |
| `badger` | 4 | `giant-storm` | 5 | `purple-worm` | 11 |
| `bael` | 1 | `gibbering-mouther` | 4 | `quasit` | 5 |
| `bakunawa` | 1 | `githyanki` | 8 | `quipper` | 2 |
| `balhannoth` | 1 | `githyanki-supreme-commander` | 1 | `rakdos` | 1 |
| `balor` | 3 | `githzerai` | 6 | `rakshasa` | 4 |
| `bandit` | 45 | `githzerai-anarch` | 1 | `rat` | 14 |
| `baphomet` | 2 | `glabrezu` | 2 | `rat-swarm` | 5 |
| `barbed-devil` | 2 | `gnoll` | 13 | `raven-swarm` | 2 |
| `basilisk` | 3 | `gnome` | 11 | `reef-shark` | 8 |
| `bat` | 6 | `goat` | 6 | `refraction-of-ilvaash` | 1 |
| `bat-swarm` | 3 | `goblin` | 16 | `relentless-impaler` | 1 |
| `bear` | 13 | `golem` | 51 | `relentless-juggernaut` | 1 |
| `bearded-devil` | 2 | `gorgon` | 2 | `relentless-slasher` | 1 |
| `behir` | 3 | `graz-zt` | 1 | `remorhaz` | 2 |
| `beholder` | 17 | `greater-death-dragon` | 3 | `rezmir` | 1 |
| `bel` | 1 | `green-hag` | 3 | `rhinoceros` | 2 |
| `belashyrra` | 1 | `grell` | 5 | `riding-horse` | 11 |
| `beledros-witherbloom` | 1 | `grick` | 9 | `riverine` | 1 |
| `berserker` | 5 | `griffon` | 2 | `roc` | 4 |
| `big-cat` | 14 | `grimlock` | 2 | `roper` | 2 |
| `birdfolk` | 7 | `guard` | 238 | `rug-of-smothering` | 3 |
| `blink-dog` | 2 | `guardian-naga` | 2 | `rust-monster` | 2 |
| `boar` | 9 | `gynosphinx` | 3 | `sahuagin` | 11 |
| `bol-bara` | 1 | `hag` | 8 | `salamander` | 3 |
| `bone-devil` | 3 | `halaster` | 1 | `satyr` | 5 |
| `borborygmos` | 1 | `half-red-dragon-veteran` | 3 | `scorpion` | 8 |
| `borthak` | 1 | `harpy` | 4 | `scout` | 13 |
| `bugbear` | 4 | `hawk` | 28 | `sea-fury` | 1 |
| `bulette` | 2 | `hell-hound` | 3 | `sea-hag` | 2 |
| `bull-skeleton` | 3 | `hertilod` | 1 | `sea-horse` | 4 |
| `cambion` | 2 | `hezrou` | 2 | `sea-serpent` | 2 |
| `camel` | 2 | `hill-giant` | 20 | `shadrix-silverquill` | 1 |
| `cat` | 19 | `hippogriff` | 2 | `shambling-mound` | 12 |
| `centaur` | 3 | `hlam` | 1 | `shark` | 17 |
| `centipede` | 2 | `hobgoblin` | 10 | `shield-guardian` | 3 |
| `chain-devil` | 2 | `hollow-dragon` | 1 | `shrieker` | 2 |
| `chimera` | 2 | `homunculus` | 3 | `sibriex` | 2 |
| `chromatic-greatwyrm` | 1 | `horned-devil` | 2 | `skeleton` | 20 |
| `chuul` | 2 | `horse` | 2 | `skull-lord` | 7 |
| `claw` | 2 | `horse-skeleton` | 2 | `slaad` | 8 |
| `clay-golem` | 3 | `hutijin` | 1 | `snake` | 16 |
| `cloaker` | 3 | `hydra` | 3 | `solar` | 2 |
| `clockwork` | 18 | `hyena` | 7 | `spider` | 16 |
| `cockatrice` | 2 | `ice-devil` | 2 | `spined-devil` | 2 |
| `cosmic-horror` | 1 | `ice-mephit` | 3 | `spirit-naga` | 2 |
| `couatl` | 2 | `imp` | 4 | `sprite` | 6 |
| `crab` | 11 | `insect-swarm` | 15 | `star-spawn-emissary-greater` | 1 |
| `crocodile` | 9 | `invisible-stalker` | 4 | `star-spawn-emissary-lesser` | 12 |
| `cube` | 3 | `iron-golem` | 2 | `star-spawn-larva-mage` | 1 |
| `cultist` | 14 | `isperia` | 1 | `steam-mephit` | 3 |
| `cyclops` | 2 | `jabberwock` | 1 | `stirge` | 7 |
| `daemogoth-titan` | 1 | `jackal` | 2 | `stone-golem` | 4 |
| `darkmantle` | 3 | `jarad-vod-savo` | 1 | `storm-giant-quintessent` | 2 |
| `death-dog` | 2 | `jarlaxle` | 1 | `strahd` | 2 |
| `death-tyrant` | 1 | `juiblex` | 1 | `succubus` | 4 |
| `demilich` | 1 | `ki-rin` | 2 | `sul-khatesh` | 1 |
| `demogorgon` | 1 | `killer-whale` | 2 | `swarm-of-quippers` | 2 |
| `demon` | 56 | `kobold` | 13 | `tanazir-quandrix` | 1 |
| `deva` | 3 | `kostchtchie` | 1 | `tarrasque` | 3 |
| `devil` | 17 | `kraken` | 3 | `tarul-var` | 1 |
| `devkarin-lich` | 1 | `kraken-juvenile` | 2 | `thessalhydra` | 1 |
| `dinosaur` | 32 | `kuo-toa` | 3 | `thessalkraken` | 1 |
| `djinni` | 2 | `lady-illmarrow` | 1 | `thousand-teeth` | 1 |
| `doppelganger` | 4 | `lamia` | 2 | `tiamat` | 2 |
| `dragon-amethyst` | 3 | `lazav` | 1 | `titivilus` | 1 |
| `dragon-black` | 8 | `lemure` | 2 | `toad` | 32 |
| `dragon-blue` | 8 | `leviathan` | 1 | `treant` | 33 |
| `dragon-brass` | 8 | `lich` | 8 | `triceratops` | 2 |
| `dragon-bronze` | 8 | `lizard` | 8 | `troll` | 9 |
| `dragon-copper` | 8 | `lizardfolk` | 21 | `trostani` | 1 |
| `dragon-crystal` | 4 | `lord-of-blades` | 1 | `tyrannosaurus-rex` | 2 |
| `dragon-deep` | 3 | `lord-soth` | 1 | `umber-hulk` | 11 |
| `dragon-emerald` | 4 | `loup-garou` | 1 | `undying-councilor` | 1 |
| `dragon-gold` | 8 | `maegera` | 1 | `unicorn` | 4 |
| `dragon-green` | 9 | `mage` | 76 | `vampire` | 20 |
| `dragon-lunar` | 3 | `magma-mephit` | 2 | `vampiric-jade-statue` | 1 |
| `dragon-moonstone` | 3 | `magmin` | 2 | `velomachus-lorehold` | 1 |
| `dragon-red` | 10 | `mammoth` | 2 | `violet-fungus` | 2 |
| `dragon-sapphire` | 4 | `manticore` | 3 | `vrock` | 2 |
| `dragon-silver` | 8 | `marilith` | 2 | `warforged` | 6 |
| `dragon-solar` | 3 | `maw-of-sekolah` | 1 | `warlord` | 3 |
| `dragon-topaz` | 4 | `medusa` | 5 | `wasp` | 5 |
| `dragon-turtle` | 5 | `mephit` | 3 | `weasel` | 4 |
| `dragon-white` | 9 | `merfolk` | 14 | `werebear` | 3 |
| `dragonborn` | 16 | `merregon` | 2 | `wereboar` | 2 |
| `dretch` | 2 | `merrow` | 2 | `wererat` | 4 |
| `drider` | 2 | `metallic-greatwyrm` | 1 | `weretiger` | 2 |
| `drow` | 13 | `mimic` | 12 | `werewolf` | 2 |
| `drow-matron-mother` | 1 | `mind-flayer` | 14 | `wight` | 10 |
| `druid` | 9 | `minotaur` | 5 | `winged-kobold` | 1 |
| `dryad` | 21 | `modron` | 13 | `wisp` | 3 |
| `duergar` | 12 | `moloch` | 1 | `wolf` | 30 |
| `dullahan` | 1 | `molydeus` | 1 | `wraith` | 19 |
| `dust-mephit` | 2 | `mordakhesh` | 1 | `wyvern` | 22 |
| `dwarf` | 5 | `muiral` | 1 | `xorn` | 3 |
| `dyrrn` | 1 | `mule` | 4 | `yeenoghu` | 2 |
| `efreeti` | 3 | `mummy` | 5 | `yeti` | 3 |
| `elder-brain` | 9 | `myconid` | 22 | `ygorl` | 1 |
| `elder-brain-dragon` | 1 | `naga` | 1 | `yuan-ti` | 16 |
| `elder-tempest` | 1 | `nalfeshnee` | 2 | `yugoloth` | 15 |
| `elemental-air` | 11 | `night-hag` | 3 | `zaratan` | 1 |
| `elemental-earth` | 25 | `nightmare` | 3 | `zariel` | 1 |
| `elemental-fire` | 9 | `nightmare-beast` | 1 | `zegana` | 1 |
| `elemental-water` | 9 | `niv-mizzet` | 1 | `zombie` | 43 |
| `elephant` | 4 | `nothic` | 2 | `zuggtmoy` | 1 |
