# C09 A04 M01 • Training Solo review

[Original A](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/blob/e140c4681905f926113002f38e4e10a15c8f024a/scrolls/P-VIS-03/P02-C09-A04-M01-MERC/A/Veilwards_MOV-02_C08_Continuous_Arrival_Solo.html) · [Standalone B](../../artifacts/P-VIS-03-P02-C09-A04-M01/Veilwards_P-VIS-03-P02-C09_A04_M01_Engagement_Spacing_Solo.html) · [Matched movie](AB.mp4) · [Source](https://github.com/khunphaengaming001-debug/VEILWARDS-MERC-2-Lab/tree/942dd8c69052647294cf05c39d82afb78769a464) · [Source return bundle](RETURN.bundle)

Download each HTML and open offline. Reset, select a role and press **Targets**. For a normal approach, press **Attack** immediately. For close contact, tap the empty tile just short of that lane’s wisp, wait for arrival and press **Attack**. Try Stop or Break away during the step. The two Alphas have separate lanes. The movie uses an occupied-tile Move through the order handler because tapping the wisp itself selects Attack. It shows 2.64–6.00 s of each drill, including Attack at 3.40 s, in matched crops of default RTS zoom at 25 fps and 1× simulation speed.

## What changes

Only the opt-in builder adds an authoritative, straight outward waypoint to an eligible fresh neutral manual Attack. The existing Solo owner, Training combat, active regiment, Alpha half, Vanguard or lancer type, live stationary target and order checks apply. Queued execution, non-neutral assignments, point control, busy skills, moving targets and blocked space decline the adjustment. The step checks the entire remaining segment against active footprints and a conservative rectangle of terrain cells. It can decline a diagonal near an obstacle even if the centerline would fit. No detour, persistent reservation or new path search. A same-target reclick retains the original endpoint. The order loses its step on completion, obstruction or target motion. Replacement uses the ordinary order machinery.

Nominal distance uses current range less the existing 0.12 inset. Trigger below nominal − 0.18. Aim at the near edge, nominal − 0.06, to minimize displacement. Reject travel over 1.02 tiles and cap pace at 1.05 tiles/s with C08 acceleration, reversal braking, arrival and collision. The marcher separates facing from travel bearing during the step. Free members follow formation facing and reverse their stride clock when traveling backward. Contact and committed stroke logic retains priority. There are no changes to weapon eligibility, attack timing, damage, target cues, shared engine files, viewer ownership or network format.

## Six-second measurements

Against a stationary, invincible Training wisp at 40 ms, A stayed at 0.7601 tiles. B began moving on the first update after Attack. All five members remained in the target-facing half-plane in the straight close trials. The first hits below occurred during Move. Each hit had a corresponding main action and observed main cue. Neither build received damage with enemy attacks off.

| Alpha | B travel | B endpoint | Last movement after Attack | A and B hit times |
|---|---:|---:|---:|---|
| Vanguard | 0.5099 | 1.27 | 0.96 s | 1.56, 3.56, 5.56 s |
| Spearman | 0.9599 | 1.72 | 1.40 s | 1.12, 3.12, 5.12 s |

The 20 ms and irregular runs reached the same bands. Last movement came at 1.02 and 0.987 seconds for Vanguard and 1.44 seconds for Spearman on both clocks. Reclicks every 40 ms did not change travel, poses or combat. There were no new path requests during the stationary step. In the separate retaliation fixture the wisp resumed pursuit, ending the adjustment after 0.3542 / 0.3548 tiles. Each build received 21 damage per role and delivered three hits. B recorded one additional path call as the enemy resumed pursuit. The position change can alter future opportunities even though these short hit counts matched.

## Focused checks and limits

- [Paired measurements](results.jsonl) cover 80 six-second A/B pairs. All 52 protected pairs matched exactly. Each of the other 28 had a single adjustment, including interrupted steps. The standard harness passed 178 targeted checks and individual-animation completed. The three browser clocks are 40 ms, 20 ms and repeating 9/31/27/13/16/24/33/7 ms. Each role had four cardinal direct attacks, +z Attack-Move, occupied Move, close reissue and repeated reissue on each clock. Protected pairs compare full serialized state, transient events, physical steps, momentum history and RNG, plus submitted poses from 3.2 s. The separate comparison of repeated clicks against one click ignores the fixture RNG seed, which can differ before tick one.
- Extra 40 ms fixtures covered a rear enemy, second Alpha blocking or entering the corridor, a custom obstacle, comfortable distance, assigned Defense, a point-control presence guard, existing enemy velocity, a shifted or removed target, replacement Attack, Hold, withdrawal and autonomous closing. Interruption after 0.20 s cleared the leg on the first affected update. Position, obstacle, mode and velocity injections isolate decisions. The capture test sets the point-control flag during order acceptance only. It does not simulate capture scoring. The panel scenario uses the Targets, March and Attack handlers. Rendered close-reissue traces omit the bulky serialized authority string. Actions and incoming damage in the JSONL file are global ledger events, so fixtures with another attacker can include its attacks.
- The paired harness instruments copies in memory and uses the Training order handlers. Offline pointer smoke uses unmodified HTML embedded in Chromium. Browser policy blocked direct file navigation. The response checks measure simulation updates, not device input latency. No physical-device timing claim.
- In changed windows, quarter-step interpolation between submitted matrices gave minima of 0.24635 body-to-peer, 0.14735 boot-to-boot and 0.07644 weapon-to-peer tiles. The sampled lowered spear minimum was 0.15296. The inherited limits are respectively 0.19, 0.05, 0.07 and 0.15. The smallest margins occurred on target replacement. No clearance waiver. Peak member displacement was 0.09614 tiles per update, committed stations stayed planted and flat boot centers stayed at 0.061–0.078. These finite checks cover the selected squad, not continuous geometry or inter-squad mesh contact. A clearance value of 10 indicates no qualifying sample. Owner judgment of gait, contact and the longer Spearman step is still needed.

## Reproduction and source gate

MERC handoff/c09-a04-m01-c08-source resolved remotely and locally to the exact base. The documentation commit above was read separately. The original delivery commit 0a6e55becb6ae12489e3e7f8be2c591b756b1dc1 is upstream provenance and unavailable in MERC. The copied A blob and clean rebuild both hash to 8da805c72e4e0436ba09a13861fab5d0b422ef20 and compare byte for byte. No HTML or metadata normalization.

| Revision | Commit | Full tree | src |
|---|---|---|---|
| C08 | e440f31b103533fdff2f17d25a8baa36621e1f7c | ea20c45808f5fe5b51d5505cecb6e47feb01b641 | 924d2edd75e3f0795e7ab08ea40e61c132d5f74a |
| B | 942dd8c69052647294cf05c39d82afb78769a464 | 10fa61e4b07416d20ae5b48d5eadfb2b98c1fcd7 | c9d374b559098d6f1d1dde26d6660c36b363038d |

B’s parent 8a8045b11b0f23a19edeb1097a8e2b5c9106fd8c directly descends from C08. RETURN.bundle contains those two source commits and requires the base. Verify with git bundle verify in a clone with C08. The evidence commit is separate.

Use a clean worktree at each source commit. Stage only the Three.js modules and license portion of the existing preparation script. The builder checks the module pins. Run the matching builder at each revision.

```sh
head -21 tests/miniature/recovery/prepare.py | python3 -B
# A
python3 -B tools/build_miniature_arrival.py dist/three
# B
python3 -B tools/build_miniature_engagement.py dist/three
```

- A SHA-256 `d3b5ec4f877a08ed7296b5833af3d963ae59127137e19882053eaf13ac5edc25`
- B SHA-256 `084a74f2764720443ea84502a05670c8faa9d9684d8ef22dcd4ca36650b1f1fa` reproduced in a separate clean detached worktree.

For diagnostics, use the evidence checkout, place both pinned files in dist and run from the repository root with Chromium, Python Playwright, Pillow, FFmpeg and DejaVu Sans installed.

```sh
T=tests/miniature/engagement
python3 -B "$T/check.py" > dist/results.jsonl
python3 -B "$T/verify.py" dist/results.jsonl
python3 -B "$T/smoke.py"
python3 -B "$T/film.py"
```

[Standard checks](standard.log) ran at B with THREE_BUILD_DIR pointing to dist/three. The shared verifier builds its own distributions. Only the paired browser checks exercise the opt-in behavior.

```sh
THREE_BUILD_DIR=$PWD/dist/three python3 -B verify.py --test-name-pattern='v4.4[2345]|NAV-01|MOV-02|[Hh]ostile block'
node tests/individual-animation.mjs
```

This isolated trial stops for owner feel and Central Management review. Physical desktop and Android, actual Campaign and capture play, co-op, crowds, broad performance and full release gates remain deferred. No merge, rollout or release.
