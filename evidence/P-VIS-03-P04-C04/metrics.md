## Independent submission check

| Build | Role and beat | Samples | Placed | Body error, degrees | Weapon error, degrees |
|---|---|---:|---:|---|---|
| P04-C03 | vanguard chop | 16 | 0 | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 |
| P04-C03 | vanguard troop | 36 | 0 | 18.82 / 19.65 / 19.65 | 8.51 / 9.33 / 9.33 |
| P04-C03 | vanguard drive | 16 | 0 | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 |
| P04-C03 | lancer heavy | 16 | 0 | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 |
| P04-C03 | lancer troop | 36 | 0 | 1.83 / 12.79 / 12.79 | 11.00 / 21.95 / 21.95 |
| P04-C03 | lancer double | 16 | 0 | 0.00 / 0.00 / 0.00 | 0.00 / 49.27 / 49.27 |
| P04-C03 | archer troop | 16 | 0 | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 |
| P04-C03 | archer captain | 8 | 0 | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 |
| P04-C04 | vanguard chop | 16 | 4 | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 |
| P04-C04 | vanguard troop | 36 | 0 | 18.82 / 19.65 / 19.65 | 8.51 / 9.33 / 9.33 |
| P04-C04 | vanguard drive | 16 | 8 | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 |
| P04-C04 | lancer heavy | 16 | 4 | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 |
| P04-C04 | lancer troop | 36 | 0 | 1.83 / 12.79 / 12.79 | 11.00 / 21.95 / 21.95 |
| P04-C04 | lancer double | 16 | 4 | 0.00 / 0.00 / 0.00 | 0.00 / 49.27 / 49.27 |
| P04-C04 | archer troop | 16 | 6 | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 |
| P04-C04 | archer captain | 8 | 0 | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 / 0.00 |

Values are absolute horizontal angle to the recipient at the submitted chest, median / p95 / maximum. Samples include each release and frames above .63 captain extension or .60 troop swing. Blade and spear directions use the long axis. Bow direction runs from the nock to the grip. A held upright weapon can have a poorly conditioned horizontal projection. Aimed sword strokes include their authored offset.

## Command handoff in ms

| Trial | Issue s | Left | Acceptance | Root translation | Step ended | First movement along order | Next attack |
|---|---:|---:|---|---:|---:|---:|---:|
| march 0 | 0.475 | 0.39777 | [True] | 25 | 100 | 125 | 1550 |
| march 3 | 0.55 | 0.22902 | [True] | 25 | 75 | 100 | 1475 |
| march 6 | 0.625 | 0.06027 | [True] | 25 | 25 | 50 | 1400 |
| back 0 | 0.475 | 0.39777 | [True] | 125 | 100 | 125 | – |
| back 3 | 0.55 | 0.22902 | [True] | 125 | 75 | 125 | – |
| back 6 | 0.625 | 0.06027 | [True] | 125 | 25 | 125 | – |
| attack 0 | 0.475 | 0.39777 | [True] | 25 | 100 | 125 | 1550 |
| attack 3 | 0.55 | 0.22902 | [True] | 25 | 75 | 100 | 1475 |
| attack 6 | 0.625 | 0.06027 | [True] | 25 | 25 | 50 | 1400 |
| repeat 0 | 0.475 | 0.39777 | [True, True, True] | 25 | 100 | 125 | 1550 |
| reject 0 | 0.475 | 0.39777 | [False] | – | 200 | – | 1550 |
| stop 0 | 0.475 | 0.39777 | [True] | – | 25 | – | 1550 |
| queue 0 | 0.475 | 0.39777 | [True] | – | 200 | – | 1550 |
| ordinaryPrep 0 | 0.475 | 0.39777 | [] | – | 100 | – | 100 |
| fastPrep 0 | 0.475 | 0.39777 | [True] | – | 100 | – | 100 |
| samePrep 0 | 0.55 | 0.22902 | [True] | – | 25 | – | 25 |
| block 0 | 0.475 | 0.39777 | [] | – | 25 | – | 1550 |
| remove 0 | 0.475 | 0.39777 | [] | – | 25 | – | 1550 |
| idle 0 | 0.075 | – | [True] | 25 | – | 25 | – |

Lag after the roll is in 25 ms frames. Acceptance is synchronous. Root denotes the first changed authoritative position, independent of prior facing. Movement along order counts progress on z, or toward the left for Attack, after handoff. Next attack records a new primary beat. A dash means no corresponding event or outside the recorded window.
