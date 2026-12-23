#!/usr/bin/env bash
# Render satu still dari daftar STILL_FRAMES (satu job matrix = satu still).
# Usage: bash scripts/render-still.sh <job_index>
# Env wajib: COMPOSITION, STILL_FRAMES (daftar frame dipisah koma).
# Output: out/still-<frame>.png. Job di luar daftar keluar 0 tanpa output.
set -euo pipefail
cd "$(dirname "$0")/.."

JOB="${1:?usage: render-still.sh <job_index>}"
COMPOSITION="${COMPOSITION:?COMPOSITION env required (Remotion composition id)}"
STILL_FRAMES="${STILL_FRAMES:?STILL_FRAMES env required (comma-separated frames)}"

IFS=',' read -r -a FRAMES <<< "$STILL_FRAMES"
if [ "$JOB" -ge "${#FRAMES[@]}" ]; then
  echo "job $JOB beyond still list (${#FRAMES[@]} stills), nothing to render"
  exit 0
fi
FRAME="${FRAMES[$JOB]//[[:space:]]/}"

mkdir -p out/.tmp
export TMPDIR="$PWD/out/.tmp" LEMO_ANGLE=gl
# Remotion bundled headless shell fails WebGL context; use Playwright shell when present
BROWSER_EXECUTABLE="${BROWSER_EXECUTABLE:-$(ls "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | head -1)}"
BROWSER_FLAG=(); [ -n "$BROWSER_EXECUTABLE" ] && BROWSER_FLAG=(--browser-executable="$BROWSER_EXECUTABLE")
OUT="out/still-$(printf '%06d' "$FRAME").png"

for try in 1 2 3; do
  echo "still frame $FRAME try $try"
  xvfb-run -a npx remotion still src/index.ts "$COMPOSITION" "$OUT" \
    --frame="$FRAME" --concurrency 1 \
    "${BROWSER_FLAG[@]}" --chromium-flags='{"disable-dev-shm-usage":true}' || true
  [ -s "$OUT" ] && { echo "still ok: $OUT"; exit 0; }
done

echo "STILL_FAIL frame $FRAME" >&2
exit 1
