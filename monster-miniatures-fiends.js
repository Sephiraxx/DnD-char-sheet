/* Esculturas de los infernales. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const horns = '#392f39';

  function batWing(m, side, joint, wrist, tips, rib, skin) {
    const mirror = ([x, y, z]) => [side * x, y, z];
    const shoulder = mirror(joint);
    const knuckle = mirror(wrist);
    const fingers = tips.map(mirror);
    m.membrane(shoulder, knuckle, fingers.at(-1), skin);
    m.rod(shoulder, knuckle, 0.055, 0.035, rib, 7);
    for (let i = 1; i < fingers.length; i++) {
      const a = fingers[i - 1];
      const b = fingers[i];
      const scallop = a.map((value, axis) => (value + b[axis]) * 0.35 + knuckle[axis] * 0.3);
      m.membrane(knuckle, a, scallop, skin);
      m.membrane(knuckle, scallop, b, skin);
      m.rod(knuckle, a, 0.028, 0.005, rib, 6);
    }
  }

  sculptures.merregon = (m, { trail, spike, metal, leather }) => {
    const hide = '#8a4538';
    const plate = metal('#4f545b');
    const trim = metal('#788284');
    const blade = metal('#afc1bb');
    m.oval(0, 0.89, -0.07, 0.31, 0.24, 0.21, hide);
    m.form(
      0,
      0.93,
      -0.032,
      [
        [0, 0.26, 0.19],
        [0.18, 0.29, 0.23],
        [0.42, 0.39, 0.25],
        [0.63, 0.37, 0.206],
        [0.69, 0.25, 0.16],
      ],
      plate,
      10,
    );
    m.oval(0, 1.4, 0.108, 0.306, 0.17, 0.164, plate);
    m.rod([-0.28, 1.28, 0.151], [0, 1.2, 0.234], 0.032, 0.025, trim, 6);
    m.rod([0, 1.2, 0.234], [0.28, 1.28, 0.151], 0.025, 0.032, trim, 6);
    m.oval(0, 0.991, 0.155, 0.273, 0.067, 0.092, leather);
    m.oval(0, 0.99, 0.25, 0.085, 0.061, 0.03, trim);
    m.oval(0, 1.78, 0.078, 0.231, 0.228, 0.188, plate);
    // La máscara es una sola superficie lisa, sin ranuras ni ojos.
    m.oval(0, 1.796, 0.247, 0.187, 0.182, 0.088, metal('#d0d4c6', 0.58));
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.15, 1.94, 0.059],
          [s * 0.256, 2.083, 0.019],
          [s * 0.24, 2.208, -0.038],
        ],
        [0.075, 0.051, 0.005],
        horns,
      );
      const z = s < 0 ? 0.15 : -0.095;
      const knee = [s * 0.242, 0.592, z + 0.075];
      const foot = [s * 0.268, 0.245, z];
      trail(m, [[s * 0.17, 0.965, -0.063], knee, foot], [0.138, 0.122, 0.109], hide);
      m.oval(...knee, 0.142, 0.126, 0.117, trim);
      m.rod(knee, foot, 0.114, 0.12, plate);
      m.oval(foot[0], 0.254, z + 0.095, 0.139, 0.09, 0.192, plate);
      const shoulder = [s * 0.385, 1.489, -0.025];
      const elbow = [s * 0.485, 1.214, 0.023];
      const hand = s > 0 ? [0.56, 1.375, 0.33] : [-0.391, 0.966, 0.192];
      trail(m, [shoulder, elbow, hand], [0.126, 0.096, 0.088], hide);
      m.oval(...shoulder, 0.212, 0.165, 0.201, plate);
      m.oval(shoulder[0], 1.548, 0.004, 0.185, 0.071, 0.176, trim);
      m.rod(elbow, hand, 0.1, 0.09, plate);
      m.oval(...hand, 0.086, 0.103, 0.098, hide);
    }
    trail(
      m,
      [
        [0, 0.86, -0.17],
        [-0.16, 0.66, -0.48],
        [-0.43, 0.57, -0.59],
        [-0.59, 0.67, -0.55],
      ],
      [0.096, 0.068, 0.05, 0.014],
      hide,
    );
    spike(m, [-0.32, 0.59, -0.55], [-0.39, 0.77, -0.68], 0.061, horns);
    spike(m, [-0.52, 0.63, -0.57], [-0.61, 0.83, -0.61], 0.054, horns);

    // Alabarda de pie y ballesta cruzada a la espalda.
    m.rod([0.59, 0.2, 0.4], [0.545, 2.35, 0.28], 0.04, 0.038, '#835b43', 8);
    m.rod([0.548, 1.945, 0.312], [0.546, 2.31, 0.287], 0.066, 0.051, trim, 8);
    spike(m, [0.545, 2.27, 0.286], [0.53, 2.63, 0.274], 0.074, blade);
    spike(m, [0.539, 2.208, 0.286], [0.36, 2.29, 0.224], 0.058, blade);
    const socket = [0.551, 2.17, 0.291];
    const cuttingEdge = [
      [0.578, 2.285, 0.292],
      [0.886, 2.436, 0.448],
      [0.93, 2.25, 0.467],
      [0.849, 2.05, 0.426],
      [0.773, 1.976, 0.388],
      [0.734, 2.099, 0.369],
    ];
    for (let i = 1; i < cuttingEdge.length; i++)
      m.membrane(socket, cuttingEdge[i - 1], cuttingEdge[i], i < 3 ? trim : blade);
    m.rod([-0.34, 0.934, -0.28], [0.364, 1.716, -0.32], 0.089, 0.052, '#79503c', 8);
    trail(
      m,
      [
        [0.011, 1.865, -0.335],
        [0.364, 1.716, -0.347],
        [0.542, 1.419, -0.335],
      ],
      [0.032, 0.061, 0.032],
      trim,
    );
    m.rod([0.011, 1.865, -0.335], [0.542, 1.419, -0.335], 0.014, 0.014, '#b99171', 5);
  };

  sculptures.cambion = (m, { trail, spike, eyes, glow, metal }) => {
    const skin = '#aa5157';
    const face = '#c8837e';
    const armor = metal('#413746');
    const inlay = metal('#aa4b4f');
    const spear = metal('#e0c5a2');
    const cape = '#652136';
    const lining = '#a63d50';
    m.form(
      0,
      0.98,
      0,
      [
        [0, 0.21, 0.141],
        [0.23, 0.166, 0.126],
        [0.46, 0.183, 0.152],
        [0.69, 0.279, 0.169],
        [0.79, 0.207, 0.112],
      ],
      armor,
      10,
    );
    m.oval(0, 1.13, 0.031, 0.203, 0.075, 0.14, inlay);
    m.rod([0, 1.68, 0.153], [0, 1.32, 0.169], 0.047, 0.029, inlay, 6);
    m.rod([0, 1.686, 0.015], [0, 1.881, 0.045], 0.081, 0.08, skin);
    m.oval(0, 1.934, 0.086, 0.156, 0.202, 0.154, skin);
    m.oval(0, 1.938, 0.198, 0.128, 0.152, 0.09, face);
    m.oval(0, 1.912, 0.271, 0.035, 0.051, 0.047, skin);
    const hair = '#302836';
    m.oval(0, 2.045, 0.035, 0.17, 0.12, 0.164, hair);
    m.oval(0, 1.954, -0.047, 0.132, 0.192, 0.101, hair);
    eyes(m, 0, 1.965, 0.282, 0.064, 0.04, glow('#ffae54'));
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.113, 2.027, 0.075],
          [s * 0.171, 2.145, -0.057],
          [s * 0.203, 2.239, -0.211],
          [s * 0.212, 2.316, -0.231],
        ],
        [0.062, 0.051, 0.031, 0.004],
        horns,
      );
      const z = s < 0 ? 0.186 : -0.161;
      const knee = [s * 0.163, 0.658, z + 0.061];
      const ankle = [s * 0.196, 0.264, z];
      trail(m, [[s * 0.128, 1.073, 0], knee, ankle], [0.103, 0.078, 0.061], armor);
      m.oval(...knee, 0.087, 0.101, 0.088, inlay);
      m.oval(ankle[0], 0.236, z + 0.061, 0.092, 0.071, 0.142, armor);
      const shoulder = [s * 0.25, 1.67, -0.028];
      const elbow = [s * 0.438, s > 0 ? 1.385 : 1.457, -0.026];
      const hand = s > 0 ? [0.492, 1.463, 0.306] : [-0.242, 1.262, 0.174];
      trail(m, [shoulder, elbow, hand], [0.09, 0.066, 0.053], skin);
      m.oval(...shoulder, 0.121, 0.102, 0.107, armor);
      m.rod(shoulder, [s * 0.24, 1.602, 0.104], 0.052, 0.033, inlay, 6);
      m.rod(elbow, hand, 0.069, 0.058, armor);
      m.oval(...hand, 0.069, 0.076, 0.066, face);
      batWing(
        m,
        s,
        [0.13, 1.62, -0.13],
        [0.57, 1.982, -0.321],
        [
          [0.905, 2.146, -0.501],
          [0.945, 1.61, -0.65],
          [0.73, 1.287, -0.631],
          [0.46, 1.367, -0.49],
        ],
        '#99585c',
        '#7e3a4e',
      );
      const collar = [s * 0.191, 1.724, -0.153];
      const fold = [s * 0.235, 1.234, -0.342];
      const corner = [s * 0.42 + 0.083, 0.592 + s * 0.115, -0.603];
      const hem = [0.082, 0.645, -0.552];
      m.membrane(collar, fold, [0, 1.678, -0.267], cape);
      m.membrane([0, 1.678, -0.267], fold, hem, lining);
      m.membrane(collar, corner, fold, cape);
      m.membrane(fold, corner, hem, cape);
    }
    trail(
      m,
      [
        [0, 1.1, -0.143],
        [-0.2, 0.963, -0.384],
        [-0.52, 0.788, -0.466],
        [-0.737, 0.859, -0.324],
        [-0.755, 1.035, -0.226],
      ],
      [0.05, 0.044, 0.038, 0.026, 0.014],
      skin,
    );
    spike(m, [-0.755, 1.022, -0.233], [-0.703, 1.179, -0.185], 0.06, inlay);
    m.rod([0.431, 0.235, 0.491], [0.55, 2.26, 0.191], 0.034, 0.033, '#98704e', 8);
    m.rod([0.538, 2.127, 0.214], [0.55, 2.275, 0.187], 0.056, 0.043, inlay, 8);
    spike(m, [0.552, 2.269, 0.188], [0.576, 2.619, 0.126], 0.099, spear);
  };

  sculptures['spined-devil'] = (m, { trail, spike, stand, eyes, bone, dark }) => {
    const hide = '#a39364';
    const ridge = '#787050';
    const jaw = '#b0a67e';
    stand(m, 0.985, 0, -0.035);
    m.offset(0, 0.085, 0);
    m.oval(0, 0.997, -0.056, 0.175, 0.224, 0.185, ridge);
    m.oval(0, 1.256, 0.06, 0.23, 0.25, 0.221, hide);
    m.oval(0, 1.429, 0.252, 0.166, 0.148, 0.19, hide);
    m.oval(0, 1.37, 0.445, 0.13, 0.078, 0.171, jaw);
    m.oval(0, 1.332, 0.495, 0.113, 0.037, 0.133, dark);
    m.oval(0, 1.294, 0.455, 0.113, 0.044, 0.145, ridge);
    eyes(m, 0, 1.463, 0.399, 0.104, 0.042, '#f3bd63');
    for (const s of [-1, 1]) {
      spike(m, [s * 0.086, 1.344, 0.547], [s * 0.098, 1.277, 0.583], 0.032, bone);
      spike(m, [s * 0.043, 1.35, 0.567], [s * 0.054, 1.304, 0.609], 0.024, bone);
      const elbow = [s * 0.349, 1.064, 0.053];
      const talon = [s * 0.415, 0.887, 0.345];
      trail(m, [[s * 0.186, 1.287, 0.074], elbow, talon], [0.087, 0.067, 0.054], hide);
      m.oval(...talon, 0.066, 0.091, 0.075, ridge);
      const foot = [s * 0.184, 0.483 + s * 0.04, -0.088];
      trail(m, [[s * 0.102, 1.008, -0.051], [s * 0.226, 0.72, 0.123], foot], [0.078, 0.06, 0.05], ridge);
      m.oval(foot[0], foot[1], foot[2] + 0.045, 0.056, 0.05, 0.104, hide);
      for (const dx of [-0.042, 0.042])
        spike(m, [talon[0] + dx, 0.84, 0.374], [talon[0] + dx * 1.5, 0.757, 0.454], 0.034, bone);
      batWing(
        m,
        s,
        [0.14, 1.265, -0.123],
        [0.407, 1.601, -0.291],
        [
          [0.766, 1.63, -0.458],
          [0.745, 1.323, -0.633],
          [0.512, 1.211, -0.55],
          [0.293, 1.092, -0.313],
        ],
        '#786451',
        '#8d7058',
      );
      for (const [x, y, z, dx, dy, dz, radius] of [
        [0.097, 1.526, 0.212, 0.087, 0.295, -0.162, 0.074],
        [0.08, 1.449, -0.042, 0.09, 0.365, -0.243, 0.077],
        [0.133, 1.323, -0.118, 0.162, 0.308, -0.323, 0.071],
        [0.227, 1.281, 0.084, 0.197, 0.242, -0.142, 0.066],
        [0.34, 1.106, 0.067, 0.225, 0.174, -0.09, 0.065],
        [0.38, 0.971, 0.202, 0.239, 0.095, -0.008, 0.057],
      ])
        spike(m, [s * x, y, z], [s * (x + dx), y + dy, z + dz], radius, bone);
    }
    const tail = [
      [0, 0.941, -0.207],
      [-0.116, 0.81, -0.488],
      [-0.322, 0.772, -0.683],
      [-0.599, 0.849, -0.75],
      [-0.779, 0.997, -0.614],
      [-0.822, 1.132, -0.424],
    ];
    trail(m, tail, [0.093, 0.08, 0.065, 0.049, 0.035, 0.009], hide);
    for (const [x, y, z] of tail.slice(1, -1)) {
      spike(m, [x, y, z], [x - 0.058, y + 0.24, z - 0.109], 0.056, bone);
      spike(m, [x, y, z], [x + 0.12, y + 0.081, z - 0.15], 0.043, bone);
    }
  };

  sculptures.imp = (m, { stand, trail, spike, eyes, glow }) => {
    const red = '#bf4934';
    const scarlet = '#e16b45';
    const shade = '#82352b';
    const chitin = '#512c35';
    stand(m, 0.556, 0, -0.025);
    m.oval(0, 0.635, -0.034, 0.171, 0.133, 0.16, shade);
    m.oval(0, 0.765, 0.044, 0.158, 0.178, 0.145, red);
    m.oval(0, 0.999, 0.218, 0.199, 0.169, 0.161, red);
    m.oval(0, 0.944, 0.317, 0.139, 0.079, 0.111, scarlet);
    m.oval(0, 0.926, 0.397, 0.107, 0.03, 0.043, chitin);
    eyes(m, 0, 1.021, 0.359, 0.087, 0.044, glow('#ffcb58'));
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.121, 1.09, 0.224],
          [s * 0.166, 1.21, 0.2],
          [s * 0.201, 1.249, 0.128],
        ],
        [0.061, 0.043, 0.004],
        chitin,
      );
      spike(m, [s * 0.16, 1.011, 0.175], [s * 0.309, 1.037, 0.068], 0.065, red);
      const fist = [s * 0.263, 0.632 + s * 0.048, 0.32];
      trail(m, [[s * 0.13, 0.792, 0.058], [s * 0.257, 0.718, 0.12], fist], [0.082, 0.056, 0.055], red);
      m.oval(...fist, 0.065, 0.064, 0.078, scarlet);
      const heel = [s * 0.151, 0.441 + s * 0.042, -0.09];
      trail(m, [[s * 0.099, 0.65, -0.039], [s * 0.231, 0.548, 0.088], heel], [0.074, 0.064, 0.05], red);
      m.oval(heel[0], heel[1] - 0.021, 0.006, 0.075, 0.052, 0.125, shade);
      batWing(
        m,
        s,
        [0.111, 0.795, -0.082],
        [0.462, 1.161, -0.152],
        [
          [0.903, 1.271, -0.105],
          [0.788, 0.868, -0.322],
          [0.557, 0.697, -0.352],
          [0.183, 0.707, -0.222],
        ],
        shade,
        '#ae6562',
      );
    }
    trail(
      m,
      [
        [0, 0.632, -0.116],
        [0.232, 0.508, -0.343],
        [0.507, 0.442, -0.321],
        [0.659, 0.489, -0.116],
        [0.647, 0.618, 0.219],
        [0.542, 0.808, 0.438],
      ],
      [0.074, 0.063, 0.056, 0.048, 0.044, 0.043],
      red,
    );
    trail(
      m,
      [
        [0.542, 0.808, 0.438],
        [0.422, 0.887, 0.493],
        [0.341, 0.847, 0.549],
        [0.371, 0.745, 0.595],
      ],
      [0.071, 0.078, 0.054, 0.004],
      chitin,
    );
  };

  // La arista sale de ambos lados para que el filo conserve volumen al girar.
  function beveledBlade(m, outline, ridge, bevel, edge) {
    for (const side of [-1, 1]) {
      const face = [ridge[0], ridge[1], ridge[2] + side * ridge[3]];
      for (let i = 0; i < outline.length; i++)
        m.membrane(face, outline[i], outline[(i + 1) % outline.length], i % 2 ? edge : bevel);
    }
  }

  function dragonCrownHead(m, { spike, eyes, glow }, [x, y, z], hide, scutes, ivory, profile) {
    m.offset(x, y, z);
    m.oval(0, 0.035, 0.028, 0.193, 0.157, 0.224, hide);
    m.oval(0, -0.016, 0.204, 0.142, 0.073, 0.177, hide);
    m.oval(0, -0.097, 0.218, 0.124, 0.043, 0.151, scutes);
    m.oval(0, -0.067, 0.258, 0.126, 0.027, 0.123, '#34232c');
    eyes(m, 0, 0.064, 0.196, 0.134, 0.032, glow('#ffd178', 0.7));
    for (const side of [-1, 1]) {
      spike(m, [side * 0.116, 0.113, 0.026], [side * profile[0], profile[1], profile[2]], 0.071, ivory);
      spike(m, [side * 0.14, -0.019, 0.027], [side * 0.241, -0.018, -0.119], 0.057, scutes);
      spike(m, [side * 0.081, -0.054, 0.323], [side * 0.087, -0.121, 0.302], 0.023, ivory);
      m.rod([side * 0.145, 0.093, 0.21], [side * 0.1, 0.118, 0.092], 0.036, 0.059, hide, 6);
    }
    spike(m, [0, 0.031, 0.295], [0, profile[3], 0.339], 0.042, scutes);
    m.offset(0, 0, 0);
  }

  sculptures.tiamat = (m, kit, palette = {}) => {
    const { trail, spike, bone } = kit;
    const { hide = '#8d3b47', belly = '#c18165', spine = '#492c42', sail = '#bf6267', web = '#803e59' } = palette;
    m.oval(0, 0.91, -0.22, 0.61, 0.46, 0.75, hide);
    m.oval(0, 1.075, 0.28, 0.56, 0.49, 0.51, hide);
    m.oval(0, 0.91, 0.29, 0.36, 0.32, 0.49, belly);
    trail(
      m,
      [
        [0, 0.88, -0.65],
        [0.18, 0.65, -1.02],
        [0.54, 0.43, -1.33],
        [0.91, 0.53, -1.53],
        [1.14, 0.79, -1.39],
        [1.21, 0.96, -1.19],
      ],
      [0.26, 0.192, 0.135, 0.089, 0.048, 0.006],
      hide,
    );
    for (const [x, y, z, height] of [
      [0, 1.32, -0.04, 0.23],
      [0, 1.29, -0.3, 0.22],
      [0, 1.15, -0.59, 0.2],
      [0.18, 0.8, -1.01, 0.16],
      [0.55, 0.54, -1.32, 0.14],
      [0.91, 0.6, -1.52, 0.11],
    ])
      spike(m, [x, y, z], [x + 0.026, y + height, z - 0.09], height * 0.43, spine);
    for (const side of [-1, 1]) {
      for (const [z, top, thickness] of [
        [0.42, 1.04, 0.18],
        [-0.5, 0.91, 0.22],
      ]) {
        const shoulder = [side * 0.36, top, z];
        const knee = [side * 0.59, 0.63, z + 0.11];
        const ankle = [side * 0.54, 0.29, z - 0.05];
        trail(m, [shoulder, knee, ankle], [thickness, 0.142, 0.113], hide);
        m.oval(ankle[0], 0.258, z + 0.071, 0.151, 0.093, 0.18, spine);
        for (const toe of [-1, 0, 1]) {
          const x = ankle[0] + toe * 0.087;
          spike(m, [x, 0.278, z + 0.15], [x + toe * 0.027, 0.197, z + 0.28], 0.047, bone);
        }
      }
      batWing(
        m,
        side,
        [0.29, 1.33, -0.11],
        [1.34, 2.16, -0.77],
        [
          [2.15, 2.48, -0.72],
          [2.27, 1.72, -0.62],
          [1.91, 1.15, -0.83],
          [1.34, 1.01, -0.86],
          [0.64, 1.06, -0.82],
          [0.32, 1.12, -0.63],
        ],
        sail,
        web,
      );
      m.rod([side * 0.29, 1.33, -0.11], [side * 1.34, 2.16, -0.77], 0.127, 0.06, hide, 8);
      spike(m, [side * 1.34, 2.16, -0.77], [side * 1.44, 2.44, -0.69], 0.084, bone);
    }
    // Las cinco cabezas ocupan alturas y profundidades distintas.
    const necks = [
      {
        hide: '#c53738',
        scutes: '#ef7f5a',
        horn: '#f2c69b',
        profile: [0.18, 0.32, -0.19, 0.15],
        path: [
          [0, 1.29, 0.39],
          [0, 1.8, 0.61],
          [-0.1, 2.49, 0.62],
          [-0.12, 3.03, 0.95],
        ],
      },
      {
        hide: '#396fca',
        scutes: '#78bffe',
        horn: '#c0deff',
        profile: [0.19, 0.17, -0.29, 0.27],
        path: [
          [-0.26, 1.3, 0.19],
          [-0.6, 1.88, 0.26],
          [-0.89, 2.56, 0.19],
          [-1.05, 2.74, 0.51],
        ],
      },
      {
        hide: '#559946',
        scutes: '#b5ce67',
        horn: '#7aaf61',
        profile: [0.153, 0.22, -0.33, 0.105],
        path: [
          [-0.24, 1.13, 0.46],
          [-0.69, 1.43, 0.64],
          [-1.2, 1.63, 1.005],
          [-1.7, 1.78, 1.41],
        ],
      },
      {
        hide: '#383b51',
        scutes: '#8a879d',
        horn: '#b6a589',
        profile: [0.29, 0.103, 0.29, 0.07],
        path: [
          [0.28, 1.03, 0.44],
          [0.8, 1.08, 0.83],
          [1.37, 1.4, 1.18],
          [1.79, 1.63, 1.5],
        ],
      },
      {
        hide: '#dceff1',
        scutes: '#90c5df',
        horn: '#f6f4e1',
        profile: [0.21, 0.28, -0.29, 0.068],
        path: [
          [0.28, 1.36, 0.15],
          [0.63, 1.96, 0.07],
          [1.02, 2.37, -0.01],
          [1.2, 2.52, 0.34],
        ],
      },
    ];
    for (const neck of necks) {
      const { path, hide, scutes, horn, profile } = neck;
      trail(m, path, [0.228, 0.172, 0.128, 0.138], hide);
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1];
        const b = path[i];
        for (const t of [0.25, 0.65]) {
          const [x, y, z] = a.map((n, axis) => n + (b[axis] - n) * t);
          m.oval(x, y, z + 0.126, 0.117, 0.061, 0.054, scutes);
          spike(m, [x, y, z - 0.11], [x, y + 0.117, z - 0.218], 0.049, scutes);
        }
      }
      dragonCrownHead(m, kit, path.at(-1), hide, scutes, horn, profile);
    }
  };

  sculptures['sul-khatesh'] = (m, { trail, spike, stand, glow, metal }) => {
    const cloth = '#33263f';
    const satin = '#57416d';
    const shadow = '#49315f';
    const lilac = metal('#ad8cce');
    const arcane = glow('#dc9dff');
    stand(m, 0.99, 0, -0.05);
    m.form(
      0,
      0.52,
      -0.09,
      [
        [0, 0.44, 0.33],
        [0.27, 0.38, 0.31],
        [0.88, 0.22, 0.185],
        [1.11, 0.245, 0.188],
        [1.46, 0.369, 0.21],
        [1.6, 0.247, 0.153],
      ],
      cloth,
      12,
    );
    m.oval(0, 2.205, 0.027, 0.235, 0.322, 0.188, satin);
    m.oval(0, 2.225, 0.166, 0.158, 0.202, 0.078, '#252031');
    spike(m, [0, 2.435, 0.01], [0, 2.69, -0.15], 0.147, satin);
    for (const [x, y, r] of [
      [0, 2.312, 0.042],
      [-0.086, 2.231, 0.035],
      [0.086, 2.231, 0.035],
      [0, 2.161, 0.023],
    ])
      m.oval(x, y, 0.238, r, r * 0.73, r * 0.55, arcane);
    for (const side of [-1, 1]) {
      const collar = [side * 0.32, 2.045, 0.049];
      const waist = [side * 0.09, 1.46, 0.153];
      const hem = [side * 0.3, 0.56, 0.214];
      trail(m, [collar, waist, hem], [0.043, 0.035, 0.022], lilac);
      for (const [x, z] of [
        [0.22, 0.22],
        [0.43, -0.03],
        [0.22, -0.39],
      ]) {
        const tip = [side * (x + 0.1), 0.34 + x * 0.29, z - 0.12];
        m.membrane([side * x * 0.53, 1.47, z * 0.47], [side * x, 0.71, z], tip, satin);
        m.membrane([side * x, 0.71, z], [side * (x - 0.19), 0.58, z * 1.11], tip, cloth);
      }
      const upperHand = side > 0 ? [0.54, 1.87, 0.65] : [-0.77, 2.22, 0.09];
      const lowerHand = [side * 0.49, 1.39, 0.6 - side * 0.2];
      for (const [shoulder, elbow, hand] of [
        [[side * 0.29, 1.99, -0.03], [side * 0.61, 1.76, 0], upperHand],
        [[side * 0.23, 1.67, -0.12], [side * 0.58, 1.36, 0.024], lowerHand],
      ]) {
        trail(m, [shoulder, elbow, hand], [0.108, 0.081, 0.047], satin);
        m.oval(...hand, 0.065, 0.073, 0.065, lilac);
        for (const dx of [-0.032, 0.036])
          spike(
            m,
            [hand[0] + dx, hand[1] + 0.05, hand[2]],
            [hand[0] + dx * 1.67, hand[1] + 0.15, hand[2] + 0.027],
            0.022,
            lilac,
          );
      }
      const wingRoot = [side * 0.17, 1.92, -0.18];
      const wrist = [side * 0.84, 2.45, -0.51];
      m.membrane(wingRoot, wrist, [side * 0.39, 1.61, -0.46], shadow);
      for (const [x, y, z] of [
        [1.52, 2.52, -0.63],
        [1.42, 1.94, -0.85],
        [1.16, 1.56, -0.9],
        [0.9, 1.11, -0.76],
        [0.57, 0.87, -0.64],
      ]) {
        const joint = [side * (x + 0.1), (y + wrist[1]) / 2, (z + wrist[2]) / 2];
        const tip = [side * x, y, z];
        m.membrane(wrist, joint, tip, '#71518f');
        m.membrane(wrist, tip, [joint[0] * 0.72, joint[1] - 0.18, joint[2]], shadow);
      }
    }
    // Llave de cabeza romboidal, con un hueco en el aro y dos dientes.
    const keyCenter = [0.57, 2.27, 0.71];
    const diamond = [
      [0.57, 2.49, 0.71],
      [0.735, 2.28, 0.71],
      [0.57, 2.055, 0.71],
      [0.404, 2.26, 0.71],
      [0.57, 2.49, 0.71],
    ];
    trail(m, diamond, [0.041, 0.042, 0.046, 0.042, 0.041], arcane);
    m.oval(...keyCenter, 0.048, 0.071, 0.048, glow('#fff1ff'));
    trail(m, [diamond[2], [0.558, 1.9, 0.697], [0.54, 1.56, 0.675]], [0.055, 0.043, 0.037], arcane);
    for (const y of [1.59, 1.71]) m.rod([0.54, y, 0.675], [0.693, y, 0.675], 0.041, 0.031, arcane, 6);
  };

  sculptures.demogorgon = (m, { trail, spike, eyes, glow, bone }) => {
    const hide = '#348f85';
    const scales = '#29646d';
    const belly = '#8cb58c';
    const mane = '#344958';
    m.oval(0, 1.04, -0.13, 0.34, 0.322, 0.31, scales);
    m.form(
      0,
      1.16,
      -0.078,
      [
        [0, 0.31, 0.235],
        [0.23, 0.267, 0.218],
        [0.51, 0.424, 0.285],
        [0.73, 0.52, 0.293],
        [0.85, 0.371, 0.217],
      ],
      hide,
      12,
    );
    for (const [y, width] of [
      [1.34, 0.17],
      [1.52, 0.23],
      [1.7, 0.31],
      [1.87, 0.34],
    ])
      m.oval(0, y, 0.19, width, 0.083, 0.095, belly);
    for (const side of [-1, 1]) {
      const x = side * 0.4;
      const y = 2.44 + side * 0.155;
      const z = 0.19 - side * 0.21;
      trail(
        m,
        [
          [side * 0.214, 1.94, -0.047],
          [side * 0.31, y - 0.26, z - 0.14],
          [x, y, z],
        ],
        [0.185, 0.158, 0.145],
        hide,
      );
      m.offset(x, y, z);
      m.oval(0, 0.027, 0.002, 0.243, 0.245, 0.181, mane);
      m.oval(0, 0.024, 0.135, 0.155, 0.167, 0.115, '#56838b');
      m.oval(0, -0.077, 0.221, 0.126, 0.081, 0.156, '#7f9b91');
      m.oval(0, -0.144, 0.236, 0.109, 0.035, 0.123, '#432e41');
      m.oval(0, -0.185, 0.212, 0.105, 0.038, 0.115, hide);
      m.oval(0, -0.063, 0.356, 0.047, 0.036, 0.037, mane);
      eyes(m, 0, 0.05, 0.227, 0.086, 0.038, glow('#ffd46c'));
      for (const cheek of [-1, 1]) {
        m.oval(cheek * 0.187, 0.046, 0.04, 0.078, 0.105, 0.046, hide);
        spike(m, [cheek * 0.076, -0.116, 0.32], [cheek * 0.083, -0.192, 0.307], 0.031, bone);
        spike(m, [cheek * 0.17, -0.06, 0.075], [cheek * 0.21, -0.235, 0.064], 0.094, mane);
      }
      m.offset(0, 0, 0);
      const knee = [side * 0.47, 0.71, 0.19 + side * 0.16];
      const heel = [side * 0.48, 0.27, -0.11 + side * 0.16];
      trail(
        m,
        [[side * 0.25, 1.08, -0.13], knee, [side * 0.53, 0.49, heel[2] - 0.08], heel],
        [0.223, 0.164, 0.113, 0.118],
        scales,
      );
      const toes = [-1, 0, 1].map(dx => [heel[0] + dx * 0.139, 0.208, heel[2] + 0.32 - Math.abs(dx) * 0.066]);
      for (let i = 0; i < toes.length; i++) {
        m.rod(heel, toes[i], 0.073, 0.035, hide);
        spike(m, toes[i], [toes[i][0], 0.18, toes[i][2] + 0.079], 0.045, bone);
        if (i > 0) m.membrane(heel, toes[i - 1], toes[i], belly);
      }
    }
    const tentacles = [
      [
        [-0.4, 1.84, -0.032],
        [-0.74, 1.68, 0.09],
        [-1.06, 1.31, 0.42],
        [-1.35, 1.19, 0.69],
        [-1.53, 1.42, 0.75],
        [-1.45, 1.69, 0.62],
        [-1.25, 1.74, 0.59],
      ],
      [
        [0.43, 1.85, -0.1],
        [0.77, 1.44, -0.19],
        [1.03, 0.95, 0.24],
        [1.33, 0.71, 0.57],
        [1.52, 0.79, 0.87],
        [1.47, 0.97, 1.02],
        [1.32, 1.16, 0.96],
      ],
    ];
    for (const arm of tentacles) {
      trail(m, arm, [0.208, 0.178, 0.137, 0.108, 0.081, 0.049, 0.006], hide);
      for (let i = 1; i < arm.length - 1; i++) {
        const [x, y, z] = arm[i];
        const r = 0.071 - i * 0.007;
        m.oval(x * 0.964, y - r, z + r, r, r * 0.69, r * 0.67, belly);
      }
    }
    const fork = [-0.16, 0.54, -0.91];
    trail(m, [[0, 0.97, -0.34], [-0.05, 0.62, -0.63], fork], [0.207, 0.14, 0.114], scales);
    for (const side of [-1, 1])
      trail(
        m,
        [fork, [side * 0.37 - 0.16, 0.43, -1.17], [side * 0.62 - 0.16, 0.57, -1.2], [side * 0.78 - 0.16, 0.76, -1.09]],
        [0.096, 0.069, 0.04, 0.005],
        hide,
      );
  };

  sculptures.orcus = (m, { trail, spike, eyes, glow, metal, bone }) => {
    const hide = '#788a70';
    const belly = '#a3aa85';
    const fur = '#565453';
    const horn = '#b1a180';
    const iron = metal('#495052');
    const ghost = glow('#69e298', 0.83);
    m.oval(0, 1.21, -0.061, 0.43, 0.34, 0.335, hide);
    m.oval(0, 1.47, -0.067, 0.54, 0.41, 0.365, hide);
    m.oval(0, 1.288, 0.253, 0.46, 0.38, 0.29, belly);
    m.oval(0, 1.76, 0.045, 0.43, 0.244, 0.286, hide);
    m.oval(0, 2.13, 0.147, 0.205, 0.239, 0.197, fur);
    m.oval(0, 2.021, 0.299, 0.155, 0.14, 0.194, hide);
    m.oval(0, 2.024, 0.45, 0.119, 0.045, 0.057, fur);
    eyes(m, 0, 2.171, 0.308, 0.115, 0.04, ghost);
    spike(m, [0, 1.987, 0.322], [0, 1.73, 0.248], 0.106, fur);
    for (const side of [-1, 1]) {
      const curl = [
        [side * 0.146, 2.254, 0.087],
        [side * 0.306, 2.44, 0.012],
        [side * 0.54, 2.395, -0.008],
        [side * 0.635, 2.224, 0.06],
        [side * 0.609, 2.054, 0.197],
        [side * 0.464, 2.029, 0.29],
        [side * 0.397, 2.143, 0.342],
      ];
      trail(m, curl, [0.115, 0.124, 0.108, 0.091, 0.073, 0.049, 0.009], horn);
      for (const [i, r] of [
        [1, 0.126],
        [2, 0.112],
        [3, 0.095],
      ])
        m.oval(...curl[i], r, r * 0.87, r, bone);
      const knee = [side * 0.43, 0.72, 0.11 + side * 0.1];
      const hock = [side * 0.47, 0.47, -0.15 + side * 0.1];
      const hoof = [side * 0.53, 0.265, 0.02 + side * 0.1];
      trail(m, [[side * 0.26, 1.218, -0.03], knee, hock, hoof], [0.233, 0.166, 0.111, 0.095], fur);
      for (const dx of [-0.057, 0.057]) m.oval(hoof[0] + dx, 0.253, hoof[2] + 0.079, 0.054, 0.077, 0.155, iron);
      const elbow = [side * 0.61, 1.37 + side * 0.11, 0.095];
      const hand = side > 0 ? [0.74, 1.49, 0.5] : [-0.7, 1.21, 0.43];
      trail(m, [[side * 0.408, 1.75, -0.068], elbow, hand], [0.185, 0.153, 0.105], hide);
      m.oval(...hand, 0.13, 0.108, 0.12, hide);
      for (const dx of [-0.067, 0, 0.067])
        spike(
          m,
          [hand[0] + dx, hand[1] - 0.03, hand[2] + 0.08],
          [hand[0] + dx, hand[1] - 0.126, hand[2] + 0.128],
          0.04,
          horn,
        );
      batWing(
        m,
        side,
        [0.28, 1.79, -0.31],
        [0.8, 2.19, -0.67],
        [
          [1.43, 2.33, -0.77],
          [1.38, 1.81, -1.04],
          [1.11, 1.31, -1.01],
          [0.77, 1.24, -0.82],
          [0.35, 1.34, -0.42],
        ],
        '#8f786d',
        '#665464',
      );
    }
    const skull = [0.92, 2.52, 0.55];
    m.rod([0.62, 0.28, 0.46], [skull[0], 2.53, skull[2]], 0.048, 0.051, iron, 8);
    m.oval(...skull, 0.177, 0.192, 0.159, bone);
    m.oval(skull[0], 2.391, 0.64, 0.127, 0.092, 0.112, '#bfb48e');
    eyes(m, skull[0], 2.512, 0.695, 0.083, 0.052, ghost);
    m.oval(skull[0], 2.456, 0.719, 0.029, 0.044, 0.025, iron);
    for (const dx of [-0.057, 0, 0.057]) m.oval(skull[0] + dx, 2.364, 0.727, 0.024, 0.035, 0.027, bone);
    for (const [x, y, z, end] of [
      [0.74, 2.46, 0.48, [0.655, 2.74, 0.37]],
      [1.081, 2.51, 0.58, [1.14, 2.82, 0.51]],
      [0.92, 2.69, 0.47, [0.878, 2.96, 0.37]],
      [-0.65, 0.34, 0.24, [-0.77, 0.64, 0.13]],
      [0.49, 0.39, -0.28, [0.55, 0.72, -0.39]],
    ])
      trail(m, [[x, y, z], [x, y + (end[1] - y) * 0.58, z - 0.041], end], [0.052, 0.047, 0.006], ghost);
    trail(
      m,
      [
        [0, 1.12, -0.36],
        [-0.2, 0.8, -0.63],
        [-0.49, 0.64, -0.72],
        [-0.72, 0.82, -0.63],
      ],
      [0.127, 0.103, 0.063, 0.009],
      hide,
    );
  };

  sculptures.zariel = (m, { trail, spike, eyes, glow, metal }) => {
    const gold = metal('#cf9348');
    const trim = metal('#f7c776');
    const crimson = metal('#952e3d');
    const shadow = '#552b3d';
    const face = '#d3a294';
    const ember = glow('#fa572a', 0.58);
    const fire = glow('#ffab33', 0.78);
    const core = glow('#ffe69a', 0.88);
    m.form(
      0,
      1.04,
      -0.043,
      [
        [0, 0.282, 0.182],
        [0.31, 0.206, 0.16],
        [0.48, 0.244, 0.185],
        [0.71, 0.305, 0.177],
        [0.83, 0.214, 0.128],
      ],
      crimson,
      10,
    );
    m.oval(0, 1.65, 0.09, 0.268, 0.209, 0.157, gold);
    m.oval(0, 1.35, 0.112, 0.216, 0.059, 0.095, trim);
    m.rod([0, 1.74, 0.252], [0, 1.42, 0.179], 0.06, 0.024, trim, 6);
    m.rod([0, 1.8, 0], [0, 2.13, 0.044], 0.084, 0.095, face);
    m.oval(0, 2.117, 0.09, 0.156, 0.19, 0.145, face);
    m.oval(0, 2.053, 0.16, 0.121, 0.105, 0.082, face);
    eyes(m, 0, 2.154, 0.226, 0.061, 0.026, core);
    m.oval(0, 2.24, 0.043, 0.17, 0.102, 0.156, fire);
    for (const side of [-1, 1]) {
      trail(
        m,
        [
          [side * 0.1, 2.223, 0.045],
          [side * 0.14, 2.37, -0.067],
          [side * 0.093 + 0.1, 2.6 + side * 0.076, -0.14],
        ],
        [0.079, 0.07, 0.005],
        side < 0 ? ember : fire,
      );
      const knee = [side * 0.205, 0.71, side < 0 ? 0.234 : -0.04];
      const boot = [side * 0.251, 0.268, side < 0 ? 0.16 : -0.145];
      trail(m, [[side * 0.147, 1.154, -0.049], knee, boot], [0.123, 0.096, 0.081], crimson);
      m.oval(...knee, 0.106, 0.11, 0.112, trim);
      m.oval(boot[0], 0.243, boot[2] + 0.06, 0.102, 0.066, 0.154, gold);
      const shoulder = [side * 0.293, 1.76, -0.027];
      const elbow = [side * 0.484, 1.47 + side * 0.14, 0.078];
      const hand = side > 0 ? [0.564, 1.88, 0.37] : [-0.547, 1.19, 0.286];
      trail(m, [shoulder, elbow, hand], [0.109, 0.086, 0.064], crimson);
      m.oval(...shoulder, 0.163, 0.111, 0.139, gold);
      spike(m, shoulder, [side * 0.456, 1.897, -0.048], 0.089, trim);
      m.rod(elbow, hand, 0.089, 0.062, gold);
      m.oval(...hand, 0.072, 0.087, 0.073, face);
      m.membrane([side * 0.19, 1.38, 0.05], [side * 0.35, 0.65, 0.06], [side * 0.16, 0.76, 0.153], shadow);
      // Plumas quemadas con el borde encendido y huecos entre las puntas.
      const wrist = [side * 0.79, 2.45, -0.48];
      const root = [side * 0.146, 1.77, -0.178];
      m.rod(root, wrist, 0.145, 0.066, shadow);
      for (const [i, [x, y, z]] of [
        [1.64, 2.74, -0.61],
        [1.62, 2.29, -0.83],
        [1.49, 1.9, -0.98],
        [1.27, 1.57, -0.98],
        [0.99, 1.24, -0.81],
        [0.64, 1.14, -0.61],
      ].entries()) {
        const tip = [side * x, y, z];
        const quill = [side * (0.8 - i * 0.084), 2.43 - i * 0.09, -0.46 + i * 0.029];
        const mid = [side * (x * 0.57 + Math.abs(quill[0]) * 0.43), (y + quill[1]) / 2, (z + quill[2]) / 2];
        beveledBlade(
          m,
          [quill, [mid[0], mid[1] + 0.116, mid[2]], tip, [mid[0] - side * 0.113, mid[1] - 0.085, mid[2]]],
          [...mid, 0.036],
          shadow,
          i % 2 ? ember : fire,
        );
        m.rod(quill, mid, 0.062, 0.039, i % 2 ? crimson : '#ae5844', 6);
      }
    }
    const cross = [0.623, 2.061, 0.405];
    m.rod([0.465, 1.65, 0.292], cross, 0.057, 0.053, gold);
    m.rod([0.442, 2.117, 0.389], [0.807, 2.008, 0.42], 0.058, 0.045, trim, 8);
    beveledBlade(
      m,
      [
        [0.557, 2.046, 0.392],
        [0.728, 2.665, 0.452],
        [1.105, 3.234, 0.499],
        [0.91, 2.56, 0.467],
        [0.691, 2.072, 0.422],
      ],
      [0.775, 2.554, 0.447, 0.048],
      core,
      fire,
    );
    for (const [start, bend, tip] of [
      [
        [0.635, 2.164, 0.407],
        [0.572, 2.426, 0.38],
        [0.647, 2.74, 0.402],
      ],
      [
        [0.778, 2.412, 0.459],
        [1.017, 2.582, 0.504],
        [1.084, 2.825, 0.521],
      ],
      [
        [0.895, 2.745, 0.47],
        [0.861, 2.956, 0.425],
        [1.053, 3.309, 0.472],
      ],
    ])
      trail(m, [start, bend, tip], [0.058, 0.065, 0.005], ember);
  };

  sculptures.bel = (m, { trail, spike, eyes, glow, metal }) => {
    const red = '#a43d32';
    const scar = '#d27044';
    const plate = metal('#414652');
    const brass = metal('#bc8552');
    const mace = metal('#777e83');
    m.oval(0, 1.081, -0.1, 0.375, 0.275, 0.239, red);
    m.form(
      0,
      1.118,
      -0.07,
      [
        [0, 0.326, 0.231],
        [0.22, 0.384, 0.278],
        [0.53, 0.56, 0.32],
        [0.735, 0.49, 0.264],
        [0.81, 0.296, 0.178],
      ],
      plate,
      12,
    );
    m.oval(0, 1.688, 0.173, 0.398, 0.178, 0.135, plate);
    m.oval(0, 1.211, 0.17, 0.36, 0.073, 0.13, brass);
    m.oval(0, 1.195, 0.292, 0.116, 0.091, 0.048, scar);
    m.oval(0, 2.048, 0.014, 0.23, 0.248, 0.199, red);
    m.oval(0, 1.953, 0.189, 0.191, 0.095, 0.146, scar);
    m.oval(0, 1.936, 0.273, 0.149, 0.034, 0.089, '#442b35');
    eyes(m, 0, 2.079, 0.19, 0.103, 0.032, glow('#ffc86c'));
    for (const side of [-1, 1]) {
      trail(
        m,
        [
          [side * 0.151, 2.196, -0.042],
          [side * 0.29, 2.333, -0.15],
          [side * 0.414, 2.389, -0.33],
          [side * 0.449, 2.51, -0.415],
        ],
        [0.096, 0.074, 0.047, 0.004],
        brass,
      );
      spike(m, [side * 0.172, 1.959, 0.187], [side * 0.147, 2.038, 0.27], 0.04, '#d9be95');
      const knee = [side * 0.325, 0.691, 0.087 - side * 0.12];
      const ankle = [side * 0.381, 0.275, -0.015 - side * 0.12];
      trail(m, [[side * 0.198, 1.144, -0.105], knee, ankle], [0.171, 0.161, 0.117], red);
      m.oval(...knee, 0.155, 0.136, 0.134, brass);
      m.rod(knee, ankle, 0.13, 0.137, plate, 9);
      m.oval(ankle[0], 0.251, ankle[2] + 0.077, 0.147, 0.079, 0.188, plate);
      const shoulder = [side * 0.526, 1.767, -0.083];
      const elbow = [side * 0.674, 1.365 + side * 0.136, -0.051];
      const hand = side > 0 ? [0.807, 1.49, 0.386] : [-0.607, 1.266, 0.213];
      trail(m, [shoulder, elbow, hand], [0.169, 0.154, 0.095], red);
      m.oval(...shoulder, 0.25, 0.204, 0.256, plate);
      m.oval(shoulder[0] + side * 0.054, shoulder[1] + 0.104, -0.073, 0.227, 0.118, 0.24, brass);
      spike(m, [shoulder[0], 1.909, -0.139], [shoulder[0] + side * 0.145, 2.123, -0.211], 0.083, plate);
      m.rod(elbow, hand, 0.142, 0.102, plate);
      m.oval(...hand, 0.105, 0.108, 0.113, scar);
      batWing(
        m,
        side,
        [0.325, 1.677, -0.295],
        [0.918, 2.403, -0.598],
        [
          [1.59, 2.745, -0.64],
          [1.74, 2.03, -0.55],
          [1.381, 1.507, -0.65],
          [0.943, 1.35, -0.606],
          [0.39, 1.353, -0.4],
        ],
        '#ba6049',
        '#823e42',
      );
      spike(m, [side * 0.918, 2.403, -0.598], [side * 1.053, 2.619, -0.564], 0.073, brass);
    }
    const maceHead = [1.009, 2.358, 0.443];
    m.rod([0.574, 0.588, 0.331], maceHead, 0.047, 0.049, plate);
    m.rod([0.906, 1.954, 0.415], maceHead, 0.074, 0.09, brass);
    m.oval(...maceHead, 0.174, 0.224, 0.174, mace);
    for (const [x, z] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const edge = [maceHead[0] + x * 0.25, 2.386, maceHead[2] + z * 0.25];
      m.membrane([1.052, 2.65, 0.447], edge, [0.963, 2.151, 0.44], brass);
      spike(m, maceHead, edge, 0.102, mace);
    }
    spike(m, maceHead, [1.071, 2.7, 0.458], 0.092, mace);
    const tail = [
      [0, 1.118, -0.267],
      [-0.301, 0.842, -0.505],
      [-0.665, 0.752, -0.54],
      [-0.957, 0.87, -0.408],
    ];
    trail(m, tail, [0.141, 0.113, 0.077, 0.045], red);
    spike(m, tail.at(-1), [-1.135, 1.047, -0.317], 0.087, brass);
  };

  sculptures.kostchtchie = (m, { trail, spike, eyes, metal }) => {
    const skin = '#a1c4d3';
    const shade = '#66899f';
    const frost = '#e0e5dc';
    const hide = '#6b5249';
    const iron = metal('#647685');
    const trim = metal('#a5afaf');
    m.oval(0, 1.15, -0.08, 0.366, 0.262, 0.274, skin);
    m.oval(0, 1.544, -0.15, 0.474, 0.454, 0.35, skin);
    m.oval(0, 1.844, -0.244, 0.506, 0.346, 0.337, shade);
    m.oval(0, 1.827, 0.256, 0.213, 0.24, 0.175, skin);
    m.oval(0, 1.795, 0.389, 0.162, 0.164, 0.112, shade);
    m.oval(0, 1.845, 0.471, 0.068, 0.079, 0.064, skin);
    eyes(m, 0, 1.901, 0.478, 0.104, 0.035, '#f0b76c');
    m.oval(0, 1.029, 0.067, 0.366, 0.09, 0.233, hide);
    m.form(
      0,
      0.713,
      0.075,
      [
        [0, 0.228, 0.164],
        [0.19, 0.33, 0.223],
        [0.35, 0.351, 0.226],
      ],
      hide,
      9,
    );
    for (const side of [-1, 1]) {
      m.rod([side * 0.057, 1.94, 0.459], [side * 0.166, 1.98, 0.419], 0.05, 0.06, frost, 7);
      const knee = [side * 0.459, 0.636, 0.118 + side * 0.119];
      const heel = [side * 0.321, 0.271, 0.069 + side * 0.119];
      trail(m, [[side * 0.235, 1.119, -0.073], knee, heel], [0.184, 0.152, 0.121], skin);
      m.oval(heel[0], 0.246, heel[2] + 0.091, 0.139, 0.073, 0.207, hide);
      m.rod(knee, [heel[0], 0.314, heel[2]], 0.146, 0.13, shade);
      for (const y of [0.366, 0.464])
        m.oval(heel[0] * 0.53 + knee[0] * 0.47, y, heel[2] + 0.02, 0.147, 0.043, 0.117, hide);
      const shoulder = [side * 0.39, 1.807, -0.066];
      const elbow = [side * 0.629, 1.358 + side * 0.18, 0.079];
      const hand = side > 0 ? [0.506, 1.528, 0.538] : [-0.337, 1.062, 0.56];
      trail(m, [shoulder, elbow, hand], [0.182, 0.152, 0.115], skin);
      m.oval(...shoulder, 0.213, 0.209, 0.183, side < 0 ? hide : skin);
      m.rod(elbow, hand, 0.134, 0.105, shade, 8);
      m.oval(...hand, 0.126, 0.115, 0.133, skin);
      for (const i of [0, 1, 2]) {
        const x = side * (0.064 + i * 0.058);
        trail(
          m,
          [
            [x, 1.739 + i * 0.032, 0.394 - i * 0.037],
            [x * 0.92, 1.456 + i * 0.063, 0.442 - i * 0.049],
            [x * 0.51 + 0.038, 1.08 + i * 0.11, 0.377 - i * 0.053],
          ],
          [0.073, 0.079, 0.006],
          i === 1 ? '#a4b5bc' : frost,
        );
        spike(
          m,
          [side * (0.23 + i * 0.088), 2.013, -0.21],
          [side * (0.27 + i * 0.118), 2.22 - i * 0.064, -0.325],
          0.077,
          frost,
        );
      }
    }
    const hammer = [1.127, 1.875, 0.518];
    m.rod([-0.622, 0.905, 0.574], hammer, 0.059, 0.063, hide);
    m.rod([0.782, 1.68, 0.53], hammer, 0.085, 0.09, trim, 8);
    m.offset(...hammer, 1, -0.48);
    m.form(
      0,
      -0.42,
      0,
      [
        [0, 0.226, 0.226],
        [0.075, 0.264, 0.259],
        [0.21, 0.257, 0.245],
        [0.3, 0.187, 0.183],
        [0.58, 0.187, 0.183],
        [0.67, 0.257, 0.245],
        [0.812, 0.264, 0.259],
        [0.88, 0.216, 0.226],
      ],
      iron,
      4,
    );
    for (const y of [-0.27, 0.32])
      m.form(
        0,
        y,
        0,
        [
          [0, 0.271, 0.269],
          [0.059, 0.267, 0.265],
        ],
        trim,
        4,
      );
    m.oval(0, 0.024, 0.2, 0.087, 0.1, 0.045, trim);
    m.offset(0, 0, 0);
  };

  function chainLinks(m, start, end, count, color, radius) {
    for (let i = 0; i < count; i++) {
      const [x, y, z] = start.map((n, axis) => n + ((end[axis] - n) * i) / (count - 1));
      const width = i % 2 ? 0 : radius;
      const depth = i % 2 ? radius : 0;
      const ring = [
        [x, y + radius * 1.4, z],
        [x + width, y, z + depth],
        [x, y - radius * 1.4, z],
        [x - width, y, z - depth],
      ];
      for (let j = 0; j < ring.length; j++)
        m.rod(ring[j], ring[(j + 1) % ring.length], radius * 0.33, radius * 0.33, color, 6);
    }
  }

  sculptures.yeenoghu = (m, { trail, spike, eyes, glow, bone, metal }) => {
    const fur = '#bb9450';
    const light = '#d4b36a';
    const crest = '#544138';
    const leather = '#6c493c';
    const iron = metal('#777a72');
    const gold = metal('#a2825f');
    m.oval(0, 1.139, -0.224, 0.307, 0.243, 0.229, fur);
    m.oval(0, 1.495, -0.111, 0.301, 0.416, 0.22, fur);
    m.oval(0, 1.912, 0.035, 0.395, 0.34, 0.26, fur);
    for (const [y, w, z] of [
      [1.486, 0.175, 0.065],
      [1.614, 0.23, 0.102],
      [1.749, 0.269, 0.154],
    ])
      m.oval(0, y, z, w, 0.065, 0.086, light);
    trail(
      m,
      [
        [0, 1.993, 0.038],
        [0.002, 2.191, 0.18],
        [0.06, 2.283, 0.386],
      ],
      [0.209, 0.195, 0.16],
      fur,
    );
    m.oval(0.064, 2.241, 0.391, 0.174, 0.193, 0.163, light);
    m.oval(0.069, 2.168, 0.535, 0.117, 0.096, 0.187, fur);
    m.oval(0.07, 2.183, 0.674, 0.104, 0.056, 0.088, crest);
    m.oval(0.065, 2.091, 0.58, 0.109, 0.063, 0.143, crest);
    eyes(m, 0.064, 2.279, 0.522, 0.098, 0.037, glow('#ffbc58'));
    for (const side of [-1, 1]) {
      const ear = [0.064 + side * 0.129, 2.367, 0.326];
      m.oval(ear[0] + side * 0.029, 2.449, 0.32, 0.065, 0.137, 0.063, crest);
      m.oval(ear[0] + side * 0.031, 2.461, 0.35, 0.043, 0.102, 0.035, '#a46d54');
      spike(m, [0.065 + side * 0.082, 2.134, 0.67], [0.065 + side * 0.09, 2.059, 0.646], 0.03, bone);
      const knee = [side * 0.386, 0.755, 0.06 - side * 0.146];
      const hock = [side * 0.448, 0.447, -0.27 - side * 0.146];
      const foot = [side * 0.455, 0.252, 0.003 - side * 0.146];
      trail(m, [[side * 0.18, 1.163, -0.22], knee, hock, foot], [0.16, 0.14, 0.085, 0.091], fur);
      m.oval(foot[0], 0.235, foot[2] + 0.086, 0.112, 0.062, 0.153, crest);
      for (const toe of [-1, 0, 1])
        spike(
          m,
          [foot[0] + toe * 0.057, 0.238, foot[2] + 0.178],
          [foot[0] + toe * 0.064, 0.188, foot[2] + 0.249],
          0.03,
          bone,
        );
      const shoulder = [side * 0.356, 1.949, 0.007];
      const elbow = [side * 0.579, side > 0 ? 1.55 : 1.19, 0.09];
      const hand = side > 0 ? [0.671, 1.66, 0.494] : [-0.702, 0.872, 0.334];
      trail(m, [shoulder, elbow, hand], [0.146, 0.106, 0.075], fur);
      m.oval(...hand, 0.086, 0.099, 0.101, leather);
      for (const x of [-0.046, 0, 0.046])
        spike(
          m,
          [hand[0] + x, hand[1] - 0.026, hand[2] + 0.061],
          [hand[0] + x * 1.3, hand[1] - 0.119, hand[2] + 0.089],
          0.029,
          bone,
        );
      const hip = [side * 0.267, 1.178, -0.11];
      m.membrane(hip, [side * 0.08, 1.106, 0.143], [side * 0.242, 0.754, 0.112], leather);
      m.membrane(hip, [side * 0.243, 0.855, -0.38], [side * 0.242, 0.754, 0.112], '#9b6f4c');
    }
    for (let i = 0; i < 6; i++) {
      const y = 2.39 - i * 0.127;
      const z = 0.323 - i * 0.113;
      spike(m, [0.032, y, z], [-0.056, y + 0.177, z - 0.214], 0.143 - i * 0.012, crest);
    }
    trail(
      m,
      [
        [0, 1.16, -0.39],
        [-0.207, 1.015, -0.637],
        [-0.296, 0.83, -0.819],
        [-0.235, 0.743, -0.957],
      ],
      [0.079, 0.077, 0.047, 0.006],
      crest,
    );
    const swivel = [0.87, 2.442, 0.571];
    m.rod([0.545, 1.211, 0.443], swivel, 0.054, 0.051, leather);
    m.oval(...swivel, 0.081, 0.082, 0.081, gold);
    for (const [x, y, z] of [
      [1.28, 1.994, 0.373],
      [1.38, 1.53, 0.756],
      [0.854, 1.97, 1.16],
    ]) {
      chainLinks(m, swivel, [x, y + 0.12, z], 6, gold, 0.042);
      m.oval(x, y, z, 0.113, 0.128, 0.116, iron);
      for (const [dx, dy, dz] of [
        [0.183, 0, 0],
        [-0.183, 0, 0],
        [0, -0.201, 0],
        [0, 0, 0.179],
        [0, 0, -0.179],
      ])
        spike(m, [x, y, z], [x + dx, y + dy, z + dz], 0.054, iron);
    }
  };

  sculptures.rakdos = (m, { trail, spike, eyes, glow, metal }) => {
    const hide = '#782e43';
    const chest = '#a74443';
    const horn = '#42303c';
    const flame = glow('#ff682e', 0.85);
    const gold = metal('#d09550');
    const blackIron = metal('#583f50');
    m.oval(0, 1.16, -0.09, 0.34, 0.32, 0.29, hide);
    m.form(
      0,
      1.22,
      -0.059,
      [
        [0, 0.308, 0.257],
        [0.3, 0.329, 0.262],
        [0.57, 0.553, 0.343],
        [0.753, 0.471, 0.286],
        [0.88, 0.258, 0.181],
      ],
      hide,
      12,
    );
    m.oval(0, 2.229, 0.069, 0.234, 0.261, 0.223, hide);
    m.oval(0, 2.151, 0.231, 0.166, 0.139, 0.118, chest);
    m.oval(0, 2.096, 0.3, 0.131, 0.043, 0.073, horn);
    eyes(m, 0, 2.262, 0.266, 0.113, 0.041, flame);
    m.oval(0, 1.161, 0.145, 0.33, 0.079, 0.169, blackIron);
    m.membrane([-0.273, 1.15, 0.238], [0.254, 1.131, 0.244], [0.07, 0.658, 0.207], '#98394f');
    m.oval(0, 1.148, 0.306, 0.097, 0.089, 0.05, gold);
    for (const side of [-1, 1]) {
      m.oval(side * 0.205, 1.879, 0.187, 0.26, 0.182, 0.164, chest);
      trail(
        m,
        [
          [side * 0.112, 2.015, 0.324],
          [side * 0.252, 1.927, 0.362],
          [side * 0.185, 1.85, 0.36],
          [side * 0.309, 1.746, 0.294],
          [side * 0.248, 1.636, 0.235],
        ],
        [0.009, 0.025, 0.025, 0.023, 0.005],
        flame,
      );
      const curl = [
        [side * 0.146, 2.367, 0.029],
        [side * 0.348, 2.659, -0.015],
        [side * 0.622, 2.738, -0.048],
        [side * 0.837, 2.534, -0.041],
        [side * 0.891, 2.245, 0.107],
        [side * 0.775, 2.055, 0.286],
        [side * 0.656, 2.09, 0.434],
        [side * 0.622, 2.244, 0.486],
      ];
      trail(m, curl, [0.141, 0.147, 0.133, 0.116, 0.098, 0.071, 0.05, 0.005], horn);
      trail(m, [curl[1], curl[2], curl[3]], [0.151, 0.139, 0.119], '#6f464b');
      const knee = [side * 0.424, 0.776, 0.047 - side * 0.156];
      const foot = [side * 0.472, 0.266, -0.093 - side * 0.156];
      trail(
        m,
        [[side * 0.228, 1.21, -0.092], knee, [side * 0.52, 0.476, foot[2] - 0.14], foot],
        [0.21, 0.16, 0.104, 0.102],
        hide,
      );
      for (const dx of [-0.062, 0.062]) m.oval(foot[0] + dx, 0.246, foot[2] + 0.09, 0.055, 0.071, 0.176, blackIron);
      const shoulder = [side * 0.501, 1.91, -0.066];
      const elbow = [side * 0.813, 1.59 + side * 0.15, 0.031];
      const hand = side > 0 ? [1.019, 1.462, 0.376] : [-0.794, 1.755, 0.56];
      trail(m, [shoulder, elbow, hand], [0.212, 0.158, 0.091], hide);
      m.oval(...shoulder, 0.234, 0.198, 0.194, chest);
      m.oval(...hand, 0.103, 0.119, 0.102, hide);
      const cuff = elbow.map((n, i) => (n + hand[i]) / 2);
      m.oval(...cuff, 0.12, 0.087, 0.134, gold);
      const wrist = [1.2, 1.94, -0.69 - side * 0.13];
      batWing(
        m,
        side,
        [0.329, 1.744, -0.266],
        wrist,
        [
          [1.89, 2.599 + side * 0.19, -0.83],
          [2.033, 1.81, -0.83],
          [1.668, 1.28, -0.96],
          [1.114, 1.094, -0.79],
          [0.585, 1.217, -0.613],
        ],
        '#b25c61',
        '#682f54',
      );
      spike(m, [side * wrist[0], wrist[1], wrist[2]], [side * 1.368, 2.189, wrist[2] - 0.07], 0.081, gold);
    }
    const grip = [1.019, 1.462, 0.376];
    m.rod([0.775, 1.195, 0.364], [1.223, 1.701, 0.393], 0.058, 0.063, gold, 8);
    beveledBlade(
      m,
      [
        [1.081, 1.592, 0.381],
        [1.243, 1.961, 0.43],
        [1.529, 2.174, 0.488],
        [1.864, 2.199, 0.567],
        [1.646, 2.054, 0.513],
        [1.543, 1.78, 0.478],
        [1.579, 1.492, 0.463],
        [1.833, 1.251, 0.54],
        [1.474, 1.327, 0.445],
      ],
      [1.418, 1.727, 0.448, 0.054],
      blackIron,
      metal('#cf6b58'),
    );
    const swag = [0.097, 0.923, 0.502];
    chainLinks(m, [-0.794, 1.755, 0.56], swag, 11, gold, 0.049);
    chainLinks(m, swag, grip, 11, gold, 0.049);
    for (const [x, y, z] of [
      [-0.311, 1.235, 0.532],
      [0.097, 0.923, 0.502],
      [0.567, 1.198, 0.441],
    ])
      m.oval(x, y - 0.08, z + 0.015, 0.059, 0.079, 0.05, gold);
  };

  sculptures['graz-zt'] = (m, { trail, spike, eyes, metal }) => {
    const skin = '#37323f';
    const face = '#615262';
    const armor = metal('#54516b');
    const trim = metal('#a28a9e');
    const steel = metal('#b5bad2');
    const velvet = '#683955';
    m.form(
      0,
      1.157,
      -0.047,
      [
        [0, 0.238, 0.164],
        [0.29, 0.201, 0.146],
        [0.58, 0.313, 0.181],
        [0.755, 0.29, 0.161],
        [0.806, 0.205, 0.119],
      ],
      armor,
      10,
    );
    m.oval(0, 1.327, 0.08, 0.228, 0.069, 0.132, trim);
    m.oval(0, 1.681, 0.143, 0.218, 0.202, 0.075, velvet);
    m.rod([0, 1.885, 0.208], [0, 1.426, 0.208], 0.046, 0.026, trim, 6);
    m.rod([0, 1.855, -0.009], [0, 2.169, 0.041], 0.081, 0.087, skin);
    m.oval(0, 2.181, 0.035, 0.149, 0.205, 0.145, skin);
    m.oval(0, 2.163, 0.137, 0.123, 0.167, 0.077, face);
    m.oval(0, 2.155, 0.21, 0.034, 0.051, 0.039, face);
    m.oval(0, 2.08, 0.195, 0.061, 0.022, 0.033, skin);
    m.oval(0, 2.304, -0.014, 0.157, 0.11, 0.14, '#302c42');
    eyes(m, 0, 2.212, 0.204, 0.067, 0.027, '#d8b9ea');
    for (const side of [-1, 1]) {
      spike(m, [side * 0.106, 2.331, 0.081], [side * 0.158, 2.477, 0.02], 0.045, skin);
      spike(m, [side * 0.125, 2.199, 0.061], [side * 0.213, 2.25, -0.03], 0.055, face);
      const knee = [side * 0.185, 0.721, side > 0 ? 0.133 : -0.058];
      const foot = [side * 0.215, 0.266, side > 0 ? 0.129 : -0.218];
      trail(m, [[side * 0.148, 1.24, -0.06], knee, foot], [0.112, 0.088, 0.069], armor);
      m.oval(...knee, 0.091, 0.131, 0.091, trim);
      m.oval(foot[0], 0.245, foot[2] + 0.072, 0.091, 0.067, 0.164, skin);
      const shoulder = [side * 0.282, 1.875, -0.047];
      const elbow = [side * 0.533, 1.578, -0.004];
      const hand = side > 0 ? [0.699, 1.337, 0.348] : [-0.574, 1.67, 0.484];
      trail(m, [shoulder, elbow, hand], [0.105, 0.081, 0.063], armor);
      m.oval(...shoulder, 0.161, 0.101, 0.158, trim);
      spike(m, shoulder, [side * 0.473, 1.965, -0.08], 0.08, armor);
      m.oval(...hand, 0.075, 0.095, 0.077, face);
      for (let i = 0; i < 6; i++) {
        const x = hand[0] + (i - 2.5) * 0.029;
        const y = hand[1] - 0.013 * Math.abs(i - 3);
        trail(
          m,
          [
            [x, y, hand[2] + 0.051],
            [x + (i - 2.5) * 0.014, y - 0.037 * side, hand[2] + 0.127],
            [x + (i - 2.5) * 0.016, y - 0.073 * side, hand[2] + 0.115],
          ],
          [0.017, 0.016, 0.009],
          face,
        );
      }
      const collar = [side * 0.216, 1.914, -0.116];
      const fold = [side * 0.31 + 0.13, 1.28, -0.408];
      const hem = [side * 0.427 + 0.222, 0.398 + side * 0.139, -0.602];
      m.membrane(collar, fold, [0, 1.919, -0.237], velvet);
      m.membrane(collar, fold, hem, '#512d47');
      m.membrane(fold, [0, 1.919, -0.237], [0.222, 0.536, -0.725], velvet);
      m.membrane(fold, hem, [0.222, 0.536, -0.725], '#743a59');
    }
    const guard = [0.808, 1.213, 0.392];
    m.rod([0.569, 1.471, 0.289], guard, 0.044, 0.046, skin);
    m.rod([0.701, 1.086, 0.357], [0.941, 1.32, 0.409], 0.044, 0.04, trim, 7);
    const waves = [
      [0.801, 1.21, 0.39],
      [1.007, 1.07, 0.451],
      [1.066, 0.864, 0.508],
      [1.282, 0.764, 0.583],
      [1.336, 0.596, 0.664],
      [1.563, 0.466, 0.746],
      [1.704, 0.273, 0.819],
    ];
    const sections = waves.map(([x, y, z], i) => {
      const width = i === waves.length - 1 ? 0 : 0.088 - 0.008 * i;
      return {
        edges: [
          [x - width, y - width, z],
          [x + width, y + width, z],
        ],
        center: [x, y, z],
        width,
      };
    });
    for (const side of [-1, 1]) {
      for (let i = 1; i < sections.length; i++) {
        const { center: a, edges: left, width: aw } = sections[i - 1];
        const { center: b, edges: right, width: bw } = sections[i];
        const ridgeA = [a[0], a[1], a[2] + side * aw * 0.57];
        const ridgeB = [b[0], b[1], b[2] + side * bw * 0.57];
        for (const [edge, color] of [
          [0, armor],
          [1, steel],
        ]) {
          m.membrane(left[edge], ridgeA, ridgeB, color);
          if (bw) m.membrane(left[edge], ridgeB, right[edge], color);
        }
      }
    }
  };

  sculptures.baphomet = (m, { trail, spike, eyes, glow, metal }) => {
    const fur = '#36333d';
    const lit = '#61575d';
    const mane = '#292a37';
    const horn = '#c4ae8f';
    const bronze = metal('#ae7449');
    const blade = metal('#a0a7a3');
    m.oval(0, 1.145, -0.15, 0.409, 0.306, 0.277, lit);
    m.oval(0, 1.536, -0.087, 0.489, 0.459, 0.363, fur);
    m.oval(0, 1.86, 0.003, 0.602, 0.323, 0.337, fur);
    m.oval(0, 2.072, 0.13, 0.323, 0.337, 0.289, mane);
    m.oval(0, 2.204, 0.329, 0.224, 0.208, 0.247, lit);
    m.oval(0, 2.027, 0.508, 0.19, 0.126, 0.218, lit);
    m.oval(0, 2.054, 0.664, 0.139, 0.065, 0.072, fur);
    m.oval(0, 1.993, 0.658, 0.14, 0.029, 0.072, mane);
    eyes(m, 0, 2.212, 0.543, 0.138, 0.043, glow('#ff7458', 0.86));
    m.oval(0, 1.103, 0.125, 0.388, 0.098, 0.194, bronze);
    m.membrane([-0.346, 1.103, 0.18], [0.281, 1.145, 0.192], [-0.112, 0.625, 0.305], '#6d3e40');
    m.oval(0, 1.105, 0.301, 0.103, 0.1, 0.053, metal('#d2a876'));
    for (const side of [-1, 1]) {
      const sweep = [
        [side * 0.155, 2.342, 0.315],
        [side * 0.412, 2.426, 0.248],
        [side * 0.689, 2.538, 0.201],
        [side * 0.853, 2.74, 0.235],
        [side * 0.891, 2.962, 0.333],
      ];
      trail(m, sweep, [0.142, 0.121, 0.091, 0.049, 0.005], horn);
      spike(m, [side * 0.192, 2.209, 0.29], [side * 0.404, 2.294, 0.227], 0.086, lit);
      for (const [x, y, z] of [
        [0.166, 2.107, 0.31],
        [0.273, 1.979, 0.217],
        [0.191, 1.84, 0.274],
      ])
        spike(m, [side * x, y, z], [side * (x + 0.04), y - 0.253, z + 0.046], 0.11, mane);
      const knee = [side * 0.441, 0.756, 0.123 + side * 0.19];
      const hock = [side * 0.458, 0.49, -0.204 + side * 0.19];
      const hoof = [side * 0.501, 0.271, 0.023 + side * 0.19];
      trail(m, [[side * 0.25, 1.171, -0.13], knee, hock, hoof], [0.22, 0.174, 0.124, 0.115], fur);
      for (const dx of [-0.067, 0.067]) m.oval(hoof[0] + dx, 0.25, hoof[2] + 0.104, 0.063, 0.076, 0.17, lit);
      const shoulder = [side * 0.52, 1.858, 0.008];
      const elbow = [side * 0.717, side > 0 ? 1.427 : 1.185, 0.153];
      const hand = side > 0 ? [0.674, 1.485, 0.568] : [-0.82, 1.003, 0.412];
      trail(m, [shoulder, elbow, hand], [0.18, 0.14, 0.101], lit);
      m.oval(...shoulder, 0.203, 0.206, 0.199, fur);
      m.rod(elbow, hand, 0.142, 0.103, bronze, 8);
      m.oval(...hand, 0.121, 0.118, 0.122, lit);
      batWing(
        m,
        side,
        [0.283, 1.868, -0.221],
        [0.858, 2.075, -0.737],
        [
          [1.551, 2.118, -0.972],
          [1.56, 1.647, -0.98],
          [1.272, 1.211, -0.91],
          [0.878, 1.077, -0.81],
          [0.393, 1.319, -0.433],
        ],
        '#746263',
        '#544454',
      );
    }
    const socket = [0.967, 2.528, 0.663];
    m.rod([0.306, 0.207, 0.446], socket, 0.052, 0.054, '#765144', 8);
    m.rod([0.869, 2.183, 0.634], socket, 0.088, 0.081, bronze, 8);
    beveledBlade(
      m,
      [
        socket,
        [1.04, 3.251, 0.694],
        [1.43, 3.11, 0.792],
        [1.499, 2.832, 0.851],
        [1.354, 2.579, 0.794],
        [1.191, 2.403, 0.738],
        [1.146, 2.654, 0.721],
      ],
      [1.208, 2.858, 0.746, 0.066],
      metal('#747a83'),
      blade,
    );
    const tail = [
      [0, 1.05, -0.368],
      [-0.207, 0.793, -0.674],
      [-0.58, 0.702, -0.92],
      [-0.811, 0.857, -0.969],
    ];
    trail(m, tail, [0.096, 0.076, 0.054, 0.045], lit);
    spike(m, tail.at(-1), [-0.991, 0.946, -1.052], 0.09, mane);
  };

  sculptures['fraz-urb-luu'] = (m, { trail, spike, eyes, glow }) => {
    const hide = '#70849e';
    const shade = '#465976';
    const violet = '#9373b0';
    const dark = '#3f385b';
    const teeth = '#d9d4ce';
    m.oval(0, 0.981, -0.23, 0.301, 0.275, 0.239, shade);
    m.oval(0, 1.281, -0.15, 0.263, 0.338, 0.225, hide);
    m.oval(0, 1.628, 0.016, 0.38, 0.295, 0.277, hide);
    trail(
      m,
      [
        [0, 1.687, -0.014],
        [0, 1.872, 0.161],
        [0, 2.034, 0.311],
      ],
      [0.168, 0.124, 0.122],
      shade,
    );
    m.oval(0, 2.09, 0.298, 0.235, 0.237, 0.191, hide);
    m.oval(0, 1.967, 0.434, 0.205, 0.117, 0.137, violet);
    m.oval(0, 2.014, 0.516, 0.185, 0.053, 0.081, dark);
    m.oval(0, 2.033, 0.568, 0.139, 0.023, 0.031, teeth);
    eyes(m, 0, 2.146, 0.461, 0.106, 0.037, glow('#eeb5fc', 0.72));
    for (const side of [-1, 1]) {
      spike(m, [side * 0.162, 2.18, 0.253], [side * 0.363, 2.454, 0.095], 0.105, shade);
      spike(m, [side * 0.154, 2.043, 0.428], [side * 0.266, 2.123, 0.357], 0.061, violet);
      m.rod([side * 0.14, 2.017, 0.562], [side * 0.177, 2.058, 0.53], 0.022, 0.016, teeth, 6);
      const knee = [side * 0.441, side > 0 ? 0.642 : 0.77, 0.132 - side * 0.126];
      const heel = [side * 0.504, 0.267, -0.157 - side * 0.126];
      trail(m, [[side * 0.211, 1.026, -0.214], knee, heel], [0.154, 0.12, 0.096], shade);
      m.oval(heel[0], 0.254, heel[2] + 0.072, 0.115, 0.075, 0.174, hide);
      for (const toe of [-1, 0, 1])
        spike(
          m,
          [heel[0] + toe * 0.065, 0.263, heel[2] + 0.17],
          [heel[0] + toe * 0.077, 0.188, heel[2] + 0.251],
          0.038,
          violet,
        );
      const shoulder = [side * 0.354, 1.655, -0.03];
      const elbow = [side * 0.614, 1.207 + side * 0.118, 0.14];
      const hand = side > 0 ? [0.862, 1.34, 0.516] : [-0.473, 0.799, 0.632];
      trail(m, [shoulder, elbow, hand], [0.127, 0.104, 0.075], hide);
      spike(m, elbow, [elbow[0] + side * 0.14, elbow[1] + 0.116, elbow[2] - 0.167], 0.077, violet);
      m.oval(...hand, 0.084, 0.092, 0.099, shade);
      for (const dx of [-0.053, 0, 0.053])
        trail(
          m,
          [
            [hand[0] + dx, hand[1], hand[2] + 0.045],
            [hand[0] + dx * 1.43, hand[1] - 0.11, hand[2] + 0.144],
            [hand[0] + dx * 1.69, hand[1] - 0.205, hand[2] + 0.103],
          ],
          [0.034, 0.031, 0.006],
          violet,
        );
      const lift = side > 0 ? 0.26 : 0;
      batWing(
        m,
        side,
        [0.201, 1.614, -0.177],
        [0.785, 2.522 + lift, -0.306],
        [
          [1.388, 2.652 + lift, -0.187],
          [1.462, 2.045 + lift, -0.63],
          [1.302, 1.557, -0.843],
          [0.987, 1.374, -0.914],
          [0.59, 1.221, -0.664],
          [0.297, 1.339, -0.322],
        ],
        violet,
        '#635978',
      );
      spike(m, [side * 0.785, 2.522 + lift, -0.306], [side * 0.943, 2.828 + lift, -0.323], 0.069, hide);
    }
    const tail = [
      [0, 0.987, -0.405],
      [-0.165, 0.697, -0.675],
      [-0.218, 0.546, -1.019],
      [0.134, 0.515, -1.218],
      [0.593, 0.571, -1.105],
      [0.863, 0.741, -0.872],
      [0.777, 0.925, -0.644],
    ];
    trail(m, tail, [0.139, 0.107, 0.083, 0.068, 0.058, 0.039, 0.017], shade);
    spike(m, tail.at(-1), [0.633, 1.032, -0.603], 0.051, violet);
  };

  function curvedTrail(m, points, radii, color) {
    let previous = points[0];
    let radius = radii[0];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[Math.max(0, i - 1)];
      const b = points[i];
      const c = points[i + 1];
      const d = points[Math.min(i + 2, points.length - 1)];
      for (let step = 1; step <= 4; step++) {
        const t = step / 4;
        const next = b.map((start, axis) => {
          const end = c[axis];
          const before = a[axis];
          const after = d[axis];
          return (
            start +
            t *
              0.5 *
              (end - before + t * (2 * before - 5 * start + 4 * end - after + t * (3 * (start - end) + after - before)))
          );
        });
        const taper = radii[i] + (radii[i + 1] - radii[i]) * t;
        m.rod(previous, next, radius, taper, color, 12);
        previous = next;
        radius = taper;
      }
    }
  }

  sculptures.juiblex = (m, { glow }) => {
    const slime = '#214334';
    const rind = '#397a45';
    const bubbles = '#589855';
    const pupil = glow('#ff433c', 0.96);
    m.form(
      0,
      0.19,
      0,
      [
        [0, 0.99, 0.81],
        [0.14, 1.15, 0.98],
        [0.47, 0.94, 0.86],
        [0.92, 0.72, 0.69, -0.07, -0.08],
        [1.48, 0.68, 0.57, 0.12, -0.03],
        [1.94, 0.45, 0.39, -0.04, 0.06],
        [2.25, 0.31, 0.3, -0.17, 0.13],
        [2.51, 0.079, 0.076, -0.25, 0.13],
      ],
      slime,
      16,
    );
    for (const [x, y, z, width, height, depth] of [
      [-0.4, 1.99, 0.17, 0.34, 0.51, 0.37],
      [0.31, 1.53, 0.31, 0.53, 0.48, 0.46],
      [-0.16, 1.11, -0.44, 0.61, 0.65, 0.45],
      [-0.34, 1.9, -0.21, 0.37, 0.49, 0.4],
      [0.27, 2.02, -0.05, 0.36, 0.41, 0.31],
      [-0.68, 0.65, 0.34, 0.51, 0.43, 0.48],
      [0.59, 0.58, -0.33, 0.51, 0.37, 0.48],
      [0.11, 0.42, 0.75, 0.66, 0.25, 0.52],
    ])
      m.oval(x, y, z, width, height, depth, rind);

    for (const [x, y, z, reach, fall] of [
      [0.48, 1.88, 0.17, 1.43, 0.46],
      [-0.61, 1.4, 0.27, 1.25, 0.56],
      [0.38, 1.4, -0.48, 1.1, 0.28],
      [-0.43, 1.53, -0.53, 1.78, 0.67],
      [0.09, 1.15, 0.72, 1.5, 0.26],
    ]) {
      const tip = [x * reach * 1.62, y - fall, z * reach * 1.51];
      curvedTrail(
        m,
        [
          [x, y, z],
          [tip[0] * 0.73, y + 0.085, tip[2] * 0.72],
          [tip[0] * 0.94, y - fall * 0.36, tip[2] * 0.9],
          tip,
          [tip[0] * 1.02, tip[1] - 0.198, tip[2]],
        ],
        [0.246, 0.196, 0.114, 0.059, 0.018],
        rind,
      );
      m.oval(tip[0] * 1.025, tip[1] - 0.248, tip[2], 0.041, 0.067, 0.039, bubbles);
    }

    // Los ojos asoman entre los lóbulos por todo el cuerpo.
    for (const [x, y, z, r] of [
      [-0.35, 2.32, 0.34, 0.09],
      [-0.62, 1.99, 0.36, 0.08],
      [-0.13, 1.94, 0.45, 0.09],
      [0.27, 1.63, 0.77, 0.13],
      [0.63, 1.28, 0.58, 0.084],
      [-0.42, 1.25, 0.58, 0.11],
      [-0.81, 0.76, 0.77, 0.092],
      [0.15, 0.52, 1.24, 0.09],
      [0.73, 0.64, 0.65, 0.11],
      [0.71, 1.62, 0.11, 0.095],
      [0.59, 1.45, -0.59, 0.106],
      [-0.3, 2.1, -0.32, 0.09],
      [-0.54, 1.67, -0.65, 0.085],
      [0.04, 1.42, -0.88, 0.12],
      [-0.7, 1.06, -0.68, 0.085],
      [0.68, 0.64, -0.79, 0.085],
      [-0.45, 0.61, -0.92, 0.11],
      [-1.01, 0.48, 0.12, 0.083],
    ]) {
      const length = Math.hypot(x, z);
      const dx = (x / length) * r;
      const dz = (z / length) * r;
      m.oval(x - dx * 0.35, y, z - dz * 0.35, r * 1.22, r * 0.82, r * 1.22, '#303433');
      m.oval(x + dx * 0.56, y + r * 0.12, z + dz * 0.56, r * 0.79, r * 0.62, r * 0.79, pupil);
    }
    for (const [x, y, z, r] of [
      [0.14, 1.94, 0.42, 0.12],
      [-0.44, 2.44, 0.29, 0.1],
      [-0.75, 0.95, 0.59, 0.115],
      [0.37, 0.69, 1.15, 0.091],
      [0.97, 0.82, -0.45, 0.133],
      [-0.43, 1.53, -0.84, 0.105],
      [0.2, 1.16, -0.88, 0.093],
      [0.71, 1.78, 0.42, 0.085],
      [-0.49, 0.39, -1.07, 0.13],
    ]) {
      m.oval(x, y, z, r, r, r, bubbles);
      m.oval(x - r * 0.23, y + r * 0.53, z + r * 0.44, r * 0.42, r * 0.37, r * 0.44, '#9ec67c');
    }
  };

  function fungusCap(m, [x, y, z], radius, height, cap, gills) {
    m.form(
      x,
      y,
      z,
      [
        [-0.045, radius * 0.3, radius * 0.22],
        [0, radius * 0.84, radius * 0.71],
        [0.061, radius, radius * 0.84],
      ],
      gills,
      12,
    );
    m.form(
      x,
      y,
      z,
      [
        [0.054, radius, radius * 0.84],
        [height * 0.55, radius * 0.8, radius * 0.68, -radius * 0.06],
        [height * 0.94, radius * 0.42, radius * 0.42, -radius * 0.18],
        [height, radius * 0.13, radius * 0.13, -radius * 0.24],
      ],
      cap,
      12,
    );
  }

  sculptures.zuggtmoy = (m, { trail, spike, eyes, glow }) => {
    const stalk = '#bb9f8c';
    const ivory = '#dbc6a9';
    const gills = '#d5b3cb';
    const violet = '#9a78b4';
    const fold = '#69577e';
    m.form(
      0,
      0.19,
      0,
      [
        [0, 0.63, 0.48],
        [0.28, 0.51, 0.41],
        [0.62, 0.34, 0.29, 0.05, -0.05],
        [0.99, 0.24, 0.17, 0.07, -0.07],
        [1.37, 0.18, 0.13, 0.02, -0.055],
        [1.67, 0.36, 0.19],
        [1.75, 0.27, 0.15],
      ],
      stalk,
      12,
    );
    m.oval(0.016, 1.76, 0.11, 0.244, 0.202, 0.137, gills);
    m.rod([0, 1.81, 0.028], [0.02, 2.26, 0.049], 0.09, 0.07, ivory);
    m.oval(0.02, 2.16, 0.185, 0.153, 0.198, 0.143, ivory);
    m.oval(0.028, 2.077, 0.239, 0.1, 0.091, 0.079, stalk);
    eyes(m, 0.02, 2.19, 0.319, 0.064, 0.032, glow('#603971', 0.55));
    fungusCap(m, [0.039, 2.316, -0.07], 0.55, 0.39, violet, ivory);
    fungusCap(m, [0.32, 2.427, -0.1], 0.31, 0.26, fold, gills);
    fungusCap(m, [-0.25, 2.483, 0.004], 0.29, 0.29, gills, ivory);

    for (const side of [-1, 1]) {
      const shoulder = [side * 0.31, 1.9, 0.015];
      const elbow = [side * 0.5, 1.49 + side * 0.14, 0.048];
      const palm = [side * 0.8, 1.34 + side * 0.45, 0.25];
      trail(m, [shoulder, elbow, palm], [0.105, 0.069, 0.049], stalk);
      m.oval(...palm, 0.085, 0.054, 0.066, ivory);
      for (const finger of [-1, 0, 1])
        trail(
          m,
          [
            palm,
            [palm[0] + side * 0.12, palm[1] + finger * 0.043, palm[2] + 0.08],
            [
              palm[0] + side * (0.19 - 0.032 * Math.abs(finger)),
              palm[1] + finger * 0.074 + side * 0.05,
              palm[2] + 0.13,
            ],
          ],
          [0.026, 0.022, 0.006],
          gills,
        );
      for (const [x, y, z, r] of [
        [0.29, 1.866, -0.007, 0.24],
        [0.47, 1.67 + side * 0.17, 0.08, 0.135],
        [0.38, 0.65, -0.05, 0.23],
        [0.53, 0.41, 0.21, 0.26],
        [0.3, 0.46, -0.39, 0.24],
      ])
        fungusCap(m, [x * side, y, z], r, r * 0.57, side > 0 ? violet : gills, ivory);
      for (const z of [-0.25, 0.21])
        trail(
          m,
          [
            [side * 0.19, 1.35, z * 0.62],
            [side * 0.35, 0.76, z],
            [side * 0.62, 0.31, z * 1.75],
            [side * 0.86, 0.22, z * 2.71],
          ],
          [0.07, 0.09, 0.064, 0.008],
          fold,
        );
      for (const [x, y, z, r] of [
        [0.88, 1.13, 0.16, 0.056],
        [1.09, 1.31, 0.25, 0.039],
        [1.03, 1.52, 0.097, 0.053],
        [0.64, 2.14, -0.16, 0.056],
        [0.73, 2.29, -0.22, 0.037],
        [0.82, 2.4, -0.29, 0.03],
        [0.57, 0.83, -0.36, 0.046],
        [0.8, 0.67, -0.52, 0.055],
      ])
        m.oval(x * side, y + side * 0.09, z, r, r, r, glow('#e9c6df', 0.52));
      spike(m, [side * 0.114, 2.18, 0.108], [side * 0.225, 2.293, 0.044], 0.048, gills);
    }
  };

  sculptures.geryon = (m, { stand, trail, spike, eyes, glow, metal }) => {
    const hide = '#58728a';
    const steelBlue = '#839dae';
    const scales = '#374b67';
    const gold = metal('#c3a461');
    const tail = [
      [0, 1.49, -0.11],
      [0.13, 1.03, -0.39],
      [0.58, 0.69, -0.58],
      [0.77, 0.48, -0.02],
      [0.45, 0.43, 0.57],
      [-0.25, 0.48, 0.75],
      [-0.88, 0.58, 0.43],
      [-1.03, 0.86, -0.03],
      [-0.88, 1.22, -0.41],
    ];
    stand(m, 1.29, 0, -0.14);
    const taper = [0.36, 0.34, 0.3, 0.27, 0.229, 0.193, 0.157, 0.116, 0.087];
    curvedTrail(m, tail, taper, scales);
    curvedTrail(
      m,
      tail.map(([x, y, z], i) => [x, y + taper[i] * 0.35, z]),
      taper.map(r => r * 0.76),
      hide,
    );
    for (const [i, [x, y, z]] of tail.entries()) {
      const radius = taper[i];
      m.oval(x, y + radius * 0.95, z, radius * 0.47, radius * 0.13, radius * 0.45, steelBlue);
    }
    m.oval(...tail.at(-1), 0.151, 0.162, 0.125, gold);
    spike(m, tail.at(-1), [-0.66, 1.26, -0.66], 0.126, gold);
    spike(m, [-0.85, 1.25, -0.51], [-0.64, 1.07, -0.71], 0.088, gold);
    m.form(
      0,
      1.23,
      -0.059,
      [
        [0, 0.299, 0.25],
        [0.26, 0.295, 0.24],
        [0.61, 0.43, 0.29],
        [0.85, 0.53, 0.31],
        [1.03, 0.39, 0.22],
        [1.14, 0.195, 0.15],
      ],
      hide,
      12,
    );
    m.oval(0, 1.48, 0.13, 0.32, 0.078, 0.17, gold);
    m.oval(0, 2.53, 0.07, 0.223, 0.24, 0.213, hide);
    m.oval(0, 2.448, 0.225, 0.158, 0.127, 0.119, steelBlue);
    m.oval(0, 2.423, 0.323, 0.11, 0.03, 0.033, scales);
    eyes(m, 0, 2.551, 0.263, 0.102, 0.044, glow('#ffe49b'));
    for (const side of [-1, 1]) {
      const shoulder = [side * 0.48, 2.083, -0.03];
      const elbow = [side * 0.78, 1.75 + side * 0.11, 0.08];
      const palm = [side * 0.93, 1.74 + side * 0.23, 0.44 - side * 0.17];
      trail(m, [shoulder, elbow, palm], [0.198, 0.148, 0.096], hide);
      m.oval(...shoulder, 0.224, 0.205, 0.204, steelBlue);
      m.oval(side * 0.22, 2.027, 0.19, 0.23, 0.133, 0.133, steelBlue);
      m.rod(elbow, palm, 0.132, 0.101, gold);
      m.oval(...palm, 0.116, 0.111, 0.123, steelBlue);
      for (const dx of [-0.063, 0, 0.063])
        spike(
          m,
          [palm[0] + dx, palm[1], palm[2] + 0.064],
          [palm[0] + dx * 1.27, palm[1] - 0.14, palm[2] + 0.21],
          0.043,
          scales,
        );
      trail(
        m,
        [
          [side * 0.144, 2.65, 0.07],
          [side * 0.34, 2.78, 0.035],
          [side * 0.43, 3.016, -0.07],
          [side * 0.41, 3.18, -0.083],
        ],
        [0.109, 0.088, 0.047, 0.005],
        gold,
      );
      const lift = side > 0 ? 0.17 : 0;
      const wrist = [1.22, 2.65 + lift, -0.48];
      batWing(
        m,
        side,
        [0.36, 2.022, -0.24],
        wrist,
        [
          [1.89, 3.16 + lift, -0.49],
          [1.98, 2.52 + lift, -0.76],
          [1.75, 2.12 + lift, -1.06],
          [1.32, 1.89 + lift, -1.17],
          [0.57, 1.8, -0.62],
        ],
        steelBlue,
        '#566981',
      );
      // Plumas primarias separadas bajo el borde acanalado de la membrana.
      for (const [x, y, z, width] of [
        [1.96, 2.65, -0.56, 0.11],
        [1.87, 2.25, -0.74, 0.13],
        [1.61, 1.89, -1, 0.15],
        [1.28, 1.61, -1.14, 0.145],
        [0.94, 1.57, -1.06, 0.126],
        [0.63, 1.56, -0.86, 0.1],
      ]) {
        const tip = [side * x, y + lift, z];
        const cover = [side * (x * 0.62 + 0.31), y + 0.48 + lift, z + 0.17];
        trail(m, [cover, [tip[0] - side * 0.11, tip[1] + 0.13, tip[2] + 0.024], tip], [0.055, width, 0.008], hide);
        spike(m, [cover[0], cover[1] + 0.032, cover[2] + 0.058], [tip[0], tip[1], tip[2] + 0.026], 0.035, steelBlue);
      }
    }
  };

  sculptures.hutijin = (m, { stand, trail, spike, eyes, glow, metal }) => {
    const hide = '#397ba5';
    const shade = '#2a496c';
    const frost = '#9de1ed';
    const pale = '#d6f9fa';
    const ice = metal('#65bed7', 0.82, 0.25);
    const light = glow('#8dffff', 0.88);
    stand(m, 0.83, 0, -0.08);
    m.oval(0, 0.98, -0.09, 0.31, 0.28, 0.236, shade);
    m.oval(0, 1.43, -0.04, 0.38, 0.49, 0.27, hide);
    m.oval(0, 1.818, 0.027, 0.489, 0.253, 0.293, hide);
    m.oval(0, 2.11, 0.063, 0.197, 0.219, 0.187, shade);
    m.oval(0, 2.047, 0.228, 0.162, 0.113, 0.104, hide);
    m.oval(0, 2.029, 0.32, 0.12, 0.033, 0.029, shade);
    eyes(m, 0, 2.154, 0.24, 0.089, 0.046, light);
    m.oval(0, 1.02, 0.064, 0.297, 0.085, 0.131, ice);
    for (const side of [-1, 1]) {
      m.oval(side * 0.18, 1.77, 0.204, 0.216, 0.139, 0.143, '#578eb3');
      trail(
        m,
        [
          [side * 0.118, 2.238, 0.024],
          [side * 0.239, 2.447, -0.03],
          [side * 0.221, 2.585, -0.11],
          [side * 0.335, 2.72, -0.15],
        ],
        [0.095, 0.074, 0.046, 0.005],
        frost,
      );
      spike(m, [side * 0.115, 2.022, 0.303], [side * 0.12, 1.943, 0.324], 0.033, pale);
      const knee = [side * 0.361, 0.737 + side * 0.103, 0.13 + side * 0.14];
      const talon = [side * 0.42, 0.36 + side * 0.13, -0.046 + side * 0.14];
      trail(m, [[side * 0.19, 0.971, -0.09], knee, talon], [0.176, 0.139, 0.08], hide);
      m.oval(talon[0], talon[1], talon[2] + 0.06, 0.11, 0.084, 0.15, shade);
      for (const dx of [-0.055, 0.055])
        spike(
          m,
          [talon[0] + dx, talon[1], talon[2] + 0.13],
          [talon[0] + dx * 1.28, talon[1] - 0.06, talon[2] + 0.235],
          0.048,
          frost,
        );
      const shoulder = [side * 0.431, 1.82, 0.018];
      const elbow = [side * 0.648, 1.49, 0.057];
      const palm = side > 0 ? [0.782, 1.49, 0.46] : [-0.764, 1.27, 0.383];
      trail(m, [shoulder, elbow, palm], [0.151, 0.119, 0.086], hide);
      m.oval(...shoulder, 0.177, 0.149, 0.163, '#689ec1');
      spike(m, shoulder, [side * 0.539, 2.043, -0.062], 0.117, frost);
      m.oval(...palm, 0.102, 0.119, 0.091, shade);
      const wrist = [0.94, 2.45, -0.59 - side * 0.11];
      const crystals = [
        [1.59, 2.89 + side * 0.14, -0.69],
        [1.66, 2.23, -0.93],
        [1.41, 1.65, -1.05],
        [0.99, 1.44, -0.98],
        [0.51, 1.27, -0.67],
      ];
      batWing(m, side, [0.293, 1.72, -0.195], wrist, crystals, frost, '#467ca4');
      for (const [i, [x, y, z]] of crystals.entries())
        spike(
          m,
          [side * (x * 0.66 + 0.31), y * 0.68 + 0.79, z + 0.1],
          [side * x, y, z],
          i ? 0.071 : 0.126,
          i % 2 ? frost : ice,
        );
      spike(m, [wrist[0] * side, wrist[1], wrist[2]], [side * 1.09, 2.82, wrist[2] - 0.014], 0.084, pale);
    }
    trail(
      m,
      [
        [0, 0.96, -0.263],
        [-0.21, 0.66, -0.53],
        [-0.53, 0.58, -0.78],
        [-0.79, 0.74, -0.81],
        [-0.91, 0.99, -0.72],
      ],
      [0.11, 0.098, 0.069, 0.052, 0.009],
      hide,
    );

    const fork = [0.88, 2.37, 0.56];
    m.rod([0.65, 0.22, 0.34], fork, 0.045, 0.057, ice);
    m.rod([0.843, 2.075, 0.53], fork, 0.079, 0.094, frost, 7);
    spike(m, fork, [0.975, 3.31, 0.642], 0.092, pale);
    for (const side of [-1, 1]) {
      const elbow = [fork[0] + side * 0.219, 2.51, fork[2] + side * 0.14];
      trail(
        m,
        [fork, elbow, [elbow[0] + 0.024, 2.79, elbow[2] + 0.024], [elbow[0] + 0.089, 3.065, elbow[2] + 0.06]],
        [0.078, 0.065, 0.056, 0.005],
        frost,
      );
    }
    m.oval(...fork, 0.095, 0.094, 0.087, light);
  };

  sculptures.moloch = (m, { trail, spike, eyes, glow, metal }) => {
    const hide = '#a94232';
    const lit = '#d56847';
    const shadow = '#693039';
    const horn = '#a17a56';
    const bronze = metal('#b7804d');
    const iron = metal('#5a393c');
    m.oval(0, 1.06, -0.12, 0.373, 0.298, 0.271, shadow);
    m.oval(0, 1.44, -0.083, 0.425, 0.428, 0.327, hide);
    m.oval(0, 1.774, 0.031, 0.563, 0.288, 0.346, hide);
    m.oval(0, 1.992, 0.184, 0.231, 0.25, 0.236, hide);
    m.oval(0, 1.906, 0.335, 0.194, 0.145, 0.139, lit);
    m.oval(0, 1.895, 0.461, 0.144, 0.039, 0.027, shadow);
    eyes(m, 0, 2.022, 0.403, 0.101, 0.043, glow('#ffd361'));
    m.oval(0, 1.105, 0.097, 0.37, 0.098, 0.227, iron);
    m.oval(0, 1.098, 0.332, 0.131, 0.088, 0.056, bronze);
    m.membrane([-0.326, 1.082, 0.223], [0.291, 1.12, 0.245], [0.096, 0.537, 0.326], '#593441');
    for (const side of [-1, 1]) {
      const curl = [
        [side * 0.163, 2.125, 0.112],
        [side * 0.322, 2.378, 0.043],
        [side * 0.596, 2.371, 0.003],
        [side * 0.758, 2.159, 0.045],
        [side * 0.742, 1.949, 0.191],
        [side * 0.579, 1.877, 0.383],
        [side * 0.454, 1.99, 0.51],
        [side * 0.489, 2.131, 0.559],
      ];
      trail(m, curl, [0.144, 0.175, 0.155, 0.143, 0.114, 0.086, 0.05, 0.006], horn);
      for (const [i, r] of [
        [1, 0.181],
        [2, 0.164],
        [3, 0.15],
        [4, 0.122],
      ]) {
        const a = curl[i - 1].map((value, k) => value * 0.15 + curl[i][k] * 0.85);
        m.rod(a, curl[i], r, r, '#775246', 8);
      }
      m.oval(side * 0.205, 1.739, 0.253, 0.246, 0.132, 0.136, lit);
      const knee = [side * 0.404, 0.729, side * 0.19];
      const foot = [side * 0.459, 0.282, -0.046 + side * 0.217];
      trail(m, [[side * 0.244, 1.088, -0.113], knee, foot], [0.205, 0.155, 0.111], hide);
      m.oval(...knee, 0.176, 0.145, 0.143, lit);
      for (const dx of [-0.061, 0.061]) m.oval(foot[0] + dx, 0.258, foot[2] + 0.073, 0.063, 0.079, 0.164, iron);
      const shoulder = [side * 0.528, 1.731, -0.031];
      const elbow = [side * 0.746, 1.365, 0.04];
      const palm = side > 0 ? [0.83, 1.545, 0.52] : [-0.84, 1.17, 0.244];
      trail(m, [shoulder, elbow, palm], [0.219, 0.173, 0.103], hide);
      m.oval(...shoulder, 0.265, 0.245, 0.248, lit);
      m.rod(elbow, palm, 0.16, 0.108, bronze, 9);
      const cuff = elbow.map((v, k) => v * 0.25 + palm[k] * 0.75);
      m.rod(cuff, palm, 0.123, 0.122, iron, 9);
      m.oval(...palm, 0.122, 0.129, 0.119, hide);
      spike(m, [side * 0.117, 1.887, 0.454], [side * 0.138, 1.824, 0.434], 0.027, horn);
    }
    trail(
      m,
      [
        [0, 1.048, -0.34],
        [-0.12, 0.774, -0.648],
        [-0.46, 0.718, -0.806],
        [-0.679, 0.941, -0.788],
        [-0.784, 1.093, -0.653],
      ],
      [0.102, 0.084, 0.061, 0.046, 0.008],
      hide,
    );

    const grip = [0.967, 1.646, 0.614];
    m.rod([0.705, 1.458, 0.43], grip, 0.066, 0.074, iron);
    m.oval(...grip, 0.083, 0.083, 0.082, bronze);
    for (const [i, [a, b, tip]] of [
      [
        [1.18, 1.94, 0.71],
        [1.57, 2.04, 0.65],
        [1.89, 1.89, 0.5],
      ],
      [
        [1.3, 1.69, 0.88],
        [1.66, 1.56, 0.99],
        [1.94, 1.77, 1.08],
      ],
      [
        [1.24, 1.46, 0.74],
        [1.63, 1.22, 0.47],
        [1.93, 1.36, 0.369],
      ],
      [
        [1.09, 1.36, 0.8],
        [1.31, 0.99, 1.035],
        [1.59, 0.927, 1.33],
      ],
    ].entries()) {
      curvedTrail(m, [grip, a, b, tip], [0.052, 0.047, 0.036, 0.017], i % 2 ? '#8e4a47' : '#6a3b40');
      spike(m, tip, [tip[0] + 0.164, tip[1] - 0.058, tip[2] + 0.05], 0.055, bronze);
    }
  };

  sculptures.molydeus = (m, { trail, spike, eyes, glow, metal }) => {
    const hide = '#792f3d';
    const muscle = '#a44c51';
    const mane = '#3b313e';
    const ruff = '#625060';
    const scale = '#a47662';
    const copper = metal('#b47761');
    const edge = metal('#c8bdac');
    const blade = metal('#67697a');
    m.oval(0, 1.028, -0.17, 0.413, 0.33, 0.269, hide);
    m.oval(0, 1.523, -0.09, 0.489, 0.47, 0.332, hide);
    m.oval(-0.054, 1.85, -0.005, 0.579, 0.287, 0.36, muscle);
    m.oval(-0.193, 2.02, 0.09, 0.338, 0.347, 0.308, mane);
    m.oval(-0.257, 2.264, 0.223, 0.24, 0.263, 0.226, ruff);
    m.oval(-0.306, 2.177, 0.429, 0.166, 0.126, 0.228, ruff);
    m.oval(-0.325, 2.191, 0.627, 0.118, 0.073, 0.068, mane);
    m.oval(-0.315, 2.095, 0.488, 0.134, 0.042, 0.174, '#4c2934');
    m.oval(-0.313, 2.062, 0.478, 0.13, 0.047, 0.17, ruff);
    eyes(m, -0.256, 2.307, 0.41, 0.128, 0.037, glow('#ffae50'));
    m.oval(0, 1.114, 0.033, 0.398, 0.087, 0.246, copper);
    m.membrane([-0.342, 1.099, 0.18], [0.22, 1.11, 0.265], [-0.116, 0.533, 0.323], '#5f434b');
    for (const side of [-1, 1]) {
      spike(m, [-0.262 + side * 0.147, 2.39, 0.12], [-0.272 + side * 0.231, 2.717 + side * 0.044, 0.047], 0.097, mane);
      spike(m, [-0.283 + side * 0.139, 2.199, 0.222], [-0.271 + side * 0.273, 1.986, 0.267], 0.117, ruff);
      spike(m, [-0.314 + side * 0.115, 2.13, 0.581], [-0.32 + side * 0.119, 2.043, 0.55], 0.027, '#e1ceaa');
      const knee = [side * 0.426, 0.763, 0.078 + side * 0.227];
      const foot = [side * 0.475, 0.275, -0.105 + side * 0.215];
      trail(
        m,
        [[side * 0.238, 1.102, -0.133], knee, [foot[0] * 1.04, 0.455, foot[2] - 0.094], foot],
        [0.202, 0.163, 0.112, 0.105],
        hide,
      );
      m.oval(foot[0], 0.247, foot[2] + 0.093, 0.155, 0.076, 0.198, mane);
      for (const dx of [-0.07, 0, 0.07])
        spike(m, [foot[0] + dx, 0.247, foot[2] + 0.23], [foot[0] + dx, 0.202, foot[2] + 0.309], 0.04, copper);
      const shoulder = [side * 0.526, 1.827, -0.021];
      const elbow = [side * 0.779, 1.395 - side * 0.067, 0.073];
      const palm = side > 0 ? [0.753, 1.51, 0.533] : [-0.391, 1.037, 0.473];
      trail(m, [shoulder, elbow, palm], [0.202, 0.153, 0.101], hide);
      m.oval(...shoulder, 0.261, 0.215, 0.221, muscle);
      m.rod(elbow, palm, 0.149, 0.103, mane);
      m.oval(...palm, 0.12, 0.121, 0.115, muscle);
    }

    // La segunda cabeza se alza fuera del hombro, con el cuello en S.
    const neck = [
      [0.346, 1.875, -0.171],
      [0.695, 2.045, -0.148],
      [0.797, 2.397, -0.026],
      [0.672, 2.695, 0.066],
      [0.708, 2.909, 0.186],
    ];
    curvedTrail(m, neck, [0.218, 0.191, 0.153, 0.127, 0.108], '#894f4e');
    for (const [x, y, z, r] of [
      [0.672, 2.124, 0.01, 0.169],
      [0.744, 2.371, 0.102, 0.139],
      [0.675, 2.589, 0.175, 0.123],
      [0.696, 2.772, 0.23, 0.108],
    ])
      m.oval(x, y, z, r, 0.064, 0.081, scale);
    m.oval(0.72, 2.934, 0.298, 0.175, 0.124, 0.182, scale);
    m.oval(0.712, 2.875, 0.204, 0.197, 0.125, 0.088, '#894f4e');
    m.oval(0.735, 2.899, 0.425, 0.142, 0.076, 0.174, scale);
    m.oval(0.745, 2.853, 0.483, 0.116, 0.027, 0.11, mane);
    eyes(m, 0.72, 2.96, 0.446, 0.098, 0.043, glow('#ecff98'));
    for (const side of [-1, 1])
      spike(m, [0.731 + side * 0.082, 2.858, 0.538], [0.735 + side * 0.087, 2.775, 0.522], 0.029, '#e1ceaa');

    const socket = [1.333, 1.814, 0.591];
    m.rod([-1.047, 0.751, 0.439], socket, 0.067, 0.07, '#6b463e');
    m.rod([1.137, 1.728, 0.579], [1.554, 1.914, 0.607], 0.093, 0.09, copper);
    const cuttingEdge = [
      [1.224, 2.503, 0.449],
      [1.532, 2.594, 0.608],
      [1.813, 2.473, 0.771],
      [1.965, 2.228, 0.901],
      [1.974, 1.958, 0.975],
      [1.836, 1.719, 1.005],
      [1.589, 1.53, 0.96],
    ];
    const beard = [1.622, 1.911, 0.819];
    for (const side of [-1, 1]) {
      const ridge = [1.495, 2.124, 0.708 + side * 0.126];
      const bevel = cuttingEdge.map(([x, y, z]) => [
        x * 0.77 + ridge[0] * 0.23,
        y * 0.77 + ridge[1] * 0.23,
        z + side * 0.039,
      ]);
      for (let i = 1; i < cuttingEdge.length; i++) {
        m.membrane(ridge, bevel[i - 1], bevel[i], blade);
        m.membrane(bevel[i - 1], cuttingEdge[i - 1], cuttingEdge[i], edge);
        m.membrane(bevel[i - 1], cuttingEdge[i], bevel[i], edge);
      }
      m.membrane(ridge, bevel[0], cuttingEdge[0], blade);
      m.membrane(ridge, cuttingEdge[0], socket, blade);
      m.membrane(ridge, socket, beard, blade);
      m.membrane(ridge, beard, bevel.at(-1), blade);
      m.membrane(bevel.at(-1), beard, cuttingEdge.at(-1), edge);
    }
    spike(m, socket, [1.282, 1.344, 0.465], 0.135, blade);
  };

  sculptures.bael = (m, { trail, spike, eyes, glow, metal }) => {
    const hide = '#804739';
    const muzzle = '#b27558';
    const mane = '#44313b';
    const horn = '#d7b890';
    const bronze = metal('#8e6452');
    const trim = metal('#c28d5d');
    const panel = metal('#513f47');
    m.oval(0, 1.048, -0.11, 0.357, 0.254, 0.239, hide);
    m.form(
      0,
      0.99,
      -0.058,
      [
        [0, 0.325, 0.227],
        [0.25, 0.357, 0.251],
        [0.55, 0.459, 0.3],
        [0.78, 0.486, 0.279],
        [0.92, 0.302, 0.2],
      ],
      bronze,
      8,
    );
    m.oval(0, 1.941, -0.016, 0.33, 0.271, 0.257, panel);
    m.oval(0, 2.038, 0.155, 0.255, 0.233, 0.239, hide);
    m.oval(0, 1.942, 0.354, 0.221, 0.13, 0.166, muzzle);
    m.oval(0, 1.989, 0.485, 0.184, 0.067, 0.061, mane);
    m.oval(0, 1.908, 0.501, 0.1, 0.056, 0.042, trim);
    m.oval(0, 1.933, 0.522, 0.054, 0.032, 0.036, mane);
    eyes(m, 0, 2.082, 0.359, 0.134, 0.041, glow('#ffd593'));
    m.oval(0, 1.11, 0.209, 0.332, 0.093, 0.143, panel);
    m.oval(0, 1.116, 0.357, 0.118, 0.084, 0.066, trim);
    m.membrane([-0.308, 1.123, 0.232], [0.279, 1.12, 0.243], [-0.096, 0.643, 0.329], '#712b3d');
    for (const side of [-1, 1]) {
      trail(
        m,
        [
          [side * 0.192, 2.182, 0.124],
          [side * 0.43, 2.189, 0.083],
          [side * 0.706, 2.12, 0.022],
          [side * 0.959, 2.153, 0.06],
          [side * 1.133, 2.288, 0.177],
          [side * 1.203, 2.47, 0.244],
        ],
        [0.126, 0.124, 0.102, 0.079, 0.054, 0.006],
        horn,
      );
      m.rod([side * 0.285, 2.187, 0.108], [side * 0.362, 2.192, 0.097], 0.138, 0.134, trim);
      spike(m, [side * 0.201, 2.043, 0.089], [side * 0.388, 2.007, 0.018], 0.077, hide);
      m.rod([side * 0.358, 1.697, 0.206], [side * 0.105, 1.533, 0.287], 0.048, 0.032, trim, 7);
      const knee = [side * 0.365, 0.699, 0.096 + side * 0.191];
      const hoof = [side * 0.427, 0.26, -0.06 + side * 0.191];
      trail(m, [[side * 0.208, 1.062, -0.108], knee, hoof], [0.176, 0.146, 0.098], hide);
      m.oval(knee[0], knee[1] + 0.006, knee[2] + 0.074, 0.15, 0.148, 0.113, bronze);
      m.rod(knee, hoof, 0.121, 0.104, panel);
      for (const dx of [-0.059, 0.059]) m.oval(hoof[0] + dx, 0.231, hoof[2] + 0.089, 0.058, 0.066, 0.151, mane);
      const shoulder = [side * 0.46, 1.696, -0.04];
      const elbow = [side * 0.671, 1.326, 0.044];
      const hand = side > 0 ? [0.79, 1.209, 0.452] : [-0.732, 1.158, 0.349];
      trail(m, [shoulder, elbow, hand], [0.163, 0.124, 0.088], hide);
      m.oval(...shoulder, 0.235, 0.213, 0.21, panel);
      m.oval(shoulder[0], shoulder[1] + 0.069, shoulder[2] + 0.025, 0.209, 0.147, 0.199, bronze);
      m.rod(elbow, hand, 0.137, 0.102, trim);
      m.oval(...hand, 0.101, 0.102, 0.105, hide);
    }
    const head = [1.267, 0.785, 0.769];
    m.rod([0.637, 1.357, 0.364], head, 0.051, 0.065, panel);
    m.rod([1.062, 0.967, 0.642], head, 0.075, 0.089, trim, 8);
    m.oval(...head, 0.244, 0.251, 0.234, panel);
    m.oval(head[0], head[1], head[2], 0.255, 0.101, 0.245, bronze);
    for (const [x, y, z] of [
      [0.434, 0.09, 0],
      [-0.344, 0.009, 0],
      [0.196, 0.327, 0.145],
      [-0.136, 0.349, -0.112],
      [0.168, -0.361, 0.085],
      [-0.136, -0.285, -0.22],
      [0.01, 0.02, 0.402],
      [0.01, -0.026, -0.416],
    ])
      spike(m, head, [head[0] + x, head[1] + y, head[2] + z], 0.121, horn);
  };

  sculptures.sibriex = (m, { stand, trail, spike, glow, metal }) => {
    const flesh = '#a16583';
    const lit = '#d29aa5';
    const deep = '#653b67';
    const folds = '#885575';
    const chain = metal('#9c9289');
    const brass = metal('#ba9972');
    const eye = glow('#f9dac2', 0.86);
    stand(m, 0.91, 0, -0.08);
    m.oval(0, 1.632, -0.13, 0.81, 0.844, 0.62, deep);
    m.oval(0, 1.649, 0.16, 0.714, 0.61, 0.548, flesh);
    m.oval(-0.033, 1.34, 0.2, 0.652, 0.46, 0.531, lit);
    m.oval(0.019, 1.392, 0.657, 0.351, 0.196, 0.174, folds);
    m.oval(0.029, 1.407, 0.785, 0.291, 0.12, 0.077, '#492b46');
    m.oval(0.034, 1.342, 0.807, 0.2, 0.043, 0.065, '#b36c8d');
    for (const side of [-1, 1]) {
      const dx = side * 0.09;
      m.oval(side * 0.34, 2.113 + dx, 0.059, 0.382, 0.352, 0.479, lit);
      m.oval(side * 0.506, 1.936 + dx, -0.386, 0.291, 0.302, 0.283, flesh);
      m.oval(side * 0.408, 1.307 - dx, -0.395, 0.356, 0.372, 0.383, folds);
      trail(
        m,
        [
          [side * 0.583, 1.589, 0.244],
          [side * 0.93, 1.234, 0.269 - dx],
          [side * 1.01, 0.794 - dx, 0.413],
          [side * 0.917, 0.613 - dx, 0.485],
        ],
        [0.186, 0.153, 0.096, 0.073],
        flesh,
      );
      const palm = [side * 0.919, 0.613 - dx, 0.485];
      m.oval(...palm, 0.12, 0.147, 0.106, lit);
      for (const i of [-1, 0, 1])
        spike(
          m,
          [palm[0] + i * 0.058, palm[1] - 0.045, palm[2] + 0.038],
          [palm[0] + i * 0.073, palm[1] - 0.244 + 0.052 * Math.abs(i), palm[2] + 0.114],
          0.042,
          flesh,
        );
      for (const [x, y, z, reach, curl] of [
        [0.51, 1.904, -0.351, 1.29, -0.52],
        [0.553, 1.597, 0.417, 1.27, 0.75],
        [0.315, 1.357, -0.534, 0.83, -1.015],
        [0.302, 1.176, 0.444, 0.444, 0.93],
        [0.125, 1.119, -0.321, 0.19, -0.72],
      ])
        curvedTrail(
          m,
          [
            [side * x, y, z],
            [side * reach * 0.94, y - 0.312, z + curl * 0.39],
            [side * reach, y - 0.686, curl],
            [side * (reach + 0.21), y - 0.805, curl * 0.92],
            [side * (reach + 0.333), y - 0.647 + side * 0.1, curl * 0.83],
          ],
          [0.12, 0.103, 0.073, 0.048, 0.006],
          folds,
        );

      for (const [x, y, z, r] of [
        [0.19, 2.184, 0.457, 0.092],
        [0.484, 1.98, 0.526, 0.111],
        [0.128, 1.81, 0.685, 0.114],
        [0.479, 1.587, 0.614, 0.088],
        [0.621, 1.365, 0.476, 0.078],
        [0.315, 2.187, -0.433, 0.085],
        [0.499, 1.877, -0.632, 0.113],
        [0.212, 1.602, -0.692, 0.093],
        [0.605, 1.32, -0.607, 0.091],
      ]) {
        const yEye = y + dx * 0.72;
        const zEye = z + Math.sign(z) * r * 0.69;
        m.oval(side * x, yEye, z, r * 1.54, r, r * 1.33, deep);
        m.oval(side * x, yEye, zEye, r, r * 0.68, r * 0.7, eye);
        m.oval(side * x + dx * 0.18, yEye, zEye + Math.sign(z) * r * 0.61, r * 0.23, r * 0.47, r * 0.29, deep);
      }

      const shackle = [side * 0.84, 1.49, -0.27];
      const hitch = [side * 0.945, 2.05 + dx, -0.388];
      const hook = [side * 0.694, 2.877 + dx, -0.448];
      chainLinks(m, shackle, hitch, 5, chain, 0.07);
      chainLinks(m, hitch, hook, 7, chain, 0.078);
      chainLinks(m, [side * 0.565, 1.935, 0.502], [side * 0.64, 2.43 + dx, 0.23], 5, chain, 0.065);
      chainLinks(m, [side * 0.64, 2.43 + dx, 0.23], hook, 6, chain, 0.071);
      trail(
        m,
        [
          [side * 0.877, 2.84 + dx, -0.47],
          [side * 0.797, 2.735 + dx, -0.455],
          hook,
          [side * 0.765, 3.121 + dx, -0.466],
          [side * 0.48, 3.29 + dx, -0.515],
        ],
        [0.018, 0.052, 0.06, 0.078, 0.055],
        brass,
      );
      m.oval(...shackle, 0.109, 0.081, 0.091, brass);
    }
    chainLinks(m, [-0.48, 3.2, -0.515], [0.48, 3.38, -0.515], 8, chain, 0.075);
  };

  sculptures['daemogoth-titan'] = (m, { trail, spike, eyes, glow }) => {
    const voidHide = '#353041';
    const shadow = '#443651';
    const ridge = '#64516c';
    const soot = '#4c3b46';
    const ember = glow('#ff9f42', 0.82);
    const bright = glow('#ffcf64', 0.96);
    m.oval(0, 1.137, -0.155, 0.438, 0.372, 0.353, shadow);
    m.form(
      0,
      1.12,
      -0.128,
      [
        [0, 0.337, 0.273],
        [0.42, 0.419, 0.32],
        [0.79, 0.579, 0.396],
        [1.04, 0.681, 0.367],
        [1.24, 0.521, 0.303],
        [1.34, 0.29, 0.18],
      ],
      voidHide,
      12,
    );
    m.oval(0.04, 2.393, 0.069, 0.336, 0.363, 0.298, soot);
    m.form(
      0.037,
      2.204,
      0.248,
      [
        [0, 0.094, 0.079],
        [0.13, 0.207, 0.171],
        [0.31, 0.319, 0.198],
        [0.441, 0.241, 0.1],
      ],
      shadow,
      8,
    );
    m.oval(0.047, 2.277, 0.421, 0.127, 0.065, 0.036, voidHide);
    eyes(m, 0.04, 2.507, 0.433, 0.151, 0.059, bright);
    eyes(m, 0.04, 2.387, 0.426, 0.115, 0.042, ember);
    m.oval(0, 1.811, 0.266, 0.183, 0.267, 0.09, soot);
    m.oval(0.018, 1.831, 0.343, 0.086, 0.147, 0.053, bright);
    for (const side of [-1, 1]) {
      const antler = [
        [side * 0.224, 2.587, 0.037],
        [side * 0.46, 2.807, -0.062],
        [side * 0.683, 2.924, -0.122],
        [side * 0.812, 3.194 + side * 0.085, -0.255],
        [side * 0.763, 3.455 + side * 0.085, -0.362],
      ];
      trail(m, antler, [0.131, 0.134, 0.102, 0.063, 0.009], ridge);
      spike(m, antler[2], [side * 1.006, 3.015, -0.049], 0.102, soot);
      spike(m, antler[1], [side * 0.477, 3.103, 0.027], 0.083, shadow);
      const knee = [side * 0.431, 0.672, 0.102 + side * 0.171];
      const heel = [side * 0.525, 0.266, -0.122 + side * 0.181];
      trail(m, [[side * 0.246, 1.121, -0.174], knee, heel], [0.231, 0.172, 0.147], shadow);
      m.oval(heel[0], 0.251, heel[2] + 0.104, 0.181, 0.079, 0.214, voidHide);
      for (const dx of [-0.095, 0, 0.095])
        spike(m, [heel[0] + dx, 0.26, heel[2] + 0.253], [heel[0] + dx, 0.209, heel[2] + 0.373], 0.051, ridge);
      for (const [y, extent, lift, z, depth, weight] of [
        [2.147, 1.57, 0.229, -0.203, 0.108, 0.203],
        [1.947, 1.277, -0.424, 0.098, 0.745, 0.167],
        [1.586, 1.543, -0.661, -0.187, -0.188, 0.149],
        [1.483, 0.88, -0.473, 0.209, 0.581, 0.121],
      ]) {
        const root = [side * (0.44 + 0.25 * (y - 1.59)), y, z];
        const elbow = [side * extent * 0.77, y + lift * 0.48 - 0.225, z - 0.14];
        const palm = [side * extent, y + lift + side * 0.11, depth + side * 0.15];
        trail(m, [root, elbow, palm], [weight, weight * 0.76, weight * 0.48], shadow);
        m.oval(...root, weight * 1.07, weight, weight * 1.16, voidHide);
        m.oval(...palm, weight * 0.64, weight * 0.57, weight * 0.75, ridge);
        for (const i of [-1, 0, 1]) {
          const finger = [palm[0] + side * 0.094, palm[1] + i * weight * 0.68, palm[2] + 0.053];
          const knuckle = [finger[0] + side * (0.153 - Math.abs(i) * 0.034), finger[1] + i * 0.035, finger[2] + 0.087];
          trail(
            m,
            [finger, knuckle, [knuckle[0] - side * 0.027, knuckle[1] - 0.112, knuckle[2] + 0.059]],
            [weight * 0.283, weight * 0.2, 0.012],
            ridge,
          );
        }
        spike(
          m,
          [palm[0], palm[1] - 0.039, palm[2] + 0.048],
          [palm[0] - side * 0.055, palm[1] - 0.145, palm[2] + 0.142],
          weight * 0.31,
          ridge,
        );
      }
      for (const [y, z] of [
        [1.99, 0.276],
        [1.81, 0.223],
        [1.615, 0.185],
      ])
        trail(
          m,
          [
            [side * 0.092, y - 0.06, z + 0.094],
            [side * 0.274, y, z + 0.079],
            [side * 0.438, y + 0.142, z],
          ],
          [0.029, 0.044, 0.011],
          ember,
        );
    }

    // La energía cruza adelante y atrás en dos arcos.
    for (const arc of [
      [
        [-1.77, 0.58, 0.2],
        [-1.04, 0.64, 1.117],
        [-0.04, 0.853, 1.376],
        [0.816, 0.973, 1.08],
        [1.415, 1.17, 0.679],
        [1.741, 1.296, 0.074],
      ],
      [
        [1.925, 1.284, -0.105],
        [1.41, 1.581, -0.95],
        [0.447, 1.753, -1.221],
        [-0.416, 1.968, -1.163],
        [-1.099, 2.213, -0.897],
        [-1.385, 2.441, -0.507],
      ],
    ]) {
      curvedTrail(m, arc, [0.006, 0.043, 0.037, 0.034, 0.025, 0.006], ember);
      for (const point of [arc[1], arc[3]]) m.oval(...point, 0.049, 0.063, 0.047, bright);
    }
    for (const [x, y, z, r] of [
      [-1.7, 0.678, 0.807, 0.043],
      [-0.945, 0.835, 1.284, 0.066],
      [0.634, 0.889, 1.385, 0.044],
      [1.693, 1.482, 0.136, 0.067],
      [1.568, 1.769, -1.06, 0.049],
      [-0.51, 2.165, -1.29, 0.058],
      [-1.239, 2.608, -0.663, 0.068],
      [0.479, 2.051, -1.188, 0.063],
    ])
      m.oval(x, y, z, r, r * 1.53, r, bright);
  };

  sculptures.titivilus = (m, { stand, trail, spike, eyes, metal }) => {
    const cloth = '#315f75';
    const silk = '#549b9b';
    const navy = '#324059';
    const face = '#aa8496';
    const horn = '#5c4b61';
    const silver = metal('#bfc6b1');
    const paper = '#f0d3a1';
    const sepia = '#896753';
    stand(m, 0.49, 0, -0.026);
    m.form(
      0,
      0.46,
      0.026,
      [
        [0, 0.396, 0.263, -0.064, -0.1],
        [0.37, 0.303, 0.196, -0.034, -0.052],
        [0.72, 0.211, 0.177],
        [0.98, 0.172, 0.134],
        [1.248, 0.267, 0.159],
        [1.32, 0.229, 0.138],
      ],
      cloth,
      10,
    );
    m.oval(0.023, 1.749, 0.092, 0.247, 0.093, 0.163, silver);
    m.rod([0, 1.741, 0.017], [0.027, 1.935, 0.066], 0.066, 0.078, face);
    m.oval(0.029, 1.996, 0.077, 0.147, 0.215, 0.15, face);
    m.oval(0.027, 1.99, 0.204, 0.125, 0.153, 0.075, '#c59ca6');
    m.oval(0.031, 1.98, 0.271, 0.029, 0.048, 0.032, face);
    m.oval(0.03, 2.106, 0.032, 0.153, 0.106, 0.135, navy);
    m.oval(0.032, 1.873, 0.199, 0.058, 0.081, 0.078, horn);
    eyes(m, 0.027, 2.034, 0.268, 0.059, 0.031, '#f7d5a3');
    m.oval(0, 1.242, 0.037, 0.206, 0.071, 0.168, silver);
    m.oval(0, 1.242, 0.209, 0.093, 0.08, 0.05, '#9bd2b5');
    for (const side of [-1, 1]) {
      spike(m, [0.029 + side * 0.103, 2.139, 0.102], [0.029 + side * 0.163, 2.313, 0.061], 0.063, horn);
      spike(m, [0.029 + side * 0.116, 2.013, 0.07], [0.029 + side * 0.234, 2.081, -0.003], 0.051, face);
      const shoulder = [side * 0.233, 1.716, 0.019];
      const elbow = [side * 0.355, 1.38, 0.108];
      const hand = [side * 0.423, 1.516 - side * 0.19, 0.452 - side * 0.11];
      trail(m, [shoulder, elbow, hand], [0.107, 0.104, 0.076], silk);
      m.rod(
        elbow.map((n, k) => n * 0.24 + hand[k] * 0.76),
        hand,
        0.091,
        0.081,
        silver,
      );
      m.oval(...hand, 0.066, 0.086, 0.068, face);
      const hem = [side * 0.338 - 0.068, 0.48, 0.172];
      m.membrane([side * 0.049, 1.67, 0.153], [side * 0.14, 1.21, 0.184], hem, silk);
      m.membrane([side * 0.049, 1.67, 0.153], [side * 0.047, 0.53, 0.2], hem, navy);
      m.rod([side * 0.155, 1.225, 0.16], hem, 0.029, 0.029, silver, 6);
      m.oval(side * 0.135, 0.411 + side * 0.068, 0.074 + side * 0.06, 0.086, 0.057, 0.137, navy);
      batWing(
        m,
        side,
        [0.163, 1.646, -0.134],
        [0.62, 2.027 + side * 0.154, -0.302],
        [
          [0.922, 2.235 + side * 0.168, -0.476],
          [0.958, 1.712 + side * 0.13, -0.656],
          [0.766, 1.348, -0.542],
          [0.48, 1.257, -0.421],
          [0.238, 1.323, -0.203],
        ],
        '#88788d',
        '#514864',
      );
    }
    // El pergamino abierto conserva sus bordes enrollados al girar.
    const scroll = [
      [-0.792, 1.845, 0.431],
      [-0.374, 1.951, 0.558],
      [-0.201, 1.514, 0.737],
      [-0.63, 1.394, 0.628],
    ];
    beveledBlade(m, scroll, [-0.475, 1.697, 0.599, 0.041], paper, '#dec18c');
    m.rod(scroll[0], scroll[1], 0.051, 0.052, paper, 8);
    m.rod(scroll[3], scroll[2], 0.055, 0.055, paper, 8);
    for (const [y, x, z] of [
      [1.775, -0.629, 0.563],
      [1.685, -0.577, 0.588],
      [1.597, -0.525, 0.612],
    ])
      m.rod([x, y, z], [x + 0.177, y + 0.05, z + 0.066], 0.016, 0.016, sepia, 5);
    m.rod([0.37, 1.228, 0.323], [0.608, 1.805, 0.387], 0.023, 0.013, paper, 6);
    beveledBlade(
      m,
      [
        [0.448, 1.478, 0.35],
        [0.46, 1.649, 0.353],
        [0.566, 1.746, 0.363],
        [0.653, 1.899, 0.398],
        [0.654, 1.697, 0.418],
        [0.586, 1.547, 0.394],
      ],
      [0.558, 1.636, 0.386, 0.029],
      '#ded7bb',
      paper,
    );
  };

  sculptures.mordakhesh = (m, { trail, spike, eyes, glow, metal }) => {
    const velvet = '#743e8b';
    const plum = '#502c67';
    const silk = '#a262a7';
    const gold = metal('#ddb875', 0.7, 0.32);
    const fur = '#cf793e';
    const cheek = '#e4b984';
    const stripe = '#4c3036';
    m.form(
      0,
      0.211,
      -0.035,
      [
        [0, 0.481, 0.316],
        [0.253, 0.479, 0.296],
        [0.614, 0.351, 0.265],
        [0.977, 0.231, 0.173],
        [1.22, 0.225, 0.149],
        [1.514, 0.327, 0.186],
        [1.595, 0.291, 0.179],
      ],
      velvet,
      12,
    );
    m.form(
      0,
      0.242,
      -0.035,
      [
        [0, 0.483, 0.316],
        [0.078, 0.494, 0.32],
        [0.122, 0.49, 0.316],
      ],
      gold,
      12,
    );
    m.oval(0, 1.25, 0.128, 0.262, 0.087, 0.106, gold);
    m.oval(0, 1.25, 0.235, 0.091, 0.104, 0.052, metal('#91c4af'));
    m.oval(0, 1.793, 0.032, 0.31, 0.123, 0.214, gold);
    m.oval(0, 2.031, 0.093, 0.201, 0.239, 0.204, fur);
    m.oval(0, 1.914, 0.234, 0.177, 0.107, 0.155, cheek);
    m.oval(0, 1.963, 0.35, 0.086, 0.052, 0.053, stripe);
    m.oval(0, 1.885, 0.304, 0.133, 0.023, 0.069, stripe);
    eyes(m, 0, 2.051, 0.275, 0.103, 0.038, glow('#b9e78e', 0.63));
    m.rod([0.0, 2.148, 0.247], [0, 2.261, 0.157], 0.035, 0.033, gold, 6);
    m.oval(0, 2.194, 0.25, 0.053, 0.056, 0.037, '#98c8ba');
    for (const side of [-1, 1]) {
      m.oval(side * 0.166, 2.21, 0.031, 0.087, 0.106, 0.068, stripe);
      m.oval(side * 0.179, 2.221, 0.083, 0.052, 0.059, 0.026, cheek);
      m.oval(side * 0.15, 1.965, 0.237, 0.076, 0.102, 0.08, cheek);
      for (const [y, z] of [
        [2.135, 0.24],
        [2.038, 0.216],
        [1.984, 0.231],
      ])
        trail(
          m,
          [
            [side * 0.194, y + 0.061, z - 0.154],
            [side * 0.195, y + 0.032, z],
            [side * 0.105, y, z + 0.038],
          ],
          [0.035, 0.041, 0.009],
          stripe,
        );
      for (const [y, z] of [
        [2.112, -0.089],
        [2.035, -0.103],
      ])
        trail(
          m,
          [
            [side * 0.169, y - 0.019, z + 0.062],
            [side * 0.159, y, z - 0.019],
            [side * 0.041, y - 0.035, z - 0.047],
          ],
          [0.021, 0.03, 0.01],
          stripe,
        );
      const shoulder = [side * 0.271, 1.697, -0.002];
      const elbow = [side * 0.482, 1.367 + side * 0.081, 0.093];
      const wrist = [side * 0.574, 1.472 + side * 0.194, 0.406 - side * 0.076];
      trail(m, [shoulder, elbow, wrist], [0.141, 0.123, 0.082], silk);
      m.oval(...shoulder, 0.181, 0.104, 0.169, gold);
      m.rod(
        elbow.map((n, k) => n * 0.32 + wrist[k] * 0.68),
        wrist,
        0.108,
        0.089,
        gold,
      );
      const palm = [wrist[0] + side * 0.078, wrist[1] + 0.054, wrist[2] + 0.039];
      m.oval(...palm, 0.073, 0.105, 0.063, fur);
      m.oval(palm[0], palm[1] + 0.016, palm[2] + 0.053, 0.051, 0.071, 0.021, cheek);
      // El pulgar queda hacia afuera al mostrar la palma.
      trail(
        m,
        [
          palm,
          [palm[0] + side * 0.102, palm[1] + 0.01, palm[2] + 0.054],
          [palm[0] + side * 0.117, palm[1] + 0.076, palm[2] + 0.096],
        ],
        [0.035, 0.026, 0.009],
        cheek,
      );
      for (const dx of [-0.046, 0, 0.043])
        trail(
          m,
          [
            [palm[0] + dx, palm[1] + 0.037, palm[2]],
            [palm[0] + dx * 1.34, palm[1] + 0.158 - Math.abs(dx) * 0.78, palm[2] + 0.022],
            [palm[0] + dx * 1.47, palm[1] + 0.181 - Math.abs(dx) * 0.78, palm[2] + 0.083],
          ],
          [0.026, 0.022, 0.008],
          fur,
        );
      m.membrane([side * 0.092, 1.764, 0.189], [side * 0.245, 1.122, 0.145], [side * 0.341, 0.362, 0.186], plum);
      m.membrane([side * 0.095, 1.763, -0.188], [side * 0.281, 1.129, -0.182], [side * 0.331, 0.309, -0.271], silk);
      m.rod([side * 0.195, 1.233, 0.166], [side * 0.315, 0.29, 0.251], 0.027, 0.029, gold, 6);
      m.rod([side * 0.217, 1.209, -0.13], [side * 0.327, 0.294, -0.284], 0.028, 0.028, gold, 6);
      m.oval(side * 0.198, 0.247, 0.242 + side * 0.074, 0.107, 0.067, 0.139, plum);
    }
    const tail = [
      [0, 0.846, -0.242],
      [0.246, 0.709, -0.526],
      [0.517, 0.658, -0.687],
      [0.781, 0.735, -0.627],
      [0.897, 0.966, -0.488],
      [0.855, 1.099, -0.367],
    ];
    trail(m, tail, [0.088, 0.078, 0.069, 0.061, 0.052, 0.042], fur);
    for (let i = 1; i < tail.length; i++) {
      const ring = tail[i - 1].map((n, k) => n * 0.24 + tail[i][k] * 0.76);
      const radius = 0.097 - i * 0.01;
      m.rod(ring, tail[i], radius, radius, stripe);
    }
  };

  // Los tres incansables comparten hierro negro, óxido y una sola ranura encendida.
  function relentlessArmor(m, { trail, eyes, glow, metal }, bulk, lean, wrists) {
    const iron = metal('#45404a');
    const rust = metal('#91533d');
    const edge = metal('#ba7853');
    const joint = '#423038';
    const hot = glow('#f76f42', 0.82);
    m.oval(0, 0.977, -0.111, 0.323 * bulk, 0.243, 0.235, iron);
    m.form(
      0,
      0.97,
      -0.071,
      [
        [0, 0.289 * bulk, 0.247],
        [0.281, 0.359 * bulk, 0.268],
        [0.573, 0.477 * bulk, 0.32, 0, lean * 0.6],
        [0.732, 0.449 * bulk, 0.29, 0, lean],
        [0.791, 0.323 * bulk, 0.212, 0, lean],
      ],
      iron,
      8,
    );
    m.oval(0, 1.503, 0.188 + lean * 0.73, 0.352 * bulk, 0.174, 0.125, rust);
    m.oval(0, 1.093, 0.148, 0.269 * bulk, 0.116, 0.103, rust);
    m.oval(0, 1.091, 0.269, 0.091, 0.087, 0.054, edge);
    m.form(
      0,
      1.711,
      0.084 + lean,
      [
        [0, 0.166 * bulk, 0.147],
        [0.155, 0.219 * bulk, 0.175],
        [0.338, 0.211 * bulk, 0.16],
        [0.401, 0.131 * bulk, 0.11],
      ],
      iron,
      8,
    );
    m.oval(0, 1.955, 0.237 + lean, 0.194 * bulk, 0.117, 0.069, rust);
    m.oval(0, 1.952, 0.295 + lean, 0.148 * bulk, 0.048, 0.036, joint);
    eyes(m, 0, 1.951, 0.325 + lean, 0.064 * bulk, 0.033, hot);
    m.rod([-0.097 * bulk, 1.949, 0.331 + lean], [0.097 * bulk, 1.949, 0.331 + lean], 0.02, 0.02, hot, 6);
    for (const side of [-1, 1]) {
      const knee = [side * 0.352 * bulk, 0.679, side * 0.204 + lean * 0.5];
      const foot = [side * 0.418 * bulk, 0.268, side * 0.232 - lean * 0.6];
      trail(m, [[side * 0.213 * bulk, 1.013, -0.105], knee, foot], [0.156 * bulk, 0.142 * bulk, 0.107 * bulk], joint);
      m.rod(knee, foot, 0.144 * bulk, 0.108 * bulk, iron, 8);
      m.oval(knee[0], knee[1], knee[2] + 0.084, 0.139 * bulk, 0.14, 0.118, rust);
      m.oval(foot[0], 0.244, foot[2] + 0.082, 0.15 * bulk, 0.081, 0.197, iron);
      const shoulder = [side * 0.438 * bulk, 1.641, lean - 0.049];
      const elbow = [side * 0.641 * bulk, 1.303 + side * 0.08, lean + 0.04];
      const wrist = wrists[side > 0 ? 1 : 0];
      trail(m, [shoulder, elbow, wrist], [0.166 * bulk, 0.131 * bulk, 0.096 * bulk], joint);
      m.oval(...shoulder, 0.251 * bulk, 0.175, 0.217, iron);
      m.oval(shoulder[0], shoulder[1] + 0.072, shoulder[2] + 0.023, 0.23 * bulk, 0.127, 0.201, rust);
      m.oval(shoulder[0] + side * 0.123 * bulk, shoulder[1] + 0.032, shoulder[2] + 0.159, 0.058, 0.052, 0.047, edge);
      m.rod(elbow, wrist, 0.137 * bulk, 0.108 * bulk, iron, 8);
      m.oval(...wrist, 0.108 * bulk, 0.112, 0.1, rust);
      m.rod(
        [side * 0.317 * bulk, 1.58, 0.275 + lean * 0.8],
        [side * 0.137 * bulk, 1.482, 0.31 + lean * 0.8],
        0.032,
        0.024,
        edge,
        6,
      );
    }
    return { iron, rust, edge };
  }

  sculptures['relentless-impaler'] = (m, kit) => {
    const { trail, spike, metal } = kit;
    const wrists = [
      [-0.674, 1.292, 0.285],
      [0.706, 1.558, 0.462],
    ];
    const { iron, rust, edge } = relentlessArmor(m, kit, 1.035, 0.063, wrists);
    const spear = metal('#bd967f');
    for (const side of [-1, 1]) {
      spike(m, [side * 0.457, 1.702, -0.015], [side * 0.731, 2.374, -0.262], 0.12, rust);
      spike(m, [side * 0.617, 1.64, -0.071], [side * 0.971, 2.114, -0.39], 0.085, spear);
    }
    const ferrule = [1.026, 2.013, 0.709];
    m.rod([0.142, 0.506, 0.069], ferrule, 0.054, 0.07, iron, 8);
    m.rod([0.879, 1.781, 0.586], ferrule, 0.084, 0.103, edge, 8);
    const tip = [1.536, 2.838, 1.022];
    beveledBlade(
      m,
      [ferrule, [1.002, 2.229, 0.766], [1.276, 2.442, 0.884], tip, [1.436, 2.424, 0.921], [1.298, 2.099, 0.798]],
      [1.248, 2.274, 0.826, 0.079],
      spear,
      edge,
    );
    for (const side of [-1, 1]) {
      const barb = [ferrule[0] + side * 0.211, ferrule[1] + 0.164, ferrule[2] - side * 0.084];
      trail(m, [ferrule, barb, [barb[0] + 0.201, barb[1] + 0.455, barb[2] + 0.224]], [0.098, 0.071, 0.005], rust);
    }
    spike(m, wrists[0], [-0.912, 1.433, 0.995], 0.106, spear);
    spike(m, [-0.744, 1.281, 0.45], [-0.883, 1.16, 0.971], 0.074, edge);
  };

  sculptures['relentless-juggernaut'] = (m, kit) => {
    const { trail, spike } = kit;
    const wrists = [
      [-0.755, 1.255, 0.448],
      [0.706, 1.391, 0.423],
    ];
    const { iron, rust, edge } = relentlessArmor(m, kit, 1.24, 0.188, wrists);
    for (const side of [-1, 1]) {
      const corner = [side * 0.719, 1.935, 0.224];
      beveledBlade(
        m,
        [
          [side * 0.284, 1.858, 0.249],
          [side * 0.433, 2.14, 0.172],
          [side * 0.73, 2.241, 0.068],
          [side * 0.981, 2.082, 0.144],
          [side * 0.991, 1.733, 0.238],
          [side * 0.668, 1.604, 0.311],
        ],
        [corner[0], corner[1], corner[2], 0.152],
        rust,
        edge,
      );
      trail(
        m,
        [
          [side * 0.214, 2.029, 0.266],
          [side * 0.352, 2.061, 0.427],
          [side * 0.35, 2.235, 0.542],
        ],
        [0.114, 0.095, 0.012],
        iron,
      );
    }

    // Escudo casi del alto del portador, con espolón y una costilla central.
    const outline = [
      [-1.412, 1.97, 0.314],
      [-1.21, 2.171, 0.416],
      [-0.456, 2.039, 0.724],
      [-0.243, 1.782, 0.841],
      [-0.372, 0.765, 0.938],
      [-0.882, 0.356, 0.763],
      [-1.419, 0.722, 0.502],
    ];
    beveledBlade(m, outline, [-0.924, 1.378, 0.684, 0.239], iron, rust);
    for (let i = 0; i < outline.length; i++) {
      const point = outline[i];
      m.rod(point, outline[(i + 1) % outline.length], 0.059, 0.059, edge, 7);
      m.oval(point[0], point[1], point[2] + 0.027, 0.069, 0.069, 0.07, rust);
    }
    const boss = [-0.923, 1.417, 0.937];
    m.rod([-0.93, 0.627, 0.832], [-0.927, 1.914, 0.782], 0.067, 0.067, rust, 6);
    m.oval(...boss, 0.235, 0.232, 0.104, edge);
    spike(m, boss, [-0.967, 1.385, 1.233], 0.154, iron);
    m.rod(wrists[1], [1.088, 1.21, 0.601], 0.151, 0.143, iron, 6);
    m.oval(1.072, 1.213, 0.603, 0.154, 0.146, 0.144, rust);
  };

  sculptures['relentless-slasher'] = (m, kit) => {
    const { spike, metal } = kit;
    const wrists = [
      [-0.711, 1.309, 0.363],
      [0.705, 1.518, 0.374],
    ];
    const { iron, rust, edge } = relentlessArmor(m, kit, 0.924, 0.121, wrists);
    const blade = metal('#afaca7', 0.78);
    for (const side of [-1, 1]) {
      const wrist = wrists[side > 0 ? 1 : 0];
      const profile =
        side > 0
          ? [
              [0.754, 1.598, 0.416],
              [0.956, 1.888, 0.511],
              [1.281, 2.251, 0.654],
              [1.68, 2.469, 0.708],
              [1.454, 2.095, 0.686],
              [1.22, 1.867, 0.58],
              [0.954, 1.436, 0.435],
            ]
          : [
              [0.749, 1.417, 0.407],
              [1.063, 1.387, 0.596],
              [1.413, 1.193, 0.894],
              [1.804, 0.841, 1.101],
              [1.439, 0.931, 1.099],
              [1.066, 1.05, 0.739],
              [0.671, 1.23, 0.372],
            ];
      const ridge = side > 0 ? [1.117, 1.915, 0.566, 0.074] : [-1.113, 1.229, 0.712, 0.077];
      beveledBlade(
        m,
        profile.map(([x, y, z]) => [side * x, y, z]),
        ridge,
        iron,
        blade,
      );
      m.rod(
        wrist,
        profile[1].map((n, k) => (k === 0 ? n * side : n)),
        0.11,
        0.087,
        rust,
        7,
      );
      spike(m, [side * 0.486, 1.72, 0.041], [side * 0.737, 1.812, -0.183], 0.103, rust);
      spike(m, [side * 0.122, 2.095, 0.091], [side * 0.216, 2.252, -0.014], 0.071, edge);
    }
  };

  sculptures.succubus = (m, { trail, spike, eyes, glow }, variant) => {
    const incubus = variant === 'incubus';
    const skin = '#c48688';
    const attire = '#5e1f33';
    const crimson = '#842942';
    const deepPlum = '#351629';
    const wingRib = '#6e2740';
    const wingSkin = '#4f1d32';
    const hair = '#261c2e';
    const charm = glow('#ffb85c', 0.85);

    if (incubus) {
      // Silueta ancha en V: abrigo entallado ciruela/carmesí de cuello alto y pantalones oscuros.
      m.form(
        0,
        0.96,
        -0.02,
        [
          [0, 0.22, 0.15],
          [0.24, 0.2, 0.14],
          [0.52, 0.285, 0.18],
          [0.68, 0.315, 0.185],
          [0.78, 0.22, 0.13],
        ],
        attire,
        10,
      );
      m.oval(0, 1.04, 0.0, 0.225, 0.065, 0.155, crimson);
      m.oval(0, 1.74, -0.04, 0.175, 0.085, 0.12, crimson);
      for (const s of [-1, 1]) {
        m.rod([s * 0.17, 1.7, 0.11], [0, 1.24, 0.18], 0.055, 0.036, crimson, 6);
        m.membrane([s * 0.21, 1.04, -0.06], [s * 0.28, 0.56, -0.22], [0, 0.62, -0.22], attire);
        m.membrane([s * 0.18, 1.02, -0.09], [s * 0.22, 0.58, -0.24], [0, 0.62, -0.22], crimson);
      }
    } else {
      // Silueta reloj de arena: corsé ciruela cubierto y falda larga abierta al frente.
      m.form(
        0,
        0.96,
        -0.02,
        [
          [0, 0.21, 0.145],
          [0.22, 0.125, 0.105],
          [0.44, 0.195, 0.135],
          [0.58, 0.165, 0.115],
          [0.66, 0.105, 0.085],
        ],
        attire,
        10,
      );
      m.oval(0, 1.56, 0.04, 0.122, 0.045, 0.1, crimson);
      m.oval(0, 1.18, 0.01, 0.142, 0.048, 0.118, crimson);
      for (const s of [-1, 1]) {
        m.membrane([s * 0.17, 1.15, -0.02], [s * 0.36, 0.42, -0.08], [s * 0.12, 0.44, -0.25], attire);
        m.membrane([s * 0.16, 1.14, -0.04], [s * 0.34, 0.44, -0.11], [s * 0.12, 0.44, -0.25], crimson);
        m.membrane([0, 1.12, -0.14], [s * 0.12, 0.44, -0.25], [0, 0.4, -0.29], attire);
      }
    }

    // Cabeza, cuello, pelo (abundante en súcubo, corto al ras en íncubo) y cuernos curvos pequeños.
    const headY = incubus ? 1.92 : 1.82;
    m.rod([0, incubus ? 1.7 : 1.58, 0.01], [0, headY - 0.04, 0.06], 0.068, 0.064, skin);
    m.oval(0, headY, 0.08, 0.145, 0.172, 0.14, skin);
    if (incubus) {
      m.oval(0, headY + 0.07, 0.02, 0.142, 0.092, 0.125, hair);
    } else {
      m.oval(0, headY + 0.075, -0.01, 0.155, 0.105, 0.125, hair);
      m.oval(0, headY - 0.08, -0.075, 0.195, 0.23, 0.1, hair);
      m.oval(0, headY - 0.26, -0.11, 0.15, 0.17, 0.08, hair);
    }
    eyes(m, 0, headY + 0.03, 0.215, 0.056, 0.032, charm);

    for (const s of [-1, 1]) {
      trail(
        m,
        incubus
          ? [
              [s * 0.1, headY + 0.09, 0.1],
              [s * 0.2, headY + 0.2, -0.02],
              [s * 0.24, headY + 0.26, -0.15],
            ]
          : [
              [s * 0.085, headY + 0.1, 0.08],
              [s * 0.14, headY + 0.21, 0.01],
              [s * 0.15, headY + 0.28, -0.07],
            ],
        incubus ? [0.052, 0.038, 0.005] : [0.04, 0.028, 0.005],
        horns,
      );

      // Piernas: pantalón oscuro en íncubo, piernas desnudas con botas altas en súcubo.
      const z = s < 0 ? (incubus ? 0.16 : 0.14) : incubus ? -0.16 : -0.14;
      const knee = [s * (incubus ? 0.2 : 0.14), 0.62, z + 0.05];
      const foot = [s * (incubus ? 0.21 : 0.15), 0.24, z];
      trail(
        m,
        [[s * (incubus ? 0.13 : 0.095), 1.0, -0.01], knee, foot],
        incubus ? [0.112, 0.086, 0.07] : [0.086, 0.064, 0.054],
        incubus ? deepPlum : skin,
      );
      if (incubus) {
        m.rod(knee, foot, 0.088, 0.075, deepPlum);
        m.oval(foot[0], 0.23, z + 0.06, 0.092, 0.066, 0.135, attire);
      } else {
        const bootTop = [foot[0] * 0.96, 0.5, z + 0.02];
        m.rod(bootTop, foot, 0.064, 0.056, deepPlum);
        m.oval(foot[0], 0.23, z + 0.055, 0.074, 0.062, 0.125, deepPlum);
      }

      // Brazos y postura característica (sin armas ni armadura).
      const shoulder = [s * (incubus ? 0.31 : 0.195), incubus ? 1.66 : 1.54, -0.02];
      const elbow = incubus
        ? [s * 0.44, s > 0 ? 1.42 : 1.38, 0.04]
        : [s * 0.29, s > 0 ? 1.32 : 1.28, s > 0 ? 0.12 : 0.04];
      const hand = incubus
        ? s > 0
          ? [0.46, 1.32, 0.32]
          : [-0.46, 1.28, 0.24]
        : s > 0
          ? [0.24, 1.5, 0.24]
          : [-0.28, 1.16, 0.12];
      trail(m, [shoulder, elbow, hand], incubus ? [0.095, 0.075, 0.064] : [0.062, 0.052, 0.048], skin);
      m.oval(...shoulder, incubus ? 0.11 : 0.064, incubus ? 0.096 : 0.06, incubus ? 0.105 : 0.064, skin);
      m.oval(...hand, incubus ? 0.068 : 0.056, incubus ? 0.07 : 0.06, incubus ? 0.066 : 0.056, skin);
      m.rod(
        [
          elbow[0] + (hand[0] - elbow[0]) * 0.58,
          elbow[1] + (hand[1] - elbow[1]) * 0.58,
          elbow[2] + (hand[2] - elbow[2]) * 0.58,
        ],
        hand,
        incubus ? 0.072 : 0.054,
        incubus ? 0.066 : 0.05,
        deepPlum,
      );

      // Alas compactas de cuero (más altas y cerradas en íncubo).
      if (incubus) {
        batWing(
          m,
          s,
          [0.15, 1.62, -0.14],
          [0.42, 2.02, -0.24],
          [
            [0.7, 2.24, -0.32],
            [0.72, 1.82, -0.44],
            [0.54, 1.48, -0.4],
            [0.28, 1.38, -0.28],
          ],
          wingRib,
          wingSkin,
        );
      } else {
        batWing(
          m,
          s,
          [0.12, 1.54, -0.13],
          [0.46, 1.84, -0.25],
          [
            [0.78, 1.98, -0.34],
            [0.76, 1.58, -0.44],
            [0.56, 1.28, -0.4],
            [0.3, 1.22, -0.28],
          ],
          wingRib,
          wingSkin,
        );
      }
    }

    // Cola sinuosa con punta de pica (lado opuesto en cada forma).
    const tailSide = incubus ? 1 : -1;
    trail(
      m,
      [
        [0, 1.0, -0.15],
        [tailSide * 0.22, 0.84, -0.36],
        [tailSide * 0.48, 0.72, -0.42],
        [tailSide * 0.62, 0.82, -0.24],
        [tailSide * 0.6, 1.0, -0.1],
      ],
      [0.048, 0.042, 0.036, 0.026, 0.015],
      skin,
    );
    spike(m, [tailSide * 0.6, 0.99, -0.11], [tailSide * 0.54, 1.15, -0.03], 0.055, crimson);
    m.membrane([tailSide * 0.6, 1.0, -0.1], [tailSide * 0.67, 1.06, -0.12], [tailSide * 0.54, 1.15, -0.03], crimson);
    m.membrane([tailSide * 0.6, 1.0, -0.1], [tailSide * 0.52, 1.04, -0.16], [tailSide * 0.54, 1.15, -0.03], crimson);
  };

  sculptures.nightmare = (m, { trail, spike, eyes, glow }) => {
    m.figureScale(1.16);
    const coat = '#1c191e';
    const muscle = '#332d36';
    const ember = glow('#c92a1d', 0.48);
    const flame = glow('#f57c20', 0.68);
    const core = glow('#ffe066', 0.9);
    const smoke = { color: '#2a2630', alpha: 0.36, layered: true };

    // Cuerpo equino dominante negro carbón, sin montura ni bridas.
    m.oval(0, 0.92, -0.26, 0.25, 0.25, 0.34, coat);
    m.oval(0, 0.94, 0.06, 0.25, 0.26, 0.36, coat);
    m.oval(0, 0.98, 0.34, 0.23, 0.25, 0.24, muscle);
    trail(
      m,
      [
        [0, 1.02, 0.34],
        [0, 1.32, 0.48],
        [0, 1.56, 0.56],
      ],
      [0.19, 0.145, 0.115],
      coat,
    );

    // Cabeza equina alzada con ojos y ollares encendidos.
    m.oval(0, 1.58, 0.62, 0.145, 0.15, 0.18, coat);
    m.oval(0, 1.45, 0.83, 0.105, 0.095, 0.19, muscle);
    eyes(m, 0, 1.6, 0.69, 0.095, 0.036, core);
    eyes(m, 0, 1.43, 0.98, 0.056, 0.024, ember);
    for (const s of [-1, 1]) {
      spike(m, [s * 0.09, 1.68, 0.56], [s * 0.13, 1.85, 0.48], 0.042, coat);
    }

    // Patas en galope con cascos oscuros, cernejas de fuego y humo oscuro.
    const legs = [
      [[-0.2, 0.88, -0.38], [-0.22, 0.54, -0.52], [-0.21, 0.23, -0.44], true],
      [[0.2, 0.88, -0.34], [0.22, 0.54, -0.4], [0.21, 0.23, -0.28], true],
      [[0.2, 0.9, 0.32], [0.22, 0.56, 0.38], [0.21, 0.23, 0.44], true],
      [[-0.2, 0.92, 0.34], [-0.23, 0.76, 0.54], [-0.23, 0.48, 0.44], false],
    ];
    for (const [hip, knee, ankle, grounded] of legs) {
      trail(m, [hip, knee, ankle], [0.115, 0.075, 0.06], coat);
      // Casco negro carbón dominante y cerneja flameante compacta hacia atrás.
      m.oval(ankle[0], ankle[1] - 0.015, ankle[2] + 0.035, 0.076, 0.055, 0.09, coat);
      m.oval(ankle[0], ankle[1] + 0.035, ankle[2] - 0.02, 0.064, 0.042, 0.068, ember);
      m.oval(ankle[0], ankle[1] + 0.02, ankle[2] - 0.01, 0.048, 0.032, 0.052, core);
      trail(
        m,
        [
          [ankle[0], ankle[1] + 0.02, ankle[2] - 0.03],
          [ankle[0], ankle[1] + 0.08, ankle[2] - 0.1],
          [ankle[0], ankle[1] + 0.13, ankle[2] - 0.16],
        ],
        [0.048, 0.032, 0.004],
        flame,
      );
      if (grounded) {
        m.oval(ankle[0] - 0.03, 0.23, ankle[2] - 0.07, 0.082, 0.045, 0.09, smoke);
        m.oval(ankle[0] + 0.04, 0.22, ankle[2] - 0.01, 0.072, 0.04, 0.08, smoke);
      }
    }

    // Crin continua de llamas en capas ceñida al arco del cuello hasta la cruz.
    trail(
      m,
      [
        [0, 1.68, 0.52],
        [0, 1.56, 0.46],
        [0, 1.42, 0.39],
        [0, 1.28, 0.3],
        [0, 1.15, 0.18],
      ],
      [0.064, 0.07, 0.068, 0.06, 0.042],
      core,
    );
    trail(
      m,
      [
        [0, 1.74, 0.46],
        [0, 1.63, 0.38],
        [0, 1.49, 0.29],
        [0, 1.34, 0.19],
        [0, 1.2, 0.06],
        [0, 1.13, -0.05],
      ],
      [0.05, 0.064, 0.068, 0.062, 0.046, 0.012],
      flame,
    );
    trail(
      m,
      [
        [0, 1.79, 0.41],
        [0, 1.69, 0.31],
        [0, 1.56, 0.21],
        [0, 1.41, 0.1],
        [0, 1.26, -0.03],
        [0, 1.15, -0.14],
      ],
      [0.036, 0.054, 0.06, 0.056, 0.042, 0.008],
      ember,
    );

    // Cola esbelta en llamas ondeando hacia atrás.
    trail(
      m,
      [
        [0, 1.0, -0.52],
        [-0.04, 1.02, -0.7],
        [-0.08, 0.99, -0.88],
        [-0.12, 1.02, -1.04],
        [-0.15, 1.06, -1.16],
      ],
      [0.078, 0.062, 0.042, 0.022, 0.004],
      ember,
    );
    trail(
      m,
      [
        [0, 1.0, -0.52],
        [-0.02, 1.0, -0.68],
        [-0.05, 0.97, -0.84],
        [-0.08, 0.99, -0.98],
      ],
      [0.062, 0.048, 0.028, 0.004],
      flame,
    );
    trail(
      m,
      [
        [0, 1.0, -0.52],
        [0, 0.98, -0.66],
        [-0.02, 0.96, -0.78],
      ],
      [0.048, 0.034, 0.004],
      core,
    );
  };

  sculptures['hell-hound'] = (m, { trail, spike, eyes, glow, bone }) => {
    const hide = '#262226';
    const coat = '#3d353a';
    const horn = '#1c191e';
    const molten = glow('#c92a1d', 0.52);
    const fire = glow('#ff9926', 0.72);
    const eyeGlow = glow('#ffe066', 0.92);

    // Cuerpo robusto color obsidiana / negro ceniza para destacar sobre piedra.
    m.oval(0, 0.66, -0.24, 0.25, 0.22, 0.3, hide);
    m.oval(0, 0.78, 0.18, 0.3, 0.27, 0.34, coat);
    trail(
      m,
      [
        [0, 0.8, 0.32],
        [0, 0.94, 0.5],
      ],
      [0.22, 0.17],
      hide,
    );

    // Cabeza ancha, fauces ardientes y ojos amarillo-naranja brillantes.
    m.oval(0, 0.98, 0.54, 0.195, 0.175, 0.2, hide);
    m.oval(0, 0.95, 0.73, 0.135, 0.088, 0.16, coat);
    m.oval(0, 0.8, 0.7, 0.115, 0.055, 0.14, hide);
    m.oval(0, 0.88, 0.72, 0.095, 0.052, 0.11, molten);
    eyes(m, 0, 1.03, 0.68, 0.115, 0.044, eyeGlow);

    // Colmillos, lengua de brasa corta, cuernos curvos y orejas.
    trail(
      m,
      [
        [0, 0.87, 0.76],
        [0, 0.86, 0.88],
        [0, 0.88, 0.97],
      ],
      [0.05, 0.036, 0.005],
      fire,
    );
    for (const s of [-1, 1]) {
      spike(m, [s * 0.085, 0.91, 0.83], [s * 0.085, 0.83, 0.84], 0.02, bone);
      spike(m, [s * 0.075, 0.83, 0.8], [s * 0.075, 0.89, 0.81], 0.018, bone);
      trail(
        m,
        [
          [s * 0.11, 1.1, 0.52],
          [s * 0.18, 1.2, 0.4],
          [s * 0.22, 1.24, 0.3],
        ],
        [0.05, 0.036, 0.005],
        horn,
      );
      spike(m, [s * 0.15, 1.04, 0.48], [s * 0.24, 1.13, 0.36], 0.052, coat);

      // Costillas de brasa incandescente ceñidas al costado del torso.
      for (const [z, yTop, yBot] of [
        [0.18, 0.84, 0.65],
        [0.04, 0.82, 0.63],
        [-0.1, 0.78, 0.61],
      ]) {
        trail(
          m,
          [
            [s * 0.22, yTop, z],
            [s * 0.275, (yTop + yBot) * 0.5, z + 0.015],
            [s * 0.23, yBot, z + 0.025],
          ],
          [0.018, 0.02, 0.014],
          molten,
        );
      }
    }

    // Melena y cresta dorsal fundida en rojo-naranja recorriendo cuello y lomo.
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [0, 1.08, 0.44],
          [s * 0.2, 1.02, 0.36],
          [s * 0.26, 0.87, 0.28],
        ],
        [0.06, 0.062, 0.04],
        molten,
      );
    }
    trail(
      m,
      [
        [0, 1.11, 0.46],
        [0, 1.08, 0.28],
        [0, 1.02, 0.1],
        [0, 0.94, -0.08],
        [0, 0.88, -0.26],
        [0, 0.82, -0.44],
      ],
      [0.068, 0.078, 0.07, 0.06, 0.05, 0.034],
      molten,
    );
    trail(
      m,
      [
        [0, 1.15, 0.42],
        [0, 1.13, 0.24],
        [0, 1.06, 0.06],
        [0, 0.98, -0.12],
        [0, 0.9, -0.3],
        [0, 0.84, -0.46],
      ],
      [0.044, 0.054, 0.048, 0.04, 0.03, 0.01],
      fire,
    );

    // Cuatro patas musculosas con garras y pequeños penachos de llama atrás.
    for (const s of [-1, 1]) {
      const frontLead = s < 0 ? 0.12 : -0.04;
      const hindLead = s > 0 ? 0.08 : -0.06;
      const fHip = [s * 0.24, 0.74, 0.26];
      const fKnee = [s * 0.27, 0.46, 0.34 + frontLead * 0.5];
      const fPaw = [s * 0.26, 0.22, 0.32 + frontLead];
      trail(m, [fHip, fKnee, fPaw], [0.12, 0.082, 0.068], coat);
      m.oval(fPaw[0], 0.21, fPaw[2] + 0.04, 0.086, 0.055, 0.115, hide);

      const bHip = [s * 0.22, 0.68, -0.32];
      const bHock = [s * 0.25, 0.42, -0.44 + hindLead * 0.4];
      const bPaw = [s * 0.24, 0.22, -0.34 + hindLead];
      trail(m, [bHip, bHock, bPaw], [0.115, 0.078, 0.064], hide);
      m.oval(bPaw[0], 0.21, bPaw[2] + 0.04, 0.082, 0.052, 0.11, hide);

      for (const paw of [fPaw, bPaw]) {
        for (const dx of [-0.04, 0, 0.04]) {
          spike(m, [paw[0] + dx, 0.21, paw[2] + 0.12], [paw[0] + dx, 0.19, paw[2] + 0.18], 0.018, horn);
        }
        spike(m, [paw[0], 0.25, paw[2] - 0.02], [paw[0], 0.36, paw[2] - 0.12], 0.036, molten);
        spike(m, [paw[0], 0.24, paw[2] - 0.01], [paw[0], 0.32, paw[2] - 0.09], 0.024, fire);
      }
    }

    // Cola de obsidiana con penacho de fuego en la punta.
    trail(
      m,
      [
        [0, 0.7, -0.48],
        [-0.14, 0.64, -0.66],
        [-0.3, 0.64, -0.76],
        [-0.36, 0.72, -0.78],
      ],
      [0.068, 0.048, 0.032, 0.02],
      hide,
    );
    spike(m, [-0.35, 0.71, -0.78], [-0.46, 0.89, -0.86], 0.046, molten);
    spike(m, [-0.36, 0.72, -0.78], [-0.43, 0.84, -0.84], 0.032, fire);
  };

  sculptures.orthon = (m, { trail, spike, eyes, glow, metal }) => {
    const iron = metal('#43464d', 0.75, 0.28);
    const darkIron = metal('#2d3036', 0.68, 0.34);
    const brass = metal('#b88a3b', 0.82, 0.24);
    const skin = '#8a393c';
    const face = '#a24a4c';
    const horn = '#2c252b';
    const eyeGlow = glow('#ffbd4a', 0.92);

    // Torso ancho y pesado en media armadura de hierro oscuro con ribetes de latón.
    m.oval(0, 1.0, -0.04, 0.35, 0.22, 0.22, darkIron);
    m.form(
      0,
      1.02,
      -0.02,
      [
        [0, 0.34, 0.22],
        [0.22, 0.36, 0.24],
        [0.48, 0.46, 0.28],
        [0.68, 0.48, 0.27],
        [0.8, 0.32, 0.2],
      ],
      iron,
      10,
    );
    // Cinturón grueso y peto con arnés en V de latón.
    m.oval(0, 1.06, 0.0, 0.37, 0.08, 0.24, darkIron);
    m.oval(0, 1.07, 0.24, 0.11, 0.085, 0.05, brass);
    m.oval(0, 1.48, 0.24, 0.12, 0.1, 0.05, brass);
    for (const s of [-1, 1]) {
      m.rod([s * 0.36, 1.68, 0.18], [0, 1.42, 0.28], 0.055, 0.04, brass, 6);
      m.membrane([s * 0.34, 1.05, 0.16], [s * 0.42, 0.66, 0.2], [s * 0.14, 0.68, 0.22], darkIron);
      m.rod([s * 0.42, 0.66, 0.2], [s * 0.14, 0.68, 0.22], 0.032, 0.032, brass, 6);
    }

    // Gola alta de hierro, cabeza de piel ceniza-carmesí y cuernos frontales cortos y curvos.
    m.oval(0, 1.81, 0.02, 0.28, 0.11, 0.23, darkIron);
    m.oval(0, 1.98, 0.07, 0.21, 0.21, 0.19, skin);
    m.oval(0, 1.93, 0.2, 0.17, 0.14, 0.12, face);
    m.oval(0, 1.88, 0.26, 0.13, 0.07, 0.08, darkIron);
    eyes(m, 0, 2.02, 0.25, 0.088, 0.042, eyeGlow);

    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.12, 2.08, 0.18],
          [s * 0.23, 2.18, 0.21],
          [s * 0.27, 2.27, 0.1],
        ],
        [0.068, 0.048, 0.006],
        horn,
      );

      // Postura ancha con grebas de hierro y rodilleras de latón.
      const z = s < 0 ? 0.16 : -0.14;
      const knee = [s * 0.34, 0.66, z + 0.08];
      const foot = [s * 0.38, 0.26, z];
      trail(m, [[s * 0.22, 1.02, -0.02], knee, foot], [0.165, 0.135, 0.11], skin);
      m.oval(...knee, 0.145, 0.125, 0.125, brass);
      m.rod(knee, foot, 0.135, 0.125, iron);
      m.oval(foot[0], 0.25, z + 0.09, 0.155, 0.095, 0.195, darkIron);

      // Hombreras masivas con ribete de latón y brazos musculosos.
      const shoulder = [s * 0.49, 1.66, -0.02];
      const elbow = [s * 0.56, 1.32, 0.14];
      const hand = s > 0 ? [0.22, 1.28, 0.34] : [-0.08, 1.34, 0.64];
      trail(m, [shoulder, elbow, hand], [0.15, 0.12, 0.095], skin);
      m.oval(...shoulder, 0.24, 0.2, 0.22, iron);
      m.oval(shoulder[0], 1.74, 0.0, 0.21, 0.07, 0.19, brass);
      m.rod(elbow, hand, 0.118, 0.105, iron);
      m.oval(...hand, 0.098, 0.096, 0.1, darkIron);
    }

    // Ballesta pesada mecánica de latón sostenida al frente (sin lanza ni alas).
    const butt = [0.24, 1.27, 0.28];
    const railEnd = [-0.14, 1.38, 0.86];
    const prodMount = [-0.08, 1.37, 0.78];
    const leftCam = [-0.54, 1.41, 0.5];
    const rightCam = [0.42, 1.33, 0.72];
    const lock = [0.06, 1.34, 0.46];
    m.rod(butt, railEnd, 0.082, 0.068, darkIron, 6);
    m.rod([0.08, 1.32, 0.46], railEnd, 0.072, 0.062, brass, 6);
    m.oval(0.18, 1.32, 0.44, 0.085, 0.09, 0.085, brass);
    trail(
      m,
      [leftCam, [-0.34, 1.4, 0.7], prodMount, [0.18, 1.36, 0.8], rightCam],
      [0.048, 0.064, 0.074, 0.064, 0.048],
      brass,
    );
    m.oval(...leftCam, 0.075, 0.062, 0.075, darkIron);
    m.oval(...rightCam, 0.075, 0.062, 0.075, darkIron);
    m.rod(leftCam, lock, 0.02, 0.02, iron, 5);
    m.rod(rightCam, lock, 0.02, 0.02, iron, 5);
    spike(m, [0.0, 1.36, 0.58], [-0.18, 1.41, 1.05], 0.042, metal('#ced4dc'));
  };

  sculptures['barbed-devil'] = (m, { trail, spike, eyes, glow, metal }) => {
    const hide = '#9e2a2b';
    const ochre = '#c94a38';
    const shade = '#6d1e23';
    const barb = '#dfd5be';
    const ironBarb = metal('#969ca3', 0.68, 0.3);
    const eyeGlow = glow('#ffd257', 0.92);

    // Cuerpo encorvado hacia adelante, sin alas ni lanza.
    m.oval(0, 0.88, -0.14, 0.24, 0.22, 0.22, shade);
    m.form(
      0,
      0.88,
      -0.1,
      [
        [0, 0.22, 0.17],
        [0.2, 0.24, 0.19],
        [0.42, 0.29, 0.24],
        [0.58, 0.24, 0.2],
      ],
      hide,
      10,
    );
    m.oval(0, 1.36, 0.04, 0.27, 0.21, 0.23, hide);
    m.oval(0, 1.24, 0.19, 0.22, 0.17, 0.13, ochre);

    // Cabeza baja proyectada al frente, hocico ocre y ojos amarillos.
    m.oval(0, 1.54, 0.26, 0.175, 0.165, 0.18, hide);
    m.oval(0, 1.48, 0.39, 0.125, 0.085, 0.12, ochre);
    m.oval(0, 1.41, 0.42, 0.1, 0.036, 0.07, '#2d161b');
    eyes(m, 0, 1.58, 0.42, 0.082, 0.038, eyeGlow);

    for (const s of [-1, 1]) {
      // Púas en la cabeza y cuello.
      spike(m, [s * 0.09, 1.65, 0.26], [s * 0.17, 1.84, 0.1], 0.052, barb);
      spike(m, [s * 0.13, 1.55, 0.2], [s * 0.28, 1.66, 0.04], 0.046, ironBarb);

      // Brazos largos con púas en antebrazos y garras desnudas al frente.
      const shoulder = [s * 0.28, 1.38, 0.06];
      const elbow = [s * 0.46, 1.18, 0.14];
      const hand = [s * 0.4, 1.04 + s * 0.06, 0.42];
      trail(m, [shoulder, elbow, hand], [0.105, 0.082, 0.068], hide);
      m.oval(...shoulder, 0.135, 0.125, 0.125, ochre);
      m.oval(...hand, 0.08, 0.082, 0.082, ochre);
      for (const dx of [-0.048, 0, 0.048]) {
        spike(
          m,
          [hand[0] + dx, hand[1] - 0.02, hand[2] + 0.05],
          [hand[0] + dx * 1.4, hand[1] - 0.08, hand[2] + 0.19],
          0.028,
          barb,
        );
      }

      // Púas erizadas en hombros, espalda y antebrazos.
      for (const [x, y, z, dx, dy, dz, r, mat] of [
        [0.24, 1.46, 0.05, 0.2, 0.24, -0.06, 0.058, barb],
        [0.34, 1.36, 0.08, 0.24, 0.14, -0.08, 0.052, ironBarb],
        [0.44, 1.19, 0.16, 0.2, 0.08, -0.1, 0.048, barb],
        [0.43, 1.1, 0.28, 0.18, 0.06, -0.06, 0.042, ironBarb],
        [0.14, 1.44, -0.08, 0.14, 0.26, -0.18, 0.06, barb],
        [0.12, 1.24, -0.16, 0.16, 0.2, -0.22, 0.054, ironBarb],
        [0.1, 1.02, -0.22, 0.14, 0.14, -0.22, 0.048, barb],
      ]) {
        spike(m, [s * x, y, z], [s * (x + dx), y + dy, z + dz], r, mat);
      }

      // Piernas ágiles acechantes con garras.
      const z = s < 0 ? 0.14 : -0.14;
      const knee = [s * 0.24, 0.62, z + 0.14];
      const hock = [s * 0.25, 0.42, z - 0.08];
      const foot = [s * 0.26, 0.22, z + 0.04];
      trail(m, [[s * 0.15, 0.88, -0.12], knee, hock, foot], [0.12, 0.088, 0.066, 0.056], shade);
      m.oval(foot[0], 0.22, z + 0.1, 0.086, 0.054, 0.115, hide);
      for (const dx of [-0.04, 0.04]) {
        spike(m, [foot[0] + dx, 0.21, z + 0.18], [foot[0] + dx, 0.19, z + 0.28], 0.024, barb);
      }
    }

    // Cresta central de púas en el lomo encorvado.
    for (const [y, z, dy, dz, r] of [
      [1.5, 0.06, 0.26, -0.12, 0.062],
      [1.36, -0.08, 0.24, -0.16, 0.058],
      [1.16, -0.18, 0.2, -0.18, 0.052],
    ]) {
      spike(m, [0, y, z], [0, y + dy, z + dz], r, barb);
    }

    // Cola larga erizada de púas curvándose hacia atrás.
    const tail = [
      [0, 0.88, -0.24],
      [-0.2, 0.72, -0.48],
      [-0.48, 0.62, -0.6],
      [-0.68, 0.72, -0.52],
      [-0.74, 0.9, -0.36],
    ];
    trail(m, tail, [0.082, 0.066, 0.052, 0.038, 0.014], hide);
    for (const [x, y, z] of tail.slice(1, -1)) {
      spike(m, [x, y, z], [x - 0.08, y + 0.2, z - 0.08], 0.044, barb);
      spike(m, [x, y, z], [x + 0.08, y + 0.06, z - 0.16], 0.036, ironBarb);
    }
    spike(m, tail.at(-1), [-0.76, 1.08, -0.26], 0.048, barb);
  };

  sculptures['soul-beacon'] = (m, { glow, metal }) => {
    const darkIron = metal('#282a30', 0.62, 0.38);
    const iron = metal('#3d4048', 0.72, 0.3);
    const brass = metal('#b88a3b', 0.82, 0.24);
    const crystal = glow('#c0392b', 0.68);
    const core = glow('#ff6b6b', 0.92);

    // Zócalo escalonado de hierro oscuro con bandas de latón.
    m.form(
      0,
      0.19,
      0,
      [
        [0, 0.44, 0.44],
        [0.14, 0.42, 0.42],
        [0.15, 0.34, 0.34],
        [0.28, 0.32, 0.32],
      ],
      darkIron,
      4,
    );
    m.form(
      0,
      0.45,
      0,
      [
        [0, 0.33, 0.33],
        [0.06, 0.33, 0.33],
      ],
      brass,
      4,
    );

    // Fuste inferior del obelisco y banda rúnica de latón.
    m.form(
      0,
      0.5,
      0,
      [
        [0, 0.28, 0.28],
        [0.44, 0.23, 0.23],
      ],
      iron,
      4,
    );
    m.form(
      0,
      0.7,
      0,
      [
        [0, 0.275, 0.275],
        [0.07, 0.27, 0.27],
      ],
      brass,
      4,
    );

    // Cuatro puntales arquitectónicos finos alrededor de la cámara abierta del cristal.
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        m.rod([sx * 0.28, 0.46, sz * 0.28], [sx * 0.24, 0.96, sz * 0.24], 0.042, 0.036, darkIron, 6);
        m.rod([sx * 0.24, 0.94, sz * 0.24], [sx * 0.23, 1.68, sz * 0.23], 0.032, 0.028, darkIron, 6);
        m.oval(sx * 0.24, 0.96, sz * 0.24, 0.044, 0.036, 0.044, brass);
        m.oval(sx * 0.23, 1.66, sz * 0.23, 0.042, 0.036, 0.042, brass);
      }
    }

    // Núcleo de cristal carmesí facetado prominente en el centro del obelisco.
    m.form(
      0,
      0.96,
      0,
      [
        [0, 0.05, 0.05],
        [0.22, 0.21, 0.21],
        [0.48, 0.21, 0.21],
        [0.72, 0.05, 0.05],
      ],
      crystal,
      6,
    );
    m.oval(0, 1.32, 0, 0.145, 0.21, 0.145, core);

    // Corona superior de latón y aguja piramidal limpia de obelisco (sin detalles tipo ojos).
    m.form(
      0,
      1.66,
      0,
      [
        [0, 0.25, 0.25],
        [0.07, 0.25, 0.25],
      ],
      brass,
      4,
    );
    m.form(
      0,
      1.72,
      0,
      [
        [0, 0.22, 0.22],
        [0.18, 0.17, 0.17],
        [0.54, 0.015, 0.015],
      ],
      iron,
      4,
    );
  };
})(globalThis);
