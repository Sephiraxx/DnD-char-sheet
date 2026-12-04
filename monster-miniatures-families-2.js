/* Esculturas de elementales, constructos y gigantes. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];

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

  function blade(m, outline, [x, y, z], depth, flat, edge) {
    for (const side of sides)
      for (let i = 0; i < outline.length; i++)
        m.membrane([x, y, z + side * depth], outline[i], outline[(i + 1) % outline.length], i % 2 ? edge : flat);
  }

  function spiral(m, [x, y, z], [start, sweep, rise], [inner, outer], [base, tip], color) {
    const segments = Math.ceil(Math.abs(sweep) / 0.35);
    const rings = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const angle = start + t * sweep;
      const radius = inner + t * (outer - inner);
      const width = (base + t * (tip - base)) * (1 + 0.14 * Math.sin(angle * 2));
      rings.push(
        Array.from({ length: 7 }, (_, j) => {
          const section = (j * Math.PI * 2) / 7;
          const lip = radius + width * Math.cos(section);
          return [
            x + lip * Math.cos(angle),
            y + t * rise + width * Math.sin(section) * 0.72,
            z + lip * Math.sin(angle),
          ];
        }),
      );
    }
    for (let i = 1; i < rings.length; i++)
      for (let j = 0; j < rings[i].length; j++) {
        const k = (j + 1) % rings[i].length;
        m.membrane(rings[i - 1][j], rings[i - 1][k], rings[i][j], color);
        m.membrane(rings[i][j], rings[i - 1][k], rings[i][k], color);
      }
  }

  sculptures['elemental-fire'] = (m, { trail, eyes, glow }) => {
    const coal = '#692330';
    const red = glow('#e63d22', 0.56);
    const orange = glow('#ff8528', 0.75);
    const yellow = glow('#ffca48', 0.86);
    const white = glow('#fff1ae');
    m.form(
      0,
      0.18,
      0,
      [
        [0, 0.43, 0.39],
        [0.19, 0.53, 0.43, -0.11],
        [0.52, 0.39, 0.32, -0.17, -0.08],
        [0.94, 0.22, 0.21, 0.04, -0.04],
        [1.23, 0.35, 0.25, 0.16],
        [1.51, 0.45, 0.32, 0.12, 0.078],
        [1.72, 0.28, 0.22, 0.05, 0.14],
      ],
      red,
      12,
    );
    for (const [x, z, angle, height, color] of [
      [-0.39, -0.08, -0.26, 1.23, orange],
      [0.33, 0.16, 0.47, 1.14, orange],
      [-0.12, 0.31, 0.42, 0.89, yellow],
      [0.23, -0.27, -0.43, 1.4, yellow],
      [-0.28, -0.31, 0.12, 1.62, orange],
      [0.08, -0.41, -0.34, 1.03, yellow],
    ]) {
      m.offset(x, 0.25, z, 1, angle, -0.2 * Math.sign(z));
      m.form(
        0,
        0,
        0,
        [
          [0, 0.19, 0.16],
          [height * 0.27, 0.2, 0.14],
          [height * 0.68, 0.115, 0.09, -0.08],
          [height, 0.01, 0.01, 0.06],
        ],
        color,
        8,
      );
      m.offset(0, 0, 0);
    }
    m.oval(0.104, 1.63, 0.18, 0.3, 0.31, 0.25, orange);
    m.oval(0.064, 1.99, 0.205, 0.255, 0.25, 0.209, red);
    m.oval(0.064, 2.028, 0.327, 0.2, 0.198, 0.146, orange);
    m.oval(0.068, 1.94, 0.454, 0.14, 0.102, 0.065, coal);
    m.oval(0.065, 1.907, 0.506, 0.078, 0.036, 0.026, red);
    eyes(m, 0.064, 2.087, 0.451, 0.104, 0.068, white);
    for (const [x, height, bend] of [
      [-0.11, 2.6, -0.28],
      [0.07, 2.85, 0.23],
      [0.23, 2.51, 0.35],
    ]) {
      trail(
        m,
        [
          [x, 2.09, 0.22],
          [x, height - 0.26, 0.015],
          [bend, height, -0.17],
        ],
        [0.14, 0.102, 0.006],
        red,
      );
      trail(
        m,
        [
          [x, 2.12, 0.29],
          [x + 0.03, height - 0.29, 0.103],
          [bend, height - 0.08, -0.104],
        ],
        [0.101, 0.069, 0.004],
        yellow,
      );
    }
    for (const side of sides) {
      const wrist = [side * 0.9, 1.67 + side * 0.24, 0.37];
      const elbow = [side * 0.66, 1.5 + side * 0.2, -0.039];
      trail(m, [[side * 0.28, 1.73, 0.065], elbow, wrist], [0.21, 0.17, 0.136], red);
      trail(m, [[side * 0.36, 1.75, 0.158], [elbow[0], elbow[1], 0.087], wrist], [0.135, 0.119, 0.089], orange);
      for (const finger of [-1, 0, 1])
        trail(
          m,
          [
            wrist,
            [wrist[0] + side * 0.16, wrist[1] + 0.18, 0.4 + finger * 0.12],
            [
              wrist[0] + side * (0.23 + finger * 0.065),
              wrist[1] + 0.34 - Math.abs(finger) * 0.09,
              0.29 + finger * 0.16,
            ],
          ],
          [0.09, 0.054, 0.005],
          finger === 0 ? yellow : orange,
        );
    }
  };

  sculptures['elemental-water'] = (m, { trail, eyes, glow }) => {
    const deep = '#154e72';
    const surf = '#208caa';
    const crest = '#62c9d0';
    const foam = '#ddf9eb';
    m.form(
      0,
      0.18,
      0,
      [
        [0, 0.66, 0.51, -0.12, 0.03],
        [0.26, 0.77, 0.52, -0.06, -0.11],
        [0.55, 0.59, 0.36, 0.08, -0.24],
        [1.03, 0.46, 0.33, 0.25, -0.39],
        [1.44, 0.62, 0.33, 0.12, -0.23],
        [1.79, 0.7, 0.28, -0.09, -0.018],
        [1.95, 0.565, 0.19, -0.19, 0.095],
      ],
      deep,
      14,
      true,
    );
    // Los cortes siguen la curva de la ola desde el lomo hasta el labio espumoso.
    const cuts = [
      [0.14, 1.45, -0.514, 0.49, 0.19, deep],
      [-0.06, 1.985, -0.286, 0.68, 0.28, surf],
      [-0.2, 2.29, -0.031, 0.73, 0.35, surf],
      [-0.23, 2.35, 0.189, 0.714, 0.36, crest],
      [-0.275, 2.254, 0.366, 0.646, 0.38, foam],
      [-0.302, 2.164, 0.449, 0.58, 0.43, foam],
    ].map(([x, y, z, width, sag, color], row) => ({
      color,
      points: [-1, -0.68, -0.36, 0, 0.36, 0.68, 1].map((offset, i) => [
        x + offset * width,
        y - offset * offset * sag + (row === 5 && i % 2 ? -0.073 : 0),
        z - offset * offset * 0.125 + offset * 0.065,
      ]),
    }));
    for (let i = 1; i < cuts.length; i++) {
      const { points, color } = cuts[i];
      const prev = cuts[i - 1].points;
      for (let j = 1; j < points.length; j++) {
        m.membrane(prev[j - 1], prev[j], points[j - 1], color);
        m.membrane(points[j - 1], prev[j], points[j], color);
      }
    }
    m.oval(-0.05, 1.69, 0.295, 0.34, 0.24, 0.283, surf);
    eyes(m, -0.05, 1.755, 0.535, 0.145, 0.067, glow('#c4fff6', 0.65));
    m.rod([-0.17, 1.596, 0.547], [0.035, 1.572, 0.552], 0.042, 0.032, deep, 7);
    for (const [x, y, z] of [
      [-0.64, 1.98, 0.48],
      [-0.317, 2.012, 0.52],
      [0.236, 1.996, 0.479],
    ]) {
      m.oval(x, y, z, 0.041, 0.075, 0.041, foam);
    }
    for (const side of sides) {
      const y = 1.09 + side * 0.29;
      trail(
        m,
        [
          [side * 0.4, 1.48, -0.18],
          [side * 0.74, y - 0.26, 0.05],
          [side * 1.04, y, 0.33],
          [side * 1.16, y + 0.27, 0.54],
        ],
        [0.23, 0.18, 0.135, 0.008],
        surf,
      );
      trail(
        m,
        [
          [side * 0.57, y - 0.2, 0.128],
          [side * 0.99, y + 0.024, 0.39],
          [side * 1.11, y + 0.27, 0.59],
        ],
        [0.107, 0.087, 0.005],
        crest,
      );
      trail(
        m,
        [
          [side * 0.33, 0.24, -0.19],
          [side * 0.68, 0.34, 0.1],
          [side * 0.81, 0.43, 0.43],
          [side * 0.5, 0.28, 0.67],
        ],
        [0.12, 0.11, 0.08, 0.013],
        foam,
      );
      m.oval(side * 1.02, y + 0.37, 0.48, 0.054, 0.072, 0.048, foam);
    }
  };

  sculptures['elemental-air'] = (m, { trail, eyes }) => {
    const shade = '#687c99';
    const mist = '#93aabd';
    const wind = '#c1d7df';
    const high = '#e1eeef';
    m.form(
      0,
      0.19,
      0,
      [
        [0, 0.16, 0.13, -0.26],
        [0.4, 0.23, 0.2, -0.13],
        [0.89, 0.33, 0.27, 0.087],
        [1.44, 0.54, 0.47, 0.115],
        [1.72, 0.62, 0.57, 0.07, -0.035],
        [1.89, 0.46, 0.42, 0.01, -0.062],
        [1.97, 0.27, 0.28, -0.04, -0.02],
        [2.09, 0.09, 0.1, -0.11, 0.034],
      ],
      shade,
      12,
      true,
    );
    spiral(m, [-0.2, 0.26, 0], [-1.1, 10, 1.09], [0.2, 0.52], [0.071, 0.176], mist);
    spiral(m, [0.1, 1.075, 0], [2.7, 8.1, 1.12], [0.45, 0.81], [0.166, 0.071], wind);
    spiral(m, [0.054, 1.79, -0.04], [-0.17, 6.93, 0.65], [0.81, 0.22], [0.128, 0.008], high);
    spiral(m, [0.02, 0.29, 0], [2.4, 2.28, 0.09], [0.68, 0.36], [0.012, 0.083], wind);
    m.oval(0.1, 2.088, 0.49, 0.294, 0.195, 0.252, mist);
    trail(
      m,
      [
        [-0.18, 2.162, 0.62],
        [0.044, 2.211, 0.701],
        [0.278, 2.238, 0.632],
      ],
      [0.041, 0.052, 0.029],
      wind,
    );
    eyes(m, 0.104, 2.256, 0.66, 0.121, 0.067, '#3f536e');
    m.rod([0.019, 2.156, 0.744], [0.187, 2.168, 0.736], 0.032, 0.039, shade, 7);
    for (const [center, size, angle, color] of [
      [[-0.61, 0.52, 0.3], [0.107, 0.055, 0.094], 0.35, '#94785e'],
      [[0.66, 0.88, 0.27], [0.122, 0.06, 0.078], -0.68, '#a89679'],
      [[-0.66, 1.27, -0.33], [0.128, 0.045, 0.093], -0.45, '#776452'],
      [[0.61, 1.7, -0.54], [0.105, 0.065, 0.076], 0.68, '#94785e'],
      [[-0.84, 1.78, 0.195], [0.14, 0.051, 0.072], -0.39, '#887354'],
    ])
      block(m, center, size, color, angle, -0.4);
  };

  sculptures['elemental-earth'] = (m, { trail, spike, eyes, glow }) => {
    const loam = '#453e36';
    const rock = '#805e47';
    const grit = '#ae855e';
    const crystal = '#aa638c';
    const facet = '#efb2b9';
    block(m, [0, 0.916, -0.05], [0.43, 0.24, 0.3], loam, 0.12);
    block(m, [0.053, 1.42, 0], [0.56, 0.49, 0.375], rock, -0.19, 0.08);
    block(m, [0.14, 1.59, 0.22], [0.4, 0.3, 0.265], grit, -0.32, -0.14);
    block(m, [-0.09, 1.89, 0.205], [0.25, 0.27, 0.25], rock, -0.155);
    block(m, [-0.081, 1.971, 0.37], [0.227, 0.097, 0.145], grit, -0.11);
    eyes(m, -0.088, 1.903, 0.463, 0.114, 0.056, glow('#ffcc97'));
    for (const side of sides) {
      const foot = [side * 0.44, 0.315, 0.13 - side * 0.15];
      const knee = [side * 0.44, 0.63, foot[2] + 0.055];
      trail(m, [[side * 0.26, 1.03, -0.05], knee, foot], [0.23, 0.21, 0.17], loam);
      block(m, knee, [0.205, 0.25, 0.215], rock, side * 0.19);
      block(m, foot, [0.25, 0.16, 0.31], grit, -side * 0.11);
      const shoulder = [side * 0.54, 1.59 + side * 0.16, -0.02];
      const elbow = [side * 0.79, 1.17 + side * 0.28, -0.057];
      const fist = [side * 0.89, 0.84 + side * 0.41, 0.34 + side * 0.09];
      trail(m, [shoulder, elbow, fist], [0.26, 0.205, 0.25], loam);
      block(m, shoulder, [0.33, 0.28, 0.304], rock, side * 0.36, 0.1);
      block(m, elbow, [0.225, 0.275, 0.239], grit, side * 0.26, -0.37);
      block(m, fist, [0.28, 0.265, 0.29], rock, side * 0.24, -0.42);
      for (const finger of [-1, 0, 1])
        block(m, [fist[0] + finger * 0.141, fist[1] - 0.04, fist[2] + 0.21], [0.08, 0.113, 0.082], grit, -side * 0.17);
      for (const [x, y, z, dx, dy, dz] of [
        [0.49, shoulder[1] + 0.15, -0.17, 0.14, 0.35, -0.09],
        [0.64, shoulder[1] + 0.08, -0.25, 0.24, 0.33, -0.15],
        [0.26, 1.52, -0.29, 0.07, 0.29, -0.24],
      ]) {
        const tip = [side * (x + dx), y + dy, z + dz];
        spike(m, [side * x, y, z], tip, 0.106, crystal);
        spike(m, [side * x, y + 0.015, z + 0.062], tip, 0.052, facet);
      }
    }
  };

  sculptures.mephit = (m, { trail, spike, eyes, glow, stand }) => {
    const body = '#718997';
    const smoke = '#879fae';
    const wing = '#536881';
    const edge = '#acb9bb';
    const ember = glow('#ffb36b', 0.85);
    stand(m, 0.77, 0, -0.065);
    m.oval(0, 0.88, -0.062, 0.24, 0.27, 0.212, body);
    m.oval(0, 0.945, 0.066, 0.18, 0.193, 0.128, smoke);
    m.oval(0, 1.253, 0.17, 0.267, 0.226, 0.217, body);
    m.oval(0, 1.199, 0.34, 0.18, 0.116, 0.118, smoke);
    m.oval(0, 1.193, 0.426, 0.133, 0.04, 0.045, wing);
    eyes(m, 0, 1.274, 0.372, 0.121, 0.062, ember);
    m.oval(0, 0.993, 0.18, 0.066, 0.076, 0.036, ember);
    for (const side of sides) {
      const hand = [side * 0.44, 0.916 + side * 0.18, 0.32];
      trail(m, [[side * 0.199, 1.025, -0.012], [side * 0.34, 0.919, 0.04], hand], [0.1, 0.073, 0.08], body);
      spike(m, hand, [hand[0] + side * 0.13, hand[1] + 0.035, 0.402], 0.056, smoke);
      const foot = [side * 0.22, 0.55, -0.026 + side * 0.1];
      trail(m, [[side * 0.13, 0.748, -0.075], [side * 0.25, 0.664, 0.103], foot], [0.09, 0.074, 0.069], body);
      m.oval(foot[0], foot[1], foot[2] + 0.082, 0.09, 0.062, 0.126, smoke);
      spike(m, [side * 0.19, 1.305, 0.115], [side * 0.432, 1.53, -0.035], 0.112, edge);
      const shoulder = [side * 0.172, 1.037, -0.168];
      const hinge = [side * 0.56, 1.46 + side * 0.12, -0.259];
      const outline = [
        [side * 1.014, 1.498 + side * 0.12, -0.47],
        [side * 0.846, 0.971, -0.33],
        [side * 0.451, 0.786, -0.289],
        shoulder,
      ];
      m.rod(shoulder, hinge, 0.084, 0.062, smoke, 7);
      for (let i = 0; i < outline.length - 1; i++) {
        m.membrane(hinge, outline[i], outline[i + 1], i === 1 ? smoke : wing);
        m.rod(hinge, outline[i], 0.054, 0.023, edge, 6);
        m.rod(outline[i], outline[i + 1], 0.032, 0.028, body, 6);
      }
      m.oval(side * 0.45, 0.88, -0.43, 0.055, 0.069, 0.04, ember);
      m.oval(hinge[0], hinge[1] + 0.018, hinge[2] + 0.022, 0.066, 0.043, 0.052, ember);
    }
    trail(
      m,
      [
        [0, 0.81, -0.17],
        [-0.12, 0.71, -0.43],
        [-0.33, 0.76, -0.62],
        [-0.38, 0.95, -0.68],
      ],
      [0.116, 0.084, 0.059, 0.005],
      smoke,
    );
  };

  sculptures.genie = (m, { trail, eyes, glow, metal }) => {
    const skin = '#367eaf';
    const light = '#62b1ce';
    const smoke = '#535a86';
    const haze = '#848bb4';
    const silk = '#9c3f68';
    const wrap = '#f1ceb0';
    const gold = metal('#d29a4a');
    m.form(
      0,
      0.17,
      0,
      [
        [0, 0.16, 0.143, -0.36],
        [0.19, 0.37, 0.28, -0.35],
        [0.43, 0.39, 0.31, -0.18, -0.14],
        [0.71, 0.373, 0.286, 0.09, -0.079],
        [0.99, 0.325, 0.255, 0.144, 0.06],
      ],
      smoke,
      12,
      true,
    );
    spiral(m, [-0.28, 0.34, -0.05], [2.5, 8.7, 0.79], [0.42, 0.29], [0.095, 0.16], haze);
    spiral(m, [-0.25, 0.32, -0.04], [4.75, 2.8, -0.092], [0.33, 0.81], [0.162, 0.008], smoke);
    m.form(
      0.135,
      1.08,
      0.061,
      [
        [0, 0.33, 0.235],
        [0.21, 0.32, 0.226],
        [0.4, 0.44, 0.27],
        [0.67, 0.54, 0.292],
        [0.81, 0.36, 0.235],
      ],
      skin,
      12,
      true,
    );
    m.oval(0.14, 1.12, 0.073, 0.366, 0.126, 0.26, silk);
    m.oval(0.144, 1.13, 0.322, 0.113, 0.094, 0.053, gold);
    m.oval(0.125, 1.939, 0.12, 0.155, 0.178, 0.128, skin);
    m.oval(0.109, 2.131, 0.18, 0.223, 0.26, 0.193, light);
    m.oval(0.11, 2.036, 0.281, 0.16, 0.126, 0.128, '#344068');
    m.oval(0.109, 2.385, 0.138, 0.338, 0.201, 0.244, wrap);
    m.oval(0.093, 2.453, 0.107, 0.234, 0.112, 0.232, '#d2a090');
    trail(
      m,
      [
        [-0.214, 2.369, 0.233],
        [-0.148, 2.492, 0.272],
        [0.094, 2.513, 0.315],
        [0.349, 2.397, 0.232],
      ],
      [0.052, 0.074, 0.064, 0.043],
      wrap,
    );
    m.oval(0.1, 2.303, 0.205, 0.313, 0.098, 0.247, silk);
    m.oval(0.132, 2.346, 0.432, 0.098, 0.102, 0.045, gold);
    m.oval(0.132, 2.358, 0.475, 0.059, 0.062, 0.032, glow('#c46085', 0.51));
    trail(
      m,
      [
        [0.12, 2.368, 0.43],
        [0.051, 2.589, 0.326],
        [-0.095, 2.723, 0.258],
      ],
      [0.079, 0.056, 0.007],
      silk,
    );
    eyes(m, 0.11, 2.169, 0.359, 0.088, 0.037, glow('#ecdf9b', 0.75));
    for (const side of sides) {
      const shoulder = [0.135 + side * 0.45, 1.778, 0.057];
      const elbow = [0.145 + side * 0.65, 1.471 + side * 0.038, 0.18];
      const hand = side > 0 ? [0.84, 1.701, 0.45] : [-0.5, 1.52, 0.498];
      trail(m, [shoulder, elbow, hand], [0.187, 0.134, 0.112], skin);
      m.oval(...shoulder, 0.202, 0.19, 0.182, light);
      m.oval(0.135 + side * 0.233, 1.702, 0.268, 0.225, 0.143, 0.112, light);
      const cuff = elbow.map((value, i) => value * 0.43 + hand[i] * 0.57);
      m.rod(cuff, hand, 0.143, 0.125, gold, 10);
      m.oval(...hand, 0.117, 0.112, 0.099, skin);
      m.oval(0.113 + side * 0.218, 2.08, 0.166, 0.063, 0.092, 0.057, gold);
    }
    const heel = [0.88, 1.874, 0.492];
    m.rod([0.785, 1.553, 0.429], heel, 0.057, 0.052, '#524052', 8);
    m.rod([0.72, 1.899, 0.458], [1.038, 1.822, 0.557], 0.044, 0.058, gold, 8);
    blade(
      m,
      [
        heel,
        [0.934, 2.226, 0.56],
        [1.06, 2.517, 0.61],
        [1.422, 2.77, 0.708],
        [1.36, 2.511, 0.69],
        [1.211, 2.266, 0.643],
        [0.988, 1.855, 0.516],
      ],
      [1.107, 2.286, 0.618],
      0.063,
      metal('#87a4be'),
      metal('#daedf0'),
    );
  };
  function emblem(m, points, color, width = 0.028) {
    for (let i = 1; i < points.length; i++) m.rod(points[i - 1], points[i], width, width, color, 6);
  }

  sculptures.golem = (m, { trail, eyes, metal, glow }) => {
    const basalt = '#4f555b';
    const slate = '#7a8181';
    const iron = metal('#394957');
    const rim = metal('#b5a182', 0.5);
    const rune = glow('#66e5c8', 0.91);
    block(m, [0, 0.94, -0.067], [0.337, 0.226, 0.32], basalt);
    block(m, [0, 1.459, -0.036], [0.508, 0.414, 0.338], slate, 0, 0.09);
    block(m, [0, 1.493, 0.279], [0.373, 0.302, 0.143], iron);
    block(m, [0, 1.493, 0.42], [0.243, 0.232, 0.037], rim);
    block(m, [0, 1.493, 0.459], [0.205, 0.198, 0.027], basalt);
    emblem(
      m,
      [
        [-0.125, 1.49, 0.493],
        [0, 1.628, 0.493],
        [0.125, 1.49, 0.493],
        [0, 1.359, 0.493],
        [-0.125, 1.49, 0.493],
      ],
      rune,
    );
    emblem(
      m,
      [
        [0, 1.676, 0.489],
        [0, 1.312, 0.489],
      ],
      rune,
      0.021,
    );
    block(m, [0, 1.436, -0.35], [0.293, 0.309, 0.13], iron);
    for (const y of [1.235, 1.408, 1.58]) block(m, [0, y, -0.477], [0.209, 0.037, 0.037], rim);
    block(m, [0, 1.952, 0.058], [0.263, 0.244, 0.243], basalt);
    block(m, [0, 1.884, 0.233], [0.223, 0.097, 0.098], iron);
    block(m, [0, 1.985, 0.28], [0.204, 0.083, 0.057], iron);
    eyes(m, 0, 1.994, 0.341, 0.116, 0.064, rune);
    block(m, [0, 2.074, 0.16], [0.273, 0.087, 0.178], slate);
    for (const side of sides) {
      const z = side * -0.19;
      const knee = [side * 0.301, 0.632, z];
      const foot = [side * 0.339, 0.295, z + 0.082];
      trail(m, [[side * 0.19, 0.978, -0.064], knee, foot], [0.177, 0.16, 0.16], basalt);
      block(m, [foot[0], 0.481, z], [0.182, 0.195, 0.179], iron, side * 0.1);
      block(m, foot, [0.196, 0.133, 0.257], slate);
      const shoulder = [side * 0.539, 1.671, -0.052];
      const elbow = [side * 0.606, 1.283, 0.02];
      const hand = [side * 0.655, 0.993 + side * 0.092, 0.216 + side * 0.101];
      trail(m, [shoulder, elbow, hand], [0.192, 0.159, 0.183], basalt);
      block(m, shoulder, [0.227, 0.21, 0.3], slate, side * 0.1);
      block(m, [shoulder[0], 1.801, 0.029], [0.242, 0.084, 0.277], iron, side * 0.15);
      block(m, hand, [0.215, 0.234, 0.224], basalt, -side * 0.16, -0.33);
      const [x, y, hz] = hand;
      block(m, [x, y + 0.01, hz + 0.177], [0.17, 0.157, 0.105], iron, -side * 0.15);
      emblem(
        m,
        [
          [x + side * 0.084, y + 0.093, hz + 0.281],
          [x - side * 0.085, y + 0.045, hz + 0.281],
          [x + side * 0.073, y - 0.027, hz + 0.281],
          [x - side * 0.054, y - 0.103, hz + 0.269],
        ],
        rune,
        0.025,
      );
    }
  };

  sculptures.modron = (m, { trail, metal, glow }) => {
    const enamel = '#397c7e';
    const gold = metal('#c3a371');
    const bronze = metal('#7f6456');
    const iron = metal('#465964');
    const ivory = glow('#f0ddaf', 0.57);
    block(m, [0, 1.087, -0.035], [0.467, 0.454, 0.389], bronze);
    for (const side of sides) {
      block(m, [0, 1.087, -0.035 + side * 0.363], [0.424, 0.407, 0.076], gold);
      block(m, [0, 1.09, -0.035 + side * 0.436], [0.356, 0.34, 0.05], enamel);
      for (const x of [-0.335, 0.335])
        for (const y of [0.775, 1.403]) m.oval(x, y, -0.035 + side * 0.467, 0.052, 0.052, 0.032, gold);
      const knee = [side * 0.293, 0.511, side * -0.09];
      const heel = [side * 0.327, 0.246, side * -0.141];
      trail(m, [[side * 0.218, 0.712, -0.051], knee, heel], [0.065, 0.063, 0.05], iron);
      m.oval(...knee, 0.118, 0.102, 0.096, gold);
      block(m, [heel[0], heel[1], heel[2] + 0.072], [0.125, 0.062, 0.153], enamel);
      const joint = [side * 0.479, 1.16, -0.04];
      const elbow = [side * 0.672, 0.943 + side * 0.16, 0.032];
      const claw = [side * 0.681, 0.799 + side * 0.26, 0.276];
      trail(m, [joint, elbow, claw], [0.099, 0.061, 0.067], iron);
      m.oval(...joint, 0.118, 0.136, 0.12, gold);
      m.oval(...elbow, 0.085, 0.089, 0.088, gold);
      for (const offset of [-0.06, 0.06])
        trail(
          m,
          [
            claw,
            [claw[0] + offset, claw[1] - 0.064, claw[2] + 0.075],
            [claw[0] + offset * 0.67, claw[1] - 0.111, claw[2] + 0.123],
          ],
          [0.041, 0.038, 0.024],
          gold,
        );
    }
    m.rod([0, 1.126, 0.4], [0, 1.126, 0.516], 0.26, 0.228, gold, 10);
    m.oval(0, 1.126, 0.498, 0.183, 0.18, 0.119, ivory);
    m.oval(0, 1.128, 0.61, 0.082, 0.086, 0.037, iron);
    m.oval(-0.025, 1.163, 0.646, 0.028, 0.027, 0.017, '#f6efdc');
    m.rod([0, 1.084, -0.475], [0, 1.084, -0.592], 0.218, 0.176, iron, 8);
    m.rod([0, 1.55, -0.06], [0, 1.692, -0.06], 0.067, 0.044, bronze, 8);
    m.oval(0, 1.73, -0.06, 0.103, 0.078, 0.093, gold);
  };

  function gear(m, [x, y, z], radius, direction, wheel, axle) {
    m.rod([x, y, z], [x, y, z + 0.105 * direction], radius, radius, wheel, 12);
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      block(
        m,
        [x + radius * Math.sin(angle), y + radius * Math.cos(angle), z + direction * 0.06],
        [radius * 0.26, radius * 0.29, 0.057],
        wheel,
        angle,
      );
    }
    m.rod([x, y, z], [x, y, z + direction * 0.142], radius * 0.49, radius * 0.36, axle, 8);
  }

  sculptures.clockwork = (m, { trail, metal, glow, eyes }) => {
    const brass = metal('#bf8648');
    const light = metal('#e1b76b');
    const bronze = metal('#745141');
    const iron = metal('#52555a');
    m.oval(0, 0.87, -0.09, 0.353, 0.338, 0.355, bronze);
    m.oval(0, 0.974, -0.137, 0.336, 0.261, 0.343, brass);
    m.oval(0, 0.838, 0.219, 0.24, 0.179, 0.207, brass);
    block(m, [0, 0.844, 0.371], [0.19, 0.079, 0.091], bronze);
    eyes(m, 0, 0.855, 0.455, 0.094, 0.055, glow('#fa9c58'));
    gear(m, [0.055, 0.86, -0.398], 0.194, -1, light, iron);
    gear(m, [-0.188, 0.735, -0.339], 0.129, -1, brass, iron);
    m.rod([0, 1.137, -0.219], [0, 1.485, -0.293], 0.064, 0.059, bronze, 8);
    m.rod([-0.16, 1.45, -0.293], [0.16, 1.45, -0.293], 0.062, 0.062, light, 8);
    for (const side of sides) {
      const handle = Array.from({ length: 11 }, (_, i) => {
        const angle = (i * 2 * Math.PI) / 10;
        return [side * 0.159 + 0.128 * Math.cos(angle), 1.54 + 0.108 * Math.sin(angle), -0.293];
      });
      emblem(m, handle, light, 0.047);
      for (const end of sides) {
        const hip = [side * 0.22, 0.821, end * 0.222 - 0.1];
        const joint = [side * 0.485, 0.592 + end * 0.058, end * 0.309];
        const foot = [side * (0.582 - end * 0.044), 0.255, end * 0.385 + side * 0.06];
        trail(m, [hip, joint, foot], [0.092, 0.072, 0.068], iron);
        m.oval(...joint, 0.102, 0.098, 0.095, light);
        block(m, foot, [0.118, 0.064, 0.122], brass);
      }
    }
  };

  sculptures.warforged = (m, { trail, eyes, glow, metal }) => {
    const oak = '#90694c';
    const bark = '#5b483b';
    const steel = metal('#899b98');
    const verdigris = metal('#476e68');
    const trim = metal('#c0aa76');
    const shine = metal('#d5e3da');
    block(m, [0, 0.919, -0.045], [0.251, 0.184, 0.202], verdigris);
    m.form(
      0,
      0.965,
      -0.054,
      [
        [0, 0.204, 0.17],
        [0.24, 0.217, 0.184],
        [0.54, 0.335, 0.232],
        [0.694, 0.267, 0.177],
      ],
      oak,
      10,
    );
    block(m, [0, 1.453, 0.133], [0.263, 0.175, 0.138], verdigris, 0, 0.32);
    block(m, [0, 1.754, 0.074], [0.181, 0.224, 0.175], steel, -0.08, 0.08);
    block(m, [0, 1.675, 0.193], [0.134, 0.108, 0.087], bark);
    eyes(m, 0, 1.792, 0.248, 0.079, 0.044, glow('#aaf4eb'));
    for (const side of sides) {
      const ankle = [side * 0.257, 0.275, side * -0.205];
      const knee = [side * 0.233, 0.586, ankle[2] + 0.108];
      trail(m, [[side * 0.14, 0.986, -0.015], knee, ankle], [0.108, 0.093, 0.084], bark);
      block(m, [knee[0], 0.512, knee[2]], [0.113, 0.221, 0.103], oak, side * 0.14);
      block(m, [knee[0], 0.665, knee[2] + 0.072], [0.118, 0.103, 0.092], steel, side * 0.14);
      block(m, [ankle[0], 0.258, ankle[2] + 0.095], [0.127, 0.072, 0.184], verdigris);
      const shoulder = [side * 0.319, 1.468, -0.043];
      const elbow = [side * 0.431, 1.343 - side * 0.16, 0.057];
      const hand = [side * 0.544, 1.331 - side * 0.19, 0.315];
      trail(m, [shoulder, elbow, hand], [0.104, 0.084, 0.076], oak);
      block(m, shoulder, [0.174, 0.135, 0.151], steel, side * -0.31, 0.09);
      m.rod(elbow, hand, 0.098, 0.089, verdigris);
      m.oval(...hand, 0.092, 0.088, 0.088, steel);
      m.rod([side * 0.17, 1.316, 0.235], [side * 0.082, 1.481, 0.284], 0.024, 0.034, trim, 6);
    }
    const shield = [-0.557, 1.34, 0.417];
    m.rod(shield, [-0.592, 1.34, 0.528], 0.35, 0.337, trim, 12);
    m.rod([-0.592, 1.34, 0.524], [-0.616, 1.34, 0.57], 0.291, 0.28, verdigris, 12);
    for (const x of [-0.731, -0.499]) m.rod([x, 1.11, 0.55], [x, 1.577, 0.564], 0.024, 0.024, trim, 6);
    m.oval(-0.62, 1.34, 0.597, 0.114, 0.116, 0.068, steel);
    const guard = [0.588, 1.264, 0.385];
    m.rod([0.475, 1.004, 0.203], guard, 0.055, 0.045, bark, 7);
    m.rod([0.447, 1.318, 0.381], [0.73, 1.211, 0.391], 0.046, 0.046, trim, 7);
    blade(
      m,
      [guard, [0.759, 1.422, 0.501], [0.969, 2.049, 0.763], [0.612, 1.479, 0.474]],
      [0.727, 1.504, 0.5],
      0.066,
      steel,
      shine,
    );
  };
  function giantBody(m, { trail, eyes }, { skin, light, lower, shoe, bulk, waist, shoulderY, lean, arms, feet }) {
    const headY = shoulderY + 0.397;
    m.form(
      0,
      waist,
      -0.081,
      [
        [-0.12, 0.286 * bulk, 0.21],
        [0.16, 0.292 * bulk, 0.22],
        [shoulderY - waist - 0.2, 0.407 * bulk, 0.277, 0, lean * 0.63],
        [shoulderY - waist, 0.462 * bulk, 0.271, 0, lean],
        [shoulderY - waist + 0.17, 0.318 * bulk, 0.224, 0, lean],
      ],
      skin,
      12,
      true,
    );
    m.rod([0, shoulderY + 0.073, lean - 0.02], [0, headY - 0.066, lean + 0.041], 0.134, 0.134, skin);
    m.oval(0, headY, lean, 0.219, 0.257, 0.199, skin);
    m.oval(0, headY - 0.039, lean + 0.111, 0.192, 0.187, 0.132, light);
    m.oval(0, headY - 0.023, lean + 0.225, 0.055, 0.073, 0.065, skin);
    eyes(m, 0, headY + 0.048, lean + 0.235, 0.09, 0.033, '#ece0c2');
    for (const [i, side] of sides.entries()) {
      const [elbow, hand] = arms[i];
      const shoulder = [side * 0.42 * bulk, shoulderY, lean - 0.087];
      trail(m, [shoulder, elbow, hand], [0.178 * bulk, 0.119 * bulk, 0.098 * bulk], skin);
      m.oval(...shoulder, 0.19 * bulk, 0.19, 0.18 * bulk, light);
      m.oval(...hand, 0.115 * bulk, 0.115, 0.112, light);
      m.oval(side * 0.209, headY - 0.011, lean - 0.025, 0.052, 0.089, 0.068, skin);
      const foot = feet[i];
      const knee = [foot[0] * 0.82 + side * 0.048, waist * 0.57, foot[2] + 0.098];
      trail(
        m,
        [[side * 0.192 * bulk, waist + 0.019, -0.08], knee, foot],
        [0.155 * bulk, 0.129 * bulk, 0.102 * bulk],
        lower,
      );
      m.oval(foot[0], foot[1] - 0.015, foot[2] + 0.09, 0.147 * bulk, 0.084, 0.179, shoe);
    }
    return headY;
  }

  function braid(m, trail, path, radii, color, ties) {
    trail(m, path, radii, color);
    for (let i = 1; i < path.length; i++) {
      const [x, y, z] = path[i];
      const r = radii[i];
      m.oval(x + (i % 2 ? -1 : 1) * r * 0.25, y, z, r, r * 1.25, r, color);
    }
    const last = path.at(-1);
    m.rod(last, [last[0] - 0.01, last[1] + 0.035, last[2]], radii.at(-1) * 1.14, radii.at(-1) * 1.14, ties);
  }

  sculptures['giant-frost'] = (m, kit) => {
    const { trail, spike, metal } = kit;
    const fur = '#987b62';
    const ruff = '#c6ab84';
    const ivory = '#e2eced';
    const silver = metal('#a8d0d5');
    const hand = [0.762, 1.453, 0.313];
    const head = giantBody(m, kit, {
      skin: '#79a8c3',
      light: '#a9d0db',
      lower: '#685866',
      shoe: '#514345',
      bulk: 1.16,
      waist: 1.107,
      shoulderY: 1.868,
      lean: 0.035,
      arms: [
        [
          [-0.67, 1.557, 0.027],
          [-0.719, 1.221, 0.207],
        ],
        [[0.695, 1.618, -0.012], hand],
      ],
      feet: [
        [-0.386, 0.269, 0.182],
        [0.448, 0.269, -0.155],
      ],
    });
    m.oval(0, 1.05, -0.05, 0.433, 0.252, 0.278, fur);
    m.oval(0, 1.189, 0.091, 0.405, 0.086, 0.214, '#5b423b');
    m.oval(0, 1.187, 0.288, 0.104, 0.079, 0.05, silver);
    m.oval(0, 1.676, -0.241, 0.48, 0.43, 0.21, fur);
    m.oval(0, head + 0.116, -0.045, 0.254, 0.185, 0.216, ivory);
    m.oval(0, head - 0.153, 0.205, 0.224, 0.161, 0.144, ivory);
    for (const side of sides) {
      m.oval(side * 0.435, 1.914, -0.12, 0.293, 0.164, 0.277, ruff);
      for (const [x, y, z] of [
        [0.265, 1.928, 0.16],
        [0.45, 1.912, 0.127],
        [0.577, 1.885, -0.041],
        [0.459, 1.839, -0.274],
      ])
        spike(m, [side * x, y, z], [side * (x + 0.057), y - 0.24, z + Math.sign(z) * 0.095], 0.096, ruff);
      const kneeZ = side < 0 ? 0.18 : -0.15;
      const kneeX = side < 0 ? -0.386 : 0.448;
      m.rod([kneeX * 0.92, 0.579, kneeZ + 0.021], [kneeX, 0.271, kneeZ], 0.146, 0.125, fur);
      m.oval(kneeX * 0.92, 0.571, kneeZ + 0.013, 0.165, 0.073, 0.158, ruff);
      braid(
        m,
        trail,
        [
          [side * 0.115, head - 0.15, 0.316],
          [side * 0.137, head - 0.28, 0.351],
          [side * 0.103, head - 0.417 + side * 0.034, 0.381],
          [side * 0.134, head - 0.48 + side * 0.034, 0.344],
        ],
        [0.093, 0.081, 0.069, 0.047],
        ivory,
        silver,
      );
    }
    m.rod([0.626, 0.217, 0.455], [0.857, 2.468, 0.204], 0.055, 0.07, '#64473b', 9);
    m.rod([0.81, 2.035, 0.247], [0.863, 2.478, 0.196], 0.087, 0.076, silver, 8);
    blade(
      m,
      [
        [0.814, 2.344, 0.201],
        [1.267, 2.646, 0.356],
        [1.437, 2.469, 0.403],
        [1.46, 2.216, 0.429],
        [1.281, 1.967, 0.385],
        [1.212, 2.098, 0.348],
        [0.815, 2.141, 0.235],
      ],
      [1.169, 2.303, 0.316],
      0.108,
      metal('#739bad'),
      silver,
    );
    spike(m, [0.861, 2.316, 0.235], [0.588, 2.412, 0.171], 0.095, silver);
  };

  sculptures['giant-fire'] = (m, kit) => {
    const { trail, spike, metal } = kit;
    const plate = metal('#333640');
    const edge = metal('#74727a');
    const copper = metal('#ad6346');
    const red = '#b53d31';
    const flame = '#e66838';
    const hand = [-0.673, 1.667, 0.34];
    const head = giantBody(m, kit, {
      skin: '#423942',
      light: '#64515b',
      lower: '#403845',
      shoe: plate,
      bulk: 1.24,
      waist: 1.096,
      shoulderY: 1.698,
      lean: 0.096,
      arms: [
        [[-0.642, 1.453, 0.03], hand],
        [
          [0.752, 1.412, -0.077],
          [0.789, 1.098, 0.19],
        ],
      ],
      feet: [
        [-0.463, 0.259, -0.168],
        [0.438, 0.259, 0.21],
      ],
    });
    block(m, [0, 1.437, 0.09], [0.483, 0.334, 0.303], plate, -0.063, 0.15);
    block(m, [0, 1.419, 0.389], [0.368, 0.227, 0.072], edge, -0.063);
    block(m, [0, 1.436, 0.448], [0.311, 0.158, 0.048], plate, -0.063);
    emblem(
      m,
      [
        [-0.173, 1.469, 0.512],
        [0, 1.333, 0.517],
        [0.187, 1.484, 0.512],
      ],
      copper,
      0.047,
    );
    block(m, [0, 1.002, 0.14], [0.409, 0.208, 0.264], plate);
    m.oval(0, 1.111, 0.369, 0.117, 0.084, 0.063, copper);
    m.oval(0, head + 0.112, 0.019, 0.233, 0.177, 0.225, red);
    m.oval(0.01, head - 0.147, 0.275, 0.227, 0.175, 0.169, red);
    for (const side of sides) {
      const x = side * 0.51;
      block(m, [x, 1.766, -0.03], [0.277, 0.185, 0.303], plate, side * 0.27, -0.05);
      block(m, [x + side * 0.057, 1.83, 0.02], [0.25, 0.09, 0.28], edge, side * 0.3);
      m.oval(x + side * 0.07, 1.786, 0.257, 0.064, 0.062, 0.054, copper);
      const z = side < 0 ? -0.168 : 0.21;
      block(m, [side * 0.435, 0.503, z + 0.055], [0.193, 0.267, 0.154], plate, side * 0.07);
      block(m, [side * 0.435, 0.594, z + 0.164], [0.163, 0.127, 0.081], edge, side * 0.07);
      trail(
        m,
        [
          [side * 0.08, head + 0.134, 0.07],
          [side * 0.104, head + 0.298, -0.045],
          [side * 0.163 + 0.081, head + 0.403 - side * 0.049, -0.261],
        ],
        [0.124, 0.09, 0.006],
        flame,
      );
      spike(m, [side * 0.105, head - 0.154, 0.329], [side * 0.143, head - 0.37 + side * 0.041, 0.306], 0.113, flame);
    }
    const guard = [-0.847, 1.844, 0.416];
    m.rod([-0.511, 1.5, 0.23], guard, 0.065, 0.056, '#5e4340', 8);
    m.oval(-0.513, 1.489, 0.232, 0.081, 0.082, 0.08, copper);
    m.rod([-0.665, 1.991, 0.478], [-1.023, 1.708, 0.35], 0.068, 0.073, copper, 8);
    blade(
      m,
      [
        guard,
        [-0.833, 2.099, 0.514],
        [-1.372, 2.676, 0.771],
        [-1.667, 2.789, 0.817],
        [-1.573, 2.514, 0.745],
        [-1.094, 1.951, 0.478],
      ],
      [-1.132, 2.163, 0.591],
      0.108,
      metal('#797989'),
      metal('#c4bec4'),
    );
  };

  sculptures['giant-stone'] = (m, kit) => {
    const { trail } = kit;
    const granite = '#999188';
    const dark = '#5f6265';
    const sandstone = '#a69983';
    const hand = [-0.432, 2.486, 0.135];
    const head = giantBody(m, kit, {
      skin: '#828689',
      light: granite,
      lower: '#74787a',
      shoe: '#828689',
      bulk: 0.92,
      waist: 1.267,
      shoulderY: 1.956,
      lean: 0.159,
      arms: [
        [[-0.69, 2.074, -0.065], hand],
        [
          [0.605, 1.568, 0.164],
          [0.64, 1.245, 0.403],
        ],
      ],
      feet: [
        [-0.34, 0.254, -0.145],
        [0.368, 0.254, 0.284],
      ],
    });
    m.oval(0, head + 0.123, 0.09, 0.204, 0.141, 0.157, '#8e908b');
    m.rod([-0.144, head + 0.083, 0.357], [0.144, head + 0.083, 0.357], 0.052, 0.037, '#9b9893', 8);
    m.oval(0.019, head - 0.102, 0.386, 0.101, 0.032, 0.032, dark);
    m.form(
      0,
      0.895,
      -0.036,
      [
        [0, 0.312, 0.21, -0.074],
        [0.13, 0.365, 0.234],
        [0.35, 0.303, 0.239],
        [0.509, 0.286, 0.211],
      ],
      '#656054',
      9,
    );
    m.oval(0, 1.307, -0.034, 0.315, 0.091, 0.233, sandstone);
    emblem(
      m,
      [
        [-0.285, 1.955, 0.312],
        [-0.144, 1.808, 0.344],
        [-0.054, 1.812, 0.348],
      ],
      dark,
      0.023,
    );
    emblem(
      m,
      [
        [0.202, 1.876, 0.341],
        [0.159, 1.78, 0.344],
        [0.245, 1.717, 0.29],
      ],
      dark,
      0.018,
    );
    for (const side of sides)
      m.rod(
        [side * 0.328, 0.4, side * 0.202 + 0.063],
        [side * 0.345, 0.296, side * 0.215 + 0.089],
        0.122,
        0.128,
        dark,
        8,
      );
    m.offset(-0.521, 2.725, 0.063, 1, -0.34, 0.29);
    m.form(
      0,
      0,
      0,
      [
        [-0.256, 0.286, 0.238, 0.083],
        [-0.131, 0.419, 0.324, 0.032],
        [0.104, 0.41, 0.359, -0.061],
        [0.284, 0.307, 0.261, -0.056, -0.016],
        [0.356, 0.202, 0.18, -0.145, 0.04],
      ],
      sandstone,
      7,
    );
    m.offset(0, 0, 0);
    trail(
      m,
      [
        [-0.714, 2.641, 0.321],
        [-0.605, 2.698, 0.373],
        [-0.625, 2.827, 0.398],
        [-0.459, 2.871, 0.377],
      ],
      [0.023, 0.028, 0.024, 0.008],
      dark,
    );
    for (const x of [-0.57, -0.466, -0.36])
      m.rod([x, 2.445, 0.188], [x - 0.028, 2.579, 0.273], 0.051, 0.039, granite, 7);
  };

  function robe(m, color, panels, belt) {
    m.form(
      0,
      0.46,
      -0.033,
      [
        [0, 0.43, 0.28, 0.044],
        [0.184, 0.443, 0.309, 0.023],
        [0.47, 0.377, 0.282],
        [0.757, 0.303, 0.233],
        [0.902, 0.313, 0.222],
      ],
      color,
      12,
    );
    for (const [top, corner, middle, hem, thread] of panels) {
      m.membrane(top, corner, middle, thread);
      m.membrane(middle, corner, hem, thread);
      m.rod(top, corner, 0.028, 0.028, belt, 7);
      m.rod(corner, hem, 0.031, 0.025, belt, 7);
    }
    m.oval(0, 1.271, -0.033, 0.351, 0.086, 0.255, belt);
    m.oval(0, 1.267, 0.222, 0.103, 0.103, 0.061, belt);
  }

  sculptures['giant-cloud'] = (m, kit) => {
    const { trail, spike, metal } = kit;
    const silk = '#6b5a95';
    const royal = '#a2779f';
    const gold = metal('#d3b687');
    const silver = metal('#b5cbd1');
    const hair = '#d2dce4';
    const hand = [0.692, 1.729, 0.331];
    const head = giantBody(m, kit, {
      skin: '#889db4',
      light: '#afbacd',
      lower: silk,
      shoe: '#887481',
      bulk: 1.05,
      waist: 1.224,
      shoulderY: 1.948,
      lean: -0.056,
      arms: [
        [
          [-0.676, 1.607, 0.08],
          [-0.775, 1.732, 0.437],
        ],
        [[0.624, 1.593, 0.072], hand],
      ],
      feet: [
        [-0.226, 0.306, 0.14],
        [0.297, 0.326, -0.125],
      ],
    });
    robe(
      m,
      silk,
      [
        [[-0.234, 1.296, 0.174], [-0.326, 0.499, 0.285], [0.008, 1.089, 0.313], [0.057, 0.464, 0.311], royal],
        [[0.265, 1.349, -0.12], [0.485, 0.52, -0.231], [0.221, 1.122, -0.269], [0.199, 0.459, -0.343], royal],
      ],
      gold,
    );
    m.oval(0, head + 0.137, -0.083, 0.235, 0.137, 0.21, hair);
    m.oval(0, head - 0.054, -0.23, 0.245, 0.263, 0.145, hair);
    for (const side of sides) {
      const shoulder = [side * 0.405, 1.989, -0.12];
      m.oval(...shoulder, 0.245, 0.16, 0.244, royal);
      m.rod([side * 0.42, 2.04, 0.006], [side * 0.188, 1.841, 0.196], 0.067, 0.045, gold, 8);
      trail(
        m,
        [
          [side * 0.202, head + 0.122, 0.019],
          [side * 0.24, head - 0.038, -0.067],
          [side * 0.204, head - 0.277, -0.17],
        ],
        [0.094, 0.088, 0.025],
        hair,
      );
    }
    for (const [x, y, z, w] of [
      [-0.47, 0.285, 0.104, 0.28],
      [-0.18, 0.289, 0.266, 0.29],
      [0.128, 0.3, 0.329, 0.246],
      [0.33, 0.295, 0.174, 0.278],
      [0.424, 0.33, -0.085, 0.295],
      [0.132, 0.345, -0.279, 0.289],
      [-0.216, 0.385, -0.238, 0.235],
    ])
      m.oval(x, y, z, w, 0.106, w * 0.78, x > 0.2 ? '#c1d1df' : '#e0e8e9');
    trail(
      m,
      [
        [-0.21, 0.37, 0.206],
        [-0.478, 0.383, 0.316],
        [-0.723, 0.459, 0.125],
      ],
      [0.116, 0.081, 0.007],
      hair,
    );
    const mace = [0.869, 2.586, 0.295];
    m.rod([0.545, 0.99, 0.361], mace, 0.062, 0.057, '#6f5275', 8);
    m.rod([0.814, 2.366, 0.3], mace, 0.102, 0.137, gold, 8);
    m.oval(...mace, 0.198, 0.201, 0.192, silver);
    for (const [dx, dy, dz] of [
      [0.32, 0.06, 0.03],
      [-0.305, 0.078, -0.037],
      [0.028, 0.074, 0.316],
      [-0.038, 0.089, -0.312],
      [0.035, 0.35, 0.024],
      [0.031, -0.16, 0.249],
      [0.021, -0.177, -0.254],
    ])
      spike(
        m,
        [mace[0] + dx * 0.34, mace[1] + dy * 0.34, mace[2] + dz * 0.34],
        [mace[0] + dx, mace[1] + dy, mace[2] + dz],
        0.094,
        gold,
      );
  };

  sculptures['giant-storm'] = (m, kit) => {
    const { trail, spike, metal } = kit;
    const jade = '#327966';
    const sea = '#419f8c';
    const green = metal('#9dbd9c');
    const pearl = '#e3ebed';
    const hand = [0.791, 1.515, 0.32];
    const head = giantBody(m, kit, {
      skin: '#665d9d',
      light: '#8c78b9',
      lower: '#386459',
      shoe: '#345052',
      bulk: 1.08,
      waist: 1.22,
      shoulderY: 1.983,
      lean: 0.035,
      arms: [
        [
          [-0.695, 1.727, 0.064],
          [-0.857, 1.896, 0.335],
        ],
        [[0.691, 1.649, 0.103], hand],
      ],
      feet: [
        [-0.339, 0.258, 0.213],
        [0.361, 0.266, -0.189],
      ],
    });
    robe(
      m,
      jade,
      [
        [[0.21, 1.328, 0.175], [0.418, 0.482, 0.246], [-0.018, 1.137, 0.291], [-0.07, 0.446, 0.316], sea],
        [[-0.26, 1.325, -0.131], [-0.548, 0.521, -0.252], [-0.099, 1.101, -0.324], [-0.223, 0.447, -0.366], sea],
      ],
      green,
    );
    trail(
      m,
      [
        [-0.346, 1.983, -0.13],
        [-0.22, 1.812, 0.247],
        [0.026, 1.557, 0.28],
        [0.248, 1.292, 0.17],
      ],
      [0.144, 0.123, 0.108, 0.103],
      sea,
    );
    emblem(
      m,
      [
        [-0.391, 1.972, 0.006],
        [-0.282, 1.824, 0.32],
        [-0.051, 1.546, 0.374],
        [0.175, 1.271, 0.233],
      ],
      green,
    );
    m.oval(0, head + 0.128, 0.003, 0.245, 0.147, 0.21, pearl);
    m.oval(0, head - 0.083, -0.149, 0.257, 0.278, 0.178, '#b9c5da');
    for (const [x, y, z] of [
      [-0.2, 1.622, 0.167],
      [0.267, 1.693, -0.004],
      [0.36, 1.566, -0.423],
      [0.125, 1.521, -0.54],
      [-0.196, 1.66, -0.357],
    ])
      trail(
        m,
        [
          [x * 0.64, head + 0.06, -0.031],
          [x * 0.79, 2.043, (z - 0.167) * 0.5],
          [x, y, z],
        ],
        [0.104, 0.088, 0.018],
        pearl,
      );
    m.oval(-0.408, 1.937, 0.117, 0.098, 0.1, 0.075, green);
    const fork = [0.922, 2.478, 0.318];
    m.rod([0.699, 0.197, 0.324], fork, 0.06, 0.058, '#49625d', 9);
    m.rod([0.868, 2.243, 0.32], fork, 0.077, 0.106, green, 8);
    const steel = metal('#c0e1dc');
    spike(m, fork, [0.954, 3.078, 0.315], 0.103, steel);
    for (const side of sides) {
      const x = fork[0] + side * 0.274;
      const z = fork[2] + side * 0.147;
      trail(
        m,
        [fork, [x - side * 0.081, 2.547, z], [x, 2.692, z], [x + 0.012, 2.971, z - 0.02]],
        [0.07, 0.067, 0.057, 0.005],
        steel,
      );
      spike(m, [x, 2.748, z], [x - side * 0.115, 2.864, z - side * 0.071], 0.064, steel);
    }
  };
})(globalThis);
