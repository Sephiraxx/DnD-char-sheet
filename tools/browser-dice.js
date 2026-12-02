const fs = require('node:fs');
const path = require('node:path');
const evidenceDir = path.join(__dirname, '../.tmp-test/dice');
const throws = page => page.locator('.board-dice-throw');
const roll = (page, id) => page.locator(`.board-dice-throw[data-event="${id}"]`);
const readDice = async group => JSON.parse(await group.getAttribute('data-dice'));
const dieValues = async group => (await readDice(group)).map(d => [d.die, Number(d.face)]);
const settled = group => group.and(group.page().locator('[data-settled=true]'));
const diceCanvas = group => group.locator('.board-dice-canvas');
const waitForBubbles = page =>
  page.waitForFunction(() => performance.now() - (checksBubbleTexts.at(-1)?.at ?? -Infinity) > 250);

module.exports = async function boardDice({ browser, check, dm, player, other, feed, post }) {
  await dm.evaluate(() => UIStyle.set('clean'));
  await other.evaluate(() => UIStyle.set('pixel'));
  await Promise.all([dm, other].map(waitForBubbles));
  for (const page of [dm, other]) await page.evaluate(() => (checksBubbleTexts.length = 0));
  await dm.evaluate(() => {
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    window.diceInks = new Map();
    window.restoreDiceInks = () => (CanvasRenderingContext2D.prototype.fillText = fillText);
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      const { event, settled } = this.canvas.parentElement?.dataset || {};
      if (this.canvas.classList.contains('board-dice-canvas') && settled === 'true') {
        if (!diceInks.has(event)) diceInks.set(event, new Set());
        diceInks.get(event).add(this.globalAlpha);
      }
      return fillText.apply(this, args);
    };
  });
  await player.evaluate(() =>
    actions['attack-open']({ dataset: { id: Attacks.options(state).find(i => !i.unarmed).id, mode: 'action' } }),
  );
  await player.locator('#dialog-form [name=target]').selectOption('goblin');
  await player
    .locator('#dialog-form label')
    .filter({ has: player.locator('[name=adv][value=adv]') })
    .click();
  await player.locator('#dialog-form button[type=submit]').click();
  await dm.locator('.board-dice-throw[data-token=t1][data-settled=false]').waitFor();
  const attack = feed.find(e => e.kind === 'roll' && e.payload.boardOnly && e.payload.label.startsWith('Ataque con '));
  const expected = attack.payload.rolls.map(v => [20, v]);
  const [remoteDM, remotePlayer] = [roll(dm, attack.id), roll(other, attack.id)];
  await remotePlayer.waitFor();
  const moving = (await remoteDM.getAttribute('data-settled')) === 'false';
  check(
    'Dados: el ataque apuntado con ventaja lanza dos d20 cerca de Lyra en las pantallas del DM y otro jugador',
    [await dieValues(remoteDM), await dieValues(remotePlayer)].every(
      got => JSON.stringify(got) === JSON.stringify(expected),
    ) &&
      (await remoteDM.getAttribute('data-token')) === 't1' &&
      (await remotePlayer.getAttribute('data-token')) === 't1' &&
      moving,
  );
  const showedTotal = (page, total) => page.evaluate(n => checksBubbleTexts.some(x => x.text === String(n)), total);
  const showedEarly = await showedTotal(dm, attack.payload.total);
  await Promise.all([remoteDM, remotePlayer].map(group => settled(group).waitFor()));
  const positions = await Promise.all([remoteDM, remotePlayer].map(group => group.getAttribute('data-positions')));
  check(
    'Dados: el mismo evento termina en las mismas posiciones del mundo en los dos tableros',
    positions[0] === positions[1] && JSON.parse(positions[0]).length === 2,
  );
  const alphas = await dm.evaluate(id => [...(diceInks.get(String(id)) || [])], attack.id);
  check(
    'Dados: el d20 descartado se atenúa al aterrizar y el conservado mantiene su opacidad',
    (await readDice(remoteDM)).filter(d => d.dropped).length === 1 &&
      alphas.some(a => a > 0.35 && a < 0.43) &&
      alphas.includes(1),
  );
  await dm.evaluate(() => restoreDiceInks());
  const canvases = await Promise.all(
    [remoteDM, remotePlayer].map(group =>
      diceCanvas(group).evaluate(canvas => {
        const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        return {
          style: canvas.dataset.style,
          painted: pixels.some((value, i) => i % 4 === 3 && value === 255),
          smoothing: canvas.getContext('2d').imageSmoothingEnabled,
        };
      }),
    ),
  );
  check(
    'Dados: Limpio dibuja caras iluminadas y Pixelado amplía el raster sin suavizado',
    canvases[0].style === 'clean' &&
      canvases[0].painted &&
      canvases[1].style === 'pixel' &&
      canvases[1].painted &&
      !canvases[1].smoothing,
  );
  await Promise.all(
    [dm, other].map(page =>
      page.waitForFunction(n => checksBubbleTexts.some(x => x.text === String(n)), attack.payload.total),
    ),
  );
  check('Dados: el total aparece en la burbuja de ambos tableros al aterrizar', !showedEarly);
  await remoteDM.waitFor({ state: 'detached' });
  check('Dados: la capa retira el lanzamiento después de la pausa y el fundido', (await remoteDM.count()) === 0);
  await player.evaluate(() => {
    document.getElementById('modal').close();
    RollUI.spell(spellById('fireball'));
  });
  await player.locator('[data-action=spell-roll-damage]').click();
  await dm.locator('.board-dice-throw[data-token=t1]').waitFor();
  const fireball = feed.find(e => e.kind === 'roll' && /Bola de fuego/i.test(e.payload.label));
  const got = await readDice(roll(dm, fireball.id));
  check(
    'Dados: Bola de fuego comparte ocho d6 de fuego con las caras del resultado',
    got.length === 8 && got.every((d, i) => d.die === 6 && +d.face === fireball.payload.rolls[i] && d.color === 'fire'),
  );
  await player.evaluate(() => document.getElementById('modal').close());
  const secret = await post(
    'dm',
    'roll-request',
    { type: 'skill', id: 'stealth', label: 'Sigilo privado', secret: true, dc: 16 },
    { target: 'c1' },
  );
  await player.evaluate(id => TableUI.answer(id), secret.id);
  await player.locator('.physical-dice summary').click();
  await player.locator('[name=myD20]').fill('14');
  await player.locator('#dialog-form button[type=submit]').click();
  const response = feed.find(e => e.kind === 'roll-response' && e.payload.requestId === secret.id);
  for (const page of [player, other])
    await page.evaluate(({ response, secret }) => Board.onRoll({ ...response, visibility: 'all' }, secret), {
      response,
      secret,
    });
  check(
    'Dados: el d20 físico de un pedido secreto solo aparece en el tablero del DM',
    response.visibility === 'dm' &&
      JSON.stringify(await dieValues(roll(dm, response.id))) === '[[20,14]]' &&
      (await roll(player, response.id).count()) === 0 &&
      (await roll(other, response.id).count()) === 0,
  );
  const hiddenInPreview = await dm.evaluate(async id => {
    const S = Board._state();
    const group = document.querySelector('[data-event="' + id + '"]');
    S.asPlayer = true;
    S.dirty = true;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const hidden = group.hidden;
    S.asPlayer = false;
    S.dirty = true;
    return hidden;
  }, response.id);
  check('Dados: al entrar en la vista de jugador se oculta la tirada secreta del DM', hiddenInPreview);
  const closeDock = dm.getByRole('button', { name: 'Cerrar panel', exact: true });
  if (await closeDock.isVisible()) await closeDock.click();
  const edit = dm.getByRole('button', { name: 'Editar mapa', exact: true });
  await edit.click();
  await dm.getByRole('button', { name: 'Ajustes del tablero', exact: true }).click();
  await dm.getByLabel('Efectos reducidos').check();
  await dm.keyboard.press('Escape');
  await other.emulateMedia({ reducedMotion: 'reduce' });
  await dm.evaluate(() => {
    const create = AudioContext.prototype.createBufferSource;
    const muted = Sound.muted();
    window.diceBursts = 0;
    window.restoreDiceSound = () => {
      AudioContext.prototype.createBufferSource = create;
      Sound.setMuted(muted);
    };
    AudioContext.prototype.createBufferSource = function () {
      diceBursts++;
      return create.call(this);
    };
    Sound.setMuted(false);
  });
  const stationary = await post('p1', 'roll', { characterId: 'c1', total: 7, dice: [{ die: 8, v: 7 }] });
  const staticGroups = [roll(dm, stationary.id), roll(other, stationary.id)];
  check(
    'Dados: Efectos reducidos y la preferencia del sistema muestran las caras sin movimiento',
    (
      await Promise.all(
        staticGroups.map(group =>
          group.evaluate(
            el =>
              el.dataset.settled === 'true' && el.getAnimations({ subtree: true }).every(a => a.effect.target === el),
          ),
        ),
      )
    ).every(Boolean),
  );
  const clattered = await dm.evaluate(() => {
    const clattered = diceBursts > 0;
    Sound.setMuted(true);
    diceBursts = 0;
    return clattered;
  });
  const percentile = await post('p1', 'roll', { characterId: 'c1', total: 100, dice: [{ die: 100, v: 100 }] });
  check(
    'Dados: el d100 muestra las decenas y unidades en dos d10',
    JSON.stringify((await readDice(roll(dm, percentile.id))).map(d => [d.die, d.face])) === '[[10,"00"],[10,"0"]]',
  );
  const offMap = { characterId: 'c3', total: 16, dice: [{ die: 20, v: 16 }] };
  const hidden = await post('p3', 'roll', offMap, { visibility: 'dm' });
  await other.evaluate(ev => Board.onRoll(ev), hidden);
  const publicRoll = await post('p3', 'roll', offMap);
  check(
    'Dados: sin ficha en el mapa, se usa el centro solo para una tirada visible',
    (await roll(other, hidden.id).count()) === 0 &&
      (await roll(other, publicRoll.id).evaluate(el => {
        const { x, y } = JSON.parse(el.dataset.anchor);
        const view = Board._state().view;
        return (
          Math.abs(view.x + x * view.s - el.clientWidth / 2) < 1 &&
          Math.abs(view.y + y * view.s - el.clientHeight / 2) < 1
        );
      })),
  );
  check(
    'Dados: el motor de audio sintetiza el traqueteo y respeta el silencio',
    clattered && (await dm.evaluate(() => diceBursts === 0)),
  );
  await dm.evaluate(() => restoreDiceSound());
  await dm.getByRole('button', { name: 'Ajustes del tablero', exact: true }).click();
  await dm.getByLabel('Efectos reducidos').uncheck();
  await dm.keyboard.press('Escape');
  await edit.click();
  await checkWorldSpace(other, check);
  await throws(dm).first().waitFor({ state: 'detached' });
  await waitForBubbles(dm);
  await measureDice(dm, check);
  if (process.env.BOARD_DICE_EVIDENCE === '1') await captureEvidence({ browser, dm });
};

