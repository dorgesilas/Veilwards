set -e
export XDG_CACHE_HOME="$(pwd)/../cache"
out=../p5-delivery
for side in c01 p05;do
  convert views/$side-trio-front.png -crop 1080x650+29+23 +repage -resize 780x -background '#112630' -gravity North -splice 0x56 -font DejaVu-Sans -pointsize 22 -fill '#f3e7ca' -annotate +0+16 "$(if [ "$side" = p05 ];then echo 'P05   /   Silhouettes';else echo 'P04-C01   /   Compact';fi)" "$side.png"
  for view in front side;do convert views/$side-pair-$view.png -crop 776x236+180+377 +repage "$side-$view.png";done
  convert "$side-front.png" "$side-side.png" -background '#112630' -splice 0x4 -append -gravity north -splice 0x56 -font DejaVu-Sans -pointsize 22 -fill '#f3e7ca' -annotate +0+16 "$(if [ "$side" = p05 ];then echo 'P05   /   Silhouettes';else echo 'P04-C01   /   Compact';fi)" "$side-trim.png"
done
convert c01.png p05.png -background '#112630' -splice 4x0 +append "$out/Lineup.png"
convert c01-trim.png p05-trim.png -background '#112630' -splice 4x0 +append "$out/Lower-body.png"
