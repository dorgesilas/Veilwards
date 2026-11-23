# Advanced Hero Focus experiment

The experimental branch starts from accepted development commit `729e71aeba429898f2ac97d37362fe1561b1080c`. That merge includes OPT-02C and Combat Foundations I–III. The first work window ended at PC Solo checkpoint `5d6b4de89fcddabe4ec640da5de8fd40206b46f0`. The accepted branch advanced during the second window, so the final builds incorporate its OPT-03B merge `d3bc1108f6c033e14d8b06af41efaf21d4325760`. OPT-03A remains experimental.

The controls correction continued from the delivered animation build at `873cf6a0b8d026842d03e474be5682d1c6779d8f`.

## Play

Open the Solo HTML in a WebGL2 browser with access to the pinned Three.js CDN. If the browser blocks local HTML, serve the file from a local HTTP server. For the multiplayer build, extract the ZIP and serve its three files together over HTTP. Use the existing Room controls to host and join. The Multiplayer ZIP also supports the existing itch.io ZIP workflow.

For a quick Solo test, open Training Ground, select Lone Swordsman in the spawner, place it on a tile, and place enemy dummies nearby. Turn off placement before testing. Selecting Lone Hero in the opening draft also works.

- On PC, press **F** or click **Focus** with an owned, active Lone Hero selected. **WASD** moves and the mouse aims. Tap **LMB** for one attack or hold it to repeat at ordinary cadence. Releasing LMB stops repeats, including while another mouse button is still down. A basic attack selects the nearest eligible target within 45 degrees of aim on either side. Use **Q**, **E**, **R**, and **Shift+F** for unlocked skills.
- On touch, enter with **Focus** and use the left joystick in landscape. Attacks start disarmed. Tap **Attack** to arm them and lock the in-range enemy with the lowest absolute HP. Ties use distance, then enemy ID. Further taps cycle in-range targets. A direct enemy tap changes the lock without arming attacks.
- Drag from **Attack** to project a 90-degree cone, then release to acquire within that cone at basic-attack range. If the cone is empty, the hero waits for a target in that direction. A valid lock follows its target outside the cone until it dies or leaves attack range. Replacement targets use the saved direction. A fresh Attack tap or direct target selection switches back to unrestricted acquisition. The hero attacks while moving when armed and in range. Its movement comes from the joystick.
- Hold **Slash** to see the three quantized hit tiles, then drag to aim if desired. A hold begins toward the current lock or facing. The preview uses the same tile pattern as the hit test and clips to the playable ground. Hold radial skills to see their range of 2.3, 2.45, or 3.2 tiles. Release to cast or release inside the cancel zone to abandon the preview. The preview pauses new automatic attacks, and an attack that's already committed finishes at its ordinary time. Cancellation restores armed combat.
- Use the dedicated **×** above the battlefield to return to RTS controls. Existing committed actions finish and automatic combat resumes from the hero's current position. Prior orders for that hero are cleared at entry.

## Authority and performance

Focus v2 is negotiated at room join and requires matching corrected builds. The host checks peer identity, epoch, generation, input sequence, selected hero, and command values. Movement updates run at most once every 50 ms. PC mouse presses, releases, and cancellations travel separately on the ordered Focus channel, so movement updates carry no attack request. Touch commands change arming, cone preference, and target under host authority. The 260 ms snapshot carries those fields alongside position and acknowledgement state. After 425 ms without input, the host clears movement and transient input. It ends the session after two seconds.

On the previous build, Chromium reproduced a held attack after releasing LMB with RMB still down. The browser provided a pointer move with the primary bit cleared while the pointer remained active. Chromium also reproduced a mouse click entering touch Focus on a coarse primary-pointer device. Ordinary PC movement alone produced zero attacks. Touch started a basic attack from proximity on that build.

In a four-seat simulation with 16 allied squads or detachments and 96 enemy records, the median of seven run averages was about 0.63 ms per update with Focus off and 0.55 ms with four touch Focus sessions. This is a CPU-only Training simulation. It does not measure transport or browser pacing. Before the OPT-03B integration, a Performance Lab pair used Chromium SwiftShader with 101 character figures and shadows off. Mean draw submissions per rendered frame were about 3,455 off and 3,453 on. The Focus camera changed the view and the software renderer delivered too few frames for a reliable FPS comparison.

## Skill animation feedback

Wide Slash loads the torso back over a planted lead foot and draws the sword back before sweeping through the impact. Whirlwind compresses the figure, pulls the sword inward, then accelerates into the spin. Both poses use the existing cast clock and settle by the original recovery boundary. The multiplayer host sends cast start and impact poses on the negotiated Focus channel. Ordinary snapshots fill in missed events and continue to carry combat results. Cast serials keep delayed messages and snapshots from restarting a swing after recovery. Holding a touch preview creates no cast event. Queued Focus casts retain the release heading and session generation.

| Chromium with controlled 60 Hz frames | Input to request acceptance | Acceptance to actual cast start | Cast start to first visible pose | First visible pose to impact |
|---|---:|---:|---:|---:|
| Wide Slash | Same callback | 0 ms | 16.7 ms | 366.7 ms |
| Whirlwind | Same callback | 0 ms | 16.7 ms | 416.7 ms |
| Wide Slash queued behind a 340 ms basic commitment | Same callback | 350.0 ms | 16.7 ms | 366.7 ms |

The simulation still checks the original 370 ms and 420 ms windups. The impact is processed on the first simulation frame that reaches that threshold. The queue delay is the existing basic commitment rounded to a simulation frame. These measurements describe the controlled local renderer test.

## Verify and continue

Run `python3 verify.py` to rebuild and verify the regression suite, benchmark tests, and Batch 1 numerical comparison. With Chromium and `playwright-core` available, run `node --test tests/outline-recovery.browser.mjs` for WebGL and two-page browser tests. The two-page suite uses a local in-browser transport for repeatability.

The next acceptance pass is to open the experimental Multiplayer ZIP in two physical browsers on a WebRTC-capable network, join the same room, and replay host and guest Focus, target and cooldown agreement, DBNO and respawn, and same-peer reconnect. Then run the four-player Performance Lab scenarios and test the landscape controls on physical Android. A cloud attempt with the stock transport reached peer negotiation and failed to connect. Chromium verified the mouse chord release, the coarse-pointer mouse entry, movement without Attack, directional locking, and the hold, drag-to-cancel, and release paths. The controls and animation checks use local browser transport for host and guest. Test touch ergonomics and peer-to-peer timing on physical devices.
