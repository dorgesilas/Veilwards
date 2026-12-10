# EN-VIS-01-ANIM-01-C01 motion verification

The comparison shows the published ANIM-01 on the left and C01 on the right at identical simulation speed. It uses the accepted Meshy assets, the same scale and camera for each take, and 12 fixed-step frames per second. The transient lab notification is hidden to keep the figures visible. [Before-and-after video](comparison.mp4) · [Eight-direction Swift sheet](compass.png)

| Start | Scene |
| --- | --- |
| 0:00 | Swift northeast approach, hand preparation and all three figures in melee |
| 0:03.4 | Wisp sword wind-up, swing and recovery |
| 0:07.3 | Brute weight transfer and heavy strike |
| 0:11.9 | Multiple groups on uneven terrain, approach turn, melee and withdrawal |
| 0:19.2 | Passive retaliation after one allied hit |

## Eight directions and real contact

The directions describe where the enemy starts relative to the allied defender. The tests ran all eight approaches for every archetype. Both builds acquired the target, dealt damage inside the original 1.1-tile melee range, and sustained the same cadence and hit timestamps. The final authority hashes include unit positions, health, cooldowns, strike events and damage records. The test used actual ally damage in these cases.

Preparation starts when the load pose crosses 0.18 before the first hit. All cases reached that pose while still following the approach route. The table gives measured first-hit look-ahead and sustained visual distance to the target. Contact is the lead figure's scheduled impact pose, measured against the authority event.

| Archetype | First wind-up lead | Lead impact delay for prepared hits | Sustained figure range |
| --- | ---: | ---: | ---: |
| Swift | 150–167 ms | 0 ms | 0.681–0.681 tiles |
| Wisp | 300–317 ms | 0 ms | 0.759–0.759 tiles |
| Brute | 383–383 ms | 0 ms | 0.833–0.844 tiles |

The largest sampled sustained facing error was 0.00°. The lead gesture's committed direction differed from the line to the target by at most 1.47° at an attack tick, including approach poses still stepping into place.

With a raised-map pillar in one nominal Swift slot, the diagonal fixture chose goals on open ground, kept all three displayed positions off the pillar, and continued to strike. [Blocked diagonal station trace](blocked-diagonal.json)

The separate surprise fixture spawned a ready Brute inside reach. Both builds dealt the first hit on the first simulated tick. C01's visible contact followed after 85 ms because no target was known before that tick. Starting every wind-up before damage would require a gameplay preparation phase approved by the owner.

## Rear Swift reproduction

In the matched northeast duel, the ANIM-01 rear member held at 1.087 tiles while its companions held within 0.642. Its feet settled and its arm animation fired from the rear. This reproduced the visually inactive combat position. C01 brought that same member onto the shallow arc at 0.681 tiles. All three figures used separate gesture times on the same authority strikes. Once in place, their feet could hold an active combat station.

The raised-ground trace covers six groups with a commanded target turn during approach. The Swift crossed from lower ground onto the raised tiles, took combat stations, and all three gaits resumed as the group withdrew. The renderer left the controller poses identical when asked to render every simulation tick and every seventh tick. This test covers the intervening combat with all three enemy archetypes. A separate check issued a withdrawal along each of the eight directions for all three archetypes and verified target release, active gait and recovery of march station depth. [Pose, gait and combat trace](verification.json) · [24 approach recovery traces](compass-recovery.json)

## Passive guards

A neutral ally could stand closer than the eventual attacker without starting combat. After one allied hit, ANIM-01 dealt 4 retaliations during the 7.5-second isolated observation. C01 dealt 8 at the same 0.95-second cadence, all aimed at the original attacker. Both sides kept their health under Invincible testing. Leaving melee ended the commitment while the passive dummy stayed put. Returning, defeat, and Reset combat did not trigger further strikes by themselves. A fresh hit could start a new engagement.

The published HTML opened offline. The checked asset hashes matched ANIM-01 for all three models, and 49 targeted engine checks passed. Owner animation review and physical mobile performance are pending. Rigid feet can slide at terrain risers, crowded poses can overlap, and shadow correction remains deferred.
