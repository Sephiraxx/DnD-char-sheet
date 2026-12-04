-- Aplicar después de 031_hidden_loot.sql.
begin;
alter table public.map_tokens drop constraint if exists map_tokens_creature_model_allowed;
alter table public.map_tokens add constraint map_tokens_creature_model_allowed check (creature_model is null or (kind in ('npc','monster') and creature_model in (
    'sigil', 'goblin', 'skeleton', 'bull-skeleton', 'horse-skeleton',
    'dragon-red', 'dragon-blue', 'dragon-green', 'dragon-black', 'dragon-white',
    'dragon-brass', 'dragon-bronze', 'dragon-copper', 'dragon-gold', 'dragon-silver',
    'bandit', 'scout', 'guard', 'cultist', 'druid', 'mage',
    'priest', 'berserker', 'orc', 'hobgoblin', 'kobold', 'winged-kobold', 'gnoll',
    'bugbear', 'ogre', 'troll', 'cyclops', 'lizardfolk', 'sahuagin', 'zombie',
    'ogre-zombie', 'ghoul', 'wight', 'mummy', 'vampire', 'ghost', 'wraith',
    'wisp', 'wolf', 'hyena', 'bear', 'boar', 'rat', 'cat',
    'elk', 'goat', 'owlbear', 'lizard', 'crocodile', 'toad', 'snake',
    'spider', 'phase-spider', 'scorpion', 'centipede', 'rust-monster', 'bat', 'hawk',
    'owl', 'stirge', 'wasp', 'rat-swarm', 'bat-swarm', 'raven-swarm', 'insect-swarm',
    'mimic', 'cube', 'ooze', 'flying-sword', 'armor', 'grick', 'nothic',
    'grell', 'claw', 'minotaur', 'hill-giant', 'ettin', 'griffon', 'hippogriff',
    'manticore', 'beholder', 'mind-flayer', 'lich',
    'merregon', 'cambion', 'spined-devil', 'imp',
    'tiamat', 'sul-khatesh', 'demogorgon', 'orcus', 'zariel', 'bel',
    'kostchtchie', 'yeenoghu', 'rakdos', 'graz-zt', 'baphomet', 'fraz-urb-luu',
    'juiblex', 'zuggtmoy', 'geryon', 'hutijin', 'moloch', 'molydeus', 'bael', 'sibriex',
    'daemogoth-titan', 'titivilus', 'mordakhesh',
    'relentless-impaler', 'relentless-juggernaut', 'relentless-slasher',
    'dragon-amethyst', 'dragon-sapphire', 'dragon-emerald', 'dragon-topaz', 'dragon-crystal',
    'dragon-moonstone', 'dragon-deep', 'dragon-lunar', 'dragon-solar',
    'chromatic-greatwyrm', 'metallic-greatwyrm', 'gem-greatwyrm',
    'aspect-of-bahamut', 'aspect-of-tiamat', 'adult-blue-dracolich', 'hollow-dragon', 'greater-death-dragon',
    'niv-mizzet', 'velomachus-lorehold', 'beledros-witherbloom',
    'tanazir-quandrix', 'galazeth-prismari', 'shadrix-silverquill',
    'ember', 'orinix', 'jabberwock', 'bakunawa', 'dragon-turtle', 'sea-serpent',
    'acererak', 'lady-illmarrow', 'jarad-vod-savo', 'lord-soth', 'demilich', 'strahd',
    'skull-lord', 'death-tyrant', 'devkarin-lich', 'atropal', 'tarul-var',
    'undying-councilor', 'dullahan', 'obzedat-ghost',
    'aboleth', 'alyxian-aboleth', 'alyxian-tormented', 'elder-brain', 'elder-brain-dragon',
    'dyrrn', 'belashyrra', 'ygorl',
    'star-spawn-emissary-greater', 'star-spawn-emissary-lesser', 'star-spawn-larva-mage',
    'cosmic-horror', 'refraction-of-ilvaash', 'balhannoth',
    'tarrasque', 'kraken', 'kraken-juvenile', 'thessalkraken', 'thessalhydra',
    'astral-dreadnought', 'isperia', 'androsphinx', 'gynosphinx',
    'lazav', 'hertilod', 'nightmare-beast', 'borthak', 'muiral',
    'loup-garou', 'peryton-monstrous', 'maw-of-sekolah', 'thousand-teeth',
    'solar', 'empyrean', 'aurelia', 'archaic', 'archon-of-the-triumvirate', 'ki-rin',
    'alyxian-callous', 'unicorn', 'vampiric-jade-statue', 'trostani', 'riverine', 'sea-fury',
    'maegera', 'elder-tempest', 'zaratan', 'leviathan', 'phoenix', 'auril', 'borborygmos', 'storm-giant-quintessent',
    'halaster', 'drow-matron-mother', 'lord-of-blades', 'hlam', 'zegana', 'githzerai-anarch',
    'jarlaxle', 'oracle-of-strixhaven', 'alyxian-absolved', 'alyxian-dispossessed',
    'githyanki-supreme-commander', 'warlord', 'rezmir', 'bol-bara',
    'devil', 'demon', 'yugoloth', 'rakshasa', 'hag', 'angel', 'couatl', 'dryad', 'pixie', 'satyr', 'slaad', 'otyugh',
    'elemental-fire', 'elemental-water', 'elemental-air', 'elemental-earth', 'mephit', 'genie',
    'golem', 'modron', 'clockwork', 'warforged',
    'giant-frost', 'giant-fire', 'giant-stone', 'giant-cloud', 'giant-storm',
    'drow', 'duergar', 'githyanki', 'githzerai', 'yuan-ti', 'kuo-toa',
    'merfolk', 'birdfolk', 'gnome', 'dwarf', 'elf', 'dragonborn',
    'shark', 'crab', 'octopus', 'big-cat', 'ape', 'elephant', 'dinosaur', 'horse',
    'wyvern', 'myconid', 'treant', 'shambling-mound',
    'hydra', 'chimera', 'basilisk', 'medusa', 'harpy', 'naga',
    'purple-worm', 'roc', 'drider', 'centaur', 'yeti', 'umber-hulk'
  )));
-- Las columnas vienen de 027_board_miniatures.sql; se repiten por si esa migración no se aplicó.
alter table public.map_tokens add column if not exists model_form text;
alter table public.map_tokens add column if not exists show_hp boolean not null default false;
alter table public.map_tokens add column if not exists hp_fraction real;
alter table public.map_tokens drop constraint if exists map_tokens_board_miniature_fields;
alter table public.map_tokens add constraint map_tokens_board_miniature_fields check (
  (model_form is null or (kind in ('monster','npc') and model_form in (
    '', 'wyrmling', 'young', 'adult', 'ancient', 'giant', 'black', 'frog',
    'poisonous', 'constrictor', 'normal', 'black-pudding',
    'form1', 'form2', 'form3'
  ))) and (not show_hp or kind = 'monster')
  and (hp_fraction is null or (show_hp and hp_fraction between 0 and 1))
);
notify pgrst, 'reload schema';
commit;
