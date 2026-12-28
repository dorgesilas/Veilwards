# VEILWARDS — PROP-01-P02-C06
## Landmark Label Studio — owner-directed live typography controls

**Recipient:** Antigravity (AGY), Landmarks department. **Status:** isolated experimental implementation authorized by owner. No production integration, merge or release.

### 1. Exact baseline

The owner likes the C05 appearance direction, but the writing is too conspicuous and wants to tune it directly in the playable instead of requesting repeated visual rebuilds. C05 A/B selection has not been formally made; preserve both appearances, don't declare integration acceptance.

- Repository: https://github.com/dorgesilas/Veilwards
- Source branch: `experiment/prop-01-p02-c05-cartographic-sky-ab`
- Exact source commit: `87ce46719f2d164589ed2392316f6c7919a35d64`
- Full tree: `79205c7270556d697f0d46245d26f34cee1d4a1b`
- Runtime src tree: `d9590196a81e6225ca933e69ca36e43ce23aa3d4`
- [Delivery report](https://github.com/dorgesilas/Veilwards/blob/4b054af726e9da9e69534ddf5a5eeb02726fb88a/REPORT.md), artifact-only delivery commit `4b054af726e9da9e69534ddf5a5eeb02726fb88a`
- [C05-A no-shadow Solo](https://github.com/dorgesilas/Veilwards/blob/4b054af726e9da9e69534ddf5a5eeb02726fb88a/Veilwards_PROP-01-P02-C05-A_Solo.html)
- [C05-B terrain-shadow Solo](https://github.com/dorgesilas/Veilwards/blob/4b054af726e9da9e69534ddf5a5eeb02726fb88a/Veilwards_PROP-01-P02-C05-B_Solo.html)

Verify source identities before starting; branch from the exact source, not the orphan delivery branch or this scroll branch. Follow AGENTS.md, DEV-EFF-01 and existing project contracts. Preserve earlier C03–C05 experiments. Suggested branch `experiment/prop-01-p02-c06-landmark-label-studio`.

Relevant code inspected at C05: `src/engine/04d_prop_landmarks.part`, cartographic sky-letter section (around lines 1595–1949), CAMP_LETTER constants/elevations/offsets, envAtlasBezierTable, campLetterParallaxOffset, campLetterOccupied, shared sky and shadow batches, get/setCampLetterVariant; existing campaign and build wiring, `tests/prop-01-p02-c05.browser.mjs`. Reuse existing dev UI/settings conventions; inspect before modifying.

### 2. Owner contract

Add a development-only **Landmark Label Studio** to a uniquely named Campaign Solo experimental playable, not the regular player settings menu. Owner must be able to adjust every control live while playing, panning, zooming, moving troops, traveling and comparing shadows — no battlefield restart, HTML edit, command-line or developer console needed. Apply changes to existing four sky camp categories (BASE CAMP, STAGING CAMP, SUPPLY CAMP, FORWARD CAMP) across all four Act I maps. Scope is global appearance settings, composed with authored per-camp baselines; no per-camp authoring suite or new label types.

Preserve exact C05 values as reset presets, including C05-A (no shadow) and C05-B (shadow enabled). Start the studio in B appearance for convenient shadow tuning (department choice, not formal A/B selection); include a simple shadow on/off toggle and A/B preset reset. Non-studio/default C05 behavior remains A where previously A. Never overwrite existing presets with an adjusted value.

### 3. Live controls

Use clear grouped controls with sliders, displayed numeric value and readable units. Ranges below are sensible initial authoring ranges, not new production constants; if a bound is unsafe or incompatible, report the reason and make the usable range explicit rather than silently dropping a control.

| Group | Control | Initial range / meaning | C05 reset |
|---|---|---|---|
| Visibility | Writing opacity | 0–100% | 62% |
| Visibility | Obscured/occupied writing opacity | 0–100%, effective absolute text alpha when occupied | 10% |
| Visibility | Shade/shadow opacity | 0–100%, independently tunable nominal alpha | 10% (B) |
| Appearance | Text color | Color picker and valid hex | #62452e |
| Appearance | Shadow color | Color picker and valid hex | #222c2e |
| Appearance | Font/world size | 50–200% of C05 | 100% (C05 world scale 1.54) |
| Position | Floating height | 0–200% of authored C05 height, above local terrain where feasible | 100% |
| Position | Label horizontal offset | -3 to +3 world tiles along local baseline | 0 |
| Position | Label vertical offset | -3 to +3 world tiles perpendicular to baseline in XZ plane, distinct from elevation | 0 |
| Position | Text rotation | -45 to +45 degrees additional fixed world yaw | 0 |
| Depth | Parallax strength | 0–200% of C05, zero truly disables offset | 100% (gain .066, cap .68) |
| Shadow | Shadow offset X and Z | -3 to +3 world tiles each, additive to original projected position | 0 / 0 |
| Shadow | Shadow softness | 0–200% of C05 softness, visibly softer/harder edge | 100% |
| Curvature | Curve strength | Signed -100 to +100%; zero perfectly flat, negative reverses bend | +100% authored arc |
| Curvature | Curve pattern | Dropdown: 1 bend (Arc), 2 bends (S-curve), 3 bends (Wave) | Arc |

Do not confuse world-space label offset with camera screen pixels. Offset in the label's local XZ basis, not a camera-following displacement, and explain axes in compact tooltips. Height, scale, and rotation compose with existing authored layout; keep labels tied to logical camp. Allow deliberate owner experimentation at extreme values instead of forcibly resetting to aesthetic defaults; guard against invalid geometry, non-finite values, divide-by-zero and off-map terrain sampling. Occupied fade remains smooth; nominal and occupied text alpha independently tunable; define safe shadow fade factor (including writing alpha zero) so a shadow-only test is possible and changing text opacity does not automatically zero the shadow. Keep original C05 shadow/fade relationship at reset. Shadow toggle hides batch in A and enables it in B. If original shadow's 1.05 penumbra is only expansion rather than truly soft, implement cheap actual edge softness using existing glyph mask/atlas and bounded shader sampling or cached event-driven mask; do not label simple spread as blur. No real dynamic shadow maps or postprocessing.

### 4. Curves — explicit visual intention

Keep each camp's authored C05 baseline at Arc/+100% exactly, including its sign and orientation. Signed strength scales perpendicular displacement from the straight chord, not overall text width or height. At zero, Arc/S/Wave all produce a straight baseline. Negative mirrors the selected bend about the chord. Two-bend S has alternating lobes (one each side), three-bend wave has three alternating lobes. All smoothly joined, no cusp or sharp reversal, no self-crossing at allowed values. Use an appropriate normalized amplitude for near-straight authored paths so S/Wave still visibly bend; document behavior. Use cumulative arc-length and tangent orientation for consistent glyph spacing and smooth per-glyph rotation on the new curves; center lettering, preserve readable glyph scale, avoid unintended squishing and inverse/upside-down text. Keep shadow lettering synchronized to exactly the same glyph layout/curve/scale/yaw, projected onto terrain with its own offset; retain no shadow parallax as original. No individual glyph render objects. No new objective or ground-label curve changes.

### 5. Studio behavior and performance

- Compact collapsible, scrollable touch-friendly panel in existing development UI or separate explicitly experimental control; close/collapse leaves a clean playable viewport. Numeric readouts, proper inputs, reset C05-A and C05-B, export JSON (copy and/or download), and local persistence with versioned key. Export contains every control, including pattern, signed strength, shadow enabled, colors and units/version. Gracefully handle offline/file storage restrictions and invalid/corrupt saved values; local persistence never affects multiplayer authority. No new network fields or network settings sync. Export is the owner's way to send exact values for a later final preset; no need to finalize values now.
- Pointer/touch interactions with controls must not issue orders, trigger camera movement or trap game controls; support keyboard focus. Usable desktop and mobile viewport, no gameplay pause or map reset. Retain settings when switching nodes or resetting the battlefield. Reload restores saved local settings, optional reset clears/replaces persisted settings. No studio in ordinary release build.
- Retain C05 shared glyph atlas and shared sky batch, optional one existing terrain shadow batch; no new draw per glyph, no added dynamic shadows or frequent texture rebuilds. Uniforms/color updates for opacity/color/parallax where practical. Dirty configuration only rebuilds/repositions necessary geometry for font size, height, offset, yaw, curve, softness etc.; coalesce rapid slider input to at most one bounded update per visual frame while dragging, no rebuilding at rest, reuse buffers/resources and dispose replaced geometry/masks safely. Preserve C05 CPU/GPU parallax agreement and occupancy detection against actual adjusted visual footprint and logical camp anchor. Keep fade and terrain conformity through yaw, travel, rotation and zoom. No change to gameplay state, placements, objective capture, treasure, extraction/defense/camp rings, C03 travel fix, map geometry, controls, camera architecture, units, prop instances, pathways or protocol (C05 report v4.49/protocol 438/wire 10/progression 4/route 1/90 props/11 solid footprints). No unrelated animation branch changes.

### 6. Focused verification and delivery

Reuse C05 specialized and browser checks. Verify C05-A and C05-B reset appearances against actual clean reference at matched camera, current color/opacity/scale/curve/elevation/offset, original shadow/parallax/fade. Check every control changes actual rendering, not just numbers; show zero/high/inverted curve and distinct one/two/three bend screenshots, text/shadow matching curve, independent opacity including zero writing, zero shadow, unit-overlap occupied fade, parallax 0/100/200% pan both sides with synchronized occupancy, geometry changes and terrain shadow grounding. Test offset/height/yaw, desktop and mobile touch interaction, close studio, live changes during marching/combat, travel and reset on representative Act I nodes (confirm all four maps use settings), export complete JSON and persistence/reload, no game orders from panel, no page errors. Do a brief repeated-settings/travel GPU resource check and matched draw/triangle/texture counts at rest; confirm A/B shadow cost remains bounded at one shared batch, no per-frame atlas/geometry rebuild. Run relevant existing regression/authority tests, preserve fixtures and thresholds; note genuinely changed visual expectations. No expansive unrelated refactor or long benchmarking exercise; one implementation pass plus one focused tuning pass. If a specific control is blocked by existing architecture, report narrowly instead of silently omitting it or replacing renderer.

Publish one uniquely named offline Campaign Solo experimental HTML e.g. `Veilwards_PROP-01-P02-C06_Landmark_Label_Studio_Solo.html`, no multiple tuning builds, alongside short report with instructions to open studio, actual slider ranges/defaults, exported sample JSON, matched screenshots/control demo, regressions and environment/physical mobile limitations. Preserve existing C05 playables and source. Follow clean build verification and uniquely pinned artifact delivery convention, report exact base/source/full/runtime tree/delivery SHAs and SHA-256; repeat clean build and verify published artifact matches. Provide immutable GitHub link to the playable and report. No multiplayer implementation or production release required for owner studio test; multiplayer qualification remains deferred. Stop for owner to play and export settings. No integration until owner accepts final look.

**END**
