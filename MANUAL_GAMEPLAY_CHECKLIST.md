# Batch 2D manual gameplay checklist

Candidate: `cf2-batch2d-02`. This is a development candidate, not an official release.

1. Open the Solo HTML with internet access for the existing Three.js dependency. Enter Training Ground, place a Warband, focus it, and press LETHAL HIT. Confirm DBNO and a five-second PARTY DOWN banner.
2. Let grace expire. Confirm the charge is spent immediately, a separate five-second LAST STAND countdown appears, and the battlefield clock, enemies, objective HP and cooldowns stop advancing. Confirm full HP/models at the stage spawn after the countdown, with no invulnerability.
3. Defeat the party again. Confirm another five-second grace followed by expedition failure; no second emergency recovery.
4. With several players/armies, leave one army active. Confirm there is no party-wipe grace. Repeat with only Regiment Bravo active.
5. Recover an army during grace. Confirm cancellation. Test a Regiment ordinary respawn finishing exactly at the five-second boundary; recovery must win.
6. Keep another army alive, skip a defeated army's DBNO, and wait for ordinary respawn. Confirm Protected 3s, rejected incoming damage, and protection retained through movement/healing. Initiate a basic attack or damaging skill: protection ends before damage. Assisted resurrection and fixture Heal/Reset must grant none.
7. Cast an ability, then defeat/recover that army. Confirm cooldowns continue in DBNO/respawn and remain at their current values on recovery. Confirm they freeze during Last Stand.
8. Confirm permanent upgrade ranks, intrinsic abilities and accumulated every-N attack counters survive defeat/recovery. Temporary effect stacks must clear on DBNO. Defeated aura sources must stop supplying their aura.
9. Spend Last Stand, complete a stage and continue. Confirm no charge replenishment, no duplicated rewards, and preserved cooldowns/counters.
10. Destroy the Beacon during grace; repeat with a pending Last Stand pause. Confirm immediate critical-objective failure and no restoration. Ordinary capture points must not fail the expedition unless explicitly marked critical.
11. In a live multiplayer session, disconnect a guest during grace and during Last Stand. From the same tab, rejoin the same room while the host remains running. Confirm the original army owner/resources, spent charge/countdowns and authoritative restoration. An unrelated peer must not reclaim that slot. New-tab/reloaded-tab recovery and host migration are outside this candidate.
12. Start the Diagnostic Recorder in Solo Training, repeat recovery/protection/failure, stop/export, and inspect transition records. Compare gameplay with recording disabled.

Automated actual-engine and software-rendered Chromium checks are completed in the accompanying report. This checklist remains for hands-on gameplay review, physical Android and live WebRTC testing; those devices/sessions were not available for certification.
