#!/usr/bin/env bash
# Gabung chunk terverifikasi jadi file final episode:
# concat chunk -> bakar subtitle ASS -> watermark logo 120px/65% kanan
# atas margin 18 -> mix VO + SFX loudnorm -15 LUFS / TP -2 dBFS.
# Usage: bash scripts/merge-final.sh <episode>
# Prasyarat: out/chunks/chunk-*.mp4 sudah lolos verify-chunks.sh dan
# aset sudah didecode (decode-assets.sh). Nama aset baku di
# episodes/<episode>/decoded/: vo.mp3, sfx.ogg, logo.png; subtitle di
# episodes/<episode>/subtitles.ass. Nama lain: override env
# VO_FILE / SFX_FILE / LOGO_FILE / SUBS_FILE.
# Env opsional: TOTAL_FRAMES (concat wajib persis sebanyak itu).
set -euo pipefail
cd "$(dirname "$0")/.."

EPISODE="${1:?usage: merge-final.sh <episode>}"
DECODED="episodes/$EPISODE/decoded"
SUBS="${SUBS_FILE:-episodes/$EPISODE/subtitles.ass}"
VO="${VO_FILE:-$DECODED/vo.mp3}"
SFX="${SFX_FILE:-$DECODED/sfx.ogg}"
LOGO="${LOGO_FILE:-$DECODED/logo.png}"
for f in "$SUBS" "$VO" "$SFX" "$LOGO"; do
  [ -f "$f" ] || { echo "missing $f (run scripts/decode-assets.sh $EPISODE first)" >&2; exit 1; }
done

shopt -s nullglob
CHUNKS=(out/chunks/chunk-*.mp4)
[ "${#CHUNKS[@]}" -gt 0 ] || { echo "no chunks in out/chunks/" >&2; exit 1; }
IFS=$'\n' CHUNKS=($(printf '%s\n' "${CHUNKS[@]}" | sort)); unset IFS
echo "merging ${#CHUNKS[@]} chunks: ${CHUNKS[*]}"

mkdir -p out
LIST="out/concat.txt"
: > "$LIST"
for c in "${CHUNKS[@]}"; do echo "file '$PWD/$c'" >> "$LIST"; done

ffmpeg -nostdin -v error -y -f concat -safe 0 -i "$LIST" -c copy out/video-silent.mp4

FRAMES="$(ffprobe -v error -select_streams v:0 -count_frames \
  -show_entries stream=nb_read_frames -of csv=p=0 out/video-silent.mp4)"
echo "concat frames=$FRAMES"
if [ -n "${TOTAL_FRAMES:-}" ] && [ "$FRAMES" != "$TOTAL_FRAMES" ]; then
  echo "frame count mismatch: got $FRAMES, expected $TOTAL_FRAMES" >&2
  exit 1
fi

FINAL="out/$EPISODE-final.mp4"
ffmpeg -nostdin -v error -y \
  -i out/video-silent.mp4 -loop 1 -i "$LOGO" -i "$VO" -i "$SFX" \
  -filter_complex "[1:v]scale=120:-1,format=rgba,colorchannelmixer=aa=0.65[logo];[0:v][logo]overlay=W-w-18:18,subtitles=$SUBS[v];[2:a][3:a]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-15:TP=-2:LRA=11[a]" \
  -map "[v]" -map "[a]" \
  -c:v libx264 -crf 16 -preset medium -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 192k -ar 48000 -ac 2 \
  -shortest -movflags +faststart "$FINAL"

ffprobe -v error -show_entries format=duration,size \
  -show_entries stream=codec_name,width,height,r_frame_rate \
  -of default=noprint_wrappers=1 "$FINAL"
echo "FINAL=$FINAL"
