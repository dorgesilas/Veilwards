# Veilwards · P05 regiment silhouettes

**Playable experiment for owner artistic review** · Solo · Protocol 438 / Wire v10

[Play in the current workspace](https://3cdabc52baf4819197020fe3d0599988--3000--preview.chatgpt.site/p05/) · [Download ZIP](https://raw.githubusercontent.com/dorgesilas/Veilwards/86137db83e1f3dbaa8101bbca8c7150e06141133/Veilwards_P-VIS-02-P05_Solo.zip) · [Save standalone HTML](https://raw.githubusercontent.com/dorgesilas/Veilwards/86137db83e1f3dbaa8101bbca8c7150e06141133/Veilwards_P-VIS-02-P05_Solo.html) · [Watch the comparison](P05-motion.mp4) · [Technical report](verification/REPORT.md)

![Vanguard, Lancer and Archer at the same scale and heading](Lineup.png)

## Play the comparison

The game opens in Training Ground with three regiments at 114%. The original leaders remain visible beside the new rank and file. Use **Finish** to switch between **C01 · Compact** and **P05 · Silhouettes** without changing the battle. Leave the model on **Equipped Infantry** and the sword on **C03 · Stable rest**.

| Control | What to look for |
|---|---|
| **Front**, **Side**, **Rear** | A still lineup. Select a class to center it, then use Close-up to see the trio again. Try Headwear → Off for the bare head. |
| **Trio** | Restore three live regiments on an empty field. |
| **Parade** | Watch all three march. Compare shaft width, toe projection and the height of the two metal helmets. |
| **Volley** | Vanguard and Lancer engage at close range while Archers fire at the far targets. Select **Archer** to follow the group or issue a move order during the draw. |
| **Lineup**, **March**, **Melee**, **Terrain** | The earlier two-class drills remain available. Each drill replaces the current training field. |
| **Visual Showcase** | Choose the Vanguard and Archer pair or 100 figures. Change the uniform, exposed head and helmet colors separately. The hood follows the cloth. |

![Front and side crops of the unchanged hem and smaller feet](Lower-body.png)

The [five-second film](P05-motion.mp4) shows matched live simulation frames at normal speed. March runs from 0 to 1.5 seconds, melee from 1.5 to 3 seconds, and Archer fire and recovery from 3 to 5 seconds. Each segment starts its own drill. The two sides use the same simulation tick.

## Offline Solo

The preview is temporary. Save the HTML or extract the ZIP in an empty folder. From that folder run the following command and [open Solo on this computer](http://127.0.0.1:8000/Veilwards_P-VIS-02-P05_Solo.html).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

The browser here allowed local HTTP and blocked direct file navigation. Use landscape for Showcase. A portrait rotation prompt blocked one automated test.

[Source checkpoint](https://github.com/dorgesilas/Veilwards/tree/1e7342aee7bcb9b93daad144d49bd82304a6b1d9) · [Pinned playable files](https://github.com/dorgesilas/Veilwards/tree/86137db83e1f3dbaa8101bbca8c7150e06141133) · [Checksums](SHA256SUMS) · [C01 archive](https://github.com/dorgesilas/Veilwards/tree/fc1b8ea53c1c7ba0cdb4ef63a3641b5b0b395ddb)

## Review gallery

Each pair uses the same camera, lighting and time. Unless marked otherwise the scale is 114%. The C01 column uses the historical finish inside P05. The six pinned controls were independently rendered from the original C01 HTML and matched exactly.

| View | C01 | P05 | Pinned control |
|---|---|---|---|
| Archer · front | [Before](views/c01-archer-front.png) | [After](views/p05-archer-front.png) |  |
| Archer · quarter | [Before](views/c01-archer-quarter.png) | [After](views/p05-archer-quarter.png) |  |
| Archer · rear | [Before](views/c01-archer-rear.png) | [After](views/p05-archer-rear.png) |  |
| Archer · side | [Before](views/c01-archer-side.png) | [After](views/p05-archer-side.png) |  |
| Archers · 106% | [Before](views/c01-archers-1.06.png) | [After](views/p05-archers-1.06.png) |  |
| Archers · 114% | [Before](views/c01-archers-1.14.png) | [After](views/p05-archers-1.14.png) |  |
| Archers · 122% | [Before](views/c01-archers-1.22.png) | [After](views/p05-archers-1.22.png) |  |
| Cloth · custom | [Before](views/c01-cloth-custom.png) | [After](views/p05-cloth-custom.png) |  |
| Cloth · default | [Before](views/c01-cloth-default.png) | [After](views/p05-cloth-default.png) |  |
| Cloth · matte | [Before](views/c01-cloth-matte.png) | [After](views/p05-cloth-matte.png) |  |
| Cloth · off | [Before](views/c01-cloth-off.png) | [After](views/p05-cloth-off.png) |  |
| Colors | [Before](views/c01-colors.png) | [After](views/p05-colors.png) |  |
| Field · front · 106% | [Before](views/c01-field-front-1.06.png) | [After](views/p05-field-front-1.06.png) |  |
| Field · front · 114% | [Before](views/c01-field-front-1.14.png) | [After](views/p05-field-front-1.14.png) |  |
| Field · front · 122% | [Before](views/c01-field-front-1.22.png) | [After](views/p05-field-front-1.22.png) |  |
| Field · side · 106% | [Before](views/c01-field-side-1.06.png) | [After](views/p05-field-side-1.06.png) |  |
| Field · side · 114% | [Before](views/c01-field-side-1.14.png) | [After](views/p05-field-side-1.14.png) |  |
| Field · side · 122% | [Before](views/c01-field-side-1.22.png) | [After](views/p05-field-side-1.22.png) |  |
| Matte | [Before](views/c01-matte.png) | [After](views/p05-matte.png) |  |
| Metal | [Before](views/c01-metal.png) | [After](views/p05-metal.png) |  |
| Pair · bare | [Before](views/c01-pair-bare.png) | [After](views/p05-pair-bare.png) | [Published](views/pinned-pair-bare.png) |
| Pair · front | [Before](views/c01-pair-front.png) | [After](views/p05-pair-front.png) | [Published](views/pinned-pair-front.png) |
| Pair · oblique | [Before](views/c01-pair-oblique.png) | [After](views/p05-pair-oblique.png) | [Published](views/pinned-pair-oblique.png) |
| Pair · rear | [Before](views/c01-pair-rear.png) | [After](views/p05-pair-rear.png) | [Published](views/pinned-pair-rear.png) |
| Pair · side | [Before](views/c01-pair-side.png) | [After](views/p05-pair-side.png) | [Published](views/pinned-pair-side.png) |
| Ranks · 106% | [Before](views/c01-ranks-1.06.png) | [After](views/p05-ranks-1.06.png) |  |
| Ranks · 114% | [Before](views/c01-ranks-1.14.png) | [After](views/p05-ranks-1.14.png) |  |
| Ranks · 122% | [Before](views/c01-ranks-1.22.png) | [After](views/p05-ranks-1.22.png) |  |
| Standard · 106% | [Before](views/c01-standard-1.06.png) | [After](views/p05-standard-1.06.png) |  |
| Standard · 114% | [Before](views/c01-standard-1.14.png) | [After](views/p05-standard-1.14.png) |  |
| Standard · 122% | [Before](views/c01-standard-1.22.png) | [After](views/p05-standard-1.22.png) |  |
| Study · side · 106% | [Before](views/c01-study-side-1.06.png) | [After](views/p05-study-side-1.06.png) |  |
| Study · side · 114% | [Before](views/c01-study-side-1.14.png) | [After](views/p05-study-side-1.14.png) |  |
| Study · side · 122% | [Before](views/c01-study-side-1.22.png) | [After](views/p05-study-side-1.22.png) |  |
| Tactical | [Before](views/c01-tactical.png) | [After](views/p05-tactical.png) | [Published](views/pinned-tactical.png) |
| Trio · bare | [Before](views/c01-trio-bare.png) | [After](views/p05-trio-bare.png) |  |
| Trio · front | [Before](views/c01-trio-front.png) | [After](views/p05-trio-front.png) |  |
| Trio · oblique | [Before](views/c01-trio-oblique.png) | [After](views/p05-trio-oblique.png) |  |
| Trio · rear | [Before](views/c01-trio-rear.png) | [After](views/p05-trio-rear.png) |  |
| Trio · side | [Before](views/c01-trio-side.png) | [After](views/p05-trio-side.png) |  |

Ridge clearance at [106%](views/ridge-1.06.png), [114%](views/ridge-1.14.png) and [122%](views/ridge-1.22.png) · [Solo interface](views/solo.png)
