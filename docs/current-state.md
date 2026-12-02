# Current state and technical handoff

Veilwards v4.49 is the official production baseline. The [release record](v4.49-release.md) covers the full-viewport battlefield, responsive HUD, Hero Focus and orientation corrections, physical acceptance and open deferrals.

| Reference | Identity |
|---|---|
| Production branch | `dev/optimization-foundations` |
| Official `v4.49` commit | `1a921831b31d97bab57a8a6459e53b3774729487` |
| Official runtime tree at `v4.49:src` | `72e352cbc9f214195e45dc382571d07774e8779e` |

```sh
git rev-parse 'v4.49^{commit}' 'v4.49^{tree}' v4.49:src
```

- Use the [source map](architecture.md), [contract map](contracts/README.md) and [development workflow](development.md) for current development.
- Use the [release index](release-index.md) and [build and recovery procedure](release-and-recovery.md) for immutable artifacts and verification.
- The [v4.48 handoff](v4.48-release.md) records the previous integration of Hero Focus, VIS-04C defaults and RES-01 corrections. For current controls and incident recording, see [Hero Focus controls](hero-focus-controls.md) and the [RES-01 procedure](res-01.md#intermittent-failure-and-recording).
