# P-VIS-03 / P06-HEALER — Mira & Acolytes Animation Evidence Receipt

**Status:** Pending owner review. Isolated experimental branch only (`experiment/p-vis-03-p06-healer`). No production integration, no `main` edits, no owner acceptance claimed.

---

## 1. Direct Playable Artifact & Pinned Comparison Links

- **Standalone A/B Solo HTML (immutable raw download):**
  https://raw.githubusercontent.com/dorgesilas/Veilwards/1072aee7580ef1b9b8e59224b838d65e34f4470b/artifacts/P-VIS-03-P06/Veilwards_P-VIS-03-P06_Healer_Solo.html
- **Standalone A/B Solo HTML (GitHub blob):**
  https://github.com/dorgesilas/Veilwards/blob/1072aee7580ef1b9b8e59224b838d65e34f4470b/artifacts/P-VIS-03-P06/Veilwards_P-VIS-03-P06_Healer_Solo.html
- **Synchronized 1× Normal-Speed RTS A/B Videos (`1280×720`, `30 fps`, H.264 `yuv420p`):**
  - `evidence/P-VIS-03-P06/01_healer_support_ab_1x_rts.mp4` (`10.0 s`, `300` frames, `843,611` B) — Mira + Bran + Wren vs Brute (`Inv: Enemies ON`, real `-25%` wounds, ordinary healing + Focused Mend, RTS 1× + Close `4.6` wand grip/tip/lowering diagnostic).
  - `evidence/P-VIS-03-P06/02_healer_walkcast_and_turn_ab_1x_rts.mp4` (`10.0 s`, `300` frames, `745,296` B) — Multi-patient directional turn (`Bran -> Wren`) + walking cast (`#sdMoveMira` mid-engagement + Focused Mend) + Close `4.6` diagnostic.
- **Diagnostic Keyframes & Offline Viewport Captures:**
  - `evidence/P-VIS-03-P06/keyframe_01_support_rts_ab.png`
  - `evidence/P-VIS-03-P06/keyframe_01_support_close_ab.png`
  - `evidence/P-VIS-03-P06/keyframe_02_motion_rts_ab.png`
  - `evidence/P-VIS-03-P06/keyframe_02_motion_close_ab.png`
  - `evidence/P-VIS-03-P06/browser_desktop_collapsed.png`
  - `evidence/P-VIS-03-P06/browser_desktop_expanded.png`
  - `evidence/P-VIS-03-P06/browser_portrait_390x844.png`
  - `evidence/P-VIS-03-P06/browser_landscape_844x390.png`

---

## 2. Exact Source, Artifact & Baseline Provenance

| Item | Value |
| --- | --- |
| Assignment scroll | `scrolls/P-VIS-03/P06-HEALER/README.md` @ `fdf8888af37910da2f959e00fe28d7c669d655aa` |
| Pinned P05 baseline (preserved untouched) | Branch `experiment/p-vis-03-p05-archer` @ `a9ceeee49da038e98d477220062d45a4f6f6e258` (tree `9942e4b3ebea461c32f30b6062ebbfa278755781`; P05 HTML `3,156,340` B, SHA-256 `6b3de7cd6a5dac5027f6e1cc2d2613cee17ddecbb381b42a278562a296af77ca`, verified exact clean rebuild) |
| Experimental branch | `experiment/p-vis-03-p06-healer` |
| Executable source commit (Commit 1) | `c942b5bd42492150971adfc2aa2441155281506a` (tree `95f299e173fad5ed0c3e9c1dad10c0637e095efd`) |
| Playable delivery commit (Commit 2) | `1072aee7580ef1b9b8e59224b838d65e34f4470b` (tree `2aece61abb57f17ad188d3d2ebb12fef2900b906`) |
| Delivered playable file | `artifacts/P-VIS-03-P06/Veilwards_P-VIS-03-P06_Healer_Solo.html` |
| Delivered file size | `3,189,544` bytes |
| Delivered SHA-256 | `3eff5b608672d5323178729b0682f5db52fe0b359e4057acdc6f98b2dc79146a` |
| Embedded `BENCHMARK_BUILD` stamp | `{"commit":"c942b5bd42492150971adfc2aa2441155281506a","dirty":false,"buildId":"P-VIS-03-P06-HEALER","runtimeTree":null}` |
| Independent clean-archive rebuilds (×2) | `tests/miniature/small_duel_p06/rebuild.sh` into `/tmp/p06_b1` and `/tmp/p06_b2` from `c942b5bd42492150971adfc2aa2441155281506a`: **exact byte-for-byte match** (`3,189,544` B, SHA-256 `3eff5b608672d5323178729b0682f5db52fe0b359e4057acdc6f98b2dc79146a`) |

