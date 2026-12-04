/* Esculturas de los muertos vivientes legendarios. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];
  const ivory = '#e6dabb';
  const socket = '#322b38';

  function skull(m, { eyes, glow }, [x, y, z], r, bone = ivory, light) {
    m.oval(x, y + r * 0.15, z, r, r * 0.93, r * 0.84, bone);
    m.oval(x, y - r * 0.55, z + r * 0.48, r * 0.66, r * 0.35, r * 0.53, socket);
    m.oval(x, y - r * 0.78, z + r * 0.45, r * 0.59, r * 0.23, r * 0.53, bone);
    for (const s of sides) m.oval(x + s * r * 0.55, y - r * 0.28, z + r * 0.57, r * 0.38, r * 0.23, r * 0.33, bone);
    eyes(m, x, y + r * 0.13, z + r * 0.73, r * 0.43, r * 0.33, socket);
    if (light) eyes(m, x, y + r * 0.17, z + r * 0.91, r * 0.43, r * 0.15, glow(light));
    m.oval(x, y - r * 0.22, z + r * 0.84, r * 0.18, r * 0.21, r * 0.11, socket);
    for (const t of [-0.42, -0.14, 0.14, 0.42])
      m.oval(x + r * t, y - r * 0.57, z + r, r * 0.12, r * 0.22, r * 0.12, bone);
  }

  function jewel(m, [x, y, z], r, color) {
    m.form(
      x,
      y,
      z,
      [
        [-r * 1.55, 0, 0],
        [-r * 0.3, r, r * 0.8],
        [r * 0.57, r * 0.84, r * 0.68],
        [r * 1.58, 0, 0],
      ],
      color,
      5,
    );
  }

  function crown(m, { spike }, [x, y, z], radius, color, points, height) {
    m.form(
      x,
      y,
      z,
      [
        [0, radius * 0.89, radius * 0.75],
        [0.085, radius, radius * 0.82],
      ],
      color,
      points,
    );
    for (let i = 0; i < points; i++) {
      const a = (i * 2 * Math.PI) / points;
      const dx = Math.sin(a) * radius;
      const dz = Math.cos(a) * radius * 0.82;
      spike(
        m,
        [x + dx * 0.9, y + 0.065, z + dz * 0.9],
        [x + dx * 1.16, y + height * (i % 2 ? 0.74 : 1), z + dz * 1.16],
        0.049,
        color,
      );
    }
  }

  function hand(m, kit, [x, y, z], color, reach = 0.11) {
    m.oval(x, y, z, 0.07, 0.066, 0.078, color);
    for (const dx of [-0.055, -0.017, 0.022, 0.057])
      kit.spike(m, [x + dx * 0.76, y - 0.023, z + 0.044], [x + dx * 1.38, y - reach, z + 0.097], 0.023, color);
  }

  function sleeve(m, kit, shoulder, elbow, wrist, radii, cloth, cuff) {
    kit.trail(m, [shoulder, elbow, wrist], radii, cloth);
    m.oval(...elbow, radii[1], radii[1], radii[1], cloth);
    m.oval(...wrist, radii[2] * 1.13, radii[2] * 0.64, radii[2] * 1.09, cuff);
  }

  function cape(m, kit, collar, shoulders, hem, cloth, fold, trim) {
    // Cuatro paños con volumen en la espalda y dobladillo irregular.
    for (const s of sides) {
      const neck = [s * collar[0], collar[1], collar[2]];
      const wing = [s * shoulders[0], shoulders[1], shoulders[2]];
      const corner = [s * hem[0] + 0.065, hem[1] + 0.06 * s, hem[2] + 0.14];
      const pleat = [s * hem[0] * 0.42 + 0.065, hem[1] - 0.04 * s, hem[2] - 0.053];
      const spine = [0, shoulders[1] - 0.09, shoulders[2] - 0.16];
      const tail = [0.065, hem[1] + 0.09, hem[2] - 0.09];
      m.membrane(neck, wing, spine, fold);
      m.membrane(spine, wing, pleat, cloth);
      m.membrane(wing, corner, pleat, fold);
      m.membrane(spine, pleat, tail, fold);
      kit.trail(m, [neck, wing, corner, pleat, tail], [0.026, 0.036, 0.026, 0.022, 0.014], trim);
    }
  }

  function collar(m, kit, width, y, height, cloth, trim) {
    for (const s of sides) {
      const lapel = [s * width, y, 0.11];
      const point = [s * width * 0.97, y + height, -0.085];
      const neck = [s * 0.13, y - 0.13, 0.19];
      const back = [0, y + height * 0.52, -0.25];
      m.membrane(neck, lapel, point, cloth);
      m.membrane(neck, point, back, cloth);
      kit.trail(m, [lapel, point, back], [0.027, 0.039, 0.032], trim);
    }
  }

  function flame(m, kit, [x, y, z], r, outer, inner, lean) {
    m.oval(x, y, z, r, r * 1.26, r * 0.8, kit.glow(outer, 0.63));
    kit.spike(m, [x, y + r * 0.3, z], [x + r * lean, y + r * 3.1, z - r * 0.63], r * 0.86, kit.glow(outer));
    jewel(m, [x, y - r * 0.03, z + r * 0.37], r * 0.57, kit.glow(inner, 1.12));
  }

  function blade(m, kit, grip, guard, tip, width, steel, gilt) {
    const [x, y, z] = guard;
    m.rod(grip, guard, 0.047, 0.042, '#594047');
    m.oval(...grip, 0.056, 0.062, 0.055, gilt);
    m.rod([x - width * 1.7, y + 0.024, z], [x + width * 1.7, y + 0.024, z], 0.035, 0.035, gilt);
    const shoulder = tip.map((v, i) => v * 0.79 + guard[i] * 0.21);
    m.rod(guard, shoulder, width, width * 0.81, steel, 4);
    kit.spike(m, shoulder, tip, width * 0.81, steel);
  }

  function platedLegs(m, kit, plate, edging, stride) {
    for (const s of sides) {
      const knee = [s * 0.205, 0.6, 0.1 + s * stride];
      const ankle = [s * 0.24, 0.26, s * stride];
      kit.trail(m, [[s * 0.165, 1.04, -0.019], knee, ankle], [0.133, 0.108, 0.087], plate);
      m.oval(knee[0], knee[1], knee[2] + 0.073, 0.11, 0.13, 0.078, edging);
      m.oval(ankle[0], 0.25, ankle[2] + 0.083, 0.129, 0.081, 0.183, plate);
    }
  }

  sculptures.acererak = (m, kit) => {
    const gold = kit.metal('#be8d49');
    const jewelGreen = kit.glow('#68f45e', 1.12);
    const velvet = '#502735';
    const mantle = '#8c4251';
    m.form(
      0,
      0,
      0,
      [
        [0.19, 0.48, 0.31],
        [0.32, 0.39, 0.26],
        [0.96, 0.235, 0.175],
        [1.38, 0.31, 0.206],
        [1.57, 0.19, 0.148],
      ],
      velvet,
      10,
    );
    m.form(
      0,
      0,
      0,
      [
        [0.22, 0.472, 0.31],
        [0.285, 0.431, 0.285],
      ],
      gold,
      10,
    );
    m.form(
      0,
      1.4,
      -0.02,
      [
        [0, 0.39, 0.233],
        [0.095, 0.389, 0.23],
        [0.205, 0.18, 0.152],
      ],
      mantle,
      10,
    );
    m.oval(0, 1.32, 0.213, 0.077, 0.085, 0.036, gold);
    jewel(m, [0, 1.327, 0.252], 0.045, jewelGreen);
    for (const s of sides) {
      kit.trail(
        m,
        [
          [s * 0.28, 1.51, 0.139],
          [s * 0.13, 1.28, 0.217],
          [s * 0.04, 1.09, 0.188],
          [s * 0.19, 0.34, 0.232],
        ],
        [0.027, 0.033, 0.033, 0.038],
        gold,
      );
      m.rod([s * 0.14, 1.53, -0.135], [s * 0.27, 0.33, -0.226], 0.034, 0.039, mantle);
    }
    const grip = [0.56, 1.27, 0.29];
    const casting = [-0.49, 1.18, 0.34];
    sleeve(m, kit, [0.3, 1.44, 0], [0.44, 1.1, 0.06], grip, [0.125, 0.101, 0.092], velvet, gold);
    sleeve(m, kit, [-0.3, 1.44, 0], [-0.46, 0.99, 0.04], casting, [0.136, 0.11, 0.1], mantle, gold);
    hand(m, kit, casting, ivory);
    skull(m, kit, [0, 1.8, 0.043], 0.207, ivory, '#fa87d6');
    for (const x of [-0.08, 0, 0.08]) jewel(m, [x, 1.682, 0.254], 0.027, kit.glow('#ef9caf'));
    crown(m, kit, [0, 1.945, 0.022], 0.237, gold, 6, 0.328);
    jewel(m, [0, 2.037, 0.224], 0.063, kit.glow('#ad74e9'));
    m.rod([0.65, 0.19, 0.38], [0.51, 1.996, 0.238], 0.053, 0.041, '#81504d');
    m.rod([0.53, 1.76, 0.258], [0.51, 2.006, 0.238], 0.07, 0.082, gold);
    for (const s of sides)
      kit.trail(
        m,
        [
          [0.51, 1.976, 0.238],
          [0.51 + s * 0.151, 2.09, 0.238],
          [0.51 + s * 0.143, 2.261, 0.238],
        ],
        [0.043, 0.036, 0.009],
        gold,
      );
    jewel(m, [0.51, 2.176, 0.238], 0.121, jewelGreen);
    hand(m, kit, grip, ivory, 0.064);
  };

  sculptures['lady-illmarrow'] = (m, kit) => {
    const silk = '#356477';
    const blue = '#495983';
    const frost = '#b1dadf';
    const bone = '#e0e5d2';
    m.form(
      0,
      0,
      0,
      [
        [0.2, 0.53, 0.39, 0, -0.085],
        [0.37, 0.437, 0.3],
        [0.92, 0.173, 0.134],
        [1.31, 0.255, 0.176],
        [1.51, 0.198, 0.13],
      ],
      silk,
      12,
    );
    m.form(
      0,
      0,
      0.013,
      [
        [0.205, 0.45, 0.385],
        [0.27, 0.464, 0.366],
      ],
      frost,
      12,
    );
    m.oval(0, 1.46, 0.02, 0.096, 0.203, 0.09, bone);
    collar(m, kit, 0.32, 1.42, 0.43, blue, frost);
    for (const s of sides) {
      const wrist = [s * 0.575, 1.395 + s * 0.13, 0.214];
      sleeve(m, kit, [s * 0.23, 1.41, -0.025], [s * 0.45, 1.1, 0.055], wrist, [0.122, 0.087, 0.096], blue, frost);
      m.membrane([s * 0.23, 1.42, 0.035], [s * 0.51, 1.139, 0.086], [s * 0.69, 0.75 + s * 0.11, -0.096], silk);
      hand(m, kit, wrist, bone, 0.056);
      flame(m, kit, [s * 0.595, wrist[1] + 0.225, 0.25], s > 0 ? 0.106 : 0.083, '#76c8ff', '#dcf6ff', s * 0.8);
      kit.trail(
        m,
        [
          [s * 0.16, 1.31, 0.144],
          [s * 0.082, 0.94, 0.148],
          [s * 0.306, 0.29, 0.285],
        ],
        [0.032, 0.034, 0.041],
        '#719cb6',
      );
      m.rod([s * 0.1, 0.9, -0.104], [s * 0.36, 0.22, -0.349], 0.038, 0.05, blue);
    }
    m.oval(0, 1.81, -0.065, 0.162, 0.196, 0.139, '#547482');
    skull(m, kit, [0, 1.768, 0.059], 0.16, bone, '#bbdeff');
    crown(m, kit, [0, 1.885, 0.026], 0.176, bone, 5, 0.26);
    jewel(m, [0, 1.931, 0.172], 0.047, kit.glow('#a2e7ff'));
  };

  function mushroom(m, [x, y, z], radius, lean, cap, stalk) {
    m.rod([x, y, z], [x + lean, y + radius, z], radius * 0.32, radius * 0.21, stalk, 6);
    m.form(
      x + lean,
      y + radius,
      z,
      [
        [0, radius * 0.93, radius * 0.84],
        [radius * 0.24, radius, radius * 0.92],
        [radius * 0.55, radius * 0.67, radius * 0.61],
        [radius * 0.7, radius * 0.29, radius * 0.26],
      ],
      cap,
      8,
    );
  }

  sculptures['jarad-vod-savo'] = (m, kit) => {
    const moss = '#56654a';
    const seams = '#879250';
    const wool = '#3c4240';
    const root = '#876045';
    const rootTip = '#ac9065';
    const bones = '#bcd0a5';
    m.form(
      0,
      0,
      0,
      [
        [0.21, 0.393, 0.329, 0, -0.075],
        [0.66, 0.27, 0.2, -0.04],
        [1.1, 0.195, 0.146],
        [1.5, 0.276, 0.199],
        [1.64, 0.158, 0.128],
      ],
      wool,
      9,
    );
    cape(m, kit, [0.14, 1.65, -0.063], [0.32, 1.52, -0.046], [0.445, 0.27, -0.29], moss, '#465942', seams);
    const grip = [0.519, 1.15, 0.262];
    const handOut = [-0.42, 1.02, 0.33];
    sleeve(m, kit, [0.26, 1.52, 0], [0.42, 1.06, 0.05], grip, [0.12, 0.085, 0.077], wool, moss);
    sleeve(m, kit, [-0.26, 1.47, 0], [-0.4, 1.29, -0.021], handOut, [0.129, 0.077, 0.084], moss, seams);
    hand(m, kit, handOut, bones);
    skull(m, kit, [0, 1.78, 0.138], 0.187, bones, '#c9e37a');
    for (const s of sides) {
      kit.spike(m, [s * 0.135, 1.783, 0.064], [s * 0.3, 1.976 + s * 0.038, -0.034], 0.07, bones);
      kit.trail(
        m,
        [
          [s * 0.1, 1.89, -0.01],
          [s * 0.2, 1.6, 0.074],
          [s * 0.105, 1.28, 0.214],
        ],
        [0.047, 0.049, 0.017],
        seams,
      );
    }
    for (const [x, y, z, r] of [
      [-0.25, 1.499, -0.114, 0.119],
      [-0.37, 1.43, 0.007, 0.084],
      [0.17, 1.53, -0.19, 0.074],
      [0.23, 0.44, -0.277, 0.082],
    ])
      mushroom(m, [x, y, z], r, x * 0.15, '#be8857', '#b9a17b');
    const fork = [0.59, 1.84, 0.19];
    kit.trail(
      m,
      [[0.64, 0.19, 0.32], [0.59, 0.68, 0.294], grip, [0.47, 1.51, 0.22], fork],
      [0.054, 0.046, 0.064, 0.075, 0.104],
      root,
    );
    kit.trail(
      m,
      [fork, [0.73, 2.014, 0.155], [0.691, 2.23, 0.081], [0.59, 2.344, 0.143]],
      [0.091, 0.081, 0.047, 0.009],
      rootTip,
    );
    kit.trail(
      m,
      [fork, [0.472, 2.035, 0.239], [0.498, 2.201, 0.268], [0.628, 2.223, 0.21]],
      [0.077, 0.056, 0.034, 0.008],
      root,
    );
    mushroom(m, [0.618, 2.05, 0.17], 0.069, 0.04, '#c09c5b', seams);
    hand(m, kit, grip, bones, 0.06);
  };

  sculptures['lord-soth'] = (m, kit) => {
    const iron = kit.metal('#424451');
    const ridge = kit.metal('#74727f');
    const black = '#302b3b';
    const cloak = '#4e425b';
    const rose = '#ce6b66';
    cape(m, kit, [0.18, 1.73, -0.101], [0.423, 1.56, -0.163], [0.575, 0.24, -0.43], black, cloak, '#655570');
    platedLegs(m, kit, iron, ridge, 0.125);
    m.form(
      0,
      0.94,
      -0.01,
      [
        [0, 0.28, 0.196],
        [0.162, 0.239, 0.18],
        [0.51, 0.371, 0.229],
        [0.67, 0.328, 0.196],
        [0.74, 0.18, 0.146],
      ],
      iron,
      10,
    );
    m.oval(0, 1.028, 0.146, 0.281, 0.064, 0.152, ridge);
    m.oval(0, 1.869, 0.057, 0.21, 0.246, 0.193, iron);
    m.oval(0, 1.895, 0.207, 0.177, 0.077, 0.084, socket);
    m.form(
      0,
      1.697,
      0.116,
      [
        [0, 0.115, 0.121],
        [0.115, 0.178, 0.177],
        [0.14, 0.153, 0.176],
      ],
      ridge,
      8,
    );
    m.rod([0, 1.95, 0.259], [0, 2.125, 0.014], 0.04, 0.062, ridge, 6);
    kit.eyes(m, 0, 1.911, 0.285, 0.082, 0.052, kit.glow('#ff9a34', 1.17));
    m.rod([0.016, 1.389, 0.245], [-0.045, 1.165, 0.229], 0.027, 0.018, kit.metal('#a49368'));
    for (const [x, y] of [
      [0, 1.39],
      [0.046, 1.437],
      [-0.043, 1.435],
      [0, 1.475],
    ])
      m.oval(x, y, 0.243, 0.048, 0.052, 0.033, rose);
    m.oval(0, 1.428, 0.276, 0.039, 0.04, 0.022, '#ed9b8b');
    const grip = [0.494, 1.163, 0.219];
    for (const s of sides) {
      const shoulder = [s * 0.353, 1.547, -0.031];
      const elbow = [s * 0.492, 1.267, -0.008];
      const wrist = s > 0 ? grip : [-0.449, 0.943, 0.19];
      sleeve(m, kit, shoulder, elbow, wrist, [0.136, 0.108, 0.094], iron, ridge);
      m.oval(...shoulder, 0.212, 0.149, 0.206, iron);
      kit.spike(m, [s * 0.378, 1.515, 0.018], [s * 0.594, 1.662, -0.022], 0.124, ridge);
      m.oval(...wrist, 0.085, 0.102, 0.091, iron);
    }
    blade(
      m,
      kit,
      [0.455, 0.963, 0.164],
      [0.534, 1.271, 0.248],
      [0.779, 2.402, 0.465],
      0.101,
      kit.metal('#bcc0c9'),
      kit.metal('#b08067'),
    );
  };

  sculptures.demilich = (m, kit) => {
    kit.stand(m, 0.83, 0, -0.037);
    const dust = '#a68a77';
    const purple = kit.glow('#b45cf0', 0.83);
    const pink = kit.glow('#ffc1fa');
    m.oval(0, 0.236, 0.024, 0.351, 0.078, 0.234, '#625070');
    for (const [x, y, z, r] of [
      [0, 0.29, 0.02, 0.205],
      [-0.215, 0.258, 0.067, 0.106],
      [0.156, 0.245, -0.074, 0.145],
      [0.263, 0.262, 0.08, 0.071],
    ])
      m.oval(x, y, z, r, r * 0.47, r * 0.85, dust);
    m.oval(0, 0.771, -0.022, 0.287, 0.186, 0.218, { ...purple, alpha: 0.38, layered: true });
    m.offset(0, 1.019, 0.013, 1, 0, -0.48);
    skull(m, kit, [0, 0, 0], 0.305, '#e8d4ab');
    for (const s of sides) {
      jewel(m, [s * 0.137, 0.071, 0.275], 0.079, purple);
      m.oval(s * 0.146, 0.079, 0.335, 0.035, 0.043, 0.024, pink);
      for (const dx of [0.039, 0.111]) jewel(m, [s * dx, -0.176, 0.317], 0.032, pink);
    }
    m.offset(0, 0, 0);
    for (const s of sides) jewel(m, [s * 0.312, 0.783 + s * 0.14, -0.122], 0.033, purple);
  };

  sculptures.strahd = (m, kit) => {
    const black = '#36303c';
    const vermilion = '#b8404d';
    const binding = '#892938';
    const silver = kit.metal('#c6bdc5');
    const face = '#e8d5d8';
    cape(m, kit, [0.15, 1.65, -0.096], [0.333, 1.5, -0.045], [0.64, 0.32, -0.49], black, '#562c43', vermilion);
    collar(m, kit, 0.305, 1.458, 0.397, vermilion, binding);
    for (const s of sides) {
      const knee = [s * 0.151, 0.587, 0.1 + s * 0.145];
      const foot = [s * 0.204, 0.249, s * 0.175];
      kit.trail(m, [[s * 0.13, 1.03, -0.02], knee, foot], [0.112, 0.087, 0.073], black);
      m.oval(foot[0], 0.25, foot[2] + 0.067, 0.089, 0.07, 0.15, '#51434e');
      m.membrane([s * 0.16, 1.54, -0.168], [s * 0.333, 1.382, 0.013], [s * 0.58, 0.34, -0.4], binding);
    }
    m.form(
      0,
      0.903,
      0.015,
      [
        [0, 0.222, 0.165],
        [0.215, 0.168, 0.136],
        [0.542, 0.275, 0.185],
        [0.68, 0.171, 0.139],
      ],
      '#71404e',
      10,
    );
    m.oval(0, 1.426, 0.169, 0.105, 0.176, 0.073, '#e3d2c4');
    m.oval(0, 1.462, 0.225, 0.065, 0.056, 0.038, vermilion);
    jewel(m, [0, 1.384, 0.234], 0.04, silver);
    m.oval(0, 1.777, 0.083, 0.161, 0.219, 0.147, face);
    m.oval(0, 1.776, 0.196, 0.134, 0.164, 0.103, face);
    m.oval(0, 1.794, 0.285, 0.037, 0.053, 0.039, '#c9a9aa');
    m.oval(0, 1.703, 0.282, 0.065, 0.022, 0.035, '#733643');
    m.oval(0, 1.901, 0.06, 0.168, 0.131, 0.152, black);
    m.oval(0.065, 1.836, -0.026, 0.124, 0.18, 0.103, '#484052');
    kit.spike(m, [0, 1.942, 0.181], [0, 1.859, 0.284], 0.079, black);
    kit.eyes(m, 0, 1.824, 0.285, 0.069, 0.034, '#793740');
    const grip = [0.438, 1.103, 0.352];
    sleeve(m, kit, [0.249, 1.468, 0], [0.429, 1.278, 0.059], grip, [0.114, 0.084, 0.078], black, vermilion);
    sleeve(
      m,
      kit,
      [-0.264, 1.447, -0.01],
      [-0.432, 1.203, 0.026],
      [-0.259, 1.394, 0.29],
      [0.119, 0.081, 0.069],
      black,
      vermilion,
    );
    hand(m, kit, [-0.259, 1.394, 0.29], face, 0.063);
    blade(
      m,
      kit,
      [0.404, 1.183, 0.253],
      [0.503, 1.061, 0.439],
      [0.781, 0.38, 1.03],
      0.063,
      silver,
      kit.metal('#d3a578'),
    );
    m.oval(...grip, 0.079, 0.068, 0.079, face);
  };

  sculptures['skull-lord'] = (m, kit) => {
    const rust = kit.metal('#915441');
    const plate = kit.metal('#546263');
    const aged = '#d3bd92';
    const red = '#773933';
    platedLegs(m, kit, plate, rust, 0.075);
    m.form(
      0,
      0.96,
      -0.018,
      [
        [0, 0.255, 0.181],
        [0.19, 0.254, 0.175],
        [0.466, 0.366, 0.212],
        [0.6, 0.397, 0.241],
        [0.703, 0.222, 0.161],
      ],
      plate,
      9,
    );
    m.oval(0, 0.984, 0.076, 0.316, 0.083, 0.172, rust);
    m.membrane([-0.14, 0.997, 0.23], [0.162, 0.997, 0.23], [0.086, 0.313, 0.319], red);
    for (const y of [1.18, 1.31, 1.44]) {
      for (const s of sides) m.rod([0, y - 0.03, 0.23], [s * 0.228, y + 0.078, 0.191], 0.031, 0.042, rust, 6);
    }
    for (const s of sides) {
      const shoulder = [s * 0.398, 1.487, -0.023];
      const grip = [s * 0.529, 0.98 + s * 0.12, 0.185];
      sleeve(m, kit, shoulder, [s * 0.482, 1.24, 0.078], grip, [0.13, 0.105, 0.102], plate, rust);
      m.oval(...shoulder, 0.205, 0.107, 0.196, rust);
      hand(m, kit, grip, aged, 0.07);
      skull(m, kit, [s * 0.434, 1.661 + s * 0.047, s * 0.082], 0.18, aged, s > 0 ? '#eaa85d' : '#cf755a');
    }
    skull(m, kit, [0, 1.872, 0.128], 0.217, ivory, '#ffb86a');
    crown(m, kit, [0, 1.984, 0.074], 0.211, rust, 5, 0.224);
    jewel(m, [0, 2.056, 0.255], 0.045, kit.glow('#ea6d4a'));
    m.rod([-0.524, 0.2, 0.31], [-0.572, 1.241, 0.157], 0.051, 0.056, rust);
    kit.spike(m, [-0.572, 1.22, 0.157], [-0.662, 1.48, 0.198], 0.079, plate);
    for (const s of sides) kit.spike(m, [s * 0.17, 1.416, -0.18], [s * 0.28, 1.727, -0.291], 0.098, rust);
  };

  sculptures['death-tyrant'] = (m, kit) => {
    const bone = '#c9ceab';
    const joints = '#849f88';
    const crack = '#515d52';
    const spirit = kit.glow('#91e8b4', 0.86);
    kit.stand(m, 0.82);
    m.oval(0, 1.095, 0, 0.502, 0.478, 0.417, bone);
    m.oval(0, 1.226, 0.335, 0.328, 0.29, 0.166, '#b4c8a5');
    m.oval(0, 1.24, 0.438, 0.272, 0.227, 0.094, '#3c5147');
    m.oval(0, 1.212, 0.479, 0.222, 0.174, 0.066, '#263c39');
    m.oval(0, 1.131, 0.525, 0.154, 0.057, 0.03, { ...spirit, alpha: 0.75 });
    m.oval(0, 0.874, 0.3, 0.365, 0.132, 0.219, '#3f4b40');
    m.oval(0, 0.765, 0.257, 0.348, 0.104, 0.235, '#b5ba98');
    kit.trail(
      m,
      [
        [-0.134, 1.375, -0.329],
        [-0.052, 1.418, -0.306],
        [0.031, 1.356, -0.346],
        [0.108, 1.316, -0.363],
        [0.094, 1.203, -0.397],
      ],
      [0.02, 0.025, 0.019, 0.024, 0.008],
      crack,
    );
    kit.trail(
      m,
      [
        [-0.056, 1.526, -0.166],
        [0.021, 1.479, -0.237],
        [-0.052, 1.418, -0.306],
      ],
      [0.011, 0.019, 0.026],
      crack,
    );
    for (const s of sides) {
      m.oval(s * 0.36, 0.947, 0.251, 0.121, 0.128, 0.146, bone);
      kit.trail(
        m,
        [
          [s * 0.42, 1.225, 0.199],
          [s * 0.388, 1.402, 0.172],
          [s * 0.236, 1.508, 0.23],
          [s * 0.14, 1.527, 0.319],
          [s * 0.103, 1.456, 0.417],
        ],
        [0.018, 0.023, 0.02, 0.022, 0.015],
        crack,
      );
      for (const t of [0.051, 0.141, 0.227, 0.293]) {
        kit.spike(m, [s * t, 0.989, 0.469 - t * 0.4], [s * t, 0.845, 0.499 - t * 0.4], 0.043, bone);
        kit.spike(m, [s * t, 0.765, 0.461 - t * 0.39], [s * t, 0.852, 0.483 - t * 0.39], 0.036, bone);
      }
    }
    // Los tallos quedan separados y sólo queda un punto de luz en cada extremo.
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const high = i % 2 === 0;
      const rise = high ? 0.26 : 0;
      const base = [dx * 0.37, 1.25 + rise * 0.4, dz * 0.303];
      const joint = [dx * 0.597, 1.45 + rise, dz * 0.488];
      const bend = [dx * (high ? 0.66 : 0.78), 1.735 + rise, dz * 0.55];
      const tip = [bend[0] - dz * 0.097, bend[1] + 0.111, bend[2] + dx * 0.12];
      kit.trail(m, [base, joint, bend, tip], [0.058, 0.046, 0.036, 0.031], bone);
      m.oval(...joint, 0.06, 0.059, 0.06, joints);
      m.oval(...tip, 0.078, 0.081, 0.077, joints);
      m.oval(tip[0], tip[1] + 0.031, tip[2] + 0.04, 0.059, 0.046, 0.047, spirit);
    }
  };

  sculptures['devkarin-lich'] = (m, kit) => {
    const cloth = '#354747';
    const verdigris = '#497767';
    const bone = '#bdcfb8';
    const caps = '#b0ac69';
    m.form(
      0,
      0,
      0.01,
      [
        [0.19, 0.438, 0.327, 0.086, -0.04],
        [0.48, 0.247, 0.192],
        [0.91, 0.161, 0.149],
        [1.385, 0.293, 0.197],
        [1.506, 0.171, 0.14],
      ],
      cloth,
      10,
    );
    m.form(
      0,
      1.355,
      -0.024,
      [
        [0, 0.369, 0.245],
        [0.083, 0.424, 0.269],
        [0.244, 0.248, 0.15],
      ],
      verdigris,
      10,
    );
    m.oval(0, 1.265, 0.195, 0.197, 0.062, 0.061, '#568a69');
    for (const s of sides) {
      kit.trail(
        m,
        [
          [s * 0.24, 1.37, 0.181],
          [s * 0.158, 0.953, 0.168],
          [s * 0.287 + 0.08, 0.24, 0.251],
        ],
        [0.054, 0.033, 0.058],
        verdigris,
      );
      const shoulder = [s * 0.31, 1.424, 0];
      const wrist = [s * 0.533, 1.17 - s * 0.112, 0.39];
      sleeve(m, kit, shoulder, [s * 0.454, 1.16, 0.104], wrist, [0.126, 0.093, 0.1], cloth, verdigris);
      hand(m, kit, wrist, bone);
      kit.spike(m, [s * 0.284, 1.467, 0.109], [s * 0.447, 1.573, 0.138], 0.079, bone);
      kit.spike(m, [s * 0.273, 1.42, -0.114], [s * 0.43, 1.43, -0.24], 0.091, bone);
      kit.spike(m, [s * 0.109, 1.697, 0.073], [s * 0.286, 1.845, -0.043], 0.063, bone);
    }
    skull(m, kit, [0, 1.732, 0.119], 0.169, bone, '#bfeaa0');
    m.form(
      0,
      1.755,
      -0.014,
      [
        [0, 0.176, 0.159],
        [0.154, 0.173, 0.168],
        [0.233, 0.089, 0.074, -0.057, -0.019],
      ],
      cloth,
      9,
    );
    for (const [x, y, z, r, tilt] of [
      [0.33, 1.482, -0.104, 0.166, 0.072],
      [-0.329, 1.491, -0.064, 0.145, -0.058],
      [-0.249, 1.479, 0.164, 0.108, -0.025],
      [0.08, 1.456, -0.231, 0.151, 0.033],
      [0.223, 1.425, -0.219, 0.088, 0.048],
      [-0.059, 1.949, -0.068, 0.085, -0.045],
    ])
      mushroom(m, [x, y, z], r, tilt, caps, '#d5c9a1');
  };

  sculptures.atropal = (m, kit) => {
    const skin = '#8b9b91';
    const shade = '#687c77';
    const pallor = '#acb6a2';
    const ring = kit.glow('#7861ae', 0.49);
    const wisp = { ...kit.glow('#bc9cf2', 0.8), alpha: 0.56, layered: true };
    kit.stand(m, 0.99, 0.02, -0.09);
    m.oval(0.013, 0.992, -0.139, 0.319, 0.337, 0.296, shade);
    m.oval(-0.096, 1.128, -0.004, 0.335, 0.343, 0.341, skin);
    m.offset(-0.233, 1.59, 0.112, 1, -0.11, -0.33);
    m.oval(0, 0, 0, 0.404, 0.419, 0.372, skin);
    m.oval(-0.04, -0.143, 0.247, 0.284, 0.251, 0.201, pallor);
    m.oval(-0.031, -0.262, 0.362, 0.104, 0.066, 0.056, shade);
    m.oval(-0.032, -0.112, 0.428, 0.06, 0.065, 0.045, skin);
    for (const s of sides) {
      m.oval(-0.03 + s * 0.132, -0.06, 0.403, 0.094, 0.06, 0.049, '#45465a');
      m.oval(-0.03 + s * 0.132, -0.049, 0.439, 0.072, 0.02, 0.026, kit.glow('#b7a7e3', 0.48));
      m.oval(s * 0.36, -0.16, 0.06, 0.061, 0.104, 0.084, shade);
    }
    m.offset(0, 0, 0);
    for (const s of sides) {
      const knee = [0.29 + s * 0.141, 0.99 + s * 0.16, 0.243 + s * 0.075];
      const ankle = [0.277 + s * 0.116, 0.741 + s * 0.169, 0.128 + s * 0.092];
      kit.trail(m, [[0.034 + s * 0.122, 0.941, -0.149], knee, ankle], [0.143, 0.125, 0.08], skin);
      m.oval(...knee, 0.131, 0.135, 0.123, pallor);
      m.oval(ankle[0], ankle[1], ankle[2] + 0.061, 0.096, 0.064, 0.114, pallor);
    }
    const elbow = [0.316, 1.222, -0.19];
    const wrist = [0.326, 1.367, 0.253];
    kit.trail(m, [[0.099, 1.362, -0.16], elbow, wrist], [0.112, 0.084, 0.064], shade);
    m.oval(...elbow, 0.101, 0.102, 0.101, skin);
    m.oval(...wrist, 0.106, 0.087, 0.089, pallor);
    kit.trail(
      m,
      [
        [-0.267, 1.19, 0],
        [-0.456, 1.113, 0.153],
        [-0.249, 1.181, 0.344],
      ],
      [0.111, 0.075, 0.067],
      skin,
    );
    m.oval(-0.236, 1.191, 0.344, 0.101, 0.071, 0.074, pallor);
    kit.trail(
      m,
      [
        [-0.043, 0.994, 0.298],
        [-0.13, 0.667, 0.451],
        [-0.049, 0.471, 0.548],
        [0.356, 0.4, 0.446],
        [0.56, 0.522, 0.197],
        [0.543, 0.714, -0.046],
        [0.39, 0.732, -0.231],
      ],
      [0.072, 0.064, 0.056, 0.047, 0.041, 0.033, 0.012],
      '#a393a1',
    );
    const orbit = i => {
      const a = (i * Math.PI) / 12;
      return [Math.cos(a) * 0.706 - 0.068, 1.404 + Math.sin(a) * 0.553, Math.sin(a) * -0.508 - 0.054];
    };
    for (let i = 0; i < 24; i++) {
      const point = orbit(i);
      m.rod(point, orbit(i + 1), 0.031, 0.032, ring, 6);
      if (i % 3 === 1)
        kit.spike(m, point, [point[0] * 1.21, (point[1] - 1.404) * 1.46 + 1.404, point[2] - 0.047], 0.074, wisp);
    }
  };

  sculptures['tarul-var'] = (m, kit) => {
    const wool = '#684586';
    const lining = '#4e395f';
    const torn = '#9976ad';
    const mist = kit.glow('#cf9cff', 0.83);
    m.form(
      0,
      0,
      -0.041,
      [
        [0.21, 0.368, 0.305],
        [0.53, 0.252, 0.224],
        [1.01, 0.174, 0.147],
        [1.372, 0.298, 0.191],
        [1.56, 0.201, 0.145],
      ],
      wool,
      9,
    );
    m.form(
      0,
      1.518,
      -0.013,
      [
        [0, 0.213, 0.177],
        [0.244, 0.24, 0.215],
        [0.436, 0.176, 0.172, -0.032, -0.056],
        [0.548, 0.045, 0.039, -0.075, -0.125],
      ],
      lining,
      10,
    );
    m.oval(0, 1.728, 0.151, 0.171, 0.196, 0.12, '#302c41');
    m.form(
      0,
      1.529,
      0.257,
      [
        [0, 0.087, 0.041],
        [0.128, 0.133, 0.078],
        [0.244, 0.163, 0.072],
        [0.332, 0.114, 0.054],
      ],
      '#eadde7',
      8,
    );
    kit.eyes(m, 0, 1.763, 0.327, 0.075, 0.048, '#443756');
    m.oval(0, 1.644, 0.338, 0.049, 0.048, 0.017, '#584768');
    for (const s of sides) {
      const cuff = [s * 0.476, 1.02 + s * 0.16, 0.231];
      sleeve(m, kit, [s * 0.266, 1.376, 0.021], [s * 0.395, 1.187, 0.07], cuff, [0.139, 0.104, 0.129], wool, torn);
      const casting = [s * 0.672, cuff[1] + 0.07, 0.432 + s * 0.072];
      hand(m, kit, casting, mist, 0.147);
      const shadow = { ...kit.glow('#a66be6', 0.7), alpha: 0.49, layered: true };
      kit.trail(
        m,
        [cuff, [s * 0.521, cuff[1] - 0.047, 0.31], [casting[0], casting[1] - 0.035, casting[2] - 0.029]],
        [0.064, 0.043, 0.035],
        shadow,
      );
      for (const [x, z, y] of [
        [0.43, 0.184, 0.323],
        [0.2, -0.345, 0.225],
        [0.482, -0.239, 0.47],
      ]) {
        m.membrane([s * 0.13, 1.112, z * 0.48], [s * 0.266, 0.595, z * 0.83], [s * x, y, z], lining);
        m.membrane([s * 0.13, 1.112, z * 0.48], [s * 0.19, 0.495, z * 0.66], [s * x, y, z], torn);
      }
    }
    jewel(m, [0, 1.341, 0.218], 0.068, kit.glow('#ae7bdb'));
  };

  sculptures['undying-councilor'] = (m, kit) => {
    const alabaster = '#e0d8ba';
    const silk = '#b9a87b';
    const gold = kit.metal('#dca94e');
    const sun = kit.glow('#ffedac', 0.88);
    m.form(
      0,
      0,
      0.016,
      [
        [0.19, 0.435, 0.317],
        [0.45, 0.326, 0.248],
        [1.02, 0.17, 0.145],
        [1.475, 0.271, 0.167],
        [1.571, 0.171, 0.125],
      ],
      alabaster,
      10,
    );
    m.form(
      0,
      0,
      0.015,
      [
        [0.233, 0.419, 0.311],
        [0.317, 0.388, 0.288],
      ],
      gold,
      10,
    );
    cape(m, kit, [0.124, 1.577, -0.061], [0.284, 1.43, -0.06], [0.464, 0.243, -0.353], silk, alabaster, gold);
    const reliquary = [0, 1.29, 0.384];
    for (const s of sides) {
      sleeve(
        m,
        kit,
        [s * 0.243, 1.464, 0],
        [s * 0.379, 1.199, 0.118],
        [s * 0.139, 1.228, 0.385],
        [0.127, 0.103, 0.097],
        alabaster,
        gold,
      );
      hand(m, kit, [s * 0.113, 1.223, 0.394], ivory, 0.071);
      kit.trail(
        m,
        [
          [s * 0.19, 1.524, 0.099],
          [s * 0.13, 1.288, 0.161],
          [s * 0.146, 0.852, 0.194],
          [s * 0.21, 0.292, 0.282],
        ],
        [0.068, 0.038, 0.051, 0.065],
        gold,
      );
      kit.spike(m, [s * 0.117, 1.773, 0.045], [s * 0.269, 1.938, -0.035], 0.065, alabaster);
      kit.spike(m, [s * 0.09, 1.914, 0.024], [s * 0.235, 2.108, -0.095], 0.059, gold);
    }
    skull(m, kit, [0, 1.749, 0.078], 0.173, '#e7e0c2', '#fff0c3');
    m.form(
      0,
      1.877,
      0.032,
      [
        [0, 0.173, 0.15],
        [0.085, 0.163, 0.148],
        [0.231, 0.072, 0.066, 0, -0.029],
      ],
      gold,
      8,
    );
    jewel(m, [0, 1.977, 0.159], 0.051, sun);
    m.form(
      0,
      1.13,
      0.38,
      [
        [0, 0.075, 0.069],
        [0.055, 0.135, 0.109],
      ],
      gold,
      8,
    );
    jewel(m, reliquary, 0.095, sun);
    jewel(m, [0, 1.482, 0.395], 0.034, { ...sun, alpha: 0.71 });
  };

  sculptures.dullahan = (m, kit) => {
    const steel = kit.metal('#526568');
    const ridge = kit.metal('#91a7a4');
    const teal = '#435655';
    const embers = kit.glow('#76f0cb', 0.95);
    cape(m, kit, [0.19, 1.466, -0.149], [0.359, 1.394, -0.151], [0.614, 0.285, -0.523], '#393441', '#495065', teal);
    platedLegs(m, kit, steel, ridge, -0.148);
    m.form(
      0,
      0.949,
      -0.025,
      [
        [0, 0.276, 0.178],
        [0.235, 0.257, 0.172],
        [0.478, 0.359, 0.211],
        [0.551, 0.297, 0.196],
      ],
      steel,
      10,
    );
    m.oval(0, 1.479, -0.027, 0.178, 0.054, 0.15, ridge);
    m.oval(0, 1.503, -0.027, 0.127, 0.023, 0.102, socket);
    m.oval(0, 1.508, -0.028, 0.062, 0.026, 0.059, embers);
    const grip = [0.578, 1.405, 0.187];
    const cradle = [-0.412, 0.903, 0.371];
    sleeve(m, kit, [-0.329, 1.414, -0.044], [-0.493, 1.114, -0.041], cradle, [0.16, 0.118, 0.103], steel, ridge);
    sleeve(m, kit, [0.329, 1.423, -0.04], [0.52, 1.142, 0.008], grip, [0.16, 0.12, 0.093], steel, ridge);
    for (const s of sides) {
      m.oval(s * 0.359, 1.435, -0.056, 0.178, 0.104, 0.173, ridge);
      kit.spike(m, [s * 0.394, 1.407, -0.043], [s * 0.541, 1.549, -0.139], 0.073, steel);
    }
    skull(m, kit, [-0.445, 1.143, 0.359], 0.192, '#c1cbb1', '#a8f4d1');
    m.oval(-0.454, 1.263, 0.301, 0.207, 0.101, 0.189, steel);
    m.rod([-0.557, 1.291, 0.417], [-0.341, 1.282, 0.431], 0.035, 0.033, ridge);
    m.oval(...cradle, 0.121, 0.071, 0.101, ridge);
    m.oval(...grip, 0.09, 0.087, 0.08, steel);
    m.rod([0.534, 1.261, 0.183], [0.625, 1.567, 0.207], 0.054, 0.047, '#8f715b');
    kit.trail(
      m,
      [
        [0.625, 1.567, 0.207],
        [0.811, 1.836, 0.084],
        [0.794, 2.004, -0.266],
        [0.621, 1.869, -0.551],
        [0.377, 1.565, -0.667],
        [0.189, 1.34, -0.627],
        [0.043, 1.296, -0.456],
      ],
      [0.061, 0.056, 0.047, 0.041, 0.037, 0.026, 0.009],
      embers,
    );
  };

  sculptures['obzedat-ghost'] = (m, kit) => {
    const ectoplasm = { color: '#c4ccd9', emission: 0.22, alpha: 0.77 };
    const haze = { color: '#98a6cb', emission: 0.38, alpha: 0.48, layered: true };
    const white = '#ede2d5';
    const gold = kit.metal('#c1a773');
    kit.stand(m, 0.6, 0, -0.091);
    m.form(
      0,
      0.43,
      -0.14,
      [
        [0, 0.092, 0.058, -0.248, -0.115],
        [0.24, 0.39, 0.24, -0.06],
        [0.61, 0.243, 0.17],
        [1.033, 0.316, 0.204],
        [1.16, 0.196, 0.14],
      ],
      ectoplasm,
      10,
    );
    m.form(
      0,
      0.4,
      -0.168,
      [
        [0, 0.057, 0.046, 0.12, -0.151],
        [0.233, 0.288, 0.206, 0.091, -0.121],
        [0.46, 0.393, 0.268],
        [0.78, 0.185, 0.132],
      ],
      haze,
      9,
    );
    m.form(
      0,
      1.402,
      -0.014,
      [
        [0, 0.259, 0.217],
        [0.066, 0.459, 0.249],
        [0.162, 0.376, 0.234],
        [0.23, 0.176, 0.145],
      ],
      white,
      10,
    );
    m.form(
      0,
      1.422,
      -0.012,
      [
        [0, 0.326, 0.233],
        [0.046, 0.447, 0.253],
      ],
      gold,
      10,
    );
    m.oval(0, 1.785, 0.06, 0.175, 0.194, 0.16, '#d2c4c9');
    m.oval(0, 1.742, 0.183, 0.115, 0.134, 0.086, white);
    m.oval(0, 1.75, 0.25, 0.035, 0.068, 0.046, '#c1b0b6');
    m.form(
      0,
      1.454,
      0.228,
      [
        [0, 0.035, 0.032],
        [0.137, 0.089, 0.062],
        [0.261, 0.118, 0.067],
      ],
      '#f5ecdd',
      9,
    );
    kit.eyes(m, 0, 1.794, 0.263, 0.065, 0.031, '#817788');
    m.form(
      0,
      1.889,
      0.021,
      [
        [0, 0.167, 0.145],
        [0.066, 0.182, 0.151],
        [0.221, 0.132, 0.119],
        [0.259, 0.016, 0.044],
      ],
      gold,
      6,
    );
    jewel(m, [0, 2.023, 0.15], 0.047, kit.glow('#e8e0f5', 0.69));
    for (const s of sides) {
      const wrist = [s * 0.104, 1.065, 0.35];
      sleeve(m, kit, [s * 0.318, 1.448, 0], [s * 0.495, 1.086, 0.06], wrist, [0.179, 0.131, 0.11], ectoplasm, gold);
      hand(m, kit, wrist, white, 0.064);
      kit.trail(
        m,
        [
          [s * 0.24, 1.487, 0.161],
          [s * 0.17, 1.231, 0.178],
          [s * 0.159, 0.894, 0.118],
          [s * 0.323 - 0.035, 0.642, 0.031],
        ],
        [0.055, 0.049, 0.041, 0.013],
        gold,
      );
      kit.trail(
        m,
        [
          [s * 0.315, 1.487, -0.157],
          [s * 0.154, 1.163, -0.293],
          [s * 0.243 - 0.067, 0.675, -0.363],
        ],
        [0.059, 0.05, 0.015],
        white,
      );
    }
    jewel(m, [0, 1.112, 0.387], 0.073, kit.glow('#f4d38f', 0.59));
  };
})(globalThis);
