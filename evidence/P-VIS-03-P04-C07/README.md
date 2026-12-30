# P-VIS-03 / P04-C07 — Small Duel Presentation Comparison Evidence Receipt

**Status:** Technically verified isolated Training Solo review candidate — **stopped for owner visual decision.** No acceptance, freeze, production adoption, merge, or release. `P04-C06-A01` is retained untouched regardless of the outcome.

---

## 1. Quick Owner Review Route

1. **Watch blind first (normal 1× speed, actual RTS zoom `span = 16.6`, fixed camera):**
   - [01_blind_vanguard_wisp_rts.mp4](01_blind_vanguard_wisp_rts.mp4) (`20.0 s`) — 5 unlabeled samples (`Sample 1/5` .. `5/5`) of **Bran's Vanguard (Shield)** vs **Wisp (2 figures @ 1.50× with blade)**.
   - [02_blind_lancer_brute_rts.mp4](02_blind_lancer_brute_rts.mp4) (`22.0 s`) — 5 unlabeled samples (`Sample 1/5` .. `5/5`) of **Kael's Lancers (Shield)** vs **Brute (1 figure @ 1.80×)**.
   - Answer before opening the viewing key below: *(a)* Does two-sided Mode `A` already feel alive? *(b)* Compare `B` vs `C` for the value of stepping, `B` vs `D` for quiet guard intervals, and `E` vs `A` for the visual cost of simpler space checks.
2. **Watch opponent & switch examples:**
   - [03_swift_and_brute_modeA_rts.mp4](03_swift_and_brute_modeA_rts.mp4) (`9.6 s`) — Mode `A` vs **Swift (3 @ 1.10×)** and **Brute (1 @ 1.80×)** at RTS zoom (includes real ally casualty and enemy collapse).
   - [04_switches_impact_and_hp_rts.mp4](04_switches_impact_and_hp_rts.mp4) (`10.8 s`) — Fixed Mode `B` switching one toggle at a time: `Impact Off / HP On` → `Impact On / HP On` → `Impact Off / HP Off`.
   - [05_close_inspection_contact.mp4](05_close_inspection_contact.mp4) (`19.2 s`) — Close inspection (`span = 5.4`) across Modes `A`–`E` plus Mode `B` with `Impact On` on the tightest Shieldwall Wisp contact.
3. **Open the offline playable directly in a desktop or phone browser:**
   - [`Veilwards_P-VIS-03-P04-C07_Small_Duel_Solo.html`](../../artifacts/P-VIS-03-P04-C07/Veilwards_P-VIS-03-P04-C07_Small_Duel_Solo.html)
   - Opens directly into `A · Current | Vanguard Shield vs Wisp | Imp:Off HP:On` with the top control bar collapsed (`Controls ▾`).
   - Expand `Controls ▾` to alternate any two modes (`A`–`E`) with one click/tap; switching mode restarts cleanly while retaining matchup, stance, seed, camera, zoom, and independent switches. Use `Inspect` / `RTS` to compare close-up vs normal playing zoom.

---

## 2. Clips & Blind Viewing Key

All five clips were recorded **directly from the playable HTML** (Chromium headless ANGLE SwiftShader WebGL + 2D FX Canvas, `800×450`, `25 fps`, **exact 1.0× normal speed**, zero separate renderer). Full per-segment metadata is in [clips_manifest.json](clips_manifest.json).

### Blind Viewing Key (open only after watching Clips 1 & 2)

<details>
<summary>Reveal Blind Viewing Key for Clips 1 & 2</summary>

#### Clip 1 — [01_blind_vanguard_wisp_rts.mp4](01_blind_vanguard_wisp_rts.mp4) (`Vanguard Shield vs Wisp`, `span = 16.6`, `Impact Off`, `HP On`)
| Sample | Clip Time | Sim Time | Mode |
|---|---:|---:|---|
| Sample 1/5 | `00:00.00 – 00:04.00` | `0.40s – 4.40s` | **B · Recovery** |
| Sample 2/5 | `00:04.00 – 00:08.00` | `0.40s – 4.40s` | **E · Minimal step** |
| Sample 3/5 | `00:08.00 – 00:12.00` | `0.40s – 4.40s` | **A · Current** |
| Sample 4/5 | `00:12.00 – 00:16.00` | `0.40s – 4.40s` | **D · Active guard** |
| Sample 5/5 | `00:16.00 – 00:20.00` | `0.40s – 4.40s` | **C · Recovery + step** |

