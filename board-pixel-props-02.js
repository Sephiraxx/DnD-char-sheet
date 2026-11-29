(function (root) {
  'use strict';
  const Props = root.BoardPixelProps;
  if (!Props) return;

  function drawBarrel(k, x, y, r, seed, horizontal, wood, iron) {
    k.ellipse(x, y + 2, r, r, wood[1]);
    k.disc(x, y, r, iron[1]);
    k.ellipse(x, y, r, r, iron[3], 2);
    k.ellipse(x + 1, y + 1, r - 1, r - 1, iron[2], 1);
    k.disc(x, y, r - 3, wood[2]);
    const inner = r - 4,
      lim = inner * inner + 12;
    for (let dy = -inner; dy <= inner; dy++)
      for (let dx = -inner; dx <= inner; dx++) {
        if (dx * dx + dy * dy > lim) continue;
        const across = horizontal ? dy : dx,
          along = horizontal ? dx : dy,
          seam = (across + 15) % 5;
        if (seam === 0) k.px(x + dx, y + dy, wood[1]);
        else if (seam === 1) k.px(x + dx, y + dy, wood[3]);
        else if (k.hash(across, Math.floor(along / 3), seed) > 0.88) k.px(x + dx, y + dy, wood[1]);
      }
    k.line(x - (r - 7), y - (r - 5), x + (r - 8), y - (r - 5), wood[4]);
    const rv = r - 4;
    for (const [dx, dy] of [
      [-rv, -rv + 1],
      [rv - 1, -rv + 1],
      [-rv - 1, rv - 3],
      [rv, rv - 2],
    ])
      k.rivet(x + dx, y + dy, iron);
    const bx = horizontal ? x - 5 : x + 3,
      by = horizontal ? y + 3 : y + 2;
    k.rect(bx, by, 3, 3, wood[1]);
    k.px(bx, by, wood[4]);
  }

  function drawCrate(k, x, y, w, h, seed, wood, dark, iron, flipDiag, depth) {
    const t = w >= 18 ? 3 : 2;
    // South vertical face gives box volume without baking a floor shadow.
    k.rect(x, y + h, w, depth, dark[1]);
    k.rect(x + 1, y + h, Math.max(2, t - 1), depth - 1, dark[2]);
    k.line(x, y + h, x + w - 1, y + h, wood[1]);
    // Recessed plank interior.
    const ix = x + t,
      iy = y + t,
      iw = w - t * 2,
      ih = h - t * 2;
    k.rect(ix, iy, iw, ih, wood[2]);
    for (let j = 0; j < ih; j++)
      for (let i = 0; i < iw; i++) {
        const across = flipDiag ? i : j,
          along = flipDiag ? j : i;
        if (across % 4 === 0 && across > 0) k.px(ix + i, iy + j, wood[1]);
        else if (across % 4 === 1 && across > 1) k.px(ix + i, iy + j, wood[3]);
        else if (k.hash(Math.floor(along / 3), across, seed) > 0.88) k.px(ix + i, iy + j, wood[1]);
      }
    // Inner lip shadow cast by the top and left raised rails.
    k.line(ix, iy, ix + iw - 1, iy, dark[1]);
    k.line(ix, iy, ix, iy + ih - 1, dark[1]);
    // Diagonal cross brace sitting proud of the recessed planks.
    const len = Math.max(1, Math.hypot(iw - 1, ih - 1));
    for (let j = 0; j < ih; j++)
      for (let i = 0; i < iw; i++) {
        const u = flipDiag ? iw - 1 - i : i,
          signed = (u * (ih - 1) - j * (iw - 1)) / len;
        if (signed >= -1.45 && signed <= 1.45) {
          const lit = flipDiag ? signed > 0.55 : signed < -0.55,
            sh = flipDiag ? signed < -0.55 : signed > 0.55;
          k.px(ix + i, iy + j, lit ? wood[3] : sh ? wood[1] : wood[2]);
        } else if ((flipDiag && signed < -1.45 && signed >= -2.5) || (!flipDiag && signed > 1.45 && signed <= 2.5)) {
          k.px(ix + i, iy + j, dark[1]);
        }
      }
    // Raised outer border frame.
    k.rect(x, y, w, t, wood[3]);
    k.rect(x, y + h - t, w, t, wood[2]);
    k.rect(x, y + t, t, h - t * 2, wood[3]);
    k.rect(x + w - t, y + t, t, h - t * 2, wood[2]);
    k.line(x, y, x + w - 2, y, wood[4]);
    k.line(x, y, x, y + h - 2, wood[4]);
    k.line(x + t, y + t - 1, x + w - t - 1, y + t - 1, wood[2]);
    k.line(x + t, y + h - t, x + w - t - 1, y + h - t, wood[3]);
    k.line(x + w - 1, y + 1, x + w - 1, y + h - 1, wood[1]);
    k.line(x + 1, y + h - 1, x + w - 1, y + h - 1, wood[1]);
    // Rail corner butt joints.
    k.line(x + t - 1, y + 1, x + t - 1, y + t - 1, wood[1]);
    k.line(x + w - t, y + 1, x + w - t, y + t - 1, wood[1]);
    k.line(x + t - 1, y + h - t, x + t - 1, y + h - 2, wood[1]);
    k.line(x + w - t, y + h - t, x + w - t, y + h - 2, wood[1]);
    // Crisp iron corner nails with subtle glint pixels.
    for (const [nx, ny] of [
      [x + 1, y + 1],
      [x + w - 2, y + 1],
      [x + 1, y + h - 2],
      [x + w - 2, y + h - 2],
    ]) {
      k.px(nx, ny, iron[0]);
      if (nx === x + w - 2 || ny === y + h - 2) k.px(nx - 1, ny - 1, wood[4]);
    }
  }

  function drawSack(k, cx, cy, rx, ry, tx, ty, ramp, rope, seed, separate) {
    if (separate) k.ellipse(cx, cy, rx + 1, ry + 1, ramp[0]);
    for (let dy = -ry; dy <= ry; dy++)
      for (let dx = -rx; dx <= rx; dx++) {
        const d = (dx / rx) ** 2 + (dy / ry) ** 2;
        if (d > 1) continue;
        const light = (dx + rx * 0.28) / rx + (dy + ry * 0.28) / ry;
        let col = ramp[2];
        if (light < -0.32 && d < 0.88) col = ramp[3];
        else if (light > 0.52 || dy > ry * 0.58) col = ramp[1];
        if (d < 0.72 && k.hash(cx + dx, cy + dy, seed) > 0.93) col = ramp[1];
        k.px(cx + dx, cy + dy, col);
      }
    // Curved lit shoulder facing top-left.
    k.line(cx - Math.floor(rx * 0.5), cy - Math.floor(ry * 0.45), cx - 1, cy - Math.floor(ry * 0.55), ramp[4]);
    // Radiating fabric creases pinched into the tied neck.
    k.line(tx - 2, ty + 2, tx - 3, ty + 4, ramp[1]);
    k.line(tx + 2, ty + 2, tx + 3, ty + 4, ramp[1]);
    k.line(tx, ty + 2, tx, ty + 4, ramp[1]);
    // Cinched rope collar around the bunched top.
    k.line(tx - 2, ty, tx + 2, ty, rope[1]);
    k.line(tx - 1, ty, tx + 1, ty, rope[2]);
    k.line(tx - 1, ty + 1, tx + 1, ty + 1, rope[1]);
    // Flared burlap frill poking above the rope tie.
    k.rect(tx - 2, ty - 2, 5, 2, ramp[3]);
    k.px(tx, ty - 1, ramp[1]);
    k.px(tx - 2, ty - 2, ramp[4]);
    k.px(tx + 1, ty - 2, ramp[4]);
    k.px(tx - 1, ty - 3, ramp[3]);
    k.px(tx + 1, ty - 3, ramp[2]);
  }

  // Alfombra: tapiz rojo plano con flecos, guarda dorada geométrica y medallón central.
  Props.register('rug', {
    draw(s, k) {
      const red = k.palettes.clothRed,
        gold = k.palettes.gold,
        straw = k.palettes.straw;
      const x = s.margin + 5,
        y = s.margin + 5,
        w = s.w * 32 - 10,
        h = s.h * 32 - 10;
      // Short woven fringe along the two narrow ends (flat on the floor).
      for (let j = 1; j < h - 1; j++) {
        const col = j % 2 === 0 ? straw[2] : straw[1];
        k.rect(x - 2, y + j, 2, 1, col);
        k.rect(x + w, y + j, 2, 1, col);
      }
      // Outer deep red hem and calm main field so minis standing on top remain clear.
      k.rect(x, y, w, h, red[1]);
      k.rect(x + 1, y + 1, w - 2, h - 2, red[2]);
      // Outer gold frame band with stepped woven pattern.
      k.rect(x + 2, y + 2, w - 4, 4, gold[2]);
      k.rect(x + 2, y + h - 6, w - 4, 4, gold[2]);
      k.rect(x + 2, y + 6, 4, h - 12, gold[2]);
      k.rect(x + w - 6, y + 6, 4, h - 12, gold[2]);
      for (let i = 4; i < w - 4; i += 4) {
        k.rect(x + i, y + 3, 2, 2, gold[3]);
        k.rect(x + i, y + h - 5, 2, 2, gold[3]);
        k.px(x + i + 2, y + 3, red[1]);
        k.px(x + i + 2, y + h - 4, red[1]);
      }
      for (let j = 6; j < h - 6; j += 4) {
        k.rect(x + 3, y + j, 2, 2, gold[3]);
        k.rect(x + w - 5, y + j, 2, 2, gold[3]);
        k.px(x + 3, y + j + 2, red[1]);
        k.px(x + w - 4, y + j + 2, red[1]);
      }
      // Corner accents in the gold border.
      for (const cx of [x + 3, x + w - 5]) for (const cy of [y + 3, y + h - 5]) k.rect(cx, cy, 2, 2, gold[4]);
      // Thin inner gold trim rectangle with stepped corner squares.
      const ix = x + 9,
        iy = y + 9,
        iw = w - 18,
        ih = h - 18;
      k.line(ix, iy, ix + iw - 1, iy, gold[2]);
      k.line(ix, iy + ih - 1, ix + iw - 1, iy + ih - 1, gold[2]);
      k.line(ix, iy, ix, iy + ih - 1, gold[2]);
      k.line(ix + iw - 1, iy, ix + iw - 1, iy + ih - 1, gold[2]);
      for (const [cx, cy] of [
        [ix + 1, iy + 1],
        [ix + iw - 3, iy + 1],
        [ix + 1, iy + ih - 3],
        [ix + iw - 3, iy + ih - 3],
      ])
        k.rect(cx, cy, 2, 2, gold[3]);
      // Central lozenge medallion in crimson and gold.
      const cx = x + Math.floor(w / 2),
        cy = y + Math.floor(h / 2);
      k.poly(
        [
          [cx, cy - 12],
          [cx + 18, cy],
          [cx, cy + 12],
          [cx - 18, cy],
        ],
        gold[2],
      );
      k.poly(
        [
          [cx, cy - 10],
          [cx + 15, cy],
          [cx, cy + 10],
          [cx - 15, cy],
        ],
        red[1],
      );
      k.poly(
        [
          [cx, cy - 7],
          [cx + 10, cy],
          [cx, cy + 7],
          [cx - 10, cy],
        ],
        gold[3],
      );
      k.poly(
        [
          [cx, cy - 5],
          [cx + 7, cy],
          [cx, cy + 5],
          [cx - 7, cy],
        ],
        red[2],
      );
      k.rect(cx - 2, cy - 1, 5, 3, gold[3]);
      k.rect(cx - 1, cy - 2, 3, 5, gold[3]);
      k.px(cx, cy, gold[4]);
      // Small gold finials flanking the central medallion.
      for (const dx of [-22, 22]) {
        k.rect(cx + dx - 1, cy - 1, 3, 3, gold[2]);
        k.px(cx + dx, cy, gold[3]);
      }
    },
  });

  // Alfombra redonda: tejido circular plano con anillos concéntricos en azul, ocre y rojo.
  Props.register('rug2', {
    draw(s, k) {
      const blue = k.palettes.clothBlue,
        gold = k.palettes.gold,
        red = k.palettes.clothRed,
        white = k.palettes.clothWhite;
      const cx = s.margin + 31,
        cy = s.margin + 31,
        R = 28;
      for (let dy = -R; dy <= R; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const dist = Math.hypot(dx, dy);
          if (dist > R + 0.25) continue;
          const ang = Math.atan2(dy, dx),
            braid = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 24);
          let col;
          if (dist > 24.4) {
            // Outer braided gold rim.
            col = dist > 27 ? gold[1] : braid % 2 === 0 ? gold[2] : gold[3];
          } else if (dist > 23.2) {
            col = blue[1];
          } else if (dist > 16.5) {
            // Broad calm woven blue band.
            col = blue[2];
            if (dist > 19.3 && dist < 20.5 && braid % 3 === 0) col = blue[3];
          } else if (dist > 15.6) {
            col = red[1];
          } else if (dist > 12.6) {
            // Calm woven crimson ring with subtle braid accents.
            col = braid % 4 === 0 && dist > 13.8 ? red[3] : red[2];
          } else if (dist > 9.6) {
            // Inner gold woven ring.
            col = braid % 3 === 0 ? gold[3] : gold[2];
          } else if (dist > 8.6) {
            col = blue[1];
          } else if (dist > 4.4) {
            col = blue[2];
            if (dist > 6 && dist < 7.1 && braid % 4 === 0) col = blue[3];
          } else if (dist > 2) {
            col = white[2];
          } else {
            col = red[2];
          }
          k.px(cx + dx, cy + dy, col);
        }
      for (const [dx, dy] of [
        [0, -11],
        [0, 11],
        [-11, 0],
        [11, 0],
      ])
        k.px(cx + dx, cy + dy, gold[4]);
      k.px(cx, cy, gold[3]);
    },
  });

  // Hogar: chimenea de sillares con losa frontal, leños cruzados y fuego de núcleo brillante.
  Props.register('hearth', {
    draw(s, k) {
      const stone = k.palettes.stone,
        wood = k.palettes.woodDark,
        iron = k.palettes.iron,
        fire = k.palettes.fire;
      const x = s.margin + 3,
        y = s.margin + 2,
        w = 58;
      // Low stone hearth apron jutting forward at floor level.
      k.rect(x + 4, y + 20, w - 8, 8, stone[2]);
      k.line(x + 4, y + 27, x + w - 5, y + 27, stone[1]);
      k.line(x + w - 5, y + 20, x + w - 5, y + 27, stone[1]);
      k.line(x + 5, y + 21, x + w - 7, y + 21, stone[3]);
      for (const sx of [x + 17, x + 30, x + 43]) {
        k.line(sx, y + 21, sx, y + 27, stone[1]);
        k.line(sx + 1, y + 21, sx + 1, y + 26, stone[3]);
      }
      // Soot-blackened firebox recess.
      k.rect(x + 12, y + 9, w - 24, 14, stone[0]);
      k.rect(x + 14, y + 20, w - 28, 3, stone[1]);
      // Staggered masonry back wall (3 wide fitted stone blocks).
      const backBlocks = [
        [x, y, 19, 10],
        [x + 19, y, 20, 10],
        [x + 39, y, 19, 10],
      ];
      for (const [bx, by, bw, bh] of backBlocks) {
        k.stoneBlock(bx, by, bw, bh, stone);
        k.line(bx, by + bh - 1, bx + bw - 1, by + bh - 1, stone[0]);
      }
      for (const sx of [x + 19, x + 39]) k.line(sx, y, sx, y + 9, stone[0]);
      // Left and right stone cheeks flanking the firebox.
      for (const sideX of [x, x + w - 13]) {
        k.stoneBlock(sideX, y + 10, 13, 7, stone);
        k.stoneBlock(sideX, y + 17, 13, 7, stone);
        k.line(sideX, y + 16, sideX + 12, y + 16, stone[0]);
        k.rect(sideX, y + 23, 13, 2, stone[1]);
      }
      // Firelight catch along the inner faces of the stone cheeks.
      k.line(x + 12, y + 12, x + 12, y + 21, fire[1]);
      k.line(x + w - 13, y + 12, x + w - 13, y + 21, fire[1]);
      k.line(x + 12, y + 14, x + 12, y + 19, fire[2]);
      k.line(x + w - 13, y + 14, x + w - 13, y + 19, fire[2]);
      // Iron andirons at the sides of the grate.
      for (const gx of [x + 15, x + w - 18]) {
        k.rect(gx, y + 15, 3, 6, iron[1]);
        k.px(gx, y + 15, iron[3]);
      }
      // Glowing ember bed at the base of the firebox.
      k.ellipse(x + 29, y + 18, 10, 3, fire[1]);
      // Crossed charred logs resting on the iron andirons.
      for (let t = 0; t < 20; t++) {
        const lx = x + 19 + t,
          ly1 = y + 16 + Math.floor(t / 5),
          ly2 = y + 20 - Math.floor(t / 5);
        k.rect(lx, ly1, 1, 3, wood[1]);
        k.px(lx, ly1, wood[2]);
        k.rect(lx, ly2, 1, 3, wood[1]);
        k.px(lx, ly2, wood[3]);
      }
      // Charred glowing edges on the logs facing the fire.
      k.line(x + 24, y + 18, x + 34, y + 18, fire[1]);
      k.line(x + 26, y + 19, x + 32, y + 19, fire[2]);
      // Hard flat fire glow ring + crisp stepped flames + bright core.
      const fx = x + 29,
        fy = y + 15;
      k.glow(fx, fy, 4, fire);
      k.poly(
        [
          [fx - 4, fy + 2],
          [fx - 2, fy - 4],
          [fx + 1, fy - 4],
          [fx + 4, fy + 1],
          [fx, fy + 3],
        ],
        fire[3],
      );
      k.disc(fx, fy, 2, fire[4]);
      k.px(fx, fy - 2, fire[4]);
      k.px(fx + 1, fy - 1, fire[4]);
    },
  });

  // Cocina: estufa de hierro con hornalla redonda, olla de bronce con tapa y brasas al frente.
  Props.register('stove', {
    draw(s, k) {
      const iron = k.palettes.iron,
        brass = k.palettes.brass,
        fire = k.palettes.fire;
      const x = s.margin + 3,
        y = s.margin + 3,
        w = 26,
        h = 21;
      // Front vertical stove face and protruding ash lip.
      k.rect(x, y + h, w, 4, iron[1]);
      k.rect(x + 2, y + h + 3, w - 4, 2, iron[2]);
      k.line(x + 2, y + h + 4, x + w - 3, y + h + 4, iron[1]);
      // Cast-iron cooking top with raised edge bevel.
      k.rect(x, y, w, h, iron[2]);
      k.rect(x + 2, y + 2, w - 4, h - 4, iron[1]);
      k.line(x, y, x + w - 2, y, iron[3]);
      k.line(x, y, x, y + h - 1, iron[3]);
      k.px(x, y, iron[4]);
      k.line(x + w - 1, y + 1, x + w - 1, y + h + 3, iron[0]);
      k.line(x + 1, y + h - 1, x + w - 2, y + h - 1, iron[0]);
      // Rear stovepipe collar on top-left corner.
      k.disc(x + 5, y + 5, 3, iron[0]);
      k.ellipse(x + 5, y + 5, 3, 3, iron[2], 1);
      k.px(x + 3, y + 3, iron[3]);
      // Round iron burner lid on the left-front plate.
      const lx = x + 7,
        ly = y + 14;
      k.disc(lx, ly, 5, iron[0]);
      k.disc(lx, ly, 4, iron[2]);
      k.ellipse(lx, ly, 4, 4, iron[3], 1);
      k.disc(lx, ly, 3, iron[2]);
      k.line(lx - 2, ly - 2, lx + 1, ly - 2, iron[4]);
      k.rect(lx - 1, ly, 3, 1, iron[0]);
      k.px(lx - 1, ly - 1, iron[3]);
      k.px(lx + 4, ly + 1, fire[1]);
      // Cooking pot seated neatly on the right burner with two lug handles and domed brass lid.
      const px = x + 18,
        py = y + 11;
      k.disc(px + 1, py + 1, 5, iron[0]);
      k.rect(px - 6, py - 1, 2, 3, iron[2]);
      k.px(px - 6, py - 1, iron[4]);
      k.rect(px + 5, py - 1, 2, 3, iron[1]);
      k.px(px + 5, py - 1, iron[3]);
      k.disc(px, py, 5, iron[1]);
      k.ellipse(px, py, 5, 5, iron[3], 1);
      k.disc(px, py, 4, brass[2]);
      k.ellipse(px, py, 4, 4, brass[1], 1);
      k.disc(px - 1, py - 1, 2, brass[3]);
      k.line(px - 2, py - 3, px, py - 3, brass[4]);
      k.rect(px - 1, py - 1, 3, 3, brass[1]);
      k.rect(px - 1, py - 1, 2, 2, brass[4]);
      // Firebox grate door on the front face with small clear fire glow.
      k.rect(x + 6, y + h, 14, 3, iron[0]);
      k.rect(x + 7, y + h + 1, 12, 2, fire[1]);
      k.rect(x + 8, y + h + 1, 10, 2, fire[2]);
      k.rect(x + 10, y + h + 1, 6, 2, fire[3]);
      k.rect(x + 11, y + h + 1, 4, 1, fire[4]);
      k.line(x + 10, y + h + 1, x + 10, y + h + 2, iron[0]);
      k.line(x + 15, y + h + 1, x + 15, y + h + 2, iron[0]);
      // Warm glow cast onto the front ash shelf.
      k.line(x + 9, y + h + 3, x + 16, y + h + 3, fire[1]);
      k.line(x + 11, y + h + 3, x + 14, y + h + 3, fire[2]);
    },
  });

  // Caldero: olla panzona de hierro negro con asas, borde brillante y brebaje verde burbujeante.
  Props.register('cauldron', {
    draw(s, k) {
      const iron = k.palettes.iron,
        brew = k.palettes.clothGreen;
      const cx = s.margin + 15,
        cy = s.margin + 15;
      // Side iron ring handles.
      k.rect(cx - 13, cy - 2, 3, 5, iron[1]);
      k.line(cx - 13, cy - 2, cx - 12, cy - 2, iron[3]);
      k.rect(cx + 11, cy - 2, 3, 5, iron[1]);
      k.px(cx + 12, cy - 2, iron[2]);
      // Heavy round black-iron belly (slightly shifted south for top-down thickness).
      k.ellipse(cx, cy + 2, 11, 11, iron[0]);
      k.ellipse(cx, cy + 1, 11, 11, iron[1]);
      // Thick rolled iron rim.
      k.disc(cx, cy, 11, iron[1]);
      k.ellipse(cx, cy, 11, 11, iron[2], 2);
      // Crisp top-left metallic rim highlight.
      for (let dy = -11; dy <= 0; dy++)
        for (let dx = -11; dx <= 4; dx++) {
          const d = Math.hypot(dx, dy);
          if (d >= 9.2 && d <= 10.8 && dx + dy < -5) k.px(cx + dx, cy + dy, iron[3]);
          if (d >= 9.4 && d <= 10.4 && dx + dy < -10) k.px(cx + dx, cy + dy, iron[4]);
        }
      // Recessed cauldron interior and green bubbling brew.
      k.disc(cx, cy, 8, iron[0]);
      k.disc(cx, cy + 1, 7, brew[2]);
      k.ellipse(cx, cy, 7, 7, brew[1], 1);
      k.ellipse(cx + 1, cy + 1, 5, 5, brew[3]);
      k.ellipse(cx - 1, cy, 3, 2, brew[2]);
      // Bubbling pockets with crisp pale specular dots.
      for (const [bx, by, big] of [
        [cx - 3, cy + 2, true],
        [cx + 3, cy - 1, true],
        [cx + 1, cy + 4, false],
        [cx - 1, cy - 3, false],
      ]) {
        if (big) {
          k.rect(bx - 1, by - 1, 3, 3, brew[1]);
          k.rect(bx - 1, by - 1, 2, 2, brew[3]);
          k.px(bx - 1, by - 1, brew[4]);
        } else {
          k.rect(bx, by, 2, 2, brew[3]);
          k.px(bx, by, brew[4]);
        }
      }
      k.px(cx - 11, cy, iron[3]);
      k.px(cx + 11, cy, iron[2]);
    },
  });

  // Barriles: par de barriles de madera con aros remachados colocados juntos.
  Props.register('barrels', {
    draw(s, k) {
      const wood = k.palettes.woodLight,
        iron = k.palettes.iron;
      drawBarrel(k, s.margin + 19, s.margin + 14, 12, s.seed + 1, false, wood, iron);
      drawBarrel(k, s.margin + 44, s.margin + 16, 12, s.seed + 17, true, wood, iron);
    },
  });

  // Tonel acostado: barril grande de costado con duelas curvas, zunchos de hierro y canilla de bronce.
  Props.register('keg', {
    draw(s, k) {
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        iron = k.palettes.iron,
        brass = k.palettes.brass;
      const x0 = s.margin + 6,
        x1 = s.margin + 54,
        cy = s.margin + 15,
        mid = (x0 + x1) / 2,
        halfL = (x1 - x0) / 2;
      // Low wooden cradle chocks peeking from beneath the keg.
      for (const cx of [x0 + 11, x1 - 14]) {
        k.rect(cx, cy - 12, 4, 25, dark[1]);
        k.rect(cx, cy - 12, 2, 2, dark[3]);
        k.rect(cx, cy + 11, 2, 2, dark[2]);
      }
      // Bulging barrel body with clean horizontal cylindrical staves.
      const halfAt = x => {
        const t = (x - mid) / halfL;
        return Math.round(12 - 3 * t * t);
      };
      for (let x = x0; x <= x1; x++) {
        const h = halfAt(x);
        const seams = [Math.round(-h * 0.6), Math.round(-h * 0.18), Math.round(h * 0.24), Math.round(h * 0.65)];
        for (let dy = -h; dy <= h; dy++) {
          const norm = dy / h;
          let col = wood[2];
          if (norm < -0.22) col = wood[3];
          else if (norm > 0.56) col = dark[1];
          else if (norm > 0.24) col = wood[1];
          if (seams.includes(dy)) col = norm > 0.2 ? dark[1] : wood[1];
          else if (k.hash(Math.floor(x / 4), dy + 20, s.seed) > 0.9) col = norm < 0 ? wood[1] : dark[1];
          k.px(x, cy + dy, col);
        }
        // Bright top-left ridge along the upper stave.
        if (x > x0 + 2 && x < x1 - 2) k.px(x, cy - h + 2, wood[4]);
      }
      // Recessed wooden end chimes on left and right.
      for (const ex of [x0, x1]) {
        const h = halfAt(ex);
        k.line(ex, cy - h, ex, cy + h, dark[2]);
        k.line(ex, cy - h + 1, ex, cy - 1, wood[2]);
      }
      // Four iron hoops wrapping around the barrel circumference.
      const hoops = [
        [x0 + 3, 2],
        [x0 + 13, 3],
        [x1 - 15, 3],
        [x1 - 4, 2],
      ];
      for (const [hx, hw] of hoops) {
        for (let i = 0; i < hw; i++) {
          const x = hx + i,
            h = halfAt(x);
          for (let dy = -h; dy <= h; dy++) {
            const norm = dy / h;
            let col = iron[2];
            if (norm < -0.3) col = iron[3];
            else if (norm > 0.35) col = iron[1];
            if (i === hw - 1 && norm > -0.2) col = iron[1];
            k.px(x, cy + dy, col);
          }
          if (i === 0) k.px(x, cy - Math.floor(h * 0.65), iron[4]);
          if (hw === 3 && i === 1) {
            k.px(x, cy - 2, iron[4]);
            k.px(x, cy - 1, iron[0]);
            k.px(x, cy + 5, iron[3]);
          }
          if (i === hw - 1 && x + 1 <= x1) k.line(x + 1, cy - h + 2, x + 1, cy + h - 1, dark[1]);
        }
      }
      // Top bung plug centered on the bilge.
      k.rect(mid - 1, cy - 4, 4, 3, dark[1]);
      k.rect(mid - 1, cy - 4, 3, 2, wood[1]);
      k.px(mid - 1, cy - 4, wood[4]);
      // Brass spigot tap protruding from the right end.
      k.rect(x1 + 1, cy - 1, 5, 3, brass[1]);
      k.line(x1 + 1, cy - 1, x1 + 5, cy - 1, brass[3]);
      k.px(x1 + 2, cy - 1, brass[4]);
      k.rect(x1 + 3, cy - 3, 2, 7, brass[2]);
      k.line(x1 + 3, cy - 3, x1 + 3, cy + 1, brass[4]);
      k.px(x1 + 4, cy + 3, brass[1]);
      k.rect(x1 + 5, cy, 2, 3, brass[2]);
      k.px(x1 + 5, cy, brass[3]);
      k.px(x1 + 6, cy + 2, brass[1]);
    },
  });

  // Cajón: caja de madera con tablones rehundidos, marco perimetral, travesaño diagonal y clavos.
  Props.register('crate', {
    draw(s, k) {
      drawCrate(
        k,
        s.margin + 5,
        s.margin + 4,
        22,
        21,
        s.seed,
        k.palettes.woodLight,
        k.palettes.woodDark,
        k.palettes.iron,
        false,
        2,
      );
    },
  });

  // Cajones apilados: dos cajones de base con un tercero más pequeño claramente apoyado encima.
  Props.register('crates', {
    draw(s, k) {
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        iron = k.palettes.iron;
      // Two lower base crates sitting side by side.
      const lx = s.margin + 3,
        ly = s.margin + 7,
        lw = 25,
        lh = 20;
      const rx = s.margin + 30,
        ry = s.margin + 5,
        rw = 29,
        rh = 22;
      drawCrate(k, lx, ly, lw, lh, s.seed + 3, dark, dark, iron, false, 2);
      drawCrate(k, rx, ry, rw, rh, s.seed + 9, wood, dark, iron, true, 2);
      // Top smaller crate positioned higher so both base crates visibly continue beneath it.
      const tx = s.margin + 19,
        ty = s.margin + 3,
        tw = 18,
        th = 15,
        td = 3;
      // Bold cast shadow from the upper crate falling down-right onto the two lower crates.
      for (let j = 2; j < th + td + 4; j++)
        for (let i = 2; i < tw + 4; i++) {
          const px = tx + i,
            py = ty + j;
          const onLeft = px >= lx && px < lx + lw && py >= ly && py < ly + lh + 2;
          const onRight = px >= rx && px < rx + rw && py >= ry && py < ry + rh + 2;
          if (onLeft || onRight) k.px(px, py, dark[0]);
        }
      // Crisp 1px internal separation outline so the top crate clearly sits on top.
      k.rect(tx - 1, ty - 1, tw + 2, th + td + 2, dark[0]);
      drawCrate(k, tx, ty, tw, th, s.seed + 23, wood, dark, iron, false, td);
    },
  });

  // Cofre: baúl de madera de tapa curva con zunchos de hierro remachados y cerradura dorada.
  Props.register('chest', {
    draw(s, k) {
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        iron = k.palettes.iron,
        gold = k.palettes.gold;
      const x = s.margin + 3,
        y = s.margin + 6,
        w = 26,
        lidH = 14,
        frontH = 5;
      // Front vertical chest face below the lid seam.
      k.rect(x, y + lidH, w, frontH, dark[1]);
      k.rect(x + 1, y + lidH + 1, w - 2, frontH - 2, dark[2]);
      // Vaulted wooden lid with arched top-left lighting along horizontal slats.
      for (let j = 0; j < lidH; j++) {
        let col = wood[2];
        if (j >= 1 && j <= 4) col = wood[3];
        else if (j >= 9 && j <= 11) col = wood[1];
        else if (j >= 12) col = dark[2];
        k.line(x, y + j, x + w - 1, y + j, col);
        if (j === 5 || j === 9) k.line(x + 1, y + j, x + w - 2, y + j, dark[1]);
      }
      // Highlight along the upper arched crest of the lid.
      k.line(x + 2, y + 2, x + w - 3, y + 2, wood[4]);
      // Crisp dark seam between lid and chest body.
      k.line(x, y + lidH, x + w - 1, y + lidH, dark[0]);
      // Thin iron edge caps and two sturdy main iron bands wrapping over lid and front.
      const bands = [
        [x, 1],
        [x + 5, 3],
        [x + w - 8, 3],
        [x + w - 1, 1],
      ];
      for (const [bx, bw] of bands) {
        for (let i = 0; i < bw; i++) {
          for (let j = 0; j < lidH + frontH; j++) {
            let col = iron[2];
            if (j >= 1 && j <= 4) col = iron[3];
            else if (j === lidH) col = iron[0];
            else if (j > lidH || j >= 10) col = iron[1];
            if (i === bw - 1 && bw > 2 && j > 4) col = iron[1];
            k.px(bx + i, y + j, col);
          }
          if (i === 0 && (bw > 1 || bx === x)) k.px(bx, y + 2, iron[4]);
        }
        if (bw === 3) {
          k.px(bx + 1, y + 7, iron[4]);
          k.px(bx + 1, y + 8, iron[0]);
          k.px(bx + 1, y + lidH + 2, iron[3]);
        }
      }
      // Prominent gold lockplate, lid hasp and keyhole on the front center.
      const lx = x + Math.floor(w / 2) - 3,
        ly = y + lidH - 2;
      k.rect(lx + 1, ly - 3, 4, 3, iron[0]);
      k.rect(lx + 2, ly - 2, 2, 2, gold[3]);
      k.px(lx + 2, ly - 2, gold[4]);
      k.rect(lx - 1, ly - 1, 8, 7, iron[0]);
      k.rect(lx, ly, 6, 5, gold[2]);
      k.line(lx, ly, lx + 4, ly, gold[4]);
      k.line(lx, ly, lx, ly + 4, gold[3]);
      k.line(lx + 5, ly + 1, lx + 5, ly + 4, gold[1]);
      k.line(lx + 1, ly + 4, lx + 5, ly + 4, gold[1]);
      k.rect(lx + 2, ly + 2, 2, 2, iron[0]);
    },
  });

  // Bolsas: tres bolsas de arpillera atadas con soga y apoyadas entre sí.
  Props.register('sacks', {
    draw(s, k) {
      const straw = k.palettes.straw,
        brown = k.palettes.clothBrown,
        rope = k.palettes.leather;
      // Back-left pale burlap sack.
      drawSack(k, s.margin + 10, s.margin + 13, 7, 8, s.margin + 9, s.margin + 7, straw, rope, s.seed + 1, false);
      // Back-right darker tan sack leaning beside it.
      drawSack(k, s.margin + 21, s.margin + 14, 7, 7, s.margin + 22, s.margin + 9, brown, rope, s.seed + 11, true);
      // Front slumped burlap sack resting against both.
      drawSack(k, s.margin + 15, s.margin + 22, 8, 6, s.margin + 14, s.margin + 17, straw, rope, s.seed + 23, true);
    },
  });

  // Estante: repisa de tablones vista desde arriba con frascos, botellas y una caja de madera.
  Props.register('shelf', {
    draw(s, k) {
      const wood = k.palettes.woodLight,
        dark = k.palettes.woodDark,
        iron = k.palettes.iron,
        glass = k.palettes.glass,
        blue = k.palettes.clothBlue,
        red = k.palettes.clothRed,
        white = k.palettes.clothWhite,
        leather = k.palettes.leather;
      const x = s.margin + 2,
        y = s.margin + 3,
        w = 60,
        h = 14;
      // Side wooden uprights framing the shelf unit.
      k.rect(x, y, 3, h + 3, dark[2]);
      k.line(x, y, x, y + h + 2, dark[3]);
      k.rect(x + w - 3, y, 3, h + 3, dark[1]);
      // Front vertical shelf edge and shadowed lower lip.
      k.rect(x + 3, y + h, w - 6, 3, dark[1]);
      k.line(x + 3, y + h, x + w - 4, y + h, wood[1]);
      // Plank shelf top.
      k.planks(x + 3, y, w - 6, h, wood, false, 5);
      k.line(x + 3, y + h - 1, x + w - 4, y + h - 1, dark[2]);
      // Earthenware jar with cloth lid (left).
      const j1x = x + 9,
        j1y = y + 7;
      k.disc(j1x + 1, j1y + 1, 3, dark[1]);
      k.disc(j1x, j1y, 3, leather[2]);
      k.ellipse(j1x, j1y, 3, 3, leather[1], 1);
      k.disc(j1x, j1y, 2, white[3]);
      k.px(j1x - 1, j1y - 1, white[4]);
      // Teal glass bottle beside the jar.
      const b1x = x + 16,
        b1y = y + 6;
      k.rect(b1x - 1, b1y - 1, 4, 4, dark[1]);
      k.rect(b1x - 2, b1y - 2, 4, 4, glass[2]);
      k.px(b1x - 2, b1y - 2, glass[4]);
      k.px(b1x + 1, b1y + 1, glass[1]);
      k.rect(b1x - 1, b1y - 1, 2, 2, wood[3]);
      // Wooden storage box near center-left.
      const bx = x + 22,
        by = y + 2,
        bw = 13,
        bh = 10;
      k.rect(bx + 1, by + 1, bw, bh, dark[0]);
      k.rect(bx - 1, by - 1, bw + 2, bh + 2, dark[0]);
      k.rect(bx, by, bw, bh, dark[2]);
      k.line(bx, by, bx + bw - 1, by, dark[4]);
      k.line(bx, by, bx, by + bh - 1, dark[3]);
      k.line(bx + 1, by + 5, bx + bw - 2, by + 5, dark[1]);
      k.line(bx + bw - 1, by + 1, bx + bw - 1, by + bh - 1, dark[1]);
      k.line(bx + 1, by + bh - 1, bx + bw - 1, by + bh - 1, dark[1]);
      k.rect(bx + 5, by + bh - 2, 3, 2, iron[3]);
      k.px(bx + 6, by + bh - 1, iron[1]);
      // Two clearly separated apothecary bottles (blue and red) to the right of the box.
      const b2x = x + 40,
        b2y = y + 6;
      k.disc(b2x + 1, b2y + 1, 2, dark[1]);
      k.disc(b2x, b2y, 2, blue[2]);
      k.px(b2x - 1, b2y - 1, blue[4]);
      k.px(b2x, b2y, wood[4]);
      const b3x = x + 45,
        b3y = y + 9;
      k.disc(b3x + 1, b3y + 1, 2, dark[1]);
      k.disc(b3x, b3y, 2, red[2]);
      k.px(b3x - 1, b3y - 1, red[4]);
      k.px(b3x, b3y, wood[3]);
      // Wide ceramic crock with wooden stopper on the right end.
      const j2x = x + 52,
        j2y = y + 7;
      k.disc(j2x + 1, j2y + 1, 4, dark[1]);
      k.disc(j2x, j2y, 4, white[2]);
      k.ellipse(j2x, j2y, 4, 4, blue[2], 1);
      k.px(j2x - 3, j2y - 2, white[4]);
      k.disc(j2x, j2y, 2, dark[3]);
      k.px(j2x - 1, j2y - 1, wood[4]);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
