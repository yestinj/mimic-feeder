# Approved artwork integration

The selected source files are in `unused-assets/mimic-art-pass/`. The full review archive remains on the original artwork branch. Production integration is authorized. Keep gameplay rules and existing collision footprints independent of decorative art. Magnetism v3 is retained as acceptable for now; the rejected collection glint and deferred staff upgrade are excluded.

## Work

- [x] Refresh GitHub main and compare the art branch: same commit, no missing upstream changes.
- [x] Export reproducible, registered runtime animation atlases from the selected studies, with bounded textures and source metadata.
- [x] Wire mimic actions to live input/events, preserving physics and growth.
- [x] Integrate creatures, male/female variants, cat and dragon animations, pickups and hazards.
- [x] Integrate flexible feeding tentacles, ability icons, spell/activation effects and floor/contact effects.
- [x] Integrate the 360-pixel boss and 88-pixel projectile, with unchanged combat rules.
- [x] Install widescreen backgrounds and remeasure per-texture lighting.
- [x] Check actual HUD, busy scenes, pause/resume, cleanup, reduced motion and performance; run `npm run check`.

Use the pull request preview for review.


## Playtest follow-up: humans and elves

- [x] Agree clearer species silhouettes and shared male/female costume language.
- [x] Create the four revised costume concepts and small-size/silhouette comparisons.
- [x] Create calmer falling and restrained grabbed poses, using continuous complete cycles.
- [x] Check waist registration, loop joins, frame edges and actual gameplay size.
- [x] Export the eight revised clips and matching boss-clear art; preserve logical footprints and rules.
- [x] Run the full project check and a focused performance sample with all four appearances.

Boss presentation, item sizes, visual spawn margins and jump-bite timing are addressed below.

## Cat silhouette follow-up

- [x] Inspect the current whole-cat source and actual runtime scale.
- [x] Prepare a fuller-body, lower-stance proposal and compare it at the same painted width, including gameplay scale (`cat/readability-v3/` in the source studies).
- [x] Review and accept the revised shape.
- [x] Adapt falling, landing and waiting motion and the matching boss-clear art; preserve contact geometry and rescue timing.
- [x] Export, inspect and verify the revised cat in the game.
- [x] Complete the player review of the revised motion.

## Remaining creature fall cycles

- [x] Replace the goblin and dwarf pose jumps with continuous motion from their approved artwork. The goblin scrambles faster and the dwarf falls with a steadier brace.
- [x] Let the wraith finish its cloak drift and slow the dragon's descending wingbeat. Keep the dragon's escape timing and the creatures' collision footprints.
- [x] Inspect the exported frames at gameplay size and verify all four loops in the game, including the transition to dragon escape. Confirm the frame-change regression fails against the previous assets.
- [x] Refine the wraith after the player review. Render a continuous cloth ripple with a steady hood and review the loop at gameplay size.

## Static menu artwork

- [x] Select clear still poses for all How to Play and Results entries, including upright treasure, the compact fireball and a readable crop of the staff.
- [x] Compare the full set on the actual plates, balance the visual sizes and check ring clearance.
- [x] Complete the player review of the revised menu artwork.

