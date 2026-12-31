# P-VIS-03 / P05-ARCHER — Archer Animation Adaptation Evidence Receipt

**Status:** Pending owner review. Isolated experimental branch only (`experiment/p-vis-03-p05-archer`). No production integration, no `main` edits, no owner acceptance claimed.

---

## 1. Direct Playable Artifact & Pinned Comparison Links

- **Standalone Solo HTML (immutable raw download):**
  https://raw.githubusercontent.com/dorgesilas/Veilwards/6abaab426e05b3d3e82a602c020394afc3692d0d/artifacts/P-VIS-03-P05/Veilwards_P-VIS-03-P05_Archer_Solo.html
- **Standalone Solo HTML (GitHub blob):**
  https://github.com/dorgesilas/Veilwards/blob/6abaab426e05b3d3e82a602c020394afc3692d0d/artifacts/P-VIS-03-P05/Veilwards_P-VIS-03-P05_Archer_Solo.html
- **Synchronized 1× Normal-Speed RTS A/B/C Videos (branch-local paths; see Evidence Commit):**
  - `evidence/P-VIS-03-P05/01_archer_regiment_abc_1x_rts.mp4` (`1280×720`, `30 fps`, `16.0 s`, `480` frames, `1,120,343` bytes) — `Regiment (5) vs Brute` (RTS 1× + Close `5.4` bow/hand diagnostic) and `Regiment (5) vs Skirmish (2 Targets)` (RTS 1×)
  - `evidence/P-VIS-03-P05/02_wren_and_dual_abc_1x_rts.mp4` (`1280×720`, `30 fps`, `15.0 s`, `450` frames, `1,079,428` bytes) — `Wren (Cap+4) vs Wisp` (RTS 1× + Close `5.4` diagnostic, Captain Wren planted) and `Dual-Half (10) Archers vs Brute` (RTS 1×)
- **Diagnostic Keyframes & Offline Viewport Captures:**
  - `evidence/P-VIS-03-P05/keyframe_01_regiment_rts_abc.png`
  - `evidence/P-VIS-03-P05/keyframe_01_regiment_close_abc.png`
  - `evidence/P-VIS-03-P05/keyframe_02_wren_rts_abc.png`
  - `evidence/P-VIS-03-P05/keyframe_02_wren_close_abc.png`
  - `evidence/P-VIS-03-P05/browser_desktop_collapsed.png`
  - `evidence/P-VIS-03-P05/browser_desktop_expanded.png`
  - `evidence/P-VIS-03-P05/browser_portrait_390x844.png`
  - `evidence/P-VIS-03-P05/browser_landscape_844x390.png`

---

## 2. Exact Source, Artifact & Baseline Provenance

| Item | Value |
| --- | --- |
| Assignment scroll | `scrolls/P-VIS-03/P05-ARCHER/README.md` @ `7e7b32ad9e76d599569bea8ac10bb9b2f578b648` |
| Pinned C10 baseline (preserved untouched) | Branch `experiment/p-vis-03-p04-c10` @ `4b06a101898b33c15dc1814e2141f3f796eebc6e` (C10 artifact SHA-256 `9b0d89f1e8b31b23717b6e5ba92a77ce319c98809479dca6b7121ac3b457adb8`) |
| Experimental branch | `experiment/p-vis-03-p05-archer` |
| Implementation commit (Commit 1) | `7e1c491fd2a5e65b41f8e73041668831fe9bb833` (tree `150a1edde211486e5f154455bbbcba7bb492a597`) |
| Playable delivery commit (Commit 2) | `6abaab426e05b3d3e82a602c020394afc3692d0d` (tree `4249a9d69676464ab9dd8a3ae2c1ac663dbb48d7`) |
| Delivered playable file | `artifacts/P-VIS-03-P05/Veilwards_P-VIS-03-P05_Archer_Solo.html` |
| Delivered file size | `3,156,340` bytes |
| Delivered SHA-256 | `6b3de7cd6a5dac5027f6e1cc2d2613cee17ddecbb381b42a278562a296af77ca` |
| Embedded `BENCHMARK_BUILD` stamp | `{"commit":"7e1c491fd2a5e65b41f8e73041668831fe9bb833","dirty":false,"buildId":"P-VIS-03-P05-ARCHER","runtimeTree":null}` |
| Independent clean-archive rebuilds (×2) | `tests/miniature/small_duel_p05/rebuild.sh` into `/tmp/p05_b1` and `/tmp/p05_b2` from `7e1c491fd2a5e65b41f8e73041668831fe9bb833`: **exact byte-for-byte match** (`3,156,340` B, SHA-256 `6b3de7cd6a5dac5027f6e1cc2d2613cee17ddecbb381b42a278562a296af77ca`) |

