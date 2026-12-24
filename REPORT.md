# Veilwards · PROP-01-P02-C03

Experimental correction candidate for owner gameplay review. No production integration or release.

## Follow-up verification

[Comparison report](evidence/comparison/README.md) · [Download all supporting evidence](evidence/C02-C03-evidence.zip)

Both builds passed local two-player Campaign verification through a TCP TURN relay. Direct pairing timed out on both. All eight legacy failures reproduced on C02. The original test results below remain available for comparison.

## Scope and lineage

The [assignment](https://github.com/dorgesilas/Veilwards/blob/802b59e68a70e6b760ab031417eae51ee31f9fa6/scrolls/PROP-01/P02-C03/README.md) specifies C02 as the base. Git resolved the requested commit to both expected trees before editing.

| Revision | Git identity |
| --- | --- |
| C02 | `41737d09c162de035c202983f5b37f551ee1ae1b` |
| C02 source | `b67813ee47442bb12df5e4bf1cf7142e38473c3a` |
| C02 runtime | `23f3a098ce4afab754452be61c26df9e7d090cca` |
| [C03 implementation](https://github.com/dorgesilas/Veilwards/commit/8246ba4baef66e9c5ad43fbc669533b09cd63669) | `8246ba4baef66e9c5ad43fbc669533b09cd63669` |
| C03 source | `471644e68ae2a9978e1576726660659b05551915` |
| C03 runtime | `8f4e629bf212a1e1fc7e82e989b4e9da0e70c832` |

The implementation branch is `experiment/prop-01-p02-c03-camp-readability`. The independent delivery branch is `delivery/prop-01-p02-c03-experimental`. Clean builds in two checkouts of the implementation commit produced byte-identical playables. The embedded build identifier is PROP-01-P02-C03. Compatibility stays at v4.49, protocol 438, wire 10, campaign progression 4 and route 1. The multiplayer ZIP retains the original transport. Preserve the C02 branch for comparison or rollback.

## What changed

* Camp lettering uses one 640 × 512 transparent serif atlas per mounted environment. Each glyph follows the local curve tangent. The plane rises at about 37° and the center sits 1.18 cells above the supply site terrain or 1.48 for the other roles. Beachhead has separate paths to clear the tent and crystal. Orientation remains fixed through camera rotation, so viewing from behind can make words hard to read. Ordinary depth occlusion still applies.
* The batch adds one mesh, geometry, material and texture. Each visible character costs two triangles. The batch is double sided with a single transparent pass, no shadow participation and no ray hits. Live squads and enemies inside a rotated footprint move opacity from 63% toward 12% with a 135 ms time constant and a 0.24-cell exit margin. Only the vertex color buffer changes. Root teardown releases the batch and the lettering explicitly disposes its atlas.
* Only the relocated objective letters enter the terrain Overlay bake. The full previous vocabulary and curved bake remain available for comparison. Capture, contest, reversal and secured feedback remain. The existing per-owner pickup visibility check controls the compact exclamation mark. Site clearance keeps defender counts. The transient collection notice and reward UI keep the reward name.
* The inner and rally rings still use 2.2 and 5.5 cells. A dashed physical interaction ring uses the existing 2.4-cell setting, with the military camp drawing the shared ring at Beachhead. Healing retains its own radius. The defense outline follows the same projected path as its blue stroke. Readiness stays in the action bar. Injured healing, locked, unlock and timed recovery feedback remain.
* The same fallback existed in C01 and C02. Both independent and party evaluators select the first exit when no relevant army is nearby. The action bar used the presence of that exit to show travel, even with zero rallied armies. The travel section now also requires a positive operational rallied count for that exit. A single army in the outer zone can still show a disabled action while readiness is pending. Shared play follows party proximity. Other actions remain independent. No changes to the evaluators, route selection, ownership, recovery, authority, selection or camera. Mobile attack dragging and pinch rotation remain deferred.

## Review notes

The map validator found no blocking issues. Each map retains a narrow gate warning. C01 comparison covers all 90 placements (21, 21, 24, 24) and 11 solid footprints. Test updates follow the requested changes to the experimental badge, idle ring alpha, redundant readiness pills and the defense edge and stroke. The original multi-label Overlay pixel proof still runs against explicitly supplied C02 records. The default bake has a separate objective-only assertion.

Browser checks use Chromium with SwiftShader and a local copy of Three.js 0.180.0. Fixtures launch Campaign, place units and change enemy or objective state to make scenes reproducible. They exercise UI controls for travel and reward confirmation. Local multiplayer replaces public signaling with loopback signaling for real WebRTC data channels. These checks do not establish physical Android performance or public WAN connectivity. Owner acceptance is pending. The owner's 47 FPS and 274 calls are an observation outside this comparison.

## Verification on the delivery source

| Check | Result |
| --- | --- |
| `python3 build.py` | Seven outputs, both uniquely named playables reproduced |
| [Full verify.py](evidence/verify.tap) | 1,147 gameplay and 32 benchmark checks passed, exact Batch 1 comparison passed |
| [Specialized tests](evidence/specialized.txt) | 104 passed across the remaining Node test files |
| [Authored battlefield validator](evidence/map-validation.json) | 4 maps, 0 blockers |
| [Training damage containment](evidence/training.txt) | All 7 browser cases passed |

The four additional specialized checks cover travel dismissal, per-owner treasure claims, rotated occupancy hysteresis and complete atlas UV coverage. Initial inspection of the Wilderness A screenshot exposed three clipped letters in FORWARD CAMP. The final five-column atlas fits all 19 unique glyphs. The coverage test verifies every map and every UV coordinate.

Reproduction used Node 24.22.3, Python 3.12.14 and Chromium 156.0.8078.79. Run the Node test files from a checkout that includes the historical Git objects. Set THREE_BUILD_DIR to the Three.js 0.180.0 build directory and CHROMIUM_PATH to Chromium. For the paired browser suite, point C03_BASELINE_C02_SOLO at the clean C02 Solo file, set C03_EVIDENCE_DIR to an output directory, C03_RUN_BENCHMARK to 1 and C03_FRAMES to 16. Run `node --test tests/prop-01-p02-c03.browser.mjs`. The delivery captures used separate runs for baseline screenshots, the two gameplay checks and the paired benchmark.

## Browser results and remaining risks

Two of three C03 browser tests passed. The [Campaign run](evidence/campaign.txt) covered all four nodes at desktop and touch-emulated landscape sizes, travel out and back, repeated outer-zone departures and re-entry, reward discovery and confirmed collection, occupation fade, capture reversal, camera rotation and reset. See [before and after captures](screenshots/), especially [C02 Beachhead](screenshots/03_before_c02_beachhead_camps_closeup.png), [C03 Beachhead](screenshots/04_after_c03_beachhead_camps_closeup.png) and [Eastern Front](screenshots/15_after_c03_eastern_front_ab.png). Coverage is sampled. The 180° check and explicit fade thresholds were exercised on Beachhead. The small viewport can still put the travel controls over part of a camp on arrival. The reset sample went from 219 geometries and 11 textures on Wilderness B to 221 and 11 on Beachhead. This passed the harness tolerance but cannot rule out long-run growth.

The local two-player test timed out waiting for the host to see a second member. A separate local Chromium probe produced no ICE candidates. Shared host and guest logic passed in the simulated harness. A later local TURN relay test verified bidirectional traffic and peer-specific rendering on both builds. Direct pairing and connected extraction remain unverified. No fallback transport was shipped.

The [three unchanged legacy suites](evidence/legacy-browser.txt) had 5 passes and 8 failures. Act I acceptance twice waited for the hidden Sandbox button and once timed out on room membership. Resource lifecycle recorded two visibility listeners where it expected zero on desktop and coarse DPR, saw combat where it expected menu, and could not start a lab scenario from the current state. Silhouette matching observed 178 versus 156. These suites were flagged in the assignment. The [follow-up comparison](evidence/comparison/README.md) confirmed that all eight failure signatures also occur on the exact C02 baseline.

## Matched rendering measurements

[Paired results](evidence/browser_verification_report.json) use 960 × 540 with 16 frame intervals per window. Values below show C02 → C03. These short sequential software-rendered windows are noisy. Positive timing deltas on several settings warrant device review. Every scene added one draw and one geometry. Texture counts are renderer totals including cached labels. The zero-cost atlas fields in the raw data refer only to baked ground ink.

| Scene | Calls | Triangles | Geometries | Textures | Median ms | p95 ms |
| --- | --- | --- | --- | --- | --- | --- |
| beachhead-low | 137 → 138 | 65853 → 66039 | 124 → 125 | 4 → 5 | 333.2 → 216.7 | 416.7 → 383.3 |
| beachhead-medium | 138 → 139 | 115521 → 115707 | 125 → 126 | 4 → 5 | 250 → 299.9 | 350.1 → 483.3 |
| beachhead-high | 138 → 139 | 219865 → 220051 | 161 → 162 | 4 → 5 | 350.1 → 416.6 | 449.9 → 600 |
| beachhead-shadows-off | 92 → 93 | 63154 → 63340 | 163 → 164 | 4 → 5 | 200 → 233.3 | 366.7 → 266.6 |
| beachhead-movement | 138 → 139 | 115865 → 116051 | 191 → 192 | 4 → 5 | 200 → 283.4 | 233.4 → 433.4 |
| beachhead-combat | 141 → 142 | 113295 → 113481 | 231 → 232 | 5 → 6 | 200 → 216.6 | 650 → 283.3 |
| wilderness-a | 153 → 154 | 353912 → 354352 | 161 → 162 | 10 → 8 | 416.7 → 350 | 466.7 → 466.6 |
| eastern-front | 159 → 160 | 173194 → 173634 | 171 → 172 | 10 → 8 | 249.9 → 283.4 | 333.5 → 433.4 |
| wilderness-b | 149 → 150 | 252599 → 253375 | 176 → 177 | 12 → 10 | 300 → 299.9 | 400 → 383.3 |
