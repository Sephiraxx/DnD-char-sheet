# Pixel prop batch prompts

## Setup prompt for the art agent

You are the pixel prop artist for this D&D 5e 2014 campaign board. Read the attached `docs/pixel-props/BRIEF.md`, `board-props.js`, `board-art.js`, `board-pixel-props.js` and `board-pixel-props-00.js` before drawing. Follow the brief's contract and palette names exactly.

For each batch I will give you its number and exact catalog ids. Look up each footprint, light radius, flat flag and vector reference. Plan a recognisable top-down silhouette and quiet material planes that remain readable beside a 32 px mini on both grass and flagstone. Use 32 art px per square, flat colour steps, top-left light and the supplied kit only. The engine handles quarter turns, the one-pixel silhouette, caching and raised drop shadows. Flat objects must read as lying on the floor. Do not add clocks, random APIs, canvas access or dependencies.

Return only one `board-pixel-props-NN.js` code block using the example wrapper, with one commented `Props.register(id, { draw(s, kit) })` per assigned id. Do not register the two examples again. Do not change ids, footprints, lights, flags, vector art, the editor or other files. Validate with `node tools/check-pixel-props.js board-pixel-props-NN.js`, inspect the resulting ×4 and board-scale contact sheet, and revise until the checks and readability pass.

### Batch 01

```text
Batch 01. Pixel art for these 12 props, in board-pixel-props-01.js. Top-down view like the board, 32 art px per square, the kit and palettes from BRIEF.md, light from the top-left, flat colour steps, a clear silhouette that reads at board zoom next to a 32 px mini, and quiet surfaces so a figure standing beside it still reads. Match the two examples in board-pixel-props-00.js (barrel, table2) in detail and finish.
- table: Mesa redonda (1x1). Make: a round wooden tabletop with plank seams and a darker rim, a mug or candle on it.
- table4: Mesa grande (2x2). Make: a large square plank table with seams, nails and corner legs peeking out, a few plates and a jug.
- chair: Silla (1x1). Make: a small wooden chair seen from above: seat with seams and a backrest bar along the top edge.
- stool: Banqueta (1x1). Make: a small round wooden stool top with three leg tips showing.
- bench: Banco (2x1). Make: a long narrow plank bench with two seams and leg ends.
- bar: Barra (1x1). Make: a section of tavern counter: thick dark wood top with a brass rail edge and a mug.
- bed: Cama (1x2). Make: a single bed: wooden frame, white pillow at the top, a coloured blanket with folds over the lower part.
- bed2: Cama doble (2x2). Make: a double bed: frame, two pillows, a wide blanket with folds.
- wardrobe: Ropero (2x1). Make: a tall wardrobe seen from above: dark wood top with two door panels and small brass handles on the front edge.
- bookshelf: Biblioteca (2x1). Make: a bookshelf from above: wooden frame with rows of coloured book spines along the front edge.
- desk: Escritorio (2x1). Make: a writing desk: wood top with an open book or parchment, a quill and an ink pot.
- tub: Tina (1x2). Make: a wooden bath tub with metal bands and water inside (pale blue with a highlight).
```

### Batch 02

```text
Batch 02. Pixel art for these 12 props, in board-pixel-props-02.js. Top-down view like the board, 32 art px per square, the kit and palettes from BRIEF.md, light from the top-left, flat colour steps, a clear silhouette that reads at board zoom next to a 32 px mini, and quiet surfaces so a figure standing beside it still reads. Match the two examples in board-pixel-props-00.js (barrel, table2) in detail and finish.
- rug: Alfombra (3x2, flat: lies on the floor). Make: a rectangular rug: red with a gold border pattern and a central motif, flat, no shadow.
- rug2: Alfombra redonda (2x2, flat: lies on the floor). Make: a round woven rug with concentric coloured rings, flat, no shadow.
- hearth: Hogar (2x1, gives light 30 ft). Make: a stone fireplace: stone block surround with a glowing fire (hard flat glow, bright core) and logs.
- stove: Cocina (1x1). Make: an iron stove with a round lid, a pot on it and a small fire glow at the front.
- cauldron: Caldero (1x1). Make: a black iron cauldron with green bubbling liquid and a rim highlight.
- barrels: Barriles (2x1). Make: two barrels side by side, like the barrel example.
- keg: Tonel acostado (2x1). Make: a large barrel lying on its side: staves along its length, iron hoops, a tap at one end.
- crate: Cajón (1x1). Make: a wooden crate: plank top with a cross brace and corner nails.
- crates: Cajones apilados (2x1). Make: two or three crates of different sizes stacked, the top one clearly on top.
- chest: Cofre (1x1). Make: a treasure chest: wooden lid with iron bands and a gold lock.
- sacks: Bolsas (1x1). Make: two or three burlap sacks tied at the top, slumped together.
- shelf: Estante (2x1). Make: a storage shelf from above: planks with jars, bottles and a box along it.
```

### Batch 03

