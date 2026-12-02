# RES-01 · Resurrection reliability investigation

## Release disposition

The owner authorized v4.48 promotion with the intermittent resurrection failure documented as unresolved. The isolated RES-01 handoff, battlefield Assist, and diagnostics corrections are included. Reproduce the intermittent report using the owner’s original expedition setup and collect the opt-in rescue logs.

The investigation started from C01 commit `010c930c4ccb2bc945364cbbc7cd662d743125ef` and confirmed its `src` tree `f39e244be59300510a4b030c7c9c099496076fe5`. Matched before-fix probes also ran on official v4.47, `bab08b94db525a21a4d377398269996dfce540c4`. See [PR #15 and C01 evidence](https://github.com/dorgesilas/Veilwards/pull/15).

## Owner observations

| Observation | Established result |
| --- | --- |
| Movement finished near a DBNO ally but automatic assistance failed | Plain Neutral arrival started rescue on the next recovery update on both revisions. A Neutral arrival with a fresh autonomous attack could miss the rescue entirely. The controlled deadline case reproduced on both revisions. Attack-Move and Defend continued to block rescue as persistent player assignments. |
| Manual Assist required the recovery menu | Reproduced on both revisions in Chromium. Clicking the downed marker with two selected eligible helpers issued ground movement. The active-unit picker excluded nonliving armies and the click fell through to the ground command. |
| Resurrection seemed to stop during continued gameplay | Unreproduced. Repeated recovery, cancellation, reassignment, expiration, respawn, AI companionship, transitions, and Host/Guest commands did not produce a persistent loss of automatic or manual assistance. The original sequence and authority state are still needed. |

## Combat contract

CF2-25–31 give eligible active helpers a circular, center-to-center radius of three tiles and suspend ordinary attacks, active healing, active skills, and movement while helping. Damage alone does not interrupt. Issued player orders and per-episode cancellation take precedence. Chronological lock deadlines and tie ordering come from the lifecycle contract. The RES-01 directive clarifies that autonomous self-defense gives way after a committed action and that a still-active tactical assignment retains priority. [Combat Foundations II](contracts/combat-foundations-ii.md) · [Lifecycle timing](contracts/lifecycle-timing.md)

## Reproduction and correction

The controlled procedures below use 50 ms updates on the production source with Training Ground or expedition fixtures. Bran is the downed Warband at (8, 7) unless noted. Kael is the helper. Tests use the damage tool or an authoritative DBNO transition, and the same command path used in play. Short countdowns in fixtures sample the tail of the normal DBNO timer.

| Scenario and procedure | Expected | C01 and v4.47 |
| --- | --- | --- |
| Put idle Kael at (10, 7), then down Bran. | Assign Kael on the next recovery evaluation. | Assigned. |
| Down Bran, then issue Neutral Move from (13, 7) to (10, 7). Pause on arrival to inspect the route and assignment. | The route has priority while active. Assign after the final waypoint. | Assigned on the next recovery update. Velocity could remain positive while the position was held. |
| Issue Neutral Move from (9, 7) to (10, 7). Sample Kael at (9.99, 7) in the last movement frame with a live enemy at (10, 8), the basic attack ready, and 150 ms left on Bran’s DBNO timer. Advance five 50 ms updates. | Start rescue before a new autonomous attack once the route completes. | On arrival the movement loop emptied the route and immediately started a new 340 ms attack. Recovery had already run for that update. Bran entered ordinary respawn before the attack lock expired. **Inherited defect.** |
| Put an enemy at (9, 8) so Kael starts a basic before the final waypoint, then down Bran and finish the move. Separately, cast a Warband skill next to a live enemy and down Bran during the active skill lock. | Finish the committed action, then assign. | Both locks resolved and handed off correctly. With a Lone Hero at (8, 6), a live enemy at (8, 7), and a DBNO ally at (9, 6), the timed cast finished and started a fresh basic before the next rescue evaluation on both revisions. **Inherited defect.** |
| Start Kael’s basic at (10, 7) and issue his active skill while the attack lock is still live. Down Bran while the skill is queued. | The queued player skill executes, then rescue starts after its lock. | Auto rescue assigned at ordinary unlock before queued skill processing. The skill stayed queued. **Inherited defect.** |
| Issue Attack-Move and Defend separately from (13, 7) to (10, 7), with Bran already down. Issue Hold after arrival. | Persistent assignment blocks auto until released. | Both orders stayed assigned after arrival. Hold released the assignment and rescue began. |
| Issue a Neutral manual attack against a 1 HP enemy at (10, 8), then down Bran. Wait for the attack to finish. | Target loss clears the manual order. Rescue begins after the committed attack. | Passed. A persistent base order still takes priority. |
| Enter Hero Focus with a Lone Hero at (8, 6), down an ally at (8, 7), then exit Focus. | Focus blocks while active. Exit permits assistance on the next evaluation. | Focus is exclusive to the v4.48 candidate. The candidate path hands off on exit when that helper has no per-episode cancellation. An earlier explicit cancellation still suppresses automatic reassignment for the episode. |
| In Solo with a companion at (10, 7), leave 220 ms on the companion’s basic lock and down Bran. Allow the companion to make its normal tactical decision. | The AI finishes the current attack and can assist within range. | AI issued an anchor route while the lock ran. The route was treated as a player order, and Kael left the rescue neighborhood. **Inherited defect.** |

Recovery now gives the next evaluation priority over a fresh autonomous attack when a movement route, cast, or order ends inside the action loop. A queued player skill counts as a player order. Solo companions yield new AI decisions to nearby eligible recovery and can assist from their own autonomous routes. Assisting clears route and march velocity. Duration, range, damage interruption, cancellation suppression, timing ties, and Hero Focus behavior follow the existing contract.

To reproduce the battlefield interaction independently of auto-rescue, place two helpers in range with Defend assignments, down an ally, select the helpers, and click the center of the fallen ally’s dark ground marker. This now sends existing Assist commands to each selected helper in range. An intentional marker click with no in-range helper reports the range issue and is consumed. A downed target that becomes unavailable between press and release also consumes the press. Where visible targets overlap, distance relative to the marker footprint and the living pick ellipse resolves the tap, with exact ties favoring the living target. Desktop right-click still forces a ground order. Drag, pinch and cancellation keep their existing gesture behavior. The recovery menu still offers **Assist with selected**.

Guest clients send the existing Assist message already used by the recovery menu. The host verifies ownership, lifecycle, range, Focus state, and execution locks. A guest sees the host’s result through a state snapshot.

## Intermittent failure and recording

Specific lifecycle checks covered five simultaneous two-target episodes with two helpers, last-helper withdrawal, alternating cancellation and explicit reassignment, normal expiration and respawn, a new DBNO episode after respawn, a wave change, a real next-encounter checkpoint, three companion recovery episodes, and authoritative Host/Guest assists with a pending lock and a rejected foreign command. Existing suite cases also cover damage, last-stand ties, and old checkpoints.

1. Open the v4.48 Solo HTML in a WebGL browser, or use the v4.48 Multiplayer ZIP with the usual web or itch.io hosting. Add `#res-01` to the game’s address and reload before starting. For a room, enable it on both the Host and the Guest before joining.
2. Play the same expedition and setup that showed the problem. If recovery stops, keep the affected army selected and try the visible marker and then **Assist with selected** in the recovery panel.
3. In the battlefield controls, click **Export rescue log** (under **Settings** in RUI-01) as soon as possible. Send `veilwards-rescue-log.json` with the approximate wave, role, and the last order the helper received. In multiplayer, identify each file as Host or Guest. Capture the Host log even if the symptom only appears on the Guest.

The trace records nearby changes in eligibility, assignment and cancellation, lifecycle transitions, explicit command results, and a final snapshot of recovery state. It keeps the most recent 512 events and reports how many earlier events rolled off. It covers ordinary expeditions as well as Training Ground. The existing Training Ground combat recorder is available for a controlled reproduction.

## Verification

- Full gameplay suite and benchmark suite via `python3 verify.py`. 1,107 gameplay checks and 31 benchmarks passed, including the seeded lifecycle comparisons. The Batch 1 numerical output matched the checked-in fixture.
- C01 separately passed its 1,089 gameplay checks, 31 benchmarks, and Batch 1 comparison in this environment. C01’s independent render, Recovery Kit, and performance evidence still covers the original candidate. RES-01 reuses the marker geometry and changes input around it. See [C01 verification](https://github.com/dorgesilas/Veilwards/blob/712cde41288fc768fc20f5d5105cff681c1666a4/hf-int-01-c01/C01-VERIFICATION.md).
- Targeted Chromium checking uses trusted mouse and touch events on the built game at 1200 × 675 and 844 × 390. Playwright, Three.js 0.180.0, and Trystero core 0.26.0 are needed for the repeatable browser runner `node --test tests/rescue-assistance.browser.mjs`.
- Native Chromium WebRTC connected the desktop Host and landscape Guest using Trystero core, local signaling and TCP TURN. Each role issued two Assist commands by clicking or tapping the other player’s downed army. The Host committed each pair and the Guest received both two-helper counts through snapshots. A separate VM case verifies pending execution locks and rejection of a Guest request for a live Host-owned helper.
- The browser runner's native case uses `RES01_TURN_URL` to point to a local TCP TURN fixture with the test username and password both set to `res01`. The browser checks used a local relay and touch emulation. Public signaling and physical-device acceptance are still open.
