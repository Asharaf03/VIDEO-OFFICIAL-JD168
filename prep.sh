#!/bin/bash
# Usage: prep.sh <workDir> <out.mp4> <clip1.MOV> [clip2.MOV ...]
# iPhone HLG 4K -> SDR 1080x1920 59.94fps, joined in the order given.
set -euo pipefail
w=$1; out=$2; shift 2; mkdir -p "$w"; rm -f "$w"/list.txt "$w"/alist.txt; pids=(); i=0
VF="scale=1080:1920:flags=lanczos,zscale=tin=arib-std-b67:min=bt2020nc:pin=bt2020:t=linear:npl=600,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0:peak=1.7,zscale=t=bt709:m=bt709:r=tv,fps=60000/1001,format=yuv420p"
for c in "$@"; do
  ( ffmpeg -v error -y -i "$c" -map 0:v:0 -vf "$VF" -c:v libx264 -crf 14 -preset veryfast -g 30 -color_primaries bt709 -color_trc bt709 -colorspace bt709 "$w/$i.mp4"
    d=$(ffprobe -v error -select_streams v -show_entries stream=duration -of csv=p=0 "$w/$i.mp4")
    ffmpeg -v error -y -i "$c" -map 0:a:0 -af "aresample=48000,apad,atrim=0:$d,afade=t=in:d=0.01" -ac 2 "$w/$i.wav" ) & pids+=($!)
  echo "file '$i.mp4'" >> "$w/list.txt"; echo "file '$i.wav'" >> "$w/alist.txt"; i=$((i+1))
done
for p in "${pids[@]}"; do wait "$p"; done
ffmpeg -v error -y -f concat -i "$w/list.txt" -f concat -i "$w/alist.txt" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart "$out"
