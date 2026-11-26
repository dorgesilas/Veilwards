# Veilwards REL-03 technical delivery

26 November 2026 · Candidate for independent verification

| Revision | Git identity |
|---|---|
| Accepted development baseline and candidate parent | `26d8eb40aeee5a34526d53d34d95f01572d83997` |
| Accepted runtime source tree | `d94dbe0642690a0503c0ed73aa7762cec333c21b` |
| Integrated REL-02D | `dd057f9c6e07f55aa4ecaaced542208a5ca8847e` |
| REL-03 candidate on `dev/rel-03-resource-lifecycle` | `21a94fba441fa936711be772095b5e080ed4c1d9` |
| Candidate runtime source tree | `fc2d4b67c530d077ceb27ee45dc61c9cbece1f61` |
| Official `v4.46` commit | `56bc127d1aeaab1f94ae30b52843a64c2a1663b1` |

[Accepted integration PR #11](https://github.com/dorgesilas/Veilwards/pull/11) · [REL-02D verification delivery](https://github.com/dorgesilas/Veilwards/tree/5eb89c5a8d355385a72f3e5c5d3f57611ce8215f/rel02d) · [Exact REL-03 source diff](https://github.com/dorgesilas/Veilwards/compare/26d8eb40aeee5a34526d53d34d95f01572d83997...21a94fba441fa936711be772095b5e080ed4c1d9)

## Findings and corrections

| Inherited observation | Accepted-baseline reproduction | Candidate result |
|---|---|---|
| Disposal registrations increased across context generations | Five real loss and restoration cycles in each of desktop Chromium and emulated coarse-pointer high DPR. The shared cube geometry, shadow and outline targets, and sphere batch went from one Three.js disposal listener to six. The sampled baked geometry, glow texture, silhouette and terrain batches also showed generation-specific retention. | Each sampled resource returned to its original listener count after every restoration. An independent observer saw one disposal event per resource per loss and stayed installed across all five cycles. |
| First-restored-frame WebGL warning | The unchanged-size cycles stayed clean. After repeated Training and Solo sessions, a real loss ended an active Lab run. The viewer changed resolution before restoration. The first restored frame returned `GL_INVALID_OPERATION` (`0x0502`), and Chromium reported `delete: object does not belong to this context`. | The same sequence restores at the new resolution with a complete default framebuffer, no WebGL errors, and no warning. The first restored frame is checked before another snapshot can publish. |
| Session-retired formation hold | An open hold, its 350 ms timer, and its battlefield pointer state survived return to menu. Invoking the old callbacks after a new Solo session changed the replacement hero from Balanced to Shield. The separate REL-01A trace also shows the original timer opening a formation popup on the menu. | The reset drops both pointer captures, clears the hold, timer and popup, and disarms input. Replaying retired callbacks leaves the replacement hero Balanced. A fresh press and release still advances it to Spear. |
| Resource pools and cache retention | REL-01A investigated `6d954627a201494a76abf6cb593e1f6776a1b571`. Its mixed session and resolution cycles and a 900 simulated second Training probe showed plateaus for the measured pools. Current bounded runs reproduced high-water retention and stable subsequent samples. | Existing retention policy is preserved. The repeat test checks stability for the exercised Training, menu and Solo states and checks that silhouette meshes retire on the empty menu frame. |

[REL-01A gesture trace](evidence/rel01a-gesture.jsonl) · [REL-01A restoration and native Training](evidence/rel01a-native.jsonl) · [REL-01A lifecycle and resolution](evidence/rel01a-lifecycle.jsonl) · [Accepted-baseline browser evidence](evidence/baseline.tap) · [Candidate browser evidence](evidence/browser.tap)

Three.js r180 builds fresh geometry, instance, texture and target managers on restore. Those managers install new callbacks when a retained object first submits again. The retained resource already carried the old manager's disposal callback. The old callback and its closure could therefore remain reachable through the resource. The candidate calls the standard Three.js disposal interfaces once per retained resource while the prior manager still owns the lost context. Materials, geometries, textures and instance owners are deduplicated. Their CPU-side descriptions, arrays and references remain usable by the same renderer after Three.js finishes rebuilding its internals.

The baseline's first restored outline resized its mask via `WebGLRenderTarget.setSize()`. Its stale disposal listener tried to delete the prior framebuffer, depth buffer and texture. Returning to the menu then exposed eight more stale buffer deletions from retiring terrain and silhouette instances. The candidate removes those listeners during loss, before new-context disposal can call them. The simple fixed-resolution baseline readbacks matched, and the Lab case left a genuine GL error on the restored frame. [Baseline deletion stacks](evidence/baseline-restored-deletions.json)

Ordinary session reset and viewer ownership changes already go through `clearViewerControls()`. That boundary now uses the same input cleanup as fatal containment. A formation event belongs to the specific hold, trigger and pointer, and a popup choice is tied to the hold that opened it. The timer already checked hold identity and now has its identity invalidated and its timer cleared at retirement. No additional scheduler, multiplayer pause protocol or room-ownership change was introduced.

## Resource ownership inventory

| Resource | Creation owner and lifetime | Reuse, reset and disposal |
|---|---|---|
| WebGL renderer, scene, cameras and lights | Application boot. One renderer and canvas for the document. The battlefield and outline scenes and cameras share that renderer. | Menu, Solo, Training and Lab keep these objects. Three.js owns the native context listeners and manager rebuild. REL-03 releases GPU registrations on actual context loss, reapplies the default target and viewport after Three.js restores, and verifies the first submitted frame. Document teardown owns renderer lifetime. |
| Primitive and baked geometry | Scene assets and `paintedUnitGeometryCache`. Baked variants share shape and one of 16 facing buckets across figures. | CPU data stays shared across sessions and between pools, batches and outline meshes. Scene and cache inventory deduplicates old GPU disposal. The next draw lazily uploads each geometry that is used. |
| Material caches and per-mesh fades | `materialCache`, `paintedVertexMaterialCache`, scene assets and the owning mesh's base and fade materials. | Color and render-style reuse spans sessions. Context loss releases programs and old disposal registrations through each material once. The same material objects can be compiled again. |
| Sphere instance batches | One batch per baked sphere geometry. Per-frame writes populate active slots. | Capacity is retained as the high-water allocation. Growth detaches and disposes the superseded instance object. Its shared geometry and material retain their owners. Loss releases current instance buffers and restoration reuploads from retained arrays. |
| Silhouette instance batches | One batch per eligible baked geometry. Upload ranges are per frame. | Growth uses the same instance disposal owner. An empty presentation retires the batches. After context loss, accounting marks surviving instance buffers for full first upload before resuming active-range updates. |
| Terrain batches | `drawTerrain()` owns the current layout's batch group and paired base/receiver instanced meshes. | Batches remain while the layout is unchanged, including temporary pooled rendering. Layout replacement detaches and disposes the base and receiver meshes. Cube geometry, materials and their owners remain shared. Both meshes' GPU instance registrations clear on context loss. |
| Dynamic mesh pools | `draw()` owns shape, material and style pools. The sphere fallback index references the same pools. | Each presentation reuses active slots and hides unused meshes. CPU objects and per-object fades stay at the observed high-water size. The recovery inventory includes invisible objects still in the scene. Session walking caches clear at reset and prune unused entities each rendered frame. |
| Sun shadow resources | Application configures the directional light. Three.js creates the shadow target. | Ordinary sessions reuse the target and device-dependent map dimensions. The Lab disposes and replaces a target for its size diagnostic. Loss calls the light shadow's disposal interface, then the renderer recreates attachments when used. Active shadow settings remain in effect. |
| Selection outline mask and composite | Outline owner creates the mask target, mask mesh pool, materials and screen quad. | The pool and target are reused across sessions. No selected parts skips the pass. Size changes release prior attachments through Three.js. Loss clears the old target and resource registrations. The first selected presentation rebuilds the framebuffer and validates the existing target and clear-state cleanup. |
| Canvas effects and glow | The page owns the 2D effects canvas. Scene assets own the glow sprite's CanvasTexture and source canvas. | The 2D canvas resizes and redraws through the same application path. The CanvasTexture releases its old WebGL registration and keeps CPU image data. WebGL loss skips presentation until restoration. |
| Temporary effects | Active gameplay state owns effects, strikes, impacts and areas. Most rendered pieces use existing mesh pools or 2D drawing. | State replacement drops the effect records. Effect meshes return to their pools and remain free to render a later effect. Terrain compression writes and gait data follow the current state. |
| Context and disposal listeners | Three.js and one application listener pair belong to the document renderer. Performance Lab adds one loss listener for the run. | The Lab removes its loss listener when a run terminates. Public resource disposal removes the retired Three.js callbacks before lazy re-registration. The context tests track both canvas and resource subscriptions. |
| Resize and renderer-related callbacks | The document owns the selection-tools `ResizeObserver` and the sole REL-02 animation callback. A Lab capture owns its hooks, observers and visibility subscription. | Stable page anchors and the animation callback remain across sessions. Resolution retries on presentation using the current preference. Lab cleanup releases its timing hooks and visibility subscription on stop, loss or the existing failure paths. |

## Context and session behavior

A real, temporary loss leaves the renderer and its CPU resources in place and skips WebGL presentation. The existing callback continues Solo/Host simulation or Guest presentation, HUD updates and the existing network cadence. The Lab ends its current capture through its established failure status and releases its rendering overrides. Changing the viewer resolution during loss records the current preference and defers WebGL resize until presentation can run.

Three.js handles browser restoration. Once its renderer generation has changed, the application returns to the default target, reapplies its viewport and draws with the current session's scene, outline, shadow and resolution settings. On each of the first four paused restoration cycles, pre-loss and restored pixels match exactly in the same viewport. On the fifth cycle, the authority clock advances by 20 ms while WebGL is lost and rendering resumes from the current state. Selection can be removed and restored after recovery, and the selected image returns to its previous hash.

An unsuccessful restoration enters existing REL-02 fatal containment. A renderer initialization error, first restored-frame exception or invalid first framebuffer stops the session before the callback can publish another snapshot. The test case with a first-frame renderer exception retains its original error and phase. A context that remains lost for ten seconds of visible callback time also stops. The estimate caps individual callback gaps at 250 ms and excludes hidden callbacks. Both cases expose the existing Return to menu and Reload game controls. Menu exit can resume the scheduler after a real restoration. While the context is still unavailable, the exit leaves the stop in place and Reload remains actionable.

Normal menu exit, Training entry, Solo replacement, clear-all and fatal exit clear retired viewer input where the viewer ownership boundary already applies. The existing camera and walking-cache reset paths remain in place. Performance Lab's session check, loss listener, capture observers and cleanup still own its diagnostics. Deferred object URL revocation only revokes its own URL. The Lab's timed network statistics completion writes to its captured report. Network room generations and sends remain in REL-04.

## Measurements

Five losses in each viewport, with selection, BasicShadowMap, both figure instancing families and batched terrain active, kept 1,338 submissions, 35,520 triangles, a single queued callback, and 20 geometries and three textures after restoration. Backing size was 480×270 at 1× in desktop Chromium and 768×432 at the existing 1.6× cap in the coarse emulation. Candidate canvas subscriptions stay at one Three.js pair and one application pair. While the Lab runs there is one extra loss listener and one visibility listener, both removed on cleanup.

Eight Training → menu → Solo → menu loops step all three resolution settings. After the 200 workload warmed the pools, repeated 100 workloads and Solo restarts stabilized at 21 geometries, three textures, 1,546 pooled meshes, one sphere batch with 2,048 slots, and 12 baked geometry variants. Silhouette capacity was 384 slots for the fixed Training 100 scene, zero on the menu and 128 in the Solo fixture. The Lab's full-sphere mode warmed an additional fallback pool and returned to the viewer's resolution after real context loss. The measured counters describe JavaScript objects and Three's current context bookkeeping.

The matched scheduler replay covered Host and Guest at 30, 60, 75, 90, 120, 144 and 165 Hz. Simulation progression, render deadlines, callback requests, publication calls and ping counts matched in all 14 replays. Median scheduler CPU cost was 1.016 µs per callback for the baseline and 1.026 µs for the candidate.

Paired software Chromium runs used the same seeded state and stepped 41 callbacks at 60 Hz. Each pair matched in full gameplay state, simulation time of 0.6833 seconds, rendered pixel hash, submissions, triangles and resource counters. Median phase and callback times are in milliseconds, baseline → candidate.

| Scenario | Submissions | Triangles | Scene prep | Three submission | Whole callback |
|---|---:|---:|---:|---:|---:|
| Ordinary Solo | 1,412 | 54,960 | 0.95 → 0.75 | 15.70 → 14.85 | 217.51 → 209.77 |
| Training 100 active | 759 | 336,542 | 3.90 → 2.10 | 4.90 → 4.05 | 844.92 → 911.26 |
| Training 200 active | 1,459 | 658,942 | 5.10 → 4.20 | 14.45 → 5.55 | 2024.62 → 1703.60 |

Training 100 and 200 also matched at 128 geometries, two textures and 121 baked geometry variants each. The dynamic mesh capacities were 718 and 1,438 respectively. SwiftShader timing ranges overlap across paired scenarios and include software rendering stalls and concurrent verification load. These timings support a workload comparison within this environment. Hardware frame time and GPU memory remain open. [Matched replay and Chromium samples](evidence/comparison.json)

## Regression and verification

- `python3 verify.py` passed 1,028 gameplay tests, 31 benchmark tests and the Batch 1 numerical comparison on the clean candidate. [Node TAP](evidence/verify.tap)
- Chromium 156 passed all 70 cases, including the 63 carried forward from REL-02D and seven REL-03 lifecycle cases. Zero failed, skipped or cancelled. [Full Chromium TAP](evidence/browser.tap)
- The two playables reproduced byte for byte from a second clean worktree. Both embed `21a94fba441fa936711be772095b5e080ed4c1d9` and `dirty:false`. The ZIP has exactly the root files `index.html`, `game3d.mjs` and `p2p_transport.mjs`, and passed an archive integrity check. Browser injection is fixture-only.

## Independent verification

1. Check out the exact candidate and baseline. Confirm their `src` trees with `git rev-parse HEAD:src`. Build each with `python3 build.py`.
2. Download the playables and manifest and run `sha256sum -c SHA256SUMS.txt`. Compare both files to the candidate's two outputs in `dist/` and verify the embedded commit and clean flag.
3. From the candidate, run the targeted browser file once with `REL03_BASELINE_DIST=/path/to/baseline/dist`, then again without that variable. The baseline run passes its three listener and input reproduction checks. It fails the repeat test at the zero-WebGL-error assertion with `0x0502`, reproducing the defect. The candidate run passes those checks and the additional failure recovery cases.
4. Run both full suites and the matched comparison below. Browser tests use Chromium, `playwright-core`, Three.js 0.180.0 and Python `jsonschema`. Set `CHROMIUM_PATH` for a non-default Chromium executable and `THREE_BUILD_DIR` for the directory containing the pinned Three.js build modules. Install these dependencies in the test environment before running.

```sh
REL03_BASELINE_DIST=/path/to/baseline/dist node --test tests/resource-lifecycle.browser.mjs
node --test tests/resource-lifecycle.browser.mjs
python3 verify.py
node --test --test-concurrency=1 tests/*.browser.mjs
node /path/to/rel03/evidence/rel03-compare.mjs /path/to/baseline /path/to/candidate
```

[Matched comparison script](evidence/rel03-compare.mjs) · [Solo HTML](Veilwards-REL-03-21a94fba-Solo.html) · [Multiplayer ZIP](Veilwards-REL-03-21a94fba-Multiplayer.zip) · [SHA-256 manifest](SHA256SUMS.txt)

## Open acceptance and REL-04

The baseline produced a concrete first-restored-frame warning. The historical report lacks the exact warning text needed to match it to that capture. Chromium on SwiftShader and emulated coarse-pointer DPR establish the exercised restoration and lifecycle behavior. Physical Android context-loss acceptance, sustained hardware performance and physical GPU memory measurements remain open. Short pooled-object counts and Three.js resource counts cannot establish absence of all leaks. Build-time failures before the canvas or application boots still require page recovery.

REL-04 retains V09, the explicit same-room join overlap during pending channel closure, room and session generation ownership, stale asynchronous operations including send completion, guest-visible stale authority, live WebRTC recovery, cross-peer publication backpressure, and investigation of redundant network serialization.
