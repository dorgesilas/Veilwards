# Veilwards v4.35 — Training Ground combat log maintenance

Date: 2026-11-07. Baseline: v4.34. Phase 2 maintenance only; no Ascension, renderer optimization, damage rebalance, unit-count changes, or RTS command system changes.

## Verified symptoms and corrections

- v4.34 exposed **Refresh log** but no distinct **Clear log** command. v4.35 adds an explicit Clear log button adjacent to Refresh.
- **Clear log** removes entries from the actual local `combatLedger.events` array. It does *not* reset action IDs, upgrade ranks, attack counters, cooldowns or effect trigger budgets. New actions immediately resume recording. Unit/actor filter resets to All when the history is emptied; other filters are preserved for continued testing.
- **Reset Combat Test** already reset the underlying ledger, but its UI update could silently abort when the outer Training Ground panel was scrolled. It now forces a repaint. Existing unit positions and purchased Training upgrades are preserved, as before.
- **Clear all** now clears the log along with units/effects (as users reasonably expect); **Clear enemies** leaves history intact so damage can still be reviewed.
- When the existing actor-filter dropdown loses the selected actor, the selection is reset to All before applying filters. Prevents invisible stale actor filtering from hiding new combat events.
- Log change signature includes target, source, participants and other event data rather than only time/action/event/amount. Fixes rare stale event details.
- Expanded detail rows stay expanded across new events while the event remains within the displayed latest 32. A new status line shows recorded, matching and visible counts (240-entry rolling storage maximum).
- Scrolling protection remains: automatic log repaint pauses while the outer panel is scrolled; Refresh/Clear, filter changes and Reset Combat Test bypass it. Android-friendly two-button row uses accessible button dimensions.

## Testing

- **180/180** Node-based regression tests pass, including 6 additional v4.35 focused tests covering Clear, subsequent logging, actor filters, Reset while scrolled, expanded row preservation, Clear all vs Clear enemies, and Refresh while scrolled.
- `node --check` passes for production modules; solo/multiplayer outputs rebuilt from identical `src` and verified against ZIP contents.
- Local-only Training Ground controls; campaign upgrades, shop, economy and combat mechanics unchanged. Multiplayer protocol incremented to 435 / room ID v435 solely for release consistency; no new wire schema.
- Real Android-touch, WebGL and four-player WebRTC behavior remain device-test items. HTML/CSS previews use illustrative fixture events, *not* an actual gameplay capture.

## Suggested hands-on check

1. Enter Training Ground, spawn Wren or a Regiment and an invincible dummy; enable the combat log and observe events.
2. Scroll down, press **Clear log**: entries and count should immediately become 0. Attack again and press **Refresh** to verify recording resumed.
3. Set filters, open an event's details, and attack: the expanded entry should remain open when still visible.
4. Scroll the training panel, then press **Reset Combat Test**. The log should immediately empty even away from the top.
5. Confirm Clear all also clears logs, while Clear enemies allows review of previous attacks.
