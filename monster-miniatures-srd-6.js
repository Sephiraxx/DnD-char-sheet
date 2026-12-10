/* Esculturas del SRD: gólems, constructos menores, chuul, farfullador y oni. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];

  // Bloque tallado de cantos romos, para piedra y placas.
  function block(m, [x, y, z], [w, h, d], color, turn = 0, pitch = 0) {
    m.offset(x, y, z, 1, turn, pitch);
    m.form(
      0,
      0,
      0,
      [
        [-h, w * 0.78, d * 0.76],
        [-h * 0.66, w, d],
        [h * 0.63, w, d],
        [h, w * 0.8, d * 0.82],
      ],
      color,
      8,
    );
    m.offset(0, 0, 0);
  }

  // Tira gruesa que sigue un perfil en el plano y-z; cada columna y tramo tiene su color.
  function ribbon(m, profile, columns, thickness, paint, edge) {
    const normals = profile.map((point, i) => {
      const a = profile[Math.max(0, i - 1)];
      const b = profile[Math.min(profile.length - 1, i + 1)];
      const dz = b[0] - a[0];
      const dy = b[1] - a[1];
      const length = Math.hypot(dz, dy) || 1;
      return [-dz / length, dy / length];
    });
    const at = (i, x, side) => {
      const [z, y, sway = 0] = profile[i];
      const [ny, nz] = normals[i];
      return [x + sway, y + ny * thickness * side, z + nz * thickness * side];
    };
    for (let i = 1; i < profile.length; i++) {
      for (let c = 1; c < columns.length; c++) {
        const color = paint(i - 1, c - 1);
        for (const side of sides) {
          const a = at(i - 1, columns[c - 1], side);
          const b = at(i - 1, columns[c], side);
          const p = at(i, columns[c], side);
          const q = at(i, columns[c - 1], side);
          m.membrane(a, b, p, color);
          m.membrane(a, p, q, color);
        }
      }
      for (const x of [columns[0], columns.at(-1)]) {
        const a = at(i - 1, x, -1);
        const b = at(i - 1, x, 1);
        const p = at(i, x, 1);
        const q = at(i, x, -1);
        m.membrane(a, b, p, edge);
        m.membrane(a, p, q, edge);
      }
    }
  }

  sculptures['clay-golem'] = (m, { trail, eyes, glow }) => {
    const clay = '#a8684b';
    const deep = '#77463a';
    const slip = '#c48a62';
    const shem = glow('#ffc65a', 0.9);
    m.oval(0, 0.9, -0.06, 0.31, 0.21, 0.25, deep);
    m.form(
      0,
      0.92,
      -0.07,
      [
        [0, 0.3, 0.24],
        [0.28, 0.41, 0.3, 0, 0.03],
        [0.56, 0.52, 0.35, 0, 0.07],
        [0.78, 0.44, 0.31, 0, 0.05],
        [0.9, 0.24, 0.2, 0, 0.04],
      ],
      clay,
      12,
    );
    m.oval(0, 1.22, 0.16, 0.3, 0.26, 0.15, slip);
    // Terrones de barro apretados a mano sobre la espalda y los hombros.
    for (const [x, y, z, r] of [
      [-0.24, 1.6, -0.27, 0.17],
      [0.2, 1.48, -0.3, 0.15],
      [0.02, 1.3, -0.33, 0.16],
    ])
      m.oval(x, y, z, r, r * 0.9, r * 0.75, deep);
    m.oval(0, 1.8, 0.24, 0.18, 0.17, 0.17, clay);
    m.oval(0, 1.86, 0.34, 0.19, 0.055, 0.1, deep);
    eyes(m, 0, 1.79, 0.4, 0.075, 0.042, '#3d2425');
    m.oval(0, 1.7, 0.36, 0.11, 0.04, 0.07, deep);
    // El shem brilla en la frente: es lo único que no es barro.
    m.oval(0, 1.94, 0.37, 0.1, 0.055, 0.05, shem);
    for (const side of sides) {
      const knee = [side * 0.27, 0.6, 0.05];
      const foot = [side * 0.29, 0.28, side * 0.06];
      trail(m, [[side * 0.2, 0.92, -0.06], knee, foot], [0.2, 0.18, 0.19], clay);
      m.oval(foot[0], 0.25, foot[2] + 0.09, 0.21, 0.1, 0.25, deep);
      const shoulder = [side * 0.5, 1.6, 0];
      m.oval(...shoulder, 0.26, 0.23, 0.26, clay);
      if (side > 0) {
        const elbow = [0.72, 1.62, 0.02];
        const fist = [0.62, 2.08, 0.16];
        trail(m, [shoulder, elbow, fist], [0.19, 0.16, 0.17], clay);
        m.oval(...fist, 0.22, 0.2, 0.21, deep);
      } else {
        const elbow = [-0.66, 1.16, 0.08];
        const fist = [-0.6, 0.72, 0.3];
        trail(m, [shoulder, elbow, fist], [0.19, 0.16, 0.17], clay);
        m.oval(...fist, 0.22, 0.21, 0.22, deep);
      }
    }
  };

  sculptures['flesh-golem'] = (m, { trail, metal, glow }) => {
    const skin = '#9da486';
    const graft = '#c3907b';
    const seam = '#3a2b31';
    const cloth = '#4b4559';
    const bolt = metal('#9aa5aa');
    const spark = glow('#8fe2ff', 0.92);
    for (const side of sides) {
      const knee = [side * 0.16, 0.6, side * 0.05 + 0.04];
      const foot = [side * 0.19, 0.27, side * 0.07];
      trail(m, [[side * 0.13, 0.96, -0.05], knee, foot], [0.125, 0.115, 0.1], cloth);
      m.oval(foot[0], 0.24, foot[2] + 0.08, 0.11, 0.07, 0.16, seam);
    }
    m.oval(0, 0.98, -0.05, 0.23, 0.15, 0.18, cloth);
    m.oval(0, 1.06, 0, 0.24, 0.04, 0.19, seam);
    m.form(
      0,
      1.04,
      -0.04,
      [
        [0, 0.21, 0.16],
        [0.25, 0.26, 0.19, 0, 0.03],
        [0.48, 0.31, 0.21, 0, 0.08],
        [0.6, 0.27, 0.19, 0, 0.1],
        [0.68, 0.15, 0.14, 0, 0.11],
      ],
      skin,
      12,
    );
    // Injerto de otro cuerpo en el pecho, cosido con una costura gruesa.
    m.oval(0.11, 1.44, 0.17, 0.15, 0.16, 0.11, graft);
    m.rod([-0.03, 1.62, 0.23], [-0.03, 1.12, 0.18], 0.026, 0.026, seam, 6);
    m.rod([-0.25, 1.28, 0.12], [0.24, 1.25, 0.13], 0.024, 0.024, seam, 6);
    m.oval(0, 1.79, 0.2, 0.135, 0.15, 0.14, skin);
    m.oval(0.06, 1.74, 0.29, 0.07, 0.06, 0.05, graft);
    m.form(
      0,
      1.85,
      0.17,
      [
        [0, 0.145, 0.14],
        [0.07, 0.14, 0.135],
        [0.1, 0.1, 0.1],
      ],
      seam,
      10,
    );
    m.oval(0, 1.83, 0.3, 0.12, 0.03, 0.06, seam);
    for (const side of sides) {
      m.rod([side * 0.11, 1.68, 0.15], [side * 0.25, 1.69, 0.14], 0.042, 0.042, bolt, 6);
      m.oval(side * 0.27, 1.69, 0.14, 0.05, 0.05, 0.05, spark);
    }
    // Brazos dispares: el derecho es de un cuerpo más grande.
    const right = [0.3, 1.56, 0.07];
    const rightHand = [0.38, 0.93, 0.3];
    trail(m, [right, [0.42, 1.2, 0.14], rightHand], [0.13, 0.11, 0.11], graft);
    m.oval(...right, 0.14, 0.04, 0.14, seam);
    m.oval(...rightHand, 0.12, 0.12, 0.12, graft);
    const left = [-0.27, 1.56, 0.06];
    const leftHand = [-0.28, 1.16, 0.46];
    trail(m, [left, [-0.37, 1.24, 0.2], leftHand], [0.1, 0.09, 0.085], skin);
    m.oval(...left, 0.115, 0.035, 0.115, seam);
    m.oval(-0.31, 1.18, 0.36, 0.095, 0.05, 0.095, bolt);
    m.oval(...leftHand, 0.095, 0.095, 0.1, skin);
  };

  sculptures['iron-golem'] = (m, { trail, metal, glow }) => {
    const iron = metal('#68747f');
    const dark = metal('#353d47', 0.6);
    const blade = metal('#c6d1d4');
    const fume = glow('#a8f26a', 0.9);
    for (const side of sides) {
      const knee = [side * 0.27, 0.62, 0.06];
      const foot = [side * 0.3, 0.29, side * 0.05];
      trail(m, [[side * 0.21, 0.95, -0.05], knee, foot], [0.18, 0.165, 0.16], dark);
      m.oval(...knee, 0.17, 0.15, 0.16, iron);
      m.rod(knee, foot, 0.15, 0.17, iron, 8);
      m.oval(foot[0], 0.26, foot[2] + 0.1, 0.19, 0.1, 0.26, dark);
    }
    m.form(
      0,
      0.72,
      -0.04,
      [
        [0, 0.38, 0.3],
        [0.2, 0.33, 0.27],
        [0.32, 0.3, 0.24],
      ],
      dark,
      10,
    );
    m.form(
      0,
      0.98,
      -0.05,
      [
        [0, 0.3, 0.24],
        [0.2, 0.37, 0.28],
        [0.5, 0.51, 0.34],
        [0.72, 0.49, 0.32],
        [0.84, 0.3, 0.22],
      ],
      iron,
      10,
    );
    m.oval(0, 1.02, 0.02, 0.33, 0.055, 0.27, dark);
    m.oval(0, 1.45, 0.26, 0.3, 0.2, 0.11, dark);
    m.oval(0, 1.47, 0.32, 0.17, 0.12, 0.06, iron);
    // Yelmo cerrado con cresta; el gas venenoso asoma por la ranura.
    m.form(
      0,
      1.8,
      0.08,
      [
        [0, 0.15, 0.15],
        [0.14, 0.18, 0.18],
        [0.3, 0.16, 0.16],
        [0.38, 0.07, 0.07],
      ],
      iron,
      10,
    );
    m.oval(0, 2.12, 0.02, 0.045, 0.1, 0.22, dark);
    m.oval(0, 1.95, 0.24, 0.13, 0.038, 0.035, fume);
    m.oval(0, 1.84, 0.23, 0.1, 0.06, 0.05, dark);
    for (const side of sides) {
      const shoulder = [side * 0.52, 1.6, -0.03];
      m.oval(...shoulder, 0.27, 0.21, 0.27, iron);
      m.oval(shoulder[0], 1.66, -0.03, 0.25, 0.06, 0.25, dark);
      const elbow = side > 0 ? [0.66, 1.22, 0.1] : [-0.68, 1.2, 0];
      const hand = side > 0 ? [0.6, 1.08, 0.4] : [-0.62, 0.92, 0.2];
      trail(m, [shoulder, elbow, hand], [0.16, 0.14, 0.14], dark);
      m.rod(elbow, hand, 0.15, 0.16, iron, 8);
      m.oval(...hand, 0.14, 0.13, 0.14, dark);
    }
    // Espadón alzado en diagonal.
    m.rod([0.58, 0.96, 0.34], [0.62, 1.2, 0.46], 0.045, 0.045, dark, 6);
    m.rod([0.4, 1.19, 0.47], [0.82, 1.25, 0.47], 0.058, 0.058, dark, 6);
    const tip = [0.7, 2.46, 0.63];
    const edges = [
      [0.51, 1.25, 0.47],
      [0.6, 2.2, 0.59],
      [0.71, 1.25, 0.47],
      [0.8, 2.2, 0.59],
    ];
    for (const side of sides) {
      const base = [0.61, 1.25, 0.47 + side * 0.035];
      const top = [0.7, 2.2, 0.59 + side * 0.035];
      for (const [a, b] of [
        [edges[0], edges[1]],
        [edges[2], edges[3]],
      ]) {
        m.membrane(base, a, b, blade);
        m.membrane(base, b, top, blade);
        m.membrane(top, b, tip, blade);
      }
    }
    m.oval(0.57, 0.92, 0.32, 0.06, 0.06, 0.06, iron);
  };

  sculptures['stone-golem'] = (m, { glow, eyes }) => {
    const sand = '#b4a283';
    const shade = '#887b66';
    const carve = '#5d5449';
    const light = glow('#8fd8ff', 0.9);
    // Paso adelante de estatua de templo.
    block(m, [-0.24, 0.6, 0.12], [0.15, 0.36, 0.16], sand);
    block(m, [-0.24, 0.27, 0.2], [0.17, 0.08, 0.25], shade);
    block(m, [0.24, 0.6, -0.12], [0.15, 0.36, 0.16], sand);
    block(m, [0.24, 0.27, -0.04], [0.17, 0.08, 0.25], shade);
    m.form(
      0,
      0.72,
      -0.02,
      [
        [0, 0.42, 0.3],
        [0.18, 0.37, 0.26],
        [0.3, 0.32, 0.23],
      ],
      shade,
      8,
    );
    block(m, [0, 0.98, 0.18], [0.12, 0.22, 0.05], carve);
    block(m, [0, 1.12, -0.04], [0.3, 0.12, 0.22], carve);
    block(m, [0, 1.46, -0.04], [0.46, 0.27, 0.3], sand);
    block(m, [0, 1.5, 0.24], [0.34, 0.2, 0.06], shade);
    for (const y of [1.4, 1.58]) block(m, [0, y, 0.31], [0.28, 0.02, 0.03], carve);
    // Tocado de franjas que cae sobre los hombros y barba postiza.
    block(m, [0, 1.9, 0.06], [0.19, 0.18, 0.18], sand);
    block(m, [0, 2.05, 0.02], [0.25, 0.08, 0.22], shade);
    for (const side of sides) {
      block(m, [side * 0.25, 1.8, 0.04], [0.085, 0.27, 0.17], shade);
      block(m, [side * 0.21, 1.5, 0.31], [0.075, 0.15, 0.05], shade);
      for (const y of [1.68, 1.82, 1.96]) block(m, [side * 0.255, y, 0.05], [0.09, 0.022, 0.175], carve);
      for (const y of [1.44, 1.56]) block(m, [side * 0.21, y, 0.325], [0.08, 0.02, 0.05], carve);
    }
    block(m, [0, 1.71, 0.22], [0.06, 0.09, 0.05], carve);
    block(m, [0, 1.98, 0.23], [0.17, 0.03, 0.03], carve);
    eyes(m, 0, 1.91, 0.24, 0.08, 0.04, light);
    for (const side of sides) {
      const shoulder = [side * 0.55, 1.6, -0.04];
      block(m, shoulder, [0.19, 0.17, 0.2], shade, side * 0.12);
      const hand = side > 0 ? [0.62, 1.1, 0.34] : [-0.6, 0.98, 0.16];
      const elbow = side > 0 ? [0.63, 1.24, 0.04] : [-0.62, 1.22, -0.02];
      block(m, [(shoulder[0] + elbow[0]) / 2, 1.42, (shoulder[2] + elbow[2]) / 2], [0.14, 0.2, 0.14], sand);
      block(
        m,
        [(elbow[0] + hand[0]) / 2, (elbow[1] + hand[1]) / 2, (elbow[2] + hand[2]) / 2],
        [0.13, 0.16, 0.15],
        sand,
        0,
        side > 0 ? -0.9 : -0.3,
      );
      block(m, hand, [0.16, 0.15, 0.16], shade);
    }
  };

  sculptures.homunculus = (m, { stand, trail, eyes, glow }) => {
    const skin = '#7f9466';
    const belly = '#a8b986';
    const hide = '#4f5c45';
    const wing = '#8a6857';
    stand(m, 0.55, 0, -0.02);
    m.oval(0, 0.62, -0.03, 0.15, 0.12, 0.14, hide);
    m.oval(0, 0.77, 0.05, 0.15, 0.17, 0.13, skin);
    m.oval(0, 0.75, 0.15, 0.1, 0.12, 0.05, belly);
    m.oval(0, 1.0, 0.18, 0.17, 0.15, 0.15, skin);
    m.oval(0, 0.93, 0.3, 0.11, 0.055, 0.07, hide);
    m.oval(0, 0.92, 0.35, 0.075, 0.02, 0.03, '#e8d9b4');
    eyes(m, 0, 1.03, 0.31, 0.075, 0.042, glow('#ff6a4a', 0.9));
    for (const s of sides) {
      // Orejas grandes y puntiagudas en lugar de cuernos.
      m.membrane([s * 0.1, 1.08, 0.17], [s * 0.36, 1.2, 0.08], [s * 0.13, 0.97, 0.12], skin);
      m.rod([s * 0.11, 1.03, 0.16], [s * 0.33, 1.18, 0.08], 0.04, 0.008, skin, 6);
      const fist = [s * 0.21, 0.62, 0.25];
      trail(m, [[s * 0.12, 0.85, 0.07], [s * 0.22, 0.72, 0.12], fist], [0.06, 0.05, 0.045], skin);
      m.oval(...fist, 0.06, 0.05, 0.07, hide);
      const heel = [s * 0.15, 0.48, -0.06];
      trail(m, [[s * 0.09, 0.65, -0.02], [s * 0.2, 0.56, 0.1], heel], [0.065, 0.055, 0.045], skin);
      m.oval(heel[0], heel[1] - 0.02, 0.03, 0.07, 0.045, 0.11, hide);
      const shoulder = [s * 0.1, 0.86, -0.06];
      const wrist = [s * 0.44, 1.22, -0.16];
      const tips = [
        [s * 0.82, 1.18, -0.12],
        [s * 0.7, 0.86, -0.3],
        [s * 0.46, 0.72, -0.3],
        [s * 0.16, 0.74, -0.18],
      ];
      m.rod(shoulder, wrist, 0.05, 0.035, hide, 7);
      m.membrane(shoulder, wrist, tips.at(-1), wing);
      for (let i = 1; i < tips.length; i++) m.membrane(wrist, tips[i - 1], tips[i], wing);
      for (const tip of tips.slice(0, 3)) m.rod(wrist, tip, 0.026, 0.006, hide, 6);
    }
  };

  sculptures['rug-of-smothering'] = (m, { bone }) => {
    const red = '#a83a40';
    const navy = '#2f4c7e';
    const gold = '#d6a64e';
    const back = '#5c2530';
    // Perfil: [z, y, desvío lateral]. Yace adelante, se alza atrás y se enrosca hacia delante.
    const profile = [
      [0.7, 0.22, 0],
      [0.5, 0.22, 0.02],
      [0.3, 0.23, 0.03],
      [0.1, 0.25, 0.02],
      [-0.06, 0.33, 0],
      [-0.16, 0.55, -0.03],
      [-0.2, 0.82, -0.05],
      [-0.18, 1.08, -0.04],
      [-0.11, 1.32, -0.01],
      [0.03, 1.52, 0.02],
      [0.21, 1.61, 0.04],
      [0.38, 1.54, 0.05],
      [0.47, 1.36, 0.05],
    ];
    const columns = [-0.44, -0.33, -0.13, 0.13, 0.33, 0.44];
    const last = profile.length - 2;
    ribbon(
      m,
      profile,
      columns,
      0.035,
      (segment, column) => {
        if (column === 0 || column === 4) return gold;
        if (segment === 0 || segment === last) return navy;
        if (column === 2 && (segment === 5 || segment === 6 || segment === 8)) return navy;
        return red;
      },
      back,
    );
    // Medallón central sobre la parte que yace en el suelo.
    m.oval(0.02, 0.26, 0.4, 0.22, 0.02, 0.16, navy);
    m.oval(0.02, 0.275, 0.4, 0.1, 0.02, 0.075, gold);
    for (const x of [-0.37, -0.22, -0.07, 0.07, 0.22, 0.37]) {
      m.rod([x, 0.22, 0.71], [x * 1.04, 0.21, 0.83], 0.026, 0.02, bone, 5);
      m.rod([x + 0.05, 1.36, 0.48], [x * 1.04 + 0.05, 1.22, 0.5], 0.026, 0.02, bone, 5);
    }
  };

  sculptures['shield-guardian'] = (m, { trail, metal, glow }) => {
    const wood = '#8d6544';
    const iron = metal('#5a6570');
    const brass = metal('#c6a25a', 0.6);
    const bond = glow('#7ccbff', 0.92);
    for (const side of sides) {
      const knee = [side * 0.28, 0.6, 0.05];
      const foot = [side * 0.31, 0.28, side * 0.04];
      trail(m, [[side * 0.22, 0.94, -0.05], knee, foot], [0.19, 0.17, 0.17], wood);
      m.oval(knee[0], knee[1], knee[2] + 0.06, 0.15, 0.13, 0.12, iron);
      m.oval(foot[0], 0.26, foot[2] + 0.1, 0.2, 0.1, 0.26, iron);
    }
    m.oval(0, 0.93, -0.06, 0.34, 0.2, 0.26, iron);
    m.form(
      0,
      0.95,
      -0.06,
      [
        [0, 0.32, 0.25],
        [0.26, 0.42, 0.3],
        [0.56, 0.54, 0.36],
        [0.76, 0.48, 0.33],
        [0.86, 0.28, 0.23],
      ],
      wood,
      10,
    );
    m.oval(0, 1.2, -0.04, 0.47, 0.045, 0.34, iron);
    m.oval(0, 1.48, 0.25, 0.25, 0.2, 0.11, brass);
    m.oval(0, 1.48, 0.34, 0.1, 0.1, 0.05, bond);
    // Yelmo de hierro con cresta de bronce, adelantado sobre el pecho.
    m.form(
      0,
      1.7,
      0.14,
      [
        [0, 0.16, 0.15],
        [0.16, 0.19, 0.18],
        [0.3, 0.16, 0.16],
        [0.36, 0.06, 0.06],
      ],
      iron,
      10,
    );
    m.oval(0, 2.0, 0.1, 0.05, 0.08, 0.2, brass);
    m.oval(0, 1.86, 0.31, 0.12, 0.035, 0.03, bond);
    for (const side of sides) {
      const shoulder = [side * 0.55, 1.6, -0.04];
      m.oval(...shoulder, 0.26, 0.22, 0.27, wood);
      m.oval(shoulder[0], 1.62, -0.04, 0.27, 0.05, 0.28, iron);
      const elbow = side > 0 ? [0.72, 1.24, 0.02] : [-0.7, 1.24, 0.1];
      const hand = side > 0 ? [0.68, 0.94, 0.26] : [-0.62, 1.12, 0.38];
      trail(m, [shoulder, elbow, hand], [0.17, 0.15, 0.15], wood);
      m.rod(elbow, hand, 0.15, 0.16, iron, 8);
      m.oval(...hand, 0.16, 0.15, 0.16, iron);
    }
    // Escudo torre en el brazo izquierdo, inclinado hacia atrás para que se vea la cara.
    m.offset(-0.62, 1.1, 0.6, 1, 0, Math.PI / 2 - 0.4);
    m.form(
      0,
      0,
      0,
      [
        [-0.05, 0.29, 0.5],
        [-0.02, 0.32, 0.54],
        [0.03, 0.32, 0.54],
        [0.05, 0.29, 0.5],
      ],
      wood,
      8,
    );
    m.form(
      0,
      0.05,
      0,
      [
        [0, 0.27, 0.46],
        [0.025, 0.25, 0.43],
      ],
      iron,
      8,
    );
    m.form(
      0,
      0.07,
      0,
      [
        [0, 0.1, 0.12],
        [0.03, 0.07, 0.09],
      ],
      bond,
      8,
    );
    m.offset(0, 0, 0);
  };

  sculptures.chuul = (m, { trail, spike, eyes }) => {
    const shell = '#6f7b3b';
    const plates = '#a6a455';
    const under = '#3f4430';
    const feeler = '#c56c8c';
    // Cola segmentada que se arrastra detrás.
    const tail = [
      [0, 0.56, -0.22, 0.27],
      [0, 0.47, -0.42, 0.23],
      [0, 0.39, -0.6, 0.19],
      [0, 0.33, -0.76, 0.15],
    ];
    for (const [x, y, z, r] of tail) {
      m.oval(x, y, z, r, r * 0.6, r * 0.72, shell);
      m.oval(x, y + r * 0.35, z - r * 0.1, r * 0.82, r * 0.3, r * 0.5, plates);
    }
    for (const s of sides) m.membrane([0, 0.32, -0.84], [s * 0.24, 0.27, -1.0], [0, 0.29, -1.04], plates);
    m.oval(0, 0.7, 0, 0.34, 0.24, 0.32, shell);
    m.oval(0, 0.82, -0.04, 0.28, 0.12, 0.26, plates);
    m.oval(0, 0.98, 0.28, 0.27, 0.25, 0.25, shell);
    m.oval(0, 1.12, 0.25, 0.22, 0.1, 0.2, plates);
    m.oval(0, 0.86, 0.4, 0.2, 0.12, 0.16, under);
    eyes(m, 0, 1.12, 0.45, 0.1, 0.04, '#25262a');
    // Tentáculos de la boca colgando hacia delante.
    for (const [x, reach] of [
      [-0.1, 0.18],
      [-0.035, 0.24],
      [0.035, 0.24],
      [0.1, 0.18],
    ])
      trail(
        m,
        [
          [x, 0.9, 0.5],
          [x * 1.5, 0.78, 0.5 + reach * 0.6],
          [x * 1.8, 0.58, 0.5 + reach],
        ],
        [0.04, 0.032, 0.012],
        feeler,
      );
    for (const s of sides) {
      for (const [z, spread] of [
        [0.1, 0.1],
        [-0.14, -0.08],
        [-0.34, -0.22],
      ]) {
        const hip = [s * 0.28, 0.66, z];
        const knee = [s * 0.55, 0.62, z + spread * 0.5];
        const foot = [s * 0.62, 0.21, z + spread];
        trail(m, [hip, knee, foot], [0.07, 0.06, 0.03], under);
        m.oval(...knee, 0.075, 0.07, 0.075, shell);
      }
      // Pinzas enormes alzadas.
      const shoulder = [s * 0.27, 1.0, 0.32];
      const elbow = [s * 0.56, 1.06, 0.3];
      const wrist = [s * 0.58, 1.08, 0.56];
      trail(m, [shoulder, elbow, wrist], [0.12, 0.11, 0.12], shell);
      m.oval(...elbow, 0.12, 0.11, 0.12, plates);
      m.oval(wrist[0], 1.12, 0.78, 0.24, 0.18, 0.3, shell);
      m.oval(wrist[0], 1.22, 0.76, 0.18, 0.07, 0.24, plates);
      spike(m, [wrist[0] + s * 0.04, 1.16, 0.96], [s * 0.6, 1.1, 1.26], 0.12, plates);
      spike(m, [wrist[0] - s * 0.06, 0.98, 0.86], [s * 0.5, 0.94, 1.18], 0.09, shell);
    }
  };

  sculptures['gibbering-mouther'] = (m, { bone, glow }) => {
    const flesh = '#c08474';
    const fold = '#9a5c57';
    const maw = '#3d1c27';
    const iris = glow('#f3dc6a', 0.8);
    m.form(
      0,
      0.19,
      0,
      [
        [0, 0.58, 0.54],
        [0.12, 0.62, 0.58],
        [0.36, 0.52, 0.5, 0.02, 0.02],
        [0.6, 0.38, 0.36, -0.02, 0.03],
        [0.8, 0.2, 0.2, 0.02, 0.02],
        [0.9, 0.05, 0.05, 0.03, 0.03],
      ],
      flesh,
      14,
    );
    for (const [x, y, z, w, h, d] of [
      [-0.34, 0.5, 0.26, 0.27, 0.24, 0.25],
      [0.32, 0.46, 0.24, 0.25, 0.22, 0.24],
      [0.12, 0.82, 0.12, 0.24, 0.2, 0.22],
      [-0.2, 0.42, -0.36, 0.3, 0.22, 0.26],
      [0.3, 0.4, -0.3, 0.24, 0.2, 0.22],
      [-0.12, 0.92, -0.1, 0.2, 0.17, 0.2],
    ])
      m.oval(x, y, z, w, h, d, fold);
    // Lenguas de carne que se derraman sobre la peana.
    for (const [x, z, w, d] of [
      [0.5, 0.42, 0.2, 0.16],
      [-0.58, -0.12, 0.18, 0.22],
      [0.12, -0.62, 0.22, 0.16],
    ])
      m.oval(x, 0.24, z, w, 0.07, d, flesh);
    // Bocas con dientes, apoyadas sobre la pendiente de la masa, y ojos sueltos.
    for (const [x, y, z, r, roll, pitch] of [
      [0.02, 0.7, 0.46, 0.19, 0, -0.75],
      [-0.5, 0.62, 0.12, 0.15, -0.9, -1.3],
      [0.42, 0.6, -0.32, 0.15, 0.8, -2.1],
      [-0.2, 0.55, -0.5, 0.16, -0.5, -2.47],
      [0.15, 0.98, 0.1, 0.12, 0.32, -1.25],
    ]) {
      m.offset(x, y, z, 1, roll, pitch);
      m.oval(0, 0, 0, r * 1.2, r * 0.75, r * 0.35, maw);
      m.oval(0, r * 0.47, r * 0.12, r * 1.0, r * 0.2, r * 0.3, bone);
      m.oval(0, -r * 0.47, r * 0.12, r * 0.85, r * 0.18, r * 0.28, bone);
      m.offset(0, 0, 0);
    }
    for (const [x, y, z, r] of [
      [-0.24, 0.86, 0.32, 0.1],
      [0.4, 0.66, 0.34, 0.09],
      [-0.1, 1.06, 0.02, 0.09],
      [0.56, 0.6, -0.04, 0.085],
      [-0.58, 0.48, -0.16, 0.09],
      [0.1, 0.8, -0.42, 0.095],
    ]) {
      const length = Math.hypot(x, y - 0.3, z);
      const [nx, ny, nz] = [x / length, (y - 0.3) / length, z / length];
      m.oval(x, y, z, r, r, r, iris);
      m.oval(x + nx * r * 0.62, y + ny * r * 0.62, z + nz * r * 0.62, r * 0.5, r * 0.5, r * 0.5, maw);
    }
  };

  sculptures.oni = (m, { trail, spike, metal, bone }) => {
    const skin = '#4f7db3';
    const hair = '#e8e3d4';
    const lacquer = '#94303a';
    const dark = '#3a3346';
    const gold = metal('#d0a24e', 0.6);
    const blade = metal('#c9d5d8');
    for (const side of sides) {
      const z = side < 0 ? 0.12 : -0.08;
      const knee = [side * 0.21, 0.6, z + 0.06];
      const foot = [side * 0.25, 0.26, z];
      trail(m, [[side * 0.15, 0.96, -0.04], knee, foot], [0.14, 0.13, 0.11], dark);
      m.oval(foot[0], 0.24, z + 0.07, 0.11, 0.07, 0.16, skin);
    }
    // Faldón de placas lacadas.
    m.form(
      0,
      0.62,
      -0.03,
      [
        [0, 0.36, 0.3],
        [0.2, 0.31, 0.26],
        [0.38, 0.25, 0.2],
      ],
      lacquer,
      10,
    );
    m.oval(0, 1.0, -0.02, 0.26, 0.05, 0.21, gold);
    m.form(
      0,
      1.02,
      -0.03,
      [
        [0, 0.24, 0.19],
        [0.22, 0.3, 0.21],
        [0.46, 0.38, 0.24],
        [0.58, 0.34, 0.21],
        [0.64, 0.2, 0.15],
      ],
      lacquer,
      10,
    );
    m.oval(0, 1.36, 0.18, 0.2, 0.16, 0.06, skin);
    m.rod([-0.3, 1.58, 0.12], [0.18, 1.06, 0.2], 0.03, 0.03, gold, 6);
    // Cabeza azul con melena blanca, colmillos y dos cuernos.
    m.oval(0, 1.82, 0.07, 0.15, 0.16, 0.15, skin);
    m.form(
      0,
      1.62,
      -0.03,
      [
        [0, 0.17, 0.12, 0, -0.08],
        [0.2, 0.22, 0.18, 0, -0.04],
        [0.32, 0.2, 0.17, 0, -0.03],
        [0.4, 0.12, 0.12, 0, 0],
      ],
      hair,
      10,
    );
    m.oval(0, 1.75, 0.2, 0.1, 0.05, 0.05, dark);
    for (const [x, y, z] of [
      [-0.26, 1.78, -0.24],
      [0, 1.92, -0.3],
      [0.26, 1.78, -0.24],
      [-0.14, 1.6, -0.3],
      [0.14, 1.6, -0.3],
    ])
      spike(m, [x * 0.5, y, -0.08], [x, y + 0.04, z], 0.08, hair);
    for (const s of sides) {
      spike(m, [s * 0.06, 1.74, 0.21], [s * 0.08, 1.85, 0.25], 0.03, bone);
      trail(
        m,
        [
          [s * 0.08, 1.94, 0.12],
          [s * 0.16, 2.1, 0.1],
          [s * 0.14, 2.24, 0.0],
        ],
        [0.065, 0.045, 0.006],
        dark,
      );
      m.oval(s * 0.07, 1.86, 0.2, 0.035, 0.025, 0.02, '#f2c94c');
      const shoulder = [s * 0.36, 1.55, -0.01];
      m.oval(...shoulder, 0.17, 0.12, 0.17, lacquer);
      m.oval(shoulder[0], 1.6, -0.01, 0.16, 0.035, 0.16, gold);
      const elbow = s > 0 ? [0.47, 1.26, 0.08] : [-0.32, 1.3, 0.24];
      const hand = s > 0 ? [0.38, 1.12, 0.34] : [0.16, 1.5, 0.38];
      trail(m, [shoulder, elbow, hand], [0.1, 0.085, 0.08], skin);
      m.oval(...hand, 0.08, 0.085, 0.08, skin);
    }
    // Guja sujeta con las dos manos, alzada en diagonal.
    const butt = [0.596, 0.64, 0.292];
    const socket = [-0.16, 2.32, 0.46];
    m.rod(butt, socket, 0.035, 0.035, dark, 6);
    m.oval(...socket, 0.05, 0.05, 0.05, gold);
    const edge = [
      [-0.2, 2.4, 0.47],
      [-0.38, 2.74, 0.5],
      [-0.2, 2.66, 0.49],
      [-0.1, 2.44, 0.47],
    ];
    for (const side of sides)
      for (let i = 1; i < edge.length; i++)
        m.membrane(
          [socket[0], socket[1], socket[2] + side * 0.02],
          [edge[i - 1][0], edge[i - 1][1], edge[i - 1][2] + side * 0.02],
          [edge[i][0], edge[i][1], edge[i][2] + side * 0.02],
          blade,
        );
    m.rod(socket, [-0.38, 2.74, 0.5], 0.03, 0.006, blade, 6);
  };
})(globalThis);
