# Veilwards

**Veilwards v4.47 — Visual Foundations Integration** integrates the accepted REL-04-M production baseline and the owner-accepted VIS-04C appearance system. Enter **Visual Showcase** from the main menu to preview and edit appearances, manage presets, and apply a selected preset to gameplay. [Visual integration guide](docs/vis-int-01.md) · [Release index](docs/release-index.md) · [Current state and handoff](docs/current-state.md)

On this candidate branch, **v4.48 RC** integrates the accepted Hero Focus controls and animations. [Control guide](docs/hero-focus-controls.md) · [Integration and acceptance](docs/hf-int-01.md)

## Build and verify

Use Python 3.10+ and Node 18+ with current patch releases. The build and automated tests use their standard libraries.

```sh
python3 build.py
python3 verify.py --test-name-pattern='party grace|Last Stand'
python3 verify.py
```

Find the standalone Solo HTML and the itch.io Multiplayer ZIP in `dist/`. Each verification command builds first. Full verification runs the current regression suite, including both seeded timing differentials, and the Batch 1 numerical comparison. Play Solo by opening its HTML in a browser with WebGL and access to the pinned Three.js CDN. To try Multiplayer locally, serve `dist/` over HTTP and open `index.html`. The transport also requires access to Trystero and working WebRTC signaling.

The editable gameplay files are in `src/`. Start with the [source map](docs/architecture.md), [Performance Lab guide](docs/benchmarking.md) and [gameplay decisions](docs/contracts/README.md). The [fixture notes](tests/fixtures/README.md) identify the original engines used by the old-checkpoint and numerical comparison tests.

For routine delivery, commit the change and report the relevant test results. Add browser, timing, persistence, or synchronization checks for affected systems. Physical Android, live WebRTC synchronization, and live multiplayer reconnect acceptance are deferred for v4.47. See the [release limitations](docs/v4.47-release.md#deferred-obligations). The live reconnect flow covers same-tab, same-peer re-entry. The current checkpoint and host authority boundaries are in the source map.

The [release and recovery guide](docs/release-and-recovery.md) covers current-version Recovery Kits, restoring the accepted candidate and the official release, and recovering the legacy workflow.
