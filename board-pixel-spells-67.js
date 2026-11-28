/* Pixel spells, batch 67: lasting loops only for the 12 most-used buffs/debuffs, replacing kind:buff for them. */
(function (root) {
  'use strict';
  const FX = root.BoardPixelFX;
  if (!FX) return;
  const k = FX.kit;

  // Palettes: [outline, deep, mid, bright, pale, white]
  const GOLD = ['#281906', '#7c5314', '#c98e28', '#f5c756', '#fff0b2', '#ffffff'];
  const BANE = ['#1f070c', '#5e121f', '#a62034', '#e8586b', '#ffb8c2', '#fff0f2'];
  const FAITH = ['#121d2e', '#325278', '#6290bf', '#a8d2f2', '#e0f4ff', '#ffffff'];
  const MAGE = ['#0f1a33', '#2a4a8a', '#5288d6', '#94caff', '#d8f2ff', '#ffffff'];
  const HEX = ['#190826', '#461466', '#8a2ec4', '#d46bff', '#f5c2ff', '#ffffff'];
  const MARK = ['#240708', '#6b1316', '#c22327', '#ff524d', '#ffb5ad', '#ffffff'];
  const HERO = ['#2a1605', '#874b10', '#d98a1e', '#ffc845', '#fff0a6', '#ffffff'];
  const HASTE = ['#291806', '#825214', '#d69728', '#ffd052', '#fff2b0', '#ffffff'];
  const INVIS = ['#142133', '#3b5a80', '#79a7d6', '#bae0ff', '#e8f7ff', '#ffffff'];
  const GINVIS = ['#142038', '#44689c', '#88bce8', '#cceaff', '#f2fbff', '#ffffff'];
  const WING = ['#182433', '#496887', '#89b3d9', '#cce8ff', '#eef9ff', '#ffffff'];
  const SHADOW = ['#0a0d12', '#171d26', '#283240', '#4a5c73', '#96adc4', '#dce9f5'];
  // Combined bark + moss palette: 0 outline, 1-4 bark brown->tan, 5-8 moss deep->pale, 9 cream highlight
  const BARK_MOSS = [
    '#1c1108',
    '#4a2e16',
    '#7d5128',
    '#b8834a',
    '#e8c48c',
    '#25521d',
    '#4b8f32',
    '#8cd658',
    '#d4f79c',
    '#fff3d6',
  ];
  const MOSS = ['#0e1f0c', '#25521d', '#4b8f32', '#8cd658', '#d4f79c', '#f5ffe0'];

  const noop = () => {};
  const clampPx = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));

  function buffTargets(s) {
    if (s.targets && s.targets.length) return s.targets;
    if (s.pose?.base) {
      const b = s.pose.base;
      const span = b.span || 1;
      return [{ x: b.x, y: b.y - 0.62 * span, baseX: b.x, baseY: b.y, span }];
    }
    return [];
  }

  function tokenGeom(trg) {
    const span = Math.max(0.75, Math.min(4, trg.span || 1));
    const F = k.P({ x: trg.baseX ?? trg.x, y: trg.baseY ?? trg.y });
    const B = k.P({ x: trg.x, y: trg.y });
    return { span, F, B };
  }

  function blitCentered(img, x, y, alpha) {
    if (alpha <= 0) return;
    k.blit(img, x - img.width / 2, y - img.height / 2, alpha);
  }

  // Approximate Euclidean pixel distance to an ellipse (uniform stroke thickness around any aspect ratio).
  function ellipseDist(ox, oy, rx, ry) {
    const dx = ox / rx,
      dy = oy / ry;
    const d = Math.hypot(dx, dy);
    if (d < 1e-4) return Math.min(rx, ry);
    const grad = Math.hypot(dx / rx, dy / ry);
    return Math.abs(d - 1) / grad;
  }

  // Shared tiny 4-point sparkle sprite (pale & white over dark outline).
  function sparkleSprite(pal, tag, big) {
    const S = big ? 9 : 7;
    const c = (S - 1) / 2;
    return k.sprite(
      `b67:sp:${tag}:${big ? 1 : 0}`,
      S,
      S,
      pal,
      set => {
        set(c, c, 5);
        set(c - 1, c, 4);
        set(c + 1, c, 4);
        set(c, c - 1, 4);
        set(c, c + 1, 4);
        if (big) {
          set(c - 2, c, 3);
          set(c + 2, c, 3);
          set(c, c - 2, 3);
          set(c, c + 2, 3);
          set(c - 1, c - 1, 3);
          set(c + 1, c - 1, 3);
          set(c - 1, c + 1, 3);
          set(c + 1, c + 1, 3);
        }
      },
      true,
    );
  }

  // ---------------------------------------------------------------- 1. bless

  function blessHaloSprite(rx, ry, phase) {
    rx = clampPx(rx, 5, 28);
    ry = clampPx(ry, 2, 12);
    const W = rx * 2 + 8,
      H = ry * 2 + 8;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    const glintA = (phase / 8) * k.tau;
    return k.sprite(
      `b67:bless:${rx}:${ry}:${phase}`,
      W,
      H,
      GOLD,
      set => {
        for (let y = 1; y < H - 1; y++) {
          for (let x = 1; x < W - 1; x++) {
            const ox = x - cx,
              oy = y - cy;
            const dr = ellipseDist(ox, oy, rx, ry);
            if (dr <= 0.95) {
              const a = Math.atan2(oy / ry, ox / rx);
              const da = Math.abs(Math.atan2(Math.sin(a - glintA), Math.cos(a - glintA)));
              let col = oy > 0 ? 4 : 3;
              if (da < 0.52) col = 5;
              else if (da < 1.05) col = 4;
              set(x, y, col);
            }
          }
        }
      },
      true,
    );
  }

  // Bless: a small golden halo ring floating above the head, gently bobbing.
  FX.lasting('bless', {
    linger: noop,
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const phase = Math.floor(((raw / 2800) % 1) * 8);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const bob = Math.sin((raw / 2200) * k.tau + ti * 1.1) * 1.4;
        const rx = Math.round(7.5 * span);
        const ry = Math.round(2.8 * span);
        const img = blessHaloSprite(rx, ry, (phase + ti * 2) % 8);
        blitCentered(img, B.x, F.y - 25.5 * span + bob, 0.75 * s.linger);
      }
    },
  });

  // ---------------------------------------------------------------- 2. bane

  function baneHaloSprite(rx, ry, phase) {
    rx = clampPx(rx, 5, 28);
    ry = clampPx(ry, 2, 12);
    const W = rx * 2 + 10,
      H = ry * 2 + 12;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    const tilt = phase === 1 ? 0.14 : 0.09;
    return k.sprite(
      `b67:bane:${rx}:${ry}:${phase}`,
      W,
      H,
      BANE,
      set => {
        for (let y = 1; y < H - 1; y++) {
          for (let x = 1; x < W - 1; x++) {
            const ox = x - cx;
            // Cleanly split right fragment sags slightly lower than left fragment
            const rightSide = ox > 1;
            const oy = y - cy - ox * tilt - (rightSide ? 1.15 : 0);
            const dr = ellipseDist(ox, oy, rx, ry);
            if (dr > 0.95) continue;
            const a = Math.atan2(oy / ry, ox / rx);
            // Two crisp fracture gaps splitting the ring
            const c1 = Math.abs(Math.atan2(Math.sin(a - 0.52), Math.cos(a - 0.52)));
            const c2 = Math.abs(Math.atan2(Math.sin(a + 2.38), Math.cos(a + 2.38)));
            if (c1 < 0.3 || c2 < 0.28) continue;
            const nearCrack = c1 < 0.58 || c2 < 0.54;
            let col = oy > 0 ? 3 : 2;
            if (nearCrack) col = 4;
            if ((c1 < 0.4 || c2 < 0.38) && dr < 0.55) col = 5;
            set(x, y, col);
          }
        }
      },
      true,
    );
  }

  function baneDripSprite() {
    return k.sprite(
      'b67:bane-drip',
      5,
      6,
      BANE,
      set => {
        set(2, 1, 4);
        set(2, 2, 3);
        set(2, 3, 2);
        set(2, 4, 4);
      },
      true,
    );
  }

  // Bane: a small dark-red cracked ring floating above the head, drooping slightly.
  FX.lasting('bane', {
    linger: noop,
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const drip = baneDripSprite();
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const sway = Math.sin((raw / 2800) * k.tau + ti * 1.4);
        const droop = 0.8 + sway * 1.0;
        const phase = sway > 0 ? 1 : 0;
        const rx = Math.round(7.5 * span);
        const ry = Math.round(2.9 * span);
        const hy = F.y - 24 * span + droop;
        const img = baneHaloSprite(rx, ry, phase);
        blitCentered(img, B.x, hy, 0.75 * s.linger);
        // Slow dark-red drip detaching from the right fracture
        const cyc = (raw / 2700 + ti * 0.37) % 1;
        if (cyc < 0.48) {
          const q = cyc / 0.48;
          const da = (q < 0.65 ? 0.5 : 0.25) * s.linger;
          blitCentered(drip, B.x + Math.round(rx * 0.72), hy + 3 + q * 6 * span, da);
        }
      }
    },
  });

  // ---------------------------------------------------------------- 3. shield-of-faith

  function faithDomeSprite(rx, h) {
    rx = clampPx(rx, 8, 46);
    h = clampPx(h, 16, 100);
    const floorRy = Math.max(3, Math.round(rx * 0.28));
    const W = rx * 2 + 6,
      H = h + floorRy + 6;
    const cx = (W - 1) / 2;
    const baseY = h + 3;
    return k.sprite(
      `b67:faith-dome:${rx}:${h}`,
      W,
      H,
      FAITH,
      set => {
        for (let y = 1; y < H - 1; y++) {
          for (let x = 1; x < W - 1; x++) {
            const ox = x - cx;
            const oy = y - baseY;
            if (oy <= 0) {
              // Uniform thin dome arch over the token
              const dr = ellipseDist(ox, oy, rx, h);
              if (dr <= 0.82) {
                const top = oy < -h * 0.72;
                set(x, y, top ? 5 : dr < 0.42 ? 4 : 3);
              }
            } else {
              // Soft curved floor rim closing the dome base
              const dr = ellipseDist(ox, oy, rx, floorRy);
              if (dr <= 0.72 && k.dith(x, y) < 0.72) {
                set(x, y, 3);
              }
            }
          }
        }
      },
      true,
    );
  }

  function faithGlintSprite() {
    return k.sprite(
      'b67:faith-glint',
      9,
      9,
      FAITH,
      set => {
        set(4, 4, 5);
        set(3, 4, 5);
        set(5, 4, 5);
        set(4, 3, 5);
        set(4, 5, 5);
        set(2, 4, 4);
        set(6, 4, 4);
        set(4, 2, 4);
        set(4, 6, 4);
        set(3, 3, 4);
        set(5, 5, 4);
      },
      true,
    );
  }

  // Shield of Faith: a faint shimmering silver-blue dome outline over the token, with a glint sweeping round every few seconds.
  FX.lasting('shield-of-faith', {
    linger: noop,
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const glint = faithGlintSprite();
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F } = tokenGeom(list[ti]);
        const rx = Math.round(11.5 * span);
        const h = Math.round(25 * span);
        const dome = faithDomeSprite(rx, h);
        // baseY inside sprite is h + 3; align with feet F.y
        k.blit(dome, F.x - dome.width / 2, F.y - (h + 3), 0.5 * s.linger);
        // Every 3.0 s, a silver-white glint sweeps calmly round the dome arch over ~1.35 s
        const cyc = (raw / 3000 + ti * 0.29) % 1;
        if (cyc < 0.45) {
          const q = cyc / 0.45;
          const ang = Math.PI + q * Math.PI; // left base -> crown -> right base
          const gx = F.x + Math.cos(ang) * rx;
          const gy = F.y + Math.sin(ang) * h;
          const fade = q < 0.15 ? q / 0.15 : q > 0.85 ? (1 - q) / 0.15 : 1;
          blitCentered(glint, gx, gy, 0.75 * fade * s.linger);
        }
      }
    },
  });

  // ---------------------------------------------------------------- 4. mage-armor

  function mageHexSprite(rx, ry) {
    rx = clampPx(rx, 8, 42);
    ry = clampPx(ry, 10, 56);
    const W = rx * 2 + 8,
      H = ry * 2 + 8;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    const verts = [];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * k.tau) / 6;
      verts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return k.sprite(
      `b67:mage-hex:${rx}:${ry}`,
      W,
      H,
      MAGE,
      set => {
        const drawSeg = (x0, y0, x1, y1, col) => {
          const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
          for (let i = 0; i <= n; i++) {
            set(Math.round(k.mix(x0, x1, i / n)), Math.round(k.mix(y0, y1, i / n)), col);
          }
        };
        // Thin outer hexagon hugging the token
        for (let i = 0; i < 6; i++) {
          const a = verts[i],
            b = verts[(i + 1) % 6];
          drawSeg(a[0], a[1], b[0], b[1], i < 2 || i === 5 ? 4 : 3);
        }
        // Inward honeycomb cell joints at each vertex & side midpoints so the hex lattice reads clearly
        for (let i = 0; i < 6; i++) {
          const a = verts[i];
          const ix = k.mix(a[0], cx, 0.25);
          const iy = k.mix(a[1], cy, 0.25);
          drawSeg(a[0], a[1], ix, iy, 4);
          set(Math.round(a[0]), Math.round(a[1]), 5);
        }
        for (const side of [-1, 1]) {
          const sx = cx + side * rx * 0.86;
          drawSeg(sx, cy - 3.5, sx - side * 2.5, cy, 4);
          drawSeg(sx - side * 2.5, cy, sx, cy + 3.5, 4);
        }
      },
      true,
    );
  }

  function magePipSprite() {
    return k.sprite(
      'b67:mage-pip',
      5,
      5,
      MAGE,
      set => {
        set(2, 2, 5);
        set(1, 2, 4);
        set(3, 2, 4);
        set(2, 1, 4);
        set(2, 3, 4);
      },
      true,
    );
  }

  // Mage Armor: a thin pale-blue hex-pattern outline hugging the token, barely there.
  FX.lasting('mage-armor', {
    linger: noop,
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const pip = magePipSprite();
      const vIdx = Math.floor((raw / 950) % 6);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const rx = Math.round(10 * span);
        const ry = Math.round(13 * span);
        const img = mageHexSprite(rx, ry);
        const cy = F.y - 11.5 * span;
        // Barely there: 0.25 alpha for the hex outline, with a single vertex glint stepping calmly round at 0.5
        blitCentered(img, B.x, cy, 0.25 * s.linger);
        const a = -Math.PI / 2 + (((vIdx + ti * 2) % 6) * k.tau) / 6;
        blitCentered(pip, B.x + Math.cos(a) * rx, cy + Math.sin(a) * ry, 0.5 * s.linger);
      }
    },
  });

  // ---------------------------------------------------------------- 5. hex

  function hexSigilSprite(S, rotIdx, blink) {
    S = clampPx(S, 13, 39);
    const c = (S - 1) / 2;
    const r = S * 0.37;
    const ang0 = (rotIdx / 12) * k.tau;
    return k.sprite(
      `b67:hex:${S}:${rotIdx}:${blink ? 1 : 0}`,
      S,
      S,
      HEX,
      set => {
        // Outer curse ring with 4 slowly turning rune barbs
        for (let y = 1; y < S - 1; y++) {
          for (let x = 1; x < S - 1; x++) {
            const dx = x - c,
              dy = y - c;
            const d = Math.hypot(dx, dy);
            if (Math.abs(d - r) <= 0.72) {
              set(x, y, d < r ? 4 : 3);
            }
          }
        }
        for (let i = 0; i < 4; i++) {
          const a = ang0 + (i * k.tau) / 4;
          for (let t = 0; t <= 2; t++) {
            const px = Math.round(c + Math.cos(a) * (r + t));
            const py = Math.round(c + Math.sin(a) * (r + t));
            set(px, py, t === 2 ? 5 : 4);
          }
        }
        // Central watching purple eye (almond shape, pale sclera, dark slit pupil)
        const erx = Math.max(3, r * 0.64);
        const ery = blink ? Math.max(1, r * 0.18) : Math.max(2, r * 0.36);
        for (let y = 1; y < S - 1; y++) {
          for (let x = 1; x < S - 1; x++) {
            const dx = (x - c) / erx;
            const dy = (y - c) / ery;
            if (Math.abs(dx) > 1) continue;
            const lim = 1 - dx * dx;
            if (Math.abs(dy) <= lim) {
              const absX = Math.abs(x - c);
              if (!blink && absX <= 0.65 && Math.abs(y - c) <= ery * 0.85) {
                set(x, y, 0); // dark slit pupil
              } else if (!blink && absX <= 1.65) {
                set(x, y, 3); // vivid purple iris
              } else {
                set(x, y, 5); // bright pale sclera
              }
            }
          }
        }
      },
      true,
    );
  }

  // Hex: a small purple eye-and-curse sigil floating above the head, slowly turning.
  FX.lasting('hex', {
    linger: noop,
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const rotIdx = Math.floor(((raw / 6400) % 1) * 12);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const S = Math.round(15 * Math.min(2, span));
        const bob = Math.sin((raw / 2600) * k.tau + ti * 1.3) * 1.1;
        const blinkCyc = (raw / 4200 + ti * 0.41) % 1;
        const blink = blinkCyc > 0.94;
        const img = hexSigilSprite(S, (rotIdx + ti * 3) % 12, blink);
        blitCentered(img, B.x, F.y - 28 * span + bob, 0.75 * s.linger);
      }
    },
  });

  // ---------------------------------------------------------------- 6. hunters-mark

  function crosshairSprite(S, rotIdx) {
    S = clampPx(S, 15, 45);
    const c = (S - 1) / 2;
    const r = S * 0.31;
    const ang0 = (rotIdx / 16) * k.tau;
    return k.sprite(
      `b67:mark:${S}:${rotIdx}`,
      S,
      S,
      MARK,
      set => {
        // Thin crisp crimson ring
        for (let y = 1; y < S - 1; y++) {
          for (let x = 1; x < S - 1; x++) {
            const dx = x - c,
              dy = y - c;
            const d = Math.hypot(dx, dy);
            if (Math.abs(d - r) <= 0.72) {
              set(x, y, d < r ? 4 : 3);
            }
          }
        }
        // Four rotating crosshair ticks crossing the ring inward and outward
        for (let i = 0; i < 4; i++) {
          const a = ang0 + (i * k.tau) / 4;
          const ca = Math.cos(a),
            sa = Math.sin(a);
          const inner = Math.max(2, r * 0.42);
          const outer = r + Math.max(2.5, S * 0.14);
          const steps = Math.ceil((outer - inner) * 2);
          for (let j = 0; j <= steps; j++) {
            const dist = k.mix(inner, outer, j / steps);
            const px = Math.round(c + ca * dist);
            const py = Math.round(c + sa * dist);
            set(px, py, j === 0 || j === steps ? 5 : 4);
          }
        }
        // Tiny center pip
        set(Math.round(c), Math.round(c), 5);
      },
      true,
    );
  }

  // Hunter's Mark: a small red crosshair over the token that slowly rotates.
  FX.lasting('hunters-mark', {
    linger: noop,
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const rotIdx = Math.floor(((raw / 8000) % 1) * 16);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, B } = tokenGeom(list[ti]);
        const S = Math.round(19 * Math.min(2.2, span));
        const img = crosshairSprite(S, (rotIdx + ti * 4) % 16);
        blitCentered(img, B.x, B.y - 1.5 * span, 0.75 * s.linger);
      }
    },
  });

  // ---------------------------------------------------------------- 7. heroism

  function heroFootGlowSprite(rx, ry, frame) {
    rx = clampPx(rx, 6, 40);
    ry = clampPx(ry, 4, 24);
    const W = rx * 2 + 6,
      H = ry * 2 + 6;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    const scale = frame === 1 ? 1.07 : 1;
    return k.sprite(
      `b67:hero-glow:${rx}:${ry}:${frame}`,
      W,
      H,
      HERO,
      set => {
        for (let y = 1; y < H - 1; y++) {
          for (let x = 1; x < W - 1; x++) {
            const d = Math.hypot((x - cx) / (rx * scale), (y - cy) / (ry * scale));
            if (d >= 1) continue;
            if (d < 0.38) set(x, y, k.dith(x, y) < 0.7 ? 5 : 4);
            else if (d < 0.7 && k.dith(x, y) < 0.65) set(x, y, 4);
            else if (k.dith(x, y) < (1 - d) * 1.1) set(x, y, 3);
          }
        }
      },
      false,
    );
  }

  function heroStarCrestSprite(gleam) {
    return k.sprite(
      `b67:hero-star:${gleam ? 1 : 0}`,
      13,
      13,
      HERO,
      set => {
        const c = 6;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            set(c + dx, c + dy, dx === 0 && dy === 0 ? 5 : gleam ? 5 : 4);
          }
        }
        for (let d = 2; d <= 4; d++) {
          const col = d === 4 ? (gleam ? 5 : 4) : d === 2 ? 4 : 3;
          set(c, c - d, d <= 3 ? 5 : col);
          set(c, c + d, col);
          set(c - d, c, col);
          set(c + d, c, col);
        }
        set(c - 2, c - 2, 4);
        set(c + 2, c - 2, 4);
        set(c - 2, c + 2, 3);
        set(c + 2, c + 2, 3);
      },
      true,
    );
  }

  // Heroism: a small golden star crest above the head with a warm gold glow at the feet.
  FX.lasting('heroism', {
    linger(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const frame = Math.floor((raw / 1500) % 2);
      for (const trg of list) {
        const { span, F } = tokenGeom(trg);
        const glow = heroFootGlowSprite(Math.round(10 * span), Math.round(5.5 * span), frame);
        blitCentered(glow, F.x, F.y, 0.5 * s.linger);
      }
    },
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const starHi = heroStarCrestSprite(true);
      const starLo = heroStarCrestSprite(false);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const bob = Math.sin((raw / 2400) * k.tau + ti * 1.2) * 1.2;
        const gleam = Math.floor((raw / 1200 + ti) % 2) === 0;
        blitCentered(gleam ? starHi : starLo, B.x, F.y - 27.5 * span + bob, 0.75 * s.linger);
      }
    },
  });

  // ---------------------------------------------------------------- 8. haste

  function hasteAfterimageSprite(spanKey) {
    const sc = spanKey / 2;
    const W = clampPx(13 * sc, 11, 32);
    const H = clampPx(21 * sc, 17, 52);
    const cx = (W - 1) / 2;
    return k.sprite(
      `b67:haste-ghost:${spanKey}`,
      W,
      H,
      HASTE,
      set => {
        for (let y = 1; y < H - 1; y++) {
          const ny = (y - 1) / (H - 3); // 0 head top -> 1 feet
          let hw = 0;
          if (ny < 0.27) {
            const hdy = (ny - 0.135) / 0.135;
            hw = Math.sqrt(Math.max(0, 1 - hdy * hdy)) * (W * 0.25);
          } else if (ny < 0.74) {
            hw = W * (0.35 - Math.abs(ny - 0.44) * 0.14);
          } else {
            hw = W * 0.27;
          }
          for (let x = 1; x < W - 1; x++) {
            const ox = x - cx;
            const dx = Math.abs(ox);
            if (dx > hw) continue;
            if (ny > 0.74 && dx < 0.9) continue;
            // Bright leading edge toward the token (right side), fading/dithered trailing edge (left side)
            const leadEdge = ox > hw - 1.4;
            const edge = dx > hw - 1.2;
            if (leadEdge) {
              set(x, y, 5);
            } else if (edge && y % 2 === 0) {
              set(x, y, 4);
            } else if (k.dith(x, y) < 0.56 && (ox > -hw * 0.6 || y % 2 === 0)) {
              set(x, y, ny < 0.35 ? 4 : 3);
            }
          }
        }
      },
      true,
    );
  }

  function hasteLineSprite(len, bright) {
    len = clampPx(len, 5, 16);
    const W = len + 2,
      H = 3;
    return k.sprite(
      `b67:haste-line:${len}:${bright ? 1 : 0}`,
      W,
      H,
      HASTE,
      set => {
        for (let x = 1; x <= len; x++) {
          const u = (x - 1) / Math.max(1, len - 1); // 0 tail -> 1 leading tip
          const col = u > 0.72 ? 5 : u > 0.32 ? (bright ? 4 : 3) : 2;
          set(x, 1, col);
        }
      },
      true,
    );
  }

  // Haste: faint gold speed lines streaming behind the token and a short afterimage flicker every second.
  FX.lasting('haste', {
    linger(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const lLong = hasteLineSprite(9, true);
      const lMed = hasteLineSprite(7, false);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        // Short afterimage flicker once every 1000 ms (visible for ~280 ms, stepping back as it fades)
        const flick = ((raw + ti * 260) % 1000) / 1000;
        if (flick < 0.28) {
          const q = flick / 0.28;
          const spanKey = clampPx(span * 2, 2, 6);
          const ghost = hasteAfterimageSprite(spanKey);
          const ox = -(6 + q * 4) * span;
          const ga = (q < 0.5 ? 0.5 : 0.25) * s.linger;
          k.blit(ghost, B.x + ox - ghost.width / 2, F.y - ghost.height + 1, ga);
        }
        // Faint gold speed lines streaming behind the token
        for (let i = 0; i < 4; i++) {
          const cyc = (raw / (680 + i * 95) + ti * 0.23 + i * 0.31) % 1;
          const lx = B.x - (5.5 + cyc * 11) * span;
          const ly = F.y - (4 + i * 4.8) * span;
          const fade = cyc < 0.2 ? cyc / 0.2 : cyc > 0.72 ? (1 - cyc) / 0.28 : 1;
          blitCentered(i % 2 === 0 ? lLong : lMed, lx, ly, 0.5 * fade * s.linger);
        }
      }
    },
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const lShort = hasteLineSprite(6, true);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        for (let i = 0; i < 2; i++) {
          const cyc = (raw / (740 + i * 140) + ti * 0.4 + i * 0.52) % 1;
          const lx = B.x - (6.5 + cyc * 8) * span;
          const ly = F.y - (7.5 + i * 8.5) * span;
          const fade = cyc < 0.2 ? cyc / 0.2 : cyc > 0.7 ? (1 - cyc) / 0.3 : 1;
          blitCentered(lShort, lx, ly, 0.5 * fade * s.linger);
        }
      }
    },
  });

  // ---------------------------------------------------------------- 9 & 10. invisibility & greaterinvis

  function invisOutlineSprite(pal, tag, rx, ry, phase, brighter) {
    rx = clampPx(rx, 6, 38);
    ry = clampPx(ry, 9, 52);
    const W = rx * 2 + 8,
      H = ry * 2 + 8;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    const dashes = 10;
    const spin = (phase / 6) * 2;
    return k.sprite(
      `b67:invis:${tag}:${rx}:${ry}:${phase}:${brighter ? 1 : 0}`,
      W,
      H,
      pal,
      set => {
        for (let y = 1; y < H - 1; y++) {
          for (let x = 1; x < W - 1; x++) {
            const ox = x - cx,
              oy = y - cy;
            const ny = oy / ry;
            const headPinch = ny < -0.35 ? 1 - (-ny - 0.35) * 0.2 : 1;
            const dr = ellipseDist(ox, oy, rx * headPinch, ry);
            if (dr > (brighter ? 0.88 : 0.76)) continue;
            const a = ((Math.atan2(ny, ox / (rx * headPinch)) + k.tau) % k.tau) / k.tau;
            const seg = (a * dashes + spin) % 1;
            const dashFrac = brighter ? 0.58 : 0.48;
            if (seg > dashFrac) continue;
            const tip = seg < 0.16 || seg > dashFrac - 0.16;
            const col = brighter ? (tip ? 5 : 4) : tip ? 4 : 3;
            set(x, y, col);
          }
        }
      },
      true,
    );
  }

  // Invisibility: faint shimmering broken pale blue-white dashed outline around the token.
  FX.lasting('invisibility', {
    linger: noop,
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const phase = Math.floor((raw / 360) % 6);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const rx = Math.round(9.2 * span);
        const ry = Math.round(12.5 * span);
        const img = invisOutlineSprite(INVIS, 'inv', rx, ry, (phase + ti) % 6, false);
        blitCentered(img, B.x, F.y - 11.5 * span, 0.5 * s.linger);
      }
    },
  });

  // Greater Invisibility: brighter shimmering broken pale blue-white dashed outline around the token, sparkling now and then.
  FX.lasting('greaterinvis', {
    linger: noop,
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const phase = Math.floor((raw / 300) % 6);
      const spBig = sparkleSprite(GINVIS, 'ginv', true);
      const spSmall = sparkleSprite(GINVIS, 'ginv', false);
      const seed = s.event.seed || 13;
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const rx = Math.round(9.5 * span);
        const ry = Math.round(12.8 * span);
        const cy = F.y - 11.5 * span;
        const img = invisOutlineSprite(GINVIS, 'ginv', rx, ry, (phase + ti) % 6, true);
        blitCentered(img, B.x, cy, 0.75 * s.linger);
        // Calm occasional sparkles along the dashed rim
        for (let i = 0; i < 3; i++) {
          const period = 2400 + i * 370;
          const cyc = (raw / period + k.hash(i, seed + ti * 7, 2)) % 1;
          if (cyc > 0.36) continue;
          const q = cyc / 0.36;
          const slot = Math.floor(raw / period + k.hash(i, seed + ti * 7, 2));
          const ang = k.hash(i, slot, seed + ti) * k.tau;
          const sx = B.x + Math.cos(ang) * rx;
          const sy = cy + Math.sin(ang) * ry;
          const mid = q > 0.25 && q < 0.72;
          const sa = (mid ? 0.75 : 0.5) * s.linger;
          blitCentered(mid && i === 0 ? spBig : spSmall, sx, sy, sa);
        }
      }
    },
  });

  // ---------------------------------------------------------------- 11. fly

  function flyShadowSprite(rx, ry) {
    rx = clampPx(rx, 5, 34);
    ry = clampPx(ry, 3, 18);
    const W = rx * 2 + 6,
      H = ry * 2 + 6;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    return k.sprite(
      `b67:fly-shadow:${rx}:${ry}`,
      W,
      H,
      SHADOW,
      set => {
        for (let y = 1; y < H - 1; y++) {
          for (let x = 1; x < W - 1; x++) {
            const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
            if (d >= 1.05) continue;
            if (d >= 0.72 && d <= 1.0) {
              set(x, y, k.dith(x, y) < 0.45 ? 4 : 1);
            } else if (d < 0.72 && k.dith(x, y) < 0.65) {
              set(x, y, d < 0.4 ? 0 : 2);
            }
          }
        }
      },
      false,
    );
  }

  function flyWingsSprite(spanKey, flapFrame) {
    // flapFrame: 0 high sweep, 1 mid-up, 2 level glide, 3 downstroke
    const sc = spanKey / 2;
    const W = clampPx(36 * sc, 30, 90);
    const H = clampPx(24 * sc, 20, 60);
    const cx = (W - 1) / 2;
    const cy = Math.round(H * 0.58);
    const lift = [0.68, 0.34, 0.04, -0.26][flapFrame] || 0;
    const spread = [0.84, 0.96, 1.0, 0.88][flapFrame] || 1;
    const wingLen = W * 0.45 * spread;
    return k.sprite(
      `b67:fly-wings:${spanKey}:${flapFrame}`,
      W,
      H,
      WING,
      set => {
        for (const side of [-1, 1]) {
          for (let y = 1; y < H - 1; y++) {
            for (let x = 1; x < W - 1; x++) {
              const rx = (x - cx) * side;
              if (rx < 2.2 * sc || rx > wingLen) continue;
              const u = (rx - 2.2 * sc) / Math.max(1, wingLen - 2.2 * sc); // 0 shoulder -> 1 wingtip
              // Swept feathered wing profile: rising arch at shoulder, tapering to 3 feather notches
              const arch = -Math.sin(u * Math.PI * 0.78) * (4.4 * sc) - u * lift * (9.5 * sc);
              const topY = cy + arch - 2.2 * sc * (1 - u * 0.35);
              const feathers = Math.sin(u * Math.PI * 3.5) * (1.35 * sc);
              const botY = cy + arch + 6.0 * sc * (1 - u * 0.78) + feathers;
              if (y < topY || y > botY) continue;
              const v = (y - topY) / Math.max(1, botY - topY);
              const leading = v < 0.24;
              const tip = u > 0.78;
              // Crisp white/pale leading edge & feather tips, dithered translucent wing interior
              if (leading || tip) {
                set(x, y, leading && u < 0.72 ? 5 : 4);
              } else if (k.dith(x, y) < 0.74) {
                set(x, y, v < 0.55 ? 4 : 3);
              }
            }
          }
        }
      },
      true,
    );
  }

  // Fly: small translucent wings at the back of the token, slowly flapping, and a soft shadow ring under it.
  FX.lasting('fly', {
    linger(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const flapSeq = [0, 1, 2, 3, 2, 1];
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const step = Math.floor(((raw / 1800 + ti * 0.27) % 1) * flapSeq.length);
        const flapFrame = flapSeq[step];
        const hover = flapFrame === 3 ? -1.4 : flapFrame === 0 ? 0.6 : -0.4;
        const sScale = flapFrame === 3 ? 0.9 : 1;
        const sh = flyShadowSprite(Math.round(8.8 * span * sScale), Math.round(4 * span * sScale));
        blitCentered(sh, F.x, F.y + 1, 0.5 * s.linger);
        const spanKey = clampPx(span * 2, 2, 6);
        const wings = flyWingsSprite(spanKey, flapFrame);
        blitCentered(wings, B.x, F.y - 15 * span + hover, 0.75 * s.linger);
      }
    },
    lingerAir: noop,
  });

  // ---------------------------------------------------------------- 12. barkskin

  function barkPlatesSprite(spanKey) {
    const sc = spanKey / 2;
    const W = clampPx(24 * sc, 20, 60);
    const H = clampPx(24 * sc, 20, 60);
    const cx = (W - 1) / 2;
    const cy = (H - 1) / 2;
    return k.sprite(
      `b67:bark-plates:${spanKey}`,
      W,
      H,
      BARK_MOSS,
      set => {
        // Two sleek curved bark-brown armor plates hugging left & right edges, center open
        for (const side of [-1, 1]) {
          for (let y = 2; y < H - 2; y++) {
            const ny = (y - cy) / (H * 0.42);
            if (Math.abs(ny) > 0.96) continue;
            // Clean segmented gap between shoulder plate and hip plate
            if (Math.abs(ny - 0.08) < 0.09) continue;
            const outerX = cx + side * (W * 0.42 - ny * ny * (2.2 * sc));
            const thick = (ny < 0 ? 2.4 : 2.0) * sc;
            const x0 = Math.round(Math.min(outerX, outerX - side * thick));
            const x1 = Math.round(Math.max(outerX, outerX - side * thick));
            for (let x = x0; x <= x1; x++) {
              if (x < 1 || x >= W - 1) continue;
              const edgeOut = side > 0 ? x1 - x : x - x0;
              let col = 2;
              if (edgeOut === 0 && ny < 0.25) col = 4;
              else if (edgeOut === 0) col = 3;
              else if ((y + (side > 0 ? 0 : 1)) % 4 === 0 && edgeOut === 1) col = 1;
              else col = edgeOut <= 1 ? 3 : 2;
              set(x, y, col);
            }
          }
          // Moss-green tufts perched on the shoulder crown and outer plate edge
          const mx = Math.round(cx + side * (W * 0.36));
          const my = Math.round(cy - H * 0.35);
          set(mx, my, 8);
          set(mx - side, my, 7);
          set(mx, my + 1, 7);
          set(mx + side, my + 1, 6);
          const lx = Math.round(cx + side * (W * 0.4));
          const ly = Math.round(cy + H * 0.18);
          set(lx, ly, 8);
          set(lx, ly + 1, 7);
          set(lx - side, ly + 1, 6);
        }
      },
      true,
    );
  }

  function barkLeafSprite(tilt) {
    return k.sprite(
      `b67:bark-leaf:${tilt}`,
      7,
      7,
      MOSS,
      set => {
        if (tilt === 0) {
          set(2, 3, 3);
          set(3, 2, 4);
          set(3, 3, 5);
          set(4, 3, 4);
          set(4, 4, 3);
        } else {
          set(4, 3, 3);
          set(3, 2, 4);
          set(3, 3, 5);
          set(2, 3, 4);
          set(2, 4, 3);
        }
      },
      true,
    );
  }

  // Barkskin: bark-brown and moss-green plates outlined on the token's edge, still, with a leaf drifting off now and then.
  FX.lasting('barkskin', {
    linger: noop,
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const leaf0 = barkLeafSprite(0);
      const leaf1 = barkLeafSprite(1);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const spanKey = clampPx(span * 2, 2, 6);
        const plates = barkPlatesSprite(spanKey);
        // Plates sit completely still hugging the token's outer edge
        blitCentered(plates, B.x, F.y - 11.5 * span, 0.75 * s.linger);
        // Every ~3.2 s, one small moss-green leaf detaches from a shoulder plate and drifts calmly outward and down
        const period = 3200;
        const cyc = (raw / period + ti * 0.33) % 1;
        if (cyc < 0.46) {
          const q = cyc / 0.46;
          const slot = Math.floor(raw / period + ti * 0.33);
          const side = slot % 2 === 0 ? 1 : -1;
          const lx = B.x + side * (10 + q * 6.5) * span + Math.sin(q * k.tau * 1.4) * 2.2;
          const ly = F.y - 19 * span + q * 15 * span;
          const tilt = Math.sin(q * k.tau * 1.4) >= 0 ? 0 : 1;
          const la = (q < 0.7 ? 0.75 : 0.5) * s.linger;
          blitCentered(tilt ? leaf1 : leaf0, lx, ly, la);
        }
      }
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
