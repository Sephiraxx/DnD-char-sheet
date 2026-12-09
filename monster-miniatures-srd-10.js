/* Esculturas del SRD: feéricos, plantas y celestiales (lote 10). */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];
  const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
  const mirror = ([x, y, z], side) => [side * x, y, z];

  // Lámina con nervadura y dos caras visibles, para hojas, aletas y alas de insecto.
  function vane(m, base, tip, width, color, edge = color, cover) {
    const mid = mix(base, tip, 0.48);
    const a = mid.map((n, i) => n + width[i]);
    const b = mid.map((n, i) => n - width[i]);
    const keel = [mid[0], mid[1] + 0.033, mid[2] + 0.047];
    m.membrane(base, a, keel, cover ?? color);
    m.membrane(base, keel, b, cover ?? edge);
    m.membrane(tip, keel, a, color);
    m.membrane(tip, b, keel, edge);
    m.membrane(base, b, a, cover ?? edge);
    m.membrane(tip, a, b, color);
  }

  // Ala de plumas en abanico: un hueso cubierto y plumas que salen de él hasta cada punta.
  function featherFan(m, side, base, wrist, tips, cover, feathers, scale = 1) {
    const a = mirror(base, side);
    const b = mirror(wrist, side);
    m.rod(a, b, 0.126 * scale, 0.056 * scale, cover, 8);
    for (const [i, tip] of tips.entries()) {
      const joint = mix(b, a, 0.04 + i * 0.112);
      const end = mirror(tip, side);
      const width = mirror([(0.062 - i * 0.004) * scale, 0.09 * scale, 0.073 * scale], side);
      vane(m, joint, end, width, feathers[i % feathers.length], feathers[(i + 1) % feathers.length], cover);
    }
  }

  function batWing(m, side, joint, wrist, tips, rib, skin) {
    const shoulder = mirror(joint, side);
    const knuckle = mirror(wrist, side);
    const fingers = tips.map(tip => mirror(tip, side));
    m.membrane(shoulder, knuckle, fingers.at(-1), skin);
    m.rod(shoulder, knuckle, 0.05, 0.032, rib, 7);
    for (let i = 1; i < fingers.length; i++) {
      const a = fingers[i - 1];
      const b = fingers[i];
      const scallop = a.map((value, axis) => (value + b[axis]) * 0.35 + knuckle[axis] * 0.3);
      m.membrane(knuckle, a, scallop, skin);
      m.membrane(knuckle, scallop, b, skin);
      m.rod(knuckle, a, 0.026, 0.006, rib, 6);
    }
  }

  // Mata de follaje: cuatro óvalos superpuestos, el último con el tono claro arriba.
  function tuft(m, [x, y, z], [w, h, d], color, top) {
    m.oval(x, y, z, w, h, d, color);
    m.oval(x - w * 0.55, y - h * 0.07, z + d * 0.42, w * 0.73, h * 0.84, d * 0.68, color);
    m.oval(x + w * 0.51, y + h * 0.29, z - d * 0.34, w * 0.59, h * 0.86, d * 0.79, color);
    m.oval(x + w * 0.25, y + h * 0.57, z + d * 0.37, w * 0.46, h * 0.62, d * 0.59, top);
  }

  // Seta con pie, láminas y sombrero, apoyada en el suelo.
  function mushroom(m, [x, y, z], height, radius, stalk, gills, cap) {
    m.form(
      x,
      y,
      z,
      [
        [0, radius * 0.42, radius * 0.42],
        [height * 0.15, radius * 0.3, radius * 0.3],
        [height * 0.85, radius * 0.27, radius * 0.27],
      ],
      stalk,
      10,
    );
    m.oval(x, y + height * 0.86, z, radius * 0.92, radius * 0.12, radius * 0.92, gills);
    m.form(
      x,
      y + height * 0.84,
      z,
      [
        [0, radius * 0.96, radius * 0.96],
        [radius * 0.22, radius, radius],
        [radius * 0.5, radius * 0.78, radius * 0.78],
        [radius * 0.72, radius * 0.4, radius * 0.4],
        [radius * 0.8, radius * 0.05, radius * 0.05],
      ],
      cap,
      12,
    );
  }

  sculptures['awakened-shrub'] = (m, { trail, eyes, glow }) => {
    const twig = '#76533a';
    const leaf = '#4f7a3c';
    const tips = '#8fae4c';
    const hollow = '#2f3328';
    const berry = glow('#d6463c', 0.5);
    for (const side of sides) {
      const z = side < 0 ? 0.12 : -0.08;
      const knee = [side * 0.2, 0.52, z + 0.06];
      const ankle = [side * 0.25, 0.26, z];
      trail(m, [[side * 0.12, 0.86, -0.02], knee, ankle], [0.1, 0.075, 0.06], twig);
      for (const toe of [-1, 0, 1])
        trail(m, [ankle, [ankle[0] + toe * 0.12, 0.21, ankle[2] + 0.12 - Math.abs(toe) * 0.04]], [0.05, 0.012], twig);
      const shoulder = [side * 0.32, 1.12, 0.02];
      const elbow = side < 0 ? [-0.55, 1.02, 0.2] : [0.56, 1.36, 0.12];
      const hand = side < 0 ? [-0.62, 1.12, 0.42] : [0.66, 1.66, 0.28];
      trail(m, [shoulder, elbow, hand], [0.075, 0.055, 0.04], twig);
      for (const finger of [-1, 0, 1])
        trail(
          m,
          [
            hand,
            [hand[0] + side * 0.1 + finger * 0.03, hand[1] + 0.13 + finger * 0.04, hand[2] + 0.06 + finger * 0.07],
          ],
          [0.034, 0.006],
          twig,
        );
      tuft(m, [side * 0.53, side < 0 ? 1.1 : 1.36, 0.14], [0.13, 0.1, 0.11], leaf, tips);
    }
    tuft(m, [0, 1.16, -0.04], [0.42, 0.34, 0.38], leaf, tips);
    tuft(m, [-0.12, 1.42, -0.12], [0.3, 0.22, 0.28], leaf, tips);
    tuft(m, [0.18, 1.0, 0.16], [0.26, 0.2, 0.22], leaf, tips);
    m.oval(0, 1.24, 0.47, 0.17, 0.11, 0.07, hollow);
    eyes(m, 0, 1.26, 0.52, 0.075, 0.045, glow('#e3e36a', 0.75));
    for (const [x, y, z] of [
      [-0.3, 1.36, 0.22],
      [0.32, 1.22, 0.24],
      [-0.06, 1.62, 0.02],
      [0.2, 0.92, 0.36],
    ])
      m.oval(x, y, z, 0.075, 0.07, 0.07, berry);
  };

  sculptures['awakened-tree'] = (m, { trail, spike }) => {
    const bark = '#7a6553';
    const ridge = '#a48d72';
    const hollow = '#352a2b';
    const leaf = '#5f8a3b';
    const tips = '#a4b551';
    const autumn = '#c08a3a';
    m.form(
      0,
      0.3,
      -0.06,
      [
        [0, 0.48, 0.44],
        [0.3, 0.36, 0.33],
        [0.8, 0.3, 0.28, 0.02, 0.04],
        [1.4, 0.3, 0.27, -0.04, 0.1],
        [1.85, 0.27, 0.24, 0.03, 0.06],
        [2.2, 0.2, 0.18, 0.06, -0.04],
      ],
      bark,
      10,
    );
    for (const [x, z, height] of [
      [-0.14, 0.28, 0.9],
      [0.16, 0.3, 1.2],
      [0.3, -0.04, 1.6],
      [-0.31, -0.02, 1.4],
    ])
      m.rod([x, 0.5, z], [x * 0.85, 0.5 + height, z * 0.8 + 0.04], 0.06, 0.03, ridge, 6);
    // Nudo del rostro: boca hueca y dos ojos hundidos, sin brillo.
    m.oval(-0.02, 1.36, 0.36, 0.13, 0.1, 0.05, hollow);
    for (const side of sides) m.oval(side * 0.11 - 0.02, 1.64, 0.32, 0.07, 0.055, 0.05, hollow);
    m.oval(-0.02, 1.76, 0.29, 0.2, 0.05, 0.05, ridge);
    // Raíces que hacen de patas.
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const c = Math.cos(a),
        s = Math.sin(a);
      trail(
        m,
        [
          [c * 0.32, 0.6, s * 0.3 - 0.06],
          [c * 0.62, 0.42, s * 0.6 - 0.06],
          [c * 0.86, 0.24, s * 0.82 - 0.06],
          [c * 1.02, 0.2, s * 0.98 - 0.06],
        ],
        [0.15, 0.11, 0.07, 0.01],
        i % 2 ? bark : ridge,
      );
    }
    // Ramas como brazos, abiertas hacia adelante.
    for (const side of sides) {
      const shoulder = [side * 0.2, 1.95, -0.02];
      const elbow = [side * 0.78, side < 0 ? 2.05 : 2.2, 0.08];
      const hand = side < 0 ? [-1.08, 1.62, 0.5] : [1.06, 2.05, 0.55];
      trail(m, [shoulder, elbow, hand], [0.17, 0.11, 0.07], bark);
      for (const finger of [-1, 0, 1])
        trail(
          m,
          [
            hand,
            [hand[0] + side * 0.08 + finger * 0.06, hand[1] - 0.12, hand[2] + 0.16 + finger * 0.04],
            [hand[0] + side * 0.06 + finger * 0.14, hand[1] - 0.3, hand[2] + 0.26 + finger * 0.06],
          ],
          [0.06, 0.04, 0.006],
          ridge,
        );
      spike(m, elbow, [elbow[0] + side * 0.12, elbow[1] + 0.34, elbow[2] - 0.12], 0.07, bark);
      tuft(m, [elbow[0] + side * 0.05, elbow[1] + 0.3, elbow[2] - 0.12], [0.22, 0.12, 0.18], leaf, tips);
    }
    // Copa única y ancha, echada hacia atrás para dejar ver el rostro.
    for (const [x, y, z, w, h, d, top] of [
      [0, 2.62, -0.34, 0.62, 0.28, 0.52, tips],
      [-0.6, 2.48, -0.2, 0.42, 0.22, 0.38, tips],
      [0.6, 2.52, -0.24, 0.44, 0.22, 0.38, autumn],
      [0.04, 2.92, -0.46, 0.44, 0.2, 0.36, tips],
      [-0.34, 2.4, -0.72, 0.42, 0.2, 0.34, autumn],
      [0.38, 2.34, -0.7, 0.4, 0.2, 0.32, tips],
    ])
      tuft(m, [x, y, z], [w, h, d], leaf, top);
  };

  sculptures.shrieker = (m, { glow }) => {
    const stalk = '#ddcfae';
    const gills = '#8a5e48';
    const cap = '#b8623a';
    const spots = '#efe1b4';
    const mouth = '#3b2430';
    // Pie alto y grueso, sombrero ancho pero sin tapar la boca.
    m.form(
      0,
      0.19,
      0,
      [
        [0, 0.3, 0.3],
        [0.12, 0.22, 0.22],
        [0.6, 0.17, 0.17],
        [1.1, 0.16, 0.16],
      ],
      stalk,
      10,
    );
    m.oval(0, 1.3, 0, 0.44, 0.07, 0.44, gills);
    m.form(
      0,
      1.27,
      -0.02,
      [
        [0, 0.44, 0.44],
        [0.12, 0.48, 0.48],
        [0.26, 0.4, 0.4],
        [0.38, 0.22, 0.22],
        [0.44, 0.04, 0.04],
      ],
      cap,
      12,
    );
    for (const [x, z, r] of [
      [-0.2, 0.18, 0.09],
      [0.24, 0.08, 0.085],
      [0.02, -0.26, 0.09],
      [0.04, 0.02, 0.08],
    ]) {
      const rho = Math.hypot(x, z + 0.02);
      const y = 1.27 + (rho < 0.22 ? 0.38 + ((0.22 - rho) / 0.18) * 0.06 : 0.26 + ((0.4 - rho) / 0.18) * 0.12);
      m.oval(x, y, z - 0.02, r, r * 0.45, r, spots);
    }
    // La boca abierta en el pie: el grito.
    m.oval(0, 0.62, 0.15, 0.11, 0.16, 0.06, mouth);
    m.oval(0, 0.62, 0.18, 0.07, 0.11, 0.03, glow('#d65b6a', 0.45));
    for (const side of sides) m.oval(side * 0.08, 0.86, 0.14, 0.04, 0.05, 0.03, mouth);
    mushroom(m, [0.36, 0.19, 0.24], 0.44, 0.2, stalk, gills, cap);
    mushroom(m, [-0.38, 0.19, 0.0], 0.32, 0.16, stalk, gills, cap);
    m.oval(0.36, 0.6, 0.24, 0.07, 0.035, 0.07, spots);
  };

  sculptures['violet-fungus'] = (m, { trail, glow }) => {
    const violet = '#7b4a91';
    const lilac = '#b78cca';
    const stalk = '#cdb9c8';
    const gills = '#46284f';
    const rot = glow('#efa6f2', 0.5);
    m.form(
      0,
      0.19,
      0,
      [
        [0, 0.34, 0.32],
        [0.12, 0.24, 0.22],
        [0.42, 0.2, 0.19],
        [0.6, 0.24, 0.22],
      ],
      stalk,
      10,
    );
    m.oval(0, 0.82, 0, 0.42, 0.08, 0.4, gills);
    m.form(
      0,
      0.8,
      0,
      [
        [0, 0.44, 0.42],
        [0.14, 0.47, 0.44],
        [0.34, 0.38, 0.36, 0.02, -0.02],
        [0.5, 0.22, 0.22, 0.04, -0.04],
        [0.58, 0.04, 0.04, 0.05, -0.05],
      ],
      violet,
      12,
    );
    for (const [x, y, z, r] of [
      [-0.2, 1.12, 0.22, 0.1],
      [0.22, 1.1, 0.18, 0.09],
      [0.05, 1.28, -0.06, 0.11],
      [-0.26, 1.06, -0.2, 0.09],
      [0.3, 1.02, -0.2, 0.08],
    ])
      m.oval(x, y, z, r, r * 0.55, r, lilac);
    // Cuatro tallos que azotan hacia afuera y arriba.
    for (const [side, z, lift] of [
      [-1, 0.22, 0.6],
      [1, 0.26, 0.82],
      [-1, -0.26, 0.4],
      [1, -0.2, 0.5],
    ]) {
      const tendril = [
        [side * 0.3, 0.9, z * 0.6],
        [side * 0.58, 0.82 + lift * 0.2, z * 1.3],
        [side * 0.74, 0.92 + lift * 0.6, z * 1.6],
        [side * 0.62, 1.02 + lift, z * 1.9],
      ];
      trail(m, tendril, [0.075, 0.06, 0.045, 0.02], violet);
      m.oval(...tendril.at(-1), 0.055, 0.06, 0.055, rot);
      m.oval(...mix(tendril[2], tendril[3], 0.4), 0.045, 0.045, 0.045, lilac);
    }
    for (const [x, z] of [
      [-0.2, 0.28],
      [0.24, 0.22],
      [0.02, -0.32],
    ])
      trail(
        m,
        [
          [x * 0.5, 0.26, z * 0.5],
          [x * 1.3, 0.21, z * 1.3],
        ],
        [0.06, 0.01],
        stalk,
      );
  };

  sculptures['blink-dog'] = (m, { trail, spike, eyes, glow }) => {
    const coat = '#c99a4e';
    const back = '#8c6537';
    const cream = '#ead6a6';
    const nose = '#2f2628';
    const blink = { color: '#86b9ec', alpha: 0.42, layered: true, emission: 0.3 };
    // Eco del salto: la silueta que queda atrás al teletransportarse.
    m.oval(-0.2, 0.82, -0.62, 0.2, 0.18, 0.26, blink);
    m.oval(-0.2, 1.0, -0.34, 0.14, 0.13, 0.15, blink);
    spike(m, [-0.26, 1.08, -0.36], [-0.3, 1.3, -0.4], 0.05, blink);
    spike(m, [-0.14, 1.08, -0.36], [-0.1, 1.3, -0.4], 0.05, blink);
    m.oval(0, 0.7, -0.22, 0.2, 0.19, 0.28, coat);
    m.oval(0, 0.74, 0.14, 0.23, 0.22, 0.28, coat);
    m.oval(0, 0.86, -0.04, 0.17, 0.08, 0.4, back);
    m.oval(0, 0.62, 0.2, 0.15, 0.12, 0.2, cream);
    trail(
      m,
      [
        [0, 0.8, 0.3],
        [0, 0.98, 0.46],
      ],
      [0.16, 0.13],
      coat,
    );
    m.oval(0, 1.04, 0.52, 0.15, 0.14, 0.16, coat);
    m.oval(0, 0.98, 0.7, 0.085, 0.075, 0.13, cream);
    m.oval(0, 1.01, 0.82, 0.045, 0.04, 0.04, nose);
    eyes(m, 0, 1.1, 0.64, 0.08, 0.036, glow('#9fe4ff', 0.85));
    for (const side of sides) {
      spike(m, [side * 0.08, 1.12, 0.48], [side * 0.15, 1.38, 0.42], 0.07, back);
      const frontLead = side < 0 ? 0.14 : -0.02;
      const hindLead = side > 0 ? 0.1 : -0.06;
      const fPaw = [side * 0.17, 0.22, 0.28 + frontLead];
      const bPaw = [side * 0.16, 0.22, -0.36 + hindLead];
      trail(
        m,
        [[side * 0.15, 0.66, 0.22], [side * 0.17, 0.42, 0.26 + frontLead * 0.5], fPaw],
        [0.085, 0.06, 0.05],
        coat,
      );
      trail(
        m,
        [[side * 0.15, 0.64, -0.3], [side * 0.17, 0.42, -0.46 + hindLead * 0.4], bPaw],
        [0.09, 0.06, 0.05],
        coat,
      );
      for (const paw of [fPaw, bPaw]) m.oval(paw[0], 0.21, paw[2] + 0.04, 0.065, 0.045, 0.09, cream);
    }
    trail(
      m,
      [
        [0, 0.8, -0.46],
        [0.04, 0.92, -0.62],
        [0.08, 1.08, -0.7],
      ],
      [0.06, 0.05, 0.02],
      back,
    );
  };

  sculptures['green-hag'] = (m, { trail, spike, eyes, glow }) => {
    const skin = '#78a650';
    const hair = '#29332b';
    const dress = '#3f5236';
    const rags = '#6e5a3e';
    const staff = '#5a4330';
    const claw = '#e0d6b8';
    m.form(
      0,
      0.2,
      -0.06,
      [
        [0, 0.3, 0.24],
        [0.14, 0.31, 0.25],
        [0.5, 0.25, 0.19],
        [0.78, 0.21, 0.15],
      ],
      dress,
      9,
    );
    for (const [i, a] of [-2.4, -1.3, -0.2, 0.9, 2.0, 2.9].entries()) {
      const x = Math.sin(a) * 0.3;
      const z = Math.cos(a) * 0.24 - 0.06;
      vane(m, [x * 0.9, 0.5, z * 0.9], [x * 1.1, 0.22, z * 1.15], [0.06, 0.02, 0.04], i % 2 ? dress : rags);
    }
    m.oval(0, 1.12, -0.1, 0.27, 0.3, 0.24, dress);
    m.oval(0, 1.36, -0.06, 0.32, 0.22, 0.26, rags);
    m.rod([0, 1.4, 0.04], [0, 1.52, 0.26], 0.09, 0.085, skin);
    m.oval(0, 1.6, 0.3, 0.15, 0.17, 0.15, skin);
    m.oval(0, 1.48, 0.4, 0.09, 0.07, 0.08, skin);
    trail(
      m,
      [
        [0, 1.62, 0.42],
        [0, 1.56, 0.6],
        [0, 1.46, 0.6],
      ],
      [0.05, 0.045, 0.012],
      skin,
    );
    eyes(m, 0, 1.65, 0.42, 0.075, 0.034, glow('#f39a2c', 0.75));
    m.oval(0, 1.74, 0.24, 0.17, 0.1, 0.16, hair);
    for (const side of sides) {
      for (const [i, z] of [0.34, 0.2, 0.04, -0.12].entries())
        trail(
          m,
          [
            [side * (0.1 + i * 0.02), 1.76, z],
            [side * (0.2 + i * 0.03), 1.5, z - 0.06],
            [side * (0.22 + i * 0.03), 1.06 - i * 0.04, z - 0.04],
          ],
          [0.045, 0.04, 0.01],
          hair,
        );
      const shoulder = [side * 0.27, 1.34, 0];
      const elbow = side < 0 ? [-0.44, 1.06, 0.12] : [0.42, 1.2, 0.26];
      const hand = side < 0 ? [-0.46, 1.2, 0.4] : [0.42, 1.38, 0.56];
      trail(m, [shoulder, elbow, hand], [0.1, 0.06, 0.05], skin);
      m.oval(...shoulder, 0.13, 0.12, 0.12, rags);
      m.oval(...hand, 0.07, 0.07, 0.065, skin);
      if (side > 0)
        for (const [i, dx] of [-0.05, 0, 0.05].entries())
          spike(
            m,
            [hand[0] + dx, hand[1] + 0.04, hand[2] + 0.04],
            [hand[0] + dx * 2.4, hand[1] + 0.2 - i * 0.02, hand[2] + 0.16],
            0.03,
            claw,
          );
      m.oval(side * 0.15, 0.22, side < 0 ? 0.2 : 0.1, 0.09, 0.055, 0.12, '#4a3a2c');
    }
    // Bastón retorcido con un hongo pálido en la punta.
    m.rod([-0.48, 0.2, 0.46], [-0.46, 1.66, 0.38], 0.04, 0.035, staff, 7);
    trail(
      m,
      [
        [-0.46, 1.62, 0.38],
        [-0.38, 1.78, 0.36],
        [-0.46, 1.9, 0.34],
      ],
      [0.05, 0.05, 0.03],
      staff,
    );
    m.oval(-0.46, 1.42, 0.38, 0.11, 0.07, 0.11, '#6c8a42');
  };

  sculptures['sea-hag'] = (m, { trail, spike, eyes, glow }) => {
    const skin = '#8fa79d';
    const belly = '#b6c4b0';
    const kelp = '#3f5a37';
    const weed = '#6b7c40';
    const net = '#2f4b55';
    const fin = '#5f8a8c';
    m.form(
      0,
      0.2,
      -0.1,
      [
        [0, 0.32, 0.28],
        [0.12, 0.3, 0.26],
        [0.46, 0.24, 0.2],
        [0.66, 0.22, 0.17],
      ],
      net,
      8,
    );
    m.oval(0, 1.0, -0.06, 0.24, 0.27, 0.2, skin);
    m.oval(0, 1.0, 0.1, 0.15, 0.2, 0.1, belly);
    m.oval(0, 1.24, -0.04, 0.28, 0.16, 0.22, net);
    m.rod([0, 1.26, 0.04], [0, 1.36, 0.24], 0.085, 0.08, skin);
    m.oval(0, 1.42, 0.3, 0.16, 0.15, 0.15, skin);
    m.oval(0, 1.3, 0.38, 0.12, 0.06, 0.09, belly);
    m.rod([-0.08, 1.31, 0.46], [0.08, 1.31, 0.46], 0.022, 0.022, '#2a2a30', 5);
    eyes(m, 0, 1.47, 0.42, 0.075, 0.04, glow('#e8ecb0', 0.7));
    // Aleta dorsal sobre la cabeza y la espalda.
    vane(m, [0, 1.56, 0.36], [0, 1.6, -0.2], [0, 0.12, 0.02], fin);
    m.oval(0, 1.54, 0.22, 0.15, 0.08, 0.15, kelp);
    for (const side of sides) {
      for (const [i, z] of [0.3, 0.14, -0.02, -0.16].entries())
        trail(
          m,
          [
            [side * (0.1 + i * 0.02), 1.56, z],
            [side * (0.22 + i * 0.03), 1.24, z - 0.12],
            [side * (0.26 + i * 0.03), 0.7, z - 0.22],
            [side * (0.3 + i * 0.03), 0.24, z - 0.3],
          ],
          [0.045, 0.045, 0.035, 0.012],
          i % 2 ? weed : kelp,
        );
      const shoulder = [side * 0.25, 1.22, 0.02];
      const elbow = [side * 0.42, 0.98, 0.2];
      const hand = [side * 0.36, side < 0 ? 0.86 : 1.02, 0.5];
      trail(m, [shoulder, elbow, hand], [0.085, 0.055, 0.045], skin);
      vane(m, elbow, [side * 0.56, 1.1, 0.02], [0, 0.05, 0.04], fin);
      m.oval(...hand, 0.07, 0.06, 0.07, skin);
      const fingers = [-0.06, 0, 0.06].map(dx => [hand[0] + dx * 1.6, hand[1] - 0.06, hand[2] + 0.16]);
      m.membrane(hand, fingers[0], fingers[2], fin);
      for (const tip of fingers) spike(m, hand, tip, 0.028, belly);
      m.oval(side * 0.16, 0.22, side < 0 ? 0.16 : 0.06, 0.1, 0.05, 0.13, skin);
      m.oval(side * 0.2, 1.3, -0.04, 0.07, 0.06, 0.06, '#d8cfb2');
    }
  };

  sculptures.sprite = (m, { stand, trail, glow }) => {
    const skin = '#cf9f7c';
    const armor = '#5f9a48';
    const leaf = '#a6c45a';
    const hair = '#7a4630';
    const bow = '#7b4a2e';
    const wing = glow('#fbeaa8', 0.6);
    const vein = glow('#e9c46a', 0.5);
    stand(m, 0.98, 0, -0.06);
    m.oval(0, 1.06, -0.05, 0.1, 0.12, 0.08, armor);
    m.oval(0, 1.26, -0.02, 0.12, 0.16, 0.09, armor);
    vane(m, [0, 1.36, 0.06], [0, 1.1, 0.1], [0.07, 0, 0.02], leaf, armor);
    m.oval(0.01, 1.5, 0.05, 0.135, 0.145, 0.125, skin);
    m.oval(0.01, 1.61, -0.03, 0.14, 0.08, 0.12, hair);
    m.oval(-0.03, 1.54, -0.09, 0.11, 0.11, 0.08, hair);
    for (const side of sides) {
      // Orejas puntiagudas.
      trail(
        m,
        [
          [side * 0.11, 1.52, 0.02],
          [side * 0.22, 1.6, -0.03],
        ],
        [0.03, 0.006],
        skin,
      );
      const knee = [side * 0.1, 0.86, side < 0 ? 0.1 : -0.04];
      trail(
        m,
        [[side * 0.06, 1.04, -0.04], knee, [side * 0.14, side < 0 ? 0.68 : 0.8, side < 0 ? 0.02 : -0.22]],
        [0.05, 0.036, 0.02],
        side < 0 ? armor : skin,
      );
      const hinge = [side * 0.05, 1.34, -0.08];
      vane(m, hinge, [side * 0.82, 1.78, -0.4], [side * 0.07, -0.17, -0.02], wing, vein);
      vane(m, hinge, [side * 0.68, 1.04, -0.54], [side * 0.06, -0.14, 0.06], wing, vein);
    }
    // Arco en la mano izquierda, flecha tensada con la derecha.
    const grip = [-0.32, 1.28, 0.24];
    trail(m, [[-0.1, 1.38, 0], [-0.22, 1.32, 0.14], grip], [0.04, 0.034, 0.03], skin);
    trail(
      m,
      [
        [0.1, 1.38, 0],
        [0.18, 1.3, 0.08],
        [0.06, 1.32, 0.16],
      ],
      [0.04, 0.034, 0.03],
      skin,
    );
    trail(
      m,
      [[-0.28, 1.62, 0.12], [-0.36, 1.46, 0.24], grip, [-0.36, 1.1, 0.24], [-0.28, 0.94, 0.12]],
      [0.016, 0.03, 0.034, 0.03, 0.016],
      bow,
    );
    m.rod([-0.28, 1.62, 0.12], [0.06, 1.3, 0.16], 0.008, 0.008, '#efe6cf', 4);
    m.rod([0.06, 1.3, 0.16], [-0.28, 0.94, 0.12], 0.008, 0.008, '#efe6cf', 4);
    m.rod([0.06, 1.3, 0.16], [-0.48, 1.27, 0.3], 0.016, 0.016, '#c8b28a', 5);
    m.oval(-0.5, 1.27, 0.31, 0.036, 0.03, 0.03, glow('#d64a4a', 0.6));
  };

  sculptures.pseudodragon = (m, { stand, trail, spike, eyes, glow }) => {
    const scales = '#b86a3a';
    const belly = '#e6bd72';
    const skin = '#d79058';
    const horn = '#efe0bd';
    const dark = '#5a3428';
    stand(m, 0.84, 0, -0.04);
    m.oval(0, 0.98, -0.04, 0.15, 0.14, 0.24, scales);
    m.oval(0, 0.94, 0.06, 0.1, 0.1, 0.17, belly);
    trail(
      m,
      [
        [0, 1.02, 0.14],
        [0, 1.16, 0.26],
        [0, 1.26, 0.3],
      ],
      [0.1, 0.08, 0.075],
      scales,
    );
    m.oval(0, 1.3, 0.34, 0.13, 0.115, 0.135, scales);
    m.oval(0, 1.26, 0.48, 0.085, 0.07, 0.11, scales);
    m.oval(0, 1.22, 0.5, 0.06, 0.04, 0.09, belly);
    eyes(m, 0, 1.35, 0.44, 0.078, 0.04, glow('#ffc94a', 0.85));
    for (const side of sides) {
      trail(
        m,
        [
          [side * 0.06, 1.38, 0.32],
          [side * 0.1, 1.48, 0.22],
          [side * 0.11, 1.5, 0.12],
        ],
        [0.032, 0.022, 0.004],
        horn,
      );
      batWing(
        m,
        side,
        [0.08, 1.08, -0.02],
        [0.42, 1.38, -0.12],
        [
          [0.78, 1.42, -0.2],
          [0.7, 1.14, -0.28],
          [0.52, 0.94, -0.3],
          [0.26, 0.9, -0.22],
        ],
        scales,
        skin,
      );
      for (const z of [0.12, -0.2]) {
        const paw = [side * 0.13, 0.84, z + 0.08];
        trail(m, [[side * 0.1, 0.94, z], [side * 0.15, 0.86, z + 0.02], paw], [0.05, 0.04, 0.03], scales);
        m.oval(...paw, 0.035, 0.03, 0.045, dark);
      }
    }
    const tail = [
      [0, 0.98, -0.26],
      [0.06, 0.88, -0.46],
      [0.2, 0.78, -0.56],
      [0.36, 0.8, -0.5],
      [0.42, 0.94, -0.38],
    ];
    trail(m, tail, [0.07, 0.055, 0.04, 0.03, 0.022], scales);
    spike(m, tail.at(-1), [0.4, 1.1, -0.3], 0.05, dark);
  };

  sculptures.pegasus = (m, { trail, spike, eyes, metal }) => {
    const white = '#f3f0e8';
    const shade = '#d2d6de';
    const mane = '#dcb766';
    const hoof = metal('#d9aa52');
    const feathers = ['#fbf8ef', '#e8e4d8', '#d9dce3'];
    m.oval(0, 0.94, -0.12, 0.27, 0.24, 0.6, white);
    m.oval(0, 0.97, 0.3, 0.24, 0.27, 0.28, white);
    m.oval(0, 0.95, -0.47, 0.25, 0.25, 0.26, shade);
    trail(
      m,
      [
        [0, 0.97, 0.34],
        [0, 1.24, 0.43],
        [0, 1.54, 0.5],
      ],
      [0.2, 0.155, 0.14],
      white,
    );
    m.oval(0, 1.54, 0.56, 0.15, 0.165, 0.18, white);
    trail(
      m,
      [
        [0, 1.56, 0.58],
        [0, 1.45, 0.74],
        [0, 1.4, 0.82],
      ],
      [0.12, 0.105, 0.085],
      white,
    );
    m.oval(0, 1.4, 0.82, 0.095, 0.07, 0.1, shade);
    eyes(m, 0, 1.58, 0.67, 0.12, 0.034, '#3d3f52');
    for (const side of sides) spike(m, [side * 0.08, 1.64, 0.5], [side * 0.12, 1.84, 0.44], 0.055, shade);
    // Crin dorada que cae por el cuello.
    trail(
      m,
      [
        [0, 1.72, 0.48],
        [-0.05, 1.5, 0.34],
        [-0.1, 1.26, 0.27],
        [-0.12, 1.06, 0.1],
      ],
      [0.07, 0.085, 0.075, 0.02],
      mane,
    );
    for (const [from, to] of [
      [
        [-0.02, 1.68, 0.48],
        [-0.16, 1.5, 0.62],
      ],
      [
        [-0.05, 1.5, 0.36],
        [-0.26, 1.18, 0.3],
      ],
      [
        [-0.09, 1.3, 0.26],
        [-0.24, 0.98, 0.1],
      ],
    ])
      vane(m, from, to, [0.02, 0.04, 0.06], mane);
    for (const side of sides) {
      const front = side > 0 ? [0.2, 0.62, 0.66] : [-0.2, 0.23, 0.38];
      const knee = side > 0 ? [0.22, 0.74, 0.56] : [-0.22, 0.58, 0.4];
      const rear = [side * 0.2, 0.23, -0.44 - side * 0.12];
      trail(m, [[side * 0.16, 0.94, 0.32], knee, front], [0.12, 0.075, 0.055], white);
      trail(
        m,
        [[side * 0.17, 0.95, -0.46], [side * 0.24, 0.6, -0.36], [side * 0.21, 0.39, rear[2] - 0.03], rear],
        [0.145, 0.1, 0.062, 0.054],
        shade,
      );
      for (const [x, y, z] of [front, rear])
        m.form(
          x,
          y - 0.045,
          z + 0.03,
          [
            [0, 0.074, 0.096],
            [0.09, 0.058, 0.07],
          ],
          hoof,
          8,
        );
      // Alas emplumadas alzadas y echadas hacia atrás.
      featherFan(
        m,
        side,
        [0.14, 1.12, 0.12],
        [0.62, 1.78, -0.12],
        [
          [1.0, 2.2, -0.3],
          [1.02, 1.92, -0.46],
          [0.96, 1.64, -0.6],
          [0.84, 1.4, -0.66],
          [0.68, 1.22, -0.62],
          [0.5, 1.12, -0.52],
          [0.34, 1.1, -0.38],
        ],
        feathers[0],
        feathers,
        1.1,
      );
    }
    trail(
      m,
      [
        [0, 1.0, -0.7],
        [0.06, 0.8, -0.86],
        [0.16, 0.58, -0.92],
        [0.3, 0.4, -0.86],
      ],
      [0.09, 0.13, 0.11, 0.02],
      mane,
    );
  };

  sculptures.deva = (m, { trail, eyes, glow, metal }) => {
    const skin = '#8f97aa';
    const hair = '#f1eee4';
    const robe = '#efe6cf';
    const mantle = '#6b4f99';
    const gold = metal('#d4a64a');
    const bright = { ...metal('#f0c75a'), emission: 0.45 };
    const feathers = ['#f7f3e8', '#dcd8cc', '#e9e4d6'];
    m.form(
      0,
      0.2,
      -0.02,
      [
        [0, 0.3, 0.24],
        [0.1, 0.3, 0.24],
        [0.5, 0.22, 0.17],
        [0.82, 0.2, 0.15],
      ],
      robe,
      10,
    );
    m.form(
      0,
      0.98,
      -0.01,
      [
        [0, 0.2, 0.15],
        [0.26, 0.19, 0.14],
        [0.52, 0.27, 0.17],
        [0.62, 0.22, 0.13],
      ],
      gold,
      10,
    );
    m.oval(0, 1.0, 0, 0.23, 0.055, 0.17, mantle);
    // Banda violeta cruzada al pecho y caída por delante.
    m.rod([-0.22, 1.56, 0.1], [0.16, 1.04, 0.17], 0.06, 0.06, mantle, 7);
    vane(m, [0.04, 0.98, 0.18], [0.08, 0.48, 0.24], [0.08, 0, 0.01], mantle);
    m.rod([0, 1.58, 0.02], [0, 1.72, 0.05], 0.085, 0.075, skin);
    m.oval(0, 1.8, 0.06, 0.145, 0.175, 0.14, skin);
    m.oval(0, 1.9, -0.05, 0.15, 0.09, 0.13, hair);
    m.oval(0, 1.76, -0.09, 0.14, 0.16, 0.08, hair);
    m.oval(0, 1.93, 0.04, 0.16, 0.035, 0.13, gold);
    eyes(m, 0, 1.82, 0.19, 0.062, 0.026, glow('#f4f8ff', 0.8));
    for (const side of sides) {
      const shoulder = [side * 0.25, 1.52, 0.01];
      const elbow = side < 0 ? [-0.38, 1.22, 0.1] : [0.42, 1.42, 0.16];
      const hand = side < 0 ? [-0.36, 1.12, 0.36] : [0.48, 1.74, 0.3];
      trail(m, [shoulder, elbow, hand], [0.095, 0.07, 0.058], skin);
      m.oval(...shoulder, 0.13, 0.1, 0.12, gold);
      m.oval(...hand, 0.07, 0.07, 0.07, skin);
      m.oval(side * 0.15, 0.22, 0.14, 0.075, 0.05, 0.11, gold);
      featherFan(
        m,
        side,
        [0.14, 1.46, -0.2],
        [0.56, 1.98, -0.36],
        [
          [0.82, 2.42, -0.48],
          [0.92, 2.16, -0.6],
          [0.9, 1.86, -0.68],
          [0.8, 1.58, -0.7],
          [0.66, 1.32, -0.64],
          [0.5, 1.14, -0.54],
          [0.34, 1.04, -0.42],
        ],
        feathers[0],
        feathers,
      );
    }
    // Maza dorada alzada.
    m.rod([0.5, 1.5, 0.32], [0.46, 2.16, 0.26], 0.035, 0.035, '#8a6a4a', 7);
    m.oval(0.46, 2.22, 0.26, 0.12, 0.14, 0.12, bright);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      vane(m, [0.46, 2.12, 0.26], [0.46, 2.34, 0.26], [Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12], bright);
    }
  };

  sculptures.planetar = (m, { trail, spike, eyes, glow, metal }) => {
    const skin = '#4f9a68';
    const shade = '#3a7a52';
    const linen = '#f0ebdd';
    const silver = metal('#c9d3d8');
    const blade = metal('#eef3ee', 0.8, 0.2);
    const hilt = metal('#d6a84c');
    const feathers = ['#fbf8f0', '#e6e2d6', '#d6d8de'];
    m.form(
      0,
      0.62,
      -0.05,
      [
        [0, 0.34, 0.24],
        [0.14, 0.33, 0.24],
        [0.46, 0.27, 0.2],
        [0.6, 0.26, 0.19],
      ],
      linen,
      10,
    );
    m.form(
      0,
      1.18,
      0,
      [
        [0, 0.27, 0.19],
        [0.3, 0.27, 0.19],
        [0.62, 0.4, 0.23],
        [0.78, 0.28, 0.17],
      ],
      silver,
      10,
    );
    m.oval(0, 1.24, 0.02, 0.29, 0.07, 0.21, hilt);
    m.rod([0, 1.94, 0.01], [0, 2.1, 0.06], 0.12, 0.11, skin);
    m.oval(0, 2.2, 0.08, 0.17, 0.2, 0.17, skin);
    m.oval(0, 2.28, 0.04, 0.16, 0.13, 0.15, shade);
    eyes(m, 0, 2.21, 0.23, 0.07, 0.032, glow('#f8fff2', 0.85));
    for (const side of sides) {
      const z = side < 0 ? 0.14 : -0.1;
      const knee = [side * 0.2, 0.6, z + 0.06];
      const ankle = [side * 0.22, 0.28, z];
      trail(m, [[side * 0.15, 0.9, -0.03], knee, ankle], [0.13, 0.1, 0.08], skin);
      m.rod(knee, ankle, 0.095, 0.085, silver);
      m.oval(ankle[0], 0.25, z + 0.08, 0.1, 0.07, 0.15, silver);
      const shoulder = [side * 0.36, 1.84, 0.0];
      const elbow = [side * 0.44, 1.5, 0.2];
      const hand = [side * 0.1, 1.46, 0.46];
      trail(m, [shoulder, elbow, hand], [0.14, 0.1, 0.085], skin);
      m.oval(...shoulder, 0.18, 0.13, 0.17, silver);
      m.rod(mix(elbow, hand, 0.3), hand, 0.095, 0.085, silver);
      m.oval(...hand, 0.09, 0.09, 0.09, skin);
      featherFan(
        m,
        side,
        [0.18, 1.8, -0.2],
        [1.0, 2.3, -0.44],
        [
          [1.6, 2.42, -0.56],
          [1.58, 2.1, -0.74],
          [1.44, 1.8, -0.86],
          [1.24, 1.54, -0.9],
          [1.02, 1.34, -0.86],
          [0.78, 1.22, -0.74],
          [0.56, 1.2, -0.6],
        ],
        feathers[0],
        feathers,
        1.35,
      );
    }
    // Mandoble tomado con las dos manos, en guardia alta.
    m.rod([0, 1.36, 0.46], [0, 1.6, 0.5], 0.045, 0.045, '#5a3e30', 7);
    m.oval(0, 1.34, 0.46, 0.06, 0.06, 0.06, hilt);
    m.rod([-0.26, 1.62, 0.5], [0.26, 1.62, 0.5], 0.06, 0.06, hilt, 7);
    const heel = [0, 1.64, 0.5];
    const tip = [0.14, 3.12, 0.34];
    for (const side of sides) {
      const flat = [side * 0.11, 0, 0];
      m.membrane(
        heel.map((n, i) => n + flat[i]),
        tip,
        mix(heel, tip, 0.9).map((n, i) => n + flat[i] * 0.6),
        blade,
      );
      m.membrane(
        heel,
        heel.map((n, i) => n + flat[i]),
        tip,
        blade,
      );
    }
    m.rod(heel, tip, 0.03, 0.004, blade, 6);
    spike(m, [0, 1.12, 0.22], [0, 0.9, 0.24], 0.05, hilt);
  };
})(globalThis);
