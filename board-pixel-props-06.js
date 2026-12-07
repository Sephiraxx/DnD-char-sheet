(function (root) {
  'use strict';
  const Props = root.BoardPixelProps;
  if (!Props) return;

  const BRASS = ['#25282a', '#7a532e', '#c49a45', '#dcba5e', '#ebd078'];
  const RUNE = ['#25282a', '#7a2512', '#d94e1f', '#ff8c24', '#fff3b0'];
  const SOOT = ['#1e1a1c', '#2b2527', '#3f383b'];
  const PARCH = ['#25282a', '#6e4b30', '#a88b5b', '#c9ae7e', '#dfc89c'];
  const CHAR = ['#1e1a1c', '#2f211c', '#4a3228'];
  const WAX = ['#25282a', '#68171c', '#a42428', '#d63c3a', '#ee7266'];

  // Runa trampa de laton: aro octagonal incrustado con cuatro grapas de hierro y sigilo naranja incandescente.
  Props.register('snare-rune', {
    draw(s, k) {
      const cx = s.margin + 16,
        cy = s.margin + 16;
      const iron = k.palettes.iron;

      // Cuatro clavos de hierro que anclan el aro en los ejes cardinales.
      for (const [dx, dy, lenX, lenY] of [
        [-1, -14, 3, 4],
        [-1, 11, 3, 4],
        [-14, -1, 4, 3],
        [11, -1, 4, 3],
      ]) {
        k.rect(cx + dx, cy + dy, lenX, lenY, iron[1]);
        k.rect(cx + dx, cy + dy, Math.max(1, lenX - 1), Math.max(1, lenY - 1), iron[2]);
      }
      // Puntas aguzadas y destello superior izquierdo de los clavos.
      k.px(cx, cy - 14, iron[3]);
      k.px(cx - 1, cy - 13, iron[4]);
      k.px(cx + 1, cy - 12, iron[0]);
      k.px(cx - 14, cy, iron[3]);
      k.px(cx - 13, cy - 1, iron[4]);
      k.px(cx - 12, cy + 1, iron[0]);
      k.px(cx + 14, cy, iron[1]);
      k.px(cx + 12, cy, iron[3]);
      k.px(cx, cy + 14, iron[1]);
      k.px(cx, cy + 12, iron[3]);

      // Aro octagonal de laton viejo incrustado en el suelo.
      for (let dy = -12; dy <= 12; dy++) {
        for (let dx = -12; dx <= 12; dx++) {
          const ax = Math.abs(dx),
            ay = Math.abs(dy);
          const oct = Math.max(ax, ay, (ax + ay) * 0.7071);
          if (oct < 8.0 || oct > 11.4) continue;
          let col = BRASS[2];
          if (oct > 10.4) {
            col = dx + dy < -3 ? BRASS[3] : dx + dy > 4 ? BRASS[1] : BRASS[2];
          } else if (oct < 8.9) {
            col = dx + dy < -2 ? BRASS[1] : dx + dy > 3 ? BRASS[3] : BRASS[2];
          } else if (dx + dy < -9) {
            col = BRASS[3];
          } else if (k.hash(dx, dy, s.seed) > 0.82) {
            col = BRASS[1];
          }
          k.px(cx + dx, cy + dy, col);
        }
      }

      // Ocho remaches brillantes en las esquinas del octagono.
      for (const [rx, ry] of [
        [-5, -10],
        [5, -10],
        [-10, -5],
        [10, -5],
        [-10, 5],
        [10, 5],
        [-5, 10],
        [5, 10],
      ]) {
        k.px(cx + rx, cy + ry + 1, BRASS[1]);
        k.px(cx + rx, cy + ry, BRASS[4]);
      }

      // Resplandor duro plano en el centro y mira infernal geometrica.
      k.glow(cx, cy, 1, RUNE);
      // Brazos cardinales de la runa con puas laterales.
      for (const [sx, sy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        k.line(cx + sx * 2, cy + sy * 2, cx + sx * 4, cy + sy * 4, RUNE[3]);
        k.line(cx + sx * 5, cy + sy * 5, cx + sx * 6, cy + sy * 6, RUNE[2]);
        if (sx !== 0) {
          k.px(cx + sx * 5, cy - 1, RUNE[2]);
          k.px(cx + sx * 5, cy + 1, RUNE[2]);
        } else {
          k.px(cx - 1, cy + sy * 5, RUNE[2]);
          k.px(cx + 1, cy + sy * 5, RUNE[2]);
        }
      }
      // Vertices diagonales de la runa formando una estrella geometrica.
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        k.px(cx + sx * 2, cy + sy * 2, RUNE[2]);
        k.px(cx + sx * 3, cy + sy * 3, RUNE[3]);
        k.px(cx + sx * 4, cy + sy * 4, RUNE[2]);
        k.px(cx + sx * 4, cy + sy * 3, RUNE[2]);
        k.px(cx + sx * 3, cy + sy * 4, RUNE[2]);
      }
      // Nucleo blanco incandescente de 3 px de ancho.
      k.disc(cx, cy, 1, RUNE[4]);
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ])
        k.px(cx + sx, cy + sy, RUNE[3]);
    },
  });

  // Runa trampa detonada: restos rotos del aro de laton alrededor de un anillo de hollin apagado.
  Props.register('snare-rune-spent', {
    draw(s, k) {
      const cx = s.margin + 16,
        cy = s.margin + 16;
      const iron = k.palettes.iron,
        scorch = '#563920';

      // Anillo irregular de hollin quemado sin brillo.
      for (let dy = -11; dy <= 11; dy++) {
        for (let dx = -11; dx <= 11; dx++) {
          const d = Math.hypot(dx, dy);
          const ang = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 16);
          const outerR = 7.6 + k.hash(ang, 1, s.seed) * 3.0;
          const innerR = 2.6 + k.hash(ang, 2, s.seed) * 1.4;
          if (d <= outerR && d >= innerR) {
            let col = SOOT[0];
            if (d > outerR - 1.3) col = k.hash(dx, dy, s.seed) > 0.45 ? SOOT[1] : SOOT[0];
            else if (d < innerR + 0.9 && k.hash(dx, dy, s.seed + 3) > 0.72) col = SOOT[2];
            k.px(cx + dx, cy + dy, col);
          } else if (d < innerR && k.hash(dx, dy, s.seed + 7) > 0.8) {
            k.px(cx + dx, cy + dy, SOOT[1]);
          }
        }
      }

      // Tres clavos de hierro doblados o sueltos.
      k.rect(cx - 13, cy, 4, 2, iron[1]);
      k.line(cx - 13, cy, cx - 11, cy, iron[3]);
      k.line(cx + 10, cy - 1, cx + 13, cy - 3, iron[1]);
      k.px(cx + 11, cy - 2, iron[3]);
      k.line(cx - 1, cy - 13, cx + 1, cy - 11, iron[2]);
      k.px(cx - 1, cy - 13, iron[3]);

      // Cinco fragmentos quebrados del aro de laton viejo dispersos alrededor del hollin.
      // Fragmento 1: arco doblado al noroeste con dos remaches.
      k.poly(
        [
          [cx - 11, cy - 4],
          [cx - 10, cy - 9],
          [cx - 4, cy - 11],
          [cx - 4, cy - 8],
          [cx - 8, cy - 7],
          [cx - 9, cy - 4],
        ],
        BRASS[2],
      );
      k.line(cx - 10, cy - 9, cx - 5, cy - 11, BRASS[3]);
      k.line(cx - 8, cy - 6, cx - 5, cy - 8, scorch);
      k.px(cx - 9, cy - 5, BRASS[4]);
      k.px(cx - 5, cy - 10, BRASS[4]);

      // Fragmento 2: barra partida al noreste.
      k.poly(
        [
          [cx + 3, cy - 11],
          [cx + 10, cy - 10],
          [cx + 11, cy - 6],
          [cx + 8, cy - 6],
          [cx + 7, cy - 8],
          [cx + 3, cy - 9],
        ],
        BRASS[2],
      );
      k.line(cx + 3, cy - 11, cx + 8, cy - 10, BRASS[3]);
      k.line(cx + 8, cy - 6, cx + 11, cy - 6, BRASS[1]);
      k.px(cx + 5, cy - 10, BRASS[4]);
      k.px(cx + 3, cy - 9, scorch);

      // Fragmento 3: astilla curva al este-sudeste.
      k.poly(
        [
          [cx + 9, cy + 2],
          [cx + 13, cy + 3],
          [cx + 11, cy + 9],
          [cx + 8, cy + 8],
          [cx + 10, cy + 4],
        ],
        BRASS[1],
      );
      k.line(cx + 9, cy + 3, cx + 11, cy + 7, BRASS[2]);
      k.px(cx + 9, cy + 2, scorch);

      // Fragmento 4: arco pesado al sudoeste con remache.
      k.poly(
        [
          [cx - 11, cy + 5],
          [cx - 8, cy + 5],
          [cx - 7, cy + 8],
          [cx - 3, cy + 9],
          [cx - 4, cy + 12],
          [cx - 10, cy + 10],
        ],
        BRASS[1],
      );
      k.line(cx - 10, cy + 6, cx - 5, cy + 10, BRASS[2]);
      k.px(cx - 5, cy + 10, BRASS[4]);
      k.px(cx - 4, cy + 9, scorch);

      // Fragmento 5: esquirla chica al sur.
      k.rect(cx + 2, cy + 10, 3, 2, BRASS[2]);
      k.px(cx + 4, cy + 11, BRASS[1]);
      k.px(cx + 2, cy + 10, scorch);
    },
  });

  // Alambre trampa: dos estacas de laton opuestas, alambre dorado tenso y carga oscura de hierro.
  Props.register('tripwire', {
    draw(s, k) {
      const x = s.margin,
        y = s.margin;
      const iron = k.palettes.iron;
      const wire = '#e0be70',
        glint = '#f5e19e';

      // Alambre fino de laton palido tenso en diagonal (el contorno del motor lo recorta sobre tierra).
      k.line(x + 7, y + 7, x + 24, y + 24, wire);
      k.px(x + 10, y + 10, glint);
      k.px(x + 14, y + 14, glint);
      k.px(x + 18, y + 18, glint);

      // Carga explosiva chica de hierro oscuro acoplada junto a la estaca sudeste.
      k.line(x + 25, y + 22, x + 25, y + 23, BRASS[2]);
      k.rect(x + 22, y + 16, 7, 6, iron[1]);
      k.rect(x + 23, y + 15, 5, 8, iron[1]);
      k.rect(x + 23, y + 16, 4, 5, iron[2]);
      k.line(x + 23, y + 16, x + 25, y + 16, iron[3]);
      k.line(x + 23, y + 16, x + 23, y + 19, iron[3]);
      k.px(x + 23, y + 16, iron[4]);
      k.px(x + 24, y + 15, iron[4]);
      k.rect(x + 24, y + 21, 3, 2, BRASS[2]);
      k.px(x + 24, y + 21, BRASS[4]);
      k.px(x + 25, y + 18, WAX[2]);

      // Dos estacas chicas de laton en esquinas opuestas con cuello de hierro al piso.
      for (const [sx, sy] of [
        [x + 6, y + 6],
        [x + 25, y + 25],
      ]) {
        k.rect(sx - 2, sy - 1, 5, 3, iron[1]);
        k.rect(sx - 1, sy - 2, 3, 5, iron[1]);
        k.rect(sx - 1, sy - 1, 3, 3, BRASS[2]);
        k.px(sx - 1, sy - 1, BRASS[4]);
        k.px(sx, sy - 1, BRASS[3]);
        k.px(sx - 1, sy, BRASS[3]);
        k.px(sx + 1, sy + 1, BRASS[1]);
      }
      // Argollas de amarre del alambre en ambas estacas.
      k.px(x + 8, y + 7, BRASS[3]);
      k.px(x + 7, y + 8, BRASS[1]);
      k.px(x + 23, y + 24, BRASS[3]);
      k.px(x + 24, y + 23, BRASS[1]);
    },
  });

  // Edicto infernal: pergamino chamuscado clavado al suelo con sello de lacre carmesi y daga con puas.
  Props.register('infernal-writ', {
    draw(s, k) {
      const x = s.margin,
        y = s.margin;
      const iron = k.palettes.iron;

      // Silueta chamuscada del pergamino con muescas quemadas en los bordes.
      k.poly(
        [
          [x + 6, y + 8],
          [x + 17, y + 7],
          [x + 21, y + 9],
          [x + 25, y + 8],
          [x + 24, y + 16],
          [x + 26, y + 20],
          [x + 24, y + 26],
          [x + 15, y + 27],
          [x + 11, y + 25],
          [x + 7, y + 26],
          [x + 6, y + 18],
          [x + 7, y + 13],
        ],
        CHAR[1],
      );
      // Chamusquina profunda en las mordidas quemadas.
      for (const [cx, cy] of [
        [20, 8],
        [21, 9],
        [25, 19],
        [11, 25],
        [7, 25],
        [6, 12],
      ])
        k.px(x + cx, y + cy, CHAR[0]);

      // Halo tostado interior y cuerpo principal de pergamino beige.
      k.poly(
        [
          [x + 7, y + 9],
          [x + 17, y + 8],
          [x + 20, y + 10],
          [x + 24, y + 9],
          [x + 23, y + 16],
          [x + 25, y + 20],
          [x + 23, y + 25],
          [x + 15, y + 26],
          [x + 11, y + 24],
          [x + 8, y + 25],
          [x + 7, y + 18],
          [x + 8, y + 13],
        ],
        PARCH[1],
      );
      k.poly(
        [
          [x + 8, y + 10],
          [x + 16, y + 9],
          [x + 20, y + 11],
          [x + 23, y + 10],
          [x + 22, y + 17],
          [x + 24, y + 20],
          [x + 22, y + 24],
          [x + 15, y + 25],
          [x + 11, y + 23],
          [x + 9, y + 24],
          [x + 8, y + 18],
          [x + 9, y + 13],
        ],
        PARCH[3],
      );
      // Luz calma arriba a la izquierda y sombra leve abajo a la derecha.
      k.rect(x + 9, y + 10, 6, 4, PARCH[4]);
      k.line(x + 9, y + 23, x + 21, y + 24, PARCH[2]);
      k.line(x + 22, y + 14, x + 22, y + 23, PARCH[2]);

      // Renglones de tinta oscura y rubrica carmesi.
      k.rect(x + 10, y + 13, 2, 2, WAX[2]);
      k.line(x + 13, y + 14, x + 20, y + 14, CHAR[2]);
      k.line(x + 10, y + 17, x + 21, y + 17, CHAR[2]);
      k.line(x + 10, y + 20, x + 16, y + 20, CHAR[2]);
      k.line(x + 10, y + 22, x + 15, y + 22, CHAR[2]);

      // Sello de lacre carmesi con cintas en la esquina inferior derecha.
      k.line(x + 19, y + 25, x + 18, y + 26, WAX[1]);
      k.line(x + 21, y + 25, x + 22, y + 26, WAX[2]);
      k.disc(x + 20, y + 22, 3, WAX[1]);
      k.disc(x + 20, y + 22, 2, WAX[2]);
      k.px(x + 19, y + 20, WAX[4]);
      k.px(x + 20, y + 20, WAX[3]);
      k.px(x + 18, y + 21, WAX[3]);
      k.px(x + 20, y + 22, WAX[1]);

      // Empunadura de daga oscura con guarda de puas clavada en el pergamino.
      k.line(x + 13, y + 11, x + 15, y + 11, CHAR[0]);
      k.px(x + 14, y + 10, iron[3]);
      // Guarda curva con puas en los extremos.
      k.line(x + 9, y + 12, x + 14, y + 9, iron[0]);
      k.line(x + 14, y + 9, x + 20, y + 7, iron[0]);
      k.line(x + 9, y + 11, x + 14, y + 8, iron[2]);
      k.line(x + 14, y + 8, x + 20, y + 6, iron[2]);
      k.line(x + 10, y + 11, x + 14, y + 8, iron[3]);
      k.px(x + 9, y + 13, iron[1]);
      k.px(x + 21, y + 8, iron[1]);
      k.px(x + 20, y + 6, iron[4]);
      // Mango oscuro envuelto hacia arriba a la derecha y pomo con gema carmesi.
      k.line(x + 14, y + 8, x + 18, y + 4, CHAR[0]);
      k.line(x + 15, y + 8, x + 19, y + 4, iron[1]);
      k.px(x + 15, y + 7, iron[3]);
      k.px(x + 17, y + 5, iron[3]);
      k.rect(x + 18, y + 3, 3, 2, iron[1]);
      k.px(x + 18, y + 3, iron[3]);
      k.px(x + 19, y + 4, WAX[3]);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
