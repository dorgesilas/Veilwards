# HF-INT-01 candidate verification

- Production baseline `bab08b94db525a21a4d377398269996dfce540c4`
- HF-04 implementation `b766974b12ab7e569770d6d1a4eff3024364ae88`
- HF-04 delivery `7465fca7a359984993e3b0ae14010e975800c053`
- Candidate `a0b658537cb9afa0cdb7517360f9ce0b3024cf74` on `dev/hf-int-01`
- Runtime tree `901290bb03a8a3fd30d5002a1e1417e275d2a293`
- Full tree `be24a2fa26dc469bf4874d61abef9f471ca662b9`

## Results

| Coverage | Result |
|---|---|
| Clean gameplay suite | 1,089 passed, including 61 added checks |
| Benchmark suite | 31 passed |
| Batch 1 numerical comparison | Passed |
| Exact-source Chromium suite | 137 passed, 0 skipped |
| Clean build, packaging and Recovery Kit | Passed. The playables share a byte-identical engine, embed the clean candidate commit and match the independently rebuilt Kit. The Kit source matches the candidate Git archive. |
| Focus gameplay | Tested PC input and mouse-chord release, touch tap, hold, cone and cancellation, target locking, committed movement, and skill pose and impact timings. |
| Mode boundaries | Trusted Solo and two-companion AI inputs entered, moved and exited Focus. The Training and Showcase browser tests exercised isolation. The applied refined sword retained its appearance and shared instanced mesh during Whirlwind. |
| Existing combat | Six Focus-off fixtures matched v4.47 stat for stat. Three more verified focused lifesteal and crystal healing, resurrection and respawn followed by disarmed re-entry, and an unlocked Whirlwind bonus impact. |
| Reliability | Browser coverage included stale and retired messages, slow-peer isolation, context restoration and host simulation continuity. The focused Solo WebGL loss probe cleared held movement, kept advancing simulation, and restored the renderer with Focus still active. |
| Local WebRTC | One desktop host and two landscape touch guests used separate Chromium processes on one machine, with Trystero core and a local topic broker and TCP TURN. The run used genuine browser PeerConnections, relay candidates and SCTP data channels. All three entered Focus. |
| Native touch gestures | The host observed stationary arming, moving disarm, target retention and neutral release. A separate two-seat native run observed authoritative stationary and moving basic attacks and owner commitment revisions. |
| Native interruption | Suppressing the guest Focus sends triggered host suspension. Restoring traffic resumed the session. Departure left the hero disarmed and suspended while host time advanced. The returning peer reclaimed its seat and negotiated a new epoch. |
| Landscape interaction | Trusted selection and Focus entry worked at 844×390 and 740×360. Entry, exit, joystick, Attack and Slash center hits were recorded. An earlier Focus-button collision with hero-card selection at 740×360 was corrected and retested. |

The native test fixture throttles drawing to keep software-rendered browser processes responsive and coordinates the starting battle positions. Its draft setup uses the live UI handlers. The Focus and attack gestures use browser pointer and touch input. The deterministic two-page browser suite uses a BroadcastChannel transport fixture. Public signaling and physical cross-device performance are separate.

## HF-NET-01 walking

The controlled fixture used 10 ms simulation steps, 260 ms snapshots, sustained movement and a direction change. Moderate delay used 80 ms one-way. The jitter case used snapshot delays from 40–180 ms with 80 ms input delay. Distances are in map tiles.

| Link | Samples | P95 position error | Peak position error | Reverse samples above .001 tile | Largest reverse step |
|---|---:|---:|---:|---:|---:|
| local | 196 | 0.055 | 0.065 | 0 | 0.0000 |
| moderate | 196 | 0.145 | 0.150 | 1 | 0.0011 |
| jitter | 196 | 0.095 | 0.147 | 0 | 0.0000 |

The native loopback run had 12 asynchronous position samples with a peak separation of 0.034 tiles. One small backward correction was reproducible in the controlled moderate-delay case. No large walking snap was reproduced. HF-NET-01 remains open for longer and physical observation.

## Performance comparison

Chromium 156.0.8078.79 with ANGLE SwiftShader. The matched combat scene used 4 Lone Heroes, 4 Warbands and 20 dummies, the same camera, shadows off and 40 sampled submissions per condition. The fixture scheduled Whirlwind in each condition. These are software-rendered measurements. The frame interval includes software and scheduling delay.

| Condition | Simulation ms | Scene prep ms | Three.js submit ms | Total render CPU ms | Canvas FX ms | Frame interval ms | Draws | Active meshes | Instances |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| v4.47 | 0.30 | 1.50 | 1.00 | 3.70 | 0.30 | 116.7 | 313 | 307 | 733 |
| v4.48-focus-off | 0.30 | 1.85 | 0.90 | 3.80 | 0.30 | 116.7 | 317 | 311 | 733 |
| v4.48-four-focus | 0.40 | 2.00 | 0.90 | 3.50 | 0.30 | 116.7 | 314 | 308 | 733 |

The controlled guest-only CPU probe measured median per-update time from 5,000 timed updates per condition. The results were 0.002 ms at v4.47, 0.003 ms with Focus off and 0.004 ms with one predicted guest hero. It used synthetic admitted guest state and measured presentation code without rendering or network latency.

## Review boundary

Continue with independent review of draft PR #15. Physical Android and touchscreen feel, sustained desktop and Android performance, thermals and OPT-05D, public Nostr and WebRTC, physical cross-device and four-player play, and inherited live reliability remain open. A02-UI-01, A02-UI-02, portrait and the general responsive HUD work, and appearance application discoverability carry forward. The candidate has no official release authorization.
