# Approved artwork integrated

The selected art and motion directions run in the Phaser game. The artwork branch can be reviewed through its Cloudflare pull request preview.

## Result

- Registered mimic clips cover the closed disguise, opening/bite, movement in both directions, moving with an open mouth, jumps/double jumps, landing, dash, casting, contact hurt, milder floor-miss flinch and the accepted v4 slack-lid/tongue death. Wood and metal remain rigid; supporting flesh supplies the motion.
- Illustrated creatures use their selected falling/grabbed poses. Humans and elves have male/female variants sharing one gameplay role and collision geometry. The accepted readability revision gives humans burgundy clothing and steel armour, and elves silver hair, visible ears and flowing green cloaks. Their falling and grabbed clips use continuous complete loops. Dragon wing phase continues through falling, escape and grabbing, with a gradual change in cadence and body lean. The whole-body cat uses a foot-pinned landing, subtle waiting motion and the existing rescue fade.
- Painted pickups, brighter Shadow Bolt, Fireball and the accepted floor/contact effects are active. Tentacles are shaded flexible plum ribbons with a curl behind and in front of prey; the chain art is retired. Ability, guide and medal pictures use the new art with transparent padding accounted for. HUD fading also uses occupied mimic artwork rather than the padded atlas canvas.
- The larger boss has separate continuous wings and casting-body layers, hit/death clips, edge folding, a held charge and an 88-pixel projectile head. Ignition tail/head layering joins the held cue to the released projectile.
- All ten widescreen backgrounds are installed. Ambient lights use the actual source texture dimensions and new painted positions, at restrained intensity. Existing dust/embers/spores/sparks are reused.

Existing rules, contact geometry, speeds, growth, cooldowns, scoring and save behavior are preserved. The former sprite-dependent object footprints are now explicit data in `src/rules/objects.ts`. Boss hit-stun duration is explicit and retains the original seven frames at 12 fps. Visual anchors and decorative extent remain separate from physics. Painted pickup tips stay aligned to the existing leading contact edge, so larger artwork joins its floor animation without sinking into the floor first. The accepted larger item/boss artwork can extend outside those original logical bounds.

One-shot feedback remains meaningful with reduced motion; optional decorative loops hold, dash wakes are omitted, and existing motion settings still control shake and atmosphere. Effects and action clips pause with their scenes. Existing audio is retained; no new recordings were added.

The provisional Magnetism activation is retained as acceptable for now. The rejected treasure collection glint and deferred staff upgrade are excluded.

## Assets and reproduction

`public/assets/art/` contains registered, trimmed WebP atlas pages, menu thumbnails, HUD images and `manifest.json`. The exporter writes frame metadata to `src/art-atlases/` and clip metadata to `src/artManifest.ts`. Vite bundles both so the loader can request artwork without fetching each atlas description first. Atlas source dimensions do not establish collision geometry.

`node scripts/export-art.js` reproduces the runtime exports from the selected sources in `unused-assets/mimic-art-pass/`. Recipes are in `scripts/art/clips.js`. A comma-separated prefix argument can export selected clips; `--static` exports backgrounds/icons/thumbnails, and `--compact` trims atlas space and refreshes metadata. The exporter uses the project's headless Playwright Chromium. It measures occupied bounds, shares identical frame rectangles, trims unused atlas space and checks frame edges. Full-canvas representative stills stay in `unused-assets/mimic-art-pass/runtime-stills/` for export references; the game reuses atlas frames instead of loading those images again. It does not generate new artwork. Keep the selected study sources and legacy reference assets with the export recipes when preserving the work.

The preview branch retains the source files loaded by the export recipes and the superseded shipped art under `unused-assets/legacy-art/`. Earlier concepts, comparison boards and review recordings are archived with the original artwork branch. The production build only uses the exports in `public/assets/`.

## Verification

The initial integration passed `npm run check`: tooling lint, strict TypeScript, all 124 unit tests, production build and the complete Playwright playtest under the production base path and CSP. The new runtime-art check was first run against the pre-integration build and failed as intended. Added assertions cover the registered mimic/background, unchanged mimic footprint, both human variants with identical original geometry, exact pause-frame behavior, and leading-edge registration of the larger pickups with unchanged body sizes. Loading tests exercise an atlas image retry and a missing atlas image with Reload recovery.

