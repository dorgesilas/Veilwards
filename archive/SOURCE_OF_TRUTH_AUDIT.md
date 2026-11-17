The current distributed builds match their recorded source. **I found documentation drift and gaps in the build/packaging safeguards, but no evidence that either published build was produced from mixed or stale source.**

This audit was read-only. No files were changed, no builds were regenerated, and no test, verifier, or packaging script was executed.

## 1. Current source-of-truth inventory

| Role | Authoritative archive | Drive folder | Current manifest |
|---|---|---|---|
| Latest approved release: **v4.45.1** | [Veilwards_v4451_Complete_Recovery_Kit.zip](https://drive.google.com/file/d/1UE4jpz4vlVJElL2tq8DVv2E6Rk-deg6Y/view) | [v4.45.1 folder](https://drive.google.com/drive/folders/1X4V5PZVh1XAILdITWPqAfKCjIk-yQ8fX) | `RELEASE_MANIFEST_v4451.json` |
| Development candidate: **Combat Foundations Batch 1** | [Veilwards_Combat_Foundations_Batch1_Complete_Recovery_Kit.zip](https://drive.google.com/file/d/1AzmcBzUQZRnk1EGOnpAQPD_LtN9uZfYR/view) | [Batch 1 candidate folder](https://drive.google.com/drive/folders/1rrqFRyu89iHIac1h7Vhq1fWtyCLJ3At8) | `RELEASE_MANIFEST_BATCH1.json` |

Batch 1 remains an **unnumbered development candidate**, not an approved public release or v4.46.

I read back and hashed both Recovery Kits and all four separate Solo/Multiplayer artifacts from Drive. All six matched their recorded checksums. Their identity was established from contents and hashes, not folder names.

**Recovery Kit SHA-256 values:**

```text
v4.45.1 — 58,676,263 bytes
49c7374dba0cdbbe904313ed45653aca4bff694358fbd91b62c8cacecb15b8d3

Batch 1 — 69,141,692 bytes
37b79841d1eebf67cf69b3636a1c7800babcafc09626b1ae0bd022bdef87d5dc
```

**Manifest SHA-256 values:**

```text
RELEASE_MANIFEST_v4451.json
8180c0644ea19f2e001b0d821f17f0959422ae394f54173a9b836f7a82b1f4fa

RELEASE_MANIFEST_BATCH1.json
3ec78e26ffca2456e6504c54b76c4564585b60f7e34ad85bb1638aef65062c44
```

**Separate build SHA-256 values:**

| Build | SHA-256 |
|---|---|
| v4.45.1 Solo | `5d0d300e3d0ba71c135486cae82fb9682bb32893fb221d179b9017196586becc` |
| v4.45.1 Multiplayer ZIP | `8a8d6fd9ba5d9edf425441af2124f8bd9ffbb94916a830f4cac1068a26de8b96` |
| Batch 1 Solo | `012d08d51b282a30af001379c53e298d029607a167f09f5a0a3bb39f6d321429` |
| Batch 1 Multiplayer ZIP | `c5be6afdc3cd755e431d8ed05a33ec539fce2df1b055a1c10016519eeb490a2c` |

Both versions use these ten ordered engine inputs:

```text
src/engine/01_scene_assets_and_unit_meshes.part
src/engine/02_terrain_state_draft_and_shop.part
src/engine/03_pathfinding_ai_and_combat.part
src/engine/03a_combat_effects_and_upgrade_registry.part
src/engine/04_world_camera_and_rendering.part
src/engine/05_ui_input_and_screen_flow.part
src/engine/06_multiplayer_transport_and_sync.part
src/engine/07_run_controller_and_encounters.part
src/engine/07b_training_ground.part
src/engine/08_game_loop_and_boot.part
```

Additional inputs are `src/index.template.html`, `src/styles.css`, `src/p2p_transport.mjs`, and `build.py`.

In-memory comparisons confirmed:

- The ten source parts exactly concatenate to each packaged `game3d.mjs`.
- Template/CSS match the corresponding distributed HTML.
- Solo embeds the matching engine and HTML.
- Each Multiplayer ZIP contains the correct three root files, matching its unpacked distribution.
- Separate downloadable builds match the copies inside their Recovery Kit.
- All **180 official** and **207 candidate** manifest-recorded files match their checksums.

The source-input differences between versions are exactly the five Batch 1 gameplay parts—02, 03, 03a, 05 and 07b—plus the 08 candidate label, HTML template, and build metadata.

| Source version | Archived regression evidence | Archived browser evidence |
|---|---|---|
| v4.45.1 | `docs/REGRESSION_v4451.tap`: **403 passed**, zero failures/skips/cancellations | Four cases; zero uncaught page errors |
| Batch 1 | `docs/REGRESSION_BATCH1.tap`: **447 passed**, zero failures/skips/cancellations | Four cases; zero uncaught page errors |

These records were inspected and hash-checked, **not rerun during this checkpoint**.

## 2. Confirmed documentation inconsistencies

| Location | Confirmed issue | Classification |
|---|---|---|
| `docs/CURRENT_STATE.md` in both kits | Opens with **“Current release: v4.41”**, directs readers to v4.41 instructions, and reports 226 tests | Incorrect current navigation |
| Generic `docs/ARCHITECTURE.md` in both kits | Also opens with v4.41 as current; its older architectural sections describe nine build sections | Stale canonical-looking document |
| `docs/SOURCE_MAP.md` in both kits | Opens with v4.41 as current and contains “read this first” instructions describing nine source slices | Stale navigation/source map |
| Current `START_HERE_v4451.md:17` and `START_HERE_BATCH1.md:23` | Say Solo embeds “game/CSS/transport” | Incorrect current packaging description |
| Current architecture navigation | Accurate newer architecture documents are supplements alongside the older generic document | Authority remains distributed |

The Solo packaging correction should read:

> Solo embeds the engine and CSS. Multiplayer transport is disabled and its module is not embedded. The pinned Three.js CDN remains an external dependency.

I confirmed that neither Solo HTML contains the transport module’s bytes.

Several older references are **properly historical**, rather than errors requiring rewriting:

- Versioned older `START_HERE`, `AI_HANDOFF`, changelog and test-result files describe their named versions.
- README and recovery instructions correctly prepend the current entry point and label the remainder historical.
- Older root release manifests are historical records, although their placement beside the active manifest invites confusion.
- Protocol **438**, wire version **10**, and app ID **v438** are deliberate compatibility identifiers—not obsolete application-version labels.

The current v4.45.1 and Batch 1 entry points, handoffs, changelogs and test counts otherwise agree with their respective archives.

## 3. Build-provenance risks

| Concern | Existing protection | Remaining gap |
|---|---|---|
| Changed or mixed source | Frozen-manifest hashes, protected-source comparisons and regression checks catch many mistakes | Regenerating a manifest records whatever inputs are present; hashes alone do not establish the intended source identity |
| Stale generated distributions | Both verifiers compare distributions against a disposable source rebuild | The builder and packager do not independently require successful verification |
| Incorrect version identifiers | Several labels and preservation boundaries are checked | Metadata consistency is incomplete; candidate-label normalization can accept baseline labels |
| Missing source | File reads, manifest checks and the ten-part count detect missing inputs | There is no explicit ordered filename allowlist |
| Unexpected source/files | An eleventh `.part` fails the count check | Other unexpected files are not rejected by a complete inventory check |
| Historical material | The builder reads only the immediate `src/engine/*.part` directory | The packager recursively includes unrelated or stale files elsewhere in the working tree |
| Test-evidence provenance | Test files and stored logs are hashed; verifiers rerun regressions | Stored TAP/browser evidence does not explicitly identify the exact source/build hashes it tested |

Three concrete weaknesses deserve attention:

**Packaging is not gated.** Both `tools/package_release.py` scripts recursively package files without invoking verification or requiring a verified-input receipt. A manually skipped verification step can therefore produce a successful archive.

**Candidate labels are not positively required by the preservation expressions.** Batch 1 `tools/verify.py:36–37` replaces candidate labels with baseline labels before comparison. On in-memory copies, the original baseline strings also satisfy those expressions because replacement simply does nothing when candidate text is absent. The present candidate is correctly labeled, but this check should explicitly require the candidate markers.

**Integrity checks rely heavily on Python `assert`.** Running with optimization enabled can disable these checks. Normal documented execution is unaffected, but the guard should fail explicitly under `-O`/`PYTHONOPTIMIZE`, or use exceptions for integrity failures.

The manifests also omit some carried root files from their checksum maps: older release manifests and the two v4.31 prototype HTML files. The active manifest cannot checksum itself, which is expected; historical exclusions should nevertheless be explicitly classified.

## 4. Existing protections that already work

These should be retained rather than replaced:

- Explicit current-manifest selection by each verifier.
- Per-file size and SHA-256 verification.
- Exact source-to-distribution rebuild comparison.
- Exact three-file Multiplayer ZIP membership and byte parity.
- Syntax checks and live regression execution during normal verification.
- Exact retained-test inventory and approved adaptation accounting.
- Pinned rollback archive hashes.
- Protected control, movement, HP, networking and historical-document comparisons.
- Deterministic ZIP timestamps.
- Nonrecursive engine-source discovery, which prevents nested rollback archives from automatically entering the game build.

**No current source/build mismatch was found.** The weaknesses concern future error detection and navigation, not evidence that the delivered candidate is corrupted.

## 5. Minimal corrective actions and authoritative layout

For a future approved maintenance checkpoint:

1. Establish one project-level current-state/index layer.
2. Consolidate current architecture and handoff guidance.
3. Move historical documentation into explicitly archived locations in future working trees.
4. Add exact input/inventory and identity checks.
5. Make packaging depend on successful verification.
6. Stop recursively embedding previous Recovery Kits in future releases.

A lightweight layout would be:

```text
CURRENT_STATE.md
RELEASE_INDEX.json
README.md                     # short pointer to CURRENT_STATE.md

docs/
  ARCHITECTURE.md              # authoritative current architecture
  AI_HANDOFF.md                # current status, permissions and next steps
  archive/
    v4.41/
    v4.45.1/
    combat-foundations-batch1/

src/
build.py
tools/
dist/
verification/
```

`CURRENT_STATE.md` should explicitly contain:

- Latest approved release: **v4.45.1**.
- Active development candidate: **Combat Foundations Batch 1**.
- Whether this checkout contains release or candidate source.
- Exact archive, manifest and source identities.
- Drive file IDs/folders and full checksums.
- Relevant test/evidence paths.
- Current authorization: **Batch 1 complete; manual review pending; no Batch 2 authorization**.

`RELEASE_INDEX.json` should supply the same machine-readable identities. Tools should use explicit identities, not “newest folder,” filename sorting, or the presence of an older manifest.

Historical documents must remain intact. Existing verifiers deliberately preserve their bytes, so future relocation needs a verified old-path-to-archive-path mapping—not removal of history checks.

## 6. Recommended verifier improvements

The smallest useful additions are:

- **Exact ordered source allowlist:** identify missing and unexpected filenames before writing outputs.
- **Whole input identity:** calculate a content identity over all declared source and build inputs, anchored to the selected release/candidate index entry.
- **Metadata validation:** require role, baseline, artifact names and visible version labels to agree. Preserve protocol identifiers independently.
- **Inventory closure:** reject unclassified extra source or distribution files; explicitly allow archived documentation.
- **Packaging gate:** package only the verified input/artifact set.
- **Evidence binding:** record source identity, test-file hash and tested artifact hashes in TAP/browser evidence.
- **Explicit failures:** prevent optimization from silently disabling integrity guards.
- **Clear diagnostics:** report the expected identity, observed identity and offending path.

Keep the existing hash, rebuild, ZIP-parity and regression checks. They already provide the strongest protections against stale distributions.

An external index is necessary because a completely consistent **older kit can correctly pass its own verifier**. Its verifier cannot know that the project now intends a newer source version.

## 7. Recovery Kit structure

The Batch 1 archive contains **11 Recovery Kits across ten nested archive levels**, reaching v4.37. That older kit also contains unpacked historical rollback trees.

The embedded v4.45.1 archive occupies **58,655,394 compressed bytes—84.83% of the Batch 1 ZIP**. Each subsequent kit carries forward the earlier archive plus another current source/documentation/artifact set.

For future releases, retain complete recovery through:

- One self-contained Recovery Kit for the current source version.
- Independently retained immutable historical archives.
- A release index containing each archive’s location, size and checksum.
- Optional separately maintained offline rollback collections, without recursive embedding.

Current-version recovery should not require downloading every predecessor. Historical rollback should retrieve and verify the exact independently stored archive.

Do not delete or rewrite the existing kits. The proposed structure applies to future packaging only.

## 8. Scope of future changes

| Change | Game-code impact | Required checkpoint |
|---|---|---|
| Current-state/index documents, navigation corrections and accurate packaging descriptions | None | Documentation/link/identity review |
| Historical-document separation | None to gameplay | Preservation and reference checks; verifier mapping update |
| Input allowlists, identity validation, packaging gate and evidence binding | No engine change required | Separate build-integrity implementation and regression checkpoint |
| Future nonrecursive Recovery Kit packaging | None required | Recovery/extraction validation and artifact parity |
| Engine, combat, movement or networking changes | Outside this audit | Separate authorization |

The tooling checkpoint should test missing parts, same-count wrong filenames, extra historical files, stale distributions, incorrect candidate labels, contradictory metadata, stale evidence, and optimized Python execution. It should preserve the existing regression suite and confirm unchanged game artifacts.

Physical Android, live WebRTC—including the inherited F3 gap—and mixed-version behavior remain outside this audit. External Three.js/Trystero dependencies also remain separate from packaged-file integrity.

**No corrective changes were applied. Both existing builds and Recovery Kits remain unchanged.**
