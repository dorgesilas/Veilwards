# REL-02B frame failure containment

REL-02B corrects the independently reviewed REL-02 candidate `435e20a4ee75a6885cc8f82f25d4e489f86a9d69` on its existing implementation branch. The accepted development baseline is `6d954627a201494a76abf6cb593e1f6776a1b571`. Solo and Multiplayer share the corrected runtime.

## Frame ownership and presentation

`scheduleFrame()` owns the sole animation request. A queued callback from before a stop returns without drawing, updating or requeuing. An intentional successful exit reuses any still queued callback or starts one fresh callback. The simulation step runs once before presentation. The fractional render deadline, per-callback clock clamp and networking thresholds still apply.

The first two presentation faults in a recovery episode allow another attempt at normal cadence. The third stops the session. Each failing path needs ten successful executions since its latest fault. Credit applies only to the actual path executed. Camera centering, follow and restoration are distinct. Selection mask and composite count only after their own cleanup. Main scene, scene preparation, Canvas effects and throttled HUD work have their own credit. The shared budget rearms when every outstanding path has recovered. A fresh session clears the budget.

The outline saves the caller's render target, cube face, mip level, clear color, alpha and auto-clear state. It restores and checks its owned state before awarding recovery credit. A failing composite also restores the saved target and clear state. Cleanup failure latches a renderer-state fault immediately. No subsequent main submission is allowed with the outline target bound or a restoration pending. Returning to the menu tries the saved restoration again. A failed restoration leaves the session stopped and Reload available. This uses existing Three.js resources.

## Stopped-session boundary

The fatal latch and room callback invalidation happen before recovery side effects. The stage is inert and also rejects gameplay input in the browser capture phase. Fatal entry clears tracked battlefield pointers, releases their capture, disarms Training placement and tactical orders, and cancels the pending formation timer and pointer. The battlefield completion and Training placement functions also check the latch.

A failed authoritative frame or authenticated host-command handler stops the session even if the handler already changed state. The partial state remains available for diagnosis. No new snapshot or command acknowledgment is sent from the failed mutation, and a replayed command is ignored. A failed guest frame update or snapshot handler similarly stops local progression and input. Gameplay handlers execute synchronously within the room callback boundary. The boundary applies to the current action set and the existing local room session ID. Late handshake messages, peer callbacks and a pending Retry Join cannot change a stopped or replacement session. The fatal latch still allows an intentional host goodbye during explicit leave.

The native failure dialog offers **Return to menu** and **Reload game**. If opening the native modal throws, the same controls open in a fixed fallback over the inert stage. Bounded diagnostics preserve the original phase, classification, role, attempt and exception, plus separate cleanup and exit errors where applicable. Logging, input cancellation, Performance Lab cleanup and the recovery UI are attempted independently. The Lab preserves its existing failure status vocabulary.

A failed-session room exit detaches the channel locally before attempting closure. It waits for successful closure before replacing gameplay state or restarting callbacks. A rejected or throwing close preserves the stop and both original and close diagnostics. Return to menu can retry a failed close. Reload remains available during an unresolved close or if closure keeps failing. An ordinary intentional leave retains its existing local reset behavior. Application callbacks from a detached channel stay invalidated.

## Independent verification

Run the commands below from the corrected checkout after installing Chromium, Node with `playwright-core`, Three.js 0.180.0 and Python with Draft 2020-12 `jsonschema` support. Set `CHROMIUM_PATH` and `THREE_BUILD_DIR` if needed.

```sh
python3 verify.py
node --test --test-concurrency=1 tests/*.browser.mjs
REL02B_PREVIOUS_DIST=/path/to/built-REL-02/dist node --test tests/frame-failure-corrective.browser.mjs
node tools/rel-02-compare.mjs /path/to/built-baseline /path/to/built-candidate
```

Build the predecessor, accepted and candidate checkouts with `python3 build.py` before using them as inputs. The predecessor mode asserts the old observed behavior, and the normal mode asserts containment. Browser network fault cases use local action channels, so they exercise game state and callback ordering with deterministic faults.

REL-03 still owns full WebGL context and resource recreation and physical-device checks. REL-04 still owns guest-visible authority freshness, live reconnect, room-generation send ownership and host migration. A fatally stopped host can still look connected to guests until transport leaves. Failures before application boot or while the browser DOM is unavailable can require reload.
