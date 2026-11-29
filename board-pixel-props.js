/* Hand-painted props: integer raster kit, base art -> quarter turn -> silhouette -> hard shadow. */
(function (root) {
  'use strict';
  const PX = 32,
    margin = 3,
    OUTLINE = '#25282a',
    SHADOW = '#34352e';
  const palettes = {
    woodLight: [OUTLINE, '#65482f', '#8b623c', '#b18a53', '#d5b578'],
    woodDark: [OUTLINE, '#3b2b24', '#59402c', '#7b5938', '#a17a50'],
    stone: [OUTLINE, '#41494b', '#626c6c', '#89918a', '#b2b5a3'],
    iron: [OUTLINE, '#303b40', '#4b595e', '#798789', '#afb9b0'],
    brass: [OUTLINE, '#64502e', '#9a763a', '#ceaa60', '#edcf87'],
    clothRed: [OUTLINE, '#482d35', '#713c43', '#9b5052', '#c57b70'],
    clothBlue: [OUTLINE, '#263e49', '#365d70', '#537f94', '#8db3bd'],
    clothGreen: [OUTLINE, '#2c4033', '#456044', '#718253', '#a5b075'],
    clothWhite: [OUTLINE, '#747666', '#a6a58f', '#d4d3bb', '#eeead3'],
    clothBrown: [OUTLINE, '#49392f', '#72543c', '#9b7953', '#c3a578'],
    straw: [OUTLINE, '#756037', '#a28a4c', '#c4ae69', '#e0ce8d'],
    leather: [OUTLINE, '#443029', '#694331', '#91623f', '#b78d59'],
    bone: [OUTLINE, '#6d6655', '#9d957b', '#c9c2a4', '#eeead3'],
    water: [OUTLINE, '#233f5b', '#386781', '#6997ac', '#a3cbd1'],
    fire: [OUTLINE, '#783c26', '#b55a2b', '#e69740', '#f5ce76'],
    glass: [OUTLINE, '#2c4849', '#497477', '#83a9a5', '#c6d9c6'],
    foliage: [OUTLINE, '#2c4033', '#456044', '#718253', '#a5b075'],
  };
  palettes.gold = palettes.brass;
  for (const ramp of Object.values(palettes)) Object.freeze(ramp);
  Object.freeze(palettes);
  const definitions = new Map(),
    sprites = new Map();
  const hash = (a, b = 0, c = 0) => {
    let n = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1442695041);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  function noise(x, y, seed = 0) {
    const ix = Math.floor(x),
      iy = Math.floor(y),
      u = x - ix,
      v = y - iy;
    const mix = (a, b, t) => a + (b - a) * t;
    return mix(
      mix(hash(ix, iy, seed), hash(ix + 1, iy, seed), u),
      mix(hash(ix, iy + 1, seed), hash(ix + 1, iy + 1, seed), u),
      v,
    );
  }
  function shade(color, step = 0) {
    for (const ramp of Object.values(palettes)) {
      const i = ramp.indexOf(color);
      if (i >= 0) return ramp[Math.max(0, Math.min(4, i + Math.round(step)))];
    }
    throw new Error('Color fuera de las rampas: ' + color);
  }
  const image = (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) });
  function put(img, x, y, color) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('Coordenada no finita');
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= img.width || y >= img.height) throw new Error(`Píxel fuera del sprite: ${x},${y}`);
    if (!/^#[\da-f]{6}$/i.test(color)) throw new Error('Usá colores hex de seis dígitos');
    const n = parseInt(color.slice(1), 16);
    img.data.set([n >> 16, (n >> 8) & 255, n & 255, 255], (y * img.width + x) * 4);
  }
  function kitFor(img, seed) {
    const px = (x, y, color) => put(img, x, y, color);
    const rect = (x, y, w, h, color) => {
      x = Math.round(x);
      y = Math.round(y);
      for (let j = 0; j < Math.round(h); j++) for (let i = 0; i < Math.round(w); i++) px(x + i, y + j, color);
    };
    const line = (x0, y0, x1, y1, color) => {
      x0 = Math.round(x0);
      y0 = Math.round(y0);
      x1 = Math.round(x1);
      y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0),
        dy = -Math.abs(y1 - y0),
        sx = x0 < x1 ? 1 : -1,
        sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        px(x0, y0, color);
        if (x0 === x1 && y0 === y1) break;
        const e = 2 * err;
        if (e >= dy) {
          err += dy;
          x0 += sx;
        }
        if (e <= dx) {
          err += dx;
          y0 += sy;
        }
      }
    };
    const ellipse = (cx, cy, rx, ry, color, ring = 0) => {
      if (!(rx > 0 && ry > 0)) throw new Error('Radios inválidos');
      for (let y = Math.ceil(cy - ry); y <= Math.floor(cy + ry); y++)
        for (let x = Math.ceil(cx - rx); x <= Math.floor(cx + rx); x++) {
          const outer = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
          const inner =
            rx > ring && ry > ring ? ((x - cx) / (rx - ring)) ** 2 + ((y - cy) / (ry - ring)) ** 2 : Infinity;
          if (outer <= 1 && (!ring || inner >= 1)) px(x, y, color);
        }
    };
    const disc = (x, y, r, color) => ellipse(x, y, r, r, color);
    const poly = (points, color) => {
      const xs = points.map(p => p[0]),
        ys = points.map(p => p[1]);
      for (let y = Math.ceil(Math.min(...ys)); y <= Math.floor(Math.max(...ys)); y++)
        for (let x = Math.ceil(Math.min(...xs)); x <= Math.floor(Math.max(...xs)); x++) {
          let inside = false;
          for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
            const [a, b] = points[i],
              [c, d] = points[j];
            if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside;
          }
          if (inside) px(x, y, color);
        }
      points.forEach((p, i) => line(...p, ...points[(i + 1) % points.length], color));
    };
    const planks = (x, y, w, h, ramp = palettes.woodLight, vertical = false, seam = 6) => {
      rect(x, y, w, h, ramp[2]);
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const along = vertical ? j : i,
            across = vertical ? i : j;
          if (across % seam === 0) px(x + i, y + j, ramp[1]);
          else if (across % seam === 1) px(x + i, y + j, ramp[3]);
          else if (hash(Math.floor(along / 4), across, seed) > 0.85) px(x + i, y + j, ramp[1]);
        }
      line(x, y, x + w - 1, y, ramp[4]);
      line(x, y, x, y + h - 1, ramp[3]);
      line(x, y + h - 1, x + w - 1, y + h - 1, ramp[1]);
    };
    const stoneBlock = (x, y, w, h, ramp = palettes.stone) => {
      rect(x, y, w, h, ramp[2]);
      rect(x, y, w, 2, ramp[3]);
      rect(x, y, 1, h, ramp[4]);
      rect(x + w - 2, y + 2, 2, h - 2, ramp[1]);
      rect(x + 1, y + h - 2, w - 1, 2, ramp[1]);
    };
    const rivet = (x, y, ramp = palettes.iron) => {
      rect(x, y, 2, 2, ramp[1]);
      px(x, y, ramp[4]);
    };
    const metalBand = (x, y, w, h, ramp = palettes.iron) => {
      rect(x, y, w, h, ramp[2]);
      line(x, y, x + w - 1, y, ramp[3]);
      line(x, y + h - 1, x + w - 1, y + h - 1, ramp[1]);
      rivet(x + 1, y + 1, ramp);
      if (w > 6) rivet(x + w - 3, y + 1, ramp);
    };
    const cloth = (x, y, w, h, ramp = palettes.clothRed) => {
      rect(x, y, w, h, ramp[2]);
      line(x, y, x + w - 1, y, ramp[4]);
      for (let i = 3; i < w - 1; i += 6) {
        line(x + i, y + 2, x + i, y + h - 1, ramp[1]);
        line(x + i - 1, y + 2, x + i - 1, y + h - 2, ramp[3]);
      }
    };
    const glow = (x, y, r, ramp = palettes.fire) => {
      ellipse(x, y, r + 2, r + 2, ramp[2], 1);
      disc(x, y, r, ramp[4]);
    };
    return Object.freeze({
      px,
      rect,
      line,
      disc,
      ellipse,
      poly,
      hash,
      noise,
      shade,
      palettes,
      planks,
      stoneBlock,
      metalBand,
      rivet,
      cloth,
      glow,
    });
  }
  function rotate(src, rot) {
    rot &= 3;
    const out = image(rot % 2 ? src.height : src.width, rot % 2 ? src.width : src.height);
    for (let y = 0; y < src.height; y++)
      for (let x = 0; x < src.width; x++) {
        const [a, b] =
          rot === 1
            ? [src.height - 1 - y, x]
            : rot === 2
              ? [src.width - 1 - x, src.height - 1 - y]
              : rot === 3
                ? [y, src.width - 1 - x]
                : [x, y];
        out.data.set(src.data.subarray((y * src.width + x) * 4, (y * src.width + x) * 4 + 4), (b * out.width + a) * 4);
      }
    return out;
  }
  function outline(src) {
    const out = image(src.width, src.height);
    out.data.set(src.data);
    for (let y = 0; y < src.height; y++)
      for (let x = 0; x < src.width; x++) {
        if (!src.data[(y * src.width + x) * 4 + 3]) continue;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const a = x + dx,
              b = y + dy;
            if (a < 0 || b < 0 || a >= src.width || b >= src.height) throw new Error('Contorno fuera del sprite');
            if (!src.data[(b * src.width + a) * 4 + 3]) put(out, a, b, OUTLINE);
          }
      }
    return out;
  }
  function register(id, def) {
    if (typeof id !== 'string' || !root.BoardProps?.CATALOG.some(p => p.id === id))
      throw new Error('Prop desconocido: ' + id);
    if (definitions.has(id)) throw new Error('Prop repetido: ' + id);
    if (!def || typeof def.draw !== 'function' || Object.keys(def).some(k => k !== 'draw'))
      throw new Error('Se requiere { draw(s, kit) }');
    definitions.set(id, Object.freeze({ draw: def.draw }));
  }
  // Uncached on purpose: the checker compares independent executions, never cache hits.
  function render(id, rot = 0) {
    const def = definitions.get(id),
      p = root.BoardProps?.get(id);
    if (!def || !p) return null;
    const W = p.w * PX + margin * 2,
      H = p.h * PX + margin * 2;
    const seed = [...id].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 17) >>> 0;
    const base = image(W, H);
    const result = def.draw(
      Object.freeze({ w: p.w, h: p.h, W, H, margin, id, light: p.light, seed }),
      kitFor(base, seed),
    );
    if (result && typeof result.then === 'function') throw new Error('El dibujo debe ser sincrónico');
    const turned = rotate(base, rot),
      edged = outline(turned);
    if (!p.flat) {
      for (let y = 0; y < turned.height; y++)
        for (let x = 0; x < turned.width; x++) {
          if (!turned.data[(y * turned.width + x) * 4 + 3]) continue;
          const a = x + 2,
            b = y + 2;
          if (a >= turned.width || b >= turned.height) throw new Error('Sombra fuera del sprite');
          if (!edged.data[(b * turned.width + a) * 4 + 3]) put(edged, a, b, SHADOW);
        }
    }
    return edged;
  }
  function sprite(id, rot = 0) {
    if (!definitions.has(id)) return null;
    rot &= 3;
    const key = id + ':' + rot;
    if (sprites.has(key)) return sprites.get(key);
    const img = render(id, rot),
      c =
        typeof OffscreenCanvas !== 'undefined'
          ? new OffscreenCanvas(img.width, img.height)
          : document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d'),
      data = ctx.createImageData(img.width, img.height);
    data.data.set(img.data);
    ctx.putImageData(data, 0, 0);
    sprites.set(key, c);
    return c;
  }
  const api = {
    PX,
    margin,
    palettes,
    register,
    has: id => definitions.has(id),
    ids: () => [...definitions.keys()],
    render,
    sprite,
    rotate,
    outline,
  };
  if (typeof module !== 'undefined') module.exports = api;
  root.BoardPixelProps = api;
})(typeof window !== 'undefined' ? window : globalThis);
