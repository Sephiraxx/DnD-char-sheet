/* Catálogo de monstruos con escultura propia. */
(function (root) {
  root.MonsterMiniModels = [
    {
      id: 'merregon',
      label: 'Merregón',
      group: 'Infernales',
      size: 'medium',
      shape: 'monster',
      facing: 15,
      aliases: ['merregon', 'Merregón'],
    },
    {
      id: 'cambion',
      label: 'Cambion',
      group: 'Infernales',
      size: 'medium',
      shape: 'monster',
      facing: 12,
      aliases: ['cambion', 'cambión'],
    },
    {
      id: 'spined-devil',
      label: 'Diablo espinoso',
      group: 'Infernales',
      size: 'small',
      shape: 'monster',
      facing: 30,
      stand: true,
      aliases: ['spined devil', 'diablo espinoso'],
    },
    {
      id: 'imp',
      label: 'Diablillo',
      group: 'Infernales',
      size: 'tiny',
      shape: 'monster',
      facing: 16,
      figureScale: 1.43,
      stand: true,
      aliases: ['imp', 'diablillo'],
    },
  ];
  root.CampaignMiniModels.push(...root.MonsterMiniModels);
})(globalThis);
