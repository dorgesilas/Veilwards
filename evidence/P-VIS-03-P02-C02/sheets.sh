#!/bin/bash
# Each column is a time sample. Keep native pixels and crop only the lab controls.
set -e
strip() {
 local name=$1 size=$2
 shift 2
 local files=()
 for build in slim parity; do
  for frame in "$@"; do files+=("$build/$frame.png"); done
 done
 montage "${files[@]}" -crop "$size" -tile "$#x2" -background '#192736' -geometry +2+2 "$name.png"
}
strip retreat 408x324+216+78 vanguard0 vanguard2 vanguard5 vanguard10 vanguard18
strip reversal 406x324+217+78 march pivot4 pivot10 pivot17 pivot25
strip slash 402x324+219+78 side46 side48 side50 side54 side61
strip edge 402x324+219+78 front46 front48 front50 front54 front61
strip spear 458x334+191+72 lancer0 lancer2 lancer5 lancer10 lancer18
strip arrival 344x354+248+54 arrival140 arrival143 arrival149
strip flag 366x340+167+55 flag0 flag1 flag2 flag3 flag4