async function checkWorldSpace(page, check) {
  const result = await page.evaluate(async () => {
    const S = Board._state();
    const view = S.view;
    const event = { id: 'dados-zoom', kind: 'roll', payload: { tokenId: 't1', total: 18, dice: [{ die: 20, v: 18 }] } };
    Board.onRoll(event);
    const group = document.querySelector('[data-event="dados-zoom"]');
    const canvas = group.querySelector('canvas');
    const original = group.dataset.positions;
    const [[x, y]] = JSON.parse(original);
    const nextFrame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    async function place(s, dx = 0, dy = 0) {
      S.view = { s, x: group.clientWidth / 2 - x * s + dx, y: group.clientHeight / 2 - y * s + dy };
      S.dirty = true;
      await nextFrame();
      const { width, height } = canvas;
      const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data;
      let minX = width,
        maxX = 0,
        minY = height;
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] < 245) continue;
        const p = (i - 3) / 4;
        minX = Math.min(minX, p % width);
        maxX = Math.max(maxX, p % width);
        minY = Math.min(minY, Math.floor(p / width));
      }
      return {
        x: canvas.offsetLeft + (minX * canvas.clientWidth) / width,
        y: canvas.offsetTop + (minY * canvas.clientHeight) / height,
        w: ((maxX - minX) * canvas.clientWidth) / width,
      };
    }
    const normal = await place(0.4);
    const panned = await place(0.4, 31, -19);
    const distant = await place(0.05);
    const near = await place(2.5);
    const ctx = canvas.getContext('2d');
    const clear = ctx.clearRect;
    let redraws = 0;
    ctx.clearRect = function (...args) {
      redraws++;
      clear.apply(this, args);
    };
    await nextFrame();
    ctx.clearRect = clear;
    S.view = view;
    S.dirty = true;
    return { normal, panned, distant, near, redraws, fixed: original === group.dataset.positions };
  });
  const { normal, panned, distant, near } = result;
  check(
    'Dados: siguen el paneo y el zoom en el mundo y conservan un tamaño mínimo en pantalla',
    result.fixed &&
      normal.w >= 30 &&
      Math.abs(distant.w - normal.w) <= 1 &&
      near.w > normal.w * 1.7 &&
      Math.abs(panned.x - normal.x - 31) <= 1 &&
      Math.abs(panned.y - normal.y + 19) <= 1,
    JSON.stringify(result),
  );
  check('Dados: una tirada asentada conserva su canvas entre cuadros', result.redraws === 0);
}

