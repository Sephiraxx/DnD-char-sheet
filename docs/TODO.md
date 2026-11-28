# To do

In order:

1. **Finish the pixel spell batches 31–39** (levels 6–9). Batches 00–30 are done.
2. **Make the spells that move creatures actually move them** (see below).
3. **Keep lasting effects on the board for as long as they last** (see "Lasting effects" below).
4. **Bring every sprite to 32 px**, like the ones in `assets/minis-pixel` that are being tested now. While doing it, make
   mini customisation much better, including custom painting.
5. **Move the terrain to the pixel style**: generated maps, floors, walls, furniture and props, so the minis and
   spells don't clash with the map.

## Lasting effects

Effects that last should stay drawn, in the pixel style, until they end:
- **Terrain:** Grease, Spike Growth, Entangle, Web, Cloud of Daggers, Moonbeam, Spirit Guardians, clouds and fogs, walls.
- **Buffs on allies:** Bless, Shield of Faith, Haste, Heroism and similar.
- **Auras and circles around a creature:** Halo of Spores, Spirit Guardians, Aura of Vitality, the paladin auras, and so on.

What already exists:
- `board.js` keeps an event alive while the spell is active: combat rounds (with a real-time fallback outside
  combat), concentration, and removal of an observed effect on the character sheet. It passes `pose.linger`
  (1 → 0 as it ends). A stale sheet/concentration flag cannot extend the original duration indefinitely.
- `BoardPixelFX` calls a definition's `linger(s, kit)` loop during that time (`board-pixel-fx.js:1073`, BRIEF.md).
- **Rules/lifetimes done (2026-11-28):** Fog Cloud, Darkness, Hunger of Hadar, Stinking Cloud and Cloudkill share
  opaque sphere geometry for sight, figure hiding and targeting, including vision from inside the sphere.
  Fog Cloud grows by slot; Cloudkill moves 10 ft away from the current caster at each later caster turn start,
  using moving-zone synchronization, persistence and restoration. Its CON saves and damage remain zone effects.
- Visual-only terrain, duration buffs and spell auras now persist/restore their original lifetime too; early
  removal records an end marker so reload cannot revive them. Grease
  keeps its non-concentration minute; Wall of Force/Ice/Stone/Thorns and Prismatic Wall have board geometry,
  and Spirit Shroud has its following 10 ft aura. Long buffs no longer get cut off at the old 24-hour ceiling.
- Cast history retains up to 80 active lasting events and 40 recent finished/instant events; instant spam cannot
  evict an active effect. When the active limit is reached, the oldest events go first.
- Class-feature events follow conscious characters on the map, stop at 0 HP/unconsciousness or departure, and
  return on recovery: `halo-of-spores` (Spores druid 2+, 10 ft), `aura-of-protection` (paladin 6+),
  `aura-of-devotion` (Devotion 7+), `aura-of-warding` (Ancients 7+) and `aura-of-courage` (paladin 10+).
  Paladin radii are 10 ft, increasing to 30 ft at paladin level 18. Class levels include multiclass views;
  public summaries share only aura IDs/radii. These events draw only and never roll or apply bonuses.
- `test/board-spell-flows.test.js` walks every spell below plus all other finite-duration buffs, spell auras and
  walls in the catalog; it checks combat/real-time expiration, concentration/effect removal, persistence,
  obscuring sight, Cloudkill movement/restoration, cast retention, class auras and the final linger fade.

Lifetime audit (all rows also receive active-event retention and reload protection):

