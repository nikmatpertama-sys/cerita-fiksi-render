#!/usr/bin/env bash
# Render satu chunk frame komposisi Remotion (Chromium headless + llvmpipe).
# Usage: bash scripts/render-chunk.sh <job_index> [prefix]
# Env wajib: COMPOSITION, TOTAL_FRAMES, CHUNK_FRAMES (chunk efektif dari
# job prepare workflow; tanpa default supaya tidak diam-diam beda dari
# yang diverifikasi merge). Env opsional: START_FRAME (0), EPISODE.
# Output: out/<prefix>-NN.mp4, diverifikasi ffprobe jumlah frame-nya persis.
# Matrix dinamis workflow hanya membuat job sebanyak chunk yang
# dibutuhkan (sampai 256); job di luar TOTAL_FRAMES keluar 0 tanpa output.
set -euo pipefail
cd "$(dirname "$0")/.."

JOB="${1:?usage: render-chunk.sh <job_index> [prefix]}"
PREFIX="${2:-chunk}"
COMPOSITION="${COMPOSITION:?COMPOSITION env required (Remotion composition id)}"
TOTAL_FRAMES="${TOTAL_FRAMES:?TOTAL_FRAMES env required}"
CHUNK_FRAMES="${CHUNK_FRAMES:?CHUNK_FRAMES env required (chunk efektif dari workflow)}"
START_FRAME="${START_FRAME:-0}"

REL_START=$((JOB * CHUNK_FRAMES))
if [ "$REL_START" -ge "$TOTAL_FRAMES" ]; then
  echo "job $JOB starts at relative frame $REL_START >= total $TOTAL_FRAMES, nothing to render"
  exit 0
fi
REL_END=$((REL_START + CHUNK_FRAMES - 1))
[ "$REL_END" -ge "$TOTAL_FRAMES" ] && REL_END=$((TOTAL_FRAMES - 1))
START=$((START_FRAME + REL_START))
END=$((START_FRAME + REL_END))
WANT=$((END - START + 1))

mkdir -p out/.tmp
export TMPDIR="$PWD/out/.tmp" LEMO_ANGLE=gl
# Remotion bundled headless shell fails WebGL context; use Playwright shell when present
BROWSER_EXECUTABLE="${BROWSER_EXECUTABLE:-$(ls "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | head -1)}"
BROWSER_FLAG=(); [ -n "$BROWSER_EXECUTABLE" ] && BROWSER_FLAG=(--browser-executable="$BROWSER_EXECUTABLE")
OUT="$(printf 'out/%s-%03d.mp4' "$PREFIX" "$JOB")"

count_frames() {
  ffprobe -v error -select_streams v:0 -count_frames \
    -show_entries stream=nb_read_frames -of default=noprint_wrappers=1:nokey=1 "$1" 2>/dev/null || echo 0
}

for try in 1 2 3; do
  echo "$PREFIX job $JOB frames $START-$END (want $WANT) try $try"
  xvfb-run -a npx remotion render src/index.ts "$COMPOSITION" "$OUT" \
    --codec h264 --crf 16 --frames="$START-$END" --concurrency 1 \
    "${BROWSER_FLAG[@]}" --chromium-flags='{"disable-dev-shm-usage":true}' || true
  GOT="$(count_frames "$OUT")"
  echo "$PREFIX job $JOB rendered frames=$GOT want=$WANT"
  [ "$GOT" = "$WANT" ] && exit 0
done

echo "CHUNK_FAIL $PREFIX job $JOB: expected $WANT frames" >&2
exit 1
