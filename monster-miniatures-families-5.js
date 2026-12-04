/* Esculturas de familias de bestias, dragones y plantas. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));

  // Redondea los cambios de dirección en los tentáculos, colmillos y guías.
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

  sculptures.shark = (m, { trail, spike, bone, dark }) => {
    const hide = '#507d94';
    const back = '#375b77';
    const belly = '#c6d9d3';
    const water = '#398d9f';
    const crest = '#a8e1e4';
    m.oval(0, 0.245, -0.16, 0.75, 0.098, 0.67, '#336779');
    m.oval(0.065, 0.288, -0.26, 0.58, 0.12, 0.47, water);
    // Una aleta dorsal alta, una cola ahorquillada y el cuerpo inclinado hacia el salto.
    m.offset(0, 0.97, 0.14, 1, 0, -0.62);
    m.oval(0, 0, -0.077, 0.283, 0.245, 0.75, hide);
    m.oval(0, -0.103, 0.094, 0.243, 0.179, 0.55, belly);
    trail(
      m,
      [
        [0, 0.017, -0.41],
        [0.035, 0.005, -0.741],
        [0.131, 0.132, -1.1],
      ],
      [0.21, 0.136, 0.051],
      hide,
    );
    m.membrane([0.104, 0.113, -0.971], [0.198, 0.553, -1.306], [0.173, 0.083, -1.226], back);
    m.membrane([0.104, 0.113, -0.971], [0.173, 0.083, -1.226], [0.154, -0.243, -1.324], hide);
    m.membrane([0, 0.188, 0.138], [0.017, 0.798, -0.224], [0, 0.222, -0.431], back);
    m.membrane([0, 0.188, 0.138], [0.017, 0.798, -0.224], [0.083, 0.237, -0.24], hide);
    m.membrane([0, 0.188, 0.138], [0.083, 0.237, -0.24], [0, 0.222, -0.431], hide);
    m.oval(0, 0.027, 0.545, 0.248, 0.141, 0.353, hide);
    m.oval(0, -0.145, 0.534, 0.201, 0.101, 0.267, belly);
    m.oval(0, -0.084, 0.613, 0.219, 0.061, 0.264, '#3a2b3a');
    for (const side of [-1, 1]) {
      m.oval(side * 0.196, 0.065, 0.629, 0.051, 0.046, 0.051, dark);
      m.oval(side * 0.224, 0.083, 0.655, 0.02, 0.017, 0.019, crest);
      m.membrane([side * 0.22, -0.085, 0.204], [side * 0.779, -0.206, -0.372], [side * 0.18, -0.21, -0.215], hide);
      for (const z of [0.578, 0.68, 0.768])
        spike(
          m,
          [side * (0.207 - (z - 0.578) * 0.36), -0.065, z],
          [side * (0.194 - (z - 0.578) * 0.36), -0.126, z + 0.012],
          0.024,
          bone,
        );
      for (const z of [0.038, 0.123, 0.205])
        m.rod([side * 0.27, 0.041, z - 0.045], [side * 0.264, -0.147, z], 0.016, 0.019, back, 6);
    }
    m.offset(0, 0, 0);
    for (const [x, z, height, reach] of [
      [-0.43, -0.38, 0.58, 0.31],
      [-0.3, 0.18, 0.46, 0.36],
      [0.03, -0.57, 0.74, 0.19],
      [0.31, -0.33, 0.52, 0.38],
      [0.24, 0.201, 0.38, 0.34],
    ]) {
      const side = x < 0 ? -1 : 1;
      const lip = [x + side * reach * 0.59, height, z + reach * 0.19];
      trail(m, [[x, 0.275, z], [x + side * reach * 0.34, height * 0.8, z], lip], [0.145, 0.101, 0.029], water);
      m.oval(...lip, 0.075, 0.047, 0.1, crest);
      m.oval(x + side * reach, height + 0.104, z + reach * 0.46, 0.039, 0.043, 0.048, crest);
    }
    roundedTrail(
      m,
      [
        [-0.642, 0.319, -0.018],
        [-0.557, 0.373, 0.182],
        [-0.311, 0.342, 0.373],
        [0.049, 0.278, 0.438],
      ],
      [0.019, 0.045, 0.038, 0.012],
      crest,
    );
    roundedTrail(
      m,
      [
        [0.287, 0.284, 0.367],
        [0.516, 0.335, 0.189],
        [0.621, 0.383, -0.055],
      ],
      [0.016, 0.048, 0.022],
      crest,
    );
  };

  sculptures.crab = (m, { trail, spike, dark }) => {
    const shell = '#ba523b';
    const enamel = '#e28154';
    const hinge = '#813c38';
    m.form(
      0,
      0.38,
      -0.12,
      [
        [0, 0.359, 0.305],
        [0.146, 0.606, 0.443],
        [0.309, 0.58, 0.372],
        [0.413, 0.328, 0.275],
      ],
      shell,
      10,
    );
    m.oval(0, 0.745, -0.18, 0.426, 0.095, 0.326, enamel);
    m.oval(0, 0.605, 0.201, 0.418, 0.123, 0.159, hinge);
    for (const side of [-1, 1]) {
      for (const [z, spread] of [
        [0.145, 0.99],
        [-0.065, 1.08],
        [-0.292, 1.02],
        [-0.423, 0.86],
      ]) {
        const knee = [side * spread * 0.79, 0.54, z - 0.14];
        trail(m, [[side * 0.43, 0.508, z], knee, [side * spread, 0.204, z - 0.22]], [0.091, 0.073, 0.023], shell);
        m.oval(...knee, 0.081, 0.078, 0.079, enamel);
      }
      const eye = [side * 0.215, 0.805, 0.299];
      m.rod([side * 0.177, 0.603, 0.22], eye, 0.052, 0.05, hinge, 6);
      m.oval(...eye, 0.078, 0.081, 0.071, '#eabb76');
      m.oval(eye[0] + side * 0.016, eye[1] + 0.014, eye[2] + 0.055, 0.049, 0.052, 0.028, dark);
      const lift = side < 0 ? 0.13 : 0;
      const wrist = [side * 0.615, 0.51 + lift, 0.487];
      trail(m, [[side * 0.435, 0.55, 0.119], [side * 0.799, 0.415 + lift, 0.257], wrist], [0.116, 0.102, 0.139], hinge);
      m.oval(wrist[0], 0.61 + lift, 0.658, 0.247, 0.167, 0.285, shell);
      m.oval(wrist[0] + side * 0.047, 0.702 + lift, 0.639, 0.184, 0.109, 0.209, enamel);
      trail(
        m,
        [
          [side * 0.746, 0.649 + lift, 0.759],
          [side * 0.89, 0.716 + lift, 0.959],
          [side * 0.793, 0.765 + lift, 1.131],
        ],
        [0.151, 0.114, 0.013],
        shell,
      );
      trail(
        m,
        [
          [side * 0.477, 0.579 + lift, 0.765],
          [side * 0.382, 0.595 + lift, 0.947],
          [side * 0.464, 0.644 + lift, 1.075],
        ],
        [0.135, 0.091, 0.012],
        enamel,
      );
      spike(m, [side * 0.795, 0.706 + lift, 0.921], [side * 0.67, 0.684 + lift, 0.965], 0.072, shell);
      spike(m, [side * 0.493, 0.601 + lift, 0.911], [side * 0.59, 0.637 + lift, 0.975], 0.067, enamel);
    }
  };

  sculptures.octopus = (m, { dark }) => {
    const skin = '#9b4d86';
    const light = '#c56fa0';
    const suckers = '#e5b7bb';
    m.oval(0, 0.449, 0.001, 0.528, 0.276, 0.486, skin);
    m.oval(0.035, 0.953, -0.228, 0.467, 0.626, 0.457, skin);
    m.oval(0.034, 1.239, -0.281, 0.389, 0.347, 0.375, light);
    for (const side of [-1, 1]) {
      m.oval(side * 0.339, 0.855, 0.144, 0.19, 0.157, 0.161, light);
      m.oval(side * 0.404, 0.829, 0.242, 0.107, 0.079, 0.076, '#efc17a');
      m.oval(side * 0.425, 0.841, 0.299, 0.071, 0.026, 0.036, dark);
    }
    // Ocho brazos con el último tramo vuelto hacia adentro; la mitad sube de la peana.
    for (let i = 0; i < 8; i++) {
      const angle = (i + 0.3) * (Math.PI / 4);
      const lift = [0.63, 0.31, 0.83, 0.23, 0.53, 0.34, 0.92, 0.29][i];
      const reach = [1.08, 1.3, 1.1, 1.04, 1.24, 1.13, 1.16, 0.99][i];
      const point = (r, y, bend) => [r * Math.sin(angle + bend), y, r * Math.cos(angle + bend)];
      const path = [
        point(0.31, 0.439, -0.11),
        point(0.66, 0.33, -0.16),
        point(reach * 0.88, 0.29, -0.06),
        point(reach, lift + 0.09, 0.13),
        point(reach * 0.88, lift + 0.24, 0.35),
        point(reach * 0.67, lift + 0.17, 0.46),
        point(reach * 0.67, lift + 0.036, 0.52),
      ];
      const radii = [0.169, 0.139, 0.107, 0.083, 0.062, 0.039, 0.008];
      const color = i % 2 ? skin : light;
      const arm = roundedTrail(m, path, radii, color);
      for (const [x, y, z, r] of arm.slice(3, 11)) {
        m.oval(x, y + r * 0.32, z, r * 0.82, r * 0.69, r * 0.82, color);
        m.oval(
          x - Math.sin(angle + 0.2) * r * 0.76,
          y + r * 0.46,
          z - Math.cos(angle + 0.2) * r * 0.76,
          r * 0.43,
          r * 0.37,
          r * 0.43,
          suckers,
        );
      }
    }
  };

  sculptures['big-cat'] = (m, { trail, dark }) => {
    const fur = '#cf9a56';
    const stripe = '#b2814e';
    const cream = '#e6c796';
    m.oval(0, 0.808, -0.124, 0.314, 0.257, 0.666, fur);
    m.oval(0, 0.694, 0.036, 0.256, 0.184, 0.443, cream);
    m.oval(0, 0.845, 0.343, 0.364, 0.299, 0.31, fur);
    m.oval(0, 0.8, 0.569, 0.288, 0.241, 0.253, cream);
    m.oval(0, 0.914, 0.686, 0.259, 0.205, 0.271, fur);
    m.oval(0, 0.796, 0.796, 0.166, 0.099, 0.16, cream);
    m.oval(0, 0.853, 0.967, 0.091, 0.046, 0.043, dark);
    for (const side of [-1, 1]) {
      m.oval(side * 0.162, 1.076, 0.617, 0.095, 0.088, 0.068, stripe);
      m.oval(side * 0.176, 1.093, 0.659, 0.057, 0.053, 0.03, cream);
      m.oval(side * 0.099, 0.827, 0.887, 0.112, 0.077, 0.098, cream);
      m.oval(side * 0.173, 0.949, 0.873, 0.06, 0.041, 0.036, dark);
      m.oval(side * 0.177, 0.953, 0.897, 0.034, 0.027, 0.017, '#edc680');
      for (const [z, x, y] of [
        [0.402, 0.309, 1.066],
        [0.018, 0.279, 0.966],
        [-0.223, 0.283, 0.976],
        [-0.45, 0.251, 0.964],
      ]) {
        trail(
          m,
          [
            [side * x * 0.51, y + 0.062, z],
            [side * x * 0.94, y - 0.077, z + 0.05],
            [side * x * 1.015, y - 0.213, z + 0.149],
          ],
          [0.031, 0.031, 0.01],
          stripe,
        );
      }
      const forefoot = [side * 0.264, 0.274, side > 0 ? 0.727 : 0.39];
      trail(
        m,
        [[side * 0.244, 0.822, 0.387], [side * 0.292, 0.466, forefoot[2] - 0.16], forefoot],
        [0.143, 0.104, 0.079],
        fur,
      );
      m.oval(forefoot[0], 0.245, forefoot[2] + 0.07, 0.117, 0.064, 0.148, cream);
      const haunch = [side * 0.229, 0.735, -0.536];
      const heel = [side * 0.301, 0.279, -0.668 - side * 0.123];
      m.oval(...haunch, 0.173, 0.234, 0.249, fur);
      trail(m, [haunch, [side * 0.306, 0.47, -0.4 - side * 0.074], heel], [0.159, 0.105, 0.069], fur);
      m.oval(heel[0], 0.237, heel[2] + 0.105, 0.111, 0.057, 0.149, cream);
    }
    trail(
      m,
      [
        [0, 0.843, -0.658],
        [0.122, 0.842, -0.976],
        [0.297, 0.894, -1.2],
        [0.527, 1.086, -1.226],
        [0.602, 1.176, -1.058],
      ],
      [0.1, 0.071, 0.055, 0.05, 0.034],
      fur,
    );
    m.oval(0.596, 1.171, -1.045, 0.066, 0.069, 0.094, stripe);
  };

  sculptures.ape = (m, { trail, spike, dark }) => {
    const fur = '#51434d';
    const silver = '#8f8288';
    const skin = '#84706d';
    m.oval(0, 0.831, -0.249, 0.409, 0.325, 0.341, fur);
    m.oval(0, 1.139, 0.015, 0.521, 0.424, 0.373, fur);
    m.oval(0, 1.337, -0.217, 0.497, 0.327, 0.235, silver);
    m.oval(0, 0.981, 0.293, 0.306, 0.294, 0.137, skin);
    m.oval(0, 1.454, 0.298, 0.298, 0.291, 0.294, fur);
    m.oval(0, 1.418, 0.49, 0.223, 0.208, 0.171, skin);
    m.oval(0, 1.285, 0.571, 0.186, 0.107, 0.139, '#625459');
    m.oval(0, 1.391, 0.643, 0.124, 0.063, 0.061, dark);
    for (const side of [-1, 1]) {
      const shoulder = [side * 0.466, 1.33, 0.12];
      const elbow = [side * 0.687, 0.806, 0.317 - side * 0.16];
      const fist = [side * 0.693, side < 0 ? 0.338 : 0.407, 0.608 - side * 0.1];
      trail(m, [shoulder, elbow, fist], [0.228, 0.187, 0.142], fur);
      m.oval(...shoulder, 0.253, 0.267, 0.272, fur);
      m.oval(shoulder[0], 1.466, 0.036, 0.22, 0.159, 0.213, silver);
      m.oval(...fist, 0.189, 0.157, 0.203, skin);
      for (const finger of [-0.115, 0, 0.115])
        m.oval(fist[0] + finger, fist[1] - 0.047, fist[2] + 0.128, 0.066, 0.085, 0.083, '#a18a80');
      spike(m, [side * 0.655, 0.925, 0.256], [side * 0.858, 0.593, 0.342], 0.133, fur);
      const ankle = [side * 0.354, 0.275, -0.34 + side * 0.151];
      trail(
        m,
        [[side * 0.231, 0.862, -0.25], [side * 0.402, 0.488, ankle[2] + 0.194], ankle],
        [0.203, 0.151, 0.109],
        fur,
      );
      m.oval(ankle[0], 0.239, ankle[2] + 0.086, 0.132, 0.061, 0.192, skin);
      m.oval(side * 0.241, 1.467, 0.389, 0.079, 0.088, 0.062, skin);
      m.oval(side * 0.106, 1.467, 0.625, 0.056, 0.037, 0.033, dark);
      m.oval(side * 0.104, 1.471, 0.651, 0.021, 0.018, 0.015, '#cfaa73');
      m.rod([side * 0.035, 1.508, 0.634], [side * 0.19, 1.55, 0.546], 0.057, 0.058, fur, 7);
    }
  };
  sculptures.elephant = (m, { trail, spike, bone, dark }) => {
    const fur = '#83604e';
    const fringe = '#a77754';
    const feet = '#625047';
    const ear = '#9e7867';
    m.oval(0, 1.207, -0.194, 0.518, 0.585, 0.789, fur);
    m.oval(0, 1.433, 0.249, 0.479, 0.592, 0.522, fringe);
    m.oval(0, 1.495, 0.659, 0.347, 0.37, 0.336, fur);
    m.oval(0, 1.738, 0.756, 0.281, 0.246, 0.239, fringe);
    trail(
      m,
      [
        [0, 1.241, -0.881],
        [0.083, 0.827, -1.064],
        [0.174, 0.619, -1.076],
      ],
      [0.072, 0.054, 0.036],
      fringe,
    );
    m.oval(0.179, 0.569, -1.079, 0.068, 0.122, 0.061, feet);
    const trunk = [
      [0, 1.474, 0.89],
      [0, 1.16, 1.04],
      [0.034, 0.815, 1.19],
      [0.127, 0.594, 1.37],
      [0.258, 0.666, 1.523],
      [0.321, 0.856, 1.536],
    ];
    const rings = [0.2, 0.177, 0.151, 0.12, 0.097, 0.077];
    trail(m, trunk, rings, fur);
    for (let i = 1; i < trunk.length; i++) {
      const r = rings[i];
      m.oval(...trunk[i], r, r * 0.92, r, i % 2 ? ear : fur);
    }
    m.oval(0.324, 0.906, 1.55, 0.051, 0.024, 0.049, feet);
    for (const side of [-1, 1]) {
      m.oval(side * 0.293, 1.445, 0.573, 0.235, 0.301, 0.132, ear);
      m.oval(side * 0.393, 1.367, 0.58, 0.125, 0.208, 0.079, fringe);
      m.oval(side * 0.247, 1.545, 0.884, 0.061, 0.047, 0.038, dark);
      m.oval(side * 0.26, 1.554, 0.912, 0.022, 0.022, 0.01, '#e4be84');
      roundedTrail(
        m,
        [
          [side * 0.24, 1.239, 0.849],
          [side * 0.37, 0.987, 1.127],
          [side * 0.457, 0.95, 1.416],
          [side * 0.496, 1.09, 1.65],
          [side * 0.451, 1.293, 1.759],
        ],
        [0.116, 0.102, 0.08, 0.063, 0.007],
        bone,
      );
      for (const [z, step] of [
        [0.34, side * 0.083],
        [-0.578, -side * 0.102],
      ]) {
        const ankle = [side * 0.355, 0.323, z + step];
        trail(m, [[side * 0.293, 1.151, z], [side * 0.36, 0.667, z + step * 0.31], ankle], [0.224, 0.164, 0.147], fur);
        m.oval(ankle[0], 0.271, ankle[2] + 0.046, 0.18, 0.084, 0.201, feet);
        for (const dx of [-0.077, 0, 0.077])
          m.oval(ankle[0] + dx, 0.247, ankle[2] + 0.215 - Math.abs(dx) * 0.34, 0.034, 0.044, 0.03, ear);
      }
      for (const [z, y, x, tone] of [
        [-0.703, 1.35, 0.321, fringe],
        [-0.482, 1.25, 0.437, fur],
        [-0.242, 1.252, 0.498, fringe],
        [0.01, 1.358, 0.521, fur],
        [0.218, 1.429, 0.457, fringe],
        [0.413, 1.567, 0.404, fringe],
        [0.791, 1.804, 0.159, fringe],
      ])
        spike(m, [side * x, y, z], [side * (x + 0.012), y - 0.397, z + 0.057], 0.112, tone);
    }
  };

  sculptures.dinosaur = (m, { trail, spike, bone, dark }) => {
    const hide = '#ae7650';
    const saddle = '#78524c';
    const belly = '#d9a978';
    const gums = '#542e3a';
    m.oval(0, 1.035, -0.207, 0.44, 0.395, 0.619, hide);
    m.oval(0, 1.183, 0.178, 0.356, 0.375, 0.455, hide);
    m.oval(0, 0.959, 0.229, 0.298, 0.239, 0.373, belly);
    roundedTrail(
      m,
      [
        [0, 1.054, -0.564],
        [-0.09, 0.929, -1.019],
        [-0.311, 0.849, -1.421],
        [-0.657, 0.897, -1.654],
        [-0.951, 1.07, -1.637],
        [-1.112, 1.144, -1.509],
      ],
      [0.261, 0.185, 0.131, 0.091, 0.056, 0.007],
      hide,
    );
    trail(
      m,
      [
        [0, 1.208, 0.249],
        [0, 1.465, 0.526],
        [0.012, 1.591, 0.782],
      ],
      [0.275, 0.235, 0.218],
      hide,
    );
    for (const [x, y, z, r] of [
      [0, 1.333, -0.55, 0.126],
      [0, 1.416, -0.257, 0.155],
      [0, 1.502, 0.048, 0.13],
      [0, 1.593, 0.351, 0.113],
      [-0.132, 1.068, -1.013, 0.106],
      [-0.337, 0.94, -1.412, 0.087],
    ])
      m.oval(x, y, z, r * 1.58, 0.042, r * 0.94, '#8c5c4d');
    // Hocico macizo y mandíbula abierta, con las dos hileras de dientes a la vista.
    m.oval(0.03, 1.737, 0.828, 0.306, 0.271, 0.347, saddle);
    m.oval(0.051, 1.766, 1.105, 0.273, 0.21, 0.384, hide);
    m.oval(0.047, 1.627, 1.092, 0.24, 0.1, 0.34, gums);
    m.offset(0.034, 1.42, 0.872, 1, 0, 0.31);
    m.oval(0, 0, 0.21, 0.215, 0.086, 0.36, belly);
    m.oval(0, 0.052, 0.226, 0.192, 0.049, 0.326, gums);
    for (const side of [-1, 1])
      for (const z of [0.126, 0.253, 0.382, 0.476])
        spike(m, [side * (0.177 - z * 0.075), 0.064, z], [side * (0.157 - z * 0.07), 0.14, z + 0.021], 0.031, bone);
    m.offset(0, 0, 0);
    for (const side of [-1, 1]) {
      const front = side < 0 ? 0.272 : -0.189;
      const knee = [side * 0.422, 0.694, front + 0.172];
      const hock = [side * 0.451, 0.361, front - 0.121];
      const foot = [side * 0.461, 0.253, front + 0.036];
      m.oval(side * 0.346, 0.954, front - 0.145, 0.229, 0.366, 0.318, hide);
      trail(m, [[side * 0.332, 1.053, front - 0.154], knee, hock, foot], [0.244, 0.145, 0.112, 0.092], hide);
      for (const toe of [-1, 0, 1]) {
        const x = foot[0] + toe * 0.081;
        const tip = [x + toe * 0.055, 0.23, front + 0.264 - Math.abs(toe) * 0.055];
        m.rod(foot, tip, 0.079, 0.049, saddle, 7);
        spike(m, tip, [tip[0], 0.203, tip[2] + 0.095], 0.042, bone);
      }
      const hand = [side * 0.297, 0.988, 0.735 + side * 0.062];
      trail(m, [[side * 0.265, 1.207, 0.385], [side * 0.369, 0.969, 0.51], hand], [0.098, 0.059, 0.047], hide);
      for (const dx of [-0.034, 0.032])
        spike(m, [hand[0] + dx, hand[1], hand[2]], [hand[0] + dx * 1.8, hand[1] - 0.076, hand[2] + 0.106], 0.031, bone);
      m.oval(0.034 + side * 0.244, 1.794, 0.969, 0.066, 0.061, 0.053, dark);
      m.oval(0.034 + side * 0.27, 1.803, 1.005, 0.039, 0.033, 0.024, '#f4c367');
      m.rod([0.034 + side * 0.256, 1.857, 0.874], [0.04 + side * 0.242, 1.844, 1.032], 0.068, 0.054, saddle, 7);
      m.oval(0.05 + side * 0.14, 1.811, 1.394, 0.039, 0.029, 0.03, dark);
      for (const [z, x, length] of [
        [0.931, 0.236, 0.094],
        [1.037, 0.234, 0.108],
        [1.145, 0.233, 0.1],
        [1.248, 0.217, 0.079],
        [1.338, 0.173, 0.062],
      ])
        spike(m, [0.051 + side * x, 1.635, z], [0.05 + side * (x - 0.021), 1.635 - length, z + 0.016], 0.033, bone);
    }
  };

  sculptures.horse = (m, { beast, trail, leather, metal }) => {
    m.figureScale(1.16);
    beast(m, 'horse');
    const mane = '#57505a';
    const cloth = '#297777';
    const trim = '#d8b373';
    const brass = metal('#bc9b59');
    m.oval(0, 1.134, 0.357, 0.166, 0.237, 0.144, '#939095');
    trail(
      m,
      [
        [0, 1.521, 0.384],
        [0, 1.44, 0.285],
        [0, 1.255, 0.136],
        [0, 1.068, 0.101],
      ],
      [0.108, 0.093, 0.105, 0.041],
      mane,
    );
    trail(
      m,
      [
        [0, 0.969, -0.467],
        [-0.053, 0.855, -0.632],
        [-0.13, 0.578, -0.705],
        [-0.242, 0.313, -0.729],
      ],
      [0.098, 0.111, 0.088, 0.027],
      mane,
    );
    m.oval(0, 1.105, -0.09, 0.252, 0.118, 0.307, cloth);
    m.oval(0, 1.199, -0.118, 0.2, 0.068, 0.222, leather);
    m.oval(0, 1.254, 0.066, 0.155, 0.073, 0.069, leather);
    m.oval(0, 1.254, -0.315, 0.179, 0.091, 0.056, leather);
    for (const side of [-1, 1]) {
      const x = side * 0.257;
      m.membrane([x * 0.8, 1.164, 0.146], [x, 0.88, 0.116], [x, 0.898, -0.368], cloth);
      m.membrane([x * 0.8, 1.164, 0.146], [x, 0.898, -0.368], [x * 0.78, 1.146, -0.356], cloth);
      m.rod([x, 0.91, 0.114], [x, 0.925, -0.359], 0.022, 0.022, trim, 6);
      m.rod([x * 0.67, 1.218, -0.073], [x * 1.13, 0.815, -0.053], 0.035, 0.026, leather, 6);
      const stirrup = [
        [x * 1.13, 0.816, -0.053],
        [x * 1.21, 0.743, 0.004],
        [x * 1.21, 0.743, -0.129],
        [x * 1.13, 0.816, -0.053],
      ];
      trail(m, stirrup, [0.02, 0.024, 0.024, 0.02], brass);
      m.oval(side * 0.251, 0.221, 0.382 + side * 0.09, 0.09, 0.062, 0.125, mane);
      trail(
        m,
        [
          [side * 0.13, 1.511, 0.504],
          [side * 0.167, 1.422, 0.654],
          [side * 0.119, 1.391, 0.84],
        ],
        [0.019, 0.024, 0.021],
        leather,
      );
      m.oval(side * 0.131, 1.391, 0.806, 0.033, 0.031, 0.036, brass);
      trail(
        m,
        [
          [side * 0.129, 1.391, 0.798],
          [side * 0.211, 1.171, 0.481],
          [side * 0.134, 1.277, 0.079],
        ],
        [0.017, 0.022, 0.017],
        leather,
      );
    }
    trail(
      m,
      [
        [-0.126, 1.396, 0.818],
        [0, 1.447, 0.898],
        [0.126, 1.396, 0.818],
      ],
      [0.024, 0.028, 0.024],
      leather,
    );
  };

  sculptures.wyvern = (m, { trail, spike, stand, bone, dark }) => {
    const scale = '#6d8253';
    const keel = '#b3a571';
    const webbing = '#a07850';
    const webShade = '#86664a';
    const stinger = '#563936';
    stand(m, 0.886, 0, -0.14);
    m.oval(0, 1.075, -0.161, 0.355, 0.319, 0.458, scale);
    m.oval(0, 1.228, 0.09, 0.298, 0.364, 0.364, scale);
    m.oval(0, 1.174, 0.263, 0.202, 0.327, 0.209, keel);
    trail(
      m,
      [
        [0, 1.324, 0.159],
        [0, 1.605, 0.327],
        [0.018, 1.639, 0.605],
      ],
      [0.224, 0.169, 0.139],
      scale,
    );
    m.oval(0.019, 1.644, 0.619, 0.208, 0.172, 0.239, scale);
    m.oval(0.023, 1.591, 0.868, 0.143, 0.092, 0.251, scale);
    m.oval(0.021, 1.5, 0.842, 0.131, 0.054, 0.216, keel);
    m.oval(0.023, 1.54, 0.887, 0.14, 0.044, 0.214, dark);
    const tail = [
      [0, 1.1, -0.462],
      [0.052, 0.958, -0.803],
      [0.274, 0.912, -1.102],
      [0.627, 1.014, -1.265],
      [0.912, 1.229, -1.121],
      [0.963, 1.486, -0.861],
      [0.893, 1.554, -0.623],
    ];
    roundedTrail(m, tail, [0.201, 0.148, 0.109, 0.082, 0.062, 0.052, 0.047], scale);
    trail(m, [tail.at(-1), [0.836, 1.516, -0.473], [0.753, 1.334, -0.341]], [0.102, 0.151, 0.01], stinger);
    m.oval(0.856, 1.512, -0.506, 0.106, 0.12, 0.146, '#8f5040');
    for (const side of [-1, 1]) {
      const y = side < 0 ? 0.094 : -0.072;
      const joint = [side * 0.203, 1.322, -0.083];
      const elbow = [side * 0.454, 1.617 + y, 0.07];
      const wrist = [side * 0.964, 1.941 + y, 0.228];
      const fingers = [
        [side * 1.655, 1.781 + y, -0.218],
        [side * 1.565, 1.219 + y, -0.753],
        [side * 1.111, 1.021 + y, -0.908],
        [side * 0.665, 1.062 + y, -0.826],
        [side * 0.153, 1.102, -0.374],
      ];
      m.membrane(joint, elbow, fingers[4], webShade);
      m.membrane(elbow, wrist, fingers[4], webShade);
      for (let i = 1; i < fingers.length; i++) {
        const a = fingers[i - 1];
        const b = fingers[i];
        const scallop = a.map((n, axis) => 0.39 * (n + b[axis]) + 0.22 * wrist[axis]);
        const color = i % 2 ? webbing : webShade;
        m.membrane(wrist, a, scallop, color);
        m.membrane(wrist, scallop, b, color);
        m.rod(wrist, a, 0.04, 0.011, scale, 7);
      }
      trail(m, [joint, elbow, wrist], [0.106, 0.082, 0.055], scale);
      spike(m, wrist, [wrist[0] + side * 0.111, wrist[1] + 0.133, wrist[2] + 0.097], 0.044, bone);
      const thigh = [side * 0.224, 1.091, -0.187];
      const knee = [side * 0.345, 0.805 + y, 0.132];
      const claw = [side * 0.375, 0.523 + y, 0.047 - y];
      trail(m, [thigh, knee, claw], [0.155, 0.109, 0.07], scale);
      for (const dx of [-0.063, 0.009, 0.072])
        spike(
          m,
          [claw[0] + dx * 0.56, claw[1], claw[2]],
          [claw[0] + dx * 1.5, claw[1] - 0.072, claw[2] + 0.164],
          0.047,
          stinger,
        );
      m.oval(0.018 + side * 0.17, 1.686, 0.756, 0.046, 0.04, 0.032, '#eaca77');
      m.rod([side * 0.18, 1.729, 0.656], [side * 0.168, 1.716, 0.781], 0.054, 0.032, scale, 6);
      spike(m, [side * 0.151, 1.736, 0.514], [side * 0.29, 1.849, 0.271], 0.067, keel);
      spike(m, [side * 0.119, 1.565, 0.958], [side * 0.129, 1.488, 0.988], 0.023, bone);
    }
    for (const [y, z, width] of [
      [0.989, 0.286, 0.174],
      [1.105, 0.358, 0.179],
      [1.224, 0.395, 0.167],
      [1.344, 0.453, 0.132],
      [1.448, 0.52, 0.101],
    ])
      m.oval(0, y, z, width, 0.055, 0.08, keel);
  };
  sculptures.myconid = (m, { trail, glow, dark }) => {
    const stem = '#d0bc99';
    const gills = '#a8857f';
    const cap = '#a54e58';
    const rim = '#d08878';
    m.form(
      0,
      0.648,
      -0.04,
      [
        [0, 0.229, 0.165],
        [0.247, 0.227, 0.198],
        [0.509, 0.271, 0.215],
        [0.781, 0.232, 0.197],
      ],
      stem,
      9,
    );
    m.oval(0, 1.375, 0.016, 0.233, 0.219, 0.203, stem);
    for (const side of [-1, 1]) {
      const foot = [side * 0.23, 0.26, side > 0 ? -0.139 : 0.152];
      trail(m, [[side * 0.137, 0.725, -0.033], [side * 0.195, 0.427, foot[2]], foot], [0.138, 0.113, 0.092], stem);
      m.oval(foot[0], 0.238, foot[2] + 0.066, 0.149, 0.069, 0.155, gills);
      const wrist = [side * 0.493, side > 0 ? 1.12 : 0.733, side > 0 ? 0.339 : 0.177];
      trail(m, [[side * 0.225, 1.14, -0.002], [side * 0.414, 0.936, 0.012], wrist], [0.145, 0.099, 0.078], stem);
      m.oval(...wrist, 0.115, 0.096, 0.103, stem);
      m.oval(side * 0.1, 1.348, 0.186, 0.069, 0.069, 0.041, gills);
      m.oval(side * 0.104, 1.342, 0.218, 0.042, 0.039, 0.02, dark);
    }
    m.oval(0.014, 1.548, -0.02, 0.589, 0.116, 0.457, gills);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      m.rod(
        [0.22 * Math.cos(a), 1.49, 0.18 * Math.sin(a)],
        [0.538 * Math.cos(a), 1.535, 0.408 * Math.sin(a)],
        0.021,
        0.021,
        stem,
        5,
      );
    }
    m.form(
      0.014,
      1.555,
      -0.02,
      [
        [0, 0.56, 0.419],
        [0.047, 0.61, 0.47],
        [0.162, 0.516, 0.414, -0.038, -0.036],
        [0.325, 0.31, 0.29, -0.108, -0.066],
        [0.384, 0.12, 0.137, -0.161, -0.09],
      ],
      cap,
      14,
      true,
    );
    for (const [x, y, z, r] of [
      [-0.431, 1.662, 0.246, 0.088],
      [-0.281, 1.783, 0.137, 0.085],
      [0.13, 1.779, -0.12, 0.094],
      [0.329, 1.683, 0.188, 0.078],
      [-0.16, 1.779, -0.369, 0.077],
      [-0.414, 1.694, -0.278, 0.07],
      [0.058, 1.704, 0.357, 0.059],
      [-0.128, 1.923, -0.11, 0.066],
    ])
      m.oval(x, y, z, r, r * 0.47, r * 0.87, rim);
    const spores = glow('#efc8dd', 0.7);
    for (const [x, y, z, r] of [
      [0.57, 1.269, 0.289, 0.094],
      [0.708, 1.389, 0.239, 0.065],
      [0.668, 1.451, 0.385, 0.041],
      [0.829, 1.516, 0.193, 0.033],
      [-0.55, 1.164, -0.272, 0.068],
      [-0.663, 1.296, -0.321, 0.047],
      [-0.701, 1.418, -0.387, 0.026],
    ])
      m.oval(x, y, z, r, r * 0.9, r, spores);
  };

  sculptures.treant = (m, { trail, spike, glow }) => {
    const bark = '#6b4f3e';
    const grain = '#a07a56';
    const split = '#433639';
    const leaf = '#5a774c';
    const tips = '#859558';
    m.form(
      0,
      0.705,
      -0.104,
      [
        [0, 0.449, 0.355],
        [0.392, 0.36, 0.277],
        [0.786, 0.423, 0.309, -0.016],
        [1.188, 0.501, 0.363, -0.046],
        [1.555, 0.342, 0.269, -0.061],
        [1.914, 0.219, 0.215, 0.011],
        [2.182, 0.107, 0.117, 0.17],
      ],
      bark,
      10,
    );
    m.oval(-0.052, 1.81, 0.154, 0.336, 0.337, 0.221, grain);
    m.oval(-0.069, 1.637, 0.35, 0.219, 0.057, 0.037, split);
    m.oval(-0.047, 1.76, 0.391, 0.111, 0.134, 0.066, bark);
    m.oval(-0.032, 1.196, 0.174, 0.127, 0.172, 0.057, grain);
    m.oval(-0.04, 1.205, 0.225, 0.069, 0.115, 0.03, split);
    for (const side of [-1, 1]) {
      const x = side * 0.154 - 0.057;
      m.oval(x, 1.85, 0.378, 0.103, 0.089, 0.053, split);
      m.oval(x, 1.852, 0.424, 0.053, 0.041, 0.022, glow('#e8ca75', 0.8));
      m.rod([x - side * 0.086, 1.941, 0.403], [x + side * 0.112, 2.008, 0.338], 0.063, 0.077, bark, 6);
      const ankle = [side * 0.474, 0.313, side > 0 ? -0.321 : 0.348];
      trail(
        m,
        [[side * 0.239, 0.962, -0.129], [side * 0.394, 0.566, ankle[2] + 0.15], ankle],
        [0.261, 0.226, 0.162],
        bark,
      );
      for (const toe of [-1, 0, 1])
        trail(
          m,
          [
            ankle,
            [ankle[0] + toe * 0.16, 0.234, ankle[2] + 0.178],
            [ankle[0] + toe * 0.32, 0.2, ankle[2] + 0.441 - Math.abs(toe) * 0.11],
          ],
          [0.145, 0.094, 0.014],
          toe === 0 ? grain : bark,
        );
      const shoulder = [side * 0.358, 1.911, -0.122];
      const elbow = [side * 0.785, 1.683 + side * 0.312, -0.073];
      const wrist = [side * 1.123, 1.316 + side * 0.39, side > 0 ? 0.381 : 0.144];
      trail(m, [shoulder, elbow, wrist], [0.25, 0.164, 0.114], bark);
      m.oval(...elbow, 0.167, 0.161, 0.159, grain);
      m.oval(...wrist, 0.193, 0.154, 0.178, bark);
      for (const finger of [-1, 0, 1]) {
        const z = wrist[2] + finger * 0.13;
        trail(
          m,
          [
            wrist,
            [wrist[0] + side * 0.17, wrist[1] - 0.113 + finger * 0.036, z + 0.091],
            [wrist[0] + side * (0.09 + finger * 0.07), wrist[1] - 0.277 + finger * 0.057, z + 0.205],
          ],
          [0.095, 0.065, 0.019],
          grain,
        );
      }
      spike(m, elbow, [elbow[0] + side * 0.259, elbow[1] + 0.391, elbow[2] - 0.124], 0.108, grain);
      for (const [z, x, bend, color] of [
        [0.224, 0.262, -0.03, grain],
        [-0.299, 0.236, 0.13, split],
        [-0.101, 0.365, -0.087, grain],
      ])
        trail(
          m,
          [
            [side * x, 0.732, z],
            [side * (x + bend), 1.204, z * 0.93],
            [side * (x + 0.018), 1.591, z * 1.21],
            [side * (x + bend * 0.8), 2.086, z * 0.9],
          ],
          [0.066, 0.048, 0.05, 0.017],
          color,
        );
    }
    for (const [root, fork, tip, twig] of [
      [
        [-0.222, 2.012, -0.166],
        [-0.537, 2.375, -0.27],
        [-1.067, 2.712, -0.305],
        [-0.503, 2.831, -0.027],
      ],
      [
        [0.084, 2.137, -0.169],
        [0.378, 2.553, -0.252],
        [0.798, 2.908, -0.511],
        [0.359, 3.065, -0.042],
      ],
      [
        [0.101, 2.244, -0.291],
        [-0.019, 2.557, -0.518],
        [-0.269, 2.835, -0.84],
        [0.095, 2.954, -0.638],
      ],
      [
        [0.037, 2.109, 0.033],
        [0.188, 2.461, 0.244],
        [0.515, 2.727, 0.469],
        [0.042, 2.789, 0.446],
      ],
    ]) {
      trail(m, [root, fork, tip], [0.195, 0.116, 0.02], bark);
      spike(m, fork, twig, 0.102, grain);
    }
    for (const [x, y, z, w, h, d, color] of [
      [-0.824, 2.654, -0.267, 0.395, 0.158, 0.26, leaf],
      [-0.67, 2.803, -0.197, 0.268, 0.127, 0.202, tips],
      [-0.276, 2.795, -0.691, 0.439, 0.15, 0.287, leaf],
      [-0.103, 2.931, -0.779, 0.284, 0.114, 0.205, tips],
      [0.679, 2.83, -0.433, 0.37, 0.157, 0.308, leaf],
      [0.551, 2.968, -0.403, 0.26, 0.125, 0.217, tips],
      [0.397, 2.619, 0.389, 0.355, 0.144, 0.263, leaf],
      [0.289, 2.734, 0.433, 0.238, 0.104, 0.175, tips],
      [-0.639, 1.831, -0.12, 0.204, 0.097, 0.149, leaf],
      [0.406, 0.693, -0.222, 0.166, 0.088, 0.126, leaf],
    ]) {
      m.oval(x, y, z, w, h, d, color);
      m.oval(x - w * 0.55, y - h * 0.07, z + d * 0.42, w * 0.73, h * 0.84, d * 0.68, color);
      m.oval(x + w * 0.51, y + h * 0.29, z - d * 0.34, w * 0.59, h * 0.86, d * 0.79, color);
      m.oval(x + w * 0.25, y + h * 0.57, z + d * 0.37, w * 0.46, h * 0.62, d * 0.59, tips);
    }
  };

  sculptures['shambling-mound'] = (m, { trail, spike, glow }) => {
    const compost = '#3b3931';
    const moss = '#637847';
    const vine = '#a5a34c';
    const roots = '#977454';
    m.oval(0, 0.589, -0.099, 0.614, 0.423, 0.557, compost);
    m.oval(-0.065, 1.032, -0.104, 0.607, 0.497, 0.546, compost);
    m.oval(-0.119, 1.405, 0.015, 0.405, 0.318, 0.411, moss);
    m.oval(-0.129, 1.219, 0.392, 0.297, 0.142, 0.078, '#34392d');
    m.oval(-0.115, 1.049, 0.411, 0.178, 0.073, 0.071, '#34392d');
    for (const side of [-1, 1]) {
      m.oval(-0.125 + side * 0.128, 1.217 + side * 0.023, 0.459, 0.048, 0.046, 0.032, glow('#d3cf66', 0.7));
      const foot = [side * 0.351, 0.273, side > 0 ? -0.142 : 0.272];
      const shoulder = [side * 0.425, 1.156, -0.046];
      const elbow = [side * 0.692, 0.808 + side * 0.124, side * -0.106];
      const knot = [side * 0.916, 0.505 + side * 0.154, 0.424 + side * 0.164];
      trail(
        m,
        [[side * 0.31, 0.791, -0.102], [side * 0.426, 0.459, foot[2] - 0.074], foot],
        [0.282, 0.21, 0.171],
        compost,
      );
      m.oval(foot[0], 0.264, foot[2] + 0.095, 0.275, 0.087, 0.244, moss);
      trail(m, [shoulder, elbow, knot], [0.25, 0.224, 0.203], moss);
      m.oval(...shoulder, 0.308, 0.281, 0.317, moss);
      m.oval(...knot, 0.229, 0.216, 0.214, compost);
      for (const [i, dx] of [-0.133, -0.025, 0.109].entries()) {
        const end = [knot[0] + side * dx * 1.8, knot[1] - 0.153 - i * 0.026, knot[2] + 0.308 - i * 0.055];
        roundedTrail(
          m,
          [
            [elbow[0] + side * dx, elbow[1] + 0.181, elbow[2]],
            [knot[0] + side * dx, knot[1] + 0.126, knot[2] + 0.085],
            [end[0] + side * 0.063, end[1] + 0.114, end[2] + 0.024],
            end,
          ],
          [0.074, 0.079, 0.055, 0.015],
          i === 1 ? roots : vine,
        );
      }
      for (const [z, y, x, end] of [
        [-0.482, 1.036, 0.318, 0.627],
        [-0.313, 1.329, 0.301, 0.549],
        [-0.103, 1.448, 0.253, 0.592],
        [0.216, 1.292, 0.298, 0.437],
      ]) {
        roundedTrail(
          m,
          [
            [side * x, y, z],
            [side * end, y - 0.276, z - 0.145],
            [side * (end - 0.041), y - 0.565, z + 0.034],
            [side * (end + 0.154), y - 0.693, z + 0.183],
          ],
          [0.097, 0.088, 0.056, 0.014],
          z < -0.2 ? vine : roots,
        );
        spike(m, [side * end, y - 0.261, z - 0.147], [side * (end + 0.211), y - 0.392, z - 0.311], 0.077, moss);
      }
    }
    for (const [x, y, z, w, h, d] of [
      [-0.4, 1.466, 0.279, 0.259, 0.168, 0.252],
      [-0.1, 1.571, 0.069, 0.239, 0.168, 0.221],
      [0.224, 1.456, -0.241, 0.277, 0.184, 0.252],
      [-0.449, 1.226, -0.364, 0.272, 0.198, 0.188],
      [0.014, 1.282, -0.529, 0.265, 0.199, 0.185],
      [0.46, 1.219, -0.273, 0.245, 0.116, 0.181],
      [-0.348, 0.639, 0.223, 0.194, 0.209, 0.179],
      [0.212, 0.749, 0.288, 0.247, 0.218, 0.189],
    ])
      m.oval(x, y, z, w, h, d, moss);
    for (const path of [
      [
        [-0.318, 1.485, 0.434],
        [-0.543, 1.225, 0.313],
        [-0.454, 0.811, 0.524],
        [-0.21, 0.59, 0.617],
        [-0.085, 0.356, 0.694],
      ],
      [
        [0.129, 1.435, 0.313],
        [0.399, 1.244, 0.34],
        [0.492, 0.944, 0.486],
        [0.237, 0.633, 0.516],
        [0.136, 0.426, 0.582],
      ],
      [
        [-0.272, 1.468, -0.401],
        [-0.16, 1.204, -0.684],
        [0.05, 0.886, -0.658],
        [0.109, 0.553, -0.536],
        [-0.111, 0.289, -0.699],
      ],
    ])
      roundedTrail(m, path, [0.078, 0.081, 0.068, 0.045, 0.009], vine);
    roundedTrail(
      m,
      [
        [-0.41, 1.041, -0.36],
        [-0.464, 1.401, -0.389],
        [-0.294, 1.651, -0.184],
        [0.029, 1.736, 0.116],
        [0.351, 1.413, 0.211],
      ],
      [0.056, 0.057, 0.061, 0.053, 0.017],
      roots,
    );
    roundedTrail(
      m,
      [
        [0.517, 0.959, -0.442],
        [0.353, 1.242, -0.522],
        [0.131, 1.558, -0.372],
        [-0.103, 1.675, -0.151],
        [-0.271, 1.609, 0.197],
      ],
      [0.065, 0.056, 0.067, 0.052, 0.022],
      vine,
    );
  };
})(globalThis);
