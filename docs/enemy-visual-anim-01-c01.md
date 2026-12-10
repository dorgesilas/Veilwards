# Enemy Visual Laboratory · ANIM-01-C01

C01 builds from [ANIM-01 source](https://github.com/dorgesilas/Veilwards/commit/e8a0dae8d1701644b2e8d4cfee0d6a6c7a1c3bb6). The [ANIM-01 Solo and evidence](https://github.com/dorgesilas/Veilwards/tree/9bc2247a66108d47d427b64d01366637700aad20/experimental-delivery/en-vis-01-anim-01) are the recoverable checkpoint.

## What the investigation found

| Report | Cause and correction |
| --- | --- |
| Attacks felt abrupt on contact | ANIM-01 started the visual swing from the committed attack pulse, at the same time damage was resolved. The figure had no pose preparing for that strike. C01 forecasts the next contact using the observed target, remaining attack cooldown and measured approach. It eases into each archetype's wind-up and uses the actual strike event for contact and recovery. |
| Rear Swift stayed out of the engagement | In a diagonal melee fixture, ANIM-01 kept a rear march slot after closing. The rear figure stopped behind its two partners and swung farther from the target. This was a combat-station defect, distinct from a figure losing gait while traveling. C01 rematches surviving figures to three positions on a shallow combat arc, then rematches to march slots on disengagement. |
| Diagonal fights looked unreliable | The original engine could acquire targets and land hits from all eight approach directions. Its range is Euclidean and its strike direction is continuous. In ANIM-01, the march depth persisted when the target was diagonal, and blocked motion fell back to world X/Z axes. The new combat destinations, facing, and fallback steps use the actual target direction and its perpendicular. |
| Passive enemies stopped striking | ANIM-01 kept each attacker for three simulation seconds after its last hit. C01 keeps the real attacker while it is valid and inside the existing melee range. Walking away, death, removal or a lab reset ends that commitment. A neutral unit cannot start one by approaching, and guard retaliation never schedules pursuit. |

## Reviewing the build

The Solo HTML starts in Training Ground. **Redesigned · Individual** uses the new poses. The existing comparison modes, Meshy variants, scale presets and casualties remain available.

Try **Sustained combat** for repeated wind-up and recovery. Use **Invincible testing** to hold the same fight in place for viewing. With **Enemy aggression** unchecked, land a hit and keep the attacker inside melee reach. A passive dummy will keep responding at the ordinary cadence. **Reset combat** clears remembered attackers. An ordinary allied auto-attack after the reset can start a fresh engagement.

Swift pulls a hand back briefly. Wisp visibly takes the sword back before driving through contact and recovering to guard. Brute shifts its weight as it chambers the fist. All retain independent facing, gait, and bounded continuous stepping. Contact for the lead pose follows the real strike cue, with the other figures' cosmetic timing staggered. The weapon and body motions are all presentation.

## Implementation boundaries

The lab build adds a read-only observation at the existing target choice and records the actual strike at the damage call site. The viewer never schedules an attack. The original range, cooldown, damage and target choice in aggression-enabled combat are unchanged. The passive guard registry uses real hits, with no expiration while its chosen attacker remains reachable.

C01 calls the existing allied station matcher, ground checks, bounded step, gait envelope, rotation utilities and neighborhood grid. The combat plan considers a fixed set of local alternatives with a capped search for nearby army anchors. It uses these authority positions so varying render cadence cannot change the plan. Crowded positions can still make figures yield. The controller runs on simulation ticks, and accepted Meshy geometry, allied ANIM-01, engine code and network schemas are shared with ANIM-01.

An attack that is already due when a target first becomes legal can happen immediately, including the first provocation of a passive guard. There is no advance warning available before that event. C01 uses a short presentation-only lead-in in those cases. A guaranteed full pre-hit wind-up would require an owner-approved change to start an authoritative preparation phase before applying damage.

## Reproduction

Use the pinned renderer setup in the [importer guide](enemy-visual-meshy-02.md#reusing-the-import). Build with `python3 tools/build_enemy_visual.py --three-build-dir package/build`. Serve that output and the previous ANIM-01 Solo as two URLs, then run the browser checks and matched capture.

```sh
node tools/enemy_engagement_evidence.cjs ANIM01_URL C01_URL test-results/enemy-engagement --video
node tools/enemy_animation_benchmark.cjs ANIM01_URL C01_URL test-results/enemy-engagement/benchmark.json
```

The diagnostic trace contains first-hit timing, station range, facing, anticipation, contact and recovery in 24 directional approach cases. It also covers invincible lab guard retaliation, a turn and disengagement among multiple groups on raised terrain, and pose invariance across sparse and full renders. The video flag records fixed-step before-and-after JPEG sequences with transient toasts hidden.

Owner visual acceptance and physical mobile testing are pending. Shadow correction and the dedicated optimization phase remain deferred.
