# Miniaturas del bestiario 2014

El tablero busca el nombre en castellano o en inglés. Los nombres y las formas que ya tenían miniatura conservan su escultura. Para los demás, el generador busca primero palabras de la familia o del rol y después usa el tipo de criatura. El tamaño sale de la ficha. Si el PNG tiene otro tamaño, el tablero dibuja la escultura en vivo con la base que corresponde.

Para regenerar `monster-mini-aliases.js`, corré `node tools/build-mini-aliases.js`. Agregá `--report` para ver el conteo por modelo y corré `node tools/stamp-sw.js` para actualizar la caché.

## Cobertura

Las 2525 fichas tienen miniatura. 795 ya tenían escultura por nombre, 1315 se asignaron por regla y 415 por tipo. Los 1550 alias generados incluyen traducciones, ajustes de tamaño y nombres que llevan el tamaño entre paréntesis. Cada ficha cuenta una vez en la tabla.

## Excepciones

Ninguna ficha queda sin miniatura. Tres nombres se repiten con distintos tamaños. El nombre solo usa **Ki-rin (Enorme)**, **Morkoth (Grande)** o **Brain in a Jar (Pequeño)**. Para el otro tamaño, escribí **Ki-rin (Grande)**, **Morkoth (Mediano)** o **Brain in a Jar (Mediano)**.

## Fichas por modelo

