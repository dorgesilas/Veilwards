# Veilwards

**Veilwards v4.49 — Responsive UI Foundations** adds a full-viewport battlefield, responsive roster and HUD layouts, and landscape orientation support for mobile. [Release record](docs/v4.49-release.md) · [Hero Focus control guide](docs/hero-focus-controls.md) · [Release index](docs/release-index.md)

## Build and verify

Use Python 3.10+ and Node 18+ with current patch releases. The build and automated tests use their standard libraries.

```sh
python3 build.py
python3 verify.py --test-name-pattern='party grace|Last Stand'
python3 verify.py
```

Find the standalone Solo HTML and the itch.io Multiplayer ZIP in `dist/`. Each verification command builds first. Full verification runs gameplay regression, including both seeded timing differentials, the benchmark tests, and the exact Batch 1 numerical comparison. Play Solo by opening its HTML in a browser with WebGL and access to the pinned Three.js CDN. To try Multiplayer locally, serve `dist/` over HTTP and open `index.html`. The transport also requires access to Trystero and working WebRTC signaling.

The editable gameplay files are in `src/`. Start with [AGENTS.md](AGENTS.md), the [source map](docs/architecture.md) and the [gameplay contract map](docs/contracts/README.md). The [fixture notes](tests/fixtures/README.md) identify the original engines used by the old-checkpoint and numerical comparison tests.

Use the [development workflow](docs/development.md) for risk tiers, targeted test discovery and completion reports. See the [v4.49 known limitations and approved deferrals](docs/v4.49-release.md#approved-deferrals) for open production acceptance items.

The [release and recovery guide](docs/release-and-recovery.md) covers current-version Recovery Kits, restoring the accepted candidate and the official release, and recovering the legacy workflow.
