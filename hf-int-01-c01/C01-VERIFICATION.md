# HF-INT-01-C01 verification

- Previous independently verified candidate `a0b658537cb9afa0cdb7517360f9ce0b3024cf74`
- Corrected candidate `010c930c4ccb2bc945364cbbc7cd662d743125ef`
- Runtime source tree `f39e244be59300510a4b030c7c9c099496076fe5`
- Full tree `6fd05717a383f944dbd521c2ea8b56eabc18da4a`

## Geometry and cosmetics

The correction uses the accepted VIS-04C refined sword, shared sword and mitt attachment and offsets, segmented lancer shafts, and the class-specific animated standards. The lance collar and spearhead continue to use Tip. Enemy lancers keep their red materials and foreign allies use viewer-relative team tint. Gameplay uses these meshes across ordinary play, Training and Hero Focus. Showcase still exposes legacy configurations and preserves their saved and imported fields. Local cosmetics continue to be optional. Applying a legacy file or clearing the local override preserves the standard meshes.

Composite equipment shares the existing facing-keyed equipment batches. Authored and tinted variants have separate bounded color attributes from editable palettes. The same geometry and pose transform feed the pooled and instanced paths. The Whirlwind probe compares the canvas trail endpoint against the projected blade tip of the actual rendered instance.

## Verification

- Clean source passed 1,089 gameplay checks, 31 benchmark checks and the Batch 1 numerical comparison.
- All 24 relevant Chromium cases passed across the suite and an isolated rerun, including the multiplayer viewer policy, fresh and legacy appearance setup, production-color restoration, Showcase import, WebGL restoration, PC and touch Focus, and posed sword and trail checks.
- The first browser run recorded 23 of 24 passes. Chromium had not delivered one synthetic Touch Cancel when the fixture sampled the preview. An isolated rerun of the same binary passed that check. Both logs are included.
- The Recovery Kit independently rebuilt the playables. The ZIP and Solo HTML use byte-identical engines, and the Kit's source matches the Git archive. Internal SHA-256 checks passed.
- Prior independent coverage of game rules, network authority and room lifecycle continues to apply. The correction is limited to rendering and its fixtures.

## Screenshots

The screenshot ZIP contains 14 matched before-and-after pairs in 1200×675 desktop Chromium. Fresh Solo uses a new context and ordinary draft inputs. Both profiles started without a saved or active appearance. Setup for close equipment, impact timing and Training uses controlled placement and the same camera on both revisions. The close studies use an extended camera zoom in the test fixture. The application retains its ordinary camera limits. The preset comparison applies the same legacy file on both revisions and the restoration comparison uses **Use production colors in gameplay**.

## Matched Chromium comparison

Four Lone Heroes, four mixed Vanguard/Lancer Warbands and twenty dummies, fixed view and matching resolution, shadows off, two samples of 16 frame submissions per build. Chromium 156.0.8078.79 used SwiftShader. Frame intervals include software-renderer and scheduling latency. Resource figures represent the median rendered frame and are separate from sustained device testing.

| Build | Simulation ms | Scene prep ms | Three.js submission ms | Total render CPU ms | Frame interval ms | Draw calls | Active meshes | Instances | Geometries | Textures | Active materials |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| before | 0.4 | 2.35 | 1.3 | 4.65 | 175.1 | 311.0 | 305.0 | 733.0 | 120.0 | 1.0 | 42.0 |
| after | 0.4 | 2.3 | 1.2 | 4.5 | 200.05 | 258.0 | 252.0 | 767.0 | 151.0 | 5.0 | 35.0 |

## Changed-file inventory

- `CHANGELOG.md`
- `docs/hf-int-01.md`
- `src/engine/01_scene_assets_and_unit_meshes.part`
- `src/engine/04_world_camera_and_rendering.part`
- `src/engine/04a_appearance_rendering.part`
- `src/engine/04b_appearance_definitions.part`
- `tests/outline-recovery.browser.mjs`
- `tests/regression.test.mjs`
- `tests/visual-integration.browser.mjs`

Draft PR #15 targets the accepted development branch. The earlier candidate and delivery remain recoverable. Official v4.47 and the previously documented physical and responsive acceptance obligations continue.