async function measureDice(dm, check) {
  for (const style of ['clean', 'pixel']) {
    const stats = await dm.evaluate(async style => {
      UIStyle.set(style);
      const id = 'dice-performance-' + style;
      const paints = [];
      const intervals = [];
      let last;
      const clear = CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect = function (...args) {
        const { event, settled } = this.canvas.parentElement?.dataset || {};
        if (this.canvas.classList.contains('board-dice-canvas') && event === id && settled === 'false') {
          const start = performance.now();
          if (last) intervals.push(start - last);
          last = start;
          queueMicrotask(() => paints.push(performance.now() - start));
        }
        return clear.apply(this, args);
      };
      const start = performance.now();
      Board.onRoll({
        id,
        kind: 'roll',
        payload: {
          tokenId: 't1',
          total: 39,
          damageType: 'radiante',
          dice: Array.from({ length: 13 }, (_, i) => ({ die: 6, v: (i % 6) + 1 })),
        },
      });
      const setup = performance.now() - start;
      const group = document.querySelector('[data-event="' + id + '"]');
      try {
        while (group.dataset.settled === 'false') await new Promise(requestAnimationFrame);
        const summary = list => {
          const sorted = list.slice().sort((a, b) => a - b);
          const round = n => Math.round(n * 100) / 100;
          return {
            median: round(sorted[Math.floor(sorted.length * 0.5)]),
            p95: round(sorted[Math.floor(sorted.length * 0.95)]),
            max: round(sorted.at(-1)),
          };
        };
        return {
          frames: paints.length,
          paint: summary(paints),
          interval: summary(intervals),
          setup,
          visible: JSON.parse(group.dataset.dice).length,
          extra: group.querySelector('.board-dice-extra').textContent,
        };
      } finally {
        CanvasRenderingContext2D.prototype.clearRect = clear;
      }
    }, style);
    check(
      `Dados: doce d6 y +1 en ${style} (p95 de ${stats.paint.p95} ms de pintado y ${stats.interval.p95} ms entre cuadros)`,
      stats.visible === 12 &&
        stats.extra === '+1' &&
        stats.frames >= 50 &&
        stats.paint.p95 < 12 &&
        stats.interval.p95 < 34,
      JSON.stringify(stats),
    );
    await roll(dm, 'dice-performance-' + style).waitFor({ state: 'detached' });
    await waitForBubbles(dm);
  }
}