#### Clip 2 — [02_blind_lancer_brute_rts.mp4](02_blind_lancer_brute_rts.mp4) (`Kael Lancers Shield vs Brute`, `span = 16.6`, `Impact Off`, `HP On`)
| Sample | Clip Time | Sim Time | Mode |
|---|---:|---:|---|
| Sample 1/5 | `00:00.00 – 00:04.40` | `0.40s – 4.80s` | **D · Active guard** |
| Sample 2/5 | `00:04.40 – 00:08.80` | `0.40s – 4.80s` | **A · Current** |
| Sample 3/5 | `00:08.80 – 00:13.20` | `0.40s – 4.80s` | **C · Recovery + step** |
| Sample 4/5 | `00:13.20 – 00:17.60` | `0.40s – 4.80s` | **B · Recovery** |
| Sample 5/5 | `00:17.60 – 00:22.00` | `0.40s – 4.80s` | **E · Minimal step** |

</details>

### Labeled Reference Clips (Clips 3–5)
- **[03_swift_and_brute_modeA_rts.mp4](03_swift_and_brute_modeA_rts.mp4)** (`Playable 1x`, `span = 16.6`): `00:00.00–00:04.00` Mode A Vanguard Shield vs Swift (3 figures @ 1.10×); `00:04.00–00:09.60` Mode A Vanguard Shield vs Brute (1 figure @ 1.80×).
- **[04_switches_impact_and_hp_rts.mp4](04_switches_impact_and_hp_rts.mp4)** (`Playable 1x`, `span = 16.6`, Mode B fixed, Vanguard Shield vs Wisp): `00:00.00–00:03.60` Impact Off / HP On; `00:03.60–00:07.20` Impact On / HP On; `00:07.20–00:10.80` Impact Off / HP Off.
- **[05_close_inspection_contact.mp4](05_close_inspection_contact.mp4)** (`Playable 1x`, close inspection `span = 5.4`, Vanguard Shield vs Wisp): `00:00.00–00:03.20` Mode A; `00:03.20–00:06.40` Mode B; `00:06.40–00:09.60` Mode C; `00:09.60–00:12.80` Mode D; `00:12.80–00:16.00` Mode E; `00:16.00–00:19.20` Mode B with Impact On.

### Outcomes Only Clearly Visible When Enlarged (`span = 5.4` vs RTS `span = 16.6`)
- **Flagged for owner review:** At normal RTS zoom (`16.6`), subtle upper-body shield/sword guard posture shifts in **Mode D**, small axial spear retractions in **Mode B/C**, and restrained group-level torso recoil from **Additional impact response** are **noticeably subtler than when enlarged (`span = 5.4`)**; in contrast, foot displacements (Modes `A`, `C`, `E`), enemy approach/strikes/collapse, and HP bar visibility read clearly at RTS zoom.
- **Mode E simplified-clearance visual compromise:** Because Mode `E` skips `inCapWeaponTrap` predictive corridor checks during its small lateral idle offset (while preserving `protectBlade` and `captainLane` for committed strikes), `1` transient captain-corridor proximity event (`eWeaponCrossings = 1`) occurred in tight Shieldwall setups (`vanguard_vs_swift`, `vanguard_vs_wisp`, `vanguard_shield_mirrored`), and `0` in `vanguard_vs_brute`, `vanguard_balanced`, and all Lancer matchups. No torso penetration, body merging, or floor sliding was observed.

---

## 3. Documented Mode & Switch Settings

