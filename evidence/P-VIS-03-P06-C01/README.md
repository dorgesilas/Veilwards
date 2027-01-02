# P-VIS-03 / P06-C01 — Wand Orientation Correction Evidence Receipt

**Status:** Pending owner review. Isolated experimental branch only (`experiment/p-vis-03-p06-c01`). Corrects wand orientation in Mode B standby **only**; preserves all other P06 behavior, P05 Archer, C10 Melee, and production untouched. No `main` edits, no production integration, no owner acceptance claimed.

---

## 1. Direct Playable Artifact & Pinned Visual Evidence Links

- **Standalone A/B Solo HTML (immutable raw download, verified byte-for-byte):**
  https://raw.githubusercontent.com/dorgesilas/Veilwards/736370fa465fb5f026b8ce25546a15ca1e64cb4c/artifacts/P-VIS-03-P06-C01/Veilwards_P-VIS-03-P06-C01_Healer_Solo.html
- **Standalone A/B Solo HTML (GitHub blob):**
  https://github.com/dorgesilas/Veilwards/blob/736370fa465fb5f026b8ce25546a15ca1e64cb4c/artifacts/P-VIS-03-P06-C01/Veilwards_P-VIS-03-P06-C01_Healer_Solo.html
- **Normal-Speed 1× Visual Evidence (both standby states + casting & recovery):**
  - `evidence/P-VIS-03-P06-C01/01_p06_c01_standby_cast_recovery_1x.mp4` (`1280×720`, `30 fps`, H.264 `yuv420p`, `10.0 s`, `300` frames, `920,733` B) — Synchronized A vs B covering Settled Neutral + Walking Standby (Close `4.2`), Settled Alert + Real Heal/Cast/Recovery (RTS 1×), and Focused Mend vertical sweep + gradual lowering (Close `4.4`).
  - `evidence/P-VIS-03-P06-C01/standby_neutral_and_alert_angles.png` — 6-panel Front-3/4 close, Side close, and Normal RTS view of Mode B **Settled Neutral (`8.6°`)** and **Settled Alert (`16.4°–16.7°`)**.
  - Keyframes & viewport captures: `keyframe_01_neutral_standby_ab.png`, `keyframe_02_alert_standby_rts_ab.png`, `keyframe_03_cast_sweep_close_ab.png`, `browser_desktop_collapsed.png`, `browser_portrait_390x844.png`, `browser_landscape_844x390.png`.

---

## 2. Exact Source, Artifact & Baseline Provenance

| Item | Value |
| --- | --- |
| Assignment scroll | `scrolls/P-VIS-03/P06-C01/README.md` @ `12cb4873bf792310b9c9cf41d2b9f8e58538a60f` |
| Pinned P06 baseline (preserved untouched) | Branch `experiment/p-vis-03-p06-healer` @ `3750d958fd5713e312d1f0d8df36b2ed3e59cc3f` (tree `9e468db2484f635acbd1122e4b6ea64b4eda6bb9`; P06 HTML `3,189,544` B, SHA-256 `3eff5b608672d5323178729b0682f5db52fe0b359e4057acdc6f98b2dc79146a`, verified exact clean rebuild) |
| Experimental branch | `experiment/p-vis-03-p06-c01` |
| Executable source commit (Commit 1) | `8579f3a9916e67be9ae8ad85f7dab438b2f23e7c` (tree `b0cad15bdca8e4fd61eaa4243289bb383676fb32`) |
| Playable delivery commit (Commit 2) | `736370fa465fb5f026b8ce25546a15ca1e64cb4c` (tree `aca1911e6b416f116ca0ba7a9377cfc2d1bb09c8`) |
| Delivered playable file | `artifacts/P-VIS-03-P06-C01/Veilwards_P-VIS-03-P06-C01_Healer_Solo.html` |
| Delivered file size | `3,194,643` bytes |
| Delivered SHA-256 | `efcd06966ad648604f26ee13054a047f331be127c1cfe788c8e161fb66f18385` |
| Embedded `BENCHMARK_BUILD` stamp | `{"commit":"8579f3a9916e67be9ae8ad85f7dab438b2f23e7c","dirty":false,"buildId":"P-VIS-03-P06-C01","runtimeTree":null}` |
| Independent clean-archive rebuilds (×2) | `tests/miniature/small_duel_p06_c01/rebuild.sh` into `/tmp/c01_b1` and `/tmp/c01_b2` from `8579f3a9916e67be9ae8ad85f7dab438b2f23e7c`: **exact byte-for-byte match** (`3,194,643` B, SHA-256 `efcd06966ad648604f26ee13054a047f331be127c1cfe788c8e161fb66f18385`) |

---

## 3. Exact Wand Orientation Correction (Isolated Overlay Only)

