# P-VIS-03 / P04-C06 — Dueling Footwork Owner Review Receipt

**Owner review only.** Viewer-local cosmetic footwork in isolated Training Solo (`P-VIS-03-P04-C06`) over the pinned C05 baseline (`429bdc49f92152514efd1a73ef1b8781021a619a`). No authoritative gameplay, balance, attack cadence, CORE, production/campaign, mounted/enemy animation, merge, or release changes.

- **Stamped standalone Solo playable**: [Veilwards_P-VIS-03-P04-C06_Dueling_Footwork_Solo.html](https://github.com/dorgesilas/Veilwards/blob/587ef867c15ed0209e5e1628f463387f2b7547d2/artifacts/P-VIS-03-P04-C06/Veilwards_P-VIS-03-P04-C06_Dueling_Footwork_Solo.html) (`2,737,570` bytes · SHA-256 `c81edbe2af08ab92c24bd52fc40fcb77f51e3113ba05cb62649bf9d0d2516c41`)
- **Executable commit**: [`375db7ba0441c12727b64b5b5970e77bae44d756`](https://github.com/dorgesilas/Veilwards/commit/375db7ba0441c12727b64b5b5970e77bae44d756) (tree `519017428835c7f78befaa7b2ae8f69954cbb9d9`)
- **Playable commit**: [`587ef867c15ed0209e5e1628f463387f2b7547d2`](https://github.com/dorgesilas/Veilwards/commit/587ef867c15ed0209e5e1628f463387f2b7547d2) (tree `a263b4931b6e25d7e65294674a3bbab63ac179ce`)
- **Binding contract**: [`scrolls/P-VIS-03/P04-C06/README.md`](https://github.com/dorgesilas/Veilwards/tree/9beba13bc35d97b961a3c788c05f0793450ad26d/scrolls/P-VIS-03/P04-C06) (CF-01 through CF-34)

---

## Owner test route & live controls

1. Download and open the standalone playable HTML directly offline in a desktop or mobile browser (zero network fetches required).
2. The viewer boots in Training Solo with the **Footwork** panel active at the stress default (`100%`, `1.20 s`, `0.12 tile`, `0.18 tile`) and all four Warbands (`1 Bran`, `2 Kael`, `3 Wren`, `4 Mira`) plus the six static mounted preview pairs (`Preview · on`).
3. Select `3 Wren` and click `Attack` (or tap an enemy) to observe circular-arc dueling steps around the target, lateral lead/weight-transfer/gather footwork, and planted pauses between volleys; zoom in closely with `+` / wheel / pinch to inspect captain 2-link leg IK versus ordinary follower coat-hem boots.
4. Select `1 Bran` or `2 Kael`, engage a target in `balanced`, `spear`, and `shield` formations (`Formation`), and verify both flank footwork and the preserved spacing behavior in tight Warband ranks.
5. Issue `March`, `Reverse`, `Stop`, and `Attack` mid-step and mid-pause to verify immediate Stop plant, fast-finish remainder handoff on accepted orders, and immediate plant on attack preparation.
6. Exercise the live **Footwork** panel sliders (mouse, keyboard arrows, and touch) and `Reset footwork`.

| Control | Range & Step | Default / Reset | Behavioral Contract (CF-30) |
|---|---|---|---|
| **Attempt** | `0%`–`100%`, step `5%` | `100%` | Probability per eligible recovery; `0%` disables all new footwork immediately |
| **Step time** | `0.30 s`–`2.40 s`, step `0.05 s` | `1.20 s` | Fixed visual seconds per uninterrupted step (replaces C05 relative speed); snapshotted at selection across outgoing, pause, and return |
| **Minimum** | `0.05`–`0.25 tile`, step `0.01` | `0.12 tile` | Initiating step lower bound; allows equal endpoints (`min === max`), keeps `min <= max`, never exceeds `0.25` |
| **Maximum** | `0.05`–`0.25 tile`, step `0.01` | `0.18 tile` | Initiating step upper bound; never relaxes the fixed `0.25 tile` displacement cap from the pre-footwork combat station |
| **Reset footwork** | Local button | `100%, 1.20 s, 0.12, 0.18` | Resets only the Footwork panel; battle `Reset` / `Reset + ridge` preserve their existing meanings |

---

## Executive summary: timing windows, natural double rate & crowded melee

### 1. Timing windows & natural double completion rate (CF-25, CF-26, CF-27)

- **Measured normal 1× combat cadence** (unmodified gameplay across Warband & Regiment, all roles, captains & followers):
  - Attack cycle (`prepToNextPrep`): **`2.00 s`**
  - Recovery-to-next-preparation idle windows:
    - Bow (captain & follower): `1.24–1.48 s` (median `1.36 s`; attack `0.64 s`)
    - Melee followers: `1.28–1.44 s` (median `1.40 s`; attack `0.56–0.60 s`)
    - Melee captains: `1.52–1.56 s` (median `1.52 s`; attack `0.48 s`)
- **Consequence under fixed `1.20 s` step + `0.40–0.60 s` planted pause (`>= 1.60 s` before return begins)**:
  - **100%** of normal-play idle windows are `>= 1.20 s`, so uninterrupted outgoing steps finish cleanly.
  - **0%** of normal-play idle windows are `>= 1.60 s` (maximum observed `1.56 s`). Doubles finish the `1.20 s` outgoing step, enter the planted pause, hold strictly planted (`pauseDrift = 0.000000`, zero traveling gait) for `0.04–0.36 s`, and are cleanly interrupted by the next attack's preparation (`plant`).
  - **Natural double completion rate in unmodified normal 1× play: `0%`** (`0` return attempts / `0` return starts / `0` return completions across all normal-play matched, 45 s, and natural scenarios). Attack cadence and readiness were strictly preserved per contract.
  - **Directed long-window double completion rate** (`setTrainingAttackSpeed(s, -0.75)` → ~8 s cycle, explicitly labeled as a directed harness in [`normal_play.json`](normal_play.json) and [`cf34_double.mp4`](cf34_double.mp4)): **`100%`** of paused doubles completed their full return (`11/11` in 45 s Wren Warband across all 5 slots; `3/3` in 45 s Bran captain).

### 2. Remaining crowded melee constraint (CF-28, CF-31)

- **Warband Shield (`45 s`, normal 1× play)** remains at **0 starts** without weakening any spacing invariant (`0.30` follower / `0.34` captain hard body floor, `0.464`/`0.422` melee lunge reserve):
  - **Vanguard Shield** (`89` attempts, `0` starts): rejections `body: 75`, `fourth: 14`; first blockers `peer[0->3]:body` (35), `peer[0->0]:body` (27), `prop:fourth` (14), `peer[0->2]:body` (13). Baseline formation pair separations are `0.2800` (`1–3`), `0.2824` (`0–2`), and `0.2876` (`3–4`, captain) — all strictly below the `0.30/0.34` body floor before any step starts.
  - **Lancer Shield** (`45` attempts, `0` starts): rejections `fixed: 27`, `body: 18`; first blockers `prop:fixed` (27), `peer[1->0]:body` (10), `peer[0->2]:body` (8). Pair `0–2` sits at `0.2868 < 0.30`, and slots `1` and `3` remain `localMoving`.
- **Adjacent Melee Warbands against 2 targets (`45 s`, `135` attempts)**: `1` measured start (`lancer#1:s3`, `0.1775` tile, finished `1/1`, `minClr = 0.3647`), `134` blocked (`body: 102`, `fourth: 26`, `cap: 6`) due to the `0.464`/`0.422` melee lunge reserve in tight balanced Warband ranks.
- **45 s Warband Pair trade-off vs C05**: In `P04-C06-long-on` (`pair`), Warband Vanguard and Lancer each record `2` finished steps vs C05's `29`/`22`. Once flank slots step outward (`0.14–0.18` tile) inside the fixed `0.25` displacement cap, subsequent outward steps hit `cap` while inward returns compress inside the `0.464` melee lunge reserve (`body`), whereas C05 had no fixed pre-footwork station cap and drifted progressively.
- **Ordinary Regiment (`mixed9`)**: Wider regiment spacing supports active melee dueling even in `crowd`: in `mixed9-long-on` (`45 s`), Vanguard `crowd` finishes `24/24` (`5` passive yields), Lancer `crowd` finishes `23/23` (`15` passive yields), and Archer `crowd` records `104` measured starts (`89` finished).

---

## Motion counts, normal play & named member timelines

Detailed per-run, per-drill, and per-slot tables: [counts.md](counts.md) · [drills.md](drills.md) · [spacing.txt](spacing.txt) · [metrics.md](metrics.md) · [normal_play.json](normal_play.json)

### Matched 10-drill suites & 45 s sustained suites (Warband `P04-C06` vs Regiment `mixed9`)

| Run | Role | Elig | Att | S / D | Res | Short | Out Meas | Out Zero | Out Fin | Pauses | Ret Att/St/Fin | Passive | Chains (1/2/3) | Max Base | Open |
|---|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---|---:|---|---:|---:|
| `P04-C05-ref` | vanguard | 164 | 148 | — | 34 | 0 | 34 | 0 | 29 | 0 | 0/0/0 | 4 | 32/0/2 | 0.0000 | 0 |
| `P04-C05-ref` | lancer | 152 | 138 | — | 19 | 0 | 19 | 0 | 17 | 0 | 0/0/0 | 5 | 16/1/2 | 0.0000 | 0 |
| `P04-C05-ref` | archer | 218 | 218 | — | 150 | 0 | 143 | 5 | 78 | 0 | 0/0/0 | 23 | 128/21/1 | 0.0000 | 2 |
| `P04-C06-zero` | all (V/L/A) | 534 | 0 | 0/0 | 0 | 0 | 0 | 0 | 0 | 0 | 0/0/0 | 0 | 0/0/0 | 0.0000 | 0 |
| `P04-C06-forty` | vanguard | 164 | 68 | 33/35 | 7 | 0 | 6 | 0 | 4 | 3 | 0/0/0 | 0 | 7/0/0 | 0.1699 | 1 |
| `P04-C06-forty` | lancer | 152 | 58 | 21/37 | 6 | 0 | 4 | 0 | 3 | 0 | 0/0/0 | 0 | 6/0/0 | 0.1779 | 2 |
| `P04-C06-forty` | archer | 218 | 62 | 41/21 | 52 | 5 | 47 | 0 | 20 | 8 | 0/0/0 | 5 | 47/5/0 | 0.1766 | 5 |
| `P04-C06-solo` | vanguard | 164 | 148 | 72/76 | 22 | 2 | 19 | 0 | 14 | 8 | 0/0/0 | 0 | 22/0/0 | 0.1747 | 3 |
| `P04-C06-solo` | lancer | 152 | 138 | 65/73 | 21 | 1 | 19 | 0 | 11 | 4 | 0/0/0 | 0 | 21/0/0 | 0.1779 | 2 |
| `P04-C06-solo` | archer | 218 | 218 | 77/141 | 125 | 4 | 107 | 4 | 50 | 30 | 0/0/0 | 0 | 125/0/0 | 0.1912 | 14 |
| `P04-C06-on` | vanguard | 164 | 148 | 72/76 | 23 | 1 | 19 | 0 | 14 | 8 | 0/0/0 | 0 | 21/2/0 | 0.1747 | 4 |
| `P04-C06-on` | lancer | 152 | 138 | 65/73 | 21 | 1 | 19 | 0 | 11 | 4 | 0/0/0 | 0 | 21/0/0 | 0.1779 | 2 |
| `P04-C06-on` | archer | 218 | 218 | 77/141 | 151 | 14 | 132 | 4 | 65 | 39 | 0/0/0 | 24 | 127/23/1 | 0.2236 | 15 |
| `P04-C06-long-on` | vanguard | 181 | 181 | 89/92 | 2 | 0 | 2 | 0 | 2 | 2 | 0/0/0 | 0 | 2/0/0 | 0.1699 | 0 |
| `P04-C06-long-on` | lancer | 137 | 137 | 74/63 | 2 | 0 | 2 | 0 | 2 | 0 | 0/0/0 | 0 | 2/0/0 | 0.1779 | 0 |
| `P04-C06-long-on` | archer | 230 | 230 | 90/140 | 93 | 4 | 89 | 0 | 76 | 50 | 0/0/0 | 13 | 83/5/5 | 0.2301 | 4 |
| `mixed8-ref` | V / L / A | 459 | 419 | — | 253 | 0 | 244 | 7 | 142 | 0 | 0/0/0 | 39 | 220/27/6 | 0.0000 | 2 |
| `mixed9-zero` | all (V/L/A) | 459 | 0 | 0/0 | 0 | 0 | 0 | 0 | 0 | 0 | 0/0/0 | 0 | 0/0/0 | 0.0000 | 0 |
| `mixed9-forty` | vanguard | 125 | 42 | 27/15 | 29 | 3 | 21 | 1 | 16 | 4 | 0/0/0 | 0 | 25/1/3 | 0.1411 | 7 |
| `mixed9-forty` | lancer | 122 | 64 | 27/37 | 48 | 12 | 36 | 2 | 17 | 10 | 0/0/0 | 9 | 40/5/3 | 0.1433 | 10 |
| `mixed9-forty` | archer | 212 | 64 | 43/21 | 59 | 3 | 50 | 0 | 22 | 8 | 0/0/0 | 3 | 54/5/0 | 0.1766 | 9 |
| `mixed9-solo` | vanguard | 125 | 103 | 45/58 | 46 | 4 | 33 | 2 | 21 | 4 | 0/0/0 | 0 | 46/0/0 | 0.2424 | 11 |
| `mixed9-solo` | lancer | 122 | 104 | 53/51 | 63 | 8 | 48 | 2 | 28 | 16 | 0/0/0 | 0 | 63/0/0 | 0.1480 | 13 |
| `mixed9-solo` | archer | 212 | 212 | 80/132 | 176 | 4 | 153 | 6 | 69 | 38 | 0/0/0 | 0 | 176/0/0 | 0.1827 | 17 |
| `mixed9-on` | vanguard | 125 | 103 | 45/58 | 46 | 5 | 33 | 2 | 21 | 4 | 0/0/0 | 0 | 45/1/0 | 0.2424 | 11 |
| `mixed9-on` | lancer | 122 | 104 | 53/51 | 69 | 10 | 53 | 2 | 31 | 19 | 0/0/0 | 9 | 58/9/2 | 0.1480 | 14 |
| `mixed9-on` | archer | 212 | 212 | 80/132 | 178 | 5 | 151 | 6 | 68 | 38 | 0/0/0 | 2 | 172/5/1 | 0.1912 | 21 |
| `mixed9-long-on` | vanguard | 161 | 160 | 77/83 | 52 | 9 | 50 | 0 | 50 | 17 | 0/0/0 | 5 | 47/5/0 | 0.2453 | 2 |
| `mixed9-long-on` | lancer | 161 | 161 | 91/70 | 65 | 21 | 62 | 0 | 62 | 25 | 0/0/0 | 18 | 51/9/5 | 0.2484 | 3 |
| `mixed9-long-on` | archer | 230 | 230 | 90/140 | 218 | 12 | 208 | 0 | 178 | 104 | 0/0/0 | 0 | 218/0/0 | 0.2407 | 10 |

### Normal-play 45 s scenarios & directed long-window scenarios (`normal_play.json`)

| Scenario (45 s) | Attempts | S / D | Res (Short) | Out Meas / Fin | Pauses | Ret Att/St/Fin | Passive | Min Clr | Max Base | Max Radial Err |
|---|---:|---|---:|---|---:|---|---:|---:|---:|---:|
| `wren_1target_45s` (normal 1×, 5 slots) | 115 | 45/70 | 74 (9) | 72 / 64 | 36 | 0 / 0 / 0 | 14 | 0.3400 | 0.2478 | `8.88e-16` |
| `adjacent_melee_2targets_45s` (normal 1×, 6 slots) | 135 | 62/73 | 1 (0) | 1 / 1 | 0 | 0 / 0 / 0 | 0 | 0.3647 | 0.1775 | `6.66e-16` |
| `warband_shield_vanguard_45s` (normal 1×, 4 slots) | 89 | 45/44 | 0 (0) | 0 / 0 | 0 | 0 / 0 / 0 | 0 | — | 0.0000 | `0` |
| `warband_shield_lancer_45s` (normal 1×, 2 slots) | 45 | 29/16 | 0 (0) | 0 / 0 | 0 | 0 / 0 / 0 | 0 | — | 0.0000 | `0` |
| `directed_long_window_wren_45s` (harness `-0.75`, 5 slots) | 30 | 11/19 | 20 (2) | 20 / 19 | 11 | 11 / 11 / 11 | 5 | 0.3400 | 0.2390 | `4.44e-16` |
| `directed_long_window_bran_45s` (harness `-0.75`, captain) | 5 | 2/3 | 5 (0) | 5 / 5 | 3 | 3 / 3 / 3 | 0 | — | 0.1651 | `4.44e-16` |

### Sample named member timelines (`normal_play.json`, 40 ms ticks)

- **`archer#2:s2` (`directed_long_window_wren_45s`)**: `t=0.64 s` `out_start` (double, right, `0.1286` tile, 1 link) → `t=1.84 s` `out_end` (`finish`, `1.20 s`, paused) → `t=2.36 s` `ret_start` (`0.52 s` planted pause, `0.1286` tile) → `t=3.56 s` `ret_end` (`finish`, `1.20 s`); `t=16.64 s` `out_start` (double, `0.1408`) → `t=17.88 s` `out_end` (`1.24 s`, paused) → `t=18.32 s` `ret_start` (`0.44 s` pause) → `t=19.52 s` `ret_end` (`1.20 s`); `t=24.56 s` single `0.1236` (`1.24 s`, holds endpoint).
- **`archer#2:s4` (Wren captain, `directed_long_window_wren_45s`)**: `t=8.64 s` `out_start` (`0.1200`, 3-link chain) → `t=8.76 s` `out_end` (`body` mid-arc abort, `0.008` tile); `t=16.68 s` `out_start` (double, `0.1279`, 2-link chain) → `t=17.92 s` `out_end` (`finish`, `1.24 s`, paused) → `t=18.40 s` `ret_start` (`0.48 s` pause) → `t=19.60 s` `ret_end` (`finish`, `1.20 s`).
- **`vanguard#0:s4` (Bran captain, `directed_long_window_bran_45s`)**: `t=8.52 s` single (`0.1656`, `1.24 s`, holds endpoint); `t=16.52 s` double (`0.1685`) → `17.76 s` pause (`0.40 s`) → `18.16 s` return → `19.36 s` finish (`1.20 s`); `t=24.52 s` double (`0.1593`) → `25.76 s` pause (`0.52 s`) → `26.28 s` return → `27.48 s` finish (`1.20 s`).

### Directed contract verification (`directed.log`, 95/95 assertions)

Verified deterministically in [`tests/miniature/dueling/directed.js`](../../tests/miniature/dueling/directed.js) ([directed.log](directed.log)):
- 50/50 single/double Bernoulli balance over 1,000 independent stable keys (within tolerance) and deterministic repeat parity.
- Uninterrupted single holding endpoint; left and right full doubles with `0.40–0.60 s` planted pause and `1.20 s` return; radial preservation to `<= 1e-12`.
- Obstructed return skipping cleanly (`occupied` / `body`) and holding station with zero push, no alternate destination, no retry, and no deferred return; late moving blocker aborting active return safely.
- Fixed `0.25` base displacement cap enforced across successive same-side steps and passive shifts, inward directional bias as headroom shrinks, shortened initiating steps preserving `>= min`.
- 2-link and 3-link coordinated same-unit outward chains, 4th-link rejection, simultaneous disjoint chains, attack/busy/cooldown protection, `0.5 s` passive cooldown, cross-unit non-yielding across same-type adjacent squads.
- Accepted `Move` / `Reverse` / `Attack` fast-finish (`2×` walking rate, dropping pending pause/return), immediate `Stop` plant, immediate pause-handoff on accepted order, rejected & queued order preservation, immediate attack-preparation plant and facing priority, snapshotted `stepTime` across live slider edits, same-time `dt=0` redraw invariance (102 active/paused frames), healer/enemy exclusion, death/removal/regrowth/slot-reuse/reset cleanup, and 20 Hz / 40 Hz / irregular clock stability.
- Ordinary command handoff latency ([metrics.md](metrics.md), [orders.log](orders.log)): C06 `50/50/50 ms` (ordinary), `50/50/50 ms` (slowest `2.40 s`, `0.25` tile), `25/25/25 ms` (fastest `0.30 s`, `0.05` tile) vs C05 `50/75/75 ms`.

---

## CF-34 Trial B: Weight-transfer leg animation & rig limits

Detailed biomechanical data: [cf34_warband.json](cf34_warband.json) · [cf34_regiment.json](cf34_regiment.json) · [`tests/miniature/dueling/verify_cf34.js`](../../tests/miniature/dueling/verify_cf34.js)

### Implementation & comparison vs C05 baseline

- **C05 baseline (`baseline_audit.js`)**: Archers had `m.guarding` falsy so `guardGait` skipped lateral gait (`supportDriftRatio = 0.992–0.998`); melee followers slid at `0.73–0.92` of root speed.
- **C06 Trial B (`weight.part`)**: Progress-driven 3-phase lateral step (`lead` `u ∈ [0, 0.36]`, double-support `shift` `u ∈ (0.36, 0.68]`, trailing-foot `gather` `u ∈ (0.68, 1.00]`) using only existing `miniBoots`, `captainLegs`, `beltFrame`, and `miniRoot` matrices (zero new geometry, joints, batches, or pools). Lead foot mirrors automatically on return (`+1 ↔ -1`). Walking oscillation and whole-body bounce are suppressed during dueling steps. Terrain slope offset conforms grounded boots smoothly.

| Rig & Case | Dist | Lead (`out → ret`) | Out `lead` Support Drift Ratio | Out `shift` Support / Lead Drift Ratio | Out `gather` Support Drift Ratio | Planted Pause Drift | Max Leg Seg / Coat Spread |
|---|---:|---|---:|---|---:|---:|---:|
| Wren captain (`s4`, 2-link IK) | 0.15 | `+1 → -1` | `0.056` | `0.039 / 0.034` | `0.053` | **`0.000000`** | leg `0.0693` |
| Wren captain (`s4`, 2-link IK) | 0.18 | `-1 → +1` | `0.056` | `0.382 / 0.243` | `0.060` | **`0.000000`** | leg `0.0699` |
| Kael captain (`s4`, 2-link IK) | 0.15 | `+1 → -1` | `0.110` | `0.076 / 0.067` | `0.104` | **`0.000000`** | leg `0.0669` |
| Kael captain (`s4`, 2-link IK) | 0.18 | `-1 → +1` | `0.110` | `0.410 / 0.260` | `0.119` | **`0.000000`** | leg `0.0675` |
| Bran captain (`s4`, 2-link IK) | 0.15 | `+1 → -1` | `0.198` | `0.138 / 0.123` | `0.191` | **`0.000000`** | leg `0.0671` |
| Bran captain (`s4`, 2-link IK) | 0.18 | `-1 → +1` | `0.202` | `0.456 / 0.286` | `0.214` | **`0.000000`** | leg `0.0678` |
| Warband followers (`s0`, `size=0.80`) | 0.12 | `+1 → -1` | `0.027–0.081` | `0.951–0.953 / 0.824–0.831` | `0.028–0.083` | **`0.000000`** | coat `0.093` |
| Warband followers (`s0`, `size=0.80`) | 0.18 | `-1 → +1` | `0.222–0.272` | `1.184–1.190 / 1.184–1.190` | `0.108–0.169` | **`0.000000`** | coat `0.093` |
| Regiment followers (`s0`, `size=1.00`) | 0.12 | `+1 → -1` | `0.032–0.116` | `0.611–0.625 / 0.485–0.507` | `0.032–0.120` | **`0.000000`** | coat `0.093` |
| Regiment followers (`s0`, `size=1.00`) | 0.18 | `-1 → +1` | `0.040–0.147` | `1.163–1.175 / 1.046–1.050` | `0.041–0.152` | **`0.000000`** | coat `0.093` |

- **Tiny passive yields (`0.025` tile)**: `maxLift = 0.00497` (~23% of full step lift), `maxSpread = 0.030–0.0375` — scaled cleanly without exaggerated hops.
- **Mid-step interruption settle**: Exponential blend settles cleanly (`beforeLift 0.0217 → after1Lift 0.0071`, `beforeRX 0.0469 → after1RX 0.0247`, `settled: true`), zero snap.
- **Honest rig limits identified (Trial B)**:
  1. **Ordinary followers (`miniBoots` without leg cylinders)**: Followers lack thigh/shin cylinders; boots tuck beneath a `0.074`-radius coat hem (`y=0.096`). Single-support (`lead` and `gather`) achieves `88–97%` grounded support at `d=0.12`, but during wide double-support (`shift`), boot-to-body spread is bounded to `maxRel = 0.062` local (`0.093` boot center) so boots do not visibly detach beyond the coat skirt. That clamp causes residual double-support drift (`0.485–0.953` at `d=0.12`, `1.046–1.190` at `d=0.18`), most pronounced on `0.80`-scale Warband followers. Eliminating double-support clamp drift on followers at `0.15–0.18` tile would require articulated follower legs, which are out of scope for Trial B.
  2. **Captain 2-link leg reach (`L = 0.056` per link)**: At `d=0.15`, both single- and double-support stay well inside leg reach (`0.034–0.198`, pure rotational yaw pivot of staggered stance on the circular arc). At `d=0.18`, double-support `shift` touches `maxRel = 0.082` (`0.243–0.456`) to prevent leg tearing.
  3. **No upper-body lateral Z-roll (`wfRoll = 0`)**: Lateral `beltFrame` Z-roll was tested and removed because tilting the torso sideways shifted Bran's sword outside `captainLane`'s planar sweep assumption (`0.1211 < 0.125` in `ranks.js`) and would perturb Wren's `vertical < 2e-6` longbow check (`sockets.js`).

### Facing reversals & independent matrix bearings

- **Facing reversals (`>0.025 rad`, [spacing.txt](spacing.txt)) decreased across every matched and long suite vs C05**:
  - Warband matched: `497 → 385` (`-22.5%`); Warband 45 s long: `648 → 629` (`-2.9%`)
  - Regiment matched: `522 → 423` (`-19.0%`); Regiment 45 s long: `791 → 683` (`-13.7%`)
- **Independent body & weapon matrix bearings ([metrics.md](metrics.md), 160 samples)**: Bow release max error `0.00°` (C05 `0.00°`), melee body max error `19.96°` (C05 `19.65°`), melee weapon max error `49.27°` (C05 `49.27°`).
- **Wren bow clearance ([wood.jsonl](wood.jsonl), 3,366 spans)**: `wood = 0.00667`, `string = 0.01417`, `terrain = 0.01313`, `contact = {}`, `support = 3.61e-7`, `nock = 3.52e-7`, `gripX = 1.86e-7` (zero regression vs C05).

---

## Visual proof clips & browser screenshots

All 8 clips are normal-speed, side-by-side `P04-C05` (left) vs `P04-C06` (right) software-rendered (Three.js headless Node software rasterizer + FFmpeg H.264) comparisons with scene labels, timestamps, and member IDs ([videos.log](videos.log), [film.js](film.js), [encode.py](encode.py)). Directed harness scenes are explicitly labeled in the clip headers and below:

| Clip | Framing & Mode | What It Demonstrates |
|---|---|---|
| [field.mp4](field.mp4) (`150 f @ 25 fps`, 6.0 s) | RTS overview · normal 1× play | Natural Warband field engagement comparing C05 and C06 circular arcs, 1.20 s cadence, and pauses |
| [bow.mp4](bow.mp4) (`150 f @ 25 fps`, 6.0 s) | Close zoom · normal 1× play | Wren & Archer Warband circular-arc steps, passive yield, planted bow volleys, and CF-34 lead/gather |
| [melee.mp4](melee.mp4) (`150 f @ 25 fps`, 6.0 s) | Close zoom · normal 1× Regiment (`mixed8`/`mixed9`) | Natural melee arc steps, 2-link passive yielding, and planted melee attacks |
| [double_jab.mp4](double_jab.mp4) (`150 f @ 25 fps`, 6.0 s) | Close zoom · normal 1× play | Kael captain heavy/double-jab planted attacks with preserved spear grip sockets and weapon lane |
| [interrupt.mp4](interrupt.mp4) (`90 f @ 40 fps`, 2.25 s) | Close zoom · directed order/prep scene | Mid-step interruption by accepted order fast-finish, Stop plant, and preparation plant without snapping |
| [cf34_double.mp4](cf34_double.mp4) (`105 f @ 25 fps`, 4.2 s) | Close zoom · **directed long-window harness (`-0.75`)** | Full outward `1.20 s` step, `0.48 s` strictly planted pause (`pauseDrift = 0`), and mirrored `1.20 s` return leg |
| [blocked_return.mp4](blocked_return.mp4) (`90 f @ 25 fps`, 3.6 s) | Close zoom · **directed long-window harness (`-0.75`)** | Origin occupied during pause → clean return skip, holding current legal station without pushing or retrying |
| [crowded_shield.mp4](crowded_shield.mp4) (`100 f @ 25 fps`, 4.0 s) | Close zoom · normal 1× play | Crowded Warband Shield formation (`0.2800–0.2876 < 0.30/0.34`): zero movement preserved without weakening spacing |

**Offline Chromium + SwiftShader screenshots** ([browser.log](browser.log), [browser.py](browser.py)):
- Desktop `1024×768`: [field1024.png](field1024.png) · [tuning1024.png](tuning1024.png)
- Portrait mobile `390×844` (emulated touch): [field390.png](field390.png) · [tuning390.png](tuning390.png) · [alpha390.png](alpha390.png)
- Landscape mobile `844×390` (emulated touch): [field844.png](field844.png) · [tuning844.png](tuning844.png) · [bravo844.png](bravo844.png)

---

## Regression, browser & engine verification

### Authority parity & miniature regressions ([regress.log](regress.log), [matched.log](matched.log), [long.log](long.log), [orders.log](orders.log))

- **100% authority byte-for-byte parity vs `P04-C05` / `mixed8`** across all 8 matched variants (`zero`, `forty`, `solo`, `on` for Warband & Regiment), both 45 s long runs, all 3 command trials (`ordinary`, `slowest`, `fastest`), 12 recovery cases ([recovery.jsonl](recovery.jsonl)), 5 C10 authority/motion/field streams (`sim`, `rows.json`, `motion.json`, `field.json`, `authority.ndjson`), and Warband/Regiment articulation replays ([replay.txt](replay.txt), [mixed9-replay.txt](mixed9-replay.txt)). Zero gained, lost, or delayed gameplay actions.
- **Miniature geometry, socket, clearance & control checks**:
  - [ranks.jsonl](ranks.jsonl) (6 rank/formation cases, `unsafe: 0`, Bran balanced min clearance `0.12513 > 0.125`)
  - [ranged.jsonl](ranged.jsonl) (8 ranged cases) · [lifecycle.jsonl](lifecycle.jsonl) (6 lifecycle cases)
  - [performance.jsonl](performance.jsonl) (24 attack & on-shaft socket cases via `correction/sockets.py`, `ground = 6.02e-9`, `slide = 0`, `worst = 4.29e-7`, Wren `vertical = 0`)
  - [slots.json](slots.json) (64 static preview configurations) · [wood.jsonl](wood.jsonl) (3,366 Wren bow spans) · [P04-C06-arms.jsonl](P04-C06-arms.jsonl) · [P04-C06-focus.gz](P04-C06-focus.gz)
  - Host touch/pinch/healing controls (`healer/controls.js`): passed at `800×600`, `390×844`, `844×390` (0 pinch orders, 15 pairs, reset passed).
  - Departure guard drills on `mixed9` ([mixed9-guards.txt](mixed9-guards.txt)): all 8 drills (`left`/`right`/`single`/`tie` × `vanguard`/`lancer`) record `ground: 0, plant: 0`.
  - Neighbor isolation ([neighbors.log](neighbors.log), [mixed-neighbors.log](mixed-neighbors.log)): `paths: 0` across all 4 Warband & Regiment checks (`blockedBy: 4 / 3` Warband, `38 / 14` Regiment).

### Core engine & offline browser suites

- **Offline browser (`browser.py`, Playwright Google Chrome + SwiftShader)**: Loaded exact stamped HTML offline via `set_content` with `0` network requests, `0` page errors, `0` console errors across `1024×768` (mouse), `390×844` (emulated touch), and `844×390` (emulated touch). Verified role selection, orbit, RTS, Attack, Stop, March, Alpha/Bravo preview count cycles, Bow, all 4 Footwork sliders (endpoints, ordering/equality, numeric labels, local reset, event containment), and battle Reset.
- **Engine suites**:
  - [anim9.json](anim9.json): `147/147` checks passed (`tests/individual-animation.mjs`)
  - [bench9.log](bench9.log): `32/32` passed (`tests/benchmark.test.mjs`)
  - [batch9.json](batch9.json): exact equality with `tests/fixtures/batch1-comparison.json`
  - [contain9.log](contain9.log): `7/7` passed (`tests/training-damage-containment.browser.mjs`, real headless Chrome)
  - [scope9.log](scope9.log): **`29/31`** (`verify.py` scoped gameplay) with the exact two inherited RES-01 failures (rescue priority on arrival and ordinary attack committed en route).

### Inherited limitations & missing coverage

- **Inherited limitations (unchanged from C04/C05)**: RES-01 `2/31` scoped failures; Spearman readiness `570 ms` vs `450 ms` expected; Kael heavy contact trails damage by `240–247 ms` and light peaks by `104–120` / `264–280 ms`; boots can intersect steep ridge edges; Mira's targeting policy is unchanged; separate captain twitch and Wren arm/bow silhouette investigations remain untouched.
- **Superseded legacy expectations**: `tests/miniature/captains/performance.js` was superseded in C09 by `tests/miniature/correction/sockets.py` (`dist/sockets.js`) for Kael's on-shaft spear grip offsets; both `P04-C05` and `P04-C06` match on `dist/sockets.js`. Intentional visual diffs vs disabled/C05 builds are curved-arc stations, 1.20 s step timing, planted pause state, and CF-34 leg transforms.
- **Coverage boundary / missing coverage**:
  - Verified in headless Node software Three.js host + Playwright Google Chrome with SwiftShader software WebGL + emulated mobile touch.
  - **Not tested**: physical phone or tablet, hardware GPU real-time FPS or mobile thermal throttling, live multiplayer/network transport, or the full ~1,100-test gameplay regression suite beyond the scoped engine run.

---

## Performance & density (200 infantry, 0 & 6 static mounted pairs)

Full tables & raw runs: [cost.md](cost.md) · [stress.jsonl](stress.jsonl) · [cost.py](cost.py) · [work.log](work.log)

Software Three.js host (Node 22, 40 captains + 160 followers = 200 visible, 45 warmup + 150 measured updates, both forward and reverse process orders, separate `--trace-gc-nvp` allocation pass):

| Mode | Mounts | Build | Run 1 CPU med / p95 (ms) | Run 2 CPU med / p95 (ms) | Alloc (MiB) | Calls | Triangles | Wrists | Drops/Bow/Paths |
|---|---:|---|---:|---:|---:|---:|---:|---:|---|
| `idle` | 0 | P04-C05 / P04-C06 | `3.43/7.37` vs `3.75/7.77` | `3.17/4.67` vs `3.42/6.19` | `215.9` → `225.5` | 144 | 233,160 | 80/80 | `0/0/0` |
| `motion` | 0 | P04-C05 / P04-C06 | `3.74/7.52` vs `4.31/10.61` | `3.35/6.36` vs `3.83/7.21` | `197.1` → `205.7` | 144 | 233,160 | 80/80 | `0/0/0` |
| `fire` | 0 | P04-C05 / P04-C06 | `5.94/8.65` vs `8.04/12.41` | `6.02/9.48` vs `13.19/23.45` | `297.0` → `372.1` | 349 | 306,120 | 80/80 | `0/0/0` |
| `crowd` | 0 | P04-C05 / P04-C06 | `5.14/7.53` vs `7.39/12.85` | `5.01/7.54` vs `6.80/13.84` | `192.4` → `234.4` | 349 | 306,120 | 80/80 | `0/0/0` |
| `maximum` | 0 | P04-C05 / P04-C06 | `4.86/7.64` vs `6.05/8.32` | `5.24/6.59` vs `6.21/7.61` | `214.6` → `227.7` | 349 | 306,120 | 80/80 | `0/0/0` |
| `idle` | 6 | P04-C05 / P04-C06 | `3.10/4.39` vs `3.40/6.27` | `3.19/5.62` vs `3.51/7.83` | `222.1` → `235.7` | 160 | 239,128 | 80/80 | `0/0/0` |
| `motion` | 6 | P04-C05 / P04-C06 | `3.44/6.68` vs `3.69/7.31` | `3.16/6.21` vs `3.80/6.60` | `201.5` → `206.7` | 160 | 239,128 | 80/80 | `0/0/0` |
| `fire` | 6 | P04-C05 / P04-C06 | `6.11/9.58` vs `7.38/10.31` | `5.90/7.78` vs `7.50/10.77` | `296.4` → `383.2` | 365 | 312,088 | 80/80 | `0/0/0` |
| `crowd` | 6 | P04-C05 / P04-C06 | `5.00/6.66` vs `6.11/8.40` | `4.96/6.17` vs `6.10/7.86` | `196.6` → `242.8` | 365 | 312,088 | 80/80 | `0/0/0` |
| `maximum` | 6 | P04-C05 / P04-C06 | `5.44/7.17` vs `5.96/7.59` | `5.07/6.84` vs `5.50/7.77` | `209.0` → `227.6` | 365 | 312,088 | 80/80 | `0/0/0` |

- **Geometry, calls, triangles & pools**: Identical between C05 and C06 (`144 / 233,160` idle/motion, `349 / 306,120` firing without mounts; `160 / 239,128` and `365 / 312,088` with 6 mounts). Sleeves `800/840`, palms `160/400`, **wrists `80/80`** (zero headroom, no overflow). Zero drops, bowDrops, or path requests.
- **Measured CPU & allocation trade-off**: In 6-mount steady runs, C06 adds `+1.27 to +1.60 ms` median CPU in `fire`, `+1.11 to +1.14 ms` in `crowd`, and `+0.43 to +0.52 ms` in `maximum` (`100%, 2.40 s, 0.25 tile`), with a noisy Run 2 tail spike in 0-mount `fire` (`13.19 / 23.45 ms`). Whole-run V8 GC trace allocations rose `+42 to +87 MiB` in 200-figure `crowd`/`fire` due to 4-segment curved-arc clearance evaluation and per-figure weight-transfer trig over 195 × 200 updates (scratch objects/typed arrays are reused, zero per-frame mesh allocation). This CPU/allocation overhead in dense 200-figure firing remains a trade-off for owner review.
- **Bounded sweep work ([work.log](work.log))**: Warband shield combat recorded `106` proposals and `386` peer checks (maxima `2` plans, `10` peer checks, `3` participants); Regiment recorded `129` proposals and `515` peer checks (maxima `2` plans, `16` peer checks, `3` participants).

---

## Build identities & reproduction

Branch `experiment/p-vis-03-p04-c06` starts cleanly at the pinned C05 playable commit (`429bdc49f92152514efd1a73ef1b8781021a619a`). Prior builders (`build_footwork.py`, `build_refinement.py`) and historical artifacts remain unmodified. Documentation and receipt commits are kept outside implementation ancestry.

| Checkpoint | Commit | Tree |
|---|---|---|
| Pinned C05 executable | `22cb9a47096cb6c167906fd55b4ab5f912b0a692` | `f9003bec3553ccdc528375d2f69b9974f613db02` |
| Pinned C05 playable | `429bdc49f92152514efd1a73ef1b8781021a619a` | `8b6ecbb98b6706f1287c18556b3785ec86acf964` |
| C06 CP1 (Baseline audit) | `83282211847cdffec0362e9c4d431c35c224f247` | `23515d4c6d21b64152a0b37efc6666871b4f9c17` |
| C06 CP2 (Dueling arcs, timing, returns, yielding) | `e82adccdbb211856a5abd441f6e8a59c38725985` | `1e6e35692b51fffe46fd6d0ea9f17a8d9b012f18` |
| C06 CP3 (CF-34 weight transfer & harnesses) | `7566ed5bf03ca187cf2a6daf7c88392bd510392d` | `f4548eef445621944d9694d928beea41d3e2a77e` |
| **[C06 Final Executable](https://github.com/dorgesilas/Veilwards/commit/375db7ba0441c12727b64b5b5970e77bae44d756)** | `375db7ba0441c12727b64b5b5970e77bae44d756` | `519017428835c7f78befaa7b2ae8f69954cbb9d9` |
| **[C06 Playable Artifact](https://github.com/dorgesilas/Veilwards/commit/587ef867c15ed0209e5e1628f463387f2b7547d2)** | `587ef867c15ed0209e5e1628f463387f2b7547d2` | `a263b4931b6e25d7e65294674a3bbab63ac179ce` |

- **Build ID**: `P-VIS-03-P04-C06`
- **Byte count**: `2,737,570` bytes
- **SHA-256**: `c81edbe2af08ab92c24bd52fc40fcb77f51e3113ba05cb62649bf9d0d2516c41`
- **Embedded source stamp**: `BENCHMARK_BUILD={"commit":"375db7ba0441c12727b64b5b5970e77bae44d756","dirty":false,"buildId":"P-VIS-03-P04-C06","runtimeTree":null}`
- **Byte-for-byte parity**: Two independent clean-archive builds outside Git ([build.log](build.log)), the tested `dist/` HTML, the checked-in `artifacts/P-VIS-03-P04-C06/` HTML, and the independently fetched remote GitHub blob match byte for byte.
- **Receipt commit & tree**: Resolve via the first command below (and recorded in the delivery message).

### Clean stamped rebuild

Requires Bash, Python 3.12, Node 22+, Google Chrome / Chromium with Playwright, FFmpeg, and DejaVu Sans. Run from the repository root on `experiment/p-vis-03-p04-c06`:

```bash
D=evidence/P-VIS-03-P04-C06
U=tests/miniature/dueling
git log -1 --diff-filter=A --format='%H %T' -- "$D/README.md"
work=$(mktemp -d)
bash "$U/rebuild.sh" "$work/candidate" 375db7ba0441c12727b64b5b5970e77bae44d756
cmp "$work"/candidate/dist/*P04-C06*.html artifacts/P-VIS-03-P04-C06/Veilwards_P-VIS-03-P04-C06_Dueling_Footwork_Solo.html
sha256sum artifacts/P-VIS-03-P04-C06/Veilwards_P-VIS-03-P04-C06_Dueling_Footwork_Solo.html
```

### Reproduce all checks & evidence

With `dist/three`, `dist/mixed7.html`, `dist/Veilwards_P-VIS-03-P04-C05_Combat_Footwork_Refinement_Solo.html`, and the clean stamped `dist/Veilwards_P-VIS-03-P04-C06_Dueling_Footwork_Solo.html` prepared:

```bash
D=evidence/P-VIS-03-P04-C06
T=tests/miniature
U=$T/dueling
host() { node "$T/healer/host.mjs" "$@"; }

PYTHONPATH=tools python3 -B "$D/mixed.py"
bash "$U/matched.sh" > "$D/matched.log" 2>&1
bash "$U/long.sh" > "$D/long.log" 2>&1
bash "$U/orders.sh" > "$D/orders.log" 2>&1
host P04-C06 "$U/directed.js" > "$D/directed.log"
host P04-C06 "$U/verify_cf34.js" > "$D/cf34_warband.json"
host mixed9 "$U/verify_cf34.js" > "$D/cf34_regiment.json"
host P04-C06 "$D/normal_play.js" > "$D/normal_play.json"
host P04-C06 "$D/neighbors.js" > "$D/neighbors.log"
host mixed9 "$D/neighbors.js" > "$D/mixed-neighbors.log"
{ host P04-C06 "$D/work.js"; host mixed9 "$D/work.js"; } > "$D/work.log"
host P04-C05 "$D/bearings.js" > "$D/P04-C05-bearings.jsonl"
host P04-C06 "$D/bearings.js" > "$D/P04-C06-bearings.jsonl"
python3 "$D/measure.py"
bash "$D/regress.sh" > "$D/regress.log" 2>&1
bash "$U/engine.sh" "$D"
python3 "$D/browser.py" > "$D/browser.log" 2>&1
bash "$D/film.sh"
python3 "$D/cost.py"
python3 "$D/cost_table.py" > "$D/cost.md"
```

Compressed matched & sustained streams are retained alongside this receipt for table recomputation without rerunning fights: [P04-C06-on.gz](P04-C06-on.gz) · [mixed9-on.gz](mixed9-on.gz) · [P04-C06-solo.gz](P04-C06-solo.gz) · [mixed9-solo.gz](mixed9-solo.gz) · [P04-C06-long-on.gz](P04-C06-long-on.gz) · [mixed9-long-on.gz](mixed9-long-on.gz).

**Stopped for owner review.** Final tuning, acceptance, freeze, and integration remain open.
