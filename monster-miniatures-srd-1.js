/* Esculturas de los demonios del SRD. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const between = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t);

  function batWing(m, side, joint, wrist, tips, rib, skin) {
    const mirror = ([x, y, z]) => [side * x, y, z];
    const shoulder = mirror(joint);
    const knuckle = mirror(wrist);
    const fingers = tips.map(mirror);
    m.membrane(shoulder, knuckle, fingers.at(-1), skin);
    m.rod(shoulder, knuckle, 0.075, 0.045, rib, 7);
    for (let i = 1; i < fingers.length; i++) {
      const a = fingers[i - 1];
      const b = fingers[i];
      const scallop = a.map((value, axis) => (value + b[axis]) * 0.35 + knuckle[axis] * 0.3);
      m.membrane(knuckle, a, scallop, skin);
      m.membrane(knuckle, scallop, b, skin);
      m.rod(knuckle, a, 0.036, 0.006, rib, 6);
    }
  }

  // Ala de plumas: cada pluma es una lámina con cresta, visible por las dos caras.
  function featherWing(m, side, joint, wrist, tips, width, cover, shades) {
    const mirror = ([x, y, z]) => [side * x, y, z];
    const shoulder = mirror(joint);
    const knuckle = mirror(wrist);
    m.rod(shoulder, knuckle, width * 1.1, width * 0.55, cover, 9);
    for (const [i, raw] of tips.entries()) {
      const from = between(knuckle, shoulder, (i / tips.length) * 0.85);
      const tip = mirror(raw);
      const dx = tip[0] - from[0];
      const dz = tip[2] - from[2];
      const span = Math.hypot(dx, dz) || 1;
      const [x, y, z] = between(from, tip, 0.43);
      const a = [x - (width * dz) / span, y, z + (width * dx) / span];
      const b = [x + (width * dz) / span, y, z - (width * dx) / span];
      const ridge = [x, y + width * 0.39, z];
      const shade = shades[i % shades.length];
      m.membrane(from, a, ridge, cover);
      m.membrane(from, ridge, b, cover);
      m.membrane(tip, ridge, a, shade);
      m.membrane(tip, b, ridge, shade);
    }
  }

  function talons(m, spike, [x, y, z], count, spread, length, r, color) {
    for (let i = 0; i < count; i++) {
      const dx = (i - (count - 1) / 2) * spread;
      spike(m, [x + dx, y - 0.02, z + 0.03], [x + dx * 1.4, y - length * 0.55, z + length], r, color);
    }
  }

  sculptures.balor = (m, { trail, spike, eyes, glow, metal }) => {
    const hide = '#47222a';
    const muscle = '#93413a';
    const horn = '#2e2529';
    const wing = '#6e2c33';
    const flame = glow('#ff8a34', 0.62);
    const blaze = glow('#ffd062', 0.7);
    const lightning = glow('#c8e8ff', 0.6);
    const guard = metal('#4a4652');
    m.oval(0, 1.06, -0.12, 0.37, 0.3, 0.27, hide);
    m.form(
      0,
      1.1,
      -0.06,
      [
        [0, 0.33, 0.24],
        [0.35, 0.42, 0.28],
        [0.75, 0.6, 0.32],
        [0.97, 0.45, 0.26],
      ],
      hide,
      10,
    );
    m.oval(0, 1.76, 0.15, 0.44, 0.27, 0.18, muscle);
    m.oval(0, 1.33, 0.13, 0.27, 0.22, 0.15, muscle);
    m.rod([0, 1.98, -0.02], [0, 2.2, 0.1], 0.18, 0.15, hide);
    m.oval(0, 2.32, 0.16, 0.22, 0.24, 0.22, hide);
    m.oval(0, 2.24, 0.34, 0.16, 0.12, 0.13, muscle);
    m.oval(0, 2.19, 0.43, 0.11, 0.035, 0.06, '#2a1a1d');
    eyes(m, 0, 2.37, 0.36, 0.09, 0.046, blaze);
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.14, 2.45, 0.12],
          [s * 0.34, 2.58, -0.02],
          [s * 0.5, 2.77, 0.02],
          [s * 0.52, 2.95, 0.17],
        ],
        [0.09, 0.072, 0.046, 0.005],
        horn,
      );
      const z = s < 0 ? 0.2 : -0.16;
      const knee = [s * 0.4, 0.68, z + 0.12];
      const foot = [s * 0.46, 0.28, z];
      trail(m, [[s * 0.24, 1.06, -0.1], knee, foot], [0.21, 0.17, 0.12], hide);
      m.oval(...knee, 0.15, 0.13, 0.14, muscle);
      m.oval(foot[0], 0.24, z + 0.08, 0.15, 0.08, 0.2, horn);
      const shoulder = [s * 0.56, 1.92, -0.02];
      const elbow = s > 0 ? [0.84, 1.72, 0.14] : [-0.8, 1.48, 0.1];
      const hand = s > 0 ? [0.8, 2.08, 0.48] : [-0.64, 1.2, 0.5];
      trail(m, [shoulder, elbow, hand], [0.2, 0.16, 0.12], hide);
      m.oval(...shoulder, 0.26, 0.22, 0.23, muscle);
      m.oval(...hand, 0.13, 0.13, 0.13, muscle);
      batWing(
        m,
        s,
        [0.26, 1.95, -0.26],
        [0.98, 2.78, -0.56],
        [
          [1.78, 2.98, -0.82],
          [1.88, 2.14, -1.0],
          [1.46, 1.38, -0.96],
          [0.8, 1.32, -0.7],
        ],
        hide,
        wing,
      );
      // Llamas sobre hombros y espalda: el aura de fuego del balor.
      spike(m, [s * 0.42, 1.98, -0.22], [s * 0.56, 2.5, -0.4], 0.13, flame);
      spike(m, [s * 0.2, 2.02, -0.28], [s * 0.26, 2.62, -0.5], 0.11, flame);
      spike(m, [s * 0.36, 2.0, -0.2], [s * 0.42, 2.3, -0.34], 0.07, blaze);
    }

    // Espada de relámpago en zigzag y látigo de fuego.
    const base = [0.82, 2.3, 0.54];
    const tip = [1.08, 3.55, 0.84];
    const bolt = [base, between(base, tip, 0.34), between(base, tip, 0.67), tip];
    bolt[1][0] += 0.09;
    bolt[2][0] -= 0.09;
    trail(m, bolt, [0.1, 0.09, 0.07, 0.005], lightning);
    m.rod([0.64, 2.25, 0.5], [0.98, 2.3, 0.58], 0.055, 0.055, guard, 7);
    m.rod([0.78, 1.9, 0.43], [0.82, 2.3, 0.54], 0.05, 0.05, guard, 7);
    trail(
      m,
      [
        [-0.64, 1.2, 0.5],
        [-0.86, 0.82, 0.76],
        [-1.08, 0.42, 0.62],
        [-1.18, 0.26, 0.22],
        [-0.98, 0.23, -0.1],
        [-1.22, 0.3, -0.38],
      ],
      [0.07, 0.065, 0.06, 0.05, 0.04, 0.015],
      flame,
    );
  };

  sculptures.glabrezu = (m, { trail, spike, eyes, glow, bone, dark }) => {
    const hide = '#a5553a';
    const belly = '#c98a62';
    const chitin = '#4c3244';
    const ridge = '#6f4a5e';
    m.oval(0, 0.98, -0.08, 0.31, 0.26, 0.24, hide);
    m.form(
      0,
      1.02,
      -0.06,
      [
        [0, 0.28, 0.21],
        [0.3, 0.34, 0.25],
        [0.62, 0.48, 0.3],
        [0.8, 0.36, 0.22],
      ],
      hide,
      10,
    );
    m.oval(0, 1.3, 0.14, 0.25, 0.26, 0.14, belly);
    m.rod([0, 1.76, 0], [0, 1.92, 0.14], 0.15, 0.13, hide);
    m.oval(0, 1.98, 0.2, 0.2, 0.18, 0.19, hide);
    m.oval(0, 1.9, 0.38, 0.14, 0.1, 0.16, belly);
    m.oval(0, 1.95, 0.53, 0.055, 0.045, 0.04, dark);
    m.oval(0, 1.84, 0.44, 0.11, 0.035, 0.09, dark);
    eyes(m, 0, 2.03, 0.36, 0.09, 0.042, glow('#ffc94e'));
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.1, 2.1, 0.16],
          [s * 0.23, 2.33, 0.08],
          [s * 0.21, 2.54, -0.06],
        ],
        [0.075, 0.052, 0.005],
        bone,
      );
      spike(m, [s * 0.15, 2.04, 0.12], [s * 0.33, 2.12, 0.0], 0.05, bone);
      spike(m, [s * 0.06, 1.85, 0.5], [s * 0.07, 1.77, 0.52], 0.03, bone);
      const z = s < 0 ? 0.18 : -0.14;
      const knee = [s * 0.33, 0.62, z + 0.12];
      const ankle = [s * 0.36, 0.27, z];
      trail(m, [[s * 0.2, 0.98, -0.08], knee, ankle], [0.17, 0.13, 0.1], hide);
      m.oval(ankle[0], 0.24, z + 0.07, 0.12, 0.07, 0.17, chitin);
      talons(m, spike, [ankle[0], 0.24, z + 0.2], 3, 0.07, 0.1, 0.035, bone);

      // Brazos superiores con pinzas: el derecho en alto, el izquierdo al frente.
      const shoulder = [s * 0.48, 1.72, -0.05];
      const elbow = [s * 0.82, s > 0 ? 1.66 : 1.34, 0.1];
      const wrist = s > 0 ? [0.8, 2.02, 0.42] : [-0.86, 1.36, 0.46];
      trail(m, [shoulder, elbow], [0.17, 0.14], hide);
      m.oval(...shoulder, 0.21, 0.18, 0.2, hide);
      m.rod(elbow, wrist, 0.14, 0.15, chitin);
      m.oval(...wrist, 0.16, 0.17, 0.17, ridge);
      const [wx, wy, wz] = wrist;
      trail(
        m,
        [
          [wx, wy + 0.1, wz + 0.08],
          [wx + s * 0.05, wy + 0.38, wz + 0.34],
          [wx - s * 0.03, wy + 0.24, wz + 0.62],
        ],
        [0.13, 0.085, 0.012],
        chitin,
      );
      trail(
        m,
        [
          [wx, wy - 0.08, wz + 0.1],
          [wx + s * 0.07, wy - 0.26, wz + 0.34],
          [wx - s * 0.02, wy - 0.1, wz + 0.58],
        ],
        [0.11, 0.075, 0.012],
        ridge,
      );

      // Brazos inferiores pequeños, cruzados delante del vientre.
      const hand = [s * 0.18, 1.18, 0.44];
      trail(m, [[s * 0.27, 1.5, 0.14], [s * 0.38, 1.26, 0.28], hand], [0.08, 0.065, 0.055], hide);
      m.oval(...hand, 0.065, 0.07, 0.07, belly);
    }
  };

  sculptures.hezrou = (m, { trail, spike, eyes, glow, bone }) => {
    const hide = '#8a6a45';
    const belly = '#c6b27c';
    const bumps = '#634a33';
    const spines = '#3f3428';
    const mouth = '#4a2a2c';
    m.oval(0, 1.02, -0.06, 0.52, 0.47, 0.44, hide);
    m.oval(0, 0.96, 0.2, 0.41, 0.38, 0.26, belly);
    m.oval(0, 1.44, -0.1, 0.5, 0.3, 0.37, hide);
    // Cabeza de sapo sin cuello: ancha, chata y con la boca de lado a lado.
    m.oval(0, 1.6, 0.27, 0.35, 0.2, 0.27, hide);
    m.oval(0, 1.47, 0.36, 0.32, 0.1, 0.24, belly);
    m.oval(0, 1.53, 0.46, 0.3, 0.035, 0.15, mouth);
    for (const s of [-1, 1]) m.oval(s * 0.19, 1.76, 0.3, 0.1, 0.09, 0.1, hide);
    eyes(m, 0, 1.79, 0.37, 0.19, 0.05, glow('#f4dc54'));
    for (const [x, y, z, dx, dy, dz] of [
      [0, 1.68, -0.18, 0, 0.3, -0.04],
      [0, 1.62, -0.34, 0, 0.3, -0.1],
      [0, 1.46, -0.44, 0, 0.28, -0.14],
      [0, 1.26, -0.5, 0, 0.24, -0.16],
      [-0.3, 1.6, -0.22, -0.06, 0.24, -0.06],
      [0.3, 1.6, -0.22, 0.06, 0.24, -0.06],
      [-0.36, 1.4, -0.36, -0.08, 0.22, -0.1],
      [0.36, 1.4, -0.36, 0.08, 0.22, -0.1],
    ])
      spike(m, [x, y, z], [x + dx, y + dy, z + dz], 0.09, spines);
    for (const s of [-1, 1]) {
      const z = s < 0 ? 0.16 : -0.04;
      const knee = [s * 0.54, 0.62, z + 0.16];
      const foot = [s * 0.46, 0.26, z];
      trail(m, [[s * 0.32, 0.82, -0.08], knee, foot], [0.21, 0.17, 0.12], hide);
      m.oval(foot[0], 0.23, z + 0.12, 0.18, 0.06, 0.22, bumps);
      talons(m, spike, [foot[0], 0.24, z + 0.3], 3, 0.09, 0.09, 0.04, bone);
      const shoulder = [s * 0.52, 1.45, 0];
      const elbow = [s * 0.78, 1.12, 0.12];
      const hand = s > 0 ? [0.74, 1.36, 0.54] : [-0.62, 0.68, 0.44];
      trail(m, [shoulder, elbow, hand], [0.15, 0.12, 0.1], hide);
      m.oval(...shoulder, 0.17, 0.15, 0.16, bumps);
      m.oval(...hand, 0.11, 0.1, 0.11, belly);
      talons(m, spike, [hand[0], hand[1], hand[2] + 0.06], 3, 0.06, 0.13, 0.035, bone);
    }
  };

  sculptures.marilith = (m, { trail, eyes, glow, metal }) => {
    const scales = '#3c6e5e';
    const shade = '#2c4f46';
    const belly = '#c9a96a';
    const skin = '#b7866a';
    const hair = '#2b2230';
    const gold = metal('#d4aa55', 0.6);
    const steel = metal('#c7d2d2');
    const coil = [
      [-0.32, 0.46, 0.44],
      [-0.66, 0.42, 0.24],
      [-0.76, 0.37, -0.2],
      [-0.46, 0.33, -0.58],
      [0.06, 0.3, -0.7],
      [0.54, 0.28, -0.5],
      [0.78, 0.26, -0.06],
      [0.68, 0.25, 0.36],
      [0.92, 0.27, 0.62],
      [1.1, 0.36, 0.56],
    ];
    const radii = [0.24, 0.235, 0.225, 0.21, 0.19, 0.17, 0.14, 0.1, 0.06, 0.008];
    trail(m, coil, radii, scales);
    for (const [i, [x, y, z]] of coil.slice(1, -2).entries()) {
      const r = radii[i + 1];
      m.oval(x, y, z, r, r, r, scales);
      const next = coil[i + 2];
      m.rod(
        [x, y + r * 0.9, z],
        [next[0], next[1] + radii[i + 2] * 0.86, next[2]],
        r * 0.42,
        radii[i + 2] * 0.4,
        shade,
      );
    }
    const rise = [
      [-0.32, 0.46, 0.44],
      [-0.12, 0.62, 0.3],
      [0, 0.86, 0.08],
      [0, 1.1, 0],
    ];
    trail(m, rise, [0.24, 0.23, 0.22, 0.2], scales);
    trail(
      m,
      rise.slice(1).map(([x, y, z]) => [x, y - 0.03, z + 0.13]),
      [0.13, 0.13, 0.11],
      belly,
    );
    m.form(
      0,
      1.05,
      0,
      [
        [0, 0.21, 0.16],
        [0.25, 0.18, 0.14],
        [0.55, 0.27, 0.17],
        [0.7, 0.2, 0.13],
      ],
      skin,
      10,
    );
    m.oval(0, 1.08, 0.01, 0.23, 0.1, 0.18, scales);
    m.oval(0, 1.5, 0.08, 0.25, 0.08, 0.18, gold);
    m.rod([0, 1.72, 0], [0, 1.84, 0.04], 0.07, 0.065, skin);
    m.oval(0, 1.95, 0.06, 0.13, 0.16, 0.13, skin);
    m.oval(0, 2.02, -0.02, 0.15, 0.12, 0.14, hair);
    trail(
      m,
      [
        [0, 1.96, -0.08],
        [0.02, 1.64, -0.2],
        [0.06, 1.32, -0.22],
      ],
      [0.13, 0.11, 0.04],
      hair,
    );
    eyes(m, 0, 1.96, 0.17, 0.05, 0.03, glow('#ffe27a'));
    m.oval(0, 2.1, 0.05, 0.12, 0.035, 0.11, gold);

    // Seis brazos en abanico, cada uno con su espada.
    for (const s of [-1, 1]) {
      for (const [shoulder, elbow, hand, point] of [
        [
          [0.2, 1.68, 0],
          [0.48, 1.86, 0],
          [0.6, 2.1, 0.2],
          [0.84, 2.64, 0.26],
        ],
        [
          [0.24, 1.52, 0.02],
          [0.52, 1.48, 0.12],
          [0.74, 1.58, 0.32],
          [1.28, 1.76, 0.46],
        ],
        [
          [0.2, 1.36, 0.04],
          [0.42, 1.18, 0.16],
          [0.58, 1.04, 0.4],
          [0.92, 0.74, 0.8],
        ],
      ]) {
        const [a, b, c, d] = [shoulder, elbow, hand, point].map(([x, y, z]) => [s * x, y, z]);
        trail(m, [a, b, c], [0.07, 0.058, 0.05], skin);
        m.oval(...c, 0.055, 0.06, 0.055, skin);
        const hilt = between(c, d, 0.14);
        const across = [d[2] - c[2], 0, -(d[0] - c[0])];
        const norm = Math.hypot(...across) || 1;
        const half = across.map(n => (n / norm) * 0.1);
        m.rod(
          hilt.map((n, i) => n - half[i]),
          hilt.map((n, i) => n + half[i]),
          0.03,
          0.03,
          gold,
          6,
        );
        m.rod(hilt, d, 0.045, 0.006, steel, 5);
      }
    }
  };

  sculptures.nalfeshnee = (m, { trail, spike, eyes, glow, bone, dark }) => {
    const hide = '#8b6a58';
    const belly = '#b8917a';
    const fur = '#4a3a3c';
    const cover = '#6c6f8e';
    m.oval(0, 1.2, -0.06, 0.56, 0.55, 0.48, hide);
    m.oval(0, 1.06, 0.2, 0.47, 0.43, 0.33, belly);
    m.oval(0, 1.68, -0.12, 0.5, 0.28, 0.34, fur);
    // Cabeza de jabalí, baja y adelantada, con colmillos.
    m.oval(0, 1.76, 0.3, 0.23, 0.21, 0.22, hide);
    m.rod([0, 1.72, 0.42], [0, 1.66, 0.64], 0.14, 0.115, hide);
    m.oval(0, 1.66, 0.66, 0.11, 0.1, 0.045, belly);
    m.oval(0, 1.92, 0.2, 0.12, 0.12, 0.22, fur);
    eyes(m, 0, 1.84, 0.45, 0.11, 0.042, glow('#ffb54a'));
    for (const s of [-1, 1]) {
      spike(m, [s * 0.1, 1.6, 0.55], [s * 0.2, 1.8, 0.62], 0.05, bone);
      spike(m, [s * 0.18, 1.88, 0.26], [s * 0.3, 2.04, 0.18], 0.07, fur);
      const z = s < 0 ? 0.14 : -0.08;
      const knee = [s * 0.42, 0.6, z + 0.1];
      const hoof = [s * 0.42, 0.28, z];
      trail(m, [[s * 0.32, 0.92, -0.1], knee, hoof], [0.21, 0.17, 0.13], hide);
      m.oval(hoof[0], 0.24, z + 0.05, 0.14, 0.08, 0.17, dark);
      const shoulder = [s * 0.6, 1.62, -0.05];
      const elbow = [s * 0.86, 1.16, 0.1];
      const hand = s > 0 ? [0.82, 1.62, 0.56] : [-0.72, 0.62, 0.42];
      trail(m, [shoulder, elbow, hand], [0.18, 0.15, 0.12], hide);
      m.oval(...shoulder, 0.2, 0.18, 0.19, fur);
      m.oval(...hand, 0.14, 0.13, 0.14, belly);
      talons(m, spike, [hand[0], hand[1], hand[2] + 0.08], 3, 0.07, 0.12, 0.04, bone);
      // Alitas de plumas, demasiado chicas para ese cuerpo.
      featherWing(
        m,
        s,
        [0.24, 1.82, -0.34],
        [0.56, 2.16, -0.5],
        [
          [0.84, 2.26, -0.56],
          [0.86, 2.02, -0.66],
          [0.74, 1.82, -0.66],
          [0.52, 1.76, -0.56],
        ],
        0.13,
        cover,
        ['#8e8fae', '#55587a'],
      );
    }
  };

  sculptures.vrock = (m, { trail, spike, eyes, glow, bone, dark }) => {
    const feathers = '#5f5a54';
    const skin = '#8d7470';
    const neck = '#a7584f';
    const ruff = '#c2b9a5';
    for (const s of [-1, 1]) {
      const z = s < 0 ? 0.12 : -0.1;
      const hip = [s * 0.2, 1.05, -0.1];
      const knee = [s * 0.3, 0.78, z + 0.18];
      const ankle = [s * 0.28, 0.5, z - 0.1];
      const foot = [s * 0.3, 0.26, z + 0.06];
      m.oval(s * 0.21, 0.98, -0.06, 0.17, 0.17, 0.17, feathers);
      trail(m, [hip, knee, ankle, foot], [0.13, 0.09, 0.07, 0.065], skin);
      talons(m, spike, [foot[0], 0.25, foot[2] + 0.04], 3, 0.07, 0.15, 0.04, dark);
      spike(m, [foot[0], 0.27, foot[2] - 0.02], [foot[0], 0.22, foot[2] - 0.14], 0.035, dark);
    }
    m.form(
      0,
      1.0,
      -0.06,
      [
        [0, 0.22, 0.18],
        [0.3, 0.26, 0.2],
        [0.6, 0.34, 0.24],
        [0.76, 0.26, 0.18],
      ],
      feathers,
      10,
    );
    m.oval(0, 1.72, 0, 0.32, 0.12, 0.27, ruff);
    // Cuello pelado de buitre, curvado hacia adelante, y pico ganchudo.
    trail(
      m,
      [
        [0, 1.74, 0.04],
        [0, 1.95, 0.18],
        [0, 2.05, 0.36],
      ],
      [0.1, 0.085, 0.08],
      neck,
    );
    m.oval(0, 2.08, 0.4, 0.12, 0.12, 0.14, neck);
    trail(
      m,
      [
        [0, 2.08, 0.5],
        [0, 2.05, 0.68],
        [0, 1.95, 0.75],
      ],
      [0.07, 0.048, 0.006],
      bone,
    );
    eyes(m, 0, 2.13, 0.46, 0.08, 0.036, glow('#ff6a44'));
    for (const s of [-1, 1]) {
      const shoulder = [s * 0.3, 1.64, 0];
      const elbow = [s * 0.52, 1.36, 0.1];
      const hand = s > 0 ? [0.5, 1.5, 0.48] : [-0.44, 1.16, 0.44];
      trail(m, [shoulder, elbow, hand], [0.085, 0.065, 0.055], skin);
      m.oval(...hand, 0.06, 0.065, 0.065, skin);
      talons(m, spike, [hand[0], hand[1], hand[2] + 0.04], 3, 0.04, 0.13, 0.03, dark);
      featherWing(
        m,
        s,
        [0.18, 1.62, -0.22],
        [0.82, 2.3, -0.42],
        [
          [1.38, 2.36, -0.56],
          [1.46, 2.02, -0.7],
          [1.36, 1.64, -0.82],
          [1.14, 1.32, -0.8],
          [0.86, 1.12, -0.72],
          [0.58, 1.08, -0.58],
          [0.34, 1.16, -0.42],
        ],
        0.13,
        feathers,
        ['#47423f', '#6d6660', '#3a3633'],
      );
    }
  };

  sculptures.dretch = (m, { trail, spike, eyes, glow, bone }) => {
    const skin = '#b9877c';
    const belly = '#dcb09a';
    const shade = '#7e5458';
    const mouth = '#3a2629';
    m.oval(0, 0.93, 0.04, 0.34, 0.36, 0.33, skin);
    m.oval(0, 0.86, 0.22, 0.3, 0.3, 0.2, belly);
    m.oval(0, 1.26, -0.03, 0.29, 0.18, 0.23, skin);
    m.oval(0, 1.37, 0.26, 0.23, 0.21, 0.21, skin);
    m.oval(0, 1.25, 0.36, 0.19, 0.08, 0.14, shade);
    m.oval(0, 1.29, 0.43, 0.15, 0.05, 0.08, mouth);
    eyes(m, 0, 1.45, 0.41, 0.09, 0.046, glow('#e2ee62'));
    for (const s of [-1, 1]) {
      spike(m, [s * 0.18, 1.42, 0.22], [s * 0.38, 1.52, 0.12], 0.07, skin);
      spike(m, [s * 0.05, 1.24, 0.47], [s * 0.06, 1.18, 0.48], 0.03, bone);
      const z = s < 0 ? 0.1 : -0.06;
      const knee = [s * 0.27, 0.52, z + 0.12];
      const foot = [s * 0.25, 0.26, z];
      trail(m, [[s * 0.17, 0.76, -0.04], knee, foot], [0.1, 0.08, 0.065], skin);
      m.oval(foot[0], 0.24, z + 0.06, 0.08, 0.06, 0.13, shade);
      const shoulder = [s * 0.28, 1.26, 0];
      const elbow = [s * 0.44, 0.98, 0.12];
      const hand = s > 0 ? [0.42, 1.2, 0.44] : [-0.36, 0.76, 0.38];
      trail(m, [shoulder, elbow, hand], [0.085, 0.068, 0.06], skin);
      m.oval(...hand, 0.075, 0.08, 0.08, belly);
      talons(m, spike, [hand[0], hand[1], hand[2] + 0.05], 3, 0.04, 0.11, 0.03, bone);
    }
  };

  sculptures.quasit = (m, { trail, spike, eyes, glow }) => {
    const skin = '#5f8f4e';
    const belly = '#a3bb6c';
    const horn = '#2f3a2c';
    m.oval(0, 0.48, -0.05, 0.16, 0.14, 0.15, skin);
    m.oval(0, 0.68, 0.06, 0.17, 0.17, 0.15, skin);
    m.oval(0, 0.62, 0.15, 0.13, 0.12, 0.09, belly);
    m.oval(0, 0.9, 0.2, 0.21, 0.18, 0.18, skin);
    m.oval(0, 0.83, 0.3, 0.12, 0.06, 0.09, belly);
    m.oval(0, 0.85, 0.36, 0.09, 0.025, 0.04, horn);
    eyes(m, 0, 0.93, 0.33, 0.075, 0.04, glow('#ff5a36'));
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.08, 1.02, 0.2],
          [s * 0.13, 1.13, 0.15],
          [s * 0.12, 1.23, 0.05],
        ],
        [0.048, 0.032, 0.004],
        horn,
      );
      spike(m, [s * 0.15, 0.93, 0.15], [s * 0.37, 1.0, 0.04], 0.06, skin);
      const knee = [s * 0.22, 0.44, 0.16];
      const foot = [s * 0.17, 0.23, 0];
      trail(m, [[s * 0.11, 0.48, -0.05], knee, foot], [0.075, 0.062, 0.05], skin);
      m.oval(foot[0], 0.22, 0.05, 0.06, 0.04, 0.1, belly);
      const shoulder = [s * 0.15, 0.76, 0.05];
      const elbow = [s * 0.28, 0.6, 0.15];
      const hand = s > 0 ? [0.3, 0.86, 0.34] : [-0.22, 0.38, 0.32];
      trail(m, [shoulder, elbow, hand], [0.062, 0.05, 0.046], skin);
      m.oval(...hand, 0.05, 0.05, 0.05, belly);
      talons(m, spike, [hand[0], hand[1], hand[2] + 0.03], 3, 0.03, 0.09, 0.024, horn);
    }
    const tail = [
      [0, 0.45, -0.15],
      [-0.2, 0.28, -0.36],
      [-0.44, 0.26, -0.36],
      [-0.6, 0.3, -0.18],
    ];
    trail(m, tail, [0.065, 0.055, 0.045, 0.035], skin);
    spike(m, [-0.6, 0.3, -0.18], [-0.66, 0.42, 0.04], 0.075, horn);
  };
})(globalThis);
