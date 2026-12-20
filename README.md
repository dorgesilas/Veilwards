# Veilwards · P06-C04 Lancer review

[Offline ZIP](https://raw.githubusercontent.com/dorgesilas/Veilwards/1a76b3bb77b808e27a1ee830e227c9f53ee22beb/Veilwards_P-VIS-02-P06-C04_Solo.zip) · [Solo HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/1a76b3bb77b808e27a1ee830e227c9f53ee22beb/Veilwards_P-VIS-02-P06-C04_Solo.html) · [Measurements and limitations](verification/REPORT.md) · [Checksums](SHA256SUMS)

Open the HTML and choose **Spear drill** in Training. Watch the two adjacent detachments. Members with space lower their spears and thrust. Those with a neighbor ahead keep the shaft upright and push the handle forward. Clear the dummies to inspect standby.

Switch **Finish** between **P06 C04 · Lancer** and **P06 C03 · Soldiers** on the same field. Both use the same camera and body scale. **Regiments** shows the mixed roster, **Engage** starts its fight and **Bow drill** returns to the starting scene. Drills replace the field.

If local files are blocked, run `python3 -m http.server 8000 --bind 127.0.0.1` in the extracted folder and open the HTML through http://127.0.0.1:8000/.

## Matched views at 100%

| Live sample | C03 close | C04 close | C03 tactical | C04 tactical |
|---|---|---|---|---|
| Standby · tick 8 | [Side](views/lance-rest-side-c03.png) | [Side](views/lance-rest-side-c04.png) | [Field](views/lance-rest-normal-c03.png) | [Field](views/lance-rest-normal-c04.png) |
| Clear center · tick 23 | [Side](views/lance-thrust-side-c03.png) | [Side](views/lance-thrust-side-c04.png) | [Field](views/lance-thrust-normal-c03.png) | [Field](views/lance-thrust-normal-c04.png) |
| Blocked member · tick 28 | [Side](views/lance-bash-side-c03.png) | [Side](views/lance-bash-side-c04.png) | [Field](views/lance-bash-normal-c03.png) | [Field](views/lance-bash-normal-c04.png) |

The close camera isolates a live member for inspection. The [C03 overhead](views/lance-bash-top-c03.png) and [C04 overhead](views/lance-bash-top-c04.png) retain both complete detachments and their banners.

![Two adjacent C04 Lancer detachments during combat](views/lance-bash-top-c04.png)

**Open for review** — Stepped tile edges and members of other detachments can still intersect the spear. No integration or freeze has been performed.
