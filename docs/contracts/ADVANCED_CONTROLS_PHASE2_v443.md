# Advanced controls — v4.43 Phase 2 contract and remaining work

## Delivered design

The confirmed placement is a compact vertical dock along the right edge between top controls and deployment cards. Red sword arms Attack-Move, blue shield arms Defensive Position, yellow ring arms Neutral. Brighter background means armed; the colored outline means assigned. Counts show selected commandable squads assigned to each mode (currently 0/1). Changing selection or arming does not issue an order. The armed choice persists across commands/selections until changed; a whole-game reset returns it to Neutral.

Ground click/tap confirms the armed destination. Right-click still bypasses unit/enemy selection and issues a GROUND order, now using the armed mode; Neutral retains ordinary right-click movement. A normal friendly tap selects without issuing a command. Enemy tap captures identity and its original rounded tile at pointer-down, assigns the armed mode and a temporary manual override. That captured tile becomes the new Attack-Move endpoint or defensive anchor; it is not the enemy's continuously moving position. Direct API/legacy attack packets omitting mode preserve the squad's current assigned mode. No multi-selection or new keyboard routing exists. H cancels pursuit/resumption and assigns Neutral, without changing the armed choice. Formation and manual skill commands remain independent.

Neutral keeps baseline movement/automatic combat; its manual target can be pursued without a leash, but death/removal/unreachability stops travel and resumes normal autoattack. Attack-Move acquires nearby enemies using the existing facing-neighborhood formula `max(1.3, range + 0.3)`, engages, resumes its fixed endpoint, and remains assigned after arrival. A manual override takes priority and later resumes the captured new endpoint.

Defense moves to a fixed anchor, engaging encountered enemies. On arrival it acquires automatically inside the detection area; automatic pursuit is bounded. It returns to anchor after target loss/disengagement, finishing that return before starting another pursuit (ordinary in-range attacks still work during return). Manual targets ignore the defensive pursuit limit; on loss, continue to the originally captured new anchor. There is no automatic anchor drift. An explicit new destination/target command can replace it.

Basic attack math, ranges, cooldowns, formations and motion parameters are unchanged. Only explicit manual targets override basic target preference; automatic modes retain ordinary nearest targeting and Kael's farthest-ready basic preference. Skills, coordinated participants and Backup keep their own targeting. Mira remains a healer: automatic modes travel/heal and hold their destination rather than chasing an enemy she cannot damage. Her explicit manual navigation remains available.

## Central provisional settings

In `src/engine/02_terrain_state_draft_and_shop.part`, edit only the clearly named object:

```js
const TACTICAL_CONFIG = {
  defensiveDetectionRadius: 3,
  defensivePursuitRadius: 4.5
};
```

Units are map tiles; values must be finite and positive. **These are provisional playtest values, not final balancing decisions.** Detection is measured from the fixed anchor once established. Pursuit limits the squad CENTER, all its navigation waypoints and the automatically chased enemy relative to that same anchor. An optional bounded-path predicate prevents obstacle detours from crossing the circle. Manual pursuit is the explicit exception. Formation-member offsets are preserved; visual soldiers can extend beyond their squad center's limit. Existing ranged attacks can hit outside an acquisition area without granting permission to chase there.

While initially travelling outside the anchor boundary, a squad can stop/fire at an encountered enemy already in range, but cannot automatically chase outside that boundary. Once established, return to anchor has priority over acquiring another pursuit. Reducing the pursuit radius during testing disengages an invalid automatic target and returns the squad; manual pursuit remains unrestricted.

The selected squad's blue perimeter is the ACTUAL pursuit radius, not detection radius. Host AI and renderer read the same config; guests use the host-advertised values. Fill opacity .025, perimeter opacity .28, one-pixel line. Preview uses .018/.20. Sixty-five cached unit-circle samples are projected into the existing pointer-transparent 2D overlay; no new Three.js geometry/material is generated per frame. Only the selected owned living defender and the current proposed anchor are shown. Preview starts on hover/press, commits only at pointer-up, and cancels for drag/pinch/cancel. Changing armed mode alone never relocates the assigned anchor.

Assignments/anchors persist across shops and waves on the same battlefield; combat decisions pause outside combat. Manual overrides are cancelled at those boundaries, resuming their assigned base behavior. Death/retirement/removal, whole-state resets, Training Reset Combat, encounter replacement and run end clear tactical state. Checkpoints still exclude it. Blocked accepted fallback endpoints retain assigned mode/anchor and wait in `blocked` stage; no arbitrary timeout or new terrain behavior is invented.

## Separate confirmed Training correction

The update intentionally retains defeated dummy records so Reset Combat can restore their exact identities. The old renderer still drew those records although picking/combat required HP > 0. A focused renderer guard hides models/health bars at HP <= 0. Records, reset identities, HP restoration, upgrades and Clear Log are preserved. Dedicated tests reproduce the old draw and verify reset visibility; this fix is independent of tactical decisions.

## Remaining development — not implemented or automatically authorized

1. Multi-selection: viewer-local set plus primary squad; Shift+click, touch boxes, Ctrl+A, whole-regiment card and independent Alpha/Bravo behavior. Reuse selected-commandable projection and per-squad host ownership checks; do not reorder squad IDs or confuse slots/capacity/group numbers.
2. Customizable 1–4 groups, assignment/reassignment and `?` labels, regiment-only Alpha/Bravo sub-selection, mixed-group Q/E priority and its subtle next-ability indicator. Current 1–4, Q/E, skills, camera and formation shortcuts remain unchanged until that work is authorized.
3. Designer review: final defensive radii, Attack-Move acquisition/disengagement feel, return-first timing/priority and support-role expectations. Decide future group destination spacing and persistence before adding group orders. Current radii and policy are explicitly testable initial behavior, not a balance freeze.
4. Verification: real host/guest WebRTC, old/new mixed peers, physical Android and representative PC hardware. No mocked callback, software Chromium or emulated touch result closes the inherited v440 testing gap. Secure reconnection, host migration and durable saves remain separate capabilities.

Stop after Phase 2 for review.
