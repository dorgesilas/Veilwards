# Advanced Hero Focus experiment

The experimental branch starts from accepted development commit `729e71aeba429898f2ac97d37362fe1561b1080c`. That merge includes OPT-02C and Combat Foundations I–III. The first work window ended at PC Solo checkpoint `5d6b4de89fcddabe4ec640da5de8fd40206b46f0`. The accepted branch advanced during the second window, so the final builds incorporate its OPT-03B merge `d3bc1108f6c033e14d8b06af41efaf21d4325760`. OPT-03A remains experimental.

The first controls correction continued from the delivered animation build at `873cf6a0b8d026842d03e474be5682d1c6779d8f`. Correction Pass 02 continued from `7a3882c5320a6329a93f75109b8ecaede1e4c251`. Correction Pass 03 and its mobile targeting addendum continued from `fef434263e0a081c9f28012cac9ebabd4982686f`. Pass 03.1 started at `94385beaa0cbb0de04fa91716f2773d86006597c`. HF-04 started at `1c2f64c65b849d39aa913311f157a90f19178454`.

## Play

Open the Solo HTML in a WebGL2 browser with access to the pinned Three.js CDN. If the browser blocks local HTML, serve the file from a local HTTP server. For the multiplayer build, extract the ZIP and serve its three files together over HTTP. Use the existing Room controls to host and join. The Multiplayer ZIP also supports the existing itch.io ZIP workflow.

For a quick Solo test, open Training Ground, select Lone Swordsman in the spawner, place it on a tile, and place enemy dummies nearby. Turn off placement before testing. Selecting Lone Hero in the opening draft also works.

- On PC, press **F** or click **Focus** with an owned, active Lone Hero selected. **WASD** moves and the mouse aims. Tap **LMB** for one attack or hold it to repeat at ordinary cadence. Releasing LMB stops repeats, including while another mouse button is still down. A basic attack selects the nearest eligible target within 45 degrees of aim on either side. Use **Q**, **E**, **R**, and **Shift+F** for unlocked skills.
- On touch, enter with **Focus** and use the left joystick in landscape. Tap **Attack** with the joystick centered to start automatic combat. Moving the stick beyond its center deadzone disarms it immediately and preserves your lock. Tap **Attack** again while stationary to rearm.
- While moving, tap **Attack** once to attempt one strike, or hold it for repeated manual strikes. Release to stop authorizing new strikes. An ongoing strike still finishes. A short tap needs a ready attack and a target in range on the next simulation update. A missed tap expires.
- Drag from **Attack** to project a 90-degree cone and release to replace the lock. Starting the drag before the 200 ms hold is recognized gives the cone control of the gesture. Once a hold is recognized, it stays a manual hold until release. Dragging changes target selection by itself. A valid lock stays through repeated taps and follows its target outside the cone until it dies or leaves range. With no valid lock, choose the enemy with the lowest absolute remaining HP, then nearest distance, then stable enemy ID. A saved cone limits reacquisition. Tapping an enemy directly overrides the lock, clears its cone preference, and leaves authorization alone. Movement comes from the joystick.
- On PC and touch, eligible basic attacks begin even while movement is held. The hero plants for the existing 340 ms attack commitment. When the commitment ends, the hero follows the latest movement input during the remaining cooldown. Releasing movement during the swing leaves the hero stationary afterwards.
- Hold **Slash** to see the three quantized hit tiles, then drag to aim if desired. A hold begins toward the current lock or facing. The preview uses the same tile pattern as the hit test and clips to the playable ground. Hold radial skills to see their range of 2.3, 2.45, or 3.2 tiles. Release to cast or release inside the cancel zone to abandon the preview. The preview pauses new basic attacks, and an attack that's already committed finishes at its ordinary time. Cancellation leaves the current attack authorization in place.
- Use the dedicated **×** above the battlefield to return to RTS controls. Existing committed actions finish and automatic combat resumes from the hero's current position. Prior orders for that hero are cleared at entry.

## Authority and performance

Focus v2 is negotiated at room join. The host checks peer identity, epoch, generation, input sequence, selected hero, and command values. Movement updates run at most once every 50 ms. PC mouse presses, releases, and cancellations travel separately on the ordered Focus channel, so movement updates carry no attack request. Touch deadzone crossings and Attack press, release, and cancellation use the same channel. The host also disarms automatic attacks when an accepted touch movement update is outside the deadzone. The 260 ms snapshot acknowledges touch intent and supplies the current lock and ordinary-action commitment clock. A late armed snapshot cannot overwrite a newer local disarm. Pass 03.1 stop and release notices continue through the same channel. Use matching HF-04 builds for mobile multiplayer.

