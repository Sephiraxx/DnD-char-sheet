const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function setup() {
  const warnings = [];
  let pixels = 0;
  const ctx = new Proxy(
    {
      fillRect() {
        pixels++;
      },
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    },
    { get: (target, key) => target[key] || (() => {}) },
  );
  const g = vm.createContext({
    console: { warn: (...args) => warnings.push(args) },
    OffscreenCanvas: class {
      constructor(w, h) {
        this.width = w;
        this.height = h;
      }
      getContext() {
        return ctx;
      }
    },
  });
  for (const file of ['board-spells.js', 'board-pixel-fx.js', 'board-spell-fx.js'])
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), g);
  const fx = g.BoardPixelFX;
  const event = { id: 'bless', kind: 'buff', started: 0, targets: ['ally'] };
  const pose = {
    base: { x: 2, y: 3, span: 1 },
    hand: { x: 2, y: 2.4 },
    target: { x: 4, y: 3 },
    targets: [{ id: 'ally', x: 4, y: 2.4, baseX: 4, baseY: 3, span: 1 }],
    area: { kind: 'circle', feet: 10, self: true, x: 2, y: 3 },
    linger: 1,
    fogAlpha: 0.8,
  };
  const grid = { feet: 5 };
  const draw = (layer, e = event, p = pose, now = 500) =>
    fx[{ ground: 'drawGround', air: 'drawAir', fog: 'drawFog' }[layer]](ctx, e, p, now, grid, true);
  return { g, fx, event, pose, ctx, grid, draw, warnings, pixels: () => pixels };
}

const layers = { ground: 'linger', air: 'lingerAir', fog: 'fog' };

test('lasting lookup resolves each layer separately in the documented order', () => {
  for (const [layer, hook] of Object.entries(layers)) {
    for (let winner = 0; winner < 4; winner++) {
      const { fx, draw, event } = setup();
      const calls = [];
      const hooks = Array.from({ length: 4 }, (_, i) => ({ [hook]: () => calls.push(i) }));
      fx.register(event.id, { cast: false, beats: () => [], air() {}, ...(winner <= 1 ? hooks[1] : {}) });
      fx.register('kind:buff', { ...(winner <= 3 ? hooks[3] : {}) });
      if (winner <= 2) fx.lasting('kind:buff', hooks[2]);
      if (winner === 0) fx.lasting(event.id, hooks[0]);
      assert.equal(fx.lingers(event, layer), true);
      draw(layer);
      assert.deepEqual(calls, [winner], `${layer}: source ${winner}`);
    }
  }
});

test('an own cast keeps its timing and hooks while missing lasting layers fall back to its kind', () => {
  const { fx, event, draw } = setup();
  const calls = [];
  fx.register('kind:buff', {
    travel: 2500,
    beats() {
      assert.fail('fallback beats must not replace own beats');
    },
    air() {
      assert.fail('fallback air must not replace own air');
    },
    linger: () => calls.push('kind loop'),
    lingerAir: () => calls.push('kind air loop'),
  });
  fx.register(event.id, {
    cast: false,
    travel: 40,
    beats: () => [],
    air: () => calls.push('own air'),
    linger: () => calls.push('own loop'),
  });
  assert.equal(fx.timing(event).travel, 40);
  assert.equal(fx.lingers(event, 'air'), true);
  assert.equal(fx.lingers(event, 'fog'), false);
  draw('ground');
  draw('air');
  assert.deepEqual(calls, ['own loop', 'own air', 'kind air loop']);
});

test('lasting registration works in either load order, after planning, and merges separate layers', () => {
  for (const lastingFirst of [false, true]) {
    const { fx, event, draw } = setup();
    const calls = [];
    const cast = () => fx.register(event.id, { cast: false, beats: () => [], air: () => calls.push('cast') });
    const loop = () => fx.lasting(event.id, { linger: () => calls.push('loop') });
    if (lastingFirst) {
      loop();
      cast();
    } else {
      cast();
      fx.timing(event);
      loop();
    }
    fx.lasting(event.id, { lingerAir: () => calls.push('air loop') });
    draw('ground');
    draw('air');
    fx.lasting(event.id, { linger: () => calls.push('replacement') });
    draw('ground');
    assert.deepEqual(calls, ['loop', 'cast', 'air loop', 'replacement']);
  }
  const { fx } = setup();
  fx.lasting('only-lasting', { linger() {} });
  assert.ok(fx.ids.includes('only-lasting'));
  assert.equal(fx.handles({ id: 'only-lasting', kind: 'utility' }), true);
});

