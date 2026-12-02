# Veilwards v4.49 RC6
## RUI-01-C05 landscape orientation and touch recovery

RC6 is available for review on `v4.49-rc6-rui-01-c05`. The candidate starts from the independently verified RC5 source. The delivery files are committed separately from the source pin. PR #16 remains draft at RC3.

| Identity | Git object |
| --- | --- |
| RC5 source | `cb2479318bd63d0d4a0cde9a243f218f28a05e3f` |
| RC5 runtime tree | `d89d0b33a7abc5119ba4926b160f00fba9bd1eae` |
| RC5 full tree | `e5acadb551de5c62fd444af1ebd983c13e203f9b` |
| RC5 delivery | `b326b2d6c1db5569b76b04527b86bbc8eb6ad780` |
| RC6 source | `ca6bf8dcbcfe8a4d5822ed14b17ba43ac2ad6d5f` |
| RC6 runtime tree at `src/` | `9171398e89a7007814a4f735ee8204d7ef02c46c` |
| RC6 full tree | `a1cf19f43cbd52a22efc1aa5a07d1da72c920263` |

## Orientation and input behavior

Veilwards uses mobile landscape. A device qualifies for orientation enforcement when it reports touch points and a coarse primary pointer without hover. Layout density and PC input retain their existing behavior.

When the player enters fullscreen through a game control, RC6 makes one best-effort `screen.orientation.lock('landscape')` request for that fullscreen entry. This requests both landscape orientations. Rejected requests and browsers without the API use the same portrait fallback. The existing fullscreen control remains available on supported browsers.

A full-window modal blocks manual input while a supported touch device reports a portrait viewport. In a fixed-size embedded player, the screen orientation signal can also trigger the modal. The modal closes automatically in landscape. Solo and Host simulation, automatic combat and networking continue behind it.

An orientation transition clears active presentation and input state through the existing viewport lifecycle. That includes joystick motion, held attack, skill preview, camera gestures and tracked pointer capture. The Guest sends neutral input using the existing authoritative Focus messages. Focus membership, unit selection, camera state and valid targeting persist. An attack already in progress continues on its existing clock.

The Focus exit button activates on a deliberate touch release that stays within the tap threshold. Cancelled presses and drags clear the pending touch. Mouse and keyboard keep their existing click behavior. A subsequent compatibility click adds no activation.

## Acceptance evidence

| Scenario | Chromium result |
| --- | --- |
| Launch in mobile portrait and return to landscape | The rotate message blocks input. Training restores the existing selection and accepts taps after return |
| Launch in landscape, enter fullscreen, leave fullscreen | Controls remain available. Success fixture records one generic landscape request and unlock |
| Reject the orientation lock or remove the API | Fullscreen still works. Portrait overlay appears and dismisses on landscape return |
| Simulate 180° landscape rotation at 740 × 360 | The control reports landscape-secondary with unchanged dimensions. Held joystick input clears. Camera and selection persist |
| Screen reports portrait inside a fixed landscape iframe | The overlay applies over the 960 × 540 embedded viewport |
| Rotate during joystick, held Attack, skill aim or camera drag | Input clears. A previously committed basic attack continues |
| Rotate a Guest device | The Host receives neutral movement and Attack, advances simulation and retains the room |
| Solo remains in portrait | The simulation clock advances. Manual input and pause shortcuts are blocked |
| Resize a desktop browser to 390 × 844 | The overlay stays closed and the RTS camera control responds |
| Release a cancelled or dragged Exit press | Focus stays active. A deliberate touch tap exits once, even with a follow-up click |
| Return to landscape and tap Exit immediately | Both six-trial RC6 runs exited on the first tap with cleared joystick intent and a succeeding RTS command |

The corrected rotation diagnostic checks actual Focus exit, exactly one activation, neutral joystick state and a real RTS Follow command. Each trial records trusted pointer and touch events. The independent RC5 review recorded 0/12 first-tap exits when Chromium omitted the compatibility click. On this runner, delivered RC5 exited 6/6 and received six clicks. RC6 exited 6/6 in each of two runs. The exit button received 0 compatibility clicks in the responsive run and 0 in the pinned rerun. Both runs used the same no-retry sequence.

## Verification

| Check | Result |
| --- | --- |
| Complete gameplay regression | 1,111 passed |
| Complete benchmark regression | 31 passed |
| Batch 1 numerical comparison | Passed against the checked-in numerical fixture |
| Responsive Chromium suite | 31 passed, 5 optional skips, zero failed |
| Selected browser contracts | 15 passed, zero failed |
| Exact-pinned RC3 and RC4 compatibility and first-tap rerun | 4 passed, zero failed |
| Playable smoke | Solo expedition and Multiplayer room opened. Both showed and dismissed the portrait overlay |
| Recovery Kit integrity | The manifest verified. All five files rebuilt byte-for-byte, and both playables contain identical engine bytes |

The responsive suite used the final runtime code. The first cases ran before the clean commit metadata was embedded. The orientation matrix and six-trial diagnostic at the end of that run, the exact-pinned targeted rerun, both packaged smoke checks and Recovery Kit verification used the clean build. Optional historical screenshot, timing and baseline comparisons are listed in the TAP output. The targeted rerun also used the preserved RC3 and RC4 builds for the touch control and C04 comparisons.

### Development failures and reruns

- The first gameplay run passed 1,107 of 1,111 checks. Four test cases exposed a DOM fixture without `hasPointerCapture`. Using the existing best-effort capture release pattern resolved the errors. The complete gameplay and benchmark rerun and the Recovery Kit run passed.
- The first small rotation test run had one harness error. A browser test callback referenced the engine’s private DOM helper. DOM queries replaced that reference, and the six-trial test passed on rerun.
- The first orientation matrix run had one fixture failure. It sampled the unlock spy before Chromium delivered `fullscreenchange`. The final fixture waits for the event-driven unlock. First-tap recovery has no retry or added delay.

The archive includes the native-size portrait screenshot, state snapshots and TAP logs from RC5, RC6 and the early failures. The acceptance matrix used emulated touch, controlled orientation events and local browser transport. Physical mobile orientation, including 180° rotation, still requires device verification. HF-NET-01, RES-01, public signaling and WebRTC, physical multiplayer, sustained performance and thermals remain open.

[Draft PR #16](https://github.com/dorgesilas/Veilwards/pull/16) · [RC5 delivery](https://github.com/dorgesilas/Veilwards/tree/b326b2d6c1db5569b76b04527b86bbc8eb6ad780/review-delivery/rui-01-c04)
