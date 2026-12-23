# VEILWARDS — P-VIS-02-P07-P02-P02
## Kael and Wren artwork, Bran sword clearance, Lancer Warband parity

**Recipient:** Existing Player Visual Codex implementation room  
**Authority:** Owner approved CAP-28 A, CAP-29 B, CAP-30 B, CAP-31 B, CAP-32 B, CAP-33 C and the two minor Bran sword corrections. Owner explicitly requested Lancer Warband spear-animation parity.  
**Status:** Isolated implementation and review only. Stop for owner acceptance.

## 1. Accepted baseline and boundaries

Repository: `dorgesilas/Veilwards`

| Identity | Value |
|---|---|
| Accepted C02 source branch | `experiment/p-vis-02-p07-p02-p01-c02` |
| Source commit | `e15a434170eac18d0293ffd0c7121492ec56fdf2` |
| C02 src tree (reported) | `af64533fdc4ca6d30e984f49d1f95950a2f2e33e` |
| Shared engine tree (reported) | `637ba67b4e661681a80891a4956c9a92c4e7f53a` |
| C02 evidence | `aa7b536dee29234d419893945b70d2321db429aa` |
| C02 artifact | `019ca14ce3aee327f268e3bd9daad5c62f8fa13c` |
| Frozen C05 Regiment source | `d9968809ae3ca7f658c64331844f1f7edb8df755` |
| Frozen C05 src tree (reported) | `ea0cb23b2a119084fcafe36c9a4849835b9c249b` |
| Network contract | Protocol 438 / Wire v10 |

