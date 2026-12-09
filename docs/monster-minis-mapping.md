# Miniaturas del bestiario 2014

El tablero busca el nombre en castellano o en inglés. Los nombres y las formas que ya tenían miniatura conservan su escultura. Para los demás, el generador busca primero palabras de la familia o del rol y después usa el tipo de criatura. El tamaño sale de la ficha. Si el PNG tiene otro tamaño, el tablero dibuja la escultura en vivo con la base que corresponde.

Para regenerar `monster-mini-aliases.js`, corré `node tools/build-mini-aliases.js`. Agregá `--report` para ver el conteo por modelo y corré `node tools/stamp-sw.js` para actualizar la caché.

## Cobertura

Las 2525 fichas tienen miniatura. 1056 ya tenían escultura por nombre, 1062 se asignaron por regla y 407 por tipo. Los 1375 alias generados incluyen traducciones, ajustes de tamaño y nombres que llevan el tamaño entre paréntesis. Cada ficha cuenta una vez en la tabla.

## Esculturas del SRD

Las criaturas del SRD 5.1 que usaban un modelo de familia tienen escultura propia: 97 modelos en `monster-miniatures-srd-1.js` a `monster-miniatures-srd-11.js` (demonios, diablos, elementales, monstruosidades, constructos, bestias, criaturas marinas, plantas, feéricos, celestiales y las formas híbridas de los licántropos). Algunos modelos sirven a varias fichas con su propio tamaño, por ejemplo los caballos, los tiburones, el tejón y la comadreja gigantes. La migración `040_srd_miniatures.sql` los agrega a la lista de modelos permitidos del tablero.

## Excepciones

Ninguna ficha queda sin miniatura. Tres nombres se repiten con distintos tamaños. El nombre solo usa **Ki-rin (Enorme)**, **Morkoth (Grande)** o **Brain in a Jar (Pequeño)**. Para el otro tamaño, escribí **Ki-rin (Grande)**, **Morkoth (Mediano)** o **Brain in a Jar (Mediano)**.

## Fichas por modelo

