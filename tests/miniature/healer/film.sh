#!/bin/bash
set -eu
T=tests/miniature/healer
D=evidence/P-VIS-03-P03-C03
mkdir -p "$D"
movie(){
 cat "$1" | ffmpeg -loglevel error -y -f rawvideo -pixel_format rgb24 -video_size 1600x1200 -framerate 25/2 -i - -vf scale=800:600:flags=lanczos -an -c:v libx264 -crf 16 -pix_fmt yuv420p -movflags +faststart "$2"
}
node "$T/host.mjs" P03-C03 "$T/raster.js" "$T/film.js" >"$D/clip.json"
for name in close rts cast; do
 convert -size 1600x1200 -depth 8 rgb:dist/"$name".rgb -resize 1200x900 "$D/$name.png"
done
movie <(cat dist/mira{0..174}.rgb) "$D/mira.mp4"
for tag in P03-C02 P03-C03; do
 FILM=onset node "$T/host.mjs" "$tag" "$T/raster.js" "$T/film.js"
 movie <(cat dist/"$tag"{0..59}.rgb) dist/"$tag".mp4
done
ffmpeg -y -loglevel error -i dist/P03-C02.mp4 -i dist/P03-C03.mp4 -filter_complex "[0:v][1:v]hstack,scale=1280:480,drawtext=text='C02':x=24:y=16:fontsize=21:fontcolor=white,drawtext=text='C03':x=664:y=16:fontsize=21:fontcolor=white" -pix_fmt yuv420p -crf 16 "$D/onset.mp4"
node "$T/host.mjs" P03-C03 "$T/raster.js" "$T/detail.js" >dist/detail.rgb
ffmpeg -loglevel error -y -f rawvideo -pixel_format rgb24 -video_size 1600x1200 -framerate 25 -i dist/detail.rgb -vf scale=1200:900:flags=lanczos -c:v libx264 -crf 14 -pix_fmt yuv420p -movflags +faststart "$D/detail.mp4"
