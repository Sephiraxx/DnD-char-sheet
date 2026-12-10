/* Esculturas de la sesión de piratas (lote 2): Capitana Vex, Navegante de tormenta y Trol de río. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];

  function face(m, [x, y, z], skin, shade) {
    m.oval(x, y, z, 0.16, 0.2, 0.15, shade);
    m.oval(x, y - 0.02, z + 0.09, 0.138, 0.155, 0.105, skin);
    m.oval(x, y - 0.015, z + 0.18, 0.038, 0.052, 0.045, skin);
  }

  function arm(m, trail, shoulder, elbow, hand, sleeve, cuff, skin, r = [0.11, 0.085, 0.062]) {
    trail(m, [shoulder, elbow, hand], r, sleeve);
    const wrist = elbow.map((v, i) => v * 0.3 + hand[i] * 0.7);
    m.rod(wrist, hand, r[2] * 1.32, r[2] * 1.1, cuff, 8);
    m.oval(...hand, 0.072, 0.076, 0.07, skin);
  }

  sculptures['pirate-captain'] = (m, { trail, spike, metal }) => {
    const coat = '#b02e2e';
    const gold = metal('#d4a843');
    const dark = '#2b2c36';
    const skin = '#c78f71';
    const cream = '#f2ead7';
    const steel = metal('#d2dcde');

    // Piernas en zancada y botas altas oscuras con vuelta dorada.
    for (const s of sides) {
      const stride = s < 0 ? 0.15 : -0.11;
      const hip = [s * 0.13, 0.98, 0];
      const knee = [s * 0.19, 0.61, stride + 0.07];
      const ankle = [s * 0.22, 0.26, stride];
      trail(m, [hip, knee, ankle], [0.115, 0.092, 0.078], dark);
      m.rod(knee, ankle, 0.098, 0.086, dark, 8);
      m.oval(knee[0], knee[1] + 0.02, knee[2], 0.106, 0.04, 0.102, gold);
      m.oval(ankle[0], 0.23, stride + 0.075, 0.102, 0.075, 0.158, dark);
    }

    // Levita larga carmesí abierta al frente, con cintura marcada y faldones al vuelo.
    m.form(
      0,
      0.98,
      -0.02,
      [
        [0, 0.23, 0.16],
        [0.18, 0.195, 0.145],
        [0.44, 0.285, 0.185],
        [0.58, 0.23, 0.15],
      ],
      coat,
      10,
    );
    // Pechera crema, cinturón frontal y solapas con galones dorados.
    m.oval(0, 1.36, 0.125, 0.115, 0.18, 0.07, cream);
    m.oval(0, 1.07, 0.05, 0.22, 0.05, 0.14, dark);
    m.oval(0, 1.075, 0.185, 0.068, 0.052, 0.028, gold);
    m.membrane([-0.12, 0.96, -0.2], [0.12, 0.96, -0.2], [0, 0.42, -0.38], coat);
    for (const s of sides) {
      m.rod([s * 0.145, 1.5, 0.125], [s * 0.105, 1.12, 0.175], 0.038, 0.032, gold, 6);
      m.oval(s * 0.26, 1.49, 0, 0.12, 0.08, 0.115, coat);
      m.rod([s * 0.2, 1.56, 0.02], [s * 0.34, 1.51, 0.01], 0.036, 0.03, gold, 6);
      // Faldón largo de la levita desde la cintura hasta media pantorrilla.
      const waist = [s * 0.16, 1.06, 0.1];
      const hipSide = [s * 0.28, 0.98, -0.06];
      const back = [s * 0.12, 0.96, -0.2];
      const frontHem = [s * 0.26, 0.44, 0.06];
      const backHem = [s * 0.38, 0.4, -0.34];
      const tailCenter = [0, 0.42, -0.38];
      m.membrane(waist, hipSide, frontHem, coat);
      m.membrane(hipSide, backHem, frontHem, coat);
      m.membrane(hipSide, back, backHem, coat);
      m.membrane(back, tailCenter, backHem, coat);
      m.rod(waist, frontHem, 0.025, 0.022, gold, 6);
    }

    // Cabeza con melena oscura recogida hacia atrás para dejar el rostro despejado.
    m.rod([0, 1.55, 0.01], [0, 1.72, 0.05], 0.075, 0.07, skin);
    face(m, [0, 1.81, 0.09], skin, '#9c6c58');
    m.oval(0, 1.76, -0.08, 0.155, 0.19, 0.115, dark);
    for (const s of sides) spike(m, [s * 0.12, 1.84, 0.02], [s * 0.22, 1.52, -0.14], 0.075, dark);

    // Sombrero tricornio ancho con borde dorado y pluma crema prominente.
    const brimY = 1.92;
    const crown = [0, 2.02, 0.01];
    m.form(
      0,
      1.91,
      0.01,
      [
        [0, 0.21, 0.21],
        [0.14, 0.19, 0.19],
        [0.2, 0.13, 0.13],
      ],
      dark,
      12,
    );
    const corners = [
      [0, brimY + 0.09, 0.39],
      [-0.41, brimY + 0.11, -0.22],
      [0.41, brimY + 0.11, -0.22],
    ];
    for (let i = 0; i < 3; i++) {
      const a = corners[i];
      const b = corners[(i + 1) % 3];
      const mid = [(a[0] + b[0]) * 0.5, brimY + 0.04, (a[2] + b[2]) * 0.5];
      m.membrane(crown, a, mid, dark);
      m.membrane(crown, mid, b, dark);
      m.membrane(a, mid, [a[0] * 0.45, brimY - 0.02, a[2] * 0.45], dark);
      m.membrane(mid, b, [b[0] * 0.45, brimY - 0.02, b[2] * 0.45], dark);
      m.rod(a, mid, 0.026, 0.024, gold, 6);
      m.rod(mid, b, 0.024, 0.026, gold, 6);
    }
    const plume = [
      [-0.17, 2.05, -0.02],
      [-0.36, 2.3, -0.12],
      [-0.5, 2.48, -0.29],
      [-0.58, 2.49, -0.49],
    ];
    trail(m, plume, [0.045, 0.068, 0.056, 0.01], cream);
    for (const s of sides) {
      m.membrane(plume[0], [-0.25, 2.44, -0.14 + s * 0.1], plume[2], cream);
      m.membrane(plume[1], [-0.55, 2.34, -0.28 + s * 0.09], plume[3], cream);
    }

    // Brazo derecho alzado hacia afuera con sable curvo y cazoleta dorada, sin tapar el sombrero.
    const rHand = [0.51, 1.44, 0.28];
    arm(m, trail, [0.27, 1.49, 0], [0.45, 1.24, 0.1], rHand, coat, gold, skin);
    m.rod([0.49, 1.35, 0.25], [0.54, 1.54, 0.31], 0.032, 0.032, dark, 6);
    m.oval(0.54, 1.52, 0.32, 0.095, 0.075, 0.085, gold);
    trail(
      m,
      [
        [0.53, 1.55, 0.31],
        [0.64, 1.83, 0.37],
        [0.69, 2.13, 0.39],
        [0.57, 2.34, 0.32],
      ],
      [0.046, 0.054, 0.042, 0.006],
      steel,
    );

    // Brazo izquierdo extendido hacia afuera apuntando una pistola corta de latón.
    const lHand = [-0.52, 1.3, 0.28];
    arm(m, trail, [-0.27, 1.49, 0], [-0.43, 1.24, 0.06], lHand, coat, gold, skin);
    m.rod([-0.5, 1.24, 0.24], [-0.56, 1.36, 0.36], 0.042, 0.038, dark, 6);
    m.rod([-0.55, 1.36, 0.34], [-0.66, 1.4, 0.62], 0.046, 0.06, gold, 8);
    m.oval(-0.66, 1.4, 0.63, 0.044, 0.044, 0.025, dark);
  };

  sculptures['storm-mage'] = (m, { trail, spike, metal, glow }) => {
    const robe = '#243b55';
    const silver = metal('#c8d6e2');
    const wood = '#4b3428';
    const hair = '#eef4f8';
    const skin = '#c28d72';
    const spark = glow('#66d9ef', 0.72);
    const core = glow('#e0fbff', 0.92);

    // Túnica naval amplia hasta el tobillo, con caída hacia atrás y ribete plateado.
    m.form(
      0,
      0.22,
      -0.02,
      [
        [0, 0.4, 0.29, -0.05, -0.06],
        [0.2, 0.37, 0.26, -0.03, -0.04],
        [0.56, 0.27, 0.21, -0.01, -0.02],
        [0.88, 0.21, 0.16],
        [1.18, 0.29, 0.18],
        [1.34, 0.24, 0.16],
      ],
      robe,
      12,
    );
    // Ribete plateado en el bajo, solapas en V, cuello y cinturón.
    m.form(
      0,
      0.22,
      -0.02,
      [
        [0, 0.415, 0.305, -0.05, -0.06],
        [0.07, 0.405, 0.295, -0.045, -0.055],
      ],
      silver,
      12,
    );
    m.oval(0, 1.07, 0, 0.23, 0.048, 0.174, silver);
    m.oval(0, 1.49, 0.02, 0.285, 0.055, 0.195, silver);
    for (const s of sides) m.rod([s * 0.12, 1.51, 0.14], [s * 0.045, 1.1, 0.175], 0.034, 0.028, silver, 6);
    m.rod([0, 1.07, 0.172], [-0.03, 0.3, 0.215], 0.036, 0.044, silver, 6);

    // Capucha bajada sobre los hombros y la nuca.
    m.form(
      0,
      1.54,
      -0.11,
      [
        [0, 0.27, 0.2],
        [0.1, 0.25, 0.19, 0, -0.04],
        [0.18, 0.14, 0.12, 0, -0.08],
      ],
      robe,
      10,
    );
    m.rod([-0.22, 1.56, 0.04], [0, 1.54, 0.17], 0.028, 0.028, silver, 6);
    m.rod([0.22, 1.56, 0.04], [0, 1.54, 0.17], 0.028, 0.028, silver, 6);

    // Cabeza descubierta y melena blanca agitada por el viento marino.
    m.rod([0, 1.58, 0.02], [0, 1.75, 0.06], 0.072, 0.07, skin);
    face(m, [0, 1.83, 0.09], skin, '#966b5b');
    m.oval(0, 1.96, 0.02, 0.18, 0.118, 0.16, hair);
    m.oval(0, 1.86, -0.05, 0.175, 0.16, 0.135, hair);
    for (const [tip, r] of [
      [[-0.38, 2.02, -0.14], 0.095],
      [[-0.45, 1.84, -0.22], 0.105],
      [[-0.3, 1.66, -0.26], 0.09],
      [[0.22, 1.92, -0.1], 0.075],
    ])
      spike(m, [0, 1.9, 0.0], tip, r, hair);

    // Brazo derecho sujeta el báculo; brazo izquierdo alzado conjurando chispas.
    const staffHand = [0.5, 1.44, 0.28];
    arm(m, trail, [0.27, 1.49, 0], [0.43, 1.24, 0.09], staffHand, robe, silver, skin);
    const castHand = [-0.46, 1.56, 0.34];
    arm(m, trail, [-0.27, 1.49, 0], [-0.45, 1.32, 0.1], castHand, robe, silver, skin);

    // Báculo de madera oscura rematado con astrolabio plateado y orbe de tormenta.
    const staffBase = [0.54, 0.21, 0.31];
    const staffTop = [0.51, 2.1, 0.27];
    m.rod(staffBase, staffTop, 0.045, 0.042, wood, 8);
    const orb = [0.51, 2.34, 0.27];
    m.oval(...staffTop, 0.075, 0.055, 0.075, silver);
    m.oval(...orb, 0.115, 0.115, 0.115, spark);
    m.oval(...orb, 0.065, 0.065, 0.065, core);

    // Dos anillos de astrolabio cruzados alrededor del orbe.
    const ring = (pts, color) => {
      for (let i = 0; i < pts.length; i++) m.rod(pts[i], pts[(i + 1) % pts.length], 0.022, 0.022, color, 6);
    };
    const rOuter = 0.2;
    ring(
      Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return [orb[0] + rOuter * Math.cos(a), orb[1] + rOuter * Math.sin(a), orb[2] + 0.04 * Math.sin(a)];
      }),
      silver,
    );
    ring(
      Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return [orb[0] + 0.06 * Math.cos(a), orb[1] + 0.17 * Math.sin(a), orb[2] + 0.17 * Math.cos(a)];
      }),
      silver,
    );
    // Chispas celestes en la punta del báculo y sobre la mano que conjura.
    for (const [dx, dy, dz] of [
      [0.22, 0.24, 0.06],
      [-0.24, 0.18, -0.04],
      [0.08, 0.3, -0.14],
    ])
      spike(m, orb, [orb[0] + dx, orb[1] + dy, orb[2] + dz], 0.042, core);

    const spell = [-0.5, 1.72, 0.37];
    m.oval(...spell, 0.095, 0.095, 0.095, spark);
    m.oval(...spell, 0.05, 0.05, 0.05, core);
    for (const [dx, dy, dz] of [
      [-0.18, 0.16, 0.06],
      [0.06, 0.22, 0.1],
      [-0.14, -0.06, 0.18],
    ])
      spike(m, spell, [spell[0] + dx, spell[1] + dy, spell[2] + dz], 0.036, core);
  };

  sculptures['river-troll'] = (m, { trail, spike, eyes, metal, glow }) => {
    const deep = '#3a5a40';
    const mottling = '#588157';
    const kelp = '#667d3d';
    const claw = '#d4c8a8';
    const iron = metal('#7c8791');

    // Piernas largas y torcidas en postura asimétrica agazapada.
    for (const s of sides) {
      const forward = s < 0 ? 0.16 : -0.12;
      const hip = [s * 0.2, 0.92, -0.1];
      const knee = [s * 0.3, 0.56, 0.14 + forward];
      const ankle = [s * 0.32, 0.26, -0.02 + forward];
      trail(m, [hip, knee, ankle], [0.16, 0.135, 0.11], deep);
      m.oval(knee[0], knee[1] + 0.04, knee[2] + 0.03, 0.12, 0.12, 0.11, mottling);
      m.oval(ankle[0], 0.23, ankle[2] + 0.07, 0.135, 0.075, 0.19, deep);
      for (const dx of [-0.06, 0, 0.06])
        spike(m, [ankle[0] + dx, 0.23, ankle[2] + 0.2], [ankle[0] + dx * 1.2, 0.19, ankle[2] + 0.32], 0.028, claw);
    }

    // Torso muy encorvado hacia adelante, con manchas verde pantano.
    trail(
      m,
      [
        [0, 0.94, -0.14],
        [0, 1.24, -0.02],
        [0, 1.5, 0.18],
      ],
      [0.24, 0.3, 0.35],
      deep,
    );
    m.oval(0, 1.54, 0.04, 0.41, 0.27, 0.29, deep);
    m.oval(0, 1.32, 0.22, 0.25, 0.2, 0.14, mottling);
    m.oval(0.14, 1.62, -0.08, 0.24, 0.18, 0.2, mottling);
    m.oval(-0.18, 1.48, -0.14, 0.2, 0.18, 0.18, mottling);

    // Cabeza baja adelantada, arco ciliar pesado, nariz ganchuda y orejas largas.
    m.oval(0, 1.56, 0.36, 0.2, 0.19, 0.2, deep);
    m.oval(0, 1.67, 0.38, 0.18, 0.08, 0.14, mottling);
    eyes(m, 0, 1.61, 0.52, 0.085, 0.032, glow('#ebc154', 0.72));
    // Nariz ganchuda curva hacia abajo.
    trail(
      m,
      [
        [0, 1.63, 0.5],
        [0, 1.6, 0.65],
        [0, 1.46, 0.64],
        [0, 1.37, 0.56],
      ],
      [0.068, 0.055, 0.038, 0.015],
      mottling,
    );
    m.oval(0, 1.44, 0.49, 0.13, 0.06, 0.09, deep);
    for (const s of sides) {
      spike(m, [s * 0.08, 1.46, 0.54], [s * 0.09, 1.55, 0.56], 0.025, claw);
      spike(m, [s * 0.17, 1.62, 0.3], [s * 0.38, 1.72, 0.1], 0.075, deep);
    }

    // Algas húmedas colgando en tiras sinuosas sobre los hombros, los brazos y la espalda.
    for (const [pts, radii] of [
      [
        [
          [-0.22, 1.72, 0.14],
          [-0.35, 1.56, 0.18],
          [-0.4, 1.34, 0.22],
          [-0.36, 1.12, 0.25],
        ],
        [0.046, 0.04, 0.032, 0.01],
      ],
      [
        [
          [-0.34, 1.7, 0.02],
          [-0.47, 1.5, 0.04],
          [-0.53, 1.28, -0.02],
          [-0.5, 1.08, -0.06],
        ],
        [0.048, 0.042, 0.034, 0.01],
      ],
      [
        [
          [-0.18, 1.71, -0.14],
          [-0.23, 1.5, -0.26],
          [-0.21, 1.26, -0.29],
          [-0.25, 1.04, -0.32],
        ],
        [0.046, 0.04, 0.032, 0.01],
      ],
      [
        [
          [0.22, 1.72, 0.14],
          [0.35, 1.56, 0.18],
          [0.39, 1.34, 0.22],
          [0.35, 1.12, 0.24],
        ],
        [0.046, 0.04, 0.032, 0.01],
      ],
      [
        [
          [0.34, 1.7, -0.02],
          [0.47, 1.5, -0.04],
          [0.52, 1.28, -0.09],
          [0.48, 1.06, -0.13],
        ],
        [0.048, 0.042, 0.034, 0.01],
      ],
      [
        [
          [0.16, 1.71, -0.14],
          [0.2, 1.5, -0.26],
          [0.18, 1.26, -0.29],
          [0.22, 1.04, -0.32],
        ],
        [0.046, 0.04, 0.032, 0.01],
      ],
      [
        [
          [0, 1.72, -0.18],
          [-0.03, 1.48, -0.3],
          [0.03, 1.24, -0.33],
          [0, 1.02, -0.35],
        ],
        [0.05, 0.044, 0.036, 0.012],
      ],
    ])
      trail(m, pts, radii, kelp);

    // Brazos largos y garras de hueso largas.
    const rShoulder = [0.38, 1.56, 0.08];
    const rElbow = [0.54, 1.18, 0.22];
    const rHand = [0.46, 0.88, 0.48];
    trail(m, [rShoulder, rElbow, rHand], [0.16, 0.125, 0.105], deep);
    m.oval(0.49, 1.04, 0.36, 0.11, 0.12, 0.11, mottling);
    m.oval(...rHand, 0.115, 0.11, 0.115, deep);
    for (const dx of [-0.065, 0, 0.065])
      spike(
        m,
        [rHand[0] + dx, rHand[1] - 0.03, rHand[2] + 0.07],
        [rHand[0] + dx * 1.3, rHand[1] - 0.22, rHand[2] + 0.2],
        0.035,
        claw,
      );

    // Brazo izquierdo alzado hacia afuera con grillete roto y cadena colgando libre en la silueta.
    const lShoulder = [-0.38, 1.56, 0.08];
    const lElbow = [-0.58, 1.28, 0.14];
    const lHand = [-0.58, 1.18, 0.38];
    trail(m, [lShoulder, lElbow, lHand], [0.16, 0.125, 0.105], deep);
    m.oval(-0.58, 1.24, 0.26, 0.11, 0.12, 0.11, mottling);
    m.oval(...lHand, 0.115, 0.11, 0.115, deep);
    for (const dx of [-0.065, 0, 0.065])
      spike(
        m,
        [lHand[0] + dx, lHand[1] - 0.03, lHand[2] + 0.07],
        [lHand[0] + dx * 1.3, lHand[1] - 0.2, lHand[2] + 0.21],
        0.035,
        claw,
      );

    // Grillete grueso en la muñeca izquierda y cadena rota colgando hacia afuera.
    const cuff = [-0.58, 1.22, 0.31];
    m.rod([-0.58, 1.25, 0.27], [-0.58, 1.19, 0.35], 0.135, 0.135, iron, 10);
    m.oval(cuff[0] - 0.11, cuff[1] - 0.03, cuff[2] + 0.02, 0.055, 0.055, 0.055, iron);
    for (let i = 0; i < 4; i++) {
      const y = 1.07 - i * 0.12;
      const x = -0.71 - i * 0.025;
      const z = 0.33 - i * 0.015;
      m.oval(x, y, z, i % 2 ? 0.056 : 0.03, 0.078, i % 2 ? 0.03 : 0.056, iron);
    }
  };
})(globalThis);