- **Isolated files added (zero prior P06/P05/C10/engine files edited):**
  - `src/experiments/miniature/small_duel_p06_c01/p06_c01_wand_fix.part`
  - `tools/build_small_duel_p06_c01.py`
  - `tests/miniature/small_duel_p06_c01/{rebuild.sh, verify_p06_c01.mjs, browser_verify_and_film_p06_c01.py}`
- **What changed:**
  - `neutralPitchX`: `2.22 rad` → **`3.00 rad`** + compact standby `rollZ = -0.05 rad` → actual rendered world-space wand axis **`8.600°`** from world downward vertical `(0, -1, 0)` (well within `<= 20°`).
  - `alertPitchX`: `1.24 rad` → **`2.84 rad`** + compact standby `rollZ = -0.05 rad` + preserved subtle forward alert lean (`0.020` Mira / `0.014` acolytes) → actual rendered world-space wand axis **`16.380°`** (Mira) / **`16.718°`** (acolytes) from world downward vertical (distinct partial lift above neutral, still predominantly vertical tip-down `<= 20°`, never horizontal).
  - Minimal neutral/alert grip clearance (`secondGrip` at `(.116, .266, .058)` Mira / `(.112, .264, .048)` acolyte at `a = 0`), converging smoothly to the **exact preserved P06 cast peak** (`(.126, .372, .162)` Mira @ `0.26 rad`, `(.122, .342, .138)` acolyte @ `0.38 rad`), with active-cue pitch rate raised to `22.0 rad/s` so the wider vertical sweep reaches the exact preserved cast peak at `0.15 s` with zero lag or snap.
- **What remained 100% unchanged:** Cast peaks (`0.26` / `0.38 rad`), hold (`0.082 s`), gradual lowering (`0.380 s`), arm/gait/facing/support motion, healing effects & `120%` spacing slider, Mode A, healing authority, P05 Archer C, and C10 Melee C.

---

## 4. Verification Results (Run Directly on Committed Stamped Artifacts)

### 4.1 Rendered World-Space Wand Axis & Clearance (`verify_p06_c01.mjs` → `p06_c01_verify_report.json`) — **PASS**

Measured directly from the final InstancedMesh world matrix (`miniPart`) passed to `staffBatch` / `rodBatch`:

| State | Figure | Rendered Angle from World Down `(0,-1,0)` | Target | Orb-to-Ground Clearance (`worldOrbClear`) | Local Tip Radial Clear | Local Butt Radial Clear |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Settled Neutral** | Mira (`slot 4`) | **`8.600°`** | `<= 20°` | `+0.0434` (> 0) | `0.1555` | `0.1163` |
| **Settled Neutral** | Acolytes (`slots 0–3`) | **`8.600°`** | `<= 20°` | `+0.0166` (> 0) | `0.1472` | `0.1094` |
| **Settled Alert** | Mira (`slot 4`) | **`16.380°`** | `<= 20°` | `+0.0833` (> 0) | `0.1977` | `0.1200` |
| **Settled Alert** | Acolytes (`slots 0–3`) | **`16.718°`** | `<= 20°` | `+0.0345` (> 0) | `0.1833` | `0.1107` |
| **Moving Standby** | All 5 figures (`175` samples) | **max `8.600°`** | `<= 20°` | min `+0.0166` (> 0) | clear | clear |

### 4.2 Preserved Behavior & Regression Checks

- **P06-C01 A/B Parity & Spacing (`verify_p06_c01.mjs`):** **PASS** — 100% exact A/B match across `support_with_focused_mend` (`69` lines), `multi_two_enemies` (`75` lines), `moving_caster_and_patient` (`21` lines), `lethal_off_off_casualties` (`51` lines); exact `1.20×` horizontal spacing ratio; exact preserved cast peaks (`0.26` Mira / `0.38` acolytes, `maxCaptainGripY = 0.372`, `maxFollowerGripY = 0.342`), stagger (`130` frames), facing locks (`25`), walking cast override (`49` ticks), and 3× redraw idempotence.
- **Preserved P06 artifact (`verify_p06.mjs`):** **PASS**.
- **Preserved P05 artifact (`verify_p05.mjs`):** **PASS**.
- **Scoped engine sanity (`python3 verify.py --test-name-pattern='healer|healing|mira|mend|restor'`):** **116/116 PASS**.
- **Offline Chromium smoke (`browser_report.json`, ANGLE SwiftShader, emulated touch):** **PASS** on Desktop `1280×720`, Phone Portrait `390×844`, and Phone Landscape `844×390` (`0` errors, `0` external network requests, `0` UI clipping).

---

## 5. Limitations & Owner Review

- **Environment boundary:** Browser verification and filming ran on headless Chromium with ANGLE SwiftShader software WebGL and emulated touch — not physical Android hardware.
- **Owner review:** Please confirm on your device whether Mira and all four acolytes now hold their wands cleanly vertical tip-down in both neutral (`~8.6°`) and alert (`~16.4°–16.7°`) standby with zero ground, robe, or hand clipping while preserving all P06 casting, recovery, and 120% healing-streak behavior.