### Source-to-Artifact Mapping (Isolated P05 Surface Only)

- `src/experiments/miniature/small_duel_p05/p05_archer_controls.part` — 6-phase Archer visual sequencer (`neutral`, `standby`, `anticipation`, `draw`, `release`, `recovery`), `27.5°` (`0.48 rad`) elevated aiming pose (`p05EquipFollowerBow` & `p05EquipCaptainLongbow` with zero new skeleton joints), slight forward-ready lean (`0.085–0.095 rad`), compact rear-hand pull (`max 0.72`), deliberate lowering recovery + hand relaxation, Mode B/C planted legacy-footwork bypass, smooth critically-damped visual facing with committed-shot yaw lock, and Mode C optional `25%` compact one-joint follower sidestep (`0.16–0.20` t, `0.34 s`, strictly `0` vertical body lift, captains planted).
- `src/experiments/miniature/small_duel_p05/p05_archer_ui.part` & `p05_archer_ui.css` — Collapsible A/B/C comparison panel (default `Mode C`, `25%` step chance, `Regiment (5) / Dual-Half (10) / Wren · Cap+4`, active enemies `Brute / Wisp / Swift / Skirmish`, `Inv: A+E ON`, `HP: On`), clean deterministic replay preserving camera, and `window.__P05_ARCHER__` / `window.__SMALL_DUEL__` harness API.
- `tools/build_small_duel_p05.py` — Isolated standalone Solo HTML builder wrapping the pinned C10 chain without modifying `src/engine/`, `build.py`, or any C07–C10 builder/source/artifact.
- `tests/miniature/small_duel_p05/{rebuild.sh, verify_p05.mjs, measure_perf_p05.mjs, browser_verify_and_film_p05.py}` — Isolated clean-archive rebuild, deterministic verification, matched software benchmark, and offline browser/video harness.

---

## 3. Comparative Modes Implemented

- **A — Existing archer:** Current accepted Archer presentation, unchanged (permanently raised `0°` horizontal bow between shots, legacy `combatFootwork`, unsmoothed facing, no sidestep).
- **B — Archer preparation:** Planted bypass (`0` `footSpace` / `bowFooting` calls) + diagonally lowered standby (`raise ~0.12`, gradual hand-to-string prep, `pull = 0`), staggered early anticipation lifting bow to `27.5°` (`0.48 rad`) elevated visual aim + slight forward-ready lean (`0.085 rad`, not melee crouch), compact draw (`max 0.72`) synced 1:1 to `b.pending`, exact release synced 1:1 to `b.emit` / `launchStreak`, deliberate lowering recovery (`0.50–0.62 s`, cleanly abbreviated if next shot is imminent), and smooth visual target rotation; no sidestep.
- **C — Preparation + sidestep (Default):** Identical to Mode B plus optional `25%` default (`0% / 25% / 100%` selectable) compact one-joint follower sidestep (`0.16–0.20` t lateral left/right, `0.34 s` duration, single-candidate spacing/tether check `<= 0.25` t, **zero vertical body hop**, subtle ankle-skim under robe + protective bow carry; captains such as Wren never sidestep).

---

## 4. Verification Results (Run Directly on Delivered Stamped Artifact)

### 4.1 Deterministic Verification (`tests/miniature/small_duel_p05/verify_p05.mjs` → `p05_verify_report.json`) — **PASS**

