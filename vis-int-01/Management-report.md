# Veilwards v4.47 release candidate

## A. Verdict

**CONDITIONAL — Software verification complete with explicitly identified outstanding obligations.** The VIS-INT-01 candidate is suitable for independent verification and owner acceptance. This report covers continuation VIS-INT-01-R.

## B. Source identity

| Reference | Identity |
|---|---|
| Repository | `dorgesilas/Veilwards` |
| Integration branch | `dev/vis-int-01` |
| Candidate commit | `8a83d29734e07cfe465bce548c3140f4a0aed39e` |
| Candidate runtime tree | `ca3187e08813159cd61a241c83b34505a656c7f2` |
| Candidate full repository tree | `f296db3428cc9b5f0e9cf4fe50dbd6034afad757` |
| Implementation commit | `e3604bd0b4c53276cab1195e16dd351d34fdb860` |
| Implementation full repository tree | `d0ba01c7c073c568257f7ce219853d826eb0307b` |
| Accepted REL-04-M base | `8ffc6497ba2ad39531c06e5d5042e040969bbe29` |
| Base runtime and full trees | `37e442fd322d60d8ee0a77252639b9317a8ea2a7` / `c9ed3de32034046c77ce76550c6a2a825a485183` |
| Accepted VIS-04C source and delivery | `9d49d467de8c32d62d7832b2f50e39eb7cde6209` / `24b38d5581f04ed50100db7871ccb0c08526fc22` |
| Official v4.46 commit | `56bc127d1aeaab1f94ae30b52843a64c2a1663b1` |

The live branch was two commits ahead and zero behind REL-04-M. The two candidate commits have identical `src` trees and build logic. The compiled modules also match after the embedded commit metadata line is excluded. The changed full tree records the browser harness and documentation edits. Draft PR #14 targets the accepted development branch. [Source record](SOURCE.txt) · [Draft PR #14](https://github.com/dorgesilas/Veilwards/pull/14)

## C. Recovery summary

The continuation recovered the source checkout, both versioned playables, the complete gameplay and benchmark TAP output, the initial 130-case Chromium TAP, the matched 50/100/200 and repeated 200-figure reports, and the native-local and public-signaling records. It verified source equivalence, reran the five Showcase browser cases, and measured one additional matched 200-figure pair with customized materials plus a separate mesh census. The delivery includes an independent archive rebuild and a source Recovery Kit.

