# Artwork integration review — 6 December 2026

Reviewed the local art integration against `main` at `8ccea2f`, including runtime registration, collision geometry, animation timing and cleanup, loading, reduced motion, UI thumbnails, the exporter and the reported lag. The findings below were fixed during review. Gameplay rules and hitboxes remain unchanged.

## Findings and fixes

| Priority | Finding | Resolution |
|---|---|---|
| P2 | Unnecessary startup texture cost: 84 full-canvas stills duplicated atlas frames; unused composite boss clips and identical animation frames occupied more storage. | Reuse atlas frames for stills, retain source stills outside the build, remove unused clips, and share identical rectangles within each atlas. Keep timeline names and timing intact. |
| P2 | Tentacles rebuilt hundreds of shaded polygons per frame, allocating vectors and triangulating each one. The boss also requested scene depth sorts every update. | Reuse tentacle control points and precomputed colours; draw the same ribbon with direct triangles. Only change depth, origins and scale when needed. |
| P2 | Existing projectiles did not follow reduced-motion changes until another art update; the generic helper could resume animation pauses owned by manual rigs. | Track live art sprites with destruction cleanup, follow preference changes immediately and only release pauses owned by the setting. Preserve scene pauses and manual frame control. |
| P2 | The bite initially displayed an open mouth during its logical closed-lid snap. Casting could also overwrite that snap. | Start the bite closed and give the existing snap interval priority over cast art. Preserve catch rules and the 110 ms interval. |
| P2 | The baked side-hit splash assumed a floor 120 pixels below contact, so airborne hits could leave floating landing marks. | Use the selected painted fan, drop and landing components with world-coordinate droplet motion. Land only at the real floor; keep the existing short effect lifetime and scene-pause behavior. |
| P3 | Medal pictures fitted the padded source canvas, and the destruction medal did not select its intended explosion frame. | Fit and centre occupied atlas frames; explicitly select the explosion frame. |

## Performance assessment

The reported sustained lag was not reproduced in the controlled warm-game samples. Before and after changes, median and 95th-percentile frame intervals were around 16.7 ms during four two-target tentacle activations and boss flight/firing. An isolated roughly 117 ms interval appeared early in both idle samples. No corresponding browser long task was reported. This does not rule out a startup, device-specific or intermittent hitch.

| Asset measure | Before review | After review |
|---|---:|---:|
| Atlas raw RGBA area estimate | 224.7 MiB | 186.6 MiB |
| Compressed atlas images | 17.4 MiB | 14.8 MiB |
| Redundant representative-still requests | 84 | 0 |
| Timeline frames | 1,644 | 1,575 |

The remaining 1,575 timeline frames share 1,348 unique image rectangles across 84 clips. Removed frames belong to unused composites or the former baked splash; the approved active animations retain their cadence. These are asset-area estimates, not measured total GPU memory. Short headless Chromium profiles do not establish a performance guarantee across devices, and CPU samples were too variable to claim a percentage speedup. The earlier shared gameplay video was recorded at 25 fps, which also limits its apparent smoothness.

## Verification

- `npm run check`: tooling lint, strict TypeScript, 124 unit tests, production build and the complete production-header/CSP Playwright playtest passed.
- The playtest now changes reduced motion through Settings while a bolt already exists, verifies the animation hold and release, and confirms paused play time does not advance.
- The bite check observes the actual painted height during the logical snap. It passes with the fix and fails with an intentionally open-mouth atlas fixture.
- Three droplet regressions cover the actual floor at several contact heights and sizes, airborne impacts and cleanup. Actual ground and airborne side-contact captures, plus tentacle/bite captures, were visually inspected.
- All 84 atlas manifests have complete, unique timeline frame names, present page files, dimensions at most 2048 and no frame-edge clipping above alpha 16.

Profiles and captures are in ignored `playtest-output/art-performance/` and `playtest-output/art-review/`. No deployment or remote changes were made. The provisional Magnetism activation and deferred staff upgrade remain as previously agreed.


## Subsequent playtest corrections

Further playtesting exposed two gaps in the initial review coverage. The spawn check had preserved collision footprints without verifying the painted bounds at both normal placement extremes. The bite check proved the closed snap but did not prove opening before and after a rising catch. A new focused gameplay regression reproduced both failures before the fixes.

Placement now reserves the complete animation width and both human/elf appearances, shares that margin with hazard placement, and clamps all object additions. The painted open-mouth pose now overrides jump/landing/bite-recovery clips after the closed interval; brief visual anticipation and the full tentacle hold are covered too. Humans and elves also received the requested 15% visual size trial, with unchanged collision bodies. The full project check and focused follow-up pass. The repeatable check is `npm run playtest -- --art-feedback`; its observations are written to ignored `playtest-output/art-feedback.json`.


A further small edge clip revealed that the first edge regression checked world-space artwork only. Camera shake can shift it by about seven pixels, exceeding the original four-pixel gap. The strengthened check uses the actual camera transform at both shake extremes and includes both humanoid genders. A twelve-pixel gutter covers the current shake plus filtering. The same follow-up reduces elf art scale to 1.05 while retaining the human scale of 1.15; this is a visual-only proportion adjustment.
