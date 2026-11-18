# Independent Corrective Audit II — evidence handoff

This evidence-only branch preserves the audit report recovered by the user for candidate cf2-batch2f-corrective-02, commit a362443c269e31483cda7c11c9292fdfd4e4152d.

- [Recovered user-supplied report](AUDIT_II_USER_SUPPLIED.md)
- [Reconstruction provenance, initial layout, exact updates and commands](REPRODUCTION_PROVENANCE.md)
- [Runnable reconstructed fixture](chronology-reconstructed.cjs)
- [Chronological assertions](chronology-contract.cjs)
- [Complete initial/final army state for all runs](parent-chronology.json)
- [Observed outcomes](parent-chronology.log)
- [Four failing chronological assertions on exact parent](parent-chronology.tap)
- [SHA256 checksums](SHA256SUMS.txt)

The original chronology.cjs and original TAP were unavailable. The user expressly authorized reconstruction from the recovered report. The reconstructed fixture reproduces its distant-lock and update-subdivision outcomes; it is not labeled as the original independent script. Relative links within the recovered report still identify unavailable original artifacts. No gameplay code is included or modified on this branch; this does not constitute another independent audit or promotion.
