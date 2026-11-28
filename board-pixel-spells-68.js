/* Pixel spells, batch 68: lasting loops only for 12 more common buffs/debuffs, replacing kind:buff for them. */
(function (root) {
  'use strict';
  const FX = root.BoardPixelFX;
  if (!FX) return;
  const k = FX.kit;

  // Palettes: [outline, deep, mid, bright, pale, white]
  const MIRROR = ['#111a30', '#2b4578', '#5c8ed6', '#a8d6ff', '#e3f4ff', '#ffffff'];
  const BLUR = ['#14162b', '#383d70', '#6d78b8', '#b0bdf0', '#e3ebff', '#ffffff'];
  const WARD = ['#141b29', '#384b66', '#728dad', '#bad0e8', '#e8f3ff', '#ffffff'];
  const SANCTUARY = ['#29200c', '#7a6124', '#c4a44d', '#f2da88', '#fff5cc', '#ffffff'];
  const DEATH_WARD = ['#241c0d', '#6e5829', '#b5964a', '#e8ce7d', '#faf0c8', '#ffffff'];
  const ENLARGE = ['#16102b', '#44327a', '#7c62c4', '#bfb0f5', '#ece6ff', '#ffffff'];
  const HOLD = ['#180b29', '#492273', '#844ac2', '#c394f5', '#ecd9ff', '#ffffff'];
  const AGATHYS = ['#0b1c30', '#1e548a', '#4898d9', '#94d6ff', '#e0f6ff', '#ffffff'];
  const POLY = ['#180b2b', '#4d2180', '#8d4ad4', '#cb96ff', '#f0dbff', '#ffffff'];
  const BEACON = ['#211c10', '#695b38', '#b8a674', '#ede2b8', '#faf7e6', '#ffffff'];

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

  // Normalise any ramp into a 6-step palette [outline, deep, mid, bright, pale, white].
  function ramp6(ramp) {
    const src = Array.isArray(ramp) && ramp.length >= 4 ? ramp : k.palettes.FIRE;
    return [
      src[0] || '#141018',
      src[1] || src[0],
      src[2] || src[1],
      src[3] || src[2],
      src[4] || src[3],
      src[5] || k.WHITE,
    ];
  }

  // Tell chill (frost/cold/water) from warm (fire) directly from the element colour in s.ramp.
  function isChillRamp(ramp) {
    const hex = (Array.isArray(ramp) && (ramp[3] || ramp[2])) || '';
    if (typeof hex !== 'string' || hex[0] !== '#' || hex.length < 7) return false;
    const r = parseInt(hex.slice(1, 3), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return b > r;
  }

  // Shared tiny 4-point sparkle sprite (pale & white over dark outline).
  function sparkleSprite(pal, tag, big) {
    const S = big ? 9 : 7;
    const c = (S - 1) / 2;
    return k.sprite(
      `b68:sp:${tag}:${big ? 1 : 0}`,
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

  // ---------------------------------------------------------------- 1. mirror-image

  function mirrorCopySprite(spanKey, lean) {
    const sc = spanKey / 2;
    const W = clampPx(15 * sc, 13, 36);
    const H = clampPx(23 * sc, 19, 56);
    const cx = (W - 1) / 2;
    return k.sprite(
      `b68:mirror:${spanKey}:${lean}`,
      W,
      H,
      MIRROR,
      set => {
        for (let y = 1; y < H - 1; y++) {
          const ny = (y - 1) / (H - 3); // 0 head top -> 1 feet
          let hw = 0;
          if (ny < 0.28) {
            const hdy = (ny - 0.14) / 0.14;
            hw = Math.sqrt(Math.max(0, 1 - hdy * hdy)) * (W * 0.24);
          } else if (ny < 0.34) {
            hw = W * 0.15;
          } else if (ny < 0.72) {
            hw = W * (0.37 - Math.abs(ny - 0.45) * 0.16);
          } else {
            hw = W * (0.29 - (ny - 0.72) * 0.08);
          }
          const shift = lean * (1 - ny) * 0.7;
          for (let x = 1; x < W - 1; x++) {
            const ox = x - (cx + shift);
            const dx = Math.abs(ox);
            if (dx > hw) continue;
            if (ny > 0.73 && dx < Math.max(0.8, 0.85 * sc)) continue;
            const rim = dx > hw - 1.25 || ny < 0.08;
            if (rim) {
              set(x, y, ox * lean >= 0 || ny < 0.28 ? 5 : 4);
            } else if (k.dith(x, y) < 0.54) {
              set(x, y, ny < 0.36 ? 4 : 3);
            }
          }
        }
      },
      true,
    );
  }

  // Mirror Image: two faint translucent copies of a generic figure silhouette offset left and right of the token, swaying out of phase.
  FX.lasting('mirror-image', {
    linger(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const spanKey = clampPx(span * 2, 2, 6);
        const leftCopy = mirrorCopySprite(spanKey, -1);
        const rightCopy = mirrorCopySprite(spanKey, 1);
        // Out-of-phase slow horizontal and subtle vertical sway
        const pL = (raw / 2500) * k.tau + ti * 1.1;
        const pR = (raw / 2900) * k.tau + 2.2 + ti * 1.1;
        const oxL = -9.5 * span + Math.sin(pL) * 2.2 * span;
        const oyL = Math.cos(pL) * 0.9 * span;
        const oxR = 9.5 * span + Math.sin(pR) * 2.2 * span;
        const oyR = Math.cos(pR) * 0.9 * span;
        k.blit(leftCopy, B.x + oxL - leftCopy.width / 2, F.y - leftCopy.height + 1 + oyL, 0.5 * s.linger);
        k.blit(rightCopy, B.x + oxR - rightCopy.width / 2, F.y - rightCopy.height + 1 + oyR, 0.5 * s.linger);
      }
    },
    lingerAir: noop,
  });

  // ---------------------------------------------------------------- 2. blur

  function blurEdgeSprite(spanKey, side) {
    // Soft figure-shaped silhouette contour doubling the token's outer edge.
    const sc = spanKey / 2;
    const W = clampPx(20 * sc, 16, 48);
    const H = clampPx(24 * sc, 20, 58);
    const cx = (W - 1) / 2;
    return k.sprite(
      `b68:blur:${spanKey}:${side}`,
      W,
      H,
      BLUR,
      set => {
        for (let y = 2; y < H - 2; y++) {
          const ny = (y - 2) / (H - 5); // 0 head top -> 1 feet
          let hw = 0;
          if (ny < 0.26) {
            const hdy = (ny - 0.13) / 0.13;
            hw = Math.sqrt(Math.max(0, 1 - hdy * hdy)) * (W * 0.25);
          } else if (ny < 0.72) {
            hw = W * (0.38 - Math.abs(ny - 0.45) * 0.12);
          } else {
            hw = W * (0.31 - (ny - 0.72) * 0.08);
          }
          for (let x = 1; x < W - 1; x++) {
            const ox = x - cx;
            const dx = Math.abs(ox);
            const onEdge = Math.abs(dx - hw) <= 0.9 || (ny < 0.06 && dx <= hw);
            if (!onEdge) continue;
            const lead = ox * side >= 0;
            if (lead) {
              set(x, y, ny < 0.35 ? 5 : 4);
            } else if ((y + x) % 2 === 0) {
              set(x, y, 3);
            }
          }
        }
      },
      true,
    );
  }

  // Blur: the token's edge doubled by a faint offset outline that jitters slowly.
  FX.lasting('blur', {
    linger(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const seed = s.event.seed || 17;
      // Calm stepped jitter every ~260 ms (under the figure so the doubled outline frames the edge without crossing the face)
      const step = Math.floor(raw / 260);
      const xSteps = [-3.5, 2.5, -2.5, 3.5, -2, 3, -3, 2];
      const ySteps = [0, -1, 1, 0, -0.5, 0.5, -1, 0.5];
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const spanKey = clampPx(span * 2, 2, 6);
        const idx = (step + ti * 3 + Math.floor(k.hash(ti, seed) * 8)) % xSteps.length;
        const jx = xSteps[idx] * span;
        const jy = ySteps[idx] * span;
        const side = jx >= 0 ? 1 : -1;
        const primary = blurEdgeSprite(spanKey, side);
        const echo = blurEdgeSprite(spanKey, -side);
        k.blit(echo, B.x - jx * 0.85 - echo.width / 2, F.y - echo.height + 1 - jy * 0.5, 0.25 * s.linger);
        k.blit(primary, B.x + jx - primary.width / 2, F.y - primary.height + 1 + jy, 0.5 * s.linger);
      }
    },
    lingerAir: noop,
  });

  // ---------------------------------------------------------------- 3. protection-from-evil-and-good

  function protWardSprite(rx, ry, rotIdx) {
    rx = clampPx(rx, 8, 42);
    ry = clampPx(ry, 4, 24);
    const W = rx * 2 + 12,
      H = ry * 2 + 12;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    const ang0 = (rotIdx / 12) * k.tau;
    return k.sprite(
      `b68:prot:${rx}:${ry}:${rotIdx}`,
      W,
      H,
      WARD,
      set => {
        // Outer white ward ring + faint inner dotted circle
        for (let y = 1; y < H - 1; y++) {
          for (let x = 1; x < W - 1; x++) {
            const ox = x - cx,
              oy = y - cy;
            const dr = ellipseDist(ox, oy, rx, ry);
            if (dr <= 0.78) {
              set(x, y, dr < 0.36 ? 5 : 4);
            } else {
              const drIn = ellipseDist(ox, oy, rx * 0.72, ry * 0.72);
              if (drIn <= 0.55 && (x + y) % 2 === 0) {
                set(x, y, 3);
              }
            }
          }
        }
        // Four tiny distinct pixel runes sitting evenly around the ward circle
        for (let i = 0; i < 4; i++) {
          const a = ang0 + (i * k.tau) / 4;
          const px = Math.round(cx + Math.cos(a) * rx);
          const py = Math.round(cy + Math.sin(a) * ry);
          // Crisp tiny rune glyph (cross / diamond / chevron / bar) in bright white over outline
          set(px, py, 5);
          if (i % 2 === 0) {
            set(px - 1, py, 4);
            set(px + 1, py, 4);
            set(px, py - 1, 5);
            set(px, py + 1, 4);
          } else {
            set(px - 1, py - 1, 4);
            set(px + 1, py - 1, 4);
            set(px, py + 1, 5);
            set(px - 1, py + 1, 3);
            set(px + 1, py + 1, 3);
          }
        }
      },
      true,
    );
  }

  // Protection from Evil and Good: a small white ward circle with four tiny runes at the feet, slowly turning.
  FX.lasting('protection-from-evil-and-good', {
    linger(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const rotIdx = Math.floor(((raw / 7600) % 1) * 12);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F } = tokenGeom(list[ti]);
        const rx = Math.round(11.5 * span);
        const ry = Math.round(6.2 * span);
        const img = protWardSprite(rx, ry, (rotIdx + ti * 3) % 12);
        blitCentered(img, F.x, F.y, 0.75 * s.linger);
      }
    },
    lingerAir: noop,
  });

  // ---------------------------------------------------------------- 4. sanctuary

  function sanctuaryGlowSprite(rx, ry, pulse) {
    rx = clampPx(rx, 8, 44);
    ry = clampPx(ry, 9, 50);
    const W = rx * 2 + 8,
      H = ry * 2 + 8;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    const sc = pulse ? 1.04 : 1;
    return k.sprite(
      `b68:sanc-glow:${rx}:${ry}:${pulse}`,
      W,
      H,
      SANCTUARY,
      set => {
        for (let y = 1; y < H - 1; y++) {
          for (let x = 1; x < W - 1; x++) {
            const d = Math.hypot((x - cx) / (rx * sc), (y - cy) / (ry * sc));
            if (d >= 1.02) continue;
            if (d > 0.55 && k.dith(x, y) < (1.02 - d) * 1.4) {
              set(x, y, d < 0.8 ? 4 : 3);
            } else if (d <= 0.55 && k.dith(x, y) < 0.32) {
              set(x, y, 4);
            }
          }
        }
      },
      false,
    );
  }

  function sanctuarySphereSprite(rx, ry, pulse) {
    rx = clampPx(rx, 9, 46);
    ry = clampPx(ry, 10, 52);
    const W = rx * 2 + 8,
      H = ry * 2 + 8;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    return k.sprite(
      `b68:sanc-sphere:${rx}:${ry}:${pulse}`,
      W,
      H,
      SANCTUARY,
      set => {
        for (let y = 1; y < H - 1; y++) {
          for (let x = 1; x < W - 1; x++) {
            const ox = x - cx,
              oy = y - cy;
            const dr = ellipseDist(ox, oy, rx, ry);
            if (dr <= 0.88) {
              // Crisp white-gold spherical outline, brightest at upper-left crown
              const topLit = ox < rx * 0.25 && oy < -ry * 0.2;
              set(x, y, topLit || (pulse && oy < 0) ? 5 : dr < 0.44 ? 4 : 3);
            } else {
              // Soft inner specular crescent near the upper-left curve so it reads unmistakably as a sphere
              const d = Math.hypot(ox / rx, oy / ry);
              if (d < 0.96 && d > 0.74 && ox < -rx * 0.12 && oy < -ry * 0.16 && k.dith(x, y) < 0.52) {
                set(x, y, pulse ? 5 : 4);
              }
            }
          }
        }
      },
      true,
    );
  }

  // Sanctuary: a soft white-gold sphere outline around the token with a calm glow.
  FX.lasting('sanctuary', {
    linger(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const pulse = Math.floor((raw / 2200) % 2);
      for (const trg of list) {
        const { span, F, B } = tokenGeom(trg);
        const rx = Math.round(12.2 * span);
        const ry = Math.round(13.2 * span);
        const glow = sanctuaryGlowSprite(rx, ry, pulse);
        blitCentered(glow, B.x, F.y - 11.5 * span, 0.5 * s.linger);
      }
    },
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const pulse = Math.floor((raw / 2200) % 2);
      for (const trg of list) {
        const { span, F, B } = tokenGeom(trg);
        const rx = Math.round(12.2 * span);
        const ry = Math.round(13.2 * span);
        const sphere = sanctuarySphereSprite(rx, ry, pulse);
        blitCentered(sphere, B.x, F.y - 11.5 * span, 0.5 * s.linger);
      }
    },
  });

  // ---------------------------------------------------------------- 5. death-ward

  function ankhSprite(gleam) {
    // 11x15 crisp pale-gold ankh sigil: hollow oval loop + crossbar + vertical stem, 2 px structural strokes.
    const ART = [
      '....454....',
      '...45.54...',
      '..44...44..',
      '..43...34..',
      '...43.34...',
      '....454....',
      '.454555454.',
      '.343454343.',
      '....454....',
      '....343....',
      '....343....',
      '....343....',
      '.....4.....',
    ];
    return k.sprite(
      `b68:ankh:${gleam}`,
      13,
      15,
      DEATH_WARD,
      set => {
        for (let y = 0; y < ART.length; y++) {
          const row = ART[y];
          for (let x = 0; x < row.length; x++) {
            const ch = row[x];
            if (ch === '.') continue;
            let col = Number(ch);
            // Gentle calm sheen shifting between the loop and the crossbar
            if (gleam === 1 && y >= 5 && y <= 8 && col >= 4) col = 5;
            if (gleam === 0 && y <= 2 && col >= 4) col = 5;
            set(x + 1, y + 1, col);
          }
        }
      },
      true,
    );
  }

  // Death Ward: a small pale-gold ankh-like sigil floating above the head.
  FX.lasting('death-ward', {
    linger: noop,
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const a0 = ankhSprite(0);
      const a1 = ankhSprite(1);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const bob = Math.sin((raw / 2800) * k.tau + ti * 1.2) * 1.2;
        const gleam = Math.floor((raw / 1800 + ti) % 2);
        blitCentered(gleam ? a1 : a0, B.x, F.y - 29 * span + bob, 0.75 * s.linger);
      }
    },
  });

  // ---------------------------------------------------------------- 6. enlarge-reduce

  function cornerBracketSprite(sx, sy) {
    // 8x8 L-shaped corner bracket (2 px thick structural arms with crisp white inner corner).
    return k.sprite(
      `b68:bracket:${sx}:${sy}`,
      8,
      8,
      ENLARGE,
      set => {
        const ox = sx < 0 ? 1 : 6;
        const oy = sy < 0 ? 1 : 6;
        const dx = -sx;
        const dy = -sy;
        for (let i = 0; i < 5; i++) {
          const col = i === 0 ? 5 : i < 3 ? 4 : 3;
          set(ox + dx * i, oy, col);
          set(ox + dx * i, oy + dy, i === 0 ? 4 : 3);
          set(ox, oy + dy * i, col);
          set(ox + dx, oy + dy * i, i === 0 ? 4 : 3);
        }
        set(ox, oy, 5);
        set(ox + dx, oy + dy, 5);
      },
      true,
    );
  }

  // Enlarge/Reduce: corner brackets around the token that slowly breathe in and out (one design for both).
  FX.lasting('enlarge-reduce', {
    linger: noop,
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const tl = cornerBracketSprite(-1, -1);
      const tr = cornerBracketSprite(1, -1);
      const bl = cornerBracketSprite(-1, 1);
      const br = cornerBracketSprite(1, 1);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const breath = Math.sin((raw / 2800) * k.tau + ti * 1.1);
        const rx = (9.5 + breath * 2.2) * span;
        const ry = (11.8 + breath * 2.4) * span;
        const cy = F.y - 11.5 * span;
        const alpha = 0.75 * s.linger;
        blitCentered(tl, B.x - rx, cy - ry, alpha);
        blitCentered(tr, B.x + rx, cy - ry, alpha);
        blitCentered(bl, B.x - rx, cy + ry, alpha);
        blitCentered(br, B.x + rx, cy + ry, alpha);
      }
    },
  });

  // ---------------------------------------------------------------- 7. hold & 8. hold-monster

  function holdBandSprite(rx, thick, front, runes, pulse) {
    rx = clampPx(rx, 7, 38);
    const ry = Math.max(2, Math.round(rx * 0.25));
    const W = rx * 2 + 8;
    const H = ry * 2 + thick + 8;
    const cx = (W - 1) / 2;
    const cy = (H - 1) / 2;
    return k.sprite(
      `b68:hold:${rx}:${thick}:${front ? 1 : 0}:${runes ? 1 : 0}:${pulse}`,
      W,
      H,
      HOLD,
      set => {
        for (let x = 1; x < W - 1; x++) {
          const ox = x - cx;
          if (Math.abs(ox) > rx) continue;
          const u = ox / rx;
          const arcY = Math.sqrt(Math.max(0, 1 - u * u)) * ry * (front ? 1 : -1);
          const y0 = Math.round(cy + arcY - (thick - 1) * 0.5);
          const y1 = y0 + thick - 1;
          for (let y = y0; y <= y1; y++) {
            if (y < 1 || y >= H - 1) continue;
            const topRow = y === y0;
            const botRow = y === y1;
            const center = Math.abs(u) < 0.55;
            let col = front ? (topRow ? 4 : botRow ? 2 : 3) : 2;
            if (front && pulse && topRow && center) col = 5;
            set(x, y, col);
          }
        }
        // Small carved rune marks along the front of thicker Hold Monster bands
        if (front && runes) {
          const marks = [-0.54, 0, 0.54];
          for (let i = 0; i < marks.length; i++) {
            const u = marks[i];
            const mx = Math.round(cx + u * rx);
            const my = Math.round(cy + Math.sqrt(Math.max(0, 1 - u * u)) * ry);
            // Tiny dark-recessed rune flanked by crisp bright-white ticks
            set(mx, my - 1, 5);
            set(mx, my, pulse ? 5 : 4);
            set(mx, my + 1, 5);
            if (i === 1) {
              set(mx - 1, my, 5);
              set(mx + 1, my, 5);
            } else {
              set(mx - 1, my - 1, 4);
              set(mx + 1, my + 1, 4);
            }
          }
        }
      },
      true,
    );
  }

  function drawHoldBands(s, thick, runes, period) {
    if (s.linger <= 0) return;
    const list = buffTargets(s);
    if (!list.length) return;
    const raw = Math.max(0, s.c.raw || 0);
    return { list, raw, pulse: Math.floor((raw / period) % 2), thick, runes };
  }

  // Hold Person: pale violet bands wrapped around the token, still, with a faint pulse.
  FX.lasting('hold', {
    linger(s) {
      const st = drawHoldBands(s, 2, false, 2000);
      if (!st) return;
      for (const trg of st.list) {
        const { span, F, B } = tokenGeom(trg);
        const rx = Math.round(9.5 * span);
        const backBand = holdBandSprite(rx, 2, false, false, 0);
        for (const h of [5, 10.5, 15.5]) {
          blitCentered(backBand, B.x, F.y - h * span, 0.5 * s.linger);
        }
      }
    },
    lingerAir(s) {
      const st = drawHoldBands(s, 2, false, 2000);
      if (!st) return;
      for (let ti = 0; ti < st.list.length; ti++) {
        const { span, F, B } = tokenGeom(st.list[ti]);
        const rx = Math.round(9.5 * span);
        const pulse = (st.pulse + ti) % 2;
        const frontBand = holdBandSprite(rx, 2, true, false, pulse);
        const alpha = (pulse ? 0.75 : 0.5) * s.linger;
        for (const h of [5, 10.5, 15.5]) {
          blitCentered(frontBand, B.x, F.y - h * span, alpha);
        }
      }
    },
  });

  // Hold Monster: thicker pale violet bands with small rune marks wrapped around the token, still, with a faint pulse.
  FX.lasting('hold-monster', {
    linger(s) {
      const st = drawHoldBands(s, 3, true, 2200);
      if (!st) return;
      for (const trg of st.list) {
        const { span, F, B } = tokenGeom(trg);
        const rx = Math.round(10.8 * span);
        const backBand = holdBandSprite(rx, 3, false, false, 0);
        for (const h of [5.5, 13.5]) {
          blitCentered(backBand, B.x, F.y - h * span, 0.5 * s.linger);
        }
      }
    },
    lingerAir(s) {
      const st = drawHoldBands(s, 3, true, 2200);
      if (!st) return;
      for (let ti = 0; ti < st.list.length; ti++) {
        const { span, F, B } = tokenGeom(st.list[ti]);
        const rx = Math.round(10.8 * span);
        const pulse = (st.pulse + ti) % 2;
        const frontBand = holdBandSprite(rx, 3, true, true, pulse);
        const alpha = (pulse ? 0.75 : 0.5) * s.linger;
        for (const h of [5.5, 13.5]) {
          blitCentered(frontBand, B.x, F.y - h * span, alpha);
        }
      }
    },
  });

  // ---------------------------------------------------------------- 9. armor-of-agathys

  function agathysCrustSprite(spanKey) {
    // Jagged frosty pale-blue crust hugging the token's outer left/right/shoulder contour, hollow inside.
    const sc = spanKey / 2;
    const W = clampPx(26 * sc, 22, 64);
    const H = clampPx(26 * sc, 22, 64);
    const cx = (W - 1) / 2;
    const cy = (H - 1) / 2;
    return k.sprite(
      `b68:agathys:${spanKey}`,
      W,
      H,
      AGATHYS,
      set => {
        for (const side of [-1, 1]) {
          for (let y = 3; y < H - 3; y++) {
            const ny = (y - cy) / (H * 0.43);
            if (Math.abs(ny) > 0.96) continue;
            // Crystalline stepped bevel along the outer crust
            const jag = Math.abs(((y * 3 + (side > 0 ? 1 : 0)) % 7) - 3) * 0.65 * sc;
            const innerR = W * 0.31 - ny * ny * (2.2 * sc);
            const outerR = innerR + 2.0 * sc + jag;
            const x0 = Math.round(cx + side * innerR);
            const x1 = Math.round(cx + side * outerR);
            const lo = Math.min(x0, x1);
            const hi = Math.max(x0, x1);
            for (let x = lo; x <= hi; x++) {
              if (x < 1 || x >= W - 1) continue;
              const edgeOut = side > 0 ? hi - x : x - lo;
              const col = edgeOut === 0 ? 5 : edgeOut <= 1 ? 4 : 3;
              set(x, y, col);
            }
          }
          // Jagged shoulder ice spur
          const sx = Math.round(cx + side * W * 0.36);
          const sy = Math.round(cy - H * 0.34);
          set(sx, sy, 4);
          set(sx + side, sy - 1, 5);
          set(sx + side * 2, sy - 2, 5);
          set(sx + side, sy, 4);
          set(sx, sy - 1, 3);
        }
        // Thin frosted lower rim bridging the boots
        for (let x = Math.round(cx - W * 0.28); x <= Math.round(cx + W * 0.28); x++) {
          if ((x + 1) % 3 === 0) continue;
          const y = Math.round(H - 3 - Math.abs(x - cx) * 0.12);
          set(x, y, x % 2 === 0 ? 4 : 3);
        }
      },
      true,
    );
  }

  function iceShardSprite(bright) {
    return k.sprite(
      `b68:shard:${bright ? 1 : 0}`,
      7,
      7,
      AGATHYS,
      set => {
        set(3, 1, bright ? 5 : 4);
        set(3, 2, 5);
        set(2, 3, 4);
        set(3, 3, 5);
        set(4, 3, 4);
        set(3, 4, 4);
        set(3, 5, 3);
      },
      true,
    );
  }

  // Armor of Agathys: a frosty pale-blue crust outline on the token with tiny ice shards glinting.
  FX.lasting('armor-of-agathys', {
    linger: noop,
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const shHi = iceShardSprite(true);
      const shLo = iceShardSprite(false);
      const spots = [
        [-10.2, -19.5],
        [10.2, -18.5],
        [-10.8, -8.5],
        [10.8, -9.5],
      ];
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const spanKey = clampPx(span * 2, 2, 6);
        const crust = agathysCrustSprite(spanKey);
        blitCentered(crust, B.x, F.y - 11.8 * span, 0.75 * s.linger);
        // Tiny ice shards glinting calmly in turn around the frost crust
        for (let i = 0; i < spots.length; i++) {
          const cyc = (raw / 2400 + i * 0.26 + ti * 0.19) % 1;
          if (cyc > 0.42) continue;
          const q = cyc / 0.42;
          const bright = q > 0.25 && q < 0.72;
          const sa = (bright ? 0.75 : 0.5) * s.linger;
          blitCentered(bright ? shHi : shLo, B.x + spots[i][0] * span, F.y + spots[i][1] * span, sa);
        }
      }
    },
  });

  // ---------------------------------------------------------------- 10. fire-shield

  function fireShieldTongueSprite(pal, chill, frame) {
    // Small 7x10 warm licking flame or curling chill frost wisp.
    const key = `b68:fshield:${pal[2]}:${pal[3]}:${chill ? 'c' : 'w'}:${frame}`;
    const WARM = [
      ['...3...', '..34...', '..343..', '.2454..', '.24542.', '..354..', '...4...'],
      ['..3....', '..43...', '.3443..', '.24542.', '.24542.', '..353..', '...4...'],
      ['....3..', '...34..', '..3443.', '.24542.', '.24542.', '..354..', '...4...'],
      ['...4...', '..343..', '.3454..', '.24542.', '..3542.', '..343..', '...3...'],
    ];
    const CHILL = [
      ['....4..', '...54..', '..453..', '.3454..', '..453..', '...43..', '..3....'],
      ['...5...', '..454..', '.3543..', '..454..', '...453.', '..34...', '...3...'],
      ['..4....', '..45...', '..354..', '.3454..', '..354..', '..34...', '....3..'],
      ['...4...', '..453..', '..3543.', '..454..', '.3453..', '..34...', '...3...'],
    ];
    const art = (chill ? CHILL : WARM)[frame % 4];
    return k.sprite(
      key,
      9,
      9,
      pal,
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

  function drawFireShieldLayer(s, front) {
    if (s.linger <= 0) return;
    const list = buffTargets(s);
    if (!list.length) return;
    const pal = ramp6(s.ramp);
    const chill = isChillRamp(s.ramp);
    const raw = Math.max(0, s.c.raw || 0);
    const tick = Math.floor(raw / 220);
    // Ring of small flames / frost wisps licking round the token's edge (center stays open).
    const offsets = front
      ? [
          [-10.2, -6.5, 0],
          [10.2, -6.5, 2],
          [-9.4, -15.5, 1],
          [9.4, -15.5, 3],
        ]
      : [
          [-7.5, -20.5, 2],
          [7.5, -20.5, 0],
          [0, -3.2, 1],
        ];
    const alpha = (front ? 0.75 : 0.5) * s.linger;
    for (let ti = 0; ti < list.length; ti++) {
      const { span, F, B } = tokenGeom(list[ti]);
      for (let i = 0; i < offsets.length; i++) {
        const [ox, oy, ph] = offsets[i];
        const f = (tick + ph + ti) % 4;
        const driftY = Math.sin((raw / 1100) * k.tau + i * 1.7 + ti) * 1.1;
        const driftX = chill ? Math.cos((raw / 1300) * k.tau + i * 1.5) * 0.9 : 0;
        const img = fireShieldTongueSprite(pal, chill, f);
        blitCentered(img, B.x + ox * span + driftX, F.y + oy * span + driftY, alpha);
      }
    }
  }

  // Fire Shield: small flames (warm) or frost wisps (chill, from s.ramp) licking round the token's edge.
  FX.lasting('fire-shield', {
    linger: s => drawFireShieldLayer(s, false),
    lingerAir: s => drawFireShieldLayer(s, true),
  });

  // ---------------------------------------------------------------- 11. polymorph

  function polySwirlRingSprite(rx, ry, rotIdx) {
    rx = clampPx(rx, 8, 42);
    ry = clampPx(ry, 4, 24);
    const W = rx * 2 + 10,
      H = ry * 2 + 10;
    const cx = (W - 1) / 2,
      cy = (H - 1) / 2;
    const spin = (rotIdx / 12) * k.tau;
    return k.sprite(
      `b68:poly-ring:${rx}:${ry}:${rotIdx}`,
      W,
      H,
      POLY,
      set => {
        // Two gently swirling pale-violet spiral arcs around the feet
        for (let arm = 0; arm < 2; arm++) {
          const baseA = spin + arm * Math.PI;
          const steps = 28;
          for (let i = 0; i <= steps; i++) {
            const u = i / steps; // 0 tail -> 1 leading head
            const a = baseA + u * Math.PI * 0.92;
            const rr = 0.76 + u * 0.28;
            const px = Math.round(cx + Math.cos(a) * rx * rr);
            const py = Math.round(cy + Math.sin(a) * ry * rr);
            const col = u > 0.8 ? 5 : u > 0.42 ? 4 : 3;
            set(px, py, col);
            if (u > 0.55) set(px, py - 1, u > 0.85 ? 5 : 4);
          }
        }
      },
      true,
    );
  }

  // Polymorph: a faint swirling violet ring at the feet and occasional pale sparkles to show the creature is transformed.
  FX.lasting('polymorph', {
    linger(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const rotIdx = Math.floor(((raw / 5200) % 1) * 12);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F } = tokenGeom(list[ti]);
        const rx = Math.round(11 * span);
        const ry = Math.round(5.8 * span);
        const ring = polySwirlRingSprite(rx, ry, (rotIdx + ti * 4) % 12);
        blitCentered(ring, F.x, F.y, 0.5 * s.linger);
      }
    },
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const seed = s.event.seed || 29;
      const spBig = sparkleSprite(POLY, 'poly', true);
      const spSmall = sparkleSprite(POLY, 'poly', false);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        for (let i = 0; i < 3; i++) {
          const period = 2700 + i * 430;
          const phase = raw / period + k.hash(i, seed + ti * 7, 3);
          const cyc = phase % 1;
          if (cyc > 0.38) continue;
          const q = cyc / 0.38;
          const slot = Math.floor(phase);
          const side = i % 2 === 0 ? -1 : 1;
          const sx = B.x + side * (7.5 + k.hash(slot, i, seed) * 4.5) * span;
          const sy = F.y - (5 + k.hash(slot, i + 5, seed) * 14) * span - q * 4 * span;
          const mid = q > 0.25 && q < 0.72;
          blitCentered(mid && i === 0 ? spBig : spSmall, sx, sy, (mid ? 0.75 : 0.5) * s.linger);
        }
      }
    },
  });

  // ---------------------------------------------------------------- 12. beacon-of-hope

  function beaconFlameSprite(frame) {
    // Small white flame-like beacon floating above the head, flickering softly across 4 calm frames.
    const FRAMES = [
      [
        '....5....',
        '....5....',
        '...454...',
        '...555...',
        '..45554..',
        '..45554..',
        '.4555554.',
        '.4555554.',
        '..45554..',
        '...454...',
        '....4....',
      ],
      [
        '...5.....',
        '...45....',
        '...554...',
        '...555...',
        '..45554..',
        '..45554..',
        '.4555554.',
        '.4555554.',
        '..45554..',
        '...454...',
        '....4....',
      ],
      [
        '....5....',
        '...55....',
        '..4554...',
        '..4555...',
        '..45554..',
        '.4555554.',
        '.4555554.',
        '..45554..',
        '..45554..',
        '...454...',
        '....4....',
      ],
      [
        '.....5...',
        '....54...',
        '...455...',
        '...555...',
        '..45554..',
        '..45554..',
        '.4555554.',
        '.4555554.',
        '..45554..',
        '...454...',
        '....4....',
      ],
    ];
    const art = FRAMES[frame % 4];
    return k.sprite(
      `b68:beacon:${frame % 4}`,
      11,
      13,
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

  // Beacon of Hope: a small white flame-like beacon floating above the head, flickering softly.
  FX.lasting('beacon-of-hope', {
    linger: noop,
    lingerAir(s) {
      if (s.linger <= 0) return;
      const list = buffTargets(s);
      if (!list.length) return;
      const raw = Math.max(0, s.c.raw || 0);
      const tick = Math.floor(raw / 260);
      for (let ti = 0; ti < list.length; ti++) {
        const { span, F, B } = tokenGeom(list[ti]);
        const hover = Math.sin((raw / 2600) * k.tau + ti * 1.3) * 1.1;
        const img = beaconFlameSprite((tick + ti) % 4);
        blitCentered(img, B.x, F.y - 29 * span + hover, 0.75 * s.linger);
      }
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
