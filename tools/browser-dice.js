const fs = require('node:fs');
const path = require('node:path');
const evidenceDir = path.join(__dirname, '../.tmp-test/dice');
const throws = page => page.locator('.board-dice-throw');
const roll = (page, id) => page.locator(`.board-dice-throw[data-event="${id}"]`);
const dieValues = group =>
  group.locator('.board-die').evaluateAll(nodes => nodes.map(n => [Number(n.dataset.die), Number(n.dataset.face)]));
const waitForBubbles = page =>
  page.waitForFunction(() => performance.now() - (checksBubbleTexts.at(-1)?.at ?? -Infinity) > 250);

module.exports = async function boardDice({ browser, check, dm, player, other, feed, post, open }) {
  await dm.evaluate(() => UIStyle.set('clean'));
  await other.evaluate(() => UIStyle.set('pixel'));
  await Promise.all([dm, other].map(waitForBubbles));
  for (const page of [dm, other]) await page.evaluate(() => (checksBubbleTexts.length = 0));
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
  const transforms = group =>
    group.locator('.board-die').evaluateAll(nodes => nodes.map(n => n.getAnimations()[0]?.effect.getKeyframes()));
  const [dmMotion, playerMotion] = await Promise.all([transforms(remoteDM), transforms(remotePlayer)]);
  check(
    'Dados: el ataque apuntado con ventaja lanza dos d20 cerca de Lyra en las pantallas del DM y otro jugador',
    [await dieValues(remoteDM), await dieValues(remotePlayer)].every(
      got => JSON.stringify(got) === JSON.stringify(expected),
    ) &&
      (await remoteDM.getAttribute('data-token')) === 't1' &&
      (await remotePlayer.getAttribute('data-token')) === 't1' &&
      (await remoteDM.locator('.board-die-slot[data-dropped=true]').count()) === 1 &&
      (await remotePlayer.locator('.board-die-slot[data-dropped=true]').evaluate(n => +getComputedStyle(n).opacity)) <
        1,
  );
  check(
    'Dados: el mismo evento usa la misma trayectoria en los dos tableros',
    dmMotion.every((frames, i) => frames?.length > 1 && JSON.stringify(frames) === JSON.stringify(playerMotion[i])),
  );
  check(
    'Dados: Limpio dibuja dados planos y Pixelado dibuja sprites',
    (await remoteDM.locator('.board-die-clean').first().isVisible()) &&
      !(await remoteDM.locator('.board-die-pixel').first().isVisible()) &&
      (await remotePlayer.locator('.board-die-pixel').first().isVisible()) &&
      !(await remotePlayer.locator('.board-die-clean').first().isVisible()),
  );
  const showedTotal = (page, total) => page.evaluate(n => checksBubbleTexts.some(x => x.text === String(n)), total);
  const showedEarly = await showedTotal(dm, attack.payload.total);
  await dm.locator(`.board-dice-throw[data-event="${attack.id}"][data-settled=true]`).waitFor();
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
  const got = await dieValues(roll(dm, fireball.id));
  check(
    'Dados: Bola de fuego comparte y dibuja ocho d6 con las caras del resultado',
    got.length === 8 && got.every(([d, v], i) => d === 6 && v === fireball.payload.rolls[i]),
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
  await dm.locator('.board-dice-throw[data-token=t1] .board-die[data-face="14"][data-die="20"]').waitFor();
  const response = feed.find(e => e.kind === 'roll-response' && e.payload.requestId === secret.id);
  for (const page of [player, other])
    await page.evaluate(({ response, secret }) => Board.onRoll({ ...response, visibility: 'all' }, secret), {
      response,
      secret,
    });
  check(
    'Dados: el d20 físico de un pedido secreto solo aparece en el tablero del DM',
    response.visibility === 'dm' &&
      (await roll(dm, response.id).count()) === 1 &&
      (await roll(player, response.id).count()) === 0 &&
      (await roll(other, response.id).count()) === 0,
  );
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
          group.evaluate(el => el.dataset.settled === 'true' && !el.querySelector('.board-die').getAnimations().length),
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
  const offMap = { characterId: 'c3', total: 16, dice: [{ die: 20, v: 16 }] };
  const hidden = await post('p3', 'roll', offMap, { visibility: 'dm' });
  await other.evaluate(ev => Board.onRoll(ev), hidden);
  const publicRoll = await post('p3', 'roll', offMap);
  check(
    'Dados: sin ficha en el mapa, se usa el centro solo para una tirada visible',
    (await roll(other, hidden.id).count()) === 0 &&
      (await roll(other, publicRoll.id).evaluate(
        el => Math.abs(parseFloat(el.style.left) - el.parentElement.clientWidth / 2) < 1,
      )),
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
  if (process.env.BOARD_DICE_EVIDENCE === '1')
    await captureEvidence({ browser, dm, post, open, advantage: attack.payload.dice, fireDice: fireball.payload.dice });
};

async function captureEvidence({ browser, dm, post, open, advantage, fireDice }) {
  fs.mkdirSync(evidenceDir, { recursive: true });
  await dm.evaluate(() => {
    const S = Board._state();
    S.sel = S.target = null;
    S.dirty = true;
    Board.refresh();
  });
  await throws(dm).first().waitFor({ state: 'detached' });
  const shots = [];
  for (const [name, list] of [
    ['Ventaja', advantage],
    ['Bola de fuego', fireDice],
  ]) {
    await waitForBubbles(dm);
    const ev = await post('p1', 'roll', {
      characterId: 'c1',
      total: list.filter(d => !d.dropped).reduce((n, d) => n + d.v, 0),
      dice: list,
    });
    const group = roll(dm, ev.id);
    const box = await group.boundingBox();
    const clip = {
      x: Math.max(0, Math.floor(box.x + box.width / 2 - 227)),
      y: Math.max(0, Math.floor(box.y - 160)),
      width: 454,
      height: 326,
    };
    const frames = [
      ['Inicio', 45],
      ['Rebote', 545],
      ['Resultado', null],
    ];
    await group.evaluate(el => el.getAnimations({ subtree: true }).forEach(a => a.pause()));
    for (const [phase, time] of frames) {
      await group.evaluate((el, t) => {
        for (const a of el.getAnimations({ subtree: true })) {
          if (a.effect.target === el) continue;
          if (t === null) a.finish();
          else a.currentTime = t;
        }
      }, time);
      if (time === null) {
        await dm.locator(`.board-dice-throw[data-event="${ev.id}"][data-settled=true]`).waitFor();
        await dm.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      }
      for (const [style, label] of [
        ['clean', 'Limpio'],
        ['pixel', 'Pixelado'],
      ]) {
        await dm.evaluate(v => UIStyle.set(v), style);
        shots.push({ name, phase, label, png: (await dm.screenshot({ clip })).toString('base64') });
      }
    }
    await group.evaluate(el => el.remove());
  }
  const montage = await browser.newPage({ viewport: { width: 1402, height: 1480 }, deviceScaleFactor: 1 });
  try {
    await montage.setContent(
      `<body style="margin:0;padding:12px;display:grid;grid-template-columns:repeat(3,454px);gap:8px;color:#faedce;background:#101d21;font:16px system-ui">${shots
        .sort(
          (a, b) =>
            ['Ventaja', 'Bola de fuego'].indexOf(a.name) - ['Ventaja', 'Bola de fuego'].indexOf(b.name) ||
            a.label.localeCompare(b.label),
        )
        .map(
          s =>
            `<figure style="margin:0"><figcaption style="padding:4px 0">${s.name} · ${s.label} · ${s.phase}</figcaption><img style="display:block" src="data:image/png;base64,${s.png}"></figure>`,
        )
        .join('')}`,
    );
    await montage.screenshot({ path: path.join(evidenceDir, 'dice.png'), fullPage: true });
  } finally {
    await montage.close();
  }
  let videoPage;
  try {
    videoPage = await open('dm', { recordVideo: { dir: evidenceDir, size: { width: 960, height: 675 } } });
    await videoPage.evaluate(() => UIStyle.set('clean'));
    const ev = await post('p1', 'roll', {
      characterId: 'c1',
      total: advantage.find(d => !d.dropped).v,
      dice: advantage,
    });
    await roll(videoPage, ev.id).waitFor({ state: 'detached' });
    const video = videoPage.video();
    await videoPage.context().close();
    const source = await video.path();
    fs.renameSync(source, path.join(evidenceDir, 'dice.webm'));
  } catch (err) {
    console.error('No se pudo guardar el video de los dados: ' + err.message);
    await videoPage?.context().close();
  }
}
