(function (root) {
  'use strict';
  const Props = root.BoardPixelProps;
  if (!Props) return;

  // Helpers puros compartidos por el lote.
  function mug(k, cx, cy, body, iron, foam, shadow) {
    // Sombra breve al sudeste sobre la superficie.
    k.rect(cx - 1, cy + 3, 4, 1, shadow);
    k.px(cx + 3, cy + 2, shadow);
    // Asa metálica a la derecha.
    k.rect(cx + 3, cy - 1, 2, 3, iron[1]);
    k.px(cx + 3, cy - 1, iron[3]);
    k.px(cx + 3, cy, shadow);
    // Cuerpo de jarra con borde oscuro para separarla de la mesa.
    k.rect(cx - 2, cy - 2, 5, 5, iron[0]);
    k.rect(cx - 2, cy - 1, 5, 3, body[2]);
    k.line(cx - 2, cy + 2, cx + 2, cy + 2, iron[1]);
    k.line(cx - 1, cy - 2, cx + 1, cy - 2, body[4]);
    k.px(cx - 2, cy - 1, body[3]);
    k.px(cx + 2, cy - 1, body[1]);
    k.px(cx + 2, cy + 1, body[1]);
    // Espuma clara en la boca de la jarra.
    k.rect(cx - 1, cy - 1, 3, 2, foam[3]);
    k.px(cx - 1, cy - 1, foam[4]);
    k.px(cx, cy - 1, foam[4]);
    k.px(cx + 1, cy, foam[2]);
  }

  function pillow(k, x, y, w, h, cloth) {
    // Sombra suave bajo la almohada.
    k.rect(x + 1, y + 2, w, h - 1, cloth[1]);
    // Cuerpo redondeado con esquinas biseladas.
    k.rect(x + 1, y, w - 2, h, cloth[3]);
    k.rect(x, y + 1, w, h - 2, cloth[3]);
    // Volumen mullido: luz amplia arriba a la izquierda, sombra suave abajo a la derecha.
    k.rect(x + 2, y + 1, w - 5, Math.max(2, h - 5), cloth[4]);
    k.line(x + 1, y, x + w - 3, y, cloth[4]);
    k.line(x, y + 1, x, y + h - 3, cloth[4]);
    k.line(x + 2, y + h - 1, x + w - 2, y + h - 1, cloth[2]);
    k.line(x + 1, y + h - 2, x + w - 2, y + h - 2, cloth[2]);
    k.line(x + w - 1, y + 2, x + w - 1, y + h - 2, cloth[2]);
    k.line(x + w - 2, y + 2, x + w - 2, y + h - 2, cloth[2]);
    // Pellizco sutil en las esquinas.
    k.px(x + 1, y + 1, cloth[3]);
    k.px(x + w - 2, y + 1, cloth[2]);
  }

  function stadium(k, cx, y0, y1, r, fn) {
    const r2 = r * r;
    for (let y = Math.ceil(y0 - r); y <= Math.floor(y1 + r); y++) {
      const cy = y < y0 ? y0 : y > y1 ? y1 : y;
      for (let x = Math.ceil(cx - r); x <= Math.floor(cx + r); x++) {
        const dx = x - cx,
          dy = y - cy,
          d2 = dx * dx + dy * dy;
        if (d2 <= r2) fn(x, y, dx, dy, d2);
      }
    }
  }

  // Mesa redonda: tablero de madera con juntas, borde oscuro y jarra de taberna.
  Props.register('table', {
    draw(s, k) {
      const cx = s.margin + 16,
        cy = s.margin + 15;
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        iron = k.palettes.iron,
        brass = k.palettes.brass,
        foam = k.palettes.clothWhite;
      // Canto inferior para volumen cenital.
      k.disc(cx, cy + 2, 13, dark[1]);
      // Borde oscuro biselado.
      for (let dy = -13; dy <= 13; dy++)
        for (let dx = -13; dx <= 13; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 > 169) continue;
          const rim = dx + dy < -5 ? dark[3] : dx + dy > 8 ? dark[1] : dark[2];
          k.px(cx + dx, cy + dy, rim);
        }
      // Tablero circular con tablones horizontales.
      for (let dy = -11; dy <= 11; dy++)
        for (let dx = -11; dx <= 11; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 > 121) continue;
          const seam = (dy + 12) % 5;
          let col = wood[2];
          if (seam === 0) col = wood[1];
          else if (seam === 1) col = wood[3];
          else if (k.hash(Math.floor((dx + 12) / 4), dy + 12, s.seed) > 0.87) col = wood[1];
          if (d2 > 96 && dx + dy < -3) col = wood[4];
          else if (d2 > 100 && dx + dy > 6) col = wood[1];
          k.px(cx + dx, cy + dy, col);
        }
      // Un nudo discreto en la veta.
      k.line(cx - 6, cy + 4, cx - 4, cy + 4, wood[1]);
      k.px(cx - 5, cy + 5, wood[3]);
      // Jarra de taberna desplazada hacia arriba a la derecha.
      mug(k, cx + 4, cy - 2, brass, iron, foam, wood[1]);
    },
  });

  // Mesa grande: tablero cuadrado de tablones con juntas, clavos, patas, platos y jarra.
  Props.register('table4', {
    draw(s, k) {
      const x = s.margin + 6,
        y = s.margin + 6,
        w = 52,
        h = 50;
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        plate = k.palettes.clothWhite,
        jug = k.palettes.leather,
        brass = k.palettes.brass;
      // Patas de esquina apenas visibles.
      for (const dx of [2, w - 6]) {
        k.rect(x + dx, y - 2, 4, 3, dark[1]);
        k.px(x + dx, y - 2, dark[3]);
        k.rect(x + dx, y + h + 1, 4, 3, dark[1]);
        k.rect(x + dx, y + h + 1, 2, 2, dark[3]);
      }
      // Canto inferior y lateral derecho.
      k.rect(x, y + 3, w, h, dark[1]);
      // Tablero de tablones horizontales.
      k.planks(x, y, w, h, wood, false, 7);
      // Juntas transversales alternadas en algunos tablones.
      for (const [jx, jy] of [
        [20, 8],
        [35, 22],
        [17, 36],
      ]) {
        k.line(x + jx, y + jy, x + jx, y + jy + 5, wood[1]);
        k.line(x + jx + 1, y + jy + 1, x + jx + 1, y + jy + 4, wood[3]);
      }
      // Borde oscuro en sur y este.
      k.line(x + 1, y + h - 1, x + w - 2, y + h - 1, dark[2]);
      k.line(x + w - 1, y + 1, x + w - 1, y + h, dark[1]);
      k.line(x + 1, y + h, x + w - 1, y + h, dark[1]);
      // Clavos de carpintería en esquinas y listones de borde.
      for (const dx of [3, w - 4])
        for (const dy of [3, 17, 31, h - 4]) {
          k.px(x + dx, y + dy, dark[1]);
          k.px(x + dx - 1, y + dy - 1, wood[4]);
        }
      // Nudos discretos para que el centro quede calmo bajo minis.
      k.line(x + 24, y + 17, x + 27, y + 17, wood[1]);
      k.px(x + 25, y + 18, wood[3]);
      k.line(x + 27, y + 39, x + 29, y + 39, wood[1]);
      // Platos cóncavos de loza cerca de los bordes.
      for (const [px, py] of [
        [x + 12, y + 12],
        [x + 13, y + 38],
        [x + 39, y + 37],
      ]) {
        k.disc(px + 1, py + 1, 4, wood[1]);
        k.disc(px, py, 4, plate[1]);
        k.disc(px, py, 3, plate[3]);
        k.line(px - 2, py - 3, px + 1, py - 3, plate[4]);
        k.line(px - 3, py - 2, px - 3, py + 1, plate[4]);
        // Fondo hundido del plato.
        k.disc(px, py, 2, plate[2]);
        k.line(px - 1, py - 1, px + 1, py - 1, plate[1]);
        k.px(px - 1, py, plate[1]);
        k.px(px + 1, py + 1, plate[3]);
      }
      // Jarra de barro con aro de latón arriba a la derecha.
      const jx = x + 38,
        jy = y + 13;
      k.disc(jx + 1, jy + 1, 4, wood[1]);
      k.rect(jx + 3, jy - 1, 3, 3, jug[1]);
      k.px(jx + 4, jy - 1, jug[3]);
      k.px(jx + 4, jy, wood[2]);
      k.disc(jx, jy, 4, jug[2]);
      k.ellipse(jx, jy, 4, 4, jug[1], 1);
      k.line(jx - 2, jy - 3, jx + 1, jy - 3, jug[3]);
      k.line(jx - 3, jy - 2, jx - 3, jy, jug[3]);
      k.disc(jx, jy, 2, brass[2]);
      k.px(jx - 1, jy - 1, brass[4]);
      k.px(jx, jy - 1, brass[3]);
      k.px(jx, jy, jug[0]);
    },
  });

  // Silla: asiento de madera con juntas y respaldo oscuro a lo largo del borde superior.
  Props.register('chair', {
    draw(s, k) {
      const x = s.margin + 8,
        y = s.margin + 11,
        w = 16,
        h = 14;
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark;
      // Patas delanteras apenas visibles.
      for (const dx of [1, w - 4]) {
        k.rect(x + dx, y + h, 3, 2, dark[1]);
        k.px(x + dx, y + h, dark[3]);
      }
      // Espesor del asiento.
      k.rect(x, y + 2, w, h, dark[1]);
      // Asiento con tablas verticales.
      k.planks(x, y, w, h - 1, wood, true, 5);
      k.line(x + 1, y + h - 1, x + w - 2, y + h - 1, dark[2]);
      k.line(x + w - 1, y + 1, x + w - 1, y + h, dark[1]);
      // Sombra proyectada por el respaldo sobre el asiento.
      k.line(x, y, x + w - 1, y, dark[1]);
      k.line(x, y + 1, x + w - 1, y + 1, wood[1]);
      // Espigas en las esquinas delanteras.
      for (const dx of [2, w - 3]) {
        k.px(x + dx, y + h - 3, dark[1]);
        k.px(x + dx - 1, y + h - 4, wood[4]);
      }
      // Respaldo a lo largo del borde superior con postes laterales.
      const bx = x - 1,
        by = y - 5,
        bw = w + 2,
        bh = 5;
      k.rect(bx, by, bw, bh, dark[2]);
      k.line(bx, by, bx + bw - 1, by, dark[4]);
      k.line(bx, by + 1, bx + bw - 1, by + 1, dark[3]);
      k.line(bx, by + bh - 1, bx + bw - 1, by + bh - 1, dark[0]);
      k.line(bx + bw - 1, by + 1, bx + bw - 1, by + bh - 1, dark[1]);
      // Remates de los dos postes del respaldo.
      for (const px of [bx, bx + bw - 3]) {
        k.rect(px, by - 1, 3, bh + 1, dark[2]);
        k.line(px, by - 1, px + 2, by - 1, dark[4]);
        k.px(px, by, dark[4]);
        k.line(px + 2, by, px + 2, by + bh - 1, dark[1]);
        k.line(px, by + bh - 1, px + 2, by + bh - 1, dark[0]);
      }
    },
  });

  // Banqueta: asiento redondo chico de madera con tres puntas de patas asomando.
  Props.register('stool', {
    draw(s, k) {
      const cx = s.margin + 16,
        cy = s.margin + 15;
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark;
      // Tres puntas de patas abiertas de forma pareja.
      for (const [lx, ly] of [
        [cx - 1, cy - 9],
        [cx - 9, cy + 5],
        [cx + 7, cy + 5],
      ]) {
        k.rect(lx, ly, 3, 3, dark[1]);
        k.px(lx, ly, dark[3]);
        k.px(lx + 1, ly, dark[2]);
      }
      // Canto inferior del asiento.
      k.disc(cx, cy + 2, 8, dark[1]);
      // Asiento redondo con juntas y bisel.
      for (let dy = -8; dy <= 8; dy++)
        for (let dx = -8; dx <= 8; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 > 64) continue;
          const seam = (dx + 9) % 5;
          let col = wood[2];
          if (seam === 0) col = wood[1];
          else if (seam === 1) col = wood[3];
          else if (k.hash(dx + 8, Math.floor((dy + 8) / 3), s.seed) > 0.88) col = wood[1];
          if (d2 > 46 && dx + dy < -2) col = wood[4];
          else if (d2 > 49 && dx + dy > 4) col = dark[2];
          k.px(cx + dx, cy + dy, col);
        }
      // Tres tarugos donde encastran las patas.
      for (const [dx, dy] of [
        [0, -4],
        [-4, 3],
        [4, 3],
      ]) {
        k.px(cx + dx, cy + dy, dark[1]);
        k.px(cx + dx - 1, cy + dy - 1, wood[4]);
      }
    },
  });

  // Banco: tablón largo y angosto con dos juntas longitudinales y patas en los extremos.
  Props.register('bench', {
    draw(s, k) {
      const x = s.margin + 4,
        y = s.margin + 10,
        w = s.w * 32 - 8,
        h = 12;
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark;
      // Patas transversales en ambos extremos.
      for (const dx of [6, w - 10]) {
        k.rect(x + dx, y - 2, 4, h + 6, dark[1]);
        k.px(x + dx, y - 2, dark[3]);
        k.rect(x + dx, y + h + 1, 2, 2, dark[3]);
      }
      // Espesor oscuro bajo el asiento.
      k.rect(x, y + 2, w, h, dark[1]);
      // Tres tablas angostas separadas por dos juntas claras.
      k.rect(x, y, w, h, wood[2]);
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          if (j === 4 || j === 8) k.px(x + i, y + j, wood[1]);
          else if (j === 5 || j === 9) k.px(x + i, y + j, wood[3]);
          else if (k.hash(Math.floor(i / 4), j, s.seed) > 0.86) k.px(x + i, y + j, wood[1]);
        }
      k.line(x, y, x + w - 1, y, wood[4]);
      k.line(x, y, x, y + h - 1, wood[3]);
      k.line(x + 1, y + h - 1, x + w - 1, y + h - 1, dark[2]);
      k.line(x + w - 1, y + 1, x + w - 1, y + h, dark[1]);
      // Tarugos sobre los caballetes y un nudo suave.
      for (const dx of [7, w - 8])
        for (const dy of [2, h - 3]) {
          k.px(x + dx, y + dy, dark[1]);
          k.px(x + dx - 1, y + dy - 1, wood[4]);
        }
      k.line(x + 29, y + 6, x + 32, y + 6, wood[1]);
      k.px(x + 30, y + 7, wood[3]);
    },
  });

  // Barra: tramo de mostrador de madera oscura gruesa con baranda de latón y jarra.
  Props.register('bar', {
    draw(s, k) {
      const x = s.margin,
        y = s.margin + 4,
        w = 32,
        h = 17;
      const dark = k.palettes.woodDark,
        brass = k.palettes.brass,
        iron = k.palettes.iron,
        foam = k.palettes.clothWhite;
      // Frente del mostrador bajo la tabla.
      k.rect(x, y + h, w, 4, dark[1]);
      k.line(x, y + h + 2, x + w - 1, y + h + 2, dark[2]);
      // Soportes de la baranda de latón al frente.
      for (const dx of [7, 23]) {
        k.rect(x + dx, y + h + 2, 2, 4, brass[1]);
        k.px(x + dx, y + h + 2, brass[4]);
        k.px(x + dx, y + h + 3, brass[2]);
      }
      // Baranda frontal de latón.
      k.rect(x, y + h + 5, w, 2, brass[2]);
      k.line(x, y + h + 5, x + w - 1, y + h + 5, brass[3]);
      k.line(x, y + h + 6, x + w - 1, y + h + 6, brass[1]);
      for (const sx of [3, 12, 22]) k.line(x + sx, y + h + 5, x + sx + 3, y + h + 5, brass[4]);
      // Tabla gruesa de madera oscura con vetas y canto biselado.
      k.planks(x, y, w, h, dark, false, 5);
      k.line(x, y, x + w - 1, y, dark[4]);
      k.line(x, y + h - 2, x + w - 1, y + h - 2, dark[1]);
      // Moldura fina de latón en el labio frontal de la barra.
      k.line(x, y + h - 1, x + w - 1, y + h - 1, brass[2]);
      k.line(x + 2, y + h - 1, x + 9, y + h - 1, brass[4]);
      k.line(x + 17, y + h - 1, x + 23, y + h - 1, brass[3]);
      // Marca discreta de posavasos y jarra sobre la barra.
      k.ellipse(x + 10, y + 9, 3, 3, dark[1], 1);
      mug(k, x + 21, y + 8, brass, iron, foam, dark[1]);
    },
  });

  // Cama: estructura de madera oscura, almohada blanca arriba y manta roja plegada abajo.
  Props.register('bed', {
    draw(s, k) {
      const x = s.margin + 3,
        y = s.margin + 2,
        w = 26,
        h = 59;
      const dark = k.palettes.woodDark,
        sheet = k.palettes.clothWhite,
        red = k.palettes.clothRed;
      // Marco exterior de madera oscura.
      k.rect(x, y + 2, w, h - 1, dark[1]);
      k.rect(x, y, w, h - 2, dark[2]);
      k.line(x, y, x + w - 1, y, dark[4]);
      k.line(x, y, x, y + h - 3, dark[3]);
      k.line(x + w - 1, y + 1, x + w - 1, y + h - 2, dark[1]);
      // Cabecera y piecera con 4 postes de esquina.
      k.rect(x + 1, y + 1, w - 2, 4, dark[2]);
      k.line(x + 1, y + 1, x + w - 2, y + 1, dark[3]);
      k.line(x + 1, y + 5, x + w - 2, y + 5, dark[0]);
      k.line(x + 1, y + h - 6, x + w - 2, y + h - 6, dark[0]);
      k.line(x + 1, y + h - 5, x + w - 2, y + h - 5, dark[3]);
      for (const [px, py] of [
        [x, y],
        [x + w - 4, y],
        [x, y + h - 5],
        [x + w - 4, y + h - 5],
      ]) {
        k.rect(px, py, 4, 4, dark[2]);
        k.line(px, py, px + 3, py, dark[4]);
        k.line(px, py, px, py + 3, dark[3]);
        k.line(px + 3, py + 1, px + 3, py + 3, dark[1]);
        k.line(px + 1, py + 3, px + 3, py + 3, dark[1]);
      }
      // Sábana blanca superior.
      const ix = x + 2,
        iw = w - 4;
      k.rect(ix, y + 6, iw, 20, sheet[3]);
      k.line(ix, y + 6, ix + iw - 1, y + 6, sheet[2]);
      k.line(ix, y + 6, ix, y + 25, sheet[2]);
      k.line(ix + iw - 1, y + 6, ix + iw - 1, y + 25, sheet[2]);
      // Almohada blanca mullida.
      pillow(k, ix + 3, y + 8, iw - 6, 10, sheet);
      // Manta roja sobre la mitad inferior con doblez y pliegues suaves.
      const by = y + 24,
        bh = h - 30;
      k.rect(ix, by, iw, bh, red[2]);
      // Doblez vuelto de la sábana y borde superior de la manta.
      k.rect(ix, by - 2, iw, 2, sheet[4]);
      k.line(ix, by, ix + iw - 1, by, red[4]);
      k.rect(ix, by + 1, iw, 3, red[3]);
      k.line(ix, by + 4, ix + iw - 1, by + 4, red[1]);
      // Pliegues suaves verticales y calmos, inspirados en tela caída.
      for (const [fx, top, bot, drift] of [
        [5, 6, bh - 4, 1],
        [11, 5, bh - 3, 0],
        [17, 7, bh - 4, -1],
      ]) {
        for (let j = top; j < bot; j++) {
          const ox = j > top + Math.floor((bot - top) / 2) ? drift : 0;
          k.px(ix + fx + ox, by + j, red[1]);
          k.px(ix + fx - 1 + ox, by + j, red[3]);
        }
      }
      // Sombra interna junto al marco inferior y derecho.
      k.line(ix + iw - 1, by + 1, ix + iw - 1, by + bh - 1, red[1]);
      k.line(ix, by + bh - 1, ix + iw - 1, by + bh - 1, red[1]);
      k.line(ix, by + 1, ix, by + bh - 2, red[3]);
    },
  });

  // Cama doble: marco ancho de madera oscura, dos almohadas blancas y manta azul con pliegues.
  Props.register('bed2', {
    draw(s, k) {
      const x = s.margin + 4,
        y = s.margin + 2,
        w = 56,
        h = 59;
      const dark = k.palettes.woodDark,
        sheet = k.palettes.clothWhite,
        blue = k.palettes.clothBlue;
      // Marco exterior con profundidad.
      k.rect(x, y + 2, w, h - 1, dark[1]);
      k.rect(x, y, w, h - 2, dark[2]);
      k.line(x, y, x + w - 1, y, dark[4]);
      k.line(x, y, x, y + h - 3, dark[3]);
      k.line(x + w - 1, y + 1, x + w - 1, y + h - 2, dark[1]);
      // Cabecera con dos paños tallados y piecera.
      k.rect(x + 1, y + 1, w - 2, 4, dark[2]);
      k.line(x + 5, y + 2, x + 25, y + 2, dark[3]);
      k.line(x + 30, y + 2, x + w - 6, y + 2, dark[3]);
      k.line(x + 28, y + 1, x + 28, y + 4, dark[1]);
      k.line(x + 1, y + 5, x + w - 2, y + 5, dark[0]);
      k.line(x + 1, y + h - 6, x + w - 2, y + h - 6, dark[0]);
      k.line(x + 1, y + h - 5, x + w - 2, y + h - 5, dark[3]);
      // Cuatro postes de esquina.
      for (const [px, py] of [
        [x, y],
        [x + w - 5, y],
        [x, y + h - 6],
        [x + w - 5, y + h - 6],
      ]) {
        k.rect(px, py, 5, 5, dark[2]);
        k.line(px, py, px + 4, py, dark[4]);
        k.line(px, py, px, py + 4, dark[3]);
        k.line(px + 4, py + 1, px + 4, py + 4, dark[1]);
        k.line(px + 1, py + 4, px + 4, py + 4, dark[1]);
      }
      // Sábana blanca.
      const ix = x + 3,
        iw = w - 6;
      k.rect(ix, y + 6, iw, 20, sheet[3]);
      k.line(ix, y + 6, ix + iw - 1, y + 6, sheet[2]);
      k.line(ix, y + 6, ix, y + 25, sheet[2]);
      k.line(ix + iw - 1, y + 6, ix + iw - 1, y + 25, sheet[2]);
      // Dos almohadas lado a lado.
      pillow(k, ix + 3, y + 8, 20, 11, sheet);
      pillow(k, ix + iw - 23, y + 8, 20, 11, sheet);
      // Manta azul ancha con doblez superior y pliegues amplios y calmos.
      const by = y + 24,
        bh = h - 30;
      k.rect(ix, by, iw, bh, blue[2]);
      k.rect(ix, by - 2, iw, 2, sheet[4]);
      k.line(ix, by, ix + iw - 1, by, blue[4]);
      k.rect(ix, by + 1, iw, 3, blue[3]);
      k.line(ix, by + 4, ix + iw - 1, by + 4, blue[1]);
      // Pliegues verticales suaves y calmos para que un mini encima se lea bien.
      for (const [fx, top, bot, drift] of [
        [7, 6, bh - 8, 1],
        [16, 5, bh - 7, 0],
        [25, 6, bh - 7, -1],
        [34, 5, bh - 8, 0],
        [42, 7, bh - 8, -1],
      ]) {
        for (let j = top; j < bot; j++) {
          const ox = j > top + Math.floor((bot - top) / 2) ? drift : 0;
          k.px(ix + fx + ox, by + j, blue[1]);
          k.px(ix + fx - 1 + ox, by + j, blue[3]);
        }
      }
      // Guarda tejida discreta cerca del pie de la cama.
      k.line(ix + 1, by + bh - 6, ix + iw - 2, by + bh - 6, blue[3]);
      k.line(ix + 1, by + bh - 5, ix + iw - 2, by + bh - 5, blue[1]);
      k.line(ix + iw - 1, by + 1, ix + iw - 1, by + bh - 1, blue[1]);
      k.line(ix, by + bh - 1, ix + iw - 1, by + bh - 1, blue[1]);
      k.line(ix, by + 1, ix, by + bh - 2, blue[3]);
    },
  });

  // Ropero: mueble alto de madera oscura con cornisa, dos puertas y manijas de latón al frente.
  Props.register('wardrobe', {
    draw(s, k) {
      const x = s.margin + 4,
        y = s.margin + 3,
        w = 56,
        topH = 15,
        doorH = 10;
      const dark = k.palettes.woodDark,
        brass = k.palettes.brass;
      // Frente de las dos puertas bajo la cornisa.
      const fy = y + topH;
      k.rect(x + 1, fy, w - 2, doorH, dark[2]);
      k.line(x + 1, fy, x + w - 2, fy, dark[0]);
      k.line(x + 1, fy + 1, x + w - 2, fy + 1, dark[1]);
      k.line(x + 1, fy + doorH - 1, x + w - 2, fy + doorH - 1, dark[1]);
      k.line(x + w - 2, fy + 1, x + w - 2, fy + doorH - 1, dark[1]);
      k.line(x + 1, fy + 1, x + 1, fy + doorH - 2, dark[3]);
      // División central entre las dos hojas.
      const mid = x + Math.floor(w / 2);
      k.line(mid, fy, mid, fy + doorH - 1, dark[0]);
      k.line(mid - 1, fy + 2, mid - 1, fy + doorH - 2, dark[1]);
      k.line(mid + 1, fy + 2, mid + 1, fy + doorH - 2, dark[3]);
      // Paños rebajados de cada puerta.
      for (const [px, pw] of [
        [x + 4, 20],
        [mid + 4, 20],
      ]) {
        k.rect(px, fy + 3, pw, 5, dark[2]);
        k.line(px, fy + 3, px + pw - 1, fy + 3, dark[1]);
        k.line(px, fy + 3, px, fy + 7, dark[1]);
        k.line(px, fy + 7, px + pw - 1, fy + 7, dark[3]);
        k.line(px + pw - 1, fy + 3, px + pw - 1, fy + 7, dark[3]);
      }
      // Manijas pequeñas de latón en el borde frontal.
      for (const hx of [mid - 3, mid + 2]) {
        k.rect(hx, fy + 5, 2, 3, brass[2]);
        k.px(hx, fy + 5, brass[4]);
        k.px(hx + 1, fy + 7, brass[1]);
      }
      // Techo y cornisa moldeada vistos desde arriba (plano calmo).
      k.rect(x, y, w, topH, dark[2]);
      k.line(x, y, x + w - 1, y, dark[4]);
      k.line(x, y + 1, x + w - 2, y + 1, dark[3]);
      k.line(x, y, x, y + topH - 1, dark[3]);
      k.line(x + 1, y + topH - 1, x + w - 1, y + topH - 1, dark[1]);
      k.line(x + w - 1, y + 1, x + w - 1, y + topH - 1, dark[1]);
      // Marco interior de la cornisa con veta muy suave.
      k.line(x + 3, y + 3, x + w - 4, y + 3, dark[1]);
      k.line(x + 3, y + 3, x + 3, y + topH - 4, dark[1]);
      k.line(x + 4, y + topH - 4, x + w - 4, y + topH - 4, dark[3]);
      k.line(x + w - 4, y + 4, x + w - 4, y + topH - 4, dark[3]);
      k.line(x + 5, y + 7, x + w - 6, y + 7, dark[1]);
      k.line(x + 5, y + 8, x + w - 6, y + 8, dark[3]);
    },
  });

  // Biblioteca: marco de madera oscura con filas de lomos de libros de colores al frente.
  Props.register('bookshelf', {
    draw(s, k) {
      const x = s.margin + 3,
        y = s.margin + 3,
        w = 58,
        h = 24;
      const dark = k.palettes.woodDark,
        brass = k.palettes.brass;
      const covers = [
        k.palettes.clothRed,
        k.palettes.clothBlue,
        k.palettes.clothGreen,
        k.palettes.leather,
        k.palettes.brass,
        k.palettes.clothBrown,
        k.palettes.clothWhite,
      ];
      // Estructura de madera oscura (laterales y zócalo).
      k.rect(x, y, w, h, dark[2]);
      k.line(x, y, x, y + h - 1, dark[3]);
      k.line(x + w - 1, y + 1, x + w - 1, y + h - 1, dark[1]);
      k.line(x, y + h - 1, x + w - 1, y + h - 1, dark[1]);
      k.line(x + 1, y + h - 2, x + w - 2, y + h - 2, dark[2]);
      // Tapa superior vista desde arriba.
      k.rect(x, y, w, 7, dark[2]);
      k.line(x, y, x + w - 1, y, dark[4]);
      k.line(x, y + 1, x + w - 2, y + 1, dark[3]);
      k.line(x + 2, y + 3, x + w - 3, y + 3, dark[1]);
      k.line(x + 2, y + 4, x + w - 3, y + 4, dark[3]);
      k.line(x + 1, y + 6, x + w - 2, y + 6, dark[1]);
      // Dos estantes frontales con filas de lomos de libros.
      const rows = [
        [y + 7, 7, 0],
        [y + 16, 6, 37],
      ];
      for (const [ry, rh, salt] of rows) {
        k.rect(x + 3, ry, w - 6, rh, dark[0]);
        let bx = x + 4,
          i = 0;
        while (bx < x + w - 6) {
          const bw = 3 + Math.floor(k.hash(i, salt, s.seed) * 3);
          if (bx + bw > x + w - 4) break;
          if (k.hash(i + 50, salt, s.seed) > 0.9) {
            bx += 3;
            i++;
            continue;
          }
          const ramp = covers[Math.floor(k.hash(i + 13, salt, s.seed) * covers.length)];
          const drop = k.hash(i + 29, salt, s.seed) > 0.65 ? 1 : 0;
          const bh = rh - drop;
          k.rect(bx, ry + drop, bw, bh, ramp[2]);
          k.line(bx, ry + drop, bx, ry + rh - 1, ramp[3]);
          k.line(bx, ry + drop, bx + bw - 1, ry + drop, ramp[3]);
          k.line(bx + bw - 1, ry + drop, bx + bw - 1, ry + rh - 1, ramp[1]);
          if (k.hash(i + 71, salt, s.seed) > 0.55) k.line(bx, ry + drop + 2, bx + bw - 2, ry + drop + 2, brass[3]);
          bx += bw + 1;
          i++;
        }
      }
      // Estante divisorio intermedio.
      k.rect(x + 3, y + 14, w - 6, 2, dark[2]);
      k.line(x + 3, y + 14, x + w - 4, y + 14, dark[3]);
      k.line(x + 3, y + 15, x + w - 4, y + 15, dark[1]);
      // Borde interior de los parantes laterales.
      k.line(x + 2, y + 7, x + 2, y + h - 2, dark[1]);
      k.line(x + w - 3, y + 7, x + w - 3, y + h - 2, dark[3]);
    },
  });

  // Escritorio: mesa de madera con libro abierto, tintero y pluma blanca.
  Props.register('desk', {
    draw(s, k) {
      const x = s.margin + 4,
        y = s.margin + 4,
        w = 56,
        h = 22;
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        paper = k.palettes.clothWhite,
        leather = k.palettes.leather,
        red = k.palettes.clothRed,
        iron = k.palettes.iron,
        glass = k.palettes.glass,
        brass = k.palettes.brass;
      // Patas frontales y faldón con cajones.
      for (const dx of [2, w - 6]) {
        k.rect(x + dx, y + h + 1, 4, 2, dark[1]);
        k.px(x + dx, y + h + 1, dark[3]);
      }
      k.rect(x, y + 3, w, h, dark[1]);
      // Frente de dos cajones con tiradores de latón.
      k.line(x + 2, y + h + 1, x + w - 3, y + h + 1, dark[2]);
      k.px(x + 15, y + h + 1, brass[3]);
      k.px(x + 16, y + h + 1, brass[2]);
      k.px(x + 39, y + h + 1, brass[3]);
      k.px(x + 40, y + h + 1, brass[2]);
      // Superficie de tablones claros enmarcada.
      k.planks(x, y, w, h, wood, false, 6);
      k.line(x + 1, y + h - 1, x + w - 2, y + h - 1, dark[2]);
      k.line(x + w - 1, y + 1, x + w - 1, y + h, dark[1]);
      // Respaldo bajo en el borde trasero del escritorio.
      k.rect(x, y, w, 3, dark[2]);
      k.line(x, y, x + w - 1, y, dark[4]);
      k.line(x, y + 2, x + w - 1, y + 2, dark[1]);
      k.line(x + 1, y + 3, x + w - 2, y + 3, wood[1]);
      // Libro abierto sobre el lado izquierdo.
      const bx = x + 10,
        by = y + 6,
        bw = 19,
        bh = 12;
      k.rect(bx + 1, by + 1, bw, bh, wood[1]);
      k.rect(bx, by, bw, bh, leather[1]);
      k.rect(bx + 1, by + 1, 8, bh - 2, paper[3]);
      k.rect(bx + 10, by + 1, 8, bh - 2, paper[3]);
      k.line(bx + 1, by + 1, bx + 8, by + 1, paper[4]);
      k.line(bx + 10, by + 1, bx + 17, by + 1, paper[4]);
      k.line(bx + 9, by + 1, bx + 9, by + bh - 2, paper[1]);
      k.line(bx + 8, by + 2, bx + 8, by + bh - 2, paper[2]);
      // Renglones de tinta sepia en ambas páginas.
      for (const ry of [3, 5, 7, 9]) {
        k.line(bx + 2, by + ry, bx + 6 + (ry % 3 === 0 ? 1 : 0), by + ry, wood[1]);
        k.line(bx + 11, by + ry, bx + 15 + (ry % 2), by + ry, wood[1]);
      }
      // Cinta señaladora roja saliendo por abajo.
      k.rect(bx + 9, by + bh - 1, 2, 3, red[3]);
      k.px(bx + 10, by + bh + 1, red[1]);
      // Tintero oscuro a la derecha.
      const ix = x + 40,
        iy = y + 13;
      k.disc(ix + 1, iy + 1, 3, wood[1]);
      k.disc(ix, iy, 3, iron[1]);
      k.disc(ix, iy, 2, iron[2]);
      k.px(ix - 1, iy - 1, glass[4]);
      k.px(ix, iy, iron[0]);
      // Pluma blanca inclinada saliendo del tintero.
      k.line(ix + 2, iy - 1, ix + 10, iy - 6, wood[1]);
      k.line(ix + 1, iy - 1, ix + 9, iy - 8, paper[4]);
      k.line(ix + 3, iy - 4, ix + 8, iy - 8, paper[3]);
      k.line(ix + 5, iy - 4, ix + 10, iy - 7, paper[4]);
      k.line(ix + 6, iy - 3, ix + 10, iy - 6, paper[2]);
      k.px(ix + 9, iy - 8, paper[4]);
    },
  });

  // Tina: bañera ovalada de madera con aros metálicos y agua celeste con reflejos.
  Props.register('tub', {
    draw(s, k) {
      const cx = s.margin + 16,
        y0 = s.margin + 16,
        y1 = s.margin + 47;
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        iron = k.palettes.iron,
        water = k.palettes.water;
      // Canto oscuro inferior.
      stadium(k, cx, y0 + 2, y1 + 2, 12, (px, py) => k.px(px, py, dark[1]));
      // Aro metálico exterior con bisel cenital.
      stadium(k, cx, y0, y1, 12, (px, py, dx, dy) => {
        const col = dx + dy < -5 ? iron[3] : dx + dy > 7 ? iron[1] : iron[2];
        k.px(px, py, col);
      });
      // Labio grueso de duelas de madera con juntas limpias.
      stadium(k, cx, y0, y1, 10.6, (px, py, dx, dy, d2) => {
        let col = wood[2];
        if (d2 > 82 && dx + dy < -3) col = wood[4];
        else if (dx + dy < -2) col = wood[3];
        else if (dx + dy > 6) col = dark[2];
        // Juntas de duelas en los laterales rectos y extremos curvos.
        const straightSeam = py >= y0 && py <= y1 && (py - y0) % 6 === 0;
        const capSeam = (py < y0 || py > y1) && (dx === 0 || Math.abs(dx) === Math.abs(dy));
        if (straightSeam || capSeam) col = wood[1];
        k.px(px, py, col);
      });
      // Dos flejes de hierro abrazando el borde lateral con remaches.
      for (const by of [y0 + 7, y1 - 8]) {
        k.rect(cx - 12, by, 4, 2, iron[2]);
        k.line(cx - 12, by, cx - 9, by, iron[4]);
        k.line(cx - 12, by + 1, cx - 9, by + 1, iron[1]);
        k.rect(cx + 9, by, 4, 2, iron[1]);
        k.line(cx + 9, by, cx + 11, by, iron[3]);
      }
      // Interior hundido con agua celeste pálida y sombra del borde.
      stadium(k, cx, y0, y1, 8, (px, py, dx, dy, d2) => {
        let col = water[3];
        if (d2 > 44 && dx + dy < 2) col = water[2];
        if (d2 > 54 && (dx < -3 || dy < -3)) col = water[1];
        if (px < cx - 5 && py >= y0 && py <= y1) col = water[2];
        if (px === cx - 7 && py >= y0 && py <= y1) col = water[1];
        k.px(px, py, col);
      });
      // Reflejo claro principal y ondas suaves en la superficie del agua.
      k.line(cx - 3, y0 - 5, cx + 2, y0 - 5, water[4]);
      k.line(cx - 5, y0 - 4, cx - 3, y0 - 4, water[4]);
      k.px(cx - 5, y0 - 3, water[4]);
      k.line(cx - 2, y0 + 5, cx + 4, y0 + 5, water[4]);
      k.line(cx - 4, y0 + 15, cx + 1, y0 + 15, water[4]);
      k.line(cx + 1, y0 + 23, cx + 5, y0 + 23, water[4]);
      k.line(cx - 3, y1 + 3, cx + 2, y1 + 3, water[4]);
      k.line(cx + 2, y0 + 10, cx + 5, y0 + 10, water[2]);
      k.line(cx - 3, y0 + 20, cx + 1, y0 + 20, water[2]);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
