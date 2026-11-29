# Pixel props: brief for contributors

You are drawing furniture and scene objects for a D&D 5e 2014 battle board (browser, canvas 2D). The terrain, minis and spells already use pixel art. Your job is to replace the interim rasterised vector props with **hand-made pixel art using only the kit below**.

Attach `board-props.js` (the catalog and existing vector references), `board-art.js` (terrain and colours), `board-pixel-props.js` (the engine and kit), `board-pixel-props-00.js` (two worked examples) and this brief. The example batch contains `barrel` (1×1) and `table2` (2×1). Do not register those again.

## Style rules (non-negotiable)

1. **32 art pixels per 5 ft square.** Draw intentional pixel clusters with hard edges, flat colour steps and a readable silhouette. No gradients, blur, filters, antialiased paths, additive blending or canvas access. Spell effects have a different resolution; do not copy their 16 px grid.
2. **Dark outline.** The engine adds a one-art-pixel, eight-neighbour silhouette after rotation. Use ramp index 0 for internal separations when needed. Leave room for that outline and the shadow.
3. **Top-left light in the base drawing.** Broad bright planes above and left, deep planes below and right. The engine adds a small hard shadow offset (+2,+2) art px to raised objects after rotation. Do not bake another floor shadow into your art.
4. **Quiet materials, clear objects.** Use `[outline, deep, mid, bright, pale]` ramps. Seams, grain, chips and folds should explain construction, not cover every surface in noise. Keep pale highlights scarce.
5. **Read at board zoom.** Inspect your prop at 1× next to a 32 px mini, as well as enlarged. A barrel needs recognisable staves and a hoop; a table needs a broad top and a sturdy edge. Do not shrink the entire object into a decorative icon.
6. **Figures come first.** These objects sit under or beside minis. Keep large surfaces calm so a creature standing on a table remains readable. Reserve strong brightness for small useful details.
7. **Flat props lie on the floor.** Rugs, bones, webs and other catalog entries with `flat: true` get no automatic drop shadow. Keep them low, without raised edges or faux height. Do not change their flag.
8. **Lit props still use hard pixels.** `glow` draws one flat bright core and one separated ring. No blur, transparency fade or large luminous fog. `s.light` is the existing radius in feet; never change it or paint an entire light radius.
9. **Deterministic and cheap.** No random API, clocks, DOM, network, storage, timers or external assets. Use `hash`/`noise` and `s.seed`. Render within 100 ms per uncached sprite in Chromium; aim well below that. The board caches each id and rotation.
10. **Do not change the game data.** Keep ids, footprints, lights, groups, flat flags, the prop editor and vector drawings intact. Use the catalog's actual footprint. Return only your batch file.

## The contract

```js
(function (root) {
  'use strict';
  const Props = root.BoardPixelProps;
  if (!Props) return;

  // One sentence describing the intended look.
  Props.register('<catalog-id>', {
    draw(s, kit) {
      const x = s.margin;
      const y = s.margin;
      // The footprint begins at (x,y) and spans s.w*32 by s.h*32 art pixels.
      // Draw in the catalog's base orientation, rot 0.
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
```

Each id may be registered **once across all loaded batches**. Unknown ids, duplicate ids and definitions other than `{ draw(s, kit) }` are errors. The callback must finish synchronously; do not store mutable render state between calls.

Registered art wins only when “Terreno y muebles pixelados” is enabled. Unregistered ids keep the interim pixel pass; disabling that preference uses the original vector drawings. The board, editor thumbnails, placement preview and map previews share this lookup. Registration may occur after an interim sprite was cached.

The engine rasterises the base art, rotates those finished pixels clockwise by 0/90/180/270 degrees, adds the silhouette, then places the raised shadow behind it. No new art callback is needed per rotation. Odd rotations swap the sprite dimensions and footprint width/height. The margin stays 3 px on every side. `render(id, rot)` makes an independent uncached RGBA image for validation; `sprite(id, rot)` returns the cached canvas used by the board.

### The scene `s`

| Field    | Meaning                                                          |
| -------- | ---------------------------------------------------------------- |
| `w`, `h` | Base footprint in squares; never rotated in the callback         |
| `W`, `H` | Base sprite size in art px: `w*32+6`, `h*32+6`                   |
| `margin` | 3 art px; footprint origin is `(margin, margin)`                 |
| `id`     | Exact catalog id                                                 |
| `light`  | Catalog light radius in feet, or 0                               |
| `seed`   | Stable unsigned integer derived from id, shared by all rotations |

`s` and the kit are frozen. Coordinates are **absolute inside the sprite**, not relative to its footprint. All helpers round coordinates to integer pixels. Out-of-sprite writes throw; they are never silently clipped. Leave at least two empty pixels on every sprite edge around the body so outlines and the world-oriented shadow fit after every rotation. The margin permits small overhangs, not arbitrary reach.

### The kit

All colours are opaque six-digit hex strings. No direct canvas context is exposed.

