# HF-INT-01 integration and handoff

Hero Focus integration started at official v4.47 commit `bab08b94db525a21a4d377398269996dfce540c4`, runtime tree `b5607bbd944a44bb6bcd674927dc813870d7849f` and full tree `e0f48c54b615201149aaf11fb4f0b5dd1c3f861c`. HF-04 implementation `b766974b12ab7e569770d6d1a4eff3024364ae88` and delivery `7465fca7a359984993e3b0ae14010e975800c053` supply the accepted controls and timing. The experiment’s OPT-03B foundation was `d3bc1108f6c033e14d8b06af41efaf21d4325760`. [Accepted experiment](https://github.com/dorgesilas/Veilwards/blob/7465fca7a359984993e3b0ae14010e975800c053/docs/hero-focus-experiment.md)

## Implementation boundaries

- `03b_hero_focus.part` owns battlefield Focus sessions, targeting, gesture authorization, prediction and reconciliation. Existing combat still owns damage, action commitment, cooldowns, lifesteal, effects and upgrades. The focused hero tests basic attack eligibility before its movement step. Ordinary RTS keeps its existing order of movement and attack checks.
- Production `04_world_camera_and_rendering.part` poses the same figure parts, sword attachment and mitt used by VIS-04C. The mesh and instance paths consume the same rotations. The Whirlwind trail uses the actual posed tip of the refined production blade. The trail draws on the existing effects canvas only after host-confirmed impact. Banners, presets, material policy, batching and Showcase remain in their production paths.
- Focus capability **3** is negotiated on production room protocol **438**, using additive fields on snapshot wire format **10**. A peer without matching Focus capability keeps the existing RTS room controls. Use matching builds for multiplayer Focus. The capability gates the Focus channel and supplies a per-admission epoch. Negotiated snapshots carry that epoch alongside a monotonic snapshot serial. The production listener guards the active room generation and action dictionary. The host validates transport peer, owner, epoch, sequence, hero eligibility and action generation.
- The host remains authoritative. Guest prediction affects movement presentation and follow camera only. Movement heartbeats are spaced by at least 50 ms. Attack and touch deadzone edges have their own ordered messages. The host sends commitment start and release anchors to the owning peer and sends serialized skill-pose events to negotiated peers. Snapshot revisions recover missed notices without replaying ended actions.
- The 425 ms host timeout and two-second guest prediction timeout clear unsafe intent. Delayed snapshots cannot override newer guest disarming. Production room retirement still invalidates callbacks and aborts in-flight snapshot publications per peer. Departing touch guests keep their heroes suspended until a valid RTS order or a fresh Focus session. The accepted PC departure behavior releases the hero to ordinary RTS control after departure.
- Focus controls hide during Showcase, and the live attack trace is opt-in. Training retains its existing lifecycle and damage tools.

## Candidate verification history

For the official source and current limitations, see the [v4.48 release record](v4.48-release.md). Run `python3 verify.py` from the checkout. For Chromium, set `CHROMIUM_PATH` if needed and make `playwright-core` available to Node. Run `node --test --test-concurrency=2 tests/*.browser.mjs`. The browser room test uses BroadcastChannel. The native run uses Trystero core over genuine local WebRTC with a fixture signaling broker and local TURN. Match claims to the run evidence.

Recreate the Recovery Kit from a committed revision with `python3 tools/package_release.py --ref <candidate> --output Veilwards_v4.48_RC_Recovery_Kit.zip`. The Solo and Multiplayer engine payloads should match byte for byte. Verify the outer SHA-256 manifest as well as the Kit’s internal manifest before using the artifacts. The delivery branch stores the artifacts and evidence separately from the candidate source.

## C01 production geometry

Gameplay uses the refined sword and adjusted sword-and-mitt anchors, including the VIS-04C forward offsets. Lance shafts share the accepted 65% and 90% cuts, with the collar and spearhead assigned to the same Tip channel. Warband and Regiment standards use the VIS-04C attachment, class motifs, default dimensions and animated cloth. These assets apply in Training and in all gameplay roles. Equipment variants continue through the existing facing caches and instanced submission path. Enemy lancers retain their authored red materials, and foreign allies keep viewer-relative team tints.

Showcase retains the original sword, historical attachment and banner comparisons. Those choices remain in saved and imported files. When applied in gameplay, a preset supplies the permitted local colors, weapon palettes, environment and banner styling and proportions. Production mesh, attachment and banner animation remain active throughout. **Use production colors in gameplay** clears the cosmetic override while keeping production geometry. The v4.47 appearance file format and storage keys are preserved.

## Deferred and open work

- HF-NET-01 remains open for representative physical and sustained walking evaluation. Controlled walking probes report guest-to-authority position error and the size of any backward display correction.
- A02-UI-01, A02-UI-02, portrait and general responsive HUD work, and appearance application discoverability carry forward from v4.47.
- Physical Android, touchscreen responsiveness, sustained desktop and mobile performance, thermals and OPT-05D remain open. Physical multiple-device multiplayer, public Nostr and WebRTC, physical same-peer recovery, four-player capacity and applicable inherited live reliability scenarios remain separate obligations. [v4.47 deferrals](v4.47-release.md)

## Owner acceptance checklist

1. In PC Solo and Training, enter from the selected Lone Hero. Check WASD, independent mouse aim, tap, hold, chord release, the planted swing and deliberate RTS return.
2. On landscape touch, verify disarmed entry, stationary arming, joystick disarm and lock retention. Check a moving tap, a moving hold, directional drag on either side of the hold boundary, and Slash preview cancellation.
3. Compare Wide Slash and Whirlwind with the HF-04 references. Check original and refined sword attachments and a distinct gameplay appearance. Check that Visual Showcase contains no Focus controls.
4. In an ordinary expedition, check healing, DBNO, resurrection and respawn, stage transitions, earned upgrades and multiple Lone Heroes. Repeat with AI allies.
5. When physical testing is authorized, use a PC host and Android guest, then reverse roles. Check simultaneous Focus, ordinary guest walking, attack-stop synchronization, stale-input recovery, departure, same-peer reconnect and sustained touch and thermal behavior.
6. Record acceptance and any explicit deferrals in the review. The official release requires a subsequent promotion authorization.
