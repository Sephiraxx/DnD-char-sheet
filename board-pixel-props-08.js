(function (root) {
  'use strict';
  const Props = root.BoardPixelProps;
  if (!Props) return;

  const SEAL = ['#25282a', '#1d4f7a', '#2e86c1', '#66c2f0', '#cff4ff'];
  const RUST = ['#25282a', '#4b2b22', '#7a4229', '#a65e38', '#c97e4a'];

  // Cofre sellado: baul de madera oscura reforzado con zunchos de acero y sello runico azul brillante en la tapa.
  Props.register('sealed-chest', {
    draw(s, k) {
      const dark = k.palettes.woodDark,
        iron = k.palettes.iron;
      const x = s.margin + 3,
        y = s.margin + 6,
        w = 26,
        lidH = 14,
        frontH = 5;

      // Frente vertical oscuro del baul bajo la junta de la tapa.
      k.rect(x, y + lidH, w, frontH, dark[0]);
      k.rect(x + 1, y + lidH + 1, w - 2, frontH - 2, dark[1]);
      k.line(x + 2, y + lidH + 1, x + 7, y + lidH + 1, dark[2]);

      // Tapa abovedada de madera oscura con listones horizontales e iluminacion superior izquierda.
      for (let j = 0; j < lidH; j++) {
        let col = dark[2];
        if (j === 0) col = dark[1];
        else if (j >= 1 && j <= 4) col = dark[3];
        else if (j >= 9 && j <= 11) col = dark[1];
        else if (j >= 12) col = dark[0];
        k.line(x, y + j, x + w - 1, y + j, col);
        if (j === 5 || j === 9) k.line(x + 1, y + j, x + w - 2, y + j, dark[0]);
      }
      // Vetado escaso y brillo calmo en el lomo superior izquierdo de la tapa.
      for (let j = 2; j < lidH - 2; j++) {
        for (let i = 2; i < w - 2; i += 4) {
          if (k.hash(i, j, s.seed) > 0.84) k.px(x + i, y + j, dark[1]);
        }
      }
      k.line(x + 2, y + 2, x + w - 4, y + 2, dark[4]);
      k.line(x, y + lidH, x + w - 1, y + lidH, dark[0]);

      // Refuerzos de acero en bordes laterales y dos zunchos gruesos sobre tapa y frente.
      const bands = [
        [x, 2],
        [x + 4, 3],
        [x + w - 7, 3],
        [x + w - 2, 2],
      ];
      for (const [bx, bw] of bands) {
        for (let i = 0; i < bw; i++) {
          for (let j = 0; j < lidH + frontH; j++) {
            let col = iron[2];
            if (j >= 1 && j <= 4) col = iron[3];
            else if (j === lidH) col = iron[0];
            else if (j > lidH || j >= 10) col = iron[1];
            if (i === bw - 1 && j > 3) col = iron[1];
            k.px(bx + i, y + j, col);
          }
          if (i === 0) k.px(bx, y + 2, iron[4]);
        }
        if (bw === 3) {
          k.px(bx + 1, y + 7, iron[4]);
          k.px(bx + 1, y + 8, iron[0]);
          k.px(bx + 1, y + lidH + 2, iron[4]);
        } else {
          k.px(bx, y + lidH + 2, iron[3]);
        }
      }

      // Escuadras superiores de acero en las esquinas de la tapa.
      for (const cx of [x + 2, x + w - 4]) {
        k.rect(cx, y, 2, 2, iron[2]);
        k.px(cx, y, cx === x + 2 ? iron[4] : iron[3]);
      }

      // Sello runico azul brillante grabado en el centro de la tapa.
      const cx = x + 13,
        cy = y + 6;
      k.disc(cx, cy, 4, iron[0]);
      k.ellipse(cx, cy, 4, 4, SEAL[1], 1);
      k.disc(cx, cy, 3, SEAL[1]);
      k.ellipse(cx, cy, 3, 3, SEAL[2], 1);
      // Brazos cardinales y diagonales de la runa en celeste vivo.
      k.line(cx - 3, cy, cx + 3, cy, SEAL[3]);
      k.line(cx, cy - 3, cx, cy + 3, SEAL[3]);
      for (const [dx, dy] of [
        [-2, -2],
        [2, -2],
        [-2, 2],
        [2, 2],
      ]) {
        k.px(cx + dx, cy + dy, SEAL[2]);
      }
      // Nucleo palido de la runa para lectura nitida a escala del tablero.
      k.px(cx, cy, SEAL[4]);
      k.px(cx - 1, cy, SEAL[4]);
      k.px(cx + 1, cy, SEAL[4]);
      k.px(cx, cy - 1, SEAL[4]);
      k.px(cx, cy + 1, SEAL[4]);

      // Pasador y cerradura pesada de acero al frente (sin bronce).
      const lx = x + 10,
        ly = y + lidH - 2;
      k.rect(lx + 1, ly - 2, 4, 3, iron[0]);
      k.rect(lx + 2, ly - 1, 2, 2, iron[3]);
      k.px(lx + 2, ly - 1, iron[4]);
      k.rect(lx - 1, ly - 1, 8, 7, iron[0]);
      k.rect(lx, ly, 6, 5, iron[2]);
      k.line(lx, ly, lx + 4, ly, iron[4]);
      k.line(lx, ly, lx, ly + 4, iron[3]);
      k.line(lx + 5, ly + 1, lx + 5, ly + 4, iron[1]);
      k.line(lx + 1, ly + 4, lx + 5, ly + 4, iron[1]);
      k.rect(lx + 2, ly + 2, 2, 2, iron[0]);
      k.px(lx + 2, ly + 1, SEAL[3]);
    },
  });

  // Cadena del rio: eslabones gruesos de hierro oxidado tendidos de lado a lado al ras del agua.
  Props.register('river-chain', {
    draw(s, k) {
      const iron = k.palettes.iron;
      const ox = s.margin,
        cy = s.margin + 16;

      // Color oxidado determinista para mezclar hierro gastado y herrumbre.
      const metalCol = (px, py, tone) => {
        const r = k.hash(px, py, s.seed);
        if (r > 0.62) return RUST[tone];
        if (r > 0.48 && tone < 4) return RUST[Math.max(1, tone - 1)];
        return iron[tone];
      };

      // Dos eslabones planos huecos con aro grueso y hueco central abierto al agua.
      for (const cx of [ox + 8, ox + 24]) {
        for (let dy = -4; dy <= 4; dy++) {
          for (let dx = -5; dx <= 5; dx++) {
            const ax = Math.abs(dx),
              ay = Math.abs(dy);
            if (ax === 5 && ay >= 3) continue;
            if (ax === 4 && ay === 4) continue;
            if (ax <= 2 && ay <= 1) continue;
            let tone = 2;
            if (dy <= -3 || (dx <= -3 && dy <= 0)) tone = 3;
            else if (dy >= 3 || (dx >= 3 && dy >= 0)) tone = 1;
            if (ax <= 3 && ay <= 2 && dx + dy > 0 && ay >= 2) tone = 3;
            if (ax <= 3 && ay <= 2 && dx + dy < 0 && ay >= 2) tone = 1;
            k.px(cx + dx, cy + dy, metalCol(cx + dx, cy + dy, tone));
          }
        }
        // Destello superior izquierdo en la curva del eslabon.
        k.px(cx - 3, cy - 3, iron[4]);
        k.px(cx - 2, cy - 3, RUST[4]);
      }

      // Eslabones de canto que atraviesan los huecos y llegan de borde a borde de la casilla.
      const bars = [
        [ox, ox + 6],
        [ox + 10, ox + 22],
        [ox + 26, ox + 31],
      ];
      for (const [x0, x1] of bars) {
        for (let x = x0; x <= x1; x++) {
          k.px(x, cy - 2, iron[0]);
          k.px(x, cy + 2, iron[0]);
          k.px(x, cy - 1, metalCol(x, cy - 1, 3));
          k.px(x, cy, metalCol(x, cy, 2));
          k.px(x, cy + 1, metalCol(x, cy + 1, 1));
        }
        if (x0 > ox) k.px(x0, cy - 1, iron[4]);
        k.px(x0 + 2, cy - 1, iron[4]);
      }
    },
  });

  // Tablon de abordaje: pasarela plana de madera con listones antideslizantes y garfios de hierro en ambos extremos.
  Props.register('boarding-plank', {
    draw(s, k) {
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        iron = k.palettes.iron;
      const ox = s.margin,
        oy = s.margin;
      const x = ox + 2,
        y = oy + 10,
        w = 28,
        h = 12;

      // Tablas horizontales planas (sin canto vertical ni altura fingida).
      k.rect(x, y, w, h, wood[2]);
      k.line(x, y, x + w - 1, y, wood[3]);
      k.line(x + 1, y, x + w - 3, y, wood[4]);
      k.line(x, y + 1, x, y + h - 2, wood[3]);
      k.line(x, y + 5, x + w - 1, y + 5, dark[1]);
      k.line(x, y + 6, x + w - 1, y + 6, wood[3]);
      k.line(x, y + h - 1, x + w - 1, y + h - 1, wood[1]);
      k.line(x + w - 1, y + 1, x + w - 1, y + h - 1, wood[1]);

      // Veta sutil y determinista a lo largo de ambas tablas.
      for (let j = 1; j < h - 1; j++) {
        if (j === 5 || j === 6) continue;
        for (let i = 4; i < w - 4; i += 3) {
          if (k.hash(i, j, s.seed) > 0.78) k.line(x + i, y + j, x + i + 1, y + j, wood[1]);
        }
      }

      // Tres listones transversales oscuros de agarre al ras de la madera.
      for (const cx of [x + 7, x + 13, x + 19]) {
        k.rect(cx, y + 1, 2, h - 2, dark[2]);
        k.line(cx, y + 1, cx, y + h - 3, dark[3]);
        k.line(cx + 2, y + 1, cx + 2, y + h - 2, dark[0]);
      }

      // Abrazaderas de hierro remachadas en los dos extremos del tablon.
      for (const bx of [x, x + w - 3]) {
        k.rect(bx, y, 3, h, iron[2]);
        k.line(bx, y, bx + 2, y, iron[3]);
        k.line(bx, y + h - 1, bx + 2, y + h - 1, iron[1]);
        k.px(bx, y, iron[4]);
        for (const ry of [y + 2, y + h - 4]) {
          k.px(bx + 1, ry, iron[4]);
          k.px(bx + 1, ry + 1, iron[0]);
        }
      }

      // Garfios curvos de hierro en ambos extremos para enganchar las bordas.
      // Extremo izquierdo: dos garras y argolla central.
      k.rect(ox, oy + 15, 2, 2, iron[1]);
      k.px(ox, oy + 15, iron[3]);
      k.line(ox + 2, oy + 11, ox, oy + 9, iron[2]);
      k.line(ox, oy + 9, ox + 2, oy + 7, iron[3]);
      k.line(ox + 2, oy + 7, ox + 4, oy + 7, iron[4]);
      k.line(ox + 1, oy + 10, ox + 2, oy + 8, iron[1]);
      k.line(ox + 2, oy + 20, ox, oy + 22, iron[1]);
      k.line(ox, oy + 22, ox + 2, oy + 24, iron[2]);
      k.line(ox + 2, oy + 24, ox + 4, oy + 24, iron[3]);
      k.px(ox + 1, oy + 21, iron[3]);

      // Extremo derecho: dos garras y argolla central.
      k.rect(ox + 30, oy + 15, 2, 2, iron[1]);
      k.px(ox + 30, oy + 15, iron[3]);
      k.line(ox + 29, oy + 11, ox + 31, oy + 9, iron[2]);
      k.line(ox + 31, oy + 9, ox + 29, oy + 7, iron[3]);
      k.line(ox + 29, oy + 7, ox + 27, oy + 7, iron[4]);
      k.line(ox + 30, oy + 10, ox + 29, oy + 8, iron[1]);
      k.line(ox + 29, oy + 20, ox + 31, oy + 22, iron[1]);
      k.line(ox + 31, oy + 22, ox + 29, oy + 24, iron[2]);
      k.line(ox + 29, oy + 24, ox + 27, oy + 24, iron[3]);
      k.px(ox + 30, oy + 21, iron[2]);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
