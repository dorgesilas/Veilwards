# M1.1 parent-checksum compatibility correction

Authorized by the Veilwards owner on November 13, 2026 (Asia/Bangkok). This is a compatibility correction to the adopted M1.1 foundation, not a new maintenance generation, release promotion or gameplay change.

## Precise changes

- tools/registration.py: retain archive_digest separately from each member_digest; returned sha256/object_name now identify the actual ZIP bytes. All existing parent archive content, CRC, inventory, source, artifact, evidence and receipt checks remain.
- tools/registration.py: legacy_recipe() pins the exact four historical profile manifests to the full archived four-file recipe. Unknown/new profiles must use the current recipe ID. Historical IDs are never rewritten or reinterpreted.
- tools/registration.py: archived parent recipe must exactly match the current four recipe files or the preserved recipe bound to that exact historical parent profile. It does not accept arbitrary old or mismatched tools.
- tools/m1_core.py: render historical profiles by executing the original verified renderer from the preserved recipe bundle. New candidates use the corrected current recipe. Every artifact still has to match its registered hash and exact ZIP parity.
- tools/test_parent_checksum.py: twelve disposable tests covering correct archive hash/object name, successful child registration and gated build/verify/package, historical artifact reproduction, modified ZIP rejection after start, tampered source rejection, altered old/current recipe rejection, clean extraction/successor start and missing-receipt rejection.

- tools/test_m11.py: adoption-edit fixture now always changes the value, including when the copied registry is already adopted; its original rejection assertion remains. This corrects a pre-existing no-op fixture, not the production registry validator.

## Identities

Historical M1.1 recipe: 35600c1f3232dc43945a2c6a2dd2519e77dd606260006f06ed13ba29cfc27e65
Corrected current recipe: 6c1d01eb591ebd0a1c4279fc86097f619985951fcffde4f75f5fd86d208651ff

The original four recipe files are retained byte-identical under compat/recipes/35600c1f3232dc43945a2c6a2dd2519e77dd606260006f06ed13ba29cfc27e65/. compat/recipe_compatibility.json pins their individual hashes and each historical manifest hash. The original M1_MANIFEST.json is retained byte-identical under compat/original/. The correction is applied only in a new workspace; its current seal adds these records and the explicit tooling changes. RELEASE_INDEX.json, registry/profiles, registry/events, registration history, all registered source IDs/checksums, source/tests and original game artifacts remain byte-identical. The registry stays revision 3 with M1.1 adopted, official v4451 and active cf-batch1.

Historical verification receipts from the earlier toolchain remain recoverable in the untouched original archive. Receipts generated in this corrected workspace bind its new toolchain seal and exact unchanged historical source/artifacts; earlier receipts are not edited or claimed current. Fresh full verification is required before packaging. No integrity gates or tests are bypassed.

## Verification and use

The initial nine disposable regressions passed; the final suite also explicitly rejects an incorrect recorded parent checksum, an unknown re-sealed archive recipe and a new profile claiming the preserved recipe. Full inherited maintenance-suite and game verification results are supplied alongside the recorder candidate. Run the correction-specific suite with:

    VEILWARDS_CORRECTED_TOOLKIT=/absolute/toolkit VEILWARDS_PARENT_RECOVERY=/absolute/Veilwards_training-damage-tools-02_Complete_Recovery.zip python tools/test_parent_checksum.py

Run the existing maintenance suite with its original Batch1 archive argument. These fixtures remain disposable and never change the active game pointer. To create the recorder, use the existing start/prepare/register CLI with training-damage-tools-02 as parent and its genuine SHA-256 633ee7f5543402daa9f8ebe0c46cc14de1177bf8fc524edaeb0e43cc800cb0c0. Earlier unregistered drafts containing the incorrect legacy archive hash must not be registered.

## Limits

This explicit compatibility map covers only the four pre-correction profiles and one preserved original recipe. It is not a general recipe migration framework or an allow-any-hash fallback. A future tool change needs its own authorization and compatibility checkpoint. Original historical records, including any previously incorrect metadata, remain immutable historical evidence rather than being silently corrected in place.
