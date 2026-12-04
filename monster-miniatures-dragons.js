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

  function flame(m, { trail, glow }, [x, y, z], height, lean, outer, inner) {
    const base = [x, y, z];
    const bend = [x + lean * 0.27, y + height * 0.49, z - height * 0.17];
    const curl = [x + lean * 0.76, y + height * 0.78, z - height * 0.24];
    const tip = [x + lean, y + height, z - height * 0.52];
    trail(m, [base, bend, curl, tip], [height * 0.22, height * 0.18, height * 0.077, 0.003], glow(outer, 0.74));
    trail(
      m,
      [
        [x, y + height * 0.05, z + height * 0.15],
        [bend[0], bend[1], bend[2] + height * 0.17],
        [curl[0], curl[1], curl[2] + height * 0.05],
      ],
      [height * 0.125, height * 0.082, 0.004],
      glow(inner),
    );
  }

  sculptures['niv-mizzet'] = (m, kit) => {
    const { dragon, glow, metal, trail, spike } = kit;
    const gold = metal('#eab04f', 0.88, 0.32);
    const scarlet = '#a83e36';
    m.figureScale(1.28);
    dragon(m, 'white', [scarlet, '#832a3b', '#e9a956'], {
      bands: ['#94403d', '#bf504c', '#b04746', '#793341', '#b15d43'],
      eye: glow('#a7f3ff'),
      wingTips: [
        [1.94, 1.91, 0.12],
        [1.65, 1.56, -0.44],
        [1.16, 1.31, -0.91],
        [0.74, 1.12, -1.17],
      ],
    });
    const tail = [
      [-0.42, 0.58, -0.85],
      [-0.66, 0.61, -0.82],
      [-0.83, 0.79, -0.65],
      [-1.02, 0.87, -0.62],
      [-1.25, 0.98, -0.7],
      [-1.44, 1.17, -0.91],
    ];
    trail(m, tail, [0.085, 0.058, 0.054, 0.038, 0.024, 0.003], scarlet);
    for (const [x, y, z] of tail.slice(1, -1)) spike(m, [x, y + 0.065, z], [x + 0.04, y + 0.207, z - 0.12], 0.05, gold);
    for (const s of [-1, 1]) {
      trail(
        m,
        [
          [s * 0.137, 2.055, 0.53],
          [s * 0.3, 2.25, 0.23],
          [s * 0.48, 2.36, -0.21],
          [s * 0.5, 2.55, -0.52],
        ],
        [0.08, 0.059, 0.034, 0.003],
        gold,
      );
      m.rod([s * 0.49, 1.89, -0.31], [s * 1.21, 2.13, -0.4], 0.047, 0.007, gold, 6);
      m.rod([s * 0.18, 1.28, -0.18], [s * 0.49, 1.89, -0.31], 0.037, 0.063, gold, 6);
      flame(m, kit, [s * 0.105, 2.13, 0.34], 0.35, s * 0.16, '#478ee7', '#cffaff');
    }
    for (const [y, z, height] of [
      [2.11, 0.62, 0.54],
      [2.12, 0.36, 0.59],
      [1.97, 0.15, 0.46],
      [1.7, 0.13, 0.31],
    ])
      flame(m, kit, [0, y, z], height, 0.06, '#53b4ff', '#eeffff');
  };

  sculptures['velomachus-lorehold'] = (m, { dragon, glow, metal }) => {
    const bronze = metal('#b78861', 0.82, 0.46);
    const stone = '#918482';
    const inlay = glow('#ff6b37', 0.95);
    const mortar = '#493632';
    m.figureScale(1.39);
    dragon(m, 'brass', ['#716563', '#a07558', '#c3a08a'], {
      bands: ['#a67e64', '#85655a', '#745c58', '#998577', '#715852'],
      spines: bronze,
      eye: glow('#ffbd6f'),
      wingTips: [
        [1.72, 2.31, 0.49],
        [1.66, 1.96, -0.49],
        [1.29, 1.46, -0.9],
        [0.85, 0.97, -1.04],
      ],
    });
    // Cada losa lleva un surco ancho para que los signos sigan visibles desde arriba.
    for (const s of [-1, 1]) {
      m.rod([s * 0.16, 2.064, 0.47], [s * 0.47, 2.37, 0.03], 0.135, 0.068, bronze, 5);
      m.rod([s * 0.47, 2.37, 0.03], [s * 0.59, 2.59, -0.08], 0.068, 0.039, stone, 5);
      for (const [x, y, z, width] of [
        [0.16, 1.91, 0.54, 0.096],
        [0.14, 1.53, 0.38, 0.115],
        [0.24, 1.22, 0.28, 0.15],
        [0.29, 1.12, -0.19, 0.167],
        [0.26, 1.06, -0.46, 0.13],
      ]) {
        const a = [s * x, y, z - width];
        const b = [s * x, y - 0.062, z + width];
        m.rod(a, b, width * 0.89, width * 0.68, bronze, 6);
        m.rod([a[0], a[1] + 0.03, a[2]], [b[0], b[1] + 0.04, b[2]], width * 0.81, width * 0.53, stone, 5);
        const top = y + width * 0.73;
        const center = [s * (x - width * 0.15), top + 0.024, z + width * 0.05];
        const rear = [s * (x + width * 0.38), top + 0.027, z - width * 0.66];
        const outer = [s * (x + width * 0.36), top - 0.016, z + width * 0.52];
        m.rod(rear, center, 0.029, 0.029, mortar, 5);
        m.rod(center, outer, 0.029, 0.025, mortar, 5);
        for (const [start, end] of [
          [rear, center],
          [center, outer],
        ])
          m.rod([start[0], start[1] + 0.015, start[2]], [end[0], end[1] + 0.015, end[2]], 0.02, 0.016, inlay, 5);
      }
    }
    m.rod([0, 1.874, 0.703], [0, 1.874, 0.987], 0.045, 0.022, inlay, 6);
    m.rod([-0.115, 2.075, 0.64], [0.115, 2.075, 0.64], 0.044, 0.044, bronze, 6);
    m.rod([0, 2.119, 0.506], [0, 2.096, 0.727], 0.07, 0.048, stone, 6);
    const rune = [
      [0, 2.179, 0.51],
      [-0.052, 2.158, 0.604],
      [0, 2.146, 0.71],
      [0.052, 2.158, 0.604],
      [0, 2.179, 0.51],
    ];
    for (let i = 1; i < rune.length; i++) m.rod(rune[i - 1], rune[i], 0.017, 0.017, inlay, 5);
  };

  sculptures['beledros-witherbloom'] = (m, { dragon, glow, spike, trail }) => {
    const ivory = '#e0d4ac',
      moss = '#81934c',
      bark = '#53523d';
    const poison = glow('#d9f990', 0.78);
    m.figureScale(1.38);
    dragon(m, '', ['#53683d', '#686b43', '#bab98a'], {
      bands: ['#676b48', '#87935c', '#626043', '#666d4b', '#414b3b'],
      spines: bark,
      eye: poison,
      wingTips: [
        [1.89, 1.79, 0.44],
        [1.64, 1.41, -0.38],
        [1.37, 1.28, -1.06],
        [0.91, 1.12, -1.06],
      ],
    });
    m.oval(0, 1.99, 0.83, 0.145, 0.069, 0.178, ivory);
    for (const s of [-1, 1]) {
      const antler = [s * 0.36, 2.41, 0.13];
      trail(
        m,
        [[s * 0.13, 2.046, 0.52], [s * 0.28, 2.2, 0.33], antler, [s * 0.44, 2.57, -0.1]],
        [0.098, 0.072, 0.044, 0.004],
        ivory,
      );
      spike(m, antler, [s * 0.55, 2.51, 0.25], 0.052, ivory);
      m.rod([s * 0.07, 2.018, 0.743], [s * 0.18, 2.083, 0.604], 0.045, 0.056, ivory, 6);
      for (const [x, y, z] of [
        [0.18, 1.2, -0.36],
        [0.24, 1.11, -0.53],
        [0.34, 1.45, -0.27],
        [0.46, 1.67, -0.28],
      ]) {
        m.oval(s * x, y, z, 0.13, 0.071, 0.14, moss);
        m.oval(s * (x + 0.055), y - 0.015, z - 0.06, 0.072, 0.054, 0.09, '#667a47');
      }
      const elbow = [s * 0.39, 1.87, -0.59];
      const branch = [s * 0.54, 2.18, -0.79];
      trail(m, [[s * 0.14, 1.07, -0.41], [s * 0.26, 1.5, -0.57], elbow, branch], [0.13, 0.088, 0.063, 0.034], bark);
      spike(m, elbow, [s * 0.28, 2.1, -0.86], 0.042, bark);
      spike(m, branch, [s * 0.64, 2.42, -0.79], 0.039, moss);
      spike(m, branch, [s * 0.75, 2.21, -0.97], 0.041, bark);
      for (const [x, y, z, r, cap] of [
        [0.29, 1.4, -0.58, 0.14, '#e6b46a'],
        [0.47, 1.64, -0.43, 0.11, '#c98663'],
        [0.31, 1.2, -0.17, 0.1, '#e8c491'],
      ]) {
        m.rod([s * x, y, z], [s * (x + 0.036), y + r * 1.48, z], r * 0.3, r * 0.24, ivory, 7);
        m.oval(s * (x + 0.04), y + r * 1.5, z, r, r * 0.47, r * 0.86, cap);
        m.oval(s * (x + 0.04), y + r * 1.39, z, r * 0.86, r * 0.17, r * 0.74, ivory);
      }
    }
  };

  function prism(m, [x, y, z], radius, height, faces) {
    const middle = [
      [x + radius, y, z],
      [x, y, z + radius],
      [x - radius, y, z],
      [x, y, z - radius],
    ];
    for (let i = 0; i < middle.length; i++) {
      const a = middle[i],
        b = middle[(i + 1) % middle.length];
      m.membrane([x + radius * 0.34, y + height, z], a, b, faces[i % 2]);
      m.membrane([x - radius * 0.2, y - height * 0.71, z], a, b, faces[1 - (i % 2)]);
    }
  }

  sculptures['tanazir-quandrix'] = (m, { dragon, glow, spike, stand }) => {
    const teal = glow('#46cbba', 0.43);
    const facets = [glow('#b3ffe2', 0.69), glow('#438de0', 0.45)];
    m.figureScale(1.32);
    stand(m, 1.06, 0, -0.09);
    m.offset(0, 0.32, 0);
    dragon(m, '', ['#297e83', '#224d89', '#62c9b1'], {
      bands: ['#407eb3', '#25858f', '#3ba59e', '#275880', '#306fa3'],
      spines: teal,
      eye: glow('#dcffee'),
      wingTips: [
        [1.86, 2.18, 0.5],
        [1.79, 1.8, -0.39],
        [1.62, 1.21, -0.79],
        [0.99, 1.12, -0.94],
      ],
    });
    for (const s of [-1, 1]) {
      spike(m, [s * 0.157, 2.057, 0.47], [s * 0.29, 2.3, 0.17], 0.09, teal);
      for (const [x, y, z, r, h] of [
        [0.37, 2.5, 0.14, 0.12, 0.18],
        [0.57, 2.63, 0.06, 0.069, 0.105],
        [1.16, 2.4, -0.09, 0.15, 0.21],
        [1.36, 2.54, -0.19, 0.08, 0.127],
        [1.27, 1.62, -1.08, 0.122, 0.15],
        [1.37, 1.43, -1.25, 0.063, 0.091],
      ])
        prism(m, [s * x, y, z], r, h, facets);
    }
    prism(m, [0, 2.32, 0.68], 0.098, 0.173, facets);
    m.offset(0, 0, 0);
  };

  function ribbon(m, spine, widths, [light, shade]) {
    const edge = (i, side) => spine[i].map((value, axis) => value + side * widths[i][axis]);
    for (let i = 1; i < spine.length; i++)
      for (const side of [-1, 1]) {
        const color = side > 0 ? light : shade;
        m.membrane(spine[i - 1], edge(i - 1, side), spine[i], color);
        m.membrane(edge(i - 1, side), edge(i, side), spine[i], color);
      }
  }

  sculptures['galazeth-prismari'] = (m, { dragon, glow }) => {
    const hot = ['#e45256', '#b73467', '#a83260', '#ce537b', '#8c3c79'];
    const cold = ['#62e0ec', '#3aa6e0', '#475bad', '#546dbe', '#464695'];
    const bands = hot.map((color, panel) => ({ color, panel }));
    const prismWing = {
      ...m,
      membrane(a, b, c, material) {
        const { panel } = material;
        const water = a[0] + b[0] + c[0] > 0;
        m.membrane(a, b, c, panel === undefined ? material : (water ? cold : hot)[panel]);
      },
    };
    m.figureScale(1.37);
    dragon(prismWing, 'white', ['#81608e', '#b46093', '#be96b0'], {
      bands,
      eye: glow('#ffe7eb'),
      wingTips: [
        [1.82, 1.91, 0.57],
        [1.53, 1.71, -0.72],
        [1.14, 1.4, -0.88],
        [0.73, 1.06, -1.07],
      ],
    });
    for (const s of [-1, 1]) {
      const water = s > 0;
      const [edge, mid, base] = water ? ['#aaf2fa', '#4dbbea', '#5269b9'] : ['#ffab81', '#e65870', '#a63e6c'];
      const highlights = [glow(edge, 0.54), glow(mid, 0.28)];
      m.oval(s * 0.107, 2.017, 0.64, 0.102, 0.1, 0.13, base);
      m.oval(s * 0.147, 1.996, 0.741, 0.038, 0.025, 0.049, glow(edge));
      for (const [x, y, z, r] of [
        [0.105, 1.73, 0.432, 0.057],
        [0.119, 1.465, 0.318, 0.072],
        [0.153, 1.252, 0.254, 0.093],
        [0.212, 1.007, 0.17, 0.13],
        [0.223, 0.954, -0.164, 0.121],
      ])
        m.rod([s * x, y - r * 0.62, z + r], [s * (x - r * 0.23), y + r * 0.56, z - r], r, r * 0.38, base, 7);
      ribbon(
        m,
        [
          [s * 0.1, 2.056, 0.64],
          [s * 0.23, 2.27, 0.43],
          [s * 0.42, 2.39, 0.17],
          [s * 0.58, 2.36, -0.18],
          [s * 0.6, 2.52, -0.42],
        ],
        [
          [0.06, 0.032, 0.04],
          [0.09, 0.056, 0.1],
          [0.108, 0.113, 0.056],
          [0.074, 0.08, 0.04],
          [0.004, 0.004, 0.004],
        ],
        highlights,
      );
      ribbon(
        m,
        [
          [s * 0.27, 1.58, -0.18],
          [s * 0.51, 1.89, -0.29],
          [s * 0.85, 2.15, -0.22],
          [s * 1.23, 2.25, -0.32],
          [s * 1.51, 2.16, -0.59],
          [s * 1.66, 2.28, -0.78],
        ],
        [
          [0, 0.036, 0.06],
          [0.04, 0.065, 0.12],
          [0.04, 0.104, 0.14],
          [0.06, 0.134, 0.15],
          [0.04, 0.115, 0.074],
          [0, 0.004, 0.004],
        ],
        highlights,
      );
      ribbon(
        m,
        [
          [s * 0.46, 1.62, -0.39],
          [s * 0.71, 1.49, -0.65],
          [s * 0.93, 1.45, -0.91],
          [s * 1.12, 1.62, -1.24],
        ],
        [
          [0, 0.025, 0.034],
          [0.042, 0.079, 0.082],
          [0.044, 0.072, 0.05],
          [0, 0.004, 0.004],
        ],
        [mid, base],
      );
    }
  };

  function feather(m, a, b, width, [light, shade, shaft]) {
    const middle = a.map((value, axis) => value + (b[axis] - value) * 0.58);
    const [x, y, z] = middle;
    const lobe = [x, y + width * 0.51, z + width];
    const barb = [x + (b[0] - a[0]) * 0.13, y - width * 0.45, z - width];
    const notch = [x, y - width * 0.2, z - width * 0.45];
    m.membrane(a, lobe, middle, light);
    m.membrane(lobe, b, middle, light);
    m.membrane(a, notch, middle, shade);
    m.membrane(notch, barb, middle, shade);
    m.membrane(barb, b, middle, shade);
    m.rod(a, b, width * 0.24, 0.004, shaft, 6);
  }

  sculptures['shadrix-silverquill'] = (m, { dragon, glow, metal }) => {
    const ink = '#333143';
    const silver = metal('#dae0ea', 0.82, 0.37);
    const quill = [silver, '#777c95', '#eff4fa'];
    m.figureScale(1.38);
    dragon(m, '', [ink, '#3d4059', '#c0c7d9'], {
      bands: ['#6c7089', '#44445b', '#252b3c', '#858894', '#444454'],
      eye: glow('#f0edff'),
      spines: '#84899d',
      wingTips: [
        [1.56, 2.04, 0.48],
        [1.41, 1.72, -0.59],
        [1.08, 1.48, -1.0],
        [0.73, 1.28, -1.0],
      ],
    });
    feather(m, [0, 2.056, 0.7], [0.03, 2.92, -0.37], 0.168, quill);
    for (const s of [-1, 1]) {
      feather(m, [s * 0.096, 2.064, 0.61], [s * 0.37, 2.69, -0.38], 0.14, quill);
      feather(m, [s * 0.147, 2.014, 0.54], [s * 0.58, 2.39, -0.43], 0.122, quill);
      feather(m, [s * 0.139, 1.91, 0.54], [s * 0.44, 2.08, -0.26], 0.104, quill);
      for (const [x, y, z, w] of [
        [1.48, 2.24, -0.24, 0.156],
        [1.46, 1.94, -0.58, 0.153],
        [1.31, 1.62, -0.95, 0.137],
        [1.07, 1.36, -1.23, 0.119],
        [0.76, 1.19, -1.24, 0.1],
      ]) {
        feather(m, [s * (0.44 + (x - 0.76) * 0.17), 1.82, -0.37], [s * x, y, z], w, quill);
      }
      m.rod([s * 0.11, 2.053, 0.793], [s * 0.208, 2.062, 0.507], 0.029, 0.034, silver, 6);
    }
    feather(m, [-0.45, 0.61, -0.83], [-1.26, 0.94, -0.92], 0.14, quill);
  };

  sculptures.ember = (m, kit) => {
    const { dragon, glow, metal, spike } = kit;
    const iron = metal('#5d444a', 0.68, 0.44);
    const gold = metal('#d39a53', 0.85, 0.29);
    const heat = glow('#ffb944');
    m.figureScale(1.27);
    dragon(m, 'red', ['#9e372a', '#762c32', '#b86035'], {
      bands: ['#c05937', '#7d3233', '#963b31', '#5c2935', '#a34634'],
      spines: iron,
      eye: heat,
      wingTips: [
        [1.67, 2.24, 0.38],
        [1.56, 1.69, -0.43],
        [1.14, 1.19, -0.88],
        [0.72, 0.98, -1.05],
      ],
    });
    m.oval(0, 2.082, 0.55, 0.187, 0.083, 0.196, iron);
    spike(m, [0, 2.083, 0.58], [0, 2.26, 0.32], 0.081, gold);
    for (const s of [-1, 1]) {
      m.rod([s * 0.052, 2.02, 0.901], [s * 0.183, 2.08, 0.55], 0.034, 0.064, gold, 6);
      for (const [z, y, x, r] of [
        [0.39, 1.32, 0.154, 0.106],
        [0.28, 1.11, 0.247, 0.151],
        [0.11, 0.94, 0.305, 0.164],
        [-0.15, 0.926, 0.278, 0.172],
        [-0.38, 0.83, 0.303, 0.141],
      ]) {
        const front = [s * x, y, z + 0.137];
        const rear = [s * (x + 0.02), y + 0.08, z - 0.12];
        m.rod(front, rear, r, r * 0.81, gold, 6);
        m.rod(
          [front[0], front[1] + 0.015, front[2] - 0.034],
          [rear[0], rear[1] + 0.015, rear[2] + 0.019],
          r * 0.88,
          r * 0.73,
          iron,
          6,
        );
        m.rod(
          [s * (x + r * 0.53), y + r * 0.46, z + 0.063],
          [s * (x + r * 0.54), y + r * 0.56, z - 0.063],
          0.026,
          0.012,
          heat,
          5,
        );
      }
      flame(m, kit, [s * 0.35, 1.04, -0.36], 0.32, s * 0.08, '#fa572e', '#ffe0a1');
      flame(m, kit, [s * 0.49, 1.89, -0.29], 0.29, s * 0.12, '#e95e31', '#ffd67f');
    }
    for (const [y, z, height] of [
      [2.14, 0.33, 0.32],
      [1.87, 0.18, 0.27],
      [1.48, -0.11, 0.37],
      [1.19, -0.46, 0.48],
    ])
      flame(m, kit, [0, y, z], height, -0.035, '#f55731', '#ffe090');
  };

  sculptures.orinix = (m, kit) => {
    const { dragon, glow, metal, trail } = kit;
    const moonstone = metal('#90b9c9', 0.79, 0.3);
    const ice = glow('#a6ddff', 0.84);
    m.figureScale(1.27);
    dragon(m, 'lunar', ['#496e85', '#3e5186', '#8ab4ba'], {
      bands: ['#517cb3', '#3f5d9d', '#37447c', '#6075ab', '#384e75'],
      spines: '#6da0bf',
      eye: ice,
      wingTips: [
        [1.76, 2.09, 0.57],
        [1.75, 1.93, -0.58],
        [1.42, 1.48, -0.93],
        [0.85, 1.42, -1.13],
      ],
    });
    // Un creciente de piedra lunar enmarca la corona de fuego frío.
    for (const s of [-1, 1]) {
      const crescent = [
        [0, 2.13, 0.42],
        [s * 0.23, 2.131, 0.401],
        [s * 0.405, 2.265, 0.393],
        [s * 0.438, 2.45, 0.36],
        [s * 0.33, 2.64, 0.302],
      ];
      trail(m, crescent, [0.077, 0.09, 0.075, 0.044, 0.004], moonstone);
      const edge = [s * 0.47, 1.88, -0.29];
      m.rod(edge, [s * 1.075, 2.25, -0.11], 0.051, 0.013, moonstone, 6);
      flame(m, kit, [s * 0.68, 1.985, -0.23], 0.29, s * 0.2, '#536aff', '#b2e2ff');
      flame(m, kit, [s * 0.85, 2.08, -0.2], 0.34, s * 0.17, '#4b62ea', '#b8f2ff');
    }
    flame(m, kit, [0, 2.17, 0.42], 0.37, 0.055, '#5b78fd', '#e2faff');
    flame(m, kit, [-0.62, 0.59, -0.79], 0.31, -0.16, '#5269eb', '#c8f5ff');
  };

  sculptures.jabberwock = (m, { glow, trail, spike, bone }) => {
    const hide = '#76518c',
      shade = '#4e3968',
      scales = '#93ac60';
    const lip = '#b1bb72',
      membrane = '#705282',
      web = '#a185a1';
    const eye = glow('#ff873a');
    m.figureScale(1.26);
    m.oval(0, 0.92, -0.16, 0.241, 0.382, 0.29, shade);
    m.oval(0, 1.23, 0.026, 0.24, 0.277, 0.226, hide);
    const throat = [
      [0, 1.34, 0.09],
      [0, 1.66, 0.055],
      [-0.04, 2.03, 0.014],
      [-0.05, 2.36, 0.21],
      [0.02, 2.53, 0.44],
    ];
    trail(m, throat, [0.149, 0.116, 0.097, 0.094, 0.132], hide);
    trail(
      m,
      [
        [0, 1.49, 0.206],
        [-0.009, 1.75, 0.152],
        [-0.038, 2.05, 0.11],
        [-0.049, 2.34, 0.299],
        [0.02, 2.49, 0.531],
      ],
      [0.062, 0.057, 0.048, 0.041, 0.061],
      scales,
    );
    const tail = [
      [0, 0.77, -0.33],
      [0.17, 0.55, -0.62],
      [0.46, 0.46, -0.84],
      [0.78, 0.54, -0.97],
      [0.91, 0.69, -0.98],
      [0.84, 0.87, -0.85],
    ];
    trail(m, tail, [0.135, 0.096, 0.064, 0.045, 0.031, 0.004], hide);
    m.oval(0.02, 2.56, 0.465, 0.225, 0.185, 0.241, hide);
    m.oval(0.02, 2.52, 0.669, 0.173, 0.071, 0.131, lip);
    m.oval(0.02, 2.424, 0.651, 0.158, 0.042, 0.141, scales);
    m.oval(0.02, 2.467, 0.648, 0.161, 0.028, 0.139, '#402c49');
    for (const s of [-1, 1]) {
      m.rod([0.02 + s * 0.055, 2.505, 0.765], [0.02 + s * 0.056, 2.399, 0.798], 0.033, 0.026, bone, 5);
      m.oval(0.02 + s * 0.163, 2.616, 0.568, 0.09, 0.087, 0.082, shade);
      m.oval(0.02 + s * 0.19, 2.628, 0.603, 0.068, 0.059, 0.059, eye);
      m.oval(0.02 + s * 0.196, 2.638, 0.637, 0.029, 0.034, 0.028, glow('#ffe484'));
      m.membrane(
        [0.02 + s * 0.141, 2.609, 0.396],
        [0.02 + s * 0.409, 2.78, 0.216],
        [0.02 + s * 0.22, 2.46, 0.332],
        scales,
      );
      m.rod([0.02 + s * 0.143, 2.558, 0.418], [0.02 + s * 0.409, 2.78, 0.216], 0.032, 0.004, lip, 5);
      for (const [y, z, x] of [
        [1.18, 0.166, 0.15],
        [1.02, 0.129, 0.17],
        [0.86, 0.064, 0.136],
      ]) {
        m.rod([s * 0.035, y - 0.054, z + 0.067], [s * x, y + 0.042, z], 0.063, 0.076, scales, 6);
        m.rod([s * 0.027, y - 0.034, z + 0.092], [s * x, y + 0.063, z + 0.033], 0.018, 0.014, lip, 5);
      }
      const knee = [s * 0.27, 0.59, 0.085],
        ankle = [s * 0.31, 0.229, -0.139 + s * 0.07];
      trail(m, [[s * 0.134, 0.906, -0.183], knee, [s * 0.29, 0.377, -0.198], ankle], [0.13, 0.077, 0.058, 0.047], hide);
      for (const toe of [-1, 0, 1]) spike(m, ankle, [ankle[0] + toe * 0.08, 0.187, ankle[2] + 0.168], 0.031, scales);
      const shoulder = [s * 0.174, 1.3, 0.016];
      const wrist = [s * 0.54, s > 0 ? 0.99 : 0.82, s > 0 ? 0.36 : 0.42];
      trail(m, [shoulder, [s * 0.462, 1.11, -0.047], wrist], [0.098, 0.073, 0.057], hide);
      m.oval(...wrist, 0.085, 0.057, 0.075, hide);
      for (let finger = 0; finger < 4; finger++) {
        const x = wrist[0] + s * (finger - 1.5) * 0.051;
        const z = wrist[2] + 0.14 + (finger % 2) * 0.065;
        trail(
          m,
          [
            [x, wrist[1], wrist[2] + 0.031],
            [x + s * (finger - 1.1) * 0.05, wrist[1] - 0.062, z],
            [x + s * (finger - 1) * 0.061, wrist[1] - 0.193, z + 0.06],
          ],
          [0.031, 0.027, 0.015],
          scales,
        );
        spike(
          m,
          [x + s * (finger - 1) * 0.061, wrist[1] - 0.193, z + 0.06],
          [x + s * (finger - 1) * 0.062, wrist[1] - 0.255, z + 0.043],
          0.018,
          bone,
        );
      }
      tornWing(
        m,
        s,
        [0.141, 1.27, -0.201],
        [0.58, 1.81, -0.486],
        [
          [1.28, 2.027, -0.504],
          [1.16, 1.57, -0.85],
          [0.87, 1.25, -0.963],
          [0.54, 1.13, -0.829],
          [0.225, 1.18, -0.551],
        ],
        web,
        membrane,
      );
    }
  };

  function coil(m, { trail }, path, radii, hide, belly) {
    trail(m, path, radii, hide);
    for (let i = 1; i < path.length - 1; i++) {
      const [x, y, z] = path[i];
      const r = radii[i];
      m.oval(x, y, z, r, r * 0.99, r, hide);
    }
    trail(
      m,
      path.map(([x, y, z], i) => [x, y - radii[i] * 0.6, z + radii[i] * 0.22]),
      radii.map(r => r * 0.44),
      belly,
    );
  }

  sculptures.bakunawa = (m, kit) => {
    const { glow, spike, trail, metal } = kit;
    const hide = '#284671',
      belly = '#7eacc5';
    const silver = metal('#a9c7d6', 0.85, 0.3);
    const iris = glow('#b7f2ff'),
      mouth = '#2b203b',
      gums = '#6a4566';
    m.figureScale(1.15);
    const body = [
      [-1.45, 0.58, -0.34],
      [-1.19, 0.33, -0.52],
      [-0.83, 0.33, -0.89],
      [-0.39, 0.4, -0.74],
      [0.15, 0.384, -0.5],
      [0.49, 0.55, -0.32],
      [0.66, 0.76, 0.03],
      [0.51, 1.06, 0.33],
      [0.2, 1.39, 0.39],
      [0, 1.55, 0.54],
    ];
    coil(m, kit, body, [0.046, 0.078, 0.137, 0.19, 0.227, 0.243, 0.256, 0.238, 0.196, 0.229], hide, belly);
    ribbon(
      m,
      [
        [-1.04, 0.34, -0.63],
        [-1.37, 0.54, -0.44],
        [-1.59, 0.77, -0.32],
        [-1.69, 0.96, -0.47],
      ],
      [
        [0, 0.025, 0.035],
        [0.029, 0.137, 0.12],
        [0.037, 0.117, 0.132],
        [0.004, 0.004, 0],
      ],
      [silver, '#5e7fa9'],
    );
    for (const [x, y, z, r] of [
      [-0.82, 0.44, -0.9, 0.067],
      [-0.4, 0.55, -0.74, 0.1],
      [0.13, 0.55, -0.53, 0.109],
      [0.47, 0.746, -0.36, 0.104],
      [0.66, 0.976, -0.031, 0.117],
      [0.5, 1.244, 0.269, 0.111],
      [0.3, 1.531, 0.317, 0.105],
    ]) {
      spike(m, [x, y, z], [x + 0.07, y + 0.295, z - 0.22], r, silver);
      m.oval(x, y, z, r * 1.2, r * 0.75, r * 1.26, '#526887');
    }
    m.oval(0, 1.56, 0.577, 0.315, 0.268, 0.26, hide);
    m.oval(0, 1.527, 0.784, 0.325, 0.248, 0.181, mouth);
    m.oval(0, 1.363, 0.961, 0.281, 0.079, 0.307, belly);
    m.oval(0, 1.403, 0.999, 0.237, 0.052, 0.248, gums);
    m.oval(0, 1.779, 0.82, 0.281, 0.112, 0.241, hide);
    m.oval(0, 1.713, 0.849, 0.262, 0.071, 0.231, mouth);
    m.oval(0, 1.449, 0.996, 0.091, 0.024, 0.152, '#985b83');
    for (const s of [-1, 1]) {
      m.oval(s * 0.226, 1.764, 0.719, 0.09, 0.06, 0.074, '#141e3a');
      m.oval(s * 0.255, 1.766, 0.745, 0.049, 0.037, 0.045, iris);
      m.rod([s * 0.26, 1.835, 0.643], [s * 0.211, 1.801, 0.84], 0.05, 0.024, '#6184a6', 6);
      m.oval(s * 0.096, 1.841, 0.98, 0.043, 0.034, 0.051, '#182845');
      trail(
        m,
        [
          [s * 0.173, 1.823, 0.568],
          [s * 0.363, 1.971, 0.409],
          [s * 0.454, 1.998, 0.153],
          [s * 0.407, 2.086, -0.039],
        ],
        [0.087, 0.071, 0.037, 0.005],
        silver,
      );
      for (const [x, z, length] of [
        [0.231, 0.741, 0.16],
        [0.225, 0.865, 0.117],
        [0.188, 0.964, 0.186],
        [0.12, 1.015, 0.132],
      ]) {
        spike(m, [s * x, 1.734, z], [s * (x - 0.018), 1.734 - length, z + 0.026], 0.031, silver);
        spike(m, [s * x * 0.93, 1.407, z + 0.036], [s * (x - 0.016), 1.407 + length * 0.68, z + 0.058], 0.029, silver);
      }
      for (const [y, z, width] of [
        [1.598, 0.563, 0.393],
        [1.489, 0.559, 0.48],
        [1.36, 0.52, 0.469],
      ]) {
        const front = [s * 0.271, y, z];
        const tip = [s * width, y + 0.191, z - 0.28];
        m.membrane(front, tip, [s * 0.259, y - 0.137, z - 0.174], '#446487');
        m.rod(front, tip, 0.028, 0.007, silver, 6);
      }
    }
  };

  sculptures['dragon-turtle'] = (m, { glow, metal, spike, trail }) => {
    const hide = '#5a837a',
      under = '#a1aa79',
      shell = '#42665b';
    const rim = '#90aa83',
      scute = '#638f7a',
      reef = '#bc8b75';
    const fang = metal('#c4cfa5', 0.7, 0.43);
    m.figureScale(1.18);
    m.oval(0, 0.515, -0.146, 0.728, 0.274, 0.853, under);
    m.form(
      0,
      0.58,
      -0.157,
      [
        [0, 0.727, 0.9],
        [0.127, 0.83, 0.974],
        [0.274, 0.758, 0.896],
        [0.47, 0.558, 0.678],
        [0.61, 0.299, 0.429],
        [0.664, 0.06, 0.128],
      ],
      shell,
      14,
    );
    m.oval(0, 0.625, -0.148, 0.846, 0.101, 0.979, rim);
    trail(
      m,
      [
        [0, 0.47, -0.872],
        [0.12, 0.37, -1.044],
        [0.35, 0.282, -1.192],
        [0.63, 0.325, -1.198],
      ],
      [0.161, 0.108, 0.074, 0.005],
      hide,
    );
    trail(
      m,
      [
        [0, 0.51, 0.508],
        [0, 0.646, 0.788],
        [0, 0.882, 0.942],
      ],
      [0.267, 0.209, 0.192],
      hide,
    );
    m.oval(0, 0.941, 0.973, 0.275, 0.209, 0.237, hide);
    m.oval(0, 0.847, 1.224, 0.195, 0.059, 0.214, under);
    m.oval(0, 0.912, 1.203, 0.192, 0.048, 0.212, '#34494a');
    m.oval(0, 0.995, 1.201, 0.201, 0.099, 0.227, hide);
    for (const [x, y, z, radius, height] of [
      [0, 1.211, -0.26, 0.188, 0.35],
      [0, 1.186, 0.12, 0.167, 0.238],
      [0, 1.148, -0.59, 0.176, 0.289],
      [0, 1.032, 0.424, 0.14, 0.196],
    ]) {
      m.rod([x, y - 0.061, z], [x, y + 0.047, z], radius * 1.24, radius * 0.87, scute, 6);
      m.rod([x, y + 0.031, z], [x + 0.027, y + height, z - 0.13], radius * 0.81, 0.015, rim, 5);
    }
    for (const s of [-1, 1]) {
      m.oval(s * 0.202, 1.022, 1.082, 0.083, 0.056, 0.055, '#304d49');
      m.oval(s * 0.242, 1.025, 1.104, 0.048, 0.034, 0.046, glow('#ffce72'));
      m.rod([s * 0.258, 1.03, 0.944], [s * 0.168, 1.06, 1.188], 0.061, 0.022, rim, 6);
      spike(m, [s * 0.183, 1.055, 0.905], [s * 0.375, 1.35, 0.779], 0.094, fang);
      spike(m, [s * 0.156, 0.955, 1.324], [s * 0.164, 0.825, 1.356], 0.042, fang);
      for (const [x, y, z, radius] of [
        [0.42, 1.04, 0.199, 0.179],
        [0.488, 1.064, -0.18, 0.196],
        [0.426, 1.034, -0.567, 0.178],
        [0.367, 0.914, -0.827, 0.138],
        [0.68, 0.846, 0.276, 0.144],
        [0.712, 0.855, -0.443, 0.136],
      ]) {
        m.rod([s * x, y - 0.075, z], [s * x, y + 0.018, z], radius, radius * 0.77, scute, 6);
        m.rod(
          [s * x, y, z],
          [s * (x + 0.096), y + radius * 1.43, z - 0.073],
          radius * 0.69,
          0.014,
          z < -0.4 ? '#75968a' : rim,
          5,
        );
      }
      const coral = [s * 0.593, 0.986, -0.431];
      m.rod(coral, [s * 0.66, 1.272, -0.401], 0.052, 0.025, reef, 6);
      m.rod([s * 0.629, 1.106, -0.419], [s * 0.768, 1.239, -0.446], 0.035, 0.016, reef, 6);
      m.rod([s * 0.624, 1.131, -0.415], [s * 0.568, 1.204, -0.334], 0.031, 0.018, reef, 6);
      for (const z of [0.428, -0.625]) {
        const wrist = [s * (z > 0 ? 0.787 : 0.69), 0.31, z + 0.127];
        trail(m, [[s * 0.468, 0.531, z], [s * 0.73, 0.419, z - 0.079], wrist], [0.197, 0.153, 0.127], hide);
        m.oval(wrist[0], 0.257, wrist[2] + 0.054, 0.172, 0.081, 0.179, hide);
        for (const toe of [-1, 0, 1])
          spike(
            m,
            [wrist[0] + toe * 0.088, 0.258, wrist[2] + 0.133],
            [wrist[0] + toe * 0.112, 0.19, wrist[2] + 0.261],
            0.047,
            fang,
          );
      }
    }
  };

  sculptures['sea-serpent'] = (m, kit) => {
    const { glow, spike, trail } = kit;
    const hide = '#327c76',
      belly = '#9bbe89',
      scale = '#59a598';
    const sail = ['#86d9c4', '#318f9a'];
    m.figureScale(1.23);
    const body = [
      [0.06, 0.84, -0.76],
      [0.48, 0.759, -0.82],
      [0.83, 0.604, -0.619],
      [0.908, 0.485, -0.198],
      [0.761, 0.433, 0.283],
      [0.411, 0.447, 0.566],
      [-0.1, 0.541, 0.601],
      [-0.531, 0.642, 0.331],
      [-0.655, 0.817, -0.071],
      [-0.483, 1.162, -0.298],
      [-0.262, 1.566, -0.214],
      [-0.17, 1.919, -0.043],
      [-0.149, 2.035, 0.257],
    ];
    coil(
      m,
      kit,
      body,
      [0.022, 0.071, 0.103, 0.132, 0.173, 0.21, 0.241, 0.25, 0.24, 0.207, 0.158, 0.139, 0.184],
      hide,
      belly,
    );
    ribbon(
      m,
      [
        [0.372, 0.768, -0.801],
        [0.088, 0.86, -0.759],
        [-0.115, 0.999, -0.82],
        [-0.264, 1.081, -1.022],
      ],
      [
        [0, 0.031, 0.057],
        [0.05, 0.109, 0.139],
        [0.078, 0.124, 0.132],
        [0.003, 0.004, 0.005],
      ],
      sail,
    );
    const crest = body.slice(2, -1).map(([x, y, z], i) => [x, y + (i < 7 ? 0.145 : 0.019), z - (i < 7 ? 0.076 : 0.15)]);
    trail(m, crest, [0.034, 0.043, 0.052, 0.062, 0.074, 0.078, 0.077, 0.068, 0.058, 0.045], scale);
    for (let i = 1; i < crest.length; i++) {
      const a = crest[i - 1],
        b = crest[i];
      const tip = [(a[0] + b[0]) * 0.5, Math.max(a[1], b[1]) + 0.234, (a[2] + b[2]) * 0.5 - 0.175];
      m.membrane(a, tip, b, sail[i % 2]);
      m.rod(a, tip, 0.031, 0.004, scale, 5);
    }
    m.offset(-0.149, 2.035, 0.257);
    m.oval(0, 0.017, 0.027, 0.211, 0.167, 0.228, hide);
    m.oval(0, -0.107, 0.242, 0.135, 0.039, 0.207, belly);
    m.oval(0, -0.056, 0.251, 0.138, 0.038, 0.204, '#3d4c53');
    m.oval(0, 0.01, 0.255, 0.156, 0.085, 0.214, scale);
    const dorsal = [
      [0, 0.104, 0.204],
      [0, 0.163, 0.04],
      [0, 0.152, -0.154],
      [0, 0.001, -0.314],
    ];
    for (let i = 1; i < dorsal.length; i++) {
      const a = dorsal[i - 1],
        b = dorsal[i];
      const tip = [0, 0.56 - i * 0.068, b[2] - 0.16];
      m.membrane(a, tip, b, sail[i % 2]);
      m.rod(a, tip, 0.036, 0.004, scale, 6);
    }
    for (const s of [-1, 1]) {
      m.oval(s * 0.156, 0.064, 0.143, 0.079, 0.055, 0.066, '#375360');
      m.oval(s * 0.187, 0.064, 0.178, 0.047, 0.027, 0.034, glow('#f8d87a'));
      spike(m, [s * 0.119, -0.002, 0.35], [s * 0.14, -0.114, 0.375], 0.032, '#c5e0b9');
      const ribs = [
        [0.15, 0.105, 0.019],
        [0.176, -0.012, -0.058],
        [0.126, -0.114, -0.122],
      ];
      const tips = [
        [0.494, 0.236, -0.276],
        [0.444, 0.08, -0.381],
        [0.359, -0.071, -0.334],
      ];
      ribbon(
        m,
        [
          [s * 0.125, 0.05, 0.04],
          [s * 0.287, 0.054, -0.123],
          [s * 0.448, 0.084, -0.264],
          [s * 0.536, 0.163, -0.41],
        ],
        [
          [0, 0.116, 0.027],
          [0.025, 0.147, 0.056],
          [0.025, 0.096, 0.047],
          [0.004, 0.004, 0.004],
        ],
        sail,
      );
      for (let i = 0; i < ribs.length; i++) {
        const [x, y, z] = ribs[i],
          [endX, endY, endZ] = tips[i];
        m.rod([s * x, y, z], [s * endX, endY, endZ], 0.02, 0.003, i === 0 ? belly : scale, 5);
      }
    }
    m.offset(0, 0, 0);
  };
})(globalThis);
