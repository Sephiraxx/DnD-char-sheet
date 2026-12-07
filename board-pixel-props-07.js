(function (root) {
  'use strict';
  const Props = root.BoardPixelProps;
  if (!Props) return;

  const GREEN_FIRE = ['#25282a', '#1f5c2e', '#2ecc71', '#8dffb0', '#e9ffe0'];
  const ASH = '#1a211d';

  // Aro chico de piedras oscuras con brasas esmeralda y llamas magicas verdes de nucleo palido.
  Props.register('green-flames', {
    draw(s, k) {
      const stone = k.palettes.stone;
      const cx = s.margin + 16,
        cy = s.margin + 16;

      // Pozo oscuro de ceniza y cama de brasas verdes encendidas.
      k.disc(cx, cy, 9, ASH);
      k.disc(cx, cy, 7, GREEN_FIRE[1]);
      for (let dy = -6; dy <= 6; dy++) {
        for (let dx = -6; dx <= 6; dx++) {
          if (dx * dx + dy * dy <= 36 && k.hash(dx, dy, s.seed) > 0.78) k.px(cx + dx, cy + dy, GREEN_FIRE[2]);
        }
      }

      // Aro de ocho piedras talladas alrededor del hogar (dentro de [6..32] para contorno y sombra).
      const stones = [
        [-7, -8, 3, 3, true],
        [0, -10, 3, 2, true],
        [7, -8, 3, 3, true],
        [10, -1, 2, 3, false],
        [8, 7, 3, 3, false],
        [1, 10, 3, 2, false],
        [-7, 8, 3, 3, true],
        [-10, 0, 2, 3, true],
      ];
      for (const [dx, dy, rx, ry, lit] of stones) {
        const sx = cx + dx,
          sy = cy + dy;
        k.ellipse(sx, sy, rx, ry, stone[1]);
        k.ellipse(sx - (rx > 2 ? 1 : 0), sy - (ry > 2 ? 1 : 0), Math.max(1, rx - 1), Math.max(1, ry - 1), stone[2]);
        if (lit) {
          k.line(sx - rx + 1, sy - ry + 1, sx, sy - ry + 1, stone[3]);
          k.px(sx - rx + 1, sy - ry + 1, stone[4]);
        } else {
          k.px(sx - 1, sy - 1, stone[3]);
        }
        // Reflejo verde de la llama sobre la cara interior de cada piedra.
        const ix = sx - Math.sign(dx) * Math.max(1, rx - 1),
          iy = sy - Math.sign(dy) * Math.max(1, ry - 1);
        k.px(ix, iy, GREEN_FIRE[1]);
        if (dx <= 0 && dy <= 0) k.px(ix + (dx < 0 ? 1 : 0), iy, GREEN_FIRE[2]);
      }

      // Resplandor plano duro y lenguas escalonadas de fuego verde magico.
      k.glow(cx, cy, 4, GREEN_FIRE);
      k.poly(
        [
          [cx - 5, cy + 2],
          [cx - 4, cy - 3],
          [cx - 1, cy - 6],
          [cx + 1, cy - 4],
          [cx + 4, cy - 5],
          [cx + 5, cy],
          [cx + 4, cy + 4],
          [cx + 1, cy + 5],
          [cx - 3, cy + 5],
        ],
        GREEN_FIRE[2],
      );
      k.poly(
        [
          [cx - 3, cy + 2],
          [cx - 2, cy - 2],
          [cx, cy - 5],
          [cx + 2, cy - 2],
          [cx + 3, cy - 3],
          [cx + 3, cy + 2],
          [cx, cy + 3],
        ],
        GREEN_FIRE[3],
      );
      k.disc(cx, cy, 2, GREEN_FIRE[4]);
      k.px(cx, cy - 3, GREEN_FIRE[4]);
      k.px(cx + 2, cy - 2, GREEN_FIRE[4]);
      k.px(cx - 2, cy, GREEN_FIRE[4]);
      // Chispas nitidas dentro del anillo sin exceder el resplandor.
      k.px(cx - 5, cy - 4, GREEN_FIRE[3]);
      k.px(cx + 5, cy + 3, GREEN_FIRE[3]);
      k.px(cx - 4, cy + 5, GREEN_FIRE[2]);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
