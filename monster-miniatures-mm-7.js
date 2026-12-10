/* Esculturas de monstruosidades del Manual de Monstruos (lote 7). */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];
  const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
  const mirror = ([x, y, z], side) => [side * x, y, z];

  function roundedTrail(m, points, radii, color) {
    const profile = points.map((point, i) => [...point, radii[i]]);
    const curve = [profile[0]];
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1];
      const b = profile[i];
      curve.push(mix(a, b, 0.25), mix(a, b, 0.75));
    }
    curve.push(profile.at(-1));
    for (let i = 1; i < curve.length; i++) {
      const [ax, ay, az, ar] = curve[i - 1];
      const [bx, by, bz, br] = curve[i];
      m.rod([ax, ay, az], [bx, by, bz], ar, br, color, 9);
    }
    return curve;
  }

  function vane(m, base, tip, width, color, edge = color, cover) {
    const mid = mix(base, tip, 0.48);
    const a = mid.map((n, i) => n + width[i]);
    const b = mid.map((n, i) => n - width[i]);
    const keel = [mid[0], mid[1] + 0.032, mid[2] + 0.044];
    m.membrane(base, a, keel, cover ?? color);
    m.membrane(base, keel, b, cover ?? edge);
    m.membrane(tip, keel, a, color);
    m.membrane(tip, b, keel, edge);
    m.membrane(base, b, a, cover ?? edge);
    m.membrane(tip, a, b, color);
  }

  function featherFan(m, side, base, wrist, tips, cover, feathers, scale = 1) {
    const a = mirror(base, side);
    const b = mirror(wrist, side);
    m.rod(a, b, 0.118 * scale, 0.056 * scale, cover, 8);
    for (const [i, tip] of tips.entries()) {
      const joint = mix(b, a, 0.05 + i * 0.125);
      const end = mirror(tip, side);
      const width = mirror([(0.074 - i * 0.004) * scale, 0.098 * scale, 0.078 * scale], side);
      vane(m, joint, end, width, feathers[i % feathers.length], feathers[(i + 1) % feathers.length], cover);
    }
  }

  // Bestia desplazadora: pantera sombría de seis patas con dos tentáculos espinosos sobre los hombros.
  sculptures['displacer-beast'] = (m, { trail, spike, eyes, glow, bone }) => {
    const hide = '#333146';
    const sheen = '#4b4864';
    const pad = '#9b3c52';
    const eye = glow('#8ef04d', 0.9);

    // Tronco felino largo y musculoso.
    m.oval(0, 0.8, -0.34, 0.25, 0.24, 0.38, hide);
    m.oval(0, 0.82, 0.02, 0.24, 0.23, 0.34, hide);
    m.oval(0, 0.88, 0.34, 0.3, 0.28, 0.3, sheen);
    trail(
      m,
      [
        [0, 0.91, 0.42],
        [0, 1.0, 0.63],
      ],
      [0.21, 0.175],
      hide,
    );

    // Cabeza de pantera gruñendo, orejas echadas atrás y ojos verdes brillantes.
    m.oval(0, 1.05, 0.72, 0.21, 0.18, 0.22, hide);
    m.oval(0, 0.99, 0.89, 0.14, 0.1, 0.15, hide);
    m.oval(0, 0.91, 0.88, 0.11, 0.06, 0.13, pad);
    m.oval(0, 0.86, 0.86, 0.11, 0.05, 0.13, sheen);
    m.oval(0, 1.03, 1.02, 0.055, 0.035, 0.03, hide);
    eyes(m, 0, 1.1, 0.86, 0.11, 0.044, eye);

    for (const s of sides) {
      spike(m, [s * 0.13, 1.18, 0.65], [s * 0.22, 1.33, 0.49], 0.066, sheen);
      spike(m, [s * 0.075, 0.95, 0.96], [s * 0.075, 0.87, 0.97], 0.025, bone);

      // Seis patas felinas al acecho (delanteras, medias y traseras).
      const frontStep = s > 0 ? 0.12 : -0.05;
      const forePaw = [s * 0.27, 0.25, 0.52 + frontStep];
      trail(m, [[s * 0.23, 0.85, 0.36], [s * 0.28, 0.52, 0.45 + frontStep * 0.6], forePaw], [0.13, 0.09, 0.075], hide);
      m.oval(forePaw[0], 0.24, forePaw[2] + 0.05, 0.095, 0.055, 0.12, sheen);

      const midStep = s < 0 ? 0.1 : -0.06;
      const midPaw = [s * 0.3, 0.25, 0.01 + midStep];
      trail(m, [[s * 0.23, 0.79, -0.02], [s * 0.31, 0.5, -0.04 + midStep * 0.6], midPaw], [0.12, 0.085, 0.07], hide);
      m.oval(midPaw[0], 0.24, midPaw[2] + 0.05, 0.09, 0.055, 0.115, sheen);

      const hindStep = s > 0 ? 0.09 : -0.08;
      const hindPaw = [s * 0.27, 0.25, -0.46 + hindStep];
      m.oval(s * 0.2, 0.77, -0.42, 0.15, 0.2, 0.2, hide);
      trail(m, [[s * 0.21, 0.78, -0.42], [s * 0.28, 0.46, -0.56 + hindStep * 0.6], hindPaw], [0.13, 0.085, 0.07], hide);
      m.oval(hindPaw[0], 0.24, hindPaw[2] + 0.05, 0.09, 0.055, 0.115, sheen);
    }

    // Los dos tentáculos característicos que nacen de los hombros, en curva orgánica con puntas espinosas.
    const tentacles = [
      {
        pts: [
          [-0.2, 1.06, 0.28],
          [-0.42, 1.38, 0.18],
          [-0.64, 1.6, 0.24],
          [-0.72, 1.62, 0.52],
          [-0.62, 1.44, 0.78],
        ],
        radii: [0.095, 0.082, 0.072, 0.064, 0.052],
        pad: [-0.6, 1.41, 0.83],
        barbs: [
          [-0.76, 1.46, 0.95],
          [-0.6, 1.58, 0.98],
          [-0.44, 1.38, 0.94],
        ],
      },
      {
        pts: [
          [0.2, 1.06, 0.28],
          [0.44, 1.44, 0.1],
          [0.68, 1.72, -0.06],
          [0.84, 1.76, 0.08],
          [0.84, 1.54, 0.3],
        ],
        radii: [0.095, 0.082, 0.072, 0.064, 0.052],
        pad: [0.84, 1.5, 0.36],
        barbs: [
          [1.0, 1.56, 0.46],
          [0.86, 1.68, 0.48],
          [0.72, 1.4, 0.48],
        ],
      },
    ];
    for (const t of tentacles) {
      roundedTrail(m, t.pts, t.radii, sheen);
      m.oval(...t.pad, 0.08, 0.055, 0.125, pad);
      for (const tip of t.barbs) spike(m, t.pad, tip, 0.038, bone);
    }

    // Cola larga y sinuosa atrás.
    roundedTrail(
      m,
      [
        [0, 0.84, -0.66],
        [0.16, 0.76, -0.96],
        [0.42, 0.82, -1.14],
        [0.58, 1.02, -1.02],
        [0.52, 1.18, -0.82],
      ],
      [0.09, 0.072, 0.06, 0.048, 0.02],
      hide,
    );
  };

  // Reptador carroñero: oruga segmentada enorme erguida adelante con corona de tentáculos paralizantes.
  sculptures['carrion-crawler'] = (m, { trail, spike, eyes, glow, bone }) => {
    const hide = '#798b4a';
    const plate = '#4f5935';
    const belly = '#ccc286';
    const tentacle = '#a6485e';
    const eye = glow('#efd252', 0.85);

    const spine = [
      [0.52, 0.25, -0.52],
      [0.34, 0.3, -0.6],
      [0.06, 0.35, -0.62],
      [-0.26, 0.39, -0.42],
      [-0.28, 0.43, -0.06],
      [-0.08, 0.56, 0.2],
      [0.02, 0.88, 0.28],
      [0.04, 1.24, 0.32],
      [0.02, 1.48, 0.44],
    ];
    const radii = [0.035, 0.13, 0.22, 0.27, 0.28, 0.27, 0.25, 0.23, 0.2];
    const curve = roundedTrail(m, spine, radii, hide);

    for (let i = 4; i < curve.length - 1; i += 2) {
      const [x, y, z, r] = curve[i];
      m.oval(x, y, z, r * 1.04, r * 0.92, r * 1.04, hide);
      m.oval(x, y + r * 0.62, z - r * 0.16, r * 0.94, r * 0.46, r * 0.78, plate);
      m.oval(x, y - r * 0.52, z + r * 0.18, r * 0.78, r * 0.42, r * 0.72, belly);
    }

    // Patas cortas de insecto solo en los segmentos apoyados en el suelo.
    for (const idx of [5, 8, 10, 12]) {
      const [x, y, z, r] = curve[idx];
      const [nx, , nz] = curve[idx + 1];
      const len = Math.hypot(nx - x, nz - z) || 1;
      const [fx, fz] = [(nx - x) / len, (nz - z) / len];
      const [px, pz] = [fz, -fx];
      for (const s of sides) {
        const hip = [x + s * px * r * 0.78, y - r * 0.15, z + s * pz * r * 0.78];
        const knee = [x + s * px * (r + 0.14), y - r * 0.02, z + s * pz * (r + 0.14)];
        const foot = [x + s * px * (r + 0.21), 0.22, z + s * pz * (r + 0.21) + fz * 0.04];
        trail(m, [hip, knee, foot], [0.068, 0.055, 0.024], plate);
      }
    }

    // Cabeza verdosa abultada, ojos en racimo y boca abierta.
    m.oval(0.02, 1.56, 0.54, 0.25, 0.22, 0.24, hide);
    m.oval(0.02, 1.7, 0.5, 0.23, 0.11, 0.22, plate);
    m.oval(0.02, 1.44, 0.71, 0.16, 0.11, 0.12, '#3a242b');
    eyes(m, 0.02, 1.6, 0.72, 0.13, 0.048, eye);
    for (const s of sides) {
      m.oval(0.02 + s * 0.18, 1.63, 0.65, 0.036, 0.036, 0.032, eye);
      spike(m, [0.02 + s * 0.1, 1.44, 0.75], [0.02 + s * 0.06, 1.34, 0.82], 0.026, belly);
    }

    // Ocho tentáculos paralizantes saliendo en abanico alrededor de las fauces.
    const feelers = [
      [
        [-0.08, 1.5, 0.72],
        [-0.22, 1.68, 0.94],
        [-0.3, 1.88, 1.06],
        [-0.2, 2.0, 1.12],
      ],
      [
        [0.12, 1.5, 0.72],
        [0.26, 1.7, 0.92],
        [0.34, 1.9, 1.04],
        [0.22, 2.02, 1.1],
      ],
      [
        [-0.18, 1.46, 0.68],
        [-0.44, 1.56, 0.84],
        [-0.64, 1.52, 1.02],
        [-0.58, 1.38, 1.16],
      ],
      [
        [0.22, 1.46, 0.68],
        [0.48, 1.54, 0.84],
        [0.68, 1.48, 1.02],
        [0.62, 1.32, 1.14],
      ],
      [
        [-0.18, 1.38, 0.66],
        [-0.44, 1.24, 0.88],
        [-0.56, 1.04, 1.04],
        [-0.42, 0.9, 1.1],
      ],
      [
        [0.22, 1.38, 0.66],
        [0.46, 1.22, 0.88],
        [0.58, 1.02, 1.04],
        [0.44, 0.88, 1.08],
      ],
      [
        [-0.08, 1.34, 0.7],
        [-0.2, 1.12, 0.92],
        [-0.18, 0.92, 1.08],
        [-0.06, 0.82, 1.04],
      ],
      [
        [0.12, 1.34, 0.7],
        [0.22, 1.12, 0.92],
        [0.22, 0.92, 1.08],
        [0.1, 0.82, 1.04],
      ],
    ];
    for (const pts of feelers) roundedTrail(m, pts, [0.072, 0.056, 0.038, 0.014], tentacle);
  };

  // Horror ganchudo: mole acorazada con cabeza de buitre, pico curvo y enormes ganchos óseos por manos.
  sculptures['hook-horror'] = (m, { trail, spike, eyes, glow }) => {
    const shell = '#485264';
    const ridge = '#69778c';
    const joint = '#2d313c';
    const hook = '#dfd2b0';
    const eye = glow('#d0ebf7', 0.75);

    // Torso encorvado y acorazado.
    m.oval(0, 0.84, -0.1, 0.38, 0.29, 0.3, joint);
    m.form(
      0,
      0.9,
      -0.08,
      [
        [0, 0.34, 0.25],
        [0.28, 0.45, 0.34],
        [0.56, 0.56, 0.38, 0, -0.05],
        [0.78, 0.46, 0.34, 0, -0.02],
        [0.88, 0.28, 0.24, 0, 0.04],
      ],
      shell,
      8,
    );
    for (const [y, z, w] of [
      [1.06, 0.24, 0.28],
      [1.26, 0.28, 0.34],
      [1.46, 0.27, 0.31],
    ])
      m.oval(0, y, z, w, 0.085, 0.1, ridge);

    // Caparazón dorsal con púas.
    m.oval(0, 1.38, -0.34, 0.42, 0.42, 0.22, ridge);
    for (const [y, z, dy, dz] of [
      [1.72, -0.34, 0.24, -0.16],
      [1.42, -0.46, 0.16, -0.24],
      [1.12, -0.44, 0.08, -0.24],
    ])
      spike(m, [0, y, z], [0, y + dy, z + dz], 0.1, shell);

    // Cabeza de buitre adelantada con pico ganchudo y ojos claros.
    m.rod([0, 1.62, 0.08], [0, 1.72, 0.32], 0.18, 0.15, joint, 8);
    m.oval(0, 1.76, 0.38, 0.22, 0.21, 0.22, shell);
    m.oval(0, 1.92, 0.3, 0.14, 0.1, 0.2, ridge);
    eyes(m, 0, 1.82, 0.55, 0.12, 0.046, eye);
    trail(
      m,
      [
        [0, 1.76, 0.52],
        [0, 1.72, 0.72],
        [0, 1.54, 0.78],
      ],
      [0.12, 0.075, 0.008],
      hook,
    );
    m.oval(0, 1.64, 0.58, 0.085, 0.05, 0.11, joint);

    // Piernas recias con garras en los pies.
    for (const s of sides) {
      const z = s > 0 ? 0.16 : -0.1;
      const knee = [s * 0.34, 0.6, z + 0.08];
      const foot = [s * 0.35, 0.26, z];
      trail(m, [[s * 0.24, 0.92, -0.08], knee, foot], [0.18, 0.14, 0.12], joint);
      m.oval(...knee, 0.16, 0.16, 0.16, ridge);
      m.oval(foot[0], 0.24, foot[2] + 0.08, 0.15, 0.08, 0.18, shell);
      for (const toe of [-1, 0, 1])
        spike(
          m,
          [foot[0] + toe * 0.085, 0.25, foot[2] + 0.19],
          [foot[0] + toe * 0.105, 0.2, foot[2] + 0.3],
          0.045,
          hook,
        );
    }

    // Brazos poderosos terminados en ganchos enormes (uno alzado, el otro en guardia).
    // Brazo derecho (+x) alzado para golpear.
    m.oval(0.52, 1.54, 0.02, 0.22, 0.2, 0.22, ridge);
    trail(
      m,
      [
        [0.52, 1.54, 0.02],
        [0.78, 1.6, 0.18],
        [0.72, 1.88, 0.44],
      ],
      [0.17, 0.14, 0.12],
      shell,
    );
    m.oval(0.72, 1.88, 0.44, 0.14, 0.13, 0.14, ridge);
    roundedTrail(
      m,
      [
        [0.72, 1.9, 0.48],
        [0.84, 2.04, 0.74],
        [0.7, 1.78, 0.96],
        [0.48, 1.48, 0.88],
      ],
      [0.115, 0.095, 0.062, 0.012],
      hook,
    );

    // Brazo izquierdo (-x) barriendo hacia adelante.
    m.oval(-0.52, 1.5, 0.02, 0.22, 0.2, 0.22, ridge);
    trail(
      m,
      [
        [-0.52, 1.5, 0.02],
        [-0.78, 1.12, 0.12],
        [-0.74, 0.86, 0.42],
      ],
      [0.17, 0.14, 0.12],
      shell,
    );
    m.oval(-0.74, 0.86, 0.42, 0.14, 0.13, 0.14, ridge);
    roundedTrail(
      m,
      [
        [-0.74, 0.84, 0.44],
        [-0.72, 0.74, 0.76],
        [-0.54, 0.86, 0.98],
        [-0.36, 1.08, 0.94],
      ],
      [0.115, 0.095, 0.062, 0.012],
      hook,
    );
  };

  // Yeti abominable: coloso glacial erguido, cuernos de carnero, púas de hielo y brazo alzado.
  sculptures['abominable-yeti'] = (m, { trail, spike, eyes, glow, bone }) => {
    const fur = '#dcecf2';
    const frost = '#88b0c6';
    const skin = '#3d5873';
    const horn = '#32465a';
    const ice = glow('#9cf2ff', 0.8);

    // Cuerpo ancho y erguido sobre piernas plantadas.
    m.oval(0, 0.92, -0.06, 0.4, 0.34, 0.3, frost);
    m.oval(0, 1.44, 0, 0.58, 0.5, 0.42, fur);
    m.oval(0, 1.7, 0.14, 0.5, 0.3, 0.34, fur);
    m.oval(0, 1.38, 0.33, 0.34, 0.31, 0.16, skin);

    // Cabeza feroz con fauces heladas, ojos cian y grandes cuernos curvos.
    m.oval(0, 1.96, 0.22, 0.28, 0.27, 0.24, frost);
    m.oval(0, 1.93, 0.39, 0.22, 0.2, 0.13, skin);
    m.oval(0, 1.83, 0.47, 0.15, 0.065, 0.08, ice);
    m.oval(0, 1.78, 0.44, 0.18, 0.075, 0.1, skin);
    eyes(m, 0, 2.01, 0.51, 0.11, 0.05, ice);

    for (const s of sides) {
      m.rod([s * 0.05, 2.1, 0.48], [s * 0.21, 2.13, 0.41], 0.052, 0.07, fur);
      spike(m, [s * 0.1, 1.84, 0.51], [s * 0.105, 1.75, 0.52], 0.032, bone);
      roundedTrail(
        m,
        [
          [s * 0.18, 2.1, 0.24],
          [s * 0.42, 2.26, 0.12],
          [s * 0.56, 2.4, 0.24],
          [s * 0.46, 2.48, 0.4],
        ],
        [0.1, 0.075, 0.048, 0.012],
        horn,
      );

      // Piernas macizas.
      const footZ = s > 0 ? 0.22 : -0.14;
      const foot = [s * 0.34, 0.27, footZ];
      trail(m, [[s * 0.24, 0.96, -0.06], [s * 0.38, 0.62, footZ - 0.06], foot], [0.22, 0.17, 0.12], frost);
      m.oval(s * 0.32, 0.76, footZ - 0.02, 0.18, 0.24, 0.19, fur);
      m.oval(foot[0], 0.25, footZ + 0.08, 0.15, 0.085, 0.21, skin);
      for (const toe of [-1, 0, 1]) {
        spike(m, [foot[0] + toe * 0.085, 0.26, footZ + 0.2], [foot[0] + toe * 0.095, 0.2, footZ + 0.33], 0.044, bone);
      }

      // Púas de hielo en los hombros y mechones de pelaje.
      spike(m, [s * 0.46, 1.78, -0.06], [s * 0.66, 2.14, -0.22], 0.11, ice);
      spike(m, [s * 0.32, 1.76, -0.2], [s * 0.42, 2.08, -0.4], 0.09, ice);
      for (const [x, y, z, len, r] of [
        [0.48, 1.54, -0.24, 0.36, 0.14],
        [0.28, 1.46, -0.32, 0.38, 0.13],
        [0.16, 1.24, -0.34, 0.32, 0.12],
      ])
        spike(m, [s * x, y, z], [s * (x + 0.08), y - len, z - 0.08], r, fur);
    }

    // Brazo derecho (+x) alzado en amenaza; brazo izquierdo (-x) barriendo abajo.
    const rShoulder = [0.48, 1.66, 0.02];
    const rElbow = [0.88, 1.94, 0.08];
    const rWrist = [0.84, 2.34, 0.24];
    trail(m, [rShoulder, rElbow, rWrist], [0.22, 0.18, 0.135], fur);
    m.oval(...rShoulder, 0.29, 0.26, 0.28, fur);
    m.oval(...rElbow, 0.2, 0.17, 0.2, frost);
    m.oval(...rWrist, 0.16, 0.14, 0.16, skin);
    for (const claw of [-1, 0, 1]) {
      spike(
        m,
        [rWrist[0] + claw * 0.09, rWrist[1] + 0.04, rWrist[2] + 0.08],
        [rWrist[0] + claw * 0.11, rWrist[1] + 0.22, rWrist[2] + 0.22],
        0.048,
        bone,
      );
    }

    const lShoulder = [-0.48, 1.62, 0.02];
    const lElbow = [-0.76, 1.16, 0.08];
    const lWrist = [-0.82, 0.72, 0.46];
    trail(m, [lShoulder, lElbow, lWrist], [0.22, 0.18, 0.135], fur);
    m.oval(...lShoulder, 0.29, 0.26, 0.28, fur);
    m.oval(...lElbow, 0.2, 0.17, 0.2, frost);
    m.oval(...lWrist, 0.16, 0.14, 0.16, skin);
    for (const claw of [-1, 0, 1]) {
      spike(
        m,
        [lWrist[0] + claw * 0.09, lWrist[1] - 0.02, lWrist[2] + 0.08],
        [lWrist[0] + claw * 0.11, lWrist[1] - 0.18, lWrist[2] + 0.2],
        0.048,
        bone,
      );
    }
  };

  // Perforador: estalactita cónica afilada que flota punta abajo lista para caer, con ojos y fauces en la roca.
  sculptures.piercer = (m, { stand, trail, spike, eyes, glow, bone }) => {
    const stone = '#746c63';
    const ridge = '#a2998a';
    const flesh = '#a6686e';
    const maw = '#362328';
    const eye = glow('#f4c44e', 0.9);

    stand(m, 1.0, 0, -0.05);

    // Cono alto y esbelto de estalactita, punta aguda abajo en y = 0.46 y techo calcáreo arriba.
    m.form(
      0,
      0.46,
      0.03,
      [
        [0, 0.015, 0.015],
        [0.28, 0.11, 0.11],
        [0.64, 0.22, 0.21],
        [1.04, 0.32, 0.31],
        [1.36, 0.35, 0.34],
        [1.52, 0.25, 0.24],
      ],
      stone,
      10,
    );

    // Costillas calcáreas verticales y craggy corona pétrea arriba para leer roca desde arriba.
    for (const [i, angle] of [0.55, 1.55, 2.55, 3.65, 4.75, 5.75].entries()) {
      const sx = Math.sin(angle);
      const sz = Math.cos(angle);
      trail(
        m,
        [
          [sx * 0.33, 1.76 + (i % 2) * 0.06, 0.03 + sz * 0.32],
          [sx * 0.24, 1.24, 0.03 + sz * 0.23],
          [sx * 0.1, 0.72, 0.03 + sz * 0.1],
        ],
        [0.075, 0.06, 0.025],
        ridge,
      );
      spike(m, [sx * 0.22, 1.9, 0.03 + sz * 0.21], [sx * 0.28, 2.08 + (i % 2) * 0.05, 0.03 + sz * 0.26], 0.08, stone);
    }
    m.oval(0, 1.98, 0.03, 0.22, 0.12, 0.22, ridge);

    // Borde viscoso rosado y cortos tentáculos trepadores asomando justo bajo la corona de roca.
    for (const s of sides) {
      trail(
        m,
        [
          [s * 0.28, 1.74, 0.14],
          [s * 0.44, 1.82, 0.22],
          [s * 0.48, 1.7, 0.3],
        ],
        [0.06, 0.045, 0.016],
        flesh,
      );
      trail(
        m,
        [
          [s * 0.26, 1.76, -0.1],
          [s * 0.42, 1.86, -0.18],
          [s * 0.44, 1.74, -0.26],
        ],
        [0.056, 0.042, 0.016],
        flesh,
      );
    }

    // Grieta vertical abierta en la cara frontal: fauces dentadas y dos ojos dorados bien visibles.
    m.oval(0, 1.56, 0.35, 0.17, 0.055, 0.08, ridge);
    eyes(m, 0, 1.48, 0.39, 0.09, 0.046, eye);
    m.oval(0, 1.24, 0.31, 0.14, 0.19, 0.09, maw);
    m.oval(0, 1.24, 0.34, 0.085, 0.13, 0.06, flesh);
    for (const s of sides) {
      for (const y of [1.14, 1.24, 1.34]) {
        spike(m, [s * 0.1, y, 0.36], [s * 0.025, y - 0.01, 0.38], 0.026, bone);
      }
    }
  };

  // Peryton: halcón depredador de plumaje verde-azulado oscuro con cabeza y astas de ciervo.
  sculptures.peryton = (m, { stand, trail, spike, eyes, glow }) => {
    const plumage = '#243c44';
    const sheen = '#417070';
    const stag = '#8e4c3a';
    const antler = '#e2d2b0';
    const talon = '#dfa448';
    const eye = glow('#ff9e3d', 0.9);

    stand(m, 0.72, 0, -0.04);

    // Cuerpo de rapaz en picada hacia adelante.
    m.oval(0, 0.92, -0.1, 0.22, 0.21, 0.38, plumage);
    m.oval(0, 1.0, 0.16, 0.24, 0.25, 0.26, sheen);
    trail(
      m,
      [
        [0, 1.08, 0.2],
        [0, 1.32, 0.34],
        [0, 1.48, 0.42],
      ],
      [0.16, 0.135, 0.125],
      stag,
    );

    // Cola en abanico desplegada atrás.
    for (const x of [-0.14, 0, 0.14]) {
      vane(
        m,
        [x * 0.45, 0.9, -0.36],
        [x * 1.75, 0.72, -0.9 - (x === 0 ? 0.1 : 0)],
        [0.075, 0.03, 0.02],
        sheen,
        plumage,
      );
    }

    // Cabeza de ciervo rojizo, hocico alargado y ojos ardientes.
    m.oval(0, 1.5, 0.46, 0.15, 0.17, 0.2, stag);
    m.oval(0, 1.44, 0.62, 0.12, 0.09, 0.16, stag);
    m.oval(0, 1.45, 0.74, 0.085, 0.055, 0.055, plumage);
    m.oval(0, 1.38, 0.66, 0.095, 0.05, 0.11, plumage);
    eyes(m, 0, 1.52, 0.58, 0.12, 0.044, eye);

    for (const s of sides) {
      // Orejas de ciervo y astas ramificadas bien altas, adelantadas para despejar las alas.
      spike(m, [s * 0.11, 1.56, 0.36], [s * 0.27, 1.66, 0.26], 0.068, stag);
      const antlers = [
        [s * 0.1, 1.62, 0.46],
        [s * 0.22, 1.88, 0.48],
        [s * 0.36, 2.12, 0.42],
        [s * 0.42, 2.34, 0.38],
      ];
      trail(m, antlers, [0.068, 0.055, 0.042, 0.008], antler);
      spike(m, antlers[1], [s * 0.22, 2.08, 0.62], 0.04, antler);
      spike(m, antlers[2], [s * 0.32, 2.34, 0.54], 0.038, antler);
      spike(m, antlers[2], [s * 0.5, 2.28, 0.24], 0.036, antler);

      // Garras de águila adelantadas para el ataque.
      const z = s < 0 ? 0.34 : 0.16;
      const foot = [s * 0.18, 0.58, z];
      trail(m, [[s * 0.13, 0.86, 0.02], [s * 0.2, 0.68, 0.08], foot], [0.09, 0.065, 0.055], stag);
      for (const dx of [-0.06, 0, 0.06]) {
        trail(
          m,
          [
            [foot[0] + dx * 0.5, foot[1], z],
            [foot[0] + dx * 1.2, foot[1] - 0.05, z + 0.13],
            [foot[0] + dx * 1.4, foot[1] - 0.15, z + 0.18],
          ],
          [0.036, 0.03, 0.006],
          talon,
        );
      }

      // Alas de halcón alzadas en V y barridas hacia atrás para la picada.
      const lift = s < 0 ? 0.14 : 0;
      featherFan(
        m,
        s,
        [0.17, 1.06, 0.02],
        [0.64, 1.56 + lift, -0.06],
        [
          [1.14, 1.9 + lift, -0.06],
          [1.2, 1.66 + lift, -0.24],
          [1.14, 1.44 + lift, -0.42],
          [1.0, 1.24 + lift, -0.56],
          [0.82, 1.08 + lift, -0.62],
          [0.58, 0.98 + lift, -0.56],
          [0.36, 0.94, -0.42],
        ],
        sheen,
        [plumage, sheen],
        1.05,
      );
    }
  };
})(globalThis);
