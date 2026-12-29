#!/bin/bash
set -eu
D=evidence/P-VIS-03-P03-C10
fmt=(-f rawvideo -pix_fmt rgb24 -s 800x600 -r 25)
for pair in "mixed9 P03-C09 before" "mixed10 P03-C10 after"; do
 read -r m b label <<<"$pair"
 [ -f "dist/$m-film.rgb" ] || continue
 ffmpeg -loglevel error -y "${fmt[@]}" -i dist/$m-film.rgb "${fmt[@]}" -i dist/$b-film.rgb \
 -filter_complex "[0][1]hstack,pad=1600:664:0:64:color=0x10202b,drawtext=text='Regiment    /    $label':x=25:y=16:fontsize=30:fontcolor=white,drawtext=text='Warband    /    $label':x=825:y=16:fontsize=30:fontcolor=white,drawtext=text='1x     %{pts\\:flt} s':x=1300:y=16:fontsize=26:fontcolor=white" \
 -pix_fmt yuv420p -crf 21 -threads 4 "$D/$label.mp4"
done
