/* Esculturas del Manual de Monstruos: yugoloths, fomoriano y calavera llameante (lote 2). */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];
  const between = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);

  function batWing(m, side, joint, wrist, tips, rib, skin) {
    const mirror = ([x, y, z]) => [side * x, y, z];
    const shoulder = mirror(joint);
    const knuckle = mirror(wrist);
    const fingers = tips.map(mirror);
    m.membrane(shoulder, knuckle, fingers.at(-1), skin);
    m.rod(shoulder, knuckle, 0.08, 0.048, rib, 7);
    for (let i = 1; i < fingers.length; i++) {
      const a = fingers[i - 1];
      const b = fingers[i];
      const scallop = a.map((value, axis) => (value + b[axis]) * 0.35 + knuckle[axis] * 0.3);
      m.membrane(knuckle, a, scallop, skin);
      m.membrane(knuckle, scallop, b, skin);
      m.rod(knuckle, a, 0.036, 0.008, rib, 6);
    }
  }

  function claws(m, spike, [x, y, z], reach, r, color) {
    for (const dx of [-0.05, 0, 0.05]) {
      spike(m, [x + dx, y - 0.02, z + 0.04], [x + dx * 1.4, y - reach, z + reach * 0.75], r, color);
    }
  }

  sculptures.arcanaloth = (m, { trail, spike, eyes, glow, metal }) => {
    const fur = '#b6783d';
    const robe = '#5c1f33';
    const gold = metal('#d6a84c');
    const dark = '#2b222c';
    const magic = glow('#63f2d6', 0.88);

    // Túnica larga y estrecha en la cintura, con estola dorada al frente.
    m.form(
      0,
      0.21,
      -0.02,
      [
        [0, 0.38, 0.27],
        [0.32, 0.32, 0.23],
        [0.82, 0.2, 0.16],
        [1.26, 0.29, 0.19],
        [1.44, 0.16, 0.14],
      ],
      robe,
      11,
    );
    m.oval(0, 1.02, 0.01, 0.22, 0.07, 0.18, gold);
    m.oval(0, 1.54, 0.01, 0.34, 0.09, 0.22, gold);
    m.membrane([-0.08, 1.48, 0.17], [0.08, 1.48, 0.17], [0.09, 0.3, 0.26], dark);
    m.membrane([-0.08, 1.48, 0.17], [0.09, 0.3, 0.26], [-0.09, 0.3, 0.26], dark);
    for (const s of sides) {
      m.rod([s * 0.08, 1.48, 0.175], [s * 0.09, 0.3, 0.265], 0.022, 0.022, gold, 6);
    }

    // Cuello alto en abanico que enmarca la cabeza de chacal desde atrás y de perfil.
    for (const s of sides) {
      const collarBase = [s * 0.16, 1.52, -0.06];
      const collarWing = [s * 0.32, 1.98, -0.18];
      const collarBack = [0, 1.92, -0.26];
      m.membrane(collarBase, collarWing, collarBack, robe);
      m.membrane(collarBase, collarBack, [0, 1.52, -0.14], robe);
      m.membrane(collarBase, [s * 0.28, 1.56, 0.06], collarWing, robe);
      m.rod(collarBase, collarWing, 0.032, 0.024, gold, 6);
      m.rod(collarWing, collarBack, 0.024, 0.026, gold, 6);
    }

    // Cabeza de chacal: hocico largo y orejas altas y puntiagudas.
    m.rod([0, 1.6, 0], [0, 1.78, 0.07], 0.09, 0.085, fur);
    m.oval(0, 1.81, 0.08, 0.15, 0.16, 0.16, fur);
    m.rod([0, 1.77, 0.15], [0, 1.71, 0.44], 0.105, 0.048, fur, 8);
    m.rod([0, 1.69, 0.17], [0, 1.67, 0.39], 0.068, 0.032, dark, 7);
    m.oval(0, 1.72, 0.45, 0.042, 0.036, 0.036, dark);
    eyes(m, 0, 1.84, 0.21, 0.088, 0.036, magic);
    for (const s of sides) {
      spike(m, [s * 0.1, 1.9, 0.06], [s * 0.21, 2.29, -0.02], 0.075, fur);
      spike(m, [s * 0.1, 1.9, 0.095], [s * 0.19, 2.2, 0.02], 0.042, dark);
    }

    // Cola tupida curvada por detrás de la túnica.
    trail(
      m,
      [
        [0, 0.72, -0.22],
        [-0.22, 0.56, -0.44],
        [-0.42, 0.62, -0.52],
        [-0.5, 0.78, -0.46],
      ],
      [0.06, 0.095, 0.105, 0.028],
      fur,
    );
    m.oval(-0.48, 0.76, -0.47, 0.05, 0.065, 0.05, dark);

    // Brazos con mangas anchas: báculo arcanoloth a la derecha, esfera mágica a la izquierda.
    const rHand = [0.54, 1.38, 0.3];
    const lHand = [-0.36, 1.42, 0.42];
    for (const [s, elbow, hand] of [
      [1, [0.46, 1.24, 0.08], rHand],
      [-1, [-0.44, 1.26, 0.14], lHand],
    ]) {
      const shoulder = [s * 0.28, 1.5, 0];
      trail(m, [shoulder, elbow, hand], [0.125, 0.1, 0.085], robe);
      m.oval(...hand, 0.072, 0.075, 0.075, fur);
      claws(m, spike, hand, 0.11, 0.024, dark);
    }
    m.rod([0.6, 0.21, 0.34], [0.5, 2.1, 0.28], 0.042, 0.04, gold, 8);
    for (const s of sides) {
      spike(m, [0.5, 2.08, 0.28], [0.5 + s * 0.12, 2.28, 0.28], 0.036, gold);
    }
    m.oval(0.5, 2.22, 0.28, 0.1, 0.14, 0.1, magic);
    m.oval(-0.36, 1.6, 0.46, 0.105, 0.105, 0.105, magic);
  };

  sculptures.mezzoloth = (m, { trail, spike, eyes, glow, metal }) => {
    const shell = '#5c663b';
    const plate = '#9c9b56';
    const joints = '#2d2b26';
    const steel = metal('#a9b6b8');
    const eye = glow('#ff4630', 0.92);

    // Tórax quitinoso ancho y encorvado, con placas ventrales y púas dorsales.
    m.oval(0, 0.92, -0.08, 0.25, 0.22, 0.22, joints);
    m.oval(0, 1.34, 0.0, 0.37, 0.3, 0.3, shell);
    m.oval(0, 1.48, -0.16, 0.34, 0.26, 0.26, shell);
    for (const [i, y] of [0.96, 1.13, 1.3].entries()) {
      m.oval(0, y, 0.18 + i * 0.02, 0.2 + i * 0.03, 0.085, 0.11, plate);
    }
    for (const [x, y, z, dx, dy, dz] of [
      [0, 1.62, -0.22, 0, 0.26, -0.14],
      [-0.2, 1.56, -0.24, -0.12, 0.22, -0.14],
      [0.2, 1.56, -0.24, 0.12, 0.22, -0.14],
    ]) {
      spike(m, [x, y, z], [x + dx, y + dy, z + dz], 0.08, plate);
    }

    // Cabeza de insecto adelantada con ojos rojos compuestos y mandíbulas.
    m.oval(0, 1.62, 0.22, 0.23, 0.17, 0.19, shell);
    m.oval(0, 1.72, 0.26, 0.2, 0.07, 0.14, plate);
    eyes(m, 0, 1.65, 0.34, 0.14, 0.062, eye);
    for (const s of sides) {
      trail(
        m,
        [
          [s * 0.12, 1.54, 0.34],
          [s * 0.15, 1.47, 0.44],
          [s * 0.05, 1.44, 0.48],
        ],
        [0.045, 0.038, 0.012],
        plate,
      );

      // Patas articuladas de insecto.
      const z = s < 0 ? 0.14 : -0.12;
      const knee = [s * 0.28, 0.6, z + 0.14];
      const hock = [s * 0.3, 0.38, z - 0.1];
      const foot = [s * 0.33, 0.24, z + 0.04];
      trail(m, [[s * 0.17, 0.92, -0.05], knee, hock, foot], [0.125, 0.105, 0.075, 0.07], shell);
      m.oval(...knee, 0.11, 0.12, 0.11, plate);
      for (const dx of [-0.05, 0.05]) {
        spike(m, [foot[0] + dx, 0.24, foot[2] + 0.02], [foot[0] + dx * 1.4, 0.21, foot[2] + 0.2], 0.045, joints);
      }

      // Brazos superiores e inferiores bien separados del cuerpo.
      const uShoulder = [s * 0.35, 1.52, 0.02];
      const uElbow = [s * 0.58, 1.58, 0.05];
      const uHand = s > 0 ? [0.66, 1.76, 0.3] : [-0.64, 1.82, 0.3];
      trail(m, [uShoulder, uElbow, uHand], [0.11, 0.085, 0.07], shell);
      m.oval(...uShoulder, 0.15, 0.13, 0.14, plate);
      m.oval(...uHand, 0.08, 0.08, 0.08, plate);
      if (s < 0) claws(m, spike, uHand, 0.15, 0.036, joints);

      const lShoulder = [s * 0.28, 1.18, 0.08];
      const lElbow = [s * 0.48, 0.98, 0.2];
      const lHand = [s * 0.42, 0.92, 0.46];
      trail(m, [lShoulder, lElbow, lHand], [0.09, 0.072, 0.06], joints);
      m.rod(lElbow, lHand, 0.075, 0.065, plate, 6);
      m.oval(...lHand, 0.07, 0.07, 0.07, shell);
      claws(m, spike, lHand, 0.13, 0.032, joints);
    }

    // Tridente de hierro en la garra superior derecha, levemente girado para leer las tres púas de perfil.
    m.rod([0.62, 0.22, 0.36], [0.7, 2.08, 0.26], 0.042, 0.04, joints, 7);
    m.rod([0.5, 2.08, 0.36], [0.9, 2.08, 0.16], 0.038, 0.038, steel, 6);
    spike(m, [0.7, 2.08, 0.26], [0.71, 2.62, 0.24], 0.056, steel);
    spike(m, [0.51, 2.08, 0.35], [0.47, 2.48, 0.38], 0.044, steel);
    spike(m, [0.89, 2.08, 0.17], [0.93, 2.48, 0.14], 0.044, steel);
  };

  sculptures.nycaloth = (m, { trail, spike, eyes, glow, metal }) => {
    const hide = '#466844';
    const muscle = '#739362';
    const wing = '#374438';
    const horn = '#29272b';
    const axe = metal('#b8c5c2');
    const eye = glow('#ff7538', 0.9);

    // Torso musculoso de gárgola grande.
    m.oval(0, 0.96, -0.06, 0.32, 0.26, 0.25, hide);
    m.form(
      0,
      1.0,
      -0.05,
      [
        [0, 0.28, 0.22],
        [0.3, 0.38, 0.26],
        [0.65, 0.52, 0.3],
        [0.85, 0.38, 0.24],
      ],
      hide,
      10,
    );
    m.oval(0, 1.6, 0.16, 0.38, 0.22, 0.16, muscle);
    m.oval(0, 1.24, 0.14, 0.22, 0.2, 0.14, muscle);

    // Cabeza con ceño marcado, cuernos curvos y ojos ardientes.
    m.rod([0, 1.84, 0.02], [0, 1.98, 0.14], 0.16, 0.14, hide);
    m.oval(0, 2.0, 0.16, 0.21, 0.21, 0.2, hide);
    m.oval(0, 1.88, 0.3, 0.16, 0.11, 0.15, muscle);
    m.oval(0, 1.85, 0.4, 0.12, 0.04, 0.07, horn);
    eyes(m, 0, 2.03, 0.34, 0.095, 0.042, eye);

    for (const s of sides) {
      trail(
        m,
        [
          [s * 0.13, 2.12, 0.12],
          [s * 0.28, 2.28, 0.0],
          [s * 0.36, 2.38, -0.18],
          [s * 0.3, 2.52, -0.22],
        ],
        [0.08, 0.065, 0.045, 0.006],
        horn,
      );

      const z = s < 0 ? 0.16 : -0.14;
      const knee = [s * 0.34, 0.62, z + 0.1];
      const ankle = [s * 0.38, 0.27, z];
      trail(m, [[s * 0.2, 0.96, -0.06], knee, ankle], [0.19, 0.15, 0.11], hide);
      m.oval(ankle[0], 0.24, z + 0.08, 0.14, 0.08, 0.18, horn);
      for (const dx of [-0.07, 0, 0.07]) {
        spike(m, [ankle[0] + dx, 0.24, z + 0.2], [ankle[0] + dx * 1.2, 0.19, z + 0.32], 0.04, horn);
      }

      batWing(
        m,
        s,
        [0.22, 1.78, -0.22],
        [0.86, 2.48, -0.46],
        [
          [1.48, 2.62, -0.64],
          [1.56, 1.92, -0.78],
          [1.22, 1.32, -0.74],
          [0.64, 1.22, -0.54],
        ],
        hide,
        wing,
      );

      // Dos pares de brazos: los superiores macizos y los inferiores con garras al frente.
      const uShoulder = [s * 0.5, 1.72, -0.02];
      const uElbow = s > 0 ? [0.78, 1.56, 0.12] : [-0.76, 1.4, 0.08];
      const uHand = s > 0 ? [0.76, 1.9, 0.44] : [-0.64, 1.48, 0.46];
      trail(m, [uShoulder, uElbow, uHand], [0.18, 0.14, 0.11], hide);
      m.oval(...uShoulder, 0.22, 0.19, 0.2, muscle);
      m.oval(...uHand, 0.12, 0.12, 0.12, muscle);
      if (s < 0) claws(m, spike, uHand, 0.16, 0.04, horn);

      const lShoulder = [s * 0.32, 1.38, 0.1];
      const lElbow = [s * 0.54, 1.12, 0.24];
      const lHand = [s * 0.38, 1.04, 0.52];
      trail(m, [lShoulder, lElbow, lHand], [0.1, 0.08, 0.07], muscle);
      m.oval(...lHand, 0.08, 0.08, 0.08, hide);
      claws(m, spike, lHand, 0.14, 0.032, horn);
    }

    // Cresta dorsal y gran hacha de batalla en la mano superior derecha.
    for (const [y, z] of [
      [1.72, -0.26],
      [1.48, -0.28],
      [1.24, -0.26],
    ]) {
      spike(m, [0, y, z], [0, y + 0.18, z - 0.18], 0.075, horn);
    }
    m.rod([0.62, 1.1, 0.42], [0.88, 2.64, 0.48], 0.048, 0.048, horn, 7);
    const socket = [0.86, 2.42, 0.47];
    const bladeRim = [
      [0.88, 2.62, 0.46],
      [1.2, 2.74, 0.64],
      [1.28, 2.44, 0.68],
      [1.18, 2.12, 0.62],
      [0.86, 2.22, 0.44],
    ];
    for (const ridge of [
      [1.06, 2.44, 0.64],
      [0.98, 2.44, 0.44],
    ]) {
      for (let i = 1; i < bladeRim.length; i++) {
        m.membrane(socket, bladeRim[i - 1], bladeRim[i], axe);
        m.membrane(ridge, bladeRim[i - 1], bladeRim[i], axe);
      }
    }
    spike(m, [0.87, 2.54, 0.48], [0.68, 2.44, 0.46], 0.06, horn);
  };

  sculptures.ultroloth = (m, { trail, spike, eyes, glow, metal }) => {
    const robe = '#23263a';
    const cloak = '#44466e';
    const skin = '#b9bdc8';
    const silver = metal('#a6b2bf');
    const hypnosis = glow('#eb66ff', 0.95);

    // Túnica larga, capa abierta atrás y cuello alto detrás de la cabeza sin rostro.
    m.form(
      0,
      0.2,
      -0.02,
      [
        [0, 0.34, 0.24],
        [0.36, 0.26, 0.19],
        [0.95, 0.17, 0.14],
        [1.38, 0.25, 0.17],
        [1.56, 0.16, 0.13],
      ],
      robe,
      10,
    );
    m.oval(0, 1.04, 0.0, 0.19, 0.06, 0.16, silver);
    for (const s of sides) {
      const shoulder = [s * 0.28, 1.58, -0.05];
      const tip = [s * 0.46, 0.28, -0.44];
      const back = [0, 0.24, -0.52];
      m.membrane([0, 1.56, -0.14], shoulder, back, cloak);
      m.membrane(shoulder, tip, back, robe);

      // Cuello alto rígido que enmarca la cabeza gris lisa.
      const cBase = [s * 0.16, 1.56, -0.04];
      const cTop = [s * 0.3, 2.08, -0.18];
      const cBack = [0, 2.02, -0.24];
      m.membrane(cBase, cTop, cBack, cloak);
      m.membrane(cBase, cBack, [0, 1.56, -0.14], cloak);
      m.rod(cBase, cTop, 0.032, 0.022, silver, 6);
      m.rod(cTop, cBack, 0.022, 0.025, silver, 6);
      m.oval(s * 0.25, 1.57, -0.02, 0.14, 0.08, 0.15, silver);
    }

    // Cabeza ovalada y completamente lisa: sin boca ni nariz, solo los dos ojos hipnóticos.
    m.rod([0, 1.6, 0], [0, 1.76, 0.04], 0.075, 0.07, skin);
    m.oval(0, 1.88, 0.06, 0.148, 0.21, 0.158, skin);
    eyes(m, 0, 1.89, 0.205, 0.068, 0.045, hypnosis);

    // Brazo derecho con espada larga plateada y brazo izquierdo alzando un orbe hipnótico.
    const rHand = [0.48, 1.18, 0.34];
    const lHand = [-0.46, 1.62, 0.38];
    for (const [s, elbow, hand] of [
      [1, [0.42, 1.24, 0.06], rHand],
      [-1, [-0.44, 1.38, 0.12], lHand],
    ]) {
      const shoulder = [s * 0.24, 1.56, 0];
      trail(m, [shoulder, elbow, hand], [0.1, 0.075, 0.065], robe);
      m.rod(between(elbow, hand, 0.72), hand, 0.078, 0.072, silver, 7);
      m.oval(...hand, 0.065, 0.072, 0.065, skin);
    }

    const guard = [0.51, 1.28, 0.36];
    const tip = [0.84, 2.12, 0.34];
    m.rod([0.46, 1.08, 0.32], guard, 0.032, 0.032, silver, 6);
    m.rod([0.39, 1.29, 0.35], [0.63, 1.27, 0.37], 0.028, 0.028, silver, 6);
    spike(m, guard, tip, 0.062, silver);
    m.oval(-0.46, 1.78, 0.44, 0.1, 0.1, 0.1, hypnosis);
  };

  sculptures.fomorian = (m, { trail, spike, bone }) => {
    const hide = '#73657c';
    const lump = '#9e8d9c';
    const loin = '#443432';
    const club = '#5c4b41';
    const evilEye = { color: '#ff7b24', emission: 0.96 };

    // Piernas torcidas y taparrabos harapiento.
    for (const s of sides) {
      const z = s < 0 ? 0.2 : -0.16;
      const knee = [s * 0.36, 0.62, z + 0.12];
      const foot = [s * 0.4, 0.27, z];
      trail(m, [[s * 0.24, 0.98, -0.05], knee, foot], [0.21, 0.16, 0.14], hide);
      m.oval(...knee, 0.16, 0.14, 0.15, lump);
      m.oval(foot[0], 0.24, z + 0.08, 0.18, 0.09, 0.22, hide);
    }
    m.form(
      0,
      0.86,
      -0.02,
      [
        [0, 0.38, 0.28],
        [0.18, 0.39, 0.29],
        [0.3, 0.35, 0.25],
      ],
      loin,
      10,
    );
    for (const z of [0.22, -0.22]) {
      m.membrane([-0.24, 0.9, z], [0.24, 0.9, z], [0.02, 0.48, z * 1.3], loin);
    }

    // Joroba maciza, panza caída y protuberancias deformes asimétricas.
    m.oval(0, 1.24, 0.08, 0.46, 0.36, 0.34, hide);
    m.oval(0.04, 1.18, 0.2, 0.38, 0.28, 0.25, lump);
    m.oval(-0.08, 1.66, -0.04, 0.52, 0.42, 0.38, hide);
    for (const [x, y, z, r] of [
      [-0.36, 1.88, -0.1, 0.18],
      [0.24, 1.76, -0.22, 0.16],
      [-0.14, 1.98, 0.04, 0.16],
      [0.34, 1.4, -0.22, 0.14],
    ]) {
      m.oval(x, y, z, r, r * 0.88, r * 0.92, lump);
    }

    // Cabeza deforme hundida entre los hombros con un enorme Ojo Maligno brillante.
    m.oval(0.04, 1.74, 0.32, 0.25, 0.24, 0.23, hide);
    m.oval(-0.02, 1.88, 0.4, 0.22, 0.11, 0.13, lump);
    m.oval(0.06, 1.62, 0.44, 0.18, 0.07, 0.13, '#36242b');
    m.oval(-0.05, 1.79, 0.57, 0.105, 0.095, 0.07, evilEye);
    m.oval(-0.05, 1.79, 0.625, 0.032, 0.048, 0.024, '#2b191d');
    m.oval(0.15, 1.72, 0.5, 0.042, 0.026, 0.03, '#36242b');
    spike(m, [-0.04, 1.56, 0.52], [-0.06, 1.7, 0.57], 0.045, bone);
    spike(m, [0.15, 1.57, 0.49], [0.18, 1.68, 0.53], 0.038, bone);

    // Brazo izquierdo enorme y caído; brazo derecho empuñando una gran clava con púas.
    const lShoulder = [-0.52, 1.74, 0.02];
    const lElbow = [-0.7, 1.28, 0.12];
    const lHand = [-0.6, 0.84, 0.34];
    trail(m, [lShoulder, lElbow, lHand], [0.24, 0.18, 0.14], hide);
    m.oval(...lShoulder, 0.28, 0.26, 0.26, hide);
    m.oval(...lHand, 0.15, 0.14, 0.15, lump);

    const rShoulder = [0.48, 1.5, 0.04];
    const rElbow = [0.68, 1.14, 0.18];
    const rHand = [0.58, 0.92, 0.44];
    trail(m, [rShoulder, rElbow, rHand], [0.2, 0.15, 0.13], hide);
    m.oval(...rShoulder, 0.22, 0.2, 0.21, lump);
    m.oval(...rHand, 0.14, 0.13, 0.14, lump);

    const clubHead = [0.92, 1.98, 0.52];
    m.rod([0.52, 0.78, 0.42], clubHead, 0.075, 0.21, club, 8);
    m.oval(...clubHead, 0.22, 0.24, 0.22, club);
    for (const [dx, dy, dz] of [
      [0.24, 0.04, 0.04],
      [-0.22, 0.08, -0.04],
      [0.04, 0.12, 0.24],
      [-0.02, 0.26, 0.02],
    ]) {
      spike(m, clubHead, [clubHead[0] + dx * 1.4, clubHead[1] + dy * 1.4, clubHead[2] + dz * 1.4], 0.072, bone);
    }
  };

  sculptures.flameskull = (m, { stand, spike, eyes, glow }) => {
    const ivory = '#ebe0c4';
    const shade = '#b8aa8c';
    const socket = '#282330';
    const flame = glow('#29cc58', 0.8);
    const core = glow('#d2ff5e', 0.96);

    stand(m, 0.8, 0, -0.02);

    // Cráneo despejado al frente e inclinado hacia la cámara para que brillen cara y órbitas.
    m.offset(0, 0.98, 0.08, 1, 0, -0.36);
    m.oval(0, 0.04, 0, 0.28, 0.27, 0.25, ivory);
    for (const s of sides) {
      m.oval(s * 0.145, -0.09, 0.17, 0.105, 0.07, 0.1, shade);
    }
    m.oval(0, -0.17, 0.13, 0.18, 0.1, 0.14, socket);
    m.oval(0, -0.24, 0.12, 0.16, 0.06, 0.14, ivory);
    for (const x of [-0.11, -0.038, 0.038, 0.11]) {
      m.oval(x, -0.145, 0.25, 0.034, 0.056, 0.034, ivory);
    }
    eyes(m, 0, 0.035, 0.21, 0.12, 0.09, socket);
    eyes(m, 0, 0.045, 0.265, 0.12, 0.048, core);
    m.oval(0, -0.06, 0.24, 0.048, 0.058, 0.03, socket);
    m.offset(0, 0, 0);

    // Corona de fuego verde detrás y arriba del cráneo, sin tapar la frente.
    m.oval(0, 1.2, -0.12, 0.25, 0.19, 0.2, flame);
    m.oval(0, 1.06, -0.19, 0.24, 0.21, 0.17, flame);
    for (const [x, y, z, dx, dy, dz, r, c] of [
      [0, 1.24, -0.1, 0.02, 0.62, -0.22, 0.17, flame],
      [-0.16, 1.2, -0.1, -0.14, 0.52, -0.2, 0.14, flame],
      [0.16, 1.2, -0.1, 0.14, 0.5, -0.22, 0.14, flame],
      [-0.24, 1.04, -0.12, -0.18, 0.38, -0.16, 0.11, flame],
      [0.24, 1.04, -0.12, 0.18, 0.38, -0.16, 0.11, flame],
      [0, 1.22, -0.14, -0.02, 0.46, -0.16, 0.11, core],
      [-0.12, 1.16, -0.12, -0.1, 0.34, -0.14, 0.085, core],
      [0.12, 1.16, -0.12, 0.1, 0.34, -0.14, 0.085, core],
      [-0.14, 0.84, -0.16, -0.12, -0.18, -0.12, 0.075, flame],
      [0.14, 0.84, -0.16, 0.12, -0.18, -0.12, 0.075, flame],
    ]) {
      spike(m, [x, y, z], [x + dx, y + dy, z + dz], r, c);
    }
  };
})(globalThis);
