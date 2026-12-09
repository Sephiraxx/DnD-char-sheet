/* Esculturas de bestias grandes del SRD: serpientes, simio gigante, escarabajo de fuego, mamut y dinosaurios. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));

  // Curva suave para cuerpos de serpiente, colmillos y colas.
  function roundedTrail(m, points, radii, color) {
    const profile = points.map((point, i) => [...point, radii[i]]);
    const curve = [profile[0]];
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1];
      const b = profile[i];
      curve.push(
        a.map((n, k) => n * 0.75 + b[k] * 0.25),
        a.map((n, k) => n * 0.25 + b[k] * 0.75),
      );
    }
    curve.push(profile.at(-1));
    for (let i = 1; i < curve.length; i++) {
      const [ax, ay, az, ar] = curve[i - 1];
      const [bx, by, bz, br] = curve[i];
      m.rod([ax, ay, az], [bx, by, bz], ar, br, color);
    }
    return curve;
  }

  // Pata gruesa de cuadrúpedo con la pezuña o el pie apoyado en la peana.
  function pillar(m, trail, [x, z], top, radii, hide, foot) {
    const ankle = [x, 0.3, z];
    trail(m, [[x * 0.9, top, z], [x * 1.04, (top + 0.3) * 0.5, z + 0.03], ankle], radii, hide);
    m.oval(x, 0.252, z + 0.04, radii[2] * 1.18, 0.075, radii[2] * 1.28, foot);
  }

  sculptures['flying-snake'] = (m, { stand, dark, glow }) => {
    const scales = '#2f9a7c';
    const belly = '#e9d27b';
    const plume = '#e1603b';
    const tip = '#f4c04b';
    stand(m, 0.62, 0, -0.04);
    // Cuerpo en S en el aire, con dos alas emplumadas abiertas detrás de la cabeza.
    const body = roundedTrail(
      m,
      [
        [0, 0.92, 0.42],
        [0.02, 0.8, 0.2],
        [0.2, 0.68, 0.0],
        [-0.14, 0.64, -0.22],
        [0.1, 0.68, -0.48],
        [0.34, 0.84, -0.56],
      ],
      [0.11, 0.108, 0.1, 0.085, 0.058, 0.01],
      scales,
    );
    for (const [x, y, z, r] of body.slice(2, 10).filter((_, i) => i % 2 === 0))
      m.oval(x, y - r * 0.32, z, r * 0.86, r * 0.62, r * 0.86, belly);
    m.oval(0, 0.96, 0.5, 0.115, 0.085, 0.15, scales);
    m.oval(0, 0.925, 0.57, 0.09, 0.05, 0.1, belly);
    for (const side of [-1, 1]) {
      m.oval(side * 0.085, 0.99, 0.56, 0.038, 0.036, 0.03, dark);
      const root = [side * 0.07, 0.84, 0.18];
      const feathers = [
        [side * 0.52, 1.04, 0.14],
        [side * 0.55, 0.9, -0.02],
        [side * 0.42, 0.8, -0.14],
        [side * 0.22, 0.78, -0.12],
      ];
      for (let i = 1; i < feathers.length; i++) m.membrane(root, feathers[i - 1], feathers[i], i === 1 ? tip : plume);
      m.rod(root, feathers[0], 0.032, 0.014, plume, 6);
    }
    m.rod([0, 0.93, 0.64], [0, 0.92, 0.72], 0.014, 0.012, glow('#d8364a', 0.5), 5);
  };

  // Víbora con la cabeza alzada y la boca abierta, de cola a cabeza.
  function viper(m, { spike, bone, dark }, path, color, band, mouth) {
    const radii = path.map((_, i) => (i ? 0.082 - (i / path.length) * 0.012 : 0.022));
    const curve = roundedTrail(m, path, radii, color);
    for (const [x, y, z, r] of curve.slice(2, -2).filter((_, i) => i % 3 === 0))
      m.oval(x, y, z, r * 1.1, r * 1.06, r * 1.1, band);
    const [hx, hy, hz] = path.at(-1);
    const [px, , pz] = path.at(-2);
    const length = Math.hypot(hx - px, hz - pz) || 1;
    const [dx, dz] = [(hx - px) / length, (hz - pz) / length];
    const at = (f, y, s = 0) => [hx + dx * f - dz * s, hy + y, hz + dz * f + dx * s];
    m.oval(...at(-0.08, -0.06), 0.1, 0.06, 0.1, band);
    m.oval(...at(0.07, 0.035), 0.145, 0.07, 0.14, color);
    m.oval(...at(0.15, -0.035), 0.11, 0.06, 0.1, mouth);
    m.oval(...at(0.12, -0.09), 0.1, 0.035, 0.1, color);
    for (const s of [-1, 1]) {
      m.oval(...at(0.1, 0.08, s * 0.085), 0.03, 0.028, 0.03, dark);
      const root = at(0.19, -0.01, s * 0.045);
      spike(m, root, [root[0] + dx * 0.03, root[1] - 0.08, root[2] + dz * 0.03], 0.018, bone);
    }
  }

  sculptures['poisonous-snake-swarm'] = (m, kit) => {
    const black = '#36332f';
    const ochre = '#b59a32';
    const band = '#e8c94d';
    const mouth = kit.glow('#e0566a', 0.5);
    // Un nudo de víboras: una en espiral sobre la peana y tres cabezas que se alzan a morder.
    const coil = [];
    for (let i = 0; i <= 9; i++) {
      const angle = 0.4 + i * 0.85;
      const r = 0.52 - i * 0.036;
      coil.push([r * Math.sin(angle), 0.25 + i * 0.006, r * Math.cos(angle)]);
    }
    viper(
      m,
      kit,
      [...coil, [0.02, 0.42, -0.04], [0.14, 0.64, -0.12], [-0.06, 0.86, -0.02], [0, 1.0, 0.3]],
      black,
      band,
      mouth,
    );
    for (const side of [-1, 1])
      viper(
        m,
        kit,
        [
          [side * 0.56, 0.24, -0.38],
          [side * 0.46, 0.27, 0.06],
          [side * 0.56, 0.46, 0.12],
          [side * 0.36, 0.62, 0.18],
          [side * 0.46, 0.76, 0.46],
        ],
        side < 0 ? ochre : black,
        side < 0 ? black : band,
        mouth,
      );
  };

  sculptures['giant-ape'] = (m, { trail, spike, bone, dark }) => {
    const fur = '#74442c';
    const shade = '#4e2e22';
    const skin = '#a68370';
    const mouth = '#3a2226';
    m.oval(0, 0.98, -0.22, 0.43, 0.34, 0.34, fur);
    m.oval(0, 1.48, -0.02, 0.6, 0.55, 0.42, fur);
    m.oval(0, 1.78, -0.16, 0.55, 0.32, 0.3, shade);
    m.oval(0, 1.38, 0.3, 0.38, 0.4, 0.15, skin);
    // Cabeza con cresta, rugiendo con la boca abierta.
    m.oval(0, 2.02, 0.24, 0.3, 0.3, 0.3, fur);
    m.oval(0, 2.25, 0.08, 0.17, 0.16, 0.22, shade);
    m.oval(0, 1.98, 0.44, 0.24, 0.22, 0.15, skin);
    m.oval(0, 2.06, 0.55, 0.22, 0.05, 0.07, shade);
    m.oval(0, 1.86, 0.56, 0.13, 0.1, 0.07, mouth);
    for (const side of [-1, 1]) {
      m.oval(side * 0.09, 2.0, 0.57, 0.04, 0.03, 0.02, dark);
      spike(m, [side * 0.07, 1.94, 0.6], [side * 0.07, 1.86, 0.62], 0.03, bone);
      m.oval(side * 0.27, 2.04, 0.3, 0.07, 0.08, 0.05, skin);
      const hip = [side * 0.3, 1.0, -0.22];
      const knee = [side * 0.46, 0.64, 0.04];
      const ankle = [side * 0.4, 0.29, -0.14 + side * 0.08];
      trail(m, [hip, knee, ankle], [0.22, 0.17, 0.12], fur);
      m.oval(ankle[0], 0.25, ankle[2] + 0.1, 0.15, 0.07, 0.22, skin);
    }
    // Brazo izquierdo apoyado en los nudillos, el derecho alzado con el puño cerrado.
    const lower = [
      [-0.55, 1.68, 0.04],
      [-0.82, 1.1, 0.24],
      [-0.74, 0.36, 0.5],
    ];
    trail(m, lower, [0.25, 0.2, 0.16], fur);
    m.oval(...lower[0], 0.27, 0.28, 0.28, fur);
    m.oval(-0.74, 0.34, 0.54, 0.2, 0.16, 0.21, skin);
    spike(m, [-0.79, 1.18, 0.15], [-1.0, 0.86, 0.22], 0.14, fur);
    const raised = [
      [0.55, 1.72, 0.02],
      [0.9, 2.14, 0.08],
      [0.74, 2.62, 0.26],
    ];
    trail(m, raised, [0.25, 0.2, 0.17], fur);
    m.oval(...raised[0], 0.27, 0.28, 0.28, fur);
    m.oval(0.74, 2.68, 0.28, 0.21, 0.19, 0.2, skin);
    spike(m, [0.86, 2.08, 0.04], [1.08, 1.86, 0.02], 0.13, fur);
  };

  sculptures['giant-fire-beetle'] = (m, { trail, spike, dark, glow }) => {
    const shell = '#7a3328';
    const plate = '#4b2d2c';
    const legs = '#3a2626';
    const light = glow('#ffb54a', 0.7);
    m.oval(0, 0.5, -0.14, 0.44, 0.26, 0.56, shell);
    m.rod([0, 0.765, 0.36], [0, 0.73, -0.66], 0.024, 0.02, plate, 6);
    m.oval(0, 0.5, 0.38, 0.33, 0.21, 0.22, plate);
    m.oval(0, 0.43, 0.6, 0.2, 0.14, 0.16, plate);
    // Dos glándulas encendidas sobre los ojos y una en la punta del abdomen.
    for (const side of [-1, 1]) {
      m.oval(side * 0.15, 0.63, 0.44, 0.105, 0.07, 0.1, light);
      m.oval(side * 0.13, 0.48, 0.72, 0.04, 0.035, 0.03, dark);
      spike(m, [side * 0.08, 0.38, 0.72], [side * 0.02, 0.36, 0.92], 0.05, legs);
      m.rod([side * 0.1, 0.5, 0.72], [side * 0.26, 0.62, 0.92], 0.018, 0.012, legs, 5);
      for (const [z, spread, reach] of [
        [0.34, 0.62, 0.3],
        [0.06, 0.7, 0.04],
        [-0.22, 0.64, -0.3],
      ]) {
        const knee = [side * spread * 0.85, 0.52, z + reach * 0.4];
        trail(m, [[side * 0.28, 0.42, z], knee, [side * spread, 0.22, z + reach * 0.6]], [0.055, 0.045, 0.02], legs);
      }
    }
    m.oval(0, 0.52, -0.66, 0.15, 0.1, 0.1, light);
  };

  sculptures.mammoth = (m, { trail, bone, dark }) => {
    const coat = '#5a382e';
    const shag = '#7d4d34';
    const feet = '#3b2a27';
    // Lomo que cae hacia atrás desde la joroba y una cabeza alta en cúpula.
    m.oval(0, 1.36, -0.25, 0.56, 0.58, 0.78, coat);
    m.oval(0, 1.82, 0.22, 0.46, 0.46, 0.42, coat);
    m.oval(0, 2.1, 0.6, 0.3, 0.34, 0.3, shag);
    m.oval(0, 1.68, 0.78, 0.34, 0.38, 0.3, coat);
    for (const [x, z] of [
      [0.32, 0.3],
      [0.32, -0.68],
    ])
      for (const side of [-1, 1]) pillar(m, trail, [side * x, z], 1.2, [0.22, 0.18, 0.16], coat, feet);
    trail(
      m,
      [
        [0, 1.5, 1.0],
        [0, 1.12, 1.14],
        [0.03, 0.74, 1.16],
        [0.1, 0.5, 1.28],
        [0.16, 0.56, 1.42],
      ],
      [0.18, 0.15, 0.12, 0.09, 0.07],
      shag,
    );
    trail(
      m,
      [
        [0, 1.2, -1.0],
        [0.05, 0.9, -1.1],
      ],
      [0.06, 0.04],
      coat,
    );
    for (const side of [-1, 1]) {
      m.oval(side * 0.3, 1.78, 0.62, 0.09, 0.13, 0.07, shag);
      m.oval(side * 0.2, 1.8, 0.98, 0.04, 0.035, 0.03, dark);
      // Colmillos que bajan, se abren y se curvan hacia adentro.
      roundedTrail(
        m,
        [
          [side * 0.19, 1.36, 1.0],
          [side * 0.42, 0.92, 1.22],
          [side * 0.6, 0.9, 1.6],
          [side * 0.46, 1.22, 1.86],
          [side * 0.16, 1.4, 1.82],
        ],
        [0.12, 0.105, 0.085, 0.055, 0.01],
        bone,
      );
      // Cuero largo que cuelga como una falda hasta las rodillas.
      for (const [z, y, x, tone] of [
        [-0.88, 1.32, 0.34, shag],
        [-0.62, 1.26, 0.5, coat],
        [-0.36, 1.24, 0.56, shag],
        [-0.1, 1.28, 0.57, coat],
        [0.14, 1.4, 0.54, shag],
        [0.38, 1.55, 0.48, coat],
        [0.6, 1.62, 0.36, shag],
      ])
        m.rod(
          [side * (x - 0.05), y, z],
          [side * (x + 0.05), y - (tone === coat ? 0.7 : 0.56), z + 0.05],
          0.16,
          0.04,
          tone,
          7,
        );
    }
    for (const z of [-0.5, 0, 0.42]) m.rod([0, 0.98, z], [0, 0.56, z], 0.2, 0.09, shag, 7);
  };

  sculptures.rhinoceros = (m, { trail, spike, bone, dark }) => {
    const hide = '#8b8680';
    const fold = '#625c58';
    const pale = '#aaa298';
    m.oval(0, 0.94, -0.1, 0.46, 0.4, 0.74, hide);
    m.oval(0, 1.08, 0.3, 0.42, 0.38, 0.36, hide);
    m.oval(0, 0.98, -0.56, 0.42, 0.37, 0.34, hide);
    // Pliegues de la coraza detrás del hombro y delante de la cadera.
    m.oval(0, 1.0, 0.06, 0.47, 0.41, 0.045, fold);
    m.oval(0, 0.97, -0.36, 0.46, 0.39, 0.045, fold);
    trail(
      m,
      [
        [0, 1.02, 0.5],
        [0, 0.88, 0.78],
      ],
      [0.32, 0.25],
      hide,
    );
    m.oval(0, 0.82, 0.9, 0.25, 0.24, 0.34, hide);
    m.oval(0, 0.7, 1.14, 0.2, 0.17, 0.2, pale);
    spike(m, [0, 0.8, 1.16], [0, 1.44, 1.36], 0.15, bone);
    spike(m, [0, 0.97, 0.96], [0, 1.22, 1.02], 0.09, bone);
    for (const side of [-1, 1]) {
      m.rod([side * 0.14, 1.03, 0.7], [side * 0.22, 1.28, 0.6], 0.075, 0.045, hide, 6);
      m.oval(side * 0.2, 0.9, 0.98, 0.035, 0.03, 0.03, dark);
      for (const [z, step] of [
        [0.34, side * 0.07],
        [-0.6, -side * 0.06],
      ])
        pillar(m, trail, [side * 0.3, z + step], 0.92, [0.19, 0.15, 0.14], hide, fold);
    }
    trail(
      m,
      [
        [0, 1.04, -0.88],
        [0.05, 0.72, -0.98],
      ],
      [0.045, 0.025],
      hide,
    );
    m.oval(0.05, 0.7, -0.98, 0.04, 0.06, 0.04, fold);
  };

  sculptures.triceratops = (m, { trail, spike, bone, dark }) => {
    const hide = '#6f7f4d';
    const back = '#53603c';
    const frill = '#b25e3b';
    const rim = '#e7a752';
    const beak = '#4b3b35';
    m.oval(0, 1.1, -0.2, 0.55, 0.48, 0.82, hide);
    m.oval(0, 1.22, -0.5, 0.48, 0.46, 0.48, hide);
    m.oval(0, 1.48, -0.3, 0.3, 0.12, 0.66, back);
    roundedTrail(
      m,
      [
        [0, 1.12, -0.95],
        [0.05, 0.88, -1.38],
        [0.22, 0.62, -1.72],
      ],
      [0.27, 0.16, 0.04],
      hide,
    );
    for (const [x, z] of [
      [0.36, 0.32],
      [0.38, -0.66],
    ])
      for (const side of [-1, 1]) pillar(m, trail, [side * x, z], 1.0, [0.21, 0.17, 0.16], hide, back);
    // Cabeza baja con pico, cuerno nasal y dos cuernos largos sobre los ojos.
    m.oval(0, 0.98, 0.52, 0.4, 0.38, 0.34, hide);
    m.oval(0, 0.88, 0.92, 0.3, 0.3, 0.38, hide);
    m.oval(0, 0.74, 1.26, 0.15, 0.16, 0.17, beak);
    spike(m, [0, 0.7, 1.32], [0, 0.56, 1.46], 0.1, beak);
    spike(m, [0, 0.96, 1.18], [0, 1.18, 1.32], 0.075, bone);
    for (const side of [-1, 1]) {
      m.oval(side * 0.24, 1.0, 1.04, 0.04, 0.035, 0.03, dark);
      spike(m, [side * 0.15, 1.1, 0.98], [side * 0.26, 1.56, 1.52], 0.085, bone);
    }
    // Gola ósea inclinada hacia atrás, con un borde de color.
    m.offset(0, 1.28, 0.7, 1, 0, -0.6);
    m.oval(0, 0, 0, 0.64, 0.56, 0.07, rim);
    m.oval(0, 0.02, 0.045, 0.52, 0.45, 0.05, frill);
    for (let i = 0; i <= 8; i++) {
      const theta = -0.3 + (i / 8) * (Math.PI + 0.6);
      const [cx, cy] = [Math.cos(theta), Math.sin(theta)];
      spike(m, [cx * 0.58, cy * 0.5, 0], [cx * 0.76, cy * 0.68, -0.02], 0.06, rim);
    }
    m.offset(0, 0, 0);
  };

  sculptures['tyrannosaurus-rex'] = (m, { trail, spike, bone, dark, glow }) => {
    const hide = '#566b4a';
    const stripe = '#3c4b3a';
    const belly = '#cdbb86';
    const mouth = '#8e2f38';
    // Cuerpo horizontal, cola recta hacia atrás y una cabeza enorme adelante.
    m.oval(0, 1.38, -0.12, 0.42, 0.44, 0.72, hide);
    m.oval(0, 1.5, 0.38, 0.4, 0.48, 0.42, hide);
    m.oval(0, 1.24, 0.3, 0.3, 0.3, 0.44, belly);
    roundedTrail(
      m,
      [
        [0, 1.4, -0.72],
        [0, 1.46, -1.25],
        [0.08, 1.42, -1.8],
        [0.24, 1.32, -2.24],
      ],
      [0.32, 0.2, 0.11, 0.02],
      hide,
    );
    trail(
      m,
      [
        [0, 1.62, 0.62],
        [0, 1.82, 0.94],
      ],
      [0.33, 0.3],
      hide,
    );
    m.oval(0, 1.72, -0.12, 0.2, 0.13, 0.84, stripe);
    m.oval(0, 1.9, 0.5, 0.17, 0.09, 0.36, stripe);
    // Cráneo enorme con las fauces abiertas.
    m.oval(0, 1.98, 1.2, 0.34, 0.3, 0.52, hide);
    m.oval(0, 2.14, 1.06, 0.24, 0.12, 0.34, stripe);
    m.oval(0, 1.78, 1.32, 0.29, 0.09, 0.46, mouth);
    m.offset(0, 1.72, 0.96, 1, 0, 0.45);
    m.oval(0, 0, 0.32, 0.27, 0.1, 0.46, belly);
    m.oval(0, 0.06, 0.32, 0.22, 0.05, 0.4, mouth);
    for (const side of [-1, 1])
      for (const z of [0.2, 0.38, 0.56]) spike(m, [side * 0.18, 0.07, z], [side * 0.17, 0.17, z + 0.02], 0.035, bone);
    m.offset(0, 0, 0);
    for (const side of [-1, 1]) {
      m.oval(side * 0.28, 2.1, 1.12, 0.08, 0.045, 0.11, stripe);
      m.oval(side * 0.28, 2.05, 1.18, 0.05, 0.045, 0.04, glow('#f3c34e', 0.5));
      for (const z of [1.2, 1.38, 1.56])
        spike(
          m,
          [side * (0.25 - (z - 1.2) * 0.2), 1.76, z],
          [side * (0.24 - (z - 1.2) * 0.2), 1.64, z + 0.02],
          0.04,
          bone,
        );
      // Patas enormes a zancadas y brazos diminutos.
      const front = side < 0 ? 0.18 : -0.12;
      const knee = [side * 0.42, 0.78, front + 0.16];
      const hock = [side * 0.42, 0.42, front - 0.14];
      const foot = [side * 0.42, 0.26, front + 0.02];
      m.oval(side * 0.34, 1.24, front - 0.12, 0.22, 0.4, 0.34, hide);
      trail(m, [[side * 0.34, 1.12, front - 0.1], knee, hock, foot], [0.24, 0.15, 0.11, 0.09], hide);
      for (const toe of [-1, 0, 1]) {
        const tipPoint = [foot[0] + toe * 0.1, 0.23, front + 0.26 - Math.abs(toe) * 0.05];
        m.rod(foot, tipPoint, 0.08, 0.05, stripe, 7);
        spike(m, tipPoint, [tipPoint[0], 0.21, tipPoint[2] + 0.09], 0.04, bone);
      }
      const hand = [side * 0.32, 1.17, 0.88];
      trail(m, [[side * 0.28, 1.3, 0.62], [side * 0.34, 1.16, 0.76], hand], [0.065, 0.05, 0.04], hide);
      spike(m, hand, [hand[0], hand[1] - 0.06, hand[2] + 0.08], 0.03, bone);
    }
  };
})(globalThis);