All 84 runtime clips (1,827 timeline frames; 1,676 unique images) fit atlas pages no larger than 2048 pixels. No rendered frame touches an export edge above alpha 16. The cat landing's lowest occupied row stays fixed through all 12 landing frames. Compressed animation atlases total about 18.1 MiB; their raw RGBA area is about 225.1 MiB before browser-specific allocation. These are asset sizes, not a measured GPU-memory budget or FPS benchmark.

The ten floors were captured with the actual HUD and ambient lighting. Unobscured early/lava/void scenes and boss flight/death were separately captured through the supported test hook, without page or console errors. Captures are in the ignored `playtest-output/art-review/`. These controlled captures complement the full gameplay playtest; final artistic acceptance remains the user's review of the running game.

[Machine-readable verification](verification.json) · [Work checklist](plan.md)

## Integration review

The [6 December review](../../reviews/art-integration-review-2026-12-06.md) removed 84 redundant still loads, unused composite boss clips and repeated animation frames from atlas storage. It also replaces per-frame tentacle polygon allocations with reused geometry and direct triangles, avoids unnecessary depth sorts and transform changes, updates existing loops immediately when reduced motion changes, closes the painted bite at contact, registers side-hit droplets to the actual world floor and centres medal art using its occupied frame. The revised splash uses the already selected painted components.


## Human and elf readability follow-up

The [accepted motion proof](../../unused-assets/mimic-art-pass/humanoid-readability/motion-study-v1.html) are integrated locally. Full continuous cycles replace the earlier few-pose loops, increasing atlas raw area from the review snapshot's 186.6 MiB to 222.3 MiB. The runtime still reuses atlas frames instead of loading 84 extra still textures, and all animation deformation is baked offline. Human and elf collision footprints and gameplay timing are unchanged. The original review's performance measurements describe its earlier asset snapshot; subsequent checks are recorded separately in the verification JSON.


## Spawn edges and mouth timing follow-up

Normal spawn placement now reserves the full painted horizontal extent across animation frames, both human/elf variants and the cat poses, with a small visible edge gap. Hazard clearance uses the same margin, and direct spawns are clamped to it. Collision geometry is retained. Humans and elves now have a 15% larger decorative display scale; the same factor applies to their boss-clear dissolves without adding texture data.

The open-mouth state now takes priority over jump, landing and bite-recovery artwork after the existing 110 ms closed snap. A brief 80 ms visual look-ahead opens the lid as a rising jump approaches food, and active tentacles keep it open through the full pull. The original contact rules and jump physics are unchanged.

`npm run playtest -- --art-feedback` runs the focused edge, scale, rising catch and complete tentacle-pull regressions. The initial build failed: it produced 2,991 clipped edge samples and no visibly open rising frames before or after the bite snap. The corrected build passes, alongside the full project check.


The subsequent right-edge report was reproduced under camera shake: the earlier check measured world bounds, so it missed viewport translation beyond the four-pixel gutter. The gutter is now 12 design pixels, covering the strongest current gameplay shake and a visible filtering gap. The regression checks the actual camera transform at both maximum shake extremes and explicitly exercises both humanoid genders. Elf display scale is now 1.05 versus humans at 1.15, making the elves about 9% smaller than the preceding trial while preserving a slightly taller silhouette. Collision dimensions remain unchanged.

## Rendered pixels and visible motion follow-up, 7 December

A later playtest still reported a half-offscreen goblin. That natural occurrence has not been reproduced in a freshly loaded build. The checks now inspect actual rendered pixels independently of the reported sprite rectangle, at wide, square and portrait window sizes and double display density. A deliberately half-offscreen goblin must fail the pixel check. Ordinary falling objects also enforce the painted edge gutter during every update; this covers position changes after spawn. Tentacle pulls, magnetic attraction and dragon flight retain their own movement.

The human and elf animations were advancing with reduced motion off, but their movement was too subtle at gameplay size. The revised loops increase human arm and leg movement and elf cloak movement while keeping the accepted costumes, slow cycle periods, waist anchors and display scales. Motion is still baked offline. The pixel check measures silhouette displacement at a fixed anchor, including limbs moving within the overall head-to-foot rectangle; it separately checks that all four runtime animations advance.