The source and evidence heads were independently inspected in the design room. Runtime trees, hashes and test outcomes are reported by the previous delivery; no independent build was run there. See [C02 verification](https://github.com/dorgesilas/Veilwards/blob/aa7b536dee29234d419893945b70d2321db429aa/verification/REPORT.md). Verify all identities locally. Start a new isolated branch (suggested `experiment/p-vis-02-p07-p02-p02`) from the exact C02 source, not the artifact/evidence commit. Read applicable AGENTS.md, DEV-EFF-01 and existing test contracts; choose the actual risk classification based on the animation parity work. Keep art and compatibility changes separable, without treating each kit as a separate delivery.

Bran's C02 artwork is owner-accepted and closed except the sword corrections below. The owner likes his current cape and head; even though another hair style might be possible, do not reopen these. Flag and Captain arrival movement are accepted as comfortable. Preserve the existing 80% follower / 130% Captain and 100% Regiment scales, sliders and C01 context-sensitive edge scrolling. Preserve all current shared simulation, combat, formation, network, camera and production contracts.

## 2. Kael — Lancer Captain (CAP-28 A / 29 B / 30 B)

**Identity: Northern wandering mercenary on the Standard body profile.** Not a formal soldier or a full plate knight. Different silhouette from Bran without making the head or body disproportionately large.

- Head: no helmet. Loose, shoulder-length, Nordic-inspired hair swept backwards in a few broad, shallow sculpted volumes, flowing down the sides/rear to shoulder height. Keep the underlying circular, entirely featureless head. Hair is integrated into the head sculpt, not a separate wig/hairpiece, loose strands, braid simulation, oversized quiff, or detailed realistic hair. No face details.
- Shoulders: broad fur-like mantle with a few readable solid low-poly contours. No strand rendering, cards or fur physics. Keep the neck and face visually separate, especially when viewed at tactical zoom. Broad enough to read without engulfing adjacent Soldiers.
- Torso: practical reinforced leather over layered cloth. Use distinct large surfaces and a restrained silhouette, no tiny buckles, straps, trinkets, ceremonial insignia or cape. Keep the existing body/profile pivots and compact boots; the mantle must not interfere with spear handle or arms.
- Spear: refine the spearhead shape and add a prominent dark grip section. Maintain the accepted shortened spear's overall dimensions at the existing Captain equipment factor; do not enlarge the head or extend the axial reach. Preserve the point/butt endpoints and socket-relative dimensions after animation calibration, except the minimal grip grounding adjustments genuinely necessary for parity.
- Palette: preserve class/faction colour regions and existing Color Suite behavior. Choose restrained hair/leather/fur defaults as provisional artistic choices; distinguish fur mantle from the head and uniform. Make meaningful regions editable via the existing kit-specific Training editor rather than a new customization framework.

## 3. Wren — Archer Captain (CAP-31 B / 32 B / 33 C)

**Identity: Wandering marksman on the Light body profile.** Preserve a narrower, lighter silhouette than Bran and Kael.

- Head: layered fabric headwrap with a readable wrapped crown, visible round featureless face, no helmet and no tactical Archer hood. Use a few broad cloth folds, not elaborate wrapping detail or trailing ribbons. Distinguish from Mira's future healer robe cowl; do not modify the ordinary Archer hood.
- Clothing: layered cloth coat, asymmetric leather shoulder protection and a prominent waist sash. Keep bow arm and gripping hand visually unobstructed. No cape, trinkets, military uniform, overly wide pauldron or robe silhouette that reads as a healer.
- Bow: original, distinctive recurve profile inspired by nomadic bows. Use smooth broad limb curves with the ends visibly recurved, without adding size or complex decoration; keep accepted overall weapon envelope, grip and arrow origin. A taut rigid string must connect both limb tips and remain aligned through the existing shot cue. Preserve the approved rigid bow animation (no 180-degree flip, attack-driven bending, animated string deformation or new projectile state).
- Palette: large editable cloth and leather regions, headwrap/sash where useful. Provisional default tones chosen for readability alongside existing Archer faction palette; use the existing Color Suite. Preserve ordinary Archers' bow, string, model and colours.

Both Captain kits must be original stylized meshes. Match Bran's accepted quality at RTS zoom, not detail density at close range. Use shared anatomy, cached geometry and existing instancing; do not mutate shared Standard/Light anatomy, existing Soldier assets or Bran's kit. Inspect `captainProfile`, `captainView`, kit identity, appearance resolver and palette caches in `captains.part` and `infantry.part`. Default true Kael/Wren only receive these kits and weapon variants. Preserve explicit profile overrides, Heavy visual Knight study (not a real fifth Warband), and Mira's untouched prototype. Use class/kit-specific batch and palette routing, with no per-actor geometry allocations. Generalize the existing Bran editor only as narrowly as needed for Kael/Wren; retain Bran's controls and resets. Preserve tint, hit flash, selection and shadows.

## 4. Bran — equipment-only correction

Owner observed a small gripping hand/sword clipping issue and now finds the sword slightly oversized relative to his exposed head.

- Move the sword AND gripping hand a tiny amount forward together using the local existing pose/socket, preserving the grip orientation, stable resting stance and contact in idle, march and swing.
- Slightly reduce the sword uniformly and grip-relative (provisional 5–10% linear reduction as a starting range; use the smallest visually satisfactory change and report the exact factor). Scale all blade/guard/hilt components coherently, keeping hand contact and the existing 130% Captain body scale. No weapon gameplay/range changes.
- Restrict to Bran's default art kit. No ordinary Vanguard, Regiment, Kael, Wren or Knight study sword changes. Preserve the accepted C02 head/cape/cloth/armour/boots and attack sequence. The slight placement/size change is the only allowed deviation. Do not do another Bran art pass.

## 5. Mandatory Lancer Warband spear behavior parity

The owner reports that spear Warband members have not yet inherited the final Soldier spear logic/animation. This is a targeted compatibility correction of the already-accepted behavior, not P03 animation development.

### Source-supported diagnosis to verify

At C02, `tools/build_infantry.py` defines `lanceGroup` only when `s.archetype==='regiment' && s.type==='lancer'` under the final equipped Training path (around lines 105–125). It calls `spearReady` once and passes `memberSpearReady` to eligible ordinary members. As a result, ordinary Lancer Warband followers miss this occupation readiness input. The Captain-specific leader branch (around lines 385–410) sets `ready=type==='lancer'?pulse:0` from the attack pulse and overrides `pose.lanceGrip=.438`. This is direct evidence of a distinct route; verify actual behavior before coding and reproduce in the intended Training build. The `c02/pose.part` helpers `spearEngaged`, `spearReady`, `spearBlocked`, `memberSpearReady` already implement bounded engagement blend, local-space clearance, hysteresis and stroke latching; the final pose uses the readiness value for tilt, thrust and bash. Preserve this foundation.

### Exact required behavior

Use the **frozen C05 Regiment actual behavior** as the truth, including C04's obstruction and C05's compact presentation improvements:
- Standby: spear upright/nearly upright beside body, butt close above ground (not planted). During march, upright with appropriate ground/locomotion clearance.
- Engaging: smoothly lower to existing near-horizontal forward ready position when target/engagement cues are valid; remain ready through cooldown, not just during the swing.
- Clear local thrust lane: short forward thrust and return to ready. Obstructed by a friendly figure: compact upright shaft/handle bash. Choice is based on actual displayed obstruction, **not permanent front/back member indexes**. Retain stroke latch and smooth readiness recovery. Reacquire appropriately after combat, turn, stop, new orders or lost target.

### Adapter requirements

Reuse the existing pose functions, viewer-local occupation/gesture state and bounded readiness/obstruction mechanism. Extend the eligibility locally to true Lancer Warband ordinary followers and Kael. Reconcile the Captain's separate `group.hero` / `captainStep` and leader pulse with the existing member state: leader and followers need stable distinct state identities, correct displayed coordinates/headings and valid engagement cues. Include relevant own-group Captain/follower obstructions in the actual displayed lane test; preserve the frozen Regiment blocker behavior exactly. Do not blindly apply the Regiment's compact-center offset formula or hardcoded `smallSoldierScale` to a Warband. Use each actual 80/130 role scale, geometry/equipment dimensions, local offsets and terrain sample. Maintain the already-accepted Warband station layout and no extra pathing.

Preserve bounded candidate work (same-group small roster, refresh/latch rather than broad all-unit every-frame scans), existing hysteresis and attack timing. Ensure once-per-group time updates and once-per-member blend updates; no double stepping from draw passes, shadow passes, or leader/follower call order. Handle casualty/restore, clear/repopulate and changed orders without stale cached state. Keep banner independent; do not attach it to a newly modified pose. No instantaneous stance resets at destination, new global smoothing, fake lunge, new physics, simulation collision, range, target query, entity, packet or authority changes.

Retain exact frozen Regiment pathway and all historical fixtures; avoid changing the shared engine tree, use existing experiment assembly hooks. If a further shared-engine change is genuinely required, stop that portion and report the dependency for authorization. Do not claim parity if only static geometry or a successful rendering test passes.

## 6. Archer Warband parity verification (fix only if reproduced)

C02 `captainView` sets `archerCarry:type==='archer'`; `c02/pose.part` has the `rigid=correctedBow&&style.scaled&&finalSoldiers` gate and forward sleeve movement. Confirm the actual Wren/corrected ordinary Warband Archer paths use the accepted rigid forward firing cue (not the earlier rotating bow) with their existing released arrow/volley semantics. Compare to C05. The design room has not established a missing Archer parity bug. If it works, leave the animation path unchanged; correct only a demonstrated local compatibility defect. Keep Wren's recurve and follower bow separate. No extra Archer combat footprint, target or projectile timing changes.

## 7. Focused verification & delivery

Prioritize actual play in the intended Training mode at tactical zoom; no standstill-only proof of spear behavior. Use existing C02 and C05 evidence for unchanged areas. Run repository's applicable targeted commands (discover exact current names) and extend relevant existing spear, archer, parity, arrival and UI probes rather than weakening assertions or regenerating frozen baselines.

- **Art:** matched tactical/close front, side, rear and marching/attack views of Bran, Kael and Wren together with respective ordinary Warbands and frozen Regiments. Inspect all three equipment changes, grip alignment, visual clearance, head and mantle readability, editable channels and reset; verify other kits/studies unchanged.
- **Spear acceptance gate:** reproduce C02 failure and show C02 vs new Warband vs C05 Regiment for idle, march, first acquire, cooldown, clear frontal thrust and blocked shaft bash (leader/follower where applicable). Include a clear-to-blocked and blocked-to-clear case, changing positions and target, pursuit, march/arrival, 180 turn, interrupted order, disengagement, casualty/restore. Verify an unobstructed rear and obstructed forward figure are classified by actual geometry, plus attack latch stability. Actual displayed root, grip, axis, butt/tip, readiness, blocker and swing traces; demonstrate continuity and return to intended pose, not just logged intent. Run at default 80/130 and endpoints where supported, 60/30 Hz and uneven display steps. Report any residual overlap/ground issues without claiming exhaustive clearance.
- **Archer and Bran:** weapon local orientation/grip/arrow traces during full idle, move, shot/swing and return. Verify exact unchanged authority and C05 weapon/follower assets. Bran sword change must not introduce a new hand/arm or banner clip.
- **Arrival regressions:** matched old/new positions, heading, foot/gait, banner pole and cloth sampled by value through final arrival and recovery, turns and redirects. Existing C02 accepted traces for unaffected roles remain the controls. Verify no renewed mesh, spear, Captain, follower or banner snapping. Distinguish benign repositioning from discontinuities and disclose any unresolved visual perception.
- **Compatibility/performance:** same seeds and commands, compare authoritative snapshots and events, exact shared-engine tree and Protocol 438 / Wire v10, frozen Regiment poses and palette geometry. Check role slider defaults 80/130, reset/ranges and existing fullscreen edge-scroll contract. Record comparative draw calls, tri counts, geometry/cache work in matched mixed training and moving/combat workload, not just static. No claim of physical hardware/WAN testing unless performed. Keep verification proportional and avoid a redundant full matrix of unrelated systems.
- **Build:** from clean immutable source commit, produce uniquely named HTML and review ZIP, confirm version and actual downloaded/extracted bytes match clean tested artifact, open intended Training mode and report direct file URL vs loopback limits accurately. Provide immutable direct downloads and GitHub fallback:
  - `Veilwards_P-VIS-02-P07-P02-P02_Solo.html`
  - `Veilwards_P-VIS-02-P07-P02-P02_review.zip`
  - Compact before/after evidence and concise report with exact source/src/engine/artifact/evidence commits, checksums, commands, actual tests, chosen art defaults/weapon factor, root-cause findings, failures/deferred tests and limitations.

Stop for owner review. No freeze of Kael/Wren before approval. Do not redesign Knight/Mira, Healer soldier hoods, other Soldier models, banner system, camera controls, production or P03 animations. No official release. If interrupted, checkpoint separately and identify precisely which art and animation checks remain.