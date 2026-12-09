# EN-VIS-01-ANIM-01 movement verification

The video runs the published MESHY-03 checkpoint on the left and ANIM-01 on the right, at the same rate of simulation time. The allied lancer warband marches in the same scene for a direct comparison with the integrated C09 behavior. All five chapters use the same scales and camera for both takes. The transient notification overlay is hidden so it leaves the figures visible. [Comparison video](comparison.mp4)

| Start | Scene |
| --- | --- |
| 0:00 | Allied lancer warband and all three enemy archetypes march, including every Swift member |
| 0:03 | 90° changes and repeated 180° reversals |
| 0:07 | Direct approach, melee, a target turn, and then disengagement and recovery |
| 0:16 | Uneven terrain and raised tiles |
| 0:21 | Swift and Wisp partial losses and the Brute collapse |

The corrected Swift traveled 3.41, 3.41, and 3.41 tiles during the sampled march interval. All three retained active gait throughout that interval. Stable member identities used 2 distinct station assignments during the turn sequence. The render cadence test returned identical controller poses with a render every simulation tick and a render every seventh tick.

The same render cadence change displaced the MESHY-03 Swift by up to 0.144 tiles, Wisp by 0.062, and Brute by 0.038 in the patrol probe. Position, heading, and gait matched exactly between the two render cadences for all three archetypes in ANIM-01. [Render cadence measurements](render-cadence-comparison.json)

The MESHY-03 flat turning probe had 45 sampled ticks with anchor displacement above 0.018 tiles. It reproduced bursts of uneven figure travel through turns. It did not reproduce a persistent stationary rear member during sustained flat translation. Before-and-after traces cover uneven footing and recovery as well. [Original Swift turn probe](meshy03-swift-reproduction.json)

The combat fixture produced real strike pulses for Swift, Wisp and Brute, separated Swift gesture times, and restored all surviving Swift gaits after disengagement. The casualty fixture displayed three falling figures, then retained three survivors after all collapses had cleared. End-state authoritative hashes matched across all five visual fixtures and all five benchmark workloads. The exact HTML passed browser boot with networking disabled, and 49 targeted engine checks passed. [Pose and authority trace](verification.json)

With aggression disabled and both sides protected, the Brute retaliated against the committed attacker. Its position, route and both health pools remained stable, and clearing the field released every active enemy batch. [Retaliation check](retaliation.json)

The owner may still see sliding on terrain risers, overlapping silhouettes in tight formations, or abrupt motion when a unit is teleported. Shadow correction and owner review of motion and physical mobile performance remain pending.