test('lasting hooks wait for impact, honor expiration, and receive fog opacity and DM state', () => {
  const { fx, event, pose, draw } = setup();
  const scenes = [];
  fx.register(event.id, { cast: false, travel: 100, beats: () => [], air() {} });
  for (const hook of Object.values(layers)) fx.lasting(event.id, { [hook]: s => scenes.push(s) });
  for (const layer of Object.keys(layers)) {
    draw(layer, event, pose, 399);
    draw(layer, event, { ...pose, linger: 0 }, 500);
  }
  assert.equal(scenes.length, 0);
  for (const layer of Object.keys(layers)) draw(layer, event, { ...pose, linger: 0.5 });
  assert.equal(scenes.length, 3);
  for (const [i, s] of scenes.entries()) {
    assert.equal(s.linger, 0.5);
    assert.equal(s.pose.linger, 0.5);
    assert.equal(s.fogAlpha, 0.8);
    assert.equal(s.dm, i === 2);
  }
});

test('a failing lasting hook reports once, disables all its lasting layers, and preserves casts and other spells', () => {
  for (const [layer, hook] of Object.entries(layers)) {
    for (const source of ['own', 'separate', 'kind', 'kind-separate']) {
      const { fx, event, draw, warnings } = setup();
      let casts = 0;
      let loops = 0;
      const broken = {
        [hook]: () => {
          throw new Error('broken loop');
        },
      };
      fx.register(event.id, { cast: false, beats: () => [], air: () => casts++, ...(source === 'own' ? broken : {}) });
      if (source === 'separate') fx.lasting(event.id, broken);
      if (source === 'kind') fx.register('kind:buff', broken);
      if (source === 'kind-separate') fx.lasting('kind:buff', broken);
      draw(layer);
      fx.lasting(event.id, { linger: () => loops++, lingerAir: () => loops++, fog: () => loops++ });
      for (const layer of Object.keys(layers)) draw(layer);
      draw('air');
      assert.equal(loops, 0);
      assert.equal(casts, layer === 'air' ? 3 : 2);
      assert.equal(warnings.length, 1);
      assert.match(warnings[0].join(' '), /BoardPixelFX.*bless.*lasting.*broken loop/);
      assert.equal(fx.failed.has(event.id), true);
      assert.equal(fx.handles(event), true);
      const other = { ...event, id: 'haste', _px: undefined };
      fx.lasting(other.id, { [hook]: () => loops++ });
      draw(layer, other);
      assert.equal(loops, 1);
    }
  }
});

test('cast failures still report and disable the broken definition', () => {
  const { fx, event, draw, warnings } = setup();
  fx.register(event.id, {
    cast: false,
    beats: () => [],
    air: () => {
      throw new Error('broken cast');
    },
  });
  draw('air');
  assert.equal(fx.failed.has(event.id), true);
  assert.equal(fx.handles(event), false);
  assert.equal(warnings.length, 1);
});

test('all five class auras draw only lasting hooks immediately, with a following pose and no cast reactions', () => {
  const { fx, g, pose, draw, pixels } = setup();
  const scenes = [];
  const never = () => assert.fail('class auras must not evaluate cast hooks');
  for (const id of Object.keys(g.BoardSpells.featureAuras)) {
    fx.register(id, { travel: never, beats: never, end: never, ground: never, air: never, reach: never, flash: never });
    for (const hook of Object.values(layers)) fx.lasting(id, { [hook]: s => scenes.push(s) });
    const event = { id, kind: 'aura-persistent', started: 0, targets: [], featureAura: true };
    for (const now of [0, 150, 310, 10000]) {
      const following = { ...pose, area: { ...pose.area, x: 8, y: 6 } };
      for (const layer of Object.keys(layers)) draw(layer, event, following, now);
      assert.equal(scenes.at(-1).area, following.area);
      assert.equal(scenes.at(-1).pose, following);
      assert.equal(scenes.at(-1).linger, 1);
      assert.equal(fx.clock(event, now).t, now, 'no hitstop');
      assert.equal(event._px.hits.length, 0);
      assert.equal(event._px.freezes.length, 0);
      assert.equal(fx.reaction(event, 'ally', now).x, 0);
      assert.equal(fx.reaction(event, 'ally', now).y, 0);
      const shake = fx.shake(event, now);
      assert.equal(shake?.x || 0, 0);
      assert.equal(shake?.y || 0, 0);
      assert.equal(fx.flash(event, now), null);
    }
    const count = scenes.length;
    for (const layer of Object.keys(layers)) draw(layer, event, { ...pose, linger: 0 }, 10001);
    assert.equal(scenes.length, count);
  }
  assert.equal(scenes.length, 5 * 4 * 3);
  assert.equal(pixels(), 0, 'no default cast circle or hand charge');
});

test('the Halo of Spores strike still uses its ordinary cast definition', () => {
  const { fx, draw } = setup();
  let casts = 0;
  fx.register('halo-of-spores', { cast: false, beats: () => [], air: () => casts++ });
  draw('air', { id: 'halo-of-spores', kind: 'strike', started: 0, targets: [] });
  assert.equal(casts, 1);
});
