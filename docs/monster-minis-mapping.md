# Miniaturas del bestiario 2014

El tablero busca el nombre en castellano o en inglés. Los nombres y las formas que ya tenían miniatura conservan su escultura. Para los demás, el generador busca primero palabras de la familia o del rol y después usa el tipo de criatura. El tamaño sale de la ficha. Si el PNG tiene otro tamaño, el tablero dibuja la escultura en vivo con la base que corresponde.

Para regenerar `monster-mini-aliases.js`, corré `node tools/build-mini-aliases.js`. Agregá `--report` para ver el conteo por modelo y corré `node tools/stamp-sw.js` para actualizar la caché.

## Cobertura

Las 2525 fichas tienen miniatura. 1129 ya tenían escultura por nombre, 989 se asignaron por regla y 407 por tipo. Los 1327 alias generados incluyen traducciones, ajustes de tamaño y nombres que llevan el tamaño entre paréntesis. Cada ficha cuenta una vez en la tabla.

## Esculturas del SRD

Las criaturas del SRD 5.1 que usaban un modelo de familia tienen escultura propia: 98 modelos en `monster-miniatures-srd-1.js` a `monster-miniatures-srd-12.js` (demonios, diablos, elementales, monstruosidades, constructos, bestias, criaturas marinas, plantas, feéricos, celestiales y las formas híbridas de los licántropos). Algunos modelos sirven a varias fichas con su propio tamaño, por ejemplo los caballos, los tiburones, el tejón y la comadreja gigantes. La migración `040_srd_miniatures.sql` los agrega a la lista de modelos permitidos del tablero; `042_cloaker_miniature.sql` suma el Mantoscuro (Cloaker).

## Manual de Monstruos

Criaturas del Manual de Monstruos fuera del SRD con escultura propia, en `monster-miniatures-mm-1.js` en adelante: demonios (barlgura, chasme, goristro, manes, demonio de las sombras, yochlol), yugoloths, fomoriano y calavera llameante, los slaads, los modrons y el espantapájaros, plantas (espora de gas, plagas, micónidos, siervo espora quaggoth), elementales (extraño del agua, galeb duhr, marid, dao, serpiente de fuego, mefits de barro y de humo) y monstruosidades (bestia desplazadora, carroñero reptante, horror ganchudo, yeti abominable, perforador, peritón). La migración `043_mm_miniatures.sql` los agrega a la lista de modelos permitidos.

## Piratas y aliados

Ocho figuras para campañas en barco, en `monster-miniatures-pirates-1.js` a `monster-miniatures-pirates-3.js`: Bucanero (`pirate-raider`), Espía pirata (`pirate-spy`), Oficial corsario (`pirate-officer`), Capitana Vex (`pirate-captain`), Navegante de tormenta (`storm-mage`), Trol de río (`river-troll`, Grande) y dos aliadas, Dama Isolde (`npc-elena`) y Capitana Mira (`npc-mira`). No son fichas del bestiario: se eligen en «Apariencia» de una ficha del tablero o se asignan solas cuando la ficha se llama como uno de sus alias (por ejemplo «Capitana Vex» o «Rompequillas»). Para las estadísticas, usá un bloque del SRD como Bandido, Espía, Veterano, Mago, Capitán bandido o Trol. También entran en `040_srd_miniatures.sql`. Los objetos del barco (cofre sellado, cadena del río y tablón de abordaje) están en `board-pixel-props-08.js`.

## Excepciones

Ninguna ficha queda sin miniatura. Tres nombres se repiten con distintos tamaños. El nombre solo usa **Ki-rin (Enorme)**, **Morkoth (Grande)** o **Brain in a Jar (Pequeño)**. Para el otro tamaño, escribí **Ki-rin (Grande)**, **Morkoth (Mediano)** o **Brain in a Jar (Mediano)**.

## Fichas por modelo