- **Authority & Projectile Parity (A vs B vs C across all 6 pairings):**
  - `regiment5` vs `brute` (`4` shots, `15` flights), `regiment10` vs `brute` (`7` shots, `26` flights), `wren` vs `wisp` (`4` shots, `15` flights), `regiment5` vs `skirmish` (`4` shots, `15` flights), `regiment5` vs `swift` (`4` shots, `15` flights), and lethal `OFF/OFF` `regiment5` vs `brute` (`4` shots, `14` flights): **100% exact match** on squads, enemies, HP, positions, shot timestamps, projectile flight counts, flight target coordinates, and `navRequests`.
  - Legacy `footSpace` calls: Mode A = `279–673` calls per 8 s scenario vs Modes B & C = **`0` calls** (`bowFooting` = `0`).
- **6 Animation Phases, Elevation & Desynchronization (`Regiment (5) vs Brute`):**
  - All 6 phases exercised: `neutral`, `standby`, `anticipation`, `draw`, `release`, `recovery`.
  - Peak visual aiming elevation: **`0.48 rad` (`27.5°`)** — centered in approved `25–30°` band.
  - Standby lowered bow rest: `minStandbyRaise = 0.0966`, `maxStandbyPull = 0`, gradual drawing-hand preparation span `0.5902`.
  - Compact draw peak: `0.72` (<= `0.75`); slight forward-ready lean: `0.095 rad` max (`~5.4°`, no melee crouch).
  - Deliberate recovery: `releases = 20 === streaks = 20 === recoveries = 20`, drawing hand relaxes to `minRecoveryHandNear = 0.1337`.
  - Regiment desynchronization: `181` desynced frames (staggered per-archer timing, no lockstep).
- **Compact One-Joint Sidestep Sweep (`30 s` / `900` frames ON/ON, Mode C):**
  - `0%`: `0 / 70` accepted, `maxTether = 0`, `maxBodyLift = 0`.
  - `25%` (default): `13 / 70` accepted (`57` skipped by chance, `0` blocked; `7` left, `6` right), `maxDisp = 0.1929` t, `maxTether = 0.2147 <= 0.25` t, **`maxBodyLift = 0`**, one-joint boot `maxBootSide = 0.026` t / `maxBootLift = 0.008` t, protective carry `0.9995`.
  - `100%` (stress): `40 / 70` accepted (`30` blocked by single-candidate spacing/tether check; `20` left, `20` right), `maxDisp = 0.1989` t, `maxTether = 0.2354 <= 0.25` t, **`maxBodyLift = 0`**.
  - **Captain Wren planting (`wren`, Mode C `100%`):** **`0` captain sidesteps**, `12` follower sidesteps accepted, `maxTether = 0.1993` t, **`maxBodyLift = 0`**.
- **Smooth Facing, Target Switching & Interruption (`skirmish`):**
  - Immediate authoritative target switch during recovery (`s.tacticalOrder.targetId` updated on same tick, recovery NOT restarted).
  - Smooth eased visual rotation (`firstTickYawDeltaRad = 0.0656`, `totalYawTurnRad = 0.5156`, zero 1-frame snap), `15` committed-shot facing locks.
  - Mid-action / mid-step Move order routes immediately (`routeImmediate = true`).
- **3× Redraw Idempotency:** Exact bit-stable pose/facing across 3 consecutive `render()` calls at identical simulation time (`pass: true`).
- **Lethal OFF/OFF (`regiment5` vs `wisp`):** Terminated at `2.5 s`, `0` post-death shot orders, `0` post-death sidesteps, `0` post-volley releases, all surviving archers settled cleanly to `neutral`.

### 4.2 Baseline Preservation & Scoped Engine Sanity

- **Untouched C10 verification (`tests/miniature/small_duel_c10/verify_c10.mjs` against committed C10 & C09 artifacts):** **PASS** (zero edits to C07–C10).
- **Scoped engine regression (`python3 verify.py --test-name-pattern='archer|damage|melee'`):** **84/84 PASS**.

### 4.3 Offline Browser Smoke (`tests/miniature/small_duel_p05/browser_verify_and_film_p05.py` → `browser_report.json`) — **PASS**

