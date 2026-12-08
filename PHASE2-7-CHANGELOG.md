# Rogue Enhanced — Phase 2 to Phase 7

This update keeps the existing real-time, top-down action roguelike loop and builds on the original six classes, town services, combat skills, equipment, sealed chests, ember upgrades, and local save format.

## Phase 2 — Enemy variety and combat AI
- Elite enemies and elite bosses now roll one of four readable affixes:
  - Swift: moves faster and hits harder.
  - Ironbound: has increased health and defense.
  - Bloodbound: restores part of the damage it deals.
  - Volatile: leaves a delayed blast when defeated; the blast is telegraphed before detonation.
- Cultists and wraiths now use ranged dark bolts and reposition when approached instead of behaving like ordinary melee enemies.
- Bosses announce a final phase at low health and use a tighter aimed fan pattern. Their healing is tuned down slightly so the fight remains dangerous without becoming an endless health race.
- Elite affixes are indicated in the arena with compact letter markers and translated enemy labels.

## Phase 3 — Permanent progression
- Added two ember upgrades to the existing meta progression shop:
  - Iron Resolve: +1 defense per rank.
  - Quick Reflexes: 5% faster dodge recovery per rank.
- Existing Blood Memory, Buried Purse, Second Wind, Old Spark, and Keener Edge upgrades remain intact.
- Existing XP level-ups continue to increase health and attack, preserving the original progression cadence.

## Phase 4 — Home and companion progression
- Preserved the existing home, echo field, dock, casino, hearth, tailor, and kennel systems.
- Added three home restoration levels. Restoring the hearth costs increasing amounts of gold, improves town healing, and grants a small permanent starting-health bonus on future adventures.
- Companions now gain bond from defeated enemies (extra bond from bosses, capped at level 10).
- Lamp moth healing scales with bond; coin rat rewards scale with bond; mercy dove retains its once-per-dive protection.
- Added persistent expedition records: total foes defeated, bosses defeated, and best wave reached.
- Existing home saves are upgraded with safe defaults when new fields are missing.

## Phase 5 — Visual/readability polish
- Refined the main selection panel, cards, focus states, and surfaces toward a more finished 2D RPG presentation while retaining the original character and environment assets.
- Added visible affix markers to elite enemies so their combat modifier can be identified during a fight.
- Preserved reduced-motion handling and keyboard focus visibility.

## Phase 6 — Save safety
- Added a save version marker while continuing to accept older unversioned saves.
- Each save keeps a previous snapshot as a backup; loading falls back to that backup if the primary save is invalid.
- Clearing progress now clears both the primary and backup save.
- Home data is normalized and range-checked on load so missing or malformed new fields fall back safely.

## Phase 7 — Balance and verification
- Reduced the frequency and amount of boss healing slightly while adding a more demanding low-health phase.
- Added persistent run records to make repeat challenges measurable.
- TypeScript type-check passed for `src/game/home.ts` and `src/game/dungeon.ts` using the installed TypeScript compiler.
- Syntax transpilation passed for the modified game logic and React game component.
- A full dependency-backed application build and browser QA could not be run in this environment because project dependencies were not available from the package cache and the package install timed out. Treat this archive as an enhanced development build, not a fully certified production release.

## Compatibility notes
- The original game save keys are retained (`rogue-save`, `rogue-home`, and `rogue-meta`).
- Existing home and meta data receive defaults for the newly introduced fields.
- No account system or remote database was introduced; progression remains local to the browser as in the original project.
