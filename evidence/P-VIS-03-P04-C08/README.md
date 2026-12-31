# VEILWARDS — P-VIS-03 / P04-C08 Evidence Receipt
## Small Duel: spread the attacks, land the contact

**Branch:** `experiment/p-vis-03-p04-c08` (branched from exact delivered C07-A02 playable commit `f4d2f5a7bc5289914d7360b6caa638002ae62b76`, tree `67c0c60246022599619396e7853858db52b10771`)  
**Status:** Isolated experimental candidate delivered for owner visual comparison; stopped at owner review. No `main`/default branch changes, no freeze, no deletion of prior solvers, no production integration, and `src/engine/`, `build.py`, `tools/build_dueling.py`, `tools/build_small_duel.py`, `src/experiments/miniature/small_duel/`, and `artifacts/P-VIS-03-P04-C07-A02/` remain untouched.

---

## 1. Direct Playable & Comparison Evidence Links

- **Standalone Offline Solo Playable (pinned to delivery commit `7065724e`):**
  - GitHub blob: [`artifacts/P-VIS-03-P04-C08/Veilwards_P-VIS-03-P04-C08_Small_Duel_Solo.html`](https://github.com/dorgesilas/Veilwards/blob/7065724e2aeaa9f089588e4ad1e66d329b1be301/artifacts/P-VIS-03-P04-C08/Veilwards_P-VIS-03-P04-C08_Small_Duel_Solo.html)
  - Raw download: [`Veilwards_P-VIS-03-P04-C08_Small_Duel_Solo.html`](https://raw.githubusercontent.com/dorgesilas/Veilwards/7065724e2aeaa9f089588e4ad1e66d329b1be301/artifacts/P-VIS-03-P04-C08/Veilwards_P-VIS-03-P04-C08_Small_Duel_Solo.html)
- **Normal-Speed 1× Comparison Videos (actual stamped C08 HTML, equal seed=1, ON/ON, HP Off, Legacy Impact Off, real enemies attacking back, RTS zoom `span 16.6`):**
  - **Primary 4-Way Synchronized Montage (`9.0 s` = 4.5 consecutive settled 2.0 s exchanges, `1280×720`, 30 fps H.264, 1×):** [`01_vanguard_wisp_4way_1x_rts.mp4`](01_vanguard_wisp_4way_1x_rts.mp4) ([keyframe at `t=3.70 s`](vanguard_wisp_4way_keyframe.png)) — Vanguard Shield vs Wisp comparing `1. Reference (OFF/OFF/ON)`, `2. Spread (ON/OFF/ON)`, `3. Spread + Contact (ON/ON/ON)`, and `4. Target (ON/ON/OFF · No Footwork)` simultaneously at identical ticks and camera.
  - **Lancer Matchup & Spear-Contact Check (`18.0 s`, `1280×720`, 30 fps H.264, 1×):** [`02_lancer_matchups_1x_rts.mp4`](02_lancer_matchups_1x_rts.mp4) ([keyframe at `t=3.67 s`](lancer_spear_contact_keyframe.png)) — Reference (Left) vs Target `ON/ON/OFF` (Right) across Lancer Shield vs Brute (`6.0 s` RTS `16.6`), Lancer Spear vs Brute (`4.0 s` RTS `16.6` + `2.0 s` close diagnostic `6.2`), and Lancer Spear vs Swift (`4.0 s` RTS `16.6` + `2.0 s` close diagnostic `6.2`).
- **Offline Browser UI & Viewport Screenshots (actual stamped HTML):**
  - [Desktop collapsed `1280×720`](browser_desktop_collapsed.png) · [Desktop expanded `1280×720`](browser_desktop_expanded.png) · [Phone portrait `390×844` touch](browser_portrait_390x844.png) · [Phone landscape `844×390` touch](browser_landscape_844x390.png)

---

## 2. Source, Artifact & Clean-Archive Rebuild Identities

| Item | Identity |
|---|---|
| **Baseline A02 Implementation Commit / Tree** | `5831f5dbc90f291085572106f17944324ba87da7` / `8d2c48cf8b72647654eb13fba512e8243e38c285` |
| **Baseline A02 Delivered Playable Base** | `f4d2f5a7bc5289914d7360b6caa638002ae62b76` / `67c0c60246022599619396e7853858db52b10771` (`3,104,203` B, SHA-256 `b2def818411b73005ff7757017a13e40d4ba73ef828fa1be97f3a073914c3359`, verified byte-identical via clean-archive rebuild before editing) |
| **C08 Executable Implementation Commit (Commit 1)** | `8294104c7012252b0926c4ff48ad11c37668be2e` (tree `06eba3c9d1b0b0464957b356731f1893f4af5c73`) |
| **C08 Stamped Playable Delivery Commit (Commit 2)** | `7065724e2aeaa9f089588e4ad1e66d329b1be301` (tree `7bf488929f41ea06b789b7f3b38cb6fcf3730bb1`) |
| **Artifact Path** | `artifacts/P-VIS-03-P04-C08/Veilwards_P-VIS-03-P04-C08_Small_Duel_Solo.html` |
| **Embedded Build Stamp** | `BENCHMARK_BUILD={"commit":"8294104c7012252b0926c4ff48ad11c37668be2e","dirty":false,"buildId":"P-VIS-03-P04-C08","runtimeTree":null}` |
| **Exact Byte Count** | `3,099,043` bytes |
| **SHA-256** | `108e7fc42ba6946c5d54b0f779ca73232c49623484dfdf03e986881ae86ac91a` |
| **Exact Clean-Archive Build Command** | `bash tests/miniature/small_duel_c08/rebuild.sh <tmpdir> 8294104c7012252b0926c4ff48ad11c37668be2e` |
| **Clean Rebuild Parity** | Two independent clean-archive rebuilds matched byte-for-byte (`3,099,043` B, `108e7fc42ba6946c5d54b0f779ca73232c49623484dfdf03e986881ae86ac91a`) |

---

## 3. Baseline A02 Mode A vs C08 Actual Rendered Timing Summary

Measured directly on the delivered A02 Mode A playable vs the delivered C08 playable (`seed=1`, ON/ON, 1× speed, `dt=1/60 s`, settled 2.0 s cycles).

### Actual A02 Mode A Active-Hook Diagnosis
- `resolveCombatEnemyHit` calls `hurt(target, resolved)` at `t = +0.000 s` (commit). `hurt` sets `e.flash = 0.2` (which the remodeled P01 `drawEnemyVisual` mesh **does not render**) and immediately pushes a `#f7cf9a` floor ring (`0.24 s` life) to `state.effects`.
- Immediately afterward on the same tick (`+0.000 s`), `strike` pushes a `stab`/`slash` overlay (`0.35 s` life) to `state.strikes` before calling `rememberIndividualAttack` / `observePrimary`. Both premature visible cues flash **before the captain or any follower even begins swinging forward**.
- `assignResponses` previously hard-capped all eligible melee followers inside a `0.04–0.20 s` start window, bunching every strike into the first `~0.63–0.72 s` and leaving `1.28–1.37 s` (64–68%) of every `2.00 s` interval completely quiet.

### Settled-Cycle Rendered Pose & Feedback Timestamps (Relative to Primary Action Commit `+0.000 s`, Nominal `I = 2.00 s`)

| Matchup & Config | Visible Early Ring / Overlay @ `+0.000 s` | Captain Peak (`slot 4`) | Eligible Follower Peaks | Render-Confirmed Contact Feedback Beats | Quiet Gap (`I - maxEnd`) |
|---|---|---|---|---|---:|
| **Vanguard Shield vs Wisp — A02 Mode A / C08 Ref (`OFF/OFF/ON`)** | Yes (`+0.000 s`) | `+0.250–0.267 s` (end `+0.450 s`) | `s2:+0.317`, `s0:+0.367`, `s1:+0.400 s` (end `+0.717 s`) | None (early cues at `+0.000 s`) | `1.283 s` (64%) |
| **Vanguard Shield vs Wisp — C08 Target (`ON/ON/OFF`)** | **Suppressed (`0`)** | `+0.250–0.267 s` (end `+0.450 s`) | `s2:+0.617–0.650`, `s0:+1.033–1.100`, `s1:+1.467–1.500 s` (end `+1.783–1.817 s`) | Main `s4 @ +0.200–0.217 s`; Follow `s2 @ +0.550–0.600`, `s0 @ +0.983–1.050`, `s1 @ +1.417–1.450 s` | **`0.183–0.217 s`** (10%) |
| **Lancer Shield vs Brute — A02 Mode A / C08 Ref (`OFF/OFF/ON`)** | Yes (`+0.000 s`) | `+0.250–0.267 s` (end `+0.433–0.450 s`) | `s0:+0.317`, `s1:+0.367 s` (end `+0.667 s`) | None (early cues at `+0.000 s`) | `1.333 s` (67%) |
| **Lancer Shield vs Brute — C08 Target (`ON/ON/OFF`)** | **Suppressed (`0`)** | `+0.250–0.267 s` (end `+0.433–0.450 s`) | `s0:+0.783–0.800`, `s1:+1.350–1.400 s` (end `+1.667–1.700 s`) | Main `s4 @ +0.200–0.250 s`; Follow `s0 @ +0.733–0.750`, `s1 @ +1.300–1.350 s` | **`0.300–0.333 s`** (16%) |
| **Lancer Spear vs Brute — A02 Mode A / C08 Ref (`OFF/OFF/ON`)** | Yes (`+0.000 s`) | `+0.250–0.267 s` (end `+0.433–0.450 s`) | `s0:+0.317 s` (end `+0.633 s`) | None (early cues at `+0.000 s`) | `1.367 s` (68%) |
| **Lancer Spear vs Brute / Swift — C08 Target (`ON/ON/OFF`)** | **Suppressed (`0`)** | `+0.250–0.267 s` (end `+0.433–0.450 s`) | `s0:+1.050 s` (end `+1.350 s`) | Main `s4 @ +0.200–0.250 s`; Follow `s0 @ +1.000 s` | **`0.650 s`** (33%) |

*Visual check outcome:* Keyframes at `t=3.70 s` (Vanguard Shield vs Wisp 4-way RTS) and `t=3.67 s` (Lancer Spear vs Brute RTS) confirm clearly recognizable staggered blows, directional enemy recoil, and local contact cues at normal RTS zoom `span 16.6` without popcorn jitter; no extra tuning round was needed.

---

## 4. Verification & Targeted Cost Summary (All Run on Final Stamped Artifact)

- **Causal Trace, 8-Switch Matrix & A02 Parity (`verify_c08_matrix_and_causal.mjs`, [`c08_causal_matrix_report.json`](c08_causal_matrix_report.json)) — 83/83 PASS:**
  - **Exact A02 Mode A parity:** C08 baseline (`Spread OFF / Contact OFF / Footwork ON`) matches delivered A02 Mode A 100% identically on primary action IDs, simulation timestamps, trajectories, HP, `navRequests`, `footSpace` calls, active step frames, and final submitted captain/enemy matrices under both ON/ON and OFF/OFF.
  - **Full 8-switch matrix (`Spread × Contact × Footwork`):** 100% identical authoritative actions, timestamps, hits, HP, positions, targets, cooldowns, and nav requests across all 8 combinations (including exact fresh-process raw primary action ID match `[1, 4, 7, 9]` between A02 Mode A and C08 Target `ON/ON/OFF`).
  - **Behavioral isolation:** `Spread ON` expands actual rendered follower peak span from `0.083 s` to `0.900 s` while preserving exact eligible count (`3 → 3`) and adapting cleanly to shortened `1.0 s` intervals (`maxEndRel = 0.7833 s < 1.0 s`, `5` overflow omissions). `Contact ON` suppresses early duplicate rings/overlays (`earlyR = 0`, `earlyS = 0`) only for covered ordinary friendly melee, emits at most one main hit cue per aggregate action plus bounded contact-linked follower flinches, never stacks with `Legacy impact` (`enemyLegacyMapHasEntry = false`), passes 3× same-time redraw idempotency, drops pending cues cleanly on Stop/Move/Kill (`contactsAfterKill = 0`), and fires `1` bounded `c08_contact_fallback` when zero eligible visual contacts remain on a living target. `Footwork OFF` records `0` `footSpace` calls, `0` `walkLinks` calls, `0` active steps, `0` placed stations, and `0.000000 u` settled origin drift.
  - **Protection & legacy controls:** Fresh defaults (`Spread:OFF · Contact:OFF · Footwork:ON`, `ON/ON`, `HP:On`, `Legacy impact: Off`), 30 s sustained ON/ON persistence (`0` dropped contacts, HP intact, both sides attacking), live invincibility toggle & persistence across Replay, normal lethal OFF/OFF defeat (`defeated = 1`, zero crash/ghost), and intact legacy passive & Archer regression controls.
- **Scoped Engine Sanity (`python3 verify.py --test-name-pattern='archer|damage|melee'`) — 84/84 PASS** (`src/engine/` untouched).
- **Offline Browser Verification (`browser_verify_and_film_c08.py`, [`browser_report.json`](browser_report.json)) — PASS:**
  - Renderer: `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`, headless Chromium, `offline=True`.
  - Zero `pageerror`, zero console errors, zero external network requests across Desktop `1280×720`, Phone Portrait `390×844` (emulated touch), and Phone Landscape `844×390` (emulated touch). Collapsed bar visibly shows `Spread:OFF · Contact:OFF · Footwork:ON` / `Spread:ON · Contact:ON · Footwork:OFF` without overflow.

### Targeted Same-Scene Software Performance Comparison ([`perf_report.json`](perf_report.json))
*Workload: Vanguard Balanced vs Brute ON/ON, 5 reps × 150 active combat frames = 750 frames/config after 120-frame warmup, Node Three.js software host. Not proof of 200-figure or physical mobile/Snapdragon GPU performance.*

| Configuration | CPU Median | CPU p95 | Alloc Proxy / Frame | Draw Calls | Triangles | Nav Reqs | `footSpace` Calls | Active Step Frames |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **1. Reference (`OFF / OFF / ON`)** | `0.856 ms` | `1.386 ms` | `123.95 KB` | `26.1` | `13,062` | `20` | `1,160` | `505` |
| **2. Spread (`ON / OFF / ON`)** | `0.894 ms` | `1.516 ms` | `120.08 KB` | `26.1` | `13,062` | `20` | `732` | `408` |
| **3. Spread + Contact (`ON / ON / ON`)** | `0.945 ms` | `1.629 ms` | `120.90 KB` | `26.1` | `13,061` | `20` | `732` | `408` |
| **4. Target (`ON / ON / OFF`)** | **`0.774 ms`** | **`1.220 ms`** | **`108.28 KB`** | `26.1` | `13,061` | `20` | **`0`** | **`0`** |

---

## 5. Known Limits & Deferred Scope

- **HP & lethal timing (known limitation, not a new gameplay rule):** Authoritative HP remains honest and immediate. When `Invincible enemies` is OFF, non-lethal HP drops at commit (`+0.000 s`) and may visually lead later follower contacts; lethal killing blows resolve immediately with normal authoritative enemy collapse/defeat feedback and drop pending delayed visual contacts (zero crash, zero ghost victim). Killing-blow visual hold and HP/death synchronization are explicitly deferred pending owner acceptance of the ON/ON visual direction.
- **Deferred verification:** Full 200-figure army scale, physical mobile/Snapdragon GPU performance, and multiplayer Guest/Host synchronization are explicitly deferred to later management authorization.
- **Environment notes:** Browser checks and videos ran in headless Chromium under ANGLE SwiftShader software WebGL with emulated touch.

---

## 6. Owner Visual Review Route (Stopped for Decision)

1. Open the standalone playable [`Veilwards_P-VIS-03-P04-C08_Small_Duel_Solo.html`](https://raw.githubusercontent.com/dorgesilas/Veilwards/7065724e2aeaa9f089588e4ad1e66d329b1be301/artifacts/P-VIS-03-P04-C08/Veilwards_P-VIS-03-P04-C08_Small_Duel_Solo.html) locally (boots at RTS `span 16.6`, `Spread:OFF · Contact:OFF · Footwork:ON`, `Inv:A+E`, `HP:On`, `Legacy impact: Off`, Vanguard Shield vs Wisp).
2. Expand **Controls**, optionally toggle **HP: Off** for pure visual discrimination, and step through the four settings in place (each switch replays cleanly preserving matchup, protection, and camera):
   - **Reference:** `Spread: Off`, `Contact: Off`, `Footwork: On`
   - **Spread alone:** `Spread: On`, `Contact: Off`, `Footwork: On`
   - **Spread + Contact:** `Spread: On`, `Contact: On`, `Footwork: On`
   - **Target replacement:** `Spread: On`, `Contact: On`, `Footwork: Off`
3. Switch Warband to **Kael · Lancers** vs **Brute (1)** (Shield & Spear) and **Swift (3)** (Spear) to check spear cadence and contact.
4. Or watch the synchronized 1× RTS clips: [`01_vanguard_wisp_4way_1x_rts.mp4`](01_vanguard_wisp_4way_1x_rts.mp4) and [`02_lancer_matchups_1x_rts.mp4`](02_lancer_matchups_1x_rts.mp4).
5. **Decision point:** Does **Target replacement (`Spread ON / Contact ON / Footwork OFF`)** look at least as active, weighty, and legible at normal RTS zoom as Reference (`OFF/OFF/ON`) without cinematic melee sidesteps? Stopped here awaiting owner direction.
