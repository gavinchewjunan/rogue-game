# Rogue — Phase 1 Enhancement

This is a conservative first-pass upgrade based on the supplied Grok Workspace project.
The existing classes, skills, town activities, inventory, equipment, progression, and save structure were intentionally left in place.

## Gameplay changes

- Added a **Perfect Dodge counter**: when a player successfully dodges through an enemy's melee contact window, the enemy is briefly stunned and the player performs a bonus-damage counterattack.
- Added a **boss shock-ring telegraph**: close-range boss shock rings now show a warning zone before detonation, giving players a reaction window to escape rather than taking an immediate surprise hit.

## Presentation changes

- Refined the existing dark-fantasy 2D RPG surfaces with warmer gold edging, layered panel backgrounds, subtle depth, and clearer selected-class states.
- Added visible keyboard-focus styling for interactive controls.
- Added reduced-motion handling for users who prefer less animation.

## Compatibility intent

- No fields were added to the persisted game state.
- Existing save data shape was not intentionally changed.
- Existing class IDs, skill IDs, item types, and home/town systems were preserved.

## Validation performed

- Runtime smoke test passed for all six class initializations.
- Runtime smoke test passed for regular live ticks.
- Runtime smoke test confirmed boss warning telegraph creation.
- Full TypeScript/build verification was not completed because dependency installation did not finish in the execution environment. Run `npm ci`, then `npm run typecheck` and `npm run build` in the Grok workspace before publishing.
