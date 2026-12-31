# P-VIS-03 / P04-C10 — Verification & Comparison Evidence Receipt

**Status:** Delivered for owner visual review on isolated branch `experiment/p-vis-03-p04-c10`. **No production integration, default-branch changes, design freeze, or owner acceptance claims have been made.**

## 1. Direct Playable Links (Pinned to Exact Delivery Commit)

- **Direct immutable raw HTML download (offline playable):**
  `https://raw.githubusercontent.com/dorgesilas/Veilwards/bb37e9ee7b356504a5a6ddcc7a24ec7720a2ca4a/artifacts/P-VIS-03-P04-C10/Veilwards_P-VIS-03-P04-C10_Small_Duel_Solo.html`
- **GitHub blob fallback:**
  `https://github.com/dorgesilas/Veilwards/blob/bb37e9ee7b356504a5a6ddcc7a24ec7720a2ca4a/artifacts/P-VIS-03-P04-C10/Veilwards_P-VIS-03-P04-C10_Small_Duel_Solo.html`
- **Historical C09 reference artifact (preserved unchanged):**
  `https://raw.githubusercontent.com/dorgesilas/Veilwards/ddeedc7b0f4dda4e7c043fbffe82bf2c11f69a83/artifacts/P-VIS-03-P04-C09/Veilwards_P-VIS-03-P04-C09_Small_Duel_Solo.html`

## 2. Provenance & Deterministic Clean-Archive Rebuild Identities

| Identity | Value |
| --- | --- |
| Pinned C09 executable source commit | `7d65a71e212be6b96412802df9ab980290b542bf` (tree `6bedc5a032961e646646887c1f449603eaf9de40`) |
| Pinned C09 delivered playable commit | `ddeedc7b0f4dda4e7c043fbffe82bf2c11f69a83` (tree `af04edfdd9530e021450d8d0cb7795cad5906c0f`) |
| Pinned C09 receipt tip (C10 branch base) | `7c66caad3367ac18f2a28816a59398b048606086` |
| C09 preflight clean-archive rebuild match | **Exact byte match** (`3,103,373` B, SHA-256 `89fe8179f6a4cf3f3c4375eecfc1dddc1158488bf86d0a9260765b83b68564d3`) |
| **C10 Commit 1 (executable source + builder + tests)** | `921f047d77c64c9d30c045af456460f5964db94f` (tree `714ed6eacf6cdaa3e25d0b4ab94929946a14ec9b`) |
| **C10 Commit 2 (delivered stamped Solo HTML)** | `bb37e9ee7b356504a5a6ddcc7a24ec7720a2ca4a` (tree `e0a8c49d4bb1e847b1fa42e2b3ae77e61712560e`) |
| Clean-archive build command | `bash tests/miniature/small_duel_c10/rebuild.sh <out_dir> 921f047d77c64c9d30c045af456460f5964db94f` (runs `python3 -B tools/build_small_duel_c10.py dist/three` inside clean `git archive` export) |
| Two independent clean-archive rebuilds | **Byte-for-byte identical** (`cmp -s` exit `0`) |
| Delivered file size & SHA-256 | `3,119,801` bytes — SHA-256 `9b0d89f1e8b31b23717b6e5ba92a77ce319c98809479dca6b7121ac3b457adb8` |
| Embedded `BENCHMARK_BUILD` stamp | `{"commit": "921f047d77c64c9d30c045af456460f5964db94f", "dirty": false, "buildId": "P-VIS-03-P04-C10", "runtimeTree": null}` |
| Scope isolation | Zero edits to `src/engine/`, `build.py`, prior builders/sources/tests, or `artifacts/P-VIS-03-P04-C09/` |

### Source-to-Artifact Mapping

