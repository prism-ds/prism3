#!/bin/bash
# mont.sh <shotdir> <name> <destdir>
cd $1; mkdir -p $3; n=$2
for h in web figma; do s=$([ $h = web ] && echo web || echo plugin)
 convert $n-$h-1280-light.png $n-$h-1280-dark.png -resize 1280x -bordercolor '#888' -border 1 +append +dither -colors 255 PNG8:$3/$n-$s-1280.png
 convert $n-$h-{760,380}-{light,dark}.png -resize 60% -bordercolor '#888' -border 1 +append +dither -colors 255 PNG8:$3/$n-$s-760-380.png
done; ls -la $3