### Source-to-Artifact Mapping (Isolated P06 Surface Only)

- `src/experiments/miniature/small_duel_p06/p06_healer_controls.part` — 6-phase Healer visual sequencer (`neutral`, `alert`, `anticipate`, `release`, `hold`, `lower`), tip-down neutral & contextual partial alert standby, compact vertical sweep with Mira > acolyte amplitude (`p06EquipMira`), grip-exact rising streak origin, planted weight shift/knee bend with walking-cast compaction (`P06-D04 A` / `P06-D05 B`), smooth pre-release tracking + committed release facing lock (`p06SmoothHealerFacing`, `P06-D07 C`), and Mode B adjustable recipient-relative horizontal streak spacing (`p06LineSpacingScale`).
- `src/experiments/miniature/small_duel_p06/p06_healer_ui.part` & `p06_healer_ui.css` — Collapsible mobile-safe A/B panel (default `Mode B`, `120%` spacing slider `80–150%` hidden/disabled in Mode A), Mira + Bran (C10 Melee C) + Wren (P05 Archer C) vs active Brute/Wisp fixtures, real wound/Focused Mend/Select/Move/Invincibility controls, deterministic replay, and `window.__P06_HEALER__` API.
- `tools/build_small_duel_p06.py` — Isolated standalone Solo HTML builder wrapping `build_small_duel_p05` with zero modifications to `src/engine/`, `build.py`, or any C07–P05 file.
- `tests/miniature/small_duel_p06/{rebuild.sh, verify_p06.mjs, measure_perf_p06.mjs, browser_verify_and_film_p06.py}` — Clean-archive rebuild, deterministic verification, matched software perf benchmark, and offline browser/video harness.

---

## 3. Composed Baseline Audit & Tentative P06 Parameters

Inspection of the composed P05 baseline confirmed all inherited constants: 4 reusable cue slots per figure × 5 figures (`0..3` acolytes, `4` Mira), `.46 s` cue window (`q.end = cue.start + 0.46`), 3 release thresholds at `0.15 / 0.204 / 0.258 s`, rising/falling pool of `2400` lines (`riseTime = 0.21`, `handoff = 0.025`, `fallTime = 0.21`), `visualRange = 0.8 * s.range` (`2.4` t for Mira), and recipient-relative horizontal offsets `dx = 0.056*(k-1) + 0.019*(slot-2)`, `dz = 0.03*(slot-2)`.

**Tentative P06 tuning parameters (candidates for owner review, not frozen values):**
- **Wand pitch (`YXZ`, local `+Y` = orb/tip, `+0.228` at `.27` scale):**
  - Neutral standby: `neutralPitchX = 2.22 rad` (`127.2°` from `+Y` = **`-37.2°` below horizontal**, genuinely pointing down beside the body; tip local `y = 0.0549` Mira / `0.0439` acolyte > ground; butt radial clearance `0.0879` > torso radius `0.056`).
  - Contextual alert standby: `alertPitchX = 1.24 rad` (`+19.0°` above horizontal; partial lift `0.24` Mira / `0.20` acolyte).
  - Active vertical cast peak: `castPitchCaptain = 0.26 rad` (`+75.1°`), `castPitchFollower = 0.38 rad` (`+68.2°`), walking cast compact peak `0.58 rad`, hand excursion `0.62×` while moving.
