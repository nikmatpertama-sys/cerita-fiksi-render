#!/usr/bin/env bash
# Verifikasi chunk hasil download artifact SEBELUM digabung:
# - chunk terurut lengkap tanpa lubang nomor (00, 01, 02, ...)
# - tiap chunk kecuali terakhir berisi persis CHUNK_FRAMES frame
# - total frame = TOTAL_FRAMES (render) atau PREVIEW_FRAMES (preview)
# Usage: MODE=render|preview TOTAL_FRAMES=<n> CHUNK_FRAMES=225 \
#        bash scripts/verify-chunks.sh [dir]   (default dir: out/chunks)
# Gagal = exit 1, merge tidak boleh jalan. Chunk yang kurang/rusak
# di-render ulang job itu saja, bukan seluruh episode.
set -euo pipefail
cd "$(dirname "$0")/.."

DIR="${1:-out/chunks}"
MODE="${MODE:-render}"
CHUNK_FRAMES="${CHUNK_FRAMES:-225}"
if [ "$MODE" = "preview" ]; then
  WANT_TOTAL="${PREVIEW_FRAMES:?PREVIEW_FRAMES env required in preview mode}"
  PREFIX="preview"
else
  WANT_TOTAL="${TOTAL_FRAMES:?TOTAL_FRAMES env required in render mode}"
  PREFIX="chunk"
fi
WANT_CHUNKS=$(( (WANT_TOTAL + CHUNK_FRAMES - 1) / CHUNK_FRAMES ))

count_frames() {
  ffprobe -v error -select_streams v:0 -count_frames \
    -show_entries stream=nb_read_frames -of csv=p=0 "$1" 2>/dev/null || echo 0
}

TOTAL=0
for ((i = 0; i < WANT_CHUNKS; i++)); do
  f="$(printf '%s/%s-%02d.mp4' "$DIR" "$PREFIX" "$i")"
  [ -s "$f" ] || { echo "MISSING chunk $i: $f" >&2; exit 1; }
  got="$(count_frames "$f")"
  if [ "$i" -lt $((WANT_CHUNKS - 1)) ] && [ "$got" != "$CHUNK_FRAMES" ]; then
    echo "BAD chunk $i: $got frames, expected $CHUNK_FRAMES" >&2; exit 1
  fi
  echo "chunk $i: $got frames ok"
  TOTAL=$((TOTAL + got))
done

[ "$TOTAL" = "$WANT_TOTAL" ] || {
  echo "TOTAL MISMATCH: got $TOTAL frames, expected $WANT_TOTAL" >&2; exit 1; }
echo "verify ok: $WANT_CHUNKS chunks, $TOTAL frames"
