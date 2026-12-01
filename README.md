# Veilwards

**Veilwards v4.48 — Hero Focus Integration** adds Hero Focus controls and adopts the VIS-04C equipment and standards as production defaults. RES-01 improves resurrection handoffs and adds direct battlefield Assist. [Hero Focus control guide](docs/hero-focus-controls.md) · [Release index](docs/release-index.md) · [Current state and handoff](docs/current-state.md)

## Build and verify

Use Python 3.10+ and Node 18+ with current patch releases. The build and automated tests use their standard libraries.

```sh
python3 build.py
python3 verify.py --test-name-pattern='party grace|Last Stand'
python3 verify.py
```

Find the standalone Solo HTML and the itch.io Multiplayer ZIP in `dist/`. Each verification command builds first. Full verification runs the current regression suite, including both seeded timing differentials, and the Batch 1 numerical comparison. Play Solo by opening its HTML in a browser with WebGL and access to the pinned Three.js CDN. To try Multiplayer locally, serve `dist/` over HTTP and open `index.html`. The transport also requires access to Trystero and working WebRTC signaling.

The editable gameplay files are in `src/`. Start with the [source map](docs/architecture.md), [Performance Lab guide](docs/benchmarking.md) and [gameplay decisions](docs/contracts/README.md). The [fixture notes](tests/fixtures/README.md) identify the original engines used by the old-checkpoint and numerical comparison tests.

For routine delivery, commit the change and report the relevant test results. Add browser, timing, persistence, or synchronization checks for affected systems. See the [v4.48 known issues and open acceptance](docs/v4.48-release.md#known-issues-and-open-acceptance). The live reconnect flow covers same-tab, same-peer re-entry. The current checkpoint and host authority boundaries are in the source map.

The [release and recovery guide](docs/release-and-recovery.md) covers current-version Recovery Kits, restoring the accepted candidate and the official release, and recovering the legacy workflow.