- **Hold & lowering timing (`P06-D09 B`):** 3rd release at `0.258 s` → brief raised hold to `0.340 s` (`0.082 s` hold) → gradual lowering over `0.380 s` (`0.340..0.460 s` inside the cue window + `0.460..0.720 s` purely cosmetic recovery tail stored outside the cue queue, never extending `q.end`, immediately preemptible by a new cue or movement).
- **Body weight shift (`P06-D04 A` / `P06-D06 B`):** Composed forward lean `0.070 rad` Mira / `0.048 rad` acolyte (zero sideways twist), subtle stationary knee bend `-0.012` / `-0.008` dip and `+0.007` / `+0.004` release rise, attenuated to `0.18×` while walking.
- **Horizontal streak spacing (`P06-D08` / `P06-D10`):** Default Mode B **`120%`** (`1.20×`), viewer slider **`80–150%`** (`100%` directly selectable), Mode A locked at `100%`.

---

## 4. Verification Results (Run Directly on Committed Stamped Artifacts)

### 4.1 Deterministic P06 Verification (`verify_p06.mjs` → `p06_verify_report.json`) — **PASS**

- **Gate 2 — A/B Authority Parity (`support_with_focused_mend`, `multi_two_enemies`, `moving_caster_and_patient`, `lethal_off_off_casualties`, plus spacing sweep `80% / 100% / 120% / 150%`):**
  - 100% exact match on `squads` (HP, soldiers, positions, cooldowns), `enemies`, `combatLedger` events (`actionId`, `source` `healer-basic` & `focused-mend`, `actorId`, `targetId`, `amount`, timestamps), `navRequests`, and `miraStats` (`cues`, `gestures`, `rises`, `falls`, `lineRange`, `cancelled`, `drops`, `peak`, `duplicates`).
  - P05 Archer Mode C (`elev = 0.48`, `25%`) and C10 Melee Mode C preserved identically across both Healer modes A and B.
- **Gate 3 — Cue & Effects Exact Trace & Spacing Ratio:**
  - Verified exact per-`(actorId, actionId, slot, index)` timestamps, order, recipient center `(cx, cz)`, `ty`, and exact **`1.2000×`** (plus `0.80×` / `1.50×`) horizontal recipient-relative offset ratio across all emitted lines (`69`, `75`, `21`, `51` lines across the 4 scenarios).
  - Mid-flight spacing slider change (`120% -> 150%`) and mid-flight patient movement leave already-emitted world line snapshots completely immutable.
  - Range & awareness gates: full-health allies emit `0` cues / `0` lines while exercising `590` alert awareness ticks; `> 3.0` t root range authorizes `0` heals; `2.85` t boundary (inside `3.0` t root range, outside `2.4` t visual `personalRange`) authorizes `2` heals while suppressing `18` visual lines identically in A & B.
- **Gate 4 — Animation, Wand Angle/Path, Facing & Redraw Idempotence:**
  - All 6 phases exercised: `neutral`, `alert`, `anticipate`, `release`, `hold`, `lower`.
  - Neutral wand genuinely tip-down (`2.22 rad`, tip `y = 0.0549` Mira / `0.0439` acolyte, butt clearance `0.0879`), alert intermediate (`1.2699 rad`), vertical sweep peak (`0.26 rad` Mira / `0.38 rad` acolyte), Mira grip amplitude `0.372 > 0.342` acolyte.
  - Staggered member gestures (`130` desynchronized frames), zero hop lift (`0`), `25` release-facing locks held for `388` ticks, walking cast (`49` ticks) with immediate Move override (`facingMoveOverrides = 1`), and bit-exact 3× `render()` redraw idempotence.

### 4.2 Preserved Baselines & Scoped Engine Checks

- **Preserved P05 Archer suite** (`node tests/miniature/small_duel_p05/verify_p05.mjs artifacts/P-VIS-03-P05/Veilwards_P-VIS-03-P05_Archer_Solo.html`): **PASS** (100% pass against pinned P05 artifact).
- **Preserved C10 Melee suite** (`node tests/miniature/small_duel_c10/verify_c10.mjs artifacts/P-VIS-03-P04-C10/... artifacts/P-VIS-03-P04-C09/...`): **157/157 PASS**.
- **Scoped engine regression** (`python3 verify.py --test-name-pattern='healer|healing|mira|restor|mend|casualt|lifecycle|order'`): **259/259 PASS**.

