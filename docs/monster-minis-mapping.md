# Miniaturas del bestiario 2014

El tablero busca el nombre en castellano o en inglés. Los nombres y las formas que ya tenían miniatura conservan su escultura. Para los demás, el generador busca primero palabras de la familia o del rol y después usa el tipo de criatura. El tamaño sale de la ficha. Si el PNG tiene otro tamaño, el tablero dibuja la escultura en vivo con la base que corresponde.

Para regenerar `monster-mini-aliases.js`, corré `node tools/build-mini-aliases.js`. Agregá `--report` para ver el conteo por modelo y corré `node tools/stamp-sw.js` para actualizar la caché.

## Cobertura

Las 2525 fichas tienen miniatura. 782 ya tenían escultura por nombre, 1328 se asignaron por regla y 415 por tipo. Los 1562 alias generados incluyen traducciones, ajustes de tamaño y nombres que llevan el tamaño entre paréntesis. Cada ficha cuenta una vez en la tabla.

## Excepciones

Ninguna ficha queda sin miniatura. Tres nombres se repiten con distintos tamaños. El nombre solo usa **Ki-rin (Enorme)**, **Morkoth (Grande)** o **Brain in a Jar (Pequeño)**. Para el otro tamaño, escribí **Ki-rin (Grande)**, **Morkoth (Mediano)** o **Brain in a Jar (Mediano)**.

## Fichas por modelo