async function captureEvidence({ browser, dm }) {
  fs.mkdirSync(evidenceDir, { recursive: true });
  await dm.evaluate(() => {
    const S = Board._state();
    const token = S.tokens.find(t => t.id === 't1');
    const board = document.getElementById('board');
    const cell = Miniatures.boardCell;
    const s = 1.44;
    S.sel = S.target = null;
    S.tokens.find(t => t.id === 't2').x = token.x - 1;
    S.tokens.find(t => t.id === 'tg').x = 9;
    for (const row of S.party.characters) {
      row.updated_at = 'evidence-miniatures';
      row.data.miniature =
        row.id === 'c1' ? { race: 'owlin', offhand: 'book', headwear: 'cowl' } : { race: 'dwarf', offhand: 'shield' };
    }
    S.view = {
      s,
      x: board.clientWidth / 2 - (token.x + 0.5) * cell * s - 150,
      y: board.clientHeight / 2 - (token.y + 0.5) * cell * s + 72,
    };
    Board.refresh();
  });
  const box = await dm.locator('#board').boundingBox();
  const clip = {
    x: Math.round(box.x + box.width / 2 - 314),
    y: Math.round(box.y + box.height / 2 - 185),
    width: 628,
    height: 350,
  };
  const shots = [];
  for (const sample of [
    {
      id: 'evidence-advantage',
      label: 'Ventaja',
      dice: [
        { die: 20, v: 8, dropped: true },
        { die: 20, v: 17 },
      ],
      total: 17,
    },
    {
      id: 'evidence-fire',
      label: 'Bola de fuego',
      dice: [3, 6, 1, 4, 2, 6, 5, 3].map(v => ({ die: 6, v })),
      total: 30,
      damageType: 'fuego',
    },
  ]) {
    await dm.evaluate(({ id, ...payload }) => {
      checksBubbleTexts.length = 0;
      Board.onRoll({ id, kind: 'roll', payload: { ...payload, tokenId: 't1' } });
    }, sample);
    const group = roll(dm, sample.id);
    await settled(group).waitFor();
    await group.evaluate(el => el.getAnimations().forEach(a => a.pause()));
    await dm.waitForFunction(total => checksBubbleTexts.some(x => x.text === String(total)), sample.total);
    for (const [style, label] of [
      ['clean', 'Limpio'],
      ['pixel', 'Pixelado'],
    ]) {
      await dm.evaluate(style => UIStyle.set(style), style);
      await group.locator('canvas[data-style="' + style + '"]').waitFor();
      shots.push({ label: sample.label + ' · ' + label, png: (await dm.screenshot({ clip })).toString('base64') });
    }
    await group.evaluate(el => el.getAnimations().forEach(a => a.finish()));
    await group.waitFor({ state: 'detached' });
  }
  const montage = await browser.newPage({ viewport: { width: 1288, height: 800 }, deviceScaleFactor: 1 });
  try {
    await montage.setContent(
      '<body style="margin:0;padding:12px;display:grid;grid-template-columns:repeat(2,628px);gap:8px;color:#faedce;background:#101d21;font:16px system-ui">' +
        shots
          .map(
            ({ label, png }) =>
              '<figure style="margin:0"><figcaption style="padding:6px 0">' +
              label +
              '</figcaption><img style="display:block" src="data:image/png;base64,' +
              png +
              '"></figure>',
          )
          .join(''),
    );
    await montage.screenshot({ path: path.join(evidenceDir, 'dice3d.png'), fullPage: true });
  } finally {
    await montage.close();
  }
}
