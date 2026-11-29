# Veilwards v4.47 release candidate

## Integration basis

| Reference | Verified identity |
|---|---|
| Integration branch | `dev/vis-int-01` |
| Accepted REL-04-M base | `8ffc6497ba2ad39531c06e5d5042e040969bbe29` |
| Base source and repository trees | `37e442fd322d60d8ee0a77252639b9317a8ea2a7` / `c9ed3de32034046c77ce76550c6a2a825a485183` |
| Independently approved reliability candidate | `93c545584882098414755d90acc65cce8eeb1d45`, with the same full tree |
| Accepted visual source and delivery | `9d49d467de8c32d62d7832b2f50e39eb7cde6209` / `24b38d5581f04ed50100db7871ccb0c08526fc22` |
| Official release | `v4.46`, tag object `d6b82c3e8a4f290f9c68ea5c7f981ddc73639347`, peeled commit `56bc127d1aeaab1f94ae30b52843a64c2a1663b1` |

The live `dev/optimization-foundations` ref and merged PR #13 matched the assignment pins. The development, visual experiment and Hero Focus branches retain their original histories. [REL-04 merge](https://github.com/dorgesilas/Veilwards/pull/13) · [VIS-04C evidence](https://github.com/dorgesilas/Veilwards/tree/24b38d5581f04ed50100db7871ccb0c08526fc22/showcase-04c-delivery)

## Rendering and mode decisions

