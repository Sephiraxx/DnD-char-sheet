/* Pixel class abilities, batch 70: the shared ability kit, and Channel Divinity (cleric domains and paladin oaths).
   Not spells: each id is a class ability from BoardSpells.classAbilities. Three shapes share the work:
   · burst: from the caster outward (Turn Undead, Radiance of the Dawn…): a symbol raised overhead and
     ground waves that reach the ability's 30 ft.
   · mark: on the creature the player picked on the board (or on the caster when none was picked).
   · crown: on the caster or an ally (Sacred Weapon, War God's Blessing…).
   Every one gets its own symbol, ramp and one bespoke touch. */
(function (root) {
  'use strict';
  const FX = root.BoardPixelFX;
  if (!FX) return;
  const k = FX.kit;
  const C = k.CAST;

  // ---------------------------------------------------------------- ramps [outline, deep, mid, bright, pale, white]
  const GOLD = ['#3a2810', '#8a6424', '#d09a30', '#ffd75e', '#fff2b8', '#ffffff'];
  const SUN = ['#4a2406', '#b8561a', '#f59c2c', '#ffd65a', '#fff6c8', '#ffffff'];
  const LIFE = ['#13301f', '#2f7a4a', '#4fc277', '#9cf0a0', '#e2ffd6', '#ffffff'];
  const ARCANE = ['#1a1a3e', '#3c4aa0', '#5f86e6', '#9dc6ff', '#e0f0ff', '#ffffff'];
  const PSY = ['#36123a', '#8a3486', '#d466b8', '#ffa6dc', '#ffe0f3', '#ffffff'];
  const NATURE = ['#1d3115', '#4a7a2c', '#7cb544', '#c2e87a', '#effbc8', '#ffffff'];
  const STORM = ['#121c36', '#2f4f9a', '#4f8be6', '#9fd4ff', '#e6f7ff', '#ffffff'];
  const TRICK = ['#2c1838', '#6e3e96', '#b06ad8', '#e6a6ff', '#f8e2ff', '#ffffff'];
  const SHADOW = ['#0b0812', '#2a1f3a', '#4b3a66', '#7a68a0', '#b9acd6', '#ece6ff'];
  const WAR = ['#3a1210', '#8c2a1c', '#d6522e', '#ffa35a', '#ffe2b0', '#ffffff'];
  const DEATH = ['#0d1a12', '#2b4a2e', '#5e8a4a', '#a6d46e', '#e6ffc2', '#ffffff'];
  const GRAVE = ['#14191e', '#3a4651', '#6c7e8a', '#a9bcc4', '#e0ecef', '#ffffff'];
  const ORDER = ['#2a2214', '#6e5a2e', '#b8974a', '#e8cf82', '#fbf2cf', '#ffffff'];
  const PEACE = ['#1c2a3a', '#4a6f96', '#83b2dc', '#c4e4ff', '#f0f9ff', '#ffffff'];
  const DUSK = ['#1a1030', '#4a2e78', '#8a5ab8', '#d9a0e8', '#ffe2c8', '#ffffff'];
  const SILVER = ['#1e2530', '#55667a', '#8ea6ba', '#c8dce6', '#eef8fc', '#ffffff'];
  const FEY = ['#16301e', '#3a7a3e', '#6cc05a', '#d8e870', '#fff8c0', '#ffffff'];
  const NECRO = ['#170c22', '#45235e', '#7a46a0', '#b788dc', '#eadaff', '#ffffff'];
  const DREAD = ['#100406', '#3e0c14', '#7a1622', '#d0343e', '#ff9a8a', '#ffe8e0'];
  const CROWN = ['#34200a', '#8a5a14', '#d89a22', '#ffd24a', '#fff0b0', '#ffffff'];
  const GLORY = ['#1e2440', '#3a5aa8', '#e0a82e', '#ffd86a', '#fff4cc', '#ffffff'];
  const VENGE = ['#2a0808', '#7a1414', '#c42a22', '#ff6a4a', '#ffd0b8', '#ffffff'];

  // ---------------------------------------------------------------- symbols ('.' empty, digits = ramp index)
  const ICONS = {
    holy: [
      '....4....',
      '.4..5..4.',
      '..4.5.4..',
      '...353...',
      '4555555544'.slice(0, 9),
      '...353...',
      '..4.5.4..',
      '.4..5..4.',
      '....4....',
    ],
    book: ['.4444.4444.', '43333433334', '43553435534', '43333433334', '43553435534', '43333433334', '.2222222222'],
    eye: ['...44444...', '.442222244.', '4422555224.', '42255355224', '.442222244.', '...44444...'],
    plus: ['..454..', '..454..', '4445444', '5555555', '4445444', '..454..', '..454..'],
    heart: ['.44..44.', '4554455 4'.replace(' ', ''), '45555554', '.455554.', '..4554..', '...44...'],
    leaf: ['....44', '..4554', '.45534', '4553 4'.replace(' ', '4'), '4534..', '44....'],
    cloud: ['...444....', '.4455544..', '445555554.', '4555555554', '.22222222.'],
    bolt: ['..554', '.554.', '5554.', '.455.', '.45..', '.5...'],
    figure: ['..444..', '.45554.', '..454..', '.44544.', '4.454.4', '..4.4..', '.44.44.'],
    hood: ['...222...', '..23332..', '.2311132.', '.2311132.', '231111132', '231111132', '222222222'],
    target: [
      '...444...',
      '..4...4..',
      '.4..5..4.',
      '4..555..4',
      '4.55355.4',
      '4..555..4',
      '.4..5..4.',
      '..4...4..',
      '...444...',
    ],
    shield: [
      '.44444444.',
      '4555355554',
      '4553335554',
      '4555355554',
      '.45555554.',
      '..455554..',
      '...4554...',
      '....44....',
    ],
    skull: [
      '..44444..',
      '.4555554.',
      '455555554',
      '451155115'.replace(/1/g, '2'),
      '455525554',
      '.4555554.',
      '..45454..',
    ],
    stone: ['..4444..', '.455554.', '45522554', '45555554', '45522554', '45555554', '45555554', '22222222'],
    scales: ['....5....', '.4445444.', '.4..5..4.', '4.4.5.4.4', '44445.4444'.slice(0, 9), '....5....', '..44544..'],
    dove: ['....44...', '...4554..', '4..45524.', '44455554.', '.4555554.', '..44554..', '....4.4..'],
    moon: ['..444.', '.455..', '455...', '455...', '4554..', '.45554', '..444.'],
    sword: [
      '....5....',
      '...454...',
      '...454...',
      '...454...',
      '...454...',
      '...454...',
      '.2224222.',
      '...222...',
      '...232...',
    ],
    star: ['....5....', '....5....', '...454...', '5554545555'.slice(0, 9), '..45554..', '..4...4..', '.4.....4.'],
    crown: ['5..5..5..5'.slice(0, 9), '45.454.54', '445545544', '444444444', '433333334', '444444444'],
    laurel: ['44.....44', '.4.....4.', '44.....44', '.44...44.', '..44.44..', '...444...'],
    spikes: ['3...3...3', '33.333.33', '333333333', '322222223', '311111113', '333333333'],
  };
  const icon = (name, pal, scale = 2) =>
    k.sprite(
      'cd70:' + name + ':' + pal[2] + ':' + scale,
      ICONS[name][0].length * scale + 2,
      ICONS[name].length * scale + 2,
      pal,
      set =>
        ICONS[name].forEach((row, y) =>
          [...row].forEach((v, x) => {
            if (v === '.' || v === ' ') return;
            for (let j = 0; j < scale; j++)
              for (let i = 0; i < scale; i++) set(x * scale + i + 1, y * scale + j + 1, Number(v));
          }),
        ),
    );
  const show = (img, x, y, alpha = 1) => k.blit(img, x - img.width / 2, y - img.height / 2, alpha);

  // ---------------------------------------------------------------- shared drawing
  // A flat ground ring (radius rx art px, half as tall), cached in 3 px radius steps.
  function ring(x, y, rx, pal, alpha = 1, thick = 2, dashed = false) {
    rx = Math.max(3, Math.round(rx / 3) * 3);
    const ry = Math.max(2, Math.round(rx * 0.5)),
      pad = thick + 2,
      w = 2 * (rx + pad) + 1,
      h = 2 * (ry + pad) + 1;
    const img = k.sprite(`cd70:ring:${pal[3]}:${rx}:${thick}:${dashed}`, w, h, pal, set => {
      for (let j = 1; j < h - 1; j++)
        for (let i = 1; i < w - 1; i++) {
          const dx = i - (w - 1) / 2,
            dy = j - (h - 1) / 2;
          if (Math.abs(Math.hypot(dx / rx, dy / ry) - 1) * ry >= thick / 2) continue;
          if (dashed && Math.floor(((Math.atan2(dy, dx) + Math.PI) / k.tau) * 24) % 2) continue;
          set(i, j, dy < 0 ? 4 : 3);
        }
    });
    k.blit(img, x - w / 2, y - h / 2, alpha);
  }
  const feet = t => k.P({ x: t.baseX ?? t.x, y: t.baseY ?? t.y + 0.62 });
  const casterBody = s =>
    s.pose.base
      ? { x: s.pose.base.x, y: s.pose.base.y - 0.62, baseX: s.pose.base.x, baseY: s.pose.base.y, span: 1, id: null }
      : s.targets[0];
  const subject = s => s.targets.find(t => t.id === s.hits[0]?.id) || s.targets[0] || casterBody(s);
  function speck(x, y, pal, size = 2, ink = 4) {
    k.dot(x, y, pal[0], size + 2);
    k.dot(x, y, pal[ink], size);
  }
  function line(a, b, pal, size = 2, ink = 4, from = 0, to = 1, gap = 0) {
    const n = Math.min(90, Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2)));
    for (const [color, w] of [
      [pal[0], size + 2],
      [pal[ink], size],
    ])
      for (let i = Math.ceil(n * from); i <= n * to; i++) {
        if (gap && Math.floor(i / gap) % 2) continue;
        k.dot(k.mix(a.x, b.x, i / n), k.mix(a.y, b.y, i / n), color, w);
      }
  }
  // Rising specks around a point: e = ms since they started.
  function motes(x, y, e, pal, seed, n = 8, spread = 18, rise = 26, life = 700) {
    if (e < 0) return;
    for (let i = 0; i < n; i++) {
      const start = k.hash(i, seed, 1) * 260,
        q = (e - start) / life;
      if (q < 0 || q > 1) continue;
      const a = k.hash(i, seed, 2) * k.tau;
      speck(
        x + Math.cos(a) * spread * (0.4 + k.hash(i, seed, 3) * 0.6),
        y + Math.sin(a) * spread * 0.4 - k.ease(q) * rise,
        pal,
        q < 0.7 ? 2 : 1,
        q < 0.5 ? 5 : 4,
      );
    }
  }
  // Spokes from a centre, turning slowly.
  function rays(x, y, n, r0, r1, pal, spin = 0, size = 2, gap = 0) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * k.tau + spin;
      line(
        { x: x + Math.cos(a) * r0, y: y + Math.sin(a) * r0 * 0.55 },
        { x: x + Math.cos(a) * r1, y: y + Math.sin(a) * r1 * 0.55 },
        pal,
        size,
        i % 2 ? 3 : 4,
        0,
        1,
        gap,
      );
    }
  }
  const fadeIn = (t, d = 120) => k.clamp(t / d);
  const fadeOut = (t, from, d = 260) => 1 - k.clamp((t - from) / d);
  const CELL = 16;
  const R30 = 6 * CELL; // 30 ft in art px

  // ---------------------------------------------------------------- the three shapes
  /* burst: symbol overhead, waves to `radius` cells, optional rays; o.extra(s, F, t) adds the signature touch. */
  function burst(o) {
    const radius = o.radius ?? 6,
      at = o.at ?? 220;
    return {
      palette: o.pal,
      travel: at,
      beats: () => [{ at: C + at, stop: o.stop ?? 110, target: null, kind: o.kind || 'blast', power: 0 }],
      end: () => C + at + (o.hold ?? 1250),
      reach: () => ({ r: radius + 1, up: 2.6 }),
      flash: o.flash
        ? (event, e) => (e < 70 ? { color: o.flash, alpha: 0.24 } : e < 140 ? { color: o.pal[0], alpha: 0.12 } : null)
        : undefined,
      ground(s) {
        const t = s.c.t - C - at,
          F = feet(casterBody(s));
        if (t < -at) return;
        if (t < 0) ring(F.x, F.y, 10 + 4 * fadeIn(t + at, at), o.pal, 0.75, 2, true);
        for (const [delay, thick] of o.waves || [
          [0, 3],
          [170, 2],
        ]) {
          const q = (t - delay) / 620;
          if (q < 0 || q > 1.25) continue;
          ring(
            F.x,
            F.y,
            Math.max(6, k.ease(k.clamp(q)) * radius * CELL),
            o.pal,
            q > 1 ? 1.25 - q : q > 0.7 ? 0.75 : 1,
            thick,
            !!o.dashed,
          );
        }
        o.ground?.(s, F, t);
      },
      air(s) {
        const t = s.c.t - C - at,
          body = casterBody(s),
          F = feet(body),
          H = { x: F.x, y: F.y - 30 };
        if (t >= 0) {
          if (o.star !== false)
            k.drawHit(
              k.hitStyle('cd70:' + s.event.id, o.pal, { S: o.starSize || 26, spikes: 6, jag: 0.2 }),
              { x: F.x, y: F.y - 12 },
              s.real(s.hits[0]),
            );
          motes(F.x, F.y - 6, t - 80, o.pal, s.event.seed + 3, o.motes ?? 10, 26, 30, 760);
        }
        if (t > -at && o.icon) {
          const lift = (1 - k.ease(fadeIn(t + at, at + 80))) * 10;
          const alpha = Math.min(fadeIn(t + at, 90), fadeOut(t, o.hold ? o.hold - 420 : 820));
          if (o.rays && t > 0 && t < 900)
            rays(
              H.x,
              H.y - 4 - lift,
              o.rays,
              19,
              19 + 12 * k.ease(fadeIn(t, 200)) * fadeOut(t, 650, 250),
              o.pal,
              t / 900,
            );
          show(icon(o.icon, o.pal, o.scale || 3), H.x, H.y - 4 - lift, alpha);
        }
        o.extra?.(s, F, t, H);
      },
    };
  }
  /* mark: lands on the picked creature (or the caster). o.link draws from the hand; o.sigil under the feet. */
  function mark(o) {
    const travel = o.travel ?? 240;
    return {
      palette: o.pal,
      travel,
      beats: event => [
        {
          at: C + travel,
          stop: o.stop ?? 100,
          target: event.targets?.[0] ?? null,
          kind: o.kind || 'hit',
          power: o.power ?? 0.07,
        },
      ],
      end: () => C + travel + (o.hold ?? 1050),
      ground(s) {
        const t = s.c.t - C - travel,
          F = feet(subject(s));
        if (o.sigil && t > -travel) {
          const grow = k.ease(fadeIn(t + travel, travel + 120));
          ring(F.x, F.y, 6 + 10 * grow, o.pal, fadeOut(t, (o.hold ?? 1050) - 360), 2, true);
          if (t > 0)
            ring(F.x, F.y, 18 + 6 * k.ease(fadeIn(t, 260)), o.pal, fadeOut(t, (o.hold ?? 1050) - 360) * 0.75, 1);
        }
        o.ground?.(s, F, t);
      },
      air(s) {
        const t = s.c.t - C - travel,
          who = subject(s),
          T = k.P(who),
          F = feet(who),
          hand = s.pose.hand && k.P(s.pose.hand);
        if (o.link && hand && t > -travel && t < (o.hold ?? 1050) - 300) {
          const q = k.clamp((t + travel) / travel);
          o.link(s, hand, T, q, t);
        }
        if (t < 0) return;
        const e = s.real(s.hits[0]);
        k.drawHit(
          k.hitStyle('cd70:' + s.event.id, o.pal, { S: o.starSize || 28, spikes: o.spikes || 5, jag: 0.25 }),
          T,
          e,
        );
        if (o.shards !== false) k.shards(T, e, o.pal, s.event.seed + 7, 6, 18);
        if (o.icon) {
          const pop = k.back(fadeIn(t, 160));
          show(
            icon(o.icon, o.pal, o.scale || 2),
            T.x,
            T.y - 26 - pop * 4,
            Math.min(fadeIn(t, 60), fadeOut(t, (o.hold ?? 1050) - 300)),
          );
        }
        o.extra?.(s, T, t, F);
      },
    };
  }
  /* crown: wraps the caster or an ally. o.wrap draws around the figure; the symbol floats overhead. */
  function crown(o) {
    const travel = o.travel ?? 200;
    return {
      palette: o.pal,
      travel,
      beats: event => [
        { at: C + travel, stop: o.stop ?? 70, target: event.targets?.[0] ?? null, kind: o.kind || 'soft', power: 0 },
      ],
      end: () => C + travel + (o.hold ?? 1100),
      ground(s) {
        const t = s.c.t - C - travel,
          F = feet(subject(s));
        if (t < -travel / 2) return;
        ring(F.x, F.y, 9 + 4 * k.ease(fadeIn(t + travel / 2, 220)), o.pal, fadeOut(t, (o.hold ?? 1100) - 320), 2, true);
        o.ground?.(s, F, t);
      },
      air(s) {
        const t = s.c.t - C - travel,
          who = subject(s),
          T = k.P(who),
          F = feet(who);
        if (t < -travel) return;
        const alpha = Math.min(fadeIn(t + travel, 120), fadeOut(t, (o.hold ?? 1100) - 300));
        o.wrap?.(s, T, F, t, alpha);
        if (o.icon) {
          const drop = (1 - k.ease(fadeIn(t + travel, travel + 60))) * -14;
          show(icon(o.icon, o.pal, o.scale || 2), T.x, T.y - 28 + drop, alpha);
        }
        if (t >= 0) {
          k.drawHit(
            k.hitStyle('cd70:' + s.event.id, o.pal, { S: o.starSize || 22, spikes: 4, jag: 0 }),
            { x: T.x, y: T.y - 4 },
            s.real(s.hits[0]),
          );
          motes(F.x, F.y - 4, t, o.pal, s.event.seed + 5, o.motes ?? 7, 12, 26, 640);
        }
      },
    };
  }
  // A ring of short vertical rays around a figure (crown wraps).
  function pillars(T, F, t, pal, alpha, n = 8, h = 24) {
    if (alpha <= 0) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * k.tau + t / 700,
        x = F.x + Math.cos(a) * 11,
        y = F.y + Math.sin(a) * 5;
      if (Math.sin(a) < -0.2) continue; // the back half stays behind the figure
      const len = h * (0.55 + 0.45 * Math.abs(Math.sin(t / 160 + i))) * alpha;
      line({ x, y }, { x, y: y - len }, pal, 1, i % 2 ? 4 : 5);
    }
  }
  function zigzag(a, b, pal, seed, t, size = 2) {
    const n = 6,
      pts = [a];
    for (let i = 1; i < n; i++) {
      const q = i / n;
      pts.push({ x: k.mix(a.x, b.x, q) + (k.hash(i, seed, Math.floor(t / 60)) - 0.5) * 10, y: k.mix(a.y, b.y, q) });
    }
    pts.push(b);
    for (let i = 0; i < pts.length - 1; i++) line(pts[i], pts[i + 1], pal, size, 5);
  }

  /* The ability kit: later class-ability batches (71 on) draw with these same shapes, symbols and ramps.
     They add symbols with Object.assign(FX.abilityKit.ICONS, { name: rows }). */
  FX.abilityKit = {
    C,
    CELL,
    R30,
    PAL: {
      GOLD,
      SUN,
      LIFE,
      ARCANE,
      PSY,
      NATURE,
      STORM,
      TRICK,
      SHADOW,
      WAR,
      DEATH,
      GRAVE,
      ORDER,
      PEACE,
      DUSK,
      SILVER,
      FEY,
      NECRO,
      DREAD,
      CROWN,
      GLORY,
      VENGE,
    },
    ICONS,
    icon,
    show,
    ring,
    feet,
    casterBody,
    subject,
    speck,
    line,
    motes,
    rays,
    fadeIn,
    fadeOut,
    burst,
    mark,
    crown,
    pillars,
    zigzag,
  };

  // ================================================================ cleric
  // Turn Undead: the holy symbol thrust overhead, gold spokes, two radiant waves out to 30 ft.
  FX.register(
    'cf-turn-undead',
    burst({
      pal: GOLD,
      icon: 'holy',
      rays: 10,
      flash: '#fff4c8',
      waves: [
        [0, 3],
        [160, 2],
        [320, 1],
      ],
    }),
  );

  // Knowledge of the Ages: an open book over the head pours glowing letters into the cleric.
  FX.register(
    'cf-knowledge-of-the-ages',
    crown({
      pal: ARCANE,
      icon: 'book',
      hold: 1300,
      wrap(s, T, F, t, alpha) {
        if (t < 0 || alpha <= 0) return;
        for (let i = 0; i < 7; i++) {
          const q = (t / 520 + i / 7) % 1,
            x = T.x + Math.sin(i * 2.1 + t / 200) * 6;
          speck(x, T.y - 22 + q * 16, ARCANE, q < 0.8 ? 2 : 1, i % 2 ? 4 : 5);
        }
        ring(T.x, T.y - 12, 9, ARCANE, alpha * 0.75, 1);
      },
    }),
  );

  // Read Thoughts: an eye opens over the target; a dotted thread of thought runs back to the cleric.
  FX.register(
    'cf-read-thoughts',
    mark({
      pal: PSY,
      icon: 'eye',
      kind: 'soft',
      power: 0,
      shards: false,
      travel: 320,
      hold: 1200,
      link(s, hand, T, q, t) {
        line({ x: T.x, y: T.y - 10 }, { x: hand.x, y: hand.y - 8 }, PSY, 1, 4, 0, q, 3);
      },
      extra(s, T, t) {
        for (let i = 0; i < 3; i++) {
          const q = ((t / 600 + i / 3) % 1) * fadeOut(t, 900);
          if (q > 0) ring(T.x, T.y - 14, 6 + q * 16, PSY, 1 - q, 1);
        }
      },
    }),
  );

  // Preserve Life: a green wave of life sweeps 30 ft and plus-signs rise all around it.
  FX.register(
    'cf-preserve-life',
    burst({
      pal: LIFE,
      icon: 'plus',
      kind: 'soft',
      stop: 60,
      motes: 6,
      star: false,
      extra(s, F, t) {
        if (t < 80) return;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * k.tau + 0.4,
            r = (0.35 + k.hash(i, 9, 1) * 0.55) * R30,
            q = k.clamp((t - 80 - i * 70) / 700);
          if (q <= 0 || q >= 1) continue;
          show(icon('plus', LIFE, 1), F.x + Math.cos(a) * r, F.y + Math.sin(a) * r * 0.5 - q * 20, q < 0.75 ? 1 : 0.5);
        }
      },
    }),
  );

  // Radiance of the Dawn: a sunrise bursts from the cleric, long spokes of dawn light rake 30 ft.
  FX.register(
    'cf-radiance-of-the-dawn',
    burst({
      pal: SUN,
      flash: '#fff6c8',
      stop: 130,
      starSize: 34,
      extra(s, F, t) {
        if (t < 0 || t > 1100) return;
        const grow = k.ease(fadeIn(t, 180)),
          a = fadeOut(t, 700, 360);
        if (a <= 0) return;
        k.disc(F.x, F.y - 14, 12 * grow + 2, SUN[0]);
        k.disc(F.x, F.y - 14, 11 * grow, SUN[3]);
        k.disc(F.x, F.y - 14, 7 * grow, SUN[5]);
        rays(F.x, F.y - 6, 8, 16, 16 + (R30 - 16) * grow * a, SUN, t / 1600, 2, 4);
      },
    }),
  );

  // Charm Animals and Plants: a ring of leaves spins out with a heart held overhead.
  FX.register(
    'cf-charm-animals-and-plants',
    burst({
      pal: NATURE,
      icon: 'heart',
      kind: 'soft',
      stop: 60,
      dashed: true,
      extra(s, F, t) {
        if (t < 0 || t > 1000) return;
        const r = k.ease(k.clamp(t / 620)) * R30;
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * k.tau + t / 500;
          show(icon('leaf', NATURE, 1), F.x + Math.cos(a) * r, F.y + Math.sin(a) * r * 0.5 - 4, fadeOut(t, 760));
        }
      },
    }),
  );

  // Destructive Wrath: a storm cloud gathers overhead and drives two bolts down into the cleric.
  FX.register(
    'cf-destructive-wrath',
    crown({
      pal: STORM,
      icon: 'cloud',
      kind: 'blast',
      stop: 90,
      hold: 1100,
      wrap(s, T, F, t) {
        if (t < 0 || t > 700) return;
        for (const lag of [0, 220]) {
          const e = t - lag;
          if (e >= 0 && e < 200)
            zigzag({ x: T.x, y: T.y - 22 }, { x: T.x + (lag ? -4 : 4), y: F.y }, STORM, s.event.seed + lag, e);
        }
        ring(F.x, F.y, 10 + 16 * k.ease(k.clamp(t / 400)), STORM, fadeOut(t, 300, 300), 2);
      },
    }),
  );

  // Invoke Duplicity: a shimmering twin of the cleric steps out a square to the side and holds there.
  FX.register(
    'cf-invoke-duplicity',
    crown({
      pal: TRICK,
      hold: 1500,
      wrap(s, T, F, t, alpha) {
        if (t < 0) return;
        const slide = k.ease(k.clamp(t / 260)) * CELL,
          x = F.x + slide,
          flicker = Math.floor(t / 90) % 4 === 0 ? 0.5 : 0.75;
        ring(x, F.y, 9, TRICK, alpha * 0.75, 2, true);
        show(icon('figure', TRICK, 3), x, F.y - 14, Math.min(alpha, flicker));
        if (t < 400) motes(x, F.y - 8, t, TRICK, 4, 6, 10, 18, 380);
      },
    }),
  );

  // Cloak of Shadows: dark wisps wind up around the cleric and a hood of shadow settles over them.
  FX.register(
    'cf-cloak-of-shadows',
    crown({
      pal: SHADOW,
      hold: 1300,
      motes: 0,
      wrap(s, T, F, t, alpha) {
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * k.tau + t / 260,
            q = (t / 700 + i / 10) % 1,
            x = F.x + Math.cos(a) * (12 - q * 5),
            y = F.y + Math.sin(a) * 5 - q * 26;
          speck(x, y, SHADOW, 3 - Math.round(q * 2), q < 0.5 ? 2 : 3);
        }
        if (t > 120) show(icon('hood', SHADOW, 2), T.x, T.y - 2, Math.min(alpha, 0.75));
      },
    }),
  );

  // Guided Strike: a crosshair snaps over the weapon hand and spins tight before the swing.
  FX.register(
    'cf-guided-strike',
    crown({
      pal: WAR,
      hold: 900,
      wrap(s, T, F, t, alpha) {
        const hand = s.pose.hand ? k.P(s.pose.hand) : T;
        const close = 1 - k.ease(fadeIn(t + 200, 360));
        show(icon('target', WAR, 2), hand.x, hand.y - 4, alpha);
        ring(hand.x, hand.y - 4, 12 + close * 20, WAR, alpha, 2);
      },
    }),
  );

  // War God's Blessing: a sword and shield drop onto the ally with a red-gold clang.
  FX.register(
    'cf-war-gods-blessing',
    crown({
      pal: WAR,
      icon: 'shield',
      kind: 'hit',
      stop: 80,
      starSize: 28,
      hold: 1000,
      wrap: (s, T, F, t, alpha) => pillars(T, F, t, WAR, alpha, 6, 20),
    }),
  );

  // Touch of Death: a grinning skull bursts from the struck creature in necrotic green.
  FX.register(
    'cf-touch-of-death',
    mark({
      pal: DEATH,
      icon: 'skull',
      stop: 130,
      power: 0.09,
      starSize: 32,
      extra(s, T, t) {
        if (t < 500)
          for (let i = 0; i < 6; i++)
            speck(T.x + Math.cos(i) * t * 0.04 * 6, T.y + Math.sin(i * 1.7) * t * 0.02 * 6, DEATH, 2, 3);
      },
    }),
  );

  // Arcane Abjuration: a spinning arcane circle under the creature, then a pillar of blue light pushes it away.
  FX.register(
    'cf-arcane-abjuration',
    mark({
      pal: ARCANE,
      icon: 'star',
      sigil: true,
      kind: 'blast',
      travel: 380,
      hold: 1200,
      extra(s, T, t, F) {
        if (t > 600) return;
        const a = fadeOut(t, 300, 300),
          w = 7 * a;
        if (w < 1) return;
        for (let y = F.y; y > F.y - 46; y -= 3) {
          k.dot(F.x - w, y, ARCANE[0], 2);
          k.dot(F.x + w, y, ARCANE[0], 2);
          k.dot(F.x, y, ARCANE[5], Math.max(1, Math.round(w)));
        }
      },
    }),
  );

  // Path to the Grave: a headstone rises over the creature and a grey curse ring locks around its feet.
  FX.register(
    'cf-path-to-the-grave',
    mark({ pal: GRAVE, icon: 'stone', sigil: true, kind: 'soft', power: 0, shards: false, hold: 1250 }),
  );

  // Order's Demand: golden scales overhead and a wave of chain links rings out 30 ft.
  FX.register(
    'cf-orders-demand',
    burst({
      pal: ORDER,
      icon: 'scales',
      dashed: true,
      extra(s, F, t) {
        if (t < 0 || t > 900) return;
        const r = k.ease(k.clamp(t / 620)) * R30;
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * k.tau;
          ring(F.x + Math.cos(a) * r, F.y + Math.sin(a) * r * 0.5, 3, ORDER, fadeOut(t, 650), 1);
        }
      },
    }),
  );

  // Balm of Peace: a dove takes wing over the cleric and soft blue petals heal on the way.
  FX.register(
    'cf-balm-of-peace',
    burst({ pal: PEACE, icon: 'dove', kind: 'soft', stop: 50, radius: 3, star: false, motes: 14 }),
  );

  // Twilight Sanctuary: a dusk dome rises 30 ft around the cleric, a crescent moon at its peak, stars inside.
  FX.register(
    'cf-twilight-sanctuary',
    burst({
      pal: DUSK,
      icon: 'moon',
      kind: 'soft',
      stop: 60,
      hold: 1500,
      waves: [[0, 2]],
      star: false,
      extra(s, F, t) {
        if (t < 0) return;
        const a = Math.min(fadeIn(t, 300), fadeOut(t, 1150));
        for (let i = 0; i < 14; i++) {
          const ang = k.hash(i, 3, 1) * k.tau,
            r = Math.sqrt(k.hash(i, 3, 2)) * R30 * 0.9;
          if (Math.floor(t / 150 + i) % 3 && a > 0)
            speck(F.x + Math.cos(ang) * r, F.y + Math.sin(ang) * r * 0.5 - 10 - k.hash(i, 3, 4) * 14, DUSK, 1, 5);
        }
        if (t > 500) ring(F.x, F.y, R30, DUSK, a * 0.5, 1, true);
      },
    }),
  );

  // ================================================================ paladin
  // Sacred Weapon: the blade blazes and a shaft of holy light stands up from the paladin's hand.
  FX.register(
    'cf-sacred-weapon',
    crown({
      pal: GOLD,
      icon: 'sword',
      hold: 1200,
      wrap(s, T, F, t, alpha) {
        const hand = s.pose.hand ? k.P(s.pose.hand) : T;
        const h = 40 * k.ease(fadeIn(t + 100, 260)) * alpha;
        if (h > 2) {
          line(hand, { x: hand.x, y: hand.y - h }, GOLD, 3, 4);
          line(hand, { x: hand.x, y: hand.y - h }, GOLD, 1, 5);
        }
        pillars(T, F, t, GOLD, alpha, 6, 16);
      },
    }),
  );

  // Turn the Unholy: a silver star of the oath overhead and waves of white light drive fiends and undead back.
  FX.register(
    'cf-turn-the-unholy',
    burst({
      pal: SILVER,
      icon: 'star',
      rays: 8,
      flash: '#f2fbff',
      waves: [
        [0, 3],
        [180, 2],
      ],
    }),
  );

  // Nature's Wrath: spectral vines burst from the ground and coil up around the creature.
  FX.register(
    'cf-natures-wrath',
    mark({
      pal: NATURE,
      icon: 'leaf',
      scale: 3,
      sigil: true,
      hold: 1250,
      extra(s, T, t, F) {
        const grow = k.ease(fadeIn(t, 300)) * fadeOut(t, 950, 250);
        for (let v = 0; v < 4; v++) {
          let prev = null;
          for (let j = 0; j <= 12 * grow; j++) {
            const q = j / 12,
              a = v * (k.tau / 4) + q * 5,
              p = { x: F.x + Math.cos(a) * 9, y: F.y + Math.sin(a) * 4 - q * 30 };
            if (prev) line(prev, p, NATURE, 2, j % 3 ? 3 : 4);
            prev = p;
          }
        }
      },
    }),
  );

  // Turn the Faithless: a crown of fey leaves overhead, a green-gold wave with leaves riding it.
  FX.register(
    'cf-turn-the-faithless',
    burst({
      pal: FEY,
      icon: 'laurel',
      rays: 8,
      extra(s, F, t) {
        if (t < 0 || t > 900) return;
        const r = k.ease(k.clamp(t / 620)) * R30;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * k.tau - t / 600;
          show(icon('leaf', FEY, 1), F.x + Math.cos(a) * r, F.y + Math.sin(a) * r * 0.5, fadeOut(t, 650));
        }
      },
    }),
  );

  // Control Undead: violet chains run from the paladin's hand and lock on; an eye opens over the undead.
  FX.register(
    'cf-control-undead',
    mark({
      pal: NECRO,
      icon: 'eye',
      kind: 'soft',
      power: 0,
      travel: 320,
      hold: 1200,
      link(s, hand, T, q) {
        line(hand, T, NECRO, 2, 3, 0, q, 2);
        line(hand, T, NECRO, 1, 5, 0, q, 4);
      },
    }),
  );

  // Dreadful Aspect: dark spikes erupt round the paladin, red eyes overhead, a black wave of menace.
  FX.register(
    'cf-dreadful-aspect',
    burst({
      pal: DREAD,
      icon: 'spikes',
      flash: '#2a0408',
      extra(s, F, t) {
        if (t < 0 || t > 800) return;
        const grow = k.ease(fadeIn(t, 160)) * fadeOut(t, 520, 260);
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * k.tau + 0.3;
          line(
            { x: F.x + Math.cos(a) * 8, y: F.y + Math.sin(a) * 4 },
            { x: F.x + Math.cos(a) * (8 + 18 * grow), y: F.y + Math.sin(a) * (4 + 6 * grow) - 10 * grow },
            DREAD,
            2,
            3,
          );
        }
        if (Math.floor(t / 120) % 2 === 0) {
          speck(F.x - 4, F.y - 34, DREAD, 2, 4);
          speck(F.x + 4, F.y - 34, DREAD, 2, 4);
        }
      },
    }),
  );

  // Champion Challenge: a gold crown overhead and three shouted ripples roll out over the field.
  FX.register(
    'cf-champion-challenge',
    burst({
      pal: CROWN,
      icon: 'crown',
      waves: [
        [0, 3],
        [140, 3],
        [280, 3],
      ],
      dashed: true,
    }),
  );

  // Turn the Tide: the crown again, now with a healing wave and green-gold plus signs rising.
  FX.register(
    'cf-turn-the-tide',
    burst({
      pal: CROWN,
      icon: 'crown',
      kind: 'soft',
      stop: 60,
      star: false,
      extra(s, F, t) {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * k.tau + 1,
            r = (0.3 + k.hash(i, 4, 1) * 0.6) * R30,
            q = k.clamp((t - 60 - i * 80) / 650);
          if (q > 0 && q < 1)
            show(icon('plus', LIFE, 1), F.x + Math.cos(a) * r, F.y + Math.sin(a) * r * 0.5 - q * 18, 1);
        }
      },
    }),
  );

  // Peerless Athlete: a laurel over the paladin and blue speed streaks whipping past.
  FX.register(
    'cf-peerless-athlete',
    crown({
      pal: GLORY,
      icon: 'laurel',
      wrap(s, T, F, t, alpha) {
        if (alpha <= 0) return;
        for (let i = 0; i < 5; i++) {
          const y = F.y - 6 - i * 6,
            x = F.x + ((t / 3 + i * 17) % 40) - 20;
          line({ x: x - 8, y }, { x, y }, GLORY, 1, i % 2 ? 2 : 4);
        }
      },
    }),
  );

  // Inspiring Smite: a golden laurel bursts out of the smite and gilds everyone around.
  FX.register('cf-inspiring-smite', burst({ pal: GLORY, icon: 'laurel', kind: 'soft', stop: 60, rays: 6, motes: 14 }));

  // Watcher's Will: a sentinel eye opens overhead and silver light settles on the paladin's allies.
  FX.register('cf-watchers-will', burst({ pal: SILVER, icon: 'eye', kind: 'soft', stop: 60, rays: 8, dashed: true }));

  // Abjure the Extraplanar: a warding star overhead, rings of silver that banish the otherworldly.
  FX.register(
    'cf-abjure-the-extraplanar',
    burst({
      pal: ARCANE,
      icon: 'star',
      rays: 6,
      flash: '#e6f2ff',
      waves: [
        [0, 3],
        [200, 2],
      ],
      dashed: true,
    }),
  );

  // Emissary of Peace: a white dove settles on the paladin and feathers drift down.
  FX.register(
    'cf-emissary-of-peace',
    crown({
      pal: PEACE,
      icon: 'dove',
      hold: 1200,
      wrap(s, T, F, t) {
        if (t < 0) return;
        for (let i = 0; i < 6; i++) {
          const q = k.clamp((t - i * 90) / 900);
          if (q > 0 && q < 1) speck(T.x + Math.sin(q * 6 + i) * 10, T.y - 30 + q * 34, PEACE, 2, 5);
        }
      },
    }),
  );

  // Rebuke the Violent: a radiant shield flashes on the paladin and a bolt of judgement strikes the attacker.
  FX.register(
    'cf-rebuke-the-violent',
    mark({
      pal: SUN,
      icon: 'shield',
      travel: 200,
      stop: 110,
      link(s, hand, T, q, t) {
        show(icon('shield', SUN, 2), hand.x, hand.y - 6, 1);
        if (q > 0.4)
          zigzag(
            { x: hand.x, y: hand.y - 6 },
            { x: k.mix(hand.x, T.x, (q - 0.4) / 0.6), y: k.mix(hand.y, T.y, (q - 0.4) / 0.6) },
            SUN,
            7,
            t,
          );
      },
    }),
  );

  // Abjure Enemy: bars of red-gold light slam down around the enemy and pin it in place.
  FX.register(
    'cf-abjure-enemy',
    mark({
      pal: VENGE,
      sigil: true,
      icon: 'spikes',
      stop: 130,
      extra(s, T, t, F) {
        const drop = k.ease(fadeIn(t, 120)),
          a = fadeOut(t, 850, 250);
        if (a <= 0) return;
        for (const dx of [-9, -3, 3, 9])
          line({ x: F.x + dx, y: F.y - 40 * drop }, { x: F.x + dx, y: F.y }, VENGE, 2, 4);
      },
    }),
  );

  // Vow of Enmity: crimson brackets close in on the enemy and lock as a brand.
  FX.register(
    'cf-vow-of-enmity',
    mark({
      pal: VENGE,
      icon: 'target',
      kind: 'soft',
      power: 0,
      shards: false,
      hold: 1200,
      extra(s, T, t) {
        const g = 10 + (1 - k.ease(fadeIn(t, 220))) * 16,
          a = fadeOut(t, 900, 250);
        if (a <= 0) return;
        for (const [sx, sy] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ]) {
          const cx = T.x + sx * g,
            cy = T.y + sy * g;
          line({ x: cx, y: cy }, { x: cx - sx * 6, y: cy }, VENGE, 2, 4);
          line({ x: cx, y: cy }, { x: cx, y: cy - sy * 6 }, VENGE, 2, 4);
        }
      },
    }),
  );

  // Conquering Presence: an iron crown of spikes overhead and a crimson wave of dread rolls out.
  FX.register(
    'cf-conquering-presence',
    burst({
      pal: DREAD,
      icon: 'spikes',
      rays: 12,
      flash: '#3a0608',
      waves: [
        [0, 3],
        [150, 2],
      ],
    }),
  );
})(typeof window !== 'undefined' ? window : globalThis);