The runtime integrates the accepted VIS-04C visuals through the production renderer. Visual Showcase has permanent main-menu access, independent 50/100/200 lineups, production camera and movement, appearance editing, portable presets, and cleanup on exit. The implementation preserves solo and multiplayer authority, terrain batching, instancing, render scheduling, and the accepted 16-facing bake. VIS-PERF-01 was found after the first implementation pass and reviewed before candidate verification. [Technical and owner guide](Technical-and-owner-guide.md) · [VIS-PERF-01](https://drive.google.com/file/d/1pMjKfC0sy_Bcc5fl3SV_AZOimkHHVCJ0/view)

## D. Corrections

The recovered follow-up commit `8a83d29` changes only the new Showcase harness and Performance Lab instructions. The import check now polls independently of the fixture’s paused animation clock. The WebGL check waits for a genuine Chromium loss event before requesting restoration, checks for the genuine restoration event, then asserts the same resource census and clean GL and fatal-error state. The same import validation, round trip, and invalid-input preservation assertions run. VIS-INT-01-R changed no runtime source or integration branch commits.

## E. Verification matrix

| Check | Status and classification |
|---|---|
| Gameplay | Recovered 1,028/1,028 pass on this runtime. Exact-candidate Recovery Kit replay also passes. |
| Benchmark unit suite | Recovered 31/31 pass. Exact-candidate Recovery Kit replay also passes. |
| Batch 1 numerical comparison | Recovered pass. Exact-candidate Recovery Kit replay also passes. |
| Initial Chromium run | Recovered 128/130 pass. All 125 cases outside the five-case Showcase suite passed, including four ordinary-mode Lab isolation cases. The two failed cases were in the original Showcase timing harness. |
| Final Showcase Chromium rerun | Newly executed 5/5 pass using the corrected harness and exact candidate build. Both previously affected cases passed. |
| Chromium coverage | 130 distinct cases passed across the recovered run and the rerun, on identical runtime source. Desktop and mobile emulation cover input and layout. The run includes ordinary Solo, AI, Host, and Guest Lab and editor absence, testing-level access, entry and exit, legacy import/export, and WebGL recovery. |
| Packaging | Recovered exact-revision archive reconstruction and independently checked the delivered artifacts against the new Recovery Kit, ZIP integrity, title, provenance, and Solo/Multiplayer engine byte parity. [Build verification](evidence/Build-verification.txt) |
| Native-local WebRTC | Recovered pass using pinned Trystero core and a loopback TCP TURN relay. |
| Public signaling and physical devices | The recovered public-signaling attempt timed out at Guest discovery. Physical acceptance remains open. |

[Original TAP](evidence/Chromium-initial.tap) · [Corrected Showcase TAP](evidence/Chromium-Showcase-rerun.tap) · [Exact-candidate regression TAP](Verification.tap)

## F. Performance

The matched software captures use Chromium 156 ANGLE SwiftShader, authored terrain, a 640 × 360 framebuffer, the same camera per population, shadows on, and the accepted fast instancing policies. The fixture measures a paused combat presentation, so reported simulation times cover the idle path. At 200 figures the candidate submitted 2,882 draws and 621,520 triangles per render. REL-04-M submitted 3,095 draws and 634,692 triangles per render. The 213-draw reduction is 6.9%.

The original 200-figure animated p95 was 664.9 ms against 549.6 ms on REL-04-M. In the two 15-second repeats, animated p95 was 580.2–589.9 ms and baseline p95 was 592.5–702.2 ms. Median intervals overlapped and submission throughput varied across runs. The earlier tail increase did not reproduce. The separate 200-figure mesh census found 1,667 visible objects on REL-04-M, 1,454 with candidate animated standards, and 1,410 with the sampled custom palette. The custom pair completed with stable conditions. Short software captures and small interval counts leave hardware FPS, sustained performance, and thermal behavior open. [Performance tables and source data](Performance-summary.md)

## G. Multiplayer

- **Software and emulated input.** Chromium exercised Host and Guest flows, snapshot and recovery handling, and portrait, landscape and desktop controls. Live testing controls were absent in ordinary play.
- **Native-local.** With a Host and two Guests, the healthy Guest received 6/6 updates while the deliberately buffered Guest received 0. The Host advanced 0.36 s. The slow peer recovered, the same peer and seat rejoined, and its first recovered command advanced to sequence 4 and later 7. WebGL loss and restoration ran while snapshots continued.
- **Public Nostr.** The separate managed-browser smoke made it to the Host lobby. Guest discovery timed out. The run establishes the environment outcome and leaves public signaling open.
- **Physical.** Physical two-device and four-player multiplayer, Android, and live reconnect on the owner’s networks remain open.

[Native WebRTC results](Native-local-WebRTC.json) · [Native fixture](Native-local-WebRTC-probe.mjs) · [Public-signaling log](Public-signaling-smoke.log)

## H. Artifacts

- [v4.47 Solo HTML](Veilwards_v4.47_Solo.html)
- [v4.47 itch.io Multiplayer ZIP](Veilwards_v4.47_Itch_Multiplayer.zip)
- [v4.47 Recovery Kit](Veilwards_v4.47_Recovery_Kit.zip)
- [SHA-256 manifest](SHA256SUMS.txt)
- [Technical and owner guide](Technical-and-owner-guide.md)
- [Changelog](Changelog.md)

Both playables embed the exact candidate commit and `dirty:false`. The Multiplayer ZIP has `index.html`, `game3d.mjs`, and `p2p_transport.mjs` at its root. The game engine in the Solo HTML matches the ZIP’s `game3d.mjs` byte for byte.

## I. Owner acceptance

1. Test Visual Showcase at 50, 100 and 200 figures. Move and inspect troops, compare swords, check lance Tip paint and Warband cloth clearance, and compare static and animated standards in close and tactical views.
2. Import an existing appearance and a library. Save a preset, apply it to gameplay, then edit or reset the working appearance. Reload the game and verify the active choice. Export and recover it in a clean profile.
3. On physical Android, test portrait and landscape, tactical touch controls, selection, pan/pinch/rotation, camera, Room and Menu. In ordinary Solo, AI, Host and Guest play, verify the absence of test controls. Check Lab access in Training Ground and Visual Showcase.
4. On supported physical devices and networks, exercise public Nostr discovery, invite and fallback clipboard, live Host/Guest synchronization, fresh and stale authority, same-peer rejoin with the Host and run still active, and a four-player expedition. Observe host-authoritative grace, Last Stand and terminal failure. Repeat reconnect with Android serving as Host and as Guest where applicable.
5. Pair REL-04-M and the candidate on the same supported hardware. Record framebuffer size, display refresh, power and temperature conditions, frame intervals and sustained thermal behavior. Include all required Android and desktop configurations.

Two owner policy decisions remain. Production colors are the current default until a preset is explicitly applied. A custom preset affects the viewer’s own figures. Other owners retain established viewer-relative colors and cosmetics stay local. Confirm both decisions for official release. [Detailed acceptance guide](Technical-and-owner-guide.md) · [Inherited gameplay acceptance checklist](https://github.com/dorgesilas/Veilwards/blob/delivery/cf2-batch2f-audit-01/MANUAL_ACCEPTANCE.md)

## J. Release readiness

The candidate is suitable for independent verification. Remaining official gates are independent review, owner visual and functional acceptance, both cosmetic policy decisions, physical Android portrait and landscape testing, public Nostr signaling, live physical multiplayer and same-peer reconnect, four-player capacity, sustained thermal performance, and the inherited reliability checks in the owner checklist. Applicable outstanding tests require completion or explicit owner-approved deferral, followed by final release approval.

PR #14 is a draft. The integration branch remains separate from accepted development. **The official release is v4.46.**
