# P-VIS-03 / P04-C07-A01 — Small Duel Independent Invincibility Evidence Receipt

**Status:** Technically verified isolated Training Solo review candidate — **stopped for owner visual comparison.** No acceptance, freeze, production adoption, merge, or release. `P04-C07`, `P04-C06-A01`, and production remain untouched.

---

## 1. Concise Owner Review Route

1. **Open the offline playable directly in a desktop or mobile browser:**
   - [Veilwards_P-VIS-03-P04-C07-A01_Small_Duel_Solo.html](https://github.com/dorgesilas/Veilwards/blob/715ee07e3b8a5a44c10d64bbe83207e1cd39ed04/artifacts/P-VIS-03-P04-C07-A01/Veilwards_P-VIS-03-P04-C07-A01_Small_Duel_Solo.html) ([raw download](https://github.com/dorgesilas/Veilwards/raw/715ee07e3b8a5a44c10d64bbe83207e1cd39ed04/artifacts/P-VIS-03-P04-C07-A01/Veilwards_P-VIS-03-P04-C07-A01_Small_Duel_Solo.html))
   - Opens directly into `A · Current | Vanguard Shield vs Wisp | Inv:A+E Imp:Off HP:On` with both sides invincible by default for uninterrupted sustained visual comparison.
2. **Test live toggling & mode comparison:**
   - Expand `Controls ▾` → locate the **Protect** row (`Invincible allies: On` / `Invincible enemies: On`).
   - Switch between Modes `A`–`E`, Warbands (`Bran · Vanguard`, `Kael · Lancers`), Opponents (`Swift (3)`, `Wisp (2)`, `Brute (1)`), and Stances (`Shield`, `Balanced`, `Spear`); your protection choices persist across resets.
   - Toggle either protection button **OFF** mid-duel to see immediate real damage/casualties without resetting or restoring HP; toggle `Impact: On` while invincible to verify protected directional recoil with zero HP debit.
3. **Brief normal-zoom playable evidence clip (`1.0×` normal speed, `span = 16.6`, `25 fps`):**
   - [01_invincibility_and_impact_rts.mp4](01_invincibility_and_impact_rts.mp4) (`12.0 s`, recorded directly from the playable HTML):
     - `00:00–00:04`: Default `ON/ON · Impact OFF · Mode A` (sustained combat past normal Wisp defeat time, both sides at full HP with active swings & hit cues).
     - `00:04–00:08`: `ON/ON · Impact ON · Mode B` (protected contacts producing directional recoil with zero HP loss).
     - `00:08–00:12`: `OFF/OFF · Impact OFF · Mode A` (baseline C07 real damage & Wisp defeat/collapse for contrast).

---

## 2. Protection Matrix & Targeted Verification

Raw test outputs: [invincibility_report.json](invincibility_report.json), [c07_a01_parity.json](c07_a01_parity.json), [matrix_off_off_report.json](matrix_off_off_report.json), [browser_report.json](browser_report.json).

### Fresh Launch Defaults & 36-Second Sustained ON/ON Observation
- **Fresh defaults verified:** `mode: A`, `warband: vanguard`, `opponent: wisp`, `formation: shield`, `invincibleAllies: true`, `invincibleEnemies: true`, `impactResponse: false`, `hpVisible: true`, `ally.invulnerable: true`, `enemy.invulnerable: true`, `enemy.trainingDummy: false`.
- **Sustained 36 s ON/ON across all 6 matchups (`Vanguard` / `Lancers` × `Swift` / `Wisp` / `Brute`):**

| Matchup (Shield, 36 s ON/ON) | Ally HP / Min Soldiers | Enemy HP / Min Living | Ally Attacks / Enemy Strikes | Visible Hit Flash (Ally / Enemy) | Protected Contact Obs (Ally / Enemy) |
|---|---:|---:|---:|---:|---:|
| Vanguard vs Swift (3) | `185 → 185` / `4` | `45 → 45` / `3` | `18 / 37` | `0.16 / 0.17` | `37 / 18` |
| Vanguard vs Wisp (2) | `185 → 185` / `4` | `55 → 55` / `2` | `18 / 29` | `0.16 / 0.17` | `29 / 18` |
| Vanguard vs Brute (1) | `185 → 185` / `4` | `120 → 120` / `1` | `18 / 27` | `0.16 / 0.17` | `27 / 18` |
| Lancers vs Swift (3) | `169 → 169` / `4` | `45 → 45` / `3` | `18 / 37` | `0.16 / 0.17` | `37 / 18` |
| Lancers vs Wisp (2) | `169 → 169` / `4` | `55 → 55` / `2` | `18 / 29` | `0.16 / 0.17` | `29 / 18` |
| Lancers vs Brute (1) | `169 → 169` / `4` | `120 → 120` / `1` | `18 / 27` | `0.16 / 0.17` | `27 / 18` |

### Four-State Protection Matrix (`Vanguard Balanced vs Brute`, 24 s)

| Protection (Allies / Enemies) | Ally HP & Soldiers | Ally State | Enemy HP & Living | Real Damage Obs (A / E) | Protected Obs (A / E) |
|---|---|---|---:|---:|---:|
| **ON / ON** | `185 → 185` (`4`) | Alive | `120 → 120` (`1`) | `0 / 0` | `18 / 12` |
| **ON / OFF** | `185 → 185` (`4`) | Alive | `120 → 0` (`0`, defeated) | `0 / 3` | `5 / 0` |
| **OFF / ON** | `185 → 0` (`0`) | Routed (`retired: true`) | `120 → 120` (`1`) | `16 / 0` | `0 / 11` |
| **OFF / OFF** | `185 → 152.2` (`3`, casualty) | Alive | `120 → 0` (`0`, defeated) | `5 / 3` | `0 / 0` |

### Live Toggling, Persistence, Protected Impact & Parity
- **Live mid-duel toggling:** Started `ON/ON` (`185 / 120`) → toggled `OFF/OFF` live (`noResetOrTeleport: true`) → took real damage & casualty (`152 / 55.5`, `3` soldiers) → toggled `ON/ON` live → preserved exact wounded state (`152 / 55.5`, `3` soldiers) for 4 s more without restoring HP, resurrecting followers, resetting time, or moving figures.
- **Persistence across resets:** `ON/OFF` retained identically across Mode `C`, Replay, Warband (`lancer`), Opponent (`swift`), Formation (`spear`), and Mirror (`on`) transitions.
- **Protected contact Impact Response & HP independence (`ON/ON`, Vanguard Shield vs Wisp, Mode B):**
  - `Impact OFF / HP ON`: `maxAllyImp = 0`, `maxEnemyImp = 0`, HP pills `240 / 240`.
  - `Impact ON / HP ON`: `maxAllyImp = 0.632` (`dirZ = -0.540`), `maxEnemyImp = 0.887` (`dirZ = -0.833`), `0` fake HP debit, `0` duplicate impulses, HP pills `240 / 240`.
  - `Impact ON / HP OFF`: identical directional recoil, HP pills `0 / 0`.
- **ON/ON Authority Parity:** 100% identical gameplay traces across Modes `A`–`E` and `Impact`/`HP` switches under fixed `ON/ON`.
- **OFF/OFF Parity vs Delivered C07 & Untouched A01 ([c07_a01_parity.json](c07_a01_parity.json)):** 100% exact match on gameplay traces, friendly footwork trajectories, draw calls (`21/27/20`), and triangles (`12138/12254/12226`).
- **Full OFF/OFF 2×3×5 Matrix ([matrix_off_off_report.json](matrix_off_off_report.json)):** `0` failures across all 6 matchups, 5 mirrored/alternate formations, 4 switch states, directed edge cases, and legacy passive + original Archer controls.
- **Standard Engine Checks:** Scoped `verify.py` ([scope9.log](scope9.log)): `29/31` pass (same 2 inherited `RES-01` failures); `tests/benchmark.test.mjs` ([bench9.log](bench9.log)): `32/32` pass; `tests/compare_batch1.mjs` ([batch9.json](batch9.json)): exact Batch 1 match; `tests/individual-animation.mjs` ([anim9.json](anim9.json)): `147/147` pass.

### Offline Browser Verification ([browser_report.json](browser_report.json))
Tested directly on `artifacts/P-VIS-03-P04-C07-A01/Veilwards_P-VIS-03-P04-C07-A01_Small_Duel_Solo.html` via `file://` (`offline = True`) in headless Chromium (Playwright) with ANGLE SwiftShader software WebGL and emulated touch:
- **Desktop `1280×720`**: PASS (`0` errors, `0` external requests; defaults `ON/ON`, `Inv:A+E` summary, live `#sdInvAllies` toggle retained across Mode C & Replay, independent `Impact`/`HP`) — [browser_desktop_collapsed.png](browser_desktop_collapsed.png), [browser_desktop_expanded.png](browser_desktop_expanded.png).
- **Phone Portrait `390×844` (emulated touch)**: PASS (`0` errors, `0` external requests, bar `374×74` and drawer `374×454` fit inside viewport, touch tap `#sdInvEnemies` verified) — [browser_portrait_390x844.png](browser_portrait_390x844.png).
- **Phone Landscape `844×390` (emulated touch)**: PASS (`0` errors, `0` external requests, bar `695×38` and drawer `640×250` fit inside viewport, touch tap verified) — [browser_landscape_844x390.png](browser_landscape_844x390.png).

---

## 3. Identities, Changed Files & Clean Rebuild Verification

### Exact Commits & Trees

| Role | Commit | Git Tree |
|---|---|---|
| C07 implementation baseline (verified) | `181a5c954327b5d5e96387ebb2447ffc3c35376b` | `18732fc18f5e8a933edffd5fd0ed746a64573f33` |
| C07 delivered playable baseline (verified `3,090,719` bytes, SHA-256 `65618754…`) | `802646d90d38ab495c10165828917b7c2e77e8fb` | `d8aa93fe46204def68071748cb22a5a835289056` |
| **P04-C07-A01 implementation** | `5035486eabcf5bb7d2d425a3e563d9d75aba44c0` | `774a2b40b350d9e660f0b3fe0e6c29158e9b60a8` |
| **P04-C07-A01 delivered playable** | `715ee07e3b8a5a44c10d64bbe83207e1cd39ed04` | `3166291fcf1161d7906c95cb3e1cf63e20f0260c` |

- **Artifact Path:** `artifacts/P-VIS-03-P04-C07-A01/Veilwards_P-VIS-03-P04-C07-A01_Small_Duel_Solo.html`
- **Byte Count:** `3,094,667` bytes
- **SHA-256:** `aaa671b7ea33517fc39c238871cd6cb213f9a40e64d83634c200ecf2e94734df`
- **Clean Build Stamp:** `const BENCHMARK_BUILD={"commit":"5035486eabcf5bb7d2d425a3e563d9d75aba44c0","dirty":false,"buildId":"P-VIS-03-P04-C07-A01","runtimeTree":null};`
- **Exact Build Command:**
  ```bash
  work=$(mktemp -d)
  bash tests/miniature/small_duel/rebuild.sh "$work/cand" 5035486eabcf5bb7d2d425a3e563d9d75aba44c0
  cmp "$work/cand/dist/Veilwards_P-VIS-03-P04-C07-A01_Small_Duel_Solo.html" \
      artifacts/P-VIS-03-P04-C07-A01/Veilwards_P-VIS-03-P04-C07-A01_Small_Duel_Solo.html
  rm -rf "$work"
  ```

### Relevant Changed Files (vs C07 Baseline)
- `src/experiments/miniature/small_duel/modes.part` — Added `invincibleAllies: true`, `invincibleEnemies: true` defaults, separate protected contact counters (`impactAllyProtectedEvents`, `impactEnemyProtectedEvents`), and `protectedContact` logging in `recordDuelImpact`.
- `src/experiments/miniature/small_duel/duel_ui.part` — Added `applyDuelInvincibility()`, `Protect` row (`#sdInvAllies`, `#sdInvEnemies`) in `#smallDuelDrawer`, `Inv:` indicator in `#smallDuelSummary`, live toggle handlers, and `__SMALL_DUEL__` protection controls/snapshot fields.
- `tools/build_small_duel.py` — Added presentation-only protected-contact observation at the existing invulnerability gates in `resolveCombatEnemyHit` and `resolveCombatAllyHit` (setting ally hit flash and forwarding nominal strength to `recordDuelImpact(..., true)` without faking damage, hit events, lifesteal, or facing writes), and stamped `P-VIS-03-P04-C07-A01`.
- `tests/miniature/small_duel/` — Added `verify_a01_invincibility.js` and `browser_verify_a01.py`; updated `rebuild.sh`, `verify_stage1_and_matrix.js` (explicit OFF/OFF for baseline damage/casualty checks), and `verify_a01_parity.mjs` (verifying OFF/OFF parity against both C07 and A01).

---

## 4. Limitations & Inherited Gaps

- **No physical-device or live multiplayer run:** Browser checks used headless Chromium (ANGLE SwiftShader software WebGL) with emulated mobile touch viewports.
- **Inherited unavailable/failing tests (unchanged from C07/A01):** `tests/training-damage-containment.browser.mjs` remains unavailable in Node (`playwright-core` not installed in VM; `src/engine/` untouched); scoped `verify.py` shows the same 2 pre-existing `RES-01` failures (`29/31`).

**Stopped for owner visual review.**
