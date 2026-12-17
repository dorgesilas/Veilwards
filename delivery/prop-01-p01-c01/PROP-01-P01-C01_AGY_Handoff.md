# PROP-01-P01-C01 · AGY handoff

**Review only.** P01 owner acceptance is still pending. P02 requires separate dispatch and an independently authorized experimental base. Use the exact owner-accepted package when that happens. The bundled replacement is a demonstration only.

- Repository `dorgesilas/Veilwards`, local branch `experiment/prop-01-p01`
- Authorized parent `7c519aec9fb9e0bd3cfa339c1d411c99e2c886ca`
- Parent tree `5292ea14384ffa8403547775255858691168a3e5`, parent src `352a7fa710d4225786ff5ef04516e84e41dc37a3`
- Reviewed commit `b60927a819bae62305ddf08300c6322aa19845b5`
- Full tree `eb0ef3e75f44f711c6a4c2e8d3cbda603949c0cc`, src `ed7d4bcb0b546fd4370516ad321892993aa30fa2`
- Assets ZIP SHA-256 `52e6d7c6342ee962c807e6a681a5f356433ecc3ec0dad872e2c691de4d366ebe`
- Manifest SHA-256 `0680b5709f913edd624ea44bc2ddee1dc74045912007c566ab9b2db49c255da5`
- Standalone HTML SHA-256 `2d119014447962c3b66e538e1c771db8b84ab0340e0ef9d6b375e19bc576aa6c`

Check the asset archive's SHA-256 before extracting it. Run `sha256sum -c SHA256SUMS` inside the extracted folder. Read README.md, manifest.json and pigments.json. Each stable ID has one base variant in the reviewed library. No correction pass or accepted composition is implied.

## Consumption rules

- Registry `veilwards.prop/1`. Example lookup for a single supply crate in JavaScript follows.

```js
const a = manifest.assets['crate']
const key = a.tiers.medium
const mesh = a.geometry[key]
const file = mesh.file
const pigmentsForTriangles = pigments[key].ink
```

- Validate `mesh.sha256` and cache once per key. GLB has a single opaque matte material and linear normalized RGBA8 vertex colors in the Vale palette. The sidecar preserves the per-triangle slot order and optional effect masks. Palette samples share topology. Use accent slot 13 sparingly and keep origin separate from current ownership. No faction meshes or state-dependent colliders.
- Root at local zero, ground at Y zero. Tile units, right-handed, +Y up, +Z front and +X repeat. Use scale 1 unless separately reviewed. Rotate positive yaw in degrees about Y, then translate. For example at +90°, the fence's right socket [0.6,0,0] becomes [0,0,−0.6] before translation. Use `anchors` for sockets. Preserve uniform scale across all axes.
- Visual bounds span every static tier. `footprint` consists of local XZ rectangles. Proposed solids stay visible at all settings. The compact cart is passable, the stake group solid. Keep decorative placement clear of protected cores, routes and interaction areas. P01 geometry grants no gameplay, spawning, occupancy, terrain or obstacle authority.
- Group repeated props by geometry and shared material. Reuse any identical tier keys. Cull only optional decoration. The low setting retains static markers and disables motion and smoke. The showcase implements simple shader motion and projected planar shadows. For performance-sensitive review start with shadows off. Do not copy the showcase renderer or its display grass into Campaign.
- Campaign GLB compatibility is unproven. This package exposes compact static glTF and a neutral triangle source. Adapting to an accepted runtime requires its own validation. Scale references are excluded from the 20 deliverable definitions. The tower comes from accepted ENV components. The rigid slope test does not solve arbitrary terrain contact.

## Later design context

| Direction | Approved visual idea |
|---|---|
| Military camp A | Compact command tent, vertical military banner, few supplies |
| Medical camp A | Medical tent, clear medical standard and minimal treatment supplies |
| Capture point A | Territorial standard with a small foundation and no mandatory wall |
| Extraction point A | Distinct tall signal and compact supply cache without a portal |
| Lightweight outpost B | Existing ENV lookout, shelter and minimal supplies |

A capture standard denotes capture mechanics. Avoid using it for a generic hostile encounter. Never infer a new objective from the visual asset. No camp layouts or battlefield placement have been created.
