# Batch 2E manual checklist

Candidate `cf2-batch2e-02`; development only. Existing Three.js dependency requires internet.

1. Open Solo Training, place an allied attacker and adjacent invincible dummy. Focus the army. Confirm a two-second ordinary interval, compensated fractional ATK and approximately two seconds between starts.
2. Apply +100% speed in ORDINARY CADENCE during a countdown. Confirm the current remainder stays unchanged and later intervals become one second. Apply +1000%: effective bonus caps at +300%, interval 0.5s. Clear targets for a while; reintroduce one and confirm one ready action, no stored burst.
3. Cast Wide Slash/Whirlwind while an ordinary action is counting down. Confirm readiness continues, waits during the skill and executes once afterward. Request a skill during an ordinary attack; confirm it waits for that action rather than executing simultaneously.
4. Test Wren's fifth attack and Regiment's third attack. Thresholds/counters stay unchanged. Each Regiment detachment has its own countdown. Archer Backup remains an independent 1.08s Secondary and does not reset ordinary readiness.
5. Place Mira with wounded allies. Confirm ordinary healing every two seconds, a held ready action while everyone is full, and preserved ATK/casualty/formation/Mend coefficients. Use the comparison table for expected nominal values.
6. Keep an ally active; defeat another army, then skip DBNO. Confirm its ordinary countdown continues and the army executes no action while inactive. On ordinary respawn a ready offensive action may start immediately and must remove protection before damage. Movement/healing retain protection; Mira's healing secondary retains it too.
7. Defeat the whole party. Confirm the existing five-second grace, one-charge Last Stand, frozen ordinary/active timers during its pause, full restoration without resetting the ordinary countdown, and failure after another unrecovered wipe. Critical objective failure still overrides recovery.
8. Check a stage transition and recovery checkpoint: remaining timer, raw speed, previously scheduled interval and counters must carry forward without repeated ATK compensation.
9. In a live room, verify host/guest intervals/readiness and same-tab reconnect during recovery. Guests must not independently schedule actions, grant speed changes or restore armies. This live session remains a manual check.
10. Record sustained cadence, a speed change and recovery in Solo Training. Inspect execution/readiness/deferred events and full-precision stats; repeat with recording disabled. Review the actual mobile screenshots, then check physical Android separately.

Automated engine and software-rendered Chromium checks are complete as documented. Physical Android and live WebRTC certification have not been performed.