- `src/experiments/miniature/small_duel_c10/c10_controls.part` — Comparative Modes A/B/C (`C` default), proven Lancer scaled shaft-lane correction (`c10CueMemberReasonLancer`, `c10OrganicShaftClear`), 3-variant follower + 2-variant captain recovery gestures & restrained desynchronized standby, 5-phase transitional combat stance, low-lift (`0.024` t) compact follower sidestep with varied recovery overlap, and critically-damped bounded angular-acceleration visual facing with committed-strike lock.
- `src/experiments/miniature/small_duel_c10/c10_ui.part` + `c10_ui.css` — Collapsible desktop/touch control panel with clear mode switcher (`A · C09 baseline`, `B · Recovery guard`, `C · Recovery + sidestep`), `STEP %` (`0%`, `50% (default)`, `100%`), independent `Invincible allies: On` / `Invincible enemies: On`, `HP: On`, `Replay`, `RTS` / `Inspect`.
- `tools/build_small_duel_c10.py` — Chains cleanly from `tools/build_small_duel_c09.py` without modifying C09, installs isolated C10 modules and 5 targeted presentation hooks, stamps `P-VIS-03-P04-C10`.
- `tests/miniature/small_duel_c10/{rebuild.sh,verify_c10.mjs,measure_perf_c10.mjs,browser_verify_and_film_c10.py}` — Clean-archive rebuild, 157-check deterministic suite, matched A/B/C perf harness, offline Chromium smoke & 1× RTS comparison filming.

## 3. Comparative Modes (Shared: C09 Planted Bypass, Spread ON, Enemy Flinch OFF, Single Main Contact Cue, Footprint Aim)

| Mode | Presentation |
| --- | --- |
| **A — C09 baseline** | C09 Mode B planted ready stance (static crouch, unsmoothed facing, unscaled Lancer probe, no sidestep) |
| **B — Recovery guard** | C09 planted bypass + proven Lancer scaled shaft-lane fix + transitional combat stance + weapon recovery gestures & restrained standby + smoothed visual facing; no sidestep |
| **C — Recovery + sidestep (Default)** | Identical to B + compact low-lift optional post-attack follower sidestep (`50%` default; UI/API `0% / 50% / 100%`; captains never sidestep) |

## 4. Lancer/Spear Front-Target Diagnosis & Proven Root Cause (Section 4)

### Instrumented Diagnosis on Pinned C09

Matched Vanguard vs Lancer trials (direct front `E/W/N/S`, near `1.0` t, mid `1.5` t, far `2.0` t, left/right offset `±0.5` t, across Shield, Balanced, and Spear vs Brute, Wisp, and Swift) proved:

1. **Authoritative gameplay layer is NOT broken:** `s.target`, `s.range` (`2.0`), authoritative action counts (`auth = 3–4`), timestamps, damage, and Captain Kael's attacks (`capExt = 1.00`) work identically to Vanguard across all cases.
2. **Visual strike aim bearing is geometrically accurate:** `strikeBearing`'s `+0.028` offset compensates for the follower spear's right-side grip (`-0.105`) and `+0.16` rad azimuth, placing rendered spear tips within `0.004–0.058` tiles of the target footprint contact point.
3. **Proven failure layer — visual eligibility (`cueMemberReason`) and commit shaft guard (`organicShaftClear`):**
   - Both functions hardcode **unscaled 100%** spear dimensions (`gripX = -0.105`, `lo = -0.168` rear butt, `hi = +0.54/+0.604` tip) even though followers render at **`followerPercent / 100 = 0.80`**.
   - `cueMemberReason` also applies a rigid unscaled **`0.19`-tile lane radius** (58% wider than sword's `0.12` and wider than `organicShaftClear`'s `0.15`) even along the **rear butt behind the hand (`along < 0`)**.
   - Combined with C09's ~23% softer body spacing, this silently rejected front-row Lancers with clear enemies directly in front:
     - **Lancer Balanced (`FOL(3)` at `[+0.55, -0.25]`, standing ahead of Captain Kael `[+0.47, 0]`):** rejected every beat with `reason='lane'` against Kael's body behind its rear butt (`along = -0.168`, `d = 0.144 < 0.19`, even though scaled 3D shaft clearance was `0.167` and `organicShaftClear` already passed!) — reducing Balanced to **`1/4` `[0,0,3,0]`** across Brute, Wisp, and Swift!
     - **Lancer Spear (`FOL(1)` at `[+0.35, -0.20]`):** its asymmetric grip sits inward toward Kael (`[+0.55, 0]`), and the unscaled `0.19` probe rejected both `0` and `±0.18` rad lane-clearing angles — silencing `FOL(1)` to **`0/3`** (`1/4` `[2,0,0,0]`) while mirror twin `FOL(0)` struck reliably!
     - **Lancer Shield (`N_front` / `S_front`):** reduced to **`1/4`** vs Vanguard Shield's `2/4`.

