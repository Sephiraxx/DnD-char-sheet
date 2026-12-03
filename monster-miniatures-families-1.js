/* Arquetipos de infernales, feéricos, celestiales y aberraciones. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const mirror = ([x, y, z], side) => [side * x, y, z];
  const between = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t);

  // Lámina con nervadura y dos caras visibles, para plumas, hojas y alas de insecto.
  function vane(m, root, tip, width, color, edge = color, cover) {
    const mid = between(root, tip, 0.48);
    const a = mid.map((n, i) => n + width[i]);
    const b = mid.map((n, i) => n - width[i]);
    const keel = [mid[0], mid[1] + 0.033, mid[2] + 0.047];
    m.membrane(root, a, keel, cover ?? color);
    m.membrane(root, keel, b, cover ?? edge);
    m.membrane(tip, keel, a, color);
    m.membrane(tip, b, keel, edge);
    m.membrane(root, b, a, cover ?? edge);
    m.membrane(tip, a, b, color);
  }

  function featherFan(m, side, root, wrist, tips, cover, feathers) {
    const a = mirror(root, side);
    const b = mirror(wrist, side);
    m.rod(a, b, 0.126, 0.056, cover, 8);
    for (const [i, tip] of tips.entries()) {
      const joint = between(b, a, 0.04 + i * 0.112);
      const end = mirror(tip, side);
      const width = mirror([0.062 - i * 0.004, 0.09, 0.073], side);
      vane(m, joint, end, width, feathers[i % feathers.length], feathers[(i + 1) % feathers.length], cover);
    }
  }

  sculptures.devil = (m, { trail, spike, eyes, glow, metal }) => {
    const hide = '#a84f37';
    const chest = '#bc684b';
    const horn = '#53342d';
    const iron = metal('#57555a');
    const copper = metal('#b87947');
    const blade = metal('#ced1bf');
    m.form(
      0,
      0.91,
      -0.075,
      [
        [0, 0.23, 0.165],
        [0.26, 0.205, 0.151],
        [0.52, 0.33, 0.216],
        [0.68, 0.25, 0.162],
      ],
      hide,
      10,
    );
    m.oval(0, 1.31, 0.108, 0.242, 0.216, 0.09, chest);
    m.oval(0, 0.99, -0.056, 0.258, 0.087, 0.205, iron);
    m.oval(0, 0.985, 0.157, 0.077, 0.067, 0.042, copper);
    m.form(
      0,
      0.64,
      0.12,
      [
        [0, 0.124, 0.092],
        [0.16, 0.2, 0.087],
        [0.34, 0.206, 0.052],
      ],
      '#653023',
      8,
    );
    m.rod([0, 1.49, -0.008], [0, 1.68, 0.118], 0.112, 0.1, hide);
    m.oval(0, 1.742, 0.127, 0.174, 0.192, 0.158, hide);
    m.oval(0, 1.65, 0.231, 0.125, 0.097, 0.097, chest);
    m.oval(0, 1.731, 0.277, 0.049, 0.057, 0.066, '#8b3b2a');
    eyes(m, 0, 1.781, 0.271, 0.082, 0.041, glow('#ffc366'));
    for (const side of [-1, 1]) {
      trail(
        m,
        [
          [0.112, 1.855, 0.124],
          [0.229, 1.992, 0.011],
          [0.329, 2.116, -0.19],
          [0.378, 2.267, -0.235],
        ].map(p => mirror(p, side)),
        [0.078, 0.063, 0.038, 0.004],
        horn,
      );
      spike(m, [side * 0.133, 1.75, 0.13], [side * 0.267, 1.806, 0.052], 0.07, hide);
      const z = side < 0 ? 0.29 : -0.29;
      const knee = [side * 0.28, 0.614, z + 0.108];
      const ankle = [side * 0.335, 0.287, z];
      trail(m, [[side * 0.132, 1, -0.065], knee, ankle], [0.135, 0.111, 0.077], hide);
      m.oval(...knee, 0.112, 0.109, 0.111, iron);
      m.oval(ankle[0], 0.262, z + 0.072, 0.117, 0.086, 0.163, horn);
      const shoulder = [side * 0.299, 1.49, -0.041];
      const elbow = [side * 0.436, side > 0 ? 1.26 : 1.16, 0.08];
      const hand = side > 0 ? [0.47, 1.462, 0.451] : [-0.23, 1.035, 0.42];
      trail(m, [shoulder, elbow, hand], [0.115, 0.087, 0.07], hide);
      m.oval(...shoulder, 0.149, 0.133, 0.136, side < 0 ? iron : chest);
      m.rod(between(elbow, hand, 0.51), hand, 0.091, 0.072, copper);
      m.oval(...hand, 0.08, 0.093, 0.084, hide);

      const wingRoot = [side * 0.16, 1.46, -0.249];
      const wrist = [side * 0.72, 1.95, -0.413];
      const tips = [
        [1.19, 1.92, -0.53],
        [1.035, 1.29, -0.65],
        [0.687, 0.99, -0.648],
        [0.28, 1.13, -0.433],
      ].map(p => mirror(p, side));
      m.membrane(wingRoot, wrist, tips.at(-1), '#914731');
      m.rod(wingRoot, wrist, 0.082, 0.043, hide);
      for (let i = 1; i < tips.length; i++) {
        const notch = between(between(tips[i - 1], tips[i], 0.52), wrist, 0.29);
        m.membrane(wrist, tips[i - 1], notch, '#b45c49');
        m.membrane(wrist, notch, tips[i], '#8b3b35');
        spike(m, wrist, tips[i - 1], 0.038, hide);
      }
      spike(m, wrist, [side * 0.774, 2.079, -0.46], 0.043, horn);
    }
    trail(
      m,
      [
        [0, 0.993, -0.197],
        [-0.258, 0.708, -0.546],
        [-0.54, 0.534, -0.598],
        [-0.829, 0.577, -0.293],
        [-0.836, 0.755, 0.003],
      ],
      [0.079, 0.066, 0.058, 0.041, 0.026],
      hide,
    );
    spike(m, [-0.836, 0.745, -0.026], [-0.76, 1.017, 0.192], 0.093, horn);
    spike(m, [-0.835, 0.817, 0.036], [-1.005, 0.759, 0.079], 0.05, horn);

    const haft = [-0.71, 0.745, 0.399];
    const socket = [0.814, 1.674, 0.466];
    m.rod(haft, socket, 0.039, 0.041, '#613930', 7);
    m.rod(between(haft, socket, 0.88), socket, 0.055, 0.06, copper);
    const tip = [1.317, 2.123, 0.487];
    const heel = [0.65, 1.997, 0.385];
    const edge = [1.098, 2.047, 0.458];
    const ridge = [0.984, 1.844, 0.566];
    m.membrane(socket, heel, ridge, iron);
    m.membrane(heel, edge, ridge, blade);
    m.membrane(edge, tip, ridge, blade);
    m.membrane(tip, socket, ridge, copper);
    m.membrane(socket, tip, edge, blade);
    m.membrane(edge, heel, socket, iron);
    spike(m, socket, [1.019, 1.589, 0.474], 0.072, blade);
  };

  sculptures.demon = (m, { trail, spike, eyes, glow }) => {
    const hide = '#7c8f54';
    const belly = '#a4a76a';
    const chitin = '#65466f';
    const ridge = '#906884';
    const ivory = '#d5c695';
    m.oval(-0.038, 0.792, -0.107, 0.467, 0.351, 0.368, hide);
    m.oval(0.063, 1.205, -0.042, 0.571, 0.413, 0.421, chitin);
    m.oval(0.024, 0.989, 0.196, 0.375, 0.375, 0.284, belly);
    for (const [i, x] of [-0.27, 0.03, 0.34].entries()) {
      m.oval(x, 1.406, -0.243, 0.164, 0.252, 0.237, i === 1 ? ridge : chitin);
      spike(m, [x, 1.506, -0.332], [x + 0.13, 1.78 - i * 0.098, -0.5], 0.101, ridge);
    }
    m.oval(-0.071, 1.322, 0.345, 0.296, 0.259, 0.295, hide);
    m.oval(-0.079, 1.246, 0.547, 0.248, 0.135, 0.143, '#533c56');
    m.oval(-0.07, 1.192, 0.53, 0.237, 0.106, 0.183, hide);
    m.oval(-0.061, 1.327, 0.573, 0.18, 0.09, 0.103, belly);
    eyes(m, -0.066, 1.397, 0.563, 0.144, 0.047, glow('#f0cf5e'));
    for (const side of [-1, 1]) {
      const x = -0.07 + side * 0.193;
      trail(
        m,
        [
          [x, 1.196, 0.595],
          [x + side * 0.063, 1.31, 0.662],
          [x + side * 0.082, 1.445 + side * 0.029, 0.629],
        ],
        [0.063, 0.047, 0.005],
        ivory,
      );
      const z = side < 0 ? 0.285 : -0.15;
      trail(
        m,
        [
          [side * 0.273, 0.835, -0.056],
          [side * 0.482, 0.54, z + 0.116],
          [side * 0.499, 0.292, z],
        ],
        [0.219, 0.182, 0.127],
        hide,
      );
      m.oval(side * 0.503, 0.247, z + 0.1, 0.178, 0.075, 0.199, chitin);
      for (const dx of [-0.084, 0.045, 0.132])
        spike(m, [side * 0.503 + dx, 0.252, z + 0.211], [side * 0.503 + dx * 1.2, 0.213, z + 0.341], 0.048, ivory);
    }

    // Una pinza pesada de caparazón y una garra larga de piel desnuda.
    trail(
      m,
      [
        [0.465, 1.335, -0.104],
        [0.689, 1.052, -0.077],
        [0.825, 0.819, 0.35],
      ],
      [0.224, 0.178, 0.185],
      chitin,
    );
    m.oval(0.52, 1.388, -0.127, 0.27, 0.19, 0.227, ridge);
    m.oval(0.839, 0.81, 0.341, 0.219, 0.152, 0.196, chitin);
    trail(
      m,
      [
        [0.992, 0.831, 0.417],
        [1.134, 0.786, 0.58],
        [1.04, 0.729, 0.786],
      ],
      [0.144, 0.108, 0.005],
      ridge,
    );
    trail(
      m,
      [
        [0.769, 0.753, 0.468],
        [0.762, 0.704, 0.644],
        [0.908, 0.729, 0.778],
      ],
      [0.114, 0.073, 0.006],
      chitin,
    );
    trail(
      m,
      [
        [-0.454, 1.276, -0.033],
        [-0.658, 0.872, -0.051],
        [-0.78, 0.539, 0.312],
      ],
      [0.187, 0.131, 0.121],
      hide,
    );
    m.oval(-0.79, 0.527, 0.349, 0.155, 0.116, 0.135, belly);
    for (const [i, x] of [-0.946, -0.815, -0.688].entries())
      trail(
        m,
        [
          [x, 0.51, 0.356],
          [x - 0.069, 0.466 + i * 0.035, 0.528],
          [x - 0.024, 0.397, 0.613 + i * 0.046],
        ],
        [0.071, 0.055, 0.004],
        i === 1 ? ivory : chitin,
      );
  };
  sculptures.yugoloth = (m, { trail, spike, eyes, glow, metal }) => {
    const shell = '#44354f';
    const enamel = '#6d5280';
    const rim = '#a17ab1';
    const joints = '#302b39';
    const bronze = metal('#bc9d71');
    const blade = metal('#c2d5ce');
    m.oval(0, 1.079, -0.031, 0.249, 0.311, 0.211, joints);
    m.oval(0, 1.592, -0.031, 0.345, 0.277, 0.251, shell);
    for (const [i, y] of [0.946, 1.118, 1.29, 1.462].entries())
      m.oval(0, y, 0.132, 0.175 + i * 0.026, 0.094, 0.113, i % 2 ? enamel : shell);
    for (const side of [-1, 1]) {
      for (const [i, y] of [1.083, 1.295, 1.51, 1.701].entries())
        vane(
          m,
          [side * 0.034, y + 0.106, -0.208],
          [side * (0.219 + i * 0.035), y - 0.173, -0.256],
          [side * 0.103, -0.039, 0],
          enamel,
          shell,
        );
      const z = side < 0 ? 0.196 : -0.165;
      const knee = [side * 0.31, 0.651, z + 0.143];
      const hock = [side * 0.321, 0.385, z - 0.097];
      trail(
        m,
        [[side * 0.161, 1.033, -0.025], knee, hock, [side * 0.387, 0.242, z + 0.046]],
        [0.114, 0.111, 0.061, 0.071],
        shell,
      );
      m.oval(...knee, 0.109, 0.14, 0.113, enamel);
      spike(m, [side * 0.385, 0.252, z + 0.014], [side * 0.446, 0.213, z + 0.271], 0.074, enamel);
    }
    const arms = [
      [
        [-0.3, 1.681, -0.116],
        [-0.59, 1.79, -0.152],
        [-0.721, 1.894, 0.139],
        [-0.899, 2.468, 0.216],
      ],
      [
        [0.306, 1.685, -0.134],
        [0.596, 1.805, -0.09],
        [0.721, 1.679, 0.155],
        [1.069, 2.106, 0.235],
      ],
      [
        [-0.249, 1.41, 0.053],
        [-0.464, 1.205, 0.147],
        [-0.609, 1.247, 0.421],
        [-0.886, 0.863, 0.597],
      ],
      [
        [0.254, 1.399, 0.057],
        [0.506, 1.195, 0.09],
        [0.66, 1.183, 0.409],
        [0.952, 0.831, 0.543],
      ],
    ];
    for (const [i, [shoulder, elbow, hand, tip]] of arms.entries()) {
      trail(m, [shoulder, elbow, hand], [0.099, 0.067, 0.055], joints);
      m.oval(...shoulder, 0.161, 0.146, 0.147, enamel);
      const cuff = between(elbow, hand, 0.62);
      m.rod(elbow, cuff, 0.086, 0.07, shell, 6);
      m.rod(cuff, hand, 0.072, 0.062, rim, 6);
      m.oval(...hand, 0.084, 0.077, 0.088, shell);
      const collar = between(hand, tip, 0.25);
      m.rod(between(hand, tip, -0.24), collar, 0.037, 0.042, bronze);
      const spread = [i % 2 ? -0.116 : 0.116, i < 2 ? 0.04 : 0.08, 0.039];
      m.rod(
        collar.map((n, axis) => n - spread[axis]),
        collar.map((n, axis) => n + spread[axis]),
        0.027,
        0.027,
        bronze,
        6,
      );
      vane(m, collar, tip, spread, blade, '#7f99ae');
    }
    m.oval(0, 1.939, 0.067, 0.194, 0.226, 0.178, shell);
    m.oval(0, 2.02, 0.137, 0.158, 0.138, 0.134, enamel);
    spike(m, [0, 2.044, 0.104], [0, 2.24, -0.09], 0.097, rim);
    eyes(m, 0, 1.984, 0.22, 0.123, 0.052, glow('#e9a973'));
    for (const side of [-1, 1]) {
      trail(
        m,
        [
          [0.143, 1.922, 0.173],
          [0.231, 1.813, 0.316],
          [0.127, 1.736, 0.402],
          [0.048, 1.803, 0.362],
        ].map(p => mirror(p, side)),
        [0.061, 0.063, 0.042, 0.004],
        '#bd96c4',
      );
    }
  };

  sculptures.rakshasa = (m, { trail, spike, eyes, metal }) => {
    const silk = '#17594a';
    const fold = '#388370';
    const shadow = '#123d36';
    const gold = metal('#d6ad59');
    const fur = '#bf7838';
    const cream = '#eed6a6';
    const stripe = '#51352c';
    m.form(
      0,
      0.21,
      -0.029,
      [
        [0, 0.34, 0.253],
        [0.12, 0.329, 0.24],
        [0.52, 0.262, 0.196],
        [0.88, 0.199, 0.154],
      ],
      silk,
      11,
    );
    m.form(
      0,
      0.21,
      -0.029,
      [
        [0, 0.345, 0.26],
        [0.057, 0.339, 0.255],
        [0.086, 0.332, 0.249],
      ],
      gold,
      11,
    );
    m.form(
      0,
      1.07,
      -0.014,
      [
        [0, 0.208, 0.164],
        [0.21, 0.225, 0.175],
        [0.49, 0.316, 0.176],
        [0.58, 0.252, 0.128],
      ],
      silk,
      10,
    );
    m.oval(0, 1.102, -0.018, 0.231, 0.078, 0.183, gold);
    m.rod([-0.185, 1.099, 0.143], [-0.22, 0.295, 0.178], 0.031, 0.053, fold, 6);
    m.rod([0.038, 1.073, 0.166], [0.072, 0.286, 0.229], 0.031, 0.043, gold, 6);
    m.rod([0.171, 0.999, -0.129], [0.229, 0.282, -0.208], 0.054, 0.066, fold, 6);
    m.rod([-0.219, 1.591, 0.117], [0.021, 1.289, 0.181], 0.049, 0.039, gold, 6);
    m.rod([0.224, 1.589, 0.118], [0.021, 1.289, 0.181], 0.05, 0.039, gold, 6);
    m.oval(0.018, 1.294, 0.219, 0.048, 0.063, 0.024, '#83c6ae');
    m.oval(0, 1.652, 0.017, 0.116, 0.143, 0.111, cream);
    m.oval(0, 1.895, 0.071, 0.231, 0.235, 0.189, fur);
    m.oval(0, 1.771, 0.222, 0.136, 0.084, 0.091, cream);
    m.oval(0, 1.882, 0.23, 0.07, 0.094, 0.085, fur);
    m.oval(0, 1.849, 0.315, 0.064, 0.041, 0.049, stripe);
    eyes(m, 0, 1.944, 0.244, 0.105, 0.038, '#dbd18b');
    for (const side of [-1, 1]) {
      const ear = [side * 0.161, 2.069, 0.014];
      m.oval(...ear, 0.082, 0.095, 0.055, stripe);
      m.oval(ear[0], ear[1], 0.058, 0.046, 0.058, 0.025, fur);
      m.oval(side * 0.126, 1.814, 0.209, 0.109, 0.09, 0.089, cream);
      m.oval(side * 0.05, 1.827, 0.287, 0.062, 0.062, 0.059, cream);
      for (const y of [1.869, 1.967, 2.048])
        m.rod([side * 0.026, y + 0.032, y > 2 ? 0.205 : 0.229], [side * 0.177, y, 0.19], 0.008, 0.024, stripe, 5);
      m.rod([side * 0.191, 1.959, 0.13], [side * 0.167, 1.968, -0.076], 0.034, 0.022, stripe, 5);
      m.rod([side * 0.178, 1.857, 0.148], [side * 0.158, 1.852, -0.092], 0.029, 0.015, stripe, 5);
      trail(
        m,
        [
          [side * 0.09, 2.095, 0.068],
          [side * 0.075, 2.089, -0.062],
          [side * 0.103, 2.009, -0.124],
        ],
        [0.027, 0.034, 0.018],
        stripe,
      );

      const elbow = [side * 0.467, side < 0 ? 1.23 : 1.341, -0.045];
      const wrist = [side * 0.55, side < 0 ? 1.139 : 1.527, 0.252];
      trail(m, [[side * 0.243, 1.531, -0.022], elbow, wrist], [0.136, 0.119, 0.101], side < 0 ? fold : silk);
      m.rod(between(elbow, wrist, 0.79), wrist, 0.114, 0.106, gold);
      // Palmas hacia fuera, con los pulgares en el borde exterior.
      const hand = [side * 0.562, wrist[1] + 0.056, 0.321];
      m.oval(...hand, 0.079, 0.083, 0.057, fur);
      spike(m, [side * 0.607, hand[1], 0.323], [side * 0.733, hand[1] + 0.046, 0.377], 0.035, cream);
      for (const dx of [-0.061, 0, 0.055])
        spike(m, [hand[0] + dx, hand[1] + 0.037, 0.344], [hand[0] + dx * 1.33, hand[1] + 0.177, 0.406], 0.031, fur);
      m.oval(side * 0.197, 0.251, 0.217, 0.093, 0.063, 0.136, shadow);
    }
  };

  sculptures.hag = (m, { trail, spike, eyes, glow }) => {
    const skin = '#849681';
    const nose = '#a6a782';
    const hair = '#b4aca1';
    const shadow = '#706d69';
    const wool = '#64576e';
    const fringe = '#96808a';
    const skirt = '#493d48';
    m.form(
      0,
      0.22,
      -0.08,
      [
        [0, 0.258, 0.199],
        [0.139, 0.292, 0.223],
        [0.458, 0.267, 0.186],
        [0.773, 0.213, 0.145],
      ],
      skirt,
      9,
    );
    m.oval(-0.05, 1.103, -0.122, 0.285, 0.379, 0.252, wool);
    m.oval(0, 1.371, -0.098, 0.349, 0.263, 0.26, wool);
    m.oval(0.029, 1.301, 0.12, 0.19, 0.209, 0.116, fringe);
    m.oval(0.04, 1.222, 0.211, 0.059, 0.052, 0.039, '#dec083');
    m.rod([0, 1.411, 0.036], [0.006, 1.539, 0.291], 0.099, 0.093, skin);
    m.oval(0.006, 1.605, 0.289, 0.152, 0.176, 0.155, skin);
    m.oval(0.004, 1.484, 0.391, 0.099, 0.079, 0.083, skin);
    m.rod([-0.076, 1.525, 0.448], [0.074, 1.527, 0.447], 0.02, 0.024, '#51414b', 5);
    trail(
      m,
      [
        [0.006, 1.631, 0.406],
        [0.018, 1.581, 0.59],
        [0.017, 1.503, 0.563],
      ],
      [0.054, 0.049, 0.012],
      nose,
    );
    eyes(m, 0.002, 1.642, 0.421, 0.084, 0.033, glow('#eac483', 0.53));
    m.oval(0.004, 1.747, 0.239, 0.165, 0.091, 0.152, hair);
    for (const side of [-1, 1]) {
      const shoulder = [side * 0.265, 1.33, -0.035];
      const elbow = [side * 0.437, side < 0 ? 0.969 : 0.991, 0.014];
      const hand = [side * (side < 0 ? 0.561 : 0.381), side < 0 ? 0.924 : 1.145, side < 0 ? 0.407 : 0.512];
      trail(m, [shoulder, elbow, hand], [0.114, 0.069, 0.056], skin);
      m.oval(...shoulder, 0.152, 0.138, 0.127, wool);
      m.oval(...hand, 0.083, 0.079, 0.074, nose);
      for (const [i, dx] of [-0.06, -0.014, 0.046].entries()) {
        const knuckle = [hand[0] + dx * 1.57, hand[1] - 0.083 - i * 0.015, hand[2] + 0.175 - i * 0.018];
        m.rod([hand[0] + dx, hand[1], hand[2] + 0.03], knuckle, 0.034, 0.025, skin);
        spike(m, knuckle, [knuckle[0] + side * 0.02, knuckle[1] - 0.113, knuckle[2] + 0.043], 0.03, '#d7cdc0');
      }
      for (const [i, z] of [0.37, 0.255, 0.163, 0.059, -0.037].entries()) {
        const lock = [side * (0.093 + i * 0.01), 1.756 - i * 0.016, z - 0.046];
        trail(
          m,
          [
            lock,
            [side * (0.167 + i * 0.018), 1.519, z - 0.022],
            [side * (0.147 + 0.039 * i), 1.151 + i * 0.058, z + 0.008],
          ],
          [0.035, 0.029, 0.004],
          i % 2 ? shadow : hair,
        );
      }
      for (const [i, z] of [-0.25, -0.095, 0.063, 0.16].entries())
        vane(
          m,
          [side * 0.222, 1.356, z],
          [side * (0.431 - i * 0.015), 0.943 + 0.039 * i, z - 0.062],
          [side * 0.057, 0.025, 0.05],
          wool,
          fringe,
        );
      m.oval(side * 0.162, 0.227, side < 0 ? 0.21 : 0.128, 0.102, 0.06, 0.132, '#716059');
    }
  };
  sculptures.angel = (m, { trail, eyes, glow, metal }) => {
    const skin = '#95b6cc';
    const hair = '#d4dfed';
    const linen = '#e0e7df';
    const mantle = '#527698';
    const silver = metal('#adc6d5');
    const halo = glow('#e9edbb', 0.47);
    m.form(
      0,
      0.88,
      -0.017,
      [
        [0, 0.233, 0.159],
        [0.28, 0.188, 0.139],
        [0.62, 0.288, 0.173],
        [0.706, 0.238, 0.133],
      ],
      linen,
      10,
    );
    m.form(
      0,
      0.56,
      0.021,
      [
        [0, 0.321, 0.197],
        [0.16, 0.266, 0.176],
        [0.53, 0.212, 0.16],
      ],
      mantle,
      10,
    );
    m.oval(0, 1.081, 0.001, 0.235, 0.06, 0.185, silver);
    m.rod([-0.225, 1.547, 0.108], [0.162, 1.121, 0.167], 0.066, 0.06, mantle, 7);
    m.oval(-0.225, 1.546, 0.151, 0.061, 0.061, 0.032, halo);
    m.rod([0, 1.565, 0.027], [0, 1.751, 0.054], 0.093, 0.08, skin);
    m.oval(0, 1.821, 0.067, 0.153, 0.187, 0.149, skin);
    m.oval(0, 1.807, 0.172, 0.118, 0.131, 0.068, '#b9d0dc');
    m.oval(0, 1.929, 0.022, 0.162, 0.103, 0.157, hair);
    m.oval(-0.016, 1.814, -0.066, 0.139, 0.162, 0.097, '#9eaec5');
    eyes(m, 0, 1.851, 0.225, 0.067, 0.026, glow('#eff6dc', 0.7));
    const crownPoint = i => {
      const a = (i * Math.PI) / 8;
      return [Math.cos(a) * 0.214, 2.109 + Math.sin(a) * 0.062, -0.022 + Math.sin(a) * 0.193];
    };
    for (let i = 0; i < 16; i++) m.rod(crownPoint(i), crownPoint(i + 1), 0.022, 0.022, halo, 5);
    for (const side of [-1, 1]) {
      const z = side < 0 ? 0.144 : -0.07;
      const knee = [side * 0.173, 0.591, z + 0.032];
      const ankle = [side * 0.186, 0.272, z];
      trail(m, [[side * 0.137, 1.046, 0], knee, ankle], [0.115, 0.087, 0.061], skin);
      m.rod(knee, ankle, 0.08, 0.069, silver);
      m.oval(ankle[0], 0.251, z + 0.069, 0.08, 0.064, 0.135, mantle);
      const shoulder = [side * 0.253, 1.523, 0.013];
      const elbow = [side * 0.405, side < 0 ? 1.228 : 1.28, 0.049];
      const hand = side < 0 ? [-0.438, 1.146, 0.222] : [0.487, 1.461, 0.361];
      trail(m, [shoulder, elbow, hand], [0.103, 0.076, 0.061], skin);
      m.oval(...shoulder, 0.135, 0.108, 0.13, linen);
      m.rod(between(elbow, hand, 0.54), hand, 0.071, 0.061, silver);
      m.oval(...hand, 0.076, 0.074, 0.077, skin);
      featherFan(
        m,
        side,
        [0.148, 1.48, -0.245],
        [0.793, 1.888, -0.413],
        [
          [1.268, 1.987, -0.505],
          [1.231, 1.71, -0.662],
          [1.112, 1.464, -0.741],
          [0.931, 1.266, -0.744],
          [0.771, 1.134, -0.699],
          [0.592, 1.073, -0.576],
          [0.433, 1.087, -0.457],
        ],
        '#edf1e7',
        ['#f6f3e6', '#d0dce2', '#f1ece2'],
      );
    }
    const head = [0.65, 1.965, 0.39];
    const haft = [0.348, 1.028, 0.322];
    m.rod(haft, head, 0.049, 0.048, silver, 8);
    m.oval(...head, 0.107, 0.147, 0.111, glow('#e3e9c7', 0.66));
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      const x = head[0] + Math.cos(a) * 0.103;
      const z = head[2] + Math.sin(a) * 0.103;
      m.rod([x - 0.035, 1.85, z], [x + 0.029, 2.106, z], 0.037, 0.027, silver, 5);
    }
  };

  sculptures.couatl = (m, { trail, spike, eyes, glow }) => {
    const scales = '#387e80';
    const mint = '#88bc9c';
    const belly = '#e5c883';
    const blue = '#317b9e';
    const crest = '#df8250';
    const coil = [
      [0.16, 0.473, 0.391],
      [-0.173, 0.438, 0.626],
      [-0.509, 0.408, 0.566],
      [-0.701, 0.375, 0.282],
      [-0.717, 0.356, -0.058],
      [-0.46, 0.355, -0.387],
      [-0.083, 0.368, -0.531],
      [0.328, 0.403, -0.447],
      [0.574, 0.441, -0.192],
      [0.657, 0.505, 0.138],
      [0.598, 0.634, 0.344],
      [0.372, 0.768, 0.318],
      [0.127, 0.932, 0.149],
      [-0.029, 1.156, 0.076],
      [-0.014, 1.373, 0.173],
      [0.004, 1.49, 0.343],
    ];
    trail(
      m,
      coil,
      [0.022, 0.056, 0.083, 0.103, 0.129, 0.154, 0.176, 0.188, 0.198, 0.193, 0.184, 0.168, 0.146, 0.128, 0.105, 0.119],
      scales,
    );
    trail(
      m,
      [
        [0.583, 0.612, 0.447],
        [0.351, 0.763, 0.438],
        [0.112, 0.929, 0.282],
        [-0.03, 1.154, 0.2],
        [-0.018, 1.363, 0.265],
        [0, 1.48, 0.405],
      ],
      [0.066, 0.098, 0.099, 0.084, 0.063, 0.064],
      belly,
    );
    for (const [i, p] of coil.slice(2, -2).entries()) {
      const [x, y, z] = p;
      vane(
        m,
        [x, y + 0.148, z],
        [x * 1.18, y + 0.235 + i * 0.004, z - 0.154],
        [0.059, 0.021, 0.036],
        i % 2 ? mint : blue,
      );
    }
    for (const side of [-1, 1]) {
      featherFan(
        m,
        side,
        [0.098, 1.16, 0.005],
        [0.715, 1.718, -0.093],
        [
          [1.37, 1.844, -0.277],
          [1.324, 1.525, -0.384],
          [1.209, 1.29, -0.457],
          [1.049, 1.103, -0.518],
          [0.853, 0.945, -0.538],
          [0.65, 0.849, -0.472],
          [0.465, 0.829, -0.391],
          [0.263, 0.855, -0.284],
        ],
        mint,
        ['#705caf', '#5681ba', '#4cafb0', '#8eb751', '#e4c757', '#de884a', '#b6576a', '#916498'],
      );
      vane(m, [side * 0.074, 1.514, 0.214], [side * 0.336, 1.663, 0.018], [side * 0.039, 0.068, 0.031], crest, belly);
      vane(m, [side * 0.032, 1.546, 0.181], [side * 0.164, 1.798, -0.038], [side * 0.044, 0.032, 0.033], crest, blue);
    }
    m.oval(0.001, 1.518, 0.322, 0.147, 0.113, 0.159, blue);
    m.oval(0.001, 1.463, 0.449, 0.104, 0.045, 0.121, belly);
    m.oval(0.001, 1.515, 0.449, 0.113, 0.065, 0.139, mint);
    eyes(m, 0, 1.561, 0.438, 0.106, 0.048, glow('#ffcb69', 0.62));
    eyes(m, 0, 1.543, 0.573, 0.05, 0.017, '#2b546c');
    spike(m, [0.009, 1.465, 0.547], [0.051, 1.466, 0.676], 0.026, '#ac5f79');
  };

  sculptures.dryad = (m, { trail, eyes, glow }) => {
    const bark = '#8c5234';
    const heartwood = '#c68d56';
    const roots = '#654331';
    const leaf = '#698653';
    const shoots = '#bbbc65';
    const moss = '#34583a';
    m.form(
      0,
      0.907,
      -0.022,
      [
        [0, 0.197, 0.142],
        [0.251, 0.139, 0.115, -0.029],
        [0.461, 0.169, 0.146],
        [0.644, 0.221, 0.15],
        [0.725, 0.134, 0.105],
      ],
      bark,
      9,
    );
    m.oval(0, 1.442, 0.094, 0.174, 0.166, 0.093, heartwood);
    m.oval(0, 1.001, -0.006, 0.223, 0.135, 0.169, moss);
    m.rod([0.028, 1.589, 0.016], [0.039, 1.779, 0.036], 0.073, 0.069, bark);
    m.oval(0.039, 1.829, 0.058, 0.143, 0.183, 0.143, bark);
    m.oval(0.041, 1.812, 0.158, 0.115, 0.13, 0.081, heartwood);
    m.oval(0.041, 1.831, 0.222, 0.031, 0.045, 0.042, heartwood);
    eyes(m, 0.042, 1.854, 0.227, 0.058, 0.028, glow('#dfe695', 0.57));
    m.oval(0.019, 1.938, -0.009, 0.162, 0.137, 0.154, moss);
    for (const side of [-1, 1]) {
      const z = side < 0 ? 0.124 : -0.104;
      const knee = [side * 0.199, 0.641, z + 0.099];
      const stem = [side * 0.199, 0.301, z - 0.016];
      trail(m, [[side * 0.111, 0.99, -0.041], knee, stem], [0.104, 0.075, 0.059], bark);
      m.rod([knee[0] - 0.036, 0.543, knee[2] + 0.042], [stem[0], 0.27, stem[2] + 0.061], 0.033, 0.024, heartwood, 6);
      for (const [i, dx] of [-0.155, 0.034, 0.184].entries())
        trail(
          m,
          [stem, [stem[0] + dx * 0.55, 0.245, z + 0.098], [stem[0] + dx, 0.205, z + 0.255 - i * 0.055]],
          [0.045, 0.026, 0.004],
          roots,
        );

      const shoulder = [side * 0.182, 1.545, -0.008];
      const elbow = [side * 0.338, side < 0 ? 1.264 : 1.432, side < 0 ? 0.073 : 0.137];
      const hand = side < 0 ? [-0.48, 1.171, 0.287] : [0.531, 1.619, 0.304];
      trail(m, [shoulder, elbow, hand], [0.087, 0.053, 0.044], bark);
      m.oval(...hand, 0.064, 0.077, 0.052, heartwood);
      for (const dx of [-0.047, 0.002, 0.046])
        m.rod(
          [hand[0] + dx, hand[1], hand[2]],
          [hand[0] + dx * 1.6, hand[1] + side * 0.099, hand[2] + 0.068],
          0.022,
          0.005,
          heartwood,
          6,
        );
      vane(m, shoulder, [side * 0.355, 1.595, 0.106], [side * 0.041, 0.059, -0.036], shoots, leaf);
      for (const [i, z] of [-0.16, 0.017, 0.115, 0.235].entries())
        vane(
          m,
          [side * 0.095, 1.07, z * 0.61],
          [side * (0.278 - i * 0.039), 0.731 + i * 0.047, z + 0.052],
          [side * 0.063, 0.01, 0.031],
          i % 2 ? leaf : shoots,
          moss,
        );
    }

    // Mechones de follaje y brotes claros que se abren hacia un costado.
    const bough = [
      [0.054, 1.977, -0.051],
      [-0.169, 1.867, -0.169],
      [-0.298, 1.638, -0.301],
      [-0.44, 1.377, -0.433],
      [-0.515, 1.176, -0.433],
    ];
    trail(m, bough, [0.118, 0.123, 0.093, 0.057, 0.006], moss);
    for (const [i, p] of bough.entries()) {
      const [x, y, z] = p;
      vane(m, p, [x - 0.264, y - 0.197, z + 0.056], [0.05, -0.097, 0.053], shoots, leaf);
      vane(m, p, [x + 0.28, y - 0.345, z - 0.22], [0.077, 0.035, -0.076], leaf, moss);
      vane(m, p, [x + 0.117, y - 0.36, z + 0.103], [0.048, 0.036, 0.087], shoots, leaf);
    }
    vane(m, [0.08, 1.982, 0.054], [0.275, 2.143, 0.015], [0.044, -0.044, 0.057], shoots, leaf);
    vane(m, [0.026, 1.989, 0.079], [-0.118, 2.105, 0.075], [0.036, -0.058, 0.042], '#bbc366', leaf);
  };

  sculptures.pixie = (m, { stand, trail, glow }) => {
    const skin = '#ca9b75';
    const dress = '#ae5368';
    const petals = '#e0a376';
    const hair = '#d69144';
    const glint = glow('#fedc8f', 0.82);
    stand(m, 1.02, 0, -0.06);
    m.oval(0, 1.073, -0.049, 0.117, 0.143, 0.088, dress);
    m.oval(0.005, 1.278, -0.014, 0.117, 0.17, 0.087, dress);
    m.oval(0.005, 1.289, 0.056, 0.081, 0.112, 0.056, petals);
    m.oval(0.012, 1.525, 0.052, 0.124, 0.133, 0.117, skin);
    m.oval(0.016, 1.62, 0.012, 0.137, 0.092, 0.115, hair);
    m.oval(-0.061, 1.684, -0.04, 0.083, 0.076, 0.085, hair);
    m.oval(0.014, 1.271, 0.113, 0.043, 0.048, 0.019, glint);
    for (const side of [-1, 1]) {
      const hand = [side * 0.324, side < 0 ? 1.288 : 1.434, side < 0 ? 0.161 : 0.226];
      trail(m, [[side * 0.086, 1.378, 0], [side * 0.221, 1.31, 0.059], hand], [0.046, 0.035, 0.031], skin);
      const knee = [side * 0.112, 0.88, side < 0 ? 0.087 : -0.047];
      trail(
        m,
        [[side * 0.068, 1.081, -0.046], knee, [side * 0.194, side < 0 ? 0.687 : 0.817, side < 0 ? 0.026 : -0.244]],
        [0.057, 0.039, 0.015],
        skin,
      );
      vane(m, [side * 0.071, 1.236, 0.044], [side * 0.191, 1.008, 0.034], [side * 0.045, 0.028, 0.037], petals, dress);

      const hinge = [side * 0.06, 1.373, -0.066];
      const upper = [side * 0.854, 1.82, -0.411];
      const lower = [side * 0.731, 1.123, -0.643];
      vane(m, hinge, upper, [side * 0.054, -0.124, -0.017], glow('#b6e6d9', 0.47), '#64b8bd');
      vane(m, hinge, lower, [side * 0.054, -0.105, 0.048], glow('#a4d9e6', 0.43), '#719ead');
      m.rod(hinge, between(hinge, upper, 0.85), 0.016, 0.009, '#def3db', 5);
      m.rod(hinge, between(hinge, lower, 0.78), 0.015, 0.008, '#bfdfec', 5);
    }
    m.oval(0.377, 1.479, 0.258, 0.062, 0.062, 0.051, glint);
    m.oval(0.482, 1.553, 0.259, 0.027, 0.033, 0.027, glint);
    m.oval(0.303, 1.577, 0.314, 0.026, 0.024, 0.025, glint);
  };
  sculptures.satyr = (m, { trail, spike, eyes }) => {
    const skin = '#bb805c';
    const fur = '#906142';
    const hoof = '#4a3934';
    const hair = '#623e31';
    const vest = '#496b85';
    const piping = '#81a1af';
    const horn = '#cfb38a';
    m.oval(0, 0.985, -0.073, 0.207, 0.206, 0.178, fur);
    m.form(
      0,
      1.02,
      -0.013,
      [
        [0, 0.171, 0.125],
        [0.232, 0.192, 0.153],
        [0.53, 0.246, 0.159],
        [0.597, 0.191, 0.114],
      ],
      vest,
      10,
    );
    m.oval(0, 1.394, 0.109, 0.104, 0.172, 0.073, skin);
    m.rod([-0.092, 1.575, 0.127], [-0.079, 1.159, 0.154], 0.038, 0.034, piping, 6);
    m.rod([0.113, 1.575, 0.131], [0.063, 1.159, 0.158], 0.037, 0.035, piping, 6);
    m.rod([0, 1.579, 0.013], [0, 1.73, 0.062], 0.087, 0.08, skin);
    m.oval(0.013, 1.823, 0.102, 0.154, 0.18, 0.144, skin);
    m.oval(0.015, 1.936, 0.04, 0.178, 0.122, 0.151, hair);
    m.oval(0.015, 1.835, 0.232, 0.046, 0.063, 0.056, skin);
    spike(m, [0.03, 1.727, 0.208], [0.023, 1.601, 0.251], 0.075, hair);
    eyes(m, 0.015, 1.87, 0.229, 0.063, 0.025, '#e9c483');
    spike(m, [0, 1.021, -0.169], [-0.046, 1.113, -0.413], 0.092, hair);
    for (const side of [-1, 1]) {
      trail(
        m,
        [
          [0.096, 1.964, 0.054],
          [0.158, 2.059, 0.02],
          [0.188, 2.107, -0.117],
          [0.199, 2.161, -0.152],
        ].map(p => mirror(p, side)),
        [0.063, 0.047, 0.029, 0.004],
        horn,
      );
      spike(m, [side * 0.122, 1.833, 0.043], [side * 0.264, 1.882, -0.015], 0.065, skin);
      const z = side < 0 ? 0.198 : -0.137;
      const knee = [side * 0.204, 0.737, z + 0.092];
      const hock = [side * 0.235, 0.46, z - 0.174];
      const foot = [side * 0.262, side < 0 ? 0.231 : 0.258, z];
      trail(m, [[side * 0.112, 1.057, -0.057], knee, hock, foot], [0.142, 0.113, 0.068, 0.063], fur);
      m.oval(...knee, 0.114, 0.133, 0.12, '#ae774a');
      for (const dx of [-0.045, 0.045]) m.oval(foot[0] + dx, foot[1], z + 0.059, 0.049, 0.054, 0.101, hoof);
      const shoulder = [side * 0.218, 1.53, -0.01];
      const elbow = [side * 0.381, side < 0 ? 1.375 : 1.313, 0.133];
      const hand = side < 0 ? [-0.222, 1.515, 0.372] : [0.208, 1.418, 0.447];
      trail(m, [shoulder, elbow, hand], [0.103, 0.071, 0.056], skin);
      m.oval(...hand, 0.071, 0.073, 0.073, skin);
    }
    // Tubos de caña escalonados, unidos por dos ligaduras.
    for (let i = 0; i < 6; i++) {
      const x = -0.185 + i * 0.072;
      const z = 0.409 + i * 0.019;
      const y = 1.688 - i * 0.03;
      m.rod([x + 0.02, y - 0.237 + i * 0.02, z + 0.039], [x, y, z], 0.047, 0.04, i % 2 ? '#be8e46' : '#e2b46b', 7);
      m.oval(x, y + 0.014, z, 0.021, 0.012, 0.023, hoof);
    }
    m.rod([-0.179, 1.585, 0.454], [0.198, 1.441, 0.553], 0.034, 0.025, '#684331', 6);
    m.rod([-0.173, 1.507, 0.46], [0.204, 1.383, 0.556], 0.026, 0.022, '#684331', 6);
  };

  sculptures.slaad = (m, { trail, spike, eyes, glow }) => {
    const hide = '#ad453d';
    const ridge = '#c26750';
    const dark = '#682c3a';
    const throat = '#cf9160';
    const claw = '#e7ca98';
    m.oval(0, 0.862, -0.082, 0.508, 0.438, 0.404, hide);
    m.oval(0, 0.813, 0.158, 0.399, 0.35, 0.294, throat);
    m.oval(0.009, 1.201, 0.039, 0.575, 0.35, 0.379, hide);
    m.oval(0.011, 1.283, 0.301, 0.496, 0.252, 0.308, ridge);
    m.oval(0.015, 1.152, 0.493, 0.423, 0.103, 0.188, dark);
    m.oval(0.017, 1.121, 0.484, 0.452, 0.08, 0.166, throat);
    eyes(m, 0.012, 1.305, 0.61, 0.095, 0.023, dark);
    for (const side of [-1, 1]) {
      const brow = [side * 0.309, 1.459, 0.237];
      m.oval(...brow, 0.189, 0.201, 0.169, hide);
      m.oval(side * 0.345, 1.473, 0.387, 0.097, 0.084, 0.06, glow('#f5b660', 0.63));
      m.oval(side * 0.361, 1.477, 0.441, 0.026, 0.065, 0.02, dark);
      m.rod([side * 0.111, 1.251, 0.592], [side * 0.414, 1.214, 0.499], 0.041, 0.063, ridge, 7);
      for (const [i, x] of [0.15, 0.239, 0.325].entries()) {
        const z = 0.655 - 0.035 * i;
        spike(m, [side * x, 1.228 - i * 0.012, z], [side * (x - 0.019), 1.145, z + 0.004], 0.033, claw);
      }
      const z = side < 0 ? 0.245 : -0.179;
      const knee = [side * 0.486, 0.55, z + 0.177];
      const foot = [side * 0.576, 0.263, z - 0.009];
      trail(m, [[side * 0.238, 0.822, -0.131], knee, foot], [0.242, 0.193, 0.122], hide);
      m.oval(...knee, 0.197, 0.173, 0.224, ridge);
      m.oval(foot[0], 0.25, foot[2] + 0.112, 0.174, 0.078, 0.221, dark);
      for (const dx of [-0.111, -0.015, 0.087])
        spike(m, [foot[0] + dx, 0.252, foot[2] + 0.173], [foot[0] + dx * 1.4, 0.213, foot[2] + 0.385], 0.053, claw);

      const shoulder = [side * 0.477, 1.157, -0.048];
      const elbow = [side * 0.709, side < 0 ? 0.777 : 0.983, side < 0 ? 0.065 : 0.017];
      const hand = [side * 0.843, side < 0 ? 0.631 : 0.924, side < 0 ? 0.369 : 0.586];
      trail(m, [shoulder, elbow, hand], [0.169, 0.125, 0.102], hide);
      m.oval(...shoulder, 0.213, 0.189, 0.188, ridge);
      m.oval(...hand, 0.132, 0.109, 0.127, hide);
      for (const [i, dx] of [-0.083, 0.016, 0.103].entries()) {
        const tip = [hand[0] + dx * 1.56, hand[1] - 0.108 + i * 0.01, hand[2] + 0.308 - i * 0.041];
        trail(
          m,
          [[hand[0] + dx, hand[1], hand[2] + 0.057], between(hand, tip, 0.58), tip],
          [0.056, 0.048, 0.005],
          claw,
        );
      }
    }
    for (const [x, y, z, radius] of [
      [-0.333, 1.287, -0.316, 0.107],
      [-0.139, 1.363, -0.301, 0.122],
      [0.088, 1.37, -0.308, 0.124],
      [0.294, 1.295, -0.331, 0.101],
      [-0.206, 1.052, -0.41, 0.094],
      [0.111, 1.043, -0.454, 0.098],
    ])
      m.oval(x, y, z, radius, radius * 0.75, radius * 0.76, ridge);
  };

  sculptures.otyugh = (m, { trail, spike, glow }) => {
    const hide = '#897d6b';
    const stone = '#a79a84';
    const dirt = '#6c6054';
    const welt = '#8b665d';
    const maw = '#422d32';
    const tooth = '#d6c7a2';
    m.oval(0, 0.899, -0.101, 0.566, 0.486, 0.456, hide);
    m.oval(0.013, 1.071, -0.161, 0.45, 0.364, 0.427, dirt);
    m.oval(0, 0.975, 0.276, 0.531, 0.328, 0.296, welt);
    m.oval(0, 0.987, 0.467, 0.444, 0.248, 0.155, maw);
    m.oval(0.009, 0.888, 0.552, 0.31, 0.102, 0.072, '#714349');
    m.oval(0.004, 1.206, 0.396, 0.403, 0.062, 0.183, hide);
    m.oval(0, 0.757, 0.37, 0.365, 0.078, 0.135, hide);
    for (const [i, x] of [-0.352, -0.243, -0.126, 0.008, 0.144, 0.265, 0.354].entries()) {
      const arch = 1 - Math.abs(x) * 1.7;
      const z = 0.536 + arch * 0.058;
      spike(m, [x, 1.079 + arch * 0.119, z], [x + 0.014, 1.04 - (i % 3) * 0.034, z + 0.016], 0.047, tooth);
      spike(
        m,
        [x * 0.944, 0.866 - arch * 0.073, z - 0.012],
        [x + 0.025, 0.939 + (i % 2) * 0.029, z + 0.018],
        0.041,
        tooth,
      );
    }
    const legs = [
      [
        [-0.309, 0.701, 0.111],
        [-0.568, 0.498, 0.229],
        [-0.646, 0.26, 0.291],
      ],
      [
        [0.321, 0.722, 0.066],
        [0.564, 0.423, 0.224],
        [0.609, 0.261, 0.43],
      ],
      [
        [-0.015, 0.738, -0.336],
        [0.034, 0.494, -0.645],
        [0.148, 0.261, -0.699],
      ],
    ];
    for (const [hip, knee, foot] of legs) {
      trail(m, [hip, knee, foot], [0.188, 0.137, 0.105], dirt);
      m.oval(...knee, 0.142, 0.129, 0.132, hide);
      m.oval(...foot, 0.133, 0.086, 0.138, hide);
      for (const dx of [-0.075, 0.059])
        spike(m, [foot[0] + dx, 0.251, foot[2] + 0.076], [foot[0] + dx * 1.28, 0.202, foot[2] + 0.2], 0.05, stone);
    }
    const tentacles = [
      [
        [-0.367, 1.037, -0.191],
        [-0.603, 1.208, -0.195],
        [-0.802, 1.554, -0.224],
        [-0.947, 1.716, -0.072],
        [-0.984, 1.735, 0.211],
      ],
      [
        [0.426, 0.996, -0.227],
        [0.652, 1.079, -0.16],
        [0.906, 1.126, 0.047],
        [1.078, 1.271, 0.289],
        [1.016, 1.482, 0.387],
      ],
    ];
    for (const points of tentacles) {
      trail(m, points, [0.147, 0.122, 0.095, 0.069, 0.098], hide);
      const [x, y, z] = points.at(-1);
      m.oval(x, y, z, 0.139, 0.111, 0.158, welt);
      for (const [dx, dy, dz] of [
        [-0.18, 0.08, 0.117],
        [0.125, 0.124, 0.145],
        [0.009, -0.057, 0.238],
        [0.05, -0.17, 0.067],
      ])
        spike(m, [x + dx * 0.29, y + dy * 0.32, z + dz * 0.32], [x + dx, y + dy, z + dz], 0.049, tooth);
    }
    trail(
      m,
      [
        [-0.09, 1.208, -0.291],
        [-0.079, 1.491, -0.364],
        [0.107, 1.735, -0.195],
        [0.151, 1.749, 0.11],
      ],
      [0.121, 0.086, 0.062, 0.061],
      dirt,
    );
    m.oval(0.153, 1.751, 0.135, 0.146, 0.092, 0.181, hide);
    for (const [x, y, z] of [
      [0.076, 1.771, 0.254],
      [0.215, 1.77, 0.25],
      [0.148, 1.816, 0.14],
    ]) {
      m.oval(x, y, z, 0.053, 0.047, 0.045, glow('#f4c674'));
      m.oval(x, y, z + 0.035, 0.02, 0.029, 0.019, maw);
    }
    for (const [i, [x, y, z]] of [
      [-0.242, 1.294, -0.347],
      [-0.031, 1.318, -0.479],
      [0.268, 1.145, -0.483],
      [-0.413, 1.164, -0.295],
      [0.382, 1.144, -0.32],
      [0.366, 0.965, -0.459],
      [-0.447, 0.891, -0.3],
      [0.513, 0.891, 0.086],
      [-0.43, 1.149, 0.304],
    ].entries())
      m.oval(x, y, z, 0.105 + (i % 3) * 0.022, 0.063 + (i % 2) * 0.026, 0.096, i % 2 ? stone : welt);
  };
})(globalThis);
