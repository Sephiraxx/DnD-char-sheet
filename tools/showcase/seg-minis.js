// Native-density captures of the real editor; compose only downsamples these pixels.
const L = require('./lib.js');
const fs = require('fs');
const path = require('path');
module.exports = async (browser, base, out) => {
  const ctx = await L.recordingContext(browser, base, {
    viewport: { width: 560, height: 450 },
    deviceScaleFactor: 3,
  });
  const page = await ctx.newPage();
  await page.addInitScript(() => localStorage.setItem('dnd-entered-v1', '1'));
  await page.goto(base + 'app.html');
  await page.waitForFunction(() => typeof CharacterStorage !== 'undefined');
  await page.evaluate(
    s => {
      const id = CharacterStorage.add(Rules.validate(s));
      localStorage.setItem('dnd-party-active-v1', id);
    },
    L.sheet('Lyra', 'wizard', 'Elfo · alto', 11),
  );
  await page.goto(base + 'app.html?abrir#character');
  await page.locator('.sheet-character [data-action=persona-mini]').click();
  await page.locator('[data-mini-view=front][aria-pressed=true]').waitFor();
  await page.locator('#dialog-form select[name=hair]').selectOption('braid');
  await page.locator('#dialog-form select[name=headwear]').selectOption('none');
  await page.locator('#dialog-form input[name=facing]').fill('0');
  await page.getByRole('button', { name: 'Pintar', exact: true }).click();
  await page.evaluate(async () => {
    await Miniatures.loadTerrainArt();
    document.querySelector('#modal .ui-dialog-body').scrollTop = 76;
  });
  await L.ready(page);
  const points = await page.evaluate(() => {
    const form = document.querySelector('#dialog-form'),
      canvas = document.querySelector('#mini-preview');
    const model = Miniatures.clean({
      ...Object.fromEntries(new FormData(form)),
      facing: Number(form.elements.facing.value),
      height: Number(form.elements.height.value),
    });
    const temp = document.createElement('canvas');
    temp.width = temp.height = 360;
    const p = Miniatures.drawPixel(temp.getContext('2d'), model, 360, { view: 'front' });
    const f = p.figure,
      hits = f.miniSurface.hits,
      rows = [];
    for (let y = Math.floor(f.height * 0.55); y < f.height * 0.81; y++) {
      let best = [],
        run = [];
      for (let x = 0; x < f.width; x++) {
        const hit = hits[y * f.width + x];
        if (hit && /robe|cloak|vestments/.test(hit[0])) run.push(x);
        else {
          if (run.length > best.length) best = run;
          run = [];
        }
      }
      if (run.length > best.length) best = run;
      if (best.length >= 4) rows.push({ y, xs: best });
    }
    if (rows.length < 5)
      throw Error('No broad robe surface: ' + [...new Set(hits.filter(Boolean).map(h => h[0]))].join(','));
    const r = canvas.getBoundingClientRect(),
      fit = Math.min(r.width / 360, r.height / 360);
    return [0.15, 0.5, 0.85].map(t => {
      const { y, xs } = rows[Math.floor((rows.length - 1) * t)];
      return xs.map(x => ({
        x: r.left + (r.width - 360 * fit) / 2 + (p.x + (x + 0.5 - p.left) * p.scale) * fit,
        y: r.top + (r.height - 360 * fit) / 2 + (p.y + (y + 0.5 - p.top) * p.scale) * fit,
      }));
    });
  });
  const frames = path.join(out, 'minis-' + Date.now());
  fs.mkdirSync(frames);
  const cdp = await ctx.newCDPSession(page);
  const { visualViewport } = await cdp.send('Page.getLayoutMetrics');
  const clip = {
    x: visualViewport.pageX,
    y: visualViewport.pageY + 25,
    width: 560 / visualViewport.scale,
    height: 315 / visualViewport.scale,
    scale: visualViewport.scale * 3,
  };
  const samples = [],
    start = Date.now();
  let running = true;
  const capture = (async () => {
    while (running) {
      const at = Date.now() - start,
        file = path.join(frames, String(samples.length).padStart(4, '0') + '.png');
      const shot = await cdp.send('Page.captureScreenshot', {
        format: 'png',
        optimizeForSpeed: true,
        clip,
        captureBeyondViewport: false,
      });
      fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
      samples.push({ at, file });
      await page.waitForTimeout(Math.max(0, 66 - (Date.now() - start - at)));
    }
  })();
  try {
    await page.waitForTimeout(650);
    for (let i = 0; i < points.length; i++) {
      // The existing color control and pointer events paint every pixel, progressively.
      await page.locator('[data-mini-paint-color]').evaluate((input, color) => {
        input.value = color;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }, ['#ff3366', '#39b9be', '#f3d75b'][i]);
      const stroke = points[i];
      await page.mouse.move(stroke[0].x, stroke[0].y, { steps: 8 });
      await page.mouse.down();
      for (const p of stroke) {
        await page.mouse.move(p.x, p.y, { steps: 2 });
        await page.waitForTimeout(105);
      }
      await page.mouse.up();
      await page.waitForTimeout(260);
    }
    await page.waitForFunction(() => parseInt(document.querySelector('[data-mini-paint-count]').textContent) >= 12);
    await page.waitForTimeout(500);
    // Rotate with the visible, real range control without scrolling away from the figure.
    const slider = await page.locator('input[name=facing]').boundingBox();
    await page.mouse.move(slider.x + 8, slider.y + slider.height / 2);
    await page.mouse.down();
    await page.mouse.move(slider.x + slider.width * 0.28, slider.y + slider.height / 2, { steps: 24 });
    await page.mouse.up();
    await page.waitForTimeout(850);
    // These existing controls are below the camera; do not auto-scroll on activation.
    await page.getByRole('button', { name: 'Pintar', exact: true }).dispatchEvent('click');
    await page.getByRole('button', { name: 'Vista de tablero', exact: true }).dispatchEvent('click');
    await page.locator('.mini-board-compare').waitFor({ state: 'visible' });
    await page.evaluate(() => (document.querySelector('#modal .ui-dialog-body').scrollTop = 0));
    await page.waitForTimeout(3600);
  } finally {
    running = false;
    await capture;
    await ctx.close();
  }
  const duration = (Date.now() - start) / 1000;
  const file = path.join(frames, 'capture.ffconcat');
  fs.writeFileSync(
    file,
    'ffconcat version 1.0\n' +
      samples
        .map(
          (s, i) =>
            `file '${path.basename(s.file)}'\nduration ${((samples[i + 1]?.at ?? duration * 1000) - s.at) / 1000}\n`,
        )
        .join('') +
      `file '${path.basename(samples.at(-1).file)}'\n`,
  );
  return { file, from: 0, to: duration };
};
