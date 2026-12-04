/* Esculturas de las aberraciones legendarias. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];

  function tentacle(m, { trail }, points, radius, skin, pads) {
    trail(m, points, [radius, radius * 0.8, radius * 0.52, radius * 0.27, 0.005], skin);
    if (pads) {
      for (const [i, fraction] of [0.58, 0.9, 0.27, 0.67].entries()) {
        const segment = i < 2 ? 0 : 1;
        const a = points[segment];
        const b = points[segment + 1];
        const r = radius * (0.48 - i * 0.06);
        const [x, y, z] = a.map((v, axis) => v + (b[axis] - v) * fraction);
        m.oval(x, y + radius * (0.84 - i * 0.089), z, r, r * 0.42, r, pads);
      }
    }
  }

  function ring(m, [x, y, z], rx, swing, tube, color, upright = false, count = 12) {
    const point = index => {
      const angle = (index * Math.PI * 2) / count;
      const a = rx * Math.cos(angle);
      const b = swing * Math.sin(angle);
      return [x + a, y + (upright ? b : 0), z + (upright ? 0 : b)];
    };
    for (let i = 0; i < count; i++) m.rod(point(i), point(i + 1), tube, tube, color, 6);
  }

  function eye(m, [x, y, z], r, rim, iris, pupil) {
    m.oval(x, y, z, r * 1.27, r, r * 0.6, rim);
    m.oval(x, y + r * 0.1, z + r * 0.36, r, r * 0.74, r * 0.46, iris);
    m.oval(x, y + r * 0.17, z + r * 0.73, r * 0.29, r * 0.62, r * 0.13, pupil);
  }

  function aboleth(m, kit, corrupted) {
    const { trail, glow, metal } = kit;
    const skin = corrupted ? '#524166' : '#4c737b';
    const belly = corrupted ? '#947b9c' : '#9cb5a0';
    const ridge = corrupted ? '#81638d' : '#6c9c96';
    const fin = corrupted ? '#a0729a' : '#4d9072';
    const slime = corrupted ? '#a2598e' : '#7aaf55';
    const iris = glow(corrupted ? '#ff9b93' : '#ffcf67');
    const shadow = '#29283c';

    const tail = [
      [0.04, 0.69, -0.36],
      [-0.25, 0.49, -0.8],
      [-0.7, 0.47, -0.98],
      [-1, 0.66, -0.83],
      [-1.14, 0.99, -0.51],
    ];
    trail(m, tail, [0.245, 0.191, 0.129, 0.077, 0.024], skin);
    m.oval(0.04, 0.727, -0.16, 0.32, 0.285, 0.54, skin);
    m.oval(0.04, 0.586, 0.04, 0.294, 0.187, 0.53, belly);
    m.oval(0.034, 0.84, 0.35, 0.335, 0.31, 0.419, skin);
    m.oval(0.034, 0.973, 0.604, 0.236, 0.299, 0.216, ridge);
    m.oval(0.033, 0.683, 0.705, 0.263, 0.105, 0.173, shadow);
    m.oval(0.033, 0.617, 0.681, 0.247, 0.073, 0.151, belly);
    // Los tres ojos recorren la frente y el lomo inmediato.
    for (const [y, z, r] of [
      [0.817, 0.804, 0.081],
      [1.005, 0.816, 0.091],
      [1.177, 0.753, 0.086],
    ])
      eye(m, [0.034, y, z], r, shadow, iris, '#38263e');

    const finRays = [
      [
        [0.035, 1.108, 0.34],
        [0.02, 1.334, 0.137],
        [0.04, 0.999, -0.12],
      ],
      [
        [0.04, 0.999, -0.12],
        [-0.035, 1.217, -0.49],
        [-0.18, 0.746, -0.69],
      ],
      [
        [-0.18, 0.746, -0.69],
        [-0.41, 0.977, -0.98],
        [-0.666, 0.597, -0.966],
      ],
      [[-1.004, 0.665, -0.83], [-1.29, 1.175, -0.63], tail[4]],
      [tail[4], [-1.345, 0.87, -0.3], [-1.004, 0.665, -0.83]],
    ];
    for (const [a, b, c] of finRays) {
      m.membrane(a, b, c, fin);
      m.rod(a, b, 0.025, 0.009, ridge, 6);
    }
    for (const s of sides) {
      tentacle(
        m,
        kit,
        [
          [s * 0.255, 0.765, 0.46],
          [s * 0.59, 0.595, 0.56],
          [s * 0.8, 0.452, 0.86],
          [s * 0.757, 0.54 + s * 0.12, 1.13],
          [s * 0.522, 0.733 + s * 0.12, 1.214],
        ],
        0.112,
        skin,
        belly,
      );
      tentacle(
        m,
        kit,
        [
          [s * 0.24, 0.57, -0.06],
          [s * 0.58, 0.38, -0.203],
          [s * 0.838, 0.315, -0.11],
          [s * 1.003, 0.435, 0.123],
          [s * 0.949, 0.63 + s * 0.105, 0.301],
        ],
        0.1,
        ridge,
        belly,
      );
      for (const z of [0.05, 0.19, 0.33]) {
        m.rod([s * 0.31, 0.866, z], [s * 0.335, 0.683, z + 0.07], 0.027, 0.014, shadow, 6);
      }
      m.oval(s * 0.425, 0.211, s * 0.41, 0.29, 0.025, 0.177, slime);
      m.rod([s * 0.178, 0.593, 0.766], [s * 0.231, 0.299, 0.827], 0.035, 0.013, slime, 6);

      if (corrupted) {
        const iron = metal('#9e888e');
        ring(m, [s * 0.504, 0.62, 0.535], 0.132, 0.144, 0.04, iron, true);
        for (let i = 0; i < 4; i++) {
          ring(
            m,
            [s * (0.5 + i * 0.056), 0.51 - i * 0.08, 0.526 - i * 0.094],
            i % 2 ? 0.044 : 0.071,
            0.068,
            0.019,
            iron,
            i % 2 === 0,
            8,
          );
        }
        trail(
          m,
          [
            [s * 0.115, 1.169, 0.632],
            [s * 0.217, 1.054, 0.745],
            [s * 0.29, 0.961, 0.658],
          ],
          [0.034, 0.034, 0.024],
          '#d29aab',
        );
        m.rod([s * 0.328, 0.929, 0.329], [s * 0.364, 0.758, 0.407], 0.036, 0.02, '#c3869c');
      }
    }
  }

  sculptures.aboleth = (m, kit) => aboleth(m, kit, false);
  sculptures['alyxian-aboleth'] = (m, kit) => aboleth(m, kit, true);

  sculptures['alyxian-tormented'] = (m, kit) => {
    const { glow, metal, spike, trail } = kit;
    const hide = '#66516e';
    const plates = '#9c7a85';
    const folds = '#432e54';
    const exposed = '#b65d78';
    const rust = metal('#a28f7a');
    const core = glow('#e65b79');
    m.form(
      0,
      0.85,
      -0.072,
      [
        [0, 0.32, 0.27],
        [0.36, 0.38, 0.32],
        [0.86, 0.57, 0.4],
        [1.15, 0.49, 0.37],
        [1.29, 0.24, 0.27],
      ],
      hide,
      12,
    );
    m.oval(0.015, 1.21, 0.26, 0.28, 0.33, 0.151, folds);
    for (const [y, z, w] of [
      [1.05, 0.363, 0.23],
      [1.27, 0.386, 0.298],
      [1.51, 0.356, 0.37],
    ]) {
      for (const s of sides) m.rod([s * 0.05, y - 0.07, z + 0.111], [s * w, y + 0.12, z], 0.046, 0.082, plates, 8);
    }
    m.oval(0.032, 1.806, 0.393, 0.237, 0.268, 0.235, folds);
    m.oval(0.032, 1.98, 0.433, 0.223, 0.132, 0.224, plates);
    m.oval(0.032, 1.722, 0.521, 0.112, 0.086, 0.13, plates);
    for (const s of sides) {
      m.oval(s * 0.109 + 0.025, 1.872, 0.583, 0.099, 0.075, 0.062, '#271d36');
      m.oval(s * 0.104 + 0.025, 1.866, 0.625, 0.06, 0.04, 0.033, core);
      const foot = [s * 0.383, 0.273, s * 0.22];
      trail(m, [[s * 0.238, 0.997, -0.11], [s * 0.445, 0.629, s * 0.2 + 0.105], foot], [0.235, 0.172, 0.128], hide);
      m.oval(foot[0], 0.241, foot[2] + 0.11, 0.175, 0.082, 0.217, plates);
      const shoulder = [s * 0.48, 1.733, -0.043];
      const hand = [s * 0.669, 0.982 + s * 0.14, 0.614];
      m.oval(...shoulder, 0.237, 0.222, 0.271, plates);
      trail(m, [shoulder, [s * 0.773, 1.294, 0.053], hand], [0.2, 0.147, 0.113], hide);
      grasp(m, trail, hand, s, 0.128, plates);

      // Cuatro manos adicionales, en los extremos de los apéndices dorsales.
      const highHand = [s * 1.042, 2.41 + s * 0.14, -0.076];
      const lowHand = [s * 1.153, 1.255 - s * 0.19, -0.194];
      trail(
        m,
        [[s * 0.291, 1.752, -0.36], [s * 0.485, 2.231, -0.591], [s * 0.79, 2.734 + s * 0.08, -0.431], highHand],
        [0.175, 0.135, 0.093, 0.067],
        exposed,
      );
      trail(
        m,
        [[s * 0.365, 1.452, -0.387], [s * 0.729, 1.68, -0.718], [s * 1.114, 1.526, -0.576], lowHand],
        [0.177, 0.119, 0.081, 0.054],
        exposed,
      );
      grasp(m, trail, highHand, s, 0.094, plates);
      grasp(m, trail, lowHand, s, 0.096, plates);
      const weapon = [s * 0.36, 1.815, -0.328];
      const grip = [s * 0.57, 2.184 - s * 0.08, -0.322];
      m.rod(weapon, grip, 0.051, 0.024, rust);
      m.rod(
        [grip[0] - 0.119, grip[1] - 0.098, grip[2]],
        [grip[0] + 0.119, grip[1] - 0.098, grip[2]],
        0.028,
        0.028,
        rust,
        6,
      );
      spike(m, [s * 0.404, 1.416, -0.25], [s * 0.68, 1.543, -0.488], 0.08, rust);
    }
  };

  function grasp(m, trail, [x, y, z], side, r, color) {
    m.oval(x, y, z, r, r * 0.8, r, color);
    for (const finger of [-1, 0, 1]) {
      trail(
        m,
        [
          [x + finger * r * 0.55, y, z + r * 0.55],
          [x + (finger * 0.83 + side * 0.32) * r, y - r * 0.9, z + r * 1.64],
          [x + (finger * 0.71 + side * 0.53) * r, y - r * 1.31, z + r * 1.37],
        ],
        [r * 0.29, r * 0.21, 0.005],
        color,
      );
    }
  }

  function brain(m, { glow, trail }, [x, y, z], r) {
    const groove = '#683457';
    const lobes = ['#c27ba0', '#cf88aa', '#ba759c', '#cf91ac'];
    const lobe = (side, dx, dy, dz, width, height, depth, color) =>
      m.oval(x + side * dx * r, y + dy * r, z + dz * r, width * r, height * r, depth * r, color);
    m.oval(x, y, z, r * 0.99, r * 0.57, r * 0.985, groove);
    for (const s of sides) {
      lobe(s, 0.436, 0.077, 0, 0.456, 0.604, 0.968, '#b87399');
      for (const [i, dz] of [-0.64, -0.25, 0.16, 0.58].entries()) {
        lobe(s, 0.393, 0.391 + (i % 2) * 0.036, dz, 0.352, 0.273, 0.319, lobes[i]);
        lobe(s, 0.667 + (1 - Math.abs(dz)) * 0.115, 0.204, dz, 0.207, 0.282, 0.278, lobes[3 - i]);
        const p = (dx, dy, offset) => [x + s * dx * r, y + dy * r, z + (dz + offset) * r];
        trail(
          m,
          [
            p(0.161, 0.573, 0.14),
            p(0.337, 0.695, 0.082),
            p(0.487, 0.682, -0.078),
            p(0.665, 0.581, -0.043),
            p(0.784, 0.445, 0.03),
          ],
          [r * 0.02, r * 0.028, r * 0.033, r * 0.026, r * 0.012],
          groove,
        );
      }
      lobe(s, 0.281, 0.126, 0.802, 0.243, 0.329, 0.183, lobes[3]);
      lobe(s, 0.236, 0.146, -0.796, 0.228, 0.287, 0.19, lobes[1]);
    }
    m.oval(x, y - r * 0.47, z + r * 0.61, r * 0.31, r * 0.15, r * 0.22, glow('#e66aff', 0.72));
  }

  sculptures['elder-brain'] = (m, kit) => {
    const { glow, metal, spike } = kit;
    const stone = '#4c4164';
    const rim = metal('#8c84a6');
    const brine = glow('#713cb0', 0.68);
    const light = glow('#dc91ff');
    m.form(
      0,
      0.19,
      0,
      [
        [0, 0.71, 0.675],
        [0.13, 0.82, 0.737],
        [0.3, 0.78, 0.71],
      ],
      stone,
      16,
    );
    ring(m, [0, 0.319, 0], 0.789, 0.722, 0.048, rim, false, 16);
    m.oval(0, 0.376, 0, 0.741, 0.059, 0.677, brine);
    ring(m, [0, 0.419, 0], 0.642, 0.56, 0.018, light, false, 20);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.24;
      const p = (r, y, turn) => [Math.cos(a + turn) * r, y, Math.sin(a + turn) * r];
      m.oval(...p(0.79, 0.375, 0), 0.086, 0.102, 0.082, rim);
      tentacle(
        m,
        kit,
        [
          p(0.4, 1.03, 0),
          p(0.6, 0.849, 0.17),
          p(0.89, 0.653, 0.19),
          p(1.03, 0.526 + (i % 2) * 0.12, -0.033),
          p(1.17, 0.727 + (i % 2) * 0.2, -0.235),
        ],
        0.094,
        '#a05a99',
        '#e69cd2',
      );
      const mote = p(0.63 + (i % 2) * 0.13, 1.08 + (i % 3) * 0.16, 0.53);
      spike(m, mote, [mote[0], mote[1] + 0.156, mote[2]], 0.035, light);
    }
    m.rod([0, 0.389, -0.121], [0, 1.04, -0.101], 0.15, 0.096, brine);
    brain(m, kit, [0, 1.178, 0], 0.56);
  };

  function wing(m, side, shoulder, wrist, tips, spars, canvas) {
    const mirror = ([x, y, z]) => [side * x, y, z];
    const arm = mirror(shoulder);
    const hinge = mirror(wrist);
    const fingers = tips.map(mirror);
    m.rod(arm, hinge, 0.09, 0.055, spars);
    m.membrane(arm, hinge, fingers.at(-1), canvas[0]);
    for (let i = 1; i < fingers.length; i++) {
      const a = fingers[i - 1];
      const b = fingers[i];
      const scallop = a.map((v, axis) => (v + b[axis]) * 0.385 + hinge[axis] * 0.23);
      m.membrane(hinge, a, scallop, canvas[i % canvas.length]);
      m.membrane(hinge, scallop, b, canvas[(i + 1) % canvas.length]);
      m.rod(hinge, a, 0.046, 0.009, spars, 7);
    }
    m.rod(hinge, fingers.at(-1), 0.031, 0.007, spars, 7);
  }

  sculptures['elder-brain-dragon'] = (m, kit) => {
    const { glow, spike, stand, trail } = kit;
    const hide = '#624471';
    const scales = '#936aa1';
    const belly = '#ac77a1';
    const light = glow('#ee7fff');
    stand(m, 0.99, 0, -0.169);
    m.oval(0, 1.238, -0.18, 0.386, 0.347, 0.551, hide);
    m.oval(0, 1.344, 0.206, 0.38, 0.409, 0.399, hide);
    trail(
      m,
      [
        [0, 1.209, -0.502],
        [-0.189, 1.092, -0.9],
        [-0.65, 1.184, -1.212],
        [-1.098, 1.364, -1.066],
        [-1.39, 1.593, -0.764],
      ],
      [0.256, 0.18, 0.116, 0.06, 0.008],
      hide,
    );
    trail(
      m,
      [
        [0, 1.393, 0.345],
        [0, 1.605, 0.59],
        [0, 1.863, 0.75],
        [0, 2.02, 0.879],
      ],
      [0.27, 0.215, 0.173, 0.187],
      hide,
    );
    trail(
      m,
      [
        [0, 1.14, 0.464],
        [0, 1.427, 0.727],
        [0, 1.708, 0.88],
        [0, 1.957, 0.994],
      ],
      [0.211, 0.169, 0.127, 0.087],
      belly,
    );
    for (const [y, z, w] of [
      [1.297, 0.626, 0.18],
      [1.468, 0.784, 0.16],
      [1.63, 0.882, 0.128],
      [1.795, 0.969, 0.107],
    ]) {
      m.oval(0, y, z, w, 0.051, 0.075, scales);
    }
    for (const [x, y, z, r] of [
      [0, 1.64, 0.193, 0.12],
      [0, 1.549, -0.15, 0.145],
      [-0.023, 1.499, -0.47, 0.132],
      [-0.22, 1.278, -0.94, 0.1],
      [-0.647, 1.299, -1.209, 0.07],
    ]) {
      spike(m, [x, y, z], [x, y + r * 2.7, z - 0.14], r, scales);
    }
    for (const s of sides) {
      wing(
        m,
        s,
        [0.265, 1.495, 0.02],
        [0.957, 2.176, -0.149],
        [
          [1.59, 2.408, -0.38],
          [1.823, 1.775, -0.84],
          [1.432, 1.151, -1.063],
          [0.901, 1.062, -1.081],
          [0.402, 1.123, -0.819],
        ],
        scales,
        ['#5b3b7e', '#785093', '#684078'],
      );
      for (const front of [false, true]) {
        const z = front ? 0.313 : -0.5;
        const paw = [s * (front ? 0.51 : 0.622), front ? 0.81 + s * 0.075 : 0.622, z + 0.179];
        trail(m, [[s * 0.254, 1.257, z], [s * 0.619, 0.997, z - 0.08], paw], [0.161, 0.109, 0.071], hide);
        m.oval(...paw, 0.094, 0.074, 0.126, scales);
        for (const dx of [-0.064, 0, 0.066]) {
          spike(
            m,
            [paw[0] + dx, paw[1], paw[2] + 0.089],
            [paw[0] + dx * 1.27, paw[1] - 0.105, paw[2] + 0.203],
            0.031,
            '#c4a9c1',
          );
        }
      }
      tentacle(
        m,
        kit,
        [
          [s * 0.241, 2.113, 0.965],
          [s * 0.395, 1.935, 1.177],
          [s * 0.611, 1.693, 1.284],
          [s * 0.839, 1.614, 1.26],
          [s * 1.017, 1.836 + s * 0.16, 1.22],
        ],
        0.107,
        '#a45c96',
        '#eaa3c4',
      );
      tentacle(
        m,
        kit,
        [
          [s * 0.158, 2.048, 1.178],
          [s * 0.227, 1.813, 1.31],
          [s * 0.209, 1.561, 1.483],
          [s * 0.32, 1.459, 1.689],
          [s * 0.519, 1.563 - s * 0.13, 1.756],
        ],
        0.107,
        '#bd79aa',
        '#ecacd0',
      );
      for (const [dx, y, z] of [
        [0.48, 2.323, 1.13],
        [0.619, 2.197, 1.28],
        [0.409, 1.899, 1.512],
      ]) {
        m.rod([s * dx, y, z], [s * dx * 1.12, y + 0.121, z + 0.052], 0.029, 0.013, light, 5);
      }
    }
    brain(m, kit, [0, 2.137, 1.01], 0.445);
    m.oval(0, 1.955, 1.343, 0.103, 0.057, 0.066, light);
  };
  sculptures.dyrrn = (m, kit) => {
    const { eyes, glow, spike, stand, trail } = kit;
    const flesh = '#ab6479';
    const lining = '#632d56';
    const ivory = '#e6ad9a';
    const seams = '#cc8594';
    stand(m, 0.65, 0, -0.05);
    m.form(
      0,
      0.57,
      -0.084,
      [
        [0, 0.329, 0.264],
        [0.21, 0.346, 0.257],
        [0.67, 0.226, 0.164],
        [0.98, 0.195, 0.13],
        [1.3, 0.308, 0.176],
        [1.412, 0.194, 0.124],
      ],
      lining,
      12,
    );
    m.oval(0, 1.733, 0.08, 0.243, 0.172, 0.171, flesh);
    m.oval(0, 2.111, 0.116, 0.193, 0.273, 0.175, ivory);
    m.oval(0, 2.184, 0.019, 0.153, 0.208, 0.175, seams);
    m.oval(0, 2.017, 0.241, 0.122, 0.094, 0.089, lining);
    eyes(m, 0, 2.11, 0.276, 0.088, 0.04, glow('#fbd057'));
    for (const s of sides) {
      const shoulder = [s * 0.251, 1.812, -0.034];
      const elbow = [s * 0.401, 1.49, -0.098];
      const hand = [s * 0.5, 1.38 + s * 0.18, 0.175 + s * 0.1];
      trail(m, [shoulder, elbow, hand], [0.112, 0.09, 0.054], lining);
      grasp(m, trail, hand, s, 0.062, ivory);
      m.oval(...shoulder, 0.146, 0.1, 0.17, flesh);
      spike(m, shoulder, [s * 0.435, 2.069, -0.206], 0.094, flesh);
      spike(m, [s * 0.19, 1.836, -0.147], [s * 0.282, 2.257, -0.208], 0.067, seams);
      const collar = [s * 0.223, 1.9, -0.014];
      const ribs = [s * 0.09, 1.49, 0.143];
      const hem = [s * 0.29, 0.502, 0.141];
      trail(m, [collar, ribs, [s * 0.162, 0.974, 0.159], hem], [0.041, 0.047, 0.068, 0.022], flesh);
      m.membrane(ribs, hem, [s * 0.397, 0.63, -0.133], flesh);
      m.membrane(ribs, hem, [s * 0.07, 0.504, 0.192], seams);
      trail(
        m,
        [
          [s * 0.128, 1.523, -0.19],
          [s * 0.195, 1.119, -0.249],
          [s * 0.309, 0.723, -0.278],
          [s * 0.367, 0.538 + s * 0.08, -0.414],
        ],
        [0.062, 0.059, 0.045, 0.006],
        seams,
      );
      for (const outer of [false, true]) {
        const d = outer ? 0.112 : 0.052;
        tentacle(
          m,
          kit,
          [
            [s * d, 2.014, 0.286],
            [s * (d + 0.04), 1.938, 0.344],
            [s * (d + 0.08), 1.783, 0.364],
            [s * (d + 0.09), 1.638 + s * 0.04, 0.366],
            [s * (d + 0.17), 1.614 + s * 0.06, 0.412],
          ],
          0.055,
          outer ? ivory : seams,
        );
      }
    }
    for (const [y, z] of [
      [1.61, 0.158],
      [1.425, 0.13],
      [1.242, 0.144],
      [1.044, 0.156],
      [0.86, 0.157],
    ]) {
      m.oval(0, y, z, 0.06, 0.042, 0.035, ivory);
    }
    m.oval(0, 1.55, -0.219, 0.137, 0.214, 0.07, flesh);
    m.rod([0, 1.81, -0.221], [0, 1.25, -0.257], 0.026, 0.035, ivory);
  };

  sculptures.belashyrra = (m, { glow, spike, stand, trail }) => {
    const { cos, sin } = Math;
    const hide = '#9c354e';
    const mantle = '#61315e';
    const carmine = '#d86368';
    const ringColor = '#511e43';
    const iris = glow('#ffcc73');
    const pupil = '#6e2346';
    stand(m, 0.802, -0.016, -0.032);
    m.form(
      0,
      1.035,
      0,
      [
        [0, 0.141, 0.121],
        [0.275, 0.141, 0.102],
        [0.59, 0.241, 0.153],
        [0.76, 0.184, 0.107],
      ],
      hide,
      10,
    );
    m.oval(0, 1.979, 0.025, 0.16, 0.205, 0.133, mantle);
    m.oval(0, 1.96, 0.103, 0.118, 0.16, 0.119, hide);
    eye(m, [0, 2.018, 0.206], 0.105, ringColor, iris, pupil);
    eye(m, [0.01, 1.483, 0.16], 0.117, ringColor, iris, pupil);
    eye(m, [0.015, 1.232, 0.104], 0.076, ringColor, iris, pupil);
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7 + 0.23;
      const height = i % 2 ? 2.456 : 2.571;
      const at = [cos(a) * 0.245, height - 0.141, sin(a) * 0.212];
      spike(
        m,
        [cos(a) * 0.121, 2.06, sin(a) * 0.117],
        [at[0] * 1.09, height, at[2] * 1.09],
        0.063,
        i % 2 ? carmine : hide,
      );
      m.oval(...at, 0.064, 0.073, 0.062, iris);
      m.oval(at[0] * 1.2, at[1], at[2] * 1.2, 0.021, 0.048, 0.025, pupil);
    }
    for (const s of sides) {
      const shoulder = [s * 0.226, 1.701, -0.001];
      const elbow = [s * (s > 0 ? 0.366 : 0.475), 1.494 - s * 0.105, -0.111];
      const hand = [s * (s > 0 ? 0.637 : 0.525), 1.745 - s * 0.44, 0.29];
      trail(m, [shoulder, elbow, hand], [0.092, 0.064, 0.046], carmine);
      grasp(m, trail, hand, s, 0.067, hide);
      m.oval(...shoulder, 0.111, 0.114, 0.131, hide);
      m.oval(s * 0.241, 1.738, 0.072, 0.072, 0.08, 0.074, iris);
      eye(m, [hand[0], hand[1] + 0.052, hand[2]], 0.053, ringColor, iris, pupil);
      const knee = [s * 0.163, 0.78, s * 0.125];
      const feet = [s * 0.175, 0.382 + s * 0.063, s * 0.14 - 0.086];
      trail(m, [[s * 0.092, 1.173, 0], knee, feet], [0.103, 0.076, 0.037], mantle);
      spike(m, [feet[0], feet[1], feet[2] - 0.024], [feet[0], feet[1] - 0.1, feet[2] + 0.117], 0.065, carmine);

      const blade = [s * 0.46, 0.48 + s * 0.17, -0.37];
      m.membrane(shoulder, [s * 0.182, 0.84, -0.23], blade, mantle);
      m.membrane([0, 1.663, -0.198], shoulder, blade, hide);
      for (const [y, x, z, r] of [
        [1.6, 0.13, -0.209, 0.067],
        [1.347, 0.215, -0.26, 0.08],
        [1.063, 0.278, -0.294, 0.065],
      ]) {
        m.oval(s * x, y, z, r * 1.4, r * 1.06, 0.045, ringColor);
        m.oval(s * x, y, z - 0.022, r, r * 0.76, 0.043, iris);
        m.oval(s * x, y, z - 0.059, r * 0.25, r * 0.57, 0.014, pupil);
      }
    }
  };

  sculptures.ygorl = (m, { glow, metal, spike, trail }) => {
    const bone = '#8f7778';
    const charcoal = '#382d3b';
    const garnet = '#92283a';
    const ember = glow('#ff604c');
    const blade = metal('#ab545c', 0.78, 0.28);
    m.oval(0, 1.038, -0.069, 0.275, 0.157, 0.172, bone);
    trail(
      m,
      [
        [0, 1.01, -0.076],
        [0, 1.498, -0.104],
        [0, 1.886, 0.027],
      ],
      [0.098, 0.116, 0.086],
      charcoal,
    );
    m.oval(0, 1.487, 0.02, 0.23, 0.297, 0.172, '#522b3d');
    m.oval(0, 1.857, 0.138, 0.325, 0.199, 0.278, bone);
    m.oval(0, 1.734, 0.327, 0.255, 0.084, 0.181, charcoal);
    m.oval(0, 1.681, 0.29, 0.213, 0.057, 0.156, bone);
    m.oval(0, 1.882, 0.343, 0.169, 0.092, 0.16, '#9c7d80');
    m.oval(0, 1.541, 0.183, 0.086, 0.189, 0.061, garnet);
    for (const s of sides) {
      m.oval(s * 0.215, 1.879, 0.285, 0.081, 0.067, 0.102, charcoal);
      m.oval(s * 0.217, 1.872, 0.369, 0.056, 0.032, 0.027, ember);
      for (const z of [0.383, 0.455]) spike(m, [s * 0.157, 1.772, z], [s * 0.165, 1.69, z + 0.018], 0.034, '#c4a9a1');
      for (const [i, y] of [1.316, 1.445, 1.581].entries()) {
        trail(
          m,
          [
            [s * 0.029, y - 0.045, 0.205],
            [s * 0.21, y + 0.007, 0.165],
            [s * (0.245 + i * 0.03), y + 0.065, 0.027],
            [s * 0.091, y + 0.083, -0.143],
          ],
          [0.025, 0.044, 0.049, 0.025],
          bone,
        );
      }
      const hand = s > 0 ? [0.649, 1.17, 0.342] : [-0.5, 0.992, 0.379];
      const elbow = [s * 0.591, 1.345, -0.075];
      trail(m, [[s * 0.262, 1.639, -0.016], elbow, hand], [0.1, 0.081, 0.061], charcoal);
      m.rod([s * 0.283, 1.661, 0.056], [elbow[0], elbow[1], elbow[2] + 0.066], 0.067, 0.044, bone, 7);
      grasp(m, trail, hand, s, 0.083, bone);
      const knee = [s * 0.377, 0.677, 0.212 + s * 0.09];
      const foot = [s * 0.424, 0.272, -0.092 + s * 0.241];
      trail(m, [[s * 0.204, 1.074, -0.049], knee, foot], [0.128, 0.089, 0.071], charcoal);
      m.rod(knee, [foot[0], foot[1], foot[2] + 0.066], 0.062, 0.064, bone);
      m.oval(foot[0], 0.252, foot[2] + 0.123, 0.132, 0.074, 0.178, charcoal);
      for (const dx of [-0.069, 0, 0.069]) {
        spike(m, [foot[0] + dx, 0.249, foot[2] + 0.231], [foot[0] + dx * 1.31, 0.205, foot[2] + 0.366], 0.037, bone);
      }
      const wrist = s > 0 ? [0.748, 2.34, -0.396] : [0.856, 2.468, -0.331];
      wing(
        m,
        s,
        [0.204, 1.606, -0.152],
        wrist,
        [
          [1.223, 2.61, -0.561],
          [1.517, 1.676, -0.622],
          [1.267, 1.24, -0.838],
          [0.777, 1.016, -0.91],
          [0.321, 1.093, -0.614],
        ],
        '#705464',
        ['#482838', '#622637', '#792c3d', '#4d293a'],
      );
      spike(m, [s * wrist[0], wrist[1], wrist[2]], [s * wrist[0], wrist[1] + 0.232, wrist[2] + 0.013], 0.053, bone);
    }
    const heel = [0.496, 0.192, 0.319];
    const socket = [0.824, 2.778, 0.603];
    m.rod(heel, socket, 0.047, 0.036, '#53414d');
    m.rod([0.779, 2.46, 0.571], socket, 0.065, 0.062, garnet);
    const edge = [
      [0.881, 2.795, 0.65],
      [0.749, 2.943, 0.797],
      [0.391, 3.015, 1.084],
      [0.077, 2.943, 1.261],
      [-0.196, 2.718, 1.405],
      [0.075, 2.692, 1.215],
      [0.425, 2.682, 0.992],
      [0.698, 2.563, 0.804],
    ];
    for (let i = 1; i <= edge.length; i++) {
      m.membrane(socket, edge[i - 1], edge[i % edge.length], blade);
      if (i >= 2 && i <= 5) m.rod(edge[i - 1], edge[i], 0.024, i === 5 ? 0.005 : 0.024, ember, 6);
    }
  };

  function constellation(m, points, star, thread) {
    for (const [i, p] of points.entries()) {
      if (i > 0) m.rod(points[i - 1], p, 0.009, 0.009, thread, 5);
      const r = i % 2 ? 0.036 : 0.057;
      m.oval(...p, r, r * 0.81, r, star);
    }
  }

  sculptures['star-spawn-emissary-greater'] = (m, kit) => {
    const { glow, spike, stand, trail } = kit;
    const skin = '#46366b';
    const shell = '#685487';
    const segment = '#735393';
    const thread = '#897ed0';
    const star = glow('#baf8ff');
    const orb = glow('#78e7ee', 0.65);
    const voidColor = '#26223e';
    stand(m, 0.981);
    m.oval(0, 1.31, -0.192, 0.586, 0.422, 0.495, skin);
    m.oval(0, 1.696, 0.123, 0.469, 0.378, 0.405, shell);
    m.oval(0, 1.598, 0.445, 0.357, 0.269, 0.172, voidColor);
    m.oval(0, 1.577, 0.518, 0.239, 0.165, 0.106, glow('#9466ee'));
    m.oval(0, 1.59, 0.593, 0.151, 0.12, 0.085, voidColor);
    m.oval(0, 1.608, 0.638, 0.087, 0.08, 0.059, orb);
    for (const s of sides) {
      const crest = [s * 0.32, 1.97, 0.228];
      spike(m, [s * 0.249, 1.768, 0.249], [s * 0.384, 2.309, 0.034], 0.126, shell);
      m.rod([s * 0.086, 1.828, 0.52], crest, 0.083, 0.096, segment);
      const hand = [s * 0.9, 1.705 + s * 0.181, 0.326];
      tentacle(
        m,
        kit,
        [
          [s * 0.365, 1.601, 0.151],
          [s * 0.652, 1.713, -0.027],
          [s * 0.982, 1.868, 0.087],
          [s * 1.095, 1.784 + s * 0.21, 0.321],
          [s * 1.089, 1.973 + s * 0.21, 0.534],
        ],
        0.158,
        skin,
        thread,
      );
      trail(m, [[s * 0.638, 1.674, 0.012], [s * 0.835, 1.81 + s * 0.143, 0.183], hand], [0.095, 0.081, 0.067], segment);
      grasp(m, trail, hand, s, 0.12, segment);
      tentacle(
        m,
        kit,
        [
          [s * 0.368, 1.212, 0.073],
          [s * 0.667, 1.043, 0.217],
          [s * 0.875, 0.869, 0.49],
          [s * 0.841, 0.93 - s * 0.21, 0.803],
          [s * 0.683, 1.048 - s * 0.23, 1.041],
        ],
        0.177,
        segment,
        star,
      );
      tentacle(
        m,
        kit,
        [
          [s * 0.354, 1.39, -0.381],
          [s * 0.617, 1.534, -0.642],
          [s * 0.846, 1.63, -0.951],
          [s * 1.025, 1.807 + s * 0.174, -0.899],
          [s * 1.241, 2.021 + s * 0.191, -0.735],
        ],
        0.137,
        shell,
        thread,
      );
      tentacle(
        m,
        kit,
        [
          [s * 0.203, 1.085, -0.42],
          [s * 0.283, 0.8, -0.655],
          [s * 0.369, 0.713, -0.901],
          [s * 0.553, 0.748, -1.1],
          [s * 0.766, 0.9 + s * 0.164, -1.146],
        ],
        0.134,
        skin,
        thread,
      );
      constellation(
        m,
        [
          [s * 0.064, 2.043, 0.155],
          [s * 0.232, 2.013, 0.012],
          [s * 0.398, 1.917, -0.13],
          [s * 0.64, 1.789, -0.024],
          [s * 0.875, 1.961 + s * 0.097, 0.1],
        ],
        star,
        thread,
      );
      constellation(
        m,
        [
          [s * 0.11, 1.741, -0.448],
          [s * 0.241, 1.687, -0.563],
          [s * 0.352, 1.634, -0.481],
          [s * 0.56, 1.617, -0.593],
          [s * 0.814, 1.706, -0.906],
        ],
        star,
        thread,
      );
      spike(m, [s * 0.305, 1.69, 0.544], [s * 0.189, 1.566, 0.65], 0.063, '#c5abeb');
      spike(m, [s * 0.293, 1.474, 0.525], [s * 0.202, 1.562, 0.668], 0.064, '#c5abeb');
    }
    m.oval(0, 1.347, -0.678, 0.098, 0.076, 0.05, orb);
  };

  sculptures['star-spawn-emissary-lesser'] = (m, kit) => {
    const { glow, spike, stand } = kit;
    const skin = '#4d3b7b';
    const mantle = '#65558c';
    const star = glow('#c7d6ff');
    const threads = '#8a80c0';
    const heart = glow('#f1a9ed');
    stand(m, 0.923, 0, -0.071);
    m.oval(0, 1.472, -0.037, 0.183, 0.57, 0.218, skin);
    m.oval(0, 1.963, 0.188, 0.236, 0.234, 0.173, mantle);
    m.oval(0, 1.866, 0.328, 0.149, 0.131, 0.063, '#2b2544');
    m.oval(0, 1.884, 0.367, 0.092, 0.067, 0.051, heart);
    m.oval(0, 1.71, -0.216, 0.106, 0.086, 0.057, heart);
    spike(m, [0, 1.928, 0.047], [0, 2.409, -0.189], 0.133, skin);
    for (const s of sides) {
      const tip = [s * 0.772, 2.103 - s * 0.099, -0.307];
      const tipFront = [s * 0.487, 1.821, 0.283];
      m.membrane([s * 0.051, 2.02, 0.126], tip, tipFront, mantle);
      m.membrane(tipFront, tip, [s * 0.161, 1.682, -0.212], skin);
      tentacle(
        m,
        kit,
        [
          tipFront,
          [s * 0.633, 1.604, 0.472],
          [s * 0.716, 1.31 + s * 0.11, 0.551],
          [s * 0.653, 1.164 + s * 0.118, 0.742],
          [s * 0.487, 1.106 + s * 0.118, 0.868],
        ],
        0.078,
        mantle,
      );
      tentacle(
        m,
        kit,
        [
          tip,
          [s * 0.863, 1.861, -0.435],
          [s * 0.844, 1.576, -0.497],
          [s * 0.719, 1.319, -0.557],
          [s * 0.581, 1.337 - s * 0.14, -0.699],
        ],
        0.082,
        skin,
      );
      tentacle(
        m,
        kit,
        [
          [s * 0.096, 1.46, -0.083],
          [s * 0.228, 1.166, -0.071],
          [s * 0.303, 0.884, -0.207],
          [s * 0.266, 0.701, -0.397],
          [s * 0.4, 0.497 + s * 0.112, -0.484],
        ],
        0.102,
        skin,
      );
      constellation(
        m,
        [
          [s * 0.058, 2.16, 0.213],
          [s * 0.21, 2.066, 0.161],
          [s * 0.46, 2.022, 0.004],
          [s * 0.646, 2.08 - s * 0.061, -0.21],
          tip,
        ],
        star,
        threads,
      );
      constellation(
        m,
        [
          [s * 0.116, 1.81, -0.223],
          [s * 0.338, 1.825, -0.247],
          [s * 0.518, 1.912, -0.272],
        ],
        star,
        threads,
      );
    }
  };
  sculptures['star-spawn-larva-mage'] = (m, kit) => {
    const { eyes, glow, trail } = kit;
    const cloth = '#633c7d';
    const shadow = '#3a234e';
    const trim = '#a274b2';
    const pale = '#e1ccb1';
    const larva = '#c8a6ab';
    m.form(
      0,
      0.57,
      -0.025,
      [
        [0, 0.385, 0.267],
        [0.293, 0.334, 0.223],
        [0.635, 0.218, 0.165],
        [1.016, 0.289, 0.197],
        [1.22, 0.221, 0.16],
      ],
      cloth,
      12,
    );
    m.oval(0, 1.937, 0.05, 0.239, 0.284, 0.203, trim);
    m.oval(0, 1.904, 0.179, 0.204, 0.221, 0.1, shadow);
    m.oval(0, 1.902, 0.256, 0.136, 0.139, 0.063, pale);
    m.oval(0, 1.84, 0.284, 0.118, 0.066, 0.05, larva);
    eyes(m, 0, 1.935, 0.31, 0.073, 0.05, glow('#e9a0ff'));
    m.form(
      0,
      2.098,
      0,
      [
        [0, 0.185, 0.154],
        [0.118, 0.098, 0.086],
        [0.23, 0.018, 0.019],
      ],
      cloth,
      9,
    );
    // El abdomen sale de la túnica y se curva sobre la peana.
    const tail = [
      [0, 1.51, 0.04],
      [0.04, 1.122, 0.137],
      [0.123, 0.78, 0.276],
      [0.178, 0.513, 0.357],
      [0.368, 0.365, 0.315],
      [0.594, 0.298, 0.166],
      [0.691, 0.339, -0.054],
      [0.677, 0.425, -0.292],
      [0.577, 0.491, -0.425],
    ];
    const widths = [0.185, 0.168, 0.171, 0.18, 0.169, 0.139, 0.106, 0.071, 0.025];
    trail(m, tail, widths, larva);
    for (const [i, p] of tail.entries()) {
      if (i === 0) continue;
      const r = widths[i];
      m.oval(p[0], p[1] + 0.031, p[2], r * 1.05, r, r * 0.82, pale);
    }
    for (const s of sides) {
      const shoulder = [s * 0.232, 1.64, -0.038];
      const elbow = [s * 0.411, 1.371, -0.029];
      const hand = [s * 0.507, 1.303 - s * 0.19, 0.302];
      trail(m, [shoulder, elbow, hand], [0.105, 0.077, 0.109], cloth);
      m.oval(...hand, 0.115, 0.075, 0.088, trim);
      for (const [i, dx] of [-0.064, 0.008, 0.065].entries()) {
        m.oval(
          hand[0] + dx,
          hand[1] + i * 0.033 - 0.05,
          hand[2] + 0.08 + i * 0.025,
          0.046,
          0.061,
          0.063,
          i % 2 ? larva : pale,
        );
      }
      const flap = [s * 0.484, 0.333 + s * 0.153, -0.316];
      m.membrane(shoulder, [s * 0.123, 0.601, -0.402], flap, shadow);
      m.membrane(shoulder, flap, [s * 0.19, 0.717, 0.211], cloth);
      trail(
        m,
        [
          [s * 0.168, 1.714, 0.177],
          [s * 0.172, 1.127, 0.159],
          [s * 0.241, 0.662, 0.2],
          [s * 0.34, 0.469, 0.112],
        ],
        [0.028, 0.023, 0.032, 0.023],
        trim,
      );
    }
    m.rod([0, 1.733, -0.195], [-0.15, 0.618, -0.334], 0.047, 0.063, trim);
  };

  sculptures['cosmic-horror'] = (m, kit) => {
    const { glow, spike, stand, trail } = kit;
    const hide = '#465265';
    const mantle = '#526677';
    const flesh = '#8c536b';
    const dew = '#9c859c';
    const lip = '#a44769';
    const mouth = '#231b35';
    const iris = glow('#f7ad65');
    const throat = glow('#ca428a', 0.69);
    const fang = '#d3b2a5';
    stand(m, 0.955, 0, -0.181);
    m.oval(0, 1.334, -0.203, 0.76, 0.65, 0.697, hide);
    m.oval(0, 1.558, 0.23, 0.686, 0.596, 0.63, mantle);
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + 0.21;
      const height = i % 3;
      const p = (r, y, turn) => [Math.cos(a + turn) * r, y, Math.sin(a + turn) * r - 0.126];
      tentacle(
        m,
        kit,
        [
          p(0.52, 1.348 + height * 0.13, 0),
          p(0.93, 1.15 + height * 0.13, 0.12),
          p(1.33, 0.849 + height * 0.33, 0.179),
          p(1.607, 0.804 + height * 0.41, 0.012),
          p(1.638, 1.206 + height * 0.49, -0.217),
        ],
        0.17 - height * 0.016,
        i % 2 ? mantle : flesh,
        dew,
      );
    }
    // La boca se abre hacia arriba y adelante, con ojos alrededor de todo el borde.
    m.offset(0, 1.709, 0.82, 1, 0, -0.79);
    m.oval(0, 0, -0.174, 0.603, 0.453, 0.251, flesh);
    m.oval(0, 0, 0.035, 0.491, 0.368, 0.101, mouth);
    m.oval(0, -0.02, 0.08, 0.245, 0.169, 0.072, '#532044');
    m.oval(0, 0.007, 0.124, 0.129, 0.08, 0.035, throat);
    ring(m, [0, 0, 0.015], 0.51, 0.381, 0.058, lip, true, 20);
    for (let i = 0; i < 15; i++) {
      const a = (i * Math.PI * 2) / 15;
      const x = Math.cos(a),
        y = Math.sin(a);
      spike(
        m,
        [x * 0.464, y * 0.331, 0.076],
        [x * (0.305 + (i % 3) * 0.034), y * 0.185, 0.12],
        i % 2 ? 0.038 : 0.046,
        fang,
      );
    }
    m.offset(0, 0, 0);
    for (let i = 0; i < 9; i++) {
      const a = (i * Math.PI * 2) / 9 + 0.152;
      const x = Math.cos(a),
        y = Math.sin(a);
      const bulb = [x * (0.715 + (i % 2) * 0.068), 1.62 + y * 0.595, 0.725 - y * 0.341];
      trail(
        m,
        [[x * 0.406, 1.551 + y * 0.318, 0.412], [bulb[0] * 0.94, bulb[1] - 0.035, bulb[2] - 0.16], bulb],
        [0.124, 0.089, 0.081],
        mantle,
      );
      eye(m, bulb, i % 3 ? 0.085 : 0.11, flesh, iris, mouth);
    }
    for (const s of sides) {
      for (const [i, z] of [-0.743, -0.506, -0.282, -0.061].entries()) {
        m.oval(s * (0.428 + (i % 2) * 0.105), 1.767 + (i % 3) * 0.077, z, 0.167, 0.252, 0.121, mantle);
        m.oval(
          s * (0.426 + (i % 2) * 0.108),
          1.965 + (i % 3) * 0.07,
          z - 0.025,
          0.067,
          0.034,
          0.063,
          i % 2 ? throat : dew,
        );
      }
    }
  };

  function crystal(m, [x, y, z], [dx, dy, dz], [width, height, depth], facets) {
    const belt = [
      [x + width, y, z],
      [x, y, z + depth],
      [x - width, y, z],
      [x, y, z - depth],
    ];
    const crown = [x + dx, y + dy, z + dz];
    const foot = [x - dx * 0.48, y - height, z - dz * 0.54];
    for (let i = 0; i < belt.length; i++) {
      m.membrane(belt[i], belt[(i + 1) % belt.length], crown, facets[i]);
      m.membrane(belt[i], foot, belt[(i + 1) % belt.length], facets[(i + 1) % facets.length]);
    }
  }

  sculptures['refraction-of-ilvaash'] = (m, { glow, stand }) => {
    const aqua = ['#7fd6d6', '#51aebd', '#365d91', '#b0e4e3'];
    const spectrum = ['#bdb1e6', '#865db0', '#6364a7', '#dbdcfc'];
    const ink = ['#4e8ca9', '#377588', '#32486f', '#7467b1'];
    const pulse = glow('#c3fcff');
    stand(m, 0.788, 0, -0.09);
    crystal(m, [0, 1.484, -0.101], [0.106, 1.19, -0.245], [0.414, 0.805, 0.393], ink);
    crystal(m, [-0.112, 1.795, 0.018], [-0.263, 0.675, -0.079], [0.253, 0.753, 0.345], aqua);
    crystal(m, [0.132, 1.397, 0.254], [0.361, 0.679, -0.069], [0.287, 0.526, 0.253], spectrum);
    crystal(
      m,
      [0.016, 1.625, 0.442],
      [-0.082, 0.385, 0.06],
      [0.157, 0.37, 0.107],
      [pulse, '#78a4cb', '#527ba2', '#d2e9ed'],
    );
    for (const s of sides) {
      crystal(m, [s * 0.405, 1.452, 0.033], [s * 0.287, 0.535, -0.295], [0.171, 0.563, 0.23], ink);
      crystal(m, [s * 0.713, 1.727 + s * 0.2, 0.207], [s * 0.256, 0.365, -0.24], [0.15, 0.248, 0.196], spectrum);
      const claw = [s * 0.958, 1.572 + s * 0.245, 0.614];
      crystal(m, claw, [-s * 0.164, 0.231, -0.244], [0.125, 0.245, 0.147], aqua);
      for (let i = 0; i < 3; i++) {
        crystal(
          m,
          [claw[0] + s * (i - 1) * 0.102, claw[1] - 0.063 + i * 0.068, claw[2] + 0.166],
          [s * 0.051, 0.108, 0.288 - i * 0.04],
          [0.043, 0.121, 0.098],
          i % 2 ? spectrum : aqua,
        );
      }
      crystal(m, [s * 0.452, 0.953, -0.441], [s * 0.199, 0.253, -0.19], [0.11, 0.426, 0.138], spectrum);
      crystal(m, [s * 0.398, 1.756, -0.422], [s * 0.228, 0.46, -0.214], [0.148, 0.487, 0.171], aqua);
      m.rod([s * 0.248, 1.667, 0.374], [s * 0.406, 1.798, 0.179], 0.027, 0.013, pulse, 5);
      m.rod([s * 0.499, 1.743, 0.087], [s * 0.647, 1.885 + s * 0.18, 0.139], 0.02, 0.011, pulse, 5);
      m.oval(s * 0.162, 1.559, -0.474, 0.073, 0.111, 0.06, pulse);
    }
  };

  sculptures.balhannoth = (m, kit) => {
    const { spike, trail } = kit;
    const hide = '#797365';
    const flank = '#8c8574';
    const mottling = '#514f4c';
    const belly = '#a09685';
    const gum = '#9e625a';
    const mouth = '#322631';
    const teeth = '#e1cba3';
    m.oval(0, 0.902, -0.236, 0.399, 0.409, 0.585, hide);
    m.oval(0, 0.915, 0.302, 0.452, 0.404, 0.452, flank);
    m.oval(0, 0.643, 0.574, 0.463, 0.17, 0.33, belly);
    m.oval(0, 0.888, 0.672, 0.429, 0.249, 0.299, gum);
    m.oval(0, 0.848, 0.795, 0.395, 0.197, 0.199, mouth);
    m.oval(0, 0.884, 0.945, 0.22, 0.103, 0.071, '#532c3a');
    m.oval(0, 1.171, 0.574, 0.423, 0.219, 0.321, hide);
    m.oval(0, 1.12, 0.813, 0.349, 0.103, 0.199, flank);
    m.oval(0, 0.683, 0.822, 0.319, 0.07, 0.194, gum);
    for (const s of sides) {
      for (const [i, x] of [0.051, 0.159, 0.269, 0.354].entries()) {
        spike(
          m,
          [s * x, 1.041 - i * 0.023, 0.984 - i * 0.036],
          [s * (x - 0.01), 0.873 - i * 0.016, 1.028 - i * 0.032],
          0.047 - i * 0.005,
          teeth,
        );
        spike(
          m,
          [s * (x - 0.025), 0.708 + i * 0.026, 0.978 - i * 0.034],
          [s * (x - 0.032), 0.829 + i * 0.012, 1.009 - i * 0.03],
          0.033,
          teeth,
        );
      }
      for (const forward of [true, false]) {
        const z = forward ? 0.41 : -0.498;
        const knee = [s * (forward ? 0.674 : 0.571), forward ? 0.741 : 0.658, z + (forward ? 0.132 : -0.21)];
        const foot = [s * (forward ? 0.766 : 0.618), 0.25, z + s * 0.124];
        trail(m, [[s * 0.29, 0.87, z], knee, foot], [0.174, 0.124, 0.091], hide);
        m.oval(...knee, 0.138, 0.105, 0.138, flank);
        m.oval(foot[0], foot[1], foot[2] + 0.073, 0.121, 0.064, 0.142, flank);
        for (const dx of [-0.069, 0, 0.069]) {
          spike(m, [foot[0] + dx, 0.262, foot[2] + 0.139], [foot[0] + dx * 1.19, 0.199, foot[2] + 0.279], 0.039, teeth);
        }
      }
      tentacle(
        m,
        kit,
        [
          [s * 0.28, 1.106, -0.089],
          [s * 0.587, 1.523, -0.309],
          [s * 0.833, 1.636 + s * 0.13, -0.529],
          [s * 1.106, 1.507 + s * 0.15, -0.401],
          [s * 1.21, 1.326 + s * 0.15, -0.173],
        ],
        0.135,
        hide,
        belly,
      );
      tentacle(
        m,
        kit,
        [
          [s * 0.166, 1.025, -0.62],
          [s * 0.318, 1.333, -0.887],
          [s * 0.505, 1.327 + s * 0.16, -1.126],
          [s * 0.711, 1.114 + s * 0.18, -1.25],
          [s * 0.923, 0.972 + s * 0.22, -1.166],
        ],
        0.108,
        flank,
        belly,
      );
      for (const [i, [x, y, z]] of [
        [0.252, 1.213, -0.477],
        [0.302, 1.218, -0.218],
        [0.194, 1.305, -0.343],
        [0.357, 1.134, 0.123],
        [0.263, 1.343, 0.393],
        [0.746, 1.585, -0.462],
      ].entries()) {
        m.oval(s * x, y, z, 0.063 + (i % 2) * 0.028, 0.029, 0.051 + (i % 3) * 0.018, mottling);
      }
    }
  };
})(globalThis);
