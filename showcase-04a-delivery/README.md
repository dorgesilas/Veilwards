# Veilwards Visual Showcase 04A

Open the standalone HTML and select **Weapons → Sword → Sword model** to compare Original and Refined. The selector keeps the current palette, camera, and lineup. Refined is the default for a fresh showcase. The Blade, Crossguard and pommel, and Handle and grip controls work with either model. [Standalone HTML](Veilwards_Visual_Showcase_04A.html)

The source is `11ee5b95842d68f79335f7640f4a71b56ffd0b08`, based on the verified VIS-04 delivery `f6fa9990cc351252dd8fe259c448002cd05a33cc`, which contains VIS-04 source `31573902fd8b7ac41684d667b35a2507c4495be9`. The delivery commit contains this report, the standalone build, captures, and browser checks on `experiment/visual-showcase-01`.

## Matched views

The palette is cyan for the blade, gold for the crossguard and pommel, and burgundy for the grip. Both close-ups use the same magnified orthographic projection and a Standard Lone Hero with a Vanguard Warband behind it. The tactical pair uses the normal default camera for the 50-figure lineup. The distant view uses the interactive maximum zoom-out.

| View | Original | Refined |
| --- | --- | --- |
| Close-up | [Original close-up](original-close.png) | [Refined close-up](refined-close.png) |
| Default tactical view | [Original tactical view](original-tactical.png) | [Refined tactical view](refined-tactical.png) |
| Maximum zoom-out | | [Refined distant view](refined-distant.png) |

## Modeling and rendering

| Physical component | Construction | Color region | Original triangles | Refined triangles |
| --- | --- | --- | ---: | ---: |
| Blade | Diamond cross-section with a raised center ridge, broad shoulder, taper, and pointed tip. The root ends at the crossguard. | Blade | 48 | 20 |
| Crossguard | Chamfered octagonal bar with wider quillons for tactical readability. | Guard | 12 | 28 |
| Grip | Tapered octagonal handle between the guard and pommel. Its local span from 0.559 to 0.724 encloses the existing mitt center at 0.600. | Handle | 12 | 16 |
| Pommel | Faceted capped shape with the same chamfered profile as the crossguard. | Guard | 120 | 28 |
| **Per sword** | | | **192** | **92** |

The four parts share one reusable base geometry per showcase process. The nonindexed triangle list assigns all three vertices of a triangle to the same region. This keeps the guard, blade, and handle colors from interpolating across their joins. Flat facet normals feed the existing 16-direction bake. The renderer multiplies each neutral baked band by the selected region color and submits the result with an existing white vertex-color material. The sword attaches to the existing Vanguard sword mitt position, with the same heading, bob, turn hop, and figure scaling, including the larger Lone Hero proportions. One visible sword uses one regular mesh draw per figure.

Picker changes rewrite existing color attributes. They reuse the lance's attribute-painting mechanism while leaving the lance's mapping and dimensions intact. The sword uses one shared wrapper for authored and global palettes. VIS-03 imported colors can use one additional wrapper per archetype. Facing clones are created on first use and bounded at 16 per wrapper, up to 64 including all legacy wrappers. The renderer retains previously used facings across model switches. With fixed pose, 120 consecutive picker changes left the number of weapon slots, material-cache entries, mesh pools, and facing geometries unchanged.

### Optimization Foundations

The geometry and stable region IDs belong to the appearance definition. Geometry, neutral baked bands, and color resolution remain available separately from draw submission. A future equipment batch could group instances by sword model and facing bucket, using the same neutral bands and region IDs plus three palette values per instance or a palette index. Per-instance state could also carry temporary gameplay tints without mutating the shared palette. The current change uses the existing draw pools and preserves the independent OPT-04C work. The production renderer supplies no showcase sword hook, so production keeps the original geometry and unchanged gameplay values.

## Appearance compatibility

Standalone appearance, named preset, and library envelopes stay at schema version 1. VIS-04A writes `version: "visual-showcase-04a"` and `swordModel: "original"` or `"refined"`. A VIS-03 or VIS-04 appearance without `swordModel` is restored with Original, including old named presets and the last working design. The existing VIS-04 storage key, palette values, banner settings, and environment settings are retained. Export again after selecting Refined to store the new model choice. Separate browser storage contexts can use the existing Import Library control to transfer presets.

## Matched Performance Lab capture