| Spells | Lifetime | Previous gap |
|---|---|---|
| Grease | 10 rounds / 1 minute; no concentration; sheet removal can end it early | Visual-only lifetime did not persist or follow combat rounds without a sheet |
| Entangle, Cloud of Daggers, Moonbeam, Stinking Cloud, Hunger of Hadar | Concentration, at most 10 rounds / 1 minute | Shared expiration gaps; visual-only terrain lacked persistence |
| Spike Growth, Spirit Guardians, Darkness, Cloudkill, Silence | Concentration, at most 100 rounds / 10 minutes | Shared expiration gaps; Cloudkill also did not move |
| Web, Fog Cloud | Concentration, at most 600 rounds / 1 hour | Shared expiration gaps; visual-only terrain lacked persistence |
| Wall of Fire, Wind Wall | Concentration, at most 10 rounds / 1 minute | Shared expiration gaps; Wind Wall lacked persistence |
| Blade Barrier, Wall of Force/Ice/Light/Sand/Stone/Thorns/Water | Concentration, at most 100 rounds / 10 minutes | Shared expiration gaps; Force/Ice/Stone/Thorns also lacked geometry |
| Prismatic Wall | 100 rounds / 10 minutes; no concentration | Missing geometry and visual-only lifetime persistence |
| Bless, Haste, Heroism, Aura of Vitality, Holy Aura, Crusader's Mantle | Concentration, at most 10 rounds / 1 minute; observed sheet removal | Visual-only lifetime persistence and shared expiration gaps |
| Shield of Faith, Aura of Purity, Aura of Life | Concentration, at most 100 rounds / 10 minutes; observed sheet removal | Visual-only lifetime persistence and shared expiration gaps |
| Other catalog buffs/auras/walls with a finite duration | Catalog duration, concentration when applicable, observed sheet removal | Same generic lifetime fixes; Spirit Shroud lacked geometry; long buffs were truncated |

The shared expiration gaps were an expired zone reverting to its real-time deadline and an active but stale
sheet/concentration flag keeping an event alive forever. The board now bounds those flags by the original rounds.

What's missing:
- Most pixel definitions have no `linger` loop (only about 50 of about 440 do). Without one, a zone falls back to the
  old soft look or nothing.
- Buffs and creature auras need a small loop that follows the token (a ring, sparkles, a tint).
- Fog Cloud, Darkness, Hunger of Hadar, Stinking Cloud, Cloudkill, Silence, Wall of Fire, Moonbeam, Spirit Guardians,
  Entangle and Spiritual Weapon get their lasting art in batches 40–41 (`linger`, `lingerAir`, `fog`, see
  `docs/pixel-spells/RESERVED.md`).
- One way to do it: a "linger pass" of batches, like the spell batches, where Codex adds `linger` to the lasting
  spells and the checker also takes a contact-sheet frame mid-linger.

## Spells that should move creatures

Today the pixel effects only shake the figure (a short visual knockback that snaps back to its square). Only
these spells change positions on the board (`board.js` `resolveSpellSave` / `spellHit`, helpers
`Spells.pushDestination` / `pullDestination` in `board-spells.js`):

- Thunderwave: pushes 10 ft on a failed save.
- Thorn Whip: pulls 10 ft toward the caster on a hit.
- Misty Step (30 ft) and Far Step (60 ft): the caster moves to the square the player picks (`destinationRange`).
- Disintegrate: the token is removed when it drops to 0.

The three kinds of work:

### 1. Pushes and pulls away from or toward the caster

