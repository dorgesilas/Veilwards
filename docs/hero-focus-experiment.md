# Advanced Hero Focus experiment

The experimental branch starts from accepted development commit `729e71aeba429898f2ac97d37362fe1561b1080c`. That merge includes OPT-02C and Combat Foundations I–III. The first work window ended at PC Solo checkpoint `5d6b4de89fcddabe4ec640da5de8fd40206b46f0`. The accepted branch advanced during the second window, so the final builds incorporate its OPT-03B merge `d3bc1108f6c033e14d8b06af41efaf21d4325760`. OPT-03A remains experimental.

## Play

Open the Solo HTML in a WebGL2 browser with access to the pinned Three.js CDN. If the browser blocks local HTML, serve the file from a local HTTP server. For the multiplayer build, extract the ZIP and serve its three files together over HTTP. Use the existing Room controls to host and join. The Multiplayer ZIP also supports the existing itch.io ZIP workflow.

For a quick Solo test, open Training Ground, select Lone Swordsman in the spawner, place it on a tile, and place enemy dummies nearby. Turn off placement before testing. Selecting Lone Hero in the opening draft also works.

- On PC, press **F** with an owned, active Lone Hero selected. Use **WASD** to move relative to the view, aim with the mouse, and tap or hold **LMB** to attack. A basic attack selects the nearest eligible target within 45 degrees of aim on either side. Use **Q**, **E**, **R**, and **Shift+F** for unlocked skills.
- On touch, enter with **Focus** and use the left joystick in landscape. An eligible enemy is acquired by lowest absolute HP, then nearest distance, then ID. Tap **Attack** to cycle among enemies currently in range or tap a specific enemy. The hero attacks the current lock at ordinary cadence and stays where the joystick puts it.
- Tap **Slash** for a smart cast toward the current lock or facing. For manual aim, press and drag from **Slash**, then release. Drag to the displayed cancel zone and release to discard the request. Tap radial skills to cast using their existing areas.
- Use the dedicated **×** above the battlefield to return to RTS controls. Existing committed actions finish and automatic combat resumes from the hero's current position. Prior orders for that hero are cleared at entry.

## Authority and performance

Focus v1 is negotiated at room join. The peer identity, connection epoch, session generation, input sequence, selected hero, and legal input are checked by the host. A guest sends directional state at most once every 50 ms. After 425 ms without valid input, the host clears remote movement and attack intent. After two seconds, it ends that session. The normal 260 ms snapshot schedule carries authoritative positions, target locks, and acknowledged input sequence. Guest prediction affects presentation, with corrections applied from the latest accepted snapshot. Existing combat actions, cooldowns, damage, and lifecycle rules remain with the host.

In a four-seat simulation with 16 allied squads or detachments and 96 enemy records, the median of seven run averages was about 0.63 ms per update with Focus off and 0.55 ms with four touch Focus sessions. This is a CPU-only Training simulation. It does not measure transport or browser pacing. Before the OPT-03B integration, a Performance Lab pair used Chromium SwiftShader with 101 character figures and shadows off. Mean draw submissions per rendered frame were about 3,455 off and 3,453 on. The Focus camera changed the view and the software renderer delivered too few frames for a reliable FPS comparison.

## Skill animation feedback

Wide Slash loads the torso back over a planted lead foot and draws the sword back before sweeping through the impact. Whirlwind compresses the figure, pulls the sword inward, then accelerates into the spin. Both poses use the existing cast clock and settle by the original recovery boundary. The multiplayer host sends cast start and impact poses on the negotiated Focus channel. Ordinary snapshots fill in missed events and continue to carry combat results.

| Chromium with controlled 60 Hz frames | Input to request acceptance | Acceptance to actual cast start | Cast start to first visible pose | First visible pose to impact |
|---|---:|---:|---:|---:|
| Wide Slash | Same callback | 0 ms | 16.7 ms | 366.7 ms |
| Whirlwind | Same callback | 0 ms | 16.7 ms | 416.7 ms |
| Wide Slash queued behind a 340 ms basic commitment | Same callback | 350.0 ms | 16.7 ms | 366.7 ms |

The simulation still checks the original 370 ms and 420 ms windups. The impact is processed on the first simulation frame that reaches that threshold. The queue delay is the existing basic commitment rounded to a simulation frame. These measurements describe the controlled local renderer test.

## Verify and continue

Run `python3 verify.py` to rebuild and verify the regression suite, benchmark tests, and Batch 1 numerical comparison. With Chromium and `playwright-core` available, run `node --test tests/outline-recovery.browser.mjs` for WebGL and two-page browser tests. The two-page suite uses a local in-browser transport for repeatability.

The next acceptance pass is to open the experimental Multiplayer ZIP in two physical browsers on a WebRTC-capable network, join the same room, and replay host and guest Focus, target and cooldown agreement, DBNO and respawn, and same-peer reconnect. Then run the four-player Performance Lab scenarios and test the landscape controls on physical Android. A cloud attempt with the stock transport reached peer negotiation and failed to connect. Browser touch emulation and the local two-page transport cover functionality while these acceptance items remain open.