The initial preflight compared the accepted production and experimental sources and the checked-in optimization and visual reports. The separately filed VIS-PERF-01 report was located during integration and checked against the implementation before candidate verification. It supports one production renderer, per-instance color for single-role parts, shared multi-region equipment, viewer-local appearance and independent motion and protocol. Its heading-independent shading and banner-atlas experiments need separate parity and device validation. This candidate retains the accepted 16-facing bake and integrates the approved models and artwork directly with production submission. [VIS-PERF-01](https://drive.google.com/file/d/1pMjKfC0sy_Bcc5fl3SV_AZOimkHHVCJ0/view) · [OPT-R01](https://drive.google.com/file/d/1lQrCqbwg84gBIVg3DMcgwNBNvBnj0eEh/view) · [Silhouette instancing](https://github.com/dorgesilas/Veilwards/blob/8a83d29734e07cfe465bce548c3140f4a0aed39e/docs/opt-03c-figure-sphere-instancing.md)

| Area | Integration |
|---|---|
| Figures | Keep production formation, selection masks, soldier counts, Backup Archers, ownership colors and flash inputs. Route uniform, head, helmet, mitt and equipment roles through shared appearance resolution. Opaque painted silhouette and sphere instances take the resolved linear color. Lit matte cloth uses the existing pooled rendering path. |
| Equipment | Use the original or refined sword, the adjusted shared sword and mitt anchor, the accepted lance cuts at 65% and 90%, and the Tip material on the collar and spearhead. Refined swords and split lance shafts share opaque instance batches by baked facing and compatible geometry. Separate stable material slots cover the ordinary pieces. Palette edits repaint only the bounded composite facing attributes. |
| Standards | Use one eight-segment cloth per eligible visible carrier, shared artwork textures, and a local animation clock with stable carrier phase. The horizontal Regiment wave is symmetric. The Warband hem stays in front of the pole at every phase. A Warband with zero soldiers has no carrier. Obsolete cloth, artwork, and GPU resources are released. |
| World | Reuse terrain batching, selection and gestures. Landscape and portrait use a dedicated editor region. The open drill ground uses the same flat terrain geometry as Training Ground, and the authored layout uses the ordinary battlefield geometry. The visual level has no beacon, enemies, economic activity or campaign run. |
| Runtime | Use the production scheduler, WebGL recovery, simulation fault fences and canvas input path. The Showcase frame steps only movement. Exit clears its controls, pending imports, capture, cloth, instance batches, scene pools and custom facing buffers. Bounded shared static terrain and baseline facing geometry can be reused. |
| Performance Lab | The Training Ground mounts a Lab button. The Showcase mounts the Lab inside its Performance panel. Ordinary Solo, AI, Host and Guest modes have no Lab or editor controls and collect no development HUD telemetry. Deliberate `?diagnostics=1` gives developers the HUD and Lab button. `?benchmark=1` also opens the Lab. |
| Multiplayer | A local preset changes the viewer's own figures. Other owners use the established viewer-relative team palette, and enemies keep production red and impact cues. Online clients retain the production environment. The preset is outside snapshots, signaling, authority and reconnect state. In Solo, including AI-assisted play, the local environment palette applies while the campaign map layout stays intact. |

The current candidate starts ordinary gameplay in production colors. A saved local preset takes effect after the player explicitly applies it. The owner must confirm the initial palette and the multiplayer cosmetic precedence before official release.

## Changelog

- Added the independent Visual Showcase with mixed 50, 100 and 200 figure lineups, two layouts, friendly selection and movement, and the shared camera.
- Added visual appearance editing for the three archetypes and five editing targets, 13 global equipment channels, standards, environment colors, and the accepted VIS-04C attachment and material corrections.
- Added explicit local gameplay appearance selection and preserved portable appearance, named preset and library exchange.
- Restricted ordinary Performance Lab controls and HUD telemetry to testing levels or explicit developer activation.

## Appearance files and storage

- **Working appearance** is the editor's current data. Reset, import, load and edit affect this data. **Active in gameplay** is a separate snapshot. Open the Presets tab, save and select a named preset, then choose **Apply selected preset to gameplay**. Choose **Use production colors in gameplay** to remove the local override.
- Standalone appearance, preset and library envelopes remain JSON. The integrated files write `schemaVersion: 1` and an appearance version of `veilwards-v4.47`. VIS-03 tritones migrate into **Imported VIS-03 colors** and remain in exports when switching weapon modes. VIS-04, 04A, 04B and 04C retain global palettes, materials, bounds and sword choices. Legacy head settings apply to the exposed head, helmet and mitts until optional overrides are set. VIS-03 derived proportions and technique labels are recomputed from their editable settings.
- The historical 04A through 04C exporters used the same version value and omitted the attachment qualifier. The importer selects the accepted adjusted attachment when that field is absent. Choose **VIS-04A** in Weapons to recover the earlier comparison position and export it explicitly.
- A library is validated in full before merge. Existing names are preserved and conflicting imported names receive numeric suffixes. Invalid input leaves both working data and the library intact. Valid files from the historical exports are recorded in [the fixture notes](https://github.com/dorgesilas/Veilwards/blob/8a83d29734e07cfe465bce548c3140f4a0aed39e/tests/fixtures/visual-appearance/README.md).
- The Showcase uses the previous library key where storage is shared. A different origin or a downloaded Solo HTML can have separate storage. Export from the source and import into the destination to transfer presets. If persistent storage is unavailable, the editor and active selection work for the open tab, and exported JSON remains portable.

## Owner acceptance

1. Open the delivered Solo HTML in a WebGL 2 browser, or unzip the Multiplayer distribution and serve its files over HTTP. Confirm both show v4.47 Release Candidate. Test on the intended host and download arrangements.
2. Enter **Visual Showcase** from the main menu and check the 50, 100 and 200 figure lineups. Rotate and zoom at close and tactical ranges, switch terrain, move a friendly group and leave a stationary comparison group. Compare original and refined attachments, lance Tip paint, and moving and static banners with the VIS-04C references. At low pole height and high cloth length, inspect ground and nearby figure contact. The historical bounds allow contact in those combinations.
3. Import an existing appearance or library. Save an edited design with a name, apply it, and check the appearance after loading Solo gameplay. Return to the editor and reset its working appearance. Reload and verify the applied design persists. Export a backup and import it in a fresh profile.
4. Check that the Lab is accessible in Training Ground and the Visual Showcase. Return to live Solo, AI, Host and Guest play and confirm the Lab and editor are absent from the HUD. On real Android, check portrait and landscape tactics, selection, camera, Room and Menu controls.
5. Compare the candidate and REL-04-M under matched physical device settings and sustained load. Use live WebRTC to check signaling, invite copying, fresh and stale authority, same-peer reconnect, and host and guest cosmetic readability. Have an independent reviewer inspect the exact candidate commit and evidence. Confirm or explicitly defer outstanding acceptance items and approve the initial gameplay palette and final promotion separately.

The other release gates remain as specified in [release and recovery](https://github.com/dorgesilas/Veilwards/blob/8a83d29734e07cfe465bce548c3140f4a0aed39e/docs/release-and-recovery.md). The measured software results, commit and tree identifiers, checksums and promotion status are supplied with the candidate delivery.
