# Veilwards

The official release is **v4.46**. This checkout develops Combat Foundations III for the combined **v4.47** candidate from the CF2-BUG-01 source commit `0236240821a83883509f600efb7da4fa4209a477`. [Official release](https://github.com/dorgesilas/Veilwards/tree/v4.46) · [Starting baseline](https://github.com/dorgesilas/Veilwards/commit/0236240821a83883509f600efb7da4fa4209a477)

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
