# P-VIS-03 / P04-C09 — Verification & Comparison Evidence Receipt

**Status:** Delivered for owner visual review on isolated branch `experiment/p-vis-03-p04-c09`. **No production integration, default-branch changes, or acceptance/freeze have been performed.**

## 1. Direct Playable Links (Pinned to Exact Delivery Commit)

- **Direct immutable raw HTML download (offline playable):**
  `https://raw.githubusercontent.com/dorgesilas/Veilwards/ddeedc7b0f4dda4e7c043fbffe82bf2c11f69a83/artifacts/P-VIS-03-P04-C09/Veilwards_P-VIS-03-P04-C09_Small_Duel_Solo.html`
- **GitHub blob fallback:**
  `https://github.com/dorgesilas/Veilwards/blob/ddeedc7b0f4dda4e7c043fbffe82bf2c11f69a83/artifacts/P-VIS-03-P04-C09/Veilwards_P-VIS-03-P04-C09_Small_Duel_Solo.html`
- **Delivered artifact path:** `artifacts/P-VIS-03-P04-C09/Veilwards_P-VIS-03-P04-C09_Small_Duel_Solo.html`

## 2. Provenance & Deterministic Clean-Archive Rebuild Identities

| Identity | Value |
| --- | --- |
| Pinned C08 source baseline (Commit 1) | `8294104c7012252b0926c4ff48ad11c37668be2e` (tree `06eba3c9d1b0b0464957b356731f1893f4af5c73`) |
| Pinned C08 delivered playable baseline (Commit 2, branch base) | `7065724e2aeaa9f089588e4ad1e66d329b1be301` (tree `7bf488929f41ea06b789b7f3b38cb6fcf3730bb1`) |
| C08 preflight clean-archive rebuild match | **Exact byte match** (`3,099,043` B, SHA-256 `108e7fc42ba6946c5d54b0f779ca73232c49623484dfdf03e986881ae86ac91a`) |
| **C09 Commit 1 (executable source + builder + tests)** | `7d65a71e212be6b96412802df9ab980290b542bf` (tree `6bedc5a032961e646646887c1f449603eaf9de40`) |
| **C09 Commit 2 (delivered stamped Solo HTML)** | `ddeedc7b0f4dda4e7c043fbffe82bf2c11f69a83` (tree `af04edfdd9530e021450d8d0cb7795cad5906c0f`) |
| Clean-archive build command | `bash tests/miniature/small_duel_c09/rebuild.sh <out_dir> 7d65a71e212be6b96412802df9ab980290b542bf` (invokes `python3 -B tools/build_small_duel_c09.py dist/three` inside a clean `git archive` export) |
| Two independent clean-archive rebuilds | **Byte-for-byte identical** (`cmp -s` exit 0) |
| Delivered file size | `3,103,373` bytes |
| Delivered SHA-256 | `89fe8179f6a4cf3f3c4375eecfc1dddc1158488bf86d0a9260765b83b68564d3` |
| Embedded `BENCHMARK_BUILD` stamp | `{"commit": "7d65a71e212be6b96412802df9ab980290b542bf", "dirty": false, "buildId": "P-VIS-03-P04-C09", "runtimeTree": null}` |
| Dependency setup | Bundled local `dist/three/three.module.min.js` (zero external network fetches at build or runtime); `ffmpeg`, `playwright`, `PIL`, and `/usr/bin/google-chrome` used only for offline verification/filming |
| Scope isolation | Zero modifications to `src/engine/`, `build.py`, `tools/build_dueling.py`, `tools/build_small_duel*.py` (other than `c09`), `src/experiments/miniature/small_duel*` (other than `c09`), `artifacts/P-VIS-03-P04-C07-A02/`, or `artifacts/P-VIS-03-P04-C08/` |

### Source-to-Artifact Mapping