After 425 ms without guest input, the host suspends Focus input, clears movement and attack authorization, and leaves the session and any committed swing active. After two seconds without host snapshots, the guest freezes prediction and reports the missing connection state to the host. The interface shows **Focus input paused**. A fresh validated heartbeat resumes input after snapshots return. The touch target preference survives a temporary interruption. Automatic attacks require a new tap. A touch guest departure leaves the eligible hero safely suspended in combat until the returning player enters Focus again or issues a valid RTS order. A deliberate **×** exit still returns control to RTS.

## Correction Pass 02 attack reproduction

Join a room as a guest, enter Focus with an attack-ready Lone Hero in enemy range, and withhold guest input from the host for 2.1 seconds while the guest still displays **×**. In the Pass 01 regression fixture, both a PC guest with no click and an unarmed touch guest produced one new basic attack. The host had deleted the Focus session in `pruneHeroFocus()`. The same simulation tick then permitted the attack through ordinary RTS auto-combat (`rts-auto`). Both fixtures now preserve the host session, with neutral input and zero new basic attacks. The Chromium two-page fixture also reproduced the interruption and verified fresh input could resume the same session.

An RTS attack committed immediately before entry can still finish and animate after entry. The trace distinguishes committed playback from a newly authorized basic attack. The earlier controls pass corrected the mouse chord release, entry with a mouse on a coarse-pointer device, and automatic touch arming from proximity.

## HF-04 unsolicited attack reproduction

In the Pass 03.1 baseline, an unarmed touch guest stayed quiet while connected. Calling the real transport departure handler then removed the authoritative Focus session. The next host update started one `rts-auto` attack with `focusValid: false`. The same case now starts zero attacks, including through authenticated reconnect and fresh Focus entry. UDP and physical-device behavior require live acceptance. The fresh Solo, mobile-host, and delayed mobile-guest fixtures produced zero new attacks while entering range, changing direction, stopping, and facing enemies after target loss. The guest fixture also covers delayed snapshots and input interruption.

### Export an attack log

Open either experimental build with `?focusTrace=1` in the URL, or append `&focusTrace=1` if the URL already has a query. Use **Export attack log** after reproducing the behavior. For multiplayer, capture the host's JSON for authoritative attack reasons and the guest's JSON for local input and connection events. The export contains the most recent 512 events, ordered from oldest to newest, and reports how many have rolled out of the buffer. It includes the source commit, simulation timestamps, owner and squad, session profile and generation, input state, target and skill aiming, new attacks, continued commitments, and visual-only events. The `actionId` connects entries for the same basic attack when available. The trace also records session rejections, invalidations, timeouts, and resumptions. It is disabled by default.

## Correction Pass 03 attack reproduction

The Pass 02 simulation advanced Focus movement before it checked range and started an attack. In a 50 ms test step, a PC attack moved the hero from x=8 to x=8.012 on the attack-start frame. In the touch range-edge test, an armed hero began in range and the held joystick moved it out before the attack check. With neutral input in that position, the hero stayed in range and attacked. The joystick release itself granted no attack permission.

The host now validates an attack at the start position. If movement brings a hero into range, the attack becomes eligible at the next simulation step. From the attack-start frame until the ordinary commitment ends, the hero keeps its position and stops its walk animation. The existing strike pulse leans the figure from that stance. Damage, basic cooldown, skill timings, and movement outside Focus use their existing rules.

## Pass 03.1 guest synchronization

In Pass 03, the guest predicted movement until the next snapshot and then held the already-offset displayed position until release. Pass 03.1 uses small owner-only start and release messages with the host position and a transition revision. Prediction stops at the exact anchor on receipt. The displayed hero eases toward the anchor at up to its normal movement speed, and the existing camera continues to follow the display. The host's action clock controls both transitions. Snapshots recover missed notices, and older revisions cannot restart or release a newer commitment.

The same fixed 10 ms simulation and presentation steps were used for PC and touch input. The host committed at 530 ms and released at 870 ms in every run. Movement was held throughout, with a direction change at 660 ms. Moderate latency used 80 ms one-way. The jitter case used 110 ms for the start notice, 40 ms for release, and 40–180 ms full-snapshot delay. The camera error compares the actual Focus camera to the same follow curve driven by host position. Distances are in map tiles.

| Link | Host start to guest stop awareness | Host end to guest movement resume | Peak displayed position error during attack | Peak camera error during attack | Largest backward correction in one 10 ms step |
|---|---:|---:|---:|---:|---:|
| No artificial delay | 250 → 0 ms | 170 → 0 ms | 0.289 → 0.029 | 0.256 → 0.032 | 0.070 → 0.000 |
| Moderate latency | 330 → 80 ms | 250 → 80 ms | 0.439 → 0.220 | 0.381 → 0.127 | 0.101 → 0.023 |
| Jitter | 290 → 110 ms | 330 → 40 ms | 0.358 → 0.279 | 0.309 → 0.175 | 0.076 → 0.023 |

