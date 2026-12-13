set -e
export XDG_CACHE_HOME=$(realpath ../cache)
d=../round-delivery
for v in before after;do
 if [ "$v" = before ];then label="P02 C03     /     Accepted";accent="#f8ead5";else label="P03     /     Candidate";accent="#72e2cd";fi
 h() { convert -background '#10222b' -fill "$accent" -font DejaVu-Sans-Bold -pointsize 26 -size 670x70 -gravity center label:"$label" "$@"; }
 for view in bare-side kit-front kit-side;do
  convert finalgallery/$v$view.png -gravity northwest \( -clone 0 -crop 330x246+36+123 +repage \) \( -clone 0 -crop 330x246+537+123 +repage \) -delete 0 -background '#10222b' +smush 10 "$v$view.png"
 done
 h \( -size 670x48 -fill '#c0d6d8' -font DejaVu-Sans -pointsize 20 label:'Vanguard     /     Bare                           Lancer     /     Bare' \) "$v"bare-side.png \( -size 670x48 -fill '#c0d6d8' -font DejaVu-Sans -pointsize 20 label:'Nasal     /     Front                           Brimmed     /     Front' \) "$v"kit-front.png \( -size 670x48 -fill '#c0d6d8' -font DejaVu-Sans -pointsize 20 label:'Nasal     /     Profile                       Brimmed     /     Profile' \) "$v"kit-side.png -append "$v"head.png
 h \( -size 670x48 -fill '#c0d6d8' -font DejaVu-Sans -pointsize 20 label:'Vanguard     /     Lineup' \) \( finalgallery/"$v"vanguard-idle.png -gravity northwest -crop 670x450+110+100 +repage \) \( -size 670x48 -fill '#c0d6d8' -font DejaVu-Sans -pointsize 20 label:'Lancer     /     March' \) \( finalgallery/"$v"lancer-march.png -gravity northwest -crop 670x488+110+12 +repage \) -append "$v"field.png
done
for t in head field;do
 convert before$t.png after$t.png -background '#10222b' +smush 16 -bordercolor '#10222b' -border 12x12 "$d/$t-P03.png"
 convert "$d/$t-P03.png" -resize 672x "$t-proof.jpg"
done
