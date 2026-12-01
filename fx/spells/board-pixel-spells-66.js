/* Pixel spells, batch 66: lasting loops only (kind:buff, class-feature auras, gust-of-wind, watery-sphere, bigbys-hand, whirlwind). */
(function (root) {
  'use strict';
  const FX = root.BoardPixelFX;
  if (!FX) return;
  const k = FX.kit;

  // Palettes: [outline, deep, mid, bright, pale, white]
  const GOLD = ['#281906', '#7c5314', '#c98e28', '#f5c756', '#fff0b2', '#ffffff'];
  const SILVER = ['#181d2b', '#4d5870', '#8fa0ba', '#cedaed', '#f0f5ff', '#ffffff'];
  const WARDING = ['#0d1c0c', '#235221', '#469134', '#86d658', '#d4f79c', '#f7ffe0'];
  const COURAGE = ['#2b1006', '#8a320e', '#d96318', '#ffa133', '#ffe082', '#fff9d6'];
  const SPORE = ['#141a13', '#324231', '#5a7355', '#8fa883', '#c8dbb9', '#eaf2df'];
  const WIND = ['#1a2533', '#49637a', '#85a8c2', '#c4dff0', '#ebf7ff', '#ffffff'];
  const WATER = ['#0b1e38', '#1b508a', '#3588c9', '#7ac7f5', '#ccf0ff', '#ffffff'];
  const BIGBY = ['#140d33', '#3b2e8c', '#6a5ee0', '#a9a6ff', '#e0e4ff', '#ffffff'];
  const WHIRL = ['#181c24', '#464f5e', '#7c8899', '#b8c4d4', '#e8eef5', '#ffffff'];
  const DEBRIS = ['#1e1812', '#5c4b3a', '#9c866d', '#d4c3a8', '#efe6d5', '#ffffff'];

  const clampPx = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));
  const normAngleIdx = (ang, steps) => {
    const a = ((ang % k.tau) + k.tau) % k.tau;
    return Math.round((a / k.tau) * steps) % steps;
  };
  const ramp6 = r => [
    r[0] || '#120d24',
    r[1] || r[0] || '#3b2a7a',
    r[2] || r[1] || '#765ace',
    r[3] || r[2] || '#c6b5fa',
    r[4] || r[3] || '#f4eaff',
    r[5] || k.WHITE,
  ];
  const rampTag = r => `${r[0]}:${r[3]}:${r[4]}`;

  function blitCentered(img, x, y, alpha) {
    if (alpha <= 0) return;
    k.blit(img, x - img.width / 2, y - img.height / 2, alpha);
  }

  function areaRadiusPx(s, defaultFeet, maxPx = 220) {
    const feet = s.area?.feet || defaultFeet;
    const gridFeet = s.grid?.feet || 5;
    return clampPx((feet / gridFeet) * k.PX, 12, maxPx);
  }

  function areaCenter(s) {
    if (!s.area) return null;
    if (s.area.kind === 'cube' || s.area.kind === 'line' || s.area.kind === 'wall') {
      const pts = k.outline(s.area, s.grid);
      if (pts && pts.length >= 4) {
        let sx = 0,
          sy = 0;
        for (const p of pts) {
          sx += p[0];
          sy += p[1];
        }
        return { x: sx / pts.length, y: sy / pts.length };
      }
    }
    return { x: s.area.x, y: s.area.y };
  }

  // ---------------------------------------------------------------- shared aura & sparkle sprites

  // Soft dithered floor halo at a creature's feet (for paladin auras).
  function footGlowSprite(pal, rx, ry, frame) {
    rx = clampPx(rx, 6, 48);
    ry = clampPx(ry, 4, 32);
    const W = rx * 2 + 6,
      H = ry * 2 + 6;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    return k.sprite(
      `b66:glow:${rampTag(pal)}:${rx}:${ry}:${frame}`,
      W,
      H,
      pal,
      set => {
        const pulse = frame === 1 ? 1.06 : 1;
        for (let y = 1; y < H - 1; y++)
          for (let x = 1; x < W - 1; x++) {
            const d = Math.hypot((x - cx) / (rx * pulse), (y - cy) / (ry * pulse));
            if (d >= 1) continue;
            if (d < 0.36) set(x, y, k.dith(x, y) < 0.72 ? 5 : 4);
            else if (d < 0.68 && k.dith(x, y) < 0.65) set(x, y, 4);
            else if (k.dith(x, y) < (1 - d) * 1.15) set(x, y, 3);
          }
      },
      false,
    );
  }

  // Thin circular aura floor ring (2 px pale stroke with dark outline + subtle inner dithered trim).
  function auraRingSprite(pal, R, innerTrim) {
    R = clampPx(R, 12, 220);
    const W = R * 2 + 8;
    const c = (W - 1) / 2;
    return k.sprite(
      `b66:aring:${rampTag(pal)}:${R}:${innerTrim ? 1 : 0}`,
      W,
      W,
      pal,
      set => {
        for (let y = 1; y < W - 1; y++)
          for (let x = 1; x < W - 1; x++) {
            const d = Math.hypot(x - c, y - c);
            if (Math.abs(d - R) <= 0.95) {
              set(x, y, d < R ? 4 : 3);
            } else if (innerTrim && Math.abs(d - (R - 3)) <= 0.65 && k.dith(x, y) < 0.45) {
              set(x, y, 3);
            }
          }
      },
      true,
    );
  }

  // Tiny 5x5 / 3x3 outlined sparkle sprite (bright/white step over dark outline).
  function sparkleSprite(pal, big, bright) {
    const S = big ? 7 : 5;
    const c = (S - 1) / 2;
    return k.sprite(
      `b66:sp:${rampTag(pal)}:${big ? 1 : 0}:${bright ? 1 : 0}`,
      S,
      S,
      pal,
      set => {
        set(c, c, bright ? 5 : 4);
        if (big) {
          set(c - 1, c, 4);
          set(c + 1, c, 4);
          set(c, c - 1, 4);
          set(c, c + 1, 4);
          if (bright) {
            set(c - 2, c, 3);
            set(c + 2, c, 3);
            set(c, c - 2, 3);
            set(c, c + 2, 3);
          }
        } else if (bright) {
          set(c - 1, c, 3);
          set(c + 1, c, 3);
          set(c, c - 1, 3);
          set(c, c + 1, 3);
        }
      },
      true,
    );
  }

  // ---------------------------------------------------------------- 1. kind:buff

  function buffTargets(s) {
    if (s.targets && s.targets.length) return s.targets;
    if (s.pose?.base) {
      const b = s.pose.base;
      const span = b.span || 1;
      return [{ x: b.x, y: b.y - 0.62 * span, baseX: b.x, baseY: b.y, span }];
    }
    return [];
  }

  function buffRingSprite(pal, rx, ry, phase) {
    rx = clampPx(rx, 8, 64);
    ry = clampPx(ry, 5, 40);
    const W = rx * 2 + 8,
      H = ry * 2 + 8;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    const grow = phase === 1 ? 0.8 : phase === 2 ? 0.4 : 0;
    const ax = rx + grow,
      ay = ry + grow * 0.55;
    return k.sprite(
      `b66:buffring:${rampTag(pal)}:${rx}:${ry}:${phase}`,
      W,
      H,
      pal,
      set => {
        for (let y = 1; y < H - 1; y++)
          for (let x = 1; x < W - 1; x++) {
            const dx = (x - cx) / ax,
              dy = (y - cy) / ay;
            const d = Math.hypot(dx, dy);
            // ~2 px stroke in art pixels using local radius scale
            const dr = Math.abs(d - 1) * Math.min(ax, ay);
            if (dr <= 1.05) {
              const topLit = dy < -0.15;
              const col = phase === 1 && topLit ? 5 : dr < 0.55 ? 4 : 3;
              set(x, y, col);
            }
          }
      },
      true,
    );
  }

  // kind:buff: thin pale pulsing foot ring around each affected creature plus 3 small sparkles slowly rising around the figure.
  FX.lasting('kind:buff', {
    linger(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const pal = ramp6(s.ramp);
      const raw = Math.max(0, s.c.raw || 0);
      const phase = Math.floor(((raw / 2600) % 1) * 4);
      const alpha = (phase === 1 ? 0.75 : 0.5) * s.linger;
      for (const trg of list) {
        const span = trg.span || 1;
        const F = k.P({ x: trg.baseX ?? trg.x, y: trg.baseY ?? trg.y });
        const rx = Math.round(10.5 * span);
        const ry = Math.round(rx * 0.56);
        const img = buffRingSprite(pal, rx, ry, phase);
        blitCentered(img, F.x, F.y, alpha);
      }
    },
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const pal = ramp6(s.ramp);
      const raw = Math.max(0, s.c.raw || 0);
      const seed = s.event.seed || 7;
      const spBig = sparkleSprite(pal, true, true);
      const spSmall = sparkleSprite(pal, false, true);
      const spDim = sparkleSprite(pal, false, false);
      for (let ti = 0; ti < list.length; ti++) {
        const trg = list[ti];
        const span = trg.span || 1;
        const F = k.P({ x: trg.baseX ?? trg.x, y: trg.baseY ?? trg.y });
        // 3 small sparkles drifting up around the left/right edges of the figure, never hiding the center.
        for (let i = 0; i < 3; i++) {
          const cyc = (raw / (2400 + i * 320) + k.hash(i, seed + ti * 5, 1)) % 1;
          const side = i === 0 ? -1 : i === 1 ? 1 : k.hash(ti, seed, 2) > 0.5 ? -0.78 : 0.78;
          const spread = (8.5 + (i % 2) * 2.2) * span;
          const sx = F.x + side * spread + Math.sin(cyc * k.tau + i * 2.1) * 1.5;
          const sy = F.y - 2 - cyc * (18 * span);
          const fade = cyc < 0.16 ? cyc / 0.16 : cyc > 0.78 ? (1 - cyc) / 0.22 : 1;
          const a = fade * 0.75 * s.linger;
          const img = cyc < 0.45 && i === 0 ? spBig : cyc < 0.65 ? spSmall : spDim;
          blitCentered(img, sx, sy, a);
        }
      }
    },
  });

  // ---------------------------------------------------------------- 2. aura-of-protection

  // aura-of-protection: faint gold floor ring at the aura radius with a slow moving shimmer and a soft gold glow at the paladin's feet.
  FX.lasting('aura-of-protection', {
    linger(s) {
      if (s.linger <= 0) return;
      const a = s.area || s.pose?.base;
      if (!a) return;
      const C = k.P(a);
      const R = areaRadiusPx(s, 10);
      const raw = Math.max(0, s.c.raw || 0);
      const ring = auraRingSprite(GOLD, R, true);
      blitCentered(ring, C.x, C.y, 0.5 * s.linger);

      // Soft gold glow at the paladin's feet.
      const base = s.pose?.base || a;
      const F = k.P(base);
      const span = base.span || 1;
      const glowFrame = Math.floor((raw / 1400) % 2);
      const glow = footGlowSprite(GOLD, 11 * span, 7 * span, glowFrame);
      blitCentered(glow, F.x, F.y, 0.5 * s.linger);

      // Two opposite gentle shimmer glints gliding round the ring.
      const head = (raw / 4400) * k.tau;
      const pipHi = sparkleSprite(GOLD, true, true);
      const pipMid = sparkleSprite(GOLD, false, true);
      const pipTail = sparkleSprite(GOLD, false, false);
      for (let arm = 0; arm < 2; arm++) {
        const baseA = head + arm * Math.PI;
        for (let j = 0; j < 4; j++) {
          const ang = baseA - j * (0.14 * (32 / Math.max(24, R)));
          const px = C.x + Math.cos(ang) * R;
          const py = C.y + Math.sin(ang) * R;
          const img = j === 0 ? pipHi : j === 1 ? pipMid : pipTail;
          const al = (j < 2 ? 0.75 : 0.5) * s.linger;
          blitCentered(img, px, py, al);
        }
      }
    },
  });

  // ---------------------------------------------------------------- 3. aura-of-devotion

  // Tiny 9x9 outlined silver-white sun glyph for Aura of Devotion.
  function sunGlyphSprite(bright) {
    return k.sprite(
      `b66:sun:${bright ? 1 : 0}`,
      11,
      11,
      SILVER,
      set => {
        const c = 5;
        // 3x3 core
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) set(c + dx, c + dy, dx === 0 && dy === 0 ? 5 : bright ? 4 : 3);
        // Cardinal rays (2 px)
        set(c, c - 2, 4);
        set(c, c - 3, bright ? 5 : 4);
        set(c, c + 2, 4);
        set(c, c + 3, bright ? 5 : 4);
        set(c - 2, c, 4);
        set(c - 3, c, bright ? 5 : 4);
        set(c + 2, c, 4);
        set(c + 3, c, bright ? 5 : 4);
        // Diagonal rays (1 px)
        const dCol = bright ? 4 : 3;
        set(c - 2, c - 2, dCol);
        set(c + 2, c - 2, dCol);
        set(c - 2, c + 2, dCol);
        set(c + 2, c + 2, dCol);
      },
      true,
    );
  }

  // aura-of-devotion: pale silver-white floor ring with small slowly orbiting sun glyphs and a soft silver foot glow.
  FX.lasting('aura-of-devotion', {
    linger(s) {
      if (s.linger <= 0) return;
      const a = s.area || s.pose?.base;
      if (!a) return;
      const C = k.P(a);
      const R = areaRadiusPx(s, 10);
      const raw = Math.max(0, s.c.raw || 0);
      const ring = auraRingSprite(SILVER, R, true);
      blitCentered(ring, C.x, C.y, 0.5 * s.linger);

      // Soft silver-white glow at the paladin's feet.
      const base = s.pose?.base || a;
      const F = k.P(base);
      const span = base.span || 1;
      const glowFrame = Math.floor((raw / 1600) % 2);
      const glow = footGlowSprite(SILVER, 11 * span, 7 * span, glowFrame);
      blitCentered(glow, F.x, F.y, 0.5 * s.linger);

      // Small sun glyphs spaced evenly around the ring, gently gleaming in turn.
      const count = Math.max(4, Math.min(8, Math.round(R / 8)));
      const spin = (raw / 14000) * k.tau;
      const sunHi = sunGlyphSprite(true);
      const sunLo = sunGlyphSprite(false);
      const activeIdx = Math.floor((raw / 900) % count);
      for (let i = 0; i < count; i++) {
        const ang = spin + (i / count) * k.tau;
        const px = C.x + Math.cos(ang) * R;
        const py = C.y + Math.sin(ang) * R;
        const bright = i === activeIdx || (i + Math.floor(count / 2)) % count === activeIdx;
        blitCentered(bright ? sunHi : sunLo, px, py, (bright ? 0.75 : 0.5) * s.linger);
      }
    },
  });

  // ---------------------------------------------------------------- 4. aura-of-warding

  // Crisp outlined pixel leaf sprite pre-rotated across 8 headings (45 deg steps).
  function leafSprite(dirIdx, variant) {
    dirIdx = ((dirIdx % 8) + 8) % 8;
    const S = 11,
      c = 5;
    const ang = (dirIdx / 8) * k.tau;
    const ca = Math.cos(ang),
      sa = Math.sin(ang);
    return k.sprite(
      `b66:leaf:${dirIdx}:${variant}`,
      S,
      S,
      WARDING,
      set => {
        for (let y = 1; y < S - 1; y++)
          for (let x = 1; x < S - 1; x++) {
            const dx = x - c,
              dy = y - c;
            // Transform into leaf local coords: u along leaf length (-3.8..3.8), v across width (-2.4..2.4)
            const u = dx * ca + dy * sa;
            const v = -dx * sa + dy * ca;
            // Teardrop leaf shape: slightly broader near base, tapered toward tip
            const normU = u / 3.7;
            const taper = normU > 0 ? 1 - normU * 0.35 : 1 + normU * 0.15;
            const halfW = 2.45 * Math.max(0, 1 - normU * normU) * taper;
            if (Math.abs(u) <= 3.6 && Math.abs(v) <= halfW) {
              const col = Math.abs(v) < 0.55 && u > -2.4 ? (variant ? 5 : 4) : v < 0 ? 4 : 3;
              set(x, y, col);
            }
          }
      },
      true,
    );
  }

  // aura-of-warding: green ring of small outlined leaves slowly turning at the aura radius with a faint sylvan rim.
  FX.lasting('aura-of-warding', {
    linger(s) {
      if (s.linger <= 0) return;
      const a = s.area || s.pose?.base;
      if (!a) return;
      const C = k.P(a);
      const R = areaRadiusPx(s, 10);
      const raw = Math.max(0, s.c.raw || 0);

      // Subtle green floor ring so the aura footprint reads clearly beneath the leaves.
      const ring = auraRingSprite(WARDING, R, false);
      blitCentered(ring, C.x, C.y, 0.5 * s.linger);

      // Faint green glow at the paladin's feet.
      const base = s.pose?.base || a;
      const F = k.P(base);
      const span = base.span || 1;
      const glow = footGlowSprite(WARDING, 10 * span, 6 * span, Math.floor((raw / 1800) % 2));
      blitCentered(glow, F.x, F.y, 0.25 * s.linger);

      // Ring of small leaves slowly turning at the radius.
      const count = Math.max(8, Math.min(20, Math.round((k.tau * R) / 21)));
      const spin = (raw / 9500) * k.tau;
      for (let i = 0; i < count; i++) {
        const ang = spin + (i / count) * k.tau;
        const bob = Math.sin(raw / 900 + i * 1.9) * 1.1;
        const rr = R + bob;
        const px = C.x + Math.cos(ang) * rr;
        const py = C.y + Math.sin(ang) * rr;
        // Tangent angle so each leaf flows along the turning ring.
        const tangent = ang + Math.PI / 2;
        const dirIdx = normAngleIdx(tangent, 8);
        const img = leafSprite(dirIdx, i % 2);
        blitCentered(img, px, py, 0.75 * s.linger);
      }
    },
  });

  // ---------------------------------------------------------------- 5. aura-of-courage

  // Dashed warm orange-gold ring with tiny inward-pointing flame ticks (4 calm flicker frames).
  function courageRingSprite(R, frame) {
    R = clampPx(R, 12, 220);
    const W = R * 2 + 10;
    const c = (W - 1) / 2;
    const dashes = Math.max(10, Math.min(24, Math.round((k.tau * R) / 18)));
    return k.sprite(
      `b66:courage:${R}:${frame}`,
      W,
      W,
      COURAGE,
      set => {
        for (let y = 1; y < W - 1; y++)
          for (let x = 1; x < W - 1; x++) {
            const dx = x - c,
              dy = y - c;
            const d = Math.hypot(dx, dy);
            if (d < R - 7 || d > R + 2) continue;
            const a = ((Math.atan2(dy, dx) % k.tau) + k.tau) % k.tau;
            const segF = (a / k.tau) * dashes;
            const segI = Math.floor(segF);
            const frac = segF - segI; // 0..1 within dash+gap period
            // Dashed ring body (62% dash, 38% gap), 2 px thick.
            if (frac >= 0.14 && frac <= 0.76 && Math.abs(d - R) <= 0.95) {
              set(x, y, d < R ? 4 : 3);
              continue;
            }
            // Tiny flame-like tick pointing inward at the middle of each dash.
            const alt = (segI + frame) % 2;
            const tickLen = alt ? 5.2 : 4.2;
            const inward = R - d;
            if (inward > 0.6 && inward <= tickLen) {
              const t = inward / tickLen; // 0 at ring -> 1 at inward tip
              const angDist = Math.abs(frac - 0.45) * ((k.tau * R) / dashes);
              const halfW = (1 - t) * 2.1 + 0.35;
              if (angDist <= halfW) {
                set(x, y, t > 0.55 ? (alt ? 5 : 4) : t > 0.2 ? 4 : 3);
              }
            }
          }
      },
      true,
    );
  }

  // aura-of-courage: warm orange-gold dashed ring with tiny inward-pointing flame ticks and a warm foot glow.
  FX.lasting('aura-of-courage', {
    linger(s) {
      if (s.linger <= 0) return;
      const a = s.area || s.pose?.base;
      if (!a) return;
      const C = k.P(a);
      const R = areaRadiusPx(s, 10);
      const raw = Math.max(0, s.c.raw || 0);
      const frame = Math.floor((raw / 520) % 4);
      const ring = courageRingSprite(R, frame);
      blitCentered(ring, C.x, C.y, 0.75 * s.linger);

      const base = s.pose?.base || a;
      const F = k.P(base);
      const span = base.span || 1;
      const glow = footGlowSprite(COURAGE, 11 * span, 7 * span, Math.floor((raw / 1300) % 2));
      blitCentered(glow, F.x, F.y, 0.5 * s.linger);
    },
  });

  // ---------------------------------------------------------------- 6. halo-of-spores

  function sporeMoteSprite(sizeKind) {
    // 0: 4x4 puff, 1: 3x3 round mote, 2: 2x2 speck (all dark-outlined for readability)
    const S = sizeKind === 0 ? 6 : sizeKind === 1 ? 5 : 4;
    return k.sprite(
      `b66:spore:${sizeKind}`,
      S,
      S,
      SPORE,
      set => {
        if (sizeKind === 0) {
          set(2, 1, 4);
          set(3, 1, 3);
          set(1, 2, 3);
          set(2, 2, 5);
          set(3, 2, 4);
          set(4, 2, 3);
          set(1, 3, 2);
          set(2, 3, 4);
          set(3, 3, 3);
          set(4, 3, 2);
          set(2, 4, 2);
          set(3, 4, 2);
        } else if (sizeKind === 1) {
          set(2, 1, 4);
          set(1, 2, 3);
          set(2, 2, 4);
          set(3, 2, 3);
          set(2, 3, 2);
        } else {
          set(1, 1, 4);
          set(2, 1, 3);
          set(1, 2, 3);
          set(2, 2, 2);
        }
      },
      true,
    );
  }

  function sporeHazeRingSprite(R) {
    R = clampPx(R, 12, 220);
    const W = R * 2 + 8;
    const c = (W - 1) / 2;
    return k.sprite(
      `b66:sporehaze:${R}`,
      W,
      W,
      SPORE,
      set => {
        for (let y = 1; y < W - 1; y++)
          for (let x = 1; x < W - 1; x++) {
            const d = Math.hypot(x - c, y - c);
            const n = k.noise(x / 6, y / 6, 17);
            const bandW = 2.6 + n * 2.2;
            if (Math.abs(d - R) < bandW && k.dith(x, y) < (1 - Math.abs(d - R) / bandW) * 0.65) {
              set(x, y, n > 0.55 ? 4 : 3);
            }
          }
      },
      false,
    );
  }

  // halo-of-spores: loose ring of dim grey-green spore motes slowly drifting round the druid at 10 ft, with a few rising and fading.
  FX.lasting('halo-of-spores', {
    linger(s) {
      if (s.linger <= 0) return;
      const a = s.area || s.pose?.base;
      if (!a) return;
      const C = k.P(a);
      const R = areaRadiusPx(s, 10);
      const raw = Math.max(0, s.c.raw || 0);
      const seed = s.event.seed || 13;

      // Subtle broken spore haze marking the loose perimeter.
      const haze = sporeHazeRingSprite(R);
      blitCentered(haze, C.x, C.y, 0.25 * s.linger);

      const m0 = sporeMoteSprite(0);
      const m1 = sporeMoteSprite(1);
      const m2 = sporeMoteSprite(2);
      const drift = (raw / 9000) * k.tau;

      // 16 loose drifting spore motes around the radius.
      const orbitCount = Math.max(12, Math.min(22, Math.round((k.tau * R) / 13)));
      for (let i = 0; i < orbitCount; i++) {
        const ang = drift * (i % 3 === 0 ? 0.8 : 1.0) + (i / orbitCount) * k.tau + (k.hash(i, seed, 1) - 0.5) * 0.35;
        const radOff = (k.hash(i, seed, 2) - 0.5) * 8 + Math.sin(raw / 1700 + i * 2.3) * 2;
        const rr = Math.max(6, R + radOff);
        const px = C.x + Math.cos(ang) * rr;
        const py = C.y + Math.sin(ang) * rr + Math.cos(raw / 1500 + i * 1.7) * 1.5;
        const img = i % 4 === 0 ? m0 : i % 2 === 0 ? m1 : m2;
        const al = (i % 3 === 0 ? 0.75 : 0.5) * s.linger;
        blitCentered(img, px, py, al);
      }

      // 7 spores slowly rising and fading along the ring.
      for (let i = 0; i < 7; i++) {
        const cyc = (raw / (2600 + (i % 3) * 450) + k.hash(i, seed, 5)) % 1;
        const ang = drift * 0.5 + (i / 7) * k.tau + k.hash(i, seed, 6) * 0.6;
        const rr = R + (k.hash(i, seed, 7) - 0.5) * 7;
        const px = C.x + Math.cos(ang) * rr + Math.sin(cyc * k.tau + i) * 2.2;
        const py = C.y + Math.sin(ang) * rr - cyc * 13;
        const fade = cyc < 0.18 ? cyc / 0.18 : 1 - k.clamp((cyc - 0.58) / 0.42);
        const img = cyc < 0.5 ? m1 : m2;
        blitCentered(img, px, py, fade * 0.75 * s.linger);
      }
    },
  });

  // ---------------------------------------------------------------- 7. gust-of-wind

  // Pre-rotated wind dash / streak sprite (32 headings) so every stroke aligns cleanly inside kit.outline at any angle.
  function windDashSprite(angIdx) {
    angIdx = ((angIdx % 32) + 32) % 32;
    const S = 13,
      c = 6;
    const ang = (angIdx / 32) * k.tau;
    const ca = Math.cos(ang),
      sa = Math.sin(ang);
    return k.sprite(
      `b66:wdash:${angIdx}`,
      S,
      S,
      WIND,
      set => {
        for (let t = -3; t <= 3; t += 0.5) {
          set(Math.round(c + ca * t), Math.round(c + sa * t), Math.abs(t) < 2 ? 4 : 3);
        }
      },
      true,
    );
  }

  function windStreakSprite(kind, angIdx) {
    // kind 0: long pale 2 px wavy ribbon (22 px), kind 1: medium 2 px streak (14 px), kind 2: small gust curl (9 px)
    angIdx = ((angIdx % 32) + 32) % 32;
    const S = kind === 0 ? 28 : kind === 1 ? 20 : 14;
    const c = (S - 1) / 2;
    const halfL = kind === 0 ? 10 : kind === 1 ? 6 : 3.5;
    const ang = (angIdx / 32) * k.tau;
    const ca = Math.cos(ang),
      sa = Math.sin(ang);
    const nx = -sa,
      ny = ca;
    return k.sprite(
      `b66:wstr:${kind}:${angIdx}`,
      S,
      S,
      WIND,
      set => {
        const steps = Math.ceil(halfL * 4);
        for (let i = 0; i <= steps; i++) {
          const f = i / steps; // 0 (tail) -> 1 (head)
          const u = (f - 0.5) * halfL * 2;
          const wave =
            kind === 0
              ? Math.sin(f * Math.PI * 1.5) * 1.3
              : kind === 2 && f > 0.72
                ? ((f - 0.72) / 0.28) * 2.2
                : Math.sin(f * Math.PI) * 0.7;
          const bx = c + ca * u + nx * wave;
          const by = c + sa * u + ny * wave;
          const col = f > 0.65 ? 5 : f > 0.22 ? 4 : 3;
          set(Math.round(bx), Math.round(by), col);
          // 2 px core thickness along the main body
          if (f > 0.14 && f < 0.88) {
            set(Math.round(bx + nx * 0.9), Math.round(by + ny * 0.9), f > 0.55 ? 4 : 3);
          }
        }
      },
      true,
    );
  }

  function lineGeom(s) {
    const gridFeet = s.grid?.feet || 5;
    let pts = s.area ? k.outline(s.area, s.grid) : [];
    if (!pts || pts.length < 4) {
      const origin = s.area || s.pose?.base || s.pose?.hand;
      if (!origin) return null;
      const dir = s.area?.dir || 0;
      const r = (s.area?.feet || 60) / gridFeet;
      const half = (s.area?.width || 10) / gridFeet / 2;
      const dx = Math.cos(dir),
        dy = Math.sin(dir);
      const at = (along, side) => [origin.x + along * dx - side * dy, origin.y + along * dy + side * dx];
      pts = [at(0, -half), at(r, -half), at(r, half), at(0, half)];
    }
    const p = pts.slice(0, 4).map(([x, y]) => k.P({ x, y }));
    const start = { x: (p[0].x + p[3].x) * 0.5, y: (p[0].y + p[3].y) * 0.5 };
    const end = { x: (p[1].x + p[2].x) * 0.5, y: (p[1].y + p[2].y) * 0.5 };
    const dx = end.x - start.x,
      dy = end.y - start.y;
    const L = Math.hypot(dx, dy) || 1;
    const sx = p[3].x - p[0].x,
      sy = p[3].y - p[0].y;
    const W = Math.hypot(sx, sy) || 16;
    return {
      p,
      start,
      end,
      L,
      W,
      ux: dx / L,
      uy: dy / L,
      vx: sx / W,
      vy: sy / W,
      ang: Math.atan2(dy, dx),
    };
  }

  // gust-of-wind: pale wind streaks flowing steadily away from the caster inside kit.outline, framed by a faint dashed corridor edge.
  FX.lasting('gust-of-wind', {
    linger(s) {
      if (s.linger <= 0) return;
      const g = lineGeom(s);
      if (!g) return;
      const raw = Math.max(0, s.c.raw || 0);
      const seed = s.event.seed || 23;
      const angIdx = normAngleIdx(g.ang, 32);

      // Faint dashed line edges along both sides of kit.outline.
      const dash = windDashSprite(angIdx);
      const edgeSteps = Math.max(3, Math.min(20, Math.floor(g.L / 13)));
      const edgeShift = ((raw / 950) % 1) / edgeSteps;
      for (let side = 0; side < 2; side++) {
        const a = side === 0 ? g.p[0] : g.p[3];
        const b = side === 0 ? g.p[1] : g.p[2];
        for (let i = 0; i < edgeSteps; i++) {
          const u = (i / edgeSteps + edgeShift) % 1;
          if (u < 0.03 || u > 0.97) continue;
          const x = k.mix(a.x, b.x, u);
          const y = k.mix(a.y, b.y, u);
          blitCentered(dash, x, y, 0.5 * s.linger);
        }
      }

      // Flowing pale wind streaks inside the corridor moving away from the caster.
      const s0 = windStreakSprite(0, angIdx);
      const s1 = windStreakSprite(1, angIdx);
      const s2 = windStreakSprite(2, angIdx);
      const count = Math.max(10, Math.min(18, Math.round(g.L / 11.5)));
      const padU = Math.min(0.12, 12 / g.L);
      for (let i = 0; i < count; i++) {
        const kind = i % 3;
        const speed = kind === 0 ? 1150 : kind === 1 ? 1380 : 980;
        const q = (raw / speed + i / count + k.hash(i, seed, 1) * 0.25) % 1;
        const u = k.mix(padU, 1 - padU, q);
        const lane = (k.hash(i, seed, 2) - 0.5) * 0.68;
        const flutter = Math.sin(q * k.tau * 2 + i * 1.7) * Math.min(2, g.W * 0.06);
        const px = g.start.x + g.ux * (u * g.L) + g.vx * (lane * g.W + flutter);
        const py = g.start.y + g.uy * (u * g.L) + g.vy * (lane * g.W + flutter);
        const fade = q < 0.12 ? q / 0.12 : q > 0.84 ? (1 - q) / 0.16 : 1;
        const img = kind === 0 ? s0 : kind === 1 ? s1 : s2;
        const baseA = kind === 0 ? 0.75 : 0.5;
        blitCentered(img, px, py, fade * baseA * s.linger);
      }
    },
  });

  // ---------------------------------------------------------------- 8. watery-sphere

  // Translucent blue water ball body with slow horizontal surface ripples (6 loop frames).
  function waterBodySprite(R, frame) {
    R = clampPx(R, 12, 128);
    const W = R * 2 + 6;
    const c = (W - 1) / 2;
    const phase = (frame / 6) * k.tau;
    return k.sprite(
      `b66:wbody:${R}:${frame}`,
      W,
      W,
      WATER,
      set => {
        for (let y = 1; y < W - 1; y++)
          for (let x = 1; x < W - 1; x++) {
            const dx = x - c,
              dy = y - c;
            const d = Math.hypot(dx, dy) / R;
            if (d > 1) continue;
            const ripple = Math.sin(dy * 0.42 - phase + Math.cos(dx * 0.22) * 0.8);
            const lit = clampPx((0.55 - dx / (R * 2.6) - dy / (R * 2.2) + ripple * 0.16) * 100, 0, 100) / 100;
            if (d > 0.84) {
              set(x, y, dy < 0 && dx < R * 0.45 ? 4 : 3);
            } else if (ripple > 0.68 && Math.abs(dy) < R * 0.68 && k.dith(x, y) < 0.7) {
              set(x, y, 4);
            } else {
              set(x, y, lit > 0.58 ? 3 : lit > 0.28 ? 2 : 1);
            }
          }
      },
      true,
    );
  }

  // Crisp bright water rim (full circle for ground, or front lower semicircle for air engulfing).
  function waterRimSprite(R, frontOnly, frame) {
    R = clampPx(R, 12, 128);
    const W = R * 2 + 6;
    const c = (W - 1) / 2;
    const phase = (frame / 4) * k.tau;
    return k.sprite(
      `b66:wrim:${R}:${frontOnly ? 'f' : 'a'}:${frame}`,
      W,
      W,
      WATER,
      set => {
        for (let y = 1; y < W - 1; y++)
          for (let x = 1; x < W - 1; x++) {
            const dx = x - c,
              dy = y - c;
            const d = Math.hypot(dx, dy);
            if (frontOnly) {
              // Front lower arc wrapping around the creature + faint curved front meniscus ripple.
              const onArc = dy >= -1 && Math.abs(d - R) <= 1.05;
              const meniscusY =
                Math.sin((dx / Math.max(8, R)) * Math.PI * 0.5 + 0.2) * 2.2 + Math.sin(phase + dx * 0.25) * 0.8;
              const onWave =
                Math.abs(dx) < R * 0.82 && Math.abs(dy - (R * 0.22 + meniscusY)) <= 0.65 && k.dith(x, y) < 0.55;
              if (onArc) {
                const gleam = Math.abs(dx + R * 0.25) < R * 0.35 && dy > R * 0.55;
                set(x, y, gleam ? 5 : d > R - 0.4 ? 4 : 3);
              } else if (onWave) {
                set(x, y, 4);
              }
            } else {
              // Full bright rim with top-left specular crescent.
              if (Math.abs(d - R) <= 1.05) {
                const topLeft = dx < R * 0.15 && dy < R * 0.15;
                set(x, y, topLeft && Math.abs(d - R) < 0.7 ? 5 : 4);
              } else if (dx < -R * 0.15 && dy < -R * 0.2 && Math.abs(d - (R - 3)) <= 0.8 && dx + dy < -R * 0.45) {
                set(x, y, 5);
              }
            }
          }
      },
      true,
    );
  }

  // Small outlined water bubble sprite (big 5x5 hollow bubble, small 3x3 pearl).
  function bubbleSprite(big) {
    const S = big ? 7 : 5;
    return k.sprite(
      `b66:bub:${big ? 1 : 0}`,
      S,
      S,
      WATER,
      set => {
        if (big) {
          set(2, 1, 4);
          set(3, 1, 4);
          set(4, 1, 3);
          set(1, 2, 4);
          set(2, 2, 5);
          set(3, 2, 3);
          set(4, 2, 2);
          set(5, 2, 3);
          set(1, 3, 3);
          set(2, 3, 2);
          set(3, 3, 2);
          set(4, 3, 3);
          set(5, 3, 3);
          set(1, 4, 3);
          set(2, 4, 3);
          set(3, 4, 4);
          set(4, 4, 4);
          set(5, 4, 3);
          set(2, 5, 3);
          set(3, 5, 3);
          set(4, 5, 3);
        } else {
          set(2, 1, 5);
          set(1, 2, 4);
          set(2, 2, 4);
          set(3, 2, 3);
          set(2, 3, 3);
        }
      },
      true,
    );
  }

  // watery-sphere: translucent rippling blue water globe with bright rim and rising bubbles; front rim and bubbles in lingerAir engulf figures inside.
  FX.lasting('watery-sphere', {
    linger(s) {
      if (s.linger <= 0) return;
      const a = s.area || s.pose?.target || s.pose?.base;
      if (!a) return;
      const C = k.P(a);
      const R = areaRadiusPx(s, 5, 128);
      const raw = Math.max(0, s.c.raw || 0);
      const seed = s.event.seed || 31;

      const body = waterBodySprite(R, Math.floor((raw / 380) % 6));
      const rim = waterRimSprite(R, false, Math.floor((raw / 520) % 4));
      blitCentered(body, C.x, C.y, 0.5 * s.linger);
      blitCentered(rim, C.x, C.y, 0.75 * s.linger);

      // 5 bubbles rising gently inside the water sphere.
      const bBig = bubbleSprite(true);
      const bSmall = bubbleSprite(false);
      for (let i = 0; i < 5; i++) {
        const q = (raw / (2100 + (i % 3) * 320) + k.hash(i, seed, 1)) % 1;
        const lane = (k.hash(i, seed, 2) - 0.5) * 1.15;
        const maxH = Math.sqrt(Math.max(0.15, 1 - lane * lane * 0.55)) * (R - 3);
        const bx = C.x + lane * (R - 4) + Math.sin(q * k.tau + i * 1.7) * 1.6;
        const by = C.y + k.mix(maxH * 0.85, -maxH * 0.85, q);
        const fade = q < 0.14 ? q / 0.14 : q > 0.84 ? (1 - q) / 0.16 : 1;
        blitCentered(i % 2 === 0 ? bBig : bSmall, bx, by, fade * 0.75 * s.linger);
      }
    },
    lingerAir(s) {
      if (s.linger <= 0) return;
      const a = s.area || s.pose?.target || s.pose?.base;
      if (!a) return;
      const C = k.P(a);
      const R = areaRadiusPx(s, 5, 128);
      const raw = Math.max(0, s.c.raw || 0);
      const seed = s.event.seed || 31;

      // Front half of the bright rim + gentle meniscus line so figures inside look engulfed.
      const front = waterRimSprite(R, true, Math.floor((raw / 520) % 4));
      blitCentered(front, C.x, C.y, 0.5 * s.linger);

      // 3 front bubbles rising near the sides so they wrap in front without blocking a creature's face.
      const bBig = bubbleSprite(true);
      const bSmall = bubbleSprite(false);
      const lanes = [-0.62, 0.58, -0.22];
      for (let i = 0; i < 3; i++) {
        const q = (raw / (2300 + i * 280) + k.hash(i, seed, 9)) % 1;
        const bx = C.x + lanes[i] * (R - 3) + Math.sin(q * k.tau + i * 2.4) * 1.4;
        const by = C.y + k.mix(R * 0.75, -R * 0.55, q);
        const fade = q < 0.15 ? q / 0.15 : q > 0.82 ? (1 - q) / 0.18 : 1;
        blitCentered(i === 0 ? bBig : bSmall, bx, by, fade * 0.75 * s.linger);
      }
    },
  });

  // ---------------------------------------------------------------- 9. bigbys-hand

  // 2-cell-tall (32 art px hand inside 30x36 sprite) sculpted glowing translucent force hand.
  // Inner core (outline=false) blits at 0.5 so the map shows through; rim+highlights (outline=true) blits at 0.75.
  const HAND_MAP = [
    '..............................',
    '..............................',
    '.............454..............',
    '............43354.............',
    '.........45432234.454.........',
    '........43354223443354........',
    '........42234223432234........',
    '........42234223432234.454....',
    '........4223422343223443354...',
    '........4223422343223432234...',
    '........4223422343223432234...',
    '........4223422343223432234...',
    '........4223322332223432234...',
    '........4222222222223322234...',
    '...454..4322222222222222234...',
    '..43354.4222333333332222234...',
    '..42234.422322222222322234....',
    '...42234322222454222222234....',
    '...42223222224555422222234....',
    '....4222222222454222222234....',
    '.....42222222224222222234.....',
    '......4322222222222222234.....',
    '.......43222223332222234......',
    '........432222222222234.......',
    '.........4322222222234........',
    '..........43222222234.........',
    '..........43334443334.........',
    '..........44455555444.........',
    '..........43222222234.........',
    '...........432222234..........',
    '...........422323224..........',
    '............42.3.24...........',
    '............4..4..4...........',
    '...............3..............',
    '..............................',
    '..............................',
  ];

  function bigbyHandSprite(layer, brightPalm) {
    // layer 'core': translucent interior (no outline); layer 'rim': glowing outlined edge, knuckles & arcane palm sigil
    const H = HAND_MAP.length,
      W = HAND_MAP[0].length;
    return k.sprite(
      `b66:bigby:${layer}:${brightPalm ? 1 : 0}`,
      W,
      H,
      BIGBY,
      set => {
        for (let y = 0; y < H; y++) {
          const row = HAND_MAP[y];
          for (let x = 0; x < W; x++) {
            const ch = row[x];
            if (ch === '.') continue;
            const idx = Number(ch);
            if (layer === 'core') {
              // Bright pale violet-blue translucent fill (blitted at 0.5 alpha) so the force hand glows on dark maps.
              if (idx <= 3) set(x, y, idx === 2 ? 3 : 4);
            } else {
              // Outer silhouette pixels + bright/pale ridge + palm star
              const edge =
                HAND_MAP[y - 1]?.[x] === '.' ||
                HAND_MAP[y + 1]?.[x] === '.' ||
                row[x - 1] === '.' ||
                row[x + 1] === '.';
              if (edge || idx >= 4) {
                let col = idx;
                if (brightPalm && idx === 4 && y >= 17 && y <= 28 && x >= 10 && x <= 20) col = 5;
                set(x, y, col);
              }
            }
          }
        }
      },
      layer === 'rim',
    );
  }

  // bigbys-hand: glowing 2-cell-tall translucent pale violet-blue force hand hovering and bobbing slowly at its square.
  FX.lasting('bigbys-hand', {
    lingerAir(s) {
      if (s.linger <= 0) return;
      const pos = s.pose?.target || areaCenter(s) || s.pose?.base;
      if (!pos) return;
      const C = k.P(pos);
      const raw = Math.max(0, s.c.raw || 0);
      const bob = Math.round(Math.sin((raw / 2600) * k.tau) * 2.5);
      const pulse = Math.floor((raw / 1300) % 2) === 0;

      // Subtle force pad hovering under the wrist so the hand feels grounded in its Large square.
      const pad = footGlowSprite(BIGBY, 11, 5, pulse ? 1 : 0);
      blitCentered(pad, C.x, C.y + 3, 0.25 * s.linger);

      const core = bigbyHandSprite('core', pulse);
      const rim = bigbyHandSprite('rim', pulse);
      // Anchor hovering above the square's centre so the 2-cell-tall hand stands tall and clear.
      const drawY = C.y - core.height / 2 - 4 + bob;
      blitCentered(core, C.x, drawY, 0.5 * s.linger);
      blitCentered(rim, C.x, drawY, 0.75 * s.linger);
    },
  });

  // ---------------------------------------------------------------- 10. whirlwind

  // Grey-white ground spiral swirl sprite (8 smooth rotation frames).
  function whirlwindGroundSprite(R, frame) {
    R = clampPx(R, 16, 160);
    const W = R * 2 + 8;
    const c = (W - 1) / 2;
    const spin = (frame / 8) * k.tau;
    return k.sprite(
      `b66:whirl-g:${R}:${frame}`,
      W,
      W,
      WHIRL,
      set => {
        for (let y = 1; y < W - 1; y++)
          for (let x = 1; x < W - 1; x++) {
            const dx = x - c,
              dy = y - c;
            const d = Math.hypot(dx, dy);
            if (d > R + 1 || d < 3) continue;
            const rn = d / R;
            const a = Math.atan2(dy, dx);
            // Outer dashed swirl ring defining the 10 ft radius footprint.
            if (Math.abs(d - R) <= 0.95) {
              if (Math.sin(a * 6 - spin * 2) > -0.25) set(x, y, rn > 0.98 ? 3 : 4);
              continue;
            }
            // 3 smooth spiral wind arms tightening toward the eye.
            const spiral = Math.sin(3 * (a - spin) - rn * 7.5);
            if (spiral > 0.74) {
              set(x, y, spiral > 0.91 ? 5 : rn < 0.55 ? 4 : 3);
            } else if (rn < 0.28 && Math.abs(d - R * 0.2) <= 1) {
              set(x, y, 4);
            }
          }
      },
      true,
    );
  }

  // Curved rising wind-band arc sprite (wraps in front of figures inside the whirlwind cylinder).
  function windBandSprite(widthPx, flip) {
    widthPx = clampPx(widthPx, 16, 96);
    const W = widthPx + 6;
    const H = 14;
    const cx = (W - 1) / 2;
    const cy = 6;
    const halfW = widthPx / 2;
    return k.sprite(
      `b66:wband:${widthPx}:${flip ? 1 : 0}`,
      W,
      H,
      WHIRL,
      set => {
        const steps = widthPx * 2;
        for (let i = 0; i <= steps; i++) {
          const u = (i / steps) * 2 - 1; // -1 .. +1
          const x = cx + u * halfW;
          // Gentle downward front-facing arc with slight diagonal tilt
          const arc = (1 - u * u) * 3.4 + (flip ? u * 1.4 : -u * 1.4);
          const y = cy + arc - 1.5;
          const mid = Math.abs(u) < 0.65;
          const col = Math.abs(u) < 0.3 ? 5 : mid ? 4 : 3;
          set(Math.round(x), Math.round(y), col);
          if (mid) set(Math.round(x), Math.round(y + 1), Math.abs(u) < 0.4 ? 4 : 3);
        }
      },
      true,
    );
  }

  // Small outlined debris speck sprite for Whirlwind's circling ground rubble.
  function debrisSpeckSprite(kind) {
    const S = kind === 0 ? 5 : 4;
    return k.sprite(
      `b66:debris:${kind}`,
      S,
      S,
      kind === 2 ? WHIRL : DEBRIS,
      set => {
        if (kind === 0) {
          set(2, 1, 3);
          set(1, 2, 2);
          set(2, 2, 4);
          set(3, 2, 2);
          set(2, 3, 1);
        } else {
          set(1, 1, 4);
          set(2, 1, 3);
          set(1, 2, 2);
        }
      },
      true,
    );
  }

  // whirlwind: grey-white spiraling ground swirl with circling debris specks; curved pale wind bands rise over figures inside in lingerAir.
  FX.lasting('whirlwind', {
    linger(s) {
      if (s.linger <= 0) return;
      const a = s.area || s.pose?.target || s.pose?.base;
      if (!a) return;
      const C = k.P(a);
      const R = areaRadiusPx(s, 10, 160);
      const raw = Math.max(0, s.c.raw || 0);
      const seed = s.event.seed || 41;

      const swirl = whirlwindGroundSprite(R, Math.floor((raw / 170) % 8));
      blitCentered(swirl, C.x, C.y, 0.5 * s.linger);

      // 9 small debris specks circling around the ground swirl.
      const d0 = debrisSpeckSprite(0);
      const d1 = debrisSpeckSprite(1);
      const d2 = debrisSpeckSprite(2);
      for (let i = 0; i < 9; i++) {
        const speed = 1350 + (i % 3) * 340;
        const ang = (raw / speed) * k.tau + (i / 9) * k.tau + k.hash(i, seed, 1) * 0.5;
        const rr = R * (0.34 + 0.62 * k.hash(i, seed, 2));
        const px = C.x + Math.cos(ang) * rr;
        const py = C.y + Math.sin(ang) * rr;
        const img = i % 3 === 0 ? d0 : i % 3 === 1 ? d1 : d2;
        blitCentered(img, px, py, 0.75 * s.linger);
      }
    },
    lingerAir(s) {
      if (s.linger <= 0) return;
      const a = s.area || s.pose?.target || s.pose?.base;
      if (!a) return;
      const C = k.P(a);
      const R = areaRadiusPx(s, 10, 160);
      const raw = Math.max(0, s.c.raw || 0);
      const seed = s.event.seed || 41;

      // 4 curved wind bands rising smoothly over figures inside the 10 ft cylinder.
      const riseH = Math.min(54, Math.max(32, R * 1.45));
      for (let i = 0; i < 4; i++) {
        const q = (raw / 1900 + i / 4) % 1;
        // Funnel widens slightly as each band rises
        const bandW = clampPx(R * (0.72 + q * 0.52), 18, 84);
        const swayX = Math.sin(q * k.tau + i * 1.6) * (R * 0.16);
        const py = C.y + 4 - q * riseH;
        const fade = q < 0.15 ? q / 0.15 : q > 0.8 ? (1 - q) / 0.2 : 1;
        const img = windBandSprite(Math.round(bandW / 4) * 4, i % 2 === 1);
        blitCentered(img, C.x + swayX, py, fade * 0.5 * s.linger);
      }

      // 3 light lifted wind/debris specks spiralling upward inside the funnel.
      const d1 = debrisSpeckSprite(1);
      const d2 = debrisSpeckSprite(2);
      for (let i = 0; i < 3; i++) {
        const q = (raw / 1700 + i / 3 + k.hash(i, seed, 4) * 0.2) % 1;
        const ang = q * k.tau * 2 + i * 2.1;
        const rr = R * (0.28 + q * 0.45);
        const px = C.x + Math.cos(ang) * rr;
        const py = C.y - q * riseH + Math.sin(ang) * 4;
        const fade = q < 0.14 ? q / 0.14 : q > 0.8 ? (1 - q) / 0.2 : 1;
        blitCentered(i === 0 ? d1 : d2, px, py, fade * 0.75 * s.linger);
      }
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
