(function (root) {
  'use strict';
  const Props = root.BoardPixelProps;
  if (!Props) return;

  // Piedra grande: bloque gris facetado con arista iluminada, grieta y brotes de musgo.
  Props.register('boulder', {
    draw(s, k) {
      const x = s.margin,
        y = s.margin;
      const st = k.palettes.stone,
        moss = k.palettes.foliage;
      // Outer faceted silhouette in deep stone (shadowed base & lower-right flank).
      k.poly(
        [
          [x + 5, y + 16],
          [x + 7, y + 8],
          [x + 14, y + 4],
          [x + 23, y + 5],
          [x + 28, y + 12],
          [x + 28, y + 21],
          [x + 22, y + 27],
          [x + 12, y + 28],
          [x + 6, y + 23],
        ],
        st[1],
      );
      // Main mid-tone body plane.
      k.poly(
        [
          [x + 6, y + 15],
          [x + 8, y + 8],
          [x + 14, y + 5],
          [x + 22, y + 6],
          [x + 26, y + 12],
          [x + 24, y + 20],
          [x + 18, y + 24],
          [x + 10, y + 23],
          [x + 6, y + 19],
        ],
        st[2],
      );
      // Broad top-left sunlit facet.
      k.poly(
        [
          [x + 7, y + 14],
          [x + 9, y + 8],
          [x + 14, y + 5],
          [x + 21, y + 6],
          [x + 19, y + 13],
          [x + 11, y + 16],
        ],
        st[3],
      );
      // Scarce pale ridge highlight along the top-left crest.
      k.line(x + 9, y + 9, x + 14, y + 6, st[4]);
      k.line(x + 14, y + 6, x + 20, y + 7, st[4]);
      k.px(x + 8, y + 11, st[4]);
      // Crisp facet crease separating crown from lower shadowed flank.
      k.line(x + 11, y + 17, x + 19, y + 14, st[1]);
      k.line(x + 19, y + 14, x + 24, y + 16, st[1]);
      // Stepped fissure across the rock face with a sunlit lip.
      k.line(x + 17, y + 9, x + 15, y + 14, st[0]);
      k.line(x + 15, y + 14, x + 17, y + 19, st[0]);
      k.line(x + 17, y + 19, x + 15, y + 22, st[0]);
      k.line(x + 16, y + 14, x + 18, y + 19, st[3]);
      k.px(x + 18, y + 10, st[3]);
      // Organic moss tufts tucked into lower-left and upper-right crevices.
      k.disc(x + 9, y + 21, 2, moss[1]);
      k.px(x + 8, y + 20, moss[2]);
      k.px(x + 9, y + 20, moss[2]);
      k.px(x + 8, y + 21, moss[2]);
      k.px(x + 8, y + 19, moss[3]);
      k.px(x + 11, y + 22, moss[2]);
      k.px(x + 22, y + 8, moss[1]);
      k.px(x + 23, y + 8, moss[2]);
      k.px(x + 24, y + 9, moss[1]);
      k.px(x + 23, y + 7, moss[3]);
    },
  });

  // Arbusto: copa redonda de follaje en verdes calmos con claros y pequeñas bayas rojas.
  Props.register('bush', {
    draw(s, k) {
      const cx = s.margin + 16,
        cy = s.margin + 16;
      const g = k.palettes.foliage,
        red = k.palettes.clothRed;
      // Deep leafy base silhouette formed by overlapping round clusters.
      for (const [dx, dy, r] of [
        [-4, -3, 7],
        [4, -4, 6],
        [5, 3, 7],
        [-3, 5, 7],
        [0, 0, 9],
      ])
        k.disc(cx + dx, cy + dy + 1, r, g[1]);
      // Quiet mid-green main leaf lobes.
      for (const [dx, dy, r] of [
        [-4, -4, 6],
        [4, -4, 5],
        [5, 2, 5],
        [-4, 4, 5],
        [0, -1, 7],
      ])
        k.disc(cx + dx, cy + dy, r, g[2]);
      // Soft shadow crescents tucking under the top-left crown tufts.
      k.line(cx - 2, cy + 2, cx + 3, cy + 2, g[1]);
      k.line(cx + 2, cy - 2, cx + 2, cy + 1, g[1]);
      k.line(cx - 6, cy + 3, cx - 3, cy + 5, g[1]);
      // Bright green top-left sunlit leaf clusters.
      k.disc(cx - 4, cy - 4, 4, g[3]);
      k.disc(cx + 2, cy - 5, 3, g[3]);
      k.disc(cx - 6, cy + 1, 2, g[3]);
      k.disc(cx + 3, cy, 2, g[3]);
      // Scarce pale highlights along the uppermost sunlit leaves.
      for (const [dx, dy] of [
        [-6, -6],
        [-5, -7],
        [-3, -6],
        [1, -7],
        [-7, -1],
      ])
        k.px(cx + dx, cy + dy, g[4]);
      // Crisp small red berries nestled cleanly in the foliage.
      for (const [dx, dy] of [
        [-5, -2],
        [4, -3],
        [5, 3],
        [-2, 5],
        [1, -1],
      ]) {
        k.px(cx + dx, cy + dy + 1, red[1]);
        k.px(cx + dx, cy + dy, red[4]);
        k.px(cx + dx + 1, cy + dy, red[3]);
      }
    },
  });

  // Cartel: tablón de madera clara clavado a un poste oscuro con marcas pintadas.
  Props.register('sign', {
    draw(s, k) {
      const x = s.margin,
        y = s.margin;
      const wl = k.palettes.woodLight,
        wd = k.palettes.woodDark,
        iron = k.palettes.iron;
      // Vertical dark wooden post peeking above the board and anchored below.
      k.rect(x + 14, y + 3, 4, 25, wd[1]);
      k.rect(x + 14, y + 3, 2, 24, wd[2]);
      k.line(x + 14, y + 4, x + 14, y + 26, wd[3]);
      k.line(x + 14, y + 3, x + 16, y + 3, wd[4]);
      // Flared wooden stake base anchoring the post.
      k.rect(x + 12, y + 25, 8, 3, wd[1]);
      k.rect(x + 13, y + 25, 5, 2, wd[2]);
      k.line(x + 13, y + 25, x + 16, y + 25, wd[3]);
      // Signboard underside thickness.
      k.rect(x + 4, y + 8, 24, 13, wd[1]);
      // Main wooden signboard (two clean horizontal planks).
      k.rect(x + 4, y + 6, 24, 13, wl[2]);
      k.line(x + 4, y + 6, x + 27, y + 6, wl[4]);
      k.line(x + 4, y + 7, x + 26, y + 7, wl[3]);
      k.line(x + 4, y + 6, x + 4, y + 18, wl[3]);
      k.line(x + 4, y + 12, x + 27, y + 12, wl[1]);
      k.line(x + 5, y + 13, x + 26, y + 13, wl[3]);
      k.line(x + 4, y + 18, x + 27, y + 18, wd[2]);
      k.line(x + 27, y + 7, x + 27, y + 18, wl[1]);
      // Iron nails near the top and bottom edges of the post mount.
      for (const ny of [7, 17]) {
        k.px(x + 15, y + ny, iron[0]);
        k.px(x + 16, y + ny, iron[3]);
      }
      // Clear dark painted marks / lettering centered on each plank.
      k.line(x + 7, y + 9, x + 14, y + 9, wd[0]);
      k.line(x + 17, y + 9, x + 24, y + 9, wd[0]);
      k.line(x + 8, y + 10, x + 12, y + 10, wd[1]);
      k.line(x + 7, y + 15, x + 15, y + 15, wd[0]);
      k.line(x + 17, y + 15, x + 22, y + 15, wd[0]);
      // Small painted arrow tip on the lower right.
      k.px(x + 23, y + 14, wd[0]);
      k.px(x + 24, y + 15, wd[0]);
      k.px(x + 23, y + 16, wd[0]);
    },
  });

  // Lápida: piedra de remate redondeado con cruz tallada y túmulo de tierra al frente.
  Props.register('grave', {
    draw(s, k) {
      const x = s.margin,
        y = s.margin;
      const st = k.palettes.stone,
        soil = k.palettes.clothBrown,
        wd = k.palettes.woodDark,
        g = k.palettes.foliage;
      // Organic oval earth mound in front of the headstone.
      k.ellipse(x + 16, y + 21, 8, 7, wd[1]);
      k.ellipse(x + 16, y + 20, 7, 6, soil[1]);
      k.ellipse(x + 15, y + 20, 6, 5, soil[2]);
      // Sunlit upper-left ridge along the mound crest.
      k.ellipse(x + 14, y + 19, 4, 3, soil[3]);
      k.ellipse(x + 16, y + 21, 4, 3, soil[2]);
      // Subtle soil clods and a small grey pebble on the mound.
      k.px(x + 12, y + 23, soil[1]);
      k.px(x + 18, y + 24, soil[1]);
      k.px(x + 14, y + 19, soil[3]);
      k.px(x + 19, y + 21, st[2]);
      k.px(x + 18, y + 20, st[3]);
      // Tiny grass tufts beside the headstone base.
      k.px(x + 8, y + 16, g[2]);
      k.px(x + 9, y + 16, g[3]);
      k.px(x + 22, y + 17, g[2]);
      // Rounded-top stone gravestone slab.
      k.rect(x + 8, y + 7, 16, 10, st[1]);
      k.ellipse(x + 16, y + 8, 8, 5, st[1]);
      k.rect(x + 9, y + 7, 13, 8, st[2]);
      k.ellipse(x + 15, y + 8, 6, 4, st[2]);
      // Top-left stone bevel highlight on the arch and left edge.
      k.line(x + 9, y + 7, x + 9, y + 14, st[3]);
      k.line(x + 10, y + 5, x + 14, y + 4, st[3]);
      k.line(x + 14, y + 4, x + 19, y + 4, st[3]);
      k.line(x + 11, y + 4, x + 15, y + 4, st[4]);
      k.px(x + 10, y + 6, st[4]);
      // Stone base line where it meets the mound.
      k.line(x + 8, y + 15, x + 23, y + 15, st[1]);
      k.line(x + 9, y + 16, x + 22, y + 16, st[0]);
      // Recessed carved cross on the stone face.
      k.line(x + 16, y + 6, x + 16, y + 13, st[0]);
      k.line(x + 13, y + 9, x + 19, y + 9, st[0]);
      k.line(x + 17, y + 7, x + 17, y + 13, st[3]);
      k.line(x + 14, y + 10, x + 19, y + 10, st[3]);
    },
  });

  // Bebedero: artesa larga de madera con refuerzos de hierro y agua calma en el interior.
  Props.register('trough', {
    draw(s, k) {
      const x = s.margin + 4,
        y = s.margin + 6,
        w = s.w * 32 - 8,
        h = 20;
      const wl = k.palettes.woodLight,
        wd = k.palettes.woodDark,
        iron = k.palettes.iron,
        water = k.palettes.water;
      // Short sturdy wooden feet peeking slightly under the trough.
      for (const dx of [6, w - 10]) {
        k.rect(x + dx, y - 1, 4, h + 3, wd[1]);
        k.rect(x + dx, y + h, 2, 2, wd[2]);
      }
      // Outer wooden trough body with thick beveled walls.
      k.rect(x, y + 1, w, h, wd[1]);
      k.planks(x, y, w, h - 1, wl, false, 6);
      // Shaded right & bottom walls for depth.
      k.rect(x, y + h - 3, w, 3, wd[2]);
      k.line(x, y + h - 1, x + w - 1, y + h - 1, wd[1]);
      k.rect(x + w - 3, y + 1, 3, h - 1, wd[2]);
      k.line(x + w - 1, y + 1, x + w - 1, y + h - 1, wd[1]);
      // Inner basin recessed below the wooden rim.
      const ix = x + 4,
        iy = y + 4,
        iw = w - 8,
        ih = h - 8;
      k.rect(ix, iy, iw, ih, water[2]);
      // Shadow cast by the top & left trough walls onto the water.
      k.rect(ix, iy, iw, 2, water[1]);
      k.rect(ix, iy, 2, ih, water[1]);
      k.line(ix, iy, ix + iw - 1, iy, wd[0]);
      k.line(ix, iy, ix, iy + ih - 1, wd[0]);
      // Lighter water catching light near the lower-right side.
      k.rect(ix + 3, iy + ih - 3, iw - 4, 2, water[3]);
      k.rect(ix + iw - 3, iy + 3, 2, ih - 4, water[3]);
      // Calm horizontal shimmer lines on the water surface.
      k.line(ix + 7, iy + 4, ix + 15, iy + 4, water[3]);
      k.line(ix + 25, iy + 7, ix + 36, iy + 7, water[3]);
      k.line(ix + 28, iy + 6, ix + 32, iy + 6, water[4]);
      k.line(ix + 40, iy + 4, ix + 44, iy + 4, water[3]);
      // Two sleek iron corner bands reinforcing the wooden ends.
      for (const dx of [1, w - 3]) {
        k.rect(x + dx, y, 2, h, iron[2]);
        k.line(x + dx, y, x + dx + 1, y, iron[3]);
        k.line(x + dx, y + h - 1, x + dx + 1, y + h - 1, iron[1]);
        k.px(x + dx, y + 2, iron[4]);
        k.px(x + dx, y + h - 3, iron[1]);
      }
      // Subtle top-left rim highlight.
      k.line(x + 3, y, x + w - 4, y, wl[4]);
    },
  });

  // Huerta: cantero plano de tierra labrada en surcos con hileras de brotes verdes.
  Props.register('crops', {
    draw(s, k) {
      const x = s.margin + 3,
        y = s.margin + 3,
        w = s.w * 32 - 6,
        h = s.h * 32 - 6;
      const soil = k.palettes.clothBrown,
        wd = k.palettes.woodDark,
        g = k.palettes.foliage,
        veg = k.palettes.fire;
      // Flat dug earth patch with gently stepped organic corners (no raised rim).
      k.rect(x + 2, y, w - 4, h, soil[1]);
      k.rect(x, y + 2, w, h - 4, soil[1]);
      k.rect(x + 1, y + 1, w - 2, h - 2, soil[1]);
      // Four horizontal tilled rows: quiet soil ridges separated by dark furrows.
      const rowH = 14;
      for (let r = 0; r < 4; r++) {
        const ry = y + 2 + r * rowH;
        // Soil ridge.
        k.rect(x + 2, ry + 1, w - 4, 10, soil[2]);
        // Subtle sunlit ridge crest along the top of each row.
        for (let i = 0; i < w - 6; i++) {
          if (k.hash(i, r, s.seed) > 0.32) k.px(x + 3 + i, ry + 2, soil[3]);
        }
        // Dark tilled furrow between rows.
        if (r < 3) {
          k.rect(x + 1, ry + 11, w - 2, 2, wd[1]);
          k.line(x + 2, ry + 10, x + w - 3, ry + 10, soil[1]);
        } else {
          k.line(x + 2, ry + 10, x + w - 3, ry + 10, wd[1]);
        }
        // Sparse quiet clods along the ridge.
        for (let i = 0; i < 6; i++) {
          const cx = x + 4 + Math.floor(k.hash(i * 3, r, s.seed) * (w - 8));
          const cy = ry + 3 + Math.floor(k.hash(i * 3 + 1, r, s.seed) * 6);
          k.px(cx, cy, soil[1]);
        }
        // Five low leafy green vegetable sprouts per row.
        for (let i = 0; i < 5; i++) {
          const jx = Math.floor((k.hash(i, r + 10, s.seed) - 0.5) * 2);
          const jy = Math.floor((k.hash(i, r + 20, s.seed) - 0.5) * 2);
          const sx = x + 7 + i * 11 + jx;
          const sy = ry + 6 + jy;
          // Flat leafy rosette (bright enough to read at 1x, calm enough for minis).
          k.rect(sx - 2, sy - 1, 5, 3, g[2]);
          k.rect(sx - 1, sy - 2, 3, 5, g[2]);
          k.px(sx + 2, sy + 1, g[1]);
          k.px(sx + 1, sy + 2, g[1]);
          k.px(sx - 2, sy + 1, g[1]);
          k.px(sx - 1, sy - 1, g[3]);
          k.px(sx, sy - 2, g[3]);
          k.px(sx - 2, sy, g[3]);
          k.px(sx + 1, sy - 1, g[3]);
          if ((r + i) % 2 === 0) k.px(sx - 1, sy - 2, g[4]);
          // Subtle bud center on a few plants.
          if ((r + i) % 4 === 1) k.px(sx, sy, veg[2]);
          else k.px(sx, sy, g[1]);
        }
      }
    },
  });

  // Mástil: grueso palo redondo de madera con zuncho de hierro remachado y cabos hacia los costados.
  Props.register('mast', {
    draw(s, k) {
      const cx = s.margin + 16,
        cy = s.margin + 16;
      const wl = k.palettes.woodLight,
        wd = k.palettes.woodDark,
        iron = k.palettes.iron,
        rope = k.palettes.straw;
      // Taut rigging lines radiating out from the mast to the sides.
      const lines = [
        [-13, -7],
        [13, -6],
        [-12, 8],
        [12, 9],
        [0, -13],
      ];
      for (const [dx, dy] of lines) {
        k.line(cx, cy + 1, cx + dx, cy + dy + 1, rope[1]);
        k.line(cx, cy, cx + dx, cy + dy, rope[2]);
        k.line(cx, cy, cx + Math.round(dx * 0.75), cy + Math.round(dy * 0.75), rope[3]);
      }
      // Small coiled halyard tucked neatly at the lower-left mast foot.
      k.disc(cx - 7, cy + 8, 3, rope[1]);
      k.disc(cx - 7, cy + 8, 2, rope[2]);
      k.px(cx - 8, cy + 7, rope[3]);
      k.px(cx - 7, cy + 8, rope[0]);
      // Thick mast base shadow & dark collar.
      k.disc(cx, cy + 1, 10, wd[1]);
      // Riveted iron reinforcing band around the thick round mast.
      k.disc(cx, cy, 10, iron[1]);
      k.ellipse(cx, cy, 10, 10, iron[2], 2);
      k.line(cx - 8, cy - 5, cx + 3, cy - 9, iron[3]);
      k.line(cx - 9, cy - 2, cx - 6, cy - 7, iron[3]);
      for (const [dx, dy] of [
        [-7, -6],
        [6, -6],
        [-7, 5],
        [6, 5],
      ])
        k.rivet(cx + dx, cy + dy, iron);
      // Thick round wooden mast post top with concentric wood rings and check crack.
      k.disc(cx, cy, 8, wl[2]);
      k.ellipse(cx, cy, 8, 8, wl[1], 1);
      k.ellipse(cx, cy, 7, 7, wl[3], 1);
      k.ellipse(cx, cy, 5, 5, wl[1], 1);
      k.disc(cx, cy, 4, wl[2]);
      k.ellipse(cx, cy, 2, 2, wl[1], 1);
      k.px(cx - 1, cy - 1, wl[3]);
      // Top-left sunlit rim highlight on the cut mast top.
      k.line(cx - 5, cy - 5, cx + 2, cy - 7, wl[4]);
      k.line(cx - 7, cy - 2, cx - 5, cy - 5, wl[4]);
      // Natural radial drying crack in the heavy timber.
      k.line(cx + 1, cy + 1, cx + 5, cy + 4, wd[1]);
      k.px(cx + 2, cy + 1, wl[3]);
    },
  });

  // Timón: rueda de barco con ocho rayos y manijas de madera montada sobre su pedestal.
  Props.register('helm', {
    draw(s, k) {
      const cx = s.margin + 16,
        cy = s.margin + 14;
      const wl = k.palettes.woodLight,
        wd = k.palettes.woodDark,
        br = k.palettes.brass;
      // Supporting helm post and deck base below the wheel.
      k.rect(cx - 5, cy + 12, 10, 4, wd[1]);
      k.rect(cx - 4, cy + 12, 8, 3, wd[2]);
      k.line(cx - 4, cy + 12, cx + 2, cy + 12, wd[3]);
      k.rect(cx - 2, cy + 2, 5, 11, wd[1]);
      k.rect(cx - 2, cy + 2, 3, 10, wd[2]);
      k.line(cx - 2, cy + 3, cx - 2, cy + 11, wd[3]);
      // Eight wooden spokes with turned handles protruding past the rim.
      const tips = [
        [0, -12],
        [0, 12],
        [-12, 0],
        [12, 0],
        [-9, -9],
        [9, -9],
        [-9, 9],
        [9, 9],
      ];
      for (const [dx, dy] of tips) {
        k.line(cx, cy + 1, cx + dx, cy + dy + 1, wd[1]);
        k.line(cx, cy, cx + dx, cy + dy, wl[2]);
        // Turned handle grip at outer tip.
        k.rect(cx + dx - 1, cy + dy - 1, 2, 2, wl[3]);
        if (dx <= 0 || dy <= 0) k.px(cx + dx - 1, cy + dy - 1, wl[4]);
      }
      // Circular wooden wheel rim with clean top-left light.
      k.ellipse(cx, cy + 1, 9, 9, wd[1], 3);
      k.ellipse(cx, cy, 9, 9, wl[2], 3);
      for (let dy = -9; dy <= 9; dy++)
        for (let dx = -9; dx <= 9; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 < 38 || d2 > 82) continue;
          if (dx + dy < -8) k.px(cx + dx, cy + dy, wl[4]);
          else if (dx + dy < -2) k.px(cx + dx, cy + dy, wl[3]);
          else if (dx + dy > 7) k.px(cx + dx, cy + dy, wl[1]);
        }
      // Four small brass rim joints.
      for (const [dx, dy] of [
        [0, -8],
        [-8, 0],
        [8, 0],
        [0, 8],
      ])
        k.px(cx + dx, cy + dy, br[3]);
      // Central brass hub with specular glint.
      k.disc(cx, cy, 3, br[1]);
      k.disc(cx, cy, 2, br[2]);
      k.px(cx - 1, cy - 1, br[4]);
      k.px(cx, cy - 1, br[3]);
      k.px(cx - 1, cy, br[3]);
      k.px(cx, cy, wd[0]);
    },
  });

  // Cañón: tubo oscuro de hierro fundido sobre cureña de madera con ruedas chicas.
  Props.register('cannon', {
    draw(s, k) {
      const x = s.margin,
        y = s.margin;
      const wl = k.palettes.woodLight,
        wd = k.palettes.woodDark,
        iron = k.palettes.iron,
        br = k.palettes.brass;
      // Four small wooden naval truck wheels on the carriage sides.
      for (const wx of [x + 3, x + 25])
        for (const wy of [y + 33, y + 48]) {
          k.rect(wx, wy, 4, 8, wd[1]);
          k.rect(wx + 1, wy + 1, 2, 6, iron[2]);
          k.line(wx, wy, wx + 2, wy, iron[3]);
          k.px(wx + 1, wy + 3, iron[4]);
        }
      // Wooden gun carriage (stepped side cheeks and rear transom).
      k.rect(x + 7, y + 30, 18, 28, wd[1]);
      k.rect(x + 7, y + 29, 17, 27, wd[2]);
      // Left & right raised carriage cheeks.
      k.rect(x + 7, y + 29, 4, 27, wl[2]);
      k.line(x + 7, y + 29, x + 7, y + 55, wl[3]);
      k.line(x + 7, y + 29, x + 10, y + 29, wl[4]);
      k.rect(x + 21, y + 29, 4, 27, wd[2]);
      k.line(x + 21, y + 29, x + 21, y + 55, wl[2]);
      k.line(x + 24, y + 29, x + 24, y + 56, wd[1]);
      // Rear transom plank.
      k.rect(x + 8, y + 52, 16, 4, wl[1]);
      k.line(x + 8, y + 52, x + 22, y + 52, wl[3]);
      // Iron carriage bolts.
      for (const bx of [x + 8, x + 22]) for (const by of [y + 33, y + 45]) k.px(bx, by, iron[3]);
      // Iron trunnions resting in the carriage cheeks.
      k.rect(x + 8, y + 36, 16, 3, iron[1]);
      k.line(x + 8, y + 36, x + 23, y + 36, iron[3]);
      // Cascabel knob at the breech end.
      k.disc(x + 16, y + 51, 3, iron[1]);
      k.px(x + 15, y + 50, iron[3]);
      // Tapered cast-iron cannon barrel pointing toward the top of the sprite.
      k.poly(
        [
          [x + 12, y + 7],
          [x + 20, y + 7],
          [x + 21, y + 48],
          [x + 11, y + 48],
        ],
        iron[1],
      );
      // Mid-tone barrel cylinder.
      k.poly(
        [
          [x + 13, y + 8],
          [x + 18, y + 8],
          [x + 19, y + 47],
          [x + 12, y + 47],
        ],
        iron[2],
      );
      // Top-left specular highlight along the iron barrel.
      k.line(x + 13, y + 9, x + 13, y + 46, iron[3]);
      k.line(x + 14, y + 9, x + 14, y + 46, iron[3]);
      // Muzzle swell and dark bore at the tip.
      k.rect(x + 11, y + 5, 10, 4, iron[1]);
      k.rect(x + 12, y + 5, 7, 3, iron[2]);
      k.rect(x + 12, y + 5, 3, 2, iron[3]);
      k.px(x + 13, y + 5, iron[4]);
      k.rect(x + 14, y + 4, 4, 2, iron[0]);
      // Cast-iron reinforcing rings along the barrel.
      for (const ry of [y + 18, y + 33, y + 45]) {
        k.rect(x + 11, ry, 10, 2, iron[1]);
        k.line(x + 11, ry, x + 19, ry, iron[3]);
        k.line(x + 12, ry, x + 14, ry, iron[4]);
      }
      // Small brass touchhole vent near the breech.
      k.px(x + 16, y + 43, br[3]);
      k.px(x + 15, y + 43, br[4]);
    },
  });

  // Rollo de soga: espiral continua de cuerda color cáñamo con vueltas sombreadas y cabo suelto.
  Props.register('rope', {
    draw(s, k) {
      const cx = s.margin + 15,
        cy = s.margin + 15;
      const r = k.palettes.straw,
        br = k.palettes.clothBrown;
      // Smooth curved loose rope tail tucking out along the lower-right.
      const tail = [
        [8, 6],
        [10, 8],
        [11, 10],
        [11, 12],
        [9, 13],
        [6, 13],
      ];
      for (let i = 0; i < tail.length - 1; i++) {
        const [ax, ay] = tail[i],
          [bx, by] = tail[i + 1];
        k.line(cx + ax, cy + ay + 1, cx + bx, cy + by + 1, r[1]);
        k.line(cx + ax, cy + ay, cx + bx, cy + by, r[2]);
        k.line(cx + ax - 1, cy + ay - 1, cx + bx - 1, cy + by - 1, r[3]);
      }
      k.px(cx + 6, cy + 13, br[1]);
      // Base coil shadow under the rope stack.
      k.disc(cx, cy + 1, 11, br[1]);
      // Continuous Archimedean spiral with 3 clean turns and top-left directional light.
      const pitch = 3.1;
      for (let dy = -11; dy <= 11; dy++)
        for (let dx = -11; dx <= 11; dx++) {
          const dist = Math.hypot(dx, dy);
          if (dist > 11) continue;
          if (dist < 1.8) {
            k.px(cx + dx, cy + dy, r[0]);
            continue;
          }
          // Normalized angle in [0, 1) advancing smoothly outward along the spiral.
          const turn = (Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2);
          const phase = (((dist / pitch - turn) % 1) + 1) % 1;
          // Deep groove between adjacent coils.
          if (phase < 0.24) {
            k.px(cx + dx, cy + dy, dist < 5.5 ? br[0] : br[1]);
            continue;
          }
          // Quiet top-left lighting across the rope body + crown of each strand.
          const lit = dx + dy;
          const ridge = phase > 0.45 && phase < 0.78;
          let col = r[2];
          if (lit < -5) col = ridge ? r[4] : r[3];
          else if (lit < 2) col = ridge ? r[3] : r[2];
          else if (lit > 6) col = r[1];
          else if (!ridge) col = r[1];
          k.px(cx + dx, cy + dy, col);
        }
    },
  });

  // Bote: bote de remos con proa en punta arriba, casco entablado, dos bancos y remos.
  Props.register('boat', {
    draw(s, k) {
      const cx = s.margin + 16,
        y = s.margin;
      const wl = k.palettes.woodLight,
        wd = k.palettes.woodDark,
        straw = k.palettes.straw,
        le = k.palettes.leather;
      // Outer hull silhouette: pointed bow at top, curved midships, flat transom stern.
      const hull = [
        [cx, y + 3],
        [cx + 6, y + 11],
        [cx + 10, y + 21],
        [cx + 12, y + 34],
        [cx + 11, y + 48],
        [cx + 9, y + 59],
        [cx - 9, y + 59],
        [cx - 11, y + 48],
        [cx - 12, y + 34],
        [cx - 10, y + 21],
        [cx - 6, y + 11],
      ];
      k.poly(hull, wd[1]);
      // Outer gunwale rim.
      const rimMid = [
        [cx, y + 4],
        [cx + 5, y + 11],
        [cx + 9, y + 21],
        [cx + 11, y + 34],
        [cx + 10, y + 48],
        [cx + 8, y + 58],
        [cx - 8, y + 58],
        [cx - 10, y + 48],
        [cx - 11, y + 34],
        [cx - 9, y + 21],
        [cx - 5, y + 11],
      ];
      k.poly(rimMid, wl[2]);
      // Highlighted port (left) gunwale catching top-left light.
      k.line(cx, y + 4, cx - 5, y + 11, wl[4]);
      k.line(cx - 5, y + 11, cx - 9, y + 21, wl[4]);
      k.line(cx - 9, y + 21, cx - 11, y + 34, wl[3]);
      k.line(cx - 11, y + 34, cx - 10, y + 48, wl[3]);
      k.line(cx - 10, y + 48, cx - 8, y + 58, wl[3]);
      // Shaded starboard (right) outer rim & stern transom edge.
      k.line(cx + 10, y + 21, cx + 12, y + 34, wd[1]);
      k.line(cx + 12, y + 34, cx + 11, y + 48, wd[1]);
      k.line(cx + 11, y + 48, cx + 9, y + 59, wd[1]);
      k.line(cx - 8, y + 59, cx + 9, y + 59, wd[1]);
      // Recessed hull interior (darker floorboards).
      const inner = [
        [cx, y + 10],
        [cx + 4, y + 15],
        [cx + 7, y + 23],
        [cx + 8, y + 35],
        [cx + 7, y + 48],
        [cx + 6, y + 55],
        [cx - 6, y + 55],
        [cx - 7, y + 48],
        [cx - 8, y + 35],
        [cx - 7, y + 23],
        [cx - 4, y + 15],
      ];
      k.poly(inner, wd[2]);
      // Inner shadow lip and longitudinal floorboard seams.
      k.line(cx - 4, y + 15, cx - 7, y + 23, wd[0]);
      k.line(cx - 7, y + 23, cx - 8, y + 35, wd[1]);
      k.line(cx - 8, y + 35, cx - 7, y + 48, wd[1]);
      for (const dx of [-3, 0, 3]) k.line(cx + dx, y + 15, cx + dx, y + 54, wd[1]);
      // Bow breast-hook plate and narrow stern bench.
      k.poly(
        [
          [cx, y + 6],
          [cx + 4, y + 12],
          [cx - 4, y + 12],
        ],
        wl[3],
      );
      k.line(cx - 4, y + 12, cx + 4, y + 12, wd[1]);
      k.rect(cx - 7, y + 53, 14, 4, wl[2]);
      k.line(cx - 7, y + 53, cx + 6, y + 53, wl[3]);
      k.line(cx - 7, y + 56, cx + 6, y + 56, wd[1]);
      // Two rowing benches (thwarts) across the hull.
      for (const [sy, halfW] of [
        [y + 24, 9],
        [y + 40, 9],
      ]) {
        k.rect(cx - halfW, sy + 4, halfW * 2, 2, wd[0]);
        k.rect(cx - halfW, sy, halfW * 2, 4, wl[2]);
        k.line(cx - halfW, sy, cx + halfW - 1, sy, wl[4]);
        k.line(cx - halfW, sy + 1, cx + halfW - 1, sy + 1, wl[3]);
        k.line(cx - halfW, sy + 3, cx + halfW - 1, sy + 3, wl[1]);
      }
      // Two oars stowed neatly along the inner gunwales (narrow shafts, wide pale blades aft).
      for (const side of [-1, 1]) {
        const ox = cx + side * 7;
        // Oar shaft tucked beside the gunwale so seats stay unbroken.
        k.line(ox, y + 19, ox, y + 43, straw[1]);
        k.line(ox - side, y + 19, ox - side, y + 43, straw[2]);
        k.px(ox - side, y + 24, straw[3]);
        k.px(ox - side, y + 40, straw[3]);
        // Leather oarlock collar.
        k.rect(side < 0 ? ox : ox - 1, y + 31, 2, 3, le[1]);
        // Flat oar paddle blade resting cleanly toward the stern.
        const bx = side < 0 ? ox - 1 : ox - 2;
        k.rect(bx, y + 45, 3, 8, straw[2]);
        k.line(bx, y + 45, bx, y + 52, straw[4]);
        k.line(bx + 2, y + 46, bx + 2, y + 52, straw[1]);
      }
    },
  });

  // Hamaca: lona clara tendida entre dos postes con pliegues suaves que hunden el centro.
  Props.register('hammock', {
    draw(s, k) {
      const cx = s.margin + 16,
        y = s.margin;
      const cw = k.palettes.clothWhite,
        wd = k.palettes.woodDark,
        wl = k.palettes.woodLight,
        rope = k.palettes.straw;
      // Suspension clew ropes fanning from each post to the gathered canvas ends.
      for (const [py, cyEnd] of [
        [y + 6, y + 15],
        [y + 57, y + 48],
      ]) {
        for (const dx of [-5, -2, 2, 5]) {
          k.line(cx, py, cx + dx, cyEnd, rope[1]);
          k.line(cx, py - (py < cyEnd ? 0 : 1), cx + dx, cyEnd - 1, rope[3]);
        }
      }
      // Two sturdy round wooden posts at top and bottom ends.
      for (const py of [y + 5, y + 58]) {
        k.disc(cx, py + 1, 3, wd[1]);
        k.disc(cx, py, 3, wd[2]);
        k.disc(cx, py, 2, wl[2]);
        k.px(cx - 1, py - 1, wl[4]);
        k.px(cx, py - 1, wl[3]);
        // Rope lashing wrapped around each post.
        k.line(cx - 2, py + (py < y + 32 ? 2 : -2), cx + 2, py + (py < y + 32 ? 2 : -2), rope[2]);
      }
      // Canvas hammock body slung in a smooth almond silhouette.
      const body = [
        [cx, y + 13],
        [cx + 6, y + 17],
        [cx + 10, y + 25],
        [cx + 11, y + 32],
        [cx + 10, y + 39],
        [cx + 6, y + 46],
        [cx, y + 50],
        [cx - 6, y + 46],
        [cx - 10, y + 39],
        [cx - 11, y + 32],
        [cx - 10, y + 25],
        [cx - 6, y + 17],
      ];
      k.poly(body, cw[2]);
      // Raised sunlit left rolled rim.
      k.poly(
        [
          [cx, y + 13],
          [cx - 6, y + 17],
          [cx - 10, y + 25],
          [cx - 11, y + 32],
          [cx - 10, y + 39],
          [cx - 6, y + 46],
          [cx, y + 50],
          [cx - 4, y + 44],
          [cx - 7, y + 32],
          [cx - 4, y + 19],
        ],
        cw[3],
      );
      k.line(cx - 1, y + 14, cx - 6, y + 18, cw[4]);
      k.line(cx - 6, y + 18, cx - 10, y + 25, cw[4]);
      k.line(cx - 10, y + 25, cx - 10, y + 34, cw[4]);
      // Smooth shaded trough showing the sag down the middle belly.
      k.poly(
        [
          [cx - 1, y + 17],
          [cx + 2, y + 22],
          [cx + 3, y + 32],
          [cx + 2, y + 41],
          [cx - 1, y + 46],
          [cx - 5, y + 40],
          [cx - 6, y + 32],
          [cx - 5, y + 23],
        ],
        cw[1],
      );
      // Soft mid-tone inner basin rising back up to the right rim.
      k.poly(
        [
          [cx, y + 20],
          [cx + 4, y + 24],
          [cx + 5, y + 32],
          [cx + 4, y + 39],
          [cx, y + 43],
          [cx - 2, y + 32],
        ],
        cw[2],
      );
      // Sunlit inner slope along the right curved edge.
      k.line(cx + 6, y + 20, cx + 8, y + 26, cw[3]);
      k.line(cx + 8, y + 26, cx + 8, y + 38, cw[3]);
      k.line(cx + 8, y + 38, cx + 6, y + 43, cw[3]);
      // Shaded outer right rim underside.
      k.line(cx + 6, y + 17, cx + 10, y + 25, cw[1]);
      k.line(cx + 10, y + 25, cx + 11, y + 32, cw[1]);
      k.line(cx + 11, y + 32, cx + 10, y + 39, cw[1]);
      k.line(cx + 10, y + 39, cx + 6, y + 46, cw[1]);
      // Gentle curved longitudinal drape lines radiating from the pinched ends.
      k.line(cx - 2, y + 16, cx - 4, y + 28, cw[1]);
      k.line(cx - 4, y + 35, cx - 2, y + 47, cw[1]);
      k.line(cx + 2, y + 17, cx + 4, y + 27, cw[1]);
      k.line(cx + 4, y + 36, cx + 2, y + 46, cw[1]);
      // Subtle knotted wooden/rope spreader trim at the gathered ends.
      k.line(cx - 3, y + 15, cx + 3, y + 15, rope[2]);
      k.line(cx - 2, y + 14, cx + 2, y + 14, rope[1]);
      k.line(cx - 3, y + 48, cx + 3, y + 48, rope[2]);
      k.line(cx - 2, y + 49, cx + 2, y + 49, rope[1]);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
