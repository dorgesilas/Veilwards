# Veilwards v4.45.1 — Eight Groups & Smart Roster Insertion

- Expanded private numbered groups 1–8, independent of four deployment capacity. Original Set/Add/recall bindings retained; Ctrl+Shift+number documented as additional Set alternative.
- Empty group buttons hide; occupied buttons remain ascending. Temporarily dead memberships stay reserved/subdued; retirement/removal frees identities. Compact Set/Add number picker can create hidden groups.
- Each regiment half independently takes the lowest genuinely empty group at recruitment; one card/one capacity remains. Full groups never get stolen; unavailable numbers produce `?`.
- Removed hero-first card sorting. Explicit stable-ID roster order inserts only new deployments by their minimum assigned group number, preserving existing positions through group changes and encounter/snapshot reconstruction. Unusual orders use minimum-inversion/earliest-tie insertion without rearranging survivors.
- Added31 tests; retained 372 with 17 expectation/fixture adaptations. Updated architecture, handoff, rollback instructions, shortcut findings, browser evidence and release verifier.

No gameplay/stat/formation/upgrade/movement model, four-capacity limit, tactical mechanics, Q/E routing, combat calculations, network protocol or checkpoint changes. No manual drag/card swapping or advanced Q/E work. Other players keep team-colored circles. Original v445 kit is archived byte-for-byte.

Physical Android, real WebRTC and mixed-version testing remain outstanding, including v440's F3 correction. This patch does not resolve that verification gap.
