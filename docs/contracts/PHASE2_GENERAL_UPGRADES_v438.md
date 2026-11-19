# Veilwards v4.38 — Phase 2 / Mixed General Upgrades Batch 3

**Source baseline:** v4.37, Patrol Scout. **Scope:** gameplay content and balance only; no rendering optimization, Ascension, new campaign enemy, shop redesign or advanced RTS controls. Date: 2026-11-08.

## Newly playable general upgrades

All upgrade ranks are **per player**, and work on matching current/future units. They are registered as eligible in ordinary odd-encounter reward drafts and also in local Training Ground. Secondary attacks/heals do not count as Main Attacks or recursively trigger passives.

### 1. Lone Hero — Regeneration (single rank)
- **5 seconds after the most recent valid combat action or actual damage taken**, regeneration becomes eligible; **1% of maximum HP is restored every subsequent whole second**, starting 6 seconds after last combat. The first 5 seconds have no healing; recovery never exceeds max HP.
- Main, Secondary and skill attack actions, plus valid skill activation, interrupt the timer. Incoming enemy damage also interrupts. Merely being near an enemy does not.
- Acquiring the rank, including a Training Ground grant, starts a fresh 5-second out-of-combat clock. Training Combat Test reset starts a fresh clock.
- Does not affect other players' Lone Heroes. Uses host simulation and publishes HP in ordinary squad snapshots. It does not alter crystal healing.

### 2. Mira — Additional Healing (two ranks)
- Mira's normal heal and Focused Mend remain the **primary**, full-power heal (17 HP and 72 HP respectively).
- Rank 1 adds **one** 70%-power Secondary heal (2 total targets). Rank 2 adds **two** Secondary heals (3 total targets).
- Each additional target is a **different** wounded, living, non-retired ally within Mira's existing 3-tile healing range. Prioritize **lowest HP percentage**, then stable squad ID. Exclude the primary target; do not redirect unused heals onto the primary. Include allies across player owners, matching the existing healer target pool.
- The 70% is calculated from **nominal primary healing power**, not the amount the primary actually needed: 17×0.7 rounded to 12; Focused Mend 72×0.7 rounded to 50. Each heal is capped by the secondary target's missing HP.
- Secondary heals use the existing heal ledger and do not recurse, accelerate main attack counters, or trigger any secondary passive effect.

### 3. Regiment — Veterancy Training (three ranks)
- Rank 1: **2 total targets**, rank 2: **3 total**, rank 3: **4 total** for each normal Main Attack.
- The original attack on the primary target remains Main; each additional hit is one **Secondary Attack**, to a **different enemy within the detachment's normal range**. Each extra hit deals **100% of the detachment's existing casualty-adjusted effective power**, i.e. uses `phase2SurvivingPower`, with no additional per-soldier multiplier.
- Each Q/E detachment performs its own Main Attacks independently. No recursion, no extra Main Attack counter advances. A primary killing blow still allows eligible secondary targets to be hit. The enemy pool can supply fewer targets; then unused extra attacks are skipped.

## Battlefield-control balance adjustments carried into v4.38

| Control | Footprint | Slow | Enemies affected | Selection / release |
| --- | --- | --- | --- | --- |
| **Bran — Blocking Presence** | **3×3 square** centered on Bran; the eight neighboring tiles include diagonals | **35% normal movement speed** | Up to **three** enemies | First entrants stay locked; free slots when a target dies, leaves the square, or Bran becomes inactive |
| **Melee Regiment — Intimidating Banner** (including Swords) | **3×3 square** per independent Q/E detachment | **50% normal movement speed** | **Unlimited** enemies in the area | True continuous AoE; no target selection |

- Chebyshev area test: each enemy within 1.5 world units on **both axes** of the source unit is in the corresponding 3×3 grid-cell footprint. This includes diagonals and moving enemies between tile centers.
- Multiple sources never multiply slow values: only the strongest applies. Bran + banner = 35% (not 17.5%). Attack rates, basic targeting and damage are unchanged.
- The former immobilization state is replaced by `branSlowed`. Patrol Scout keeps its normal back-and-forth path and now **continues walking** at reduced movement speed. No other patrol behavior changes.
- The first three available Bran targets are selected on the existing 0.2-second host tactical-control interval, not recalculated every frame; movement penalties apply in the normal march step. Enemy status is included in guest snapshots.

## UI and networking
- Reward cards show the correct ranks, effect descriptions, and current per-unit calculations. The Training Ground grant list includes the new upgrades and the combat log source dropdown includes their IDs.
- Protocol **438**, wire schema **10**, and room app identifier `io.itch.veilwards.p2p.v438` ensure a v4.38 host doesn't accept old v4.37 clients. Guests receive `branSlowed` and `intimidated` enemy flags and updated ally HP.
- The three-card recruitment shop, independent reward choice/Ready flow, Patrol Scout, and deferred performance notes are preserved.

## QA and caveats
- **200/200** source-level Node tests pass as of release. Tests cover timed regeneration, damage/skill interruption, ownership, ranks, Mira's selection and heal amount, Veterancy's distinct full-power Secondary hits, 3×3 areas, unlimited banner targets, strongest-slow wins, Patrol Scout continued movement and new wire status.
- Verification: `python build.py`, `node --test tools/regression.test.mjs`, `python tools/verify.py` in the full recovery kit.
- **Not verified on a physical Android device or live multi-client WebRTC.** Preview images show actual reward HTML/CSS with **illustrative** numbers; they are **not** live gameplay/WebGL screenshots.

## Deferred, unchanged
1. Finish remaining Phase 2 **non-Ascension** mechanics and advanced RTS controls.
2. Then profile and optimize shadow rendering (measured 28–29 FPS shadows ON vs 75 OFF on the prior scene).
3. Only afterward begin Ascension.
