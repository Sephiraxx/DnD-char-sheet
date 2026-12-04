/* Esculturas de los celestiales, el guardián de jade y los feéricos. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];
  const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);

  // Plumas con lomo en ambas caras, para que el borde siga visible de perfil.
  function feather(m, root, tip, width, color) {
    const [x, y, z] = mix(root, tip, 0.42);
    const dx = tip[0] - root[0],
      dy = tip[1] - root[1];
    const length = Math.hypot(dx, dy);
    const a = [x - (dy / length) * width, y + (dx / length) * width, z];
    const b = [x + (dy / length) * width, y - (dx / length) * width, z];
    for (const side of sides) {
      const ridge = [x, y, z + side * width * 0.5];
      m.membrane(root, a, ridge, color);
      m.membrane(root, ridge, b, color);
      m.membrane(tip, ridge, a, color);
      m.membrane(tip, b, ridge, color);
    }
  }

  function featherWing(m, side, shoulder, bend, feathers, [cover, light, shade]) {
    const mirror = ([x, y, z]) => [side * x, y, z];
    const a = mirror(shoulder);
    const b = mirror(bend);
    for (const [index, [position, x, y, z, width]] of feathers.entries()) {
      const root = mix(a, b, position);
      const tip = mirror([x, y, z]);
      feather(m, root, tip, width, index % 2 ? light : shade);
      feather(m, root, mix(root, tip, 0.56), width * 0.65, cover);
    }
    m.rod(a, b, 0.119, 0.058, cover);
  }

  function blade(m, heel, tip, width, thickness, flats, edge) {
    const dx = tip[0] - heel[0],
      dy = tip[1] - heel[1];
    const length = Math.hypot(dx, dy);
    const section = (point, w) =>
      sides.map(side => [point[0] + side * (dy / length) * w, point[1] - side * (dx / length) * w, point[2]]);
    const [a, b] = section(heel, width);
    const [c, d] = section(mix(heel, tip, 0.79), width * 0.73);
    for (const side of sides) {
      const h = [heel[0], heel[1], heel[2] + side * thickness];
      const [x, y, z] = mix(heel, tip, 0.76);
      const ridge = [x, y, z + side * thickness * 0.66];
      m.membrane(a, h, ridge, flats);
      m.membrane(a, ridge, c, flats);
      m.membrane(c, ridge, tip, flats);
      m.membrane(h, b, ridge, edge);
      m.membrane(b, d, ridge, edge);
      m.membrane(d, tip, ridge, edge);
    }
  }

  function halo(m, [x, y, z], radius, thickness, color) {
    const points = Array.from({ length: 17 }, (_, i) => {
      const angle = (i * Math.PI) / 8;
      return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * 0.55, z - Math.sin(angle) * radius * 0.84];
    });
    for (let i = 1; i < points.length; i++) m.rod(points[i - 1], points[i], thickness, thickness, color, 6);
  }

  function hammer(m, [x, y, z], reach, thickness, head, trim) {
    const left = [x - reach, y, z - reach * 0.34];
    const right = [x + reach, y, z + reach * 0.34];
    m.rod(left, right, thickness, thickness, head, 8);
    m.rod(left, mix(left, right, 0.16), thickness * 1.14, thickness * 1.14, trim, 8);
    m.rod(mix(left, right, 0.84), right, thickness * 1.14, thickness * 1.14, trim, 8);
  }

  sculptures.solar = (m, { trail, stand, spike, eyes, glow, metal }) => {
    const ivory = '#f4e9cf';
    const gold = metal('#d8a54b');
    const bright = glow('#ffd66c', 0.76);
    const skin = '#b87f50';
    stand(m, 0.79, 0, -0.07);
    m.form(
      0,
      0.67,
      -0.07,
      [
        [0, 0.32, 0.19, -0.09, -0.18],
        [0.18, 0.36, 0.22, -0.04, -0.09],
        [0.55, 0.245, 0.178],
        [0.73, 0.218, 0.154],
      ],
      ivory,
    );
    m.form(
      0,
      1.21,
      0,
      [
        [0, 0.238, 0.167],
        [0.26, 0.218, 0.153],
        [0.57, 0.35, 0.195],
        [0.72, 0.236, 0.147],
      ],
      gold,
    );
    m.oval(0, 1.3, 0.117, 0.237, 0.07, 0.096, gold);
    m.oval(0, 1.66, 0.176, 0.112, 0.147, 0.052, ivory);
    m.rod([0, 1.83, 0], [0, 2.1, 0.075], 0.118, 0.106, skin);
    m.oval(0, 2.11, 0.084, 0.176, 0.206, 0.162, skin);
    m.oval(0, 2.211, 0.038, 0.181, 0.137, 0.151, '#fff1ba');
    m.oval(0, 2.11, -0.06, 0.167, 0.206, 0.082, '#e1ac65');
    m.oval(0, 2.067, 0.233, 0.046, 0.055, 0.043, skin);
    eyes(m, 0, 2.148, 0.233, 0.073, 0.033, bright);
    halo(m, [0, 2.46, -0.055], 0.36, 0.039, bright);
    for (const side of sides) {
      const shoulder = [side * 0.326, 1.801, 0.007];
      const elbow = [side * 0.487, 1.49, 0.159];
      const hand = [side * 0.588, 1.563 + side * 0.15, 0.38];
      trail(m, [shoulder, elbow, hand], [0.13, 0.087, 0.078], skin);
      m.oval(...shoulder, 0.156, 0.112, 0.165, gold);
      m.rod(mix(elbow, hand, 0.32), hand, 0.089, 0.079, gold);
      m.oval(...hand, 0.086, 0.096, 0.102, skin);
      const toe = [side * 0.16, 0.53 + side * 0.087, 0.12 - side * 0.11];
      m.rod([side * 0.14, 0.876, -0.05], toe, 0.094, 0.084, gold);
      m.oval(toe[0], toe[1], toe[2] + 0.08, 0.086, 0.068, 0.149, gold);
      m.rod([side * 0.156, 1.28, 0.128], [side * 0.258, 0.719, 0.01], 0.023, 0.034, gold, 6);
      featherWing(
        m,
        side,
        [0.13, 1.74, -0.14],
        [1.13, 2.3, -0.52],
        [
          [0.99, 1.71, 2.84, -0.88, 0.123],
          [0.93, 1.86, 2.54, -1.05, 0.143],
          [0.82, 1.87, 2.15, -1.19, 0.149],
          [0.72, 1.71, 1.78, -1.24, 0.161],
          [0.6, 1.42, 1.49, -1.16, 0.17],
          [0.45, 1.11, 1.25, -1.02, 0.17],
          [0.31, 0.77, 1.12, -0.84, 0.168],
          [0.12, 0.44, 1.12, -0.62, 0.152],
        ],
        ['#fff4d9', '#fef5df', '#ddcb9c'],
      );
      m.oval(side * 0.568, 2.017, -0.363, 0.411, 0.139, 0.184, '#f5e6c0');
      m.oval(side * 0.905, 2.217, -0.546, 0.299, 0.128, 0.164, '#fff2d5');
      for (const [x, y, z] of [
        [0.386, 1.999, -0.404],
        [0.609, 2.096, -0.475],
        [0.855, 2.259, -0.618],
      ])
        feather(
          m,
          [side * (x - 0.126), y + 0.034, z + 0.075],
          [side * (x + 0.205), y - 0.154, z - 0.271],
          0.102,
          '#e6d4a6',
        );
    }
    m.rod([0.643, 1.408, 0.46], [0.549, 1.927, 0.345], 0.054, 0.048, '#764c39');
    m.oval(0.643, 1.408, 0.46, 0.083, 0.088, 0.078, gold);
    m.rod([0.354, 1.874, 0.334], [0.783, 1.954, 0.374], 0.057, 0.055, gold, 8);
    spike(m, [0.771, 1.954, 0.372], [0.888, 2.05, 0.388], 0.058, gold);
    blade(m, [0.55, 1.92, 0.349], [0.301, 3.154, 0.096], 0.143, 0.051, metal('#fff1bc'), bright);
  };

  sculptures.empyrean = (m, { trail, spike, eyes, glow, metal }) => {
    const skin = '#c48b47';
    const light = '#e4b463';
    const cloth = '#f0e5d0';
    const fold = '#a6aab7';
    const brass = metal('#bb863f');
    const crown = glow('#ffd976', 0.58);
    m.form(
      0,
      0.42,
      -0.09,
      [
        [0, 0.43, 0.31, 0.07, -0.17],
        [0.2, 0.46, 0.32],
        [0.64, 0.338, 0.246],
        [0.89, 0.36, 0.239],
      ],
      cloth,
    );
    m.form(
      0,
      1.18,
      0,
      [
        [0, 0.366, 0.233],
        [0.2, 0.302, 0.206],
        [0.48, 0.423, 0.248],
        [0.66, 0.533, 0.269],
        [0.79, 0.335, 0.195],
      ],
      skin,
    );
    m.oval(0, 1.27, 0, 0.37, 0.088, 0.274, brass);
    m.oval(0.023, 1.28, 0.266, 0.133, 0.09, 0.062, crown);
    m.rod([0, 1.91, 0.012], [0, 2.095, 0.082], 0.16, 0.118, skin);
    m.oval(0, 2.179, 0.095, 0.205, 0.233, 0.187, light);
    m.oval(0, 2.231, -0.02, 0.218, 0.231, 0.169, '#b07538');
    m.oval(0, 2.08, 0.215, 0.143, 0.093, 0.091, '#aa6935');
    eyes(m, 0, 2.22, 0.257, 0.085, 0.033, glow('#fff3cd'));
    m.oval(0, 2.331, 0.067, 0.216, 0.064, 0.19, brass);
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      spike(
        m,
        [Math.cos(a) * 0.181, 2.323, 0.067 + Math.sin(a) * 0.159],
        [Math.cos(a) * 0.274, 2.54 + (i % 2) * 0.077, 0.067 + Math.sin(a) * 0.252],
        0.077,
        crown,
      );
    }
    for (const side of sides) {
      const shoulder = [side * 0.451, 1.831, 0.023];
      const elbow = [side * 0.676, side > 0 ? 1.74 : 1.425, 0.107];
      const fist = side > 0 ? [0.817, 1.98, 0.315] : [-0.51, 1.373, 0.394];
      trail(m, [shoulder, elbow, fist], [0.169, 0.119, 0.101], light);
      m.oval(...shoulder, 0.223, 0.197, 0.196, skin);
      m.rod(mix(elbow, fist, 0.56), mix(elbow, fist, 0.93), 0.121, 0.114, brass);
      m.oval(...fist, 0.115, 0.116, 0.117, light);
      const foot = [side * 0.3, 0.245, side > 0 ? -0.19 : 0.27];
      m.rod([side * 0.247, 0.69, foot[2] - 0.087], foot, 0.13, 0.112, skin);
      m.oval(foot[0], 0.235, foot[2] + 0.051, 0.153, 0.07, 0.197, brass);
      m.membrane([side * 0.198, 1.28, 0.23], [side * 0.398, 0.49, 0.127], [side * 0.285, 0.47, 0.24], fold);
      m.membrane([side * 0.21, 1.26, -0.225], [side * 0.402, 0.57, -0.335], [side * 0.284, 0.52, -0.42], fold);
    }
    trail(
      m,
      [
        [-0.41, 1.91, -0.14],
        [-0.33, 1.94, 0.205],
        [-0.16, 1.64, 0.284],
        [0.13, 1.326, 0.261],
      ],
      [0.102, 0.098, 0.088, 0.074],
      cloth,
    );
    m.rod([0.636, 0.81, 0.47], [0.934, 2.46, 0.229], 0.072, 0.071, '#704f43');
    m.rod([0.86, 2.219, 0.256], [0.934, 2.46, 0.229], 0.108, 0.115, brass);
    hammer(m, [0.932, 2.468, 0.236], 0.391, 0.182, metal('#828c9b'), brass);
    m.oval(0.932, 2.482, 0.41, 0.1, 0.111, 0.033, crown);
  };

  sculptures.aurelia = (m, { trail, stand, spike, eyes, metal }) => {
    const scarlet = metal('#bd3345', 0.42);
    const red = '#a82339';
    const ivory = metal('#f5eadb');
    const gold = metal('#e9ad60');
    const skin = '#bc7e65';
    stand(m, 0.71, 0.04, 0.017);
    m.form(
      0,
      1.13,
      0.03,
      [
        [0, 0.235, 0.161],
        [0.23, 0.16, 0.127],
        [0.49, 0.245, 0.156],
        [0.62, 0.221, 0.127],
      ],
      scarlet,
    );
    m.oval(0, 1.58, 0.138, 0.192, 0.16, 0.091, ivory);
    m.rod([-0.137, 1.631, 0.203], [0, 1.49, 0.24], 0.041, 0.028, gold, 6);
    m.rod([0, 1.49, 0.24], [0.137, 1.631, 0.203], 0.028, 0.041, gold, 6);
    m.oval(0, 1.88, 0.093, 0.158, 0.194, 0.149, skin);
    m.oval(0, 1.98, 0.03, 0.163, 0.141, 0.159, '#b95237');
    m.oval(0.08, 1.865, -0.076, 0.16, 0.173, 0.107, '#984231');
    m.rod([-0.148, 1.943, 0.176], [0.14, 1.949, 0.187], 0.045, 0.045, ivory, 7);
    spike(m, [0, 1.949, 0.202], [0.04, 2.168, 0.051], 0.054, gold);
    eyes(m, 0, 1.88, 0.229, 0.059, 0.024, '#4c3037');
    const swordHand = [0.593, 1.52, 0.425];
    for (const side of sides) {
      const shoulder = [side * 0.25, 1.66, 0.045];
      const elbow = [side * 0.432, 1.45 + side * 0.06, 0.172];
      const hand = side > 0 ? swordHand : [-0.42, 1.19, 0.345];
      trail(m, [shoulder, elbow, hand], [0.112, 0.071, 0.068], scarlet);
      m.oval(...shoulder, 0.172, 0.092, 0.132, ivory);
      m.rod(mix(elbow, hand, 0.38), hand, 0.079, 0.078, ivory);
      m.oval(...hand, 0.08, 0.079, 0.08, scarlet);
      const knee = [side * 0.183, 0.863 + side * 0.05, 0.2 + side * 0.107];
      const heel = [side * 0.168, 0.528 + side * 0.092, 0.043 + side * 0.056];
      trail(m, [[side * 0.14, 1.2, 0.037], knee, heel], [0.106, 0.089, 0.068], scarlet);
      m.oval(...knee, 0.095, 0.105, 0.099, ivory);
      m.oval(heel[0], heel[1] - 0.01, heel[2] + 0.06, 0.078, 0.097, 0.125, ivory);
      m.membrane([side * 0.205, 1.296, 0.041], [side * 0.358, 0.816, -0.094], [side * 0.142, 0.882, 0.193], red);
      featherWing(
        m,
        side,
        [0.092, 1.565, -0.098],
        [0.625, 1.998, -0.336],
        [
          [0.99, 0.919, 2.53, -0.512, 0.104],
          [0.88, 1.156, 2.364, -0.645, 0.108],
          [0.75, 1.22, 2.06, -0.781, 0.113],
          [0.64, 1.131, 1.76, -0.853, 0.117],
          [0.43, 0.939, 1.5, -0.794, 0.125],
          [0.24, 0.675, 1.31, -0.658, 0.121],
          [0.09, 0.373, 1.176, -0.523, 0.116],
        ],
        ['#fff6ed', '#e7ebf2', '#aeb6ca'],
      );
      m.oval(side * 0.377, 1.78, -0.245, 0.253, 0.12, 0.143, '#f2eef3');
      m.oval(side * 0.602, 1.961, -0.38, 0.199, 0.096, 0.101, '#e0e2ec');
    }
    m.membrane([-0.174, 1.727, -0.113], [0.344, 1.123, -0.51], [-0.388, 0.83, -0.809], red);
    m.membrane([0.169, 1.737, -0.094], [-0.174, 1.727, -0.113], [0.344, 1.123, -0.51], '#ce4054');
    m.rod([0.497, 1.412, 0.404], [0.718, 1.661, 0.445], 0.038, 0.039, gold);
    m.rod([0.61, 1.752, 0.435], [0.827, 1.591, 0.471], 0.051, 0.056, gold, 7);
    blade(m, [0.721, 1.669, 0.448], [1.378, 2.204, 0.598], 0.099, 0.04, ivory, metal('#fff0ac'));
  };

  sculptures.archaic = (m, { trail, spike, glow }) => {
    const basalt = '#54576e';
    const slate = '#818096';
    const mantle = '#646077';
    const trim = '#9d93ac';
    const veil = '#302e49';
    const star = glow('#bfb6ff', 0.7);
    m.form(
      0,
      0.42,
      -0.081,
      [
        [0, 0.52, 0.4, 0.05, -0.035],
        [0.33, 0.464, 0.336],
        [0.77, 0.339, 0.266, -0.06],
        [1.12, 0.34, 0.245],
      ],
      veil,
      9,
    );
    m.form(
      0,
      1.27,
      -0.03,
      [
        [0, 0.345, 0.245],
        [0.31, 0.391, 0.272],
        [0.69, 0.554, 0.315],
        [0.9, 0.459, 0.238],
        [1.07, 0.24, 0.182],
      ],
      mantle,
      10,
    );
    m.rod([0, 2.12, 0.044], [0, 2.67, 0.078], 0.188, 0.138, basalt);
    m.form(
      0,
      2.282,
      0.15,
      [
        [0, 0.103, 0.115, 0, 0.095],
        [0.242, 0.229, 0.192],
        [0.506, 0.244, 0.207, -0.035, -0.07],
        [0.731, 0.169, 0.152, -0.058, -0.139],
        [0.85, 0.04, 0.045, -0.081, -0.18],
      ],
      slate,
      9,
    );
    m.oval(0, 2.564, 0.317, 0.13, 0.205, 0.06, veil);
    m.rod([0, 2.428, 0.358], [-0.017, 2.73, 0.333], 0.025, 0.04, star, 6);
    for (const side of sides) {
      const foot = [side * 0.314, 0.247, side * 0.134];
      m.rod([side * 0.231, 0.795, foot[2] - 0.09], foot, 0.159, 0.127, basalt, 7);
      m.oval(foot[0], 0.228, foot[2] + 0.11, 0.177, 0.076, 0.243, slate);
      m.membrane([side * 0.21, 1.47, 0.188], [side * 0.51, 0.481, 0.131], [side * 0.27, 0.37, 0.341], slate);
      m.membrane([side * 0.095, 1.56, -0.278], [side * 0.52, 0.444, -0.438], [side * 0.25, 0.47, -0.514], mantle);
      const hands = [
        [
          [side * 0.462, 2.113, -0.039],
          [side * 0.88, 1.96, -0.073],
          [side * 1.26, 2.335 + side * 0.14, 0.176],
        ],
        [
          [side * 0.351, 1.762, 0.066],
          [side * 0.708, 1.304, 0.18],
          [side * 0.813, 0.951 + side * 0.098, 0.499],
        ],
      ];
      for (const [shoulder, elbow, hand] of hands) {
        trail(m, [shoulder, elbow, hand], [0.165, 0.111, 0.084], basalt);
        m.oval(...shoulder, 0.201, 0.156, 0.168, slate);
        m.rod(mix(elbow, hand, 0.55), mix(elbow, hand, 0.83), 0.109, 0.107, trim, 7);
        m.oval(...hand, 0.111, 0.087, 0.122, slate);
        for (const finger of [-1, 0, 1])
          spike(
            m,
            [hand[0], hand[1] + finger * 0.048, hand[2] + 0.051],
            [hand[0] + side * 0.154, hand[1] + finger * 0.076, hand[2] + 0.141],
            0.034,
            slate,
          );
      }
      m.rod([side * 0.413, 2.203, 0.115], [0, 1.78, 0.265], 0.044, 0.048, trim, 6);
    }
    m.oval(0, 1.779, 0.28, 0.112, 0.079, 0.033, star);
    for (const [x, y, z, r] of [
      [1.312, 2.79, 0.232, 0.114],
      [-1.32, 2.39, 0.272, 0.093],
      [1.45, 2.557, 0.264, 0.066],
    ]) {
      m.form(
        x,
        y,
        z,
        [
          [-r, 0.009, 0.008],
          [0, r, r * 0.76],
          [r, 0.009, 0.008],
        ],
        star,
        5,
      );
    }
  };
  sculptures['archon-of-the-triumvirate'] = (m, { trail, stand, spike, eyes, glow, metal }) => {
    const hide = '#658b9f';
    const mane = '#435e76';
    const iron = metal('#445b78');
    const trim = metal('#d5b26f');
    const light = glow('#b7f5ee', 0.59);
    stand(m, 0.92);
    m.oval(0, 0.927, -0.117, 0.277, 0.238, 0.593, hide);
    m.oval(0, 1.017, 0.239, 0.282, 0.279, 0.271, hide);
    trail(
      m,
      [
        [0, 1.045, 0.304],
        [0, 1.216, 0.51],
        [0, 1.278, 0.639],
      ],
      [0.216, 0.173, 0.146],
      mane,
    );
    m.oval(0, 1.275, 0.661, 0.16, 0.152, 0.193, hide);
    m.oval(0, 1.218, 0.824, 0.138, 0.091, 0.152, '#a5bec3');
    m.oval(0, 1.26, 0.942, 0.11, 0.039, 0.046, mane);
    eyes(m, 0, 1.309, 0.77, 0.133, 0.042, light);
    trail(
      m,
      [
        [0, 0.977, -0.61],
        [-0.127, 0.808, -0.93],
        [-0.44, 0.765, -1.001],
        [-0.578, 0.925, -0.855],
      ],
      [0.098, 0.068, 0.048, 0.016],
      mane,
    );
    m.oval(0, 1.189, -0.15, 0.297, 0.138, 0.28, trim);
    m.form(
      0,
      1.163,
      -0.163,
      [
        [0, 0.193, 0.14],
        [0.23, 0.163, 0.128],
        [0.5, 0.258, 0.151],
        [0.61, 0.178, 0.125],
      ],
      iron,
    );
    m.oval(0, 1.564, -0.035, 0.152, 0.123, 0.069, trim);
    m.oval(0, 1.872, -0.053, 0.148, 0.19, 0.145, iron);
    m.oval(0, 1.862, 0.073, 0.116, 0.136, 0.063, metal('#a0aeb7'));
    m.rod([-0.103, 1.897, 0.121], [0.103, 1.897, 0.121], 0.031, 0.031, light, 7);
    spike(m, [0, 1.971, -0.029], [0, 2.154, -0.164], 0.083, trim);
    const hand = [0.483, 1.443, 0.316];
    for (const side of sides) {
      spike(m, [side * 0.091, 1.372, 0.559], [side * 0.162, 1.574, 0.489], 0.075, mane);
      for (const [z, y, endZ] of [
        [0.322, 0.784, 0.553],
        [-0.455, 0.772, -0.633],
      ]) {
        const paw = [side * 0.237, 0.467 + side * 0.072, endZ];
        trail(m, [[side * 0.19, y + 0.14, z], [side * 0.288, y - 0.139, z + 0.12], paw], [0.13, 0.093, 0.072], hide);
        m.oval(paw[0], paw[1], paw[2] + 0.054, 0.099, 0.072, 0.133, mane);
      }
      const knee = [side * 0.331, 1.05, 0.057];
      trail(m, [[side * 0.12, 1.236, -0.173], knee, [side * 0.343, 0.79, -0.102]], [0.102, 0.086, 0.064], iron);
      m.oval(...knee, 0.093, 0.099, 0.086, trim);
      const shoulder = [side * 0.253, 1.674, -0.156];
      const grip = side > 0 ? hand : [-0.222, 1.346, 0.342];
      trail(m, [shoulder, [side * 0.348, 1.442, -0.024], grip], [0.091, 0.074, 0.069], iron);
      m.oval(...shoulder, 0.132, 0.087, 0.127, trim);
      m.oval(...grip, 0.074, 0.079, 0.077, trim);
      featherWing(
        m,
        side,
        [0.185, 1.039, 0.222],
        [0.79, 1.252, -0.016],
        [
          [0.98, 1.4, 1.424, -0.372, 0.138],
          [0.85, 1.403, 1.227, -0.598, 0.152],
          [0.68, 1.249, 0.981, -0.748, 0.153],
          [0.47, 0.962, 0.782, -0.813, 0.155],
          [0.29, 0.712, 0.711, -0.716, 0.145],
          [0.08, 0.431, 0.749, -0.561, 0.137],
        ],
        ['#9cb6c5', '#7294ae', '#506d8f'],
      );
    }
    m.rod([-0.222, 1.346, 0.342], [0, 1.243, 0.86], 0.023, 0.024, trim, 6);
    m.rod([0.427, 0.979, 0.494], [0.569, 2.025, 0.22], 0.052, 0.046, iron);
    hammer(m, [0.562, 1.99, 0.233], 0.234, 0.132, iron, trim);
    m.oval(0.562, 2.015, 0.35, 0.102, 0.067, 0.041, light);
  };

  sculptures['ki-rin'] = (m, { trail, spike, stand, eyes, glow, metal }) => {
    const gold = '#c99749';
    const scale = metal('#e8bd64', 0.48);
    const chest = '#eed685';
    const mane = '#943e38';
    const flame = '#d47541';
    const hoof = '#694b4c';
    stand(m, 0.92, 0, -0.158);
    m.oval(0, 1.019, -0.129, 0.266, 0.261, 0.647, gold);
    m.oval(0, 1.171, 0.31, 0.28, 0.27, 0.338, scale);
    trail(
      m,
      [
        [0, 1.105, 0.301],
        [0, 1.421, 0.479],
        [0, 1.756, 0.504],
      ],
      [0.212, 0.178, 0.141],
      gold,
    );
    m.oval(0, 1.408, 0.573, 0.155, 0.302, 0.144, chest);
    m.oval(0, 1.765, 0.589, 0.169, 0.172, 0.233, scale);
    m.oval(0, 1.709, 0.795, 0.151, 0.085, 0.174, gold);
    m.oval(0, 1.661, 0.803, 0.125, 0.041, 0.134, chest);
    eyes(m, 0, 1.813, 0.743, 0.132, 0.042, glow('#fff7bd'));
    trail(
      m,
      [
        [0, 1.879, 0.638],
        [0, 2.13, 0.73],
        [0, 2.338, 0.7],
        [0, 2.457, 0.64],
      ],
      [0.103, 0.071, 0.035, 0.004],
      metal('#fff1ad'),
    );
    trail(
      m,
      [
        [0, 1.895, 0.448],
        [0.038, 1.705, 0.292],
        [0.026, 1.452, 0.227],
        [-0.067, 1.304, -0.076],
      ],
      [0.137, 0.153, 0.125, 0.024],
      mane,
    );
    trail(
      m,
      [
        [0, 1.066, -0.666],
        [-0.08, 1.114, -0.961],
        [-0.271, 1.27, -1.157],
        [-0.455, 1.507, -1.123],
      ],
      [0.111, 0.084, 0.068, 0.032],
      gold,
    );
    for (const side of sides) {
      spike(m, [side * 0.112, 1.817, 0.427], [side * 0.271, 1.947, 0.337], 0.071, gold);
      trail(
        m,
        [
          [side * 0.104, 1.729, 0.85],
          [side * 0.294, 1.663, 0.746],
          [side * 0.388, 1.768, 0.601],
        ],
        [0.043, 0.029, 0.005],
        chest,
      );
      for (const [root, tip, width] of [
        [[0.082, 1.923, 0.412], [0.321, 1.91, -0.072], 0.103],
        [[0.134, 1.778, 0.331], [0.416, 1.69, -0.266], 0.121],
        [[0.131, 1.577, 0.269], [0.351, 1.47, -0.496], 0.123],
        [[0.078, 1.429, 0.16], [0.274, 1.356, -0.612], 0.102],
      ])
        feather(m, [side * root[0], root[1], root[2]], [side * tip[0], tip[1], tip[2]], width, side > 0 ? flame : mane);
      const front = [side * 0.249, side > 0 ? 0.77 : 0.6, side > 0 ? 0.8 : 0.535];
      const rear = [side * 0.228, 0.46 + side * 0.052, -0.549 + side * 0.105];
      trail(
        m,
        [[side * 0.183, 1.163, 0.336], [side * 0.293, 0.931, front[2] + 0.035], front],
        [0.12, 0.081, 0.061],
        gold,
      );
      trail(m, [[side * 0.184, 1.003, -0.453], [side * 0.289, 0.713, -0.419], rear], [0.132, 0.083, 0.066], gold);
      for (const [x, y, z] of [front, rear]) m.oval(x, y, z + 0.043, 0.087, 0.068, 0.116, hoof);
      for (const [x, y, z] of [
        [0.216, 1.146, 0.175],
        [0.241, 1.057, -0.005],
        [0.204, 1.148, -0.157],
        [0.236, 1.02, -0.316],
        [0.181, 1.127, -0.42],
        [0.171, 1.053, -0.557],
      ])
        spike(m, [side * x, y, z], [side * x * 0.88, y + 0.04, z - 0.198], 0.071, scale);
    }
    feather(m, [-0.294, 1.269, -1.133], [-0.697, 1.665, -1.292], 0.113, mane);
    feather(m, [-0.443, 1.414, -1.106], [-0.825, 1.501, -1.17], 0.086, flame);
    feather(m, [-0.408, 1.437, -1.107], [-0.697, 1.73, -1.066], 0.102, flame);
    m.oval(0.023, 0.49, -0.376, 0.42, 0.118, 0.316, '#b3d2d6');
    for (const [x, y, z, r] of [
      [0.286, 0.55, -0.25, 0.23],
      [-0.219, 0.561, -0.428, 0.232],
      [0.382, 0.613, -0.041, 0.143],
      [-0.362, 0.484, 0.291, 0.203],
      [0.248, 0.693, 0.605, 0.158],
      [-0.44, 0.491, -0.644, 0.16],
      [0.112, 0.486, -0.794, 0.165],
    ])
      m.oval(x, y, z, r, r * 0.48, r * 0.72, '#d0e2dc');
  };

  sculptures['alyxian-callous'] = (m, { trail, stand, spike, eyes, glow, metal }) => {
    const armor = metal('#4e455b');
    const trim = metal('#8e637d');
    const skin = '#998285';
    const black = '#3d334c';
    const plum = '#79506c';
    const light = glow('#fca6cf', 0.78);
    stand(m, 0.68, 0.03, -0.066);
    m.form(
      0,
      0.87,
      -0.055,
      [
        [0, 0.274, 0.179],
        [0.34, 0.238, 0.173],
        [0.622, 0.371, 0.206],
        [0.77, 0.277, 0.153],
      ],
      armor,
    );
    m.oval(0, 1.31, 0.142, 0.246, 0.205, 0.105, black);
    m.rod([-0.137, 1.507, 0.205], [0.112, 1.169, 0.242], 0.033, 0.02, trim, 6);
    m.rod([0.194, 1.475, 0.203], [-0.04, 1.307, 0.247], 0.026, 0.028, light, 6);
    m.rod([0, 1.56, 0.005], [0, 1.788, 0.109], 0.109, 0.101, skin);
    m.oval(0, 1.803, 0.155, 0.171, 0.183, 0.157, skin);
    m.oval(0, 1.893, 0.053, 0.183, 0.176, 0.168, black);
    m.oval(-0.078, 1.786, -0.013, 0.169, 0.158, 0.108, plum);
    m.oval(0, 1.744, 0.289, 0.073, 0.057, 0.049, '#755967');
    eyes(m, 0, 1.821, 0.289, 0.071, 0.036, light);
    const spear = [0.604, 1.435, 0.433];
    for (const side of sides) {
      const shoulder = [side * 0.356, 1.519, -0.008];
      const elbow = [side * 0.535, side > 0 ? 1.34 : 1.222, 0.119];
      const hand = side > 0 ? spear : [-0.535, 1.08, 0.418];
      trail(m, [shoulder, elbow, hand], [0.131, 0.089, 0.078], skin);
      m.oval(...shoulder, 0.182, 0.144, 0.161, armor);
      spike(m, [side * 0.375, 1.569, -0.047], [side * 0.503, 1.727, -0.144], 0.079, trim);
      m.rod(mix(elbow, hand, 0.31), hand, 0.096, 0.083, armor);
      m.oval(...hand, 0.089, 0.095, 0.084, skin);
      const knee = [side * 0.229, 0.683 + side * 0.07, 0.151 + side * 0.096];
      const heel = [side * 0.191, 0.367 + side * 0.097, -0.202];
      trail(m, [[side * 0.157, 0.926, -0.021], knee, heel], [0.117, 0.095, 0.079], armor);
      m.oval(...knee, 0.115, 0.093, 0.108, trim);
      m.oval(heel[0], heel[1], heel[2] + 0.055, 0.091, 0.081, 0.133, black);
      featherWing(
        m,
        side,
        [0.155, 1.418, -0.138],
        [0.872, 2.052, -0.403],
        [
          [1, 1.491, 2.635 - side * 0.109, -0.727, 0.105],
          [0.9, 1.672, 2.379 - side * 0.16, -0.903, 0.114],
          [0.79, 1.716, 1.944, -1.045, 0.126],
          [0.62, 1.471, 1.511, -1.086, 0.134],
          [0.46, 1.146, 1.326, -0.967, 0.089],
          [0.29, 0.942, 0.998, -0.793, 0.131],
          [0.1, 0.558, 1.022, -0.614, 0.103],
        ],
        [trim, plum, black],
      );
    }
    m.rod([0.844, 0.34, 0.765], [0.47, 2.054, 0.223], 0.05, 0.049, metal('#bd7e9b'));
    m.rod([0.513, 1.901, 0.276], [0.468, 2.105, 0.217], 0.082, 0.081, trim);
    blade(m, [0.467, 2.076, 0.215], [0.298, 2.801, -0.036], 0.139, 0.064, glow('#ce679d', 0.53), light);
    for (let i = 0; i < 5; i++) {
      const x = -0.525 - i * 0.09;
      const y = 1.07 - i * 0.12;
      m.oval(x, y, 0.455 - i * 0.058, 0.079, 0.047, 0.045, i % 2 ? light : trim);
    }
  };

  sculptures.unicorn = (m, { trail, spike, eyes, metal }) => {
    const white = '#f4eee4';
    const pearl = '#dde5e8';
    const silver = '#9eafc5';
    const shadow = '#8c93a6';
    const hoof = '#63677b';
    const horn = metal('#f9e6c9');
    m.oval(0, 0.918, -0.126, 0.277, 0.237, 0.613, white);
    m.oval(0, 0.957, 0.305, 0.24, 0.272, 0.286, pearl);
    m.oval(0, 0.945, -0.477, 0.257, 0.253, 0.26, pearl);
    trail(
      m,
      [
        [0, 0.951, 0.345],
        [0, 1.202, 0.421],
        [0, 1.526, 0.499],
      ],
      [0.211, 0.16, 0.142],
      white,
    );
    m.oval(0, 1.521, 0.561, 0.155, 0.169, 0.184, white);
    trail(
      m,
      [
        [0, 1.555, 0.578],
        [0, 1.435, 0.735],
        [0, 1.38, 0.826],
      ],
      [0.126, 0.108, 0.086],
      white,
    );
    m.oval(0, 1.383, 0.823, 0.098, 0.073, 0.103, silver);
    eyes(m, 0, 1.548, 0.673, 0.124, 0.035, '#464559');
    for (const side of sides) {
      spike(m, [side * 0.1, 1.607, 0.465], [side * 0.159, 1.832, 0.384], 0.066, pearl);
      spike(m, [side * 0.111, 1.655, 0.484], [side * 0.148, 1.799, 0.429], 0.044, silver);
      const front = [side * 0.2, side > 0 ? 0.47 : 0.234, side > 0 ? 0.501 : 0.353];
      const rear = [side * 0.205, 0.23, -0.438 - side * 0.129];
      trail(
        m,
        [[side * 0.163, 0.92, 0.318], [side * 0.222, 0.583, front[2] + side * 0.061], front],
        [0.123, 0.074, 0.052],
        white,
      );
      trail(
        m,
        [[side * 0.165, 0.935, -0.464], [side * 0.247, 0.587, -0.363], [side * 0.212, 0.386, rear[2] - 0.03], rear],
        [0.146, 0.099, 0.061, 0.053],
        pearl,
      );
      for (const [x, y, z] of [front, rear])
        m.form(
          x,
          y - 0.047,
          z + 0.036,
          [
            [0, 0.075, 0.098],
            [0.092, 0.059, 0.07],
          ],
          hoof,
          8,
        );
    }
    const start = [0, 1.64, 0.635];
    const tip = [0, 2.183, 0.913];
    m.rod(start, tip, 0.082, 0.005, horn, 10);
    const spiral = Array.from({ length: 25 }, (_, i) => {
      const t = i / 26;
      const [x, y, z] = mix(start, tip, t);
      const angle = (i * Math.PI) / 4;
      const r = 0.083 * (1 - t);
      return [x + Math.cos(angle) * r, y + Math.sin(angle) * r * 0.456, z - Math.sin(angle) * r * 0.89];
    });
    trail(
      m,
      spiral,
      spiral.map((_, i) => 0.018 - i * 0.00052),
      metal('#b69c92', 0.38),
    );
    trail(
      m,
      [
        [0, 1.687, 0.456],
        [-0.047, 1.449, 0.315],
        [-0.119, 1.241, 0.287],
        [-0.129, 1.032, 0.097],
      ],
      [0.105, 0.132, 0.126, 0.016],
      silver,
    );
    for (const [from, to, color] of [
      [[-0.015, 1.687, 0.486], [-0.142, 1.534, 0.707], pearl],
      [[-0.02, 1.595, 0.379], [-0.27, 1.145, 0.224], pearl],
      [[-0.033, 1.477, 0.289], [-0.246, 1.002, 0.061], shadow],
      [[-0.02, 1.347, 0.227], [-0.213, 0.967, -0.14], pearl],
    ])
      feather(m, from, to, 0.097, color);
    trail(
      m,
      [
        [0, 0.984, -0.693],
        [0.072, 0.783, -0.861],
        [0.212, 0.594, -0.938],
        [0.396, 0.431, -0.864],
      ],
      [0.09, 0.14, 0.118, 0.01],
      silver,
    );
    feather(m, [0.046, 0.847, -0.831], [0.481, 0.49, -0.929], 0.121, pearl);
    feather(m, [0.107, 0.734, -0.871], [0.289, 0.328, -0.948], 0.111, shadow);
  };
  sculptures['vampiric-jade-statue'] = (m, { trail, spike, eyes, glow, metal }) => {
    const jade = '#36765f';
    const stone = '#569680';
    const inset = '#25564f';
    const polish = metal('#74b59a', 0.56);
    const red = glow('#ff4548', 0.98);
    m.form(
      0,
      0.937,
      -0.052,
      [
        [0, 0.331, 0.224],
        [0.317, 0.284, 0.199],
        [0.562, 0.457, 0.252],
        [0.729, 0.438, 0.213],
        [0.82, 0.254, 0.14],
      ],
      jade,
      8,
    );
    m.form(
      0,
      0.84,
      0,
      [
        [0, 0.322, 0.221],
        [0.198, 0.371, 0.238],
        [0.295, 0.339, 0.221],
      ],
      inset,
      8,
    );
    m.oval(0, 1.061, 0.231, 0.17, 0.088, 0.063, polish);
    m.oval(0, 1.46, 0.189, 0.261, 0.215, 0.106, stone);
    m.form(
      0,
      1.693,
      0.057,
      [
        [0, 0.147, 0.15, 0, 0.065],
        [0.13, 0.217, 0.198],
        [0.346, 0.218, 0.162],
        [0.443, 0.141, 0.143],
      ],
      stone,
      8,
    );
    m.oval(0, 1.795, 0.226, 0.132, 0.061, 0.052, inset);
    m.oval(0, 1.757, 0.236, 0.139, 0.051, 0.061, jade);
    m.form(
      0,
      2.02,
      -0.03,
      [
        [0, 0.239, 0.181],
        [0.107, 0.222, 0.188],
        [0.223, 0.191, 0.156, 0, -0.066],
        [0.337, 0.096, 0.082, 0, -0.114],
      ],
      polish,
      8,
    );
    m.oval(0, 1.946, 0.221, 0.185, 0.086, 0.062, inset);
    eyes(m, 0, 1.934, 0.274, 0.095, 0.052, red);
    m.oval(0, 1.887, 0.263, 0.053, 0.081, 0.054, stone);
    for (const side of sides) {
      spike(m, [side * 0.093, 1.822, 0.263], [side * 0.101, 1.743, 0.283], 0.033, polish);
      const step = side > 0 ? 0.235 : -0.183;
      const knee = [side * 0.267, 0.615, step + 0.106];
      const foot = [side * 0.327, 0.263, step - 0.01];
      trail(m, [[side * 0.184, 1.017, -0.033], knee, foot], [0.157, 0.132, 0.124], jade);
      m.oval(...knee, 0.161, 0.125, 0.142, stone);
      m.form(
        foot[0],
        0.183,
        foot[2] + 0.1,
        [
          [0, 0.169, 0.192],
          [0.128, 0.161, 0.183],
          [0.207, 0.129, 0.104, 0, -0.058],
        ],
        inset,
        8,
      );
      m.rod([side * 0.174, 1.083, 0.214], [side * 0.317, 0.813, 0.158], 0.039, 0.052, polish, 6);
      const shoulder = [side * 0.43, 1.562, -0.029];
      const elbow = [side * 0.65, side > 0 ? 1.227 : 1.443, 0.068];
      const palm = [side * 0.707, side > 0 ? 1.218 : 1.739, 0.355];
      trail(m, [shoulder, elbow, palm], [0.159, 0.117, 0.098], jade);
      m.form(
        shoulder[0],
        1.469,
        shoulder[2],
        [
          [0, 0.163, 0.171],
          [0.14, 0.229, 0.21],
          [0.234, 0.194, 0.183],
          [0.329, 0.098, 0.081, side * -0.035],
        ],
        stone,
        8,
      );
      m.rod(mix(elbow, palm, 0.22), mix(elbow, palm, 0.61), 0.127, 0.118, inset);
      m.rod(mix(elbow, palm, 0.59), mix(elbow, palm, 0.77), 0.12, 0.119, polish);
      m.oval(...palm, 0.131, 0.103, 0.113, stone);
      for (const finger of [-1, 0, 1]) {
        const x = palm[0] + finger * 0.081;
        const knuckle = [x + finger * 0.027, palm[1] + 0.047, palm[2] + 0.176];
        trail(
          m,
          [[x, palm[1], palm[2] + 0.048], knuckle, [knuckle[0], knuckle[1] - 0.081, knuckle[2] + 0.11]],
          [0.05, 0.041, 0.012],
          polish,
        );
      }
      m.rod([side * 0.194, 2.072, -0.006], [side * 0.181, 1.777, 0.043], 0.053, 0.038, inset, 6);
    }
    m.rod([0.067, 1.669, 0.257], [-0.083, 1.491, 0.288], 0.025, 0.017, inset, 6);
    m.rod([-0.083, 1.491, 0.288], [-0.029, 1.376, 0.288], 0.018, 0.013, inset, 6);
  };

  sculptures.trostani = (m, { trail, eyes, metal }) => {
    const bark = '#765039';
    const grain = '#a07749';
    const darkLeaf = '#406241';
    const leaf = '#72974c';
    const gilded = '#c3a955';
    const gold = metal('#d7b35a');
    m.form(
      0,
      0.188,
      -0.034,
      [
        [0, 0.452, 0.373],
        [0.23, 0.325, 0.257],
        [0.62, 0.233, 0.194, 0.042],
        [0.99, 0.292, 0.238],
      ],
      bark,
      11,
    );
    for (const [x, z] of [
      [-0.71, -0.296],
      [-0.56, 0.508],
      [-0.047, 0.677],
      [0.549, 0.435],
      [0.741, -0.25],
      [0.297, -0.694],
      [-0.26, -0.584],
    ]) {
      trail(
        m,
        [
          [x * 0.29, 0.882, z * 0.31],
          [x * 0.46, 0.349, z * 0.51],
          [x * 0.71, 0.239, z * 0.71],
          [x, 0.198, z],
        ],
        [0.095, 0.115, 0.081, 0.012],
        grain,
      );
      m.oval(x * 0.66, 0.3, z * 0.67, 0.12, 0.054, 0.108, darkLeaf);
    }
    // Las tres copas se abren en profundidad y a distinta altura.
    for (const [x, y, z, tilt, skin, hair] of [
      [-0.55, 1.19, 0.32, -0.21, '#9da45b', '#527947'],
      [0.05, 1.45, -0.44, -0.04, '#d4b877', '#9e913e'],
      [0.56, 1.4, 0.23, 0.29, '#b2935b', '#60834a'],
    ]) {
      trail(
        m,
        [
          [x * 0.14, 0.734, z * 0.31],
          [x * 0.64, y - 0.205, z * 0.72],
          [x, y + 0.153, z],
        ],
        [0.169, 0.159, 0.119],
        bark,
      );
      m.offset(x, y, z, 1, tilt);
      m.form(
        0,
        0,
        0,
        [
          [0, 0.145, 0.113],
          [0.17, 0.116, 0.09],
          [0.368, 0.16, 0.11],
          [0.435, 0.125, 0.09],
        ],
        skin,
        9,
      );
      m.oval(0, 0.333, 0.065, 0.168, 0.135, 0.092, leaf);
      m.oval(0, 0.554, 0.032, 0.144, 0.169, 0.125, skin);
      m.oval(0, 0.634, -0.033, 0.157, 0.139, 0.129, hair);
      m.oval(0, 0.515, -0.061, 0.151, 0.157, 0.101, darkLeaf);
      eyes(m, 0, 0.572, 0.142, 0.06, 0.026, '#3b3f2c');
      for (const side of sides) {
        const arm = [side * 0.147, 0.379, 0.008];
        const elbow = [side * 0.262, 0.179 + side * 0.089, 0.074];
        const hand = [side * 0.367, 0.266 + side * 0.171, 0.167 - side * 0.071];
        trail(m, [arm, elbow, hand], [0.059, 0.042, 0.031], skin);
        m.oval(...hand, 0.053, 0.043, 0.049, skin);
        feather(m, [side * 0.05, 0.66, -0.05], [side * 0.257, 0.843, -0.072], 0.077, hair);
        feather(m, [side * 0.092, 0.618, 0.046], [side * 0.29, 0.704, 0.078], 0.068, gilded);
        feather(m, [side * 0.114, 0.505, -0.033], [side * 0.238, 0.344, -0.126], 0.078, darkLeaf);
        feather(m, [side * 0.086, 0.345, 0.11], [side * 0.161, 0.101, 0.147], 0.074, leaf);
      }
      m.oval(0, 0.658, 0.098, 0.057, 0.051, 0.044, gold);
      m.offset(0, 0, 0);
    }
    for (const [a, b, c] of [
      [[-0.29, 0.786, -0.061], [-0.7, 1.055, -0.312], leaf],
      [[-0.183, 1.048, -0.223], [-0.585, 1.383, -0.62], gilded],
      [[0.167, 0.894, -0.173], [0.684, 1.154, -0.442], darkLeaf],
      [[0.256, 0.784, 0.157], [0.823, 1.008, 0.4], leaf],
      [[-0.233, 0.896, 0.16], [-0.272, 0.705, 0.504], gilded],
      [[0.092, 0.827, 0.024], [0.224, 0.665, 0.488], leaf],
    ])
      feather(m, a, b, 0.123, c);
  };

  sculptures.riverine = (m, { trail, eyes, glow }) => {
    const deep = '#28778f';
    const water = '#4faaba';
    const current = '#84d7cc';
    const foam = '#c7eee2';
    m.form(
      0,
      0.19,
      -0.03,
      [
        [0, 0.69, 0.52],
        [0.155, 0.59, 0.462, -0.058],
        [0.31, 0.42, 0.332, 0.02, -0.064],
        [0.52, 0.26, 0.202, 0.235, -0.111],
        [0.77, 0.234, 0.177, 0.233, -0.045],
        [0.94, 0.246, 0.181, 0.129],
      ],
      deep,
      12,
    );
    m.form(
      0,
      0.949,
      0.018,
      [
        [0, 0.247, 0.181, 0.138],
        [0.269, 0.262, 0.191, 0.022],
        [0.505, 0.376, 0.23, -0.039],
        [0.685, 0.297, 0.192, -0.095],
      ],
      water,
    );
    m.oval(-0.067, 1.359, 0.2, 0.199, 0.187, 0.093, current);
    m.rod([-0.095, 1.522, 0.008], [-0.129, 1.76, 0.105], 0.139, 0.106, water);
    m.oval(-0.126, 1.799, 0.145, 0.19, 0.229, 0.168, current);
    m.oval(-0.129, 1.924, 0.034, 0.202, 0.153, 0.169, water);
    m.oval(-0.139, 1.74, 0.289, 0.08, 0.063, 0.051, water);
    eyes(m, -0.132, 1.838, 0.294, 0.087, 0.039, glow('#d3fff1', 0.76));
    const curl = [
      [-0.436, 0.29, 0.318],
      [-0.079, 0.24, 0.553],
      [0.394, 0.34, 0.481],
      [0.645, 0.455, 0.163],
      [0.543, 0.589, -0.259],
      [0.259, 0.717, -0.451],
      [-0.107, 0.854, -0.377],
      [-0.334, 0.974, -0.15],
    ];
    trail(m, curl, [0.138, 0.177, 0.165, 0.143, 0.104, 0.075, 0.059, 0.009], water);
    trail(
      m,
      curl.map(([x, y, z]) => [x * 1.03, y + 0.09, z * 1.05]),
      [0.037, 0.067, 0.075, 0.065, 0.049, 0.039, 0.023, 0.006],
      foam,
    );
    for (const side of sides) {
      const shoulder = [-0.067 + side * 0.322, 1.484, 0.022];
      const elbow = [side * 0.58, 1.239 + side * 0.133, 0.121 + side * 0.144];
      const hand = [side * 0.732, 1.334 + side * 0.343, 0.361];
      trail(m, [shoulder, elbow, hand], [0.158, 0.12, 0.095], water);
      m.oval(...shoulder, 0.178, 0.145, 0.158, water);
      m.oval(...hand, 0.113, 0.103, 0.12, current);
      trail(
        m,
        [
          [hand[0], hand[1], hand[2] + 0.033],
          [hand[0] + side * 0.179, hand[1] + 0.109, hand[2] + 0.084],
          [hand[0] + side * 0.271, hand[1] + 0.262, hand[2] + 0.041],
        ],
        [0.119, 0.079, 0.012],
        foam,
      );
      feather(m, [-0.122 + side * 0.118, 1.937, 0.01], [side * 0.384, 2.072 - side * 0.032, -0.494], 0.112, current);
      feather(m, [-0.113 + side * 0.122, 1.824, -0.011], [side * 0.425, 1.836, -0.471], 0.139, foam);
      feather(m, [-0.099 + side * 0.135, 1.7, -0.017], [side * 0.414, 1.544, -0.446], 0.097, deep);
    }
    for (const [x, y, z, r] of [
      [-0.462, 0.37, 0.48, 0.082],
      [0.583, 0.435, 0.453, 0.077],
      [0.675, 0.656, -0.164, 0.067],
      [-0.949, 1.198, 0.49, 0.058],
      [0.974, 1.906, 0.446, 0.069],
    ]) {
      m.oval(x, y, z, r, r * 0.82, r * 0.82, foam);
    }
  };

  sculptures['sea-fury'] = (m, { trail, spike, eyes, glow }) => {
    const skin = '#709386';
    const skinShade = '#4f6e69';
    const rag = '#564657';
    const kelp = '#617549';
    const weed = '#8b9561';
    const hair = '#52576d';
    const coral = '#e58c71';
    m.form(
      0,
      0.348,
      -0.07,
      [
        [0, 0.3, 0.232, -0.05, -0.085],
        [0.248, 0.28, 0.188],
        [0.52, 0.188, 0.142, 0.09],
      ],
      rag,
      9,
    );
    m.form(
      0.06,
      0.825,
      -0.029,
      [
        [0, 0.189, 0.151],
        [0.2, 0.174, 0.146],
        [0.415, 0.285, 0.189, -0.044, 0.081],
        [0.528, 0.253, 0.165, -0.097, 0.127],
      ],
      skinShade,
      10,
    );
    m.oval(-0.032, 1.263, 0.089, 0.272, 0.199, 0.211, rag);
    m.oval(-0.088, 1.516, 0.258, 0.188, 0.214, 0.173, skin);
    m.oval(-0.092, 1.632, 0.151, 0.196, 0.184, 0.166, hair);
    m.oval(-0.084, 1.435, 0.399, 0.107, 0.082, 0.059, skinShade);
    m.oval(-0.092, 1.432, 0.438, 0.082, 0.035, 0.024, '#443143');
    spike(m, [-0.095, 1.531, 0.392], [-0.122, 1.463, 0.502], 0.062, skin);
    eyes(m, -0.091, 1.555, 0.406, 0.074, 0.046, glow('#ffbd74'));
    for (const side of sides) {
      const foot = [side * 0.174, 0.224, side * 0.153];
      m.rod([side * 0.148, 0.543, foot[2] - 0.071], foot, 0.086, 0.062, skinShade);
      m.oval(foot[0], foot[1], foot[2] + 0.063, 0.094, 0.048, 0.133, skin);
      const elbow = [side * 0.453, 0.971 + side * 0.108, 0.171];
      const hand = [side * 0.55, 0.846 + side * 0.249, 0.471];
      trail(m, [[side * 0.249 - 0.032, 1.264, 0.133], elbow, hand], [0.103, 0.073, 0.062], skin);
      m.oval(...hand, 0.089, 0.059, 0.109, skinShade);
      for (const finger of [-1, 0, 1]) {
        const x = hand[0] + finger * 0.064;
        trail(
          m,
          [
            [x, hand[1], hand[2] + 0.048],
            [x + side * 0.052, hand[1] + 0.017, hand[2] + 0.153],
            [x + side * 0.081, hand[1] - 0.067, hand[2] + 0.218],
          ],
          [0.03, 0.027, 0.005],
          '#d4ba91',
        );
      }
      for (const [i, [x, y, z]] of [
        [0.24, 1.883, -0.228],
        [0.497, 1.753, -0.385],
        [0.546, 1.5, -0.345],
        [0.427, 1.315, -0.423],
      ].entries()) {
        const start = [side * (0.141 - i * 0.013) - 0.092, 1.675 - i * 0.055, 0.098 - i * 0.034];
        const arc = [side * (x * 0.67) - 0.09, y + 0.04, -0.096];
        trail(m, [start, arc, [side * x - 0.09, y, z]], [0.084, 0.065, 0.005], i % 2 ? kelp : hair);
      }
      feather(m, [side * 0.145, 1.322, 0.106], [side * 0.369, 0.76, -0.155], 0.106, weed);
      feather(m, [side * 0.178, 0.77, 0.099], [side * 0.356, 0.327, -0.17], 0.091, kelp);
    }
    for (const [x, y, z] of [
      [-0.258, 1.73, 0.206],
      [0.041, 1.748, 0.157],
      [-0.033, 0.792, 0.111],
    ]) {
      const fork = [x - 0.025, y + 0.15, z + 0.024];
      m.rod([x, y, z], fork, 0.053, 0.04, coral, 7);
      spike(m, fork, [x - 0.097, y + 0.262, z - 0.027], 0.037, coral);
      spike(m, fork, [x + 0.075, y + 0.237, z + 0.036], 0.038, coral);
      spike(m, [x, y + 0.051, z], [x + 0.106, y + 0.143, z - 0.018], 0.032, coral);
    }
  };
})(globalThis);
