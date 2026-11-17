# Combat Foundations II — Batch 2F independent audit

**Recommendation: BLOCKED.** Three reproduced Major integration defects prevent promotion of `cf2-batch2e-02` to v4.47. No gameplay, historical source, root toolkit, registry, development branch, main or official tag was changed by this audit.

- [Audit findings, verification and limits](AUDIT.md)
- [CF2-01–59 and CF2-06.1 traceability matrix](TRACEABILITY.md) · [CSV](TRACEABILITY.csv)
- [Individual review of all 64 inherited callback adaptations](REGRESSION_ADAPTATIONS.md)
- [Controlled promotion and rollback plan](PROMOTION_PLAN.md)
- [Manual acceptance checklist](MANUAL_ACCEPTANCE.md)
- [User-supplied reconstructed design register](DESIGN_REFERENCE.md)
- [Reproduction results](evidence/probes.json) · [four failing contract assertions](evidence/contract-regressions.tap)

Audit target: commit `b3383ad54f7d0547f727a257b4f8b96d74ea9c4a`; source `02e5043a9bc8c072f39fbe1f5e07d7f8e4ad06fc61506481694b4924d8d06aed`. Audit date: 2026-11-17, Asia/Bangkok. The uploaded reconstructed register is the design reference; original conversation wording was not independently recovered.

Run `node contract-regressions.cjs /absolute/path/to/clean-export` from this audit package. It executes real candidate and parent functions through the existing simulated-browser harness, then asserts the missing contracts. Expected baseline result: **four failures representing three defects**. This is additional audit coverage, not a replacement for the unchanged mandatory suite. `probes.cjs` also compares the 64 callback bodies, recruitment arithmetic and network payload sizes. Its assertions about reproduced observations are not claimed as passing design contracts.

Existing Batch 2E build/recovery artifacts remain at [delivery/cf2-batch2e-02](https://github.com/dorgesilas/Veilwards/tree/delivery/cf2-batch2e-02); this package does not duplicate them. New audit evidence only is delivered. SHA256SUMS.txt covers the package files.

For browser replay, install/use Playwright and `/usr/bin/chromium`; fetch the pinned Three.js `three.module.js` and `three.core.js` from `https://cdn.jsdelivr.net/npm/three@0.180.0/build/` with certificate verification into this package directory (these unchanged external dependencies are not bundled). Serve the candidate `dist/` at `127.0.0.1:8767`. Run `AUDIT_EXPORT=/absolute/path/to/clean-export node browser.cjs`, then `node live.cjs`. The live attempt may fail on this environment's browser certificate trust before signaling. Do not treat that failure as an engine synchronization result. Replays regenerate evidence, so preserve the original delivered audit files first.