Each condition used a 10-second warm-up and a 30-second measured window in the same Chromium session. Both captures used 200 figures, including 65 sword users, 34 Regiment and five Warband standards, and animated cloth. The viewport was 1120 × 690 with an 818 × 690 framebuffer at DPR 1. Both used the same camera, palette, Open terrain, batched tiles, Fast spheres, selective shadow receivers, and 2048 × 2048 shadow map. The captured appearance and renderer settings differ only in the sword model.

| Metric | Original | Refined |
| --- | ---: | ---: |
| Draw calls per render, all passes | 2,654 | 2,524 |
| Main scene calls including receivers | 1,995 | 1,865 |
| Shadow map calls | 659 | 659 |
| Submitted triangles per render, all passes | 627,116 | 612,816 |
| Renderer-resident geometries / textures | 55 / 9 | 55 / 9 |
| Visible scene geometries / materials, sampled at first submission | 54 / 54 | 54 / 51 |
| Global weapon material slots | 13 | 13 |
| Render submissions in window | 36 | 34 |
| Render submissions per second | 1.200 | 1.133 |
| Median / p95 render interval, ms | 857.8 / 949.1 | 878.2 / 1,315.2 |
| Mean CPU scene preparation, ms | 9.253 | 5.412 |
| Mean CPU Three.js submission, ms | 18.308 | 17.732 |
| Mean CPU whole frame callback, ms | 28.364 | 23.959 |
| Mean WebGL timer query, ms | 834.455 | 899.857 |

The composite removes two main-scene draws per sword under the Fast sphere policy because the original pommel already joined a sphere batch. The main pass submits 6,500 fewer sword triangles. The shadow pass submits 7,800 fewer triangles when the original pommels leave the still-active sphere batch. The refined weapon uses the existing non-shadow-casting weapon path. Both cases recorded the same 659 shadow draws. Resident geometry includes the pooled facing rendered before the first timed window.

WebGL ran through ANGLE SwiftShader on Linux with one timed window per model. The refined sword reduced geometry workload. The sampled refined render intervals and WebGL query time were longer. Physical-GPU performance and frame-rate effects need device testing. Memory evidence consists of renderer resource counts. [Original Performance Lab JSON](performance-original.json) · [Refined Performance Lab JSON](performance-refined.json)

## Verification

- Recovered the original source commit, standalone artifact, captures, and browser logs from the interrupted workspace. Both capture files pass benchmark schema validation and identify the same clean source revision embedded in the standalone HTML. The recovered HTML matches the generated build byte-for-byte.
- All 1,028 gameplay checks, 18 benchmark checks, the Batch 1 numerical comparison, 12 renderer browser checks, and four inherited showcase browser checks passed. The showcase checks cover the 50, 100, and 200 figure lineups and the original renderer, color, banner, and library controls.
- Checked ordinary Vanguard soldiers in both Regiment detachments and both Vanguard Warbands, both Warband leaders, and Standard, Champion, and Legendary Lone Heroes. The rendered grip follows the mitt through stationary poses and a moving turn. The camera checks cover near, default, maximum zoom-out, and rotation.
- Checked each sword channel independently against the actual baked color attributes and verified the blade-to-guard, guard-to-grip, and grip-to-pommel boundaries. Both comparison models preserve the palette and other appearance settings.
- Restored the committed VIS-04 appearance, named preset, library, and browser storage. Verified current model selection survives export, reimport, and named preset save. The inherited suite also checks VIS-03 weapon migration.
- The showcase remains limited to friendly units. The Performance Lab logged 200 figures and 39 animated standards in every measured frame, with zero enemies, queued enemies, AI, or recorded battles. The standalone browser tests served the exact HTML with every auxiliary request blocked.
- At recovery, the remote `dev/optimization-foundations` branch pointed to `26d8eb40aeee5a34526d53d34d95f01572d83997` and the official `v4.46` tag pointed to `d6b82c3e8a4f290f9c68ea5c7f981ddc73639347`. Publication targets only the showcase branch. The VIS-01 through VIS-04 delivery directories match the previous delivery byte-for-byte.

## Limits

The close-up is magnified for part inspection. At maximum zoom-out, the blade silhouette and broad guard remain the main cues and the grip and pommel are small, particularly at edge-on angles and where figures overlap. The mitt naturally occludes part of the grip. Physical desktop GPU and Android testing are deferred. The managed Chromium session blocks direct file URLs. Offline browser checks served the exact standalone HTML from a test URL with subsidiary requests blocked. The lance collar issue remains deferred.
