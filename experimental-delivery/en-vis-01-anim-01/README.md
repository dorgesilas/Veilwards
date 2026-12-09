# Veilwards EN-VIS-01-ANIM-01

The standalone Solo opens directly into Training Ground with the accepted Meshy roster and Full animation. Use the model selectors, scale presets, scenario control, health slider, and invincibility toggle to review motion. [Standalone Solo HTML](Veilwards_EN-VIS-01-ANIM-01_Solo.html)

Each figure owns its gait and facing. The shared allied ANIM-01 station matcher assigns the nearest available stations on meaningful turns, and the shared bounded stepping and ground checks move each figure toward those destinations. The controller receives the existing combat target on approach and staggers gestures from the real attack cue. Movement authority and model assets stay shared with the baseline.

- [Before-and-after comparison video](comparison.mp4)
- [March with allied C09 lancer warband](march-comparison.png)
- [Melee comparison](melee-comparison.png)
- [Motion verification and chapter times](motion.md)
- [Performance report and CPU breakdown](benchmark.md)
- [Root findings and shared ANIM-01 code](../../docs/enemy-visual-anim-01.md)

The published bytes passed with networking disabled. The comparisons matched authority and model geometry. Dense formations can still overlap, and rigid feet can slide at terrain risers. Final visual acceptance, shadow correction and physical mobile performance remain pending.

[Exact source](https://github.com/dorgesilas/Veilwards/commit/e8a0dae8d1701644b2e8d4cfee0d6a6c7a1c3bb6) · [MESHY-03 checkpoint](https://github.com/dorgesilas/Veilwards/tree/935a19588d89387da97506fa60267434178c09ff/experimental-delivery/en-vis-01-meshy-03) · [SHA-256 receipt](SHA256SUMS)