### Smallest Geometrically Honest Fix (Modes B & C)

Scale the follower spear probe in `cueMemberReason` and `organicShaftClear` by actual rendered `followerPercent / 100` (`0.80`) and align lane clearance (`0.125` forward / `0.115` rear butt in `cueMemberReason`; `0.12` / `0.11` in `organicShaftClear`). **Zero gameplay hitboxes, range, targeting, or damage rules were changed**, and rear peers standing directly behind a teammate remain safely blocked (`dShaft3D = 0.007–0.045 < 0.125`).

| Matched Trial (vs Brute, 6 s) | Mode A (C09 Baseline) | Mode B (C10 Fixed) | Vanguard Shield B |
| --- | --- | --- | --- |
| `E_front_1.5` Balanced / Spear / Shield | `1/4 [0,0,3,0]` / `1/4 [2,0,0,0]` / `2/4` | **`3/4 [0,3,3,3]` / `2/4 [2,2,0,0]` / `2/4`** | `2/4` |
| `W_front_1.5` Balanced / Spear / Shield | `1/4 [0,0,3,0]` / `1/4 [2,0,0,0]` / `2/4` | **`3/4 [0,3,3,3]` / `2/4 [2,3,0,0]` / `3/4`** | `3/4` |
| `N_front_1.5` Balanced / Spear / Shield | `1/4 [0,0,0,3]` / `1/4 [0,2,0,0]` / `1/4` | **`3/4 [1,3,0,3]` / `2/4 [0,2,0,2]` / `2/4`** | `2/4` |
| `S_front_1.5` Balanced / Spear / Shield | `1/4 [3,0,0,0]` / `1/4 [0,0,3,0]` / `1/4` | **`2/4 [3,0,3,0]` / `2/4 [2,0,3,0]` / `2/4`** | `2/4` |
| `E_near_1.0` Balanced / Spear / Shield | `1/4 [0,0,3,0]` / `1/4 [2,0,0,0]` / `2/4` | **`3/4 [0,3,3,3]` / `2/4 [2,2,0,0]` / `2/4`** | `2/4` |
| `E_far_2.0` Balanced / Spear / Shield | `1/4 [0,0,3,0]` / `1/4 [2,0,0,0]` / `2/4` | **`3/4 [0,2,3,3]` / `2/4 [3,3,0,0]` / `2/4`** | `2/4` |
| `E_offL` Balanced / Spear / Shield | `1/4 [0,0,3,0]` / `2/4 [2,1,0,0]` / `2/4` | **`3/4 [2,0,3,3]` / `3/4 [2,3,0,2]` / `3/4`** | `4/4` |
| `E_offR` Balanced / Spear / Shield | `2/4 [0,0,3,1]` / `1/4 [2,0,0,0]` / `2/4` | **`4/4 [2,1,3,3]` / `1/4 [2,0,0,0]`\* / `2/4`** | `2/4` |

*\*Note on `E_offR` Spear: when the enemy is offset `+0.5` tiles to the right (`+Z`), Captain Kael at `[+0.55, 0]` physically stands directly between `FOL(1)` (`[+0.35, -0.20]`) and the enemy, so keeping `FOL(1)` blocked avoids thrusting a spear through Kael's torso.*

## 5. Mechanism Verification Results (`c10_verify_report.json` — `157/157 PASS`)

