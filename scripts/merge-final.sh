#!/usr/bin/env bash
# Gabung chunk terverifikasi, dipisah tiga menurut tahap:
# - animatic (QC internal): concat animatic 640x360 silent -> out/<episode>-animatic.mp4
# - animation (Tahap 5): concat chunk animasi saja, tanpa subtitle,
#   watermark, VO, SFX, dan ambience -> out/<episode>-animation.mp4
# - final (Tahap 8): concat -> bakar subtitle ASS -> watermark logo
#   120px/65% kanan atas margin 18 -> mix VO + SFX + ambience
#   loudnorm -15 LUFS / TP -2 dBFS -> out/<episode>-final.mp4
# Usage: bash scripts/merge-final.sh <episode> <animatic|animation|final>
# Prasyarat: out/chunks/<animatic|chunk>-*.mp4 sudah lolos verify-chunks.sh.
# Mode final juga butuh aset sudah didecode (decode-assets.sh).
# Nama aset baku di episodes/<episode>/decoded/: vo.mp3, sfx.ogg,
# ambience.ogg, logo.png; subtitle di episodes/<episode>/subtitles.ass.
# Nama output di atas nama transport runner/artifact saja.
# Sesudah artifact di-download, agent wajib me-rename/memindah
# <episode>-animation.mp4 -> <folder-episode>/anim-v<N>.mp4 dan
# <episode>-final.mp4 -> <folder-episode>/final-v<N>.mp4 (satu-
# satunya nama/lokasi kanonis file final), <N> baru tiap render
# ulang, tidak pernah menimpa versi lama.
# Nama lain: override env VO_FILE / SFX_FILE / AMBIENCE_FILE /
# LOGO_FILE / SUBS_FILE.
# Env opsional: TOTAL_FRAMES (concat wajib persis sebanyak itu).
set -euo pipefail
cd "$(dirname "$0")/.."

EPISODE="${1:?usage: merge-final.sh <episode> <animatic|animation|final>}"
MERGE_MODE="${2:?usage: merge-final.sh <episode> <animatic|animation|final>}"
case "$MERGE_MODE" in
  animatic|animation|final) ;;
  *) echo "unknown merge mode: $MERGE_MODE (animatic|animation|final)" >&2; exit 1 ;;
esac

DECODED="episodes/$EPISODE/decoded"
SUBS="${SUBS_FILE:-episodes/$EPISODE/subtitles.ass}"
VO="${VO_FILE:-$DECODED/vo.mp3}"
SFX="${SFX_FILE:-$DECODED/sfx.ogg}"
AMBIENCE="${AMBIENCE_FILE:-$DECODED/ambience.ogg}"
LOGO="${LOGO_FILE:-$DECODED/logo.png}"
if [ "$MERGE_MODE" = "final" ]; then
  for f in "$SUBS" "$VO" "$SFX" "$AMBIENCE" "$LOGO"; do
    [ -f "$f" ] || { echo "missing $f (run scripts/decode-assets.sh $EPISODE first)" >&2; exit 1; }
  done
fi

shopt -s nullglob
if [ "$MERGE_MODE" = "animatic" ]; then
  CHUNKS=(out/chunks/animatic-*.mp4)
  PREFIX="animatic"
else
  CHUNKS=(out/chunks/chunk-*.mp4)
  PREFIX="chunk"
fi
[ "${#CHUNKS[@]}" -gt 0 ] || { echo "no $PREFIX chunks in out/chunks/" >&2; exit 1; }
# Urut numerik: chunk-100 tidak boleh mendahului chunk-020 di episode panjang.
IFS=$'\n' CHUNKS=($(printf '%s\n' "${CHUNKS[@]}" | sort -V)); unset IFS
echo "merging ${#CHUNKS[@]} chunks ($MERGE_MODE): ${CHUNKS[*]}"

mkdir -p out
LIST="out/concat.txt"
: > "$LIST"
for c in "${CHUNKS[@]}"; do echo "file '$PWD/$c'" >> "$LIST"; done

ffmpeg -nostdin -v error -y -f concat -safe 0 -i "$LIST" -c copy out/video-silent.mp4

FRAMES="$(ffprobe -v error -select_streams v:0 -count_frames \
  -show_entries stream=nb_read_frames -of csv=p=0 out/video-silent.mp4 | sed 's/,$//')"
echo "concat frames=$FRAMES"
if [ -n "${TOTAL_FRAMES:-}" ] && [ "$FRAMES" != "$TOTAL_FRAMES" ]; then
  echo "frame count mismatch: got $FRAMES, expected $TOTAL_FRAMES" >&2
  exit 1
fi

