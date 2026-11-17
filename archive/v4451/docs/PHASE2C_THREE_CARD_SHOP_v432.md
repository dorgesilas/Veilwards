# Veilwards v4.32 — Three-Card Wave Shop (decisions 46–57)

## Approved product behavior

- Decisions 46A, 52A, 53A: between-wave shopping generates exactly three *different* random offers independently for each player; candidates may be hero+warband recruitment, regiment recruitment, or an eligible Lone Hero additional capacity/skill promotion. No category is reserved and Mira is no longer guaranteed.
- Decision 47A: a player can buy multiple cards on the same roll while supplies allow; each individual card is claimable only once (49C). Purchased cards display `Purchased`. The slot stays occupied until reroll or next wave.
- Decision 48A: army retirement remains outside the three offers in the `Manage armies` side panel, costs the existing 2 supplies, and preserves the minimum-one-deployment safeguard. Direct promotions from the roster are removed; promotions appear only as rolled cards.
- Decisions 50A, 51A: selecting a card or choosing retirement first opens a confirmation panel. `Cancel`, Escape (PC) or right-click the panel exits pending selection without changing game state or spending supplies. Supplies are deducted only on host-validated confirmation. Purchases are final after confirmation. Recruitment still spawns at the established automatic spawn points, not an invented custom deployment-placement UI.
- Decision 54A: a previously offered card remains disabled if its eligibility changes (e.g. a full four-slot army). Retiring a unit may make it eligible again. An unavailable card does not automatically reroll or turn into supplies.
- Decisions 55A and 56A: if any unpurchased card becomes ineligible for the current roll, *only that player's reroll fee* is discounted by 50%. The discount disappears once a new shop roll is generated or the invalidated card becomes eligible. The normal prices of the newly rolled offers never change.
- Decision 57 (modified): first fill using eligible unique offers, never duplicates; if fewer than three genuine choices exist, add **at most one +1 supply fallback**, and it may be claimed just once in the entire player's current wave shop across all rerolls. Unfilled positions are empty. Do not allow reroll into an entirely empty pool after the fallback has been claimed.

## Temporary balancing parameter

- `SHOP_REROLL_BASE_COST = 2` supplies and `SHOP_FALLBACK_SUPPLY = 1` in `src/engine/02_terrain_state_draft_and_shop.part`. With one invalidated offer, the current 50%-off reroll costs **1 supply**. The 2-supply base is a **provisional implementation setting**, not a user-approved permanent economy rule; revisit during playtest. The architecture permits rerolls after buying cards, and their expense is host-authoritative.

## Screens and progression

- Shop and odd-stage general reward overlay both use three-card presentation and the plain text `Wave complete`, `Wave X/3 — Select bonus` and current supply count. The reward stage still requires choosing *one* general upgrade after the final wave of odd-numbered **encounters**; it is not a paid wave-shop item (decision B from redesign). Even encounters retain existing income only.
- The 3-supply automatic income after each wave is unchanged. Multiplayer Ready and host-only Start, independent inventories and claim validation remain intact. Reroll/purchase/retirement after Ready clears Ready.
- A selected shop transaction is viewer-local until confirmed; the host validates offer index, roll identity, owner eligibility, affordability and once-per-roll consumption. Shop rolls, used flags, and consolation-claim state are included in compact guest snapshots; client versions must match PROTOCOL 432 / wireVersion 8.

## Tests and limitations

- `node --test tools/regression.test.mjs`: **164/164** passed. `python tools/verify.py` additionally checks release hashes, rollback bytes, JS syntax and test count.
- The generated desktop and Android landscape images render actual production HTML/CSS with demonstration data; **not live gameplay/WebGL screenshots**. Real Android touch, actual 3D WebGL gameplay, and WebRTC host/guest synchronization still require human device validation. Browser live-capture attempts were blocked by environment network restrictions.
- No dedicated reconnect, persistent savefile, reroll-specific perks, custom placement mode, or Evolution tree added.