| Modelo                      | Fichas | Modelo                        | Fichas | Modelo                        | Fichas |
| --------------------------- | -----: | ----------------------------- | -----: | ----------------------------- | -----: |
| `aboleth`                   |      4 | `elder-tempest`               |      1 | `nightmare`                   |      3 |
| `acererak`                  |      1 | `elemental-air`               |     15 | `nightmare-beast`             |      1 |
| `adult-blue-dracolich`      |      1 | `elemental-earth`             |     30 | `niv-mizzet`                  |      1 |
| `alyxian-aboleth`           |      1 | `elemental-fire`              |     17 | `nothic`                      |      2 |
| `alyxian-absolved`          |      1 | `elemental-water`             |      9 | `obzedat-ghost`               |      1 |
| `alyxian-callous`           |      1 | `elephant`                    |      8 | `octopus`                     |      9 |
| `alyxian-dispossessed`      |      1 | `elf`                         |     12 | `ogre`                        |     16 |
| `alyxian-tormented`         |      1 | `elk`                         |     15 | `ogre-zombie`                 |      2 |
| `androsphinx`               |      2 | `ember`                       |      1 | `ooze`                        |     25 |
| `angel`                     |     31 | `empyrean`                    |      1 | `oracle-of-strixhaven`        |      1 |
| `ape`                       |     17 | `ettin`                       |      2 | `orc`                         |     11 |
| `archaic`                   |      1 | `flying-sword`                |      3 | `orcus`                       |      1 |
| `archon-of-the-triumvirate` |      1 | `fraz-urb-luu`                |      1 | `orinix`                      |      1 |
| `armor`                     |      8 | `galazeth-prismari`           |      1 | `orthon`                      |      1 |
| `aspect-of-bahamut`         |      1 | `gem-greatwyrm`               |      1 | `otyugh`                      |     63 |
| `aspect-of-tiamat`          |      1 | `genie`                       |      8 | `owl`                         |      7 |
| `astral-dreadnought`        |      2 | `geryon`                      |      1 | `owlbear`                     |     40 |
| `atropal`                   |      1 | `ghost`                       |     17 | `peryton-monstrous`           |      1 |
| `aurelia`                   |      1 | `ghoul`                       |     14 | `phase-spider`                |      2 |
| `auril`                     |      3 | `giant-cloud`                 |      8 | `phoenix`                     |      1 |
| `bael`                      |      1 | `giant-fire`                  |      6 | `pixie`                       |     13 |
| `bakunawa`                  |      1 | `giant-frost`                 |      7 | `priest`                      |     28 |
| `balhannoth`                |      1 | `giant-stone`                 |      7 | `purple-worm`                 |     13 |
| `bandit`                    |     46 | `giant-storm`                 |      5 | `rakdos`                      |      1 |
| `baphomet`                  |      2 | `githyanki`                   |      8 | `rakshasa`                    |      4 |
| `barbed-devil`              |      2 | `githyanki-supreme-commander` |      1 | `rat`                         |     26 |
| `basilisk`                  |      5 | `githzerai`                   |      6 | `rat-swarm`                   |      5 |
| `bat`                       |      6 | `githzerai-anarch`            |      1 | `raven-swarm`                 |      2 |
| `bat-swarm`                 |      3 | `gnoll`                       |     13 | `refraction-of-ilvaash`       |      1 |
| `bear`                      |     16 | `gnome`                       |     11 | `relentless-impaler`          |      1 |
| `beholder`                  |     17 | `goat`                        |      6 | `relentless-juggernaut`       |      1 |
| `bel`                       |      1 | `goblin`                      |     16 | `relentless-slasher`          |      1 |
| `belashyrra`                |      1 | `golem`                       |     65 | `rezmir`                      |      1 |
| `beledros-witherbloom`      |      1 | `graz-zt`                     |      1 | `riverine`                    |      1 |
| `berserker`                 |      5 | `greater-death-dragon`        |      3 | `roc`                         |      6 |
| `big-cat`                   |     16 | `grell`                       |      5 | `rust-monster`                |      2 |
| `birdfolk`                  |      7 | `grick`                       |      9 | `sahuagin`                    |     11 |
| `boar`                      |     13 | `griffon`                     |      2 | `satyr`                       |      5 |
| `bol-bara`                  |      1 | `guard`                       |    240 | `scorpion`                    |      8 |
| `borborygmos`               |      1 | `gynosphinx`                  |      3 | `scout`                       |     13 |
| `borthak`                   |      1 | `hag`                         |     16 | `sea-fury`                    |      1 |
| `bugbear`                   |      4 | `halaster`                    |      1 | `sea-serpent`                 |      2 |
| `bull-skeleton`             |      3 | `harpy`                       |      4 | `shadrix-silverquill`         |      1 |
| `cambion`                   |      2 | `hawk`                        |     28 | `shambling-mound`             |     12 |
| `cat`                       |     19 | `hell-hound`                  |      3 | `shark`                       |     31 |
| `centaur`                   |      3 | `hertilod`                    |      1 | `sibriex`                     |      2 |
| `centipede`                 |      2 | `hill-giant`                  |     20 | `skeleton`                    |     20 |
| `chimera`                   |      2 | `hippogriff`                  |      4 | `skull-lord`                  |      7 |
| `chromatic-greatwyrm`       |      1 | `hlam`                        |      1 | `slaad`                       |      8 |
| `claw`                      |      2 | `hobgoblin`                   |     10 | `snake`                       |     25 |
| `clockwork`                 |     21 | `hollow-dragon`               |      1 | `solar`                       |      2 |
| `cosmic-horror`             |      1 | `horse`                       |     19 | `spider`                      |     18 |
| `couatl`                    |      2 | `horse-skeleton`              |      2 | `spined-devil`                |      2 |
| `crab`                      |     17 | `hutijin`                     |      1 | `star-spawn-emissary-greater` |      1 |
| `crocodile`                 |      9 | `hydra`                       |      3 | `star-spawn-emissary-lesser`  |     12 |
| `cube`                      |      3 | `hyena`                       |      7 | `star-spawn-larva-mage`       |      1 |
| `cultist`                   |     14 | `imp`                         |      4 | `stirge`                      |      7 |
| `cyclops`                   |      2 | `insect-swarm`                |     15 | `storm-giant-quintessent`     |      2 |
| `daemogoth-titan`           |      1 | `isperia`                     |      1 | `strahd`                      |      2 |
| `death-tyrant`              |      1 | `jabberwock`                  |      1 | `succubus`                    |      4 |
| `demilich`                  |      1 | `jarad-vod-savo`              |      1 | `sul-khatesh`                 |      1 |
| `demogorgon`                |      1 | `jarlaxle`                    |      1 | `tanazir-quandrix`            |      1 |
| `demon`                     |     76 | `juiblex`                     |      1 | `tarrasque`                   |      3 |
| `devil`                     |     35 | `ki-rin`                      |      2 | `tarul-var`                   |      1 |
| `devkarin-lich`             |      1 | `kobold`                      |     13 | `thessalhydra`                |      1 |
| `dinosaur`                  |     38 | `kostchtchie`                 |      1 | `thessalkraken`               |      1 |
| `dragon-amethyst`           |      3 | `kraken`                      |      3 | `thousand-teeth`              |      1 |
| `dragon-black`              |      8 | `kraken-juvenile`             |      2 | `tiamat`                      |      2 |
| `dragon-blue`               |      8 | `kuo-toa`                     |      3 | `titivilus`                   |      1 |
| `dragon-brass`              |      8 | `lady-illmarrow`              |      1 | `toad`                        |     32 |
| `dragon-bronze`             |      8 | `lazav`                       |      1 | `treant`                      |     37 |
| `dragon-copper`             |      8 | `leviathan`                   |      1 | `troll`                       |      9 |
| `dragon-crystal`            |      4 | `lich`                        |      8 | `trostani`                    |      1 |
| `dragon-deep`               |      3 | `lizard`                      |     11 | `umber-hulk`                  |     16 |
| `dragon-emerald`            |      4 | `lizardfolk`                  |     21 | `undying-councilor`           |      1 |
| `dragon-gold`               |      8 | `lord-of-blades`              |      1 | `unicorn`                     |      4 |
| `dragon-green`              |      9 | `lord-soth`                   |      1 | `vampire`                     |     20 |
| `dragon-lunar`              |      3 | `loup-garou`                  |      1 | `vampiric-jade-statue`        |      1 |
| `dragon-moonstone`          |      3 | `maegera`                     |      1 | `velomachus-lorehold`         |      1 |
| `dragon-red`                |     10 | `mage`                        |     76 | `warforged`                   |      6 |
| `dragon-sapphire`           |      4 | `manticore`                   |      3 | `warlord`                     |      3 |
| `dragon-silver`             |      8 | `maw-of-sekolah`              |      1 | `wasp`                        |      7 |
| `dragon-solar`              |      3 | `medusa`                      |      5 | `wight`                       |     10 |
| `dragon-topaz`              |      4 | `mephit`                      |     13 | `winged-kobold`               |      1 |
| `dragon-turtle`             |      5 | `merfolk`                     |     16 | `wisp`                        |      3 |
| `dragon-white`              |      9 | `merregon`                    |      2 | `wolf`                        |     38 |
| `dragonborn`                |     19 | `metallic-greatwyrm`          |      1 | `wraith`                      |     19 |
| `drider`                    |      2 | `mimic`                       |     15 | `wyvern`                      |     26 |
| `drow`                      |     13 | `mind-flayer`                 |     14 | `yeenoghu`                    |      2 |
| `drow-matron-mother`        |      1 | `minotaur`                    |      5 | `yeti`                        |      3 |
| `druid`                     |      9 | `modron`                      |     13 | `ygorl`                       |      1 |
| `dryad`                     |     21 | `moloch`                      |      1 | `yuan-ti`                     |     16 |
| `duergar`                   |     12 | `molydeus`                    |      1 | `yugoloth`                    |     15 |
| `dullahan`                  |      1 | `mordakhesh`                  |      1 | `zaratan`                     |      1 |
| `dwarf`                     |      5 | `muiral`                      |      1 | `zariel`                      |      1 |
| `dyrrn`                     |      1 | `mummy`                       |      5 | `zegana`                      |      1 |
| `elder-brain`               |      9 | `myconid`                     |     26 | `zombie`                      |     43 |
| `elder-brain-dragon`        |      1 | `naga`                        |      5 | `zuggtmoy`                    |      1 |
