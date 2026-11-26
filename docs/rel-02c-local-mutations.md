# REL-02C local authoritative mutation containment

REL-02C continues from REL-02B commit `311f8b6692d800984729f6a54e1b8982d6134396` on `dev/rel-02-frame-failure-containment`. The accepted comparison baseline is `6d954627a201494a76abf6cb593e1f6776a1b571`.

## V08 boundary

`runLocalMutation()` owns a synchronous local operation. The outermost operation marks the publication fence and catches an unexpected exception through REL-02B's `stopFailedFrame()`. Nested operations propagate their exception to that owner, which unwinds the current group or compound action. Scope cleanup releases the temporary fence. The fatal latch continues blocking input, frame advancement and networking after an exception. Successful returns and ordinary rejections keep the existing gameplay semantics.

Both scheduled/explicit `sendSnapshot()` and targeted `sendTargetedSnapshot()` return before packing while a local mutation is unresolved or a session is stopped. Successful host draft start requests its immediate snapshot after leaving the scope. Blocked sends are not queued for replay. Already-submitted packets represent work completed before the fault. Pinned Trystero serializes JSON payloads before asynchronous transport waits. Guest-local command prediction and dispatch share the local boundary. A prediction exception prevents its send. Commands already handed to the host keep their existing host-side handling.

## Local mutation entry-point inventory

| Entry points | Owner and next calls |
|---|---|
| Keyboard Hold; group move, attack, and tactical orders | `issueArmedBattlefieldOrder()` owns the full iteration and calls the existing squad action dispatcher. Pointer-originated orders already have the outer battlefield event boundary. |
| Battlefield mouse release, right-click and touch release | The pointer-up and context-menu handlers own `finishCanvasPointer()` or `commandAt()` through validation, group orders or Training placement. Hover, drag, pinch and selection remain viewer-local. |
| Single squad actions, formation, skill keys and skill dock, individual recovery controls | `action()` covers local validation, assist/skip, local `applyAction()`, or guest `sendGuestCommand()` and prediction. Multi-selection Assist has a separate outer group scope. The formation press timer only opens UI. Formation release and popup selection reach the guarded action. |
| Draft selection, shop ready/reroll/start, reward claim and intermission continuation | `playerAction()` covers local `applyPlayerAction()` or guest dispatch. The confirmed shop purchase owns its trailing UI refresh too. Reward card selection and shop confirmation preparation are viewer-local. |
| Solo start, host Begin Online, menu/Play Again, lobby room entry and leave | Explicit synchronous start/exit scopes cover draft/reset, lobby state replacement and the immediate Retry Join teardown. The host draft scope exits before its immediate snapshot. An already-stopped session uses REL-02B recovery controls. Connection negotiation and shutdown promises retain the existing transport lifecycle. |
| Pause and speed | The buttons own their synchronous simulation toggle and HUD refresh. The keyboard invokes the same pause button. |
| Training start, placement, heal, clear, combat reset, damage, direct/self recovery, max HP, cadence and upgrades | Start and mutation controls own their complete synchronous handlers, including recorder annotations. The 25%, 50%, 75%, and 99% buttons register through the guard in the same loop. Custom damage, lethal damage, and Damage Tools reset use the existing shared wrapping pass. Battlefield placement uses the pointer scope. Dynamic upgrade rows own each upgrade change. Enemy attacks/invincibility and fast cooldown changes use guarded change handlers. Placement arming, damage target selection and clearing diagnostic history do not change gameplay rules. |
| Encounter/wave/shop/reward transitions caused by timers, combat, AI or networking | `drawFrame()` and `configureActions()` keep their REL-02B boundaries. Local starter and readiness transitions reached through user actions stay in their respective local scopes. |
| Deferred and diagnostic paths | Automatic Performance Lab gameplay setup owns its Training or companion creation at initial start and deferred repetition. Any stopped setup exits the callback and closes the Lab. A hold release uses the guarded pause control. Remaining timers open viewer UI, revoke download URLs or bound diagnostics. |
| Developer action hooks | `command`, `draft`, and `purchase` dispatch through the same guards, preserving existing return values. Raw state inspection remains a developer hook. |

## Remaining transport work

**V09 goes to REL-04.** An explicit same-room join can occur before an earlier Retry Join channel close settles. REL-02B invalidates the stale automatic continuation. REL-02C keeps that behavior and adds only synchronous containment around local lobby setup and teardown. REL-04 owns active and closing room identities, explicit joins while closing, and in-flight send completion ownership. REL-03 owns WebGL context/resource recovery and physical-device testing.

## Independent verification

Build the predecessor and candidate with `python3 build.py`, then run these commands from the corrected checkout. Chromium, `playwright-core`, Three.js 0.180.0 and Python with Draft 2020-12 `jsonschema` support are used by the browser tests.

```sh
REL02C_PREVIOUS_DIST=/path/to/predecessor/dist node --test --test-name-pattern='real H key' tests/local-mutation.browser.mjs
python3 verify.py
node --test --test-concurrency=1 tests/*.browser.mjs
node tools/rel-02-compare.mjs /path/to/built-accepted-checkout /path/to/built-corrected-checkout
```