### 4.3 Offline Browser Smoke (`browser_verify_and_film_p06.py` → `browser_report.json`) — **PASS**

- Environment: Headless Chromium (Playwright), `offline=True`, ANGLE SwiftShader Vulkan software WebGL (`touch`/`is_mobile` emulated — **not** physical Android hardware).
- **Desktop `1280×720`:** `0` console/page errors, `0` external network requests; verified Mode B default (`120%`), Mode A hiding/disabling spacing slider, live slider adjustment (`100%` / `140%`), Wound Wren, Focused Mend, Move Mira, and Replay preserving `140%`.
- **Phone Portrait `390×844` (emulated touch)** & **Phone Landscape `844×390` (emulated touch):** `0` errors, `0` external network requests, zero UI clipping (`barFits: true`, `drawerFits: true`), touch mode switching verified.

---

## 5. Matched Software Performance Comparison (`perf_report.json`)

**Workload:** Mira + Bran + Wren vs Brute (`5` reps × `180` frames = `900` frames/mode covering stationary cast, Focused Mend, caster movement, and multi-patient wound after `120` warm-up frames).
**Host caveat:** Measured on Node Three.js software host (`--expose-gc`). Confirms relative CPU, allocation, batch, particle, nav, and scan parity between A and B — **not** physical Snapdragon / mobile GPU performance.

| Mode | CPU Median | CPU p95 | Alloc / Frame | Mean Draw Calls | Mean Triangles | Peak Active Lines | Nav Reqs | `watchFriend` Scans |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **A — Previous healer (100%)** | `1.545 ms` | `2.546 ms` | `149.31 KB` | `42.6` | `24,820` | `15` | `25` | `825` |
| **B — New healer (120% default)** | `1.617 ms` (`+0.072 ms`) | `3.100 ms` | `154.06 KB` | `42.6` (`+0`) | `24,820` (`+0`) | `15` (`+0`) | `25` (`+0`) | `825` (`+0`) |
| **B — New healer (150% max)** | `1.554 ms` (`+0.009 ms`) | `2.717 ms` | `153.15 KB` | `42.6` (`+0`) | `24,820` (`+0`) | `15` (`+0`) | `25` (`+0`) | `825` (`+0`) |

Zero new skeleton joints, zero new draw calls, zero extra triangles, zero extra particle pool pressure, zero extra nav requests, zero extra `watchFriend` scans, and zero gameplay RNG or networking changes.

---

## 6. Known Limitations & Deferred Work

- **Software host & emulated touch only:** Node software benchmark and headless Chromium ANGLE SwiftShader video/smoke are not physical Android / Snapdragon validation or live multiplayer testing.
- **Large-battle scale deferred:** Validated at 3-squad support skirmish scale (`15` allied figures + active enemies); `50 / 100 / 200`-figure large-battle regiment validation remains deferred per scroll scope.
- **Isolated prototype only:** Not integrated into `src/engine/` or `main`; timing/pitch/spacing values are tentative review candidates, not frozen production values.
- **Filming script maintenance note:** A 3-line filming-harness fix in `tests/miniature/small_duel_p06/browser_verify_and_film_p06.py` (using `#sdMoveMira` inside Clip 2 and shortening the video footer caption) was committed with this receipt; it does not touch `src/` or `tools/build_small_duel_p06.py`, and clean rebuilds from `c942b5b` remain byte-identical to the delivered HTML.

---

## 7. Owner Review Question

Do Mira and the acolytes look like deliberate, calm healers — wand genuinely pointing down in neutral standby, modest vertical lift, actual white healing streaks spreading slightly wider (`120%` default) over their patient, brief raised hold and relaxed lowering — while moving fluidly on command and healing exactly as before?
