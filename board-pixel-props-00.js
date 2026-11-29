(function (root) {
  'use strict';
  const Props = root.BoardPixelProps;
  if (!Props) return;

  // Barril: tapa de duelas claras, aro remachado y canto oscuro al sudeste.
  Props.register('barrel', {
    draw(s, k) {
      const x = s.margin + 15,
        y = s.margin + 14;
      const wood = k.palettes.woodLight,
        iron = k.palettes.iron;
      k.ellipse(x, y + 2, 12, 12, wood[1]);
      k.disc(x, y, 12, iron[1]);
      k.ellipse(x, y, 12, 12, iron[3], 2);
      k.ellipse(x + 1, y + 1, 11, 11, iron[2], 1);
      k.disc(x, y, 9, wood[2]);
      // The lid grain follows the circular cut rather than spilling over the hoop.
      for (let dy = -8; dy <= 8; dy++)
        for (let dx = -8; dx <= 8; dx++) {
          if (dx * dx + dy * dy > 76) continue;
          const seam = (dx + 10) % 5;
          if (seam === 0) k.px(x + dx, y + dy, wood[1]);
          else if (seam === 1) k.px(x + dx, y + dy, wood[3]);
          else if (k.hash(dx, Math.floor(dy / 3), s.seed) > 0.88) k.px(x + dx, y + dy, wood[1]);
        }
      k.line(x - 5, y - 7, x + 4, y - 7, wood[4]);
      for (const [dx, dy] of [
        [-8, -7],
        [7, -7],
        [-9, 5],
        [8, 6],
      ])
        k.rivet(x + dx, y + dy, iron);
      k.rect(x + 3, y + 2, 3, 3, wood[1]);
      k.px(x + 3, y + 2, wood[4]);
    },
  });

  // Mesa larga: tablones anchos, borde biselado, espigas y patas apenas visibles.
  Props.register('table2', {
    draw(s, k) {
      const x = s.margin + 4,
        y = s.margin + 5,
        w = s.w * 32 - 8,
        h = 21;
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark;
      for (const dx of [3, w - 7]) {
        k.rect(x + dx, y - 1, 4, h + 5, dark[1]);
        k.rect(x + dx, y + h + 1, 2, 2, dark[3]);
      }
      k.rect(x, y + 2, w, h, dark[1]);
      k.planks(x, y, w, h - 1, wood, false, 6);
      k.line(x + 1, y + h - 1, x + w - 2, y + h - 1, dark[2]);
      k.line(x + w - 1, y + 1, x + w - 1, y + h, dark[1]);
      for (const dx of [3, w - 4])
        for (const dy of [3, h - 5]) {
          k.px(x + dx, y + dy, dark[1]);
          k.px(x + dx - 1, y + dy - 1, wood[4]);
        }
      // Two short knots break the grain without making the tabletop busy.
      k.line(x + 18, y + 9, x + 21, y + 9, wood[1]);
      k.px(x + 20, y + 10, wood[3]);
      k.line(x + 39, y + 15, x + 41, y + 15, wood[1]);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
