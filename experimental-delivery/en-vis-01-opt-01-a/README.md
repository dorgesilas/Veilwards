# EN-VIS-01-OPT-01-A · Shadow correction checkpoint

The corrected enemy depth silhouette uses the rigid torso and both leg sections from the existing painted instances. Arms and weapons remain outside the caster set, as do all sections when shadows are off. The original directional shadow map, receiver policy, bias, desktop and mobile map sizes and shadow toggle are shared with the allied renderer. The leg caster transforms are the visible section transforms and share the existing planted pose and casualty motion.

The C04 and A screenshot pairs use the same standing, raised terrain, and collapse poses. The check matched the authority snapshots, instance transforms and model triangle counts. Show/hide checks produced zero enemy casters with shadows disabled. The three selected sections use the existing shadow pass.

- [Standalone HTML](Veilwards_EN-VIS-01-OPT-01-A_Solo.html)
- [C04 standing](c04-standing-on.png) · [A standing](corrected-standing-on.png)
- [C04 raised terrain](c04-elevation-on.png) · [A raised terrain](corrected-elevation-on.png)
- [C04 collapse](c04-collapse-on.png) · [A collapse](corrected-collapse-on.png)
- [Captured settings and caster counts](shadow.json)

[Exact shadow source](https://github.com/dorgesilas/Veilwards/commit/2ee19283c39eb3db516f5052debf412171327c39) · [Accepted C04](https://github.com/dorgesilas/Veilwards/tree/1f1fd7c3a094a8fbfc189a86d2b4f9b2dc6c9742/experimental-delivery/en-vis-01-anim-01-c04)
