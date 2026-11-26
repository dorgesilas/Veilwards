# Veilwards Visual Showcase 04B

Download the standalone HTML and open it in a WebGL browser. In **Weapons → Sword**, select **Refined** and use **Sword attachment** to switch between **VIS-04A** and **Adjusted (VIS-04B)**. Adjusted is the default at launch. The comparison is session-only and preserves the sword colors, camera and lineup. The Original sword model is still available. [Standalone HTML](Veilwards_Visual_Showcase_04B.html)

## Attachment

The refined sword and its mitt move together along figure-local +Z. Soldiers move **+0.090** local units, from Z 0.105 to 0.195. Heroes move **+0.050**, from Z 0.195 to 0.245. The renderer applies the existing figure scale, heading, bob and turn hop to both parts. That gives approximately 0.046 world units for ordinary soldiers, 0.051 for the larger Regiment standard bearer, 0.050 for Warband leaders and 0.061 for all three Lone Hero tiers.

The crossguard set the clearance requirement. A forward shift of 0.080 for soldiers and 0.040 for heroes still crossed the conservative torso envelope. Increasing each by 0.005 left only about 0.0015 and 0.0036 local units of sampled crossguard clearance. The delivered pose gives about 0.0064 and 0.0086, respectively. Sampled blade clearance is at least 0.0315 for soldiers and 0.0174 for heroes. The grip stays seated in the mitt, and the crossguard and pommel read separately in the close-ups. The movement uses translation with the regular depth test and the original facing.

## Matched screenshots

The blade is cyan, the crossguard and pommel are gold, and the grip is burgundy. Each pair uses the same 50-figure lineup, camera and idle animation phase. The close-ups use a magnified orthographic projection. The tactical and distant pairs use the default 12-unit span and the interactive maximum 27-unit span.

| View | VIS-04A attachment | Adjusted attachment |
| --- | --- | --- |
| Ordinary Vanguard Regiment soldiers | [Before](soldier-close-before.png) | [After](soldier-close-after.png) |
| Legendary Lone Hero | [Before](legendary-close-before.png) | [After](legendary-close-after.png) |
| Vanguard Warband leader and soldiers, rotated view | [Before](warband-alt-before.png) | [After](warband-alt-after.png) |
| Default tactical view | [Before](tactical-before.png) | [After](tactical-after.png) |
| Maximum zoom-out | [Before](distant-before.png) | [After](distant-after.png) |

## Performance Lab

The matched runs used 200 friendly figures, 65 refined swords and 39 animated standards. Each used a 10-second warm-up and a 30-second measurement window in the same Chromium session with ANGLE SwiftShader. Both used the same camera, palette, Open terrain and renderer settings. [VIS-04A attachment capture](performance-before.json) · [Adjusted attachment capture](performance-after.json)

The framebuffer was 818 × 690 at DPR 1 with batched terrain, Fast spheres, selective receivers, and 2048 × 2048 shadows.

| Metric | VIS-04A attachment | Adjusted attachment |
| --- | ---: | ---: |
| Draw calls per render, all passes | 2,524 | 2,524 |
| Main-scene calls including receivers | 1,865 | 1,865 |
| Shadow map calls | 659 | 659 |
| Triangles per render, all passes | 612,816 | 612,816 |
| Renderer-resident geometries | 55 | 55 |
| Renderer-resident textures | 9 | 9 |
| Active scene geometries at first submission | 54 | 54 |
| Active scene materials at first submission | 51 | 51 |
| Weapon material slots | 13 | 13 |
| Refined sword facing geometries | 1 | 1 |

These runs recorded 12 and 23 render submissions, respectively. The captures establish per-render resource counts. Other browser checks shared the software-rendering environment during part of the session, and physical GPU timing remains unmeasured.

## Verification

- Inspected Vanguard Regiment soldiers in both detachments, Vanguard Warband soldiers and leaders, and Standard, Champion and Legendary Lone Heroes. Checked the default tactical camera, the near and distant zoom limits, rotated views, stationary and marching figures, and an intermediate turn pose. The browser probe checked the sword and mitt in local and world space for all 25 swords in the default lineup.
- The 92-triangle composite retained its four parts and three color regions. Independent picker changes revised only the intended region. Visible facings, model variants, weapon slots, painted material cache and mesh pools stayed stable across 24 attachment switches and 120 consecutive color changes.
- VIS-03 palette migration and VIS-04 appearance, preset, library and working-design restoration passed. Exports retain the VIS-04A appearance format and shared storage key so palettes can round-trip between VIS-04A and VIS-04B. The current attachment is recorded in the Performance Lab settings and omitted from saved appearance designs.
- Passed 1,028 gameplay checks, 18 benchmark checks, the Batch 1 numerical comparison, 12 renderer browser checks, six showcase browser checks, and the timed 200-figure comparison. Both published captures pass the benchmark JSON schema. The exact standalone HTML also ran with all subsidiary requests blocked and rebuilt byte-for-byte from the clean source commit.
- Matched VIS-01, static and animated banner exports completed at 50, 100 and 200 figures in a controlled-clock browser check. All three presets reported the same attachment setting and preserved the expected figure and banner counts.

## Optimization compatibility

The shared Vanguard renderer reads an optional forward-offset hook before drawing the sword and mitt. The showcase defines the placement in `src/showcase/refined-sword.part`. Both configurations use the same shape, region buffers, baked directional bands and facing-cache keys. The renderer submits the normal mesh and uses the same figure transform. A future equipment instance can carry either local anchor in its matrix and group by the existing sword model, facing bucket and palette.

## Revisions

| Reference | Identity |
| --- | --- |
| Verified VIS-04A source | `11ee5b95842d68f79335f7640f4a71b56ffd0b08` |
| Verified VIS-04A delivery and starting experimental HEAD | `2eacf73e7ffba66eadf4928ea675f4d56fa6c50b` |
| VIS-04B source | `a8f299c37874215f6db9e5c514cf43221a792902` |
| Accepted `dev/optimization-foundations` HEAD | `26d8eb40aeee5a34526d53d34d95f01572d83997` |
| Official `v4.46` annotated tag | `d6b82c3e8a4f290f9c68ea5c7f981ddc73639347` |
| Official release commit and `main` HEAD | `56bc127d1aeaab1f94ae30b52843a64c2a1663b1` |

The delivery commit is the revision containing this report on `experiment/visual-showcase-01`. VIS-01 through VIS-04A delivery directories match the starting tree byte-for-byte.

## Known limits

Other figures and the character's own body can naturally hide parts of the sword from rear or edge-on angles. The mitt partly covers the grip, and small fittings become harder to distinguish at maximum zoom-out. Managed Chromium blocks direct `file://` navigation, so the offline test served the exact standalone HTML through an intercepted test URL. Physical GPU and Android coverage are pending.