- `src/experiments/miniature/small_duel_c09/c09_controls.part` — Mode A/B/C state (`C` default), shared footprint strike aim, zero physical enemy flinching, single contact-timed aggregate hit cue, ready stance blend, relaxed viewer-local clearance helpers, deterministic post-strike follower micro-hop (0%/50%/100%, tether ≤ 0.25 t, normal airborne completion + accelerated catch-up), and inspection API (`window.__c09`, `window.__c08` alias).
- `src/experiments/miniature/small_duel_c09/c09_ui.part` + `c09_ui.css` — Collapsible top bar + drawer with clear mode switcher (`A · Current footwork`, `B · Ready stance`, `C · Ready stance + hops`), Mode C `HOP %` (`0%`, `50% (default)`, `100%`), default protection `ON/ON`, `HP: On`, mode switch preserving matchup/seed/protection/camera.
- `tools/build_small_duel_c09.py` — Cleanly chains from `tools/build_small_duel_c08.py` and installs exact surgical C09 patches and `P-VIS-03-P04-C09` build stamp.
- `tests/miniature/small_duel_c09/{rebuild.sh,verify_c09.mjs,measure_perf_c09.mjs,browser_verify_and_film_c09.py}` — Deterministic clean-archive rebuild, 102-check verification suite, matched A/B/C perf benchmark, offline Chromium smoke & 1× RTS comparison filming.

## 3. Modes A / B / C & Clearance / Weapon-Guard Split

All three modes share **Spread ON** (C08 staggered attack rhythm), **physical enemy flinching OFF** (exact identical enemy matrix hashes across A/B/C), **single contact-timed aggregate hit cue** (no early/duplicate hit effects), and **distributed visible-footprint strike aim**.

| Rule / System | Mode A — Current footwork | Mode B — Ready stance | Mode C — Ready stance + hops (Default) |
| --- | --- | --- | --- |
| Cinematic footwork (`combatFootwork`, `footSpace`, `walkLinks`, chains) | Retained (`footSpaceCalls = 633`, `activeStepFrames = 412`) | **Bypassed (`0` calls)** via C08 planted bypass | **Bypassed (`0` calls)** via C08 planted bypass |
| Idle sword corridor (`protectBlade`) | Retained (`4,200` calls / perf run) | **Bypassed (`0` calls)** | **Bypassed (`0` calls)** |
| Resting spear vertical-shaft guard (`preparedShaftOpen` / `settleShaft`) | Retained (`2,400` bypassed in Lancer run) | **Bypassed (`0` calls)** | **Bypassed (`0` calls)** |
| Idle captain corridor (`captainLane`) | Retained (`2,100` calls / perf run) | **Bypassed (`0` calls)** | **Bypassed (`0` calls)** |
| Viewer-local peer body spacing (`separateMarch`, `clearPost`, `cueMemberReason` peer check, `occupationGoal` claim radius) | Original (`0.28`, `0.32/0.28`, `0.28`, `0.25`) | **~23% softer** (`0.215`, `0.245/0.215`, `0.215`, `0.195`) | **~23% softer** (`0.215`, `0.245/0.215`, `0.215`, `0.195`) |
| Active strike / enemy / terrain guards (`cueMemberReason` eligibility, `organicShaftClear` at Lancer strike commit, `fluidBlades` during active swing, `occupationOpen`, `occupationGroundOpen`) | Retained | **Retained** | **Retained** |
| Battle-ready combat posture (crouch drop, forward torso lean, guard shield/weapon angle, lowered Lancer ready shaft) | OFF (`A_drop = 0.0000`) | **ON** (mean follower drop `-0.0384`, pitch `+0.2011` rad) | **ON** (mean follower drop `-0.0384`, pitch `+0.2011` rad) |
| Post-strike follower micro-hop | OFF | OFF | **ON** (default 50%; UI/API 0%/50%/100%; captains never hop; `0.18–0.22` t horiz, `0.085` t lift, `0.30 s` dur, tether `<= 0.25` t) |

## 4. Visual Comparison Evidence (1× Normal-Speed RTS + Close Diagnostics)

- **Vanguard Shield vs Wisp (1× RTS 16.6 + close diagnostic):** [`01_vanguard_wisp_abc_1x_rts.mp4`](01_vanguard_wisp_abc_1x_rts.mp4) (`1280×720`, H.264, `30 fps`, `11.0 s`, `330 frames`, peak C hop lift `0.0829` t)
  - RTS keyframe: [`vanguard_wisp_abc_rts_keyframe.png`](vanguard_wisp_abc_rts_keyframe.png)
  - Close diagnostic keyframe: [`vanguard_wisp_abc_close_keyframe.png`](vanguard_wisp_abc_close_keyframe.png)
