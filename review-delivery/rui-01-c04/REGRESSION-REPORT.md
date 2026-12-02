# Veilwards v4.49 RC5

**PASS — RC5 ready for focused independent verification.**

Correction branch `v4.49-rc5-rui-01-c04`. The candidate is a direct child of the pinned RC4 source. Both RC5 playables embed the exact clean source identity. The delivery directory is committed separately.

| Identity | Git object |
| --- | --- |
| RC5 source commit | `cb2479318bd63d0d4a0cde9a243f218f28a05e3f` |
| RC5 runtime tree at `src/` | `d89d0b33a7abc5119ba4926b160f00fba9bd1eae` |
| RC5 full source tree | `e5acadb551de5c62fd444af1ebd983c13e203f9b` |
| RC4 source commit | `b7e05f737fb518358871eaa44b1c35a82b94f58f` |
| RC4 runtime tree | `912bfb973c9fc60972828a348c710f8c5e7a2ad6` |
| RC4 full source tree | `4582fec15b061742764fddbe7a818a827a08202e` |
| Historical RC4 delivery | `536a6c1cdddcdfd2b708d089b0df9afc6cf3daec` |

## Corrected behaviors

At 1100 × 660, the trusted desktop click identified enemy 2 at (+0.50, +1.00) in both builds. Both enemies were inside the existing cone and 1.5-tile range. In RC4, enemy 1 at (+0.20, +0.42) fell from 1,000 to 881.93 HP with directional acquisition. In RC5, enemy 2 took that damage and enemy 1 retained 1,000 HP. RC5 recorded explicit acquisition for ID 2. Moving the pointer alone left both enemies at full HP. A subsequent ground click used directional acquisition and damaged enemy 1.

The existing guest attack message carries an optional enemy ID on the press edge. The host validates the sender and Focus session, resolves the ID against its own living, in-range enemies, and applies the existing attack readiness and commitment rules. Regression covered valid guest intent, out-of-range, dead, missing and malformed IDs, invalidation while held, reacquisition and release. Touch direct targeting and host-authoritative Wide Slash retained their existing paths.

| Focus entry condition | Live RTS span | RC4 restored | RC5 restored |
| --- | ---: | ---: | ---: |
| Stationary RTS | 19.920 | 19.920 | 19.920 |
| Active RTS Follow | 15.139 | 19.920 | 15.139 |
| RTS restoration in progress | 17.361 | 19.920 | 19.920 |

With active RTS Follow, RC5 restored camera world position (16, 17, 21) to viewport precision. RC4 returned to the older (16, 17, 20) view. With a pending RTS restore, RC5 completed the recorded destination. Follow was off after exit in each RC5 case. The trace records the live pose, any pending destination, the Focus entry and wheel adjustment samples, and the final pose.

## Inherited rotation reproduction

Chromium recorded **6 of 6 immediate exit taps activating after rotation**. Each attempt held the joystick, resized to portrait, released, returned to landscape, and tapped × immediately. The probe records trusted pointer and click events and verifies cleared joystick intent. The input handling for this control remains the accepted RC4 implementation. Independent emulation previously observed missing exit clicks in 4 of 6 RC3 attempts and 5 of 6 RC4 attempts. The inherited issue remains open for physical Android acceptance or owner deferral.

## Regression

| Verification | Result |
| --- | --- |
| Complete gameplay regression | 1,111 passed |
| Complete benchmark regression | 31 passed |
| Batch 1 numerical comparison | Byte-for-byte fixture match |
| Responsive Chromium suite, including C04 traces and rotation | 25 passed, 0 failed, 3 skipped |
| Selected browser contracts | 12 passed, 0 failed, 0 skipped |
| Solo and Multiplayer packaged smoke | Both passed |
| Recovery Kit integrity | Manifest and ZIP verified. All five build files rebuilt byte-for-byte |

The first development desktop probe chose a torso-center pixel that hit enemy 2 but pointed outside the shared cone at ground height. The RC4 hit therefore used automatic fallback. The corrected probe found a rendered body pixel with both targets inside the cone and then passed. The first development Host/Guest check expected a replicated guest action counter to be initialized to zero. Reading its absent value as zero let the authority check pass. The TAP files preserve the development browser probe and rerun.



Chromium used emulated touch and the repository's local browser transport. The responsive skips are optional expanded capture and render timing cases. Physical Android, HF-NET-01 guest walking, RES-01 intermittent resurrection, public signaling and WebRTC, physical cross-device multiplayer, and sustained performance and thermal acceptance remain open.

The roster and touch HUD styles are identical to RC4. The responsive suite exercises the roomy, intermediate and compact tiers, skill and cooldown visibility, roster scrolling, touch coordinates, fullscreen and formation safety. RC5 retains candidate status. [Draft PR #16](https://github.com/dorgesilas/Veilwards/pull/16) · [Historical RC4 delivery](https://github.com/dorgesilas/Veilwards/tree/536a6c1cdddcdfd2b708d089b0df9afc6cf3daec/review-delivery/c03-hf-ux-01)