| Modelo | Fichas | Modelo | Fichas | Modelo | Fichas |
| --- | ---: | --- | ---: | --- | ---: |
| `aboleth` | 4 | `elk` | 15 | `octopus` | 4 |
| `acererak` | 1 | `ember` | 1 | `ogre` | 14 |
| `adult-blue-dracolich` | 1 | `empyrean` | 1 | `ogre-zombie` | 2 |
| `alyxian-aboleth` | 1 | `erinyes` | 3 | `oni` | 2 |
| `alyxian-absolved` | 1 | `ettercap` | 2 | `ooze` | 25 |
| `alyxian-callous` | 1 | `ettin` | 2 | `oracle-of-strixhaven` | 1 |
| `alyxian-dispossessed` | 1 | `flesh-golem` | 2 | `orc` | 11 |
| `alyxian-tormented` | 1 | `flying-snake` | 3 | `orcus` | 1 |
| `androsphinx` | 2 | `flying-sword` | 3 | `orinix` | 1 |
| `angel` | 26 | `fraz-urb-luu` | 1 | `orthon` | 1 |
| `ankheg` | 3 | `galazeth-prismari` | 1 | `otyugh` | 57 |
| `ape` | 12 | `gargoyle` | 2 | `owl` | 7 |
| `archaic` | 1 | `gem-greatwyrm` | 1 | `owlbear` | 34 |
| `archon-of-the-triumvirate` | 1 | `genie` | 3 | `pegasus` | 2 |
| `armor` | 8 | `geryon` | 1 | `peryton-monstrous` | 1 |
| `aspect-of-bahamut` | 1 | `ghost` | 17 | `phase-spider` | 2 |
| `aspect-of-tiamat` | 1 | `ghoul` | 14 | `phoenix` | 1 |
| `astral-dreadnought` | 2 | `giant-ape` | 2 | `pit-fiend` | 2 |
| `atropal` | 1 | `giant-cloud` | 8 | `pixie` | 7 |
| `aurelia` | 1 | `giant-crab` | 4 | `planetar` | 2 |
| `auril` | 3 | `giant-fire` | 6 | `plesiosaurus` | 2 |
| `awakened-shrub` | 2 | `giant-fire-beetle` | 2 | `poisonous-snake-swarm` | 2 |
| `awakened-tree` | 2 | `giant-frost` | 7 | `priest` | 28 |
| `axe-beak` | 2 | `giant-octopus` | 2 | `pseudodragon` | 4 |
| `azer` | 3 | `giant-stone` | 7 | `purple-worm` | 11 |
| `baboon` | 3 | `giant-storm` | 5 | `quasit` | 5 |
| `badger` | 4 | `gibbering-mouther` | 4 | `quipper` | 2 |
| `bael` | 1 | `githyanki` | 8 | `rakdos` | 1 |
| `bakunawa` | 1 | `githyanki-supreme-commander` | 1 | `rakshasa` | 4 |
| `balhannoth` | 1 | `githzerai` | 6 | `rat` | 14 |
| `balor` | 3 | `githzerai-anarch` | 1 | `rat-swarm` | 5 |
| `bandit` | 46 | `glabrezu` | 2 | `raven-swarm` | 2 |
| `baphomet` | 2 | `gnoll` | 13 | `reef-shark` | 8 |
| `barbed-devil` | 2 | `gnome` | 11 | `refraction-of-ilvaash` | 1 |
| `basilisk` | 3 | `goat` | 6 | `relentless-impaler` | 1 |
| `bat` | 6 | `goblin` | 16 | `relentless-juggernaut` | 1 |
| `bat-swarm` | 3 | `golem` | 51 | `relentless-slasher` | 1 |
| `bear` | 13 | `gorgon` | 2 | `remorhaz` | 2 |
| `bearded-devil` | 2 | `graz-zt` | 1 | `rezmir` | 1 |
| `behir` | 3 | `greater-death-dragon` | 3 | `rhinoceros` | 2 |
| `beholder` | 17 | `green-hag` | 3 | `riding-horse` | 11 |
| `bel` | 1 | `grell` | 5 | `riverine` | 1 |
| `belashyrra` | 1 | `grick` | 9 | `roc` | 4 |
| `beledros-witherbloom` | 1 | `griffon` | 2 | `roper` | 2 |
| `berserker` | 5 | `grimlock` | 2 | `rug-of-smothering` | 3 |
| `big-cat` | 14 | `guard` | 238 | `rust-monster` | 2 |
| `birdfolk` | 7 | `guardian-naga` | 2 | `sahuagin` | 11 |
| `blink-dog` | 2 | `gynosphinx` | 3 | `salamander` | 3 |
| `boar` | 9 | `hag` | 8 | `satyr` | 5 |
| `bol-bara` | 1 | `halaster` | 1 | `scorpion` | 8 |
| `bone-devil` | 3 | `half-red-dragon-veteran` | 3 | `scout` | 13 |
| `borborygmos` | 1 | `harpy` | 4 | `sea-fury` | 1 |
| `borthak` | 1 | `hawk` | 28 | `sea-hag` | 2 |
| `bugbear` | 4 | `hell-hound` | 3 | `sea-horse` | 4 |
| `bulette` | 2 | `hertilod` | 1 | `sea-serpent` | 2 |
| `bull-skeleton` | 3 | `hezrou` | 2 | `shadrix-silverquill` | 1 |
| `cambion` | 2 | `hill-giant` | 20 | `shambling-mound` | 12 |
| `camel` | 2 | `hippogriff` | 2 | `shark` | 17 |
| `cat` | 19 | `hlam` | 1 | `shield-guardian` | 3 |
| `centaur` | 3 | `hobgoblin` | 10 | `shrieker` | 2 |
| `centipede` | 2 | `hollow-dragon` | 1 | `sibriex` | 2 |
| `chain-devil` | 2 | `homunculus` | 3 | `skeleton` | 20 |
| `chimera` | 2 | `horned-devil` | 2 | `skull-lord` | 7 |
| `chromatic-greatwyrm` | 1 | `horse` | 2 | `slaad` | 8 |
| `chuul` | 2 | `horse-skeleton` | 2 | `snake` | 16 |
| `claw` | 2 | `hutijin` | 1 | `solar` | 2 |
| `clay-golem` | 3 | `hydra` | 3 | `spider` | 16 |
| `clockwork` | 18 | `hyena` | 7 | `spined-devil` | 2 |
| `cockatrice` | 2 | `ice-devil` | 2 | `spirit-naga` | 2 |
| `cosmic-horror` | 1 | `ice-mephit` | 3 | `sprite` | 6 |
| `couatl` | 2 | `imp` | 4 | `star-spawn-emissary-greater` | 1 |
| `crab` | 11 | `insect-swarm` | 15 | `star-spawn-emissary-lesser` | 12 |
| `crocodile` | 9 | `invisible-stalker` | 4 | `star-spawn-larva-mage` | 1 |
| `cube` | 3 | `iron-golem` | 2 | `steam-mephit` | 3 |
| `cultist` | 14 | `isperia` | 1 | `stirge` | 7 |
| `cyclops` | 2 | `jabberwock` | 1 | `stone-golem` | 4 |
| `daemogoth-titan` | 1 | `jackal` | 2 | `storm-giant-quintessent` | 2 |
| `darkmantle` | 3 | `jarad-vod-savo` | 1 | `strahd` | 2 |
| `death-dog` | 2 | `jarlaxle` | 1 | `succubus` | 4 |
| `death-tyrant` | 1 | `juiblex` | 1 | `sul-khatesh` | 1 |
| `demilich` | 1 | `ki-rin` | 2 | `swarm-of-quippers` | 2 |
| `demogorgon` | 1 | `killer-whale` | 2 | `tanazir-quandrix` | 1 |
| `demon` | 56 | `kobold` | 13 | `tarrasque` | 3 |
| `deva` | 3 | `kostchtchie` | 1 | `tarul-var` | 1 |
| `devil` | 17 | `kraken` | 3 | `thessalhydra` | 1 |
| `devkarin-lich` | 1 | `kraken-juvenile` | 2 | `thessalkraken` | 1 |
| `dinosaur` | 32 | `kuo-toa` | 3 | `thousand-teeth` | 1 |
| `djinni` | 2 | `lady-illmarrow` | 1 | `tiamat` | 2 |
| `doppelganger` | 4 | `lamia` | 2 | `titivilus` | 1 |
| `dragon-amethyst` | 3 | `lazav` | 1 | `toad` | 32 |
| `dragon-black` | 8 | `lemure` | 2 | `treant` | 33 |
| `dragon-blue` | 8 | `leviathan` | 1 | `triceratops` | 2 |
| `dragon-brass` | 8 | `lich` | 8 | `troll` | 9 |
| `dragon-bronze` | 8 | `lizard` | 8 | `trostani` | 1 |
| `dragon-copper` | 8 | `lizardfolk` | 21 | `tyrannosaurus-rex` | 2 |
| `dragon-crystal` | 4 | `lord-of-blades` | 1 | `umber-hulk` | 11 |
| `dragon-deep` | 3 | `lord-soth` | 1 | `undying-councilor` | 1 |
| `dragon-emerald` | 4 | `loup-garou` | 1 | `unicorn` | 4 |
| `dragon-gold` | 8 | `maegera` | 1 | `vampire` | 20 |
| `dragon-green` | 9 | `mage` | 76 | `vampiric-jade-statue` | 1 |
| `dragon-lunar` | 3 | `magma-mephit` | 2 | `velomachus-lorehold` | 1 |
| `dragon-moonstone` | 3 | `magmin` | 2 | `violet-fungus` | 2 |
| `dragon-red` | 10 | `mammoth` | 2 | `vrock` | 2 |
| `dragon-sapphire` | 4 | `manticore` | 3 | `warforged` | 6 |
| `dragon-silver` | 8 | `marilith` | 2 | `warlord` | 3 |
| `dragon-solar` | 3 | `maw-of-sekolah` | 1 | `wasp` | 5 |
| `dragon-topaz` | 4 | `medusa` | 5 | `weasel` | 4 |
| `dragon-turtle` | 5 | `mephit` | 3 | `werebear` | 3 |
| `dragon-white` | 9 | `merfolk` | 14 | `wereboar` | 2 |
| `dragonborn` | 16 | `merregon` | 2 | `wererat` | 4 |
| `dretch` | 2 | `merrow` | 2 | `weretiger` | 2 |
| `drider` | 2 | `metallic-greatwyrm` | 1 | `werewolf` | 2 |
| `drow` | 13 | `mimic` | 12 | `wight` | 10 |
| `drow-matron-mother` | 1 | `mind-flayer` | 14 | `winged-kobold` | 1 |
| `druid` | 9 | `minotaur` | 5 | `wisp` | 3 |
| `dryad` | 21 | `modron` | 13 | `wolf` | 30 |
| `duergar` | 12 | `moloch` | 1 | `wraith` | 19 |
| `dullahan` | 1 | `molydeus` | 1 | `wyvern` | 22 |
| `dust-mephit` | 2 | `mordakhesh` | 1 | `xorn` | 3 |
| `dwarf` | 5 | `muiral` | 1 | `yeenoghu` | 2 |
| `dyrrn` | 1 | `mule` | 4 | `yeti` | 3 |
| `efreeti` | 3 | `mummy` | 5 | `ygorl` | 1 |
| `elder-brain` | 9 | `myconid` | 22 | `yuan-ti` | 16 |
| `elder-brain-dragon` | 1 | `naga` | 1 | `yugoloth` | 15 |
| `elder-tempest` | 1 | `nalfeshnee` | 2 | `zaratan` | 1 |
| `elemental-air` | 11 | `night-hag` | 3 | `zariel` | 1 |
| `elemental-earth` | 25 | `nightmare` | 3 | `zegana` | 1 |
| `elemental-fire` | 9 | `nightmare-beast` | 1 | `zombie` | 43 |
| `elemental-water` | 9 | `niv-mizzet` | 1 | `zuggtmoy` | 1 |
| `elephant` | 4 | `nothic` | 2 |  |  |
| `elf` | 12 | `obzedat-ghost` | 1 |  |  |
