/* Esculturas del Manual de Monstruos: demonios (lote 1). */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];
  const mirror = ([x, y, z], side) => [side * x, y, z];

  function batWing(m, side, joint, wrist, tips, rib, skin) {
    const shoulder = mirror(joint, side);
    const knuckle = mirror(wrist, side);
    const fingers = tips.map(tip => mirror(tip, side));
    m.membrane(shoulder, knuckle, fingers.at(-1), skin);
    m.rod(shoulder, knuckle, 0.055, 0.035, rib, 7);
    for (let i = 1; i < fingers.length; i++) {
      const a = fingers[i - 1];
      const b = fingers[i];
      const scallop = a.map((value, axis) => (value + b[axis]) * 0.35 + knuckle[axis] * 0.3);
      m.membrane(knuckle, a, scallop, skin);
      m.membrane(knuckle, scallop, b, skin);
      m.rod(knuckle, a, 0.03, 0.006, rib, 6);
    }
  }

  function insectWing(m, side, rootPt, midPt, tipPt, rearPt, rib, skin) {
    const a = mirror(rootPt, side);
    const b = mirror(midPt, side);
    const c = mirror(tipPt, side);
    const d = mirror(rearPt, side);
    m.membrane(a, b, c, skin);
    m.membrane(a, c, d, skin);
    m.rod(a, b, 0.04, 0.025, rib, 6);
    m.rod(b, c, 0.025, 0.008, rib, 6);
    m.rod(a, c, 0.022, 0.006, rib, 5);
  }

  function claws(m, spike, [x, y, z], count, spread, length, r, color) {
    for (let i = 0; i < count; i++) {
      const dx = (i - (count - 1) / 2) * spread;
      spike(m, [x + dx, y - 0.02, z + 0.03], [x + dx * 1.35, y - length * 0.55, z + length], r, color);
    }
  }

  sculptures.barlgura = (m, { trail, spike, eyes, glow, bone }) => {
    const fur = '#a64424';
    const skin = '#5c2d2c';
    const belly = '#c98e62';
    const horn = '#2d2025';
    const amber = glow('#ffbf44', 0.85);

    // Cuerpo encorvado de orangután demoníaco, con hombros enormes y vientre claro.
    m.oval(0, 0.84, -0.18, 0.36, 0.26, 0.3, skin);
    m.oval(0, 1.24, -0.02, 0.48, 0.36, 0.36, fur);
    m.oval(0, 1.12, 0.18, 0.34, 0.28, 0.22, belly);
    m.oval(0, 1.54, -0.06, 0.54, 0.3, 0.36, fur);
    m.oval(0, 1.46, 0.22, 0.38, 0.24, 0.18, skin);

    // Cabeza baja y adelantada, mandíbula prominente con grandes colmillos inferiores.
    m.oval(0, 1.58, 0.36, 0.24, 0.22, 0.24, skin);
    m.oval(0, 1.78, 0.28, 0.24, 0.15, 0.24, fur);
    m.oval(0, 1.69, 0.48, 0.2, 0.055, 0.1, fur);
    m.oval(0, 1.44, 0.52, 0.19, 0.1, 0.17, belly);
    m.oval(0, 1.49, 0.58, 0.14, 0.04, 0.08, horn);
    eyes(m, 0, 1.6, 0.59, 0.095, 0.048, amber);

    for (const s of sides) {
      // Colmillos curvos hacia arriba desde la mandíbula inferior.
      trail(
        m,
        [
          [s * 0.11, 1.45, 0.64],
          [s * 0.14, 1.56, 0.72],
          [s * 0.12, 1.68, 0.68],
        ],
        [0.045, 0.032, 0.006],
        bone,
      );
      // Cuernos cortos curvados hacia atrás.
      trail(
        m,
        [
          [s * 0.14, 1.72, 0.32],
          [s * 0.28, 1.88, 0.16],
          [s * 0.26, 2.02, 0.02],
        ],
        [0.065, 0.045, 0.006],
        horn,
      );
      // Mechones de pelaje hirsuto en hombros y espalda.
      spike(m, [s * 0.34, 1.74, -0.06], [s * 0.48, 1.94, -0.22], 0.11, fur);
      spike(m, [s * 0.2, 1.72, -0.22], [s * 0.26, 1.9, -0.4], 0.095, fur);

      // Piernas cortas y zambas con pies prensiles.
      const z = s < 0 ? 0.12 : -0.16;
      const knee = [s * 0.44, 0.46, z + 0.08];
      const foot = [s * 0.4, 0.25, z];
      trail(m, [[s * 0.28, 0.72, -0.18], knee, foot], [0.2, 0.16, 0.13], fur);
      m.oval(foot[0], 0.24, z + 0.08, 0.15, 0.07, 0.19, skin);
      claws(m, spike, [foot[0], 0.24, z + 0.22], 3, 0.08, 0.11, 0.036, bone);
    }

    // Brazo derecho alzado para aplastar; brazo izquierdo largo apoyado en los nudillos.
    const rShoulder = [0.52, 1.54, 0.04];
    const rElbow = [0.78, 1.76, 0.18];
    const rHand = [0.76, 2.04, 0.44];
    trail(m, [rShoulder, rElbow], [0.2, 0.16], fur);
    m.rod(rElbow, rHand, 0.16, 0.14, skin);
    m.oval(...rShoulder, 0.24, 0.2, 0.22, fur);
    m.oval(...rHand, 0.17, 0.16, 0.17, skin);
    claws(m, spike, [rHand[0], rHand[1] - 0.04, rHand[2] + 0.12], 3, 0.08, 0.13, 0.04, bone);

    const lShoulder = [-0.52, 1.52, 0.04];
    const lElbow = [-0.68, 0.96, 0.22];
    const lHand = [-0.56, 0.3, 0.46];
    trail(m, [lShoulder, lElbow], [0.2, 0.16], fur);
    m.rod(lElbow, lHand, 0.16, 0.14, skin);
    m.oval(...lShoulder, 0.24, 0.2, 0.22, fur);
    m.oval(lHand[0], 0.28, lHand[2] + 0.04, 0.17, 0.1, 0.17, skin);
    claws(m, spike, [lHand[0], 0.26, lHand[2] + 0.16], 3, 0.08, 0.12, 0.038, bone);
  };

  sculptures.chasme = (m, { stand, trail, spike, glow }) => {
    const chitin = '#3b2f3c';
    const hide = '#7c6569';
    const belly = '#b8a391';
    const wing = '#c9c4a6';
    const eye = glow('#ee5a3a', 0.78);

    // Flota sobre peana transparente con alas de insecto y probóscide larga.
    stand(m, 0.92, 0, -0.1);

    // Abdomen segmentado de mosquito hacia atrás.
    trail(
      m,
      [
        [0, 1.18, -0.12],
        [0, 1.1, -0.42],
        [0, 0.96, -0.74],
        [0, 0.8, -1.04],
      ],
      [0.24, 0.25, 0.2, 0.06],
      chitin,
    );
    m.oval(0, 1.06, -0.5, 0.26, 0.23, 0.4, hide);
    for (const [y, z, r] of [
      [1.06, -0.34, 0.21],
      [0.98, -0.58, 0.19],
      [0.88, -0.8, 0.14],
    ])
      m.oval(0, y - 0.06, z, r, r * 0.72, r * 0.65, belly);

    // Tórax jorobado y cabeza alargada con ojos compuestos y aguijón largo.
    m.oval(0, 1.3, 0.08, 0.24, 0.23, 0.28, hide);
    m.oval(0, 1.38, 0.04, 0.22, 0.18, 0.26, chitin);
    m.oval(0, 1.32, 0.28, 0.16, 0.15, 0.12, belly);
    m.oval(0, 1.38, 0.42, 0.15, 0.15, 0.18, chitin);
    m.oval(0, 1.32, 0.5, 0.11, 0.1, 0.12, hide);
    m.rod([0, 1.3, 0.56], [0, 1.16, 0.88], 0.058, 0.032, hide, 7);
    spike(m, [0, 1.17, 0.85], [0, 0.98, 1.24], 0.034, chitin);

    for (const s of sides) {
      // Grandes ojos compuestos rojizos a ambos lados de la cabeza.
      m.oval(s * 0.12, 1.42, 0.46, 0.095, 0.11, 0.1, eye);

      // Cuatro patas insectoides finas y ganchudas colgando bajo el tórax.
      const fKnee = [s * 0.34, 1.0, 0.36];
      const fFoot = [s * 0.24, 0.66, 0.54];
      trail(m, [[s * 0.18, 1.18, 0.16], fKnee, fFoot], [0.065, 0.055, 0.03], chitin);
      m.oval(...fKnee, 0.065, 0.065, 0.065, hide);

      const rKnee = [s * 0.38, 0.94, -0.08];
      const rFoot = [s * 0.28, 0.54, -0.26];
      trail(m, [[s * 0.18, 1.14, -0.02], rKnee, rFoot], [0.065, 0.055, 0.03], chitin);
      m.oval(...rKnee, 0.065, 0.065, 0.065, hide);

      // Dos pares de alas nervadas abiertas.
      insectWing(m, s, [0.12, 1.44, 0.04], [0.68, 1.88, -0.02], [1.28, 2.02, -0.34], [0.76, 1.44, -0.46], chitin, wing);
      insectWing(m, s, [0.12, 1.34, -0.08], [0.54, 1.48, -0.24], [0.96, 1.38, -0.58], [0.5, 1.06, -0.52], chitin, wing);
    }
  };

  sculptures.goristro = (m, { trail, spike, eyes, glow, metal }) => {
    const hide = '#593632';
    const belly = '#8a594c';
    const mane = '#3a2e33';
    const horn = '#d9c59d';
    const iron = metal('#585d64');
    const ember = glow('#ff6438', 0.85);

    // Torso colosal de bisonte-minotauro, joroba alta y cabeza baja adelantada.
    m.oval(0, 1.14, -0.14, 0.48, 0.36, 0.36, hide);
    m.form(
      0,
      1.18,
      -0.08,
      [
        [0, 0.44, 0.32],
        [0.32, 0.56, 0.38],
        [0.64, 0.72, 0.44],
        [0.9, 0.56, 0.34],
      ],
      hide,
      12,
    );
    m.oval(0, 1.96, -0.12, 0.54, 0.38, 0.42, mane);
    m.oval(0, 1.58, 0.28, 0.46, 0.32, 0.22, belly);

    // Crin de púas gruesas bajando por la joroba y la espalda.
    for (let i = 0; i < 4; i++)
      spike(m, [0, 2.2 - i * 0.22, -0.1 - i * 0.14], [0, 2.38 - i * 0.22, -0.32 - i * 0.16], 0.14 - i * 0.015, mane);

    // Cabeza taurina enorme, baja y hacia adelante, con argolla en el hocico.
    m.oval(0, 1.72, 0.46, 0.28, 0.26, 0.3, hide);
    m.oval(0, 1.62, 0.7, 0.22, 0.16, 0.2, belly);
    m.oval(0, 1.56, 0.86, 0.15, 0.05, 0.06, mane);
    eyes(m, 0, 1.76, 0.68, 0.16, 0.048, ember);
    trail(
      m,
      [
        [-0.06, 1.56, 0.88],
        [0, 1.44, 0.91],
        [0.06, 1.56, 0.88],
      ],
      [0.025, 0.025, 0.025],
      iron,
    );

    for (const s of sides) {
      // Cuernos descomunales abiertos hacia adelante y arriba.
      const sweep = [
        [s * 0.2, 1.84, 0.42],
        [s * 0.58, 1.88, 0.48],
        [s * 0.86, 2.04, 0.72],
        [s * 0.82, 2.34, 0.94],
      ];
      trail(m, sweep, [0.16, 0.13, 0.085, 0.01], horn);
      for (const [i, r] of [
        [1, 0.13],
        [2, 0.085],
      ])
        m.oval(...sweep[i], r, r * 0.94, r, horn);

      // Patas columnares con pezuñas hendidas.
      const z = s < 0 ? 0.18 : -0.16;
      const knee = [s * 0.46, 0.72, z + 0.08];
      const foot = [s * 0.46, 0.29, z];
      trail(m, [[s * 0.34, 1.12, -0.1], knee, foot], [0.25, 0.2, 0.16], hide);
      for (const dx of [-0.075, 0.075]) m.oval(foot[0] + dx, 0.25, z + 0.1, 0.075, 0.085, 0.18, mane);

      // Brazos colosales desarmados con grilletes de hierro en las muñecas.
      const shoulder = [s * 0.62, 1.82, 0.02];
      const elbow = [s * 0.88, s > 0 ? 1.46 : 1.24, s > 0 ? 0.18 : 0.08];
      const hand = s > 0 ? [0.76, 1.42, 0.66] : [-0.78, 0.82, 0.44];
      trail(m, [shoulder, elbow, hand], [0.24, 0.2, 0.17], hide);
      m.oval(...shoulder, 0.3, 0.26, 0.28, mane);
      m.rod(
        elbow.map((n, i) => n * 0.4 + hand[i] * 0.6),
        hand,
        0.2,
        0.19,
        iron,
        8,
      );
      m.oval(hand[0], hand[1], hand[2] + 0.04, 0.19, 0.18, 0.18, belly);
    }
  };

  sculptures.manes = (m, { trail, spike, eyes, bone, dark }) => {
    const skin = '#858a7e';
    const belly = '#b2b49c';
    const sore = '#69323b';

    m.offset(0, 0, 0.08);
    // Cuerpo rechoncho e hinchado, color cadáver, con llagas oscuras.
    m.oval(0, 0.88, 0.02, 0.36, 0.38, 0.34, skin);
    m.oval(0, 0.84, 0.19, 0.32, 0.32, 0.22, belly);
    m.oval(0, 1.2, -0.06, 0.3, 0.22, 0.24, skin);
    m.oval(-0.18, 1.16, -0.22, 0.1, 0.09, 0.08, sore);
    m.oval(0.2, 0.92, 0.28, 0.08, 0.08, 0.06, sore);

    // Cabeza calva hundida hacia adelante, cuencas negras vacías y boca abierta con dientes.
    m.oval(0, 1.38, 0.22, 0.22, 0.22, 0.22, belly);
    eyes(m, 0, 1.44, 0.4, 0.085, 0.055, dark);
    m.oval(0, 1.27, 0.38, 0.14, 0.09, 0.1, sore);
    for (const dx of [-0.07, 0, 0.07]) spike(m, [dx, 1.32, 0.46], [dx, 1.23, 0.47], 0.028, bone);

    for (const s of sides) {
      const z = s < 0 ? 0.1 : -0.08;
      const knee = [s * 0.25, 0.5, z + 0.1];
      const foot = [s * 0.23, 0.25, z];
      trail(m, [[s * 0.16, 0.72, -0.04], knee, foot], [0.12, 0.09, 0.075], skin);
      m.oval(foot[0], 0.23, z + 0.06, 0.09, 0.06, 0.13, belly);

      // Brazos retorcidos que alcanzan hacia el frente con garras largas.
      const shoulder = [s * 0.3, 1.18, 0.04];
      const elbow = [s * 0.42, 0.96, 0.24];
      const hand = [s * 0.34, 0.94 + s * 0.1, 0.52];
      trail(m, [shoulder, elbow, hand], [0.095, 0.075, 0.065], skin);
      m.oval(...hand, 0.075, 0.08, 0.08, belly);
      claws(m, spike, [hand[0], hand[1], hand[2] + 0.05], 3, 0.045, 0.12, 0.03, bone);
    }
  };

  sculptures['shadow-demon'] = (m, { stand, trail, spike, eyes, glow }) => {
    const voidSkin = '#363147';
    const smoke = '#564d6d';
    const wisp = '#786c96';
    const claw = '#a396df';
    const eye = glow('#f0ecff', 0.95);

    // Flota sobre una cola de humo retorcido, sin piernas.
    stand(m, 0.72, 0, -0.06);

    m.form(
      0,
      0.44,
      -0.1,
      [
        [0, 0.02, 0.02, -0.22, -0.24],
        [0.24, 0.14, 0.12, -0.1, -0.12],
        [0.54, 0.22, 0.16, 0.02, -0.04],
        [0.84, 0.32, 0.22, 0, 0.02],
        [1.06, 0.24, 0.16, 0, 0.04],
      ],
      voidSkin,
      10,
    );
    trail(
      m,
      [
        [0.08, 0.58, -0.22],
        [0.24, 0.72, -0.14],
        [0.14, 0.92, 0.08],
      ],
      [0.055, 0.07, 0.03],
      smoke,
    );
    trail(
      m,
      [
        [-0.14, 0.5, -0.26],
        [-0.28, 0.76, -0.16],
        [-0.16, 1.04, 0.1],
      ],
      [0.05, 0.065, 0.025],
      wisp,
    );

    // Cabeza agazapada con cuernos hacia atrás, fauces claras y ojos brillantes.
    m.oval(0, 1.62, 0.16, 0.18, 0.2, 0.18, voidSkin);
    m.oval(0, 1.54, 0.28, 0.13, 0.08, 0.13, smoke);
    m.oval(0, 1.52, 0.35, 0.1, 0.035, 0.06, claw);
    eyes(m, 0, 1.66, 0.31, 0.075, 0.042, eye);

    for (const s of sides) {
      trail(
        m,
        [
          [s * 0.1, 1.76, 0.14],
          [s * 0.22, 1.96, 0.02],
          [s * 0.3, 2.16, -0.18],
        ],
        [0.065, 0.042, 0.005],
        wisp,
      );

      // Brazos largos con garras pálidas listas para desgarrar.
      const shoulder = [s * 0.32, 1.48, 0.04];
      const elbow = [s * 0.54, 1.28, 0.18];
      const hand = [s * 0.44, 1.38 + s * 0.16, 0.52];
      trail(m, [shoulder, elbow, hand], [0.1, 0.08, 0.065], voidSkin);
      m.oval(...hand, 0.075, 0.075, 0.075, voidSkin);
      claws(m, spike, [hand[0], hand[1], hand[2] + 0.05], 3, 0.05, 0.2, 0.028, claw);

      // Alas sombrías y desgarradas hacia arriba y atrás.
      batWing(
        m,
        s,
        [0.14, 1.44, -0.12],
        [0.56, 1.94, -0.34],
        [
          [1.04, 2.08, -0.46],
          [0.98, 1.54, -0.6],
          [0.68, 1.18, -0.58],
          [0.26, 1.18, -0.36],
        ],
        voidSkin,
        smoke,
      );
      spike(m, [s * 0.56, 1.94, -0.34], [s * 0.66, 2.18, -0.38], 0.04, wisp);
    }
  };

  sculptures.yochlol = (m, { trail, glow, dark }) => {
    const wax = '#dec87e';
    const drip = '#baa058';
    const tip = '#593b47';
    const eyeRim = '#7a222b';
    const iris = glow('#ff4a3d', 0.85);

    // Charco de cera derretida en la base y columna viscosa asimétrica.
    m.oval(0, 0.24, 0, 0.56, 0.065, 0.52, wax);
    m.oval(0.14, 0.26, 0.12, 0.38, 0.06, 0.34, wax);
    m.oval(-0.18, 0.26, -0.1, 0.34, 0.06, 0.32, drip);
    m.form(
      0,
      0.28,
      -0.02,
      [
        [0, 0.44, 0.4],
        [0.28, 0.34, 0.3],
        [0.68, 0.27, 0.25, 0.03, 0.02],
        [1.06, 0.31, 0.27, -0.02, 0.04],
        [1.38, 0.24, 0.22, 0, 0.03],
        [1.58, 0.11, 0.1, -0.04, 0],
      ],
      wax,
      12,
    );
    // Pliegues chorreantes por los costados del pilar.
    for (const [x, y, z, drop] of [
      [-0.28, 1.12, 0.12, 0.45],
      [0.3, 1.24, 0.06, 0.52],
      [0.08, 0.94, -0.24, 0.38],
      [-0.18, 0.82, 0.24, 0.4],
    ])
      m.rod([x, y, z], [x * 1.15, y - drop, z * 1.15], 0.085, 0.055, drip, 7);

    // Un único ojo ciclópeo rojo gigante en lo alto de la columna de cera.
    m.oval(0, 1.38, 0.23, 0.18, 0.15, 0.09, eyeRim);
    m.oval(0, 1.38, 0.285, 0.135, 0.11, 0.06, iris);
    m.oval(0, 1.38, 0.335, 0.035, 0.088, 0.024, dark);
    m.oval(-0.04, 1.56, 0.18, 0.2, 0.065, 0.1, drip);

    // Seis tentáculos sinuosos de punta oscura saliendo a distintas alturas.
    const arms = [
      [
        [-0.22, 1.46, 0.04],
        [-0.56, 1.72, 0.06],
        [-0.78, 1.98, 0.24],
        [-0.7, 2.12, 0.36],
        [-0.54, 2.18, 0.48],
      ],
      [
        [0.24, 1.42, 0.02],
        [0.62, 1.76, -0.06],
        [0.82, 2.04, 0.12],
        [0.74, 2.14, 0.26],
        [0.58, 2.18, 0.38],
      ],
      [
        [-0.3, 1.12, 0.08],
        [-0.66, 1.18, 0.28],
        [-0.86, 1.38, 0.5],
        [-0.8, 1.52, 0.6],
        [-0.64, 1.62, 0.66],
      ],
      [
        [0.28, 1.06, 0.08],
        [0.68, 1.04, 0.24],
        [0.88, 1.24, 0.46],
        [0.86, 1.42, 0.54],
        [0.72, 1.54, 0.6],
      ],
      [
        [-0.28, 0.72, 0.12],
        [-0.58, 0.64, 0.38],
        [-0.74, 0.78, 0.62],
        [-0.68, 0.92, 0.7],
        [-0.54, 1.02, 0.72],
      ],
      [
        [0.3, 0.74, -0.06],
        [0.62, 0.62, -0.22],
        [0.82, 0.76, -0.08],
        [0.8, 0.9, 0.08],
        [0.68, 1.0, 0.24],
      ],
    ];
    for (const arm of arms) {
      trail(m, arm.slice(0, 3), [0.11, 0.075, 0.05], wax);
      trail(m, arm.slice(2), [0.05, 0.028, 0.006], tip);
    }
  };
})(globalThis);
