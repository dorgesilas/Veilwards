# Veilwards Visual Showcase 04C

VIS-04C clears the hanging Warband cloth from its pole and assigns the lance collar to the existing Tip region. The standalone starts with the accepted VIS-04B refined sword and adjusted attachment. [Standalone HTML](Veilwards_Visual_Showcase_04C.html)

## Warband cloth

In VIS-04B, the cloth at rest and the pole center both sat at local Z −0.025. The cloth spanned across the pole's X center and along its Y range, so the static artifact reproduced without motion. The animated cloth also bent to both sides of the center plane. Its segmented surface crossed the pole as the wave changed sign. That explains the line through the middle of the cloth without relying on the camera, the bearer, the leader or nearby equipment.

The pinned hem moves 0.021 figure-local units forward. This puts it 0.0035 units past the front of the 0.035-deep pole and 0.002 units inside the front edge of the 0.046-deep crossbar. The overlap at the crossbar seats the top hem. The rest of the Warband cloth stays on the same side of the pole. Each row's displacement is bounded between zero and its distance from the pin times the configured amplitude. Linear interpolation between rows preserves the lower bound across the whole surface. The wave still travels down the cloth and uses the same clock and per-carrier phase offsets.

The local offset follows the carrier's heading and scale. The same eight-segment mesh, artwork cache, material, depth test and dynamic position attribute are used. Regiment standards keep the same placement and symmetric wave.

| Matched view | VIS-04B | VIS-04C |
| --- | --- | --- |
| Static Warband close-up | [Before](banner-static-before.png) | [After](banner-static-after.png) |
| Animated close-up at 0.12 s | [Before](banner-phase-a-before.png) | [After](banner-phase-a-after.png) |
| Animated close-up at 0.83 s | [Before](banner-phase-b-before.png) | [After](banner-phase-b-after.png) |
| Default tactical camera at 0.32 s | [Before](tactical-before.png) | [After](tactical-after.png) |

## Lance fitting

The shared Lancer draw now supplies the semantic region `tip` for the circular fitting. The fitting retains its authored tint and legacy dark shade. The existing weapon palette applies the Global Tip color to the fitting, spearhead and final 10% of the shaft. Original mode and Restore region return the fitting to its authored tint. Imported VIS-03 colors still resolve through their archetype's dark shade. The geometry, three shaft boundaries and baked sphere shading are shared with the previous build.

The screenshots keep Handle brown and Pre-tip cyan, while isolating the Tip setting. [VIS-04B with pink Tip](lance-tip-before.png) · [VIS-04C with pink Tip](lance-tip-after.png) · [VIS-04C with mint Tip](lance-tip-alternate-after.png)

## Matched Performance Lab

The captures used identical appearance settings, camera, Open ground and renderer settings at 200 figures with 39 animated standards. Both used an 818 × 690 framebuffer, a 10-second warm-up and a 30-second measurement window on ANGLE SwiftShader. Timed runs completed sequentially before the other browser suites began. [VIS-04B capture](performance-before.json) · [VIS-04C capture](performance-after.json)

| Metric | VIS-04B | VIS-04C |
| --- | ---: | ---: |
| Draw calls per render | 2,524 | 2,524 |
| Main-scene calls including receivers | 1,865 | 1,865 |
| Shadow map calls | 659 | 659 |
| Submitted triangles per render | 612,816 | 612,816 |
| Renderer-resident geometries | 54 | 54 |
| Renderer-resident textures | 9 | 9 |
| Active scene materials at first submission | 51 | 51 |
| Resident scene and paint-cache materials after capture | 106 | 106 |
| Animated cloth position attribute updates per render | 39 | 39 |
| Mean CPU scene preparation, ms | 7.621 | 7.133 |
| Mean CPU Three.js submission, ms | 20.705 | 22.592 |
| Median / p95 render interval, ms | 802.9 / 1,060.4 | 794.55 / 883.0 |
| Render submissions | 38 | 39 |

The resident material census deduplicates material objects across scene and outline meshes and the banner, painted vertex and material caches. Both Lab files passed schema validation. The timings describe one software-rendered window per build. Physical GPU and Android performance remain unmeasured.

## Verification and compatibility

- The browser geometry check reproduced the old pole overlap and verified the pinned hem and clearance across the common period of both wave frequencies. It covered Vanguard, Lancer, Archer and Healer, static and default animation, 0.40 amplitude, opposite dimension limits, authored terrain, and an intermediate formation turn. Regiment meshes and support transforms matched the baseline.
- The showcase checks cover movement and turning, near through distant zoom, camera rotation, the 50, 100 and 200 lineups, class and global banner controls, the sword comparison and the Color Suite. The Lab runs recorded no enemies, AI or battle windows.
- The weapon checks cover independent shaft regions, a Tip-only edit, authored restore, and legacy palette shading. Both ordinary and standard-bearing Regiment Lancers, Warband soldiers and the Warband leader use the same fitting region.
- VIS-03 migration and VIS-04 preset and library restores use the existing schema. VIS-04A and VIS-04B use the same appearance format as VIS-04C, so named designs, dimensions, palette values and sword model selection carry forward. A saved Global Tip color now applies to the fitting automatically.
- The exact VIS-04B and VIS-04C standalone builds round-tripped appearance and library exports with auxiliary requests blocked. VIS-04C rebuilt byte-for-byte from the clean source commit.
- Passed 1,028 gameplay tests, 18 benchmark tests, the Batch 1 numerical comparison, 12 renderer browser checks, six inherited showcase browser checks and the VIS-04C geometry check. The three optional timed suites for earlier showcases were left out of the inherited browser run. The dedicated VIS-04B and VIS-04C Lab captures provide the timing evidence for this delivery.

## Optimization and revisions

The showcase banner code owns the local support spacing and wave envelope. The shared renderer has one semantic-region change at the existing Lancer fitting draw. Material selection still flows through the existing resolver, and future equipment or banner batching can reuse the same region IDs, geometry, and local transforms. Publication is confined to the showcase branch.

| Reference | Identity |
| --- | --- |
| Verified VIS-04B source | `a8f299c37874215f6db9e5c514cf43221a792902` |
| Starting VIS-04B delivery and branch HEAD | `b8c1913230875724263f39d8055a2e3718df1cc4` |
| VIS-04C source | `9d49d467de8c32d62d7832b2f50e39eb7cde6209` |
| Accepted `dev/optimization-foundations` HEAD | `26d8eb40aeee5a34526d53d34d95f01572d83997` |
| Official `v4.46` annotated tag | `d6b82c3e8a4f290f9c68ea5c7f981ddc73639347` |
| Official release commit and `main` HEAD | `56bc127d1aeaab1f94ae30b52843a64c2a1663b1` |

The delivery commit contains this report and its linked assets. The VIS-01 through VIS-04B delivery directories match the starting tree byte-for-byte.

## Known limits

At the minimum pole height of 1.75 and maximum hang length of 2.00, a rectangular cloth hem reaches 0.36 local units below the bearer's ground level. On flat ground, set the pole height above the hang length plus 0.11 to clear the ground. As pole height drops and width, hang length and amplitude increase together, cloth can enter the carrier or nearby figures and equipment, especially in dense turns or on uneven terrain. Shorter, narrower cloth or a higher pole reduces those contacts. The existing ranges and saved designs are supported. A rear view may put the support in front of the cloth through normal depth ordering.
