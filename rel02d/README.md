# Veilwards REL-02D independent review

| Revision | Identity |
|---|---|
| Candidate on `dev/rel-02-frame-failure-containment` | `dd057f9c6e07f55aa4ecaaced542208a5ca8847e` |
| Runtime source tree | `d94dbe0642690a0503c0ed73aa7762cec333c21b` |
| REL-02C predecessor | `6811537d9f7790116a097a8b857375e18ef38fcb` |
| Accepted development baseline | `6d954627a201494a76abf6cb593e1f6776a1b571` |

## V10

The checksum-matched predecessor reproduced the reported result using the real 75% Damage button. A fault injected immediately after the existing incoming damage resolver changed HP from 185 to 46.25 and soldiers from four to zero. Chromium reported the thrown error, the recovery dialog stayed closed, and the next callback advanced simulation by 20 ms. The 50% predecessor control contained the equivalent fault.

The candidate installs the guard directly in the existing four-button registration loop. All four percentage controls enter the same local mutation boundary. In the corrected 75% case, HP and casualties match the predecessor. The fatal record retains the injected exception under `local-training-trainingDamage75`. Simulation stops, Clear All is blocked, and **Return to menu** permits a fresh Training session with a working animation callback. [Source diff](https://github.com/dorgesilas/Veilwards/compare/6811537d9f7790116a097a8b857375e18ef38fcb...dd057f9c6e07f55aa4ecaaced542208a5ca8847e) · [Predecessor reproduction](evidence/predecessor.tap) · [Candidate fault tests](evidence/focused.tap)

## Training registrations

- Gameplay changes use the existing boundaries. Percentage damage uses the guarded registration loop. Custom damage, lethal damage, Damage Tools reset, direct and self healing, max HP, cadence, start, heal, clear and reset controls use the shared wrapping pass. Enemy attacks, invincibility, and fast active cooldown changes are wrapped after recorder annotations. Per-upgrade buttons use their existing guarded registration. Battlefield placement enters through the guarded pointer handler.
- Faction and unit selectors, placement arming, panel collapse, and damage target selection are viewer-local. Recorder controls, log display and filters, and clearing diagnostic event history concern observation. Clearing the log preserves action IDs, effect budgets, and gameplay counters.

The focused browser table independently enumerates the four percentage controls, verifies their normal HP results, and injects a post-mutation exception into each. It also covers custom, lethal, and reset operations. An assertion compares the percentage IDs found in the rendered DOM against the set covered by regression cases. [Updated entry-point inventory](https://github.com/dorgesilas/Veilwards/blob/dd057f9c6e07f55aa4ecaaced542208a5ca8847e/docs/rel-02c-local-mutations.md#local-mutation-entry-point-inventory)

## Reviewer steps

1. Download the playables and run `sha256sum -c SHA256SUMS.txt`. Both embed the candidate commit and `dirty:false`. The Multiplayer ZIP passed archive integrity validation and contains `index.html`, `game3d.mjs`, and `p2p_transport.mjs` at its root.
2. Build clean predecessor and candidate checkouts with `python3 build.py`. From the candidate, run `REL02D_PREVIOUS_DIST=/path/to/predecessor/dist node --test tests/training-damage-containment.browser.mjs` for the 50% and 75% predecessor controls. Run the same test without the environment variable for all seven candidate cases.
3. Run `python3 verify.py` and `node --test --test-concurrency=1 tests/*.browser.mjs`. The browser tests use Chromium, `playwright-core`, Three.js 0.180.0, and Python `jsonschema`. Set `CHROMIUM_PATH` and `THREE_BUILD_DIR` as needed.
4. Apply the independent REL-02C evidence to the unchanged architecture. The correction is a Training registration change. V09 remains with REL-04.

[Clean Solo HTML](Veilwards-REL-02D-dd057f9c-Solo.html) · [Clean Multiplayer ZIP](Veilwards-REL-02D-dd057f9c-Multiplayer.zip) · [SHA-256](SHA256SUMS.txt)

## Complete regression results

- 1,028 gameplay and 31 benchmark tests passed, along with the Batch 1 numerical comparison. [Node verification](evidence/verify.tap)
- 63 Chromium cases passed on the clean candidate, covering the 56 existing cases and seven Training damage cases. [Full browser verification](evidence/browser.tap)
