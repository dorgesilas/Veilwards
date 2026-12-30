# P-VIS-03 / P04-C06-A01 — Melee Footwork Correction Owner Review Receipt

**Owner review only.** Continuation from C06 executable commit [`375db7ba0441c12727b64b5b5970e77bae44d756`](https://github.com/dorgesilas/Veilwards/commit/375db7ba0441c12727b64b5b5970e77bae44d756) on branch `experiment/p-vis-03-p04-c06-a01` (keeping superseded C06 playable and receipt commits out of implementation ancestry). Viewer-local cosmetic clearance correction in isolated Training Solo only; no gameplay, balance, attack cadence, CORE, arm articulation, leg rig, mounted, healer, networking, pathfinding, merge, or release changes.

- **Stamped standalone Solo playable**: [Veilwards_P-VIS-03-P04-C06-A01_Dueling_Footwork_Solo.html](https://github.com/dorgesilas/Veilwards/blob/b72bdd0e8bdab3e8a62b7a75c81b7b4b73c0ccae/artifacts/P-VIS-03-P04-C06-A01/Veilwards_P-VIS-03-P04-C06-A01_Dueling_Footwork_Solo.html) (`2,739,764` bytes · SHA-256 `09f1d16d3018f4cf7163aad5b803be591de4927280754c7c4832ed69ce3f6296`)
- **Comparison baseline (delivered C06)**: [`587ef867c15ed0209e5e1628f463387f2b7547d2`](https://github.com/dorgesilas/Veilwards/blob/587ef867c15ed0209e5e1628f463387f2b7547d2/artifacts/P-VIS-03-P04-C06/Veilwards_P-VIS-03-P04-C06_Dueling_Footwork_Solo.html) (`2,737,570` bytes · SHA-256 `c81edbe2af08ab92c24bd52fc40fcb77f51e3113ba05cb62649bf9d0d2516c41`)
- **A01 Executable commit**: [`c95592a460b421226d83ce357b344179220d4859`](https://github.com/dorgesilas/Veilwards/commit/c95592a460b421226d83ce357b344179220d4859) (tree `aa7aeca295169a179cbe15f793f962519d200f05`)
- **A01 Playable commit**: [`b72bdd0e8bdab3e8a62b7a75c81b7b4b73c0ccae`](https://github.com/dorgesilas/Veilwards/commit/b72bdd0e8bdab3e8a62b7a75c81b7b4b73c0ccae) (tree `37e91142bea43ee10bda284126afd6d39b56857a`)

---

## 1. Root-Cause Investigation: Why Melee Was Excessively Stationary in C06

Auditing all Warband formations (`balanced`, `spear`, `shield`, `pair`, and adjacent two-target combat) revealed **two compounding over-restrictions** in C06's `reserveGap` (`src/experiments/miniature/dueling/footwork.part`):

1. **Continuous 360° isotropic melee lunge reservation (`0.422–0.464` tile between attacks)**:
   - C06 inherited C04/C05's `reserveGap = Math.max(r, Math.min(r + extra, dist))`, adding `+0.082` isotropically for every melee follower (`0.464` follower–follower, `0.422` captain–follower) even when neither figure is attacking.
   - Physically, `0.082 * gesture.swing` is a 1D forward lunge along `heading` during an active strike (`-0.026` windup to `+0.072` thrust), not a 360° body radius. Side-by-side melee figures facing the same enemy shift in parallel when lunging; they do not collide laterally.
   - In Warband Balanced (`captain–follower` at `0.367–0.437`), Adjacent Melee (`0.364–0.398`), and Spear (`0.396–0.422`), `Math.min(0.464, dist)` pinned required clearance at `dist_start`, rejecting any circular-arc step that curved even `0.001` tile closer to a side neighbor (`body`) and causing `propagate` to chain-recruit distant peers until hitting the 3-link cap (`fourth`).
2. **Hard `Math.max(0.30/0.34, ...)` floor trapping tight formations (`0.2800–0.3238` tile)**:
   - Ordinary Warband Shield (`1–3: 0.2800`, `0–2: 0.2824`, `3–4: 0.2876`), Spear (`0–2: 0.2800`, `1–3: 0.2800`), and Adjacent Balanced (`1–4: 0.3050`, `2–4: 0.3142`, `2–4: 0.3238`) naturally place members closer than `0.30`/`0.34` (the viewer's own `clearPost` uses `0.28`/`0.32` with `Math.min(gap, curDist)`).
   - Because C06 enforced `Math.max(0.30/0.34, ...)` at arc start `q = 0`, any figure standing at `0.28`–`0.33` failed `footNearPad` at `q = 0` **even when stepping directly away into completely open space**.
3. **Why naive removal of the `0.082` reserve is unsafe for captain weapons**:
   - Testing pure body-only clearance (`0.30`/`0.34`) immediately exposed a real weapon-clearance failure in `tests/miniature/captains/ranks.js`: followers stepped into Bran's forward-right sword pocket (`front=+0.31, side=+0.20`, sweeping `0.1173 < 0.125`) and Kael's forward-left spear pocket (`front=+0.22, side=-0.26`, sweeping `0.1898 < 0.190`), where a single-frame follower windup-to-thrust swing crossed `captainLane`.

---

## 2. Minimal Contextual Correction (`footwork.part`)

Implemented solely in [`src/experiments/miniature/dueling/footwork.part`](../../src/experiments/miniature/dueling/footwork.part) (with `P-VIS-03-P04-C06-A01` build stamp in [`tools/build_dueling.py`](../../tools/build_dueling.py)):

1. **Contextual body clearance (`bodyGap`)**:
   - **Ranged (`m.bow || n.bow`)**: Unchanged (`Math.max(r, Math.min(r + extra, Math.min(curD, origD)))`), preserving 100% identical Archer behavior.
   - **Melee–melee (`!m.bow && !n.bow`)**: Enforces full `0.30` (follower–follower) / `0.34` (captain–follower) body clearance without a continuous 360° idle `0.082` bubble. When a formation itself already places two figures below `r`, `Math.max(0.28, Math.min(r, curD, origD))` strictly forbids any further compression (preserving the `0.28` physical body floor from `clearPost`) while allowing figures to open spacing; once opened `>= r`, full `0.30`/`0.34` applies.
2. **Contextual live-swing body check (`footPeer`)**:
   - Whenever a non-captain melee peer outside the moving chain is actively swinging (`p.gesture.swing !== 0`), `footPeer` also checks the moving arc against that peer's live displayed lunging position `(px + 0.082 * swing * sin(heading), pz + 0.082 * swing * cos(heading))`. Zero overhead between attacks; full protection during an active lunge.
3. **Captain close-in weapon corridor protection (`inCapWeaponTrap`)**:
   - For same-unit melee captain + follower pairs starting outside the captain's close-in weapon sweep corridor (Bran right-hand sword `gx = +0.120, front ∈ [0.06, 0.36], rad = 0.125`; Kael left-side spear `gx = -0.083, front ∈ [-0.12, 0.36], rad = 0.190`, checked across follower windup/rest/thrust `sw ∈ {-0.026, 0, +0.072}`), any step entering that corridor is rejected (`body`).
   - Result: `ranks.js` passes **6/6** with `unsafe = 0` and Bran's balanced sword clearance actually **improves from `0.1251` to `0.1522`** (`blocked` drops from `16` to `0`).

---

## 3. 45-Second Normal-Play Comparison: Delivered C06 vs C06-A01 (100% Stress)

Full per-scenario, per-role, per-rank, and Regiment tables: [comparison_45s.md](comparison_45s.md) · [c06_warband_45s.json](c06_warband_45s.json) · [a01_warband_45s.json](a01_warband_45s.json) · [c06_regiment_45s.json](c06_regiment_45s.json) · [a01_regiment_45s.json](a01_regiment_45s.json).

Authoritative simulation state hashes matched **18/18 scenarios (100%)** between C06 and C06-A01.

### Original 45-second scenarios called out by owner (Shipped Warband Training Solo)

| Scenario (45 s, 100%) | Role & Rank | Elig | Att | C06 St / Fin (Pass) | A01 St / Fin (Pass) | C06 Step% (+Pause%) | A01 Step% (+Pause%) | C06 Rejects | A01 Rejects |
|---|---|---:|---:|---|---|---:|---:|---|---|
| **Vanguard Shield** | vanguard:captain | 23 | 23 | `0 / 0 (0)` | **`14 / 14 (2)`** | `0.0% (0.0%)` | **`57.7% (63.7%)`** | body 23 | body 7, cap 2 |
| **Vanguard Shield** | vanguard:soldier | 66 | 66 | `0 / 0 (0)` | **`41 / 38 (8)`** | `0.0% (0.0%)` | **`39.8% (41.5%)`** | body 52, fourth 14 | busy 15, reserved 6, cap 3, body 1 |
| **Lancer Shield** | lancer:captain | 23 | 23 | `0 / 0 (0)` | `0 / 0 (0)` | `0.0% (0.0%)` | `0.0% (0.0%)` | fixed 13, body 10 | body 23 *(spear corridor behind `s2`/`s3`)* |
| **Lancer Shield** | lancer:soldier | 22 | 22 | `0 / 0 (0)` | **`13 / 13 (2)`** | `0.0% (0.0%)` | **`11.1% (11.4%)`** | fixed 14, body 8 | body 8, cap 1 |
| **Adjacent Melee (2T)** | vanguard:captain | 22 | 22 | `0 / 0 (0)` | **`2 / 2 (0)`** | `0.0% (0.0%)` | **`7.0% (8.1%)`** | body 22 | body 20 |
| **Adjacent Melee (2T)** | vanguard:soldier | 44 | 44 | `0 / 0 (0)` | **`15 / 15 (2)`** | `0.0% (0.0%)` | **`13.4% (14.4%)`** | body 35, fourth 9 | fourth 16, body 6, cap 5, busy 2 |
| **Adjacent Melee (2T)** | lancer:captain | 23 | 23 | `0 / 0 (0)` | **`17 / 14 (0)`** | `0.0% (0.0%)` | **`54.3% (58.5%)`** | body 23 | body 5, cap 1 |
| **Adjacent Melee (2T)** | lancer:soldier | 46 | 46 | `1 / 1 (0)` | **`13 / 12 (4)`** | `0.8% (0.8%)` | **`13.1% (14.4%)`** | body 22, fourth 17, cap 6 | busy 13, body 8, cap 6, reserved 6 |
| **Wren 1-Target (Control)** | archer:captain | 23 | 23 | `6 / 6 (7)` | **`6 / 6 (7)`** | `49.5% (51.5%)` | **`49.5% (51.5%)`** | busy 13, reserved 3, attack 1 | busy 13, reserved 3, attack 1 |
| **Wren 1-Target (Control)** | archer:soldier | 92 | 92 | `68 / 58 (7)` | **`68 / 58 (7)`** | `68.6% (72.0%)` | **`68.6% (72.0%)`** | busy 9, reserved 5, attack 4, body 2, cap 2, banner 1, fourth 1 | *(identical)* |

*(Note on Lancer Shield captain `0/23`: in Warband Lancer Shield, Kael stands directly behind `s2` and `s3` with `s1`/`s3` still `localMoving`; stepping left/right moves `s2`/`s3` directly into Kael's close-in spear corridor, so Kael's `body` rejections legitimately protect `captainLane` (`unsafeCap = 0`), while stationary flank soldier `s0` now achieves `13/22` starts.)*

### Aggregate Warband Rollup across all 12 45-second scenarios (Shield, Adjacent, Pair, Balanced, Spear)

| Role & Rank | Elig | Att | C06 St / Fin (Pass) | A01 St / Fin (Pass) | C06 Step% (+Pause%) | A01 Step% (+Pause%) |
|---|---:|---:|---|---|---:|---:|
| **Vanguard — Captain** | 108 | 108 | `13 / 12 (5)` | **`55 / 53 (5)`** | `12.4% (13.2%)` | **`42.3% (46.9%)`** |
| **Vanguard — Soldiers** | 301 | 301 | `66 / 63 (14)` | **`174 / 164 (20)`** | `13.1% (13.8%)` | **`31.3% (33.1%)`** |
| **Vanguard — Total** | 409 | 409 | `79 / 75 (19)` | **`229 / 217 (25)`** | `12.9% (13.7%)` | **`33.4% (35.7%)`** |
| **Lancer — Captain** | 110 | 110 | `10 / 10 (2)` | **`50 / 46 (3)`** | `8.6% (9.1%)` | **`36.0% (38.5%)`** |
| **Lancer — Soldiers** | 196 | 196 | `23 / 23 (9)` | **`79 / 77 (20)`** | `5.0% (5.3%)` | **`15.1% (15.9%)`** |
| **Lancer — Total** | 306 | 306 | `33 / 33 (11)` | **`129 / 123 (23)`** | `5.6% (5.9%)` | **`18.8% (19.9%)`** |
| **Archer — Captain** | 67 | 67 | `27 / 25 (17)` | **`27 / 25 (17)`** | `55.2% (57.9%)` | **`55.2% (57.9%)`** |
| **Archer — Soldiers** | 247 | 247 | `164 / 137 (27)` | **`164 / 137 (27)`** | `57.0% (59.5%)` | **`57.0% (59.5%)`** |
| **Archer — Total** | 314 | 314 | `191 / 162 (44)` | **`191 / 162 (44)`** | `56.6% (59.2%)` | **`56.6% (59.2%)`** |

### Ordinary Regiment Harness (`mixed9_c06` vs `mixed9_a01`, 45 s each)

- **Vanguard pair / crowd**: `27/69 (17.2%)` → **`59/69 (40.4%)`** · `25/91 (20.6%)` → **`60/91 (47.8%)`**
- **Lancer pair / crowd**: `40/69 (27.6%)` → **`67/69 (41.0%)`** · `25/92 (27.4%)` → **`67/92 (50.0%)`**
- **Archer pair / crowd**: `109/115 (79.1% / 83.3%)` → **`109/115 (79.1% / 83.3%)`** (100% unchanged)

---

## 4. Normal-Speed Full-Strength Melee Warband Footage

All 6 clips are **normal 1× speed** (`150 frames @ 25 fps`, 6.0 s, software Three render + FFmpeg H.264), showing **full-strength Warbands under ordinary unmodified combat conditions** side-by-side (`P04-C06` baseline left vs `P04-C06-A01` corrected right; zero slowed attack fixtures, [videos.log](videos.log), [film_a01.js](film_a01.js), [encode_a01.py](encode_a01.py)):

| Clip | Ordinary Combat Scene (Full-Strength Warband) | Active Footwork Frames (C06 vs A01, of 150) |
|---|---|---:|
| [vanguard_shield.mp4](vanguard_shield.mp4) | Vanguard Warband in Shield formation | `0` vs **`96`** |
| [lancer_shield.mp4](lancer_shield.mp4) | Lancer Warband in Shield formation | `0` vs **`60`** |
| [adjacent_melee.mp4](adjacent_melee.mp4) | Adjacent Vanguard + Lancer Warbands vs 2 targets | `30` vs **`99`** |
| [vanguard_balanced.mp4](vanguard_balanced.mp4) | Vanguard Warband in Balanced formation | `87` vs **`90`** |
| [lancer_spear.mp4](lancer_spear.mp4) | Lancer Warband in Spear formation | `0` vs **`14`** |
| [archer_control.mp4](archer_control.mp4) | Wren Archer Warband vs 1 target (ranged control) | `107` vs **`107`** |

**Offline Chromium + SwiftShader screenshots** ([browser.log](browser.log), [browser.py](browser.py)):
- Desktop `1024×768`: [field1024.png](field1024.png) · [tuning1024.png](tuning1024.png)
- Mobile portrait `390×844` (emulated touch): [field390.png](field390.png) · [tuning390.png](tuning390.png) · [alpha390.png](alpha390.png)
- Mobile landscape `844×390` (emulated touch): [field844.png](field844.png) · [tuning844.png](tuning844.png) · [bravo844.png](bravo844.png)

---

## 5. Verification, Regressions & Performance

### Authority parity & miniature suites

- **100% authority byte-for-byte parity vs delivered C06** across [authority_parity.log](authority_parity.log) (`sim`, `rows.json`, `motion.json`, `field.json`, `authority.ndjson`), Warband & Regiment articulation replays (`mixed8 == mixed9_c06 == mixed9_a01`, [replay.txt](replay.txt), [mixed9_a01-replay.txt](mixed9_a01-replay.txt)), [matched_a01.log](matched_a01.log) (10-drill Warband & Regiment), command handoff (`ordinary`, `slowest`, `fastest`), 12 recovery cases ([recovery.jsonl](recovery.jsonl)), and all 18 45-second scenarios.
- **Directed & CF-34**: [`tests/miniature/dueling/directed_a01.js`](../../tests/miniature/dueling/directed_a01.js) passed **135/135** assertions ([directed_a01.log](directed_a01.log)), including 7 new contextual melee clearance checks; [cf34_warband.json](cf34_warband.json) & [cf34_regiment.json](cf34_regiment.json) passed with `pauseDrift = 0` across all 18 cases. (Original `tests/miniature/dueling/directed.js` remains intact; 6 synthetic melee-gap fixtures in it assumed the superseded isotropic `0.464` bubble and are re-verified at `0.30` body clearance in `directed_a01.js`.)
- **Captain & follower weapon clearance**:
  - [ranks.jsonl](ranks.jsonl): **6/6 PASS**, `unsafe = 0`, Bran balanced min `0.1522` (improved from `0.1251`, `blocked: 0`), Kael balanced `0.1900`, spear `0.2771`, shield `0.1900`.
  - [ranged.jsonl](ranged.jsonl), [lifecycle.jsonl](lifecycle.jsonl), [performance.jsonl](performance.jsonl) (`sockets.py`, 24 attack/socket cases, `worst = 4.29e-7`, Wren `vertical = 0`), [slots.json](slots.json) (64 configs), [wood.jsonl](wood.jsonl) (3,366 Wren bow spans, `wood = 0.00667`, `contact = {}`), [P04-C06-A01-arms.jsonl](P04-C06-A01-arms.jsonl), [P04-C06-A01-focus.gz](P04-C06-A01-focus.gz).
  - Pre-footwork `tests/miniature/stability/trace.js`: passes `FIXED=1` (`changes = 0` for Vanguard & Lancer) with `tuning.chance = 0` and preserves byte-for-byte `sim` parity at `100%` active ([stability_trace_active.log](stability_trace_active.log): Vanguard slot `0` adjusts `bladeOpen` once from `0.429` to `0.372` when stepping, then holds steady — expected visual behavior, test file unmodified).
  - [mixed9_a01-guards.txt](mixed9_a01-guards.txt): **8/8** departure guards (`plant: 0, ground: 0`).
  - [neighbors.log](neighbors.log) / [mixed-neighbors.log](mixed-neighbors.log): `paths: 0` across all 4 checks (Warband Vanguard `37` steps / `6` chains, Lancer `27` steps / `3` chains).
  - [work.log](work.log): bounded sweep maxima `[2, 16, 3]` (Warband, `446` peer checks over `106` candidates) and `[2, 8, 2]` (Regiment, `482` peer checks over `129` candidates).
- **Engine & offline browser**:
  - [browser.log](browser.log): `1024×768`, `390×844`, `844×390` passed (`0` network/console/page errors); [controls_host.log](controls_host.log) passed 3 viewports.
  - [bench9.log](bench9.log): `32/32` · [batch9.json](batch9.json): exact Batch 1 match · [anim9.json](anim9.json): `147/147` · [contain9.log](contain9.log): `7/7` · [scope9.log](scope9.log): `29/31` (same 2 inherited RES-01 failures).

### 200-infantry performance & allocation trade-off ([cost.md](cost.md), [stress.jsonl](stress.jsonl))

- **Draw calls, triangles, pools, drops**: **100% identical** to C06 (`144/349` calls and `233,160/306,120` tris without mounts; `160/365` and `239,128/312,088` with 6 mounts; wrists `80/80`; `0` drops, `0` bowDrops, `0` path requests).
- **Measured CPU & allocation cost of increased melee activity (trade-off for owner review)**:
  - Because melee squads in the 200-infantry firing/crowded grid now actively step (`fire` active samples rose `470 → 1,216`, **2.6×**; `crowd` `357 → 1,056`, **3.0×**; `maximum` `73 → 243`, **3.3×**), median CPU rose in `fire` (`6.71–7.00 → 9.08–9.24 ms` 0-mount; `7.05–7.09 → 10.39–11.24 ms` 6-mount) and `crowd` (`5.68–5.97 → 7.46–8.49 ms`), and whole-run V8 GC trace allocations rose (`fire` `373–376 → 578–579 MiB`, `crowd` `234 → 377–379 MiB`, `maximum` `229–237 → 268–274 MiB`). `idle` and `motion` remained unchanged (`3.16–3.92 ms`).
- **Missing coverage & inherited items**: No physical mobile device, hardware GPU FPS, thermal, or live network run; full ~1,100-test gameplay suite not rerun beyond scoped gameplay. Inherited RES-01 (`2/31`), Spearman readiness, Kael contact lag, ridge boot contact, Mira policy, follower coat-hem double-support clamp (Trial B), and 0% natural double return rate under 2.0 s cycles remain unchanged.

---

## 6. Build Identities & Reproduction

| Checkpoint | Commit | Tree |
|---|---|---|
| C06 Executable base | `375db7ba0441c12727b64b5b5970e77bae44d756` | `519017428835c7f78befaa7b2ae8f69954cbb9d9` |
| C06 Delivered playable (comparison baseline) | `587ef867c15ed0209e5e1628f463387f2b7547d2` | `a263b4931b6e25d7e65294674a3bbab63ac179ce` |
| **[C06-A01 Executable](https://github.com/dorgesilas/Veilwards/commit/c95592a460b421226d83ce357b344179220d4859)** | `c95592a460b421226d83ce357b344179220d4859` | `aa7aeca295169a179cbe15f793f962519d200f05` |
| **[C06-A01 Playable](https://github.com/dorgesilas/Veilwards/commit/b72bdd0e8bdab3e8a62b7a75c81b7b4b73c0ccae)** | `b72bdd0e8bdab3e8a62b7a75c81b7b4b73c0ccae` | `37e91142bea43ee10bda284126afd6d39b56857a` |

- **Build ID**: `P-VIS-03-P04-C06-A01`
- **Byte count**: `2,739,764` bytes
- **SHA-256**: `09f1d16d3018f4cf7163aad5b803be591de4927280754c7c4832ed69ce3f6296`
- **Source stamp**: `BENCHMARK_BUILD={"commit":"c95592a460b421226d83ce357b344179220d4859","dirty":false,"buildId":"P-VIS-03-P04-C06-A01","runtimeTree":null}`

```bash
# Clean-archive stamped rebuild & parity check
D=evidence/P-VIS-03-P04-C06-A01
git log -1 --diff-filter=A --format='%H %T' -- "$D/README.md"
work=$(mktemp -d)
bash tests/miniature/dueling/rebuild.sh "$work/cand" c95592a460b421226d83ce357b344179220d4859
cmp "$work"/cand/dist/*P04-C06-A01*.html artifacts/P-VIS-03-P04-C06-A01/Veilwards_P-VIS-03-P04-C06-A01_Dueling_Footwork_Solo.html

# Reproduce full comparison, regression, video, and cost evidence
bash "$D/run_step4.sh"
for v in baseline_C06 P04-C06-A01; do
  node tests/miniature/healer/host.mjs "$v" tests/miniature/healer/raster.js "$D/film_a01.js" > "$D/$v-film.jsonl"
done
python3 "$D/encode_a01.py" > "$D/videos.log"
python3 "$D/cost_a01.py" && python3 "$D/cost_table_a01.py" > "$D/cost.md"
```

**Stopped for owner review.** No integration, acceptance, freeze, or release.
