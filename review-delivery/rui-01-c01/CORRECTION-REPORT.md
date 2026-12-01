# Veilwards v4.49 RC2 Performance Lab correction

RUI-01-C01 fixes the two Performance Lab blockers reported in V01. RC2 is ready for focused independent verification and owner acceptance.

## Source identities

| Record | Identity |
| --- | --- |
| Official v4.48 | 36f7f2e9062f41003ecd1d1a1b4fcd1929df2605 |
| Independently reviewed RC1 | cda0b0ba5421a18370a653b09f3548d89ccadde6 |
| RC2 source | 01c3d62a20b8048c186d6684f01e4aa0e9918a8a |
| RC2 runtime tree | 60898a7aed2ee75fbba6b737e793e6a748af4ed7 |
| RC2 full Git tree | af4c57b3182cadf6e989d5d1175e95006d62df92 |

RC2 advances the existing responsive branch. PR #16 remains draft. The RC1 delivery remains available at its pinned revision. [Draft PR #16](https://github.com/dorgesilas/Veilwards/pull/16) · [RC1 delivery](https://github.com/dorgesilas/Veilwards/tree/ee079b17ae74e35bf547f5d5b875009a2ffe5693/review-delivery/rui-01-i01)

## Corrections and reproduction

| Case | RC1 using the supplied probe | RC2 using trusted browser input |
| --- | --- | --- |
| 740 × 360 Training | The Lab took the Lone Hero header tap. Selection stayed on the previous unit. | The Lone Hero and Champion headers each selected their own unit. Five deployments remained and the Lab stayed idle. |
| 844 × 390 Training | Benchmark Start received the Lone Hero header tap. The Lab entered warmup and replaced five deployments with four. | The selection header received the same tap. Five deployments remained and warmup began only on a deliberate Start tap. |
| Fullscreen | The Lab stayed outside the fullscreen root. The stage took the attempted summary tap. | The Lab was inside the fullscreen root in standalone and two-level iframe tests. Training and Showcase received trusted Start, Stop, collapse and reopen input. Both the game exit control and an external Fullscreen API exit preserved access. |

The Lab is a single scrollable panel in the existing HUD middle row. The row bounds its height above the roster. The Training tools and recorder occupy adjacent space. The Showcase places the panel in its preview area. Benchmark setup, capture and cleanup still use the existing paths.

The correction was checked with the Training tools expanded and collapsed at both compact landscape sizes. Trusted recorder controls responded in both states. Warband selection emitted zero skill commands, the Warband ability emitted one intended skill command, and Regiment taps focused Alpha and Bravo independently. A touch swipe scrolled the long roster. The fullscreen run covered Lab launch before and during fullscreen and cleanup on exit from Training and Showcase.

## Verification

| Check | Result |
| --- | --- |
| Gameplay suite | 1,107 passed |
| Benchmark suite | 31 passed |
| Batch 1 numerical comparison | Passed |
| Responsive browser suite | 15 passed, 1 skipped. The optional ultrawide timing rerun was outside this correction. |
| Focused Lab rerun | 4 passed. These four cases are also in the responsive suite. |
| Supplied fullscreen probe with live animation frames | 1 passed |
| Benchmark schema and render resolution | 4 passed |
| Resource lifecycle, Showcase and ordinary-game access | 9 passed |
| RES-01 marker and diagnostics | 3 passed, 1 skipped. The optional native TCP TURN case was outside this correction. |
| Recovery Kit | All seven inner checksums passed. Clean archive verification repeated 1,107 gameplay and 31 benchmark passes and Batch 1. All five distribution files rebuilt identically. |

The evidence ZIP contains the locally reproduced RC1 failures, the supplied probe sources, targeted RC2 TAP logs and matched native-size before-and-after PNGs. The source commit in the extracted Recovery Kit rebuilt both playables and all five distribution files byte-for-byte. The Solo inline engine matched the Multiplayer module. The delivery checksums cover the playables, Recovery Kit and verification evidence.

## Changed files

- `build.py`
- `src/engine/07d_benchmark_scenarios.part`
- `src/index.template.html`
- `src/styles.css`
- `tests/outline-recovery.browser.mjs`
- `tests/responsive-ui.browser.mjs`
- `tests/silhouette-fixture.mjs`
- `tests/terrain-batching.browser.mjs`

## Follow-up acceptance

Run the two V01 Lab probes against the pinned RC2 artifacts and confirm physical touch and fullscreen behavior. Keep the three inherited rendering assertions and the inherited AI intermission readiness issue on their separate tracks. The intermittent RES-01 resurrection failure, HF-NET-01, public signaling, physical multiplayer, hosted itch.io, sustained hardware performance and thermals remain open.
