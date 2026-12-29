set -eu
T=tests/miniature/healer
U=tests/miniature/engagement
D=evidence/P-VIS-03-P03-C06
for v in P03-C05 P03-C06; do
 FILM=1 node $T/host.mjs $v $T/raster.js $U/park.js
 for role in archer healer;do
  for i in $(seq 0 142);do cat dist/$v${role}park$i.rgb;done
 done >dist/$v-park.raw
done
raw="-f rawvideo -pix_fmt rgb24 -s 800x600 -r 25/3"
ffmpeg -y -loglevel error $raw -i dist/P03-C05-park.raw $raw -i dist/P03-C06-park.raw -filter_complex "hstack,drawtext=text='C05':x=24:y=20:fontsize=25:fontcolor=white,drawtext=text='C06':x=824:y=20:fontsize=25:fontcolor=white,drawtext=text='Archer':x=730:y=20:fontsize=25:fontcolor=white:enable='lt(n,143)',drawtext=text='Mira':x=750:y=20:fontsize=25:fontcolor=white:enable='gte(n,143)'" -c:v libx264 -crf 14 -pix_fmt yuv420p -movflags +faststart $D/park.mp4
