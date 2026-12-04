/* Esculturas de los personajes legendarios. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];

  function torso(m, y, z, width, color) {
    m.form(
      0,
      y,
      z,
      [
        [0, width * 0.77, 0.155],
        [0.23, width * 0.7, 0.157],
        [0.51, width, 0.207],
        [0.66, width * 0.78, 0.164],
      ],
      color,
      10,
    );
  }

  function face(m, [x, y, z], skin, shade) {
    m.oval(x, y, z, 0.168, 0.218, 0.157, shade);
    m.oval(x, y - 0.027, z + 0.093, 0.145, 0.167, 0.108, skin);
    m.oval(x, y - 0.018, z + 0.19, 0.043, 0.061, 0.051, skin);
  }

  function arm(m, trail, shoulder, elbow, fist, sleeve, cuff, skin) {
    trail(m, [shoulder, elbow, fist], [0.129, 0.099, 0.068], sleeve);
    const wrist = elbow.map((value, axis) => value * 0.29 + fist[axis] * 0.71);
    m.rod(wrist, fist, 0.087, 0.071, cuff, 8);
    m.oval(...fist, 0.082, 0.087, 0.079, skin);
  }

  function boot(m, trail, hip, knee, foot, leg, plate) {
    trail(m, [hip, knee, foot], [0.129, 0.106, 0.077], leg);
    m.rod(knee, foot, 0.101, 0.088, plate, 8);
    m.oval(foot[0], foot[1] - 0.022, foot[2] + 0.078, 0.113, 0.086, 0.171, plate);
  }

  function cloak(m, y, z, width, hem, cloth, fold) {
    const neck = [0, y, z];
    const back = [0.04, y - 0.47, z - 0.28];
    const center = hem[1];
    for (const [i, side] of sides.entries()) {
      const shoulder = [side * width, y - 0.13, z + 0.053];
      const flank = [side * (width + 0.106), y - 0.55, z - 0.139];
      const corner = hem[i * 2];
      m.membrane(neck, shoulder, back, cloth);
      m.membrane(shoulder, flank, back, fold);
      m.membrane(back, flank, corner, cloth);
      m.membrane(back, corner, center, fold);
    }
  }

  // Sección de diamante para que el arma tenga filo y volumen en los giros de perfil.
  function blade(m, heel, tip, [dx, dy], depth, flat, edge) {
    const left = [heel[0] - dx, heel[1] - dy, heel[2]];
    const right = [heel[0] + dx, heel[1] + dy, heel[2]];
    for (const side of sides) {
      const ridge = [heel[0], heel[1], heel[2] + side * depth];
      m.membrane(ridge, left, tip, flat);
      m.membrane(ridge, tip, right, edge);
      m.membrane(ridge, right, left, flat);
    }
  }

  sculptures.halaster = (m, { trail, spike, metal, glow }) => {
    const ink = '#33303d';
    const satin = '#50465b';
    const hair = '#d3d1bc';
    const skin = '#bc8972';
    const copper = metal('#b79762');
    const arcane = glow('#57ccb9', 0.66);
    const hem = [
      [-0.69, 0.34, -0.27],
      [0.1, 0.24, -0.55],
      [0.48, 0.37, -0.41],
    ];
    cloak(m, 1.69, -0.158, 0.336, hem, ink, satin);
    m.form(
      0,
      0.24,
      0.026,
      [
        [0, 0.344, 0.236],
        [0.32, 0.337, 0.21],
        [0.94, 0.224, 0.171],
        [1.31, 0.312, 0.184],
        [1.4, 0.255, 0.154],
      ],
      ink,
      10,
    );
    m.rod([-0.037, 1.45, 0.205], [0.168, 0.28, 0.231], 0.051, 0.036, satin, 7);
    m.oval(0.027, 1.102, 0.211, 0.16, 0.053, 0.047, '#887559');
    face(m, [0, 1.858, 0.088], skin, '#9a6e67');
    m.oval(0, 2.017, 0.02, 0.189, 0.137, 0.175, '#aaa9a8');
    m.oval(0, 1.732, 0.163, 0.174, 0.151, 0.135, hair);
    for (const side of sides) {
      m.oval(side * 0.069, 1.882, 0.246, 0.072, 0.029, 0.027, hair);
      spike(m, [side * 0.119, 1.971, 0.004], [side * 0.306, 2.039, -0.115], 0.096, hair);
      spike(m, [side * 0.123, 1.896, 0.022], [side * 0.273, 1.857, -0.118], 0.089, '#a9adb0');
      spike(m, [side * 0.092, 1.741, 0.231], [side * 0.169, 1.528 + side * 0.072, 0.278], 0.082, hair);
    }
    spike(m, [0.043, 1.653, 0.19], [-0.065, 1.397, 0.252], 0.119, '#bab8ae');
    arm(m, trail, [-0.254, 1.52, 0], [-0.417, 1.18, 0.012], [-0.554, 1.323, 0.225], ink, satin, skin);
    arm(m, trail, [0.256, 1.53, 0.011], [0.433, 1.355, 0.076], [0.61, 1.525, 0.265], ink, satin, skin);
    // Ojos bordados en el frente y sobre los pliegues de la espalda.
    for (const [x, y, z] of [
      [-0.18, 0.56, 0.225],
      [0.195, 0.72, 0.186],
      [-0.095, 0.915, 0.204],
      [-0.296, 0.6, -0.435],
      [0.253, 0.48, -0.51],
      [0.014, 1.19, -0.446],
    ]) {
      m.oval(x, y, z, 0.077, 0.052, 0.028, copper);
      m.oval(x, y, z + Math.sign(z) * 0.026, 0.033, 0.043, 0.02, arcane);
    }
    const crown = [0.597, 2.138, 0.247];
    m.rod([0.643, 0.227, 0.303], crown, 0.046, 0.04, '#927054', 8);
    m.oval(...crown, 0.126, 0.098, 0.11, copper);
    m.oval(0.595, 2.293, 0.243, 0.118, 0.143, 0.108, arcane);
    m.oval(0.595, 2.358, 0.265, 0.063, 0.094, 0.061, glow('#b7ffe1', 0.82));
    for (const side of sides) spike(m, crown, [0.597 + side * 0.16, 2.348, 0.215], 0.057, copper);
  };

  sculptures['drow-matron-mother'] = (m, { trail, spike, metal, glow }) => {
    const skin = '#49435b';
    const silk = '#743c68';
    const velvet = '#45203e';
    const silver = metal('#c3b6ca');
    const garnet = metal('#a84b65');
    const white = '#ece0de';
    m.form(
      0,
      0.22,
      -0.03,
      [
        [0, 0.511, 0.372],
        [0.19, 0.493, 0.342],
        [0.55, 0.377, 0.263],
        [0.88, 0.227, 0.167],
        [1.09, 0.19, 0.152],
      ],
      velvet,
      12,
    );
    torso(m, 1.03, -0.018, 0.254, silk);
    m.oval(0, 1.177, 0.081, 0.228, 0.061, 0.136, garnet);
    face(m, [0, 1.875, 0.087], skin, '#323042');
    m.oval(0, 2.028, 0.013, 0.194, 0.135, 0.166, white);
    m.oval(0, 1.9, -0.112, 0.143, 0.258, 0.101, '#d4c8db');
    m.oval(0, 2.14, -0.022, 0.112, 0.132, 0.109, white);
    for (const side of sides) {
      spike(m, [side * 0.13, 1.868, 0.047], [side * 0.285, 1.985, -0.022], 0.061, skin);
      spike(m, [side * 0.139, 2.0, 0.085], [side * 0.252, 1.577, -0.032], 0.081, white);
      spike(m, [side * 0.186, 1.566, 0.068], [side * 0.411, 1.804, -0.085], 0.096, silver);
      m.oval(side * 0.069, 1.894, 0.254, 0.03, 0.028, 0.02, glow('#ee6d85', 0.66));
      m.rod([side * 0.159, 1.165, 0.105], [side * 0.391, 0.267, 0.219], 0.033, 0.034, silk);
    }
    // La araña del vestido se lee desde ambos lados.
    for (const side of sides) {
      const z = side * 0.324 - 0.024;
      m.oval(0, 0.602, z, 0.089, 0.112, 0.041, silver);
      m.oval(0, 0.723, z, 0.062, 0.061, 0.033, garnet);
      for (const leg of sides) {
        for (const y of [0.56, 0.65, 0.74])
          trail(
            m,
            [
              [0, y, z],
              [leg * 0.161, y + 0.058, z],
              [leg * 0.244, y - 0.088, z - side * 0.012],
            ],
            [0.026, 0.027, 0.009],
            silver,
          );
      }
    }
    arm(m, trail, [-0.243, 1.551, -0.025], [-0.445, 1.455, 0.075], [-0.481, 1.749, 0.184], silk, silver, skin);
    arm(m, trail, [0.245, 1.55, -0.026], [0.374, 1.19, 0], [0.347, 1.21, 0.227], silk, garnet, skin);
    const lash = [-0.663, 1.886, 0.297];
    m.rod([-0.389, 1.652, 0.132], lash, 0.045, 0.063, garnet, 7);
    for (const [x, y, z] of [
      [-0.7, 2.046, -0.323],
      [-0.938, 1.799, 0.035],
      [-0.851, 1.511, 0.329],
    ]) {
      const head = [x, y, z + 0.141];
      trail(
        m,
        [lash, [x * 0.93, y + 0.23, z * 0.73], [x, y + 0.115, z - 0.045], head],
        [0.052, 0.046, 0.035, 0.036],
        '#7b8961',
      );
      m.oval(...head, 0.068, 0.053, 0.09, '#a6aa75');
      m.oval(x - 0.032, y + 0.018, z + 0.194, 0.02, 0.019, 0.018, '#f3c171');
    }
  };

  sculptures['lord-of-blades'] = (m, { trail, spike, eyes, metal, glow }) => {
    const joint = '#343e4a';
    const plate = metal('#4c6374');
    const steel = metal('#a5b8bc');
    const copper = metal('#ac6847');
    const hot = glow('#ff9a61', 0.73);
    torso(m, 1.02, -0.061, 0.396, plate);
    m.oval(0, 1.436, 0.143, 0.318, 0.18, 0.113, plate);
    m.oval(0, 1.36, 0.245, 0.093, 0.112, 0.056, copper);
    m.oval(0, 1.369, 0.296, 0.052, 0.063, 0.024, hot);
    m.oval(0, 1.823, 0.064, 0.177, 0.223, 0.158, joint);
    m.form(
      0,
      1.653,
      0.096,
      [
        [0, 0.104, 0.094],
        [0.217, 0.191, 0.154],
        [0.333, 0.164, 0.14],
        [0.4, 0.081, 0.093],
      ],
      plate,
      6,
    );
    m.oval(0, 1.838, 0.232, 0.145, 0.045, 0.04, joint);
    eyes(m, 0, 1.845, 0.266, 0.074, 0.036, hot);
    for (const side of sides) {
      const knee = [side * 0.267, 0.647, 0.074 + side * 0.17];
      const shoulder = [side * 0.377, 1.517, -0.048];
      const fist = [side * 0.567, 1.178 + side * 0.16, 0.336];
      boot(m, trail, [side * 0.168, 1.072, -0.061], knee, [side * 0.316, 0.274, side * 0.19], joint, plate);
      arm(m, trail, shoulder, [side * 0.544, 1.306, -0.029], fist, plate, copper, joint);
      m.oval(...shoulder, 0.216, 0.166, 0.192, plate);
      spike(m, [side * 0.451, 1.58, 0.083], [side * 0.716, 1.948, 0.089], 0.125, steel);
      spike(m, [side * 0.323, 1.61, -0.134], [side * 0.438, 2.214, -0.341], 0.115, steel);
      spike(m, [side * 0.11, 1.94, 0.068], [side * 0.206, 2.181, -0.05], 0.076, copper);
      spike(m, knee, [side * 0.334, 0.785, knee[2] + 0.256], 0.119, steel);
      spike(m, [side * 0.54, 1.352, 0.009], [side * 0.798, 1.253, -0.151], 0.103, steel);
      spike(m, [side * 0.184, 1.033, 0.043], [side * 0.341, 0.945, 0.149], 0.084, copper);
      m.rod([side * 0.115, 1.39, 0.24], [side * 0.285, 1.51, 0.178], 0.047, 0.034, copper, 6);
      blade(
        m,
        [side * 0.241, 1.214, -0.275],
        [side * 0.882, 2.267 - side * 0.09, -0.589],
        [0.134, -side * 0.039],
        0.097,
        steel,
        plate,
      );
    }
    m.rod([0.317, 0.875, 0.278], [0.931, 2.071, 0.39], 0.042, 0.045, copper, 8);
    const socket = [0.92, 2.053, 0.386];
    blade(m, socket, [1.085, 2.484, 0.462], [0.092, -0.042], 0.048, plate, steel);
    for (const side of sides) {
      spike(m, socket, [0.92 + side * 0.247, 2.258 - side * 0.09, 0.433], 0.074, steel);
      spike(m, [0.504, 1.225, 0.316], [0.504 + side * 0.266, 0.981 + side * 0.09, 0.265], 0.062, steel);
    }
  };

  sculptures.hlam = (m, { trail, spike }) => {
    const hemp = '#ae9975';
    const fold = '#7a654e';
    const wraps = '#d3c095';
    const skin = '#ae7f59';
    m.form(
      0,
      0.57,
      -0.021,
      [
        [0, 0.266, 0.192],
        [0.228, 0.301, 0.204],
        [0.488, 0.21, 0.149],
        [0.791, 0.268, 0.179],
        [0.928, 0.229, 0.164],
      ],
      hemp,
      10,
    );
    m.oval(0, 0.986, 0.108, 0.236, 0.068, 0.107, fold);
    face(m, [0.043, 1.684, 0.139], skin, '#8f634b');
    m.oval(0.04, 1.711, 0.043, 0.165, 0.117, 0.104, '#a29b8b');
    m.oval(0.045, 1.555, 0.258, 0.096, 0.09, 0.073, '#c9c8b3');
    for (const side of sides) {
      const knee = [side * 0.168, 0.558, side * 0.121 + 0.063];
      boot(m, trail, [side * 0.124, 0.895, -0.034], knee, [side * 0.203, 0.25, side * 0.148], fold, wraps);
      m.oval(side * 0.203, 0.225, side * 0.148 + 0.139, 0.115, 0.053, 0.116, '#725347');
      m.oval(0.043 + side * 0.074, 1.713, 0.276, 0.047, 0.022, 0.025, wraps);
    }
    m.rod([-0.199, 1.439, 0.122], [0.143, 0.99, 0.215], 0.062, 0.04, wraps);
    arm(m, trail, [-0.214, 1.4, 0], [-0.333, 1.119, 0.117], [-0.515, 1.182, 0.276], hemp, fold, skin);
    arm(m, trail, [0.223, 1.396, 0.025], [0.331, 1.127, 0.126], [0.359, 1.274, 0.337], hemp, fold, skin);
    spike(m, [0.354, 1.295, 0.338], [0.356, 1.451, 0.382], 0.074, skin);
    const staff = [
      [-0.649, 0.21, 0.394],
      [-0.515, 1.182, 0.276],
      [-0.406, 1.786, 0.211],
      [-0.438, 1.932, 0.157],
    ];
    trail(m, staff, [0.045, 0.049, 0.055, 0.034], '#906043');
    m.rod([-0.535, 1.033, 0.293], [-0.499, 1.278, 0.266], 0.059, 0.06, '#bcb093');
    m.oval(-0.406, 1.781, 0.211, 0.063, 0.063, 0.061, '#b58655');
  };

  sculptures.zegana = (m, { trail, spike, metal }) => {
    const skin = '#61b6b1';
    const gill = '#326b7a';
    const teal = '#287a79';
    const fin = '#8ac9bc';
    const coral = '#e68f79';
    const shell = metal('#efca94');
    torso(m, 1.038, 0, 0.249, teal);
    face(m, [0, 1.878, 0.084], skin, gill);
    m.oval(0, 1.938, -0.058, 0.181, 0.217, 0.154, teal);
    arm(m, trail, [-0.241, 1.568, 0.001], [-0.42, 1.202, -0.008], [-0.623, 1.324, 0.233], skin, coral, skin);
    arm(m, trail, [0.241, 1.568, 0.001], [0.405, 1.374, 0.02], [0.54, 1.496, 0.223], skin, coral, skin);
    for (const side of sides) {
      const root = [side * 0.102, 1.942, 0.015];
      const rim = [
        [side * 0.235, 2.331, -0.1],
        [side * 0.414, 2.226, -0.189],
        [side * 0.446, 2.035, -0.125],
        [side * 0.327, 1.836, -0.113],
      ];
      for (let i = 1; i < rim.length; i++) {
        m.membrane(root, rim[i - 1], rim[i], i === 2 ? fin : teal);
        m.rod(root, rim[i - 1], 0.038, 0.013, skin, 6);
      }
      const shoulder = [side * 0.226, 1.586, -0.06];
      m.membrane(shoulder, [side * 0.429, 1.814, -0.218], [side * 0.325, 1.28, -0.294], fin);
      m.rod(shoulder, [side * 0.429, 1.814, -0.218], 0.061, 0.016, teal, 7);
      m.oval(side * 0.148, 1.613, 0.13, 0.085, 0.065, 0.069, coral);
      m.oval(side * 0.184, 1.853, 0.096, 0.06, 0.075, 0.049, shell);
      m.rod([side * 0.15, 1.854, 0.159], [side * 0.091, 1.803, 0.228], 0.024, 0.017, gill, 6);
      const knee = [side * 0.185, 0.627, side * 0.116];
      boot(m, trail, [side * 0.117, 1.052, 0], knee, [side * 0.193, 0.25, side * 0.125], teal, skin);
      m.membrane([side * 0.158, 1.183, -0.129], [side * 0.363, 0.676, -0.28], [side * 0.225, 0.415, -0.371], teal);
      spike(m, [side * 0.211, 1.158, 0.059], [side * 0.329, 1.398, 0.028], 0.066, coral);
    }
    m.oval(0, 1.553, 0.191, 0.102, 0.084, 0.058, shell);
    m.rod([0.59, 0.221, 0.278], [0.508, 2.128, 0.195], 0.036, 0.04, gill, 8);
    const fork = [0.507, 2.102, 0.19];
    m.oval(...fork, 0.092, 0.072, 0.064, coral);
    spike(m, fork, [0.496, 2.594, 0.174], 0.053, shell);
    for (const side of sides)
      trail(
        m,
        [
          fork,
          [0.507 + side * 0.184, 2.227, 0.183 + side * 0.067],
          [0.496 + side * 0.225, 2.469, 0.172 + side * 0.078],
        ],
        [0.062, 0.044, 0.004],
        shell,
      );
  };

  sculptures['githzerai-anarch'] = (m, { trail, spike, stand }) => {
    const saffron = '#d79a37';
    const rust = '#9b5627';
    const silk = '#edd080';
    const skin = '#afa873';
    const braid = '#b9b6a5';
    stand(m, 0.925, 0, -0.109);
    torso(m, 1.024, -0.011, 0.255, saffron);
    m.oval(0, 1.046, -0.066, 0.273, 0.176, 0.233, rust);
    face(m, [0, 1.826, 0.056], skin, '#81794e');
    m.oval(0, 1.665, 0.196, 0.128, 0.081, 0.087, braid);
    for (const side of sides) {
      spike(m, [side * 0.13, 1.823, 0.052], [side * 0.308, 1.941, -0.061], 0.071, skin);
      m.rod([side * 0.045, 1.839, 0.232], [side * 0.117, 1.849, 0.225], 0.021, 0.021, '#676143', 6);
      const knee = [side * 0.385, 1.005 + side * 0.037, 0.082];
      const foot = [-side * 0.203, 0.805 + side * 0.037, 0.24 + side * 0.09];
      trail(m, [[side * 0.127, 1.078, -0.068], knee, foot], [0.148, 0.154, 0.085], saffron);
      m.oval(...knee, 0.157, 0.132, 0.142, rust);
      m.oval(...foot, 0.148, 0.079, 0.095, silk);
      arm(
        m,
        trail,
        [side * 0.24, 1.535, -0.035],
        [side * 0.394, 1.263, 0.065],
        [side * 0.102, 1.272 + side * 0.034, 0.319],
        rust,
        silk,
        skin,
      );
    }
    for (const [x, y, z, r] of [
      [0, 1.606, 0.252, 0.081],
      [0.027, 1.508, 0.281, 0.066],
      [0.017, 1.422, 0.326, 0.053],
      [-0.017, 1.34, 0.338, 0.046],
    ])
      m.oval(x, y, z, r, 0.074, r, braid);
    m.rod([-0.019, 1.349, 0.337], [-0.027, 1.291, 0.372], 0.047, 0.041, '#ab6638', 7);
    m.membrane([0.146, 1.206, -0.093], [0.47, 0.943, -0.308], [0.597, 0.577, -0.232], saffron);
    m.membrane([0.146, 1.206, -0.093], [0.318, 0.668, -0.296], [0.597, 0.577, -0.232], silk);
  };

  sculptures.jarlaxle = (m, { trail, spike, metal }) => {
    const skin = '#666080';
    const blue = '#343e67';
    const purple = '#964d85';
    const silk = '#bd7197';
    const gold = metal('#dcb37a');
    cloak(
      m,
      1.715,
      -0.132,
      0.258,
      [
        [-0.443, 0.748, -0.432],
        [-0.055, 0.609, -0.648],
        [0.711, 0.974, -0.526],
      ],
      purple,
      silk,
    );
    torso(m, 0.988, 0, 0.262, blue);
    face(m, [0, 1.829, 0.077], skin, '#494461');
    m.rod([-0.127, 1.91, 0.224], [0.132, 1.839, 0.21], 0.026, 0.025, '#292638', 7);
    m.oval(-0.071, 1.873, 0.255, 0.069, 0.057, 0.026, '#272739');
    m.oval(0.069, 1.881, 0.252, 0.03, 0.028, 0.019, '#df8f9e');
    for (const side of sides) {
      spike(m, [side * 0.132, 1.795, 0.074], [side * 0.308, 1.896, -0.064], 0.071, skin);
      m.oval(side * 0.219, 1.799, 0.031, 0.041, 0.049, 0.039, gold);
      boot(
        m,
        trail,
        [side * 0.147, 1.013, 0],
        [side * 0.23, 0.584, side * 0.213 + 0.025],
        [side * 0.31, 0.25, side * 0.25],
        blue,
        '#52435e',
      );
    }
    m.oval(0, 1.995, 0.057, 0.411, 0.057, 0.335, gold);
    m.oval(-0.037, 2.026, 0.057, 0.402, 0.054, 0.329, blue);
    m.oval(-0.049, 2.093, -0.012, 0.233, 0.151, 0.21, blue);
    m.oval(-0.038, 2.096, 0.059, 0.221, 0.055, 0.198, purple);
    const plume = [
      [-0.178, 2.09, -0.063],
      [-0.391, 2.34, -0.093],
      [-0.526, 2.535, -0.231],
      [-0.641, 2.602, -0.467],
    ];
    trail(m, plume, [0.043, 0.06, 0.047, 0.006], '#d3a462');
    for (const side of sides) {
      m.membrane(plume[0], [-0.247, 2.476, -0.109 + side * 0.103], plume[2], '#e8bf6b');
      m.membrane(plume[2], [-0.384, 2.607, -0.325 + side * 0.095], plume[3], '#f1d88b');
      m.membrane(plume[0], [-0.571, 2.34, -0.196 + side * 0.072], plume[3], '#cb9462');
    }
    m.rod([-0.21, 1.487, 0.17], [0.208, 1.186, 0.172], 0.053, 0.042, gold);
    m.oval(0, 1.089, 0.138, 0.236, 0.059, 0.103, purple);
    arm(m, trail, [-0.243, 1.515, 0], [-0.437, 1.219, -0.136], [-0.473, 1.191, -0.268], blue, gold, skin);
    arm(m, trail, [0.243, 1.515, 0], [0.441, 1.261, 0.129], [0.585, 1.362, 0.383], purple, gold, skin);
    m.rod([0.49, 1.267, 0.275], [0.687, 1.48, 0.501], 0.036, 0.04, blue, 7);
    m.oval(0.679, 1.48, 0.483, 0.098, 0.087, 0.08, gold);
    spike(m, [0.688, 1.487, 0.498], [1.064, 1.917, 0.96], 0.036, metal('#d7dce3'));
  };
  sculptures['oracle-of-strixhaven'] = (m, { trail, stand, metal, glow }) => {
    const indigo = '#394674';
    const lilac = '#8584bd';
    const moon = metal('#c5c6ea');
    const skin = '#936754';
    const hair = '#302a45';
    stand(m, 0.641, 0.011, -0.102);
    m.form(
      0,
      0.611,
      -0.079,
      [
        [0, 0.302, 0.218, 0.117, -0.135],
        [0.18, 0.4, 0.266, 0.058, -0.101],
        [0.54, 0.304, 0.212],
        [0.74, 0.211, 0.15],
        [1.086, 0.275, 0.176],
        [1.174, 0.224, 0.162],
      ],
      indigo,
      10,
    );
    face(m, [0, 1.979, 0.062], skin, '#6b4a49');
    m.oval(0, 2.117, 0.014, 0.17, 0.123, 0.165, hair);
    m.oval(0, 2.132, -0.161, 0.123, 0.151, 0.103, hair);
    m.oval(0, 2.067, 0.167, 0.078, 0.031, 0.035, moon);
    m.oval(0, 1.464, 0.079, 0.228, 0.057, 0.107, moon);
    for (const side of sides) {
      const collar = [side * 0.057, 1.806, 0.112];
      const peak = [side * 0.352, 1.908, -0.09];
      const tip = [side * 0.251, 1.454, -0.054];
      m.membrane(collar, peak, tip, lilac);
      m.membrane([side * 0.071, 1.781, -0.208], tip, peak, indigo);
      m.rod(collar, peak, 0.032, 0.02, moon, 7);
      m.membrane(
        [side * 0.102, 1.487, 0.074],
        [side * 0.453, 0.767, -0.315],
        [side * 0.27, 0.543 + side * 0.104, -0.311],
        lilac,
      );
      m.rod([side * 0.071, 1.483, 0.11], [side * 0.144, 0.844, 0.166], 0.033, 0.042, lilac, 7);
      const fist = [side * 0.536, 1.572 + side * 0.174, 0.308];
      arm(m, trail, [side * 0.23, 1.674, -0.014], [side * 0.369, 1.393 + side * 0.104, 0.088], fist, lilac, moon, skin);
    }
    // Tres focos de Paradoja a distinta altura y profundidad.
    const flare = glow('#a89deb', 0.65);
    const light = glow('#edcefa', 0.8);
    for (const [x, y, z, r] of [
      [-0.703, 1.544, 0.44, 0.138],
      [0.673, 1.891, 0.42, 0.124],
      [0.276, 2.37, -0.217, 0.136],
    ]) {
      m.oval(x, y, z, r * 0.48, r * 0.65, r * 0.52, light);
      const corners = [
        [x, y + r, z],
        [x + r, y, z + r * 0.36],
        [x, y - r, z],
        [x - r, y, z - r * 0.36],
      ];
      for (let i = 0; i < corners.length; i++)
        m.rod(corners[i], corners[(i + 1) % corners.length], 0.022, 0.026, flare, 6);
    }
  };

  function alyxian(m, kit, armor, cloth, lining, mail, hips) {
    const { trail, metal } = kit;
    const skin = '#bd8469';
    const hair = '#584039';
    const bronze = metal('#bf9969');
    torso(m, 0.995, -0.035, 0.316, armor);
    m.oval(0, 1.39, 0.102, 0.261, 0.18, 0.135, armor);
    m.oval(0, 1.406, 0.228, 0.094, 0.081, 0.031, bronze);
    m.oval(0, 1.078, 0.113, 0.253, 0.064, 0.111, mail);
    face(m, [0, 1.867, 0.089], skin, '#875d4f');
    m.oval(0, 2.014, 0.019, 0.18, 0.108, 0.147, hair);
    m.oval(0, 1.87, -0.054, 0.165, 0.178, 0.098, hair);
    m.oval(0, 1.732, 0.221, 0.099, 0.067, 0.062, hair);
    cloak(m, 1.699, -0.153, 0.293, hips, cloth, lining);
    for (const side of sides) {
      m.oval(side * 0.218, 1.55, 0.08, 0.105, 0.079, 0.093, bronze);
      m.oval(side * 0.066, 1.879, 0.253, 0.036, 0.018, 0.026, '#77504a');
      const knee = [side * 0.232, 0.627, 0.051 + side * 0.187];
      boot(m, trail, [side * 0.139, 1.018, -0.049], knee, [side * 0.269, 0.245, side * 0.201], mail, armor);
      m.oval(knee[0], knee[1], knee[2] + 0.072, 0.101, 0.083, 0.083, bronze);
      m.membrane(
        [side * 0.108, 1.116, 0.156],
        [side * 0.281, 1.078, 0.065],
        [side * 0.221, 0.674 + side * 0.068, 0.221 + side * 0.127],
        cloth,
      );
    }
    return { bronze, skin };
  }

  sculptures['alyxian-absolved'] = (m, kit) => {
    const { trail, metal, glow, spike } = kit;
    const pearl = metal('#b3c8c3');
    const cloth = '#537f94';
    const { bronze, skin } = alyxian(m, kit, pearl, cloth, '#92bcc4', '#506579', [
      [-0.473, 0.523, -0.42],
      [0.031, 0.351, -0.479],
      [0.563, 0.424, -0.329],
    ]);
    arm(m, trail, [0.27, 1.501, 0], [0.429, 1.269, 0.065], [0.572, 1.463, 0.273], pearl, bronze, skin);
    arm(m, trail, [-0.265, 1.502, 0.006], [-0.415, 1.193, 0.053], [-0.423, 1.13, 0.305], cloth, bronze, skin);
    m.rod([0.627, 0.208, 0.348], [0.549, 2.244, 0.226], 0.043, 0.04, '#947456', 8);
    const socket = [0.552, 2.179, 0.23];
    m.oval(...socket, 0.097, 0.092, 0.086, bronze);
    blade(m, socket, [0.529, 2.614, 0.206], [0.092, 0], 0.053, glow('#c0e8db', 0.58), glow('#f3de9e', 0.82));
    for (const side of sides) spike(m, socket, [0.542 + side * 0.147, 2.365, 0.209], 0.049, bronze);
  };

  sculptures['alyxian-dispossessed'] = (m, kit) => {
    const { trail, metal, glow, spike } = kit;
    const tarnish = metal('#696e70');
    const cloth = '#9a3a50';
    const { bronze, skin } = alyxian(m, kit, tarnish, cloth, '#b75960', '#4c4048', [
      [-0.732, 0.56, -0.478],
      [-0.19, 0.283, -0.517],
      [0.313, 0.769, -0.374],
    ]);
    arm(m, trail, [0.273, 1.502, 0.005], [0.403, 1.194, 0.046], [0.535, 1.246, 0.355], tarnish, bronze, skin);
    arm(m, trail, [-0.268, 1.502, 0.01], [-0.443, 1.322, -0.075], [-0.53, 1.426, 0.199], cloth, bronze, skin);
    const socket = [0.839, 1.57, 0.574];
    m.rod([-0.481, 0.178, -0.376], socket, 0.043, 0.048, '#836348', 8);
    blade(m, socket, [1.136, 1.896, 0.807], [0.071, -0.066], 0.048, bronze, metal('#c6c1ac'));
    const dagger = [-0.593, 1.504, 0.274];
    m.rod([-0.462, 1.339, 0.114], dagger, 0.038, 0.044, bronze, 7);
    blade(m, dagger, [-0.78, 1.755, 0.485], [0.063, 0.049], 0.034, metal('#8f7379'), metal('#c8a6a6'));
    const shard = glow('#ed6676', 0.64);
    spike(m, [-0.099, 1.272, 0.19], [-0.203, 1.581, 0.207], 0.09, shard);
    spike(m, [0.069, 0.807, -0.437], [-0.104, 1.214, -0.513], 0.062, shard);
    spike(m, [-0.287, 0.455, -0.518], [-0.44, 0.881, -0.546], 0.078, '#c85063');
  };

  sculptures['githyanki-supreme-commander'] = (m, { trail, spike, stand, metal }) => {
    const gold = metal('#b88b41');
    const edge = metal('#ebbe64');
    const iron = metal('#393940');
    const silver = metal('#d3e0df');
    const olive = '#c1ae6e';
    stand(m, 1.2, 0.008, -0.1);
    torso(m, 1.145, -0.027, 0.317, iron);
    m.oval(0, 1.608, 0.132, 0.276, 0.172, 0.113, gold);
    m.oval(0, 1.285, 0.121, 0.252, 0.082, 0.145, gold);
    face(m, [0, 2.006, 0.071], olive, '#9b8651');
    m.oval(0, 2.135, 0.021, 0.177, 0.13, 0.164, iron);
    m.oval(0, 2.108, 0.156, 0.167, 0.044, 0.062, edge);
    m.oval(0, 2.116, 0.223, 0.051, 0.055, 0.031, '#bb5d51');
    for (const side of sides) {
      spike(m, [side * 0.115, 2.092, -0.002], [side * 0.207, 2.358, -0.063], 0.078, gold);
      spike(m, [side * 0.142, 2.006, 0.049], [side * 0.306, 2.138, -0.139], 0.062, olive);
      const knee = [side * 0.246, 0.926 - side * 0.113, 0.079 - side * 0.126];
      boot(
        m,
        trail,
        [side * 0.151, 1.232, -0.051],
        knee,
        [side * 0.246, 0.621 - side * 0.113, -0.132 - side * 0.132],
        iron,
        gold,
      );
      m.oval(knee[0], knee[1], knee[2] + 0.059, 0.108, 0.109, 0.088, edge);
      const shoulder = [side * 0.301, 1.69, -0.011];
      const peak = [side * 0.532, 1.962, -0.116];
      m.oval(...shoulder, 0.177, 0.135, 0.161, gold);
      spike(m, shoulder, peak, 0.137, gold);
      m.rod(peak, [side * 0.271, 1.712, 0.146], 0.023, 0.05, edge, 7);
      m.rod([side * 0.057, 1.457, 0.226], [side * 0.203, 1.537, 0.239], 0.034, 0.046, edge, 7);
      const flag = [side * 0.331, 0.653 + side * 0.105, -0.378];
      m.membrane([side * 0.191, 1.31, -0.123], [side * 0.072, 0.805, -0.295], flag, iron);
      m.rod([side * 0.19, 1.236, -0.139], flag, 0.032, 0.02, gold, 7);
    }
    arm(m, trail, [-0.297, 1.673, -0.011], [-0.428, 1.394, 0.034], [-0.129, 1.272, 0.395], iron, gold, iron);
    arm(m, trail, [0.299, 1.68, -0.005], [0.452, 1.459, 0.055], [0.268, 1.492, 0.508], gold, edge, iron);
    const heel = [0.416, 1.58, 0.548];
    m.rod([-0.296, 1.178, 0.346], heel, 0.052, 0.047, iron, 8);
    m.rod([0.304, 1.738, 0.555], [0.488, 1.395, 0.577], 0.065, 0.059, edge, 8);
    blade(m, heel, [1.154, 2.249, 0.742], [0.086, -0.155], 0.066, metal('#8aadb6'), silver);
  };

  sculptures.warlord = (m, { trail, metal }) => {
    const plate = metal('#626e8c');
    const edge = metal('#aab1bd');
    const dark = '#3b4158';
    const red = '#9c3541';
    const skin = '#b67e66';
    const hair = '#655b61';
    cloak(
      m,
      1.733,
      -0.165,
      0.375,
      [
        [-0.585, 0.346, -0.44],
        [-0.013, 0.256, -0.542],
        [0.512, 0.552, -0.409],
      ],
      red,
      '#ba4e53',
    );
    torso(m, 0.991, -0.032, 0.343, plate);
    m.oval(0, 1.433, 0.129, 0.307, 0.172, 0.139, plate);
    m.oval(0, 1.123, 0.158, 0.266, 0.063, 0.1, dark);
    m.oval(0, 1.123, 0.252, 0.079, 0.068, 0.036, edge);
    face(m, [0, 1.863, 0.096], skin, '#8d5d54');
    m.oval(0.023, 2.031, 0.019, 0.171, 0.098, 0.157, hair);
    m.oval(-0.007, 1.884, -0.039, 0.163, 0.163, 0.113, hair);
    m.oval(0, 1.729, 0.224, 0.096, 0.084, 0.076, hair);
    m.rod([0.099, 1.932, 0.245], [0.054, 1.803, 0.282], 0.021, 0.024, '#e4a592', 6);
    for (const side of sides) {
      const knee = [side * 0.216, 0.633, 0.021 + side * 0.154];
      boot(m, trail, [side * 0.159, 1.037, -0.06], knee, [side * 0.271, 0.252, side * 0.22], dark, plate);
      m.oval(knee[0], knee[1], knee[2] + 0.067, 0.131, 0.104, 0.089, edge);
      m.oval(side * 0.338, 1.553, 0.004, 0.208, 0.147, 0.177, plate);
      m.oval(side * 0.351, 1.602, 0.07, 0.178, 0.076, 0.145, edge);
      m.oval(side * 0.187, 1.551, 0.159, 0.079, 0.068, 0.054, metal('#ceb47f'));
    }
    arm(m, trail, [-0.314, 1.512, -0.003], [-0.518, 1.253, 0.055], [-0.564, 1.134, 0.271], plate, edge, dark);
    arm(m, trail, [0.318, 1.511, -0.018], [0.488, 1.268, 0.052], [0.574, 1.116, 0.339], plate, edge, dark);
    const guard = [0.647, 1.019, 0.425];
    m.rod([0.509, 1.221, 0.234], guard, 0.049, 0.046, '#6c535a', 8);
    m.rod([0.476, 0.985, 0.466], [0.817, 1.063, 0.394], 0.062, 0.047, metal('#b69764'), 8);
    blade(m, guard, [1.047, 0.275, 0.968], [0.073, 0.035], 0.045, edge, metal('#e0d7d3'));
  };

  sculptures.rezmir = (m, { trail, spike, eyes, metal, glow }) => {
    const ink = '#302c3b';
    const cloakColor = '#574451';
    const scale = '#485c5e';
    const crest = '#78928f';
    const garnet = '#984e62';
    cloak(
      m,
      1.73,
      -0.144,
      0.309,
      [
        [-0.615, 0.32, -0.352],
        [0.027, 0.263, -0.568],
        [0.533, 0.468, -0.381],
      ],
      ink,
      cloakColor,
    );
    m.rod([-0.257, 1.551, -0.182], [-0.61, 0.322, -0.351], 0.035, 0.023, cloakColor, 7);
    torso(m, 0.99, -0.028, 0.31, scale);
    m.oval(0, 1.127, 0.122, 0.268, 0.064, 0.114, garnet);
    m.rod([-0.206, 1.473, 0.162], [0.198, 1.262, 0.182], 0.052, 0.048, cloakColor, 7);
    m.form(
      0,
      1.593,
      0.013,
      [
        [0, 0.163, 0.128],
        [0.144, 0.229, 0.213],
        [0.379, 0.238, 0.208],
        [0.462, 0.151, 0.192],
        [0.551, 0.044, 0.139, 0, -0.103],
      ],
      ink,
      10,
    );
    m.oval(0, 1.866, 0.183, 0.193, 0.166, 0.144, scale);
    m.oval(0, 1.795, 0.346, 0.131, 0.088, 0.18, crest);
    m.oval(0, 1.719, 0.339, 0.108, 0.052, 0.141, scale);
    m.oval(0, 1.753, 0.428, 0.105, 0.018, 0.082, ink);
    eyes(m, 0, 1.889, 0.303, 0.111, 0.041, glow('#acda87', 0.7));
    for (const side of sides) {
      trail(
        m,
        [
          [side * 0.167, 1.919, 0.137],
          [side * 0.273, 1.939, 0.252],
          [side * 0.274, 2.048, 0.426],
        ],
        [0.079, 0.059, 0.005],
        crest,
      );
      spike(m, [side * 0.14, 1.781, 0.155], [side * 0.258, 1.701, 0.281], 0.059, scale);
      const knee = [side * 0.206, 0.625, side * 0.098];
      boot(m, trail, [side * 0.144, 1.003, -0.017], knee, [side * 0.241, 0.252, side * 0.13], ink, scale);
      spike(m, [side * 0.253, 0.248, 0.14 + side * 0.13], [side * 0.251, 0.217, 0.255 + side * 0.13], 0.048, crest);
    }
    arm(m, trail, [-0.302, 1.51, 0.012], [-0.492, 1.211, 0.047], [-0.514, 1.364, 0.302], ink, garnet, scale);
    arm(m, trail, [0.307, 1.513, 0.001], [0.461, 1.283, -0.062], [0.507, 1.152, 0.21], ink, garnet, scale);
    trail(
      m,
      [
        [0.028, 0.936, -0.189],
        [0.235, 0.66, -0.509],
        [0.511, 0.46, -0.606],
        [0.734, 0.557, -0.444],
      ],
      [0.116, 0.088, 0.051, 0.005],
      scale,
    );
    const guard = [-0.627, 1.489, 0.405];
    m.rod([-0.382, 1.232, 0.183], guard, 0.044, 0.046, '#654a58', 8);
    m.rod([-0.734, 1.401, 0.465], [-0.533, 1.598, 0.347], 0.075, 0.055, metal('#9a675f'), 8);
    blade(m, guard, [-0.933, 2.317, 0.571], [0.116, 0.044], 0.071, metal('#55566e'), metal('#8792a2'));
  };

  sculptures['bol-bara'] = (m, { trail, spike, metal, glow }) => {
    const leather = '#85584e';
    const cloth = '#623e53';
    const skin = '#a2a372';
    const hair = '#b3a58f';
    const curse = glow('#af6ec9', 0.72);
    m.form(
      0,
      0.541,
      -0.016,
      [
        [0, 0.328, 0.207],
        [0.362, 0.261, 0.18],
        [0.77, 0.295, 0.185],
        [0.916, 0.19, 0.139],
      ],
      leather,
      10,
    );
    m.oval(0, 0.993, 0.133, 0.249, 0.084, 0.121, cloth);
    m.oval(0, 1.089, 0.23, 0.103, 0.097, 0.044, '#c6a477');
    m.oval(0.017, 1.636, 0.104, 0.193, 0.202, 0.172, skin);
    m.oval(0.032, 1.532, 0.239, 0.128, 0.104, 0.083, '#b1a276');
    m.oval(0.04, 1.604, 0.28, 0.042, 0.057, 0.061, skin);
    m.oval(0.01, 1.742, -0.006, 0.179, 0.122, 0.146, hair);
    m.oval(-0.006, 1.618, -0.035, 0.151, 0.193, 0.101, '#837386');
    for (const side of sides) {
      const ear = [side * 0.389, 1.781 - side * 0.09, -0.032];
      spike(m, [side * 0.123, 1.636, 0.112], ear, 0.099, skin);
      m.rod([side * 0.172, 1.633, 0.166], [ear[0] * 0.88, ear[1] - 0.011, 0.028], 0.048, 0.011, '#9e7268', 6);
      m.oval(0.024 + side * 0.076, 1.657, 0.251, 0.044, 0.032, 0.028, '#3d3544');
      m.oval(0.022 + side * 0.075, 1.658, 0.277, 0.027, 0.022, 0.018, curse);
      boot(
        m,
        trail,
        [side * 0.127, 0.797, -0.042],
        [side * 0.175, 0.533, 0.073 + side * 0.071],
        [side * 0.203, 0.262, side * 0.123],
        cloth,
        '#634b4e',
      );
    }
    arm(m, trail, [-0.219, 1.342, 0.015], [-0.393, 1.222, -0.01], [-0.53, 1.424, 0.232], cloth, leather, skin);
    arm(m, trail, [0.237, 1.342, 0.038], [0.378, 1.09, -0.006], [0.446, 1.034, 0.262], leather, cloth, skin);
    trail(
      m,
      [
        [-0.545, 1.443, 0.242],
        [-0.666, 1.524, 0.367],
        [-0.738, 1.635, 0.477],
        [-0.83, 1.609, 0.607],
      ],
      [0.101, 0.083, 0.063, 0.015],
      curse,
    );
    spike(m, [-0.668, 1.531, 0.376], [-0.803, 1.345, 0.477], 0.065, curse);
    m.oval(-0.696, 1.576, 0.422, 0.069, 0.078, 0.076, glow('#e8a3e9', 0.78));
    // La sombra de Trush se levanta por detrás de la invocadora.
    trail(
      m,
      [
        [0.017, 0.733, -0.169],
        [0.213, 1.017, -0.319],
        [0.384, 1.508, -0.325],
        [0.269, 1.885, -0.379],
      ],
      [0.099, 0.144, 0.148, 0.02],
      '#754884',
    );
    spike(m, [0.372, 1.5, -0.354], [0.551, 1.749, -0.401], 0.098, '#91719e');
    const hilt = [0.498, 0.944, 0.33];
    m.rod([0.396, 1.135, 0.176], hilt, 0.043, 0.041, '#8f6b53', 7);
    blade(m, hilt, [0.644, 0.638, 0.559], [0.068, 0.032], 0.041, metal('#aaa6a4'), metal('#d2c2b2'));
  };
})(globalThis);
