/* Copia de preparación del DM. Los ids de los mapas se regeneran al importar. */
(function (root) {
  'use strict';
  const format = 'dnd-campaign-archive';
  const MAX_FILE = 128 * 1024 * 1024;
  const MAX_IMAGE = 10 * 1024 * 1024;
  const imagePattern = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/;
  const object = x => x && typeof x === 'object' && !Array.isArray(x);
  const text = (x, max) => typeof x === 'string' && x.length <= max;
  const array = (x, max) => Array.isArray(x) && x.length <= max;
  const mapFields = m => ({ name: m.name, grid: m.grid, terrain: m.terrain, fog: m.fog, sort: m.sort });
  const homebrewFields = h => ({ kind: h.kind, name: h.name, data: h.data });
  const tokenFields = t => ({
    map_id: t.map_id,
    kind: t.kind,
    name: t.name,
    label: t.label,
    color: t.color,
    x: t.x,
    y: t.y,
    size: t.size,
    hidden: t.hidden,
    stage: t.stage || null,
    elev: t.elev || 0,
    ...(t.creature_model ? { creature_model: t.creature_model } : {}),
    ...(t.model_form != null ? { model_form: t.model_form } : {}),
    ...(t.show_hp ? { show_hp: true } : {}),
    ...(Number.isInteger(t.facing) && { facing: t.facing }),
    ...(t.facing_manual === true && { facing_manual: true }),
    ...(t.facing_mode && { facing_mode: t.facing_mode }),
  });
  const npcTokenRow = (campaignId, mapId, characterId, t) => ({
    campaign_id: campaignId,
    ...tokenFields(t),
    map_id: mapId,
    character_id: characterId,
    combatant_id: null,
    creature_model: t.creature_model ?? null,
    model_form: t.model_form ?? null,
    show_hp: t.show_hp === true,
    facing: Number.isInteger(t.facing) ? t.facing : 0,
    facing_manual: t.facing_manual === true,
    facing_mode: t.facing_mode || 'inherit',
  });

  function validate(archive) {
    const invalid = () => {
      throw Error('El archivo no es una copia de campaña válida.');
    };
    if (
      !object(archive) ||
      archive.format !== format ||
      archive.version !== 1 ||
      !text(archive.name, 100) ||
      !archive.name.trim() ||
      !object(archive.settings) ||
      !array(archive.maps, 200) ||
      !array(archive.tokens, 2000) ||
      !array(archive.homebrew, 500) ||
      !array(archive.prepared, 500)
    )
      invalid();
    const npcIds = new Set();
    if (!array(archive.npcs ?? [], 500)) invalid();
    for (const npc of archive.npcs || []) {
      if (
        !object(npc) ||
        !text(npc.id, 100) ||
        !npc.id ||
        npcIds.has(npc.id) ||
        !object(npc.data) ||
        (npc.data.friendlyNpc === true) === (npc.data.enemyNpc === true) ||
        npc.data.combatSheet?.temp === true
      )
        invalid();
      root.Rules.validate(structuredClone(npc.data));
      npcIds.add(npc.id);
    }
    const ids = new Set();
    for (const m of archive.maps) {
      if (
        !object(m) ||
        !text(m.id, 100) ||
        !m.id ||
        ids.has(m.id) ||
        !text(m.name, 100) ||
        !m.name.trim() ||
        !object(m.grid) ||
        !object(m.terrain) ||
        !object(m.fog) ||
        !Number.isInteger(m.sort)
      )
        invalid();
      ids.add(m.id);
      if (m.image != null) {
        const match = text(m.image, Math.ceil(MAX_IMAGE / 3) * 4 + 40) && imagePattern.exec(m.image);
        if (!match || atob(match[2]).length > MAX_IMAGE) invalid();
      }
    }
    if (archive.active != null && !ids.has(archive.active)) invalid();
    const npcTokenKeys = new Set();
    for (const t of archive.tokens) {
      if (!object(t)) invalid();
      const hasNpc = t.npc != null;
      const npcKey = hasNpc ? t.map_id + '\0' + t.npc : '';
      if (
        !ids.has(t.map_id) ||
        (hasNpc
          ? !text(t.npc, 100) ||
            !t.npc ||
            !npcIds.has(t.npc) ||
            npcTokenKeys.has(npcKey) ||
            !['pc', 'npc', 'monster'].includes(t.kind) ||
            (t.kind === 'monster' && t.stage !== 'placed' && !t.stage?.startsWith?.('placed:fig1:')) ||
            (t.kind === 'pc' && t.creature_model != null)
          : !['npc', 'object', 'monster'].includes(t.kind) ||
            (t.kind === 'monster' && t.stage !== 'placed' && !t.stage?.startsWith?.('enc:'))) ||
        !text(t.name, 100) ||
        !t.name.trim() ||
        !text(t.label, 8) ||
        !text(t.color, 20) ||
        ![t.x, t.y, t.size].every(Number.isFinite) ||
        typeof t.hidden !== 'boolean' ||
        (t.stage != null && !text(t.stage, 120)) ||
        (t.creature_model != null &&
          !Object.hasOwn(root.CreatureMiniatures.options, t.creature_model) &&
          !(
            ['npc', 'monster'].includes(t.kind) &&
            typeof t.creature_model === 'string' &&
            t.creature_model.startsWith('race-') &&
            (root.Miniatures?.raceFigure
              ? !!root.Miniatures.raceFigure(t.creature_model.slice(5))
              : /^race-[A-Za-z][A-Za-z-]{0,39}$/.test(t.creature_model) && t.creature_model !== 'race-other')
          ) &&
          !(
            t.kind === 'object' &&
            typeof t.creature_model === 'string' &&
            t.creature_model.startsWith('prop:') &&
            Boolean(root.BoardProps?.get(t.creature_model.slice(5)))
          )) ||
        (t.model_form != null && (!['npc', 'monster'].includes(t.kind) || !text(t.model_form, 24))) ||
        (t.show_hp != null && (t.kind !== 'monster' || typeof t.show_hp !== 'boolean')) ||
        (t.facing != null && (!Number.isInteger(t.facing) || t.facing < 0 || t.facing > 7)) ||
        (t.facing_manual != null && typeof t.facing_manual !== 'boolean') ||
        (t.facing_mode != null && !['inherit', 'off', 'travel', 'enemy'].includes(t.facing_mode)) ||
        !Number.isInteger(t.elev)
      )
        invalid();
      if (hasNpc) npcTokenKeys.add(npcKey);
    }
    for (const h of archive.homebrew)
      if (
        !object(h) ||
        !['item', 'spell', 'rule'].includes(h.kind) ||
        !text(h.name, 150) ||
        !h.name.trim() ||
        !object(h.data)
      )
        invalid();
    for (const e of archive.prepared)
      if (
        !object(e) ||
        !text(e.id, 100) ||
        !e.id ||
        !text(e.name, 80) ||
        !e.name.trim() ||
        !text(e.notes ?? '', 16000) ||
        !array(e.monsters, 500) ||
        e.monsters.some(
          m => !object(m) || !text(m.name, 100) || !text(m.uid, 100) || (m.npcId != null && !npcIds.has(m.npcId)),
        )
      )
        invalid();
    const shops = archive.shops ?? [];
    if (!array(shops, 200)) invalid();
    if (shops.length && !root.Shops) invalid();
    const shopIds = new Set();
    for (const s of shops) {
      const L = root.Shops.LIMITS;
      if (
        !object(s) ||
        !text(s.id, 100) ||
        !s.id ||
        shopIds.has(s.id) ||
        !text(s.name, L.name) ||
        !s.name.trim() ||
        !text(s.kind ?? '', L.kind) ||
        !text(s.location ?? '', L.location) ||
        !text(s.notes ?? '', L.notes) ||
        !array(s.items, L.items) ||
        JSON.stringify(s).length > 262144 ||
        s.items.some(
          x =>
            !object(x) ||
            !text(x.name, L.itemName) ||
            !x.name.trim() ||
            !Number.isInteger(x.cp) ||
            x.cp < 0 ||
            x.cp > 1e10 ||
            (x.stock != null && (!Number.isInteger(x.stock) || x.stock < 0 || x.stock > root.Shops.MAX_STOCK)) ||
            !text(x.uid ?? '', 40) ||
            !text(x.notes ?? '', L.itemNotes) ||
            (x.ref != null && !object(x.ref)),
        )
      )
        invalid();
      shopIds.add(s.id);
    }
    return archive;
  }

  function imageData(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(Error('No se pudo leer una imagen del tablero.'));
      reader.readAsDataURL(blob);
    });
  }

  async function build(id) {
    const p = await root.Cloud.party(id);
    if (!p.viewerIsDM) throw Error('Solo el DM puede descargar esta copia.');
    const loadShops = async () => {
      if (typeof root.Cloud.shops !== 'function') return [];
      try {
        const rows = await root.Cloud.shops(id);
        return rows.map(row => root.Shops.clean(row.data));
      } catch (e) {
        if (/migración 041/i.test(e?.message || '')) return [];
        throw e;
      }
    };
    const [b, prepared, shops] = await Promise.all([
      root.Cloud.board(id),
      root.Cloud.preparedEncounters(id).then(rows => rows.map(row => row.data)),
      loadShops(),
    ]);
    const npcs = [...(p.characters || []), ...(p.enemyNpcs || [])]
      .filter(
        row =>
          row.owner_id === p.campaign.dm_id &&
          (row.data?.friendlyNpc === true || row.data?.enemyNpc === true) &&
          row.data?.combatSheet?.temp !== true,
      )
      .map(row => ({ id: row.id, data: row.data }));
    const npcIds = new Set(npcs.map(npc => npc.id));
    const encounters = prepared.map(e => ({ ...e, monsters: e.monsters.filter(m => !m.npcId || npcIds.has(m.npcId)) }));
    const stages = new Set(encounters.flatMap(e => e.monsters.map(m => 'enc:' + e.id + ':' + m.uid)));
    const maps = [];
    for (const m of b.maps) {
      const image = m.image_path ? await imageData(await root.Cloud.downloadMapImage(m.image_path)) : null;
      maps.push({ id: m.id, ...mapFields(m), image });
    }
    return validate({
      format,
      version: 1,
      name: p.campaign.name,
      settings: { ...p.campaign.settings, session: null },
      maps,
      active: b.board?.map_id || null,
      tokens: b.tokens.flatMap(t => {
        if (t.stage?.startsWith('enc:'))
          return stages.has(t.stage) ? [{ ...tokenFields(t), kind: 'monster', hidden: true }] : [];
        if (t.character_id) {
          if (t.combatant_id || !npcIds.has(t.character_id)) return [];
          if (['pc', 'npc'].includes(t.kind)) return [{ ...tokenFields(t), npc: t.character_id }];
          if (t.kind === 'monster' && (t.stage === 'placed' || t.stage?.startsWith('placed:fig1:')))
            return [{ ...tokenFields(t), npc: t.character_id }];
          return [];
        }
        if (t.kind === 'monster' && t.stage === 'placed' && !t.combatant_id) return [tokenFields(t)];
        return !t.combatant_id && ['npc', 'object'].includes(t.kind) ? [tokenFields(t)] : [];
      }),
      homebrew: p.homebrew.map(homebrewFields),
      prepared: encounters,
      npcs,
      shops,
    });
  }

  async function restore(archive, name) {
    validate(archive);
    if (!text(name, 100) || !name.trim()) throw Error('Elegí un nombre para la mesa nueva.');
    const cloud = root.Cloud;
    const campaign = await cloud.createCampaign(name.trim(), 'DM');
    const ids = new Map(archive.maps.map(m => [m.id, crypto.randomUUID()]));
    const images = [];
    try {
      const maps = [];
      for (const m of archive.maps) {
        let image_path = null;
        if (m.image) {
          const [, ext, base64] = imagePattern.exec(m.image);
          const blob = new Blob([Uint8Array.from(atob(base64), c => c.charCodeAt(0))], { type: 'image/' + ext });
          image_path = await cloud.uploadMapImage(campaign.id, blob, ext);
          images.push(image_path);
        }
        const links = Object.fromEntries(
          Object.entries(m.terrain.links || {})
            .filter(([, id]) => ids.has(id))
            .map(([cell, id]) => [cell, ids.get(id)]),
        );
        const edges = Object.fromEntries(
          Object.entries(m.terrain.edges || {})
            .filter(
              ([side, edge]) =>
                ['n', 's', 'e', 'w'].includes(side) &&
                ids.has(edge?.map) &&
                edge.map !== m.id &&
                Number.isInteger(edge.offset),
            )
            .map(([side, edge]) => [side, { map: ids.get(edge.map), offset: edge.offset }]),
        );
        maps.push({
          id: ids.get(m.id),
          ...mapFields(m),
          terrain: {
            ...m.terrain,
            links,
            edges,
            ...(m.terrain.ground ? { ground: ids.get(m.terrain.ground) || null } : {}),
          },
          image_path,
        });
      }
      const baseTokens = archive.tokens.filter(t => t.npc == null);
      const npcTokens = archive.tokens.filter(t => t.npc != null);
      await cloud.restoreCampaignArchive(campaign.id, {
        settings: { ...cloud.cleanSettings(archive.settings), session: null },
        maps,
        tokens: baseTokens.map(t => ({ ...tokenFields(t), map_id: ids.get(t.map_id) })),
        homebrew: archive.homebrew.map(homebrewFields),
        active: ids.get(archive.active) || null,
      });
      const npcIds = new Map();
      for (const npc of archive.npcs || []) {
        const data = root.Rules.validate(structuredClone(npc.data));
        data.combatState = root.Combat.fresh();
        delete data.dmCommandsApplied;
        const id = data.enemyNpc
          ? await cloud.createEnemyNpc(campaign, data)
          : (await cloud.createFriendlyNpc(campaign, data)).id;
        npcIds.set(npc.id, id);
      }
      if (npcTokens.length)
        await cloud.addTokens(npcTokens.map(t => npcTokenRow(campaign.id, ids.get(t.map_id), npcIds.get(t.npc), t)));
      await cloud.importPreparedEncounters(
        campaign.id,
        archive.prepared.map(e => ({
          ...e,
          launched: false,
          monsters: e.monsters.map(m => (m.npcId ? { ...m, npcId: npcIds.get(m.npcId) } : m)),
        })),
      );
      for (const shop of archive.shops || []) await cloud.saveShop(campaign.id, shop.id, root.Shops.clean(shop), null);
      return campaign;
    } catch (error) {
      try {
        if (images.length) await cloud.removeMapImages(images);
        await cloud.deleteCampaign(campaign.id);
      } catch {
        throw Error(error.message + ' Quedó una copia incompleta de la mesa nueva: ' + name + '.');
      }
      throw error;
    }
  }

  root.CampaignArchive = { MAX_FILE, validate, build, restore };
})(typeof window !== 'undefined' ? window : globalThis);
