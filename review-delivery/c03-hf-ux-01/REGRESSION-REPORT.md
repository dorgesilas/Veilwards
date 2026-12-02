# Veilwards v4.49 RC4 candidate

C03 roster correction, HF-UX-01 target acquisition and HF-UX-02 Hero Focus input and camera on `v4.49-rc4-c03-hf-ux`.

## Provenance

| Item | Git identity |
| --- | --- |
| Owner-reviewed RC3 base | `18c471b4d9612d72639a171aa1cc8c9d1abeb152` |
| RC3 runtime tree at `src/` | `b3d000251357f8657ca0bfcdf4924d033e410916` |
| RC3 full repository tree | `b952546f372fd82432ddb1540993f2f90a9a2b51` |
| RC4 source commit and build pin | `b7e05f737fb518358871eaa44b1c35a82b94f58f` |
| RC4 runtime tree at `src/` | `912bfb973c9fc60972828a348c710f8c5e7a2ad6` |
| RC4 full source repository tree | `4582fec15b061742764fddbe7a818a827a08202e` |

The RC4 source commit is a direct child of the pinned RC3 commit. The source commit is embedded in both playables. A separate commit on the correction branch carries this delivery directory. The reconstructed RC3 Solo HTML and Multiplayer ZIP matched the published RC3 SHA-256 values before the comparisons. [Historical RC3 delivery](https://github.com/dorgesilas/Veilwards/tree/ea1b0b7a52a1b352681eee701b84d052330d459c/review-delivery/rui-01-c02)

## Verified behavior

| Stage | Warband and Regiment | Gap | RC3 Lone Hero | RC4 Lone Hero |
| --- | ---: | ---: | ---: | ---: |
| Roomy desktop at 1366 × 768 | 250 × 112 | 7 | 460 × 112 | 507 × 112 |
| Intermediate compact at 1199 × 650 | 166 × 92 | 4 | 189.55 × 92 | 336 × 92 |
| Compact mobile at 844 × 390 | 156 × 81 | 4 | 189.55 × 81 | 316 × 81 |

Measurements are CSS px. At ten stage sizes, mixed expedition and Training cards used the shared card height and the Lone Hero spanned two full slots and one gap. Training cases counted every button and cooldown in the two-, three- and four-skill tiers. At 740 × 360, a trusted touch swipe reached the overflowed fourth skill and issued only the subsequent deliberate skill tap. Deployment capacity still uses the existing game rules.

- **Basic attacks.** A valid direct touch selection takes priority. Mouse aim and touch Attack drag prefer enemies in their 90° cone, with an in-range automatic fallback when the cone is empty. An armed touch hero displays **Seeking** with no eligible target. The existing tap, hold, disarm and 340 ms action commitment rules still govern when an attack can start.
- **Targeted skills.** Wide Slash checks the same rounded tiles used for damage. A directly selected enemy takes priority when its tile is hittable. Automatic acquisition prefers enemies hit by the manual aim and can pick a legal sweep outside basic attack range. With no hittable enemy, the preview and attempt use the manual direction or hero facing. Acquisition runs as the cast starts and the heading stays committed through its existing windup. Radial previews and attack, skill and interruption clocks passed regression.
- **Touch positions.** Trusted Chromium touch inputs at 740 × 360, 844 × 390, 960 × 540 and 1024 × 480 hit the rendered Attack and Slash centers. Their x positions and the action cluster moved exactly 8 CSS px inward. Cluster width, height and y, the joystick and the exit control matched RC3. The safe-area browser case passed.
- **Hero Focus zoom.** Wheel and pinch samples reached the configured 7.3 to 27 span limits with smooth interpolation. The camera tracked hero translation and kept its yaw. A one-finger drag left the view and selection in place. A real target tap selected its enemy. The pinch used two canvas fingers while a separate finger held the joystick. The settled RTS span returned to 19.92 for the desktop test and 13.778 for the mobile test.

## Regression results

| Check | Result | Evidence in the ZIP |
| --- | --- | --- |
| Gameplay regression and multiplayer simulation authority | 1,110 passed | `verification/rc4-verify.tap` |
| Benchmark suite and Performance Lab schema | 31 passed plus 1 Chromium schema check | `verification/rc4-verify.tap`, `verification/benchmark-schema.tap` |
| Batch 1 numerical comparison | Exact byte match to the tracked v4.45.1 comparison fixture | `verification/batch1-comparison.json` |
| Responsive roster, touchscreen and mouse, fullscreen, formation and HUD collision coverage | 22 passed and 3 optional captures skipped | `verification/responsive.tap` |
| Hero Focus input and timing, Host and Guest authority, render, battle Assist and Showcase contracts | 12 passed across the suite and the targeted retry | `verification/browser-contracts.tap`, `verification/touch-cancel-retry.tap` |
| Pinned artifact and recovery | Standalone execution, Multiplayer room controls and five byte-identical rebuilds passed | `verification/artifact-smoke.log`, `verification/build-integrity.log` |

Chromium 156 ran headless with SwiftShader and the pinned Three.js 0.180.0 modules. Responsive coverage included trusted desktop pointer and keyboard, emulated touch, nested and standalone fullscreen, Training and the Performance Lab. The browser room checks used the repository’s local test transport for Host and Guest flows. The optional expanded mode capture, viewport matrix capture and matched ultrawide renderer timing cases were outside this run. The RC3 historical position replay ran with the delivered v4.48 and RC2 references.

The first exact-build browser contract run sampled a radial preview still visible immediately after synthetic touch cancellation. The same case passed on a targeted rerun of the exact build. An earlier contract run at source commit `a70665d14e9b84a753cb8ed99a85398475cad483` passed all 12 cases with the same runtime tree. The evidence ZIP preserves all three logs.

## Delivery material

- `Veilwards_v4.49-rc4_Solo.html` and `Veilwards_v4.49-rc4_Itch_Multiplayer.zip` contain the same engine bytes. The uninstrumented Solo build entered and exited Hero Focus in Chromium. The Multiplayer ZIP opened the room screen with Host and Join controls.
- `Veilwards_v4.49-rc4_Recovery_Kit.zip` contains the pinned source archive, verification TAP, commit identity, public build members and its own checksum file. The extracted source rebuilt all five distributions byte-for-byte using the archived commit identity.
- `Veilwards_v4.49-rc4_C03_HF-UX_Evidence.zip` contains matched before-and-after PNGs, per-viewport roster and pointer data, frame-by-frame camera evidence, deterministic targeting traces and a native trace exported from the pinned Solo HTML.
- `PROVENANCE.json` records Git identities and artifact hashes. `SHA256SUMS.txt` verifies the report, provenance, playables and both ZIPs.

The historical RC3 delivery and draft PR #16 retain their existing refs. RC4 remains a candidate. Previously documented obligations retain their recorded status, including intermittent RES-01 resurrection, public WebRTC signaling and physical multiplayer acceptance, physical Android and touchscreen acceptance, HF-NET-01, and sustained hardware and thermal performance. [PR #16](https://github.com/dorgesilas/Veilwards/pull/16) · [Prior open acceptance](../../docs/v4.48-release.md#known-issues-and-open-acceptance)