The [updated source motion proof and gameplay captures](../../unused-assets/mimic-art-pass/humanoid-readability/motion-study-v1.html) record this revision. Detailed test observations are written to the ignored `playtest-output/rendered-art.json`. A preview already open on a static server retains its loaded code; use a fresh preview address or reload after a rebuild.

The complete `npm run check` passes after this revision: lint, strict TypeScript, 124 unit tests, build and all production-header Playwright scenarios. The actual-pixel checks cover 56 edge frames with no clipping; all four humanoid silhouettes move about 5–6.3 screen pixels across sampled poses at a 1280-pixel game width. Original human captures move only one pixel and fail the new motion assertion. Disabling the continuous gutter guard makes the displaced-goblin regression fail.

## Stronger elves and slightly larger humans

The next playtest accepted the human motion but found the elves too subtle. Elf arm and leg movement is now stronger, with a wider trailing-cloak movement at the same cycle speed. Humans retain their accepted animation and increase from 1.15 to 1.23 display scale, about 7% larger. Elves remain at 1.05. Collision geometry is unchanged; the existing edge safeguard is retained without further changes.

The small row of the [humanoid motion proof](../../unused-assets/mimic-art-pass/humanoid-readability/motion-study-v1.html) matches the current display scales. The original artwork branch retains the recordings and the gameplay captures. Validation for this visual adjustment: `npm test` and `npm run playtest -- --art-feedback` pass, together with the loop, waist-registration and frame-edge checks. The new size assertion fails against the preceding build, and both previous elf motion measurements fall below the stronger motion criterion.

## Smaller bomb trial

The initial smaller-bomb trial used 0.85 display scale, a 15% reduction. The accepted casing, turning and lit fuse use the same animation frames. The existing 77.625 × 86.0625 contact footprint is retained, with the painted base aligned to its bottom as before. The explosion retains its selected world size and timing. No atlas re-export or additional textures are needed for this display adjustment.

The focused art-feedback check now covers the bomb's maximum painted width through its turn, its contact dimensions and base registration. It fails against the previous larger bomb. Gameplay and four isolated rendered-frame captures are recorded in the ignored `playtest-output/bomb-size/` folder.

## Bomb, diamond and health potion size follow-up

The next playtest requested another small bomb reduction and smaller diamonds and health potions. Bomb artwork uses 0.765 display scale, another 10% below the first trial. That trial reduced diamond and potion artwork to 0.8 scale, a 20% reduction. Their floor break effects use the same display factor so the intact item matches the start of the break. The existing animation frames, gameplay contact dimensions and painted-base registration are retained.

The focused visual-size regression fails against the preceding build; previous measured sizes fail each new item's size criterion. Comparison gameplay captures and all three floor effects are recorded in the ignored `playtest-output/pickup-size/` folder. No textures are added or re-exported.

The following treasure adjustment reduces crowns by 15% to 0.85 scale and diamonds by another 10% to 0.72. Their floor effects follow the same scales. Current gameplay comparisons with a human and both floor effects are in `playtest-output/crown-diamond-size/`. The focused size check fails against the previous treasure sizes; contact geometry is retained.

That check also exposed an edge-safeguard issue: resetting an Arcade body during a horizontal correction loses its custom offset. A near-zero rounding correction could therefore disturb a diamond's vertical contact alignment and interrupt its fall. The safeguard now ignores negligible rounding differences and translates only the horizontal body/sprite coordinates, preserving the vertical offset, velocity and pending frame movement. The pixel regression deliberately displaces both crowns and diamonds past both edges and checks their vertical contact alignment as well as visibility.

## Boss entrance and spacing follow-up

The boss now arrives under one large name headline, with its card below the body instead of over its legs. The separate small "Boss fight" label is removed. Boss artwork uses 0.9 scale and its centre moves from 100 to 90 reference pixels (140.625 to 126.5625 design pixels). The lower painted edge sits about 29 design pixels higher in the sampled entrance, with a clear gap above the card. HUD fading now follows the painted wings/body rather than only the combat rectangle.

