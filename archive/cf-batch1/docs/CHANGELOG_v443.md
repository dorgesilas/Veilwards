# Veilwards v4.43 — Advanced Controls Phase 2

- Added compact translucent right-edge Attack-Move, Defensive Position and Neutral controls. Assigned outline/counts are separate from the persistent armed highlight. No multi-selection, groups or Q/E rerouting.
- Neutral manual target loss stops travel. Attack-Move engages/resumes a fixed destination and remains assigned. Defense engages en route, holds a fixed anchor, bounds automatic pursuit and returns; direct manual targeting overrides that limit without drifting the newly captured anchor.
- Added a selected-only thin blue pursuit boundary and uncommitted placement preview. Central provisional radii: detection 3 tiles / pursuit 4.5 tiles. Host AI, bounded paths and circle share those values; guests receive host configuration. No per-frame 3D geometry/material creation.
- Separately fixed defeated Training models remaining visible. Dead records stay available for Reset Combat; renderer hides them until revived. Ranks/log/reset identity preserved.
- Preserved combat math, upgrades, movement parameters, formations and host authority. Automatic modes retain existing basic targeting; skills/Backup remain independent. Mira continues healing/travelling. Mode UI/version labels are the only additional presentation changes.
- Kept protocol 438 / wire 10 / app ID v438 / checkpoint schema 2. Optional capability and state metadata enable new modes; unsupported old hosts keep legacy controls with an explicit targeting-behavior warning. Live interoperability is unverified.
- 290 regression tests: 255 existing (5 adapted, not counted as new) +35 new. Same-source Solo/Multiplayer releases and complete-kit recovery verified; v442 preserved byte-for-byte.

See TEST_RESULTS_v443.md for actual browser results and limits. Physical Android and real WebRTC remain unverified, including the inherited v440 gap. Stop after Phase 2 for review.
