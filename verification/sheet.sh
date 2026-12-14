set -e
export XDG_CACHE_HOME=$(realpath ../cache)
d=../arc-delivery
for v in before after;do
 if [ "$v" = before ];then label="P04    /    Reviewed";accent="#f9e9c7";else label="P04 C01    /    Compact";accent="#73e1cd";fi
 heading() { convert -background '#10222b' -fill "$accent" -font DejaVu-Sans-Bold -pointsize 28 -size 650x76 -gravity center label:"$label" "$@"; }
 for view in kit-front kit-quarter kit-side;do
  convert gallery/$v$view.png -gravity northwest \( -clone 0 -crop 320x512+35+157 +repage \) \( -clone 0 -crop 320x512+536+157 +repage \) -delete 0 -background '#10222b' +smush 10 "$v$view.png"
 done
 heading \( -size 650x50 -fill '#cfdddd' -font DejaVu-Sans -pointsize 20 label:'Vanguard    /    Nasal                         Lancer    /    Brimmed' \) "$v"kit-front.png \( -size 650x54 -fill '#cfdddd' -font DejaVu-Sans -pointsize 20 label:'Lower leg    ·    Three-quarter view' \) \( "$v"kit-quarter.png -gravity northwest -crop 650x187+0+325 +repage \) \( -size 650x54 -fill '#cfdddd' -font DejaVu-Sans -pointsize 20 label:'Lower leg and boot    ·    Profile' \) \( "$v"kit-side.png -gravity northwest -crop 650x187+0+325 +repage \) -append "$v"look.png
 heading \( -size 650x50 -fill '#cfdddd' -font DejaVu-Sans -pointsize 20 label:'Vanguard    /    Lineup' \) \( gallery/"$v"vanguard-idle.png -gravity northwest -crop 650x480+121+94 +repage \) \( -size 650x50 -fill '#cfdddd' -font DejaVu-Sans -pointsize 20 label:'Lancer    /    March' \) \( gallery/"$v"lancer-march.png -gravity northwest -crop 650x495+121+12 +repage \) -append "$v"field.png
done
for t in look field;do
 convert before$t.png after$t.png -background '#10222b' +smush 16 -bordercolor '#10222b' -border 12x12 "$d/$t-P04-C01.png"
 convert "$d/$t-P04-C01.png" -resize 675x "$t-proof.jpg"
done
for v in before after;do
 if [ "$v" = before ];then label="P04    /    Reviewed";accent="#f9e9c7";else label="P04 C01    /    Compact";accent="#73e1cd";fi
 convert -background '#10222b' -fill "$accent" -font DejaVu-Sans-Bold -pointsize 26 -size 2040x63 -gravity center label:"$label" \
  \( solo/${v}000.png solo/${v}007.png solo/${v}010.png solo/${v}013.png solo/${v}018.png -gravity northwest -crop 400x358+26+98 +repage +smush 10 \) -append "${v}cue.png"
done
convert -background '#10222b' -size 400x60 -fill '#d8e3e0' -font DejaVu-Sans -pointsize 22 -gravity center label:'Idle' label:'Anticipation' label:'Contact' label:'Return' label:'Recovered' +smush 10 stages.png
convert beforecue.png stages.png aftercue.png -background '#10222b' -gravity center -append -bordercolor '#10222b' -border 12x12 "$d/cue-P04-C01.png"
