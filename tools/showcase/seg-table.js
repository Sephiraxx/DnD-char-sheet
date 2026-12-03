// La misma mesa en la pantalla del DM y en la pestaña Mesa de la ficha.
const L = require('./lib.js');
module.exports = async (browser, base, out) => {
  const ctx = await L.recordingContext(browser, base, {
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: out, size: { width: 1280, height: 720 } },
  });
  const party = L.party();
  const events = [
    L.event('p2', 'roll', { label: 'Percepción', total: 18, natural: 15 }),
    L.event('dm', 'note', { text: 'La puerta del fondo está entreabierta.' }),
  ];
  await ctx.exposeFunction('recParty', viewerIsDM => ({ ...party, viewerIsDM }));
  await ctx.exposeFunction('recEvents', () => events);
  const dm = await ctx.newPage();
  const dmZero = Date.now();
  await L.stubCloud(dm, 'dm', 'Cloud.party = () => window.recParty(true);');
  await dm.goto(base + 'dm.html#camp');
  await dm.locator('.dm-roster-row').last().waitFor();
  await L.ready(dm);

  const player = await ctx.newPage();
  const playerZero = Date.now();
  await L.stubCloud(
    player,
    'p1',
    `Cloud.party = () => window.recParty(false);
     Cloud.reconcile = async () => ({ action: 'none' });
     Cloud.pendingCommands = async () => [];`,
  );
  await player.goto(base + 'app.html');
  await player.evaluate(({ campaign, characters }) => {
    const id = CharacterStorage.add(Rules.validate(characters[0].data));
    localStorage.setItem('dnd-party-active-v1', id);
    Cloud.setLink(CharacterStorage.activeKey(), {
      campaignId: campaign.id,
      campaignName: campaign.name,
      code: campaign.code,
      characterId: characters[0].id,
      syncedAt: characters[0].updated_at,
    });
  }, party);
  await player.goto(base + 'app.html?abrir#table');
  await player.locator('.sheet-party-row').last().waitFor();
  await L.ready(player);

  await dm.bringToFront();
  const dmStart = Date.now();
  await dm.waitForTimeout(950);
  const sera = party.characters.find(c => c.id === 'c3');
  sera.data = { ...sera.data, hp: 15 };
  await dm.evaluate(row => window.recChanged('characters', { eventType: 'UPDATE', new: row }), sera);
  await dm.locator('.dm-roster-row[data-character=c3] meter[value="15"]').waitFor();
  await dm.waitForTimeout(1800);
  const dmEnd = Date.now();

  await player.bringToFront();
  await player.evaluate(row => window.recChanged('characters', { eventType: 'UPDATE', new: row }), sera);
  const playerStart = Date.now();
  await player.waitForTimeout(650);
  await L.glide(player, '.sheet-party-row[data-sheet-detail=party-c3] summary');
  await player.locator('.sheet-party-row[data-sheet-detail=party-c3][open]').waitFor();
  await player.waitForTimeout(2200);
  const playerEnd = Date.now();
  const dmVideo = dm.video(),
    playerVideo = player.video();
  await ctx.close();
  return {
    parts: [
      { file: await dmVideo.path(), from: (dmStart - dmZero) / 1000, to: (dmEnd - dmZero) / 1000 },
      { file: await playerVideo.path(), from: (playerStart - playerZero) / 1000, to: (playerEnd - playerZero) / 1000 },
    ],
  };
};
