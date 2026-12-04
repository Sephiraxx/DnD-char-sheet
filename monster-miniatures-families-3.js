/* Esculturas de los pueblos del bestiario. */
(function (root) {
  'use strict';
  const sculptures = (root.MonsterSculptures ??= Object.create(null));
  const sides = [-1, 1];

  function blade(m, outline, ridge, thickness, flat, edge) {
    for (const side of sides) {
      const center = [ridge[0], ridge[1], ridge[2] + side * thickness];
      for (let i = 0; i < outline.length; i++)
        m.membrane(center, outline[i], outline[(i + 1) % outline.length], i < 3 ? edge : flat);
    }
  }

  function cloak(m, [collar, waist, hem], cloth, lining, trim) {
    for (const side of sides) {
      const mirror = ([x, y, z]) => [side * x, y, z];
      const a = mirror(collar);
      const b = mirror(waist);
      const c = mirror(hem);
      const top = [0, collar[1] + 0.035, collar[2] - 0.055];
      const fold = [side * waist[0] * 0.48, waist[1], waist[2] - 0.13];
      const innerHem = [side * hem[0] * 0.29, hem[1] - 0.075, hem[2] - 0.093];
      m.membrane(top, a, fold, cloth);
      m.membrane(a, fold, b, lining);
      m.membrane(fold, b, c, lining);
      m.membrane(fold, c, innerHem, cloth);
      m.membrane(fold, innerHem, [0, waist[1], waist[2] - 0.07], cloth);
      m.rod(b, c, 0.026, 0.024, trim, 6);
      m.rod(c, innerHem, 0.022, 0.022, trim, 6);
    }
    m.membrane(
      [-waist[0] * 0.48, waist[1], waist[2] - 0.13],
      [-hem[0] * 0.29, hem[1] - 0.075, hem[2] - 0.093],
      [hem[0] * 0.29, hem[1] - 0.075, hem[2] - 0.093],
      cloth,
    );
    m.membrane(
      [-waist[0] * 0.48, waist[1], waist[2] - 0.13],
      [hem[0] * 0.29, hem[1] - 0.075, hem[2] - 0.093],
      [waist[0] * 0.48, waist[1], waist[2] - 0.13],
      cloth,
    );
  }

  function arm(m, trail, [shoulder, elbow, hand], [upper, lower, palm], thickness) {
    m.rod(shoulder, elbow, thickness, thickness * 0.83, upper);
    trail(m, [elbow, hand], [thickness * 0.83, thickness * 0.64], lower);
    m.oval(...hand, thickness * 0.71, thickness * 0.89, thickness * 0.76, palm);
  }

  function boot(m, trail, [hip, knee, heel], [hose, leather], thickness) {
    trail(m, [hip, knee, heel], [thickness, thickness * 0.83, thickness * 0.67], hose);
    m.rod(knee, heel, thickness * 0.91, thickness * 0.77, leather);
    m.oval(heel[0], 0.245, heel[2] + 0.054, thickness * 0.98, 0.086, thickness * 1.4, leather);
  }

  function angularFace(m, { eyes, spike }, y, z, skin, cheek, shadow, gaze) {
    m.oval(0, y, z, 0.151, 0.191, 0.15, skin);
    m.oval(0, y - 0.072, z + 0.073, 0.112, 0.115, 0.103, skin);
    m.oval(0, y - 0.023, z + 0.154, 0.039, 0.052, 0.044, cheek);
    m.rod([-0.051, y - 0.076, z + 0.159], [0.051, y - 0.076, z + 0.159], 0.015, 0.015, shadow, 5);
    for (const side of sides) {
      m.rod([side * 0.135, y - 0.023, z + 0.092], [side * 0.068, y - 0.039, z + 0.146], 0.039, 0.027, cheek, 6);
      spike(m, [side * 0.121, y + 0.012, z + 0.01], [side * 0.253, y + 0.114, z - 0.065], 0.052, skin);
      m.rod([side * 0.036, y + 0.052, z + 0.146], [side * 0.119, y + 0.067, z + 0.111], 0.027, 0.026, shadow, 6);
    }
    eyes(m, 0, y + 0.022, z + 0.148, 0.072, 0.026, gaze);
  }

  function mail(m, metal, y, width, depth, color) {
    const high = metal(color);
    for (const side of sides)
      for (const [dy, spread, wrap] of [
        [0.06, 0.54, 0.86],
        [0, 0.77, 0.71],
        [-0.065, 0.49, 0.86],
      ])
        for (const face of sides) m.oval(side * width * spread, y + dy, face * depth * wrap, 0.059, 0.038, 0.038, high);
  }

  function pick(m, { trail }, short, handle, edge, socket) {
    const length = short ? 0.55 : 0.85;
    m.rod([0, -length, 0], [0, 0.41, 0], 0.042, 0.046, handle, 8);
    m.rod([0, 0.265, 0], [0, 0.44, 0], 0.08, 0.071, socket, 8);
    trail(
      m,
      [
        [-0.22, 0.39, 0],
        [0, 0.41, 0],
        [0.245, 0.4, 0.018],
        [0.39, 0.294, 0.055],
      ],
      [0.051, 0.081, 0.058, 0.007],
      edge,
    );
  }

  sculptures.drow = (m, kit) => {
    const { trail, metal, spike } = kit;
    const skin = '#665573';
    const hair = '#e8e3f3';
    const shade = '#a8a4c4';
    const cloth = '#302539';
    const purple = '#794a9d';
    const silver = metal('#c5bed8');
    const chain = metal('#656475');
    const grip = '#594052';
    m.form(
      0,
      0.88,
      0,
      [
        [0, 0.218, 0.164],
        [0.27, 0.181, 0.141],
        [0.62, 0.281, 0.172],
        [0.693, 0.206, 0.131],
      ],
      chain,
      10,
    );
    mail(m, metal, 1.34, 0.269, 0.187, '#9295aa');
    cloak(
      m,
      [
        [0.252, 1.545, -0.145],
        [0.349, 1.037, -0.247],
        [0.403, 0.43, -0.503],
      ],
      cloth,
      purple,
      '#aa75b1',
    );
    m.oval(0, 1.552, -0.035, 0.293, 0.083, 0.178, purple);
    m.oval(0, 1.484, 0.176, 0.065, 0.061, 0.039, silver);
    m.oval(0, 1.025, 0.101, 0.213, 0.061, 0.103, grip);
    for (const side of sides) {
      const z = side * 0.148;
      boot(
        m,
        trail,
        [
          [side * 0.136, 0.967, 0],
          [side * 0.21, 0.566, z + 0.06],
          [side * 0.244, 0.25, z],
        ],
        [cloth, '#453347'],
        0.107,
      );
      const hand = side < 0 ? [-0.531, 1.327, 0.438] : [0.471, 0.989, 0.276];
      arm(m, trail, [[side * 0.269, 1.461, 0], [side * 0.382, 1.161, 0.13], hand], [purple, chain, skin], 0.099);
      // Los radios de seda salen del broche y se abren sobre el manto.
      const thread = '#baa0ce';
      m.rod([0, 1.544, -0.2], [side * 0.292, 1.114, -0.306], 0.02, 0.018, thread, 5);
      m.rod([0, 1.544, -0.2], [side * 0.125, 1.023, -0.395], 0.018, 0.018, thread, 5);
      m.rod([side * 0.116, 1.376, -0.274], [side * 0.064, 1.273, -0.3], 0.017, 0.017, thread, 5);
      m.rod([side * 0.234, 1.2, -0.315], [side * 0.109, 1.143, -0.372], 0.017, 0.017, thread, 5);
    }
    m.rod([0, 1.51, 0.021], [0, 1.71, 0.045], 0.079, 0.083, skin);
    angularFace(m, kit, 1.802, 0.055, skin, '#896e97', '#483347', '#ed969c');
    m.oval(0, 1.906, -0.002, 0.169, 0.132, 0.168, hair);
    for (const side of sides) {
      trail(
        m,
        [
          [side * 0.104, 1.929, 0.091],
          [side * 0.146, 1.775, -0.006],
          [side * 0.157, 1.566, -0.144],
          [side * 0.219, 1.414, -0.245],
        ],
        [0.071, 0.071, 0.049, 0.009],
        side < 0 ? hair : shade,
      );
    }
    // La ballesta apunta hacia afuera, con la nuez y el arco por delante de la mano.
    m.offset(-0.531, 1.335, 0.438, 1, -0.29);
    m.rod([0, -0.04, -0.128], [0, 0.052, 0.274], 0.073, 0.043, grip, 8);
    trail(
      m,
      [
        [-0.24, 0.032, 0.12],
        [-0.164, 0.061, 0.237],
        [0, 0.058, 0.263],
        [0.164, 0.061, 0.237],
        [0.24, 0.032, 0.12],
      ],
      [0.022, 0.043, 0.053, 0.043, 0.022],
      silver,
    );
    m.rod([-0.24, 0.032, 0.12], [0.24, 0.032, 0.12], 0.015, 0.015, shade, 5);
    spike(m, [0, 0.078, 0.07], [0, 0.078, 0.365], 0.024, silver);
    m.offset(0.471, 0.989, 0.276, 1, -0.57, -0.29);
    m.rod([0, -0.121, 0], [0, 0.132, 0], 0.043, 0.045, grip);
    m.rod([-0.128, -0.098, 0], [0.128, -0.098, 0], 0.028, 0.028, silver, 6);
    blade(
      m,
      [
        [0.091, -0.109, 0],
        [0.074, -0.554, 0],
        [0, -0.699, 0],
        [-0.081, -0.531, 0],
        [-0.085, -0.109, 0],
      ],
      [0, -0.332, 0],
      0.039,
      chain,
      silver,
    );
    m.offset(0, 0, 0);
  };

  sculptures.duergar = (m, kit) => {
    const { trail, metal, eyes } = kit;
    const skin = '#8e8a9c';
    const iron = metal('#454956');
    const blueIron = metal('#747989');
    const rim = metal('#9d8f91');
    const black = '#363342';
    const hand = [0.54, 1.012, 0.269];
    m.form(
      0,
      0.68,
      -0.024,
      [
        [0, 0.336, 0.207],
        [0.14, 0.292, 0.219],
        [0.502, 0.419, 0.264],
        [0.638, 0.402, 0.231],
        [0.684, 0.296, 0.198],
      ],
      iron,
      8,
    );
    m.oval(0, 1.095, 0.141, 0.306, 0.188, 0.125, blueIron);
    m.oval(0, 0.758, 0.006, 0.335, 0.076, 0.249, black);
    m.oval(0, 0.765, 0.253, 0.097, 0.067, 0.047, rim);
    m.oval(0, 1.386, 0.043, 0.247, 0.093, 0.191, iron);
    m.oval(0, 1.58, 0.053, 0.206, 0.235, 0.182, skin);
    m.oval(0, 1.469, 0.161, 0.165, 0.112, 0.113, '#777186');
    m.oval(0, 1.531, 0.231, 0.057, 0.067, 0.059, '#aaa1ab');
    m.oval(0, 1.401, 0.172, 0.129, 0.113, 0.09, '#464051');
    eyes(m, 0, 1.594, 0.216, 0.086, 0.027, '#ece1c5');
    for (const side of sides) {
      const z = side * -0.092;
      const knee = [side * 0.276, 0.535, z + 0.062];
      boot(m, trail, [[side * 0.184, 0.795, -0.03], knee, [side * 0.323, 0.25, z]], [black, iron], 0.155);
      m.oval(knee[0], knee[1], knee[2] + 0.095, 0.124, 0.101, 0.087, blueIron);
      const shoulder = [side * 0.393, 1.204, -0.037];
      arm(
        m,
        trail,
        [shoulder, [side * 0.532, 0.926, 0.063], side > 0 ? hand : [-0.436, 0.86, 0.288]],
        [iron, blueIron, skin],
        0.139,
      );
      m.oval(...shoulder, 0.221, 0.133, 0.218, iron);
      m.oval(shoulder[0], 1.279, -0.034, 0.181, 0.097, 0.171, blueIron);
      m.oval(side * 0.204, 1.539, 0.044, 0.066, 0.082, 0.058, skin);
      m.rod([side * 0.026, 1.629, 0.218], [side * 0.143, 1.616, 0.184], 0.038, 0.037, black, 6);
      m.rod([side * 0.072, 1.17, 0.251], [side * 0.279, 1.231, 0.169], 0.025, 0.032, rim, 6);
      m.oval(side * 0.275, 1.193, -0.234, 0.071, 0.069, 0.045, rim);
    }
    m.offset(...hand, 1, 0.59, 0.28);
    pick(m, kit, false, '#4e3840', metal('#a4979d'), iron);
    m.offset(0, 0, 0);
  };

  sculptures.githyanki = (m, kit) => {
    const { trail, metal, spike } = kit;
    const skin = '#b6af67';
    const plate = metal('#925444');
    const gold = metal('#d9a663');
    const silver = metal('#cbdfeb', 0.7, 0.27);
    const edge = metal('#ecf5e9');
    const wine = '#622e44';
    m.form(
      0,
      0.916,
      0.011,
      [
        [0, 0.211, 0.153],
        [0.25, 0.196, 0.15],
        [0.606, 0.327, 0.196],
        [0.698, 0.226, 0.148],
      ],
      plate,
      8,
    );
    m.oval(0, 1.403, 0.148, 0.265, 0.161, 0.101, gold);
    m.oval(0, 1.406, 0.25, 0.076, 0.081, 0.038, '#387d8d');
    m.oval(0, 1.05, 0.053, 0.23, 0.077, 0.166, gold);
    m.form(
      0,
      0.757,
      0.192,
      [
        [0, 0.109, 0.036, 0.057],
        [0.31, 0.133, 0.06],
      ],
      wine,
      8,
    );
    m.rod([0, 1.548, 0.041], [0, 1.79, 0.075], 0.077, 0.063, skin);
    angularFace(m, kit, 1.9, 0.086, skin, '#ded18e', '#62563b', '#e7c96f');
    m.oval(0, 2.022, 0.013, 0.132, 0.082, 0.105, '#552c37');
    m.oval(0, 2.092, -0.023, 0.075, 0.071, 0.069, gold);
    trail(
      m,
      [
        [0, 2.104, -0.03],
        [0.044, 2.221, -0.113],
        [0.107, 2.173, -0.238],
        [0.133, 2.015, -0.28],
      ],
      [0.081, 0.074, 0.059, 0.012],
      '#713b39',
    );
    const hands = [
      [-0.514, 1.016, 0.533],
      [-0.327, 1.271, 0.566],
    ];
    for (const side of sides) {
      const z = side * -0.142;
      const knee = [side * 0.219, 0.64, z + 0.055];
      boot(m, trail, [[side * 0.135, 0.995, 0], knee, [side * 0.251, 0.245, z]], [wine, plate], 0.115);
      m.oval(knee[0], knee[1], knee[2] + 0.087, 0.112, 0.105, 0.066, gold);
      const shoulder = [side * 0.301, 1.519, -0.009];
      arm(m, trail, [shoulder, [side * 0.412, 1.227, 0.191], hands[side > 0 ? 1 : 0]], [wine, plate, skin], 0.108);
      m.oval(...shoulder, 0.154, 0.127, 0.181, gold);
      spike(m, shoulder, [side * 0.49, 1.622, -0.106], 0.092, plate);
      m.rod([side * 0.17, 1.361, 0.226], [side * 0.207, 1.503, 0.219], 0.028, 0.032, silver, 6);
      m.rod([side * 0.144, 1.188, -0.116], [side * 0.29, 1.484, -0.19], 0.035, 0.034, gold, 6);
    }
    // El mandoble sube en diagonal desde ambas manos.
    m.offset(...hands[0], 1, 0.635, 0.125);
    m.rod([0, -0.14, 0], [0, 0.403, 0], 0.047, 0.049, wine, 8);
    m.oval(0, -0.142, 0, 0.065, 0.07, 0.062, gold);
    m.rod([-0.221, 0.452, 0], [0.221, 0.452, 0], 0.036, 0.036, gold, 8);
    m.oval(0, 0.43, 0.016, 0.105, 0.088, 0.067, silver);
    blade(
      m,
      [
        [-0.103, 0.464, 0],
        [-0.117, 1.31, 0],
        [0, 1.57, 0],
        [0.108, 1.29, 0],
        [0.103, 0.464, 0],
      ],
      [0, 0.934, 0],
      0.054,
      silver,
      edge,
    );
    m.offset(0, 0, 0);
  };

  sculptures.githzerai = (m, kit) => {
    const { trail, metal } = kit;
    const skin = '#b8a069';
    const saffron = '#d99639';
    const sun = '#f2bf63';
    const brick = '#ae5639';
    const maroon = '#743f41';
    const braid = '#ded0ad';
    const rings = metal('#b98753');
    // La zancada baja y las manos juntas dejan leer la postura aun de espaldas.
    m.form(
      0,
      0.43,
      -0.059,
      [
        [0, 0.428, 0.267, 0.045],
        [0.15, 0.372, 0.231],
        [0.485, 0.219, 0.177],
        [0.72, 0.192, 0.151],
        [1.002, 0.259, 0.15],
        [1.082, 0.181, 0.122],
      ],
      saffron,
      10,
    );
    m.form(
      0,
      0.426,
      -0.059,
      [
        [0, 0.426, 0.266, 0.045],
        [0.087, 0.418, 0.264, 0.035],
      ],
      brick,
      10,
    );
    m.oval(0, 0.981, 0.006, 0.215, 0.077, 0.171, maroon);
    m.rod([-0.21, 1.442, 0.093], [0.167, 0.995, 0.173], 0.077, 0.056, sun, 8);
    m.rod([-0.212, 1.44, -0.156], [0.167, 0.998, -0.191], 0.072, 0.055, brick, 8);
    m.rod([0, 1.422, 0.022], [0, 1.62, 0.061], 0.067, 0.074, skin);
    angularFace(m, kit, 1.729, 0.067, skin, '#d2b982', '#7c6042', '#756044');
    m.oval(0, 1.614, 0.191, 0.104, 0.085, 0.068, braid);
    trail(
      m,
      [
        [0, 1.609, 0.221],
        [-0.001, 1.455, 0.239],
        [0.054, 1.318, 0.259],
        [0.025, 1.206, 0.278],
      ],
      [0.075, 0.064, 0.054, 0.028],
      braid,
    );
    m.oval(0.046, 1.269, 0.269, 0.059, 0.043, 0.053, rings);
    for (const side of sides) {
      const z = side * 0.12;
      const knee = [side * 0.434, 0.49, z + 0.06];
      boot(m, trail, [[side * 0.139, 0.988, -0.064], knee, [side * 0.365, 0.245, z]], [brick, maroon], 0.108);
      m.oval(...knee, 0.115, 0.142, 0.128, saffron);
      const shoulder = [side * 0.229, 1.418, -0.022];
      const elbow = [side * 0.441, 1.123, 0.21];
      const wrist = [side * 0.089, 1.12 + side * 0.033, 0.491];
      arm(m, trail, [shoulder, elbow, wrist], [saffron, skin, skin], 0.107);
      m.rod(elbow, [side * 0.329, 1.124, 0.299], 0.123, 0.108, sun, 8);
      m.oval(side * 0.04, 1.164 + side * 0.048, 0.493, 0.043, 0.073, 0.042, skin);
      m.rod([side * 0.284, 0.48, 0.135], [side * 0.122, 0.924, 0.133], 0.03, 0.043, sun, 6);
      m.rod(
        [side * 0.056, 1.516 - side * 0.035, 0.287],
        [-side * 0.042, 1.47 - side * 0.036, 0.299],
        0.029,
        0.021,
        '#b4a184',
        6,
      );
    }
  };

  sculptures['yuan-ti'] = (m, kit) => {
    const { trail, spike, metal } = kit;
    const scales = '#557c49';
    const jade = '#8fb86b';
    const throat = '#d1bb75';
    const robe = '#764b71';
    const plum = '#493d61';
    const gold = metal('#cda267');
    const silver = metal('#c9e4c7');
    const hand = [0.495, 1.16, 0.35];
    m.form(
      0,
      0.35,
      -0.045,
      [
        [0, 0.378, 0.26, -0.077],
        [0.17, 0.325, 0.239, -0.042],
        [0.64, 0.235, 0.148],
        [0.81, 0.214, 0.143],
        [1.1, 0.308, 0.168],
        [1.18, 0.23, 0.151],
      ],
      robe,
      10,
    );
    m.form(
      -0.07,
      0.347,
      -0.045,
      [
        [0, 0.374, 0.258],
        [0.104, 0.355, 0.252, 0.018],
      ],
      gold,
      10,
    );
    m.oval(0, 1.071, 0.017, 0.245, 0.084, 0.164, gold);
    m.oval(0, 1.071, 0.195, 0.083, 0.07, 0.041, '#5aa79a');
    m.oval(0, 1.47, 0.025, 0.262, 0.078, 0.176, gold);
    trail(
      m,
      [
        [0, 1.496, -0.016],
        [0, 1.722, -0.038],
        [0, 1.879, 0.069],
      ],
      [0.144, 0.157, 0.17],
      scales,
    );
    m.oval(0, 1.929, 0.177, 0.205, 0.173, 0.277, jade);
    m.oval(0, 1.841, 0.29, 0.163, 0.063, 0.201, throat);
    m.oval(0, 1.889, 0.36, 0.155, 0.022, 0.119, '#34453b');
    m.oval(0, 1.933, 0.391, 0.157, 0.054, 0.114, scales);
    for (const side of sides) {
      const heel = [side * 0.216, 0.249, side * 0.092 + 0.095];
      boot(m, trail, [[side * 0.153, 0.88, 0], [side * 0.197, 0.53, heel[2]], heel], [plum, scales], 0.119);
      const wrist = side > 0 ? hand : [-0.441, 1.01, 0.212];
      arm(m, trail, [[side * 0.277, 1.419, 0.017], [side * 0.414, 1.234, 0.063], wrist], [plum, scales, jade], 0.111);
      m.oval(side * 0.29, 1.443, 0.048, 0.123, 0.085, 0.128, robe);
      m.oval(side * 0.173, 1.964, 0.252, 0.055, 0.041, 0.068, '#e0b46a');
      m.oval(side * 0.191, 1.968, 0.286, 0.025, 0.038, 0.016, '#34362f');
      spike(m, [side * 0.133, 1.894, 0.368], [side * 0.134, 1.806, 0.378], 0.026, '#ede5bb');
      const crown = [side * 0.139, 1.983, 0.14];
      const flare = [side * 0.305, 1.87, -0.105];
      const hood = [side * 0.258, 1.622, -0.121];
      m.membrane(crown, flare, [side * 0.1, 1.692, -0.11], jade);
      m.membrane(flare, hood, [side * 0.1, 1.692, -0.11], scales);
      trail(m, [crown, flare, hood], [0.037, 0.035, 0.016], scales);
      for (const [x, y, z] of [
        [0.071, 2.07, 0.13],
        [0.111, 2.045, 0.253],
        [0.084, 1.777, 0.099],
        [0.086, 1.703, 0.064],
      ])
        m.oval(side * x, y, z, 0.041, 0.027, 0.045, side < 0 ? throat : jade);
      m.oval(side * 0.084, 1.953, 0.484, 0.025, 0.019, 0.021, '#374f3e');
      m.rod([side * 0.142, 1.007, -0.15], [side * 0.275 - 0.055, 0.407, -0.229], 0.023, 0.028, plum, 6);
    }
    m.offset(...hand, 1, 0.32, 0.37);
    m.rod([0, -0.132, 0], [0, 0.136, 0], 0.043, 0.047, plum, 8);
    m.rod([-0.129, 0.126, 0], [0.138, 0.126, 0], 0.034, 0.034, gold, 8);
    blade(
      m,
      [
        [0.083, 0.129, 0],
        [0.123, 0.471, 0],
        [-0.028, 0.779, 0],
        [-0.355, 0.945, 0],
        [-0.21, 0.634, 0],
        [-0.105, 0.423, 0],
        [-0.09, 0.129, 0],
      ],
      [-0.044, 0.466, 0],
      0.055,
      metal('#759d8e'),
      silver,
    );
    m.offset(0, 0, 0);
  };

  sculptures['kuo-toa'] = (m, kit) => {
    const { trail, spike, metal } = kit;
    const skin = '#819c8c';
    const wet = '#b7bb92';
    const fin = '#6d777d';
    const cheeks = '#486d65';
    const coral = '#c58976';
    const jaw = '#e98253';
    const wood = '#644d42';
    const hand = [-0.532, 1.092, 0.243];
    m.oval(0, 0.913, -0.049, 0.315, 0.349, 0.232, skin);
    m.oval(0, 1.162, 0.058, 0.326, 0.254, 0.218, skin);
    m.oval(0, 0.991, 0.169, 0.227, 0.246, 0.106, wet);
    m.oval(0, 0.788, 0.012, 0.309, 0.066, 0.201, wood);
    m.form(
      0,
      0.603,
      0.017,
      [
        [0, 0.249, 0.164],
        [0.169, 0.303, 0.192],
      ],
      '#496477',
      9,
    );
    m.oval(0, 1.545, 0.06, 0.304, 0.345, 0.26, skin);
    m.oval(0, 1.47, 0.293, 0.194, 0.116, 0.15, wet);
    m.oval(0, 1.425, 0.417, 0.165, 0.067, 0.067, '#37464b');
    m.oval(0, 1.391, 0.327, 0.192, 0.063, 0.116, cheeks);
    m.membrane([0, 1.297, -0.219], [0, 1.85, -0.107], [0, 1.695, -0.378], fin);
    m.membrane([0, 1.297, -0.219], [0, 1.695, -0.378], [0, 1.438, -0.347], skin);
    trail(
      m,
      [
        [0, 1.85, -0.107],
        [0, 1.695, -0.378],
        [0, 1.438, -0.347],
      ],
      [0.036, 0.029, 0.007],
      cheeks,
    );
    for (const side of sides) {
      const heel = [side * 0.278, 0.256, side * 0.105];
      trail(
        m,
        [[side * 0.178, 0.806, -0.03], [side * 0.342, 0.483, heel[2] + 0.052], heel],
        [0.135, 0.114, 0.093],
        skin,
      );
      m.oval(heel[0], 0.241, heel[2] + 0.094, 0.148, 0.056, 0.163, cheeks);
      for (const x of [-0.086, 0, 0.086])
        spike(
          m,
          [heel[0] + x * 0.71, 0.24, heel[2] + 0.134],
          [heel[0] + x * 1.39, 0.22, heel[2] + 0.267 - Math.abs(x) * 0.39],
          0.037,
          wet,
        );
      arm(
        m,
        trail,
        [[side * 0.275, 1.235, 0.011], [side * 0.482, 0.979, 0.018], side < 0 ? hand : [0.53, 0.839, 0.284]],
        [skin, cheeks, wet],
        0.117,
      );
      m.oval(side * 0.245, 1.63, 0.222, 0.139, 0.132, 0.13, cheeks);
      m.oval(side * 0.27, 1.65, 0.27, 0.104, 0.102, 0.108, '#dbce8c');
      m.oval(side * 0.313, 1.651, 0.346, 0.053, 0.059, 0.048, '#4c4143');
      m.oval(side * 0.317, 1.677, 0.38, 0.026, 0.025, 0.024, '#efe5c2');
      for (const dy of [0, 0.07, 0.14])
        m.rod([side * 0.239, 1.343 + dy, -0.077], [side * 0.282, 1.37 + dy, 0.054], 0.026, 0.025, cheeks, 6);
      m.rod([side * 0.071, 1.119, 0.26], [side * 0.234, 1.263, 0.17], 0.023, 0.022, coral, 6);
    }
    m.offset(...hand, 1, -0.17, -0.31);
    m.rod([0, -0.936, 0], [0, 0.836, 0], 0.049, 0.049, wood, 8);
    m.rod([0, 0.493, 0], [0, 0.774, 0], 0.074, 0.074, '#aaa17f', 8);
    m.oval(0, 0.826, 0.026, 0.131, 0.123, 0.098, coral);
    for (const side of sides) {
      trail(
        m,
        [
          [side * 0.043, 0.84, 0.019],
          [side * 0.225, 0.995, 0.036],
          [side * 0.225, 1.153, 0.081],
          [side * 0.113, 1.278, 0.127],
        ],
        [0.093, 0.078, 0.057, 0.009],
        jaw,
      );
      spike(m, [side * 0.218, 1.085, 0.066], [side * 0.131, 1.134, 0.108], 0.045, coral);
    }
    m.oval(0, 0.83, 0.117, 0.07, 0.067, 0.043, metal('#b9aa7d'));
    m.offset(0, 0, 0);
  };

  sculptures.merfolk = (m, kit) => {
    const { trail, spike, metal } = kit;
    const skin = '#75aeb1';
    const light = '#afcdb5';
    const tail = '#41699b';
    const belly = '#78b6b3';
    const fins = '#679cc2';
    const teal = '#427d95';
    const hair = '#2f4f6e';
    const shell = '#e6bd9a';
    const silver = metal('#c7e4d4');
    const hand = [0.525, 1.354, 0.269];

    m.oval(0, 0.239, -0.036, 0.423, 0.09, 0.329, '#7b555c');
    m.oval(-0.105, 0.316, -0.12, 0.287, 0.105, 0.226, '#a66263');
    for (const [x, z, y, spread] of [
      [-0.276, 0.03, 0.56, -0.11],
      [0.1, -0.216, 0.666, 0.1],
      [0.293, -0.057, 0.515, 0.093],
    ]) {
      const joint = [x, y - 0.129, z];
      trail(m, [[x * 0.59, 0.265, z], joint, [x + spread, y, z - 0.018]], [0.078, 0.061, 0.04], '#d78275');
      m.rod(joint, [x - spread * 0.42, y + 0.044, z + 0.049], 0.044, 0.035, '#ce8977', 7);
      m.oval(x + spread, y, z - 0.018, 0.049, 0.041, 0.047, '#f0a58a');
    }
    // La cola hace una S sobre el coral; las aletas se abren fuera del pedestal.
    trail(
      m,
      [
        [0.052, 1.087, -0.022],
        [-0.015, 0.895, 0.046],
        [-0.238, 0.69, 0.135],
        [-0.356, 0.551, 0.038],
        [-0.386, 0.63, -0.191],
        [-0.376, 0.778, -0.341],
      ],
      [0.207, 0.192, 0.16, 0.13, 0.1, 0.059],
      tail,
    );
    trail(
      m,
      [
        [0.041, 1.07, 0.118],
        [0.004, 0.871, 0.198],
        [-0.218, 0.696, 0.244],
        [-0.38, 0.566, 0.112],
      ],
      [0.11, 0.12, 0.103, 0.058],
      belly,
    );
    const caudal = [-0.376, 0.778, -0.341];
    for (const [outer, tip, split] of [
      [
        [-0.52, 0.88, -0.453],
        [-0.751, 1.009, -0.529],
        [-0.529, 0.993, -0.616],
      ],
      [
        [-0.322, 0.857, -0.535],
        [-0.227, 1.052, -0.713],
        [-0.529, 0.993, -0.616],
      ],
    ]) {
      m.membrane(caudal, outer, split, fins);
      m.membrane(outer, tip, split, teal);
      trail(m, [caudal, outer, tip], [0.039, 0.029, 0.005], belly);
    }
    m.form(
      0.056,
      1.017,
      -0.023,
      [
        [0, 0.185, 0.143],
        [0.218, 0.188, 0.14],
        [0.451, 0.277, 0.167],
        [0.537, 0.197, 0.148],
      ],
      skin,
      10,
    );
    m.oval(0.053, 1.403, 0.103, 0.225, 0.094, 0.114, shell);
    m.oval(0.059, 1.079, 0.054, 0.223, 0.071, 0.13, teal);
    m.rod([0.04, 1.491, 0.04], [0.039, 1.663, 0.088], 0.074, 0.076, skin);
    m.offset(0.039, 0, 0);
    angularFace(m, kit, 1.755, 0.073, skin, light, '#507f8a', '#eec887');
    m.oval(0, 1.87, -0.018, 0.166, 0.128, 0.158, hair);
    for (const side of sides) {
      trail(
        m,
        [
          [side * 0.11, 1.873, -0.051],
          [side * 0.146, 1.664, -0.114],
          [side * 0.181, 1.51, -0.208],
          [side * 0.274, 1.437, -0.277],
        ],
        [0.084, 0.08, 0.063, 0.007],
        hair,
      );
      spike(m, [side * 0.106, 1.733, 0.041], [side * 0.264, 1.818, -0.006], 0.064, fins);
    }
    m.offset(0, 0, 0);
    for (const side of sides) {
      arm(
        m,
        trail,
        [[0.056 + side * 0.242, 1.454, -0.032], [side * 0.44, 1.251, 0.028], side > 0 ? hand : [-0.587, 1.12, 0.214]],
        [skin, skin, light],
        0.101,
      );
      m.oval(side * 0.223 + 0.053, 1.442, 0.038, 0.087, 0.07, 0.091, shell);
      m.oval(side * 0.115 + 0.051, 1.071, 0.147, 0.071, 0.045, 0.041, silver);
    }
    m.offset(...hand, 1, 0.105, 0.125);
    m.rod([0, -1.1, 0], [0, 0.611, 0], 0.038, 0.04, '#625752', 8);
    m.rod([0, 0.366, 0], [0, 0.64, 0], 0.066, 0.072, silver, 8);
    spike(m, [0, 0.583, 0], [0, 1.042, 0.016], 0.062, silver);
    for (const side of sides)
      trail(
        m,
        [
          [0, 0.575, 0],
          [side * 0.162, 0.658, 0],
          [side * 0.197, 0.809, 0.01],
          [side * 0.185, 0.964, 0.023],
        ],
        [0.059, 0.05, 0.041, 0.006],
        silver,
      );
    m.offset(0, 0, 0);
  };

  sculptures.birdfolk = (m, kit) => {
    const { trail, spike, metal } = kit;
    const black = '#3e435a';
    const feather = '#606a87';
    const tip = '#8992ac';
    const beak = '#3e3c54';
    const cloakColor = '#473f64';
    const lining = '#665781';
    const trim = '#b593a0';
    const mitt = '#716b80';
    const bronze = metal('#b89a75');
    m.form(
      0,
      0.847,
      -0.049,
      [
        [0, 0.23, 0.18],
        [0.248, 0.223, 0.163],
        [0.504, 0.32, 0.21],
        [0.643, 0.257, 0.168],
      ],
      black,
      10,
    );
    cloak(
      m,
      [
        [0.32, 1.483, -0.174],
        [0.382, 1.077, -0.316],
        [0.476, 0.575, -0.62],
      ],
      cloakColor,
      lining,
      trim,
    );
    m.oval(0, 1.475, -0.017, 0.339, 0.13, 0.221, lining);
    m.oval(0, 1.451, 0.197, 0.068, 0.073, 0.051, bronze);
    m.oval(0, 1.001, 0.053, 0.261, 0.077, 0.173, '#554759');
    m.oval(-0.2, 0.912, 0.194, 0.12, 0.139, 0.079, '#97726b');
    m.rod([0, 1.483, -0.025], [0, 1.741, 0.042], 0.125, 0.149, feather);
    m.oval(0, 1.832, 0.064, 0.204, 0.214, 0.222, black);
    m.oval(0, 1.919, 0.069, 0.195, 0.126, 0.219, feather);
    trail(
      m,
      [
        [0, 1.825, 0.232],
        [0, 1.807, 0.377],
        [0, 1.766, 0.516],
        [0, 1.705, 0.55],
      ],
      [0.13, 0.112, 0.067, 0.008],
      beak,
    );
    trail(
      m,
      [
        [0, 1.929, 0.231],
        [0, 1.867, 0.405],
        [0, 1.775, 0.556],
        [0, 1.694, 0.57],
      ],
      [0.063, 0.053, 0.033, 0.005],
      '#82869c',
    );
    m.rod([0, 1.743, 0.252], [0, 1.713, 0.505], 0.064, 0.026, '#797992', 7);
    for (const side of sides) {
      const z = side * -0.154;
      const heel = [side * 0.25, 0.262, z];
      trail(
        m,
        [[side * 0.159, 0.927, -0.017], [side * 0.236, 0.58, z + 0.058], [side * 0.248, 0.421, z - 0.056], heel],
        [0.113, 0.088, 0.069, 0.054],
        feather,
      );
      m.oval(heel[0], 0.239, heel[2] + 0.083, 0.096, 0.046, 0.141, mitt);
      for (const x of [-0.066, 0.066])
        spike(
          m,
          [heel[0] + x * 0.65, 0.239, heel[2] + 0.097],
          [heel[0] + x * 1.27, 0.219, heel[2] + 0.242],
          0.036,
          beak,
        );
      const hand = side > 0 ? [0.509, 1.293, 0.439] : [-0.443, 0.942, 0.288];
      arm(m, trail, [[side * 0.284, 1.402, 0.025], [side * 0.455, 1.158, 0.118], hand], [black, feather, mitt], 0.104);
      m.oval(side * 0.153, 1.841, 0.237, 0.075, 0.067, 0.058, '#2c3245');
      m.oval(side * 0.168, 1.842, 0.279, 0.034, 0.034, 0.021, '#deab68');
      for (const [y, z, reach] of [
        [1.862, -0.079, 0.201],
        [1.78, -0.073, 0.23],
        [1.7, -0.088, 0.193],
      ]) {
        const root = [side * 0.132, y, z];
        const end = [side * reach, y - 0.077, z - 0.227];
        m.rod(root, end, 0.062, 0.01, y > 1.8 ? tip : feather, 7);
      }
      for (const [dx, length] of [
        [0, 0.26],
        [0.106, 0.206],
        [0.202, 0.137],
      ])
        m.rod(
          [side * (0.095 + dx), 0.901, -0.393 + dx * 0.14],
          [side * (0.128 + dx), 0.58, -0.497 - length],
          0.056,
          0.012,
          feather,
          7,
        );
    }
  };

  sculptures.gnome = (m, kit) => {
    const { trail, metal } = kit;
    const skin = '#a29ca0';
    const cheeks = '#c2afa4';
    const leather = '#895e42';
    const soft = '#b48654';
    const bootHide = '#614e47';
    const olive = '#6f7c5b';
    const copper = metal('#c5a375');
    const steel = metal('#a5b9b8');
    const hand = [-0.412, 0.937, 0.418];
    m.form(
      0,
      0.679,
      -0.026,
      [
        [0, 0.232, 0.156],
        [0.165, 0.227, 0.164],
        [0.395, 0.29, 0.172],
        [0.462, 0.205, 0.139],
      ],
      leather,
      10,
    );
    m.oval(0, 0.802, 0.03, 0.252, 0.064, 0.173, bootHide);
    m.oval(0, 0.795, 0.21, 0.072, 0.061, 0.031, copper);
    m.oval(-0.043, 1.155, 0.043, 0.264, 0.098, 0.161, olive);
    m.oval(-0.046, 1.39, 0.045, 0.214, 0.241, 0.199, skin);
    m.oval(-0.052, 1.369, 0.238, 0.092, 0.069, 0.086, cheeks);
    m.oval(-0.028, 1.24, 0.193, 0.128, 0.081, 0.083, skin);
    kit.eyes(m, -0.049, 1.436, 0.219, 0.089, 0.033, '#5d4e5f');
    for (const side of sides) {
      const z = side * 0.106;
      const knee = [side * 0.22, 0.468, z + 0.109];
      boot(m, trail, [[side * 0.131, 0.741, -0.018], knee, [side * 0.24, 0.25, z]], [olive, bootHide], 0.118);
      m.oval(knee[0], 0.445, knee[2] + 0.025, 0.098, 0.07, 0.09, soft);
      const shoulder = [side * 0.258, 1.052, 0.021];
      arm(
        m,
        trail,
        [shoulder, [side * 0.399, 0.83, 0.112], side < 0 ? hand : [0.366, 0.751, 0.267]],
        [soft, leather, skin],
        0.107,
      );
      m.oval(...shoulder, 0.125, 0.096, 0.13, leather);
      m.oval(-0.046 + side * 0.212, 1.362, 0.041, 0.073, 0.094, 0.069, cheeks);
      m.rod([-0.049 + side * 0.053, 1.481, 0.225], [-0.049 + side * 0.152, 1.479, 0.189], 0.025, 0.029, '#80747e', 7);
    }
    m.oval(0.019, 0.927, -0.203, 0.238, 0.232, 0.109, olive);
    m.oval(0.004, 1.099, -0.228, 0.223, 0.075, 0.095, soft);
    m.rod([-0.21, 1.077, 0.133], [0.167, 0.809, 0.189], 0.044, 0.045, soft, 7);
    m.offset(...hand, 1, -0.66, 0.36);
    pick(m, kit, true, '#8e593a', steel, copper);
    m.offset(0, 0, 0);
  };

  sculptures.dwarf = (m, kit) => {
    const { trail, metal } = kit;
    const skin = '#c69a7e';
    const beard = '#a45336';
    const copper = '#d0814b';
    const steel = metal('#a3b6bb');
    const mailColor = metal('#697d85');
    const gold = metal('#d7b16e');
    const blue = '#3b668e';
    const leather = '#593c3d';
    const hand = [0.526, 1.125, 0.266];
    m.form(
      0,
      0.696,
      -0.043,
      [
        [0, 0.335, 0.228],
        [0.306, 0.321, 0.219],
        [0.557, 0.39, 0.239],
        [0.646, 0.291, 0.199],
      ],
      mailColor,
      10,
    );
    for (const y of [0.752, 0.925, 1.114]) mail(m, metal, y, 0.338, 0.272, '#a4b4ba');
    m.oval(0, 0.869, 0.012, 0.338, 0.075, 0.218, leather);
    m.oval(0, 0.869, 0.233, 0.096, 0.075, 0.051, gold);
    m.oval(0, 1.541, 0.046, 0.216, 0.237, 0.192, skin);
    m.oval(0, 1.603, 0.027, 0.225, 0.198, 0.216, steel);
    m.oval(0, 1.551, 0.093, 0.227, 0.083, 0.201, gold);
    m.oval(0, 1.451, 0.229, 0.165, 0.1, 0.1, skin);
    m.oval(0, 1.465, 0.313, 0.064, 0.051, 0.071, skin);
    m.oval(0, 1.35, 0.229, 0.19, 0.11, 0.129, beard);
    trail(
      m,
      [
        [0, 1.356, 0.279],
        [0.004, 1.159, 0.332],
        [-0.023, 1.003, 0.371],
      ],
      [0.124, 0.095, 0.033],
      copper,
    );
    m.oval(0, 1.089, 0.344, 0.084, 0.047, 0.072, gold);
    kit.eyes(m, 0, 1.502, 0.278, 0.084, 0.025, '#524244');
    for (const side of sides) {
      const z = side * 0.117;
      const knee = [side * 0.241, 0.493, z + 0.054];
      boot(m, trail, [[side * 0.17, 0.76, -0.043], knee, [side * 0.28, 0.252, z]], [blue, leather], 0.148);
      m.oval(knee[0], knee[1], knee[2] + 0.076, 0.139, 0.087, 0.084, steel);
      const shoulder = [side * 0.343, 1.222, 0.019];
      arm(
        m,
        trail,
        [shoulder, [side * 0.457, 0.967, 0.102], side > 0 ? hand : [-0.45, 0.946, 0.358]],
        [mailColor, blue, skin],
        0.133,
      );
      m.oval(...shoulder, 0.172, 0.102, 0.163, steel);
      m.oval(side * 0.204, 1.441, 0.083, 0.065, 0.114, 0.087, steel);
      m.rod([side * 0.03, 1.394, 0.333], [side * 0.163, 1.365, 0.304], 0.045, 0.039, copper, 7);
    }
    m.offset(-0.493, 0.917, 0.426, 1, -0.15, 0.2);
    m.oval(0, 0, 0, 0.313, 0.327, 0.083, gold);
    m.oval(0, 0, 0.045, 0.269, 0.281, 0.076, blue);
    m.oval(0, 0, 0.119, 0.102, 0.103, 0.066, steel);
    for (const side of sides) {
      m.rod([side * 0.111, 0.156, 0.094], [side * 0.153, 0.055, 0.114], 0.027, 0.027, gold, 6);
      m.rod([side * 0.153, 0.055, 0.114], [side * 0.119, -0.118, 0.102], 0.027, 0.027, gold, 6);
    }
    m.offset(...hand, 1, 0.26, -0.21);
    m.rod([0, -0.574, 0], [0, 0.536, 0], 0.043, 0.053, leather, 8);
    m.oval(0, 0.446, 0, 0.087, 0.108, 0.073, gold);
    blade(
      m,
      [
        [0, 0.498, 0],
        [0.327, 0.666, 0],
        [0.392, 0.537, 0],
        [0.38, 0.355, 0],
        [0.304, 0.241, 0],
        [0.041, 0.384, 0],
      ],
      [0.157, 0.466, 0],
      0.057,
      mailColor,
      steel,
    );
    m.rod([-0.157, 0.444, 0], [0.038, 0.439, 0], 0.046, 0.049, steel, 7);
    m.offset(0, 0, 0);
  };

  sculptures.elf = (m, kit) => {
    const { trail, spike, metal } = kit;
    const skin = '#c7a88a';
    const skinLight = '#e3bc95';
    const hair = '#a57c4c';
    const moss = '#65854d';
    const deep = '#3f654c';
    const silk = '#9aa570';
    const ivory = '#dbd2aa';
    const silver = metal('#b3cfcc');
    const bowWood = '#b48759';
    const leather = '#5e5141';
    const grip = [0.535, 1.307, 0.404];
    const draw = [-0.161, 1.387, 0.373];
    m.form(
      0,
      0.928,
      -0.015,
      [
        [0, 0.214, 0.171],
        [0.272, 0.179, 0.14],
        [0.576, 0.272, 0.169],
        [0.696, 0.202, 0.125],
      ],
      moss,
      10,
    );
    m.oval(0, 1.402, 0.086, 0.232, 0.148, 0.111, silver);
    m.oval(0, 1.046, 0.034, 0.202, 0.067, 0.136, leather);
    m.oval(0, 1.039, 0.172, 0.065, 0.07, 0.034, silver);
    cloak(
      m,
      [
        [0.197, 1.571, -0.125],
        [0.252, 1.207, -0.235],
        [0.323, 0.771, -0.343],
      ],
      deep,
      moss,
      silk,
    );
    m.rod([0, 1.534, 0.026], [0, 1.744, 0.086], 0.065, 0.071, skin);
    angularFace(m, kit, 1.835, 0.067, skin, skinLight, '#7c5b4a', '#47685b');
    m.oval(-0.01, 1.936, 0.013, 0.174, 0.12, 0.172, hair);
    m.rod([-0.161, 1.898, 0.1], [0.147, 1.926, 0.1], 0.026, 0.026, silver, 6);
    m.oval(0, 1.908, 0.164, 0.053, 0.05, 0.028, silver);
    for (const side of sides) {
      const z = side * 0.185;
      const knee = [side * 0.219, 0.63, z + 0.073];
      boot(m, trail, [[side * 0.126, 1.003, 0.007], knee, [side * 0.248, 0.252, z]], [deep, leather], 0.111);
      m.rod(
        [knee[0], knee[1] + 0.049, knee[2] + 0.057],
        [knee[0], knee[1] - 0.109, knee[2] + 0.052],
        0.043,
        0.043,
        silver,
        6,
      );
      const shoulder = [side * 0.237, 1.497, 0.012];
      const elbow = side > 0 ? [0.38, 1.352, 0.232] : [-0.438, 1.439, 0.205];
      arm(m, trail, [shoulder, elbow, side > 0 ? grip : draw], [moss, deep, skin], 0.097);
      m.oval(...shoulder, 0.133, 0.086, 0.128, silver);
      m.rod([side * 0.133, 1.922, -0.011], [side * 0.161, 1.698, -0.099], 0.06, 0.032, hair, 7);
    }
    m.rod([-0.257, 1.048, -0.251], [0.262, 1.649, -0.269], 0.103, 0.122, leather, 8);
    for (const [x, y, z] of [
      [0.199, 1.61, -0.319],
      [0.26, 1.649, -0.292],
      [0.297, 1.628, -0.216],
    ]) {
      m.rod([x, y, z], [x + 0.147, y + 0.213, z], 0.017, 0.018, bowWood, 6);
      m.rod([x + 0.083, y + 0.128, z], [x + 0.14, y + 0.205, z], 0.044, 0.035, ivory, 5);
    }

    const bottom = [0.445, 0.451, 0.619];
    const top = [0.371, 2.125, 0.281];
    trail(
      m,
      [bottom, [0.544, 0.681, 0.567], [0.58, 0.971, 0.466], grip, [0.567, 1.601, 0.35], [0.499, 1.869, 0.305], top],
      [0.022, 0.035, 0.051, 0.057, 0.045, 0.037, 0.022],
      bowWood,
    );
    m.rod(bottom, draw, 0.015, 0.015, ivory, 5);
    m.rod(draw, top, 0.015, 0.015, ivory, 5);
    m.rod(draw, [0.644, 1.351, 0.421], 0.021, 0.02, ivory, 6);
    spike(m, [0.626, 1.352, 0.42], [0.771, 1.345, 0.432], 0.038, silver);
  };

  sculptures.dragonborn = (m, kit) => {
    const { trail, metal, spike } = kit;
    const scales = '#ae6344';
    const cheek = '#d58b50';
    const scute = '#d9ab75';
    const jaw = '#6b3e37';
    const plate = metal('#587982');
    const silver = metal('#9bb8b7');
    const brass = metal('#d0a35d');
    const cloth = '#3e505c';
    const hand = [0.541, 1.299, 0.321];
    m.form(
      0,
      0.851,
      -0.028,
      [
        [0, 0.29, 0.21],
        [0.221, 0.265, 0.209],
        [0.573, 0.396, 0.242],
        [0.755, 0.367, 0.207],
        [0.816, 0.228, 0.16],
      ],
      plate,
      8,
    );
    m.oval(0, 1.431, 0.108, 0.299, 0.212, 0.156, silver);
    m.oval(0, 1.299, 0.248, 0.108, 0.122, 0.038, brass);
    m.oval(0, 1.023, 0.037, 0.294, 0.076, 0.213, cloth);
    m.oval(0, 1.035, 0.25, 0.087, 0.067, 0.051, brass);
    m.form(
      0,
      0.66,
      0.193,
      [
        [0, 0.112, 0.04, -0.027],
        [0.293, 0.161, 0.069],
      ],
      '#487779',
      8,
    );
    m.rod([0, 1.523, 0.022], [0, 1.855, 0.082], 0.143, 0.133, scales);
    m.oval(0, 1.918, 0.086, 0.228, 0.22, 0.231, scales);
    m.oval(0, 1.86, 0.299, 0.183, 0.115, 0.216, cheek);
    m.oval(0, 1.766, 0.309, 0.165, 0.055, 0.175, scute);
    m.oval(0, 1.805, 0.345, 0.174, 0.029, 0.168, jaw);
    m.oval(0, 1.873, 0.455, 0.145, 0.06, 0.084, scales);
    m.rod([0, 2.09, 0.079], [0, 2.105, -0.12], 0.069, 0.043, cheek, 7);
    spike(m, [0, 2.012, -0.096], [0, 2.16, -0.265], 0.068, jaw);
    for (const side of sides) {
      const z = side * 0.118;
      const knee = [side * 0.256, 0.594, z + 0.076];
      boot(m, trail, [[side * 0.166, 0.941, -0.018], knee, [side * 0.283, 0.25, z]], [cloth, plate], 0.144);
      m.oval(knee[0], knee[1], knee[2] + 0.092, 0.144, 0.119, 0.078, silver);
      const shoulder = [side * 0.367, 1.503, 0.004];
      const elbow = [side * 0.521, 1.202, 0.075];
      arm(m, trail, [shoulder, elbow, side > 0 ? hand : [-0.539, 0.967, 0.276]], [cloth, plate, scales], 0.138);
      m.oval(...shoulder, 0.202, 0.145, 0.204, plate);
      m.oval(shoulder[0], shoulder[1] + 0.062, shoulder[2] + 0.023, 0.175, 0.093, 0.18, silver);
      m.rod([side * 0.227, 1.392, 0.197], [side * 0.469, 1.463, 0.17], 0.037, 0.04, brass, 7);
      trail(
        m,
        [
          [side * 0.151, 2.025, 0.007],
          [side * 0.213, 2.114, -0.119],
          [side * 0.285, 2.202, -0.276],
        ],
        [0.087, 0.056, 0.005],
        scute,
      );
      spike(m, [side * 0.168, 1.854, 0.11], [side * 0.298, 1.8, -0.06], 0.068, cheek);
      m.oval(side * 0.158, 1.944, 0.266, 0.057, 0.037, 0.048, '#eec078');
      m.rod([side * 0.114, 1.983, 0.294], [side * 0.197, 2.007, 0.173], 0.038, 0.052, jaw, 7);
      m.oval(side * 0.09, 1.897, 0.503, 0.027, 0.024, 0.02, jaw);
      for (const [y, depth] of [
        [1.785, 0.117],
        [1.721, 0.101],
        [1.66, 0.079],
      ])
        m.oval(side * 0.102, y, depth, 0.064, 0.035, 0.071, scute);
    }
    m.offset(...hand, 1, -0.14, -0.24);
    m.rod([0, -1.107, 0], [0, 0.704, 0], 0.042, 0.047, '#654847', 8);
    m.rod([0, 0.491, 0], [0, 0.787, 0], 0.074, 0.062, brass, 8);
    const cuttingEdge = [
      [0.094, 0.66, 0],
      [0.241, 0.936, 0],
      [0.218, 1.163, 0],
      [-0.052, 1.414, 0],
    ];
    blade(
      m,
      [...cuttingEdge, [-0.075, 1.046, 0], [-0.053, 0.693, 0]],
      [0.047, 0.987, 0],
      0.064,
      silver,
      metal('#cce4dc'),
    );
    trail(m, cuttingEdge, [0.028, 0.036, 0.031, 0.006], metal('#cce4dc'));
    m.oval(0, -1.071, 0, 0.057, 0.065, 0.056, brass);
    m.offset(0, 0, 0);
  };
})(globalThis);
