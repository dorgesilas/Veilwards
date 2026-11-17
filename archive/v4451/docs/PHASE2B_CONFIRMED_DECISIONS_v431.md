# Veilwards v4.31 — Phase 2B confirmed decisions 31–45

The user confirmed these choices during the Phase 2B interview after v4.30. Prior decisions 1–30 and the v4.30 keyframe timing remain authoritative.

31. Keep the supply shop and recruitment; REMOVE purchasable stat upgrades. General upgrades are stage rewards.
32. Full-screen reward overlay; three cards, stacked/scrollable on small screens.
33. After rewards and shopping, the host starts the next encounter manually.
34. Detailed card description including exact range, damage and timer modifiers.
35. Tap to select, then separate Confirm button; never auto-claim on one accidental tap.
36. Waiting screen shows who has claimed, not the selected card; open shop after all active players choose.
37. Per-owned-squad dynamically calculated damage values, reflecting current soldiers and stats (potential, not guaranteed hits).
38. Acquired upgrade list available during combat and shopping in a closable panel.
39. Preserve original random reward offers for disconnected players. NOTE: secure reconnection is not yet implemented, so pending offers are saved on host/checkpoint but cannot currently be reclaimed in a live rejoin.
40. Summary with expandable per-squad calculations; no wall of mandatory details.
41. Every player presses Ready after shopping; host start enabled only when all active players are Ready.
42. Even encounter rewards are normal supply income only; NO extra bonus coins or Evolution yet.
43. Purchases and roster changes after Ready automatically reset the buyer to Not Ready.
44. Preserve existing +3 supplies per wave shop, no economy rebalance.
45. New players can join mid-run between waves in the shop; they get 3 supplies to recruit but no historical upgrades. Old disconnected owner slots are reserved. Combat hot-join and secure reconnect remain future work.

## v4.31 implementation boundaries

- Two-encounter itinerary remains intact: stage = encounter, each encounter has three waves.
- Stage 1's final wave opens new general-upgrade selection BEFORE its shop; stages 2, 4, 6... retain the old supply reward and skip the new draft.
- Host claims and rank changes are authoritative. Guests send selection IDs to the host. Duplicate, ineligible, unoffered or replayed claims are rejected.
- For prototype roster, only three existing upgrades are eligible; missing slots fill with 1-supply cards; fully exhausted pool collapses to ONE coin card.
- Shop used to automatically advance when all players were ready. New behavior: individual Ready/Cancel Ready plus host Start button, including between-wave shops.
- v4.30 ripple/choreography, unit hitboxes, cooldowns, Kael, backup archer and other combat balance are unchanged.
- Host-authoritative run schema=2, wireVersion=7, multiplayer protocol=431. Do not mix client versions.
- Real browser 3D, Android touch, and WebRTC host/guest behavior remain unverified and must be playtested.