The broader fireball and bomb artwork review is tracked in [issue #52](https://github.com/yestinj/mimic-feeder/issues/52).


## Playtest follow-up: edges, mouth timing and display size

- [x] Reproduce clipping at the normal spawn extremes on both sides using actual painted bounds.
- [x] Reserve the full animation extent, both human/elf variants and all cat poses; share the margin with hazard placement and clamp direct spawns.
- [x] Reproduce a rising catch where the logical lid is open but jump/bite artwork stays shut.
- [x] Prioritise the painted open mouth, keep the brief closed snap, add visual anticipation and hold the mouth through the complete tentacle pull.
- [x] Trial a 15% larger visual scale for humans and elves, retaining collision dimensions and matching their boss-clear effect.
- [x] Finish the full project check and focused edge/jump/pull regressions.


## Elf proportions and camera-edge follow-up

- [x] Reproduce the remaining clipping using actual viewport coordinates under camera shake.
- [x] Reserve a 12-pixel gutter for the maximum current shake plus a visible gap.
- [x] Keep humans at 1.15 visual scale and reduce elves to 1.05.
- [x] Extend the regression to both genders and both camera-shake extremes.
- [x] Complete the full project check and inspect the new in-game proportions.

## Rendered pixels and visible motion follow-up

- [x] Confirm all four humanoid animations advance with the default motion setting, and identify the insufficient visible motion.
- [x] Increase limb/cloak movement while retaining cycle periods, registration, proportions and collision geometry.
- [x] Inspect actual rendered pixels at both edges, through window resizing and at double display density.
- [x] Add a deliberately clipped fixture and a continuous falling-edge guard for post-spawn position changes.
- [x] Confirm the guard regression fails without the guard, then complete the full project check.

The reported natural half-offscreen goblin remains unreproduced in the freshly loaded build; controlled edge checks do not establish its original cause.

## Elf motion and human size adjustment

- [x] Retain the accepted human animation and increase human display size by about 7% (1.15 to 1.23).
- [x] Increase elf arm, leg and cloak movement at the same size and cycle speed.
- [x] Update the source proof to show the current display scales and capture both poses in the game.
- [x] Preserve collision dimensions and run `npm test`, focused gameplay/pixel regressions and export checks.

## Bomb size adjustment

- [x] Reduce falling bomb artwork by 15% while retaining the selected fuse animation.
- [x] Preserve its contact dimensions and align the smaller painted base to the existing contact edge.
- [x] Capture the bomb at gameplay size and check the lit fuse through several animation frames.
- [x] Complete `npm test` and the focused production-header art-feedback regression.

## Further bomb, diamond and health potion size adjustment

- [x] Reduce bombs by another 10% from the first size trial.
- [x] Reduce diamond and potion artwork by 20% and match their floor break effects.
- [x] Retain contact geometry, animation timing and painted-base registration.
- [x] Complete `npm test`, the focused visual-size regression and comparison/floor captures.

## Crown and diamond size adjustment

- [x] Reduce crown artwork by 15% and diamond artwork by another 10%, including their floor effects.
- [x] Finish the size/contact regression, inspect game/floor comparisons and run the full project check.
- [x] Correct horizontal edge adjustments to preserve pickup contact offsets and vertical movement.

## Boss entrance and spacing

- [x] Use the demon's name as the single entrance headline and place its card below the painted body.
- [x] Reduce boss artwork by 10% and raise its centre by 10 reference pixels, retaining combat dimensions.
- [x] Align the charge and projectile origin to the resized hands while retaining projectile size and attack cadence.
- [x] Keep the entrance rumble/shake at normal camera zoom, and fade HUD pieces under the actual painted wings/body.
- [x] Complete the full project check and inspect the revised entrance/flight captures.

## Smaller boss and balance integration

- [x] Reduce boss artwork by another 15%, to 0.765 scale, with matching emitter placement.
- [x] Integrate main after balance PR #46 (`6327879`), using its boss-flinch rule and unit test once.
- [x] Preserve damage from every hit while preventing flinch restarts during the hit pose and for 1.5 seconds after recovery.
- [x] Reproduce the frozen-boss issue with ordinary rapid-firing input, then confirm the restored rule lets it move and attack.
- [x] Complete the full project check with the recovery integration regression.

## Integration with updated main

- [x] Checkpoint the existing artwork locally before merging main.
- [x] Incorporate all of balance PR #46 through main, preserving its rules and the selected artwork.
- [x] Resolve code, test-hook and documentation overlaps without duplicating the boss rule or test.
- [x] Pass lint, strict TypeScript, all 130 unit tests and the production build.
- [x] Pass the focused boss presentation and repeated-hit integration check.
- [x] Confirm the merged cat/HUD fade with the selected cat artwork.
- [x] Commit the resolved integration and make the combined preview available for play review.
