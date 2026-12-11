# Veilwards Enemy Visual Laboratory · EN-VIS-01-OPT-01

Open the standalone Solo HTML to enter the Training Ground. The laboratory starts in the redesigned individual presentation with all three Meshy models, Refined 80%, Experimental 1.42-tile melee reach, and Conservative occupation. The laboratory retains the spawn, HP, invincibility, aggression, model, presentation and scale comparisons. Use Settings to toggle cast shadows.

- [Standalone Solo HTML](Veilwards_EN-VIS-01-OPT-01_Solo.html)
- [Shadow comparison](shadow-comparison.png) · [Live C04 versus OPT-01 comparison](live-regression.mp4)
- [Performance measurements](benchmark.md) · [Implementation and verification](optimization.md)
- [Raw evidence archive](Veilwards_EN-VIS-01-OPT-01_Evidence.zip) · [Physical mobile verification](physical-mobile-verification.md)

## Source checkpoints

- Accepted C04 source at `d4507ad7731be58a6bdddf57aaba48777a41668d`. [Recoverable C04 delivery](https://github.com/dorgesilas/Veilwards/tree/1f1fd7c3a094a8fbfc189a86d2b4f9b2dc6c9742/experimental-delivery/en-vis-01-anim-01-c04)
- Shadow-corrected Checkpoint A source at `2ee19283c39eb3db516f5052debf412171327c39`. [Recoverable Checkpoint A delivery](https://github.com/dorgesilas/Veilwards/tree/17c128b3dc234927c36f4d505d42d31209f6b541/experimental-delivery/en-vis-01-opt-01-a)
- OPT-01 source at `a73dc22143f5639b16955600597682445ab98058`. [Experimental implementation](https://github.com/dorgesilas/Veilwards/commit/a73dc22143f5639b16955600597682445ab98058)

The video uses the game clock to show 1× simulation speed independently of the software renderer. The two runs use matching orders and can differ slightly in input timing. The exact fixed-step regression and observed live movement are recorded separately.

The archive contains the original shadow captures, full traces, browser timings, test harnesses and capture instructions. This experimental delivery is isolated from production. Owner visual acceptance and physical mobile verification remain pending.