```text
Batch 03. Pixel art for these 12 props, in board-pixel-props-03.js. Top-down view like the board, 32 art px per square, the kit and palettes from BRIEF.md, light from the top-left, flat colour steps, a clear silhouette that reads at board zoom next to a 32 px mini, and quiet surfaces so a figure standing beside it still reads. Match the two examples in board-pixel-props-00.js (barrel, table2) in detail and finish.
- anvil: Yunque (1x1). Make: an iron anvil from above with a horn, a bright worn top face, on a wooden stump.
- forge: Fragua (2x1, gives light 20 ft). Make: a stone forge with glowing coals (hard flat glow) and a bellows.
- rack: Armero (2x1). Make: a weapon rack: wooden frame with swords, a spear and an axe in it.
- woodpile: Leña (1x1). Make: a stack of split logs with round light end grain.
- pillar: Columna (1x1). Make: a round stone column from above: capital with rings and a highlight.
- statue: Estatua (1x1). Make: a stone statue on a plinth, seen from above: the head and shoulders of a robed figure.
- altar: Altar (2x1). Make: a stone altar with a cloth runner, candles and a holy symbol.
- throne: Trono (1x1). Make: a throne: carved high back along the top edge, gold trim, red cushion.
- coffin: Sarcófago (1x2). Make: a stone sarcophagus lid with a carved figure or cross and a chipped edge.
- brazier: Brasero (1x1, gives light 20 ft). Make: a metal brazier bowl on legs with bright flames (hard flat glow).
- candles: Candelabro (1x1, gives light 10 ft). Make: a cluster of candles on a holder with small bright flames and wax drips.
- cage: Jaula (1x1). Make: an iron cage seen from above: grid of bars over a dark floor, a lock.
```

### Batch 04

```text
Batch 04. Pixel art for these 13 props, in board-pixel-props-04.js. Top-down view like the board, 32 art px per square, the kit and palettes from BRIEF.md, light from the top-left, flat colour steps, a clear silhouette that reads at board zoom next to a 32 px mini, and quiet surfaces so a figure standing beside it still reads. Match the two examples in board-pixel-props-00.js (barrel, table2) in detail and finish.
- bones: Huesos (1x1, flat: lies on the floor). Make: a scatter of bones and a skull on the floor, flat, no shadow.
- web: Telaraña (1x1, flat: lies on the floor). Make: a corner spider web, thin pale lines, flat, no shadow.
- well: Pozo (1x1). Make: a stone well ring with dark water inside and a wooden crossbar with a rope and bucket.
- fountain: Fuente (2x2). Make: a round stone fountain with a pale blue basin, a central spout and ripples.
- cart: Carro (2x1). Make: a wooden cart: plank bed with sides, two wheels at the sides and a handle.
- stall: Puesto de feria (2x1). Make: a market stall: striped awning (red and white) over a counter with goods.
- tent: Carpa (2x2). Make: a canvas tent from above: a ridge line down the middle, two sloped panels, guy ropes and pegs.
- campfire: Fogata (1x1, gives light 40 ft). Make: a ring of stones with crossed logs and a bright fire (hard flat glow).
- lamp: Farol de calle (1x1, gives light 30 ft). Make: a street lamp: a post with a lantern head glowing warm (hard flat glow).
- fence: Cerca (1x1). Make: a wooden fence section: two rails and posts along the middle of the square.
- hay: Fardo de heno (1x1). Make: a rectangular hay bale with straw texture and two binding strings.
- log: Tronco caído (2x1). Make: a fallen log with bark texture, a light cut end and a bit of moss.
- stump: Tocón (1x1). Make: a tree stump with growth rings and bark around.
```

### Batch 05

```text
Batch 05. Pixel art for these 12 props, in board-pixel-props-05.js. Top-down view like the board, 32 art px per square, the kit and palettes from BRIEF.md, light from the top-left, flat colour steps, a clear silhouette that reads at board zoom next to a 32 px mini, and quiet surfaces so a figure standing beside it still reads. Match the two examples in board-pixel-props-00.js (barrel, table2) in detail and finish.
- boulder: Piedra grande (1x1). Make: a big grey boulder with facets, highlight and a crack, a little moss.
- bush: Arbusto (1x1). Make: a round leafy bush (two greens and a highlight), maybe a few berries.
- sign: Cartel (1x1). Make: a wooden signpost: a board on a post with painted marks.
- grave: Lápida (1x1). Make: a gravestone with a rounded top and a carved cross, a mound of earth in front.
- trough: Bebedero (2x1). Make: a long wooden trough with water inside.
- crops: Huerta (2x2, flat: lies on the floor). Make: a vegetable patch: rows of tilled soil with green sprouts, flat, no shadow.
- mast: Mástil (1x1). Make: a ship mast from above: thick round wooden post with iron bands and ropes running out.
- helm: Timón (1x1). Make: a ship wheel: a spoked wooden wheel with handles, on a post.
- cannon: Cañón (1x2). Make: a ship cannon: dark iron barrel on a wooden carriage with small wheels, barrel pointing down the length.
- rope: Rollo de soga (1x1). Make: a coiled rope: a spiral of tan rope with shading.
- boat: Bote (1x2). Make: a small rowing boat: pointed bow at the top, planked hull, two seats and oars.
- hammock: Hamaca (1x2). Make: a canvas hammock slung between two posts at the ends, sagging in the middle.
```
