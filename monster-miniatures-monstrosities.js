/* Esculturas de las monstruosidades legendarias. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];

  sculptures.tarrasque = (m, { trail, spike, bone, glow }) => {
    const hide = '#8d9163';
    const belly = '#bba176';
    const shell = '#5d5441';
    const ridge = '#a48c60';
    const mouth = '#472c2c';
    m.oval(0, 1.38, -0.23, 0.65, 0.82, 0.94, hide);
    m.oval(0, 1.77, 0.26, 0.67, 0.67, 0.71, hide);
    m.oval(0, 1.48, 0.43, 0.47, 0.61, 0.45, belly);
    m.oval(0, 2.02, -0.36, 0.8, 0.64, 1.14, shell);
    const tail = [
      [0, 1.31, -0.86],
      [-0.13, 1.12, -1.33],
      [-0.36, 0.76, -1.88],
      [-0.83, 0.55, -2.2],
      [-1.42, 0.54, -2.18],
      [-1.85, 0.8, -1.86],
      [-2.02, 1.17, -1.49],
    ];
    trail(m, tail, [0.45, 0.38, 0.31, 0.24, 0.17, 0.1, 0.01], hide);
    for (const [i, [x, y, z]] of tail.slice(1, -1).entries()) {
      const radius = 0.25 - i * 0.031;
      m.oval(x, y + radius * 0.7, z, radius * 1.39, radius, radius * 1.48, shell);
      spike(m, [x, y + radius * 1.29, z], [x - 0.18, y + radius * 2.5, z - 0.13], radius * 0.58, ridge);
    }
    for (const [z, y, width] of [
      [0.36, 2.22, 0.6],
      [-0.1, 2.39, 0.75],
      [-0.55, 2.38, 0.77],
      [-0.98, 2.21, 0.64],
      [-1.3, 1.94, 0.44],
    ]) {
      m.oval(0, y, z, width, 0.26, 0.34, shell);
      trail(
        m,
        [
          [0, y + 0.13, z],
          [0.03, y + 0.47, z - 0.14],
          [0.12, y + 0.76, z - 0.33],
        ],
        [0.19, 0.108, 0.006],
        ridge,
      );
      for (const side of sides) {
        const shoulder = [side * width * 0.83, y - 0.03, z];
        m.oval(...shoulder, 0.21, 0.17, 0.29, '#736950');
        spike(m, shoulder, [side * (width + 0.31), y + 0.28, z - 0.24], 0.16, ridge);
      }
    }
    for (const [y, z, width] of [
      [1.22, 0.7, 0.33],
      [1.43, 0.79, 0.42],
      [1.65, 0.82, 0.44],
      [1.87, 0.82, 0.39],
    ])
      m.oval(0, y, z, width, 0.086, 0.09, '#a99164');
    m.oval(0, 2.13, 0.74, 0.46, 0.46, 0.55, hide);
    m.oval(0, 2.31, 1.12, 0.48, 0.37, 0.51, hide);
    m.oval(0, 2.277, 1.503, 0.344, 0.175, 0.385, hide);
    m.oval(0, 1.966, 1.445, 0.31, 0.326, 0.369, mouth);
    m.rod([0, 1.938, 1.157], [0, 1.573, 1.994], 0.277, 0.178, hide, 10);
    m.oval(0, 1.698, 1.827, 0.218, 0.067, 0.288, '#984f4a');
    for (const side of sides) {
      const step = side < 0 ? 0.21 : -0.23;
      m.oval(side * 0.475, 1.24, -0.31, 0.375, 0.46, 0.42, hide);
      const knee = [side * 0.635, 0.77, 0.23 + step];
      const ankle = [side * 0.72, 0.31, -0.05 + step];
      trail(m, [[side * 0.47, 1.31, -0.38], knee, ankle], [0.36, 0.27, 0.237], hide);
      m.oval(...knee, 0.282, 0.25, 0.25, '#787858');
      m.oval(ankle[0], 0.285, step + 0.18, 0.26, 0.116, 0.362, hide);
      for (const dx of [-0.15, 0, 0.15])
        spike(m, [ankle[0] + dx, 0.283, step + 0.433], [ankle[0] + dx * 1.25, 0.19, step + 0.635], 0.073, bone);
      const shoulder = [side * 0.564, 1.93, 0.31];
      const elbow = [side * 0.97, 1.55, 0.65 + step];
      const wrist = [side * 1.08, 1.36, 1.06 + step];
      trail(m, [shoulder, elbow, wrist], [0.247, 0.18, 0.152], hide);
      m.oval(...shoulder, 0.26, 0.22, 0.28, shell);
      m.oval(...wrist, 0.166, 0.155, 0.205, hide);
      for (const dx of [-0.09, 0.04, 0.15])
        trail(
          m,
          [
            [wrist[0] + side * dx, 1.37, wrist[2] + 0.142],
            [wrist[0] + side * dx * 1.2, 1.28, wrist[2] + 0.33],
            [wrist[0] + side * dx, 1.16, wrist[2] + 0.39],
          ],
          [0.065, 0.047, 0.008],
          bone,
        );
      trail(
        m,
        [
          [side * 0.39, 2.49, 1.03],
          [side * 0.65, 2.59, 1.35],
          [side * 0.71, 2.69, 1.73],
          [side * 0.65, 2.84, 2.04],
        ],
        [0.2, 0.147, 0.079, 0.005],
        bone,
      );
      m.oval(side * 0.396, 2.431, 1.425, 0.106, 0.081, 0.133, shell);
      m.oval(side * 0.444, 2.438, 1.497, 0.051, 0.04, 0.059, glow('#ffb957'));
      m.oval(side * 0.138, 2.32, 1.848, 0.062, 0.035, 0.032, mouth);
      for (let i = 0; i < 5; i++) {
        const z = 1.37 + i * 0.11;
        const x = side * (0.313 - Math.max(0, i - 2) * 0.038);
        spike(m, [x, 2.198, z], [x * 0.94, 1.97 - (i % 2) * 0.05, z + 0.059], 0.062, bone);
        spike(m, [x * 0.78, 1.886 - i * 0.059, z + 0.13], [x * 0.82, 2.013 - i * 0.059, z + 0.181], 0.054, bone);
      }
    }
  };

  function tentacle(m, { trail }, points, radii, skin, sucker) {
    trail(m, points, radii, skin);
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y, z] = points[i];
      const r = radii[i];
      m.oval(x, y, z, r, r, r, skin);
      for (const t of [0.1, 0.48]) {
        const next = points[i + 1];
        const radius = r + (radii[i + 1] - r) * t;
        const towardBody = Math.hypot(x, z) || 1;
        m.oval(
          x + (next[0] - x) * t - (x / towardBody) * radius * 0.82,
          y + (next[1] - y) * t + radius * 0.35,
          z + (next[2] - z) * t - (z / towardBody) * radius * 0.82,
          radius * 0.58,
          radius * 0.52,
          radius * 0.58,
          sucker,
        );
      }
    }
  }

  function kraken(m, kit, young) {
    const { spike, glow } = kit;
    const skin = young ? '#a3547f' : '#963955';
    const mantle = young ? '#7e396e' : '#642b54';
    const web = young ? '#c97791' : '#ba5367';
    const sucker = young ? '#e8a495' : '#e48f83';
    m.oval(0, 0.6, 0.01, 0.68, 0.4, 0.62, skin);
    m.rod([0, 0.78, 0.21], [0, 1.97, -0.8], 0.55, 0.13, mantle, 12);
    m.oval(0, 1.287, -0.225, 0.61, 0.69, 0.62, mantle);
    m.oval(0, 1.04, 0.35, 0.555, 0.485, 0.29, skin);
    m.oval(0, 1.21, 0.595, 0.355, 0.245, 0.135, '#482339');
    m.oval(0, 1.21, 0.684, 0.288, 0.186, 0.085, glow(young ? '#ffc877' : '#ffad56', 0.65));
    m.oval(0, 1.21, 0.759, 0.073, 0.151, 0.023, '#3b223c');
    m.oval(-0.075, 1.27, 0.756, 0.049, 0.032, 0.02, glow('#ffe0a9'));
    m.oval(0, 0.755, 0.609, 0.24, 0.145, 0.105, '#4b233a');
    spike(m, [0, 0.866, 0.688], [0, 0.733, 0.778], 0.145, '#e4bb9e');
    for (const s of sides) {
      const wing = [s * 0.94, 1.96, -0.87];
      m.membrane([s * 0.41, 1.11, -0.31], [s * 0.16, 2.02, -0.82], wing, web);
      m.membrane([s * 0.41, 1.11, -0.31], wing, [s * 0.86, 1.51, -0.62], skin);
      m.rod([s * 0.44, 1.1, -0.28], wing, 0.082, 0.021, mantle, 7);
      const lift = s < 0 ? 0.25 : 0;
      for (const [points, radii] of [
        [
          [
            [0.39, 0.73, -0.43],
            [0.86, 0.56, -0.91],
            [1.13, 1.05, -1.19],
            [1.21, 1.83 + lift, -1.17],
            [1.03, 2.17 + lift, -0.95],
          ],
          [0.23, 0.192, 0.143, 0.085, 0.011],
        ],
        [
          [
            [0.46, 0.61, -0.21],
            [1.17, 0.4, -0.45],
            [1.66, 0.73, -0.49],
            [1.74, 1.35, -0.55],
            [1.56, 1.58, -0.79],
          ],
          [0.22, 0.18, 0.142, 0.077, 0.01],
        ],
        [
          [
            [0.46, 0.51, 0.03],
            [1.26, 0.27, 0.02],
            [1.78, 0.46, 0.2],
            [1.95, 1.1 + lift, 0.31],
            [1.68, 1.57 + lift, 0.5],
            [1.46, 1.58 + lift, 0.54],
          ],
          [0.23, 0.196, 0.153, 0.116, 0.074, 0.01],
        ],
        [
          [
            [0.37, 0.51, 0.32],
            [0.86, 0.32, 0.57],
            [1.28, 0.45, 1.12],
            [1.31, 1.21 - lift, 1.46],
            [1.08, 1.53 - lift, 1.54],
            [0.86, 1.51 - lift, 1.36],
          ],
          [0.23, 0.178, 0.148, 0.109, 0.065, 0.008],
        ],
        [
          [
            [0.195, 0.48, 0.45],
            [0.33, 0.22, 0.86],
            [0.49, 0.23, 1.39],
            [0.5, 0.49 + lift, 1.81],
            [0.38, 0.8 + lift, 1.84],
          ],
          [0.171, 0.139, 0.095, 0.057, 0.008],
        ],
      ])
        tentacle(
          m,
          kit,
          points.map(([x, y, z]) => [s * x, y, z]),
          radii,
          skin,
          sucker,
        );
      for (let i = 0; i < 4; i++)
        m.oval(s * (0.42 + i * 0.038), 1.61 - i * 0.161, -0.133 + i * 0.132, 0.07, 0.032, 0.11, web);
    }
  }

  sculptures.kraken = (m, kit) => kraken(m, kit, false);
  sculptures['kraken-juvenile'] = (m, kit) => kraken(m, kit, true);

  function acidMaw(m, { spike, glow }, y, z, radius, skin) {
    m.oval(0, y, z, radius * 1.16, radius, radius * 0.34, skin);
    m.oval(0, y, z + radius * 0.243, radius, radius * 0.825, radius * 0.17, '#353223');
    m.oval(
      0,
      y - radius * 0.24,
      z + radius * 0.348,
      radius * 0.61,
      radius * 0.35,
      radius * 0.082,
      glow('#b1cd52', 0.38),
    );
    for (let i = 0; i < 13; i++) {
      const angle = (i * Math.PI * 2) / 13;
      const x = Math.cos(angle) * radius;
      const dy = Math.sin(angle) * radius * 0.79;
      spike(
        m,
        [x, y + dy, z + radius * 0.337],
        [x * 0.68, y + dy * 0.61, z + radius * 0.468],
        radius * 0.125,
        '#ecd8a6',
      );
    }
  }

  function hydraHead(m, { spike, glow }, [x, y, z], turn, skin, crest) {
    m.offset(x, y, z, 1, turn);
    m.oval(0, 0, 0.01, 0.158, 0.116, 0.193, skin);
    m.oval(0, -0.018, 0.155, 0.126, 0.068, 0.158, skin);
    m.oval(0, -0.094, 0.159, 0.109, 0.043, 0.139, '#42313a');
    m.oval(0, -0.127, 0.137, 0.11, 0.033, 0.155, crest);
    for (const s of sides) {
      m.oval(s * 0.122, 0.025, 0.104, 0.042, 0.029, 0.044, glow('#e1ed84', 0.6));
      spike(m, [s * 0.113, 0.028, -0.033], [s * 0.212, 0.156, -0.224], 0.069, crest);
      spike(m, [s * 0.077, -0.055, 0.225], [s * 0.087, -0.139, 0.247], 0.037, '#ecd8a6');
    }
    m.offset(0, 0, 0);
  }

  sculptures.thessalhydra = (m, kit) => {
    const { trail, spike } = kit;
    const hide = '#b98449';
    const plate = '#826333';
    const neck = '#c4a255';
    const crest = '#895943';
    m.oval(0, 0.67, -0.22, 0.57, 0.49, 0.93, hide);
    m.oval(0, 0.91, 0.32, 0.6, 0.559, 0.634, hide);
    m.oval(0, 1.073, -0.42, 0.43, 0.207, 0.65, plate);
    acidMaw(m, kit, 0.985, 0.815, 0.485, '#c18159');
    trail(
      m,
      [
        [0, 0.69, -0.91],
        [-0.17, 0.66, -1.28],
        [-0.6, 0.79, -1.49],
        [-0.94, 1.09, -1.31],
        [-1.13, 1.18, -1.04],
      ],
      [0.273, 0.214, 0.157, 0.103, 0.111],
      plate,
    );
    m.oval(-1.15, 1.18, -1.041, 0.153, 0.113, 0.147, crest);
    trail(
      m,
      [
        [-1.19, 1.15, -1.045],
        [-1.41, 1.15, -0.9],
        [-1.42, 1.17, -0.72],
        [-1.24, 1.21, -0.64],
      ],
      [0.103, 0.088, 0.055, 0.007],
      crest,
    );
    trail(
      m,
      [
        [-1.11, 1.23, -1.025],
        [-1.1, 1.38, -0.803],
        [-1.23, 1.28, -0.646],
      ],
      [0.101, 0.07, 0.007],
      hide,
    );
    for (const s of sides) {
      for (const z of [-0.66, 0.43]) {
        const foot = [s * (z > 0 ? 0.72 : 0.63), 0.265, z + (s < 0 ? 0.22 : 0.03)];
        trail(m, [[s * 0.37, 0.78, z], [s * 0.64, 0.49, z - 0.148], foot], [0.215, 0.144, 0.123], hide);
        m.oval(foot[0], 0.25, foot[2] + 0.08, 0.15, 0.072, 0.198, plate);
        for (const dx of [-0.082, 0.014, 0.096])
          spike(m, [foot[0] + dx, 0.261, foot[2] + 0.213], [foot[0] + dx * 1.14, 0.207, foot[2] + 0.316], 0.046);
      }
      for (const [reach, height, depth, startZ, turn] of [
        [1.31, 1.19, 0.92, 0.28, 0.87],
        [1.05, 1.72, 0.62, 0.38, 0.46],
        [0.48, 2.24, 0.63, 0.07, 0.2],
        [0.82, 1.92, -0.62, -0.45, 2.32],
      ]) {
        const y = height + (s < 0 ? 0.12 : 0);
        const end = [s * reach, y, depth];
        const bend = [s * reach * 0.91, y + 0.117, depth - 0.246];
        trail(
          m,
          [[s * 0.31, 1.12, startZ], [s * reach * 0.67, y - 0.215, depth - 0.44], bend, end],
          [0.155, 0.129, 0.096, 0.09],
          neck,
        );
        m.oval(...bend, 0.103, 0.105, 0.128, neck);
        hydraHead(m, kit, end, s * turn, hide, crest);
      }
    }
  };

  sculptures.thessalkraken = (m, kit) => {
    const { trail, spike } = kit;
    const hide = '#8c8952';
    const keel = '#526858';
    const skin = '#647b65';
    const sucker = '#d1aa69';
    m.oval(0, 0.69, 0, 0.72, 0.46, 0.67, skin);
    m.oval(0, 1.075, -0.12, 0.722, 0.715, 0.7, hide);
    m.rod([0, 1.06, -0.38], [0, 1.67, -1.16], 0.537, 0.114, keel, 12);
    acidMaw(m, kit, 0.96, 0.5, 0.54, '#ae9d56');
    for (const s of sides) {
      const lift = s > 0 ? 0.19 : 0;
      for (const [i, [points, radii]] of [
        [
          [
            [0.54, 0.68, -0.47],
            [1.11, 0.52, -0.97],
            [1.44, 1.02, -1.37],
            [1.26, 1.47 + lift, -1.52],
          ],
          [0.233, 0.189, 0.138, 0.092],
        ],
        [
          [
            [0.61, 0.73, -0.19],
            [1.33, 0.53, -0.34],
            [1.78, 0.85, -0.54],
            [1.83, 1.37, -0.68],
            [1.57, 1.57, -0.75],
          ],
          [0.231, 0.174, 0.129, 0.089, 0.008],
        ],
        [
          [
            [0.53, 0.56, 0.02],
            [1.25, 0.32, 0.21],
            [1.83, 0.48, 0.3],
            [2.03, 0.93 + lift, 0.363],
            [1.92, 1.24 + lift, 0.46],
          ],
          [0.23, 0.182, 0.13, 0.105, 0.09],
        ],
        [
          [
            [0.46, 0.54, 0.34],
            [0.98, 0.27, 0.74],
            [1.45, 0.33, 1.17],
            [1.56, 0.67, 1.4],
            [1.42, 0.88, 1.35],
          ],
          [0.22, 0.167, 0.117, 0.074, 0.011],
        ],
        [
          [
            [0.27, 0.46, 0.51],
            [0.53, 0.263, 0.93],
            [0.76, 0.312, 1.36],
            [0.66, 0.66 + lift, 1.69],
          ],
          [0.176, 0.14, 0.111, 0.084],
        ],
      ].entries()) {
        const limb = points.map(([x, y, z]) => [s * x, y, z]);
        tentacle(m, kit, limb, radii, skin, sucker);
        if (i % 2 === 0) hydraHead(m, kit, limb.at(-1), s * [2.68, 0, 1.41, 0, 0.34][i], hide, '#c7a45e');
      }
      trail(
        m,
        [
          [s * 0.38, 1.36, -0.52],
          [s * 0.63, 1.89, -0.68],
          [s * 0.86, 2.154 + lift, -0.49],
          [s * 0.84, 2.12 + lift, -0.14],
        ],
        [0.23, 0.154, 0.109, 0.096],
        hide,
      );
      hydraHead(m, kit, [s * 0.84, 2.12 + lift, -0.14], s * 0.46, hide, '#c7a45e');
      m.membrane([s * 0.49, 1.22, -0.43], [s * 0.28, 1.682, -1.04], [s * 0.89, 1.67, -1.09], keel);
      for (const [y, z] of [
        [1.52, -0.63],
        [1.64, -0.84],
        [1.69, -1.037],
      ])
        spike(m, [s * 0.26, y, z], [s * 0.45, y + 0.207, z - 0.15], 0.104, '#b8a263');
    }
  };

  sculptures['astral-dreadnought'] = (m, { trail, spike, glow, metal, stand }) => {
    const shell = metal('#68697d', 0.62, 0.32);
    const edge = metal('#a5a2b8', 0.62, 0.35);
    const joint = '#454659';
    const jaw = '#857b8c';
    const silver = { color: '#c1d5df', alpha: 0.42, layered: true, emission: 0.18 };
    const vapor = { ...silver, color: '#92aabf', alpha: 0.28 };
    m.figureScale(0.73);
    stand(m, 0.97, -0.17, -0.095);
    const body = [
      [0, 1.39, 0.41],
      [-0.19, 1.2, -0.32],
      [-0.49, 0.94, -0.91],
      [-0.99, 0.75, -1.37],
      [-1.47, 0.82, -1.69],
      [-1.78, 1.03, -1.86],
    ];
    trail(m, body, [0.51, 0.51, 0.43, 0.32, 0.2, 0.08], joint);
    for (const [i, [x, y, z]] of body.slice(0, -1).entries()) {
      const r = 0.58 - i * 0.09;
      m.oval(x, y + 0.15, z, r * 1.37, r * 0.76, r * 0.94, shell);
      m.oval(x, y + r * 0.79, z + 0.047, r * 1.18, r * 0.32, r * 0.62, edge);
      for (const s of sides)
        spike(m, [x + s * r * 0.88, y + r * 0.2, z], [x + s * r * 1.64, y + r * 0.74, z - 0.29], r * 0.22, shell);
    }
    const wake = [
      [-1.52, 0.85, -1.712],
      [-1.849, 1.025, -1.96],
      [-2.17, 1.22, -2.203],
      [-2.481, 1.41, -2.222],
      [-2.745, 1.542, -2.047],
      [-2.8, 1.61, -1.837],
    ];
    trail(m, wake, [0.166, 0.207, 0.182, 0.124, 0.069, 0.008], silver);
    m.oval(-1.854, 1.09, -1.994, 0.255, 0.12, 0.234, vapor);
    m.oval(-2.191, 1.181, -2.248, 0.243, 0.106, 0.22, silver);
    m.oval(-2.406, 1.38, -2.273, 0.214, 0.09, 0.176, vapor);
    trail(
      m,
      [
        [-1.718, 0.983, -1.83],
        [-1.996, 1.02, -1.787],
        [-2.258, 1.102, -1.864],
        [-2.544, 1.28, -1.996],
      ],
      [0.083, 0.099, 0.063, 0.007],
      vapor,
    );
    m.oval(-2.491, 1.306, -2.491, 0.094, 0.039, 0.062, vapor);
    m.oval(-2.754, 1.462, -2.354, 0.071, 0.041, 0.043, silver);
    m.oval(0, 1.61, 0.72, 0.57, 0.55, 0.42, shell);
    m.oval(0, 1.71, 1.055, 0.405, 0.284, 0.189, joint);
    m.oval(0, 1.74, 1.197, 0.288, 0.204, 0.089, glow('#c9edff', 0.76));
    m.oval(0, 1.74, 1.28, 0.058, 0.18, 0.025, '#413253');
    m.oval(0, 1.37, 1.039, 0.35, 0.146, 0.191, '#352d41');
    m.oval(0, 1.228, 1.129, 0.313, 0.119, 0.194, jaw);
    for (const s of sides) {
      trail(
        m,
        [
          [s * 0.17, 2.006, 1.035],
          [s * 0.41, 1.96, 1.072],
          [s * 0.54, 1.72, 1.09],
        ],
        [0.113, 0.109, 0.063],
        edge,
      );
      spike(m, [s * 0.306, 1.372, 1.143], [s * 0.26, 1.247, 1.359], 0.084, edge);
      const lift = s > 0 ? 0.3 : 0;
      trail(
        m,
        [
          [s * 0.54, 1.47, 0.26],
          [s * 0.97, 1.29, 0.29],
          [s * 1.44, 1.15 + lift, 0.75],
          [s * 1.61, 1.19 + lift, 1.13],
        ],
        [0.289, 0.238, 0.263, 0.27],
        shell,
      );
      m.oval(s * 0.9, 1.37, 0.34, 0.292, 0.264, 0.27, edge);
      m.oval(s * 1.61, 1.21 + lift, 1.26, 0.365, 0.293, 0.375, shell);
      m.oval(s * 1.62, 1.42 + lift, 1.26, 0.294, 0.134, 0.29, edge);
      trail(
        m,
        [
          [s * 1.79, 1.26 + lift, 1.28],
          [s * 2.16, 1.32 + lift, 1.64],
          [s * 2.15, 1.44 + lift, 2.06],
          [s * 1.91, 1.54 + lift, 2.21],
        ],
        [0.268, 0.239, 0.146, 0.014],
        shell,
      );
      trail(
        m,
        [
          [s * 1.45, 1.17 + lift, 1.38],
          [s * 1.31, 1.086 + lift, 1.71],
          [s * 1.56, 1.21 + lift, 1.963],
          [s * 1.824, 1.39 + lift, 1.98],
        ],
        [0.199, 0.191, 0.111, 0.008],
        jaw,
      );
      spike(m, [s * 2.13, 1.54 + lift, 1.73], [s * 2.38, 1.77 + lift, 1.65], 0.095, edge);
      spike(m, [s * 1.49, 1.23 + lift, 1.85], [s * 1.71, 1.36 + lift, 1.819], 0.073, edge);
    }
  };

  function feather(m, from, to, width, color, tip = color) {
    const dx = to[0] - from[0];
    const dz = to[2] - from[2];
    const length = Math.hypot(dx, dz);
    const centre = from.map((v, i) => v + (to[i] - v) * 0.54);
    const [x, y, z] = centre;
    const left = [x - (dz / length) * width, y, z + (dx / length) * width];
    const right = [x + (dz / length) * width, y, z - (dx / length) * width];
    const keel = [x, y + width * 0.39, z];
    m.membrane(from, keel, left, color);
    m.membrane(from, right, keel, color);
    m.membrane(to, left, keel, tip);
    m.membrane(to, keel, right, tip);
  }

  function featherFan(m, s, shoulder, wrist, tips, cover, bands, width) {
    const mirror = ([x, y, z]) => [s * x, y, z];
    const root = mirror(shoulder);
    const joint = mirror(wrist);
    m.rod(root, joint, width * 1.4, width * 0.5, cover, 8);
    m.membrane(root, joint, mirror(tips.at(-1)), cover);
    for (const [i, tip] of tips.entries()) {
      const t = Math.min(i / (tips.length - 1), 0.96);
      const start = joint.map((v, k) => v + (root[k] - v) * t);
      const end = mirror(tip);
      const covert = start.map((v, k) => v + (end[k] - v) * 0.61);
      feather(m, start, end, width * (1 - t * 0.19), bands[0], bands[1 + (i % 2)]);
      feather(
        m,
        [start[0], start[1] + 0.029, start[2]],
        [covert[0], covert[1] + 0.034, covert[2]],
        width * 0.81,
        cover,
        bands[0],
      );
    }
  }

  function lion(m, { trail, spike, bone }, coat, chest, paws, tailTip) {
    m.oval(0, 0.74, -0.22, 0.318, 0.321, 0.618, coat);
    m.oval(0, 0.86, 0.283, 0.338, 0.398, 0.38, chest);
    m.oval(0, 0.65, -0.14, 0.269, 0.23, 0.49, paws);
    const tail = [
      [0, 0.816, -0.705],
      [0.24, 0.87, -0.99],
      [0.6, 1.01, -1.078],
      [0.81, 1.22, -0.925],
      [0.76, 1.35, -0.719],
    ];
    trail(m, tail, [0.087, 0.068, 0.048, 0.043, 0.04], coat);
    m.oval(...tail.at(-1), 0.086, 0.108, 0.071, tailTip);
    for (const s of sides) {
      const rear = [s * 0.29, 0.263, -0.482 + s * 0.108];
      const front = [s * 0.311, 0.266, 0.52 + s * 0.13];
      const haunch = [s * 0.224, 0.659, -0.574];
      m.oval(...haunch, 0.176, 0.251, 0.228, coat);
      trail(m, [haunch, [s * 0.31, 0.46, -0.717], rear], [0.13, 0.09, 0.085], coat);
      trail(m, [[s * 0.235, 0.87, 0.345], [s * 0.31, 0.505, front[2] - 0.047], front], [0.135, 0.104, 0.092], chest);
      for (const [x, y, z] of [rear, front]) {
        m.oval(x, y, z + 0.075, 0.134, 0.078, 0.167, paws);
        for (const dx of [-0.07, 0, 0.07])
          spike(m, [x + dx, y - 0.018, z + 0.21], [x + dx, y - 0.04, z + 0.276], 0.029, bone);
      }
    }
  }

  function sphinxFace(m, { eyes }, face, hair, eyeColor) {
    m.oval(0, 1.418, 0.527, 0.188, 0.257, 0.195, hair);
    m.oval(0, 1.406, 0.661, 0.151, 0.179, 0.106, face);
    m.oval(0, 1.39, 0.769, 0.037, 0.05, 0.036, face);
    m.oval(0, 1.324, 0.745, 0.058, 0.024, 0.024, '#7a524a');
    eyes(m, 0, 1.461, 0.752, 0.067, 0.033, eyeColor);
  }

  sculptures.androsphinx = (m, kit) => {
    const { spike, trail, metal } = kit;
    const coat = '#bd873d';
    const paws = '#e2b270';
    const mane = '#92532f';
    const gold = metal('#dbae59', 0.62);
    lion(m, kit, coat, '#cc954c', paws, mane);
    m.oval(0, 1.117, 0.445, 0.368, 0.361, 0.315, mane);
    sphinxFace(m, kit, '#c9956b', mane, '#343046');
    m.oval(0, 1.289, 0.699, 0.143, 0.114, 0.11, mane);
    for (const s of sides) {
      for (const [x, y, z] of [
        [0.124, 1.383, 0.686],
        [0.218, 1.348, 0.55],
        [0.29, 1.238, 0.477],
      ])
        spike(m, [s * x, y, z], [s * (x + 0.05), y - 0.28, z + 0.025], 0.095, mane);
      trail(
        m,
        [
          [0, 1.106, 0.745],
          [s * 0.22, 1.17, 0.67],
          [s * 0.304, 1.29, 0.49],
        ],
        [0.057, 0.061, 0.047],
        gold,
      );
      featherFan(
        m,
        s,
        [0.242, 1.015, 0.09],
        [0.97, 1.64, -0.01],
        [
          [1.47, 1.93, -0.18],
          [1.53, 1.72, -0.41],
          [1.44, 1.52, -0.69],
          [1.24, 1.29, -0.89],
          [0.97, 1.06, -1.04],
          [0.71, 0.91, -0.805],
          [0.47, 0.88, -0.49],
        ],
        coat,
        ['#daaa59', '#eed398', '#bc863e'],
        0.15,
      );
    }
  };

  sculptures.gynosphinx = (m, kit) => {
    const { spike, metal } = kit;
    const coat = '#cfaa76';
    const tan = '#e8c899';
    const blue = '#577995';
    const diadem = metal('#d8bf85', 0.61);
    lion(m, kit, coat, tan, tan, '#735343');
    m.oval(0, 1.106, 0.495, 0.223, 0.237, 0.206, tan);
    sphinxFace(m, kit, '#dcb08a', '#584056', '#273849');
    m.oval(0, 1.553, 0.605, 0.173, 0.053, 0.145, diadem);
    m.oval(0, 1.563, 0.749, 0.045, 0.066, 0.028, blue);
    for (const s of sides) {
      m.oval(s * 0.149, 1.345, 0.58, 0.089, 0.217, 0.113, '#584056');
      spike(m, [s * 0.175, 1.39, 0.649], [s * 0.22, 1.105, 0.589], 0.055, blue);
      m.oval(s * 0.182, 1.345, 0.667, 0.045, 0.058, 0.036, diadem);
      featherFan(
        m,
        s,
        [0.228, 1.094, 0.16],
        [1.015, 1.26, 0.077],
        [
          [1.59, 1.37, 0.24],
          [1.61, 1.27, -0.105],
          [1.57, 1.19, -0.415],
          [1.37, 1.153, -0.665],
          [1.11, 1.05, -0.845],
          [0.82, 0.985, -0.82],
          [0.534, 0.994, -0.59],
        ],
        '#879cb2',
        ['#a0b8c4', '#668fab', blue],
        0.146,
      );
    }
  };

  sculptures.isperia = (m, kit) => {
    const { trail, metal, spike, glow } = kit;
    const white = '#dce3e1';
    const blue = '#467ca7';
    const silver = metal('#c4d6df', 0.68, 0.31);
    lion(m, kit, '#a0bfce', white, white, blue);
    m.oval(0, 1.135, 0.41, 0.293, 0.343, 0.292, white);
    sphinxFace(m, kit, '#c1cbd4', '#45678e', '#354d74');
    m.oval(0, 1.602, 0.571, 0.199, 0.106, 0.17, blue);
    m.oval(0, 1.556, 0.729, 0.2, 0.055, 0.058, silver);
    m.oval(0, 1.575, 0.792, 0.052, 0.068, 0.031, glow('#9de5f2', 0.52));
    for (const s of sides) {
      trail(
        m,
        [
          [s * 0.101, 1.586, 0.651],
          [s * 0.183, 1.746, 0.549],
          [s * 0.311, 1.889, 0.43],
          [s * 0.344, 1.966, 0.33],
        ],
        [0.087, 0.078, 0.056, 0.005],
        silver,
      );
      m.membrane([s * 0.162, 1.593, 0.707], [s * 0.431, 1.718, 0.319], [s * 0.246, 1.233, 0.534], blue);
      m.rod([s * 0.161, 1.596, 0.71], [s * 0.229, 1.235, 0.551], 0.031, 0.033, silver, 7);
      for (const [x, y, z] of [
        [0.099, 1.257, 0.674],
        [0.168, 1.27, 0.611],
        [0.245, 1.332, 0.471],
      ])
        spike(m, [s * x, y, z], [s * (x + 0.026), y - 0.244, z + 0.083], 0.071, white);
      featherFan(
        m,
        s,
        [0.25, 1.049, 0.058],
        [1.15, 1.83, -0.24],
        [
          [1.83, 2.307, -0.25],
          [1.97, 2.1, -0.53],
          [1.9, 1.87, -0.84],
          [1.64, 1.56, -1.082],
          [1.35, 1.29, -1.18],
          [1.046, 1.086, -1.142],
          [0.743, 1.02, -0.914],
          [0.49, 0.96, -0.599],
        ],
        white,
        ['#b2cfdd', '#f0ede2', blue],
        0.173,
      );
    }
  };

  sculptures.lazav = (m, { trail, spike, glow }) => {
    const cloak = '#303644';
    const fold = '#454b60';
    const hem = '#3e4057';
    const mask = '#b4b9bd';
    const afterimage = { ...glow('#8c9ccc', 0.27), alpha: 0.65, layered: true };
    m.form(
      0,
      0.533,
      -0.012,
      [
        [0, 0.208, 0.155],
        [0.494, 0.179, 0.108],
        [0.927, 0.29, 0.172],
        [1.13, 0.195, 0.132],
      ],
      cloak,
      10,
    );
    m.oval(0, 1.68, 0.037, 0.23, 0.333, 0.208, fold);
    m.oval(0, 1.689, 0.206, 0.168, 0.232, 0.102, '#22293a');
    m.oval(-0.048, 1.697, 0.288, 0.126, 0.193, 0.102, mask);
    m.oval(0.085, 1.708, 0.278, 0.082, 0.167, 0.068, '#7b8190');
    m.membrane([0.035, 1.833, 0.311], [0.099, 1.758, 0.348], [0.054, 1.504, 0.285], '#d0d0d5');
    spike(m, [0.08, 1.676, 0.312], [0.109, 1.646, 0.368], 0.045, '#949bab');
    m.oval(0.102, 1.713, 0.306, 0.039, 0.017, 0.022, '#4b4a5d');
    for (const [x, y, z, dx, dy] of [
      [0.11, 1.814, 0.296, 0.36, 0.132],
      [0.123, 1.742, 0.307, 0.316, 0.015],
      [0.076, 1.547, 0.298, 0.252, 0.015],
    ]) {
      const bend = [x + dx * 0.5, y - 0.034, z + 0.064];
      m.rod([x, y, z], bend, 0.043, 0.032, '#8089a5', 7);
      spike(m, bend, [x + dx, y + dy, z - 0.077], 0.041, afterimage);
    }
    for (const s of sides) {
      const step = s < 0 ? 0.22 : -0.13;
      trail(
        m,
        [
          [s * 0.121, 0.94, -0.02],
          [s * 0.168, 0.588, step + 0.017],
          [s * 0.194, 0.275, step],
        ],
        [0.103, 0.082, 0.064],
        fold,
      );
      m.oval(s * 0.194, 0.248, step + 0.071, 0.083, 0.055, 0.13, cloak);
      const shoulder = [s * 0.241, 1.453, 0.023];
      const elbow = [s * 0.36, 1.174, s > 0 ? -0.03 : 0.143];
      const hand = s > 0 ? [0.32, 0.98, 0.23] : [-0.48, 1.211, 0.375];
      trail(m, [shoulder, elbow, hand], [0.113, 0.084, 0.074], cloak);
      m.oval(...hand, 0.067, 0.09, 0.069, mask);
      const collar = [s * 0.214, 1.484, -0.117];
      const spine = [0.03, 1.186, -0.302];
      const corner = [s * (s > 0 ? 0.49 : 0.365), s > 0 ? 0.455 : 0.31, -0.567];
      const inner = [s * 0.12, 0.286 - step * 0.09, -0.514];
      const edge = [s * 0.191, 0.498, 0.058];
      m.membrane(collar, spine, inner, cloak);
      m.membrane(collar, inner, corner, fold);
      m.membrane(collar, corner, edge, cloak);
      m.membrane(corner, inner, [s * 0.31, 0.312, -0.548], hem);
      m.rod(collar, edge, 0.036, 0.018, '#535976', 6);
    }
  };

  sculptures.hertilod = (m, { trail, spike, glow }) => {
    const skin = '#a45f64';
    const back = '#773f57';
    const pale = '#cb8c86';
    const claw = '#b8a397';
    m.oval(0, 0.96, -0.38, 0.67, 0.62, 0.88, skin);
    m.oval(0, 1.13, -0.49, 0.57, 0.51, 0.719, back);
    m.oval(0, 0.79, 0.29, 0.533, 0.428, 0.61, pale);
    m.oval(0, 0.93, 0.653, 0.448, 0.363, 0.341, skin);
    m.oval(0, 0.995, 0.8, 0.406, 0.177, 0.292, pale);
    m.oval(0, 0.721, 0.824, 0.39, 0.29, 0.345, '#462b46');
    m.oval(0, 0.608, 1.03, 0.257, 0.108, 0.155, glow('#be73b6', 0.34));
    m.oval(0, 0.439, 0.921, 0.398, 0.124, 0.287, skin);
    for (const s of sides) {
      for (const [i, [z, reach, stride, lift]] of [
        [0.47, 1.02, 0.72, 0.96],
        [0.02, 1.29, 0.24, 1.32],
        [-0.46, 1.23, -0.52, 1.38],
        [-0.78, 1.02, -1.16, 1.089],
      ].entries()) {
        const arch = [s * reach, lift + (s > 0 ? 0.08 : 0), z - 0.04];
        const wrist = [s * (reach + 0.15), i === 0 && s < 0 ? 0.615 : 0.284, stride];
        trail(m, [[s * 0.47, 0.9, z], arch, wrist], [0.206 - i * 0.018, 0.124, 0.081], skin);
        m.oval(...arch, 0.144, 0.147, 0.156, back);
        for (const offset of [-0.065, 0.066]) {
          const toe = [wrist[0] + s * 0.185, wrist[1] + 0.032, wrist[2] + offset * 2];
          trail(
            m,
            [[wrist[0], wrist[1], wrist[2] + offset], toe, [toe[0] - s * 0.035, toe[1] - 0.155, toe[2] + 0.076]],
            [0.072, 0.047, 0.005],
            claw,
          );
        }
      }
      for (const [z, y] of [
        [0.042, 1.413],
        [-0.263, 1.572],
        [-0.576, 1.578],
        [-0.874, 1.465],
      ]) {
        m.oval(s * 0.32, y, z, 0.194, 0.086, 0.135, '#9a5d76');
        spike(m, [s * 0.358, y + 0.025, z], [s * 0.522, y + 0.192, z - 0.15], 0.081, pale);
      }
      for (const [i, x] of [0.081, 0.192, 0.293].entries()) {
        const z = 1.104 - i * 0.043;
        spike(m, [s * x, 0.922, z], [s * x * 0.92, 0.731 - i * 0.011, z + 0.073], 0.067, claw);
        spike(m, [s * x, 0.482, z + 0.022], [s * x * 0.89, 0.58 + i * 0.045, z + 0.087], 0.049, claw);
      }
    }
  };

  sculptures['nightmare-beast'] = (m, { trail, spike, glow, bone }) => {
    const coat = '#514252';
    const hide = '#735561';
    const shadow = '#392e46';
    const ridge = '#614a69';
    const gaze = glow('#df78ed');
    m.oval(0, 1.1, -0.404, 0.58, 0.57, 0.88, coat);
    m.oval(0, 1.438, 0.234, 0.751, 0.759, 0.722, coat);
    m.oval(0, 1.545, 0.625, 0.545, 0.578, 0.56, shadow);
    trail(
      m,
      [
        [0, 1.178, -1.04],
        [0.25, 1.092, -1.43],
        [0.72, 1.153, -1.718],
        [1.091, 1.54, -1.75],
        [1.12, 1.864, -1.57],
      ],
      [0.19, 0.141, 0.095, 0.064, 0.011],
      coat,
    );
    m.oval(0, 1.512, 1.01, 0.512, 0.395, 0.459, hide);
    m.oval(0, 1.319, 1.412, 0.333, 0.209, 0.378, hide);
    m.oval(0, 1.308, 1.682, 0.239, 0.105, 0.108, '#4e374f');
    m.oval(0, 1.13, 1.398, 0.278, 0.132, 0.321, '#3e2a3b');
    m.oval(0, 1.052, 1.398, 0.245, 0.096, 0.317, coat);
    for (const [y, z, r] of [
      [2.012, 0.61, 0.248],
      [2.13, 0.26, 0.267],
      [1.941, -0.153, 0.248],
      [1.721, -0.59, 0.196],
      [1.609, -0.934, 0.144],
    ])
      trail(
        m,
        [
          [0, y, z],
          [0.03, y + r * 1.8, z - 0.11],
          [0.11, y + r * 2.8, z - 0.39],
        ],
        [r, r * 0.53, 0.007],
        ridge,
      );
    for (const s of sides) {
      const lead = s < 0 ? 0.23 : -0.155;
      const paw = [s * 0.868, 0.29, 0.853 + lead];
      const hind = [s * 0.54, 0.29, -0.7 - lead];
      trail(m, [[s * 0.564, 1.445, 0.41], [s * 0.752, 0.914, 0.639 + lead], paw], [0.299, 0.196, 0.139], hide);
      trail(
        m,
        [[s * 0.389, 0.987, -0.681], [s * 0.59, 0.674, -0.53 - lead], [s * 0.551, 0.461, -0.992 - lead], hind],
        [0.268, 0.177, 0.117, 0.114],
        coat,
      );
      m.oval(paw[0], 0.259, paw[2] + 0.11, 0.209, 0.093, 0.263, coat);
      m.oval(hind[0], 0.25, hind[2] + 0.07, 0.162, 0.073, 0.232, hide);
      for (const dx of [-0.116, 0.008, 0.124])
        spike(m, [paw[0] + dx, 0.265, paw[2] + 0.267], [paw[0] + dx * 1.23, 0.194, paw[2] + 0.447], 0.059, bone);
      trail(
        m,
        [
          [s * 0.218, 1.087, 1.331],
          [s * 0.405, 1.106, 1.587],
          [s * 0.511, 1.291, 1.769],
          [s * 0.533, 1.542, 1.77],
        ],
        [0.131, 0.102, 0.074, 0.006],
        '#e2c3b0',
      );
      m.oval(s * 0.373, 1.55, 1.292, 0.127, 0.089, 0.103, shadow);
      m.oval(s * 0.408, 1.55, 1.347, 0.079, 0.047, 0.056, gaze);
      spike(m, [s * 0.348, 1.754, 0.953], [s * 0.683, 2.039, 0.81], 0.132, shadow);
      for (const [x, y, z] of [
        [0.391, 1.801, 0.749],
        [0.502, 1.886, 0.531],
        [0.507, 1.822, 0.134],
        [0.487, 1.623, -0.23],
      ])
        trail(
          m,
          [
            [s * x, y, z],
            [s * (x + 0.227), y - 0.04, z - 0.15],
            [s * (x + 0.36), y - 0.18, z - 0.44],
          ],
          [0.174, 0.104, 0.005],
          shadow,
        );
    }
  };

  sculptures.borthak = (m, { trail, spike, glow }) => {
    const hide = '#739fa5';
    const belly = '#afc8c0';
    const ice = '#c0e4e3';
    const deep = '#4c7689';
    const maw = '#40556a';
    m.oval(0, 0.729, -0.292, 0.633, 0.49, 0.83, hide);
    m.oval(0, 0.934, 0.334, 0.665, 0.538, 0.628, hide);
    m.oval(0, 0.576, 0.113, 0.526, 0.315, 0.681, belly);
    m.oval(0, 1.089, 0.777, 0.55, 0.371, 0.453, deep);
    m.oval(0, 1.079, 1.017, 0.507, 0.246, 0.405, hide);
    m.oval(0, 0.891, 1.088, 0.469, 0.164, 0.335, maw);
    m.oval(0, 0.766, 1.107, 0.5, 0.114, 0.322, belly);
    m.oval(0, 0.85, 1.239, 0.349, 0.045, 0.22, glow('#bbd96f', 0.48));
    const tail = [
      [0, 0.687, -0.765],
      [0.198, 0.535, -1.22],
      [0.674, 0.447, -1.619],
      [1.119, 0.474, -1.72],
      [1.474, 0.57, -1.534],
    ];
    trail(m, tail, [0.351, 0.263, 0.209, 0.143, 0.055], deep);
    m.oval(1.243, 0.446, -1.645, 0.331, 0.097, 0.217, hide);
    for (const [y, z, h] of [
      [1.375, 0.274, 0.53],
      [1.35, -0.079, 0.46],
      [1.23, -0.428, 0.43],
      [1.109, -0.761, 0.32],
      [0.764, -1.165, 0.27],
    ]) {
      m.oval(0, y, z, 0.236, 0.148, 0.23, deep);
      spike(m, [0, y, z], [-0.074, y + h, z - 0.192], 0.183, ice);
      for (const s of sides) spike(m, [s * 0.213, y - 0.08, z], [s * 0.403, y + h * 0.63, z - 0.082], 0.13, '#85bdcc');
    }
    for (const s of sides) {
      const brow = [s * 0.415, 1.265, 0.911];
      m.oval(...brow, 0.159, 0.135, 0.16, hide);
      m.oval(s * 0.467, 1.278, 1.018, 0.068, 0.069, 0.062, glow('#f4d28b', 0.62));
      m.oval(s * 0.481, 1.276, 1.065, 0.017, 0.051, 0.019, maw);
      m.oval(s * 0.265, 1.159, 1.288, 0.089, 0.04, 0.052, deep);
      spike(m, [s * 0.359, 0.997, 1.254], [s * 0.363, 0.837, 1.313], 0.06, ice);
      spike(m, [s * 0.22, 0.984, 1.361], [s * 0.224, 0.894, 1.403], 0.044, ice);
      for (const [z, bend] of [
        [0.48, 0.729],
        [-0.673, 0.812],
      ]) {
        const front = z > 0;
        const step = s * (front ? 0.132 : -0.101);
        const paw = [s * bend, 0.292, z + step];
        trail(m, [[s * 0.428, 0.8, z], [s * (bend + 0.124), 0.571, z - 0.159], paw], [0.258, 0.197, 0.155], hide);
        m.oval(...paw, 0.219, 0.119, 0.19, deep);
        const toes = [-0.218, 0, 0.218].map((dx, i) => [paw[0] + dx, 0.219, z + step + (i === 1 ? 0.346 : 0.275)]);
        m.membrane(paw, toes[0], toes[1], hide);
        m.membrane(paw, toes[1], toes[2], hide);
        for (const toe of toes) m.rod(paw, toe, 0.079, 0.032, belly, 7);
      }
    }
  };

  sculptures.muiral = (m, { trail, spike, eyes, metal }) => {
    const shell = '#73403e';
    const scute = '#a55d48';
    const joint = '#4d3642';
    const skin = '#b28c75';
    const cloth = '#65516e';
    const trim = metal('#bca280', 0.63);
    const steel = metal('#cad0cb', 0.73);
    m.oval(0, 0.512, -0.233, 0.489, 0.318, 0.747, joint);
    for (let i = 0; i < 5; i++)
      m.oval(0, 0.655 - i * 0.012, 0.259 - i * 0.239, 0.477 - i * 0.038, 0.234, 0.238, i % 2 ? shell : scute);
    const tail = [
      [0, 0.537, -0.843],
      [-0.123, 0.716, -1.134],
      [-0.271, 1.148, -1.361],
      [-0.33, 1.553, -1.264],
      [-0.27, 1.819, -0.956],
      [-0.137, 1.806, -0.66],
    ];
    trail(m, tail, [0.18, 0.157, 0.141, 0.122, 0.101, 0.075], shell);
    for (const [i, [x, y, z]] of tail.slice(1).entries())
      m.oval(x, y, z, 0.172 - i * 0.017, 0.144 - i * 0.014, 0.155 - i * 0.014, i % 2 ? scute : shell);
    spike(m, tail.at(-1), [-0.027, 1.578, -0.491], 0.09, joint);
    for (const s of sides) {
      for (const [i, z] of [0.279, 0.067, -0.24, -0.543].entries()) {
        const knee = [s * (0.674 + 0.076 * (i % 2)), 0.65 - i * 0.04, z - i * 0.067];
        const foot = [s * (0.923 + 0.043 * (i % 2)), 0.22, z + 0.27 - i * 0.226];
        trail(m, [[s * 0.327, 0.52, z], knee, foot], [0.116, 0.085, 0.027], shell);
        m.oval(...knee, 0.089, 0.083, 0.066, scute);
      }
      const reach = s > 0 ? 0.21 : 0;
      const pincer = [s * 0.704, 0.52 + reach, 0.741 + reach];
      trail(m, [[s * 0.317, 0.57, 0.221], [s * 0.689, 0.48, 0.413], pincer], [0.125, 0.104, 0.139], shell);
      m.oval(...pincer, 0.188, 0.138, 0.189, scute);
      trail(
        m,
        [
          pincer,
          [s * 0.897, 0.509 + reach, 0.934 + reach],
          [s * 0.849, 0.525 + reach, 1.103 + reach],
          [s * 0.68, 0.546 + reach, 1.185 + reach],
        ],
        [0.131, 0.116, 0.078, 0.005],
        scute,
      );
      trail(
        m,
        [pincer, [s * 0.521, 0.527 + reach, 0.925 + reach], [s * 0.65, 0.548 + reach, 1.069 + reach]],
        [0.121, 0.091, 0.007],
        shell,
      );
    }
    m.form(
      0,
      0.713,
      0.372,
      [
        [0, 0.246, 0.175],
        [0.312, 0.19, 0.146],
        [0.587, 0.237, 0.17],
        [0.755, 0.273, 0.166],
        [0.847, 0.132, 0.12],
      ],
      cloth,
      10,
    );
    m.oval(0, 1.531, 0.385, 0.091, 0.142, 0.098, skin);
    m.oval(0, 1.721, 0.441, 0.164, 0.206, 0.141, skin);
    m.oval(0, 1.785, 0.362, 0.171, 0.15, 0.128, '#605462');
    m.oval(0, 1.701, 0.554, 0.115, 0.16, 0.069, skin);
    m.oval(0, 1.661, 0.596, 0.085, 0.092, 0.055, '#695968');
    m.oval(0, 1.711, 0.617, 0.036, 0.044, 0.028, skin);
    eyes(m, 0, 1.754, 0.611, 0.062, 0.027, '#433949');
    for (const s of sides) {
      m.oval(s * 0.24, 1.435, 0.389, 0.127, 0.105, 0.156, cloth);
      m.rod([s * 0.194, 1.426, 0.51], [s * 0.113, 0.898, 0.547], 0.045, 0.036, trim, 7);
    }
    const fist = [0.568, 1.515, 0.661];
    trail(m, [[0.231, 1.429, 0.385], [0.451, 1.3, 0.422], fist], [0.104, 0.08, 0.063], skin);
    m.oval(...fist, 0.085, 0.09, 0.072, skin);
    trail(
      m,
      [
        [-0.221, 1.41, 0.371],
        [-0.431, 1.22, 0.398],
        [-0.479, 1.22, 0.607],
      ],
      [0.11, 0.079, 0.064],
      skin,
    );
    m.oval(-0.479, 1.22, 0.627, 0.084, 0.063, 0.069, skin);
    m.rod([0.48, 1.365, 0.647], [0.647, 1.644, 0.68], 0.046, 0.044, joint, 7);
    m.rod([0.496, 1.703, 0.682], [0.79, 1.584, 0.689], 0.049, 0.047, trim, 7);
    const tip = [1.168, 2.639, 0.726];
    const edgeA = [0.56, 1.676, 0.68];
    const edgeB = [0.721, 1.608, 0.686];
    m.membrane(edgeA, [0.635, 1.649, 0.735], tip, steel);
    m.membrane([0.635, 1.649, 0.735], edgeB, tip, metal('#8ca5a9', 0.71));
    m.membrane(edgeB, edgeA, tip, steel);
  };

  sculptures['loup-garou'] = (m, { trail, spike, bone, glow }) => {
    const fur = '#645f6a';
    const ruff = '#423d4b';
    const silver = '#83808a';
    const gums = '#573442';
    m.oval(0, 0.954, -0.142, 0.244, 0.257, 0.23, fur);
    trail(
      m,
      [
        [0, 0.946, -0.11],
        [0, 1.197, -0.116],
        [0, 1.544, 0.051],
      ],
      [0.212, 0.253, 0.367],
      fur,
    );
    m.oval(0, 1.512, 0.052, 0.401, 0.346, 0.326, ruff);
    m.oval(0, 1.405, 0.24, 0.283, 0.244, 0.21, silver);
    m.oval(0, 1.576, 0.412, 0.253, 0.236, 0.256, fur);
    m.oval(0, 1.504, 0.615, 0.185, 0.104, 0.22, silver);
    m.oval(0, 1.444, 0.678, 0.157, 0.089, 0.161, gums);
    m.oval(0, 1.394, 0.665, 0.159, 0.048, 0.185, fur);
    m.oval(0, 1.536, 0.805, 0.11, 0.053, 0.063, ruff);
    trail(
      m,
      [
        [0.014, 0.942, -0.27],
        [0.192, 0.81, -0.524],
        [0.424, 0.689, -0.595],
        [0.553, 0.615, -0.526],
      ],
      [0.102, 0.095, 0.07, 0.005],
      ruff,
    );
    for (const s of sides) {
      const lead = s > 0 ? 0.166 : -0.096;
      const knee = [s * 0.26, 0.65, 0.15 + lead];
      const hock = [s * 0.308, 0.447, -0.196 + lead];
      const toes = [s * 0.327, 0.248, 0.028 + lead];
      trail(m, [[s * 0.173, 0.975, -0.109], knee, hock, toes], [0.15, 0.133, 0.077, 0.078], fur);
      m.oval(...toes, 0.113, 0.071, 0.176, silver);
      const elbow = [s * (s > 0 ? 0.556 : 0.485), 1.099, 0.105 + lead];
      const wrist = [s * (s > 0 ? 0.538 : 0.604), 0.889 + lead, s > 0 ? 0.65 : 0.283];
      trail(m, [[s * 0.317, 1.481, 0.066], elbow, wrist], [0.198, 0.129, 0.082], fur);
      m.oval(...wrist, 0.126, 0.106, 0.126, silver);
      for (const dx of [-0.077, 0.01, 0.087])
        spike(
          m,
          [wrist[0] + dx, wrist[1] - 0.047, wrist[2] + 0.098],
          [wrist[0] + dx * 1.47, wrist[1] - 0.197, wrist[2] + 0.159],
          0.038,
          bone,
        );
      spike(m, [s * 0.143, 1.731, 0.367], [s * 0.212, 2.063, 0.296], 0.113, fur);
      spike(m, [s * 0.179, 1.762, 0.415], [s * 0.22, 1.972, 0.329], 0.052, '#68606d');
      m.oval(s * 0.184, 1.638, 0.588, 0.05, 0.033, 0.045, glow('#ff974f', 0.78));
      spike(m, [s * 0.137, 1.493, 0.736], [s * 0.145, 1.37, 0.763], 0.043, bone);
      for (const [x, y, z] of [
        [0.274, 1.656, 0.063],
        [0.341, 1.507, 0.194],
        [0.197, 1.587, 0.362],
      ])
        spike(m, [s * x, y, z], [s * (x + 0.12), y - 0.104, z - 0.22], 0.097, ruff);
    }
  };

  sculptures['peryton-monstrous'] = (m, { stand, trail, spike, glow }) => {
    const plumage = '#526c58';
    const shade = '#313e42';
    const green = '#708971';
    const head = '#745750';
    const antler = '#b49a79';
    const talon = '#deb48d';
    stand(m, 1.048, 0.041, -0.1);
    m.oval(0, 1.153, -0.163, 0.253, 0.289, 0.455, shade);
    m.oval(0, 1.222, 0.174, 0.277, 0.319, 0.327, plumage);
    trail(
      m,
      [
        [0, 1.273, 0.239],
        [0, 1.487, 0.397],
        [0, 1.623, 0.515],
      ],
      [0.189, 0.158, 0.145],
      plumage,
    );
    m.oval(0, 1.65, 0.551, 0.176, 0.211, 0.233, head);
    m.oval(0, 1.569, 0.739, 0.145, 0.106, 0.195, '#a07864');
    m.oval(0, 1.575, 0.89, 0.102, 0.062, 0.066, shade);
    m.oval(0, 1.509, 0.802, 0.111, 0.055, 0.131, '#592f3f');
    for (const x of [-0.16, 0, 0.16])
      feather(m, [x * 0.48, 1.163, -0.41], [x * 1.9, 0.855, -1.073 - (x === 0 ? 0.136 : 0)], 0.094, plumage, shade);
    for (const s of sides) {
      const antlers = [
        [s * 0.114, 1.771, 0.492],
        [s * 0.222, 1.987, 0.382],
        [s * 0.424, 2.176, 0.212],
        [s * 0.534, 2.461, 0.131],
      ];
      trail(m, antlers, [0.074, 0.062, 0.046, 0.006], antler);
      spike(m, antlers[1], [s * 0.245, 2.227, 0.538], 0.043, antler);
      spike(m, antlers[2], [s * 0.416, 2.469, 0.352], 0.042, antler);
      spike(m, antlers[2], [s * 0.588, 2.384, -0.055], 0.04, antler);
      spike(m, [s * 0.128, 1.703, 0.414], [s * 0.325, 1.794, 0.315], 0.077, head);
      m.oval(s * 0.14, 1.666, 0.686, 0.047, 0.037, 0.052, glow('#e9aa73', 0.63));
      spike(m, [s * 0.1, 1.517, 0.866], [s * 0.104, 1.422, 0.887], 0.036, talon);
      const z = s < 0 ? 0.389 : 0.176;
      const foot = [s * 0.222, 0.62, z];
      trail(m, [[s * 0.147, 1.032, -0.033], [s * 0.236, 0.772, -0.097], foot], [0.109, 0.077, 0.064], head);
      for (const dx of [-0.071, 0, 0.071])
        trail(
          m,
          [
            [foot[0] + dx * 0.5, 0.623, z],
            [foot[0] + dx * 1.3, 0.563, z + 0.15],
            [foot[0] + dx * 1.54, 0.446, z + 0.204],
          ],
          [0.039, 0.033, 0.005],
          talon,
        );
      const lift = s < 0 ? 0.32 : 0;
      featherFan(
        m,
        s,
        [0.195, 1.285, 0.089],
        [1.06, 1.817 + lift, 0.151],
        [
          [1.917, 2.191 + lift, 0.29],
          [1.987, 2.006 + lift, 0.02],
          [1.93, 1.889 + lift, -0.256],
          [1.747, 1.723 + lift, -0.483],
          [1.49, 1.519 + lift, -0.685],
          [1.186, 1.364 + lift, -0.768],
          [0.879, 1.217, -0.747],
          [0.61, 1.115, -0.603],
          [0.385, 1.143, -0.484],
        ],
        green,
        [plumage, shade, '#425e54'],
        0.146,
      );
    }
  };

  sculptures['maw-of-sekolah'] = (m, { stand, trail, spike, glow }) => {
    const white = '#eee5d9';
    const skin = '#aebdc8';
    const fin = '#859dab';
    const mouth = '#6c3e51';
    const gill = '#647885';
    stand(m, 0.956, -0.025, -0.208);
    m.oval(0, 1.158, -0.275, 0.54, 0.463, 1.025, skin);
    m.oval(0, 1.008, -0.119, 0.525, 0.342, 0.846, white);
    trail(
      m,
      [
        [0, 1.131, -0.863],
        [0.05, 1.039, -1.316],
        [0.274, 1.123, -1.672],
        [0.551, 1.32, -1.956],
      ],
      [0.34, 0.221, 0.129, 0.079],
      skin,
    );
    const fluke = [0.529, 1.322, -1.947];
    const ridge = [0.561, 1.497, -2.107];
    m.membrane([0.315, 1.259, -1.735], ridge, [0.831, 2.0, -2.443], fin);
    m.membrane(fluke, ridge, [0.831, 2.0, -2.443], skin);
    m.membrane(fluke, [0.752, 0.847, -2.323], [0.368, 1.221, -1.756], skin);
    const dorsal = [0, 1.549, -0.49];
    const crest = [-0.087, 2.281, -0.602];
    m.membrane([0, 1.543, -0.077], dorsal, crest, skin);
    m.membrane(dorsal, [0, 1.512, -0.884], crest, fin);
    m.membrane([0.104, 1.585, -0.373], [0, 1.512, -0.884], crest, white);
    m.rod([0, 1.539, -0.083], crest, 0.067, 0.008, white, 7);
    for (const s of sides) {
      const y = s > 0 ? 1.26 : 1.03;
      const z = s > 0 ? 0.558 : 0.692;
      m.offset(s * 0.299, y, z, 1, s * 0.34);
      m.oval(0, 0.037, 0.119, 0.371, 0.317, 0.565, skin);
      m.oval(0, -0.013, 0.433, 0.322, 0.191, 0.33, white);
      m.oval(0, -0.212, 0.341, 0.302, 0.185, 0.344, mouth);
      m.rod([0, -0.198, 0.112], [0, -0.391, 0.514], 0.245, 0.156, white, 10);
      m.oval(0, -0.309, 0.499, 0.167, 0.052, 0.127, '#b98291');
      for (const side of sides) {
        m.oval(side * 0.281, 0.052, 0.445, 0.071, 0.066, 0.065, gill);
        m.oval(side * 0.312, 0.057, 0.456, 0.041, 0.034, 0.041, glow('#afdaf2', 0.69));
        for (let i = 0; i < 4; i++) {
          const x = side * (0.252 - i * 0.051);
          const tipZ = 0.413 + i * 0.079;
          spike(m, [x, -0.132, tipZ], [x * 0.95, -0.247 - (i % 2) * 0.027, tipZ + 0.055], 0.039, '#fff2c9');
          spike(
            m,
            [x * 0.75, -0.321 - i * 0.017, tipZ - 0.072],
            [x * 0.8, -0.224 - i * 0.014, tipZ - 0.047],
            0.034,
            '#fff2c9',
          );
        }
      }
      m.offset(0, 0, 0);
      for (let i = 0; i < 3; i++)
        m.rod(
          [s * (0.505 - i * 0.013), 1.256, 0.414 - i * 0.099],
          [s * (0.534 - i * 0.004), 1.026, 0.353 - i * 0.099],
          0.022,
          0.018,
          gill,
          6,
        );
      const base = [s * 0.437, 0.96, 0.244];
      const point = [s * 1.318, 0.664 + s * 0.205, -0.662];
      m.membrane(base, [s * 0.434, 0.868, -0.416], point, fin);
      m.membrane([s * 0.517, 1.014, 0.076], base, point, white);
      m.rod(base, point, 0.069, 0.008, skin, 7);
      for (const [x, fy, fz, dx, dy] of [
        [0.435, 1.479, 0.57, 0.428, 0.41],
        [0.441, 1.475, 0.227, 0.3, 0.58],
        [0.311, 1.509, -0.164, 0.254, 0.553],
      ]) {
        const edge = [s * (x + dx), fy + dy, fz - 0.24];
        m.membrane([s * x, fy, fz + 0.116], [s * (x - 0.077), fy - 0.038, fz - 0.262], edge, fin);
        m.rod([s * x, fy, fz + 0.116], edge, 0.038, 0.004, white, 6);
      }
    }
  };

  sculptures['thousand-teeth'] = (m, { trail, spike, glow }) => {
    const skin = '#777658';
    const plate = '#4e5847';
    const belly = '#9d8c61';
    const tooth = '#ead6a6';
    const scar = '#d0aa8b';
    m.oval(0, 0.591, -0.255, 0.432, 0.287, 0.803, skin);
    m.oval(0, 0.498, 0.22, 0.381, 0.229, 0.496, belly);
    const tail = [
      [0, 0.591, -0.829],
      [-0.095, 0.463, -1.178],
      [-0.461, 0.374, -1.523],
      [-0.864, 0.382, -1.627],
      [-1.148, 0.523, -1.373],
      [-1.254, 0.672, -1.15],
    ];
    trail(m, tail, [0.285, 0.207, 0.155, 0.112, 0.067, 0.006], skin);
    for (const [i, [x, y, z]] of tail.slice(1, -1).entries()) {
      m.oval(x, y + 0.075, z, 0.204 - i * 0.03, 0.131 - i * 0.018, 0.163 - i * 0.022, plate);
      spike(m, [x, y + 0.15 - i * 0.023, z], [x - 0.079, y + 0.268 - i * 0.034, z - 0.066], 0.084 - i * 0.013, belly);
    }
    m.oval(0, 0.653, 0.451, 0.384, 0.298, 0.38, skin);
    m.rod([0, 0.738, 0.576], [0, 0.975, 1.306], 0.237, 0.156, skin, 10);
    m.oval(0, 0.943, 1.278, 0.194, 0.119, 0.198, skin);
    m.oval(0, 0.72, 0.717, 0.305, 0.196, 0.327, '#523a39');
    m.rod([0, 0.563, 0.597], [0, 0.418, 1.454], 0.244, 0.135, belly, 10);
    m.oval(0, 0.513, 1.247, 0.149, 0.068, 0.253, '#86574e');
    for (const s of sides) {
      m.oval(s * 0.244, 0.868, 0.708, 0.134, 0.096, 0.149, plate);
      m.oval(s * 0.282, 0.905, 0.747, 0.053, 0.036, 0.062, glow('#f0c86a', 0.62));
      m.oval(s * 0.109, 1.008, 1.403, 0.048, 0.035, 0.047, '#3d4236');
      for (let i = 0; i < 7; i++) {
        const x = s * (0.235 - i * 0.013);
        const z = 0.681 + i * 0.111;
        spike(
          m,
          [x, 0.652 + i * 0.031, z],
          [x * 0.89, 0.548 + i * 0.023 - (i % 2) * 0.052, z + 0.037],
          0.051 - i * 0.002,
          tooth,
        );
        spike(
          m,
          [x * 0.88, 0.585 - i * 0.02, z + 0.07],
          [x * 0.91, 0.714 - i * 0.024, z + 0.106],
          0.048 - i * 0.002,
          tooth,
        );
      }
      for (const [y, z, x] of [
        [0.778, 0.146, 0.253],
        [0.837, -0.152, 0.24],
        [0.84, -0.438, 0.207],
        [0.784, -0.718, 0.174],
      ]) {
        m.oval(s * x, y, z, 0.151, 0.087, 0.161, plate);
        spike(m, [s * x, y + 0.021, z], [s * (x + 0.077), y + 0.215, z - 0.104], 0.097, plate);
      }
      for (const z of [-0.594, 0.308]) {
        const foot = [s * 0.654, 0.229, z + (s > 0 ? 0.14 : 0)];
        trail(m, [[s * 0.278, 0.519, z], [s * 0.548, 0.371, z - 0.101], foot], [0.159, 0.111, 0.068], skin);
        m.oval(foot[0], foot[1], foot[2] + 0.068, 0.128, 0.047, 0.164, plate);
        for (const dx of [-0.067, 0.017, 0.081])
          spike(m, [foot[0] + dx, 0.249, foot[2] + 0.187], [foot[0] + dx * 1.4, 0.19, foot[2] + 0.277], 0.032, tooth);
      }
    }
    trail(
      m,
      [
        [0.364, 0.693, 0.403],
        [0.375, 0.814, 0.52],
        [0.308, 0.911, 0.61],
        [0.212, 0.961, 0.675],
      ],
      [0.027, 0.04, 0.036, 0.008],
      scar,
    );
    trail(
      m,
      [
        [-0.416, 0.561, -0.38],
        [-0.451, 0.668, -0.297],
        [-0.38, 0.8, -0.169],
        [-0.291, 0.858, -0.094],
      ],
      [0.023, 0.032, 0.031, 0.006],
      scar,
    );
  };
})(globalThis);