| Function                                                     | What it does                                                                                       |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `px(x, y, color)`                                            | One pixel                                                                                          |
| `rect(x, y, w, h, color)`                                    | Filled integer rectangle                                                                           |
| `line(x0, y0, x1, y1, color)`                                | One-pixel Bresenham line, endpoints included                                                       |
| `disc(cx, cy, radius, color)`                                | Filled circle                                                                                      |
| `ellipse(cx, cy, rx, ry, color, ring=0)`                     | Filled ellipse; `ring > 0` gives an inward ring of that thickness                                  |
| `poly([[x,y], …], color)`                                    | Filled polygon, including its pixel boundary                                                       |
| `hash(a, b=0, seed=0)`                                       | Stable 0..1 value for integer keys; pass `s.seed` as the third argument                            |
| `noise(x, y, seed=0)`                                        | Bilinear value noise, 0..1; select colour steps from it, never blend colours                       |
| `shade(color, step=0)`                                       | Move an existing material colour up/down its ramp, clamped to 0..4; unknown colours throw          |
| `palettes`                                                   | Frozen material ramps listed below                                                                 |
| `planks(x, y, w, h, ramp=woodLight, vertical=false, seam=6)` | Wood plane with seams, sparse seeded grain and a top-left rim; `vertical` controls grain direction |
| `stoneBlock(x, y, w, h, ramp=stone)`                         | Broad stone plane and hard bevel, top-left light; use at least 4×4                                 |
| `metalBand(x, y, w, h, ramp=iron)`                           | Flat metal strip with highlights and rivets; use at least 4×4                                      |
| `rivet(x, y, ramp=iron)`                                     | 2×2 rivet with a single bright top-left pixel                                                      |
| `cloth(x, y, w, h, ramp=clothRed)`                           | Quiet cloth with vertical stepped folds; use at least 4×4                                          |
| `glow(cx, cy, radius, ramp=fire)`                            | Solid pale disc plus one 1 px ring at radius+2; leave that space in the sprite                     |

Helpers take ramp arrays (for example `kit.palettes.woodDark`), not palette names. You can compose your own shapes from primitives when a helper does not match an object's silhouette. Do not implement another drawing engine.

### Material palettes

Every ramp is `[outline, deep, mid, bright, pale]`. All share outline `#25282a`, matching the terrain's quiet charcoal. The other steps are:

| Name             | Deep      | Mid       | Bright    | Pale      |
| ---------------- | --------- | --------- | --------- | --------- |
| `woodLight`      | `#65482f` | `#8b623c` | `#b18a53` | `#d5b578` |
| `woodDark`       | `#3b2b24` | `#59402c` | `#7b5938` | `#a17a50` |
| `stone`          | `#41494b` | `#626c6c` | `#89918a` | `#b2b5a3` |
| `iron`           | `#303b40` | `#4b595e` | `#798789` | `#afb9b0` |
| `brass` / `gold` | `#64502e` | `#9a763a` | `#ceaa60` | `#edcf87` |
| `clothRed`       | `#482d35` | `#713c43` | `#9b5052` | `#c57b70` |
| `clothBlue`      | `#263e49` | `#365d70` | `#537f94` | `#8db3bd` |
| `clothGreen`     | `#2c4033` | `#456044` | `#718253` | `#a5b075` |
| `clothWhite`     | `#747666` | `#a6a58f` | `#d4d3bb` | `#eeead3` |
| `clothBrown`     | `#49392f` | `#72543c` | `#9b7953` | `#c3a578` |
| `straw`          | `#756037` | `#a28a4c` | `#c4ae69` | `#e0ce8d` |
| `leather`        | `#443029` | `#694331` | `#91623f` | `#b78d59` |
| `bone`           | `#6d6655` | `#9d957b` | `#c9c2a4` | `#eeead3` |
| `water`          | `#233f5b` | `#386781` | `#6997ac` | `#a3cbd1` |
| `fire`           | `#783c26` | `#b55a2b` | `#e69740` | `#f5ce76` |
| `glass`          | `#2c4849` | `#497477` | `#83a9a5` | `#c6d9c6` |
| `foliage`        | `#2c4033` | `#456044` | `#718253` | `#a5b075` |

## Output format

Return **one JavaScript file** named `board-pixel-props-NN.js` in a single code block, shaped like `board-pixel-props-00.js`. Use the same wrapper and one registration per requested catalog id, preceded by a one-line visual comment. Shared pure helpers at the top are fine. No explanations outside the code block. Do not edit the registry, existing art, HTML, service worker or game data.

The integrating developer loads each new batch after `board-pixel-props.js` in `board.html`, `dm.html`, and the `board-player.js` script list used by `app.html`, and adds it to `sw.js`. No extra script tag is needed in `app.html`, which loads its board lazily.

## How your file is checked

`node tools/check-pixel-props.js board-pixel-props-NN.js` checks syntax, forbidden APIs, the catalog ids and duplicate registrations across supplied files. Then headless Chromium renders each prop independently twice at rotations 0 and 1: errors, empty sprites, attempted out-of-bounds pixels (including silhouette/shadow), mismatched dimensions, non-binary alpha, differences between executions or a render over 100 ms fail the batch. A non-returning callback has a 5 s watchdog.

The contact sheet at `.tmp-test/pixel-props/board-pixel-props-NN.png` shows each rotation on **actual pixel-painted flagstone and grass**: interim vs new at ×4, plus the new prop at board scale beside a pixel mini using its real pixels-per-square and feet anchor. Review both sizes. Fix failures and weak silhouettes before handing off. Exit code 1 means the batch failed; the checker needs Playwright with Chromium.