- **Recovery gestures & standby (Section 5):** Deterministic once-per-recovery selection across 3 follower variants (`var0/var1/var2` evenly exercised, e.g., `vars=[3,3,3]` to `[6,5,5]`) and 2 slower, weightier captain variants (`recoveryCaptainStarted = 3–5` per clip). Lancer spear pitch stayed strictly leveled (`minSpearPitch = 1.312 rad ≈ 75.2°` from vertical — never vertical or near 90°). Hands remain attached via existing rig (`equipMiniature` / `equipCommander`).
- **Transitional combat stance (Section 6):** Mode A holds static crouch (`c09_ready = 0.968`); Modes B/C smoothly transition across `anticipate (0.919)` → `strike (0.55)` → `recovery (0.626)` → alert planted `standby (0.448)` → `neutral (0.000)` on move/disengagement.
- **Compact sidestep (Section 7, Mode C):**
  - Chosen vertical lift: **`0.024` tiles** (**72% lower** than C09's `0.085` t jump; peak measured in filmed clips `0.0237` t).
  - Horizontal displacement: `0.16–0.20` t (`maxDisp = 0.1879–0.194` t), duration `0.32 s`, primary left/right directions (`vw_50`: `L=1, R=3, B=0`; perf 50%: `L=4, R=3, B=0`), varied recovery overlap (`0.00–0.08 s`), tether `<= 0.25` t (`30 s` sustained ON/ON `maxTether30 = 0.1936`, `maxLift30 = 0.024`), captains `0` sidesteps.
  - Probability sweep: `0%` → `0/9` accepted; `50%` → `4` accepted, `2` blocked, `5` skipped; `100%` → `6` accepted, `6` blocked, `0` skipped (`12/12` candidates).
  - Mid-sidestep order responsiveness: `routeImmediate = true`, `stepFinishedCleanly = true`, `catchUps = 1`, `readyBlendAfterMove = 0`.
  - Observed natural rear participation (Mode A → B → C 50%):
    - Vanguard Shield vs Wisp: `rear = 2 → 0 → 3` (`activeFol 3 → 2 → 4`)
    - Lancer Balanced vs Brute: `rear = 0 → 3 → 2` (`activeFol 1 → 3 → 3`)
    - Lancer Spear vs Brute: `rear = 0 → 0 → 1` (`activeFol 1 → 2 → 3`)
    - Lancer Shield vs Brute: `rear = 0 → 0 → 5` (`activeFol 2 → 2 → 4`)
    - Lancer Spear vs Swift: `rear = 0 → 0 → 2` (`activeFol 1 → 2 → 3`)
- **Smoothed visual facing (Section 8):**
  - Target switch during recovery: `targetChangedImmediately = true`, `recoveryNotRestarted = true`, turned `2.1035 rad (~120°)` smoothly (`firstStep = 0.0127 rad`, `maxSingleStep = 0.10 rad`, zero 1-frame snap).
  - Target switch mid-strike: `lockedDuringStrike = true`, `maxStrikeDrift = 0` (zero mid-swing redirection).
- **Gameplay parity & stability:** Fresh-process raw action IDs `[1, 4, 7, 9]` and HP traces match C09 identically; `enemyMatHash` identical across A/B/C (`0` physical enemy flinch); `3×` redraw idempotency exact (`sameMat`, `sameYaw`, `sameMain`, `sameFacingCount`); `30 s` ON/ON intact (`dropped = 0`); lethal OFF/OFF clean defeat at `2.717 s` with `0` after-death events.

## 6. Synchronized 1× RTS A/B/C Comparison Videos & Keyframes

- **Vanguard Shield vs Wisp (1× RTS 16.6 + Close 6.2 diagnostic):** [`01_vanguard_wisp_abc_1x_rts.mp4`](01_vanguard_wisp_abc_1x_rts.mp4) (`1280×720`, H.264, `30 fps`, `11.0 s`, `330 frames`, peak C stepLift `0.0237` t)
  - Keyframes: [`vanguard_wisp_abc_rts_keyframe.png`](vanguard_wisp_abc_rts_keyframe.png), [`vanguard_wisp_abc_close_keyframe.png`](vanguard_wisp_abc_close_keyframe.png)
- **Lancer Balanced vs Brute + Lancer Spear vs Brute + Lancer Spear vs Swift (1× RTS 16.6 + Close 6.2 diagnostic):** [`02_lancer_abc_1x_rts.mp4`](02_lancer_abc_1x_rts.mp4) (`1280×720`, H.264, `30 fps`, `17.0 s`, `510 frames`, peak C stepLift `0.0237` t)
  - Keyframes: [`lancer_abc_rts_keyframe.png`](lancer_abc_rts_keyframe.png), [`lancer_spear_abc_close_keyframe.png`](lancer_spear_abc_close_keyframe.png)
- **Browser UI smoke screenshots:** [`browser_desktop_collapsed.png`](browser_desktop_collapsed.png), [`browser_desktop_expanded.png`](browser_desktop_expanded.png), [`browser_portrait_390x844.png`](browser_portrait_390x844.png), [`browser_landscape_844x390.png`](browser_landscape_844x390.png)

## 7. Matched Same-Scene Performance Benchmark (`perf_report.json`)

**Workload:** `Vanguard Balanced vs Brute ON/ON`, `5 reps × 150 active combat frames = 750 frames/mode` after `120` warm-up frames on Node Three.js software host (**not physical mobile/Snapdragon proof**).

| Configuration | CPU Median (ms) | CPU p95 (ms) | Alloc Traffic (KB/f) | Draw Calls | Triangles | Nav Req | Solver / Guard Calls | Recovery / Standby / Step Acc |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| *C09 Legacy Footwork Comparator (C09 Mode A)* | `0.971` | `1.849` | `128.96` | `26.1` | `13,061` | `20` | `633` fs / `4,200` pb / `2,100` cl | n/a |
| **C10 Mode A** — C09 baseline (planted) | `0.815` | `1.264` | `102.51` | `26.1` | `13,061` | `20` | **`0`** | `0 / 0 / 0` |
| **C10 Mode B** — Recovery guard | `0.862` (`-11.2%` vs legacy) | `1.398` (`-24.4%`) | `106.46` (`-17.4%`) | `26.1` | `13,061` | `20` | **`0`** | `12 / 11 / 0` |
| **C10 Mode C** — Recovery + sidestep (50%) | **`0.835`** (`-14.0%` vs legacy) | **`1.377`** (`-25.5%`) | **`105.79`** (`-18.0%`) | `26.1` | `13,061` | `20` | **`0`** | `15 / 14 / 7` |
| **C10 Mode C** — Recovery + sidestep (100%) | `0.885` (`-8.9%` vs legacy) | `1.371` (`-25.9%`) | `105.33` (`-18.3%`) | `26.1` | `13,061` | `20` | **`0`** | `15 / 14 / 11` |

## 8. Checks Executed Against Committed Stamped Artifact

| Check | Result |
| --- | --- |
| Deterministic clean-archive rebuild (×2) via `tests/miniature/small_duel_c10/rebuild.sh` | **PASS** (byte-identical `3,119,801` B, `dirty:false`) |
| `node tests/miniature/small_duel_c10/verify_c10.mjs` | **PASS (`157/157`)** |
| `node --expose-gc tests/miniature/small_duel_c10/measure_perf_c10.mjs` | **PASS** (0 solver/guard calls, 26.1 draw calls, 13,061 triangles) |
| Untouched C09 preservation (`verify_c09.mjs`) | **PASS (`102/102`)** |
| Scoped production engine sanity (`python3 verify.py --test-name-pattern='archer\|damage\|melee'`) | **PASS (`84/84`)** |
| Offline Chromium smoke (`Desktop 1280×720`, `Portrait 390×844` touch, `Landscape 844×390` touch) | **PASS** (`0` console/page errors, `0` external requests; ANGLE SwiftShader software WebGL + emulated touch) |
| 1× RTS A/B/C comparison videos & `ffprobe` verification | **PASS** (`2` H.264 1280×720 30 fps MP4s + `4` keyframes visually inspected) |

## 9. Unresolved Limitations & Explicitly Deferred Work

- **Physical Snapdragon / mobile hardware profiling (deferred):** All browser checks ran on headless Chromium with ANGLE SwiftShader software WebGL and emulated touch, and performance ran on a Node software host. Real Snapdragon GPU/thermal/frame-pacing and native touch feel remain unmeasured until hardware testing.
- **200-figure stress comparison (deferred):** No compatible 200-active-figure harness exists for Small Duel C10 modes; no tiny-duel numbers are extrapolated to mobile FPS.
- **Extreme right-offset Lancer Spear (`E_offR`, `dz = +0.5`):** `FOL(1)` stays cleanly blocked (`1/4`) because Captain Kael physically occupies the straight line between `FOL(1)` and the far-right enemy; allowing a thrust there would clip Kael's torso.
- **Explicitly excluded (unchanged):** Production integration, default-branch changes, multiplayer authority, enemy AI/flinch/models, ranged/Mira/mounted units, per-model damage, tag/swap solver, new audio/VFX, new joints/physics, or gameplay hitbox changes.

## 10. Owner Review Question

Does **P04-C10** retain C09's improved combat weight and reduced-cost planted architecture while making weapon recovery, transitional guard, smoothed target turns, and compact low-lift (`0.024`-tile) sidesteps feel natural at normal RTS zoom — and does the proven scaled-spear-probe root cause and fix resolve the Lancer front-target attack issue to your satisfaction?

Stopping here for owner review.
