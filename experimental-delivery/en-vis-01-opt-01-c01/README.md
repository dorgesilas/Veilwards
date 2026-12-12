# VEILWARDS · EN-VIS-01-OPT-01-C01

Open the [standalone Solo HTML](Veilwards_EN-VIS-01-OPT-01-C01_Solo.html) and use **Enemy contact shadows** just under Presentation to compare the same scene. Contact shadows start enabled in the individual view. They also work in Basic. Original retains the placeholder rendering. Settings controls the directional shadows independently. Reset lab restores contact shadows and the three Meshy models with Refined 80%, Experimental 1.42 tiles and Conservative occupation.

[Close-up comparison](contact-comparison.png) · [Terrain and crowded groups](terrain-and-groups.png) · [Full-speed comparison](contact-comparison.mp4) · [Measurements](measurements.md) · [Raw evidence](Veilwards_EN-VIS-01-OPT-01-C01_Evidence.zip)

## Grounding

A moving Swift can have a visible cast shadow beside the figure while the floor directly beneath its feet looks bare. The contact layer draws a soft oval at each displayed ground root. Its radius follows the visual scale. At the experimental defaults, Swift, Wisp and Brute have approximate horizontal radii of 0.18, 0.23 and 0.33 tiles. The world-space depth radius is 85% of the width radius. Opacity peaks at 39% in the center and falls quadratically with squared distance. The same single instanced batch covers the whole visible roster.

Each oval is clipped to the terrain tops beneath it. The pieces track the existing compression of each tile. A height difference attenuates the patch as the figure clears a step. A collapsing figure uses its stored fall position and fades out over its existing collapse time. A small depth bias follows the terrain receiver convention. The layer has no texture, depth writes, light or shadow-map pass.

## Acceptance evidence

The comparison sheets use the published OPT-01 build and C01 at matched simulation ticks. The same C01 build was also checked with contacts off. Captures include Kael's warband with three Swift members, several camera headings, both directional-shadow settings, the full roster, a Wisp collapse, dense mixed melee, marching and raised terrain. Enemy section matrices, caster flags and authority snapshots matched. The paired video uses the C01 comparison switch to isolate the visible change at identical poses. It advances at 24 simulation steps per second, includes a camera rotation and previews a cosmetic casualty. The clip plays at simulation speed independent of capture throughput.

The browser comparison also matched 162 controlled engagement cases across the three occupation settings, scale variants and allied opponents, plus nine mixed movement traces. The standalone HTML booted in a disconnected Chromium context with its contents supplied directly by the test harness. It made zero external requests and cycled through Original, Basic and Full.

## Review limits

The contact cue is a stylized estimate under the displayed root. Individual boots do not have separate projections. Stacked footprints can darken a small patch of floor, and tile seams remain visible. These are software-WebGL observations. Physical mobile performance and owner visual acceptance remain open.

## Recovery

- [C01 implementation](https://github.com/dorgesilas/Veilwards/commit/ea294180f8c1d72a1840f66da04243eea1ff74a5) at `ea294180f8c1d72a1840f66da04243eea1ff74a5`
- [OPT-01 source](https://github.com/dorgesilas/Veilwards/commit/a73dc22143f5639b16955600597682445ab98058) · [Published OPT-01 delivery](https://github.com/dorgesilas/Veilwards/tree/46687b928307354752e003581a541677a102a237/experimental-delivery/en-vis-01-opt-01)
- [Shadow Checkpoint A](https://github.com/dorgesilas/Veilwards/tree/17c128b3dc234927c36f4d505d42d31209f6b541/experimental-delivery/en-vis-01-opt-01-a) · [Accepted C04 source](https://github.com/dorgesilas/Veilwards/commit/d4507ad7731be58a6bdddf57aaba48777a41668d)
