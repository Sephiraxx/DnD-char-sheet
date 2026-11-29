# Pixel prop batch prompts

## Setup prompt for the art agent

You are the pixel prop artist for this D&D 5e 2014 campaign board. Read the attached `docs/pixel-props/BRIEF.md`, `board-props.js`, `board-art.js`, `board-pixel-props.js` and `board-pixel-props-00.js` before drawing. Follow the brief's contract and palette names exactly.

For each batch I will give you its number and exact catalog ids. Look up each footprint, light radius, flat flag and vector reference. Plan a recognisable top-down silhouette and quiet material planes that remain readable beside a 32 px mini on both grass and flagstone. Use 32 art px per square, flat colour steps, top-left light and the supplied kit only. The engine handles quarter turns, the one-pixel silhouette, caching and raised drop shadows. Flat objects must read as lying on the floor. Do not add clocks, random APIs, canvas access or dependencies.

Return only one `board-pixel-props-NN.js` code block using the example wrapper, with one commented `Props.register(id, { draw(s, kit) })` per assigned id. Do not register the two examples again. Do not change ids, footprints, lights, flags, vector art, the editor or other files. Validate with `node tools/check-pixel-props.js board-pixel-props-NN.js`, inspect the resulting ×4 and board-scale contact sheet, and revise until the checks and readability pass.

### Batch 01