The predicted position error at notice receipt fell to zero in all three cases. The displayed position can lead the host while the notice is in flight. These are controlled measurements. Physical multiplayer acceptance remains required to judge how the correction feels on a mobile device.

## Performance

In a four-seat simulation with 16 allied squads or detachments and 96 enemy records, the median of seven run averages was about 0.63 ms per update with Focus off and 0.55 ms with four touch Focus sessions. This is a CPU-only Training simulation. It does not measure transport or browser pacing. Before the OPT-03B integration, a Performance Lab pair used Chromium SwiftShader with 101 character figures and shadows off. Mean draw submissions per rendered frame were about 3,455 off and 3,453 on. The Focus camera changed the view and the software renderer delivered too few frames for a reliable FPS comparison.

## Skill animation feedback

Wide Slash retains its approved pose curve. It loads the torso back over a planted lead foot and draws the sword back before sweeping through the impact. The previous Whirlwind kept the sword close to a nearly symmetric silhouette, which made the rotation hard to see at RTS zoom. Whirlwind now coils lower, extends the sword into the release, and settles back over the original recovery. An impact-confirmed 145 ms curved blade trail follows the first sweep and provides a separate accent for the optional bonus spin. The gameplay ripple, 420 ms first impact, optional 680 ms second impact, and 1.01 s duration are preserved.

Both poses use the existing cast clock. The multiplayer host sends cast start and impact poses on the negotiated Focus channel. Ordinary snapshots fill in missed events and carry combat results. Cast serials keep delayed messages and snapshots from restarting a swing after recovery. Holding a touch preview creates no cast event. Queued Focus casts retain the release heading and session generation.

| Chromium with controlled 60 Hz frames | Input to request acceptance | Acceptance to actual cast start | Cast start to first visible pose | First visible pose to impact |
|---|---:|---:|---:|---:|
| Wide Slash | Same callback | 0 ms | 16.7 ms | 366.7 ms |
| Whirlwind | Same callback | 0 ms | 16.7 ms | 416.7 ms |
| Wide Slash queued behind a 340 ms basic commitment | Same callback | 350.0 ms | 16.7 ms | 366.7 ms |

The simulation still checks the original 370 ms and 420 ms windups. The impact is processed on the first simulation frame that reaches that threshold. The queue delay is the existing basic commitment rounded to a simulation frame. These measurements describe the controlled local renderer test.

### Whirlwind before and after

Chromium with SwiftShader at 640 × 360, shadows off. Each case used 16 warmed frame submissions sampling anticipation, the sweeps, and recovery. The table lists mean CPU times in milliseconds. The eight-hero case assigns two Lone Heroes to each of four owners, the supported maximum.

| Animated heroes | Allied Warbands / enemies | Simulation per update | Scene preparation per frame | Canvas effects per frame | Three.js draws / meshes |
|---:|---:|---:|---:|---:|---:|
| 1 | 3 / 12 | 0.16 → 0.26 | 1.61 → 1.24 | 0.42 → 0.29 | 763 / 757 |
| 4 | 4 / 24 | 0.11 → 0.21 | 3.84 → 2.94 | 0.43 → 0.81 | 1,107 / 1,101 |
| 8 | 0 / 40 | 0.12 → 0.18 | 1.31 → 1.82 | 0.28 → 0.68 | 1,123 / 1,117 |

The trail reuses the existing canvas and samples eight blade positions while visible. It uses short-lived pose and projection values and adds zero Three.js draw calls, meshes, materials, or persistent effect objects. The short software-rendered samples show CPU cost for these scenes. Reliable hardware FPS measurements are pending. The verification archive includes the raw samples and Chromium captures at RTS zoom, close zoom, and a landscape touch viewport.

## Verify and continue

Run `python3 verify.py` to rebuild and verify the regression suite, benchmark tests, and Batch 1 numerical comparison. With Chromium and `playwright-core` available, run `node --test tests/outline-recovery.browser.mjs` for WebGL and two-page browser tests. The two-page suite uses a local in-browser transport for repeatability.

Physical Android and live WebRTC acceptance are pending. On Android, verify a fresh Focus session remains quiet near enemies. Arm with a stationary tap, retreat to disarm, then test one moving tap, a moving hold, a directional drag, and an interrupted connection. Use the host's opt-in attack log if an unexpected swing recurs.