- **Lancer Shield vs Brute + Lancer Spear vs Brute + Lancer Spear vs Swift (1× RTS 16.6 + close diagnostic):** [`02_lancer_abc_1x_rts.mp4`](02_lancer_abc_1x_rts.mp4) (`1280×720`, H.264, `30 fps`, `16.0 s`, `480 frames`, peak C hop lift `0.0829` t)
  - RTS keyframe: [`lancer_brute_abc_rts_keyframe.png`](lancer_brute_abc_rts_keyframe.png)
  - Close diagnostic keyframe: [`lancer_brute_abc_close_keyframe.png`](lancer_brute_abc_close_keyframe.png)
- **Browser UI smoke screenshots:** [`browser_desktop_collapsed.png`](browser_desktop_collapsed.png), [`browser_desktop_expanded.png`](browser_desktop_expanded.png), [`browser_portrait_390x844.png`](browser_portrait_390x844.png), [`browser_landscape_844x390.png`](browser_landscape_844x390.png)

### Visual Observations

- **Stance readability (A vs B/C):** In Mode A, idle Vanguard swords stand upright and rear Lancer spears point straight up at the sky under `settleShaft`/`preparedShaftOpen`. In Modes B and C, the crouched torso lean, forward-presented shields/blades, and leveled Lancer spears produce an immediately readable combat silhouette even at RTS `span 16.6`, and very clearly in the close diagnostic (`Lancer Spear vs Brute` forms a cohesive leveled-spear line instead of vertical upright spears).
- **Footprint strike aim (shared A/B/C):** Strikes lock onto nearest/distributed contact points across the visible enemy footprint instead of funneling into one center pixel, with `aimDriftDuringStrike = 0` across all checks:
  - Multi-model **Wisp (2)**: `12` observed contact samples spanning `Δx = 0.077` t, `Δz = 0.746` t (hitting both upper and lower Wisp models across `z ∈ [6.649, 7.395]`).
  - Single-model **Brute (1)**: `13` observed contact samples spanning `Δx = 0.670` t, `Δz = 0.422` t (hitting across the Brute's left/center/right front body edge across `z ∈ [6.789, 7.211]`).
- **Mode C micro-hops & natural rear participation:** Hops stay visibly compact (`<= 0.214` t displacement, `0.085` t arc lift, `0.30 s` duration, `<= 0.2474` t max tether offset over 30 s — never dashes or drift). Honest participation counts across settled ON/ON engagements (`c09_verify_report.json`):

| Matchup (ON/ON) | Mode A (`front / rear`) | Mode B (`front / rear`) | Mode C 50% (`front / rear`, `hopAcc / hopBlk`) | Natural Rear Benefit Observed? |
| --- | --- | --- | --- | --- |
| Vanguard Shield vs Wisp (2) | `7 / 0` | `8 / 0` | **`8 / 4`** (`6 / 0`) | **Yes** — lateral micro-hops opened front gaps allowing rear followers to step in naturally |
| Lancer Shield vs Brute (1) | `8 / 0` | `6 / 0` | **`8 / 3`** (`4 / 2`) | **Yes** — lateral hops created openings for rear Lancers in Shield formation |
| Lancer Spear vs Brute (1) | `4 / 0` | `4 / 0` | `4 / 0` (`1 / 0`) | **No** — narrow Spear wedge keeps rear Lancers behind the tapered front |
| Lancer Spear vs Swift (3) | `5 / 0` | `3 / 0` | `3 / 0` (`1 / 0`) | **No** — narrow Spear wedge did not produce rear participation |

### Mode C Hop Chance Sweep & 30 s / Mid-Hop Order Telemetry (`c09_verify_report.json`)

- **Hop chance 0% (`vw_0`):** `hopRolls = 11`, `hopSkippedChance = 11`, `hopCandidates = 0`, `hopAccepted = 0`.
- **Hop chance 50% (`vw_50`):** `hopRolls = 14`, `hopSkippedChance = 5`, `hopCandidates = 9`, `hopAccepted = 8`, `hopBlocked = 1`, directions `L=3 / R=4 / B=1`, `maxTether = 0.2136` t, `maxDisp = 0.2136` t, `maxLift = 0.085` t.
- **Hop chance 100% (`vw_100`):** `hopRolls = 13`, `hopSkippedChance = 0`, `hopCandidates = 13` (exact 1:1 per completed follower strike), `hopAccepted = 10`, `hopBlocked = 3`, directions `L=4 / R=4 / B=2`, `maxTether = 0.2079` t.
- **30 s sustained ON/ON (`Vanguard Shield vs Wisp`, Mode C 50%):** `time = 30.0 s`, `allyHpIntact = true`, `enemyHpIntact = true`, `allyActions = 15`, `enemyHits = 24`, `mainContacts = 15`, `dropped = 0`, `hopRolls = 47`, `hopAccepted = 13`, `hopBlocked = 12`, `maxTether30 = 0.2474 <= 0.25` t (zero accumulated drift).
- **Mid-hop move order (`c09_mid_hop_order_responsiveness_and_catchup`):** Authoritative `s.route` started immediately (`routeImmediate = true`), airborne follower completed its normal-duration hop (`hopRemainedAirborneNextTick = true`, `hopFinishDelay = 0.25 s`) without speeding up or holding the squad, then engaged bounded accelerated catch-up (`catchUps = 1`) and released ready stance blend to `0`.

## 5. Matched Same-Scene Performance Benchmark (`perf_report.json`)

**Workload:** `Vanguard Balanced vs Brute ON/ON`, `5 reps × 150 active combat frames = 750 frames/mode` after `120` warm-up frames, identical seed/script on Node Three.js software host (**not physical mobile GPU/Snapdragon proof**).

| Configuration | CPU Median (ms) | CPU p95 (ms) | Alloc Traffic (KB/frame) | Draw Calls | Triangles | Nav Req | `footSpace` | Active Step Frames | `protectBlade` | `captainLane` | Hop Cand / Acc |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| **C09 Mode A** — Current footwork | `0.971` | `1.849` | `128.96` | `26.1` | `13,061` | `20` | `633` | `412` | `4,200` | `2,100` | `0 / 0` |
| **C09 Mode B** — Ready stance | **`0.782`** (`-19.5%`) | **`1.264`** (`-31.6%`) | **`101.98`** (`-20.9%`) | `26.1` | `13,061` | `20` | **`0`** | **`0`** | **`0`** | **`0`** | `0 / 0` |
| **C09 Mode C** — Ready + hops (50%) | **`0.827`** (`-14.8%`) | **`1.513`** (`-18.2%`) | **`102.56`** (`-20.5%`) | `26.1` | `13,061` | `20` | **`0`** | **`0`** | **`0`** | **`0`** | `6 / 2` |
| **C09 Mode C** — Ready + hops (100%) | **`0.818`** (`-15.8%`) | **`1.323`** (`-28.4%`) | **`101.83`** (`-21.0%`) | `26.1` | `13,061` | `20` | **`0`** | **`0`** | **`0`** | **`0`** | `10 / 3` |
| *C08 Comparator (prior run, `1abc6431`)* — Reference (`OFF/OFF/ON`) | `0.856` | `1.386` | `123.95` | `26.1` | `13,062` | `20` | `1,160` | `505` | n/a | n/a | n/a |
| *C08 Comparator (prior run, `1abc6431`)* — Spread+Contact (`ON/ON/ON`) | `0.945` | `1.629` | `120.90` | `26.1` | `13,061` | `20` | `732` | `408` | n/a | n/a | n/a |
| *C08 Comparator (prior run, `1abc6431`)* — Target (`ON/ON/OFF`) | `0.774` | `1.220` | `108.28` | `26.1` | `13,061` | `20` | `0` | `0` | n/a | n/a | n/a |

**Key finding:** Both **Mode B** and **Mode C** remove real computational work relative to Mode A — eliminating `633` `footSpace` calls, `412` active step frames, `4,200` `protectBlade` calls, and `2,100` `captainLane` calls — reducing median frame CPU by **14.8%–19.5%**, p95 CPU by **18.2%–31.6%**, and per-frame allocation traffic by **20.5%–21.0%** (even below C08 Target's `108.28 KB/frame`), with identical draw calls, triangles, and navigation requests.

## 6. Checks Run Against the Committed Stamped Artifact

| Check | Command | Result |
| --- | --- | --- |
| Deterministic clean-archive rebuild (×2) | `tests/miniature/small_duel_c09/rebuild.sh /tmp/c09_b{1,2} 7d65a71e...` + `cmp -s` | **PASS** (byte-identical `3,103,373` B, `dirty:false`) |
| C09 full parity, mechanism, aim, stance & hop verification | `node tests/miniature/small_duel_c09/verify_c09.mjs artifacts/P-VIS-03-P04-C09/... artifacts/P-VIS-03-P04-C08/... evidence/P-VIS-03-P04-C09/c09_verify_report.json` | **PASS (`102/102`)** |
| Matched A/B/C performance benchmark | `node --expose-gc tests/miniature/small_duel_c09/measure_perf_c09.mjs artifacts/P-VIS-03-P04-C09/... evidence/P-VIS-03-P04-C09/perf_report.json` | **PASS** (Mode B/C `-14.8%` to `-19.5%` median CPU, `-20.5%` to `-21.0%` alloc traffic vs A) |
| Untouched C08 artifact preservation | `node tests/miniature/small_duel_c08/verify_c08_matrix_and_causal.mjs artifacts/P-VIS-03-P04-C08/... artifacts/P-VIS-03-P04-C07-A02/...` | **PASS (`83/83`)** |
| Scoped production engine sanity | `python3 verify.py --test-name-pattern='archer\|damage\|melee'` | **PASS (`84/84`)** |
| Offline Chromium smoke (`Desktop 1280×720`, `Portrait 390×844` touch, `Landscape 844×390` touch) | `python3 tests/miniature/small_duel_c09/browser_verify_and_film_c09.py ... viewports` | **PASS** (`0` console/page errors, `0` external requests, bar & drawer fit in all 3 viewports; ANGLE SwiftShader software WebGL + emulated touch) |
| 1× RTS A/B/C comparison video capture & `ffprobe` | `python3 tests/miniature/small_duel_c09/browser_verify_and_film_c09.py ... vanguard` & `... lancer` | **PASS** (`2` H.264 1280×720 30 fps MP4s + `4` keyframes verified) |

## 7. Known Limits & Explicitly Deferred Work

- **200-figure stress comparison (deferred):** No existing compatible 200-active-figure harness exercises Small Duel A/B/C modes; per Section 6.4, no new stress harness was invented and no tiny-duel numbers are extrapolated to mobile FPS.
- **Physical mobile / Snapdragon profiling (management-gated, deferred):** Browser smoke ran in headless Chromium with ANGLE SwiftShader software WebGL and emulated touch, and perf ran on a Node Three.js software host. Physical Snapdragon GPU/thermals and native touch responsiveness remain unmeasured until hardware testing.
- **Narrow Spear wedge rear participation:** Natural rear participation improved in **Shield** formations under Mode C (`+4` rear strikes in Vanguard Shield vs Wisp, `+3` in Lancer Shield vs Brute), but remained `0` in narrow **Spear** formations (`Lancer Spear vs Brute` / `Swift`) because no tag/swap solver was added.
- **Explicitly excluded (unchanged):** Tag/swap rotation system, troop-on-troop push, per-model damage, enemy physical flinching/cooldown compromise, death hold, new audio/VFX, gameplay hitbox changes, multiplayer integration, production release, or default-branch changes.

## 8. Owner Review Route & Decision Question

1. Open the standalone offline HTML (starts in **Mode C · Ready stance + hops (50%)**, `Invincible allies: On`, `Invincible enemies: On`, `HP: On`, RTS zoom) or watch [`01_vanguard_wisp_abc_1x_rts.mp4`](01_vanguard_wisp_abc_1x_rts.mp4) and [`02_lancer_abc_1x_rts.mp4`](02_lancer_abc_1x_rts.mp4).
2. Toggle between **A · Current footwork**, **B · Ready stance**, and **C · Ready stance + hops** (`0% / 50% / 100%`) across Vanguard Shield vs Wisp and Lancer Shield/Spear vs Brute/Swift.
3. **Owner acceptance question:** Can **Mode B** or **Mode C** make the fight feel active, grounded, and readable at normal RTS zoom with substantially less cinematic footwork work while retaining Spread ON? Is the distributed footprint strike contact believable, and is the natural rear participation observed in Shield formations under Mode C sufficient?

Stopping here for owner review. No further implementation or integration will proceed until owner direction.
