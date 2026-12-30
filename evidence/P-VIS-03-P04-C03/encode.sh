set -eu
D=evidence/P-VIS-03-P04-C03
font='drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:fontcolor=white:fontsize=19:y=11'
fx="[0:v][1:v]hstack,scale=1200:450:flags=neighbor,pad=1200:496:0:46:color=0x101e2b,$font:x=20:text='C02   /   Reviewed',$font:x=620:text='C03   /   Compact'"
i=0
for name in Bran Wren Mira Kael;do
 fx="$fx,$font:x=(w-tw)/2:text='$name':enable='between(n,$i,$((i+147)))'"
 i=$((i+148))
done
ffmpeg -nostdin -loglevel error -y -filter_complex_threads 2 -f rawvideo -pix_fmt rgb24 -s 400x300 -r 25 -i dist/P04-C02-pose.rgb -f rawvideo -pix_fmt rgb24 -s 400x300 -r 25 -i dist/P04-C03-pose.rgb -filter_complex "$fx" -threads 2 -c:v libx264 -preset veryfast -crf 15 -pix_fmt yuv420p -movflags +faststart "$D/captains.mp4"
ffmpeg -nostdin -loglevel error -y -filter_threads 2 -f rawvideo -pix_fmt rgb24 -s 480x360 -r 25 -i dist/P04-C02-turn.rgb -vf "scale=960:720:flags=neighbor,pad=960:766:0:46:color=0x101e2b,$font:x=24:text='C02    /    Hold      •      Watch the lower right sword     (member 3)'" -threads 2 -c:v libx264 -preset veryfast -crf 15 -pix_fmt yuv420p -movflags +faststart "$D/scanning.mp4"
