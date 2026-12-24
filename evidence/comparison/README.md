# C02 and C03 browser comparison

**No confirmed C03 regression among the eight reported failures.** Each clean build had five passes and eight failures across the same 13 cases. The failing case names, error types, relevant selectors, assertion values and test locations matched across the C02 rerun, C03 rerun and original C03 delivery log. This comparison cannot establish behavior beyond the first failing assertion of a case.

- [C02](https://github.com/dorgesilas/Veilwards/commit/41737d09c162de035c202983f5b37f551ee1ae1b) used 41737d09c162de035c202983f5b37f551ee1ae1b.
- [C03](https://github.com/dorgesilas/Veilwards/commit/8246ba4baef66e9c5ad43fbc669533b09cd63669) used 8246ba4baef66e9c5ad43fbc669533b09cd63669.
- Both detached checkouts were clean. The C03 HTML and ZIP were byte-identical to delivery da088dfc6000b13922f66c90236bb142d0deff85. See [trees and checksums](builds.txt).
- The three suite files and silhouette fixture were unchanged between commits. Each build ran the suites serially under Chromium 156 with SwiftShader and Three.js 0.180.0. Both builds shared the Cloud machine. Timing differences are outside this comparison.

| Legacy test and failure line | Observed on both builds |
| --- | --- |
| Act I acceptance 1, 4, 5 · 250 | Hidden Act I Sandbox button, 30 s timeout |
| Act I acceptance 2, 3, 6 · 382 | Same hidden button, 30 s timeout |
| Act I acceptance 8 · 591 | Host never observed two room members within 30 s |
| Resource lifecycle desktop · 203 | Two visibilitychange listeners, expected zero |
| Resource lifecycle coarse DPR · 203 | Two visibilitychange listeners, expected zero |
| Retired formation timers · 257 | Phase remained combat when menu was expected |
| Repeated Training, Solo and Lab · 340 | Automatic scenario rejected outside menu or Training |
| Mixed silhouettes · fixture 226 | Draw-count differences compared as 178 versus 156 in both builds |

[Baseline output](C02-legacy.txt) · [Candidate output](C03-legacy.txt) · [Matched signatures](matched.json)

## Local two-player verification

Both clean multiplayer ZIPs **passed the Campaign Browser 2 test over a local WebRTC relay**. Two independent Chromium contexts reached Beachhead combat. The host used High with shadows enabled and the guest used Performance with shadows disabled. The checks compared objectives, terrain inscriptions and guest snapshot reception. C03 also compared the three elevated camp names. Both runs reported an open bidirectional data channel and a nominated relay candidate via TCP. Message counts are samples from the WebRTC data channel stats.

| Build | Host sent / received | Guest sent / received | Evidence |
| --- | --- | --- | --- |
| C02 | 81 / 21 | 21 / 81 | [Log](C02-relay/run.log) · [Peer state](C02-relay/browser_verification_report.json) |
| C03 | 77 / 21 | 21 / 77 | [Log](C03-relay/run.log) · [Peer state](C03-relay/browser_verification_report.json) |

Chromium has a managed WebRtcIPHandling setting of disable_non_proxied_udp. A separate direct peer probe gathered no candidates. The diagnostic reruns used temporary copies of the existing loopback signaling fixtures with a TCP-only TURN listener on 127.0.0.1. The browser policy was unchanged. The [C02 patch](C02-relay.patch) and [C03 patch](C03-relay.patch) configure ICE in the fixture and add connection, message and graphics assertions. All original Browser 2 assertions remained in place. No game runtime or packaged ZIP files were modified. Public signaling, WAN play and live party extraction were outside this test.

[C03 host screenshot](C03-relay/17_after_c03_webrtc_host_high.png) · [C03 guest screenshot](C03-relay/18_after_c03_webrtc_guest_low.png)

The unchanged Browser 2 fixtures timed out at the same host membership check in the sequential [C02 direct](C02-direct/run.log) and [C03 direct](C03-direct/run.log) retries. An earlier [C03 attempt](C03-rtc-stock.txt) during concurrent runs timed out loading the multiplayer menu and did not reach pairing. The isolated retry reached pairing. The direct failure is consistent with the environment's ICE restriction. A relay pass does not establish direct connectivity or turn the legacy tests into passes.

The comparison is stored outside the repositories. No candidate or delivery branch was changed. The temporary relay was stopped after testing.
