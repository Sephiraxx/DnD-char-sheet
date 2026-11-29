(function (root) {
  'use strict';
  const Props = root.BoardPixelProps;
  if (!Props) return;

  // Helpers puros compartidos por el lote.
  function drawCandle(k, cx, cy, r, wax, dark, fire) {
    // Cuerpo cilindrico de cera blanca separado del platillo por contorno interno.
    k.disc(cx, cy + 1, r + 1, dark[0]);
    k.disc(cx, cy + 1, r, wax[1]);
    k.disc(cx, cy, r, wax[3]);
    k.ellipse(cx, cy, r, r, wax[2], 1);
    k.line(cx - Math.max(1, r - 1), cy - r + 1, cx, cy - r + 1, wax[4]);
    k.px(cx - r + 1, cy - 1, wax[4]);
    k.px(cx - r + 1, cy, wax[4]);
    // Mecha oscura y llama chica brillante sin tapar el borde blanco de la cera.
    k.px(cx, cy, wax[1]);
    k.px(cx, cy - 1, fire[3]);
    k.px(cx - 1, cy - 1, fire[2]);
    k.px(cx + 1, cy - 1, fire[2]);
    k.px(cx, cy - 2, fire[3]);
    k.px(cx, cy - 1, fire[4]);
    k.px(cx, cy - 3, fire[4]);
  }

  function drawLogEnd(k, cx, cy, r, wood, dark, split) {
    // Corte de madera claro con corteza oscura y anillos suaves.
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        if (split === 'left' && dx < -1) continue;
        if (split === 'right' && dx > 1) continue;
        if (split === 'top' && dy < -1) continue;
        const d = Math.hypot(dx, dy);
        let col = wood[3];
        if (d >= r - 0.85) col = dark[1];
        else if (d >= r - 1.55 && dx + dy > 1) col = wood[1];
        else if (dx + dy < -1 && d < r - 1.1) col = wood[4];
        else if (Math.abs(d - r * 0.45) < 0.55) col = wood[2];
        if ((split === 'left' && dx === -1) || (split === 'right' && dx === 1) || (split === 'top' && dy === -1))
          col = wood[4];
        k.px(cx + dx, cy + dy, col);
      }
    k.px(cx, cy, wood[1]);
  }

  // Yunque: yunque de hierro con cuerno y mesa pulida sobre un tocon redondo de madera.
  Props.register('anvil', {
    draw(s, k) {
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        iron = k.palettes.iron;
      const cx = s.margin + 16,
        cy = s.margin + 16;
      // Tocon de madera redondo con corteza fina y cara superior de madera clara.
      k.ellipse(cx, cy + 2, 11, 10, dark[1]);
      for (let dy = -10; dy <= 10; dy++)
        for (let dx = -11; dx <= 11; dx++) {
          const d = (dx / 11) ** 2 + (dy / 10) ** 2;
          if (d > 1) continue;
          let col = wood[2];
          if (d > 0.78) col = dx + dy < -2 ? dark[3] : dark[1];
          else if (d > 0.52 && d < 0.6) col = wood[1];
          else if (dx + dy < -2) col = wood[3];
          else if (dy > 5) col = wood[1];
          k.px(cx + dx, cy + dy, col);
        }
      k.line(cx - 5, cy - 8, cx + 2, cy - 8, wood[4]);
      k.line(cx - 7, cy - 6, cx - 5, cy - 7, wood[4]);
      // Grieta radial en el tocon y grapas de hierro que sujetan el yunque.
      k.line(cx - 4, cy + 5, cx - 7, cy + 8, dark[1]);
      k.rect(cx - 1, cy - 8, 3, 2, iron[2]);
      k.px(cx - 1, cy - 8, iron[4]);
      k.rect(cx - 1, cy + 7, 3, 2, iron[1]);
      k.px(cx - 1, cy + 7, iron[3]);
      // Sombra breve del yunque sobre la madera del tocon.
      k.rect(cx - 6, cy - 2, 18, 9, dark[1]);
      k.poly(
        [
          [cx - 11, cy + 1],
          [cx - 5, cy - 2],
          [cx - 5, cy + 5],
        ],
        dark[1],
      );
      // Base y cintura del yunque separadas por contorno interno.
      k.rect(cx - 7, cy - 6, 20, 12, iron[0]);
      k.rect(cx - 6, cy - 5, 18, 10, iron[1]);
      // Cuerno conico apuntando a la izquierda con bisel luminoso superior.
      k.poly(
        [
          [cx - 14, cy],
          [cx - 5, cy - 4],
          [cx - 5, cy + 4],
        ],
        iron[0],
      );
      k.poly(
        [
          [cx - 13, cy],
          [cx - 5, cy - 3],
          [cx - 5, cy + 3],
        ],
        iron[2],
      );
      k.line(cx - 12, cy - 1, cx - 6, cy - 3, iron[3]);
      k.line(cx - 11, cy - 1, cx - 6, cy - 2, iron[4]);
      k.line(cx - 12, cy + 1, cx - 6, cy + 3, iron[1]);
      // Mesa superior ancha y gastada por el martillo.
      k.rect(cx - 5, cy - 5, 13, 10, iron[2]);
      k.rect(cx - 4, cy - 4, 11, 7, iron[3]);
      k.line(cx - 4, cy - 4, cx + 6, cy - 4, iron[4]);
      k.line(cx - 4, cy - 3, cx + 3, cy - 3, iron[4]);
      k.line(cx - 5, cy + 4, cx + 7, cy + 4, iron[1]);
      k.line(cx + 7, cy - 4, cx + 7, cy + 4, iron[1]);
      // Escalon entre el cuerno y la mesa.
      k.line(cx - 5, cy - 4, cx - 5, cy + 4, iron[1]);
      k.line(cx - 4, cy - 4, cx - 4, cy + 3, iron[4]);
      // Talon cuadrado a la derecha con ojo cuadrado y orificio redondo.
      k.rect(cx + 8, cy - 4, 5, 8, iron[2]);
      k.line(cx + 8, cy - 4, cx + 12, cy - 4, iron[3]);
      k.line(cx + 8, cy + 3, cx + 12, cy + 3, iron[1]);
      k.line(cx + 12, cy - 3, cx + 12, cy + 3, iron[1]);
      k.rect(cx + 9, cy - 2, 2, 2, iron[0]);
      k.px(cx + 10, cy + 1, iron[0]);
    },
  });

  // Fragua: hogar de sillares de piedra con brasas incandescentes de brillo plano y fuelle lateral.
  Props.register('forge', {
    draw(s, k) {
      const stone = k.palettes.stone,
        iron = k.palettes.iron,
        fire = k.palettes.fire,
        wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        leather = k.palettes.leather,
        brass = k.palettes.brass;
      const x = s.margin + 2,
        y = s.margin + 3;
      // Cuerpo de piedra de la fragua con frente vertical.
      k.rect(x, y + 23, 41, 3, stone[1]);
      k.line(x + 1, y + 23, x + 39, y + 23, stone[2]);
      // Muro trasero de sillares encastrados.
      k.stoneBlock(x, y, 14, 8, stone);
      k.stoneBlock(x + 14, y, 14, 8, stone);
      k.stoneBlock(x + 28, y, 13, 8, stone);
      for (const sx of [x + 14, x + 28]) k.line(sx, y, sx, y + 7, stone[0]);
      // Laterales y borde frontal de piedra alrededor del crisol.
      k.stoneBlock(x, y + 8, 9, 15, stone);
      k.stoneBlock(x + 33, y + 8, 8, 15, stone);
      k.stoneBlock(x + 9, y + 19, 24, 5, stone);
      k.line(x, y + 8, x + 40, y + 8, stone[0]);
      k.line(x + 9, y + 19, x + 32, y + 19, stone[0]);
      // Crisol hundido relleno de carbon oscuro y brasas rojas profundas.
      k.rect(x + 9, y + 8, 24, 11, iron[0]);
      for (const [cx, cy, r, col] of [
        [x + 12, y + 11, 2, stone[1]],
        [x + 29, y + 11, 2, stone[1]],
        [x + 13, y + 16, 2, fire[1]],
        [x + 28, y + 16, 2, fire[1]],
        [x + 21, y + 13, 6, fire[1]],
      ])
        k.disc(cx, cy, r, col);
      // Reflejo calido en las caras internas de la piedra.
      k.line(x + 8, y + 10, x + 8, y + 17, fire[1]);
      k.line(x + 33, y + 10, x + 33, y + 17, fire[1]);
      k.line(x + 14, y + 19, x + 27, y + 19, fire[1]);
      k.line(x + 17, y + 19, x + 24, y + 19, fire[2]);
      // Brillo plano duro y lenguas de fuego en el centro del carbon.
      const fx = x + 21,
        fy = y + 13;
      k.glow(fx, fy, 4, fire);
      k.poly(
        [
          [fx - 4, fy + 1],
          [fx - 1, fy - 4],
          [fx + 2, fy - 3],
          [fx + 4, fy + 1],
          [fx, fy + 3],
        ],
        fire[3],
      );
      k.disc(fx, fy, 2, fire[4]);
      k.px(fx + 1, fy - 1, fire[4]);
      // Barra de hierro al rojo apoyada en el borde izquierdo de la fragua.
      k.line(x + 3, y + 22, x + 15, y + 15, iron[1]);
      k.line(x + 3, y + 21, x + 14, y + 14, iron[3]);
      k.line(x + 13, y + 15, x + 16, y + 13, fire[3]);
      k.px(x + 16, y + 13, fire[4]);
      // Tobera metalica que une el fuelle con la fragua.
      k.rect(x + 39, y + 12, 8, 4, iron[1]);
      k.line(x + 39, y + 12, x + 46, y + 12, iron[3]);
      k.rect(x + 43, y + 11, 3, 6, brass[2]);
      k.line(x + 43, y + 11, x + 45, y + 11, brass[4]);
      k.line(x + 43, y + 16, x + 45, y + 16, brass[1]);
      // Fuelle de cuero y madera a la derecha con manijas.
      const bx = x + 46,
        by = y + 14;
      k.poly(
        [
          [bx, by - 3],
          [bx + 9, by - 9],
          [bx + 13, by - 5],
          [bx + 13, by + 6],
          [bx + 9, by + 10],
          [bx, by + 4],
        ],
        leather[1],
      );
      k.line(bx + 2, by - 4, bx + 9, by - 8, leather[3]);
      k.line(bx + 2, by + 4, bx + 9, by + 9, leather[2]);
      k.poly(
        [
          [bx + 1, by - 2],
          [bx + 8, by - 7],
          [bx + 12, by - 4],
          [bx + 12, by + 4],
          [bx + 8, by + 7],
          [bx + 1, by + 2],
        ],
        wood[2],
      );
      k.line(bx + 2, by - 2, bx + 8, by - 6, wood[4]);
      k.line(bx + 8, by - 6, bx + 11, by - 3, wood[3]);
      k.line(bx + 2, by + 2, bx + 8, by + 6, dark[1]);
      k.line(bx + 8, by + 6, bx + 11, by + 3, dark[1]);
      // Valvula central y tachuelas de laton en la tapa del fuelle.
      k.disc(bx + 8, by, 2, dark[1]);
      k.px(bx + 7, by - 1, wood[3]);
      for (const [rx, ry] of [
        [bx + 4, by - 2],
        [bx + 8, by - 5],
        [bx + 10, by - 2],
        [bx + 8, by + 5],
        [bx + 4, by + 2],
      ])
        k.px(rx, ry, brass[4]);
      // Dos mangos de madera sobresaliendo a la derecha.
      k.rect(bx + 12, by - 3, 4, 2, dark[2]);
      k.line(bx + 12, by - 3, bx + 15, by - 3, wood[3]);
      k.rect(bx + 12, by + 1, 4, 2, dark[1]);
      k.line(bx + 12, by + 1, bx + 15, by + 1, dark[3]);
    },
  });

  // Armero: bastidor de madera con dos espadas, una lanza y un hacha de guerra apoyadas.
  Props.register('rack', {
    draw(s, k) {
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        iron = k.palettes.iron,
        gold = k.palettes.gold,
        red = k.palettes.clothRed,
        leather = k.palettes.leather;
      const x = s.margin + 4,
        y = s.margin + 5,
        w = 56;
      // Bastidor trasero superior, travesano inferior y parantes laterales.
      k.rect(x, y + 18, w, 5, dark[1]);
      k.rect(x + 1, y + 18, w - 2, 3, wood[2]);
      k.line(x + 1, y + 18, x + w - 2, y + 18, wood[4]);
      k.line(x + 1, y + 21, x + w - 2, y + 21, dark[1]);
      k.rect(x, y, w, 5, dark[1]);
      k.rect(x + 1, y, w - 2, 3, wood[2]);
      k.line(x + 1, y, x + w - 2, y, wood[4]);
      k.line(x + 1, y + 3, x + w - 2, y + 3, dark[1]);
      for (const px of [x, x + w - 4]) {
        k.rect(px, y - 1, 4, 25, dark[2]);
        k.line(px, y - 1, px + 3, y - 1, dark[4]);
        k.line(px, y - 1, px, y + 23, dark[3]);
        k.line(px + 3, y, px + 3, y + 23, dark[1]);
        k.line(px, y + 23, px + 3, y + 23, dark[1]);
      }
      // Espada larga (izquierda): pomo dorado, empuñadura de cuero, guarda y hoja larga.
      const s1 = x + 10;
      k.rect(s1 - 1, y - 1, 3, 2, gold[2]);
      k.px(s1 - 1, y - 1, gold[4]);
      k.rect(s1, y + 1, 2, 4, leather[2]);
      k.px(s1, y + 1, leather[3]);
      k.rect(s1 - 4, y + 5, 9, 2, gold[2]);
      k.line(s1 - 4, y + 5, s1 + 4, y + 5, gold[4]);
      k.line(s1 - 3, y + 6, s1 + 4, y + 6, gold[1]);
      k.rect(s1 - 1, y + 7, 3, 16, iron[2]);
      k.line(s1 - 1, y + 7, s1 - 1, y + 21, iron[4]);
      k.line(s1, y + 7, s1, y + 22, iron[3]);
      k.line(s1 + 1, y + 7, s1 + 1, y + 21, iron[1]);
      k.px(s1, y + 23, iron[3]);
      // Espada ancha (centro-izquierda): pomo de hierro, empuñadura roja y hoja con canal.
      const s2 = x + 22;
      k.rect(s2 - 1, y, 3, 2, iron[3]);
      k.px(s2 - 1, y, iron[4]);
      k.rect(s2, y + 2, 2, 4, red[2]);
      k.px(s2, y + 2, red[3]);
      k.rect(s2 - 4, y + 6, 9, 2, iron[2]);
      k.line(s2 - 4, y + 6, s2 + 4, y + 6, iron[4]);
      k.line(s2 - 3, y + 7, s2 + 4, y + 7, iron[1]);
      k.rect(s2 - 1, y + 8, 4, 13, iron[2]);
      k.line(s2 - 1, y + 8, s2 - 1, y + 19, iron[4]);
      k.line(s2, y + 8, s2, y + 18, iron[1]);
      k.line(s2 + 1, y + 8, s2 + 1, y + 20, iron[3]);
      k.line(s2 + 2, y + 8, s2 + 2, y + 19, iron[1]);
      k.rect(s2, y + 21, 2, 2, iron[3]);
      // Lanza (centro-derecha): asta larga separada de los travesaños y punta foliada de acero.
      const sp = x + 34;
      k.line(sp - 1, y + 4, sp - 1, y + 24, dark[0]);
      k.line(sp + 2, y + 4, sp + 2, y + 24, dark[0]);
      k.rect(sp, y + 4, 2, 21, wood[2]);
      k.line(sp, y + 4, sp, y + 24, wood[4]);
      k.line(sp + 1, y + 4, sp + 1, y + 24, wood[1]);
      k.rect(sp - 1, y + 3, 4, 2, iron[1]);
      k.px(sp - 1, y + 3, iron[3]);
      k.poly(
        [
          [sp, y - 4],
          [sp + 3, y + 1],
          [sp + 2, y + 3],
          [sp - 1, y + 3],
          [sp - 2, y + 1],
        ],
        iron[2],
      );
      k.line(sp, y - 4, sp - 1, y + 2, iron[4]);
      k.line(sp, y - 3, sp, y + 2, iron[3]);
      k.line(sp + 2, y + 1, sp + 1, y + 3, iron[1]);
      // Hacha de guerra (derecha): asta de madera oscura y hoja curva libre entre los travesaños.
      const ax = x + 43;
      k.line(ax - 1, y, ax - 1, y + 23, dark[0]);
      k.rect(ax, y, 2, 24, dark[2]);
      k.line(ax, y, ax, y + 23, wood[3]);
      k.line(ax + 1, y, ax + 1, y + 23, dark[1]);
      k.rect(ax - 1, y + 9, 4, 4, iron[1]);
      k.px(ax - 1, y + 9, iron[3]);
      k.poly(
        [
          [ax + 2, y + 9],
          [ax + 7, y + 6],
          [ax + 9, y + 9],
          [ax + 9, y + 13],
          [ax + 7, y + 16],
          [ax + 2, y + 13],
        ],
        iron[2],
      );
      k.line(ax + 3, y + 9, ax + 7, y + 6, iron[3]);
      k.line(ax + 7, y + 7, ax + 8, y + 13, iron[4]);
      k.line(ax + 8, y + 9, ax + 8, y + 13, iron[4]);
      k.line(ax + 3, y + 13, ax + 7, y + 15, iron[1]);
    },
  });

  // Leña: pila de troncos partidos con corteza oscura y extremos redondos de veta clara.
  Props.register('woodpile', {
    draw(s, k) {
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark;
      const x = s.margin,
        y = s.margin;
      // Dos estacas laterales de contencion.
      for (const sx of [x + 3, x + 26]) {
        k.rect(sx, y + 8, 3, 17, dark[1]);
        k.line(sx, y + 8, sx, y + 23, dark[3]);
        k.rect(sx, y + 7, 3, 2, wood[3]);
        k.px(sx, y + 7, wood[4]);
      }
      // Hilera inferior: tres troncos paralelos de largos levemente escalonados.
      for (const [lx, topY, split] of [
        [x + 9, y + 6, 'none'],
        [x + 16, y + 5, 'none'],
        [x + 23, y + 7, 'left'],
      ]) {
        const len = y + 23 - topY;
        k.rect(lx - 4, topY, 8, len, dark[1]);
        k.rect(lx - 3, topY, 6, len - 1, dark[2]);
        k.line(lx - 2, topY, lx - 2, y + 21, dark[3]);
        k.line(lx - 1, topY + 1, lx - 1, y + 20, wood[2]);
        if (split === 'left') k.rect(lx - 3, topY + 1, 2, len - 3, wood[3]);
        drawLogEnd(k, lx, y + 23, 4, wood, dark, split);
      }
      // Hilera intermedia: dos troncos partidos apoyados en los huecos.
      for (const [lx, topY, split] of [
        [x + 12, y + 4, 'right'],
        [x + 20, y + 6, 'none'],
      ]) {
        const len = y + 17 - topY;
        k.rect(lx - 4, topY, 8, len + 1, dark[0]);
        k.rect(lx - 3, topY, 6, len, dark[2]);
        k.line(lx - 2, topY, lx - 2, y + 16, wood[2]);
        k.line(lx - 1, topY, lx - 1, y + 15, wood[3]);
        if (split === 'right') {
          k.rect(lx + 1, topY + 1, 2, len - 2, wood[3]);
          k.line(lx + 1, topY + 1, lx + 1, y + 15, wood[4]);
        }
        drawLogEnd(k, lx, y + 17, 4, wood, dark, split);
      }
      // Tronco superior partido coronando la pila con cara hendida clara.
      const tx = x + 16;
      k.rect(tx - 4, y + 3, 8, 10, dark[0]);
      k.rect(tx - 3, y + 3, 6, 9, wood[2]);
      k.line(tx - 2, y + 3, tx - 2, y + 11, wood[4]);
      k.line(tx - 1, y + 3, tx - 1, y + 11, wood[3]);
      k.line(tx + 2, y + 3, tx + 2, y + 11, dark[1]);
      drawLogEnd(k, tx, y + 12, 4, wood, dark, 'top');
    },
  });

  // Columna: capitel redondo de piedra visto desde arriba con anillos tallados y brillo cenital.
  Props.register('pillar', {
    draw(s, k) {
      const stone = k.palettes.stone;
      const cx = s.margin + 16,
        cy = s.margin + 15;
      // Canto inferior del fuste redondo para dar altura cenital.
      k.ellipse(cx, cy + 2, 12, 12, stone[1]);
      // Capitel redondo escalonado con anillos concentricos y acanaladuras suaves.
      for (let dy = -12; dy <= 12; dy++)
        for (let dx = -12; dx <= 12; dx++) {
          const d = Math.hypot(dx, dy);
          if (d > 12.1) continue;
          const diag = dx + dy;
          let col = stone[2];
          if (d > 10.1) {
            // Moldura exterior del capitel con muescas sutiles de estria.
            col = diag < -5 ? stone[3] : diag > 6 ? stone[1] : stone[2];
            if ((Math.abs(dx) <= 1 || Math.abs(dy) <= 1) && d > 11) col = stone[1];
          } else if (d > 8.9) {
            // Surco concavo del primer anillo.
            col = diag < 0 ? stone[1] : stone[3];
          } else if (d > 6.4) {
            // Anillo intermedio elevado.
            col = diag < -3 ? stone[3] : diag > 4 ? stone[1] : stone[2];
          } else if (d > 5.2) {
            // Segundo surco fino.
            col = diag < 0 ? stone[1] : stone[3];
          } else {
            // Corona central calma con faceta luminosa arriba a la izquierda.
            col = diag < -2 ? stone[3] : diag > 3 ? stone[1] : stone[2];
          }
          k.px(cx + dx, cy + dy, col);
        }
      // Brillo palido limpio en los arcos del cuadrante superior izquierdo.
      for (let dy = -11; dy <= 0; dy++)
        for (let dx = -11; dx <= 0; dx++) {
          const d = Math.hypot(dx, dy);
          if (dx + dy < -9 && d >= 10.2 && d <= 11.4) k.px(cx + dx, cy + dy, stone[4]);
          if (dx + dy < -6 && d >= 6.7 && d <= 7.8) k.px(cx + dx, cy + dy, stone[4]);
          if (dx + dy < -2 && d >= 2.2 && d <= 3.7) k.px(cx + dx, cy + dy, stone[4]);
        }
      // Pequeña fisura discreta en el borde sudeste.
      k.line(cx + 6, cy + 5, cx + 10, cy + 8, stone[0]);
    },
  });

  // Estatua: figura encapuchada de piedra clara con lanza diagonal sobre un pedestal oscuro.
  Props.register('statue', {
    draw(s, k) {
      const stone = k.palettes.stone,
        moss = k.palettes.foliage;
      const x = s.margin,
        y = s.margin;
      // Pedestal cuadrado (24x24) de piedra oscura con frente vertical breve y borde biselado.
      k.rect(x + 4, y + 25, 24, 3, stone[1]);
      k.line(x + 4, y + 25, x + 27, y + 25, stone[0]);
      k.line(x + 5, y + 26, x + 15, y + 26, stone[2]);
      // Cara superior oscura del pedestal con luz arriba-izquierda y sombra abajo-derecha.
      k.rect(x + 4, y + 4, 24, 21, stone[1]);
      k.line(x + 4, y + 4, x + 26, y + 4, stone[3]);
      k.line(x + 4, y + 4, x + 4, y + 24, stone[3]);
      k.line(x + 4, y + 4, x + 10, y + 4, stone[4]);
      k.line(x + 4, y + 4, x + 4, y + 10, stone[4]);
      k.line(x + 5, y + 5, x + 25, y + 5, stone[2]);
      k.line(x + 5, y + 5, x + 5, y + 23, stone[2]);
      k.line(x + 26, y + 5, x + 26, y + 24, stone[0]);
      k.line(x + 27, y + 4, x + 27, y + 24, stone[1]);
      // Toque sutil de musgo y fisura de desgaste en las esquinas del pedestal.
      k.px(x + 6, y + 6, moss[2]);
      k.px(x + 7, y + 6, moss[1]);
      k.px(x + 6, y + 7, moss[1]);
      k.line(x + 23, y + 21, x + 25, y + 23, stone[0]);
      // Sombra proyectada de la figura y la lanza hacia abajo-derecha dejando visible el pedestal.
      k.ellipse(x + 17, y + 18, 6, 4, stone[0]);
      k.ellipse(x + 17, y + 22, 4, 2, stone[0]);
      k.disc(x + 17, y + 13, 3.5, stone[0]);
      k.line(x + 13, y + 24, x + 24, y + 13, stone[0]);
      // Tunica y torso esculpido (cintura mas angosta que los hombros para leer la figura de pie).
      k.poly(
        [
          [x + 11, y + 15],
          [x + 18, y + 15],
          [x + 19, y + 21],
          [x + 17, y + 23],
          [x + 12, y + 23],
          [x + 10, y + 21],
        ],
        stone[0],
      );
      k.poly(
        [
          [x + 12, y + 15],
          [x + 17, y + 15],
          [x + 18, y + 20],
          [x + 16, y + 22],
          [x + 13, y + 22],
          [x + 11, y + 20],
        ],
        stone[3],
      );
      k.line(x + 12, y + 16, x + 12, y + 21, stone[4]);
      k.line(x + 15, y + 17, x + 15, y + 22, stone[2]);
      k.line(x + 17, y + 16, x + 17, y + 21, stone[2]);
      // Hombros anchos esculpidos flanqueando la cabeza, completamente visibles.
      k.ellipse(x + 14, y + 14, 8, 4, stone[0]);
      k.disc(x + 9, y + 14, 3.5, stone[0]);
      k.disc(x + 19, y + 13, 3.5, stone[0]);
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -7; dx <= 7; dx++) {
          if ((dx / 7) ** 2 + (dy / 3.2) ** 2 > 1) continue;
          let col = stone[3];
          if (dx + dy < -1) col = stone[4];
          else if (dx + dy > 4 || dy > 2) col = stone[2];
          k.px(x + 14 + dx, y + 14 + dy, col);
        }
      // Hombrera izquierda con plano de luz palida arriba-izquierda.
      k.disc(x + 9, y + 14, 2.5, stone[3]);
      k.rect(x + 7, y + 12, 3, 2, stone[4]);
      k.px(x + 7, y + 14, stone[4]);
      k.line(x + 8, y + 16, x + 10, y + 16, stone[2]);
      // Hombrera derecha clara y despejada antes del brazo extendido.
      k.disc(x + 19, y + 13, 2.5, stone[3]);
      k.rect(x + 17, y + 11, 3, 2, stone[4]);
      k.line(x + 18, y + 15, x + 21, y + 15, stone[2]);
      // Brazo izquierdo extendido hacia adelante-abajo con muesca oscura junto al torso.
      k.poly(
        [
          [x + 6, y + 15],
          [x + 9, y + 15],
          [x + 12, y + 22],
          [x + 9, y + 24],
          [x + 6, y + 20],
        ],
        stone[0],
      );
      k.poly(
        [
          [x + 7, y + 15],
          [x + 8, y + 16],
          [x + 11, y + 22],
          [x + 9, y + 23],
          [x + 7, y + 19],
        ],
        stone[3],
      );
      k.line(x + 7, y + 15, x + 7, y + 19, stone[4]);
      k.line(x + 8, y + 19, x + 10, y + 22, stone[4]);
      k.line(x + 9, y + 18, x + 11, y + 21, stone[2]);
      // Brazo derecho saliendo del hombro hacia afuera-derecha para sujetar el asta.
      k.poly(
        [
          [x + 19, y + 12],
          [x + 24, y + 11],
          [x + 25, y + 15],
          [x + 20, y + 16],
        ],
        stone[0],
      );
      k.poly(
        [
          [x + 20, y + 12],
          [x + 23, y + 12],
          [x + 24, y + 14],
          [x + 20, y + 15],
        ],
        stone[3],
      );
      k.line(x + 20, y + 12, x + 23, y + 12, stone[4]);
      k.line(x + 20, y + 14, x + 23, y + 14, stone[2]);
      // Lanza tallada en diagonal continua (x + y = 35): rompe la silueta de hombros y pedestal.
      k.line(x + 5, y + 29, x + 27, y + 7, stone[0]);
      k.line(x + 7, y + 30, x + 28, y + 9, stone[0]);
      k.line(x + 6, y + 29, x + 27, y + 8, stone[4]);
      k.line(x + 6, y + 30, x + 27, y + 9, stone[2]);
      // Regaton sobresaliendo en la esquina inferior izquierda.
      k.rect(x + 5, y + 29, 2, 2, stone[3]);
      k.px(x + 5, y + 29, stone[4]);
      k.px(x + 6, y + 30, stone[2]);
      // Punta foliada de lanza sobresaliendo mas alla del pedestal.
      k.poly(
        [
          [x + 31, y + 4],
          [x + 30, y + 8],
          [x + 28, y + 9],
          [x + 26, y + 7],
          [x + 27, y + 5],
        ],
        stone[0],
      );
      k.poly(
        [
          [x + 31, y + 4],
          [x + 29, y + 8],
          [x + 27, y + 8],
          [x + 27, y + 6],
        ],
        stone[3],
      );
      k.line(x + 31, y + 4, x + 27, y + 6, stone[4]);
      k.px(x + 31, y + 4, stone[4]);
      k.line(x + 29, y + 8, x + 27, y + 8, stone[2]);
      // Dos manos de piedra cerradas sobre el asta conectadas limpiamente a las muñecas.
      k.px(x + 10, y + 22, stone[4]);
      k.px(x + 11, y + 22, stone[4]);
      k.px(x + 11, y + 23, stone[3]);
      k.px(x + 12, y + 23, stone[2]);
      k.px(x + 13, y + 23, stone[0]);
      k.px(x + 12, y + 24, stone[0]);
      k.px(x + 22, y + 12, stone[4]);
      k.px(x + 23, y + 12, stone[3]);
      k.px(x + 22, y + 13, stone[3]);
      k.px(x + 23, y + 13, stone[2]);
      k.px(x + 24, y + 13, stone[0]);
      k.px(x + 23, y + 14, stone[0]);
      // Cabeza redonda con capucha tallada mirando al sur, claramente separada de los hombros.
      k.disc(x + 14, y + 10, 4.4, stone[0]);
      k.line(x + 13, y + 5, x + 15, y + 5, stone[0]);
      k.px(x + 12, y + 6, stone[0]);
      k.px(x + 16, y + 6, stone[0]);
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          if (dx * dx + dy * dy > 11.5) continue;
          let col = stone[3];
          if (dx + dy <= -1) col = stone[4];
          else if (dx + dy >= 3) col = stone[2];
          k.px(x + 14 + dx, y + 10 + dy, col);
        }
      // Punta suave de la capucha centrada detras de la coronilla y rostro en sombra al frente.
      k.px(x + 13, y + 6, stone[4]);
      k.px(x + 14, y + 6, stone[4]);
      k.px(x + 15, y + 6, stone[3]);
      k.line(x + 13, y + 12, x + 15, y + 12, stone[1]);
      k.px(x + 14, y + 13, stone[3]);
      k.px(x + 13, y + 13, stone[1]);
      k.px(x + 15, y + 13, stone[1]);
    },
  });

  // Altar: bloque ancho de piedra con paño rojo ribeteado, simbolo sagrado dorado y velas.
  Props.register('altar', {
    draw(s, k) {
      const stone = k.palettes.stone,
        red = k.palettes.clothRed,
        gold = k.palettes.gold,
        wax = k.palettes.clothWhite,
        fire = k.palettes.fire;
      const x = s.margin + 4,
        y = s.margin + 4,
        w = 56,
        h = 20;
      // Frente vertical tallado del altar de piedra.
      k.rect(x + 1, y + h, w - 2, 4, stone[1]);
      k.line(x + 2, y + h + 1, x + w - 3, y + h + 1, stone[2]);
      k.rect(x + 4, y + h + 1, 14, 2, stone[0]);
      k.rect(x + w - 18, y + h + 1, 14, 2, stone[0]);
      // Mesa superior de piedra con bisel limpio y juntas discretas.
      k.stoneBlock(x, y, w, h, stone);
      k.line(x + 17, y + 2, x + 17, y + h - 3, stone[1]);
      k.line(x + 18, y + 2, x + 18, y + h - 3, stone[3]);
      k.line(x + w - 18, y + 2, x + w - 18, y + h - 3, stone[1]);
      k.line(x + w - 17, y + 2, x + w - 17, y + h - 3, stone[3]);
      // Paño rojo central que cae ligeramente sobre el frente del altar.
      const rx = x + Math.floor(w / 2) - 9,
        rw = 18;
      k.cloth(rx, y, rw, h + 5, red);
      k.line(rx, y + h, rx + rw - 1, y + h, red[1]);
      k.line(rx + 1, y + h + 1, rx + rw - 2, y + h + 1, red[2]);
      k.line(rx, y + h + 4, rx + rw - 1, y + h + 4, gold[2]);
      for (let i = 1; i < rw - 1; i += 3) k.px(rx + i, y + h + 4, gold[4]);
      // Galones dorados en los bordes del paño.
      k.line(rx + 1, y + 1, rx + 1, y + h + 3, gold[3]);
      k.line(rx + rw - 2, y + 1, rx + rw - 2, y + h + 3, gold[2]);
      // Simbolo sagrado dorado (cruz solar) en el centro del paño.
      const cx = x + Math.floor(w / 2),
        cy = y + 10;
      k.rect(cx - 1, cy - 6, 3, 13, red[0]);
      k.rect(cx - 5, cy - 2, 11, 3, red[0]);
      k.rect(cx - 1, cy - 6, 2, 12, gold[3]);
      k.rect(cx - 5, cy - 2, 10, 2, gold[3]);
      k.line(cx - 1, cy - 6, cx - 1, cy + 4, gold[4]);
      k.line(cx - 5, cy - 2, cx + 3, cy - 2, gold[4]);
      k.px(cx + 1, cy + 5, gold[1]);
      k.px(cx + 4, cy - 1, gold[1]);
      // Rayos diagonales breves del simbolo sagrado.
      for (const [dx, dy] of [
        [-3, -4],
        [2, -4],
        [-3, 1],
        [2, 1],
      ])
        k.px(cx + dx, cy + dy, gold[4]);
      // Dos juegos de velas en candeleros de laton a izquierda y derecha.
      for (const bx of [x + 9, x + w - 10]) {
        const by = y + 10;
        k.disc(bx + 1, by + 1, 4, stone[1]);
        k.disc(bx, by, 4, gold[1]);
        k.disc(bx, by, 3, gold[2]);
        k.line(bx - 2, by - 3, bx + 1, by - 3, gold[4]);
        k.disc(bx - 1, by, 2, wax[3]);
        k.px(bx - 2, by - 1, wax[4]);
        k.px(bx - 1, by - 1, fire[3]);
        k.px(bx - 1, by - 2, fire[4]);
        k.rect(bx + 1, by, 2, 2, wax[3]);
        k.px(bx + 1, by, wax[4]);
        k.px(bx + 2, by - 1, fire[3]);
        k.px(bx + 2, by - 2, fire[4]);
      }
    },
  });

  // Trono: respaldo alto tallado al borde superior, molduras doradas y almohadon rojo.
  Props.register('throne', {
    draw(s, k) {
      const dark = k.palettes.woodDark,
        gold = k.palettes.gold,
        red = k.palettes.clothRed;
      const x = s.margin + 5,
        y = s.margin + 3,
        w = 22;
      // Patas delanteras y faldón tallado con borde dorado.
      k.rect(x + 1, y + 22, w - 2, 4, dark[1]);
      k.line(x + 2, y + 24, x + w - 3, y + 24, gold[2]);
      k.line(x + 4, y + 24, x + 9, y + 24, gold[3]);
      for (const fx of [x, x + w - 4]) {
        k.rect(fx, y + 23, 4, 4, gold[1]);
        k.rect(fx, y + 23, 3, 3, gold[2]);
        k.px(fx, y + 23, gold[4]);
      }
      // Asiento y almohadon rojo mullido con boton discreto.
      k.rect(x + 2, y + 8, w - 4, 15, dark[1]);
      const cx = x + 4,
        cy = y + 9,
        cw = w - 8,
        ch = 13;
      k.rect(cx, cy, cw, ch, red[2]);
      k.line(cx, cy, cx + cw - 1, cy, red[0]);
      k.line(cx, cy + 1, cx + cw - 1, cy + 1, red[1]);
      k.rect(cx + 1, cy + 2, cw - 3, ch - 4, red[3]);
      k.rect(cx + 2, cy + 3, cw - 5, ch - 6, red[2]);
      k.line(cx + 1, cy + 2, cx + cw - 3, cy + 2, red[4]);
      k.line(cx + 1, cy + 2, cx + 1, cy + ch - 3, red[3]);
      k.line(cx + 1, cy + ch - 1, cx + cw - 1, cy + ch - 1, red[1]);
      k.line(cx + cw - 1, cy + 2, cx + cw - 1, cy + ch - 1, red[1]);
      // Cuatro botones discretos del tapizado con luz coherente arriba a la izquierda.
      for (const [bx, by, hi] of [
        [cx + 4, cy + 5, red[4]],
        [cx + cw - 5, cy + 5, red[3]],
        [cx + 4, cy + ch - 4, red[3]],
        [cx + cw - 5, cy + ch - 4, red[3]],
      ]) {
        k.px(bx, by, red[1]);
        k.px(bx - 1, by - 1, hi);
      }
      // Apoyabrazos laterales con galon dorado y remates al frente.
      for (const ax of [x, x + w - 4]) {
        k.rect(ax, y + 8, 4, 15, dark[2]);
        k.line(ax + 1, y + 8, ax + 1, y + 21, gold[3]);
        k.line(ax + 2, y + 8, ax + 2, y + 21, gold[2]);
        k.px(ax + 1, y + 9, gold[4]);
        k.line(ax + 3, y + 8, ax + 3, y + 22, dark[1]);
        k.rect(ax, y + 20, 4, 3, gold[2]);
        k.line(ax, y + 20, ax + 2, y + 20, gold[4]);
        k.line(ax, y + 22, ax + 3, y + 22, gold[1]);
      }
      // Respaldo alto tallado a lo largo del borde superior con cresta dorada.
      k.rect(x - 1, y + 1, w + 2, 7, dark[2]);
      k.line(x - 1, y + 1, x + w, y + 1, gold[3]);
      k.line(x - 1, y + 2, x + w, y + 2, gold[2]);
      k.line(x - 1, y + 7, x + w, y + 7, dark[0]);
      k.line(x + w, y + 2, x + w, y + 7, dark[1]);
      // Corona tallada central en lo alto del respaldo.
      k.rect(x + 6, y - 1, 10, 4, gold[2]);
      k.line(x + 6, y - 1, x + 15, y - 1, gold[4]);
      k.rect(x + 9, y - 2, 4, 3, gold[3]);
      k.line(x + 9, y - 2, x + 11, y - 2, gold[4]);
      k.rect(x + 8, y + 3, 6, 3, red[2]);
      k.px(x + 10, y + 4, gold[4]);
      // Remates dorados en las dos esquinas del respaldo.
      for (const px of [x - 1, x + w - 2]) {
        k.rect(px, y, 3, 8, dark[2]);
        k.rect(px, y - 1, 3, 3, gold[2]);
        k.line(px, y - 1, px + 1, y - 1, gold[4]);
        k.px(px, y, gold[4]);
        k.line(px + 2, y + 1, px + 2, y + 7, dark[1]);
      }
    },
  });

  // Sarcofago: tapa biselada de piedra con cruz en relieve y borde descascarado.
  Props.register('coffin', {
    draw(s, k) {
      const stone = k.palettes.stone;
      const x = s.margin + 4,
        y = s.margin + 3,
        w = 24,
        h = 56;
      // Basamento rectangular de piedra con frente inferior oscuro.
      k.rect(x, y + h, w, 2, stone[1]);
      k.stoneBlock(x, y, w, h, stone);
      // Linea de separacion de la tapa pesada.
      const lx = x + 3,
        ly = y + 3,
        lw = w - 6,
        lh = h - 6;
      k.rect(lx - 1, ly - 1, lw + 2, lh + 2, stone[0]);
      // Tapa biselada con planos inclinados arriba/izquierda claros y abajo/derecha oscuros.
      k.rect(lx, ly, lw, lh, stone[2]);
      k.rect(lx, ly, lw, 3, stone[3]);
      k.rect(lx, ly, 3, lh, stone[3]);
      k.line(lx, ly, lx + lw - 2, ly, stone[4]);
      k.line(lx, ly, lx, ly + lh - 2, stone[4]);
      k.rect(lx + lw - 3, ly + 2, 3, lh - 2, stone[1]);
      k.rect(lx + 2, ly + lh - 3, lw - 2, 3, stone[1]);
      // Plano superior calmo de la tapa.
      k.rect(lx + 3, ly + 3, lw - 6, lh - 6, stone[2]);
      k.line(lx + 3, ly + 3, lx + lw - 4, ly + 3, stone[3]);
      k.line(lx + 3, ly + 3, lx + 3, ly + lh - 4, stone[3]);
      k.line(lx + 4, ly + lh - 4, lx + lw - 4, ly + lh - 4, stone[1]);
      k.line(lx + lw - 4, ly + 4, lx + lw - 4, ly + lh - 4, stone[1]);
      // Cruz tallada en relieve a lo largo de la tapa.
      const cx = lx + Math.floor(lw / 2);
      k.rect(cx - 1, ly + 9, 4, 32, stone[1]);
      k.rect(cx - 4, ly + 17, 10, 4, stone[1]);
      k.rect(cx - 2, ly + 8, 4, 32, stone[3]);
      k.rect(cx - 5, ly + 16, 10, 4, stone[3]);
      k.line(cx - 2, ly + 8, cx - 2, ly + 38, stone[4]);
      k.line(cx - 2, ly + 8, cx + 1, ly + 8, stone[4]);
      k.line(cx - 5, ly + 16, cx + 4, ly + 16, stone[4]);
      k.line(cx - 5, ly + 16, cx - 5, ly + 19, stone[4]);
      k.line(cx + 1, ly + 9, cx + 1, ly + 39, stone[2]);
      k.line(cx - 4, ly + 19, cx + 4, ly + 19, stone[2]);
      // Borde inferior derecho descascarado con muesca limpia, grieta y esquirlas.
      k.poly(
        [
          [lx + lw - 5, ly + lh - 1],
          [lx + lw - 3, ly + lh - 6],
          [lx + lw, ly + lh - 9],
          [lx + lw, ly + lh],
        ],
        stone[0],
      );
      k.line(lx + lw - 4, ly + lh - 5, lx + lw - 1, ly + lh - 8, stone[4]);
      k.line(lx + lw - 5, ly + lh - 2, lx + lw - 4, ly + lh - 5, stone[3]);
      k.line(lx + lw - 4, ly + lh - 6, lx + lw - 7, ly + lh - 8, stone[0]);
      k.line(lx + lw - 7, ly + lh - 8, lx + lw - 8, ly + lh - 11, stone[1]);
      // Esquirlas de piedra desprendidas sobre la esquina del basamento.
      k.rect(lx + lw - 1, ly + lh - 4, 2, 2, stone[3]);
      k.px(lx + lw, ly + lh - 3, stone[1]);
      k.rect(lx + lw - 3, ly + lh + 1, 2, 1, stone[4]);
      k.px(lx + lw + 1, ly + lh - 1, stone[3]);
    },
  });

  // Brasero: cuenco metalico sobre cuatro patas abiertas con llamas vivas y brillo plano duro.
  Props.register('brazier', {
    draw(s, k) {
      const iron = k.palettes.iron,
        brass = k.palettes.brass,
        fire = k.palettes.fire;
      const cx = s.margin + 16,
        cy = s.margin + 16;
      // Cuatro patas de hierro abiertas en diagonal.
      for (const [dx, dy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        k.line(cx + dx * 7, cy + dy * 7, cx + dx * 12, cy + dy * 12, iron[1]);
        k.line(cx + dx * 7, cy + dy * 7 - 1, cx + dx * 11, cy + dy * 11 - 1, dx < 0 ? iron[3] : iron[2]);
        k.rect(cx + dx * 11 - 1, cy + dy * 11 - 1, 3, 3, iron[1]);
        k.px(cx + dx * 11 - 1, cy + dy * 11 - 1, dx < 0 && dy < 0 ? iron[4] : iron[3]);
      }
      // Cuerpo inferior y cuenco metalico redondo con remaches de bronce.
      k.ellipse(cx, cy + 2, 10, 10, iron[0]);
      k.disc(cx, cy + 1, 10, iron[1]);
      k.disc(cx, cy, 10, iron[2]);
      k.ellipse(cx, cy, 10, 10, iron[3], 2);
      k.ellipse(cx + 1, cy + 1, 9, 9, iron[1], 1);
      for (let dy = -10; dy <= 0; dy++)
        for (let dx = -10; dx <= 2; dx++) {
          const d = Math.hypot(dx, dy);
          if (d >= 8.4 && d <= 9.8 && dx + dy < -8) k.px(cx + dx, cy + dy, iron[4]);
        }
      for (const [rx, ry] of [
        [-7, -7],
        [6, -7],
        [-7, 6],
        [6, 6],
      ])
        k.rivet(cx + rx, cy + ry, brass);
      // Interior hundido de brasas encendidas.
      k.disc(cx, cy, 7, iron[0]);
      k.disc(cx, cy, 6, fire[1]);
      // Brillo plano duro y llamas escalonadas vivas.
      k.glow(cx, cy, 4, fire);
      k.poly(
        [
          [cx - 4, cy + 2],
          [cx - 3, cy - 3],
          [cx, cy - 5],
          [cx + 3, cy - 3],
          [cx + 4, cy + 2],
          [cx + 1, cy + 4],
          [cx - 2, cy + 4],
        ],
        fire[3],
      );
      k.disc(cx, cy, 2, fire[4]);
      k.px(cx, cy - 3, fire[4]);
      k.px(cx - 2, cy - 1, fire[4]);
      k.px(cx + 2, cy, fire[4]);
    },
  });

  // Candelabro: grupo de velas sobre un platillo de bronce con chorreaduras de cera y llamas.
  Props.register('candles', {
    draw(s, k) {
      const brass = k.palettes.brass,
        wax = k.palettes.clothWhite,
        fire = k.palettes.fire;
      const cx = s.margin + 15,
        cy = s.margin + 16;
      // Asa redonda del platillo porta velas a la derecha.
      k.ellipse(cx + 11, cy, 3, 3, brass[1], 1);
      k.px(cx + 10, cy - 2, brass[4]);
      k.px(cx + 11, cy - 2, brass[3]);
      // Platillo de bronce oscuro en el centro para contrastar la cera blanca.
      k.ellipse(cx, cy + 2, 11, 11, brass[1]);
      k.disc(cx, cy, 11, brass[2]);
      k.ellipse(cx, cy, 11, 11, brass[3], 2);
      k.ellipse(cx + 1, cy + 1, 10, 10, brass[1], 1);
      k.disc(cx, cy, 8, brass[1]);
      for (let dy = -11; dy <= 0; dy++)
        for (let dx = -11; dx <= 2; dx++) {
          const d = Math.hypot(dx, dy);
          if (d >= 9.2 && d <= 10.8 && dx + dy < -9) k.px(cx + dx, cy + dy, brass[4]);
        }
      // Aro plano duro de luz calida reflejada sobre el platillo de bronce.
      k.glow(cx, cy, 6, fire);
      k.disc(cx, cy, 6, brass[1]);
      // Chorreaduras y gotas de cera derretida sobre el plato y cayendo por el borde.
      k.ellipse(cx - 2, cy + 2, 5, 4, wax[2]);
      k.ellipse(cx + 2, cy, 4, 3, wax[2]);
      k.rect(cx - 6, cy + 6, 3, 5, wax[3]);
      k.px(cx - 6, cy + 6, wax[4]);
      k.px(cx - 5, cy + 7, wax[4]);
      k.px(cx - 4, cy + 10, wax[1]);
      k.rect(cx + 5, cy + 5, 2, 3, wax[3]);
      k.px(cx + 5, cy + 5, wax[4]);
      // Tres velas bien separadas de cera blanca con llamas chicas brillantes.
      drawCandle(k, cx - 4, cy - 3, 3, wax, brass, fire);
      drawCandle(k, cx + 4, cy - 2, 2, wax, brass, fire);
      drawCandle(k, cx + 1, cy + 4, 3, wax, brass, fire);
    },
  });

  // Jaula: jaula de hierro vista desde arriba con rejilla de barrotes sobre piso oscuro y candado.
  Props.register('cage', {
    draw(s, k) {
      const iron = k.palettes.iron,
        stone = k.palettes.stone,
        straw = k.palettes.straw,
        gold = k.palettes.gold;
      const x = s.margin + 4,
        y = s.margin + 4,
        w = 24,
        h = 23;
      // Canto inferior de la jaula.
      k.rect(x, y + h, w, 2, iron[0]);
      k.line(x + 1, y + h, x + w - 2, y + h, iron[1]);
      // Piso oscuro interior visible bajo los barrotes.
      k.rect(x + 2, y + 2, w - 4, h - 4, iron[0]);
      k.rect(x + 4, y + 4, w - 7, h - 7, stone[1]);
      // Juntas oscuras y un puñado discreto de paja en el rincon superior izquierdo.
      k.line(x + 13, y + 4, x + 13, y + h - 3, iron[0]);
      k.line(x + 4, y + 13, x + w - 3, y + 13, iron[0]);
      k.line(x + 6, y + 5, x + 9, y + 7, straw[1]);
      k.line(x + 7, y + 7, x + 10, y + 6, straw[2]);
      // Sombras proyectadas por los barrotes sobre el suelo interior.
      for (const bx of [x + 7, x + 13, x + 19]) k.line(bx, y + 3, bx, y + h - 3, iron[0]);
      for (const by of [y + 9, y + 16]) k.line(x + 3, by, x + w - 3, by, iron[0]);
      // Rejilla de barrotes de hierro con luz arriba a la izquierda.
      for (const by of [y + 7, y + 14]) {
        k.rect(x + 2, by, w - 4, 2, iron[1]);
        k.line(x + 2, by, x + w - 3, by, iron[3]);
      }
      for (const bx of [x + 5, x + 11, x + 17]) {
        k.rect(bx, y + 2, 2, h - 4, iron[1]);
        k.line(bx, y + 2, bx, y + h - 3, iron[3]);
      }
      // Destellos metalicos en los cruces de los barrotes.
      for (const bx of [x + 5, x + 11, x + 17])
        for (const by of [y + 7, y + 14]) {
          k.px(bx, by, iron[4]);
          k.px(bx + 1, by + 1, iron[0]);
        }
      // Marco exterior robusto de hierro con remaches en las esquinas.
      k.rect(x, y, w, 2, iron[2]);
      k.rect(x, y + h - 2, w, 2, iron[2]);
      k.rect(x, y + 2, 2, h - 4, iron[2]);
      k.rect(x + w - 2, y + 2, 2, h - 4, iron[1]);
      k.line(x, y, x + w - 2, y, iron[4]);
      k.line(x, y, x, y + h - 2, iron[3]);
      k.line(x + w - 1, y + 1, x + w - 1, y + h - 1, iron[0]);
      k.line(x + 1, y + h - 1, x + w - 1, y + h - 1, iron[1]);
      for (const [rx, ry] of [
        [x, y],
        [x + w - 2, y],
        [x, y + h - 2],
        [x + w - 2, y + h - 2],
      ])
        k.rivet(rx, ry, iron);
      // Pasador y candado de laton en el frente de la jaula.
      const lx = x + 9,
        ly = y + h - 3;
      k.rect(lx, ly - 2, 6, 7, iron[0]);
      k.rect(lx + 1, ly - 1, 4, 2, iron[3]);
      k.px(lx + 2, ly, iron[0]);
      k.px(lx + 3, ly, iron[0]);
      k.rect(lx, ly + 1, 6, 4, gold[2]);
      k.line(lx, ly + 1, lx + 4, ly + 1, gold[4]);
      k.line(lx, ly + 1, lx, ly + 4, gold[3]);
      k.line(lx + 5, ly + 2, lx + 5, ly + 4, gold[1]);
      k.line(lx + 1, ly + 4, lx + 5, ly + 4, gold[1]);
      k.rect(lx + 2, ly + 2, 2, 2, iron[0]);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
