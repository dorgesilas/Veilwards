set -eu
T=tests/miniature/healer
D=evidence/P-VIS-03-P03-C04
for v in 3 4; do
 node "$T/host.mjs" P03-C0$v "$T/raster.js" tests/miniature/ranged/film.js
done
for name in close rts;do
 convert -size 800x600 -depth 8 rgb:dist/P03-C03$name.rgb rgb:dist/P03-C04$name.rgb +append "$D/$name.png"
done
for role in archer healer arrival vanguard; do
 n=44
 if [ "$role" = arrival ] || [ "$role" = vanguard ];then n=111;fi
 for v in 3 4;do
  for i in $(seq 0 $n); do cat dist/P03-C0$v$role$i.rgb; done >dist/$role$v.raw
 done
done
for v in 3 4;do cat dist/archer$v.raw dist/healer$v.raw >dist/range$v.raw;done
raw="-f rawvideo -pix_fmt rgb24 -s 800x600 -r 12.5"
ffmpeg -loglevel error -y $raw -i dist/range3.raw $raw -i dist/range4.raw -filter_complex "hstack,drawtext=text='C03':x=22:y=20:fontsize=26:fontcolor=white,drawtext=text='C04':x=822:y=20:fontsize=26:fontcolor=white" -c:v libx264 -crf 15 -pix_fmt yuv420p -movflags +faststart "$D/range.mp4"
ffmpeg -loglevel error -y $raw -i dist/arrival3.raw $raw -i dist/arrival4.raw $raw -i dist/vanguard4.raw -filter_complex "hstack=inputs=3,drawtext=text='C03 Mira':x=22:y=20:fontsize=26:fontcolor=white,drawtext=text='C04 Mira':x=822:y=20:fontsize=26:fontcolor=white,drawtext=text='C04 Vanguard':x=1622:y=20:fontsize=26:fontcolor=white" -c:v libx264 -crf 14 -pix_fmt yuv420p -movflags +faststart "$D/arrival.mp4"
ffmpeg -loglevel error -y -i "$D/arrival.mp4" -filter_complex "split=3[a][b][c];[a]crop=216:216:292:192[x];[b]crop=216:216:1092:192[y];[c]crop=216:216:1892:192[z];[x][y][z]hstack=inputs=3,scale=1296:432:flags=neighbor" -c:v libx264 -crf 14 -pix_fmt yuv420p -movflags +faststart "$D/feet.mp4"
