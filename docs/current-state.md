# Current state and technical handoff

Veilwards v4.47 includes the accepted REL-04-M foundation and VIS-04C integration. The annotated `v4.47` tag identifies the release source. Resolve the exact identities with:

```sh
git rev-parse v4.47^{commit} v4.47^{tree} v4.47:src
```

The tag's peeled commit is the authoritative baseline for HF-INT-01. Preserve the Hero Focus experimental branch and its artifacts until that integration is authorized separately.

- [Release index](release-index.md)
- [Acceptance record and continuing backlog](v4.47-release.md)
- [Architecture](architecture.md)
- [Build and recovery procedure](release-and-recovery.md)