- Environment: Headless Chromium (Playwright), `offline=True`, ANGLE SwiftShader Vulkan software WebGL (`touch`/`is_mobile` emulated — **not** physical phone hardware).
- **Desktop `1280×720`:** `0` console/page errors, `0` external network requests, default collapsed bar `C · Preparation + sidestep (25%)`, verified A/B/C switching, `Step %` visibility/selection, and `Replay` preserving settings.
- **Phone Portrait `390×844` (emulated touch):** `0` errors, `0` network requests, bar (`374×108`) & drawer (`374×460`) fit strictly inside viewport, tap switching verified.
- **Phone Landscape `844×390` (emulated touch):** `0` errors, `0` network requests, bar (`810×70`) & drawer (`640×250`) fit strictly inside viewport, tap switching verified.

---

## 5. Matched Software Performance Comparison (`perf_report.json`)

**Workload:** `Regiment (5) Archers Balanced vs Brute ON/ON`, `5` reps × `150` active frames = `750` frames/mode after `120` warm-up frames.
**Host caveat:** Measured on Node Three.js software host (`--expose-gc`). This verifies relative CPU, allocation traffic, draw-call, triangle, and solver-call deltas between A/B/C, **not** physical Snapdragon / mobile GPU frame times.

| Mode | CPU Median | CPU p95 | Alloc Traffic / Frame | Mean Draw Calls | Mean Triangles | Nav Reqs | `footSpace` Calls | `bowFooting` Calls | Active Step Frames |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **A — Existing archer** | `0.768 ms` | `1.473 ms` | `113.78 KB` | `22.4` | `12,129` | `10` | `1,530` | `0` | `440` |
| **B — Archer preparation** | `0.716 ms` (`-6.8%`) | `1.260 ms` (`-14.5%`) | `97.18 KB` (`-14.6%`) | `22.4` (`+0`) | `12,129` (`+0`) | `10` (`+0`) | **`0` (`-100%`)** | `0` | `0` |
| **C — Prep + sidestep (25%)** | `0.713 ms` (`-7.2%`) | `1.277 ms` (`-13.3%`) | `100.25 KB` (`-11.9%`) | `22.4` (`+0`) | `12,129` (`+0`) | `10` (`+0`) | **`0` (`-100%`)** | `0` | `95` |
| **C — Prep + sidestep (100%)** | `0.732 ms` (`-4.7%`) | `1.345 ms` (`-8.7%`) | `97.95 KB` (`-13.9%`) | `22.4` (`+0`) | `12,129` (`+0`) | `10` (`+0`) | **`0` (`-100%`)** | `0` | `190` |

Both Modes B and C improve median CPU, p95 CPU, and per-frame allocation traffic over Mode A while eliminating 100% of legacy `footSpace` calls (`1,530 -> 0`) with zero additional draw calls, triangles, skeleton joints, or nav requests.

---

## 6. Known Limitations & Deferred Work

- **No physical mobile hardware measurement:** Browser smoke and filming ran on headless Chromium with ANGLE SwiftShader software WebGL and emulated touch; physical Snapdragon / mobile GPU profiling remains deferred.
- **Scale envelope:** Verified at `Regiment (5)`, `Wren (Cap+4)`, and `Dual-Half (10)` Archer scale; `100–200`-unit full-battle regiment scale performance and readability remain outside P05 scope.
- **Visual-only projectile origin nuance:** In Modes B and C, the visual streak origin tracks the elevated `27.5°` bow grip (`+0.028` t vertical visual offset), while authoritative shot timing, count, target coordinates, damage, range, and cadence remain strictly identical to Mode A.
- **Isolated prototype only:** Not integrated into production `src/engine/` or default branch `main`.

---

## 7. Owner Review Question

Does **Mode C (Archer preparation + 25% compact one-joint follower sidestep)** — specifically the lowered standby rest, `27.5°` elevated visual aiming anticipation, compact rear-hand draw, deliberate lowering recovery, slight forward-ready lean, smooth facing, and zero-hop lateral sidestep with Captain Wren planted — read cleanly at normal RTS zoom for Archer regiments, or would you prefer adjusting the elevation angle, standby/recovery cadence, or sidestep probability/distance before any future integration decision?
