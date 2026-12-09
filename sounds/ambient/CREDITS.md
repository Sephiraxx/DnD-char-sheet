# Map ambience recordings

All recordings come from [BigSoundBank / LaSonothèque](https://bigsoundbank.com) by Joseph Sardin. They are released under
**CC0 1.0 (public domain)**, which each sound's page states as its licence; see also
[their licence page](https://bigsoundbank.com/droit.html). Credit is optional; we give it anyway.

Each file is a 45 s section of the original recording, built by `make-loops.sh` (kept outside the repo):

1. Mono, 44.1 kHz.
2. Gentle compression.
3. The section's end crossfaded into its start over 3 s.
4. A fixed gain to about -24 LUFS.
5. 0.25 s of overlap added at each end.
6. Encoded as 64 kbps MP3.

`sound.js` loops from 0.25 s to 45.25 s.

| Ambience  | File          | Source (BigSoundBank #)                                                                | Section      |
| --------- | ------------- | -------------------------------------------------------------------------------------- | ------------ |
| Taberna   | `tavern.mp3`  | [#3542 Small Restaurant Conversations](https://bigsoundbank.com/small-restaurant-conversations-s3542.html) | 20 s – 68 s  |
| Cueva     | `cave.mp3`    | [#2135 Cave #1](https://bigsoundbank.com/cave-1-s2135.html)                            | 5 s – 53 s   |
| Mazmorra  | `dungeon.mp3` | [#2136 Cave #2](https://bigsoundbank.com/cave-2-s2136.html), low-passed at 1.8 kHz     | 10 s – 58 s  |
| Bosque    | `forest.mp3`  | [#0100 Forest](https://bigsoundbank.com/forest-s0100.html)                             | 4 s – 52 s   |
| Lluvia    | `rain.mp3`    | [#1019 Summer Rain on Terrace](https://bigsoundbank.com/summer-rain-on-terrace-s1019.html) | 30 s – 78 s  |
| Mar       | `sea.mp3`     | [#0266 Sea: Waves](https://bigsoundbank.com/sea-waves-s0266.html)                      | 6 s – 54 s   |
| Fogata    | `fire.mp3`    | [#0031 Fireplace #2](https://bigsoundbank.com/fireplace-2-s0031.html)                  | 6 s – 54 s   |
| Viento    | `wind.mp3`    | [#0595 Wind](https://bigsoundbank.com/wind-s0595.html)                                 | 20 s – 68 s  |
