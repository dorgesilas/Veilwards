set -eu
T=tests/miniature/healer
U=tests/miniature/shared_motion
D=evidence/P-VIS-03-P03-C07
for v in P03-C06 P03-C07;do
 FILM=1 node $T/host.mjs $v $T/raster.js $U/motion.js
 FILM=1 node $T/host.mjs $v $T/raster.js $U/locks.js
 for role in vanguard lancer archer healer locks;do
  count=78
  if [ "$role" = locks ];then count=100;fi
  for i in $(seq 0 $((count-1)));do cat dist/$v$role$i.rgb;done
 done >dist/$v-shared.raw
done
raw="-f rawvideo -pix_fmt rgb24 -s 800x600 -r 25/3"
ffmpeg -loglevel error -y $raw -i dist/P03-C06-shared.raw $raw -i dist/P03-C07-shared.raw -filter_complex "hstack,drawtext=text='C06':x=24:y=24:fontsize=24:fontcolor=white,drawtext=text='C07':x=824:y=24:fontsize=24:fontcolor=white,drawtext=text='Vanguard':x=375:y=24:fontsize=22:fontcolor=white:enable='lt(n,78)',drawtext=text='Spearman':x=375:y=24:fontsize=22:fontcolor=white:enable='between(n,78,155)',drawtext=text='Archer':x=375:y=24:fontsize=22:fontcolor=white:enable='between(n,156,233)',drawtext=text='Mira':x=375:y=24:fontsize=22:fontcolor=white:enable='between(n,234,311)',drawtext=text='Staged displacement after Hold':x=1030:y=24:fontsize=22:fontcolor=white:enable='lt(n,312)*gte(mod(n,78),51)',drawtext=text='Mira   /   alternating attacks':x=250:y=24:fontsize=22:fontcolor=white:enable='between(n,312,361)',drawtext=text='Mira   /   wounds':x=250:y=24:fontsize=22:fontcolor=white:enable='gte(n,362)'" -c:v libx264 -crf 14 -pix_fmt yuv420p -movflags +faststart $D/shared.mp4
