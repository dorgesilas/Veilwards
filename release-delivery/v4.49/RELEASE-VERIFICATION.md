# Veilwards v4.49 production verification

## Repository identities

| Identity | Git object |
| --- | --- |
| Previous production source | `36f7f2e9062f41003ecd1d1a1b4fcd1929df2605` |
| Accepted RC6 source | `ca6bf8dcbcfe8a4d5822ed14b17ba43ac2ad6d5f` |
| Reconciled PR #16 head | `bcb02afc41142614c38091d18d7217962773dd49` |
| Merge commit, release source and production branch head | `1a921831b31d97bab57a8a6459e53b3774729487` |
| Official runtime tree | `72e352cbc9f214195e45dc382571d07774e8779e` |
| Official full source tree | `2a583ec6e3285426a530a283f4493f0ec7115161` |
| Annotated v4.49 tag object | `df39d08364ca89827c53314b901f6c0edcf31d6b` |

PR #16 advanced by fast-forward from RC3 through the C03, C04 and C05 source commits. GitHub created a two-parent merge with v4.48 as the first parent and the reconciled head as the second. The merge has the same full tree as the reconciled head. The RC6 delivery commit remains on its own branch.

## Final verification

| Check | Result |
| --- | --- |
| Complete gameplay regression | 1,111 passed |
| Complete benchmark regression | 31 passed |
| Batch 1 | Exact numerical fixture match |
| Selected browser contracts | 16 passed, 0 failed, 0 skipped |
| Targeted responsive and orientation | 23 passed, 0 failed, 0 skipped |
| First deliberate Focus Exit | 6/6, each with one Exit activation, neutral joystick intent and a working RTS Follow command |
| Packaged Solo and Multiplayer | Both opened and passed portrait overlay smoke checks using Chromium emulation |
| Recovery Kit | Internal checksums passed and all five distribution files rebuilt byte-for-byte |

The final browser run targeted the affected release contracts. It included fresh gameplay VIS-04C defaults with an empty appearance selection, desktop and compact mobile cards, Lone Hero slot sizing, Performance Lab, camera and targeting, and orientation recovery with Solo and Guest simulation behavior. The broad historical screenshot and render-timing captures remain inherited evidence. The release test selections and the independent RC6 count have different scopes. The complete gameplay and benchmark counts are unchanged. The final first-tap trace logged 0 compatibility clicks on Exit in six trials.

Pre-merge numerical, package and smoke checks passed. The first pre-merge browser selection passed six cases and failed one compact formation assertion after a viewport resize. The same missed formation tap occurred when replayed against the immutable RC6 Solo build. The official preparation build passed its isolated rerun. The release replays and original failures are included. The rerun used the same prepared build.

## Differences from RC6 and exact provenance

The official runtime template updates only the page title and HUD version label. The generated engine changes only its embedded revision identity. A byte comparison against the delivered RC6 Solo HTML and each Multiplayer ZIP member passed after normalizing those exact substitutions. The original transport file is byte-identical. The official build identifier changes the artifact filenames, and the fixtures follow those names. The remaining edits are release documentation and changelog entries.

```text
M	CHANGELOG.md
M	README.md
M	build.py
M	docs/release-and-recovery.md
M	docs/release-index.md
A	docs/v4.49-release.md
M	src/index.template.html
M	tests/outline-recovery.browser.mjs
M	tests/silhouette-fixture.mjs
M	tests/terrain-batching.browser.mjs
```

The kit was built from the clean merged revision with the production packaging pipeline. Its manifest, embedded source identity, ZIP members and reconstruction were independently checked within the release workflow. Both playables contain identical engine bytes.

The tracked acceptance record lists all eight physical passes, both N/A results and all six owner-approved deferrals. The release checks used browser emulation and local fixtures for applicable controlled cases. Physical portrait and recovery/Guest Room HUD acceptance, multiplayer connectivity and capacity, HF-NET-01, RES-01 and sustained performance and thermals remain open. [Acceptance record](https://github.com/dorgesilas/Veilwards/blob/v4.49/docs/v4.49-release.md) · [Integration PR](https://github.com/dorgesilas/Veilwards/pull/16)