| Modelo | Fichas | Modelo | Fichas | Modelo | Fichas |
| --- | ---: | --- | ---: | --- | ---: |
| `aboleth` | 4 | `erinyes` | 3 | `ogre` | 14 |
| `abominable-yeti` | 1 | `ettercap` | 2 | `ogre-zombie` | 2 |
| `acererak` | 1 | `ettin` | 2 | `oni` | 2 |
| `adult-blue-dracolich` | 1 | `fire-snake` | 1 | `ooze` | 25 |
| `alyxian-aboleth` | 1 | `flameskull` | 2 | `oracle-of-strixhaven` | 1 |
| `alyxian-absolved` | 1 | `flesh-golem` | 2 | `orc` | 11 |
| `alyxian-callous` | 1 | `flying-snake` | 3 | `orcus` | 1 |
| `alyxian-dispossessed` | 1 | `flying-sword` | 3 | `orinix` | 1 |
| `alyxian-tormented` | 1 | `fomorian` | 1 | `orthon` | 1 |
| `androsphinx` | 2 | `fraz-urb-luu` | 1 | `otyugh` | 53 |
| `angel` | 26 | `galazeth-prismari` | 1 | `owl` | 7 |
| `ankheg` | 3 | `galeb-duhr` | 3 | `owlbear` | 34 |
| `ape` | 12 | `gargoyle` | 2 | `pegasus` | 2 |
| `arcanaloth` | 2 | `gas-spore` | 1 | `pentadrone` | 2 |
| `archaic` | 1 | `gem-greatwyrm` | 1 | `peryton` | 1 |
| `archon-of-the-triumvirate` | 1 | `genie` | 1 | `peryton-monstrous` | 1 |
| `armor` | 8 | `geryon` | 1 | `phase-spider` | 2 |
| `aspect-of-bahamut` | 1 | `ghost` | 17 | `phoenix` | 1 |
| `aspect-of-tiamat` | 1 | `ghoul` | 14 | `piercer` | 1 |
| `astral-dreadnought` | 2 | `giant-ape` | 2 | `pirate-captain` | 1 |
| `atropal` | 1 | `giant-cloud` | 8 | `pit-fiend` | 2 |
| `aurelia` | 1 | `giant-crab` | 4 | `pixie` | 7 |
| `auril` | 3 | `giant-fire` | 6 | `planetar` | 2 |
| `awakened-shrub` | 2 | `giant-fire-beetle` | 2 | `plesiosaurus` | 2 |
| `awakened-tree` | 2 | `giant-frost` | 7 | `poisonous-snake-swarm` | 2 |
| `axe-beak` | 2 | `giant-octopus` | 2 | `priest` | 28 |
| `azer` | 3 | `giant-stone` | 7 | `pseudodragon` | 4 |
| `baboon` | 3 | `giant-storm` | 5 | `purple-worm` | 11 |
| `badger` | 4 | `gibbering-mouther` | 4 | `quadrone` | 2 |
| `bael` | 1 | `githyanki` | 8 | `quaggoth-spore-servant` | 1 |
| `bakunawa` | 1 | `githyanki-supreme-commander` | 1 | `quasit` | 5 |
| `balhannoth` | 1 | `githzerai` | 6 | `quipper` | 2 |
| `balor` | 3 | `githzerai-anarch` | 1 | `rakdos` | 1 |
| `bandit` | 45 | `glabrezu` | 2 | `rakshasa` | 4 |
| `baphomet` | 2 | `gnoll` | 13 | `rat` | 14 |
| `barbed-devil` | 2 | `gnome` | 11 | `rat-swarm` | 5 |
| `barlgura` | 2 | `goat` | 6 | `raven-swarm` | 2 |
| `basilisk` | 3 | `goblin` | 16 | `red-slaad` | 1 |
| `bat` | 6 | `golem` | 51 | `reef-shark` | 8 |
| `bat-swarm` | 3 | `gorgon` | 2 | `refraction-of-ilvaash` | 1 |
| `bear` | 13 | `goristro` | 1 | `relentless-impaler` | 1 |
| `bearded-devil` | 2 | `gray-slaad` | 2 | `relentless-juggernaut` | 1 |
| `behir` | 3 | `graz-zt` | 1 | `relentless-slasher` | 1 |
| `beholder` | 17 | `greater-death-dragon` | 3 | `remorhaz` | 2 |
| `bel` | 1 | `green-hag` | 3 | `rezmir` | 1 |
| `belashyrra` | 1 | `green-slaad` | 1 | `rhinoceros` | 2 |
| `beledros-witherbloom` | 1 | `grell` | 5 | `riding-horse` | 11 |
| `berserker` | 5 | `grick` | 9 | `riverine` | 1 |
| `big-cat` | 13 | `griffon` | 2 | `roc` | 3 |
| `birdfolk` | 7 | `grimlock` | 2 | `roper` | 2 |
| `blink-dog` | 2 | `guard` | 238 | `rug-of-smothering` | 3 |
| `blue-slaad` | 1 | `guardian-naga` | 2 | `rust-monster` | 2 |
| `boar` | 9 | `gynosphinx` | 3 | `sahuagin` | 11 |
| `bol-bara` | 1 | `hag` | 8 | `salamander` | 3 |
| `bone-devil` | 3 | `halaster` | 1 | `satyr` | 5 |
| `borborygmos` | 1 | `half-red-dragon-veteran` | 3 | `scarecrow` | 1 |
| `borthak` | 1 | `harpy` | 4 | `scorpion` | 8 |
| `bugbear` | 4 | `hawk` | 28 | `scout` | 13 |
| `bulette` | 2 | `hell-hound` | 3 | `sea-fury` | 1 |
| `bull-skeleton` | 3 | `hertilod` | 1 | `sea-hag` | 2 |
| `cambion` | 2 | `hezrou` | 2 | `sea-horse` | 4 |
| `camel` | 2 | `hill-giant` | 19 | `sea-serpent` | 2 |
| `carrion-crawler` | 2 | `hippogriff` | 2 | `shadow-demon` | 2 |
| `cat` | 19 | `hlam` | 1 | `shadrix-silverquill` | 1 |
| `centaur` | 3 | `hobgoblin` | 10 | `shambling-mound` | 10 |
| `centipede` | 2 | `hollow-dragon` | 1 | `shark` | 17 |
| `chain-devil` | 2 | `homunculus` | 3 | `shield-guardian` | 3 |
| `chasme` | 2 | `hook-horror` | 2 | `shrieker` | 2 |
| `chimera` | 2 | `horned-devil` | 2 | `sibriex` | 2 |
| `chromatic-greatwyrm` | 1 | `horse` | 2 | `skeleton` | 20 |
| `chuul` | 2 | `horse-skeleton` | 2 | `skull-lord` | 5 |
| `claw` | 2 | `hutijin` | 1 | `slaad-tadpole` | 2 |
| `clay-golem` | 3 | `hydra` | 3 | `smoke-mephit` | 2 |
| `cloaker` | 3 | `hyena` | 7 | `snake` | 16 |
| `clockwork` | 18 | `ice-devil` | 2 | `solar` | 2 |
| `cockatrice` | 2 | `ice-mephit` | 3 | `spider` | 16 |
| `cosmic-horror` | 1 | `imp` | 4 | `spined-devil` | 2 |
| `couatl` | 2 | `insect-swarm` | 15 | `spirit-naga` | 2 |
| `crab` | 11 | `invisible-stalker` | 4 | `sprite` | 6 |
| `crocodile` | 9 | `iron-golem` | 2 | `star-spawn-emissary-greater` | 1 |
| `cube` | 3 | `isperia` | 1 | `star-spawn-emissary-lesser` | 12 |
| `cultist` | 14 | `jabberwock` | 1 | `star-spawn-larva-mage` | 1 |
| `cyclops` | 2 | `jackal` | 2 | `steam-mephit` | 3 |
| `daemogoth-titan` | 1 | `jarad-vod-savo` | 1 | `stirge` | 7 |
| `dao` | 1 | `jarlaxle` | 1 | `stone-golem` | 4 |
| `darkmantle` | 3 | `juiblex` | 1 | `storm-giant-quintessent` | 2 |
| `death-dog` | 2 | `ki-rin` | 2 | `strahd` | 2 |
| `death-slaad` | 1 | `killer-whale` | 2 | `succubus` | 4 |
| `death-tyrant` | 1 | `kobold` | 13 | `sul-khatesh` | 1 |
| `demilich` | 1 | `kostchtchie` | 1 | `swarm-of-quippers` | 2 |
| `demogorgon` | 1 | `kraken` | 3 | `tanazir-quandrix` | 1 |
| `demon` | 47 | `kraken-juvenile` | 2 | `tarrasque` | 3 |
| `deva` | 3 | `kuo-toa` | 3 | `tarul-var` | 1 |
| `devil` | 17 | `lady-illmarrow` | 1 | `thessalhydra` | 1 |
| `devkarin-lich` | 1 | `lamia` | 2 | `thessalkraken` | 1 |
| `dinosaur` | 32 | `lazav` | 1 | `thousand-teeth` | 1 |
| `displacer-beast` | 1 | `lemure` | 2 | `tiamat` | 2 |
| `djinni` | 2 | `leviathan` | 1 | `titivilus` | 1 |
| `doppelganger` | 4 | `lich` | 8 | `toad` | 32 |
| `dragon-amethyst` | 3 | `lizard` | 8 | `treant` | 28 |
| `dragon-black` | 8 | `lizardfolk` | 21 | `triceratops` | 2 |
| `dragon-blue` | 8 | `lord-of-blades` | 1 | `tridrone` | 1 |
| `dragon-brass` | 8 | `lord-soth` | 1 | `troll` | 9 |
| `dragon-bronze` | 8 | `loup-garou` | 1 | `trostani` | 1 |
| `dragon-copper` | 8 | `maegera` | 1 | `twig-blight` | 2 |
| `dragon-crystal` | 4 | `mage` | 76 | `tyrannosaurus-rex` | 2 |
| `dragon-deep` | 3 | `magma-mephit` | 2 | `ultroloth` | 1 |
| `dragon-emerald` | 4 | `magmin` | 2 | `umber-hulk` | 7 |
| `dragon-gold` | 8 | `mammoth` | 2 | `undying-councilor` | 1 |
| `dragon-green` | 9 | `manes` | 1 | `unicorn` | 4 |
| `dragon-lunar` | 3 | `manticore` | 3 | `vampire` | 20 |
| `dragon-moonstone` | 3 | `marid` | 1 | `vampiric-jade-statue` | 1 |
| `dragon-red` | 10 | `marilith` | 2 | `velomachus-lorehold` | 1 |
| `dragon-sapphire` | 4 | `maw-of-sekolah` | 1 | `vine-blight` | 2 |
| `dragon-silver` | 8 | `medusa` | 5 | `violet-fungus` | 2 |
| `dragon-solar` | 3 | `merfolk` | 14 | `vrock` | 2 |
| `dragon-topaz` | 4 | `merregon` | 2 | `warforged` | 6 |
| `dragon-turtle` | 5 | `merrow` | 2 | `warlord` | 3 |
| `dragon-white` | 9 | `metallic-greatwyrm` | 1 | `wasp` | 5 |
| `dragonborn` | 16 | `mezzoloth` | 1 | `water-weird` | 2 |
| `dretch` | 2 | `mimic` | 12 | `weasel` | 4 |
| `drider` | 2 | `mind-flayer` | 14 | `werebear` | 3 |
| `drow` | 13 | `minotaur` | 5 | `wereboar` | 2 |
| `drow-matron-mother` | 1 | `modron` | 4 | `wererat` | 4 |
| `druid` | 9 | `moloch` | 1 | `weretiger` | 2 |
| `dryad` | 21 | `molydeus` | 1 | `werewolf` | 2 |
| `duergar` | 12 | `monodrone` | 2 | `wight` | 10 |
| `dullahan` | 1 | `mordakhesh` | 1 | `winged-kobold` | 1 |
| `duodrone` | 2 | `mud-mephit` | 1 | `wisp` | 3 |
| `dust-mephit` | 2 | `muiral` | 1 | `wolf` | 30 |
| `dwarf` | 5 | `mule` | 4 | `wraith` | 19 |
| `dyrrn` | 1 | `mummy` | 5 | `wyvern` | 22 |
| `efreeti` | 3 | `myconid` | 14 | `xorn` | 3 |
| `elder-brain` | 9 | `myconid-sprout` | 6 | `yeenoghu` | 2 |
| `elder-brain-dragon` | 1 | `naga` | 1 | `yeti` | 2 |
| `elder-tempest` | 1 | `nalfeshnee` | 2 | `ygorl` | 1 |
| `elemental-air` | 11 | `needle-blight` | 2 | `yochlol` | 1 |
| `elemental-earth` | 22 | `night-hag` | 3 | `yuan-ti` | 16 |
| `elemental-fire` | 8 | `nightmare` | 3 | `yugoloth` | 9 |
| `elemental-water` | 7 | `nightmare-beast` | 1 | `zaratan` | 1 |
| `elephant` | 4 | `niv-mizzet` | 1 | `zariel` | 1 |
| `elf` | 12 | `nothic` | 2 | `zegana` | 1 |
| `elk` | 15 | `nycaloth` | 2 | `zombie` | 43 |
| `ember` | 1 | `obzedat-ghost` | 1 | `zuggtmoy` | 1 |
| `empyrean` | 1 | `octopus` | 4 |  |  |
