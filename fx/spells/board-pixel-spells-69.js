/* Pixel spells, batch 69: lasting loops only, second pass on heroism, haste, polymorph and beacon-of-hope. */
(function (root) {
  'use strict';
  const FX = root.BoardPixelFX;
  if (!FX) return;
  const k = FX.kit;

  // Palettes: [outline, deep, mid, bright, pale, white]
  const HERO = ['#291504', '#854a0e', '#d68b1e', '#ffca42', '#fff1a8', '#ffffff'];
  const HASTE = ['#291604', '#85500f', '#de9822', '#ffd147', '#fff3ad', '#ffffff'];
  const POLY = ['#18082b', '#4e1f85', '#9248de', '#cf8cff', '#f2d9ff', '#ffffff'];
  const BEACON = ['#291905', '#8a5812', '#e09e24', '#ffd452', '#fff3b8', '#ffffff'];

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

  // Euclidean pixel distance to an ellipse (keeps stroke width uniform at any aspect ratio).
  function ellipseDist(ox, oy, rx, ry) {
    const dx = ox / rx,
      dy = oy / ry;
    const d = Math.hypot(dx, dy);
    if (d < 1e-4) return Math.min(rx, ry);
    const grad = Math.hypot(dx / rx, dy / ry);
    return Math.abs(d - 1) / grad;
  }

  // Euclidean distance from point (px, py) to segment (ax, ay)-(bx, by).
  function segDist(px, py, ax, ay, bx, by) {
    const vx = bx - ax,
      vy = by - ay;
    const len2 = vx * vx + vy * vy || 1;
    const t = k.clamp(((px - ax) * vx + (py - ay) * vy) / len2);
    return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
  }

  // ---------------------------------------------------------------- 1. heroism

  function heroShieldSprite(gleam) {
    // 9x10 gold heater shield with crisp bevelled rim and centred white star (11x12 with dark outline).
    const ART = [
      '444444444',
      '422252223',
      '422353223',
      '425555523',
      '422353223',
      '322252223',
      '.3222223.',
      '..32223..',
      '...333...',
      '....4....',
    ];
    return k.sprite(
      `b69:hero-shield:${gleam ? 1 : 0}`,
      11,
      12,
      HERO,
      set => {
        for (let y = 0; y < ART.length; y++) {
          const row = ART[y];
          for (let x = 0; x < row.length; x++) {
            const ch = row[x];
            if (ch === '.') continue;
            let col = Number(ch);
            if (gleam) {
              if (y === 0 && x >= 1 && x <= 3) col = 5;
              else if ((y === 2 || y === 4) && (x === 3 || x === 5)) col = 4;
              else if (y === 8 && x === 4) col = 4;
            }
            set(x + 1, y + 1, col);
          }
        }
      },
      true,
    );
  }

  function heroFootRingSprite(rx, ry, phase) {
    rx = clampPx(rx, 8, 44);
    ry = clampPx(ry, 4, 24);
    const W = rx * 2 + 8,
      H = ry * 2 + 8;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    const glintA = (phase / 8) * k.tau;
    return k.sprite(
      `b69:hero-ring:${rx}:${ry}:${phase}`,
      W,
      H,
      HERO,
      set => {
        for (let y = 1; y < H - 1; y++) {
          for (let x = 1; x < W - 1; x++) {
            const ox = x - cx,
              oy = y - cy;
            const dr = ellipseDist(ox, oy, rx, ry);
            if (dr > 0.92) continue;
            const a = Math.atan2(oy / ry, ox / rx);
            const da = Math.abs(Math.atan2(Math.sin(a - glintA), Math.cos(a - glintA)));
            let col = oy > 0 ? 4 : 3;
            if (da < 0.45) col = 5;
            else if (da < 1.0) col = 4;
            set(x, y, col);
          }
        }
      },
      true,
    );
  }

  // Heroism: a gold heater-shield crest with a white star floating above the head and bobbing gently, plus a thin warm-gold ring at the feet.
  FX.lasting('heroism', {
    linger(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const phase = Math.floor(((raw / 3200) % 1) * 8);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F } = tokenGeom(list[ti]);
        const rx = Math.round(11.5 * span);
        const ry = Math.round(5.8 * span);
        const ring = heroFootRingSprite(rx, ry, (phase + ti * 2) % 8);
        blitCentered(ring, F.x, F.y, 0.8 * s.linger);
      }
    },
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const shHi = heroShieldSprite(true);
      const shLo = heroShieldSprite(false);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const bob = Math.sin((raw / 2200) * k.tau + ti * 1.2) * 1.4;
        const gleam = Math.floor((raw / 1400 + ti) % 2) === 0;
        blitCentered(gleam ? shHi : shLo, B.x, F.y - 27 * span + bob, 0.8 * s.linger);
      }
    },
  });

  // ---------------------------------------------------------------- 2. haste

  function hasteChevronSprite(dirIdx) {
    // 7-8 px outlined bright-gold chevron pointing along quantized heading dirIdx (0..15).
    const S = 15;
    const c = (S - 1) / 2;
    const ang = (dirIdx / 16) * k.tau;
    const fx = Math.cos(ang),
      fy = Math.sin(ang);
    const nx = -fy,
      ny = fx;
    const ax = c + fx * 3.0,
      ay = c + fy * 3.0;
    const lx = c - fx * 2.4 + nx * 3.4,
      ly = c - fy * 2.4 + ny * 3.4;
    const rx = c - fx * 2.4 - nx * 3.4,
      ry = c - fy * 2.4 - ny * 3.4;
    return k.sprite(
      `b69:haste-chev:${dirIdx}`,
      S,
      S,
      HASTE,
      set => {
        for (let y = 1; y < S - 1; y++) {
          for (let x = 1; x < S - 1; x++) {
            const d = Math.min(segDist(x, y, ax, ay, lx, ly), segDist(x, y, ax, ay, rx, ry));
            if (d > 0.92) continue;
            const proj = (x - c) * fx + (y - c) * fy;
            const col = proj > 1.2 ? 5 : proj > -0.35 || d < 0.45 ? 4 : 3;
            set(x, y, col);
          }
        }
      },
      true,
    );
  }

  function hasteStreakSprite(len) {
    // Short 2 px-thick gold speed streak tapering at the tail, with crisp dark outline.
    len = clampPx(len, 6, 14);
    const W = len + 2,
      H = 4;
    return k.sprite(
      `b69:haste-streak:${len}`,
      W,
      H,
      HASTE,
      set => {
        for (let x = 1; x <= len; x++) {
          const u = (x - 1) / Math.max(1, len - 1); // 0 tail -> 1 leading tip
          const topCol = u > 0.72 ? 5 : u > 0.3 ? 4 : 3;
          set(x, 1, topCol);
          if (x > 1 && x < len) {
            const botCol = u > 0.65 ? 4 : u > 0.25 ? 3 : 2;
            set(x, 2, botCol);
          }
        }
      },
      true,
    );
  }

  function drawHasteChevrons(s, front) {
    if (s.linger <= 0) return;
    const list = buffTargets(s);
    if (!list.length) return;
    const raw = Math.max(0, s.c.raw || 0);
    const alpha = 0.8 * s.linger;
    for (let ti = 0; ti < list.length; ti++) {
      const { span, F } = tokenGeom(list[ti]);
      const rx = 13.8 * span;
      const ry = 7.0 * span;
      const baseA = (raw / 760) * k.tau + ti * 1.1;
      for (let i = 0; i < 3; i++) {
        const a = baseA + (i * k.tau) / 3;
        const isFront = Math.sin(a) >= 0;
        if (isFront !== front) continue;
        const cx = F.x + Math.cos(a) * rx;
        const cy = F.y + 0.5 + Math.sin(a) * ry;
        const tx = -Math.sin(a) * rx;
        const ty = Math.cos(a) * ry;
        const ang = Math.atan2(ty, tx);
        const dirIdx = ((Math.round((ang / k.tau) * 16) % 16) + 16) % 16;
        blitCentered(hasteChevronSprite(dirIdx), cx, cy, alpha);
      }
    }
  }

  // Haste: three outlined bright-gold chevrons orbiting fast at the feet, with two short 2 px gold speed streaks trailing behind the token.
  FX.lasting('haste', {
    linger(s) {
      drawHasteChevrons(s, false);
    },
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      drawHasteChevrons(s, true);
      const streakA = hasteStreakSprite(10);
      const streakB = hasteStreakSprite(8);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        for (let i = 0; i < 2; i++) {
          const cyc = (raw / (540 + i * 110) + ti * 0.27 + i * 0.5) % 1;
          const sx = B.x - (11.5 + cyc * 4.5) * span;
          const sy = F.y - (16 - i * 6.5) * span;
          const sa = (cyc > 0.8 ? 0.5 : 0.8) * s.linger;
          blitCentered(i === 0 ? streakA : streakB, sx, sy, sa);
        }
      }
    },
  });

  // ---------------------------------------------------------------- 3. polymorph

  function polySwirlSprite(rx, ry, rotIdx) {
    // 2 px thick violet swirl ring with two slow-turning spiral crests and dark outline.
    rx = clampPx(rx, 9, 48);
    ry = clampPx(ry, 5, 26);
    const W = rx * 2 + 12,
      H = ry * 2 + 12;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    const spin = (rotIdx / 12) * k.tau;
    return k.sprite(
      `b69:poly-swirl:${rx}:${ry}:${rotIdx}`,
      W,
      H,
      POLY,
      set => {
        for (let y = 1; y < H - 1; y++) {
          for (let x = 1; x < W - 1; x++) {
            const ox = x - cx,
              oy = y - cy;
            const dr = ellipseDist(ox, oy, rx, ry);
            if (dr > 1.15) continue;
            const a = Math.atan2(oy / ry, ox / rx);
            const wave = Math.cos(2 * (a - spin));
            let col = wave > 0.55 ? 5 : wave > -0.15 ? 4 : 3;
            if (dr > 0.72 && col > 3) col -= 1;
            set(x, y, col);
          }
        }
        // Two subtle swirling outer wisps peeling off the turning ring crests
        for (let arm = 0; arm < 2; arm++) {
          const a0 = spin + arm * Math.PI;
          for (let i = 0; i <= 10; i++) {
            const u = i / 10;
            const a = a0 - u * 0.7;
            const rr = 1.0 + u * 0.16;
            const px = Math.round(cx + Math.cos(a) * rx * rr);
            const py = Math.round(cy + Math.sin(a) * ry * rr);
            const col = u < 0.35 ? 5 : u < 0.75 ? 4 : 3;
            set(px, py, col);
            if (u < 0.65) set(px, py - 1, u < 0.3 ? 5 : 4);
          }
        }
      },
      true,
    );
  }

  function polyPawSprite(gleam) {
    // 11x9 crisp violet paw-print glyph (4 toe pads + notched palm pad; 13x11 with dark outline).
    const ART = [
      '...45.54...',
      '...34.43...',
      '45.......54',
      '34..454..43',
      '...45554...',
      '..4555554..',
      '..3455543..',
      '..343.343..',
      '...3...3...',
    ];
    return k.sprite(
      `b69:poly-paw:${gleam ? 1 : 0}`,
      13,
      11,
      POLY,
      set => {
        for (let y = 0; y < ART.length; y++) {
          const row = ART[y];
          for (let x = 0; x < row.length; x++) {
            const ch = row[x];
            if (ch === '.') continue;
            let col = Number(ch);
            if (gleam && y <= 2 && col === 4) col = 5;
            set(x + 1, y + 1, col);
          }
        }
      },
      true,
    );
  }

  // Polymorph: a clear 2 px violet swirl ring slowly turning around the feet and a small violet paw-print glyph above the head.
  FX.lasting('polymorph', {
    linger(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const rotIdx = Math.floor(((raw / 4800) % 1) * 12);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F } = tokenGeom(list[ti]);
        const rx = Math.round(13.5 * span);
        const ry = Math.round(6.8 * span);
        const ring = polySwirlSprite(rx, ry, (rotIdx + ti * 4) % 12);
        blitCentered(ring, F.x, F.y, 0.8 * s.linger);
      }
    },
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const pawHi = polyPawSprite(true);
      const pawLo = polyPawSprite(false);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const bob = Math.sin((raw / 2600) * k.tau + ti * 1.1) * 1.2;
        const gleam = Math.floor((raw / 1600 + ti) % 2) === 0;
        blitCentered(gleam ? pawHi : pawLo, B.x, F.y - 28 * span + bob, 0.8 * s.linger);
      }
    },
  });

  // ---------------------------------------------------------------- 4. beacon-of-hope

  function beaconGlowSprite(pulse) {
    // Soft dithered warm-gold glow sitting just underneath the floating flame.
    const W = 17,
      H = 9;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    const rx = pulse ? 7.6 : 6.8;
    const ry = pulse ? 3.8 : 3.2;
    return k.sprite(
      `b69:beacon-glow:${pulse ? 1 : 0}`,
      W,
      H,
      BEACON,
      set => {
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
            if (d >= 1) continue;
            if (d < 0.46 && k.dith(x, y) < 0.85) set(x, y, 5);
            else if (d < 0.78 && k.dith(x, y) < 0.78) set(x, y, 4);
            else if (k.dith(x, y) < (1 - d) * 1.6) set(x, y, 3);
          }
        }
      },
      false,
    );
  }

  function beaconFlameSprite(frame) {
    // 9x10 white-gold flickering flame with curved dancing tongue and golden outer edge (11x12 with outline).
    const FRAMES = [
      [
        '.....34..',
        '....34...',
        '...344...',
        '.3.3453..',
        '.344553..',
        '..345543.',
        '..345553.',
        '..345543.',
        '...3443..',
        '....33...',
      ],
      [
        '....43...',
        '...344...',
        '...3453..',
        '..34553..',
        '..345543.',
        '.3455543.',
        '..345543.',
        '..345543.',
        '...3443..',
        '....33...',
      ],
      [
        '..43.....',
        '...43....',
        '...443...',
        '..3543.3.',
        '..355443.',
        '.345543..',
        '.355543..',
        '.345543..',
        '..3443...',
        '...33....',
      ],
      [
        '....3....',
        '...343...',
        '...454...',
        '..34543..',
        '.3455543.',
        '.3455543.',
        '..345543.',
        '..34543..',
        '...343...',
        '....3....',
      ],
    ];
    const art = FRAMES[frame % 4];
    return k.sprite(
      `b69:beacon-flame:${frame % 4}`,
      11,
      12,
      BEACON,
      set => {
        for (let y = 0; y < art.length; y++) {
          const row = art[y];
          for (let x = 0; x < row.length; x++) {
            if (row[x] !== '.') set(x + 1, y + 1, Number(row[x]));
          }
        }
      },
      true,
    );
  }

  // Beacon of Hope: a white-gold flame floating above each target's head, flickering softly with a faint warm-gold glow underneath.
  FX.lasting('beacon-of-hope', {
    linger: noop,
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const tick = Math.floor(raw / 220);
      const pulse = Math.floor((raw / 1300) % 2);
      const glowA = beaconGlowSprite(false);
      const glowB = beaconGlowSprite(true);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const hover = Math.sin((raw / 2500) * k.tau + ti * 1.3) * 1.2;
        const fy = F.y - 28.5 * span + hover;
        const glow = (pulse + ti) % 2 ? glowB : glowA;
        blitCentered(glow, B.x, fy + 5.5, 0.5 * s.linger);
        const flame = beaconFlameSprite((tick + ti) % 4);
        blitCentered(flame, B.x, fy, 0.8 * s.linger);
      }
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
