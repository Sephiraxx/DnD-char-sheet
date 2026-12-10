/* Esculturas de piratas: bucanero, espía pirata y oficial corsario. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];

  function boot(m, trail, hip, knee, foot, leg, bootColor) {
    trail(m, [hip, knee, foot], [0.125, 0.1, 0.08], leg);
    m.rod(knee, foot, 0.095, 0.088, bootColor, 8);
    m.oval(foot[0], foot[1] - 0.02, foot[2] + 0.075, 0.11, 0.08, 0.165, bootColor);
  }

  // Hoja curva de alfanje o cimitarra con lomo ancho y punta afilada.
  function curvedBlade(m, hilt, mid, tip, width, flat, edge) {
    const spineMid = [mid[0] - width * 0.45, mid[1] + width * 0.25, mid[2] - width * 0.35];
    const edgeMid = [mid[0] + width * 0.65, mid[1] - width * 0.25, mid[2] + width * 0.45];
    for (const s of sides) {
      const face = [mid[0], mid[1], mid[2] + s * width * 0.26];
      m.membrane(hilt, spineMid, face, flat);
      m.membrane(hilt, face, edgeMid, edge);
      m.membrane(tip, face, spineMid, flat);
      m.membrane(tip, edgeMid, face, edge);
    }
    m.rod(hilt, spineMid, 0.03, 0.026, flat, 6);
    m.rod(spineMid, tip, 0.026, 0.008, flat, 6);
  }

  sculptures['pirate-raider'] = (m, { trail, spike, metal }) => {
    const navy = '#35495e';
    const leather = '#6e4e37';
    const shirt = '#dfd3ba';
    const scarf = '#9e2a2b';
    const skin = '#b88362';
    const blade = metal('#c4cecc');

    // Postura baja y ancha de marinero sobre cubierta.
    for (const s of sides) {
      const z = s < 0 ? 0.14 : -0.1;
      const knee = [s * 0.21, 0.58, z + 0.06];
      boot(m, trail, [s * 0.14, 0.96, -0.04], knee, [s * 0.24, 0.25, z], navy, leather);
    }

    // Torso con camisa crema abierta y chaleco naval y de cuero encima.
    m.form(
      0,
      0.92,
      -0.02,
      [
        [0, 0.23, 0.16],
        [0.22, 0.22, 0.16],
        [0.48, 0.29, 0.19],
        [0.62, 0.23, 0.15],
      ],
      shirt,
      10,
    );
    m.oval(0, 1.32, -0.07, 0.3, 0.25, 0.16, navy);
    for (const s of sides) {
      m.oval(s * 0.16, 1.34, 0.06, 0.13, 0.22, 0.13, navy);
      m.rod([s * 0.13, 1.54, 0.1], [s * 0.1, 1.04, 0.17], 0.036, 0.032, leather, 6);
    }
    m.oval(0, 1.0, 0.01, 0.25, 0.08, 0.18, leather);
    m.oval(0, 1.01, 0.17, 0.07, 0.06, 0.04, blade);

    // Rostro despejado y pañuelo rojo oscuro de la Quilla Rota echado hacia atrás.
    m.oval(0, 1.72, 0.11, 0.155, 0.185, 0.15, skin);
    m.oval(0, 1.62, 0.21, 0.1, 0.08, 0.075, leather);
    m.oval(0, 1.87, 0.02, 0.17, 0.115, 0.16, scarf);
    m.oval(0, 1.83, 0.05, 0.178, 0.05, 0.15, scarf);
    spike(m, [-0.04, 1.84, -0.12], [-0.2, 1.74, -0.34], 0.075, scarf);
    spike(m, [0.05, 1.83, -0.12], [-0.05, 1.64, -0.35], 0.065, scarf);

    // Mangas arremangadas de la camisa y antebrazos descubiertos.
    const rHand = [0.5, 1.24, 0.3];
    trail(
      m,
      [
        [0.27, 1.46, 0.0],
        [0.44, 1.26, 0.06],
      ],
      [0.12, 0.095],
      shirt,
    );
    m.rod([0.44, 1.26, 0.06], rHand, 0.08, 0.07, skin, 8);
    m.oval(...rHand, 0.085, 0.085, 0.085, skin);

    const lHand = [-0.44, 1.04, 0.22];
    trail(
      m,
      [
        [-0.27, 1.46, 0.0],
        [-0.44, 1.22, 0.04],
      ],
      [0.12, 0.095],
      shirt,
    );
    m.rod([-0.44, 1.22, 0.04], lHand, 0.08, 0.07, skin, 8);
    m.oval(...lHand, 0.085, 0.085, 0.085, skin);

    // Alfanje corto alzado hacia afuera para que la hoja curva se lea en todos los giros.
    const hilt = [0.53, 1.31, 0.34];
    m.rod([0.48, 1.19, 0.27], hilt, 0.036, 0.038, leather, 7);
    m.rod([0.46, 1.29, 0.38], [0.6, 1.33, 0.3], 0.032, 0.032, leather, 6);
    curvedBlade(m, hilt, [0.7, 1.56, 0.44], [0.78, 1.9, 0.36], 0.08, blade, blade);
  };

  sculptures['pirate-spy'] = (m, { trail, spike, metal }) => {
    const slate = '#2f3e46';
    const seaweed = '#4a5d5e';
    const leather = '#5c4132';
    const skin = '#b5886d';
    const steel = metal('#b8c6c4');

    // Zancada agazapada y esbelta.
    for (const s of sides) {
      const z = s < 0 ? 0.22 : -0.18;
      const knee = [s * 0.17, 0.56, z + 0.1];
      boot(m, trail, [s * 0.11, 0.88, -0.06], knee, [s * 0.19, 0.24, z], slate, leather);
    }

    // Capa húmeda corta por detrás del torso para evitar solapamientos.
    const neck = [0, 1.52, -0.14];
    const back = [0, 1.04, -0.36];
    const center = [0, 0.54, -0.4];
    for (const s of sides) {
      const shoulder = [s * 0.27, 1.42, -0.06];
      const flank = [s * 0.34, 0.96, -0.22];
      const corner = [s * 0.28, 0.58, -0.36];
      m.membrane(neck, shoulder, back, slate);
      m.membrane(shoulder, flank, back, seaweed);
      m.membrane(back, flank, corner, slate);
      m.membrane(back, corner, center, seaweed);
    }

    // Torso inclinado hacia adelante con arnés cruzado y dagas.
    m.form(
      0,
      0.86,
      -0.06,
      [
        [0, 0.19, 0.14],
        [0.2, 0.2, 0.15, 0, 0.06],
        [0.44, 0.24, 0.17, 0, 0.13],
        [0.58, 0.19, 0.14, 0, 0.16],
      ],
      seaweed,
      10,
    );
    m.rod([-0.2, 1.42, 0.16], [0.18, 0.94, 0.18], 0.04, 0.036, leather, 6);
    m.rod([0.2, 1.42, 0.16], [-0.18, 0.94, 0.18], 0.04, 0.036, leather, 6);
    m.oval(0, 0.94, 0.01, 0.22, 0.065, 0.16, leather);
    for (const s of sides) {
      m.rod([s * 0.12, 1.32, 0.23], [s * 0.22, 1.4, 0.21], 0.025, 0.022, leather, 6);
      spike(m, [s * 0.12, 1.32, 0.23], [s * 0.04, 1.18, 0.26], 0.03, steel);
    }

    // Cabeza baja con capucha húmeda recogida y pañuelo sobre la boca.
    m.oval(0, 1.56, 0.15, 0.14, 0.16, 0.14, skin);
    m.oval(0, 1.48, 0.23, 0.13, 0.09, 0.105, seaweed);
    m.oval(0, 1.63, 0.06, 0.185, 0.165, 0.18, slate);
    spike(m, [0, 1.66, -0.04], [0, 1.42, -0.24], 0.11, slate);

    // Brazos sosteniendo la ballesta de mano al frente.
    const rHand = [0.22, 1.14, 0.36];
    const lHand = [-0.08, 1.12, 0.44];
    trail(m, [[0.23, 1.38, 0.08], [0.34, 1.16, 0.18], rHand], [0.085, 0.072, 0.065], seaweed);
    trail(m, [[-0.23, 1.38, 0.08], [-0.28, 1.12, 0.22], lHand], [0.085, 0.072, 0.065], seaweed);
    m.oval(...rHand, 0.07, 0.07, 0.07, skin);
    m.oval(...lHand, 0.07, 0.07, 0.07, skin);

    // Ballesta de mano lista al frente (+z).
    m.rod([0.16, 1.13, 0.32], [0.02, 1.15, 0.72], 0.042, 0.036, leather, 6);
    trail(
      m,
      [
        [-0.24, 1.16, 0.56],
        [0.02, 1.16, 0.72],
        [0.28, 1.16, 0.56],
      ],
      [0.03, 0.042, 0.03],
      steel,
    );
    m.rod([-0.24, 1.16, 0.56], [0.08, 1.15, 0.46], 0.016, 0.016, '#d6ccb4', 5);
    m.rod([0.28, 1.16, 0.56], [0.08, 1.15, 0.46], 0.016, 0.016, '#d6ccb4', 5);
    spike(m, [0.02, 1.16, 0.62], [0.0, 1.16, 0.88], 0.028, steel);
  };

  sculptures['pirate-officer'] = (m, { trail, metal }) => {
    const coat = '#7a262c';
    const trim = '#2b2b34';
    const brass = metal('#b88a3b');
    const leather = '#5c3c2c';
    const skin = '#b9866b';
    const steel = metal('#cfd8d6');

    // Piernas firmes con botas altas oscuras.
    for (const s of sides) {
      const z = s > 0 ? 0.14 : -0.08;
      const knee = [s * 0.18, 0.62, z + 0.06];
      boot(m, trail, [s * 0.12, 1.0, 0.02], knee, [s * 0.21, 0.25, z], trim, leather);
    }

    // Casaca corta de marino color borgoña con faldones limpios por detrás y costados.
    m.form(
      0,
      0.98,
      -0.02,
      [
        [0, 0.22, 0.16],
        [0.24, 0.21, 0.15],
        [0.52, 0.29, 0.18],
        [0.66, 0.22, 0.15],
      ],
      coat,
      10,
    );
    for (const s of sides) {
      m.membrane([s * 0.19, 1.02, 0.06], [s * 0.26, 0.64, 0.04], [s * 0.26, 0.64, -0.3], coat);
      m.membrane([s * 0.19, 1.02, -0.2], [s * 0.26, 0.64, -0.3], [0, 0.64, -0.34], coat);
      m.membrane([0, 1.02, -0.22], [s * 0.19, 1.02, -0.2], [0, 0.64, -0.34], coat);
    }
    m.oval(0, 1.02, 0.01, 0.24, 0.07, 0.18, leather);
    m.oval(0, 1.03, 0.18, 0.075, 0.065, 0.035, brass);

    // Hombrera única de cuero y latón en el hombro izquierdo (-x).
    m.oval(-0.3, 1.54, 0.0, 0.16, 0.1, 0.15, leather);
    m.oval(-0.31, 1.59, 0.01, 0.145, 0.075, 0.135, brass);

    // Rostro despejado y tricornio liso cerrado sin huecos ni pluma.
    m.oval(0, 1.81, 0.1, 0.15, 0.185, 0.145, skin);
    m.oval(0, 2.02, 0.02, 0.165, 0.115, 0.155, trim);
    m.oval(0, 1.94, 0.02, 0.21, 0.045, 0.19, trim);
    const front = [0, 2.02, 0.3];
    const leftPeak = [-0.28, 2.01, -0.17];
    const rightPeak = [0.28, 2.01, -0.17];
    trail(m, [front, leftPeak, rightPeak, front], [0.05, 0.05, 0.05, 0.05], trim);
    m.membrane([0, 1.94, 0.02], front, leftPeak, trim);
    m.membrane([0, 1.94, 0.02], rightPeak, front, trim);
    m.membrane([0, 1.94, 0.02], leftPeak, rightPeak, trim);

    // Brazo derecho abierto con cimitarra alta; brazo izquierdo con daga hacia afuera.
    const rHand = [0.54, 1.4, 0.24];
    trail(m, [[0.27, 1.52, 0.0], [0.47, 1.28, 0.06], rHand], [0.105, 0.085, 0.07], coat);
    m.oval(...rHand, 0.075, 0.075, 0.075, skin);
    const scimitarHilt = [0.56, 1.48, 0.28];
    m.rod([0.52, 1.35, 0.21], scimitarHilt, 0.032, 0.032, leather, 6);
    m.rod([0.49, 1.46, 0.32], [0.63, 1.5, 0.24], 0.03, 0.03, brass, 6);
    curvedBlade(m, scimitarHilt, [0.72, 1.8, 0.3], [0.54, 2.22, 0.22], 0.075, steel, steel);

    const lHand = [-0.46, 1.16, 0.34];
    trail(m, [[-0.27, 1.52, 0.0], [-0.46, 1.24, 0.08], lHand], [0.105, 0.085, 0.07], coat);
    m.oval(...lHand, 0.075, 0.075, 0.075, skin);
    const daggerHilt = [-0.45, 1.19, 0.4];
    m.rod([-0.48, 1.12, 0.28], daggerHilt, 0.028, 0.028, leather, 6);
    m.rod([-0.52, 1.17, 0.38], [-0.38, 1.21, 0.42], 0.026, 0.026, brass, 6);
    m.rod(daggerHilt, [-0.42, 1.24, 0.74], 0.044, 0.008, steel, 6);
  };
})(globalThis);