if [ "$MERGE_MODE" = "animatic" ]; then
  TOTAL_FRAMES="${TOTAL_FRAMES:?TOTAL_FRAMES env required for animatic}"
  OUTPUT="out/$EPISODE-animatic.mp4"
  # Concat -c copy dapat membuat avg_frame_rate non-30 pada batas chunk
  # MP4 (terutama chunk terakhir yang lebih pendek). Normalisasi ke CFR 30
  # dan encode ulang hanya untuk file QC internal; jangan ubah pipeline
  # animation/final yang sudah ada.
  ffmpeg -nostdin -v error -y \
    -i out/video-silent.mp4 \
    -map 0:v:0 -vf "fps=30" -an -c:v libx264 -crf 28 -preset veryfast \
    -pix_fmt yuv420p -r 30 -fps_mode cfr -frames:v "$TOTAL_FRAMES" \
    -movflags +faststart "$OUTPUT"
elif [ "$MERGE_MODE" = "animation" ]; then
  OUTPUT="out/$EPISODE-animation.mp4"
  ffmpeg -nostdin -v error -y \
    -i out/video-silent.mp4 \
    -map 0:v:0 -an -c:v copy \
    -movflags +faststart "$OUTPUT"
else
  OUTPUT="out/$EPISODE-final.mp4"
  # Durasi final = durasi animasi terkunci (total_frames/30).
  # -shortest DILARANG: ia memotong ekor stream yang lebih panjang
  # diam-diam (kata terakhir VO / decay / ambience bisa hilang).
  # Audio lebih panjang dari video = gagal terang-terangan;
  # audio lebih pendek di-pad hening sampai durasi video.
  VIDEO_DUR="$(ffprobe -v error -show_entries format=duration \
    -of csv=p=0 out/video-silent.mp4)"
  for f in "$VO" "$SFX" "$AMBIENCE"; do
    ADUR="$(ffprobe -v error -show_entries format=duration \
      -of csv=p=0 "$f")"
    awk -v a="$ADUR" -v v="$VIDEO_DUR" 'BEGIN{exit !(a > v + 0.034)}' && {
      echo "audio $f duration $ADUR exceeds video duration $VIDEO_DUR; refusing to cut tail" >&2
      exit 1
    }
  done
  ffmpeg -nostdin -v error -y \
    -i out/video-silent.mp4 -loop 1 -i "$LOGO" -i "$VO" -i "$SFX" -i "$AMBIENCE" \
    -filter_complex "[1:v]scale=120:-1,format=rgba,colorchannelmixer=aa=0.65[logo];[0:v][logo]overlay=W-w-18:18,subtitles=$SUBS[v];[2:a][3:a][4:a]amix=inputs=3:duration=longest:normalize=0,apad,atrim=0:$VIDEO_DUR,loudnorm=I=-15:TP=-2:LRA=11[a]" \
    -map "[v]" -map "[a]" \
    -c:v libx264 -crf 16 -preset medium -pix_fmt yuv420p -r 30 \
    -c:a aac -b:a 192k -ar 48000 -ac 2 \
    -t "$VIDEO_DUR" -movflags +faststart "$OUTPUT"
fi

ffprobe -v error -show_entries format=duration,size \
  -show_entries stream=codec_name,width,height,r_frame_rate \
  -of default=noprint_wrappers=1 "$OUTPUT"
if [ "$MERGE_MODE" = "animatic" ]; then
  DIMS="$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=s=x:p=0 "$OUTPUT" | sed 's/[,x]$//')"
  AUDIO="$(ffprobe -v error -select_streams a:0 -show_entries stream=codec_type -of csv=p=0 "$OUTPUT" 2>/dev/null | sed 's/,$//' || true)"
  [ "$DIMS" = "640x360" ] || { echo "animatic dimensions $DIMS, expected 640x360" >&2; exit 1; }
  [ -z "$AUDIO" ] || { echo "animatic must be silent" >&2; exit 1; }
  FPS="$(ffprobe -v error -select_streams v:0 -show_entries stream=avg_frame_rate -of csv=p=0 "$OUTPUT" | sed 's/,$//')"
  [ "$FPS" = "30/1" ] || { echo "animatic FPS $FPS, expected 30/1" >&2; exit 1; }
  OUT_FRAMES="$(ffprobe -v error -select_streams v:0 -count_frames \
    -show_entries stream=nb_read_frames -of csv=p=0 "$OUTPUT" | sed 's/,$//')"
  if [ -n "${TOTAL_FRAMES:-}" ] && [ "$OUT_FRAMES" != "$TOTAL_FRAMES" ]; then
    echo "animatic output frame count mismatch: got $OUT_FRAMES, expected $TOTAL_FRAMES" >&2
    exit 1
  fi
fi
echo "OUTPUT=$OUTPUT"
