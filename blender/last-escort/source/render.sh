#!/bin/bash
# From the film directory, use a fresh cache for each revision.
set -euo pipefail
cache="${1:?Specify a cache directory}"
output="${2:?Specify a new output file ending in .mp4}"
width="${3:-3840}"
read -r height frames fps <<< "$(python3 -c 'import json,sys;p=json.load(open("film.json"));w,h=p["stage"];print(round(int(sys.argv[1])*h/w/2)*2,p["frames"],p["fps"])' "$width")"
ffmpeg="$(python3 -c 'import imageio_ffmpeg as ff;print(ff.get_ffmpeg_exe())')"
"$cache/render" "$cache" "$width" "0:$frames" | "$ffmpeg" -n -v warning -f rawvideo -pix_fmt bgra \
  -s "${width}x${height}" -framerate "$fps" -i - -i sound/mix.wav -map 0:v:0 -map 1:a:0 \
  -vf 'scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p' \
  -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -crf 15 -preset fast \
  -metadata title="最后的护航 / LAST ESCORT" -metadata:s:a:0 language=eng \
  -c:a aac -b:a 256k -ar 48000 -movflags +faststart "$output"