Done for the first slice (2026-11-28): `Spells.forcedMove(id)` in `board-spells.js` is the table (push or pull, feet,
on a failed save or a hit, from the caster, the spell's point or its line), `Spells.forcedDestination` works out the
square, and `resolveSpellSave` / `spellHit` in `board.js` use it for every spell in the table. The cast's board
metadata now carries the spell's `point` and, for lines, `dir` and `length`.

| Spell | Movement | Status |
|---|---|---|
| thunderwave | Push 10 ft (failed save) | Moves |
| thorn-whip | Pull 10 ft toward the caster (hit) | Moves |
| gust | Push 5 ft (failed save) | Moves |
| pulse-wave | Push or pull 15 ft (failed CON save) | Done: Empujar/Atraer toggle in the board cast UI, default push; one choice travels in the cast metadata and applies to every failed save |
| gust-of-wind | Push 15 ft along the line (failed STR save at turn start) | Done: concentration zone, 60 ft × 10 ft, no damage; removed generic cast-time saves to follow 2014 turn-start timing. Bonus-action direction changes and doubled movement cost toward the caster remain at the table, outside this slice |
| lightning-lure | Pull 10 ft toward the caster (failed save) | Pulls first, then applies damage only within 5 ft; a successful save does neither. Off board, the roll reminds the table of the distance requirement |
| grasping-vine | Pull 20 ft toward the vine (failed Dex save) | Optional cast lash and later bonus-action board lashes; its first-lash action rule is also reused by Dust Devil movement |
| thunderous-smite | Push 10 ft (failed save), plus prone | First melee weapon hit consumes the spell and offers a default-checked 2d6 thunder rider (4d6 on a crit), including off board; the board save only handles push and prone |
| dust-devil | Push 10 ft away (failed save) | End-of-turn zone save within 5 ft; Remolino moves it up to 30 ft using the vine's first-use rule, syncing and persisting its area, push origin and art |
| bigbys-hand | Forceful Hand pushes 5 ft + 5 ft × spellcasting modifier; Grasping Hand can drag | Done: place a Large (2×2) hand; Mano moves it up to 60 ft, then optionally contests a push or grapple at 5 ft. First use on the cast turn is free; later uses spend a bonus action. Push uses +8 with advantage against Medium or smaller and the hand follows; grapple records Agarrado and subsequent hand moves drag the creature. The save-request text explicitly identifies the Strength (Athletics) contest stand-in. Clenched Fist, Interposing Hand and release adjudication stay at the table |
| telekinesis | Move the creature up to 30 ft (contest) | Done: cast and later Telequinesis action pick a Huge or smaller creature within 60 ft and a free destination within 30 ft of it and 60 ft of the caster. A spellcasting check sets the opposing Strength request's DC (explicit contest stand-in); winning moves it and applies Restringido through the end of the caster's next turn. Objects stay at the table |
| catapult | Hurls an object, not a creature | Probably nothing to move |
| eldritch-blast | Repelling Blast: push 10 ft per beam | Done: detects repelling-blast-PHB in class/multiclass invocation choices (or feat options); spellHit delegates to the DM and serializes every hitting beam, including repeated hits on one target. No push without the invocation |

### 2. Pulls toward an area's centre and area pushes

Point pulls/pushes reuse `forcedDestination`; Gravity Fissure uses occupied line squares and creature footprints
to select nearby targets and stop outside the line.

| Spell | Movement |
|---|---|
| gravity-sinkhole | Pull 5 ft toward the centre (failed save) — moves (forcedMove table) |
| gravity-fissure | Done: targets creatures in the finite 100 ft × 5 ft line and within 10 ft of it. In-line CON saves take 8d8 force, half on success, without movement. Outside-line failures take 8d8 and pull only to the first adjacent square, never onto the line; successes take no damage and do not move. Already adjacent creatures stay put |
| maelstrom | Done: 30 ft radius concentration zone; at turn start, failed STR save takes 6d6 bludgeoning and pulls 10 ft toward the centre carried in zone metadata; success does neither. No cast-time save. Difficult terrain remains at the table, outside this slice |
| whirlwind | Done: 10 ft radius, 30 ft high cylinder. Initial and first entry each turn request DEX for 10d6 bludgeoning, half on success; failed saves by Large or smaller creatures request STR, failure applies Restringido. Torbellino spends an action to move up to 30 ft along the ground, carrying restrained creatures at their offsets. Blocked passengers remain and are released. Height, rising and falling stay at the table |
| tsunami | Done: wall up to 300 ft long, 300 ft high and 50 ft thick, with initial STR for 6d10 bludgeoning (half on success). At each later caster turn start it advances 50 ft along its original caster-to-centre direction and carries creatures, stopping passengers at obstacles. Huge or smaller creatures swept by it request STR once per round for 5d10, decreasing by 1d10 per subsequent move, no damage on success. Each caster turn end reduces height by 50 ft; zero ends the zone. The 2D board leaves swimming out and vertical effects to the table |
| watery-sphere | Done: placed 5 ft radius zone requests STR initially and on entry. Success ejects to the nearest reachable free footprint outside (automatic nearest choice); Huge or larger auto-succeed. Failure applies Restringido. Esfera spends an action to move up to 30 ft straight, carrying restrained creatures at the same offsets; blocked passengers stay behind and are released. Ending the spell releases all passengers. Voluntary failure, water/breathing, capacity adjudication and vertical hovering stay at the table |
| destructive-wave | Prone only (no move) |
| tidal-wave | Prone only (no move) |
| control-winds | No board movement (no forced move); wind effects stay at the table |
| reverse-gravity | No board movement (vertical only); upward/downward falling stays at the table |

### 3. Teleports

Some work like Misty Step: a destination square for the caster, and for some spells the targets too. Others mark
creatures as away, with a manual return or an automatic return when their spell ends.

| Spell | Who moves, and how far | Status |
|---|---|---|
| dimension-door | Caster up to 500 ft, plus one willing creature | Done (catalog ID: `dimension`, also accepts `dimension-door`): pick a free destination without requiring sight, then optionally a willing creature within 5 ft, of the caster's size or smaller; nearest free adjacent landing is automatic |
| thunder-step | Caster up to 90 ft, plus one willing creature | Done: pick a visible free destination and optional passenger; the CON save and 3d10 thunder (upcast normally) affect creatures within 10 ft of departure, excluding both travelers |
| steel-wind-strike | Caster up to 5 ft from one of the targets | Done: choose up to five visible creatures within 30 ft, resolve their attacks, then pick a visible free square within 5 ft of any chosen target (hit or miss), or skip |
| vortex-warp | Target up to 90 ft (failed save) | Done: pick another visible creature, then a visible free destination fitting its size; CON failure teleports via resolveSpellSave. Target and destination ranges increase by 30 ft per slot above 2nd |
| scatter | Up to five creatures, up to 120 ft each | Done: choose up to five visible targets within 30 ft, then assign distinct visible free destinations within 120 ft; same-side allies move willingly, others move on failed WIS saves |
| tree-stride | Caster, tree to tree | Done: start adjacent to terrain trees (`t`), pick a free square outside and adjacent to a different tree within 500 ft; Zancada arbórea repeats once per round during concentration, with duration and round use restored after reload. The map has no tree species or trunk sizes; the table adjudicates those |
| freedom-of-the-winds | Caster | Done: defined in book-content.js (Tal'Dorei, level 5; the lab's level 2 fallback is incorrect). Cast the buff, then Vientos · reacción chooses a visible free destination within 60 ft, spends the reaction and ends concentration. The table confirms the triggering attack/spell and whether leaving its range avoids it |
| teleport | Removed from the map | Done: caster plus up to eight picked willing allies within 10 ft become away; the DM restores them manually. Objects and destination/mishap adjudication stay at the table |
| plane-shift | Removed from the map | Done: choose willing travel (caster plus up to eight allies within 5 ft) or an unwilling creature within reach (melee spell attack, then CHA save on hit; failure becomes away). The DM restores them manually |
| word-of-recall | Removed from the map | Done: caster plus up to five picked willing allies within 5 ft become away; the DM restores them manually. Sanctuary designation stays at the table |
| transport-via-plants | Removed from the map | Done: caster plus picked willing allies within 5 ft become away; the DM restores them manually. Suitable plants and stepping through later stay at the table |
| banishment | Hidden until it ends | Done: CHA saves within 60 ft, one extra target per slot above 4th; failures become away and return when concentration/duration ends, to departure or the nearest free footprint. Native-plane exceptions stay at the table; the DM can use Mantener fuera |
| maze | Hidden until it ends | Done: one visible creature within 60 ft, no save; becomes away until concentration/duration ends. Manual DM return ends its board lifetime too. The DC 20 INT escape action and automatic escapes stay at the table |
| temporal-shunt | Hidden until it ends | Done: WIS saves within 120 ft, one extra target per slot above 5th, all targets within 30 ft of one another; failures become away until the caster's next turn starts. The table confirms the reaction trigger |
| blink | Hidden until it ends | Done: for 1 minute, one logged d20 at each caster turn end; 11+ becomes away and returns at the next turn start or spell end. Landing automatically uses departure or the nearest free footprint within 10 ft |
| etherealness | Hidden until it ends | Done: caster becomes away for up to 8 hours; at higher slots pick up to three willing creatures total per slot above 7th, including caster, within 10 ft. Owner/DM can move it through terrain while away or dismiss it; return uses its current square or nearest free footprint |

Away tokens are retained and synchronized independently of DM concealment (`hidden`). The DM sees a faint ghost and
a **Fuera del tablero** list with manual return controls. Apply `supabase/migrations/030_board_away.sql` for persisted
absence and the unique Blink turn-roll claim. Lifetimes reuse spell-zone persistence, concentration, duration and
the zone turn hooks. If no legal return square exists (including Blink's 10 ft limit), the token remains away for
the DM to make space; no token is deleted.

### Forced movement from conditions

Some spells only make the target move on its own turn: command ("flee", "approach"), dissonant-whispers,
fear, compelled-duel and crown-of-madness. These are probably fine left to the players.
