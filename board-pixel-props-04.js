(function (root) {
  'use strict';
  const Props = root.BoardPixelProps;
  if (!Props) return;

  // Helpers puros compartidos por el lote.
  function drawBone(k, x0, y0, x1, y1, bone) {
    const dx = x1 - x0,
      dy = y1 - y0,
      len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len,
      ny = dx / len;
    const ox = Math.round(nx * 0.8),
      oy = Math.round(ny * 0.8);
    k.line(x0, y0, x1, y1, bone[2]);
    k.line(x0 + ox, y0 + oy, x1 + ox, y1 + oy, bone[3]);
    for (const [ex, ey, hi] of [
      [x0, y0, true],
      [x1, y1, false],
    ]) {
      k.px(ex - Math.round(nx), ey - Math.round(ny), bone[1]);
      k.px(ex + Math.round(nx), ey + Math.round(ny), hi ? bone[4] : bone[3]);
      k.px(ex, ey, bone[3]);
    }
  }

  function drawCobble(k, cx, cy, rx, ry, stone, lit) {
    k.ellipse(cx, cy, rx, ry, stone[lit ? 2 : 1]);
    if (rx >= 2 && ry >= 2) {
      k.ellipse(cx - 1, cy - 1, Math.max(1, rx - 1), Math.max(1, ry - 1), stone[lit ? 3 : 2]);
      k.px(cx - 1, cy - 1, stone[lit ? 4 : 3]);
      k.px(cx + rx - 1, cy + ry - 1, stone[1]);
    }
  }

  // Huesos: craneo y huesos dispersos en el piso, planos y sin sombra proyectada.
  Props.register('bones', {
    draw(s, k) {
      const bone = k.palettes.bone;
      const ox = s.margin,
        oy = s.margin;
      // Craneo plano en el cuadrante superior izquierdo.
      const sx = ox + 10,
        sy = oy + 10;
      k.ellipse(sx, sy, 4, 4, bone[2]);
      k.rect(sx - 2, sy + 2, 5, 3, bone[2]);
      k.ellipse(sx - 1, sy - 1, 3, 2, bone[3]);
      k.line(sx - 2, sy - 3, sx, sy - 3, bone[4]);
      k.px(sx - 3, sy - 2, bone[4]);
      k.px(sx + 3, sy + 1, bone[1]);
      k.px(sx + 2, sy + 3, bone[1]);
      k.line(sx - 1, sy + 4, sx + 1, sy + 4, bone[1]);
      // Cuencas oculares, fosa nasal y dientes marcados.
      k.rect(sx - 3, sy, 2, 2, bone[0]);
      k.rect(sx + 1, sy, 2, 2, bone[0]);
      k.px(sx, sy + 2, bone[0]);
      k.px(sx - 1, sy + 4, bone[0]);
      k.px(sx + 1, sy + 4, bone[0]);
      k.px(sx, sy + 3, bone[3]);
      // Costillas curvas en la parte superior derecha.
      for (const [x, y, c] of [
        [20, 6, 3],
        [21, 6, 4],
        [22, 6, 3],
        [23, 7, 3],
        [24, 8, 2],
        [25, 9, 2],
        [26, 10, 1],
        [21, 10, 3],
        [22, 10, 3],
        [23, 11, 2],
        [24, 12, 2],
        [25, 13, 1],
      ])
        k.px(ox + x, oy + y, bone[c]);
      // Femures separados con claridad en la mitad inferior.
      drawBone(k, ox + 5, oy + 21, ox + 16, oy + 26, bone);
      drawBone(k, ox + 22, oy + 26, ox + 27, oy + 17, bone);
      // Hueso corto suelto en el centro.
      k.line(ox + 15, oy + 16, ox + 19, oy + 15, bone[3]);
      k.line(ox + 15, oy + 17, ox + 19, oy + 16, bone[1]);
      k.px(ox + 14, oy + 16, bone[4]);
      k.px(ox + 20, oy + 15, bone[2]);
    },
  });

  // Telarana: red de arana en la esquina con hilos palidos y finos pegados al piso.
  Props.register('web', {
    draw(s, k) {
      const silk = k.palettes.clothWhite;
      const x0 = s.margin + 1,
        y0 = s.margin + 1;
      const angles = [0, Math.PI / 8, Math.PI / 4, (3 * Math.PI) / 8, Math.PI / 2];
      const maxR = 27;
      // Cinco radios principales desde el rincon superior izquierdo.
      for (let i = 0; i < angles.length; i++) {
        const a = angles[i];
        const r = i === 0 || i === 4 ? maxR : i === 2 ? 26 : 25;
        const ex = x0 + Math.round(Math.cos(a) * r);
        const ey = y0 + Math.round(Math.sin(a) * r);
        k.line(x0, y0, ex, ey, i <= 2 ? silk[3] : silk[2]);
      }
      // Tres arcos concentricos ligeramente curvados hacia adentro entre radios.
      for (const [ring, col] of [
        [10, silk[3]],
        [18, silk[3]],
        [25, silk[2]],
      ]) {
        for (let i = 0; i < angles.length - 1; i++) {
          const a0 = angles[i],
            a1 = angles[i + 1],
            am = (a0 + a1) / 2;
          const ax = x0 + Math.round(Math.cos(a0) * ring);
          const ay = y0 + Math.round(Math.sin(a0) * ring);
          const bx = x0 + Math.round(Math.cos(a1) * ring);
          const by = y0 + Math.round(Math.sin(a1) * ring);
          const mx = x0 + Math.round(Math.cos(am) * (ring - 2));
          const my = y0 + Math.round(Math.sin(am) * (ring - 2));
          k.line(ax, ay, mx, my, col);
          k.line(mx, my, bx, by, col);
        }
      }
      // Nodos luminosos en los cruces principales y el anclaje del rincon.
      k.px(x0, y0, silk[4]);
      k.px(x0 + 1, y0, silk[4]);
      k.px(x0, y0 + 1, silk[4]);
      for (const ring of [10, 18]) {
        for (const a of angles) {
          k.px(x0 + Math.round(Math.cos(a) * ring), y0 + Math.round(Math.sin(a) * ring), silk[4]);
        }
      }
    },
  });

  // Pozo: brocal circular de piedra con agua profunda, travesano de madera, soga y balde.
  Props.register('well', {
    draw(s, k) {
      const stone = k.palettes.stone,
        water = k.palettes.water,
        dark = k.palettes.woodDark,
        wood = k.palettes.woodLight,
        straw = k.palettes.straw,
        iron = k.palettes.iron;
      const cx = s.margin + 16,
        cy = s.margin + 16;
      // Canto inferior del brocal cilindrico de piedra.
      k.ellipse(cx, cy + 2, 13, 13, stone[1]);
      // Brocal de sillares en anillo con abertura amplia de agua oscura.
      for (let dy = -13; dy <= 13; dy++)
        for (let dx = -13; dx <= 13; dx++) {
          const d = Math.hypot(dx, dy);
          if (d > 13.1) continue;
          if (d >= 8.4) {
            const ang = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2);
            const seg = Math.floor((ang / (Math.PI * 2)) * 10);
            const edgeJoint = Math.abs((((ang / (Math.PI * 2)) * 10) % 1) - 0.5) > 0.45;
            let col = dx + dy < -5 ? stone[3] : dx + dy > 6 ? stone[1] : stone[2];
            if (d > 12.1 && dx + dy < -4) col = stone[4];
            if (d < 9.3) col = dx + dy < 0 ? stone[1] : stone[3];
            if (edgeJoint && d > 9.1 && d < 12.5) col = stone[0];
            else if (k.hash(seg, Math.floor(d), s.seed) > 0.88) col = stone[1];
            k.px(cx + dx, cy + dy, col);
          } else {
            // Pozo profundo con agua oscura y sombra del borde superior izquierdo.
            let col = water[1];
            if (dx + dy < -5 && d > 5.5) col = water[0];
            else if (dx + dy > 2 && d < 7) col = water[2];
            k.px(cx + dx, cy + dy, col);
          }
        }
      // Reflejos discretos en el agua oscura, visibles debajo y arriba de la viga.
      k.line(cx - 5, cy + 2, cx - 2, cy + 2, water[3]);
      k.px(cx - 4, cy + 1, water[4]);
      k.line(cx - 3, cy + 5, cx - 1, cy + 5, water[2]);
      k.line(cx + 2, cy - 6, cx + 4, cy - 6, water[2]);
      // Postes laterales sobre el brocal y viga travesano desplazada hacia arriba para mostrar el agua.
      const barY = cy - 4;
      k.rect(cx - 13, barY - 1, 3, 5, dark[0]);
      k.rect(cx - 12, barY, 2, 3, dark[3]);
      k.px(cx - 12, barY, wood[3]);
      k.rect(cx + 11, barY - 1, 3, 5, dark[0]);
      k.rect(cx + 11, barY, 2, 3, dark[2]);
      k.px(cx + 11, barY, dark[4]);
      // Manivela metalica a la derecha.
      k.rect(cx + 14, barY, 2, 2, iron[2]);
      k.px(cx + 14, barY, iron[4]);
      k.rect(cx + 15, barY - 2, 1, 3, iron[3]);
      // Travesano horizontal de madera con soga enrollada.
      k.rect(cx - 12, barY - 1, 25, 5, dark[0]);
      k.rect(cx - 12, barY, 25, 3, dark[2]);
      k.line(cx - 12, barY, cx + 11, barY, wood[3]);
      k.line(cx - 11, barY + 2, cx + 12, barY + 2, dark[1]);
      for (let i = -3; i <= 2; i++) {
        const col = i % 2 === 0 ? straw[3] : straw[2];
        k.line(cx + i, barY, cx + i, barY + 2, col);
        k.px(cx + i, barY, i % 2 === 0 ? straw[4] : straw[3]);
      }
      // Soga bajando desde el rodillo hasta el balde de madera apoyado en el borde inferior derecho.
      const bx = cx + 3,
        by = cy + 4;
      k.line(cx, barY + 3, bx - 1, by - 2, straw[3]);
      k.px(cx + 1, barY + 4, straw[4]);
      // Balde de madera clara bien contrastado contra el agua oscura.
      k.disc(bx, by, 4, dark[0]);
      k.disc(bx, by, 3, wood[2]);
      k.ellipse(bx, by, 3, 3, wood[3], 1);
      k.line(bx - 2, by - 2, bx + 1, by - 2, wood[4]);
      k.px(bx + 2, by + 2, wood[1]);
      k.disc(bx, by, 2, water[2]);
      k.px(bx - 1, by - 1, water[4]);
      k.line(bx - 2, by, bx + 2, by, iron[3]);
      k.px(bx, by, straw[4]);
    },
  });

  // Fuente: fuente circular de piedra con pileta celeste, surtidor central y ondas concentricas.
  Props.register('fountain', {
    draw(s, k) {
      const stone = k.palettes.stone,
        water = k.palettes.water;
      const cx = s.margin + 32,
        cy = s.margin + 32;
      // Canto inferior de la base de piedra.
      k.ellipse(cx, cy + 2, 28, 28, stone[1]);
      // Muro circular de sillares y cuenca de agua celeste.
      for (let dy = -28; dy <= 28; dy++)
        for (let dx = -28; dx <= 28; dx++) {
          const d = Math.hypot(dx, dy);
          if (d > 28.2) continue;
          if (d >= 21.5) {
            const ang = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2);
            const seg = Math.floor((ang / (Math.PI * 2)) * 16);
            const frac = ((ang / (Math.PI * 2)) * 16) % 1;
            const joint = frac < 0.045 || frac > 0.955;
            let col = dx + dy < -10 ? stone[3] : dx + dy > 10 ? stone[1] : stone[2];
            if (d > 26.8 && dx + dy < -8) col = stone[4];
            else if (d < 22.8) col = dx + dy < 0 ? stone[1] : stone[3];
            if (joint && d > 22.3 && d < 27.4) col = stone[0];
            else if (k.hash(seg, Math.floor(d / 3), s.seed) > 0.92) col = stone[1];
            k.px(cx + dx, cy + dy, col);
          } else {
            // Cuenca de agua calma celeste con sombra bajo el borde superior izquierdo.
            let col = d > 17.5 ? water[2] : water[3];
            if (d > 19.6 && dx + dy < 2) col = water[1];
            else if (d > 20.5 && dx + dy < -8) col = stone[0];
            k.px(cx + dx, cy + dy, col);
          }
        }
      // Ondas concentricas suaves y quebradas sobre la pileta celeste.
      for (let dy = -20; dy <= 20; dy++)
        for (let dx = -20; dx <= 20; dx++) {
          const d = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);
          if (Math.abs(d - 16.5) < 0.5 && Math.sin(ang * 3 + 0.6) > 0.3) k.px(cx + dx, cy + dy, water[4]);
          if (Math.abs(d - 12.2) < 0.5 && Math.cos(ang * 4 - 0.3) > 0.2) k.px(cx + dx, cy + dy, water[4]);
          if (Math.abs(d - 14.3) < 0.45 && Math.sin(ang * 2 - 1.1) > 0.5) k.px(cx + dx, cy + dy, water[2]);
        }
      // Sombra breve del pedestal central en el agua hacia abajo a la derecha.
      k.ellipse(cx + 2, cy + 2, 8, 8, water[1]);
      // Pedestal central tallado en dos niveles.
      k.disc(cx, cy, 8, stone[0]);
      for (let dy = -7; dy <= 7; dy++)
        for (let dx = -7; dx <= 7; dx++) {
          const d = Math.hypot(dx, dy);
          if (d > 7.2) continue;
          let col = dx + dy < -2 ? stone[3] : dx + dy > 3 ? stone[1] : stone[2];
          if (d > 6.1 && dx + dy < -2) col = stone[4];
          k.px(cx + dx, cy + dy, col);
        }
      // Tazon superior con agua y chorro central con salpicaduras suaves en cuatro arcos.
      k.disc(cx, cy, 4, water[2]);
      k.disc(cx, cy, 3, water[3]);
      k.disc(cx, cy, 1, stone[3]);
      k.px(cx, cy, water[4]);
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        k.px(cx + sx * 2, cy + sy * 2, water[4]);
        k.px(cx + sx * 3, cy + sy * 3, water[4]);
        k.px(cx + sx * 5, cy + sy * 5, water[4]);
        k.px(cx + sx * 6, cy + sy * 6, water[4]);
        k.px(cx + sx * 7, cy + sy * 6, water[4]);
        k.px(cx + sx * 6, cy + sy * 7, water[2]);
      }
    },
  });

  // Carro: caja de tablones con barandas, dos ruedas laterales con aro de hierro y varas con manija.
  Props.register('cart', {
    draw(s, k) {
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        iron = k.palettes.iron;
      const ox = s.margin,
        oy = s.margin;
      // Dos ruedas laterales robustas vistas desde arriba con cubo y llanta de hierro.
      for (const wy of [oy + 1, oy + 26]) {
        const top = wy < oy + 16;
        k.rect(ox + 16, wy, 17, 5, dark[0]);
        k.rect(ox + 17, wy + 1, 15, 3, dark[2]);
        k.line(ox + 17, wy + (top ? 1 : 3), ox + 31, wy + (top ? 1 : 3), iron[top ? 3 : 1]);
        k.line(ox + 18, wy + (top ? 1 : 2), ox + 26, wy + (top ? 1 : 2), top ? iron[4] : wood[2]);
        k.line(ox + 18, wy + (top ? 3 : 1), ox + 30, wy + (top ? 3 : 1), wood[1]);
        for (const rx of [ox + 20, ox + 24, ox + 28]) k.px(rx, wy + 2, dark[1]);
        const hy = top ? wy - 1 : wy + 4;
        k.rect(ox + 23, hy, 3, 2, iron[2]);
        k.px(ox + 23, hy, iron[4]);
      }
      // Varas delanteras y barra transversal de arrastre hacia la derecha.
      for (const sy of [oy + 9, oy + 20]) {
        k.rect(ox + 45, sy, 15, 3, dark[1]);
        k.line(ox + 45, sy, ox + 59, sy, wood[3]);
        k.line(ox + 45, sy + 1, ox + 59, sy + 1, dark[2]);
      }
      k.rect(ox + 58, oy + 8, 3, 16, dark[1]);
      k.line(ox + 58, oy + 8, ox + 58, oy + 22, wood[3]);
      k.px(ox + 58, oy + 8, wood[4]);
      k.line(ox + 59, oy + 9, ox + 59, oy + 22, dark[2]);
      // Canto inferior de la caja del carro.
      k.rect(ox + 5, oy + 8, 41, 19, dark[1]);
      // Piso interior de tablones calmos.
      k.planks(ox + 7, oy + 8, 37, 16, wood, false, 4);
      // Sombra interna leve proyectada por las barandas superior e izquierda.
      k.line(ox + 8, oy + 9, ox + 42, oy + 9, wood[1]);
      k.line(ox + 8, oy + 9, ox + 8, oy + 22, wood[1]);
      // Cuatro barandas de madera enmarcando la caja del carro.
      k.rect(ox + 5, oy + 6, 41, 3, dark[2]);
      k.line(ox + 5, oy + 6, ox + 44, oy + 6, wood[4]);
      k.line(ox + 5, oy + 7, ox + 44, oy + 7, wood[3]);
      k.line(ox + 6, oy + 8, ox + 44, oy + 8, dark[0]);
      k.rect(ox + 5, oy + 23, 41, 3, dark[2]);
      k.line(ox + 6, oy + 23, ox + 44, oy + 23, dark[0]);
      k.line(ox + 6, oy + 24, ox + 44, oy + 24, wood[2]);
      k.line(ox + 5, oy + 25, ox + 45, oy + 25, dark[1]);
      k.rect(ox + 5, oy + 6, 3, 20, dark[2]);
      k.line(ox + 5, oy + 6, ox + 5, oy + 24, wood[3]);
      k.line(ox + 7, oy + 9, ox + 7, oy + 22, dark[0]);
      k.rect(ox + 43, oy + 6, 3, 20, dark[2]);
      k.line(ox + 43, oy + 9, ox + 43, oy + 22, dark[0]);
      k.line(ox + 45, oy + 7, ox + 45, oy + 25, dark[1]);
      // Herrajes de hierro en esquinas y centro de las barandas.
      for (const [rx, ry] of [
        [ox + 5, oy + 6],
        [ox + 43, oy + 6],
        [ox + 5, oy + 24],
        [ox + 43, oy + 24],
        [ox + 24, oy + 6],
        [ox + 24, oy + 24],
      ])
        k.rivet(rx, ry, iron);
    },
  });

  // Puesto de feria: toldo a rayas rojas y blancas sobre un mostrador de madera con mercaderia.
  Props.register('stall', {
    draw(s, k) {
      const red = k.palettes.clothRed,
        white = k.palettes.clothWhite,
        wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        straw = k.palettes.straw,
        foliage = k.palettes.foliage,
        brass = k.palettes.brass,
        glass = k.palettes.glass;
      const ox = s.margin,
        oy = s.margin;
      // Mostrador de madera adelantado bajo el toldo.
      k.rect(ox + 4, oy + 27, 56, 3, dark[1]);
      k.planks(ox + 4, oy + 17, 56, 11, wood, false, 5);
      k.line(ox + 4, oy + 27, ox + 59, oy + 27, dark[2]);
      k.line(ox + 59, oy + 17, ox + 59, oy + 29, dark[1]);
      // Sombra del toldo sobre el borde trasero del mostrador.
      k.rect(ox + 4, oy + 17, 56, 2, dark[1]);
      // Mercaderia variada sobre el mostrador: canasta con manzanas, panes, verduras y frascos.
      k.rect(ox + 8, oy + 20, 9, 6, dark[0]);
      k.rect(ox + 9, oy + 21, 7, 4, straw[2]);
      k.line(ox + 9, oy + 21, ox + 15, oy + 21, straw[4]);
      for (const [ax, ay] of [
        [10, 22],
        [13, 22],
        [11, 24],
        [14, 24],
      ]) {
        k.rect(ox + ax, oy + ay, 2, 2, red[3]);
        k.px(ox + ax, oy + ay, red[4]);
      }
      for (const bx of [ox + 21, ox + 27]) {
        k.ellipse(bx + 2, oy + 23, 2, 2, brass[2]);
        k.px(bx + 1, oy + 22, brass[4]);
        k.px(bx + 2, oy + 22, brass[3]);
        k.px(bx + 3, oy + 24, brass[1]);
      }
      k.rect(ox + 34, oy + 20, 10, 6, dark[0]);
      k.rect(ox + 35, oy + 21, 8, 4, dark[2]);
      for (const [vx, vy] of [
        [36, 22],
        [39, 22],
        [41, 23],
        [37, 24],
      ]) {
        k.rect(ox + vx, oy + vy, 2, 2, foliage[3]);
        k.px(ox + vx, oy + vy, foliage[4]);
      }
      for (const [fx, fy, pal] of [
        [48, 22, glass],
        [52, 21, brass],
        [55, 23, glass],
      ]) {
        k.disc(ox + fx, oy + fy, 2, pal[2]);
        k.px(ox + fx - 1, oy + fy - 1, pal[4]);
        k.px(ox + fx + 1, oy + fy + 1, pal[1]);
      }
      // Postes de madera asomando en las esquinas del mostrador.
      for (const px of [ox + 3, ox + 59]) {
        k.rect(px, oy + 17, 2, 11, dark[1]);
        k.px(px, oy + 17, dark[3]);
      }
      // Toldo inclinado a seis rayas limpias rojas y blancas con cenefa festoneada.
      const ax = ox + 2,
        ay = oy + 2,
        stripeW = 10;
      for (let i = 0; i < 6; i++) {
        const pal = i % 2 === 0 ? red : white;
        const sx = ax + i * stripeW;
        k.rect(sx, ay, stripeW, 13, pal[3]);
        k.line(sx, ay, sx + stripeW - 1, ay, pal[4]);
        k.line(sx, ay + 1, sx + stripeW - 1, ay + 1, pal[4]);
        // Pliegue suave y cenefa frontal sombreada con feston.
        k.line(sx + 5, ay + 3, sx + 5, ay + 12, pal[2]);
        k.rect(sx, ay + 13, stripeW, 3, pal[2]);
        k.line(sx, ay + 15, sx + stripeW - 1, ay + 15, pal[1]);
        k.rect(sx + 1, ay + 16, 3, 1, pal[1]);
        k.rect(sx + 6, ay + 16, 3, 1, pal[1]);
      }
      // Separacion sutil bajo la cenefa y bordes de luz del toldo.
      k.line(ax, ay, ax, ay + 15, red[4]);
      k.line(ax + 59, ay + 1, ax + 59, ay + 15, white[1]);
    },
  });

  // Carpa: carpa de lona vista desde arriba con cumbrera central, dos panos inclinados, vientos y estacas.
  Props.register('tent', {
    draw(s, k) {
      const canvas = k.palettes.clothWhite,
        trim = k.palettes.clothBrown,
        dark = k.palettes.woodDark,
        wood = k.palettes.woodLight,
        straw = k.palettes.straw;
      const ox = s.margin,
        oy = s.margin,
        cx = ox + 32;
      // Seis vientos tensos ligeramente abiertos en angulo con estacas de madera.
      for (const [ry, dy] of [
        [oy + 11, -3],
        [oy + 32, 0],
        [oy + 53, 3],
      ]) {
        k.line(ox + 4, ry + dy, ox + 11, ry, straw[2]);
        k.px(ox + 6, ry + Math.round(dy * 0.6), straw[3]);
        k.rect(ox + 2, ry + dy - 1, 2, 2, dark[1]);
        k.px(ox + 2, ry + dy - 1, wood[3]);
        k.line(ox + 53, ry, ox + 60, ry + dy, straw[1]);
        k.px(ox + 57, ry + Math.round(dy * 0.6), straw[2]);
        k.rect(ox + 60, ry + dy - 1, 2, 2, dark[1]);
        k.px(ox + 60, ry + dy - 1, wood[2]);
      }
      // Pano izquierdo iluminado y pano derecho en sombra suave, con aleros levemente tensados.
      k.poly(
        [
          [ox + 10, oy + 9],
          [cx, oy + 8],
          [cx, oy + 56],
          [ox + 10, oy + 55],
          [ox + 11, oy + 42],
          [ox + 10, oy + 32],
          [ox + 11, oy + 21],
        ],
        canvas[3],
      );
      k.poly(
        [
          [cx, oy + 8],
          [ox + 54, oy + 9],
          [ox + 53, oy + 21],
          [ox + 54, oy + 32],
          [ox + 53, oy + 42],
          [ox + 54, oy + 55],
          [cx, oy + 56],
        ],
        canvas[2],
      );
      // Borde superior iluminado y canto derecho/inferior sombreado.
      k.line(ox + 10, oy + 9, cx - 1, oy + 8, canvas[4]);
      k.line(ox + 10, oy + 10, ox + 10, oy + 54, canvas[4]);
      k.line(ox + 54, oy + 10, ox + 54, oy + 54, canvas[1]);
      k.line(cx + 1, oy + 56, ox + 54, oy + 55, canvas[1]);
      k.line(ox + 10, oy + 55, cx - 1, oy + 56, canvas[2]);
      // Pliegues cortos y calmos de tension cerca de los anclajes.
      for (const ry of [oy + 11, oy + 32, oy + 53]) {
        k.line(ox + 12, ry, ox + 21, ry - 1, canvas[2]);
        k.line(ox + 43, ry - 1, ox + 52, ry, canvas[1]);
      }
      // Refuerzo de cumbrera central y puntas de los postes en los extremos.
      k.rect(cx - 1, oy + 8, 3, 48, trim[2]);
      k.line(cx - 1, oy + 8, cx - 1, oy + 55, trim[3]);
      k.line(cx + 1, oy + 8, cx + 1, oy + 55, trim[1]);
      k.line(cx - 2, oy + 8, cx - 2, oy + 55, canvas[4]);
      k.line(cx + 2, oy + 8, cx + 2, oy + 55, canvas[1]);
      for (const py of [oy + 6, oy + 56]) {
        k.rect(cx - 1, py, 3, 2, dark[1]);
        k.px(cx - 1, py, wood[3]);
      }
      // Abertura triangular de entrada en el frente inferior con solapas recogidas.
      k.poly(
        [
          [cx, oy + 45],
          [cx + 8, oy + 56],
          [cx - 8, oy + 56],
        ],
        dark[0],
      );
      k.line(cx - 1, oy + 45, cx - 9, oy + 56, trim[3]);
      k.line(cx - 2, oy + 47, cx - 10, oy + 56, canvas[4]);
      k.line(cx + 1, oy + 45, cx + 9, oy + 56, trim[1]);
      k.line(cx + 2, oy + 47, cx + 10, oy + 56, canvas[1]);
      // Refuerzos de cuero en los ojales donde nacen los vientos.
      for (const ry of [oy + 11, oy + 32, oy + 53]) {
        k.rect(ox + 10, ry - 1, 2, 3, trim[2]);
        k.rect(ox + 52, ry - 1, 2, 3, trim[1]);
      }
    },
  });

  // Fogata: aro de piedras con troncos cruzados, brasas y fuego vivo de brillo plano duro.
  Props.register('campfire', {
    draw(s, k) {
      const stone = k.palettes.stone,
        dark = k.palettes.woodDark,
        wood = k.palettes.woodLight,
        fire = k.palettes.fire;
      const cx = s.margin + 16,
        cy = s.margin + 16;
      // Lecho de cenizas y brasas oscuras en el centro.
      k.disc(cx, cy, 9, dark[0]);
      k.disc(cx, cy, 7, fire[1]);
      // Aro bien legible de ocho piedras grises alrededor del fuego.
      const stones = [
        [-10, -4, 3, 3, true],
        [-6, -10, 3, 3, true],
        [2, -11, 3, 3, true],
        [9, -7, 3, 3, false],
        [11, 1, 3, 3, false],
        [8, 9, 3, 3, false],
        [0, 11, 3, 3, false],
        [-8, 8, 3, 3, true],
        [-11, 3, 2, 3, true],
      ];
      for (const [dx, dy, rx, ry, lit] of stones) drawCobble(k, cx + dx, cy + dy, rx, ry, stone, lit);
      // Dos troncos cruzados bien visibles sobresaliendo desde las brasas.
      for (const [ax, ay, bx, by] of [
        [-8, -7, 8, 7],
        [8, -7, -8, 7],
      ]) {
        k.line(cx + ax, cy + ay + 1, cx + bx, cy + by + 1, dark[1]);
        k.line(cx + ax, cy + ay, cx + bx, cy + by, wood[2]);
        k.line(cx + ax, cy + ay - 1, cx + bx, cy + by - 1, wood[3]);
      }
      // Puntas cortadas claras en los cuatro extremos de los troncos.
      for (const [ex, ey] of [
        [-8, -7],
        [8, -7],
        [-8, 7],
        [8, 7],
      ])
        k.px(cx + ex, cy + ey, wood[4]);
      // Brillo plano duro y llamas escalonadas en el centro.
      k.glow(cx, cy, 3, fire);
      k.poly(
        [
          [cx - 4, cy + 2],
          [cx - 3, cy - 3],
          [cx - 1, cy - 5],
          [cx + 1, cy - 3],
          [cx + 3, cy - 4],
          [cx + 4, cy + 1],
          [cx + 2, cy + 4],
          [cx - 2, cy + 4],
        ],
        fire[3],
      );
      k.poly(
        [
          [cx - 2, cy + 1],
          [cx - 1, cy - 2],
          [cx, cy - 3],
          [cx + 2, cy - 1],
          [cx + 1, cy + 2],
          [cx - 1, cy + 2],
        ],
        fire[4],
      );
      k.px(cx + 3, cy - 3, fire[4]);
      k.px(cx - 3, cy + 1, fire[2]);
      k.px(cx + 3, cy + 3, fire[2]);
    },
  });

  // Farol de calle: poste de hierro con brazo forjado y cabeza de farol de brillo calido plano.
  Props.register('lamp', {
    draw(s, k) {
      const iron = k.palettes.iron,
        stone = k.palettes.stone,
        fire = k.palettes.fire,
        brass = k.palettes.brass;
      const ox = s.margin,
        oy = s.margin;
      const px = ox + 10,
        py = oy + 16;
      const lx = ox + 21,
        ly = oy + 16;
      // Base octagonal de piedra y poste de hierro a la izquierda.
      k.disc(px, py, 3, stone[2]);
      k.line(px - 2, py - 2, px + 1, py - 2, stone[3]);
      k.px(px - 2, py - 2, stone[4]);
      k.line(px - 1, py + 2, px + 2, py + 2, stone[1]);
      k.disc(px, py, 2, iron[1]);
      k.px(px - 1, py - 1, iron[4]);
      k.px(px, py - 1, iron[3]);
      k.px(px - 1, py, iron[3]);
      k.px(px, py, iron[2]);
      // Brazo horizontal forjado sosteniendo la cabeza del farol.
      k.rect(px + 2, py - 1, 8, 3, iron[1]);
      k.line(px + 2, py - 1, px + 9, py - 1, iron[3]);
      k.px(px + 3, py - 1, iron[4]);
      k.px(px + 5, py + 2, iron[2]);
      k.px(px + 5, py - 2, iron[3]);
      // Brillo plano duro alrededor de la cabeza cuadrada del farol.
      k.glow(lx, ly, 4, fire);
      // Farol cuadrado con vidrios luminosos, esquinas de hierro y remate de bronce.
      k.rect(lx - 3, ly - 3, 7, 7, iron[0]);
      k.rect(lx - 2, ly - 2, 5, 5, fire[3]);
      k.rect(lx - 1, ly - 1, 3, 3, fire[4]);
      k.px(lx - 3, ly - 3, iron[4]);
      k.px(lx + 3, ly - 3, iron[3]);
      k.px(lx - 3, ly + 3, iron[3]);
      k.px(lx + 3, ly + 3, iron[1]);
      k.px(lx, ly, brass[2]);
      k.px(lx - 1, ly - 1, fire[4]);
    },
  });

  // Cerca: tramo de cerca de madera con dos travesanos cercanos y postes espaciados parejo.
  Props.register('fence', {
    draw(s, k) {
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        iron = k.palettes.iron;
      const ox = s.margin,
        oy = s.margin;
      // Dos travesanos horizontales continuos a lo largo del centro de la casilla.
      for (const ry of [oy + 11, oy + 17]) {
        k.rect(ox, ry, 32, 3, wood[2]);
        k.line(ox, ry, ox + 31, ry, wood[4]);
        k.line(ox, ry + 1, ox + 31, ry + 1, wood[3]);
        k.line(ox, ry + 2, ox + 31, ry + 2, wood[1]);
        for (let i = 2; i < 30; i += 6) {
          if (k.hash(i, ry, s.seed) > 0.45) k.line(ox + i, ry + 1, ox + i + 2, ry + 1, wood[2]);
        }
      }
      // Dos postes robustos en x=6 y x=22 para mantener separacion uniforme al encastrar tramos.
      for (const px of [ox + 6, ox + 22]) {
        k.rect(px, oy + 10, 5, 11, dark[0]);
        k.rect(px, oy + 10, 5, 10, dark[2]);
        k.line(px, oy + 10, px + 4, oy + 10, dark[4]);
        k.line(px, oy + 10, px, oy + 19, dark[3]);
        k.line(px + 4, oy + 11, px + 4, oy + 20, dark[1]);
        k.line(px + 1, oy + 20, px + 4, oy + 20, dark[1]);
        // Cabeza cuadrada superior del poste y clavos de sujecion.
        k.rect(px + 1, oy + 11, 3, 3, wood[3]);
        k.line(px + 1, oy + 11, px + 3, oy + 11, wood[4]);
        k.px(px + 3, oy + 13, wood[1]);
        k.px(px + 2, oy + 18, iron[3]);
      }
    },
  });

  // Fardo de heno: bloque rectangular de paja dorada con textura fibrosa y dos ataduras.
  Props.register('hay', {
    draw(s, k) {
      const straw = k.palettes.straw,
        twine = k.palettes.clothBrown;
      const ox = s.margin,
        oy = s.margin;
      const x = ox + 4,
        y = oy + 6,
        w = 24,
        h = 20;
      // Cuerpo del fardo con ligera cintura donde aprietan las dos cuerdas.
      k.rect(x, y + 1, w, h - 2, straw[2]);
      k.rect(x + 1, y, w - 2, h, straw[2]);
      // Cara frontal inferior mas oscura que sugiere el volumen del fardo.
      k.rect(x + 1, y + h - 4, w - 2, 4, straw[1]);
      // Luz arriba a la izquierda en bandas tranquilas.
      k.rect(x + 1, y, w - 3, 5, straw[3]);
      k.line(x + 2, y, x + w - 4, y, straw[4]);
      k.line(x, y + 2, x, y + h - 4, straw[3]);
      k.line(x + w - 1, y + 2, x + w - 1, y + h - 2, straw[1]);
      // Fibras horizontales dispersas de paja seca.
      for (let j = 1; j < h - 1; j++)
        for (let i = 1; i < w - 3; i += 3) {
          const hval = k.hash(i, j, s.seed);
          if (j >= h - 4) {
            if (hval > 0.65) k.line(x + i, y + j, x + i + 1, y + j, straw[2]);
          } else if (hval > 0.78) {
            k.line(x + i, y + j, x + i + 2, y + j, straw[1]);
          } else if (hval < 0.16 && j < 11) {
            k.line(x + i, y + j, x + i + 1, y + j, straw[4]);
          }
        }
      // Briznas sueltas asomando en los extremos izquierdo y derecho.
      for (const [bx, by, col] of [
        [x - 1, y + 4, straw[3]],
        [x - 1, y + 10, straw[2]],
        [x - 1, y + 15, straw[1]],
        [x + w, y + 5, straw[2]],
        [x + w, y + 12, straw[1]],
        [x + w, y + 16, straw[1]],
      ])
        k.px(bx, by, col);
      // Dos ataduras de cordel con leve muesca arriba y abajo.
      for (const tx of [x + 7, x + 16]) {
        k.px(tx, y, twine[0]);
        k.px(tx, y + h - 1, twine[0]);
        k.line(tx, y + 1, tx, y + h - 2, twine[1]);
        k.line(tx - 1, y + 1, tx - 1, y + h - 4, straw[1]);
        k.px(tx, y + 2, twine[3]);
        k.px(tx, y + 3, twine[2]);
        k.px(tx, y + 11, twine[2]);
      }
    },
  });

  // Tronco caido: tronco de corteza surcada con nudo lateral, corte claro a la derecha y musgo.
  Props.register('log', {
    draw(s, k) {
      const dark = k.palettes.woodDark,
        wood = k.palettes.woodLight,
        moss = k.palettes.foliage;
      const ox = s.margin,
        oy = s.margin;
      // Pequeno tocon de rama rota en el lomo superior para romper la silueta.
      k.poly(
        [
          [ox + 20, oy + 10],
          [ox + 23, oy + 6],
          [ox + 26, oy + 7],
          [ox + 25, oy + 10],
        ],
        dark[2],
      );
      k.line(ox + 21, oy + 9, ox + 23, oy + 6, dark[3]);
      k.px(ox + 23, oy + 6, wood[3]);
      k.px(ox + 24, oy + 7, wood[2]);
      // Cuerpo cilindrico del tronco con borde izquierdo irregular de rotura.
      k.rect(ox + 5, oy + 9, 51, 13, dark[2]);
      k.rect(ox + 5, oy + 9, 50, 3, dark[3]);
      k.line(ox + 6, oy + 9, ox + 52, oy + 9, dark[4]);
      k.rect(ox + 5, oy + 16, 51, 6, dark[1]);
      k.line(ox + 6, oy + 21, ox + 54, oy + 21, dark[0]);
      // Extremo izquierdo astillado.
      k.rect(ox + 3, oy + 11, 2, 9, dark[2]);
      k.line(ox + 3, oy + 11, ox + 3, oy + 15, dark[3]);
      k.px(ox + 4, oy + 10, dark[3]);
      k.px(ox + 4, oy + 20, dark[1]);
      // Surcos longitudinales de corteza.
      for (let j = 0; j < 11; j += 2)
        for (let i = 0; i < 46; i += 4) {
          const hval = k.hash(i, j, s.seed);
          if (hval > 0.62) k.line(ox + 6 + i, oy + 10 + j, ox + 8 + i, oy + 10 + j, j > 6 ? dark[0] : dark[1]);
          else if (hval < 0.22 && j < 6) k.line(ox + 6 + i, oy + 10 + j, ox + 8 + i, oy + 10 + j, dark[4]);
        }
      // Extremo cortado claro a la derecha alineado con el cilindro y con anillos.
      const ex = ox + 56,
        ey = oy + 15;
      k.ellipse(ex, ey, 5, 6, dark[0]);
      k.ellipse(ex, ey, 4, 5, wood[2]);
      for (let dy = -5; dy <= 5; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          const d = (dx / 3.6) ** 2 + (dy / 4.8) ** 2;
          if (d > 1) continue;
          let col = dx + dy < -1 ? wood[3] : wood[2];
          if (d > 0.42 && d < 0.66) col = wood[1];
          else if (dx < 0 && dy < -2) col = wood[4];
          k.px(ex + dx, ey + dy, col);
        }
      k.px(ex, ey, dark[1]);
      // Dos parches discretos de musgo verde adheridos a la cara superior.
      for (const [mx, my, rx, ry] of [
        [ox + 15, oy + 11, 4, 2],
        [ox + 38, oy + 12, 4, 2],
      ]) {
        k.ellipse(mx, my, rx, ry, moss[1]);
        k.ellipse(mx, my - 1, Math.max(1, rx - 1), 1, moss[2]);
        k.line(mx - rx + 2, my - 1, mx, my - 1, moss[3]);
        k.px(mx - 1, my - 1, moss[4]);
      }
      k.px(ox + 12, oy + 13, moss[2]);
      k.px(ox + 41, oy + 14, moss[1]);
    },
  });

  // Tocon: tocon de arbol con raices abiertas, corteza rugosa y anillos de crecimiento claros.
  Props.register('stump', {
    draw(s, k) {
      const dark = k.palettes.woodDark,
        wood = k.palettes.woodLight,
        moss = k.palettes.foliage;
      const cx = s.margin + 16,
        cy = s.margin + 16;
      // Cinco raices suaves saliendo de la base para anclar la silueta.
      for (const [dx, dy, lit] of [
        [-10, -5, true],
        [6, -10, true],
        [11, 2, false],
        [4, 11, false],
        [-9, 8, false],
      ]) {
        k.line(cx, cy + 1, cx + dx, cy + dy + 1, dark[1]);
        k.line(cx, cy, cx + dx, cy + dy, lit ? dark[3] : dark[2]);
        k.disc(cx + Math.round(dx * 0.7), cy + Math.round(dy * 0.7), 2, lit ? dark[2] : dark[1]);
      }
      // Base de corteza con canto inferior oscuro y borde irregular.
      k.ellipse(cx, cy + 2, 10, 9, dark[1]);
      for (let dy = -9; dy <= 9; dy++)
        for (let dx = -10; dx <= 10; dx++) {
          const ang = Math.atan2(dy, dx);
          const wobble = Math.sin(ang * 7) * 0.55;
          const d = Math.hypot(dx / 10, dy / 9) + wobble * 0.05;
          if (d > 1) continue;
          let col = dx + dy < -3 ? dark[3] : dx + dy > 4 ? dark[1] : dark[2];
          if (d > 0.84 && Math.abs(Math.sin(ang * 9)) > 0.85) col = dark[0];
          k.px(cx + dx, cy + dy, col);
        }
      // Corte superior claro con anillos concentricos de crecimiento y grieta radial.
      for (let dy = -7; dy <= 6; dy++)
        for (let dx = -8; dx <= 8; dx++) {
          const d = Math.hypot(dx / 7.8, (dy + 0.5) / 6.8);
          if (d > 1) continue;
          let col = dx + dy < -2 ? wood[3] : wood[2];
          if (d > 0.86) col = dx + dy < 0 ? wood[1] : dark[1];
          else if ((d > 0.56 && d < 0.68) || (d > 0.25 && d < 0.37)) col = wood[1];
          else if (dx + dy < -4 && d < 0.8) col = wood[4];
          k.px(cx + dx, cy + dy, col);
        }
      k.px(cx, cy - 1, dark[1]);
      k.line(cx + 1, cy, cx + 6, cy + 4, dark[1]);
      k.px(cx + 5, cy + 3, dark[0]);
      // Pequeno brote de musgo junto a la raiz superior izquierda.
      k.rect(cx - 10, cy - 5, 3, 2, moss[2]);
      k.px(cx - 10, cy - 5, moss[4]);
      k.px(cx - 9, cy - 5, moss[3]);
      k.px(cx - 8, cy - 4, moss[1]);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