| Modelo                      | Fichas | Modelo                        | Fichas | Modelo                        | Fichas |
| --------------------------- | -----: | ----------------------------- | -----: | ----------------------------- | -----: |
| `aboleth`                   |      4 | `elder-tempest`               |      1 | `nightmare-beast`             |      1 |
| `acererak`                  |      1 | `elemental-air`               |     15 | `niv-mizzet`                  |      1 |
| `adult-blue-dracolich`      |      1 | `elemental-earth`             |     30 | `nothic`                      |      2 |
| `alyxian-aboleth`           |      1 | `elemental-fire`              |     17 | `obzedat-ghost`               |      1 |
| `alyxian-absolved`          |      1 | `elemental-water`             |      9 | `octopus`                     |      9 |
| `alyxian-callous`           |      1 | `elephant`                    |      8 | `ogre`                        |     16 |
| `alyxian-dispossessed`      |      1 | `elf`                         |     12 | `ogre-zombie`                 |      2 |
| `alyxian-tormented`         |      1 | `elk`                         |     15 | `ooze`                        |     25 |
| `androsphinx`               |      2 | `ember`                       |      1 | `oracle-of-strixhaven`        |      1 |
| `angel`                     |     31 | `empyrean`                    |      1 | `orc`                         |     11 |
| `ape`                       |     17 | `ettin`                       |      2 | `orcus`                       |      1 |
| `archaic`                   |      1 | `flying-sword`                |      3 | `orinix`                      |      1 |
| `archon-of-the-triumvirate` |      1 | `fraz-urb-luu`                |      1 | `otyugh`                      |     63 |
| `armor`                     |      8 | `galazeth-prismari`           |      1 | `owl`                         |      7 |
| `aspect-of-bahamut`         |      1 | `gem-greatwyrm`               |      1 | `owlbear`                     |     40 |
| `aspect-of-tiamat`          |      1 | `genie`                       |      8 | `peryton-monstrous`           |      1 |
| `astral-dreadnought`        |      2 | `geryon`                      |      1 | `phase-spider`                |      2 |
| `atropal`                   |      1 | `ghost`                       |     17 | `phoenix`                     |      1 |
| `aurelia`                   |      1 | `ghoul`                       |     14 | `pixie`                       |     13 |
| `auril`                     |      3 | `giant-cloud`                 |      8 | `priest`                      |     28 |
| `bael`                      |      1 | `giant-fire`                  |      6 | `purple-worm`                 |     13 |
| `bakunawa`                  |      1 | `giant-frost`                 |      7 | `rakdos`                      |      1 |
| `balhannoth`                |      1 | `giant-stone`                 |      7 | `rakshasa`                    |      4 |
| `bandit`                    |     46 | `giant-storm`                 |      5 | `rat`                         |     26 |
| `baphomet`                  |      2 | `githyanki`                   |      8 | `rat-swarm`                   |      5 |
| `basilisk`                  |      5 | `githyanki-supreme-commander` |      1 | `raven-swarm`                 |      2 |
| `bat`                       |      6 | `githzerai`                   |      6 | `refraction-of-ilvaash`       |      1 |
| `bat-swarm`                 |      3 | `githzerai-anarch`            |      1 | `relentless-impaler`          |      1 |
| `bear`                      |     16 | `gnoll`                       |     13 | `relentless-juggernaut`       |      1 |
| `beholder`                  |     17 | `gnome`                       |     11 | `relentless-slasher`          |      1 |
| `bel`                       |      1 | `goat`                        |      6 | `rezmir`                      |      1 |
| `belashyrra`                |      1 | `goblin`                      |     16 | `riverine`                    |      1 |
| `beledros-witherbloom`      |      1 | `golem`                       |     65 | `roc`                         |      6 |
| `berserker`                 |      5 | `graz-zt`                     |      1 | `rust-monster`                |      2 |
| `big-cat`                   |     16 | `greater-death-dragon`        |      3 | `sahuagin`                    |     11 |
| `birdfolk`                  |      7 | `grell`                       |      5 | `satyr`                       |      5 |
| `boar`                      |     13 | `grick`                       |      9 | `scorpion`                    |      8 |
| `bol-bara`                  |      1 | `griffon`                     |      2 | `scout`                       |     13 |
| `borborygmos`               |      1 | `guard`                       |    240 | `sea-fury`                    |      1 |
| `borthak`                   |      1 | `gynosphinx`                  |      3 | `sea-serpent`                 |      2 |
| `bugbear`                   |      4 | `hag`                         |     16 | `shadrix-silverquill`         |      1 |
| `bull-skeleton`             |      3 | `halaster`                    |      1 | `shambling-mound`             |     12 |
| `cambion`                   |      2 | `harpy`                       |      4 | `shark`                       |     31 |
| `cat`                       |     19 | `hawk`                        |     28 | `sibriex`                     |      2 |
| `centaur`                   |      3 | `hertilod`                    |      1 | `skeleton`                    |     20 |
| `centipede`                 |      2 | `hill-giant`                  |     20 | `skull-lord`                  |      7 |
| `chimera`                   |      2 | `hippogriff`                  |      4 | `slaad`                       |      8 |
| `chromatic-greatwyrm`       |      1 | `hlam`                        |      1 | `snake`                       |     25 |
| `claw`                      |      2 | `hobgoblin`                   |     10 | `solar`                       |      2 |
| `clockwork`                 |     21 | `hollow-dragon`               |      1 | `spider`                      |     18 |
| `cosmic-horror`             |      1 | `horse`                       |     22 | `spined-devil`                |      2 |
| `couatl`                    |      2 | `horse-skeleton`              |      2 | `star-spawn-emissary-greater` |      1 |
| `crab`                      |     17 | `hutijin`                     |      1 | `star-spawn-emissary-lesser`  |     12 |
| `crocodile`                 |      9 | `hydra`                       |      3 | `star-spawn-larva-mage`       |      1 |
| `cube`                      |      3 | `hyena`                       |      7 | `stirge`                      |      7 |
| `cultist`                   |     14 | `imp`                         |      4 | `storm-giant-quintessent`     |      2 |
| `cyclops`                   |      2 | `insect-swarm`                |     15 | `strahd`                      |      2 |
| `daemogoth-titan`           |      1 | `isperia`                     |      1 | `sul-khatesh`                 |      1 |
| `death-tyrant`              |      1 | `jabberwock`                  |      1 | `tanazir-quandrix`            |      1 |
| `demilich`                  |      1 | `jarad-vod-savo`              |      1 | `tarrasque`                   |      3 |
| `demogorgon`                |      1 | `jarlaxle`                    |      1 | `tarul-var`                   |      1 |
| `demon`                     |     76 | `juiblex`                     |      1 | `thessalhydra`                |      1 |
| `devil`                     |     42 | `ki-rin`                      |      2 | `thessalkraken`               |      1 |
| `devkarin-lich`             |      1 | `kobold`                      |     13 | `thousand-teeth`              |      1 |
| `dinosaur`                  |     38 | `kostchtchie`                 |      1 | `tiamat`                      |      2 |
| `dragon-amethyst`           |      3 | `kraken`                      |      3 | `titivilus`                   |      1 |
| `dragon-black`              |      8 | `kraken-juvenile`             |      2 | `toad`                        |     32 |
| `dragon-blue`               |      8 | `kuo-toa`                     |      3 | `treant`                      |     37 |
| `dragon-brass`              |      8 | `lady-illmarrow`              |      1 | `troll`                       |      9 |
| `dragon-bronze`             |      8 | `lazav`                       |      1 | `trostani`                    |      1 |
| `dragon-copper`             |      8 | `leviathan`                   |      1 | `umber-hulk`                  |     16 |
| `dragon-crystal`            |      4 | `lich`                        |      8 | `undying-councilor`           |      1 |
| `dragon-deep`               |      3 | `lizard`                      |     11 | `unicorn`                     |      4 |
| `dragon-emerald`            |      4 | `lizardfolk`                  |     21 | `vampire`                     |     20 |
| `dragon-gold`               |      8 | `lord-of-blades`              |      1 | `vampiric-jade-statue`        |      1 |
| `dragon-green`              |      9 | `lord-soth`                   |      1 | `velomachus-lorehold`         |      1 |
| `dragon-lunar`              |      3 | `loup-garou`                  |      1 | `warforged`                   |      6 |
| `dragon-moonstone`          |      3 | `maegera`                     |      1 | `warlord`                     |      3 |
| `dragon-red`                |     10 | `mage`                        |     76 | `wasp`                        |      7 |
| `dragon-sapphire`           |      4 | `manticore`                   |      3 | `wight`                       |     10 |
| `dragon-silver`             |      8 | `maw-of-sekolah`              |      1 | `winged-kobold`               |      1 |
| `dragon-solar`              |      3 | `medusa`                      |      5 | `wisp`                        |      3 |
| `dragon-topaz`              |      4 | `mephit`                      |     13 | `wolf`                        |     41 |
| `dragon-turtle`             |      5 | `merfolk`                     |     16 | `wraith`                      |     19 |
| `dragon-white`              |      9 | `merregon`                    |      2 | `wyvern`                      |     26 |
| `dragonborn`                |     19 | `metallic-greatwyrm`          |      1 | `yeenoghu`                    |      2 |
| `drider`                    |      2 | `mimic`                       |     15 | `yeti`                        |      3 |
| `drow`                      |     13 | `mind-flayer`                 |     14 | `ygorl`                       |      1 |
| `drow-matron-mother`        |      1 | `minotaur`                    |      5 | `yuan-ti`                     |     16 |
| `druid`                     |      9 | `modron`                      |     13 | `yugoloth`                    |     15 |
| `dryad`                     |     21 | `moloch`                      |      1 | `zaratan`                     |      1 |
| `duergar`                   |     12 | `molydeus`                    |      1 | `zariel`                      |      1 |
| `dullahan`                  |      1 | `mordakhesh`                  |      1 | `zegana`                      |      1 |
| `dwarf`                     |      5 | `muiral`                      |      1 | `zombie`                      |     43 |
| `dyrrn`                     |      1 | `mummy`                       |      5 | `zuggtmoy`                    |      1 |
| `elder-brain`               |      9 | `myconid`                     |     26 |                               |        |
| `elder-brain-dragon`        |      1 | `naga`                        |      5 |                               |        |
