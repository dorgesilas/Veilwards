# P-VIS-03 / P06-C02 — Upright White-Mage Staff Posture Evidence Receipt

**Status:** Pending owner review. Isolated experimental branch only (`experiment/p-vis-03-p06-c02`), branched directly from the original pinned P06 receipt (`3750d958fd5713e312d1f0d8df36b2ed3e59cc3f`, **not** C01; C01 remains preserved untouched on its own branch). Implements conventional upright white-mage staff posture — orb above hand at all times, raising and lowering the hand rather than flipping or flattening the staff — while preserving all other P06, P05, C10, and engine behavior. No production integration, no `main` edits, no owner acceptance claimed.

---

## 1. Direct Playable Artifact & Pinned Visual Evidence Links

- **Standalone A/B Solo HTML (immutable raw download, verified byte-for-byte):**
  https://raw.githubusercontent.com/dorgesilas/Veilwards/f366396c2e28d4cf4d38884454174a9912e52fd6/artifacts/P-VIS-03-P06-C02/Veilwards_P-VIS-03-P06-C02_Healer_Solo.html
- **Standalone A/B Solo HTML (GitHub blob):**
  https://github.com/dorgesilas/Veilwards/blob/f366396c2e28d4cf4d38884454174a9912e52fd6/artifacts/P-VIS-03-P06-C02/Veilwards_P-VIS-03-P06-C02_Healer_Solo.html
- **Normal-Speed 1× Visual Evidence & Annotated 4-Phase Diagnostics:**
  - `evidence/P-VIS-03-P06-C02/01_p06_c02_upright_staff_ab_1x.mp4` (`1280×720`, `30 fps`, H.264 `yuv420p`, `10.0 s`, `300` frames, `934,986` B) — Synchronized A vs B covering Neutral + Walking Standby (Close `4.2`), Alert + Real Heal/Cast/Recovery (RTS 1×), and Focused Mend lifted cast + gradual upright lowering (Close `4.4`).
  - `evidence/P-VIS-03-P06-C02/upright_phases_four_state_close.png` — Annotated 4-phase close diagnostic (`1. NEUTRAL gripY=0.166, 8.3°` → `2. ALERT gripY=0.215, 12.2°` → `3. CAST PEAK gripY=0.370, 25.1°` → `4. RECOVERY gripY=0.278, 16.6°`).
  - `evidence/P-VIS-03-P06-C02/upright_standby_angles_rts.png` — Side close + Normal RTS zoom for Neutral & Alert standby.
  - Offline viewport captures: `browser_desktop_collapsed.png`, `browser_portrait_390x844.png`, `browser_landscape_844x390.png`.

---

## 2. Exact Source, Artifact & Baseline Provenance

| Item | Value |
| --- | --- |
| Assignment scroll | `scrolls/P-VIS-03/P06-C02/README.md` @ `859604c9ed2097f6a9c5b5f84f1b4b1d0df4d7aa` |
| Pinned original P06 baseline (preserved untouched, NOT C01) | Branch `experiment/p-vis-03-p06-healer` @ `3750d958fd5713e312d1f0d8df36b2ed3e59cc3f` (tree `9e468db2484f635acbd1122e4b6ea64b4eda6bb9`; P06 HTML `3,189,544` B, SHA-256 `3eff5b608672d5323178729b0682f5db52fe0b359e4057acdc6f98b2dc79146a`) |
| Experimental branch | `experiment/p-vis-03-p06-c02` |
| Executable source commit (Commit 1) | `eeb1166cccf51cd9de4625e0792747a6a7facf68` (tree `c48002f118baf9709952c994da8afa279899202c`) |
| Playable delivery commit (Commit 2) | `f366396c2e28d4cf4d38884454174a9912e52fd6` (tree `435cefb46d2cac92eb584fb2142e6a83eb31c9c3`) |
| Delivered playable file | `artifacts/P-VIS-03-P06-C02/Veilwards_P-VIS-03-P06-C02_Healer_Solo.html` |
| Delivered file size | `3,194,475` bytes |
| Delivered SHA-256 | `9c784a01bf7681b4cdf8b7a4876f55b9a3f0ce6be52c61138cdd6d6fd91d4619` |
| Embedded `BENCHMARK_BUILD` stamp | `{"commit":"eeb1166cccf51cd9de4625e0792747a6a7facf68","dirty":false,"buildId":"P-VIS-03-P06-C02","runtimeTree":null}` |
| Independent clean-archive rebuilds (×2) | `tests/miniature/small_duel_p06_c02/rebuild.sh` into `/tmp/c02_b1` and `/tmp/c02_b2` from `eeb1166cccf51cd9de4625e0792747a6a7facf68`: **exact byte-for-byte match** (`3,194,475` B, SHA-256 `9c784a01bf7681b4cdf8b7a4876f55b9a3f0ce6be52c61138cdd6d6fd91d4619`) |

---

## 3. Upright White-Mage Staff Implementation (Isolated Overlay Only)