The existing rumble and shake remain, at normal camera zoom so the boss and mimic stay inside the view. Health, speed, hit-stun, death timing and combat footprint are retained. The projectile origin follows the resized hands; the charge and released projectile retain their selected world sizes and firing cadence. This is a placement adjustment, including its emitter, rather than a change to those combat dimensions.

`npm run playtest -- --boss-presentation` checks the actual headline text, card/body clearance, upper playfield placement, peak wingspan, camera zoom and original combat footprint. It fails against the preceding entrance. Before/after captures and regression observations are in the ignored `playtest-output/boss-presentation/` folder. No atlas export or new artwork is needed.

The next size trial reduces the boss by another 15%, to 0.765 of its original integrated size. The card, normal camera zoom, combat dimensions and projectile sizes are retained, and the emitter follows the smaller body. The latest captures are `smaller-entrance.png` and `smaller-flight.png` in that folder. Preview URLs need no art-version query parameter: reload an open tab after rebuilding. `?test&floor=2` remains the optional unsaved practice mode.

## Boss flinch integration with merged balance work

The anti-freeze rule belongs to balance PR #46, now merged into main as `6327879`. The artwork branch incorporates that main commit. Its `BossFlinch` rule and unit test match main exactly, with recovery connected to the replacement art's explicit hit-animation timing. A hit still deals damage, but it cannot restart the current flinch; after recovery, the boss keeps moving and firing through hits for 1.5 seconds of play before another flinch can start. Shadow Bolt's 250 ms cooldown is retained.

The ordinary-input reproduction previously held the Floor 2 boss in its hurt pose until death. With the restored rule, the same stream of bolts lets it recover and leave the firing line. `boss-flinch.json` records the integration regression: hits during the flinch do not extend it, hits during the steady interval still reduce health, and the boss keeps moving. The pure rule's unit test checks the exact recovery boundary. Raw comparisons are in the ignored boss-presentation capture folder.

The complete `npm run check` passes after this follow-up: lint, strict TypeScript, 125 unit tests, production build and the full production-header Playwright playtest, including the smaller-boss and repeated-hit regressions.

## Integration with main after balance PR #46

The artwork was checkpointed locally before merging main at `6327879`. The merged balance rules cover levelling, growth limits, difficulty, hazard placement and achievements; the balance branch also supplies the cat/ability-bar fade and the single boss-flinch rule and test. The artwork retains its painted-edge spawn margins, selected motion, smaller pickups and 0.765 boss display scale. The gameplay plan uses main's balance record, replacing the earlier duplicate flinch entry.

Validation for this integration is recorded separately below; historical full-suite results above describe the earlier artwork snapshot. A complete project check is still required before opening the artwork PR.

Integration validation passed: `npm test` (lint, strict TypeScript, 130 unit tests and build), the focused boss presentation/repeated-hit check, and a short cat/HUD smoke that verifies fade, normal rescue and bar restoration with no browser errors. No artwork files changed during integration. The full Playwright suite has not been rerun after this merge.

## Compact cat silhouette and motion

The [accepted compact cat shape and motion](../../unused-assets/mimic-art-pass/cat/readability-v3/motion-study.html) replace the former long-legged silhouette. Falling, landing and waiting retain their frame counts and contact registration, with the same collision footprint and three-second rescue wait. The matching boss-clear effect uses the new falling art. Motion is baked offline, including a correction that prevents visible mesh seams at the small export scale.

`npm test` passes with 130 unit tests. A cat-only gameplay check verifies all three clips, both screen margins, ground contact, held frames during pause, HUD fading and rescue timing, with no browser errors. The full gameplay suite has not been rerun for this revision. Actual-game captures and observations are in ignored `playtest-output/cat-v3/`; the source folder has the short exported-sprite motion proof.

## Contact-triggered powder keg

The [keg study](../../unused-assets/mimic-art-pass/contact-keg/study.html) supplies the falling and impact clips. The glowing split stays steady as the keg rocks. On impact, the lid and staves break apart through the flash and smoke. The keg retains the existing hazard footprint and gameplay rules. Its object ID is `keg` and the Keg Breaker achievement ID is `keg_breaker`.

The keg uses new texture URLs. Previously deployed bundles can still load the earlier bomb pages while the game page is cached.
