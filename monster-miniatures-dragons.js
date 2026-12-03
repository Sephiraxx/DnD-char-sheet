/* Esculturas de los grandes dragones y los dragones no muertos. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const greatwyrmCrowns = {
    chromatic: [
      [0.12, 0.22, 2.59, 0.48, 0.131],
      [0.22, 0.44, 2.45, 0.31, 0.119],
      [0.24, 0.64, 2.18, 0.57, 0.111],
    ],
    metallic: [
      [0.12, 0.29, 2.48, -0.28, 0.127],
      [0.22, 0.56, 2.35, -0.19, 0.109],
      [0.24, 0.78, 2.09, -0.07, 0.096],
    ],
    gem: [
      [0.12, 0.19, 2.72, 0.12, 0.111],
      [0.22, 0.37, 2.49, -0.03, 0.1],
      [0.24, 0.64, 2.24, 0.27, 0.098],
    ],
  };

  function greatwyrm(m, { dragon, glow, metal, trail }, colors, body, crown, kind) {
    m.figureScale(1.38);
    const bands = colors.map(color => (kind === 'gem' ? glow(color, 0.4) : { color, shine: 0 }));
    dragon(m, '', body, {
      bands,
      metallic: kind === 'metallic',
      spines: crown,
      eye: glow('#fff0ad'),
      wingTips: [
        [1.75, 2.22, 0.37],
        [1.59, 1.69, -0.39],
        [1.28, 1.28, -0.8],
        [0.8, 1.03, -0.99],
      ],
    });
    m.oval(0, 2.045, 0.374, 0.253, 0.147, 0.165, crown);
    for (const s of [-1, 1]) {
      for (const [i, [start, tip, height, z, width]] of greatwyrmCrowns[kind].entries()) {
        const accent = colors[s < 0 ? i : colors.length - 1 - i];
        const material = kind === 'gem' ? glow(accent, 0.72) : metal(accent, 0.65);
        const from = [s * start, 2.065 - i * 0.065, 0.444];
        const end = [s * tip, height, z];
        const elbow = [(s * (start + tip)) / 2, height - 0.11, (z + 0.444) / 2];
        if (kind === 'gem') m.rod(from, end, width, 0.002, material, 4);
        else trail(m, [from, elbow, end], [width, width * 0.64, 0.002], material);
      }
      m.membrane([s * 0.15, 2.02, 0.54], [s * 0.57, 1.91, 0.27], [s * 0.24, 1.74, 0.39], crown);
      if (kind === 'chromatic') m.rod([s * 0.142, 1.954, 0.844], [s * 0.158, 1.74, 0.899], 0.04, 0.004, '#f0c9a8', 5);
      if (kind === 'metallic')
        m.membrane([s * 0.13, 1.82, 0.49], [s * 0.64, 1.86, -0.075], [s * 0.16, 1.59, 0.2], crown);
      if (kind === 'gem')
        m.rod([s * 0.26, 1.127, -0.23], [s * 0.34, 1.57, -0.68], 0.11, 0.002, glow(colors[s < 0 ? 0 : 4]), 4);
    }
    m.rod([0, 2.095, 0.58], [0, 2.61, 0.32], 0.101, 0.006, crown, 6);
  }

  sculptures['chromatic-greatwyrm'] = (m, kit) =>
    greatwyrm(
      m,
      kit,
      ['#dc5353', '#457fd5', '#53966b', '#353745', '#cfdfdf'],
      ['#79404d', '#944045', '#cb8b73'],
      '#d4a686',
      'chromatic',
    );
  sculptures['metallic-greatwyrm'] = (m, kit) =>
    greatwyrm(
      m,
      kit,
      ['#eabb59', '#cad6db', '#96693e', '#d1b875', '#bc745e'],
      ['#aa8047', '#e4ca84', '#e9dcb2'],
      kit.metal('#f0d8a9'),
      'metallic',
    );
  sculptures['gem-greatwyrm'] = (m, kit) =>
    greatwyrm(
      m,
      kit,
      ['#b074d2', '#628fe5', '#50be94', '#e2ad59', '#d4f6f1'],
      ['#504b8a', '#a98adc', '#b0aded'],
      kit.glow('#c5bbfd', 0.54),
      'gem',
    );

  sculptures['aspect-of-bahamut'] = (m, { dragon, glow, metal, trail }) => {
    m.figureScale(1.49);
    const platinum = metal('#dce8ef', 0.87, 0.22),
      light = glow('#c2edff', 0.88);
    dragon(m, 'silver', ['#b4cedd', '#a2bfda', '#e8f4f7'], {
      eye: light,
      spines: light,
      bands: ['#f0faff', '#cceaff', '#b9d5ee', '#7799bf', '#cae3f3'].map(color => glow(color, 0.45)),
      wingTips: [
        [1.66, 2.39, 0.14],
        [1.47, 1.66, -0.49],
        [1.15, 1.22, -0.88],
        [0.69, 1.06, -0.94],
      ],
    });
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.13, 2.054, 0.5],
          [s * 0.31, 2.31, 0.3],
          [s * 0.38, 2.49, -0.07],
        ],
        [0.108, 0.072, 0.004],
        platinum,
      );
      for (const [y, z, x] of [
        [1.95, 0.42, 0.52],
        [1.77, 0.33, 0.43],
        [1.61, 0.24, 0.34],
      ]) {
        m.membrane([s * 0.1, y, z + 0.14], [s * x, y + 0.16, z - 0.34], [s * 0.12, y - 0.16, z - 0.12], platinum);
        m.rod([s * 0.12, y, z + 0.12], [s * x, y + 0.16, z - 0.34], 0.045, 0.003, light, 5);
      }
    }
    m.rod([0, 2.066, 0.58], [0, 2.49, 0.34], 0.087, 0.005, light, 5);
  };

  sculptures['aspect-of-tiamat'] = (m, kit) => {
    m.figureScale(0.79);
    sculptures.tiamat(m, kit, { hide: '#663352', belly: '#b08090', spine: '#382d50', sail: '#ae537d', web: '#542c57' });
  };

  function tornWing(m, side, joint, wrist, tips, spars, shreds) {
    const mirror = ([x, y, z]) => [side * x, y, z];
    const shoulder = mirror(joint);
    const knuckle = mirror(wrist);
    const fingers = tips.map(mirror);
    m.rod(shoulder, knuckle, 0.091, 0.067, spars, 7);
    m.oval(...knuckle, 0.082, 0.068, 0.081, spars);
    const damagedEdge = [0.37, 0.67, 0.49, 0.76];
    for (let i = 0; i < fingers.length; i++) {
      const finger = fingers[i];
      m.rod(knuckle, finger, 0.049, 0.007, spars, 6);
      if (i === 0) continue;
      const previous = fingers[i - 1];
      const split = knuckle.map((p, axis) => p + ((previous[axis] + finger[axis]) / 2 - p) * damagedEdge[i - 1]);
      const rag = previous.map((p, axis) => p + (finger[axis] - p) * 0.22);
      const notch = split.map((p, axis) => p + (finger[axis] - p) * 0.2);
      m.membrane(knuckle, previous, split, shreds);
      m.membrane(previous, rag, split, shreds);
      m.membrane(knuckle, notch, finger, shreds);
    }
    m.membrane(shoulder, knuckle, fingers.at(-1), shreds);
  }

  function dracolich(m, { bone, dark, glow, spike, trail }, { scale, sail, eye }) {
    m.figureScale(1.12);
    const marrow = '#a09a91';
    const light = glow(eye, 0.92);
    const spine = [
      [0, 0.76, -0.56],
      [0, 0.94, -0.19],
      [0, 1.07, 0.16],
      [0, 1.3, 0.39],
      [0, 1.68, 0.54],
      [0, 1.96, 0.62],
    ];
    const tail = [
      [0, 0.76, -0.56],
      [-0.22, 0.64, -0.88],
      [-0.61, 0.46, -1.11],
      [-0.99, 0.51, -1.16],
      [-1.19, 0.69, -1.03],
    ];
    trail(m, spine, [0.143, 0.126, 0.128, 0.092, 0.072, 0.088], marrow);
    trail(m, tail, [0.128, 0.099, 0.067, 0.038, 0.004], marrow);
    for (const [x, y, z] of [...spine.slice(0, -1), ...tail.slice(1, -1)]) {
      m.oval(x, y, z, 0.124, 0.078, 0.082, bone);
      spike(m, [x, y + 0.036, z], [x, y + 0.179, z - 0.087], 0.052, bone);
    }
    for (const s of [-1, 1]) {
      for (const [z, y, width] of [
        [-0.44, 0.92, 0.24],
        [-0.25, 1.02, 0.34],
        [-0.055, 1.06, 0.35],
        [0.14, 1.09, 0.29],
      ]) {
        trail(
          m,
          [
            [s * 0.04, y, z],
            [s * width, y - 0.14, z],
            [s * width * 0.84, 0.64, z + 0.029],
            [s * 0.07, 0.59, z + 0.08],
          ],
          [0.065, 0.051, 0.042, 0.023],
          bone,
        );
      }
      for (const z of [-0.52, 0.19]) {
        const shoulder = [s * 0.185, 0.86, z];
        const knee = [s * 0.39, 0.51, z + 0.17];
        const foot = [s * 0.42, 0.227, z + 0.04];
        m.oval(...shoulder, 0.148, 0.151, 0.16, scale);
        trail(m, [shoulder, knee, foot], [0.093, 0.068, 0.053], bone);
        for (const toe of [-1, 0, 1]) spike(m, foot, [foot[0] + toe * 0.071, 0.188, foot[2] + 0.18], 0.035, marrow);
      }
      tornWing(
        m,
        s,
        [0.18, 1.02, 0.03],
        [0.69, 1.96, -0.37],
        [
          [1.59, 2.02, -0.29],
          [1.38, 1.48, -0.8],
          [1.01, 0.98, -1],
          [0.67, 0.86, -0.97],
          [0.24, 0.98, -0.51],
        ],
        bone,
        sail,
      );
      m.oval(s * 0.136, 2.032, 0.799, 0.09, 0.073, 0.066, dark);
      m.oval(s * 0.148, 2.037, 0.833, 0.049, 0.035, 0.046, light);
      m.rod([s * 0.14, 2.074, 0.628], [s * 0.18, 2.093, 0.832], 0.067, 0.038, bone);
      m.rod([s * 0.144, 2.117, 0.63], [s * 0.4, 2.35, 0.3], 0.078, 0.005, marrow, 6);
      for (const z of [0.82, 0.91, 1.009]) spike(m, [s * 0.102, 1.966, z], [s * 0.109, 1.84, z + 0.016], 0.026, bone);
    }
    m.oval(0, 2.017, 0.653, 0.185, 0.166, 0.201, bone);
    m.oval(0, 1.984, 0.914, 0.128, 0.069, 0.176, bone);
    m.oval(0, 1.846, 0.873, 0.142, 0.038, 0.196, marrow);
    m.oval(0, 2.056, 0.91, 0.112, 0.028, 0.113, scale);
    spike(m, [0, 2.01, 0.992], [0, 2.339, 1.079], 0.089, bone);
  }

  sculptures['adult-blue-dracolich'] = (m, kit) =>
    dracolich(m, kit, { scale: '#37699d', sail: '#41678c', eye: '#86eaff' });

  sculptures['hollow-dragon'] = (m, { glow, metal, spike, trail }) => {
    m.figureScale(1.17);
    const gold = metal('#c08d3c', 0.82),
      enamel = metal('#f8ebcf', 0.64);
    const interior = '#795a45',
      light = glow('#fff0a7', 1);
    const spine = [
      [0, 1.11, -0.51],
      [0, 1.18, -0.21],
      [0, 1.21, 0.11],
      [0, 1.37, 0.32],
      [0, 1.61, 0.39],
      [0, 1.91, 0.56],
    ];
    trail(m, spine, [0.109, 0.127, 0.13, 0.097, 0.074, 0.079], gold);
    const tail = [
      [0, 0.92, -0.5],
      [0.18, 0.74, -0.85],
      [0.46, 0.53, -1.15],
      [0.72, 0.47, -1.27],
      [0.92, 0.58, -1.17],
    ];
    trail(m, tail, [0.162, 0.11, 0.073, 0.049, 0.003], gold);
    for (const [x, y, z] of tail.slice(0, -1)) m.oval(x, y + 0.015, z - 0.038, 0.141, 0.094, 0.127, enamel);
    m.oval(0, 0.84, 0.023, 0.092, 0.119, 0.102, light);
    for (const s of [-1, 1]) {
      for (const [y, z, width, drop] of [
        [1.12, -0.49, 0.29, 0.36],
        [1.18, -0.23, 0.38, 0.51],
        [1.21, 0.055, 0.38, 0.53],
        [1.26, 0.32, 0.28, 0.48],
      ]) {
        const top = [s * 0.058, y, z],
          rim = [s * width, y - 0.15, z],
          tip = [s * 0.07, y - drop, z + 0.127];
        const rear = [s * width * 0.84, y - 0.26, z - 0.083];
        m.membrane(top, rim, rear, enamel);
        m.membrane(rim, rear, tip, enamel);
        trail(m, [top, rim, tip], [0.056, 0.057, 0.036], gold);
        m.rod(rear, tip, 0.047, 0.026, light, 5);
      }
      for (const [y, z] of [
        [1.47, 0.36],
        [1.65, 0.42],
        [1.82, 0.51],
      ])
        m.rod([s * 0.038, y + 0.064, z - 0.045], [s * 0.138, y - 0.049, z + 0.098], 0.09, 0.053, enamel, 6);
      for (const z of [-0.47, 0.25]) {
        const joint = [s * 0.24, 0.92, z],
          knee = [s * 0.383, 0.55, z + 0.108],
          foot = [s * 0.37, 0.22, z];
        m.oval(...joint, 0.145, 0.162, 0.163, enamel);
        trail(m, [joint, knee, foot], [0.103, 0.092, 0.059], gold);
        m.rod(knee, [s * 0.39, 0.29, z + 0.029], 0.1, 0.066, enamel, 6);
        for (const toe of [-1, 1]) spike(m, foot, [foot[0] + toe * 0.072, 0.188, z + 0.167], 0.05, gold);
      }
      const root = [s * 0.16, 1.18, -0.04],
        wrist = [s * 0.64, 1.86, -0.28];
      m.rod(root, wrist, 0.115, 0.067, gold, 7);
      const panels = [
        [1.42, 2.18, -0.16],
        [1.28, 1.59, -0.46],
        [0.94, 1.16, -0.7],
        [0.52, 0.98, -0.72],
        [0.23, 1.13, -0.54],
      ];
      for (let i = 1; i < panels.length; i++) {
        const [x, y, z] = panels[i - 1],
          [nextX, nextY, nextZ] = panels[i];
        const edge = [s * x, y, z],
          inner = [s * (x * 0.38 + nextX * 0.62), y * 0.38 + nextY * 0.62 + 0.045, z * 0.38 + nextZ * 0.62];
        const ridge = [s * x * 0.82, y + 0.095, z + 0.113];
        m.membrane(wrist, edge, ridge, gold);
        m.membrane(wrist, ridge, inner, enamel);
        m.membrane(ridge, edge, inner, enamel);
        m.rod(wrist, ridge, 0.039, 0.01, light, 5);
      }
      m.rod([s * 0.138, 2.007, 0.54], [s * 0.32, 2.35, 0.24], 0.091, 0.007, gold, 5);
      m.rod([s * 0.145, 1.965, 0.65], [s * 0.127, 1.96, 0.865], 0.057, 0.031, light, 5);
    }
    m.oval(0, 1.91, 0.575, 0.173, 0.165, 0.213, gold);
    m.oval(0, 1.995, 0.705, 0.157, 0.09, 0.22, enamel);
    m.oval(0, 1.892, 0.82, 0.131, 0.042, 0.164, interior);
    m.oval(0, 1.82, 0.814, 0.142, 0.045, 0.171, enamel);
  };

  sculptures['greater-death-dragon'] = (m, { glow, spike, trail }) => {
    m.figureScale(1.26);
    const hide = '#42404d',
      rot = '#777280',
      crown = '#5d5666';
    const death = glow('#d181fa', 0.92),
      ember = glow('#9961bb', 0.56);
    m.oval(0, 0.79, -0.23, 0.42, 0.35, 0.63, hide);
    m.oval(0, 0.92, 0.1, 0.34, 0.39, 0.4, hide);
    const spine = [
      [0, 0.98, 0.08],
      [0, 1.27, 0.24],
      [-0.04, 1.42, 0.56],
      [-0.16, 1.38, 0.92],
    ];
    const tail = [
      [0, 0.69, -0.62],
      [0.21, 0.55, -1],
      [0.64, 0.38, -1.28],
      [1.05, 0.43, -1.24],
      [1.28, 0.56, -1.06],
    ];
    trail(m, spine, [0.23, 0.176, 0.141, 0.148], hide);
    trail(m, tail, [0.2, 0.144, 0.096, 0.058, 0.002], hide);
    for (const [x, y, z] of [
      [0, 1.15, -0.47],
      [0, 1.23, -0.24],
      [0, 1.29, 0.025],
      [0, 1.42, 0.2],
      [-0.036, 1.56, 0.55],
      ...tail.slice(1, -1),
    ]) {
      spike(m, [x, y, z], [x + 0.03, y + 0.27, z - 0.19], 0.082, crown);
      m.rod([x - 0.049, y + 0.035, z + 0.093], [x + 0.023, y + 0.061, z - 0.076], 0.025, 0.008, ember, 5);
    }
    for (const s of [-1, 1]) {
      for (const z of [-0.54, 0.24]) {
        const shoulder = [s * 0.25, 0.84, z],
          knee = [s * 0.47, 0.52, z + 0.13],
          foot = [s * 0.47, 0.22, z + 0.12];
        m.oval(...shoulder, 0.198, 0.195, 0.172, hide);
        trail(m, [shoulder, knee, foot], [0.167, 0.109, 0.075], hide);
        m.oval(...knee, 0.09, 0.112, 0.086, rot);
        for (const toe of [-1, 0, 1]) spike(m, foot, [foot[0] + toe * 0.075, 0.181, foot[2] + 0.2], 0.049, crown);
      }
      for (const [y, z, width] of [
        [0.86, -0.38, 0.394],
        [0.89, -0.19, 0.419],
        [0.95, 0.01, 0.385],
        [1.18, 0.38, 0.143],
      ]) {
        m.rod([s * (width + 0.016), y + 0.126, z - 0.08], [s * width, y - 0.07, z + 0.049], 0.045, 0.013, ember, 5);
        m.oval(s * width, y + 0.06, z, 0.054, 0.071, 0.072, rot);
      }
      tornWing(
        m,
        s,
        [0.22, 1.09, -0.17],
        [0.75, 1.76, -0.46],
        [
          [1.79, 1.88, -0.33],
          [1.63, 1.35, -0.81],
          [1.31, 1.07, -1.16],
          [0.89, 0.81, -1.22],
          [0.34, 0.91, -0.71],
        ],
        crown,
        '#59416a',
      );
      m.rod([s * 0.75, 1.76, -0.46], [s * 0.87, 2.019, -0.37], 0.067, 0.007, rot, 6);
    }
    m.offset(-0.16, 1.385, 0.92);
    m.oval(0, 0.02, -0.019, 0.203, 0.163, 0.236, hide);
    m.oval(0, -0.084, 0.237, 0.155, 0.048, 0.186, rot);
    m.oval(0, -0.036, 0.251, 0.139, 0.032, 0.174, death);
    m.oval(0, 0.019, 0.216, 0.15, 0.066, 0.203, hide);
    for (const s of [-1, 1]) {
      m.oval(s * 0.163, 0.061, 0.143, 0.069, 0.05, 0.061, '#302836');
      m.oval(s * 0.184, 0.064, 0.174, 0.038, 0.026, 0.038, death);
      spike(m, [s * 0.145, 0.088, -0.076], [s * 0.34, 0.28, -0.41], 0.107, crown);
      spike(m, [s * 0.121, 0.002, 0.28], [s * 0.132, -0.111, 0.29], 0.038, rot);
    }
    m.offset(0, 0, 0);
  };
})(globalThis);