- **Isolated files added (zero edits to P06/P05/C10/`src/engine/`/`build.py`):**
  - `src/experiments/miniature/small_duel_p06_c02/p06_c02_upright_staff.part`
  - `tools/build_small_duel_p06_c02.py`
  - `tests/miniature/small_duel_p06_c02/{rebuild.sh, verify_p06_c02.mjs, browser_verify_and_film_p06_c02.py}`
- **Posture mechanics (Mode B only; Mode A unchanged):**
  - **Neutral standby:** Low hand beside body (`localGripY = 0.166` Mira / `0.158` acolyte, relaxed bent elbow), upright staff (`pitchX = 0.08 rad`, `rollZ = -0.12 / -0.10`) → rendered **`8.257°`** (Mira) / **`7.333°`** (acolytes) from world upward vertical `(0, +1, 0)`.
  - **Alert standby:** Hand raises slightly (`0.215` Mira `+0.049`, `0.193` acolyte `+0.035`), upright staff (`pitchX = 0.15 rad`) → rendered **`12.226°`** (Mira) / **`11.174°`** (acolytes) from world upward vertical.
  - **Active cast:** Hand lifts cleanly upward (`0.370` Mira `+0.204`, `0.333` acolyte `+0.175`) with modest forward tilt (`pitchX = 0.34 / 0.28 rad`, walking cast `0.24 rad`) → max rendered **`25.122°`** stationary cast / **`21.679°`** walking cast (strictly `<= 35°`, zero horizontal or inverted ticks).
  - **Recovery:** Brief raised hold (`0.082 s`), then gradual hand lowering (`0.380 s`) back to upright standby while orb stays strictly above hand at all times.

---

## 4. Verification Results (Run Directly on Committed Stamped Artifacts)

### 4.1 Rendered World-Space Upright Axis, Hand Height & Clearance (`verify_p06_c02.mjs` → `p06_c02_verify_report.json`) — **PASS**

Measured directly from the final InstancedMesh world matrix (`miniPart`) passed to `staffBatch` / `rodBatch`:

| State | Figure | Rendered Angle from World Up `(0,+1,0)` | Target | `localGripY` | World `TipY > GripY > ButtY` | Butt-to-Ground Clearance |
| --- | --- | ---: | ---: | ---: | --- | ---: |
| **Settled Neutral** | Mira (`slot 4`) | **`8.257°`** | `<= 20°` | `0.166` | `0.5074 > 0.2198 > 0.0496` | `+0.0496` (> 0) |
| **Settled Neutral** | Acolytes (`slots 0–3`) | **`7.333°`** | `<= 20°` | `0.158` | `0.3114 > 0.1304 > 0.0254` | `+0.0254` (> 0) |
| **Settled Alert** | Mira (`slot 4`) | **`12.226°`** | `<= 20°` | `0.215` | `0.5652 > 0.2811 > 0.1130` | `+0.1130` (> 0) |
| **Settled Alert** | Acolytes (`slots 0–3`) | **`11.174°`** | `<= 20°` | `0.193` | `0.3367 > 0.1576 > 0.0538` | `+0.0538` (> 0) |
| **Moving Standby** | All 5 (`175` samples) | **max `8.257°`** | `<= 20°` | `0.158–0.166` | always upright | min `+0.0254` |
| **Active Cast / Recovery** | All 5 (all scenarios) | **max `25.122°`** | `<= 35°` | peak `0.370` / `0.333` | **`0` inverted/horiz ticks** | min `+0.0254` |
| **Walking Cast** | All 5 | **max `21.679°`** | `<= 35°` | compact lift | **`0` inverted/horiz ticks** | min `+0.0254` |

### 4.2 Preserved Behavior, Regressions & Offline Browser

- **P06-C02 A/B Parity & Spacing (`verify_p06_c02.mjs`):** **PASS** — 100% exact A/B authority, `combatLedger`, `miraStats`, `navReqs`, and `1.20×` horizontal spacing parity across all 4 scenarios (`69`, `75`, `21`, `51` lines), `130` staggered frames, `25` facing locks, `49` walking cast ticks, and 3× redraw idempotence.
- **Preserved P06 artifact (`verify_p06.mjs`):** **PASS** · **Preserved P05 artifact (`verify_p05.mjs`):** **PASS**.
- **Scoped engine regression (`python3 verify.py --test-name-pattern='healer|healing|mira|mend|restor'`):** **116/116 PASS**.
- **Offline Chromium smoke (`browser_report.json`, ANGLE SwiftShader, emulated touch):** **PASS** on Desktop `1280×720`, Portrait `390×844`, and Landscape `844×390` (`0` errors, `0` external requests, `0` UI clipping).

---

## 5. Limitations & Owner Review

- **Environment boundary:** Browser verification and filming ran on headless Chromium with ANGLE SwiftShader software WebGL and emulated touch — not physical Android hardware.
- **Owner review:** Please confirm on your device whether Mira and all four acolytes now hold their staves in a clean conventional upright white-mage posture — orb strictly above the hand at every phase, low hand in neutral, slight lift in alert, clear upward lift with modest forward tilt during casting, and smooth upright lowering in recovery — while preserving all other P06 behavior.
