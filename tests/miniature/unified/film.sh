set -eu
D=evidence/P-VIS-03-P03-C05
T=tests/miniature/healer
for v in P03-C04 focused5;do
 node $T/host.mjs $v $T/raster.js tests/miniature/unified/film.js
 for role in archer healer;do
  for i in $(seq 0 57);do cat dist/$v$role$i.rgb;done
 done >dist/$v.raw
done
for name in hand1 hand8 hand18 rts;do
 convert -size 800x600 -depth 8 rgb:dist/P03-C04$name.rgb rgb:dist/focused5$name.rgb +append "$D/$name.png"
done
raw="-f rawvideo -pix_fmt rgb24 -s 800x600 -r 12.5"
ffmpeg -loglevel error -y $raw -i dist/P03-C04.raw $raw -i dist/focused5.raw -filter_complex "hstack,drawtext=text='C04':x=22:y=20:fontsize=26:fontcolor=white,drawtext=text='C05':x=822:y=20:fontsize=26:fontcolor=white" -c:v libx264 -crf 15 -pix_fmt yuv420p -movflags +faststart "$D/range.mp4"
