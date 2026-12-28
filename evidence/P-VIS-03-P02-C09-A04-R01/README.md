# R01 · Where the detachment stops

**Decision requested.** Keep the existing approach from outside weapon range. Decide whether an explicit attack issued from *inside* the usual engagement distance should permit a short outward step. That would establish a new authoritative movement policy. The four cardinal attacks gave no evidence for increasing ordinary stopping distance.

## What reproduced

A single stationary Training wisp stood three tiles from the selected Alpha on flat ground. Each case ran for six simulation seconds at 40 ms per update. The table gives the closest centre-to-centre distance in tiles. Range, root paths, target positions, route endpoints, observed main cues and action counts matched between corrected C08 and A03 across all 14 paired cases.

| Order | Directions | Vanguard | Spearman |
|---|---|---:|---:|
| Explicit Attack | +z, −z, +x, −x | 1.316 each | 1.745 each |
| Attack-Move to occupied tile | +z | 1.316 | 1.757 |
| Move to occupied tile | +z | 0.760 | 0.760 |
| Move, then explicit Attack at 3.4 s | +z | 0.760 | 0.760 |

The last case reproduces a close-looking attack. On reissue both roots stayed where collision had stopped them. Both still faced a living target and completed three main actions over the run. During these trials the root never reached the enemy centre or crossed to its far side. A03’s nearest displayed Vanguard member in the move-then-attack trial came within 0.327 tile of the wisp centre. The wisp’s navigation radius was 0.32. Silhouette, weapon and perspective can therefore suggest contact well before centres coincide. Navigation radii do not measure mesh contact. Without the owner’s exact input sequence the original incident remains unattributed.

| Final RTS crop | Direct Attack | Move then Attack |
|---|---|---|
| Corrected C08 | ![Direct](C08.png) | ![Close start](C08-close.png) |
| A03 | ![Direct](A03.png) | ![Close start](A03-close.png) |

Cyan marks the authoritative root projected onto the ground. Orange marks the target and its approximate navigation footprint, scaled from its projected horizontal radius. Squad 1’s flag pole is a separate render element. In the +z direct Vanguard case the flag stood at z=6.424, root 6.684, target 8.000. The first observed main cue occurred at 1.56 s approaching +z, 1.96 s toward −z and 1.64 s on either horizontal approach. Spearman times were 1.12, 1.52 and 1.20 s respectively.

## Why the orders differ

Line references below address the exact standalone C08 HTML. The shared movement and combat source is in src/engine/03_pathfinding_ai_and_combat.part, with rendering in 04_world_camera_and_rendering.part.

- Explicit Attack stores the target ID, clears the previous route and calls pursuit (4420–4426, 4651–4659). Attack-Move maintains an issued destination and acquires eligible opponents along the route (4581–4628). Both engagement paths call pursueTacticalTarget. The destination saved for order resumption can differ from the next physical waypoint.
- manualTargetRoute (4505–4524) tries reachable tiles inside range minus 0.12, then legal range. Navigation cost ranks candidates. The pursuit test (4528–4569) clears the route inside the inset and keeps settled units still while inside legal range. Vanguard’s range is 1.45, Spearman’s 1.90, giving nominal settle distances of 1.33 and 1.78. Update-sized movement explains the small inward excess. This is an upper bound, with no minimum contact distance. A closer new order satisfies it immediately.
- Ground Move (2887–2900) pursues the tile itself. Final-waypoint braking and collision substeps (3521–3610) govern travel. Regiment and wisp radii sum to 0.44 + 0.32. Physical blocking produced the 0.7601 stop. Ordinary attacks can fire during this approach. Centre-based eligibility (4854–4858) uses range plus 0.001 and the ordinary action scheduler. Visual weapon reach does not grant additional range.
- Solo drawSquad (10853 onward) projects the simulated position and applies member offsets and a separate banner offset. The adaptive fighter, displayed captain and banner need not lie at the root. No interpolation of a remote host was involved. A03’s frontage builder adjusts local goals and uses neighboring and claimed goals for clearance. Neither these claims nor multi-selection destination spacing reserve an exclusive authoritative position around a live enemy.

## Scope of a possible correction

If Management wants a minimum distance, authorize an initial **explicit Attack on a stationary marked enemy, for melee regiments only**. Specify the inner threshold and acceptable band separately for each role. Reuse the existing pursuit and occupancy routing with a reachable near-side destination and hysteresis. Prefer holding when blocked or already inside the band. A distance change alone in the current upper-bound test cannot make a too-close unit step out. Ordinary Attack-Move, ground placement, defend/capture boundaries, hero, enemy and ranged pursuit share machinery and require explicit scope guards. The v4.43 tactical rules and v4.45 multi-selection rules govern order intent. A minimum range or automatic retreat would need a contract amendment.

Moving from contact to the nominal settle distance would displace the root roughly 0.57 tile for Vanguard or 1.02 for Spearman. Those are geometric estimates, independent of route length. A step that stays inside legal range can preserve first-hit eligibility, but turning, congestion or a departing target can change actual hit opportunities and chase time. Retain scheduler, damage, range and corrected C08 waypoint/arrival handling. An outward step could vacate a capture zone or obstruct another squad. A target loss or player withdrawal must cancel it immediately. Restrict any new path search to order or eligibility changes, reuse existing replan limits, and avoid per-soldier paths. Host owns the root and orders. Existing position replication should suffice if all new decisions stay host-side.

After authorization, compare direct Attack and the close-start reissue first at RTS zoom. Measure first hit, cue count, approach side, root travel and responsiveness. Then try a moving or replaced target, immediate breakaway, two allied detachments at a narrow ridge, and a host/guest order. Check capture occupancy, terrain, route requests and absence of repeated repositioning. This investigation measured one flat stationary opponent, one update cadence and Solo. Moving targets, clusters, terrain, network interpolation and sustained performance remain outside the measured result.

## Reproduce

Run python3 observe.py C08.html A03.html with Playwright, Chromium and Pillow. It instruments copies in memory and calls ordinary Training placement and order handlers. Each gzip file records per-update root, enemy, destination, endpoint, facing, blockage, height, flag, displayed member positions and observed cue. summary.json gives range, minimum distance, first cue and final order for each case.

[Corrected C08 playable](https://github.com/dorgesilas/Veilwards/blob/0a6e55becb6ae12489e3e7f8be2c591b756b1dc1/artifacts/MOV-02-C08/Veilwards_MOV-02_C08_Continuous_Arrival_Solo.html) · [A03 playable and evidence](https://github.com/dorgesilas/Veilwards/tree/6e19a8102f02fbf805859078f6240a8bb39131a6/evidence/P-VIS-03-P02-C09-A03)

C08 source e440f31b103533fdff2f17d25a8baa36621e1f7c, HTML SHA-256 d3b5ec4f877a08ed7296b5833af3d963ae59127137e19882053eaf13ac5edc25. A03 implementation d7c70fc57ad13464438ffe1a2b9ac1e6a88e4c6b, HTML SHA-256 7d83ce60b86e5fe5f0147dbd5d4e2fb6252bb27021211de0142312a5d3118cfa.
