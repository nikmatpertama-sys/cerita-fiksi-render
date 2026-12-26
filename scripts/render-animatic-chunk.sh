#!/usr/bin/env bash
# Render satu chunk animatic full-episode untuk QC internal Tahap 5.
# Memakai composition, total frame, FPS, keyframe, props, dan source yang
# sama dengan render penuh; hanya output scale/quality yang diturunkan.
# Usage: bash scripts/render-animatic-chunk.sh <job_index>
# Env wajib: COMPOSITION, TOTAL_FRAMES, CHUNK_FRAMES.
# Output: out/animatic-NNN.mp4 (640x360 untuk composition 1280x720, 30 fps).
set -euo pipefail
cd "$(dirname "$0")/.."

JOB="${1:?usage: render-animatic-chunk.sh <job_index>}"
COMPOSITION="${COMPOSITION:?COMPOSITION env required}"
TOTAL_FRAMES="${TOTAL_FRAMES:?TOTAL_FRAMES env required}"
CHUNK_FRAMES="${CHUNK_FRAMES:?CHUNK_FRAMES env required (chunk efektif dari workflow)}"
START_FRAME="${START_FRAME:-0}"
SCALE="${ANIMATIC_SCALE:-0.5}"
CRF="${ANIMATIC_CRF:-28}"

case "$TOTAL_FRAMES:$CHUNK_FRAMES:$START_FRAME" in
  *[!0-9:]*|'') echo "TOTAL_FRAMES/CHUNK_FRAMES/START_FRAME harus integer" >&2; exit 1 ;;
esac
[ "$TOTAL_FRAMES" -gt 0 ] && [ "$CHUNK_FRAMES" -gt 0 ] || {
  echo "TOTAL_FRAMES dan CHUNK_FRAMES harus > 0" >&2; exit 1;
}
[ "$SCALE" = "0.5" ] || { echo "ANIMATIC_SCALE wajib 0.5 agar 1280x720 menjadi 640x360" >&2; exit 1; }
[ "$CRF" = "28" ] || { echo "ANIMATIC_CRF wajib 28 untuk profil internal yang konsisten" >&2; exit 1; }

REL_START=$((JOB * CHUNK_FRAMES))
if [ "$REL_START" -ge "$TOTAL_FRAMES" ]; then
  echo "animatic job $JOB starts at relative frame $REL_START >= total $TOTAL_FRAMES, nothing to render"
  exit 0
fi
REL_END=$((REL_START + CHUNK_FRAMES - 1))
[ "$REL_END" -ge "$TOTAL_FRAMES" ] && REL_END=$((TOTAL_FRAMES - 1))
START=$((START_FRAME + REL_START))
END=$((START_FRAME + REL_END))
WANT=$((END - START + 1))

mkdir -p out/.tmp
export TMPDIR="$PWD/out/.tmp" LEMO_ANGLE=gl
BROWSER_EXECUTABLE="${BROWSER_EXECUTABLE:-$(ls "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | head -1)}"
BROWSER_FLAG=(); [ -n "$BROWSER_EXECUTABLE" ] && BROWSER_FLAG=(--browser-executable="$BROWSER_EXECUTABLE")
OUT="$(printf 'out/animatic-%03d.mp4' "$JOB")"

count_frames() {
  ffprobe -v error -select_streams v:0 -count_frames \
    -show_entries stream=nb_read_frames -of csv=p=0 "$1" 2>/dev/null | sed 's/,$//' || echo 0
}

for try in 1 2 3; do
  echo "animatic job $JOB frames $START-$END (want $WANT) scale=$SCALE crf=$CRF try $try"
  rm -f "$OUT"
  xvfb-run -a npx remotion render src/index.ts "$COMPOSITION" "$OUT" \
    --codec h264 --crf "$CRF" --scale "$SCALE" --muted \
    --frames="$START-$END" --concurrency 1 \
    "${BROWSER_FLAG[@]}" --chromium-flags='{"disable-dev-shm-usage":true}' || true
  GOT="$(count_frames "$OUT")"
  DIMS="$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height \
    -of csv=s=x:p=0 "$OUT" 2>/dev/null | sed 's/[,x]$//' || true)"
  AUDIO="$(ffprobe -v error -select_streams a:0 -show_entries stream=codec_type \
    -of csv=p=0 "$OUT" 2>/dev/null | sed 's/,$//' || true)"
  FPS="$(ffprobe -v error -select_streams v:0 -show_entries stream=avg_frame_rate \
    -of csv=p=0 "$OUT" 2>/dev/null | sed 's/,$//' || true)"
  echo "animatic job $JOB rendered frames=$GOT want=$WANT dimensions=$DIMS fps=$FPS audio=${AUDIO:-none}"
  if [ "$GOT" = "$WANT" ] && [ "$DIMS" = "640x360" ] && [ "$FPS" = "30/1" ] && [ -z "$AUDIO" ]; then
    exit 0
  fi
done

echo "ANIMATIC_CHUNK_FAIL job $JOB: expected $WANT frames at 640x360, 30 fps, without audio" >&2
exit 1
