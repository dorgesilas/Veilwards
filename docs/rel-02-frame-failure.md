# REL-02 frame failure containment

REL-02 starts from accepted commit `6d954627a201494a76abf6cb593e1f6776a1b571` on `dev/optimization-foundations`. The frame boundary is shared by the Solo and Multiplayer builds.

## Frame ownership and recovery

`scheduleFrame()` owns the sole animation-frame request. It starts the chain, leaves at most one queued callback, and resumes scheduling after a successful exit from a stopped session. It refuses requests while a fatal failure is active. The simulation step runs once before presentation. The accepted fractional render deadline, per-callback clock clamp, and network thresholds still apply.

| Failure location | Disposition |
|---|---|
| Camera follow, scene preparation, main WebGL submission, outline mask, outline composite, Canvas 2D effects, normal throttled HUD | Drop the affected presentation. Camera failure skips the dependent render. Outline cleanup still unwinds applied renderer state. A Canvas effects fault resets the Canvas 2D surface to discard any interrupted save stack. A HUD fault invalidates view stamps for the next refresh. Normal host snapshot publication can proceed after a recoverable presentation fault. |
| Authoritative update | Stop the session immediately. The update may have mutated state before throwing. There is no re-execution or partial snapshot publication. Incoming host gameplay commands, peer admission and departure changes, and local gameplay actions are guarded while stopped. |
| Guest update | Stop locally. The presented copy, predicted orders or interpolation state may be partially updated. Exit uses ordinary room teardown. |
| Other unclassified callback failures | Stop locally. |

The first two presentation faults in a recovery episode allow another attempt at the normal callback cadence. The third stops the frame chain and opens the session dialog. The count is shared across presentation phases so alternating faults also consume the budget. Ten consecutive successful passes through the affected presentation path rearm it. A good render cannot rearm a HUD fault, and idle callbacks do not count as good HUD refreshes. This lets isolated faults recover while a repeating fault reaches the dialog after at most three failed attempts in the episode. Session reset clears the retry budget.

The modal offers **Return to menu** through the existing reset or room-leave path, and **Reload game** if reset or the renderer is still failing. Escape leaves the stopped session visible. A failed exit preserves the original failure and separately records the exit error. `window.__VEILWARDS_DEV__.runtimeFailure()` returns the local fatal classification, the most recent frame failure, and the most recent exit error where applicable. Records include phase, role, attempt, game phase and clock, plus bounded exception name and message. REL-02 sends no diagnostic payload.

During a Performance Lab callback, faults still end the capture through the existing cleanup and propagate the original error for diagnostics. Runtime classification and the decision to reschedule remain in the frame owner. The Lab report keeps its existing failure status vocabulary.

## Verification and follow-up

Run the following after building the clean candidate checkout. Chromium, Node with `playwright-core`, Three.js 0.180.0, and Python with Draft 2020-12 `jsonschema` support are used by the browser tests.

```sh
python3 verify.py
node --test --test-concurrency=1 tests/*.browser.mjs
node tools/rel-02-compare.mjs /path/to/built-accepted-checkout /path/to/built-candidate-checkout
```

The browser harnesses accept `CHROMIUM_PATH` and `THREE_BUILD_DIR`. The comparison runs fixed callback replays in host and guest roles, measures a reduced CPU-only callback boundary, and compares deterministic ordinary combat and Training output in software Chromium. The measured browser callback durations cover CPU-side work and submission.

REL-03 owns WebGL resource recovery, permanent context loss and physical-device checks. A Three.js failure that leaves its internal state unusable can exhaust the retries. REL-04 owns guest-visible authority freshness and fault signaling, room-scoped send lifetime, reconnect behavior and live WebRTC verification. A stopped host publishes no further snapshots. Its existing transport remains connected until the host leaves, so guests can still see a stale session. Exceptions outside the animation callback, including arbitrary asynchronous transport or UI handlers, are outside the frame boundary.