| Mode / Switch | Exact Trial Settings (`src/experiments/miniature/small_duel/modes.part`) |
|---|---|
| **A · Current** | Untouched `P04-C06-A01` presentation: `chance = 100%`, `duration = 1.20 s`, `min = 0.12`, `max = 0.18` tile, `footCap = 0.25`, 50/50 out-and-back with `0.40–0.60 s` pause, up to 3-member yielding chains. A-only sliders are hidden and ignored in B–E. |
| **B · Recovery** | Disables cosmetic melee stepping (bypasses A01 stepping work). Post-strike local recovery (`m.duelRec`) starts only after final effort (`0.42 s` for Kael double jab, `0.44 s` for chop/thrust, or follower swing return to `0`). Shared fixed slot durations: `[0.38, 0.44, 0.49, 0.41, 0.48] s` (slots 0–3 followers, slot 4 captain). Vanguard draws sword hand close (`-0.036 Z`, `-0.020 Y`, `-0.34 rad`) with buckler/left arm braced; Lancers retract spear axially (`-0.055` captain / `-0.068` follower) with both grips locked on `miniAxis`. No looping idle. |
| **C · Recovery + step** | Identical Mode B recovery, then at most **1 stepping member per Warband at a time**, preferring exposed front/flank slots (`rearScale = 0.50` Vanguard / `0.45` Lancer). Deterministic `footHash` choice before clearance: **Vanguard** `30% left / 30% right / 25% short backward / 15% hold`, sidestep `0.12–0.16` tile, backward `0.08–0.10` tile, `dur = 0.70 s`; **Lancer** `18% left / 18% right / 14% short backward / 50% hold`, sidestep `0.09–0.12` tile, backward `0.06–0.08` tile, `dur = 0.68 s`. Omits step if `t - squadCueAt + dur > rate - 0.12` (observable cadence only). Full direct sweep validation (`footSpace`); if blocked → hold (no retry, no push, no chain, no queue). |
| **D · Active guard** | Disables cosmetic melee stepping (feet planted). Ordinary A01 strike & recovery (no B extension). During valid engaged idle, independent deterministic per-member transitions (`0.30–0.44 s`) and irregular holds (`0.55–1.30 s`) across 4 compact upper-body guard postures. No yaw steering, no fake wind-ups. |
| **E · Minimal step** | Ordinary A01 strike & recovery (no B extension, no D loop). Single small lateral offset after individual completion: **Vanguard** `35% L / 35% R / 30% hold`, `0.08–0.11` tile, `0.55 s`; **Lancer** `25% L / 25% R / 50% hold`, `0.07–0.09` tile, `0.55 s`. Cheap bounded local check (`minimalStepClear`: `0.25` cap from fixed base, `stationSector`, range, `occupationOpen`, midpoint+endpoint `bodyGap` vs peers & enemy circles; no predictive weapon corridors, no chains, no retry). Preserves `protectBlade` and `captainLane` for committed strikes. |
| **Additional impact response** *(default Off)* | Hooks confirmed `actual > 0` outcomes in `resolveCombatAllyHit` and `removed > 0 && !defense.invulnerable` in `resolveCombatEnemyHit`. **Group-level coverage only** (matching Veilwards' squad/enemy damage identity; never fabricates a member-level victim or alters the damage pipeline). Restrained directional torso compression/recoil (`0.22 s`, capped against stacking, feet fixed, attenuated `1 - 0.65 * strike` during release, cleared on death/DBNO). |
| **HP visibility** *(default On)* | Consistently hides or shows field HP pills across **both** friendly (white-outlined) and enemy (red-outlined) sides in `drawFieldHealthPills()` without altering selection, targeting, health, or combat. |

---

## 4. Verification Matrix, Stage 1 Proof & Trace Parity

Full raw outputs: [matrix_report.json](matrix_report.json), [a01_parity.json](a01_parity.json), [perf_by_mode.json](perf_by_mode.json), [browser_report.json](browser_report.json).

### Stage 1 — Genuine Two-Sided Duel (Mode A, 1.10 Melee Reach, P01 Full Mode)
All 6 matchups ran with `trainingEnemyAttacks = true`, `trainingDummyInvincible = false`, `invulnerable = false`, `trainingDummy = false`, zero extra squads, zero beacon damage, P01 Meshy visuals (`mode: full`, `correctionScale: 0.8`, `occupationPreset: conservative`, `batchColorAttrs: 0`), and verified `observeEnemyOccupationTarget` → `recordEnemyOccupationStrike` → `sampleEnemyVisualCue` (`drive = 1.0`) → `drawEnemyVisual`:

| Matchup (Shield opening) | Ally HP (Start → End, Min Followers) | Enemy HP & Living Figures | Confirmed Hits (Ally / Enemy) | Max Dist at Enemy Attack |
|---|---:|---:|---:|---:|
| Vanguard vs **Swift** (3 @ 1.10×) | `185 → 180.7` (`4`) | `45 → 0.0` (`3 → 0`) | `2 / 2` | `1.0973` (< `1.10`) |
| Vanguard vs **Wisp** (2 @ 1.50×) | `185 → 167.2` (`4`) | `55 → 0.0` (`2 → 0`) | `3 / 4` | `1.0739` (< `1.10`) |
| Vanguard vs **Brute** (1 @ 1.80×) | `185 → 138.8` (**`3` — real casualty**) | `120 → 0.0` (`1 → 0`) | `5 / 6` | `1.0877` (< `1.10`) |
| Lancers vs **Swift** (3 @ 1.10×) | `169 → 164.3` (`4`) | `45 → 0.0` (`3 → 0`) | `2 / 2` | `1.0541` (< `1.10`) |
| Lancers vs **Wisp** (2 @ 1.50×) | `169 → 169.0` *(took 1 real hit, regenerated out-of-combat after defeat)* | `55 → 0.0` (`2 → 0`) | `2 / 1` | `1.0795` (< `1.10`) |
| Lancers vs **Brute** (1 @ 1.80×) | `169 → 147.6` (`4`) | `120 → 0.0` (`1 → 0`) | `3 / 3` | `1.0994` (< `1.10`) |

### Stage 2 — 2 Friendly × 3 Enemy × 5 Mode Matrix + Mirrored/Alternate Formations + Switches
- **30/30 matrix runs (`2 × 3 × 5`):** **100% bit-for-bit identical gameplay traces** within each matchup (roots, targets, command acceptance, attack/damage timing, casualties, HP, path counts, outcome). `maxFootCapDist ≤ 0.2463` across all modes; Mode `B` & `D` had `0` cosmetic step frames; Mode `C` had `maxConcurrentSteps ≤ 1` per Warband; Mode `B` & `C` had identical `bRecoveries` counts (`16` in Vanguard vs Brute, `6` in Vanguard vs Wisp).
- **25/25 mirrored & alternate formation runs** (`vanguard_balanced_normal`, `vanguard_shield_mirrored`, `lancer_spear_normal`, `lancer_spear_mirrored`, `lancer_balanced_normal` × `A`–`E`): **100% identical gameplay traces** across all 5 modes.
- **4/4 independent switch runs** (`Impact Off/On × HP On/Off` on Vanguard Shield vs Wisp Mode B): **100% identical gameplay traces**; confirmed group-level impulses (`maxAllyImp = 0.632`, `maxEnemyImp = 0.887`) only when `Impact On` (`0` when `Off`); HP pills (`240` ally / `146` enemy frames) only when `HP On` (`0 / 0` when `Off`).
- **Mode A vs Untouched A01 Live Encounter Parity ([a01_parity.json](a01_parity.json)):** **100% exact match** on both `gameplayTraceExactMatch` and `friendlyFootworkExactMatch` across `vanguard_shield_vs_wisp`, `vanguard_shield_vs_brute`, and `lancer_shield_vs_brute`. Common P01 enemy visual integration separates cleanly from friendly cosmetic behavior and reduces end-of-exchange draw calls (`48 → 27`) and triangles (`19,120 → 12,254`).
- **Directed edge-case checks & controls ([matrix_report.json](matrix_report.json)):**
  - Full Kael double jab peaked (`doubleJabPeaked: true`) in Lancer vs Brute before recovery began.
  - Mode B Stop & Move cancellation during active recovery (`stoppedInRec: true`, `movedInRec: true`).
  - Mode C blocked steps (`11`), visible backward steps (`6` across seeds 1–6), and Stop / Move / Retarget during active stepping all passed cleanly.
  - Variable timesteps + same-time redraws: `sameTimeDrift = 0` across 90 frames.
  - Repeated clean restarts across A–E: zero stale cues, fixed GPU batch capacity (`160` section batch cap, `64` contact cap across all 6 consecutive restarts).
  - Passive legacy regression control (`legacyOk: true`, 4 squads untouched) and original Archer regression control (`archerMainActions: 1`) preserved intact outside the duel.

### Existing Repository & Build Checks
- `python3 verify.py --test-name-pattern='RES-01|Archer Backup|Knight Regiment|Knight regiment|Training damage|Warband|Focused Mend'` ([scope9.log](scope9.log)): **29/31 pass** (exact same 2 inherited `RES-01` failures documented in A01 receipt; zero new failures).
- `node --test-reporter=tap tests/benchmark.test.mjs` ([bench9.log](bench9.log)): **32/32 pass**.
- `node tests/compare_batch1.mjs tests/fixtures/v4451` ([batch9.json](batch9.json)): **exact Batch 1 numerical parity**.
- `node tests/individual-animation.mjs` ([anim9.json](anim9.json)): **147/147 pass**.
- Untouched A01 clean-archive rebuild (`tests/miniature/dueling/rebuild.sh` from `c95592a460b421226d83ce357b344179220d4859`): **byte-for-byte match** (`2,739,764` bytes, SHA-256 `09f1d16d3018f4cf7163aad5b803be591de4927280754c7c4832ed69ce3f6296`).
- `tests/training-damage-containment.browser.mjs` ([contain9.log](contain9.log)): **BLOCKED / UNRUN in this VM** (`Cannot find module 'playwright-core'` in Node; Python Playwright was used for offline browser verification of the P04-C07 Solo HTML, and `src/engine/` was not modified).

### Offline Browser Coverage ([browser_report.json](browser_report.json))
Tested directly on the exact delivered `artifacts/P-VIS-03-P04-C07/Veilwards_P-VIS-03-P04-C07_Small_Duel_Solo.html` via `file://` with `offline = True` in headless Chromium (ANGLE SwiftShader software WebGL, emulated mobile touch):
- **Desktop `1280×720`**: PASS (`0` console/page errors, `0` external network requests; panel collapsed on open, expands cleanly, mode switches `A→B→C→D→E→A` hide A-only tuning in B–E, switches & repeated restarts & manual Stop/tap & camera controls verified) — [browser_desktop_collapsed.png](browser_desktop_collapsed.png), [browser_desktop_expanded.png](browser_desktop_expanded.png).
- **Phone Portrait `390×844` (emulated touch)**: PASS (`0` errors, `0` external requests, bar `374×74` and drawer `374×407` fit inside viewport, touch tap Mode C + Replay + battlefield tap verified) — [browser_portrait_390x844.png](browser_portrait_390x844.png).
- **Phone Landscape `844×390` (emulated touch)**: PASS (`0` errors, `0` external requests, bar `647×38` and drawer `640×250` fit inside viewport, touch tap verified) — [browser_landscape_844x390.png](browser_landscape_844x390.png).

---

## 5. Matched Warmed Duel Viewer Cost by Mode ([perf_by_mode.json](perf_by_mode.json))

Workload: **Vanguard Balanced vs Brute**, warmed `120` frames, then `5 reps × 150 active combat frames = 750 measured frames per mode` on Node Three.js host (`--expose-gc --max-semi-space-size=1`).

| Mode | CPU Median (ms) | CPU P95 (ms) | Enemy Occ Med (ms) | Draw Calls | Triangles | Alloc Traffic Proxy (KB / KB per frame) | Post-GC Live Heap Delta (KB) | Nav Reqs | Active Step Frames | Drops |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **A · Current** | `0.607` | `1.000` | `0.020` | `26.9` | `12,576` | `89,755.1` (`119.67`) | `+2,019.2` | `20` | `385` | `0` |
| **B · Recovery** | `0.576` | `0.934` | `0.021` | `26.9` | `12,576` | `78,319.1` (`104.43`) | `+1,824.5` | `20` | `0` | `0` |
| **C · Recovery + step** | `0.595` | `0.946` | `0.020` | `26.9` | `12,576` | `85,809.5` (`114.41`) | `+1,979.1` | `20` | `220` | `0` |
| **D · Active guard** | `0.544` | `0.890` | `0.020` | `26.9` | `12,576` | `79,709.8` (`106.28`) | `+1,828.8` | `20` | `0` | `0` |
| **E · Minimal step** | `0.583` | `0.966` | `0.020` | `26.9` | `12,576` | `82,761.8` (`110.35`) | `+1,974.1` | `20` | `110` | `0` |

- **Common Opponent Cost (`EN-VIS-INT-01-P01` vs legacy fallback in Mode A):** P01 full mode uses `5` active section batches (`5` rendered Brute parts, `1` contact piece, `0.020 ms/f` occupation controller) with `26.9` mean draw calls and `12,576` triangles (`0.607 ms` med), vs legacy enemy fallback at `31.8` draw calls and `13,450` triangles (`0.602 ms` med).
- **Measurement Limitations:** Node Three.js host CPU timings and `process.memoryUsage().heapUsed` per-frame positive increment proxy measure JS/Three scene-prep work and short-lived allocation traffic separately from post-GC live memory; they do **not** measure real GPU rasterization, physical phone FPS, thermal behavior, or 200-figure army-scale savings (deferred until a visual winner is selected).

---

## 6. Source Mapping, Identities & Reproducibility

### Source & Dependency Mapping (A01 vs P01)
- **Untouched baseline files:** `src/engine/*`, `build.py`, `tools/build_dueling.py`, `artifacts/P-VIS-03-P04-C06-A01/*`.
- **Ported verified P01 assets (`8925945657b25cea68ecfd46a680e502abafbe2c`):**
  - `src/assets/enemies/Veilwards_Swift_RigidSections.glb` — SHA-256 `bd6662722ae1670a50f5eb31a45dfef3c23ca8dfdddd61609306880a57c0ad23`
  - `src/assets/enemies/Veilwards_Wisp_RigidSections.glb` — SHA-256 `83010f33c5d111c46f3e7b91005d116a787f9b6ffab0676cc4dfd46ad2bf73df`
  - `src/assets/enemies/Veilwards_Brute_RigidSections.glb` — SHA-256 `6d2c37613ade82f4c7ebcd504aa3e9989889115f4ece0f29af97ebb4c175edb3`
  - `src/experiments/miniature/small_duel/p01_enemy_visual.part` — P01 `04c_enemy_visual_and_occupation.part` (adapted via `tools/build_small_duel.py` for flat Training terrain, optional group-level impact recoil when enabled, `growPaintedFigureBatch` `instanceColors=false`, `beginLooseMarch`/`stepLooseMarch`/`advanceFormationOffset`/`stepCoordinated` motion adapters, `observeEnemyOccupationTarget`, `recordEnemyOccupationStrike`, `drawEnemyVisual`, `drawFieldHealthPills`, and `updateEnemyOccupation`).
- **New isolated P04-C07 source inputs:**
  - `src/experiments/miniature/small_duel/modes.part` — Modes A–E, shared B/C recovery, C single-step planner, D active guard, E minimal lateral step, group-level impact response, event sink.
  - `src/experiments/miniature/small_duel/duel_ui.part` & `duel_ui.css` — Genuine two-sided duel setup, deterministic clean restart, compact collapsible control panel, preserved legacy passive & archer controls.
  - `tools/build_small_duel.py` — Extends `build_dueling` cleanly without altering prior builders.
  - `tests/miniature/small_duel/` — `rebuild.sh`, `host.mjs`, `verify_stage1_and_matrix.js`, `verify_a01_parity.mjs`, `measure_perf.mjs`, `browser_verify_and_film.py`.

### Exact Commits, Trees & Build Stamp

| Role | Commit | Git Tree |
|---|---|---|
| A01 executable | `c95592a460b421226d83ce357b344179220d4859` | `aa7aeca295169a179cbe15f793f962519d200f05` |
| A01 playable | `b72bdd0e8bdab3e8a62b7a75c81b7b4b73c0ccae` | `37e91142bea43ee10bda284126afd6d39b56857a` |
| A01 receipt used | `b201af6a212bdbbece21f3d193d950399c2b44f7` | `c2592699a21d6702a63d5b2ccd47ef8061d706ad` |
| EN-VIS-INT-01-P01 source | `8925945657b25cea68ecfd46a680e502abafbe2c` | `04c02d3586fb144329e6817e0b2ff395b480c36f` |
| EN-VIS-INT-01-P01 delivery (reference only, outside ancestry) | `396934cf92af0287b4c32a54fed1a7ac31603aa6` | `d0b22fe08496ed0425bc5204008be059cae1a9ae` |
| **P04-C07 executable** | `181a5c954327b5d5e96387ebb2447ffc3c35376b` | `18732fc18f5e8a933edffd5fd0ed746a64573f33` |
| **P04-C07 playable** | `802646d90d38ab495c10165828917b7c2e77e8fb` | `d8aa93fe46204def68071748cb22a5a835289056` |

- **Published Offline Solo HTML:** `artifacts/P-VIS-03-P04-C07/Veilwards_P-VIS-03-P04-C07_Small_Duel_Solo.html`
- **Byte count:** `3,090,719` bytes
- **SHA-256:** `65618754bf7e104f3922b80bddbe9eb1f2c80f557b59c3c99cbe8f89d26ea2c0`
- **Clean build stamp:** `const BENCHMARK_BUILD={"commit":"181a5c954327b5d5e96387ebb2447ffc3c35376b","dirty":false,"buildId":"P-VIS-03-P04-C07","runtimeTree":null};`

### Clean-Archive Rebuild & Verification Commands

```bash
# Clean-archive stamped rebuild and byte-for-byte parity check
work=$(mktemp -d)
bash tests/miniature/small_duel/rebuild.sh "$work/cand" 181a5c954327b5d5e96387ebb2447ffc3c35376b
cmp "$work/cand/dist/Veilwards_P-VIS-03-P04-C07_Small_Duel_Solo.html" \
    artifacts/P-VIS-03-P04-C07/Veilwards_P-VIS-03-P04-C07_Small_Duel_Solo.html
rm -rf "$work"

# Stage 1 + 2x3x5 matrix + mirrored formations + switches + timelines + directed tests
node tests/miniature/small_duel/host.mjs artifacts/P-VIS-03-P04-C07/Veilwards_P-VIS-03-P04-C07_Small_Duel_Solo.html \
    tests/miniature/small_duel/verify_stage1_and_matrix.js

# Mode A vs untouched A01 live encounter parity
node tests/miniature/small_duel/verify_a01_parity.mjs

# Matched warmed duel viewer CPU & allocation traffic by mode + common opponent cost
node tests/miniature/small_duel/measure_perf.mjs

# Offline browser verification (desktop 1280x720, portrait 390x844 touch, landscape 844x390 touch)
python3 tests/miniature/small_duel/browser_verify_and_film.py \
    artifacts/P-VIS-03-P04-C07/Veilwards_P-VIS-03-P04-C07_Small_Duel_Solo.html \
    evidence/P-VIS-03-P04-C07 --viewports-only
```

---

## 7. Known Limitations, Gaps & Open Decisions for Owner Review

- **Hardware / environment gaps (deferred, not passed):** No physical desktop GPU run, no physical Android/iOS phone touch or thermal run (browser checks used headless Chromium ANGLE SwiftShader + emulated touch viewports), and `tests/training-damage-containment.browser.mjs` was blocked in Node (`playwright-core` not installed in VM; `src/engine/` untouched).
- **Inherited items preserved unchanged:** Inherited `RES-01` (`2/31` in scoped gameplay), Kael contact lag, Spearman readiness, and A01's untouched behavior in Mode `A`.
- **Open visual decisions for the owner:**
  1. Against a genuinely fighting enemy (`EN-VIS-INT-01-P01`), does **Mode A (Current)** already feel alive at normal RTS zoom, or does sideways activity still feel disconnected?
  2. Between **Mode B (Recovery)** and **Mode C (Recovery + step)**, does the optional single grounded step justify its extra motion and complexity?
  3. Between **Mode B (Recovery)** and **Mode D (Active guard)**, is a quiet braced guard preferable to subtle upper-body guard variation during idle intervals at playing zoom?
  4. Between **Mode E (Minimal step)** and **Mode A**, is the simplified clearance trade-off (1 transient Shieldwall captain-lane proximity event) acceptable or unnecessary?
  5. Should **Additional impact response** (group-level directional recoil) be kept, tuned stronger for RTS readability, or dropped?
