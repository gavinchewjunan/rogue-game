# Rogue Enhanced — Phase 9: Big Fat Fish Easter Egg & Combat Presentation

## Big Fat Fish secret character
- Added a seventh playable class, **大肥鱼 / Big Fat Fish**, using the supplied character artwork as its in-game portrait/sprite.
- Added a hidden unlock: click the ROGUE title five times on the title screen. The unlock is stored locally and remains available on later visits.
- Added the exclusive iron-basin weapon family with rarity names, a custom basin swing animation, a cool-blue idle aura, and a gentle idle bob.
- Reused the existing Rage/Stun combat foundation for the exclusive **铁盆奥义 / Basin Crash** skill; the skill hits nearby enemies, stuns survivors, restores 3 HP, and creates a stronger impact shake.
- Added the character to the tailor after it has been unlocked. Existing saves remain readable.

## Character and combat presentation
- Added subtle idle bobbing to player characters.
- Added individual iron-basin weapon rendering and a sweeping basin-crash arc with impact sparks.
- Added pulsing boss auras, a stronger double-ring treatment for the final phase, and animated warning circles for boss shockwave telegraphs.
- Added a stronger camera shake when a boss enters its final phase.

## Verification
- Both modified TypeScript/TSX files pass TypeScript transpilation syntax checks.
- Full typecheck/build and in-browser gameplay QA could not be completed because project dependencies are not installed; `npm ci` timed out in this environment. The ordinary `tsc --noEmit` check is blocked by missing `node` and `vite/client` type packages.
- Added a soft directional slash trail to melee attacks across the existing classes, with class-specific accent colors, so the basic attack loop reads more clearly in motion.
