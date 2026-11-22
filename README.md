# Veilwards

The official release is **v4.46**. This **OPT-02C development experiment** starts from the accepted OPT-02/02B diagnostic merge `767936afb0d2e51cb5409aa10db78d60b84c25c4`. In this development candidate, selective figure-sphere receiver suppression is enabled during normal local rendering and can be reversed independently on each client with the **Sphere fast / Sphere full** HUD control. Benchmark A/S runs override the local policy and remain comparable. Neither the official release nor multiplayer protocol changes. [Official release](https://github.com/dorgesilas/Veilwards/tree/v4.46) · [OPT-02C acceptance guide](docs/opt-02c-production-receivers.md)

Open the [benchmark guide](docs/benchmarking.md) for capture presets and the JSON schema, and the [OPT-02 matrix](docs/opt-02-shadow-matrix.md) for the isolated rendering cases. Use the [OPT-02B instructions](docs/opt-02b-receiver-test.md) for isolated performance experiments and the [OPT-02C guide](docs/opt-02c-production-receivers.md) for normal-battle rollout acceptance.

## Build and verify

Use Python 3.10+ and Node 18+ with current patch releases. The build and automated tests use their standard libraries.

```sh
python3 build.py
python3 verify.py --test-name-pattern='party grace|Last Stand'
python3 verify.py
```

Find the standalone Solo HTML and the itch.io Multiplayer ZIP in `dist/`. Each verification command builds first. Full verification runs the current regression suite, including both seeded timing differentials, and the Batch 1 numerical comparison. Play Solo by opening its HTML in a browser with WebGL and access to the pinned Three.js CDN. To try Multiplayer locally, serve `dist/` over HTTP and open `index.html`. The transport also requires access to Trystero and working WebRTC signaling.

The editable gameplay files are in `src/`. Start with the [source map](docs/architecture.md) and [gameplay decisions](docs/contracts/README.md). The [fixture notes](tests/fixtures/README.md) identify the original engines used by the old-checkpoint and numerical comparison tests.

For routine delivery, commit the change and report the relevant test results. Add browser, timing, persistence, or synchronization checks for affected systems. Physical Android, live WebRTC synchronization, and live multiplayer reconnect acceptance remain outstanding. The live reconnect flow covers same-tab, same-peer re-entry. The current checkpoint and host authority boundaries are in the source map.

The [release and recovery guide](docs/release-and-recovery.md) covers current-version Recovery Kits, restoring the accepted candidate and the official release, and recovering the legacy workflow.
