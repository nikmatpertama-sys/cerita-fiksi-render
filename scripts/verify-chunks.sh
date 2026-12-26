#!/usr/bin/env bash
# Verifikasi chunk hasil download artifact SEBELUM digabung:
# - chunk terurut lengkap tanpa lubang nomor (000, 001, 002, ...)
# - tiap chunk kecuali terakhir berisi persis CHUNK_FRAMES frame
# - total frame = TOTAL_FRAMES (render full atau animatic full-episode)
# - prefix chunk: chunk untuk render, animatic untuk animatic
# CHUNK_FRAMES wajib chunk efektif yang sama dengan yang dirender
# (diteruskan job prepare workflow ke job merge; tanpa default 225
# supaya chunk_frames yang dinaikkan tidak gagal verify palsu).
# Usage: MODE=render|animatic TOTAL_FRAMES=<n> CHUNK_FRAMES=<chunk-efektif> \
#        bash scripts/verify-chunks.sh [dir]   (default dir: out/chunks)
# Gagal = exit 1, merge tidak boleh jalan. Chunk yang kurang/rusak
# di-retry chunk itu saja lewat input workflow only_chunk=<indeks>,
# bukan dispatch ulang seluruh episode.
set -euo pipefail
cd "$(dirname "$0")/.."

DIR="${1:-out/chunks}"
MODE="${MODE:-render}"
CHUNK_FRAMES="${CHUNK_FRAMES:?CHUNK_FRAMES env required (chunk efektif dari workflow)}"
case "$MODE" in
  render) PREFIX="chunk" ;;
  animatic) PREFIX="animatic" ;;
  *) echo "unknown mode: $MODE (render|animatic only)" >&2; exit 1 ;;
esac
WANT_TOTAL="${TOTAL_FRAMES:?TOTAL_FRAMES env required in render/animatic mode}"
WANT_CHUNKS=$(( (WANT_TOTAL + CHUNK_FRAMES - 1) / CHUNK_FRAMES ))

count_frames() {
  ffprobe -v error -select_streams v:0 -count_frames \
    -show_entries stream=nb_read_frames -of csv=p=0 "$1" 2>/dev/null | sed 's/,$//' || echo 0
}

TOTAL=0
for ((i = 0; i < WANT_CHUNKS; i++)); do
  f="$(printf '%s/%s-%03d.mp4' "$DIR" "$PREFIX" "$i")"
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
