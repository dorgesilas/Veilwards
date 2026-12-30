# VEILWARDS — P-VIS-03 / P04-C07-A02 Evidence Receipt
## Planted combat expression — visible recovery (`B · Strong recovery`) versus active guard (`D · Active guard (strong)`)

**Branch:** `experiment/p-vis-03-p04-c07-a02` (branched from exact delivered C07-A01 playable commit `715ee07e3b8a5a44c10d64bbe83207e1cd39ed04`, tree `3166291fcf1161d7906c95cb3e1cf63e20f0260c`)  
**Status:** Isolated experimental candidate delivered for owner visual comparison; stopped for owner decision. No production, `main`, `src/engine/`, `build.py`, `tools/build_dueling.py`, or prior artifact modifications.

---

## 1. Direct Playable & Visual Comparison Links

- **Standalone Offline Solo Playable (pinned to delivery commit `f4d2f5a7`):**  
  - GitHub blob: [`artifacts/P-VIS-03-P04-C07-A02/Veilwards_P-VIS-03-P04-C07-A02_Small_Duel_Solo.html`](https://github.com/dorgesilas/Veilwards/blob/f4d2f5a7bc5289914d7360b6caa638002ae62b76/artifacts/P-VIS-03-P04-C07-A02/Veilwards_P-VIS-03-P04-C07-A02_Small_Duel_Solo.html)  
  - Raw download: [`Veilwards_P-VIS-03-P04-C07-A02_Small_Duel_Solo.html`](https://raw.githubusercontent.com/dorgesilas/Veilwards/f4d2f5a7bc5289914d7360b6caa638002ae62b76/artifacts/P-VIS-03-P04-C07-A02/Veilwards_P-VIS-03-P04-C07-A02_Small_Duel_Solo.html)
- **Side-by-Side 1× Normal-Speed Comparison Clips (A01 Original Left vs A02 Strong Right, equal seed=1, ON/ON, Impact Off, HP Off, RTS zoom `span 16.6` first then close inspect `span 6.2`):**  
  - **Mode B comparison (`18.0 s`, `1280×720`, 30 fps H.264, 1×):** [`01_compare_B_original_vs_strong.mp4`](01_compare_B_original_vs_strong.mp4) ([keyframe](compare_B_rts_keyframe.png)) — Vanguard Shield vs Wisp (`0–6 s` RTS, `6–9 s` inspect), Lancer Shield vs Brute (`9–15 s` RTS, `15–18 s` inspect).
  - **Mode D comparison (`18.0 s`, `1280×720`, 30 fps H.264, 1×):** [`02_compare_D_original_vs_strong.mp4`](02_compare_D_original_vs_strong.mp4) ([keyframe](compare_D_rts_keyframe.png)) — Vanguard Shield vs Wisp (`0–6 s` RTS, `6–9 s` inspect), Lancer Shield vs Brute (`9–15 s` RTS, `15–18 s` inspect).
- **UI & Viewport Screenshots (actual stamped HTML, offline Chromium):**  
  - [Desktop collapsed `1280×720`](browser_desktop_collapsed.png) · [Desktop expanded `1280×720`](browser_desktop_expanded.png) · [Phone portrait `390×844` touch](browser_portrait_390x844.png) · [Phone landscape `844×390` touch](browser_landscape_844x390.png)

---

## 2. Source, Artifact & Clean-Archive Rebuild Identities

| Item | Identity |
|---|---|
| **Baseline A01 Playable Commit / Tree** | `715ee07e3b8a5a44c10d64bbe83207e1cd39ed04` / `3166291fcf1161d7906c95cb3e1cf63e20f0260c` (verified byte-identical against archive rebuild of `5035486e`: `3,094,667` B, SHA-256 `aaa671b7ea33517fc39c238871cd6cb213f9a40e64d83634c200ecf2e94734df`) |
| **Executable Source Commit (Commit 1)** | `5831f5dbc90f291085572106f17944324ba87da7` (tree `8d2c48cf8b72647654eb13fba512e8243e38c285`) |
| **Playable Artifact Commit (Commit 2)** | `f4d2f5a7bc5289914d7360b6caa638002ae62b76` (tree `67c0c60246022599619396e7853858db52b10771`) |
| **Artifact Path** | `artifacts/P-VIS-03-P04-C07-A02/Veilwards_P-VIS-03-P04-C07-A02_Small_Duel_Solo.html` |
| **Embedded Build Stamp** | `BENCHMARK_BUILD={"commit":"5831f5dbc90f291085572106f17944324ba87da7","dirty":false,"buildId":"P-VIS-03-P04-C07-A02","runtimeTree":null}` |
| **Exact Byte Count** | `3,104,203` bytes |
| **SHA-256** | `b2def818411b73005ff7757017a13e40d4ba73ef828fa1be97f3a073914c3359` |
| **Clean-Archive Build Command** | `bash tests/miniature/small_duel/rebuild.sh <tmpdir> 5831f5dbc90f291085572106f17944324ba87da7` |
| **Clean Rebuild Parity** | Exact byte-for-byte match (`3,104,203` B, `b2def818411b73005ff7757017a13e40d4ba73ef828fa1be97f3a073914c3359`) |

---

## 3. Baseline A01 Diagnosis vs A02 Rendered-Pose Audit (Actual Drawn Matrices)

Measured directly on final submitted `InstancedMesh` matrices (`captainBodies`, `kit.body`, `kit.weapon`, `bucklers`, `miniBoots`) at **1280×720, standard RTS zoom (`span 16.6`), ON/ON, Impact Off, HP Off**, over **9.0 s (~4.5 melee cycles)** after 4.5 s opening settlement ([`pose_audit_a01.json`](pose_audit_a01.json) vs [`pose_audit_a02.json`](pose_audit_a02.json)).

### What Was Suppressed vs Too Small in Baseline A01
1. **Follower torso lean (`p.dBodyLean`) — 100% suppressed:** `submitMiniature` never applied rotation to follower `miniRoot` (only `dBodyShiftX` ±0.01u and `dBodyRise` -0.012u), leaving **rendered pitch/roll/yaw = `0°`** on every follower (`0.33–0.60 px` crown shift — sub-pixel).
2. **Kael (Lancer captain) spear retraction — double-suppressed:** (a) `equipCommander` called `miniPut(kit.weapon)` *before* applying `dAx`, sliding hands without moving the spear mesh; (b) in Shield formation behind front followers, `captainLane` clamped `p.open` to `[0.00, 0.054]`, erasing 95–100% of `p.dGuardSpearPitch` (`0.72 px` tip movement in B).
3. **Vanguard rear follower `FOL(3)` — `protectBlade` attenuation:** `preparedMelee` remained 100% active during quiet windows, but `protectBlade` clamped `bladeOpen` to `[0.206, 0.560]` on rear Shield followers, shrinking pre-clamp sword offsets.
4. **Too small + too brief everywhere else:** Bran's torso pitch was only `2.98°–3.02°` (`0.93–1.06 px` crown), B recovery lasted only `0.30–0.40 s` per ~1.5 s quiet window, and D holds (`0.55–1.30 s`) kept fighters motionless 75–95% of the quiet interval.

### Before (A01) vs After (A02) Actual Final Drawn Excursions (RTS `span 16.6`, Quiet Intervals)

| Scenario & Member | A01 Torso Pitch/Roll | A02 Torso Pitch/Roll/Yaw | A01 Crown (px) | A02 Crown (px) | A01 Weapon Tip (px) | A02 Weapon Tip (px) | A01 → A02 Active Quiet % | Boot Ground Drift |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Vanguard Wisp · B** — Bran `CAP(4)` | `3.0° / 0°` | `18.3° / 12.1° / 17.6°` | `0.93 px` | **`7.12 px`** | `7.34 px` | **`23.82 px`** | `26.1% → 56.3%` (`0.90 s`/cycle) | `0.0000 u` |
| **Vanguard Wisp · B** — Front `FOL(0..2)` | `0° / 0°` | `18.2° / 12.1° / 17.6°` | `0.35 px` | **`4.42–5.55 px`** | `2.39–3.16 px` | **`15.94–18.81 px`** | `22–25% → 55–60%` (`0.77–0.90 s`/cycle) | `0.0000 u` |
| **Vanguard Wisp · D** — Bran `CAP(4)` | `3.0° / 0°` | `24.1° / 19.5° / 25.8°` | `1.06 px` | **`8.26 px`** | `3.80 px` | **`20.26 px`** | `23.1% → 58.8%` | `0.0000 u` |
| **Vanguard Wisp · D** — All `FOL(0..3)` | `0° / 0°` | `11.5–24.1° / 18.3–19.5° / 22.9–25.8°` | `0.43–0.60 px` | **`3.19–5.78 px`** | `1.29–4.73 px` | **`12.66–13.57 px`** | `9.5–26.3% → 53.1–59.9%` | `0.0000 u` |
| **Lancer Brute · B** — Kael `CAP(4)` | `2.4° / 0°` | `17.7° / 12.1° / 16.7°` | `0.81 px` | **`5.16 px`** | `0.72 px` | **`7.14 px`** | `12.4% → 59.3%` (`0.87–0.90 s`/cycle) | `0.0000 u` |
| **Lancer Brute · B** — Front `FOL(0..1)` | `0° / 0°` | `17.7° / 12.1° / 16.7°` | `0.35 px` | **`2.70–4.69 px`** | `2.27–2.43 px` | **`5.75–7.80 px`** | `22–23% → 56–62%` (`0.77–0.83 s`/cycle) | `0.0000 u` |
| **Lancer Brute · D** — Kael `CAP(4)` | `1.8° / 0°` | `24.1° / 20.1° / 25.8°` | `0.78 px` | **`8.52 px`** | `2.64 px` | **`14.80 px`** | `22.2% → 57.2%` | `0.0000 u` |
| **Lancer Brute · D** — All `FOL(0..3)` | `0° / 0°` | `24.1° / 20.1° / 25.8°` | `0.33–0.49 px` | **`5.84–6.48 px`** | `1.49–2.02 px` | **`7.00–12.58 px`** | `1.5–8.9% → 50.9–60.9%` | `0.0000 u` |

**One targeted visual-check adjustment performed:** Close-up inspection of Lancer Mode D initially showed Kael's upright spear tipping inward toward his hair on negative roll and Lancer follower rear-hand Z pulling to `-0.131 u`. Tightened Kael's upright spear cant strictly outward (`+roll`), clamped follower spear retraction to `firstGrip.z >= -0.018` (`minArmZ = -0.041 u`, matching Mode A's `-0.033 u`), and verified clean head clearance and two-grip attachment visually in re-captured close-ups.

---

## 4. Functional, Parity, Browser & Performance Verification (All Run on Final Stamped Artifact)

- **`verify_a02_planted.js` ([report](a02_planted_report.json)) — PASS:**
  - Zero `footSpace`, `attemptModeCStep`, `attemptModeEStep`, `walkLinks`, `walkMinimalLink`, or post-settle `findPath` calls in Modes B and D (`0` active step frames, `0` placed stations, `0` chains, `0.000000 u` boot ground drift).
  - Exact mode labels (`B · Strong recovery`, `D · Active guard (strong)`), preserved A01 defaults (`ON/ON`, `Impact: Off`, `HP: On`).
  - Zero strong-overlay leak during active strikes (`strikeLeakFrames = 0`), immediate clean interruption & neutral return on move order, Stop order, and target defeat (OFF/OFF).
  - Bit-for-bit same-time redraw idempotency across Vanguard/Lancer B & D; zero NaN geometry; `minArmZ >= -0.0412 u`.
  - Exact ON/ON and OFF/OFF authority parity across Modes A–E.
- **`verify_a02_ace_parity.mjs` ([report](a02_ace_parity_report.json)) — PASS:**
  - Modes **A, C, and E** match delivered C07-A01 **100% identically** on gameplay trajectories, footwork traces, step/recovery metrics (Mode C keeps exact `0.38–0.49 s` recovery & step counts!), draw calls, triangles, AND final submitted `kit.body` / `captainBodies` / `kit.weapon` matrices.
  - Modes **B and D** match C07-A01 gameplay authority 100% identically under both ON/ON and OFF/OFF.
- **`verify_a01_invincibility.js` ([report](a02_invincibility_report.json)) — PASS:** Fresh ON/ON defaults, 36 s sustained ON/ON across all 6 matchups, 4-state protection matrix, live mid-duel toggling, persistence across resets, protected impact cues, HP independence, and preserved legacy passive & original Archer controls.
- **`verify_a01_parity.mjs` ([report](c06_c07_parity_report.json)) & `verify_stage1_and_matrix.js` ([report](c07_matrix_report.json)) — PASS:** Exact Mode A OFF/OFF parity vs untouched `P04-C06-A01` and `P04-C07`; full 2×3×5 matrix + switches + controls pass untouched.
- **Offline Browser Verification (`browser_verify_and_film_a02.py`, [report](browser_report.json)) — PASS:** Zero `pageerror`, zero console errors, zero external network requests (`offline=True`) across Desktop `1280×720`, Phone Portrait `390×844` (emulated touch), and Phone Landscape `844×390` (emulated touch); all drawers and buttons fit cleanly without overflow.
- **Scoped Engine Sanity (`python3 verify.py --test-name-pattern='archer|damage|melee'`) — PASS:** 84/84 tests passed (`src/engine/` untouched).

### Short Small-Duel Performance Comparison ([`perf_report.json`](perf_report.json))
*Workload: Vanguard Balanced vs Brute ON/ON, 5 reps × 150 active combat frames = 750 frames/mode after 120-frame warmup, Node Three.js software host.*

| Mode | CPU Median | CPU p95 | Alloc Proxy / Frame | Draw Calls | Triangles | Nav Reqs | `footSpace` Calls | Active Step Frames |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **A · Current** | `0.648 ms` | `1.298 ms` | `122.43 KB` | `26.1` | `13,062` | `20` | `1,160` | `505` |
| **B · Strong recovery** | **`0.565 ms`** | **`0.925 ms`** | **`108.66 KB`** | `26.1` | `13,062` | `20` | **`0`** | **`0`** |
| **C · Recovery + step** | `0.563 ms` | `1.087 ms` | `120.48 KB` | `26.1` | `13,062` | `20` | `355` | `330` |
| **D · Active guard (strong)** | **`0.544 ms`** | **`0.956 ms`** | **`113.03 KB`** | `26.1` | `13,062` | `20` | **`0`** | **`0`** |
| **E · Minimal step** | `0.559 ms` | `0.990 ms` | `106.42 KB` | `26.1` | `13,062` | `20` | `0` | `0` |

---

## 5. Limitations & Verification Gaps

- Performance numbers are tiny-scene (1 Warband vs 1 Brute) Node Three.js software-host measurements, not proof of full-army (200-figure) or physical mobile GPU performance.
- Browser verification and comparison videos ran in headless Chromium with ANGLE SwiftShader software WebGL and emulated touch (not physical phone/desktop GPU hardware).
- Inherited VM limitations unchanged from prior receipts: Node `playwright-core` is not installed (`tests/training-damage-containment.browser.mjs` cannot run in Node), and full `verify.py` has 2 pre-existing unrelated `RES-01` failures outside this experiment's scope.

---

## 6. Owner Visual Review Route (Stopped for Decision)

1. Open the standalone playable [`Veilwards_P-VIS-03-P04-C07-A02_Small_Duel_Solo.html`](https://raw.githubusercontent.com/dorgesilas/Veilwards/f4d2f5a7bc5289914d7360b6caa638002ae62b76/artifacts/P-VIS-03-P04-C07-A02/Veilwards_P-VIS-03-P04-C07-A02_Small_Duel_Solo.html) locally (boots at RTS `span 16.6`, ON/ON, Impact Off, HP On, Vanguard Shield vs Wisp).
2. Expand **Controls** and toggle **`A · Current`**, **`B · Strong recovery`**, and **`D · Active guard (strong)`** in place (same matchup, seed, camera, and switches), then switch Warband/Opponent to **Kael · Lancers** vs **Brute (1)**.
3. Optionally watch the 1× split-screen clips ([`01_compare_B_original_vs_strong.mp4`](01_compare_B_original_vs_strong.mp4) and [`02_compare_D_original_vs_strong.mp4`](02_compare_D_original_vs_strong.mp4)) to compare A01 vs A02 side-by-side at equal seed and normal RTS zoom.
4. **Decision point:** Does `B · Strong recovery` or `D · Active guard (strong)` fill the between-strike visual gap well enough without cosmetic stepping to justify retiring melee cinematic footwork in a later authorized pass?
