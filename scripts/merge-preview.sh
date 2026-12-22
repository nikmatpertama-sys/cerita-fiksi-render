#!/usr/bin/env bash
# Gabung chunk preview terverifikasi jadi satu klip preview (tanpa audio,
# tanpa subtitle/watermark — preview untuk cek gerak, bukan final).
# Usage: EPISODE=<episode> bash scripts/merge-preview.sh
# Prasyarat: out/chunks/preview-*.mp4 sudah lolos verify-chunks.sh.
set -euo pipefail
cd "$(dirname "$0")/.."

EPISODE="${EPISODE:?EPISODE env required}"

shopt -s nullglob
CHUNKS=(out/chunks/preview-*.mp4)
[ "${#CHUNKS[@]}" -gt 0 ] || { echo "no preview chunks in out/chunks/" >&2; exit 1; }
IFS=$'\n' CHUNKS=($(printf '%s\n' "${CHUNKS[@]}" | sort)); unset IFS
echo "merging ${#CHUNKS[@]} preview chunks: ${CHUNKS[*]}"

mkdir -p out
LIST="out/concat-preview.txt"
: > "$LIST"
for c in "${CHUNKS[@]}"; do echo "file '$PWD/$c'" >> "$LIST"; done

OUT="out/$EPISODE-preview.mp4"
ffmpeg -nostdin -v error -y -f concat -safe 0 -i "$LIST" \
  -map 0:v:0 -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -r 30 \
  -an -movflags +faststart "$OUT"

ffprobe -v error -show_entries format=duration,size \
  -show_entries stream=codec_name,width,height,r_frame_rate \
  -of default=noprint_wrappers=1 "$OUT"
echo "PREVIEW=$OUT"
